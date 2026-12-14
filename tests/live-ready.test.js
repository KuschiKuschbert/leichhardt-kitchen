// scripts/live-ready.mjs (14 Dec 2026, docs/site-publishing.md): Live click tests wait until the published site answers,
// and serves the commit just published, before any test runs. On 14 Dec a live run failed safe-text.test.js because
// GitHub Pages answered 503 for a guide picture shortly after a publish. Pure node: a made-up site on this computer
// (first 503s then 200, an old version then the new one, never ready), short limits, no real network.
// LIVE_READY_SCRIPT and LIVE_READY_WORKFLOW run the checks against another copy of the script or of live-tests.yml
// (how the pull request showed each check fails on the earlier copy).
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { spawn, spawnSync, execFileSync } = require('child_process');
  const ROOT = path.join(__dirname, '..');
  const SCRIPT = process.env.LIVE_READY_SCRIPT ? path.resolve(process.env.LIVE_READY_SCRIPT) : path.join(ROOT, 'scripts', 'live-ready.mjs');

  // the commit just published, checked out
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-ready-'));
  const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t); };
  // the live js/prep.js names its guide pictures, as the real one does
  put('index.html', '<!doctype html><title>Book</title>'); put('sw.js', '// new worker'); put('js/app.js', '// app');
  put('js/prep.js', "// prep\nconst pics = ['guides/smoke-prep.png', 'guides/b.png', 'guides/a-gone.png'];");
  put('guides/smoke-prep.png', Buffer.from([137, 80, 78, 71, 1, 2, 3])); put('guides/b.png', Buffer.from([137, 80, 78, 71, 9]));
  const FILES = ['index.html', 'sw.js', 'js/app.js', 'js/prep.js', 'guides/b.png'];

  // the made-up site: /<case>/<file>. Each case says how a file answers on its n-th ask.
  const asks = {}, cases = {
    ready: () => 200,
    flaky: (f, n) => (f === 'guides/b.png' && n <= 2 ? 503 : 200),
    old: (f, n) => (f === 'sw.js' && n <= 2 ? 'old' : 200),
    stale: f => (f === 'sw.js' ? 'old' : 200),
    never: f => (f === 'guides/b.png' ? 503 : 200),
    missing: f => (f === 'js/prep.js' ? 404 : 200),
    hang: f => (f === 'index.html' ? 'hang' : 200),
    // a live js/prep.js that names no guide picture
    nopics: f => (f === 'js/prep.js' ? { body: '// prep with no pictures' } : 200),
    // a newer publish went live during the wait: its sw.js, then and for ever
    newer: f => (f === 'sw.js' ? { body: '// newer worker' } : 200),
    old2: (f, n) => (f === 'sw.js' && n <= 2 ? 'old' : 200), // as old, counted afresh
    newerhalf: f => (f === 'sw.js' ? { body: '// newer worker' } : f === 'guides/b.png' ? 503 : 200),
  };
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), m = /^\/(\w+)\/(.+)$/.exec(u.pathname);
    if (!m || !cases[m[1]]) { res.writeHead(404); return res.end(); }
    const key = m[1] + ' ' + m[2]; (asks[key] = asks[key] || []).push({ at: Date.now(), ready: u.searchParams.get('ready') });
    const how = cases[m[1]](m[2], asks[key].length);
    if (how === 'hang') return; // never answers
    if (typeof how === 'number' && how !== 200) { res.writeHead(how); return res.end('Service unavailable'); }
    if (how && how.body) { res.writeHead(200); return res.end(how.body); }
    let body; try { body = fs.readFileSync(path.join(dir, m[2])); } catch (e) { res.writeHead(404); return res.end(); }
    if (how === 'old') body = Buffer.from('// old worker');
    res.writeHead(200); res.end(body);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const site = c => 'http://127.0.0.1:' + server.address().port + '/' + c + '/';

  const run = (argv, limit = 2000) => new Promise(resolve => {
    const t0 = Date.now(), p = spawn(process.execPath, [SCRIPT].concat(argv), { cwd: dir, env: Object.assign({}, process.env, { GITHUB_ACTIONS: '' }) });
    let out = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
    const kill = setTimeout(() => p.kill('SIGKILL'), limit + 8000);
    p.on('close', status => { clearTimeout(kill); resolve({ status, out, ms: Date.now() - t0 }); });
  });
  const fast = (limit, every = 100) => ['--root', dir, '--limit-ms', String(limit), '--every-ms', String(every)];
  const errLine = out => (out.split('\n').find(l => l.startsWith('::error')) || '');

  // 1. ready at once: one try, every file asked for
  let r = await run([site('ready'), '--compare', '--sha', 'abc1234def'].concat(fast(1500)));
  ok(r.status === 0 && /The published site answers and serves abc1234: 5 files, 1 try/.test(r.out), 'a site that answers at once passes on the first try (' + r.out.trim().split('\n').pop() + ')');
  ok(FILES.every(f => (asks['ready ' + f] || []).length === 1), 'it asks for index.html, sw.js, js/app.js, js/prep.js and the first guide picture in the folder');
  ok(!asks['ready guides/smoke-prep.png'], 'one guide picture is enough');

  // 2. first 503s, then 200 (the 14 Dec failure): it waits and passes
  r = await run([site('flaky')].concat(fast(3000)));
  ok(r.status === 0 && /Try 1: guides\/b\.png answered HTTP 503\./.test(r.out) && /Try 2: guides\/b\.png answered HTTP 503\./.test(r.out) && /5 files, 3 tries/.test(r.out),
    'a guide picture that answers 503 twice: it waits and passes on the third try (' + (r.out.trim().split('\n').pop() || '') + ')');
  const tries = (asks['flaky guides/b.png'] || []);
  const runOf = t => String(t && t.ready).split('.')[0];
  ok(tries.length === 3 && tries.every((t, i) => new RegExp('^\\w+\\.' + (i + 1) + '$').test(t.ready) && runOf(t) === runOf(tries[0])), 'each try asks with its own ?ready=<run>.<try> (' + tries.map(t => t.ready).join(', ') + ')');
  ok(runOf(tries[0]) !== runOf((asks['ready guides/b.png'] || [])[0]), 'and a new run asks at new addresses, so the CDN has no copy of them from an earlier run');
  ok(tries.length === 3 && tries[1].at - tries[0].at >= 90 && tries[2].at - tries[1].at >= 90, 'the tries are spaced, not back to back');

  // 3. an old version, then the new one: with --compare it waits for the commit just published
  r = await run([site('old'), '--compare', '--sha', 'abc1234def'].concat(fast(3000)));
  ok(r.status === 0 && /Try 1: sw\.js is a different version than abc1234\./.test(r.out) && /3 tries/.test(r.out), 'the old sw.js twice, then the new one: it waits for the commit just published (' + (r.out.trim().split('\n').pop() || '') + ')');
  r = await run([site('old')].concat(fast(3000)));
  ok(r.status === 0 && /1 try/.test(r.out), 'without --compare (a run by hand) any version that answers 200 will do');

  // 4. never ready within the limit: it fails, in time, and says which file
  r = await run([site('never')].concat(fast(700)), 700);
  let e = errLine(r.out);
  ok(r.status === 1 && /^::error title=Published site not ready::The published site did not answer in 1 s \(\d+ tries\): guides\/b\.png answered HTTP 503\./.test(e),
    'a picture that never answers fails the gate with an ::error naming it (' + e.slice(0, 140) + ')');
  ok(/No live tests ran against a half-published site\. Run Live click tests again from the Actions tab once it answers\.$/.test(e), 'and says no test ran, and what to do');
  ok(r.status === 1 && (asks['never guides/b.png'] || []).length >= 4, 'it kept trying until the limit (' + (asks['never guides/b.png'] || []).length + ' tries)');
  ok(r.ms < 700 + 2500, 'and stopped near the limit, not after (' + r.ms + ' ms for a 700 ms limit)');
  r = await run([site('stale'), '--compare', '--sha', 'abc1234def'].concat(fast(500)), 500);
  e = errLine(r.out);
  ok(r.status === 1 && /sw\.js is a different version than abc1234\. A newer publish may have replaced it/.test(e), 'a site that keeps an older or newer sw.js fails and says why (' + e.slice(0, 160) + ')');
  r = await run([site('missing')].concat(fast(400)), 400);
  ok(r.status === 1 && /js\/prep\.js answered HTTP 404/.test(errLine(r.out)), 'a file the site does not have fails too');
  r = await run([site('hang')].concat(fast(600)), 600);
  e = errLine(r.out);
  ok(r.status === 1 && /index\.html did not answer \(no answer in 1 s\)/.test(e) && r.ms < 600 + 2500, 'an answer that never comes counts as not ready and cannot hold the wait open (' + r.ms + ' ms)');
  r = await run(['http://127.0.0.1:1/nowhere/'].concat(fast(300)), 300);
  ok(r.status === 1 && /did not answer \(no connection\)/.test(errLine(r.out)), 'no connection at all fails with words, not a stack');

  // 4b. a run by hand or after a window publish (no --compare) checks out main's tip, which may hold a new guide picture
  // still waiting for the next window. The site answers 404 for it, and rightly: the picture asked for is one the live
  // js/prep.js names, so that wait passes. (Before: it took the first picture in the folder and went red.)
  const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-ready-tip-'));
  fs.cpSync(dir, dir2, { recursive: true }); fs.writeFileSync(path.join(dir2, 'guides', 'a-new.png'), Buffer.from([137, 80, 78, 71, 7]));
  r = await run([site('ready'), '--root', dir2, '--limit-ms', '600', '--every-ms', '100'], 600);
  ok(r.status === 0 && /The published site answers: 5 files, 1 try/.test(r.out) && /guides\/b\.png\)\.$/m.test(r.out),
    'no --compare: a new picture only main\'s tip holds (the site answers 404) does not fail the wait (' + (r.out.trim().split('\n').pop() || '') + ')');
  ok(!asks['ready guides/a-new.png'] && !asks['ready guides/a-gone.png'], 'it asks for the first picture the live js/prep.js names that the checkout also holds, never one only the checkout has');
  r = await run([site('nopics'), '--root', dir2].concat(['--limit-ms', '600', '--every-ms', '100']), 600);
  ok(r.status === 0 && /names no guide picture this checkout holds/.test(r.out) && /The published site answers: 4 files, 1 try/.test(r.out), 'a live js/prep.js that names no picture: the four files only, and it says so');
  r = await run([site('ready'), '--root', dir2, '--compare'].concat(['--limit-ms', '600', '--every-ms', '100']), 600);
  ok(r.status === 1 && /guides\/a-new\.png answered HTTP 404/.test(errLine(r.out)), 'with --compare the checkout is the commit just published, so a picture it holds that the site lacks still fails');

  // 4c. a newer publish goes live during the wait (--compare --newer): the live sw.js is the newer commit's, so this
  // older run skips its tests (code 3), and says so. A version git does not know, or a file that does not answer, still fails.
  const gdir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-ready-git-'));
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'init.defaultBranch=main', '-c', 'commit.gpgsign=false'].concat(a), { cwd: gdir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  fs.cpSync(dir, gdir, { recursive: true });
  git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'v1');
  const v1 = git('rev-parse', 'HEAD');
  fs.writeFileSync(path.join(gdir, 'js', 'app.js'), '// app, changed later'); git('commit', '-q', '-am', 'v2');
  fs.writeFileSync(path.join(gdir, 'sw.js'), '// newer worker'); git('commit', '-q', '-am', 'v3');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD'); git('checkout', '-q', '--detach', v1);
  const gen = (c, extra) => [site(c), '--root', gdir, '--compare', '--sha', v1, '--newer', 'origin/main'].concat(extra || [], ['--limit-ms', '500', '--every-ms', '100']);
  r = await run(gen('newer'), 500);
  const notice = (r.out.split('\n').find(l => l.startsWith('::notice')) || '');
  ok(r.status === 3 && /^::notice title=A newer publish is live::The site no longer serves \w{7}: sw\.js at \w{7} on origin\/main is live instead\./.test(notice) && !errLine(r.out),
    'a newer publish live during the wait: a notice, no error, and code 3 so the workflow skips this older run\'s tests (' + (notice || errLine(r.out)).slice(0, 150) + ')');
  ok(r.ms < 500 + 2500, 'it decides at the end of the wait, not later (' + r.ms + ' ms)');
  r = await run(gen('stale'), 500);
  ok(r.status === 1 && /sw\.js is a different version than \w{7}/.test(errLine(r.out)), 'an sw.js that is no commit after this one on main still fails');
  r = await run(gen('newerhalf'), 500);
  ok(r.status === 1 && /guides\/b\.png answered HTTP 503/.test(errLine(r.out)), 'a newer sw.js beside a picture that answers 503 still fails: the site is not ready either way');
  r = await run(gen('old2'), 3000);
  ok(r.status === 0 && /3 tries/.test(r.out), 'an older sw.js that turns into this commit\'s: it still waits for this commit and passes');

  // 4d. the newer publish was merged after this run's checkout: origin/main here does not know it yet, so the wait fetches
  // main once before looking. (Before: nothing found, a red run.)
  const up = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-ready-up-')), cdir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-ready-clone-'));
  const gitIn = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'init.defaultBranch=main', '-c', 'commit.gpgsign=false'].concat(a), { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  fs.cpSync(dir, up, { recursive: true });
  gitIn(up, 'init', '-q'); gitIn(up, 'add', '-A'); gitIn(up, 'commit', '-q', '-m', 'v1');
  const u1 = gitIn(up, 'rev-parse', 'HEAD');
  gitIn(cdir, 'clone', '-q', up, '.'); gitIn(cdir, 'checkout', '-q', '--detach', u1);
  fs.writeFileSync(path.join(up, 'sw.js'), '// newer worker'); gitIn(up, 'commit', '-q', '-am', 'v2, merged after the checkout');
  r = await run([site('newer'), '--root', cdir, '--compare', '--sha', u1, '--newer', 'origin/main', '--limit-ms', '500', '--every-ms', '100'], 500);
  ok(r.status === 3 && /sw\.js at \w{7} on origin\/main is live instead/.test(r.out) && !errLine(r.out),
    'a newer publish merged after the checkout: main is fetched before looking, so it is found and this run skips (' + (errLine(r.out) || r.out.trim().split('\n').pop() || '').slice(0, 150) + ')');
  fs.rmSync(up, { recursive: true, force: true }); fs.rmSync(cdir, { recursive: true, force: true });
  fs.rmSync(gdir, { recursive: true, force: true }); fs.rmSync(dir2, { recursive: true, force: true });

  // 5. wrong use stops at once
  r = await run(['--root', dir]);
  ok(r.status === 2 && /^::error title=Published site not checked::Give the site address first/m.test(r.out), 'no site address: it says so and stops');

  // 6. the files it picks
  const L = await import(SCRIPT);
  ok(JSON.stringify(L.pickFiles(dir)) === JSON.stringify(FILES), 'it picks the first guide picture by name');
  ok(JSON.stringify(L.pickFiles(path.join(dir, 'js'))) === JSON.stringify(['index.html', 'sw.js', 'js/app.js', 'js/prep.js']), 'with no guide pictures it asks for the four fixed files only');
  ok(L.pickFiles(ROOT).length === 5 && L.pickFiles(ROOT).every(f => fs.existsSync(path.join(ROOT, f))), 'in this repository every file it picks exists (' + L.pickFiles(ROOT).join(', ') + ')');
  const named = typeof L.namedPictures === 'function' ? L.namedPictures(fs.readFileSync(path.join(ROOT, 'js', 'prep.js'), 'utf8'), ROOT) : [];
  ok(named.length > 0 && named.every(f => /^guides\/[\w.-]+\.png$/.test(f) && fs.existsSync(path.join(ROOT, f))), 'in this repository js/prep.js names guide pictures the folder holds, so a run by hand asks for one (' + named[0] + ')');

  // 7. the workflow: the gate waits once, only when something was published, and longer than the wait itself
  const wf = fs.readFileSync(process.env.LIVE_READY_WORKFLOW ? path.resolve(process.env.LIVE_READY_WORKFLOW) : path.join(ROOT, '.github', 'workflows', 'live-tests.yml'), 'utf8');
  const gate = (/^  gate:\n([\s\S]*?)(?=^  [\w-]+:\n)/m.exec(wf) || [])[1] || '';
  const step = (/^      - name: Wait for the published site\n([\s\S]*?)(?=^      - |(?![\s\S]))/m.exec(gate) || [])[1] || '';
  ok(/node scripts\/live-ready\.mjs "\$BASE"/.test(step), 'the gate job runs the wait (once, not once a share)');
  ok(/^        if: steps\.look\.outputs\.run == 'true'$/m.test(step), 'only when something was published: a merge that published nothing waits for nothing');
  ok(/^          COMPARE: \$\{\{ github\.event_name == 'workflow_run' \}\}$/m.test(step), 'it compares versions only after a publish run, which says which commit went out');
  ok(/^          SHA: \$\{\{ github\.event\.workflow_run\.head_sha \|\| github\.sha \}\}$/m.test(step), 'the commit is the one the publish run published');
  const co = (/^      - uses: actions\/checkout@v4\n([\s\S]*?)(?=^      - )/m.exec(gate) || [])[1] || '';
  ok(/ref: \$\{\{ github\.event\.workflow_run\.head_sha \|\| github\.sha \}\}/.test(co) && /if: steps\.look\.outputs\.run == 'true'/.test(co), 'the gate checks out that commit to compare with');
  ok(/^          fetch-depth: 0$/m.test(co) && /^          filter: blob:none$/m.test(co), 'with its history but no file contents, so git can find a newer publish on origin/main');
  ok(/^      run: \$\{\{ steps\.wait\.outputs\.run \|\| steps\.look\.outputs\.run \}\}$/m.test(gate) && /^        id: wait$/m.test(step), 'the wait can turn the tests off (a newer publish is live), and only the wait');
  const limit = +((/--limit-ms (\d+)/.exec(step) || [])[1] || 0), jobMin = +((/^    timeout-minutes: (\d+)$/m.exec(gate) || [])[1] || 0);
  ok(limit >= 120000 && limit <= 300000, 'the wait is a few minutes (' + limit / 1000 + ' s)');
  ok(jobMin * 60000 >= limit + 3 * 60000, 'the gate job outlasts the wait, so its own ::error shows, not GitHub\'s time out (' + jobMin + ' minutes)');
  ok(/needs: gate/.test((/^  test:\n([\s\S]*?)(?=^  [\w-]+:\n)/m.exec(wf) || [])[1] || '') && /needs: gate/.test((/^  venues:\n([\s\S]*)$/m.exec(wf) || [])[1] || ''), 'the five shares and the venue copies both wait for it');


  // 8. the wait step itself, cut out of the workflow and run with bash -e, as GitHub runs it, with a stand-in script
  const runBlock = (() => {
    const lines = step.split('\n'), at = lines.findIndex(l => /^        run: \|\s*$/.test(l)), body = [];
    if (at < 0) return '';
    for (let i = at + 1; i < lines.length; i++) { if (lines[i].trim() && !lines[i].startsWith('          ')) break; body.push(lines[i].slice(10)); }
    return body.join('\n');
  })();
  const wdir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-ready-step-'));
  const stepRun = (env, stub) => {
    fs.rmSync(path.join(wdir, 'scripts'), { recursive: true, force: true });
    if (stub != null) { fs.mkdirSync(path.join(wdir, 'scripts')); fs.writeFileSync(path.join(wdir, 'scripts', 'live-ready.mjs'),
      "import fs from 'node:fs'; fs.writeFileSync('args', process.argv.slice(2).join(' ')); process.exit(" + stub + ');'); }
    try { fs.rmSync(path.join(wdir, 'args')); } catch (e) {}
    const out = path.join(wdir, 'output'); fs.writeFileSync(out, ''); fs.writeFileSync(path.join(wdir, 'step.sh'), runBlock);
    const p = spawnSync('bash', ['-e', 'step.sh'], { cwd: wdir, encoding: 'utf8', env: Object.assign({}, process.env,
      { GITHUB_OUTPUT: out, BASE: 'https://example.test/book/', SHA: 'a'.repeat(40), COMPARE: 'true' }, env) });
    let args = ''; try { args = fs.readFileSync(path.join(wdir, 'args'), 'utf8'); } catch (e) {}
    return { status: p.status, log: p.stdout + p.stderr, output: fs.readFileSync(out, 'utf8'), args };
  };
  let w = stepRun({}, null);
  ok(w.status === 0 && /^::notice title=Published site not checked::/m.test(w.log) && !/run=/.test(w.output),
    'a publish of a commit from before the wait has no script in its checkout: a notice, and the tests run as before (' + (w.log.trim().split('\n')[0] || '') + ')');
  w = stepRun({}, 3);
  ok(w.status === 0 && /^run=false$/m.test(w.output), 'code 3 (a newer publish is live): the step passes and turns this run\'s tests off');
  ok(/--compare --newer origin\/main/.test(w.args) && new RegExp('--sha ' + 'a'.repeat(40)).test(w.args), 'after a publish run it compares, looks on origin/main and passes the whole commit (' + w.args + ')');
  w = stepRun({ COMPARE: 'false' }, 0);
  ok(w.status === 0 && !/run=/.test(w.output) && !/--compare|--newer/.test(w.args) && /--root \. /.test(w.args), 'a run by hand only waits for the answers (' + w.args + ')');
  w = stepRun({}, 1);
  ok(w.status === 1 && !/run=/.test(w.output), 'not ready: the step fails, so the gate is red and no test runs');
  w = stepRun({}, 2);
  ok(w.status === 2, 'used wrongly: the step fails too');
  fs.rmSync(wdir, { recursive: true, force: true });

  ok(!/[\u2013\u2014]/.test(fs.readFileSync(SCRIPT, 'utf8')), 'no em or en dashes in the script');

  server.close(); fs.rmSync(dir, { recursive: true, force: true });
  R.forEach(x => console.log(x));
  const n = R.filter(x => x.startsWith('FAIL')).length;
  console.log(n + ' failed of ' + R.length);
  process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); R.forEach(x => console.log(x)); process.exit(1); });
