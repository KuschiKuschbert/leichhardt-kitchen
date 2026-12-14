// scripts/notes-map.mjs (owner, 14 Dec 2026, open item 21): every file in js/, css/, scripts/ and .github/workflows/,
// every note in docs/ and every design brief is named in CLAUDE.md, docs/reading-map.md or docs/session-map.md. Pure
// node, made-up file lists and map texts only: this test reads no note in docs/ (CLAUDE.md, What GitHub enforces), so a
// notes-only pull request cannot break it. The real check runs in the Every file is on a map job on every pull request.
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  const M = await import('../scripts/notes-map.mjs');
  const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
  const miss = (files, text) => M.missing(files, { 'CLAUDE.md': text });

  // which files are checked
  const w = M.wanted(['js/app.js', 'js/lib/meat.js', 'css/app.css', 'scripts/job.mjs', 'scripts/package-lock.json', 'scripts/data.json.enc',
    '.github/workflows/x.yml', 'docs/note.md', 'docs/x-options/brief.md', 'docs/x-options/proposal.md', 'docs/x-options/shots/a.png',
    'tests/a.test.js', 'README.md', 'CLAUDE.md', 'docs/reading-map.md', 'docs/session-map.md', 'docs/session-map-2026-10.md', 'index.html']);
  ok(JSON.stringify(w) === JSON.stringify(['js/app.js', 'js/lib/meat.js', 'css/app.css', 'scripts/job.mjs', '.github/workflows/x.yml', 'docs/note.md', 'docs/x-options/brief.md']),
    'checked: book code, styles, server scripts, workflows, notes and briefs; not data, lockfiles, tests, pictures or the maps themselves (' + w.join(', ') + ')');

  // how a file can be named
  ok(miss(['js/app.js'], 'the router, `js/app.js`').length === 0, 'its full path names it');
  ok(miss(['.github/workflows/nightly-backup.yml'], 'the backup (`nightly-backup.yml`)').length === 0, 'its name alone names it, when no other checked file has that name');
  ok(miss(['docs/a-options/brief.md', 'docs/b-options/brief.md'], 'read `brief.md`').length === 2, 'a name two files share (brief.md) names neither');
  ok(miss(['js/lib/meat.js', 'js/lib/dairy.js'], 'the library, `js/lib/*.js`').length === 0, 'a pattern in a folder names every file it matches');
  ok(miss(['js/seasonal/seasonal.js'], '`js/seasonal/` with its css').length === 0, 'a folder below the top names everything in it');
  ok(miss(['docs/head-chef-decisions-2026-10.md'], 'older months in `docs/head-chef-decisions-<yyyy-mm>.md`').length === 0, 'a placeholder inside a name matches that name');
  ok(miss(['docs/x-options/brief.md'], 'the study: [brief](x-options/brief.md)').length === 0, 'a link written from inside docs/ counts');

  // what does not name a file
  ok(miss(['.github/workflows/new.yml'], 'Shipping, in `.github/workflows/`: `pr-tests.yml`').length === 1, 'a top folder named whole names none of its files');
  ok(miss(['docs/new.md', 'docs/z-options/brief.md'], 'a note goes in `docs/<name>.md`, a study in `docs/<name>/brief.md`').length === 2, 'a pattern for a whole kind of file names none of them');
  ok(miss(['css/new.css', 'scripts/new.mjs'], 'branch: `<type>/<short-name>`').length === 2, 'a placeholder folder names nothing');
  ok(miss(['docs/new.md'], 'notes are `*.md` files').length === 1, 'a bare pattern names nothing');
  ok(miss(['js/writes.js'], '**Writes.** Every write goes through W().').length === 1, 'bold text is not a pattern');
  ok(miss(['js/r.js'], 'routes: `#/r/<id>`').length === 1, 'a route is not a file');
  ok(miss(['js/app.js'], 'nothing here').length === 1, 'a file named nowhere is missing');
  // a review of 14 Dec 2026: a placeholder or * folder with a slash, or inside a folder name, names nothing either
  const every = ['js/app.js', '.github/workflows/a.yml', 'docs/a-options/brief.md', 'js/lib/x.js', 'css/a.css', 'scripts/b.mjs', 'docs/n.md'];
  for (const t of ['`<name>/`', '`*/`', '`docs/<name>/`', '`docs/*-options/`', '`docs/<name>-options/brief.md`', '`<type>/<short-name>/`'])
    ok(miss(every, 'a study goes in ' + t).length === every.length, t + ' names no file');
  ok(miss(['js/app.js', 'js/b.js', 'js/c.js'], 'The router is js/app.js. Then _js/b.js_ and js/c.js- next.').length === 0, 'a path at the end of a sentence, in italics or before a dash still counts');
  ok(JSON.stringify(M.wanted(['scripts/flaky/a.mjs', 'scripts/ai-bakeoff/run.cjs', 'scripts/flaky/fonts-ci.conf'])) === JSON.stringify(['scripts/flaky/a.mjs', 'scripts/ai-bakeoff/run.cjs']), 'code in a scripts/ folder is checked too, its data is not');
  ok(miss(['scripts/flaky/a.mjs'], 'its tools are in `scripts/flaky/`').length === 0, 'and a folder under scripts/ names its files');

  // the command, in a made-up repository: fails with one annotation per file, then passes once the file is named
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-notesmap-'));
  const git = (...a) => spawnSync('git', ['-c', 'init.defaultBranch=main', ...a], { cwd: dir, encoding: 'utf8', env: Object.assign({}, process.env, { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }) });
  git('init', '-q');
  for (const [f, t] of [['CLAUDE.md', 'The book: `js/app.js`.'], ['docs/session-map.md', '# Session map\n'], ['js/app.js', '1'], ['js/new.js', '1']]) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t);
  }
  git('add', '.');
  const run = (cwd = dir) => spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'notes-map.mjs')], { cwd, encoding: 'utf8' });
  let r = run();
  ok(r.status === 1 && /^::error file=js\/new\.js,title=Not on a map::/m.test(r.stdout) && !/file=js\/app\.js/.test(r.stdout), 'a new file on no map fails the step, with an annotation for it alone');
  fs.appendFileSync(path.join(dir, 'docs/session-map.md'), '\nFiles: `js/new.js` (new).\n');
  r = run();
  ok(r.status === 0 && /Every file is on a map \(2 files\)/.test(r.stdout), 'named in the session map, it passes');
  // a name with an accent or a space, and the script run from a folder with a space in its name, through a link
  fs.writeFileSync(path.join(dir, 'docs', 'café note.md'), 'x'); git('add', '.');
  r = run();
  ok(r.status === 1 && /file=docs\/café note\.md,/.test(r.stdout), 'a note with an accent and a space in its name is checked, not skipped');
  const spaced = path.join(os.tmpdir(), 'lk notes ' + process.pid), link = path.join(spaced, 'notes-map.mjs');
  fs.mkdirSync(spaced, { recursive: true }); fs.symlinkSync(path.join(__dirname, '..', 'scripts', 'notes-map.mjs'), link);
  r = spawnSync(process.execPath, [link], { cwd: dir, encoding: 'utf8' });
  ok(r.status === 1 && /café note\.md/.test(r.stdout), 'run from a folder with a space, through a link, it still runs and fails');
  fs.rmSync(spaced, { recursive: true, force: true });
  fs.rmSync(dir, { recursive: true, force: true });

  ok(!/\u2014/.test(fs.readFileSync(path.join(__dirname, '..', 'scripts', 'notes-map.mjs'), 'utf8')), 'no em dashes in the script');

  R.forEach(x => console.log(x));
  const n = R.filter(x => x.startsWith('FAIL')).length;
  console.log(n + ' failed of ' + R.length);
  process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); R.forEach(x => console.log(x)); process.exit(1); });
