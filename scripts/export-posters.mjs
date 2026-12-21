// Publish four illustrated covers in reading order from one 2x2 sheet.
// node scripts/export-posters.mjs artwork.png slug1 slug2 slug3 slug4
// Requires ImageMagick 7 and DejaVu Serif Bold. Keep lettering inside each panel.
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';

const [sheet, ...ids] = process.argv.slice(2);
if (!sheet || ids.length !== 4 || new Set(ids).size !== 4 ||
    ids.some(id => !/^[a-z0-9_-]+$/.test(id))) {
  throw new Error('Expected one portrait sheet and four distinct film IDs');
}
const paths = ids.map(id => new URL('../img/posters/' + id + '-archive.webp', import.meta.url));
if (paths.some(path => existsSync(path))) throw new Error('An archive cover already exists');
const run = args => execFileSync('magick', args);
if (String(run(['identify', '-format', '%wx%h', sheet])) !== '1024x1536') {
  throw new Error('Expected a 1024x1536 sheet');
}
// Reserve a separate typeset credit below the artwork, even when the title
// reaches the bottom of the illustration. The credit travels with the WebP.
const covers = ids.map((_, n) => run([
  sheet, '-crop', '508x762+' + (2 + n % 2 * 512) + '+' + (3 + Math.floor(n / 2) * 768),
  '+repage', '-resize', '400x600', '-gravity', 'South', '-extent', '400x565',
  '(', '-size', '400x35', 'xc:#09080b', '-gravity', 'center',
  '-fill', '#d23742', '-draw', 'polygon 41,12 46,17 41,22 36,17 polygon 359,12 364,17 359,22 354,17',
  '-font', 'DejaVu-Serif-Bold', '-pointsize', '19', '-kerning', '2.7',
  '-fill', '#f9e6c6', '-annotate', '+0+0', 'HORROR AESTHETIC', ')',
  '-append', '-strip', '-quality', '90', '-define', 'webp:method=6', 'webp:-',
]));
covers.forEach((bytes, i) => writeFileSync(paths[i], bytes, {flag: 'wx'}));
