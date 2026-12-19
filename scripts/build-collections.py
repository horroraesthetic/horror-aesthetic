#!/usr/bin/env python3
"""Builds /collections/ (theme hubs) from the archive: matches review descriptions against theme keywords."""
import re,json,html,os,glob
A=open('archives/index.html',encoding='utf8').read()
FILMS=json.loads(re.search(r'const FILMS = (\[.*?\]);',A,re.S).group(1))
cb=open('scripts/build-creepypasta.py',encoding='utf8').read()
exec(cb[:cb.index('def paras')])  # CSS, SCRIPT, EXTRA, BASE, page(), L()
T=[
('haunted-houses','家','Haunted houses','Проклятые дома','Walls that remember. Houses, hotels, asylums and apartments where something stayed behind.','Стены, которые помнят. Дома, отели, приюты и квартиры, где что-то осталось.',r'haunted|house|mansion|manor|apartment|hotel|asylum|orphanage|estate',r'проклят\w* дом|дом|особняк|квартир|отел|приют|усадьб'),
('cursed-objects','呪','Cursed objects','Проклятые вещи','A tape, a doll, a mask, a book. Things that should never have been picked up.','Кассета, кукла, маска, книга. Вещи, которые не стоило брать в руки.',r'curse|cursed|doll|mask|amulet|artifact|talisman|ritual object|possessed object|puppet',r'проклят|кукл|маск|амулет|артефакт|талисман'),
('forests-wilderness','森','Forests and wilderness','Леса и глушь','Cabins, swamps, mountains and woods that answer back.','Хижины, болота, горы и леса, которые отвечают.',r'forest|woods|cabin|wilderness|jungle|swamp|mountain|camp|wilds',r'лес|хижин|джунгл|болот|гор[ыаеу]|лагер'),
('ghost-children','子','Children and ghosts','Дети и призраки','Small hands, school corridors and the child who is not alone in the room.','Маленькие руки, школьные коридоры и ребёнок, который в комнате не один.',r'child|children|kid|boy|girl|daughter|son |baby|orphan|school|teenager',r'ребён|ребен|дет[иейям]|мальчик|девочк|дочь|сын|школ|подрост'),
('screens-and-tapes','画','Screens, tapes and cameras','Экраны, плёнки и камеры','Televisions, VHS, found footage and phones: the horror that arrives through a screen.','Телевизоры, VHS, найденные плёнки и телефоны: ужас, который приходит через экран.',r'\btv\b|television|vhs|tape|camera|found footage|footage|screen|video|broadcast|phone|internet|website|webcam',r'телевиз|кассет|плёнк|пленк|камер|экран|видео|интернет|сайт|телефон|звонок'),
('folk-horror','村','Folk horror','Фолк-хоррор','Villages, cults, festivals and old rites. The land has rules.','Деревни, культы, праздники и древние обряды. У земли свои правила.',r'village|cult|ritual|pagan|folk|witch|sacrifice|festival|islander|coven',r'деревн|культ|ритуал|обряд|ведьм|жертв|остров|праздник|секта'),
('water','水','Water and depth','Вода и глубина','Lakes, wells, oceans, flooded rooms. Something is under the surface.','Озёра, колодцы, океаны, затопленные комнаты. Под поверхностью что-то есть.',r'water|lake|\bsea\b|ocean|river|ship|island|drown|\bwell\b|pool|flood|submarine|underwater',r'вод[аыеу]|озер|море|океан|река|корабл|утоп|колод|бассейн|подводн'),
('mirrors-and-doubles','鏡','Mirrors and doubles','Зеркала и двойники','Reflections, twins and the self that is not quite yours.','Отражения, близнецы и «я», которое не совсем твоё.',r'mirror|double|doppelg|twin|identity|clone|reflection|split personality',r'зеркал|двойник|близнец|личност|отражен|клон'),
('possession','憑','Possession and exorcism','Одержимость и экзорцизм','Demons, priests, nuns and the long night of the soul.','Демоны, священники, монахини и долгая ночь души.',r'possess|exorcis|demon|devil|satan|priest|\bnun\b|church|antichrist|damien',r'одержим|экзорц|демон|дьявол|сатан|священник|монахин|церков'),
('j-horror','日本','J-Horror and Japan','Японский хоррор','Vengeful ghosts, urban curses and the long black hair in the corridor.','Мстительные призраки, городские проклятия и длинные чёрные волосы в коридоре.',r'tokyo|japan|japanese|yurei|onryo|kaidan|kyoto|osaka|ghost girl',r'токио|япон|юрэй|онрё|кайдан|киото|осака'),
]
rating={os.path.basename(f['url']):(float(f['rating']) if f['rating'] else 0) for f in FILMS}
meta={os.path.basename(f['url']):f for f in FILMS}
IDX=json.load(open('data/search-index.json',encoding='utf8'))
rev=[e for e in IDX if e[3]=='review']
def desc(slug):
    try:s=open('reviews/'+slug,encoding='utf8').read()
    except Exception:return '',''
    if 'http-equiv="refresh"' in s:return None,None
    m=re.search(r'<meta name="description" content="(.*?)"',s,re.S)
    if not m:return '',''
    d=html.unescape(m.group(1));p=d.split(' / ',1)
    return (p[0].strip(),p[1].strip()) if len(p)==2 else (d,d)
ROWS={}
for slug in set(os.path.basename(e[0]) for e in rev):
    ROWS[slug]=desc(slug)
out=[]
for tid,kj,en,ru,den,dru,ren,rru in T:
    rx=re.compile(ren+'|'+rru,re.I);hits=[]
    for e in rev:
        slug=os.path.basename(e[0])
        if ROWS.get(slug,(0,0))[0] is None:continue
        d=ROWS.get(slug,('',''));blob=(e[1]+' '+e[2]+' '+e[4]+' '+d[0]+' '+d[1]).lower()
        if rx.search(blob):hits.append((slug,e,d))
    if tid=='j-horror':
        JD=['Takashi Miike','Kinji Fukasaku','Kiyoshi Kurosawa','Hideo Nakata','Nobuhiko Obayashi','Yoshihiro Nishimura','Masayuki Ochiai','Nobuo Nakagawa','Takashi Shimizu','Kaneto Shindo','Masaki Kobayashi','Koji Shiraishi','Satoshi Kon','Sion Sono','Shinya Tsukamoto','Noboru Iguchi','Higuchinsky','Norio Tsuruta']
        have={h[0] for h in hits}
        for e in rev:
            slug=os.path.basename(e[0]);m=meta.get(slug)
            if slug not in have and m and any(j in m['director'] for j in JD) and ROWS.get(slug,(0,0))[0] is not None:hits.append((slug,e,ROWS.get(slug,('',''))))
    hits.sort(key=lambda h:(-rating.get(h[0],0),meta.get(h[0],{}).get('year','')))
    hits=hits[:40];out.append((tid,kj,en,ru,den,dru,hits))
urls=[]
cards=[]
nav_assets=('<link rel="stylesheet" href="../site-navigation.css?v=1">'
            '<script defer src="../site-navigation.js?v=1"></script>')

def write_page(path, en, ru, den, dru, body):
    assets = nav_assets
    if path == 'collections/world-horror.html':
        assets += '<link rel="stylesheet" href="world-horror.css?v=2">'
        assets += '<script type="module" src="world-horror-filter.js?v=1"></script>'
    if path == 'collections/winter-midnight.html':
        assets += '<link rel="stylesheet" href="winter.css?v=1"><script type="module" src="winter.js?v=2"></script>'
    with open(path, 'w', encoding='utf8') as output:
        output.write(page(path, en, ru, den, dru, 'og-creepy.jpg', body, path, covers=True)
                     .replace('</head>', assets + '</head>', 1))
    urls.append(BASE + (path if not path.endswith('index.html') else 'collections/'))

def write_collection(tid, kj, en, ru, den, dru, cover, items, count, chapters=None, latest=None):
    grid_class = ' ha-world-posters' if tid == 'world-horror' else ''
    attributes = ''
    if chapters:
        grid_class = ' winter-grid'
        attributes = ' data-chapters="' + html.escape(json.dumps(chapters, ensure_ascii=False)) + '"'
    if latest:
        attributes += ' data-latest="' + html.escape(json.dumps(latest)) + '"'
    count_attribute = ' data-world-count' if tid == 'world-horror' else ''
    body=f'''<div class="ha-collection-feature"><img src="../{cover}" alt="" decoding="async">
<div><div class="k">{L("Подборка","Collection")} · {kj}</div><h1>{L(ru,en)}</h1><p>{L(dru,den)}</p></div></div>
<p class="m"{count_attribute}>{L("Фильмы","Films")} · {count}</p>
<ul class="hub ha-collection-films{grid_class}"{attributes}>{items}</ul>
<div class="rel"><a href="./">{L("← Все подборки","← All collections")}</a> · <a href="../app/#collection/{tid}">{L("Открыть в приложении","Open in the app")}</a></div>'''
    write_page(f'collections/{tid}.html', en + ' (collection)', ru + ' (подборка)', den, dru, body)
    copy=f'<span class="n">{kj} · {count}</span><b>{L(ru,en)}</b>'
    art=cover_card(copy,f'../{cover}',800,300)
    cards.append(f'<li><a href="{tid}.html">{art}</a></li>')

for tid,kj,en,ru,den,dru,hits in out:
    items=''.join('<li><a href="../reviews/%s"><b>%s</b><small>%s%s</small></a></li>'%(
        s,L(html.escape(e[2]),html.escape(e[1])),
        (html.escape(meta[s]['director'])+' · ') if s in meta and meta[s]['director'] else '',
        (str(rating[s]).rstrip('0').rstrip('.')+' / 5 · ' if rating.get(s) else '')+L(html.escape(d[1]),html.escape(d[0])))
        for s,e,d in hits)
    write_collection(tid,kj,en,ru,den,dru,f'app/cov/{tid}.webp',items,len(hits))

with open('data/curated-collections.json', encoding='utf8') as source:
    curated = json.load(source)
with open('data/catalogue.json', encoding='utf8') as source:
    catalogue = json.load(source)
    by_id = {film[0]: film for film in catalogue}
    by_id.update({film[4]: film for film in catalogue if film[4]})
    review_ids = {film[0]: film[4] for film in catalogue}
    catalogue_origins = {
        film[0]: [country[1:3] for country in film[6][1]]
        for film in catalogue if len(film) > 6 and len(film[6]) > 1 and film[6][1]
    }
with open('data/daily.json', encoding='utf8') as source:
    films = {film[0]: film for film in json.load(source)}
with open('data/posters.json', encoding='utf8') as source:
    posters = json.load(source)
world_review_origins = {}
world_ids = set(next((c['films'] for c in curated if c['id'] == 'world-horror'), []))
for path in sorted(glob.glob('scripts/review-batches/batch*.json')):
    with open(path, encoding='utf8') as source:
        for review in json.load(source):
            if review['id'] in world_ids and review.get('country'):
                country = review['country']
                world_review_origins[review['id']] = list(zip(country['en'].split(', '), country['ru'].split(', '), strict=True))
world_filters = {}

def winter_cards(collection):
    ids = collection['films']
    first = [chapter['first'] for chapter in collection['chapters']]
    if first[0] != ids[0] or [item for item in ids if item in first] != first:
        raise ValueError('Winter chapters must start at consecutive groups of films')
    seen = set()
    for film_id in ids:
        _, en, ru, year, review, director, metadata = by_id[film_id]
        identity = metadata[0] or (en.casefold(), year)
        if identity in seen or not year or not director or not metadata[1]:
            raise ValueError(f'Duplicate or incomplete winter film {film_id}')
        seen.add(identity)
        if review and not os.path.isfile(f'reviews/{review}.html'):
            raise ValueError(f'Missing review for {film_id}')
        href = f'../reviews/{review}.html' if review else f'../catalogue/?film={film_id}'
        poster = posters.get(film_id)
        art = (f'<img src="../img/posters/{html.escape(poster)}" alt="" width="400" height="600"'
               ' loading="lazy" decoding="async">') if poster else ''
        countries = [entry[1:3] for entry in metadata[1]]
        regions = html.escape(json.dumps(countries, ensure_ascii=False))
        origin = L(html.escape(', '.join(ru for _, ru in countries)),
                   html.escape(', '.join(en for en, _ in countries)))
        aliases = html.escape(' '.join(filter(None, metadata[3:5])))
        title = L(html.escape(ru), html.escape(en))
        label = 'winter-poster' if poster else 'winter-entry'
        yield (f'<li data-world-film="{film_id}" class="{label}" data-regions="{regions}" data-aliases="{aliases}">'
               f'<a href="{href}">{art}<span><b>{title}</b>'
               f'<small>{year} · {origin} · {html.escape(director)}</small></span></a></li>')

for collection in curated:
    if collection['id'] == 'winter-midnight':
        count = len(collection['films'])
        desc_ru, desc_en = collection['description']
        write_collection(collection['id'], collection['glyph'], collection['en'], collection['ru'],
                         desc_en, desc_ru, collection['cover'], '\n'.join(winter_cards(collection)), count,
                         collection['chapters'], collection.get('latestReviews'))
        # The homepage needs the count without downloading the archive.
        with open('index.html', encoding='utf8') as source:
            home = source.read()
        home, replacements = re.subn(r'<ha-winter-scene(?: data-count="\d+")?>',
                                     f'<ha-winter-scene data-count="{count}">', home)
        if replacements != 1:
            raise ValueError('Expected one winter scene on the homepage')
        with open('index.html', 'w', encoding='utf8') as output:
            output.write(home)
        continue
    items = []
    for film_id in collection['films']:
        _, en, ru, year, director, *_ = films[film_id]
        review = review_ids.get(film_id) or (film_id if os.path.isfile(f'reviews/{film_id}.html') else None)
        href = f'../reviews/{review}.html' if review else f'../?film={film_id}#catalog'
        title = L(html.escape(ru), html.escape(en))
        credits = html.escape(director)
        if collection['id'] == 'world-horror':
            poster = posters.get(film_id)
            art = (f'<img src="../img/posters/{html.escape(poster)}" alt="" width="400" height="600"'
                   ' loading="lazy" decoding="async">') if poster else ''
            countries = world_review_origins.get(film_id) or catalogue_origins.get(film_id, [])
            world_filters[film_id] = [en, ru, year, countries]
            items.append(f'<li data-world-film="{html.escape(film_id)}"><a href="{href}">{art}<span><b>{title}</b><small>{year} · {credits}</small></span></a></li>')
        else:
            items.append(f'<li><a href="{href}"><b>{title}</b><small>{year} · {credits}</small></a></li>')
    desc_ru, desc_en = collection['description']
    write_collection(collection['id'], collection['glyph'], collection['en'], collection['ru'],
                     desc_en, desc_ru, collection['cover'], ''.join(items), len(items))

with open('data/world-horror-filters.json', 'w', encoding='utf8') as output:
    json.dump(world_filters, output, ensure_ascii=False, separators=(',', ':'))
    output.write('\n')

cards=''.join(cards)
hub=f'''<div class="ha-collection-intro"><h1>{L("Подборки","Collections")}</h1>
<p>{L("Выбери тему и найди фильм на вечер.","Choose a theme and find a film for tonight.")}</p>
<a href="../my-lists/">{L("Мои списки","My lists")} <span aria-hidden="true">›</span></a></div>
<ul class="hub ha-collection-grid">{cards}</ul>
<div class="rel"><a href="/horror-aesthetic/reviews/">{L("Все рецензии","All reviews")}</a> · <a href="/horror-aesthetic/">{L("На главную","Back to the site")}</a></div>'''
write_page('collections/index.html','Collections','Подборки','Film collections by theme from the Horror Aesthetic archive.','Подборки фильмов по темам из архива Horror Aesthetic.',hub)
sm=open('sitemap.xml',encoding='utf8').read()
for u in urls:
    if u not in sm:sm=sm.replace('</urlset>',f'<url><loc>{u}</loc></url>\n</urlset>')
open('sitemap.xml','w',encoding='utf8').write(sm)
json.dump({t[0]:[h[0][:-5] for h in t[6]] for t in out},open('data/collections.json','w'),separators=(',',':'))
print({t[0]:len(t[6]) for t in out})
