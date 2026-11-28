#!/usr/bin/env python3
"""Validate a review batch JSON: python3 scripts/validate-batch.py batch.json [existing.txt]"""
import json, sys, re
d = json.load(open(sys.argv[1], encoding='utf-8'))
ex = set(); extitles = set()
if len(sys.argv) > 2:
    for ln in open(sys.argv[2], encoding='utf-8'):
        if ' = ' in ln:
            a, b = ln.strip().split(' = ', 1); ex.add(a); extitles.add(b.lower())
need = ['id','ru','en','year','dir_ru','dir_en','tags_ru','tags_en','tone','h','r','g','gn','dek_ru','dek_en','ru_p','en_p','related']
GN = {'shock','supernatural','gore','body','thriller','trash','extreme','slasher','foundfootage','creature','exploit','giallo','comedy','vampire','jhorror','scifi','splatterpunk'}
bad = 0; seen = set()
for r in d:
    e = []
    for k in need:
        if k not in r: e.append('missing ' + k)
    if e: print(r.get('id'), e); bad += 1; continue
    if not re.fullmatch(r'[a-z0-9\-]+', r['id']): e.append('bad id')
    if r['id'] in ex or r['id'] in seen: e.append('duplicate id')
    if ('%s (%d)' % (r['en'], r['year'])).lower() in extitles: e.append('already reviewed')
    seen.add(r['id'])
    if r['tone'] not in ('teal', 'red'): e.append('tone')
    if not (0.5 <= r['r'] <= 5 and r['r'] * 2 == int(r['r'] * 2)): e.append('rating')
    if not (0 <= r['g'] <= 5 and isinstance(r['g'], int)): e.append('gore')
    if not r['gn'] or any(g not in GN for g in r['gn']): e.append('gn %s' % r['gn'])
    for k in ('ru_p', 'en_p'):
        if not 3 <= len(r[k]) <= 4: e.append(k + ' paragraphs')
        if sum(len(p) for p in r[k]) < 600: e.append(k + ' too short')
        if sum(len(p) for p in r[k]) > 1800: e.append(k + ' too long')
    if len(r['dek_ru']) > 150 or len(r['dek_en']) > 150: e.append('dek too long')
    if bool(r.get('warn_ru')) != bool(r.get('warn_en')): e.append('warn pair')
    rel = [s for s in r['related'] if s in ex]
    if len(rel) < 3: e.append('related needs >=3 existing slugs, got %d' % len(rel))
    if '\t' in json.dumps(r, ensure_ascii=False): e.append('tab')
    if e: print(r['id'], e); bad += 1
print('entries', len(d), 'problems', bad)
sys.exit(1 if bad else 0)
