// Every file is on a map (owner, 14 Dec 2026, open item 21). A file in js/, css/, scripts/ or .github/workflows/, a note
// in docs/ (docs/<name>.md) or a design brief (docs/<name>/brief.md) is named in CLAUDE.md, docs/reading-map.md or a
// docs/session-map*.md file, so the next session can find what it is for. A name counts as written there in full
// (js/app.js), by itself (app.js, when that name is the only file with it), as a folder (js/seasonal/) or as a pattern
// (js/lib/*.js, scripts/nightly-*.mjs, docs/head-chef-decisions-<yyyy-mm>.md). Data files (.json, .enc, lockfiles) and
// tests/ are not checked: CLAUDE.md names neither one by one. Run by the Every file is on a map job of Click tests on every
// pull request, docs only included, so a note that drops a name fails there too. tests/notes-map.test.js checks the logic.
//   node scripts/notes-map.mjs            (from the repo root)

const MAPS = /^(CLAUDE\.md|docs\/reading-map\.md|docs\/session-map[^/]*\.md)$/;

// The files that must be on a map.
export function wanted(files) {
  return files.map(f => String(f).trim()).filter(Boolean).filter(f =>
    /^js\/.+\.js$/.test(f) || /^css\/.+\.css$/.test(f) || /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f) ||
    (/^scripts\/[^/]+$/.test(f) && !/\.(json|enc)$/.test(f)) || /^scripts\/.+\/[^/]+\.(mjs|cjs|js|sh|py)$/.test(f) ||
    (/^docs\/[^/]+\.md$/.test(f) && !MAPS.test(f)) || /^docs\/[^/]+\/brief\.md$/.test(f));
}

// Every path-like name written in the maps: a word with a dot or a slash in it, from backticks, links or plain text.
// Markdown bold (**) is not a pattern, and a route (/r/<id>) is not a file.
export function names(text) {
  const out = new Set();
  for (const m of String(text || '').replace(/\*\*/g, ' ').matchAll(/[A-Za-z0-9_.*<>\/-]*[A-Za-z0-9_*>](?:\/|\.[A-Za-z0-9*]+)[A-Za-z0-9_.*<>\/-]*/g)) {
    // a full stop, dash or underscore stuck to a path in a sentence is not part of it (js/app.js. or _js/app.js_)
    const n = m[0].replace(/^\.\//, '').replace(/^(\.\.\/)+/, '').replace(/^_+/, '').replace(/[._-]+$/, '');
    if (n.length > 1 && !n.startsWith('/')) out.add(n);
  }
  return out;
}

// A top folder named whole (js/, .github/workflows/), or a pattern for a whole top folder (docs/<name>.md, *.md,
// scripts/*.mjs), names no file in it: it is how the maps talk about a kind of file, not a list of them.
const ROOTS = /^(js|css|scripts|docs|tests|\.github|\.github\/workflows|\.claude)$/;
function vague(n) {
  const trail = n.endsWith('/'), parts = n.replace(/\/$/, '').split('/'), last = parts[parts.length - 1], dir = parts.slice(0, -1).join('/');
  // a folder with a * or a placeholder in it (<type>/<short-name>, docs/<name>/brief.md, docs/*-options/) is any folder
  if ((trail ? parts : parts.slice(0, -1)).some(p => /[*<]/.test(p))) return true;
  if (trail) return ROOTS.test(parts.join('/'));
  const whole = /^(\*|<[^>]*>)(\.[A-Za-z0-9*]+)*$/.test(last);   // *, *.js, <name>.md
  return whole && (!dir || ROOTS.test(dir));
}

// * is any name in one folder, <...> any word; a folder (ends in /) names everything under it.
function toRegex(n) {
  const esc = n.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/<[^>/]*>/g, '[^/]+');
  return new RegExp('^' + esc + (n.endsWith('/') ? '' : '$'));
}

// The wanted files no map names. files: every tracked file; texts: {path: contents} of the maps.
export function missing(files, texts) {
  const all = new Set();
  for (const t of Object.values(texts)) for (const n of names(t)) all.add(n);
  const full = [], bare = new Set();
  for (const n of all) {
    if (!n.includes('/')) { if (!/[*<]/.test(n)) bare.add(n); continue; }
    if (vague(n)) continue;
    full.push({ re: toRegex(n) });
    // a link written from inside docs/ (cleaning-options/brief.md) is also tried from docs/
    const d = 'docs/' + n;
    if (!/^(docs|js|css|scripts|tests|\.github|\.claude|venues|kbsnap|icons|art|fonts)\//.test(n) && !vague(d)) full.push({ re: toRegex(d) });
  }
  const want = wanted(files), base = f => f.split('/').pop();
  const count = {};
  for (const f of want) count[base(f)] = (count[base(f)] || 0) + 1;
  return want.filter(f => {
    if (full.some(x => x.re.test(f))) return false;
    // A name by itself counts only when one wanted file has it (brief.md never does).
    if (count[base(f)] === 1 && bare.has(base(f))) return false;
    return true;
  });
}

export async function main() {
  const fs = await import('node:fs'), { execFileSync } = await import('node:child_process');
  // -z and quotePath off: a name with a space or an accent comes through as it is, never quoted and skipped
  const files = execFileSync('git', ['-c', 'core.quotePath=false', 'ls-files', '-z'], { encoding: 'utf8' }).split('\0');
  const texts = {};
  for (const f of files) if (MAPS.test(f)) texts[f] = fs.readFileSync(f, 'utf8');
  const miss = missing(files, texts);
  if (!miss.length) { console.log('Every file is on a map (' + wanted(files).length + ' files).'); return 0; }
  for (const f of miss) console.log('::error file=' + f + ',title=Not on a map::Name ' + f + ' in docs/reading-map.md, CLAUDE.md or docs/session-map.md (what it is for).');
  console.log(miss.length + ' file(s) are on no map: ' + miss.join(', '));
  return 1;
}

// run as a command (also from a folder with a space in its name, or through a link), not when a test imports it
const { fileURLToPath } = await import('node:url'), { realpathSync } = await import('node:fs');
if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) main().then(c => process.exit(c));
