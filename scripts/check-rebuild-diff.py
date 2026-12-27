#!/usr/bin/env python3
"""Reject destructive or out-of-scope changes from the index generators."""
import argparse
import json
import pathlib
import subprocess

from wikidata_refresh import WORLD_PATH, validate_append

EXACT = {
    'index.html', 'archives/index.html', 'sitemap.xml', 'feed-reviews.xml',
    'data/search-index.json', 'data/daily.json', 'data/catalogue.json',
    'data/collections.json', 'data/films.json', 'data/posters.json',
    'data/world-horror-filters.json', 'data/daily-programme.json',
    'reviews-lite.js', 'data/reviews-text.json',
}

def allowed(path):
    p = pathlib.PurePosixPath(path)
    return path in EXACT or (
        len(p.parts) == 2 and p.parts[0] == 'collections' and p.suffix == '.html'
    ) or (
        len(p.parts) == 3 and p.parts[:2] == ('img', 'og') and p.suffix == '.jpg'
    )

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--allow-world-import', action='store_true')
    options = parser.parse_args()
    # --no-renames exposes deletion/addition pairs; deletions must never be sent.
    raw = subprocess.check_output(['git', 'diff', '--name-status', '--no-renames', '-z', 'HEAD'])
    fields = raw.decode('utf-8').rstrip('\0').split('\0') if raw else []
    if len(fields) % 2:
        raise SystemExit('Unexpected git diff format')
    failures = []
    for status, path in zip(fields[::2], fields[1::2]):
        item = pathlib.Path(path)
        if path == WORLD_PATH and options.allow_world_import and status == 'M' and item.is_file() and not item.is_symlink():
            try:
                before = json.loads(subprocess.check_output(['git', 'show', 'HEAD:' + WORLD_PATH]))
                ids = validate_append(before, json.loads(item.read_text(encoding='utf-8')))
                public = json.loads(pathlib.Path('data/catalogue.json').read_text(encoding='utf-8'))
                sources = {row[6][0] for row in public if len(row) > 6 and row[6] and row[0] == 'wd' + row[6][0][1:]}
                if not ids <= sources:
                    raise ValueError('imported film IDs are missing from the generated catalogue')
            except (ValueError, KeyError) as error:
                failures.append(f'{status} {path}: {error}')
            continue
        if status not in {'A', 'M'} or not allowed(path) or item.is_symlink() or not item.is_file():
            failures.append(f'{status} {path}')
    if failures:
        raise SystemExit('Refusing generated changes outside approved outputs or deletions:\n' + '\n'.join(failures))
    print(f'Validated {len(fields) // 2} generated output changes.')

if __name__ == '__main__':
    main()
