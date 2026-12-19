import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const walk = (d, o = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['devStuff', '.git', 'node_modules'].includes(e.name)) continue;
    const p = path.join(d, e.name);
    e.isDirectory() ? walk(p, o) : o.push(p);
  }
  return o;
};
const all = walk(root);
const exists = new Set(all.map(f => path.relative(root, f).split(path.sep).join('/').toLowerCase()));
const exact = new Set(all.map(f => path.relative(root, f).split(path.sep).join('/')));
const re = /assets\/[^"'()<>\n]*?\.(png|jpe?g|gif|webp|svg|ico)/gi;
let missing = 0, caseOff = 0, total = 0;
for (const f of all.filter(f => /\.(html|css|js)$/i.test(f) && !/\.min\.js$/i.test(f))) {
  const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(re)) {
    total++;
    let r; try { r = decodeURI(m[0]); } catch { r = m[0]; }
    if (!exists.has(r.toLowerCase())) { missing++; console.log('MISSING', path.relative(root, f), r); }
    else if (!exact.has(r)) { caseOff++; console.log('CASE', path.relative(root, f), r); }
  }
}
console.log(`${total} image refs, ${missing} missing, ${caseOff} case mismatches`);
