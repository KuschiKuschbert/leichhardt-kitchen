/*
  Wait for the published site before the live click tests (14 Dec 2026, docs/site-publishing.md, docs/flaky-tests.md).
  On 14 Dec a live run failed safe-text.test.js because GitHub Pages answered 503 for a guide picture shortly after a
  publish: neither the test nor the book was at fault. Live click tests now run this first, once, in their gate job:
    node scripts/live-ready.mjs <site address> [--root <folder>] [--compare] [--sha <commit>] [--newer <git ref>]
                                [--files a,b,c] [--limit-ms 240000] [--every-ms 10000]
  What it checks, and no more:
  - Every try asks for index.html, sw.js, js/app.js, js/prep.js and one guide picture, and waits until all of them
    answer 200. Only these five files: the rest of the site is not asked for.
  - The guide picture. With --compare, the first one by name in --root (the commit just published, checked out, so
    every picture there was published with it). Without --compare (a run by hand, or the one Publish site starts after
    a window publish), --root is main's tip, which can hold a picture still waiting for the next window: so the picture
    is the first one the live js/prep.js itself names that --root also holds. None named: the four files only.
  - With --compare each of the five answers must also be, byte for byte, the file in --root: the book carries no
    version number or build id, so the files' contents are the version. Only these five files are compared.
  - With --newer (a git ref, origin/main in the workflow): when the wait would fail and every file still missing is only
    a different version, it looks in git for that version among the commits after --sha on that ref. If every one is
    there, a newer publish is live: it says so with a ::notice and ends with code 3, and the workflow skips this older
    run's tests, since the newer publish's own run tests the site. A 503, a 404, no answer or a version git does not
    know still fails.
  Each try asks with its own ?ready=<run>.<try>, new for every run and every try, so the CDN has no copy of that
  address to answer from: it checks what the origin serves, not what the CDN keeps for the plain address. Short spaced
  tries, within a bounded total time; then it fails with a ::error that says which file did not answer, so no test runs
  against a half-published site. Ends 0 ready, 1 not ready, 2 used wrongly, 3 a newer publish is live.
  Plain node (fetch, and git for --newer), no dependency, reads only. No secret is read or printed.
*/
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { isServed } = require('./site-files.cjs');

export const FIXED_FILES = ['index.html', 'sw.js', 'js/app.js', 'js/prep.js'];
// the live file whose guide picture names a run without --compare trusts
export const PICTURES_FROM = 'js/prep.js';

// The guide pictures in a folder the site serves, by name.
function folderPictures(root) {
  try { return fs.readdirSync(path.join(root, 'guides')).filter(f => /\.png$/i.test(f)).sort().map(f => 'guides/' + f).filter(isServed); } catch (e) { return []; }
}

// With --compare: the fixed files and the first guide picture in the published commit's folder (picked from the
// folder, so a renamed picture never makes the wait fail for ever).
export function pickFiles(root) {
  return FIXED_FILES.concat(folderPictures(root).slice(0, 1));
}

// Without --compare: the guide pictures a live js/prep.js names that the folder also holds, by name. A picture only
// main's tip holds (waiting for the next window) is not named by the live site, so it is never asked for.
export function namedPictures(text, root) {
  const have = new Set(folderPictures(root));
  return Array.from(new Set(String(text || '').match(/guides\/[\w.-]+\.png/gi) || [])).sort().filter(f => have.has(f));
}

const hash = buf => crypto.createHash('sha256').update(buf).digest('hex');
// git's own id for a file's contents, so a live answer can be found in history without downloading anything
const blobId = (buf, algo) => crypto.createHash(algo).update(Buffer.concat([Buffer.from('blob ' + buf.length + '\0'), buf])).digest('hex');

// The commit after `from` on `ref` whose `file` is exactly `body`, or ''. Any git trouble answers '' (not explained).
export function newerCommit(root, from, ref, file, body) {
  try {
    const git = a => execFileSync('git', ['-C', root].concat(a), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    for (const c of git(['log', '--format=%H', from + '..' + ref, '--', file]).split('\n').filter(Boolean)) {
      let id = '';
      try { id = git(['rev-parse', c + ':' + file]); } catch (e) { continue; } // removed in that commit
      if (id && id === blobId(body, id.length === 64 ? 'sha256' : 'sha1')) return c;
    }
  } catch (e) {}
  return '';
}

// origin/<branch> brought up to date once, just before looking: a merge made after this run's checkout may be the publish
// that is live now. Any trouble (no remote, no network, a slow answer) keeps the copy already here.
export function refreshRef(root, ref) {
  const m = /^origin\/([\w.\/-]+)$/.exec(ref || '');
  if (!m) return;
  try {
    execFileSync('git', ['-C', root, 'fetch', '-q', '--no-tags', '--filter=blob:none', 'origin', '+refs/heads/' + m[1] + ':refs/remotes/origin/' + m[1]],
      { stdio: 'ignore', timeout: 60000 });
  } catch (e) {}
}

// One file, once. miss is '' when ready; kind says why not.
async function ask(o, f, n) {
  const url = new URL(f, o.base); url.searchParams.set('ready', o.run + '.' + n);
  let r, body;
  try {
    r = await o.fetch(url, { redirect: 'follow', cache: 'no-store', headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(o.askMs) });
    body = Buffer.from(await r.arrayBuffer());
  } catch (e) { return { f, kind: 'answer', miss: f + ' did not answer (' + (e && e.name === 'TimeoutError' ? 'no answer in ' + Math.round(o.askMs / 1000) + ' s' : 'no connection') + ')' }; }
  if (r.status !== 200) return { f, kind: 'status', miss: f + ' answered HTTP ' + r.status };
  if (o.want && hash(body) !== o.want[f]) return { f, kind: 'version', body, miss: f + ' is a different version than ' + (o.short || 'this commit') };
  return { f, kind: '', body, miss: '' };
}

// One try: every file at once. Without --compare the guide picture is chosen from the first live js/prep.js that
// answers, then asked for in the same try, and kept for the tries after.
async function look(o, n) {
  const files = o.picture ? o.files.concat(o.picture) : o.files;
  const got = await Promise.all(files.map(f => ask(o, f, n)));
  if (o.livePicture && !o.picture) {
    const from = got.find(g => g.f === PICTURES_FROM && !g.miss);
    if (from) {
      o.livePicture = false;
      o.picture = namedPictures(from.body, o.root)[0] || '';
      if (o.picture) got.push(await ask(o, o.picture, n));
      else o.log('The live ' + PICTURES_FROM + ' names no guide picture this checkout holds: asking for the four files only.');
    }
  }
  return got.filter(g => g.miss);
}

/*
  o: base (the site address), files, root (the folder to compare with), compare, sha (the commit, for git), short (for
     the words), newer (a git ref to look for a newer publish in), livePicture (choose the guide picture from the live
     js/prep.js), limitMs (the whole wait), everyMs (between tries), askMs (one answer), and for tests fetch, sleep,
     clock, log.
  Resolves { ok, newer, tries, ms, miss, files }: newer lists 'file at commit' when a newer publish explains every miss.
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
  const done = (ok, n, got, extra) => Object.assign({ ok, newer: null, tries: n, ms: o.clock() - start, miss: got.map(g => g.miss),
    files: o.picture ? o.files.concat(o.picture) : o.files.slice() }, extra);
  for (let n = 1; ; n++) {
    const got = await look(o, n);
    if (!got.length) return done(true, n, got);
    o.log('Try ' + n + ': ' + got.map(g => g.miss).join('; ') + '.');
    if (o.clock() + o.everyMs >= deadline) {
      // before failing: is every file still missing a version from a newer commit on main?
      if (o.compare && o.newer && got.every(g => g.kind === 'version')) {
        refreshRef(o.root, o.newer);
        const seen = got.map(g => { const c = newerCommit(o.root, o.sha || 'HEAD', o.newer, g.f, g.body); return c ? g.f + ' at ' + c.slice(0, 7) : ''; });
        if (seen.every(Boolean)) return done(false, n, got, { newer: seen });
      }
      return done(false, n, got);
    }
    await o.sleep(o.everyMs);
  }
}

function args(argv) {
  const a = { base: '', root: '.', compare: false, sha: '', short: '', newer: '', files: null, limitMs: 240000, everyMs: 10000 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = () => argv[++i];
    if (k === '--root') a.root = v();
    else if (k === '--compare') a.compare = true;
    else if (k === '--sha') { a.sha = String(v() || ''); a.short = a.sha.slice(0, 7); }
    else if (k === '--newer') a.newer = String(v() || '');
    else if (k === '--files') a.files = String(v() || '').split(',').filter(Boolean);
    else if (k === '--limit-ms') a.limitMs = +v();
    else if (k === '--every-ms') a.everyMs = +v();
    else if (!a.base && !k.startsWith('--')) a.base = k;
    else throw new Error('Unknown argument ' + k);
  }
  if (!/^https?:\/\//.test(a.base)) throw new Error('Give the site address first, like https://example.github.io/book/');
  if (!a.base.endsWith('/')) a.base += '/';
  if (!(a.limitMs > 0) || !(a.everyMs > 0)) throw new Error('--limit-ms and --every-ms are milliseconds, more than 0');
  if (a.newer && !a.compare) throw new Error('--newer needs --compare: without it any version will do');
  return a;
}

async function main() {
  let a;
  try { a = args(process.argv.slice(2)); } catch (e) { console.log('::error title=Published site not checked::' + e.message); process.exit(2); }
  if (!a.files) {
    if (a.compare) a.files = pickFiles(a.root);
    else { a.files = FIXED_FILES.slice(); a.livePicture = true; }
  }
  const sha = a.short ? ' ' + a.short : '';
  console.log('Waiting for ' + a.base + ' to answer for ' + a.files.join(', ') + (a.livePicture ? ' and a guide picture the live ' + PICTURES_FROM + ' names' : '') +
    (a.compare ? ', as the commit' + sha + ' just published' : '') +
    ' (up to ' + Math.round(a.limitMs / 1000) + ' s, a try every ' + Math.round(a.everyMs / 1000) + ' s).');
  let r;
  try { r = await waitReady(Object.assign({}, a, { log: m => console.log(m) })); } catch (e) { console.log('::error title=Published site not checked::' + e.message); process.exit(2); }
  const secs = Math.round(r.ms / 1000);
  if (r.ok) {
    console.log('The published site answers' + (a.compare ? ' and serves' + (sha || ' this commit') : '') + ': ' + r.files.length + ' files, ' +
      r.tries + ' tr' + (r.tries === 1 ? 'y' : 'ies') + ', ' + secs + ' s (' + r.files.join(', ') + ').');
    return;
  }
  if (r.newer) {
    console.log('::notice title=A newer publish is live::The site no longer serves' + sha + ': ' + r.newer.join(', ') + ' on ' + a.newer +
      ' is live instead. That publish\'s own Live click tests run should test it, so this older run skips its tests.');
    process.exit(3);
  }
  const newer = r.miss.some(m => / is a different version than /.test(m)) ? ' A newer publish may have replaced it: its own Live click tests run follows it.' : '';
  console.log('::error title=Published site not ready::The published site did not answer in ' + Math.round(a.limitMs / 1000) + ' s (' + r.tries + ' tries): ' +
    r.miss.join('; ') + '.' + newer + ' No live tests ran against a half-published site. Run Live click tests again from the Actions tab once it answers.');
  process.exit(1);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();
