#!/usr/bin/env python3
"""Integration tests for the generator diff guard, with disposable Git repos."""
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest
from datetime import date, timedelta
from unittest.mock import patch

from wikidata_refresh import archive_candidates, release_date

GUARD = pathlib.Path(__file__).with_name('check-rebuild-diff.py').resolve()


class ArchiveTests(unittest.TestCase):
    def test_exact_past_dates_are_accepted_only_in_the_archive(self):
        today = date(2026, 12, 28)
        value = {'precision': 11, 'time': '+1986-08-01T00:00:00Z'}
        movie = {'claims': {'P577': [{'rank': 'normal', 'mainsnak': {'datavalue': {'value': value}}}]}}
        with self.assertRaises(ValueError):
            release_date(movie, today)
        self.assertEqual(release_date(movie, today, historical=True), date(1986, 8, 1))
        value['precision'] = 9
        with self.assertRaises(ValueError):
            release_date(movie, today, historical=True)
        value.update(precision=11, time='+2027-01-01T00:00:00Z')
        with self.assertRaises(ValueError):
            release_date(movie, today, historical=True)

    @patch('wikidata_refresh.request_json')
    def test_archive_rotates_over_unknown_ids(self, request):
        rows = [{'film': {'value': 'Q' + str(i)}, 'genre': {'value': 'Q200092'}} for i in range(1, 202)]
        request.return_value = {'results': {'bindings': rows}}
        today = date(2026, 12, 28)
        first, second = [archive_candidates({'genres': {}}, {'Q1'}, today + timedelta(days=n)) for n in (0, 7)]
        self.assertEqual(len(first), 100)
        self.assertEqual(set(first) | set(second), {'Q' + str(i) for i in range(2, 202)})


class GuardTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = pathlib.Path(self.tmp.name)
        self.git('init', '-q')
        self.git('config', 'user.name', 'test')
        self.git('config', 'user.email', 'test@example.invalid')
        for name in ('index.html', 'reviews/entry.html', 'data/daily.json'):
            self.write(name, 'original')
        self.git('add', '.')
        self.git('commit', '-qm', 'fixture')

    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.root, stderr=subprocess.STDOUT)

    def write(self, name, value):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(value, encoding='utf8')

    def verdict(self, allowed, *args):
        self.git('add', '-N', '--', '.')
        result = subprocess.run([sys.executable, '-B', str(GUARD), *args], cwd=self.root, capture_output=True, text=True)
        self.assertEqual(result.returncode == 0, allowed, result.stdout + result.stderr)

    def test_unchanged(self):
        self.verdict(True)

    def test_generated_outputs(self):
        self.write('index.html', 'generated')
        self.write('data/daily-programme.json', 'generated')
        self.write('collections/new.html', 'generated')
        self.write('img/og/new.jpg', 'generated')
        self.verdict(True)

    def test_unexpected_content_edit(self):
        self.write('reviews/entry.html', 'unexpected')
        self.verdict(False)

    def test_deletion(self):
        (self.root / 'data/daily.json').unlink()
        self.verdict(False)

    def test_new_script(self):
        self.write('scripts/unexpected.py', 'unexpected')
        self.verdict(False)

    def test_symlink(self):
        (self.root / 'index.html').unlink()
        (self.root / 'index.html').symlink_to('reviews/entry.html')
        self.verdict(False)

    def test_world_import_can_only_append_publishable_films_when_enabled(self):
        source = 'data/world-catalogue.json'
        public = 'data/catalogue.json'
        existing = ['Q123', 'Existing', '', 2019, 'Director', '', ['Q30'], [], '']
        new = ['Q456', 'New Film', '', 2026, 'Director', '', ['Q30'], [], '']
        world = {'countries': {'Q30': ['United States', 'США']}, 'genres': {}, 'films': [existing]}
        world['excludedImports'] = {'Q789': 'tt7654321'}
        self.write(source, json.dumps(world))
        self.write(public, '[]')
        self.git('add', '.')
        self.git('commit', '-qm', 'world catalogue')

        world['films'].append(new)
        world['weeklyImports'] = {'Q456': {'imdb': 'tt1234567', 'release': '2026-03-01'}}
        self.write(source, json.dumps(world))
        self.verdict(False, '--allow-world-import')
        self.write(public, json.dumps([['wd456', 'New Film', 'New Film', 2026, '', 'Director', ['Q456']]]))
        self.verdict(False)
        self.verdict(True, '--allow-world-import')

        world['weeklyImports']['Q456']['imdb'] = 'tt7654321'
        self.write(source, json.dumps(world))
        self.verdict(False, '--allow-world-import')
        world['weeklyImports']['Q456']['imdb'] = 'tt1234567'

        existing[1] = 'Changed film'
        self.write(source, json.dumps(world))
        self.verdict(False, '--allow-world-import')


if __name__ == '__main__':
    unittest.main()
