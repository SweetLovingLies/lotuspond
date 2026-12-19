import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const MIN_BYTES = 150 * 1024;
const FULL_W = 2400, THUMB_W = 800, QUALITY = 80;
const skipDirs = new Set(['devStuff', '.git', 'node_modules']);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

const rel = p => path.relative(root, p).split(path.sep).join('/');
const files = walk(root);
const images = files.filter(f => /\.(png|jpe?g)$/i.test(f) && fs.statSync(f).size >= MIN_BYTES);
const texts = files.filter(f => /\.(html|css|js)$/i.test(f) && !/\.min\.js$/i.test(f));
const textData = new Map(texts.map(f => [f, fs.readFileSync(f, 'utf8')]));

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const forms = r => [...new Set([r, encodeURI(r)])];
const anyRef = r => new RegExp(forms(r).map(esc).join('|'), 'gi');

const toAssetRel = src => {
  const i = src.toLowerCase().indexOf('assets/');
  return i < 0 ? null : decodeURI(src.slice(i));
};

const thumbWanted = new Set();
const fancyImg = /(<a\b[^>]*data-fancybox[^>]*>\s*<img\b[^>]*?\bsrc=")([^"]+)(")/gi;
for (const [f, t] of textData) {
  if (!/\.html$/i.test(f)) continue;
  for (const m of t.matchAll(fancyImg)) {
    const r = toAssetRel(m[2]);
    if (r) thumbWanted.add(r.toLowerCase());
  }
}

const ffmpeg = (src, dst, w) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src,
  '-vf', `scale='min(${w},iw)':-2`, '-c:v', 'libwebp', '-quality', String(QUALITY), '-compression_level', '6', dst]);

let before = 0, after = 0;
const done = [], skipped = [], unreferenced = [];
for (const img of images) {
  const r = rel(img);
  const referenced = [...textData.values()].some(t => anyRef(r).test(t));
  if (!referenced) { unreferenced.push(r); continue; }
  const base = img.replace(/\.(png|jpe?g)$/i, '');
  const full = base + '.webp', thumb = base + '-thumb.webp';
  ffmpeg(img, full, FULL_W);
  const size = fs.statSync(img).size, fullSize = fs.statSync(full).size;
  if (fullSize >= size) { fs.unlinkSync(full); skipped.push(r); continue; }
  let thumbRel = null;
  if (thumbWanted.has(r.toLowerCase())) { ffmpeg(img, thumb, THUMB_W); thumbRel = rel(thumb); }
  before += size; after += fullSize;
  done.push({ r, fullRel: rel(full), thumbRel, size, fullSize, thumbSize: thumbRel ? fs.statSync(thumb).size : 0 });
}

for (const [f, t0] of textData) {
  let t = t0;
  for (const d of done) {
    const pick = src => {
      const ar = toAssetRel(src);
      return ar && ar.toLowerCase() === d.r.toLowerCase();
    };
    if (d.thumbRel && /\.html$/i.test(f)) {
      t = t.replace(fancyImg, (all, a, src, c) => pick(src) ? a + src.replace(anyRef(d.r), d.thumbRel) + c : all);
    }
    t = t.replace(anyRef(d.r), d.fullRel);
  }
  if (t !== t0) { fs.writeFileSync(f, t, 'utf8'); textData.set(f, t); }
}

const stillUsed = [];
for (const d of done) {
  if ([...textData.values()].some(t => anyRef(d.r).test(t))) { stillUsed.push(d.r); continue; }
  const dest = path.join(root, 'devStuff', 'originalImages', d.r);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.renameSync(path.join(root, d.r), dest);
}

const kb = n => (n / 1024).toFixed(0) + ' KB';
for (const d of done) console.log(`${kb(d.size).padStart(8)} -> ${kb(d.fullSize).padStart(7)}${d.thumbRel ? ' (thumb ' + kb(d.thumbSize) + ')' : ''}  ${d.r}`);
console.log(`\nConverted ${done.length}: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB (full versions)`);
console.log(`Thumbnails: ${done.filter(d => d.thumbRel).length}`);
if (skipped.length) console.log('WebP not smaller, left as is:', skipped);
if (stillUsed.length) console.log('Original still referenced, left in place:', stillUsed);
if (unreferenced.length) console.log('Not referenced by any page, untouched:', unreferenced);
