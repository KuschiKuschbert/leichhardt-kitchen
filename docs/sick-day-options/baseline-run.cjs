// Today's team before a sick day can be marked (7 Dec 2026): a sous chef on #/team, the test stand-in, made-up staff
// (fixture.cjs: sections, Dishy, a busy Dinner). Run from the repo:  CHROME=<chrome-headless-shell> node docs/sick-day-options/baseline-run.cjs
const path = require('path');
const L = require(path.join(__dirname, '../../tests/lib'));
const F = require('./fixture.cjs');
const OUT = __dirname + '/';
const log = (k, v) => console.log(k + ': ' + JSON.stringify(v));
let taps = 0;
const tap = async (p, sel) => { await p.locator(sel).first().click(); taps++; await L.settle(p, 150); };
const choose = async (p, sel, v) => { await L.pick(p, sel, String(v)); taps++; await L.settle(p, 150); };
const sizes = { 390: [390, 844], 768: [768, 1024], 1920: [1920, 1080] };
const words = p => p.evaluate(() => document.body.innerText.match(/(Too few|too few)[^\n]*/g) || []);
(async () => {
  const srv = require(path.join(__dirname, '../../tests/serve'));
  await new Promise(r => srv.listen(8777, '127.0.0.1', r));
  const b = await L.start();
  for (const w of [390, 768, 1920]) {
    const [W, Ht] = sizes[w];
    let p = await L.open(b, '#/team', { who: 'sam', extra: F.fixture(), wait: 1800, width: W, height: Ht });
    await L.waitFor(p, () => document.querySelectorAll('.tm-person-row').length >= 9, null, 9000);
    await p.screenshot({ path: OUT + 'baseline-' + w + '.png' });
    // Mo rings in sick: the chef takes Mo off each of Lunch, All day and Dinner (two taps each), then Save
    taps = 0;
    for (const sh of ['lunch', 'allday', 'dinner']) { await tap(p, '[data-p="tm-off"][data-id="mo"][data-sh="' + sh + '"]'); await tap(p, '[data-p="tm-off"][data-id="mo"][data-sh="' + sh + '"]'); }
    const txt = await p.evaluate(() => document.body.innerText);
    log(w + ' Mo off the whole day', { taps, moStillNamed: /\bMo\b/.test(txt.split('Copy a day')[0]), dishy: (txt.match(/![^\n]*/g) || []), dock: await p.$eval('.tm-save', e => e.innerText.replace(/\s+/g, ' ').slice(0, 260)) });
    if (w === 390) { await p.evaluate(() => window.scrollTo(0, 0)); await L.settle(p, 150); await p.screenshot({ path: OUT + 'baseline-off-390.png' }); }
    await tap(p, '[data-p="tm-save"]');
    await L.waitFor(p, () => /saved/i.test(document.querySelector('.tm-save').innerText), null, 5000).catch(() => {});
    log(w + ' then Save', { taps, said: await p.$eval('.tm-save', e => e.innerText.replace(/\s+/g, ' ').slice(0, 200)) });
    if (w === 390) await p.screenshot({ path: OUT + 'baseline-after-390.png' });
    log(w + ' sideways scroll, errors', { over: await L.overflow(p), errors: p.errors });
    await p.context().close();
  }
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
