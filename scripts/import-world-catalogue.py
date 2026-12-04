#!/usr/bin/env python3
"""Convert the three Wikidata Query Service JSON exports into the catalogue snapshot.

Run the matching queries in scripts/wikidata-catalogue against WDQS and save
the SPARQL JSON results as raw-films.json, raw-credits.json and raw-subjects.json.
After importing, run node scripts/build-catalogue.mjs to update the public index.
Use --letterboxd with an export of letterboxd-films.rq and matching credit
exports to add films and identifiers to the current snapshot.
"""
import argparse
from collections import defaultdict
import csv
import gzip
import json
from pathlib import Path
import re
import unicodedata
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
GENRES = {
    'slasher film': 'Слэшер', 'splatter film': 'Сплэттер',
    'science fiction horror film': 'Научно-фантастический хоррор',
    'supernatural horror film': 'Сверхъестественное', 'comedy horror film': 'Хоррор-комедия',
    'satanic film': 'Сатанинский хоррор', 'psychological horror film': 'Психологический хоррор',
    'zombie comedy': 'Зомби-комедия', 'natural horror film': 'Природный хоррор',
    'body horror film': 'Боди-хоррор', 'cannibal film': 'Каннибалы',
    'gothic horror film': 'Готический хоррор', 'animal horror film': 'Животные',
    'romantic horror film': 'Романтический хоррор', 'folk horror film': 'Фолк-хоррор',
    'teen horror film': 'Подростковый хоррор', 'religious horror': 'Религиозный хоррор',
    'found footage horror film': 'Найденная плёнка', 'horror fantasy film': 'Хоррор-фэнтези',
    'psycho-biddy': 'Психо-бидди', 'cosmic horror film': 'Космический хоррор',
    'Japanese horror': 'Японский хоррор', 'techno-horror film': 'Техно-хоррор',
    'Korean horror film': 'Корейский хоррор', 'horror anthology film': 'Хоррор-антология',
    'backwoods film': 'Хоррор о глуши', 'blaxploitation horror film': 'Блэксплойтейшн-хоррор',
}
COUNTRY_NAMES = {
    'Q30': ['United States', 'США'], 'Q145': ['United Kingdom', 'Великобритания'],
    'Q148': ['China', 'Китай'], 'Q184': ['Belarus', 'Беларусь'], 'Q252': ['Indonesia', 'Индонезия'],
    'Q884': ['South Korea', 'Южная Корея'], 'Q17': ['Japan', 'Япония'],
}
LETTERBOXD_OTHER_GENRES = {'apocalypse-now', 'black-mass-2015', 'hotel-transylvania', 'twitches'}


def source_rows(path):
    opener = gzip.open if path.suffix == '.gz' else open
    with opener(path, 'rt', encoding='utf-8-sig', newline='') as stream:
        start = stream.read(1)
        stream.seek(0)
        if start == '<':
            return [
                {binding.attrib['name']: binding[0].text or '' for binding in row}
                for row in ET.parse(stream).findall('.//{*}result')
            ]
        if start != '{':
            return list(csv.DictReader(stream))
        return [
            {name: binding['value'] for name, binding in row.items()}
            for row in json.load(stream)['results']['bindings']
        ]


def label(value):
    return ' '.join(unicodedata.normalize('NFC', value).split())


def qid(url):
    value = url.rsplit('/', 1)[-1]
    return value if re.fullmatch(r'Q[1-9]\d*', value) else ''


def add_letterboxd_films(world, films_path, details_paths, date):
    """Keep local metadata and attach unambiguous Letterboxd identifiers."""
    films = {row[0]: row for row in world['films']}
    matches = world.setdefault('letterboxd', {})
    additions = world.setdefault('letterboxdAdded', [])
    titles = defaultdict(list)
    identities = defaultdict(set)
    for row in source_rows(films_path):
        film = qid(row['film'])
        slug = row['letterboxd']
        if film and re.fullmatch(r'[a-z0-9][a-z0-9-]*', slug):
            titles[film].append(row)
            identities[slug].add(film)

    details = defaultdict(list)
    for path in details_paths:
        for row in source_rows(path):
            details[qid(row['film'])].append(row)

    pending = set(titles) - films.keys() - details.keys()
    if pending and any(any(row.get(key) for key in ('en', 'ru', 'original'))
                       for film in pending for row in titles[film]):
        raise ValueError('Missing metadata exports for titled films in the Letterboxd snapshot')

    for film, rows in sorted(titles.items(), key=lambda entry: int(entry[0][1:])):
        slugs = {row['letterboxd'] for row in rows}
        if len(slugs) != 1:
            continue
        slug = next(iter(slugs))
        if len(identities[slug]) != 1:
            continue
        if film in films:
            matches[film] = slug
            continue
        # These films have been checked against the Genres tab on Letterboxd.
        if slug in LETTERBOXD_OTHER_GENRES:
            continue
        row = min(rows, key=lambda row: (not row.get('en'), not row.get('ru'), row.get('original', '')))
        en = label(row.get('en') or row.get('original') or row.get('ru') or '')
        ru = label(row.get('ru') or '')
        original = label(row.get('original') or '')
        release = row['release'][:10]
        if not en or en == film or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', release) or release > date:
            continue
        countries = set()
        directors = {}
        genres = set()
        for credit in details[film]:
            if country := qid(credit.get('country', '')):
                name = label(credit['countryEn'])
                world['countries'].setdefault(country, COUNTRY_NAMES.get(country, [name, label(credit.get('countryRu') or name)]))
                countries.add(country)
            if director := label(credit.get('directorEn') or ''):
                directors[director] = label(credit.get('directorRu') or director)
            genre = qid(credit.get('genre', ''))
            if genre in world['genres']:
                genres.add(genre)
        names = sorted(directors)
        films[film] = [
            film, en, ru, int(release[:4]), ', '.join(names),
            ', '.join(directors[name] for name in names) if any(name != directors[name] for name in names) else '',
            sorted(countries), sorted(genres), original if original.casefold() not in {en.casefold(), ru.casefold()} else '',
        ]
        matches[film] = slug
        additions.append(film)
    world['films'] = list(films.values())
    world['letterboxdRetrieved'] = date


def snapshot(source, date):
    credits = defaultdict(lambda: {'countries': set(), 'directors': {}})
    countries = {}
    for row in source_rows(source / 'raw-credits.json'):
        film = credits[qid(row['film'])]
        if country := qid(row.get('country', '')):
            en = label(row['countryEn'])
            countries[country] = COUNTRY_NAMES.get(country, [en, label(row.get('countryRu', en))])
            film['countries'].add(country)
        if director := label(row.get('directorEn', '')):
            film['directors'][director] = label(row.get('directorRu', director))

    subjects = defaultdict(set)
    genres = {}
    for row in source_rows(source / 'raw-subjects.json'):
        genre = qid(row['genre'])
        en = label(row['en'])
        genres[genre] = [en.removesuffix(' film').capitalize(), GENRES.get(en, label(row.get('ru', en)))]
        subjects[qid(row['film'])].add(genre)

    films = {}
    titles = defaultdict(set)
    for row in source_rows(source / 'raw-films.json'):
        film = qid(row['film'])
        date_value = row['release']
        en = label(row['en'])
        if not film or not en or en == film or not re.match(r'\d{4}-\d{2}-\d{2}', date_value):
            continue
        if date_value[:10] > date:
            continue
        films[film] = (en, label(row.get('ru', '')), int(date_value[:4]))
        if title := label(row.get('original', '')):
            titles[film].add(title)

    output = []
    for film, (en, ru, year) in sorted(films.items(), key=lambda item: int(item[0][1:])):
        country_ids = sorted(credits[film]['countries'])
        credits_by_name = credits[film]['directors']
        if not country_ids and not credits_by_name:
            continue
        directors = sorted(credits_by_name)
        originals = sorted(title for title in titles[film] if title.casefold() not in {en.casefold(), ru.casefold()})
        output.append([film, en, ru, year, ', '.join(directors),
                       ', '.join(credits_by_name[name] for name in directors) if any(credits_by_name[name] != name for name in directors) else '',
                       country_ids, sorted(subjects[film]), originals[0] if originals else ''])

    used_countries = {country for film in output for country in film[6]}
    used_genres = {genre for film in output for genre in film[7]}
    return {
        'source': 'https://www.wikidata.org/wiki/Wikidata:Data_access',
        'licence': 'CC0-1.0',
        'retrieved': date,
        'countries': {key: countries[key] for key in sorted(used_countries)},
        'genres': {key: genres[key] for key in sorted(used_genres)},
        'films': output,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', nargs='?', type=Path, help='Directory containing raw-films, raw-credits, raw-subjects JSON exports')
    parser.add_argument('--letterboxd', type=Path, help='SPARQL results for letterboxd-films.rq (JSON, CSV or XML, optionally gzipped)')
    parser.add_argument('--details', nargs='+', type=Path, default=[], help='Credit and genre exports for all new IDs in the Letterboxd results')
    parser.add_argument('--date', required=True, help='YYYY-MM-DD snapshot date')
    args = parser.parse_args()
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', args.date):
        parser.error('date must use YYYY-MM-DD')
    if not args.source and not args.letterboxd:
        parser.error('specify source or --letterboxd')
    output = ROOT / 'data/world-catalogue.json'
    result = snapshot(args.source, args.date) if args.source else json.loads(output.read_text(encoding='utf-8'))
    if args.letterboxd:
        add_letterboxd_films(result, args.letterboxd, args.details, args.date)
    if not result['films']:
        parser.error('no eligible films in the exports')
    output.write_text(
        json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f"{len(result['films'])} films, {len(result['countries'])} countries/territories, {len(result['genres'])} subgenres")
    if args.letterboxd:
        print(f"{len(result['letterboxd'])} films with a Letterboxd identifier")


if __name__ == '__main__':
    main()
