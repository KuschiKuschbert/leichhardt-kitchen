// Off today, step 2 (8 Dec 2026): the implemented page at 390, 768 and 1920, with the round 2 fixture (sous chef Sam):
// where the first row starts, Mo off in 2 taps, the line, sideways scroll. Run from a checkout of the book:
//   CHROME=<chrome-headless-shell> node docs/sick-day-options/step2-run.cjs
const path = require('path');
const L = require(path.join(__dirname, '../../tests/lib'));
const F = require('./fixture.cjs');
const OUT = __dirname + '/';
const sizes = { 390: [390, 844], 768: [768, 1024], 1920: [1920, 1080] };
const log = (k, v) => console.log(k + ': ' + JSON.stringify(v));
(async () => {
  const srv = require(path.join(__dirname, '../../tests/serve'));
  await new Promise(r => srv.listen(8777, '127.0.0.1', r));
  const b = await L.start();
  for (const w of [390, 768, 1920]) {
    const p = await L.open(b, '#/team', { who: 'sam', extra: F.fixture(), wait: 1800, width: sizes[w][0], height: sizes[w][1] });
    await L.waitFor(p, () => document.querySelectorAll('.tm-person-row').length >= 7, null, 9000);
    log(w + ' first row top px', await p.evaluate(() => Math.round(document.querySelector('.tm-tlrow').getBoundingClientRect().top + scrollY)));
    if (w === 390) await p.screenshot({ path: OUT + 'S2-open-390.png' });
    await p.click('.tm-focus-toolbar [data-p="tm-off-pick"]'); await L.settle(p, 200);
    if (w !== 768) await p.screenshot({ path: OUT + 'S2-pick-' + w + '.png' });
    await p.click('.tm-off-names [data-p="tm-off-day"][data-id="mo"]'); await L.settle(p, 300);
    log(w + ' after 2 taps', await p.$eval('.tm-offline', e => e.innerText.replace(/\s+/g, ' ')));
    await p.evaluate(() => scrollTo(0, 0)); await L.settle(p, 150);
    await p.screenshot({ path: OUT + 'S2-off-' + w + '.png' });
    log(w + ' sideways scroll, errors', { over: await L.overflow(p), errors: p.errors });
    await p.context().close();
  }
  await b.close(); srv.close(); process.exit(0);
})();
