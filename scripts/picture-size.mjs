// Study pictures stay small (owner, 14 Dec 2026, open item 19, docs/site-publishing.md). docs/ was about 536 MB, 480 MB
// of it 4,300 council and proof pictures added since November (about 300 MB a month, 364 MB in November). They no longer reach the phones,
// but every clone and worktree carries them, and a picture once committed stays in git's history even if it is shrunk
// or removed later. So the rule is for new pictures: a picture a pull request adds or changes under docs/ is at most
// 400 KB, and all of them together at most 10 MB. Of the 83 pull requests that added pictures from 1 Nov to 14 Dec 2026
// the median added 2.0 MB; 6 went over the 10 MB limit, and about 2 in 100 pictures were over 400 KB. Pictures already in git
// stay as they are: shrinking them would add a second copy to every clone. Run by the Scope and parse job on every
// pull request; tests/picture-size.test.js checks the logic.
//   node scripts/picture-size.mjs [base]       (anywhere in the repo; base defaults to HEAD^1, the pull request's main)

export const EACH = 400 * 1024, ALL = 10 * 1024 * 1024;
const PICTURE = /^docs\/.+\.(png|jpe?g|webp|gif)$/i;

const kb = n => Math.round(n / 1024) + ' KB', mb = n => (n / 1048576).toFixed(1) + ' MB';

// entries: [{ path, size }] of the files a pull request adds or changes.
export function check(entries) {
  const pics = entries.filter(e => PICTURE.test(e.path));
  const big = pics.filter(e => e.size > EACH), total = pics.reduce((s, e) => s + e.size, 0);
  const why = [];
  for (const e of big) why.push(e.path + ' is ' + kb(e.size) + ', over ' + kb(EACH) + '.');
  if (total > ALL) why.push('The ' + pics.length + ' pictures add ' + mb(total) + ', over ' + mb(ALL) + ' in all.');
  return { ok: !why.length, pictures: pics.length, total, big, why };
}

// A 1280 x 900 screenshot of the book was 140 KB as taken, 53 KB at 256 colours and 102 KB as a JPEG (14 Dec 2026).
export const HOW = 'Make a study picture smaller: take it at deviceScaleFactor 1 (the click tests\' own scale), crop it to the part that ' +
  'matters, save a screenshot with 256 colours (ImageMagick: convert in.png PNG8:out.png, about half the size), or keep fewer ' +
  'widths and states. Proof sheets stay out of git (tests/shots/). docs/site-publishing.md, Study pictures.';

// Sizes are what git stores (the blob), read from git, so a symlink, a name with an accent or a run from a subfolder
// counts the same. A picture whose bytes are already on main (moved, renamed, or put back) adds nothing to a clone,
// so it is not counted.
export async function main(argv = process.argv, env = process.env) {
  const { execFileSync } = await import('node:child_process');
  const base = argv[2] || 'HEAD^1';
  const git = (args, input) => execFileSync('git', args, { encoding: 'utf8', input, maxBuffer: 512 * 1048576 });
  let raw, have;
  try {
    const top = git(['rev-parse', '--show-toplevel']).trim();
    git(['-C', top, 'rev-parse', '--verify', '-q', base + '^{commit}']);
    raw = git(['-C', top, 'diff', '--raw', '-z', '--no-abbrev', '--diff-filter=AM', '--no-renames', base, 'HEAD', '--', 'docs']);
    have = new Set(git(['-C', top, 'ls-tree', '-r', '-z', base, '--', 'docs']).split('\0').filter(Boolean).map(l => l.split(/\s/)[2]));
  } catch (e) {
    // On GitHub a missing base is a fault, not a pass; on a computer it only means there is nothing to compare with.
    if (env.GITHUB_ACTIONS) { console.log('::error title=Study pictures not checked::Could not compare with ' + base + ': ' + String(e.message || e).split('\n')[0]); return 1; }
    console.log('No base to compare with (' + base + '): nothing checked.'); return 0;
  }
  const t = raw.split('\0'), found = [];
  for (let i = 0; i + 1 < t.length; i += 2) {
    const m = t[i].replace(/^:/, '').split(' '), file = t[i + 1];
    if (m.length < 5 || m[1] === '160000' || !PICTURE.test(file) || have.has(m[3])) continue;
    found.push({ path: file, id: m[3] });
  }
  const sizes = found.length ? git(['cat-file', '--batch-check=%(objectname) %(objectsize)'], found.map(f => f.id).join('\n') + '\n') : '';
  const size = new Map(sizes.split('\n').filter(Boolean).map(l => l.split(' ')).map(([id, n]) => [id, +n]));
  const r = check(found.map(f => ({ path: f.path, size: size.get(f.id) || 0 })));
  if (r.ok) { console.log(r.pictures ? r.pictures + ' study picture(s), ' + mb(r.total) + ': small enough.' : 'No study pictures added.'); return 0; }
  for (const e of r.big) console.log('::error file=' + e.path + ',title=Picture too big::' + e.path + ' is ' + kb(e.size) + ', over ' + kb(EACH) + '. ' + HOW);
  if (r.total > ALL) console.log('::error title=Too many picture bytes::' + r.why[r.why.length - 1] + ' ' + HOW);
  return 1;
}

if (process.argv[1]) {
  const { pathToFileURL } = await import('node:url'), { realpathSync } = await import('node:fs');
  let me = '';
  try { me = pathToFileURL(realpathSync(process.argv[1])).href; } catch (e) {}
  if (me === import.meta.url) main().then(c => process.exit(c));
}
