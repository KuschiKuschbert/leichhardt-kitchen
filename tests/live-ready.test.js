// scripts/live-ready.mjs (14 Dec 2026, docs/site-publishing.md): Live click tests wait until the published site answers,
// and serves the commit just published, before any test runs. On 14 Dec a live run failed safe-text.test.js because
// GitHub Pages answered 503 for a guide picture shortly after a publish. Pure node: a made-up site on this computer
// (first 503s then 200, an old version then the new one, never ready), short limits, no real network.
// LIVE_READY_SCRIPT runs the checks against another copy of the script (how the pull request showed they fail without the wait).
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { spawn } = require('child_process');
  const ROOT = path.join(__dirname, '..');
  const SCRIPT = process.env.LIVE_READY_SCRIPT ? path.resolve(process.env.LIVE_READY_SCRIPT) : path.join(ROOT, 'scripts', 'live-ready.mjs');

  // the commit just published, checked out
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-ready-'));
  const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t); };
  put('index.html', '<!doctype html><title>Book</title>'); put('sw.js', '// new worker'); put('js/app.js', '// app'); put('js/prep.js', '// prep');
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
  };
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), m = /^\/(\w+)\/(.+)$/.exec(u.pathname);
    if (!m || !cases[m[1]]) { res.writeHead(404); return res.end(); }
    const key = m[1] + ' ' + m[2]; (asks[key] = asks[key] || []).push({ at: Date.now(), ready: u.searchParams.get('ready') });
    const how = cases[m[1]](m[2], asks[key].length);
    if (how === 'hang') return; // never answers
    if (typeof how === 'number' && how !== 200) { res.writeHead(how); return res.end('Service unavailable'); }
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

  // 5. wrong use stops at once
  r = await run(['--root', dir]);
  ok(r.status === 2 && /^::error title=Published site not checked::Give the site address first/m.test(r.out), 'no site address: it says so and stops');

  // 6. the files it picks
  const L = await import(SCRIPT);
  ok(JSON.stringify(L.pickFiles(dir)) === JSON.stringify(FILES), 'it picks the first guide picture by name');
  ok(JSON.stringify(L.pickFiles(path.join(dir, 'js'))) === JSON.stringify(['index.html', 'sw.js', 'js/app.js', 'js/prep.js']), 'with no guide pictures it asks for the four fixed files only');
  ok(L.pickFiles(ROOT).length === 5 && L.pickFiles(ROOT).every(f => fs.existsSync(path.join(ROOT, f))), 'in this repository every file it picks exists (' + L.pickFiles(ROOT).join(', ') + ')');

  // 7. the workflow: the gate waits once, only when something was published, and longer than the wait itself
  const wf = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'live-tests.yml'), 'utf8');
  const gate = (/^  gate:\n([\s\S]*?)(?=^  [\w-]+:\n)/m.exec(wf) || [])[1] || '';
  const step = (/^      - name: Wait for the published site\n([\s\S]*?)(?=^      - |(?![\s\S]))/m.exec(gate) || [])[1] || '';
  ok(/node scripts\/live-ready\.mjs "\$BASE"/.test(step), 'the gate job runs the wait (once, not once a share)');
  ok(/^        if: steps\.look\.outputs\.run == 'true'$/m.test(step), 'only when something was published: a merge that published nothing waits for nothing');
  ok(/^          COMPARE: \$\{\{ github\.event_name == 'workflow_run' \}\}$/m.test(step), 'it compares versions only after a publish run, which says which commit went out');
  ok(/^          SHA: \$\{\{ github\.event\.workflow_run\.head_sha \|\| github\.sha \}\}$/m.test(step), 'the commit is the one the publish run published');
  const co = (/^      - uses: actions\/checkout@v4\n([\s\S]*?)(?=^      - )/m.exec(gate) || [])[1] || '';
  ok(/ref: \$\{\{ github\.event\.workflow_run\.head_sha \|\| github\.sha \}\}/.test(co) && /if: steps\.look\.outputs\.run == 'true'/.test(co), 'the gate checks out that commit to compare with');
  const limit = +((/--limit-ms (\d+)/.exec(step) || [])[1] || 0), jobMin = +((/^    timeout-minutes: (\d+)$/m.exec(gate) || [])[1] || 0);
  ok(limit >= 120000 && limit <= 300000, 'the wait is a few minutes (' + limit / 1000 + ' s)');
  ok(jobMin * 60000 >= limit + 3 * 60000, 'the gate job outlasts the wait, so its own ::error shows, not GitHub\'s time out (' + jobMin + ' minutes)');
  ok(/needs: gate/.test((/^  test:\n([\s\S]*?)(?=^  [\w-]+:\n)/m.exec(wf) || [])[1] || '') && /needs: gate/.test((/^  venues:\n([\s\S]*)$/m.exec(wf) || [])[1] || ''), 'the five shares and the venue copies both wait for it');

  ok(!/[\u2013\u2014]/.test(fs.readFileSync(SCRIPT, 'utf8')), 'no em or en dashes in the script');

  server.close(); fs.rmSync(dir, { recursive: true, force: true });
  R.forEach(x => console.log(x));
  const n = R.filter(x => x.startsWith('FAIL')).length;
  console.log(n + ' failed of ' + R.length);
  process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); R.forEach(x => console.log(x)); process.exit(1); });
