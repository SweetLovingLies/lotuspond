// Color-blind versions of the logos and decor SVGs. Run from lotuspond/: node devStuff/imageTools/cvArt.mjs
// Reads the brand fills from css/tokens.css and each palette from css/a11y.css, writes <name>-<cv>.svg
// beside each source, and rewrites the swap rules between the cv-art markers in css/a11y.css.
// Rerun after changing a palette or one of these SVGs.
import fs from 'node:fs';

const sources = [
  'assets/Branding/LPC-horizontal-light.svg',
  'assets/Branding/LPC-horizontal-dark.svg',
  'assets/Branding/LPC-stacked-light.svg',
  'assets/Branding/LPC-stacked-dark.svg',
  'assets/decor/SunriseFan.svg',
  'assets/decor/pond-lotus-light.svg',
  'assets/decor/pond-lotus-dark.svg',
];
const fills = ['pink', 'green', 'sun', 'pond'];

const tokens = fs.readFileSync('css/tokens.css', 'utf8');
const base = Object.fromEntries(fills.map(k => [k, tokens.match(new RegExp(`--${k}:\\s*(#[0-9A-Fa-f]{6})`))[1]]));

const a11yPath = 'css/a11y.css';
let a11y = fs.readFileSync(a11yPath, 'utf8');
const palettes = {};
for (const m of a11y.matchAll(/:root\[data-cv="(\w+)"\]\s*\{([^}]*--pink[^}]*)\}/g)) {
  palettes[m[1]] = Object.fromEntries(fills.map(k => [k, m[2].match(new RegExp(`--${k}:\\s*(#[0-9A-Fa-f]{6})`))[1]]));
}

const rules = [];
for (const src of sources) {
  const svg = fs.readFileSync(src, 'utf8');
  for (const [cv, pal] of Object.entries(palettes)) {
    let out = svg;
    for (const k of fills) out = out.replace(new RegExp(base[k], 'gi'), pal[k]);
    const dest = src.replace(/\.svg$/, `-${cv}.svg`);
    fs.writeFileSync(dest, out);
    const name = src.split('/').pop();
    rules.push(`:root[data-cv="${cv}"] img[src$="/${name}"] { content: url("../${dest}"); }`);
  }
}

const start = '/* cv-art:start (written by devStuff/imageTools/cvArt.mjs) */';
const end = '/* cv-art:end */';
const block = `${start}\n${rules.join('\n')}\n${end}`;
const at = a11y.indexOf(start);
a11y = at === -1
  ? a11y.replace(/(:root\[data-cv="gray"\][^\n]*\n)/, `$1\n${block}\n`)
  : a11y.slice(0, at) + block + a11y.slice(a11y.indexOf(end) + end.length);
fs.writeFileSync(a11yPath, a11y);
console.log(`${sources.length} SVGs x ${Object.keys(palettes).length} palettes written; ${rules.length} swap rules in ${a11yPath}`);
