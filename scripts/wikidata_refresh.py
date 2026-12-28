#!/usr/bin/env python3
"""Discover recent and older horror films and append verified Wikidata records."""
import argparse
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
import html
import json
from pathlib import Path
import re
import sys
import time
import unicodedata
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
WORLD_PATH = 'data/world-catalogue.json'
MAX_ADDITIONS = 25
MAX_RESULTS = 1600
ARCHIVE_RESULTS = 30000
ARCHIVE_WINDOW = 100
FILM_TYPES = {'Q11424', 'Q24862', 'Q17517379', 'Q506240'}
LOOKBACK = timedelta(days=730)
QID = re.compile(r'Q[1-9][0-9]*')
IMDB = re.compile(r'tt[0-9]{7,12}')
AGENT = 'HorrorAestheticCatalogue/1.0 (https://horroraesthetic.github.io/horror-aesthetic/)'


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def request_json(endpoint, **params):
    request = Request(endpoint + '?' + urlencode(params), headers={
        'User-Agent': AGENT, 'Accept': 'application/json',
    })
    for attempt in range(2):
        try:
            with urlopen(request, timeout=55) as response:
                return json.load(response)
        except HTTPError as error:
            retry_after = error.headers.get('Retry-After', '10')
            if attempt or error.code not in {429, 502, 503, 504} or not retry_after.isdecimal() or int(retry_after) > 60:
                raise ValueError(f'{endpoint}: HTTP {error.code}') from error
            time.sleep(max(1, int(retry_after)))
        except (URLError, TimeoutError) as error:
            if attempt:
                raise ValueError(f'{endpoint}: {error}') from error
            time.sleep(5)


def discover(world, today):
    genres = ' '.join('wd:' + key for key in ['Q200092', *world['genres']] if QID.fullmatch(key))
    start = today - LOOKBACK
    until = today + timedelta(days=1)
    query = f'''
SELECT DISTINCT ?film ?genre ?date WHERE {{
  VALUES ?genre {{ {genres} }}
  ?film wdt:P136 ?genre; wdt:P31 wd:Q11424; wdt:P577 ?date.
  FILTER(?date >= "{start}T00:00:00Z"^^xsd:dateTime && ?date < "{until}T00:00:00Z"^^xsd:dateTime)
}} ORDER BY DESC(?date) ?film ?genre LIMIT {MAX_RESULTS + 1}
'''
    response = request_json('https://query.wikidata.org/sparql', query=query, format='json')
    return response['results']['bindings']


def archive_candidates(world, known, today):
    # A film released decades ago can receive a new Wikidata record today.
    # Rotate through missing identities without requesting every entity weekly.
    genres = ' '.join('wd:' + key for key in ['Q200092', *world['genres']] if QID.fullmatch(key))
    query = f"""SELECT DISTINCT ?film ?genre WHERE {{
 VALUES ?kind {{wd:Q11424 wd:Q24862 wd:Q17517379 wd:Q506240}}
 VALUES ?genre {{{genres}}}
 ?film wdt:P136 ?genre; wdt:P31 ?kind; wdt:P495 [].
}} LIMIT {ARCHIVE_RESULTS + 1}"""
    response = request_json('https://query.wikidata.org/sparql', query=query, format='json')
    missing = candidates_from(response['results']['bindings'], known, ARCHIVE_RESULTS)
    ids = sorted(missing)
    if not ids:
        return {}
    start = (today.toordinal() // 7 * ARCHIVE_WINDOW) % len(ids)
    return {qid: missing[qid] for qid in (ids[start:] + ids[:start])[:ARCHIVE_WINDOW]}


def candidates_from(rows, known, maximum=MAX_RESULTS):
    candidates = defaultdict(set)
    if not rows or len(rows) > maximum:
        raise ValueError(f'Unexpected Wikidata result size: {len(rows)}')
    for row in rows:
        qid = row['film']['value'].rsplit('/', 1)[-1]
        genre = row['genre']['value'].rsplit('/', 1)[-1]
        if not QID.fullmatch(qid) or not QID.fullmatch(genre):
            raise ValueError('Malformed Wikidata search result')
        if qid not in known:
            candidates[qid].add(genre)
    return candidates


def entities(ids, props):
    result = {}
    ids = list(ids)
    for offset in range(0, len(ids), 50):
        response = request_json('https://www.wikidata.org/w/api.php', action='wbgetentities',
                                ids='|'.join(ids[offset:offset + 50]), props=props, format='json')
        result.update(response['entities'])
    return result


def claims(entity, prop):
    return [claim['mainsnak']['datavalue']['value'] for claim in entity.get('claims', {}).get(prop, [])
            if claim['rank'] != 'deprecated' and 'datavalue' in claim['mainsnak']]


def ids_for(entity, prop):
    return {value['id'] for value in claims(entity, prop) if QID.fullmatch(value.get('id', ''))}


def text(value):
    value = ' '.join(unicodedata.normalize('NFC', value).split())
    if len(value) > 250 or any(ch in '<>' or unicodedata.category(ch) in {'Cc', 'Cf'} for ch in value):
        return ''
    return value


def clean_label(entity, *languages):
    return next((value for lang in languages
                 if (value := text(entity.get('labels', {}).get(lang, {}).get('value', '')))), '')


def name_key(value):
    value = unicodedata.normalize('NFKD', value.casefold())
    value = re.sub(r'^the\s+', '', value)
    return ''.join(ch for ch in value if ch.isalnum())


def film_names(entity):
    original_titles = {text(value['text']) for value in claims(entity, 'P1476')} - {''}
    labels = {text(value['value']) for value in entity.get('labels', {}).values()} - {''}
    if len({name_key(title) for title in original_titles}) > 1:
        raise ValueError('conflicting original titles')
    original = min(original_titles, default='')
    en, ru = clean_label(entity, 'en', 'en-gb', 'mul'), clean_label(entity, 'ru')
    if not en and len(labels) == 1:
        en = next(iter(labels))
    known_languages = {value['language'] for value in claims(entity, 'P1476')}
    if 'en' in known_languages and en and original and name_key(en) != name_key(original):
        raise ValueError('conflicting English titles')
    en = en or original or ru
    if not en:
        raise ValueError('missing a usable title')
    aliases = {text(value['value']) for items in entity.get('aliases', {}).values() for value in items}
    return en, ru, original if original not in {en, ru} else '', labels | original_titles | aliases


def release_date(entity, today, *, historical=False):
    dates = claims(entity, 'P577')
    exact = [date.fromisoformat(value['time'][1:11]) for value in dates
             if value['precision'] >= 11 and re.fullmatch(r'\+\d{4}-\d{2}-\d{2}T.*', value['time'])]
    if not exact:
        raise ValueError('missing an exact release date')
    first = min(exact)
    start = date(1888, 1, 1) if historical else today - LOOKBACK
    if not start <= first <= today or any(
        re.match(r'^\+\d{4}-', value['time']) and int(value['time'][1:5]) < first.year
        for value in dates
    ):
        raise ValueError('inconsistent or out-of-range release date')
    return first


def append_candidates(world, catalogue, candidates, movies, credits, today, *, archive=(), expansion=()):
    known_names = set()
    for _, en, ru, year, _, _, _, _, original in world['films']:
        known_names.update((year, name_key(title)) for title in (en, ru, original) if title)
    for film in catalogue:
        metadata = film[6] if len(film) > 6 else []
        aliases = [metadata[3]] if len(metadata) > 3 else []
        known_names.update((film[3], name_key(title)) for title in [*film[1:3], *aliases] if title)
    previous_imports = world.get('weeklyImports', {})
    imdb_ids = {record['imdb'] for record in previous_imports.values()}
    excluded = world.get('excludedImports', {})
    imdb_ids.update(excluded.values())
    imdb_ids.update(imdb for imdb, _ in world.get('arrivals', {}).get('films', {}).values() if imdb)
    letterboxd_ids = set(world.get('letterboxd', {}).values())
    imdb_ids.update(row[10] for row in expansion)
    letterboxd_ids.update(row[9] for row in expansion if row[9])
    accepted, deferred = [], []

    for qid, matched_genres in candidates.items():
        try:
            entity = movies.get(qid, {})
            genres = matched_genres & ids_for(entity, 'P136')
            types = ids_for(entity, 'P31')
            if not (types & FILM_TYPES) or 'Q21191270' in types or not genres:
                raise ValueError('film type or genre needs confirmation')
            en, ru, original, aliases = film_names(entity)
            released = release_date(entity, today, historical=qid in archive)
            names = {name_key(title) for title in {en, ru, original, *aliases}} - {''}
            identifiers = set(claims(entity, 'P345'))
            if len(identifiers) != 1 or not IMDB.fullmatch(next(iter(identifiers))):
                raise ValueError('missing or ambiguous IMDb ID')
            imdb = next(iter(identifiers))
            slugs = set(claims(entity, 'P6127'))
            if imdb in imdb_ids or slugs & letterboxd_ids or any(
                (year, name) in known_names for name in names
                for year in (0, released.year - 1, released.year, released.year + 1)
            ):
                raise ValueError('possible duplicate')

            directors = sorted(ids_for(entity, 'P57'))
            director_names = [clean_label(credits.get(key, {}), 'en', 'mul') for key in directors]
            countries = sorted(ids_for(entity, 'P495'))
            country_names = {key: [
                clean_label(credits.get(key, {}), 'en', 'mul'),
                clean_label(credits.get(key, {}), 'ru'),
            ] for key in countries if key not in world['countries']}
            if not directors or not all(director_names) or not countries or any(
                not name[0] for name in country_names.values()
            ):
                raise ValueError('missing director or country data')
            if len(accepted) >= MAX_ADDITIONS:
                raise ValueError('held for the next batch')
        except ValueError as error:
            deferred.append((qid, str(error)))
            continue

        director_ru = [clean_label(credits.get(key, {}), 'ru') or name
                       for key, name in zip(directors, director_names)]
        for key, (title, title_ru) in country_names.items():
            world['countries'][key] = [title, title_ru or title]
        world['films'].append([
            qid, en, ru, released.year, ', '.join(director_names), ', '.join(director_ru)
            if director_ru != director_names else '', countries, sorted(genres & world['genres'].keys()), original,
        ])
        record = {'imdb': imdb, 'release': str(released)}
        if types & {'Q24862', 'Q17517379'}:
            record['format'] = 'short'
        elif 'Q506240' in types:
            record['format'] = 'tv'
        world.setdefault('weeklyImports', {})[qid] = record
        known_names.update((released.year, name) for name in names)
        imdb_ids.add(imdb)
        letterboxd_ids.update(slugs)
        accepted.append((qid, en, released.year))

    return accepted, deferred


def validate_append(before, after):
    """Require the automated patch to be an append to the existing public source."""
    editable = {'films', 'countries', 'weeklyImports'}
    if {key: val for key, val in before.items() if key not in editable} != {
        key: val for key, val in after.items() if key not in editable
    }:
        raise ValueError('unexpected changes to catalogue source metadata')
    old_films, new_films = before['films'], after['films']
    if old_films != new_films[:len(old_films)] or not 1 <= len(new_films) - len(old_films) <= MAX_ADDITIONS:
        raise ValueError('catalogue source changes must append a bounded set of new films')
    old_countries, countries = before['countries'], after['countries']
    if any(countries.get(key) != name for key, name in old_countries.items()):
        raise ValueError('catalogue source changed existing country labels')
    old_imports, imports = before.get('weeklyImports', {}), after['weeklyImports']
    additions = new_films[len(old_films):]
    added_ids = {row[0] for row in additions}
    if len(added_ids) != len(additions) or added_ids & {row[0] for row in old_films}:
        raise ValueError('catalogue source repeated an existing film ID')
    if set(imports) != old_imports.keys() | added_ids or any(
        imports.get(key) != record for key, record in old_imports.items()
    ):
        raise ValueError('catalogue source changed earlier import records')
    excluded = before.get('excludedImports', {})
    if added_ids & excluded.keys() or {imports[key]['imdb'] for key in added_ids} & set(excluded.values()):
        raise ValueError('catalogue source reintroduced an excluded film')
    country_ids = {key for row in additions for key in row[6]}
    if not country_ids <= countries.keys() or countries.keys() - old_countries.keys() - country_ids:
        raise ValueError('catalogue source has missing or unreferenced country data')
    for key in countries.keys() - old_countries.keys():
        first, second = countries[key]
        if not QID.fullmatch(key) or not first or not second or first != text(first) or second != text(second):
            raise ValueError('catalogue source contains an invalid country label')
    for qid, en, ru, year, director, director_ru, country, genres, original in additions:
        record = imports[qid]
        if not (set(record) <= {'imdb', 'release', 'format'} and record.get('format', '') in ('', 'short', 'tv')
                and QID.fullmatch(qid) and en and director and country and type(year) is int
                and all(part == text(part) for part in (en, ru, director, director_ru, original))
                and set(genres) <= before['genres'].keys() and IMDB.fullmatch(record['imdb'])
                and date.fromisoformat(record['release']).year == year):
            raise ValueError('catalogue source contains an invalid film record')
    imdb_ids = [record['imdb'] for record in imports.values()]
    if len(set(imdb_ids)) != len(imdb_ids):
        raise ValueError('catalogue source repeated an IMDb ID')
    return added_ids


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true', help='Write the validated additions to the catalogue source')
    args = parser.parse_args()
    today = datetime.now(timezone.utc).date()
    source = ROOT / WORLD_PATH
    world = read_json(source)
    known = {row[0] for row in world['films']} | world.get('excludedImports', {}).keys()
    catalogue = read_json(ROOT / 'data/catalogue.json')
    additions = read_json(ROOT / 'data/global-films.json')
    known.update(additions['heldForReview'])
    expansion = additions['films']
    known.update(row[6][0] for row in catalogue if len(row) > 6 and row[6])
    candidates = candidates_from(discover(world, today), known)
    try:
        archive = archive_candidates(world, known | candidates.keys(), today)
    except (ValueError, KeyError, OSError) as exc:
        print(f'Archive discovery unavailable this week: {exc}', file=sys.stderr)
        archive = {}
    candidates.update(archive)
    movies = entities(candidates, 'labels|aliases|claims')
    related = set().union(*(ids_for(entity, prop) for entity in movies.values() for prop in ('P495', 'P57')))
    credits = entities(sorted(related), 'labels')
    accepted, deferred = append_candidates(world, catalogue, candidates, movies, credits, today,
                                           archive=archive, expansion=expansion)
    if accepted:
        validate_append(read_json(source), world)
        if args.apply:
            pending = source.with_suffix('.json.tmp')
            pending.write_text(json.dumps(world, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
            pending.replace(source)
    print('## Weekly Wikidata refresh\n')
    print(f'{len(candidates)} candidates ({len(archive)} from the archive) · {len(accepted)} {"accepted" if args.apply else "eligible"} · {len(deferred)} held\n')
    for qid, title, year in accepted:
        print(f'- [{qid}](https://www.wikidata.org/wiki/{qid}) · {html.escape(title)} ({year})')
    if deferred:
        print('\n### Records for review\n')
        for qid, reason in deferred:
            print(f'- [{qid}](https://www.wikidata.org/wiki/{qid}) · {reason}')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError) as error:
        sys.exit(f'Wikidata refresh failed: {error}')
