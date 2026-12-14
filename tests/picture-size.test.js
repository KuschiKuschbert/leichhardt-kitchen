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
  const put = (f, n, b = 1) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), Buffer.alloc(n, b)); };
  const local = Object.assign({}, process.env); delete local.GITHUB_ACTIONS;
  const SCRIPT = path.join(__dirname, '..', 'scripts', 'picture-size.mjs');
  const run = (base, o = {}) => spawnSync(process.execPath, [o.script || SCRIPT].concat(base ? [base] : []), { cwd: o.cwd || dir, encoding: 'utf8', env: Object.assign({}, local, o.env || {}) });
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
  ok(r.status === 0 && /No base to compare with/.test(r.stdout), 'with no base to compare with on a computer it says so and checks nothing');
  r = run('no-such-base', { env: { GITHUB_ACTIONS: 'true' } });
  ok(r.status === 1 && /^::error title=Study pictures not checked::/m.test(r.stdout), 'on GitHub a missing base fails the step instead of passing');
  r = run('HEAD~2', { cwd: path.join(dir, 'docs') });
  ok(r.status === 1 && /a-1920\.png is 900 KB/.test(r.stdout), 'run from a subfolder it still finds the big picture');

  // what git already has adds nothing to a clone: a moved picture, or one put back
  fs.mkdirSync(path.join(dir, 'docs/moved-options'));
  git('mv', 'docs/old-options/huge.png', 'docs/moved-options/huge.png');
  git('commit', '-q', '-m', 'move a study folder');
  r = run();
  ok(r.status === 0 && /No study pictures added/.test(r.stdout), 'moving a big picture already on main passes (' + r.stdout.trim() + ')');
  // a name with an accent, and a symlink counted by what git stores
  put('docs/new-options/caf\u00e9.png', 900 * KB, 2);
  git('add', '.'); git('commit', '-q', '-m', 'an accented name');
  r = run();
  ok(r.status === 1 && /caf\u00e9\.png is 900 KB/.test(r.stdout), 'a big picture with an accent in its name is caught (' + r.stdout.trim().slice(0, 80) + ')');
  fs.symlinkSync('../../icons-big.png', path.join(dir, 'docs/new-options/link.png')); put('icons-big.png', 900 * KB, 3);
  git('add', '.'); git('commit', '-q', '-m', 'a symlink');
  r = run();
  ok(r.status === 0 && /1 study picture\(s\)/.test(r.stdout), 'a symlink counts as the few bytes git stores, not its target (' + r.stdout.trim() + ')');
  // a copy of the script under a folder with a space, and through a symlink, still runs
  const sp = fs.mkdtempSync(path.join(os.tmpdir(), 'lk pics ')), copy = path.join(sp, 'picture-size.mjs');
  fs.copyFileSync(SCRIPT, copy); fs.symlinkSync(sp, sp + '-link');
  r = run('HEAD~2', { script: copy });
  ok(r.status === 1 && /caf\u00e9\.png/.test(r.stdout), 'the script runs from a folder with a space in its name (status ' + r.status + ')');
  r = run('HEAD~2', { script: path.join(sp + '-link', 'picture-size.mjs') });
  ok(r.status === 1 && /caf\u00e9\.png/.test(r.stdout), 'and through a symlinked folder (status ' + r.status + ')');
  fs.rmSync(sp, { recursive: true, force: true }); fs.rmSync(sp + '-link', { force: true });
  fs.rmSync(dir, { recursive: true, force: true });

  ok(!/\u2014/.test(fs.readFileSync(path.join(__dirname, '..', 'scripts', 'picture-size.mjs'), 'utf8')), 'no em dashes in the script');

  R.forEach(x => console.log(x));
  const n = R.filter(x => x.startsWith('FAIL')).length;
  console.log(n + ' failed of ' + R.length);
  process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); R.forEach(x => console.log(x)); process.exit(1); });
