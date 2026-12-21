/* Functions and events, taking them further (council round 1, 21 Dec 2026, docs/fn-next-options/brief.md): today's
   pages on the click-test stand-in, for the reviewers. Never the live book.
     node docs/fn-next-options/today.cjs     from the repo root, click test packages installed (CHROME=... in a cloud session)
   Out: today/<view>-<width>.png at deviceScaleFactor 1 (then saved in 256 colours). Synthetic data: today at 14:00,
   a function on today (Club lunch), the hotel's week and its shows ahead (tests/proofs/show-season.proof.js), Ann
   (cook) on a phone and the tablet, Fay (front of house) on the 1920 screen, Sam (sous chef) on Today's team. */
const path = require('path'), ROOT = process.cwd(), DIR = path.join(ROOT, 'docs/fn-next-options/today');
const L = require(path.join(ROOT, 'tests/lib')), server = require(path.join(ROOT, 'tests/serve'));
const F = require(path.join(ROOT, 'tests/proofs/show-season.proof.js'));
const VIEWS = [['fn', '#/fn', 390, 'ann'], ['fn', '#/fn', 768, 'ann'], ['fn', '#/fn', 1920, 'fay'], ['fn-now', '#/fn/now', 1920, 'fay'], ['fn-now', '#/fn/now', 390, 'ann'],
  ['team', '#/team', 390, 'sam'], ['home', '#/', 390, 'ann'], ['prep', '#/prep', 390, 'ann']];
(async () => {
  const port = 20000 + Math.floor(Math.random() * 20000); await new Promise(r => server.listen(port, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + port + '/', b = await L.start();
  for (const [v, hash, w, who] of VIEWS) {
    const p = await L.open(b, hash, { base, who, extra: F.fixture(L), width: w, height: w === 1920 ? 1080 : w === 768 ? 1024 : 844,
      touch: true, deviceMode: w === 1920 ? 'shared' : undefined, wait: 2400 });
    await L.settle(p, 600);
    await p.screenshot({ path: path.join(DIR, v + '-' + w + '.png') });
    if (v === 'fn' && w === 390) { await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await L.settle(p, 300); await p.screenshot({ path: path.join(DIR, 'fn-foot-390.png') }); }
    console.log(v, w, p.errors.length ? 'errors: ' + p.errors.join(' | ') : 'ok');
    await p.context().close();
  }
  await b.close(); server.close(); process.exit(0);
})();
