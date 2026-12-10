#!/usr/bin/env python3
"""Prepare sourced film notes, catalogue artwork and editorial drafts for weekly imports."""
import argparse
from datetime import date
import hashlib
import io
import json
from pathlib import Path
import re
import sys

from wikidata_refresh import IMDB, QID, WORLD_PATH, claims, clean_label, entities, ids_for


ROOT = Path(__file__).resolve().parents[1]
BRIEF_PATH = 'data/imported-editorial.json'
COVER_DIR = 'img/imported-covers'
COVER_LIMIT = 140_000
BACKGROUNDS = (
    'forest-flashlight.webp', 'corridor-bulb.webp', 'lantern-lane.webp',
    'darkroom-mirror.webp', 'stairs-rail-hand.webp', 'factory.webp',
)
TINTS = ('#471f29', '#1d3337', '#392d47', '#4b321f')


def read(path, default=None):
    source = ROOT / path
    return json.loads(source.read_text(encoding='utf-8')) if source.exists() else default


def imported_rows(world, catalogue):
    imports = world.get('weeklyImports', {})
    unique = {}
    for row in catalogue:
        source = row[6][0] if len(row) > 6 and row[6] else None
        if source in imports and (source not in unique or row[4] and not unique[source][4]):
            unique[source] = row
    return {row[0]: (row, source, imports[source]) for source, row in unique.items()}


def existing_art(row, posters):
    for key in (row[4], row[0]):
        file = posters.get(key, '')
        if re.fullmatch(r'[a-z0-9][a-z0-9.-]*\.webp', file) and (ROOT / 'img/posters' / file).is_file():
            return True
    return False


def refresh_facts(sources):
    if not sources:
        return {}
    films = entities(sources, 'claims')
    languages = set().union(*(ids_for(film, 'P364') for film in films.values()))
    labels = entities(sorted(languages), 'labels')
    output = {}
    for qid, film in films.items():
        extra = {}
        minutes = {
            int(match[1]) for item in claims(film, 'P2047')
            if item.get('unit', '').endswith('/Q7727')
            and (match := re.fullmatch(r'\+([0-9]{1,3})(?:\.0+)?', item.get('amount', '')))
            and 1 <= int(match[1]) <= 480
        }
        if len(minutes) == 1:
            extra['minutes'] = next(iter(minutes))
        names = []
        for language in sorted(ids_for(film, 'P364')):
            label = labels.get(language, {})
            en = clean_label(label, 'en', 'mul')
            if en:
                names.append([en, clean_label(label, 'ru') or en])
        if names:
            extra['languages'] = names[:8]
        output[qid] = extra
    return output


def art_name(film_id, source):
    candidate = 'wd' + source[1:]
    return candidate + '.webp' if film_id == candidate else ''


def make_cover(title, year, source):
    from PIL import Image, ImageDraw, ImageFont, ImageOps

    width, height = 400, 600
    seed = hashlib.sha256(source.encode()).digest()
    photo = Image.open(ROOT / 'img/mag' / BACKGROUNDS[seed[0] % len(BACKGROUNDS)]).convert('RGB')
    art = ImageOps.fit(photo, (width, height), centering=(.3 + seed[1] / 640, .42))
    ink = ImageOps.colorize(ImageOps.grayscale(art), '#100b10', TINTS[seed[2] % len(TINTS)], '#c5aba3')
    art = Image.blend(art, ink, .76).convert('RGBA')
    shade = Image.new('RGBA', art.size)
    gradient = ImageDraw.Draw(shade)
    for y in range(height):
        opacity = max(int(110 * (1 - y / 120)), int(236 * min(1, max(0, (y - 190) / 300))), 20)
        gradient.line((0, y, width, y), fill=(11, 6, 12, opacity))
    art = Image.alpha_composite(art, shade)
    draw = ImageDraw.Draw(art)
    draw.rounded_rectangle((14, 14, width - 15, height - 15), radius=3, outline='#a9757a', width=1)
    font_root = Path('/usr/share/fonts/truetype/dejavu')
    label = ImageFont.truetype(str(font_root / 'DejaVuSansMono-Bold.ttf'), 12)
    draw.text((width / 2, 40), 'HORROR AESTHETIC', font=label, anchor='mt', fill='#f4ddce')
    draw.line((158, 66, 242, 66), fill='#c35169', width=2)
    title = title.replace('\n', ' ').strip()
    for size in range(50, 23, -2):
        font = ImageFont.truetype(str(font_root / 'DejaVuSerif-Bold.ttf'), size)
        lines, current = [], ''
        for word in title.split():
            candidate = (' '.join([current, word])).strip()
            if current and font.getlength(candidate) > 326:
                lines.append(current)
                current = word
            else:
                current = candidate
        if current:
            lines.append(current)
        if len(lines) <= 4 and all(font.getlength(line) <= 326 for line in lines):
            break
    if len(lines) > 4 or any(font.getlength(line) > 326 for line in lines):
        flat = title
        while font.getlength(flat + '…') > 326 and flat:
            flat = flat[:-1]
        lines = [flat.rstrip() + '…']
    spacing = int(size * 1.15)
    for i, line in enumerate(lines):
        draw.text((width / 2, 501 - spacing * (len(lines) - i)), line,
                  font=font, anchor='mt', fill='#fcf0dc')
    draw.text((width / 2, 516), str(year), font=label, anchor='mt', fill='#efadab')
    draw.text((width / 2, 555), 'CATALOGUE ARTWORK', font=label, anchor='mt', fill='#e8ccbb')
    buffer = io.BytesIO()
    art.convert('RGB').save(buffer, format='WEBP', quality=82, method=5)
    return buffer.getvalue()


def public_record(row, source, origin, extra):
    released = date.fromisoformat(origin['release'])
    if not QID.fullmatch(source) or not IMDB.fullmatch(origin['imdb']) or released.year != row[3]:
        raise ValueError(f'Invalid import sources for {row[0]}')
    record = {'source': source, 'release': str(released), 'imdb': origin['imdb']}
    if type(extra.get('minutes')) is int and 1 <= extra['minutes'] <= 480:
        record['minutes'] = extra['minutes']
    names = extra.get('languages')
    if isinstance(names, list) and 1 <= len(names) <= 8 and all(
        isinstance(pair, list) and len(pair) == 2 and
        all(isinstance(value, str) and 0 < len(value) <= 100 and not set('<>\n\r') & set(value) for value in pair)
        for pair in names
    ):
        record['languages'] = names
    return record


def editorial_draft(row, facts, needs):
    _, en, ru, year, _, director, metadata = row
    countries = metadata[1]
    genres = metadata[2]
    director_ru = metadata[4] or director
    lines = [f'# {en} ({year})', '', 'Редакционный черновик / Editorial draft', '',
             '## Русский', '',
             f'«{ru or en}» вышел {facts["release"]}. Режиссёр — {director_ru}.',
             '', '## English', '', f'{en} was released on {facts["release"]}. Directed by {director}.', '',
             '## Факты / Facts', '']
    if countries:
        lines.append('- Страны / Countries — ' + ', '.join(item[1] for item in countries))
    if genres:
        lines.append('- Поджанры / Subgenres — ' + ', '.join(item[1] for item in genres))
    if 'minutes' in facts:
        lines.append(f'- Хронометраж / Runtime — {facts["minutes"]} min')
    if 'languages' in facts:
        lines.append('- Языки / Languages — ' + ', '.join(en for en, _ in facts['languages']))
    lines.extend(['', '## Источники / Sources', '',
                  '- https://www.wikidata.org/wiki/' + facts['source'],
                  '- https://www.imdb.com/title/' + facts['imdb'] + '/', '',
                  '## Редакционная очередь / Editorial queue', '',
                  *['- ' + item for item in needs]])
    return '\n'.join(lines) + '\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh-metadata', action='store_true')
    parser.add_argument('--draft-dir', type=Path)
    args = parser.parse_args()
    rows = imported_rows(read(WORLD_PATH), read('data/catalogue.json'))
    previous = read(BRIEF_PATH, {})
    posters = read('data/posters.json', {})
    refreshed = {}
    if args.refresh_metadata:
        try:
            refreshed = refresh_facts(sorted({source for _, source, _ in rows.values()}))
        except (KeyError, OSError, ValueError) as error:
            print(f'Wikidata details unavailable. Using saved facts: {error}', file=sys.stderr)
    output = {}
    draft_count = 0
    for film_id, (row, source, origin) in sorted(rows.items()):
        saved = previous.get(film_id, {})
        extra = refreshed.get(source) or (saved if saved.get('source') == source else {})
        record = public_record(row, source, origin, extra)
        approved = existing_art(row, posters)
        art = art_name(film_id, source)
        if art and not approved:
            path = ROOT / COVER_DIR / art
            if not path.exists():
                image = make_cover(row[1], row[3], source)
                if len(image) > COVER_LIMIT:
                    raise ValueError(f'Catalogue artwork exceeds size limit for {film_id}')
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(image)
            record['cover'] = art
        output[film_id] = record
        needs = []
        if not row[4]:
            needs.append('Подготовить авторский разбор после просмотра / Write the editorial analysis after watching')
        if not approved:
            needs.append('Подобрать иллюстрацию с подтверждёнными правами / Source an image with verified reuse rights')
        if args.draft_dir and needs:
            args.draft_dir.mkdir(parents=True, exist_ok=True)
            (args.draft_dir / (film_id + '.md')).write_text(editorial_draft(row, record, needs), encoding='utf-8')
            draft_count += 1
    (ROOT / BRIEF_PATH).write_text(json.dumps(output, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'{len(output)} sourced film notes, {sum("cover" in item for item in output.values())} catalogue covers, {draft_count} editorial drafts.')


if __name__ == '__main__':
    main()
