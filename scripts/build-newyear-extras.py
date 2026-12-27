"""Builds omikuji/ and marathon/ (New Year extras) and lists them in the sitemap."""
import json, os, datetime
from pathlib import Path
R = Path(__file__).resolve().parent.parent
B = 'https://horroraesthetic.github.io/horror-aesthetic/'
titles = {u.split('/')[-1][:-5]: (r, e) for u, e, r, k, *_ in json.loads((R/'data/search-index.json').read_text()) if k == 'review'}

def film(i):
    p = f'img/posters/{i}.webp'
    return {'ru': titles[i][0], 'en': titles[i][1], 'url': f'../reviews/{i}.html', 'img': '../' + p if (R/p).exists() else ''}

def L(ru, en, tag='span'):
    return f'<{tag} class="l-ru">{ru}</{tag}><{tag} class="l-en">{en}</{tag}>'

CSS = '''<style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;background:radial-gradient(120% 60% at 50% 0,#1b2a44,#070e18 70%) fixed,#070e18;color:#f3ead9;font:16px/1.55 system-ui,sans-serif}
main{max-width:520px;margin:0 auto;padding:18px 16px 90px;text-align:center}
h1{font:700 34px/1.1 Georgia,serif;margin:18px 0 8px;text-wrap:balance}h2{font:700 22px/1.2 Georgia,serif;margin:30px 0 10px}
a{color:#ffd58a}.top{display:flex;justify-content:space-between;align-items:center}
button,.btn{font:700 15px system-ui,sans-serif;min-height:46px;padding:10px 18px;border-radius:10px;border:1px solid rgba(255,213,138,.45);background:transparent;color:#f3ead9;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
.main{background:linear-gradient(180deg,#ffe2a8,#e9b566);color:#2a1605;border-color:#ffe2a8;width:100%}
.card{background:#f6ecd8;color:#2a1605;border-radius:14px;padding:22px 18px;margin:18px 0;box-shadow:0 18px 50px rgba(0,0,0,.55),inset 0 0 0 2px #a50f1b,inset 0 0 0 6px #f6ecd8,inset 0 0 0 7px #a50f1b}
.card a{color:#8c0d17}.rank{font:700 56px/1 serif;color:#a50f1b}.card img{width:150px;border-radius:8px;display:block;margin:12px auto}
.row{display:flex;gap:10px}.row>*{flex:1}
ol{list-style:none;padding:0;margin:0;text-align:left}
li{display:flex;gap:12px;align-items:center;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:10px;margin:8px 0}
li img{width:56px;height:80px;object-fit:cover;border-radius:6px}li time{font:700 18px ui-monospace,monospace;color:#ffd58a;min-width:58px}li small{display:block;opacity:.7}
li.toast{justify-content:center;border-color:rgba(255,213,138,.6);color:#ffd58a}
html:not([lang=en]) .l-en{display:none}html[lang=en] .l-ru{display:none}
</style>'''

def page(path, ru, en, desc, body, js=''):
    html = f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#070e18">
<title>{ru} / {en} · HORROR AESTHETIC</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{ru} · HORROR AESTHETIC">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{B}express/carriage.webp">
<link rel="canonical" href="{B}{path}/">
<link rel="icon" href="../favicon-48.png">
{CSS}
</head>
<body>
<main>
<div class="top"><a href="../">← {L('На главную','Home')}</a><button id="lang" type="button">EN</button></div>
{body}
</main>
<script>
(function(){{var h=document.documentElement,b=document.getElementById("lang");
function set(l){{h.lang=l;b.textContent=l==="ru"?"EN":"RU";try{{localStorage.setItem("ha-lang",l)}}catch(e){{}}}}
var s;try{{s=localStorage.getItem("ha-lang")}}catch(e){{}}set(s==="en"?"en":"ru");
b.onclick=function(){{set(h.lang==="ru"?"en":"ru");document.dispatchEvent(new Event("lang"))}};}})();
{js}
</script>
</body>
</html>
'''
    (R/path/'index.html').write_text(html)

# rank, russian, english, film
F = [
 ('大吉','Год, когда ты перестанешь бояться тёмного коридора. Коридор это заметит.','The year you stop fearing the dark hallway. The hallway will notice.','shining'),
 ('大吉','Тебя ждёт дорога и хорошие попутчики. Выбирай вагон с умом.','A journey with good company awaits. Choose your carriage wisely.','traintobusan'),
 ('大吉','Интуиция в этом году не подведёт. Если она говорит «уходи», уходи.','Your instinct will not fail you. When it says leave, leave.','getout'),
 ('大吉','Ты найдёшь друзей, с которыми не страшно спускаться куда угодно.','You will find friends you can follow anywhere underground.','descent'),
 ('大吉','Старая вещь принесёт удачу. Только сначала спроси, чья она была.','An old object brings luck. Ask whose it was first.','kwaidan'),
 ('中吉','Дом станет уютнее. Даже если в нём есть кто-то ещё.','Home grows cosier, even if someone else lives there.','others'),
 ('中吉','Тишина принесёт тебе больше, чем громкие слова.','Silence will bring you more than loud words.','quietplace'),
 ('中吉','Подарок окажется с характером. Прочитай инструкцию.','A gift will have a temper. Read the instructions.','gremlins'),
 ('中吉','Ты увидишь то, что другие пропустили. Присмотрись дважды.','You will see what others miss. Look twice.','sixthsense'),
 ('中吉','Яркий год: больше цвета, музыки и странных знакомств.','A vivid year of colour, music and strange acquaintances.','suspiria'),
 ('中吉','Праздники сведут тебя с большой и очень дружной компанией.','The holidays bring you a very close-knit crowd.','midsommar'),
 ('小吉','Звонок из прошлого. Ответить или нет, решай сам.','A call from the past. Answering is up to you.','blackxmas'),
 ('小吉','Не пересылай сомнительные видео, и год пройдёт спокойно.','Forward no suspicious videos and the year will be calm.','ringu'),
 ('小吉','Перемены начнутся дома. Семейный разговор откладывать не стоит.','Change starts at home. Have that family talk.','hereditary'),
 ('小吉','Маленький страх окажется поводом вырасти.','A small fear will turn into a reason to grow.','babadook'),
 ('吉','Ты будешь знать правила жанра, и это тебя спасёт.','Knowing the rules of the genre will save you.','scream'),
 ('吉','Новый коллектив. Приглядись, кто здесь настоящий.','A new team. Check who is for real.','thing'),
 ('吉','Космические амбиции сбудутся. Карантин соблюдай.','Big ambitions come true. Respect the quarantine.','alien'),
 ('吉','Год позовёт в лес, к тишине и свободе.','The year calls you to the woods, to quiet and freedom.','witch'),
 ('吉','Переезд или ремонт. Проверь подвал заранее.','A move or renovation. Check the cellar early.','conjuring'),
 ('末吉','Начало будет медленным, зато финал удивит всех.','A slow start, an ending that surprises everyone.','audition'),
 ('末吉','Бабушкин дом ждёт в гости. Пианино не трогай.','An old relative’s house awaits. Leave the piano alone.','hausu'),
 ('凶','Не заходи в дом, о котором все молчат. Тогда всё будет хорошо.','Skip the house nobody talks about and all will be well.','juon'),
 ('凶','Не сворачивай в незнакомый мотель. Всё остальное сложится.','Avoid unfamiliar motels. The rest will work out.','psycho'),
]
RANKS = {'大吉':('великая удача','great blessing'),'中吉':('удача','good blessing'),'小吉':('малая удача','small blessing'),'吉':('добрый знак','blessing'),'末吉':('удача в конце','late blessing'),'凶':('осторожно','beware')}
data = [{'k':k,'kr':RANKS[k][0],'ke':RANKS[k][1],'ru':ru,'en':en,'f':film(f)} for k,ru,en,f in F]

page('omikuji','Омикудзи 2027','Omikuji 2027','Японское новогоднее предсказание с фильмом ужасов на 2027 год. Тяни и делись с друзьями.',
 L('Омикудзи 2027','Omikuji 2027','h1')+L('Встряхни коробку и вытяни предсказание на год. К нему выпадет твой фильм.','Shake the box and draw your fortune for the year. A film comes with it.','p')+
 f'''<button id="draw" class="main" type="button">{L('Тянуть предсказание','Draw a fortune')}</button>
<div id="card" class="card" hidden aria-live="polite"></div>
<div class="row"><button id="share" type="button" hidden>{L('Поделиться','Share')}</button></div>''',
 '''var D='''+json.dumps(data,ensure_ascii=False)+''';
var card=document.getElementById("card"),draw=document.getElementById("draw"),share=document.getElementById("share"),cur=-1;
function show(){if(cur<0)return;var d=D[cur],r=document.documentElement.lang==="ru";
card.innerHTML='<div class="rank">'+d.k+'</div><b>'+(r?d.kr:d.ke)+'</b><p>'+(r?d.ru:d.en)+'</p><small>'+(r?"Твой фильм на 2027":"Your film for 2027")+'</small>'+(d.f.img?'<img src="'+d.f.img+'" alt="" width="150" height="225">':'')+'<a href="'+d.f.url+'">'+(r?d.f.ru:d.f.en)+'</a>';
card.hidden=share.hidden=false;draw.querySelector(".l-ru").textContent="Тянуть ещё раз";draw.querySelector(".l-en").textContent="Draw again"}
draw.onclick=function(){var n;do{n=Math.floor(Math.random()*D.length)}while(n===cur);cur=n;history.replaceState(null,"","#"+(n+1));show();
if(!matchMedia("(prefers-reduced-motion:reduce)").matches)card.animate([{transform:"translateY(-18px) rotate(-3deg)",opacity:0},{transform:"none",opacity:1}],{duration:450,easing:"ease-out"})};
share.onclick=function(){var d=D[cur],r=document.documentElement.lang==="ru",url=location.href,text=(r?"Моё омикудзи на 2027: ":"My 2027 omikuji: ")+d.k+" — "+(r?d.ru+" Мой фильм: "+d.f.ru:d.en+" My film: "+d.f.en);
if(navigator.share)navigator.share({title:"Омикудзи 2027",text:text,url:url}).catch(function(){});
else if(navigator.clipboard)navigator.clipboard.writeText(text+" "+url).then(function(){share.textContent=r?"Скопировано":"Copied"})};
document.addEventListener("lang",show);
var h=+location.hash.slice(1);if(h>0&&h<=D.length){cur=h-1;show()}''')

# name, note, items: (start, film, minutes) or None for midnight
M = [
 (('Уютный страх','Cosy frights'),('Для компании и тех, кто боится не слишком сильно.','For a group, and for the easily spooked.'),
  [('19:30','gremlins',106),('21:35','n2krampus15',98),None,('00:20','blackxmas',98)]),
 (('Холод и снег','Cold and snow'),('Три большие зимние картины.','Three big winter films.'),
  [('19:00','thing',109),('21:10','letmein',110),None,('00:20','shining',144)]),
 (('До рассвета','Until dawn'),('Для тех, кто не собирается спать.','For those who will not sleep.'),
  [('19:00','rare-exports-2010',84),('20:45','dead-snow-2009',91),None,('00:20','n2days30_07',113),('02:30','thelodge',108)]),
]
def item(x):
    if x is None: return f'<li class="toast">🥂 {L("Полночь. Бокалы и мандарины","Midnight. Glasses and tangerines")}</li>'
    t,i,m = x; f = film(i)
    end = (datetime.datetime.strptime(t,'%H:%M')+datetime.timedelta(minutes=m)).strftime('%H:%M')
    img = f'<img src="{f["img"]}" alt="" loading="lazy">' if f['img'] else ''
    return f'<li><time>{t}</time>{img}<div><a href="{f["url"]}">{L(f["ru"],f["en"])}</a><small>{L(f"{m} мин · до {end}",f"{m} min · ends {end}")}</small></div></li>'
page('marathon','Новогодний киномарафон','New Year horror marathon','Готовое расписание хорроров на ночь 31 декабря: три маршрута с временем начала каждого фильма.',
 L('Ночь 31-го','New Year’s Eve','h1')+L('Выбери маршрут. Время начала уже посчитано, между фильмами есть перерывы.','Pick a route. Start times are worked out, with breaks in between.','p')+
 ''.join(L(n[0],n[1],'h2')+L(d[0],d[1],'p')+'<ol>'+''.join(item(x) for x in items)+'</ol>' for n,d,items in M)+
 f'<p><a class="btn" href="../omikuji/">{L("Вытянуть омикудзи на 2027","Draw your 2027 omikuji")}</a></p>')

s = (R/'sitemap.xml').read_text()
for p in ('omikuji','marathon'):
    u = f'{B}{p}/'
    if u not in s: s = s.replace('</urlset>', f'<url><loc>{u}</loc><lastmod>{datetime.date.today()}</lastmod></url>\n</urlset>')
(R/'sitemap.xml').write_text(s)
