#!/usr/bin/env python3
"""Build the reviewed film list with tags, loglines and review gore ratings."""
import html
import json
from pathlib import Path
import re


def extract_english(page, class_name):
    paragraph = re.search(rf'<p class="{class_name}">(.*?)</p>', page, re.S)
    if not paragraph:
        return ''
    span = re.search(r'<span class="l-en">(.*?)</span>', paragraph[1], re.S)
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', '', span[1])).split()) if span else ''


archive = Path('archives/index.html').read_text(encoding='utf8')
films = json.loads(re.search(r'const FILMS\s*=\s*(\[.*?\]);', archive, re.S)[1])
rows = []
for film in films:
    page = Path('reviews', film['slug'] + '.html').read_text(encoding='utf8')
    metadata = extract_english(page, 'm').partition('·')[2].lower()
    tags = [part.strip() for part in re.split(r'[,·]| / ', metadata) if part.strip()]
    gore = re.search(r'\bdata-gore="([0-5])"', page) or re.search(
        r'\bGORE\s*(?:<b>)?\s*([0-5])\s*/\s*5\b', page, re.I,
    )
    rows.append([
        film['slug'], film['title'], film.get('ru', ''), film.get('year', ''),
        film.get('director', ''), film.get('rating', ''), tags, extract_english(page, 'dek'),
        int(gore[1]) if gore else None,
    ])
Path('data/daily.json').write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
print(len(rows), 'films')
