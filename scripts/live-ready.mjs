/*
  Wait for the published site before the live click tests (14 Dec 2026, docs/site-publishing.md, docs/flaky-tests.md).
  On 14 Dec a live run failed safe-text.test.js because GitHub Pages answered 503 for a guide picture shortly after a
  publish: neither the test nor the book was at fault. Live click tests now run this first, once, in their gate job:
    node scripts/live-ready.mjs <site address> [--root <folder>] [--compare] [--sha <commit>]
                                [--files a,b,c] [--limit-ms 240000] [--every-ms 10000]
  It asks the site for a few of the book's own files (index.html, sw.js, js/app.js, js/prep.js and the first guide
  picture in the folder) until every one answers 200. With --compare each answer must also be, byte for byte, the file
  in --root (the commit just published, checked out): the book carries no version number or build id, so the files'
  contents are the version. Each try asks with its own ?ready=<run>.<try>, new for every run and every try, so the
  CDN has no copy of that address to answer from. Short spaced tries, within a bounded total time; then it fails with a ::error that says which file
  did not answer, so no test runs against a half-published site.
  Plain node (fetch), no dependency, reads only. No secret is read or printed.
*/
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { isServed } = require('./site-files.cjs');

export const FIXED_FILES = ['index.html', 'sw.js', 'js/app.js', 'js/prep.js'];

// The files to ask for: the fixed ones and the first guide picture the site serves (picked from the folder, so a
// renamed picture never makes the wait fail for ever).
export function pickFiles(root) {
  let pics = [];
  try { pics = fs.readdirSync(path.join(root, 'guides')).filter(f => /\.png$/i.test(f)).sort().map(f => 'guides/' + f).filter(isServed); } catch (e) {}
  return FIXED_FILES.concat(pics.slice(0, 1));
}

const hash = buf => crypto.createHash('sha256').update(buf).digest('hex');

// One try: every file at once. Returns what is not ready yet, one short line a file.
async function look(o, n) {
  return (await Promise.all(o.files.map(async f => {
    const url = new URL(f, o.base); url.searchParams.set('ready', o.run + '.' + n);
    let r, body;
    try {
      r = await o.fetch(url, { redirect: 'follow', cache: 'no-store', headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(o.askMs) });
      body = Buffer.from(await r.arrayBuffer());
    } catch (e) { return f + ' did not answer (' + (e && e.name === 'TimeoutError' ? 'no answer in ' + Math.round(o.askMs / 1000) + ' s' : 'no connection') + ')'; }
    if (r.status !== 200) return f + ' answered HTTP ' + r.status;
    if (o.want && hash(body) !== o.want[f]) return f + ' is a different version than ' + (o.sha || 'this commit');
    return '';
  }))).filter(Boolean);
}

/*
  o: base (the site address), files, root (the folder to compare with), compare, sha (only for the words),
     limitMs (the whole wait), everyMs (between tries), askMs (one answer), and for tests fetch, sleep, clock, log.
  Resolves { ok, tries, ms, miss }.
*/
export async function waitReady(o) {
  o = Object.assign({ limitMs: 240000, everyMs: 10000, fetch: globalThis.fetch, log: () => {}, clock: () => Date.now(),
    sleep: ms => new Promise(r => setTimeout(r, ms)) }, o);
  if (!o.askMs) o.askMs = Math.min(15000, o.limitMs);
  if (!o.run) o.run = o.clock().toString(36) + Math.random().toString(36).slice(2, 6);
  if (o.compare) {
    o.want = {};
    for (const f of o.files) o.want[f] = hash(fs.readFileSync(path.join(o.root, f)));
  }
  const start = o.clock(), deadline = start + o.limitMs;
  for (let n = 1; ; n++) {
    const miss = await look(o, n);
    if (!miss.length) return { ok: true, tries: n, ms: o.clock() - start, miss };
    o.log('Try ' + n + ': ' + miss.join('; ') + '.');
    if (o.clock() + o.everyMs >= deadline) return { ok: false, tries: n, ms: o.clock() - start, miss };
    await o.sleep(o.everyMs);
  }
}

function args(argv) {
  const a = { base: '', root: '.', compare: false, sha: '', files: null, limitMs: 240000, everyMs: 10000 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = () => argv[++i];
    if (k === '--root') a.root = v();
    else if (k === '--compare') a.compare = true;
    else if (k === '--sha') a.sha = String(v() || '').slice(0, 7);
    else if (k === '--files') a.files = String(v() || '').split(',').filter(Boolean);
    else if (k === '--limit-ms') a.limitMs = +v();
    else if (k === '--every-ms') a.everyMs = +v();
    else if (!a.base && !k.startsWith('--')) a.base = k;
    else throw new Error('Unknown argument ' + k);
  }
  if (!/^https?:\/\//.test(a.base)) throw new Error('Give the site address first, like https://example.github.io/book/');
  if (!a.base.endsWith('/')) a.base += '/';
  if (!(a.limitMs > 0) || !(a.everyMs > 0)) throw new Error('--limit-ms and --every-ms are milliseconds, more than 0');
  return a;
}

async function main() {
  let a;
  try { a = args(process.argv.slice(2)); } catch (e) { console.log('::error title=Published site not checked::' + e.message); process.exit(2); }
  a.files = a.files || pickFiles(a.root);
  const sha = a.sha ? ' ' + a.sha : '';
  console.log('Waiting for ' + a.base + ' to answer for ' + a.files.join(', ') + (a.compare ? ', as the commit' + sha + ' just published' : '') +
    ' (up to ' + Math.round(a.limitMs / 1000) + ' s, a try every ' + Math.round(a.everyMs / 1000) + ' s).');
  let r;
  try { r = await waitReady(Object.assign({}, a, { log: m => console.log(m) })); } catch (e) { console.log('::error title=Published site not checked::' + e.message); process.exit(2); }
  const secs = Math.round(r.ms / 1000);
  if (r.ok) {
    console.log('The published site answers' + (a.compare ? ' and serves' + (sha || ' this commit') : '') + ': ' + a.files.length + ' files, ' + r.tries + ' tr' + (r.tries === 1 ? 'y' : 'ies') + ', ' + secs + ' s.');
    return;
  }
  const newer = r.miss.some(m => / is a different version than /.test(m)) ? ' A newer publish may have replaced it: its own Live click tests run follows it.' : '';
  console.log('::error title=Published site not ready::The published site did not answer in ' + Math.round(a.limitMs / 1000) + ' s (' + r.tries + ' tries): ' +
    r.miss.join('; ') + '.' + newer + ' No live tests ran against a half-published site. Run Live click tests again from the Actions tab once it answers.');
  process.exit(1);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
