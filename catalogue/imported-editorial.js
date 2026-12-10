const base = '/horror-aesthetic/';
let notesPromise;

export function loadImportedEditorial() {
  notesPromise ||= fetch(base + 'data/imported-editorial.json').then(response => {
    if (!response.ok) throw new Error('Film notes unavailable');
    return response.json();
  }).catch(() => {
    notesPromise = null;
    return {};
  });
  return notesPromise;
}

export function importedCover(filmId, notes) {
  const cover = notes[filmId]?.cover;
  return /^wd[1-9]\d*$/.test(filmId) && cover === filmId + '.webp' ?
    base + 'img/imported-covers/' + cover : '';
}

export function renderImportedFacts(host, record, language) {
  if (!record || !/^\d{4}-\d{2}-\d{2}$/.test(record.release) || !/^Q[1-9]\d*$/.test(record.source)) return;
  const released = new Date(record.release + 'T00:00:00Z');
  if (!Number.isFinite(released.getTime())) return;
  const t = (ru, en) => language === 'ru' ? ru : en;
  const section = document.createElement('section');
  section.className = 'wc-film-facts';
  const heading = document.createElement('h2');
  heading.textContent = t('Сведения о фильме', 'Film facts');
  const list = document.createElement('dl');
  const date = new Intl.DateTimeFormat(language, {dateStyle:'long', timeZone:'UTC'}).format(released);
  const rows = [[t('Дата релиза', 'Release date'), date]];
  if (Number.isInteger(record.minutes) && record.minutes > 0) rows.push([
    t('Хронометраж', 'Runtime'), record.minutes + t(' мин', ' min'),
  ]);
  if (Array.isArray(record.languages) && record.languages.length) rows.push([
    t('Язык оригинала', 'Original language'),
    record.languages.map(labels => t(labels[1], labels[0])).join(' · '),
  ]);
  for (const [label, value] of rows) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    row.append(term, detail);
    list.append(row);
  }
  const links = document.createElement('div');
  links.className = 'wc-fact-sources';
  for (const [label, href] of [
    ['Wikidata', 'https://www.wikidata.org/wiki/' + record.source],
    ...(/^tt\d{7,12}$/.test(record.imdb) ? [['IMDb', 'https://www.imdb.com/title/' + record.imdb + '/']] : []),
  ]) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    links.append(link);
  }
  section.append(heading, list, links);
  host.append(section);
}
