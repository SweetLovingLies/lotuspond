// Writes the shared partials in devStuff/partials/ into every page, between marker comments:
//
//   <!-- stamp:header -->
//   ...replaced on every run...
//   <!-- /stamp:header -->
//
// The opening marker can carry flags: <!-- stamp:footer pondhint nav=portfolio -->
//   name         turns on {{#name}}...{{/name}} blocks and turns off {{^name}}...{{/name}} blocks
//   absroot      {{root}} becomes / instead of a relative path (for pages served at any URL, like the 404)
//   nav=<key>    which nav link gets aria-current (default: the file name, or "portfolio" under portfolioProjects/)
// {{root}} becomes the relative path from the page to the site root, so links work from any folder.
//
// Run from lotuspond/:
//   node devStuff/siteTools/stamp.mjs            stamp every page
//   node devStuff/siteTools/stamp.mjs --check    list pages that are out of date, exit 1 if any
//   node devStuff/siteTools/stamp.mjs about.html only the pages named

import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, basename, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const partialsDir = join(siteRoot, 'devStuff', 'partials');
const skipDirs = new Set(['devStuff', 'node_modules', '.git']);

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const named = args.filter(a => !a.startsWith('--'));

function findPages(dir) {
    const pages = [];
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) {
            if (!skipDirs.has(entry)) pages.push(...findPages(full));
        } else if (entry.endsWith('.html')) {
            pages.push(full);
        }
    }
    return pages;
}

const partialCache = new Map();
function partial(name) {
    if (!partialCache.has(name)) {
        const file = join(partialsDir, `${name}.html`);
        if (!existsSync(file)) throw new Error(`no partial named "${name}" (looked for ${relative(siteRoot, file)})`);
        partialCache.set(name, readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
    }
    return partialCache.get(name);
}

function render(template, { root, nav, flags }) {
    return template
        .replace(/[ \t]*\{\{([#^])([\w-]+)\}\}\n?([\s\S]*?)[ \t]*\{\{\/\2\}\}\n?/g, (_, kind, flag, body) =>
            (kind === '#') === flags.has(flag) ? body : '')
        .replace(/\{\{root\}\}/g, root)
        .replace(/\{\{current:([\w-]+)\}\}/g, (_, key) => (key === nav ? ' aria-current="page"' : ''));
}

function stampPage(file) {
    const original = readFileSync(file, 'utf8');
    const eol = original.includes('\r\n') ? '\r\n' : '\n';
    const text = original.replace(/\r\n/g, '\n');
    const rel = relative(siteRoot, file);
    const depth = rel.split(sep).length - 1;
    const root = '../'.repeat(depth);
    const defaultNav = rel.startsWith('portfolioProjects' + sep) || rel.startsWith('projects' + sep) ? 'portfolio' : basename(file, '.html');

    let count = 0;
    const marker = /^([ \t]*)<!-- stamp:([\w-]+)((?:[ \t]+[\w=-]+)*)[ \t]*-->\n[\s\S]*?^[ \t]*<!-- \/stamp:\2 -->/gm;
    const stamped = text.replace(marker, (_, indent, name, flagText) => {
        count++;
        const words = flagText.trim().split(/\s+/).filter(Boolean);
        const navWord = words.find(w => w.startsWith('nav='));
        const flags = new Set(words.filter(w => !w.startsWith('nav=')));
        const body = render(partial(name), { root: flags.has("absroot") ? "/" : root, nav: navWord ? navWord.slice(4) : defaultNav, flags })
            .replace(/\n+$/, '')
            .split('\n')
            .map(line => (line.trim() ? indent + line : ''))
            .join('\n');
        return `${indent}<!-- stamp:${name}${flagText} -->\n${body}\n${indent}<!-- /stamp:${name} -->`;
    });

    const opens = (text.match(/<!-- stamp:[\w-]+/g) || []).length;
    if (opens !== count) throw new Error(`${rel}: ${opens - count} stamp marker(s) without a matching close`);

    const out = stamped.replace(/\n/g, eol);
    return { rel, count, changed: out !== original, out };
}

const pages = named.length ? named.map(p => join(siteRoot, p)) : findPages(siteRoot);
let stale = 0;
let failed = 0;
for (const file of pages) {
    try {
        const { rel, count, changed, out } = stampPage(file);
        if (!count) continue;
        if (!changed) continue;
        stale++;
        if (checkOnly) {
            console.log(`out of date: ${rel}`);
        } else {
            writeFileSync(file, out, 'utf8');
            console.log(`stamped: ${rel} (${count} part${count === 1 ? '' : 's'})`);
        }
    } catch (err) {
        failed++;
        console.error(`error: ${err.message}`);
    }
}

if (!stale && !failed) console.log('All stamped pages are up to date.');
process.exit(failed || (checkOnly && stale) ? 1 : 0);
