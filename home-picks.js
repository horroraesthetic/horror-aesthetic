// Use the same review slugs as the diary. Social links use catalogue keys.
export const filmKeys = new Map([
  ['suicide-club','suicideclub'],['one-cut-of-the-dead','onecut'],
  ['evil-dead-trap','eviltrap'],['retribution','retribution06'],
  ['thelodge','n2lodge19'],['themedium','n2medium21'],
]);

export function shuffled(rows,seed) {
  const copy=rows.slice();
  for(let i=copy.length-1;i>0;i--) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=seed%(i+1);
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

// Inputs are already shuffled by day. Ties rotate without sending ratings or notes anywhere.
export function forViewer(bySlug,chosen,diary,entries) {
  const weights=new Map();
  function add(feature,strength,source) {
    const signal=weights.get(feature)||{score:0,best:0};
    signal.score+=strength;
    if (strength>signal.best) { signal.best=strength; signal.source=source; }
    weights.set(feature,signal);
  }
  // The diary already resolves the large catalogue for returning viewers.
  // Never use free-form diary titles or notes as recommendation labels.
  function features(row,callback) {
    if (row[4]) callback('dir:'+row[4],2);
    for(const tag of row[6]) callback('tag:'+tag,1);
    const film=diary?.film(row[0]);
    for(const [id] of film?.genres||[]) callback('genre:'+id,0.65);
    for(const [id] of film?.countries||[]) callback('country:'+id,0.15);
  }
  for(const [id,{w,l,r}] of Object.entries(entries)) {
    const strength=l ? 4 : r>=7 ? r-6 : r>0 && r<=4 ? -2 : w && !r ? 0.4 : 0;
    if (!strength) continue;
    const film=diary?.film(id);
    const row=bySlug.get(film?.review||id) || (film && [id,film.en,film.ru,film.year,film.director,null,[]]);
    if (row) features(row,key=>add(key,strength,row));
  }
  const unseen=[],seen=[];
  for(const row of chosen) {
    const state=diary?.get(row[0],entries)||{};
    if (state.w) { seen.push({row}); continue; }
    let score=state.l ? 100 : 0, strongest=0, source, reason;
    function apply(key,factor) {
      const match=weights.get(key);
      if (!match) return;
      const value=factor*Math.sign(match.score)*Math.log1p(Math.abs(match.score));
      score+=value;
      if (value>strongest && match.source!==row) {
        strongest=value;
        source=match.source;
        reason=key.split(':')[0];
      }
    }
    if (weights.size) features(row,apply);
    unseen.push({row,score,source,reason});
  }
  unseen.sort((a,b)=>b.score-a.score);
  // Limit repeats by a single director unless the selected genre is nearly exhausted.
  const picks=[],reserve=[],counts=new Map();
  for(const pick of unseen) {
    const director=pick.row[4];
    const count=counts.get(director)||0;
    (director && count>=2 ? reserve : picks).push(pick);
    counts.set(director,count+1);
  }
  return [...picks,...reserve,...seen].slice(0,12);
}

export async function newestReviews(bySlug) {
  const response=await fetch('feed-reviews.xml',{
    signal:typeof AbortSignal.timeout==='function' ? AbortSignal.timeout(12000) : undefined
  });
  if (!response.ok) throw new Error('Review feed unavailable');
  const xml=new DOMParser().parseFromString(await response.text(),'application/xml');
  const result=new Map();
  for(const item of xml.querySelectorAll('item')) {
    const slug=item.querySelector('link')?.textContent.match(/\/reviews\/([a-z0-9_-]+)\.html$/)?.[1];
    const row=bySlug.get(slug);
    if (row) result.set(slug,{row,date:item.querySelector('pubDate')?.textContent});
    if (result.size===12) break;
  }
  if (!result.size) throw new Error('Missing reviews');
  return [...result.values()];
}

// Only load the full index if activity actually refers to a film outside the daily index.
export async function resolveActivity(data,byKey) {
  const keys=new Set(data.map(item=>item.film_id).filter(id=>id&&!byKey.has(id)));
  if (!keys.size) return;
  const {loadCatalogue}=await import('./film-library.js?v=4');
  for(const f of await loadCatalogue()) {
    if (keys.has(f.id)) byKey.set(f.id,[f.review||f.id,f.en,f.ru,f.year,f.director,null,[]]);
  }
}
