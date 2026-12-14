// scripts/picture-size.mjs (owner, 14 Dec 2026, open item 19): a pull request's new or changed pictures under docs/ are
// at most 400 KB each and 10 MB in all. Pure node: made-up sizes, then the command in a made-up repository.
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  const P = await import('../scripts/picture-size.mjs');
  const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
  const KB = 1024, MB = 1024 * KB;

  // the limits
  ok(P.check([{ path: 'docs/x-options/a-390.png', size: 400 * KB }]).ok, 'a picture of exactly 400 KB passes');
  let r = P.check([{ path: 'docs/x-options/a-1920.png', size: 400 * KB + 1 }]);
  ok(!r.ok && r.big.length === 1 && /a-1920\.png is 400 KB, over 400 KB/.test(r.why[0]), 'one byte over 400 KB fails, and names the picture');
  r = P.check(Array.from({ length: 32 }, (_, i) => ({ path: 'docs/y-options/s' + i + '.png', size: 320 * KB })));
  ok(r.ok && r.total === 10 * MB, '32 pictures of 320 KB, exactly 10 MB, pass');
  r = P.check(Array.from({ length: 33 }, (_, i) => ({ path: 'docs/y-options/s' + i + '.png', size: 320 * KB })));
  ok(!r.ok && !r.big.length && /^The 33 pictures add 10\.3 MB, over 10\.0 MB in all\.$/.test(r.why[0]), 'one more fails the 10 MB in all, though each is small (' + r.why[0] + ')');
  ok(P.check([{ path: 'docs/a.jpg', size: 500 * KB }, { path: 'docs/b.JPEG', size: 500 * KB }, { path: 'docs/c.webp', size: 500 * KB }, { path: 'docs/d.gif', size: 500 * KB }]).big.length === 4, 'JPEG, WebP and GIF count, whatever the case of the name');

  // what is not a study picture
  ok(P.check([{ path: 'icons/icon-512.png', size: 2 * MB }, { path: 'art/mascot/sheet.png', size: 3 * MB }, { path: 'tests/shots/x.png', size: 5 * MB },
    { path: 'docs/x-options/index.html', size: 2 * MB }, { path: 'qr.png', size: MB }]).ok, 'pictures the book loads, test shots, and pages are not checked');

  // the command, in a made-up repository with main and a pull request on top
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-pics-'));
  const env = Object.assign({}, process.env, { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@example.com' });
  const git = (...a) => spawnSync('git', ['-c', 'init.defaultBranch=main', ...a], { cwd: dir, encoding: 'utf8', env });
  const put = (f, n) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), Buffer.alloc(n, 1)); };
  const run = base => spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'picture-size.mjs')].concat(base ? [base] : []), { cwd: dir, encoding: 'utf8' });
  git('init', '-q');
  put('docs/old-options/huge.png', 3 * MB);
  git('add', '.'); git('commit', '-q', '-m', 'main, with an old big picture');
  put('docs/new-options/a-390.png', 120 * KB); put('docs/new.md', 10);
  git('add', '.'); git('commit', '-q', '-m', 'a study');
  r = run();
  ok(r.status === 0 && /1 study picture\(s\), 0\.1 MB: small enough/.test(r.stdout), 'a small new picture passes, and a big picture already on main is not counted (' + r.stdout.trim() + ')');
  put('docs/new-options/a-1920.png', 900 * KB);
  git('add', '.'); git('commit', '-q', '-m', 'a big one');
  r = run('HEAD~2');
  ok(r.status === 1 && /^::error file=docs\/new-options\/a-1920\.png,title=Picture too big::.*900 KB, over 400 KB\. Make a study picture smaller/m.test(r.stdout), 'a 900 KB picture fails the step with an annotation on it and how to make it smaller');
  ok(!/a-390\.png|huge\.png/.test(r.stdout), 'and names only that picture');
  r = run('no-such-base');
  ok(r.status === 0 && /No base to compare with/.test(r.stdout), 'with no base to compare with it says so and checks nothing');
  fs.rmSync(dir, { recursive: true, force: true });

  ok(!/\u2014/.test(fs.readFileSync(path.join(__dirname, '..', 'scripts', 'picture-size.mjs'), 'utf8')), 'no em dashes in the script');

  R.forEach(x => console.log(x));
  const n = R.filter(x => x.startsWith('FAIL')).length;
  console.log(n + ' failed of ' + R.length);
  process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); R.forEach(x => console.log(x)); process.exit(1); });
