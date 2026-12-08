// Round 2 previews (8 Dec 2026): Off today, designs A, B and C (window.__off) in the test stand-in, a sous chef on
// #/team, made-up staff (fixture.cjs). Run from a checkout with preview-prep.patch and preview-css.patch applied:
//   CHROME=<chrome-headless-shell> node docs/sick-day-options/preview-run.cjs [A B C]
const path = require('path');
const L = require(path.join(__dirname, '../../tests/lib'));
const F = require('./fixture.cjs');
const OUT = __dirname + '/';
const log = (k, v) => console.log(k + ': ' + JSON.stringify(v));
let taps = 0, keys = 0;
const tap = async (p, sel) => { await p.locator(sel).first().click(); taps++; await L.settle(p, 150); };
const sizes = { 390: [390, 844], 768: [768, 1024], 1920: [1920, 1080] };
const open = (b, v, w, extra, who, hash) => L.open(b, hash || '#/team', { who: who || 'sam', extra: extra || F.fixture(), wait: 1800, width: sizes[w][0], height: sizes[w][1], init: 'window.__off=' + JSON.stringify(v) });
const ready = p => L.waitFor(p, () => document.querySelectorAll('.tm-person-row').length >= 8, null, 9000);
const dock = p => p.$eval('.tm-save', e => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 300));
const firstRowTop = p => p.evaluate(() => { const r = document.querySelector('.tm-tlrow'); return r ? Math.round(r.getBoundingClientRect().top + scrollY) : -1; });
const dump = p => p.evaluate(() => window.__fake.dump());
const TEAMK = F.TEAM;
async function markMo(p, v, shoot) {
  if (v === 'A') { await tap(p, '[data-p="tm-off"][data-id="mo"][data-sh="lunch"]'); await tap(p, '[data-p="tm-off"][data-id="mo"][data-sh="lunch"]'); await tap(p, '[data-p="tm-off-day"][data-id="mo"]'); }
  if (v === 'B') { await tap(p, '[data-p="tm-off-pick"]'); if (shoot) await p.screenshot({ path: OUT + 'B-pick-' + shoot + '.png' }); await tap(p, '.tm-off-pick [data-p="tm-off-day"][data-id="mo"]'); }
  if (v === 'C') { await p.click('#tm-find'); taps++; await p.keyboard.type('mo'); keys += 2; await L.settle(p, 300); await tap(p, '[data-p="tm-off-day"][data-id="mo"]'); }
}
(async () => {
  const srv = require(path.join(__dirname, '../../tests/serve'));
  await new Promise(r => srv.listen(8777, '127.0.0.1', r));
  const b = await L.start();
  const want = process.argv.slice(2).length ? process.argv.slice(2) : ['A', 'B', 'C'];
  for (const v of want) for (const w of [390, 768, 1920]) {
    let p = await open(b, v, w); await ready(p);
    log(v + ' ' + w + ' opening: first row top px', await firstRowTop(p));
    if (w === 390) await p.screenshot({ path: OUT + v + '-open-390.png' });
    taps = 0; keys = 0; await markMo(p, v, w === 390 || w === 1920 ? w : 0);
    const before = { taps, keys, dock: await dock(p) };
    log(v + ' ' + w + ' Mo off the whole day (before Save)', before);
    if (w === 390) {
      await p.evaluate(() => { const e = document.querySelector('.tm-offrow, .tm-offline, .tm-offfold') || document.querySelector('.tm-plan'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 260); });
      await L.settle(p, 200); await p.screenshot({ path: OUT + v + '-off-390.png' });
    }
    if (w === 1920) await p.screenshot({ path: OUT + v + '-off-1920.png' });
    if (w === 768) await p.screenshot({ path: OUT + v + '-off-768.png' });
    await tap(p, '[data-p="tm-save"]');
    await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 2, TEAMK, 8000).catch(() => {});
    const st = await dump(p), rec = st[TEAMK] || {};
    log(v + ' ' + w + ' then Save', { taps, keys, moOn: (rec.on || []).filter(o => o.id === 'mo').length, off: rec.off, dishy: rec.dishy, dock: await dock(p) });
    log(v + ' ' + w + ' sideways scroll, errors', { over: await L.overflow(p), errors: p.errors });
    await p.context().close();
    if (w !== 390) continue;
    // Put back after Save and a reload: the saved day, opened again
    const ex = F.fixture(); ex[TEAMK] = rec;
    p = await open(b, v, 390, ex); await L.waitFor(p, () => document.querySelectorAll('.tm-person-row').length >= 7, null, 9000);
    const seen = await p.evaluate(() => (document.querySelector('.tm-offrow, .tm-offline, .tm-offfold summary') || {}).innerText || '');
    log(v + ' reopened after Save: what says Mo is off', seen.replace(/\s+/g, ' '));
    if (v === 'C') { await tap(p, '.tm-offfold summary'); }
    taps = 0; await tap(p, '[data-p="tm-off-back"][data-id="mo"]');
    const mo = await p.evaluate(() => { const r = document.querySelector('.tm-person-row[data-id="mo"]'); return r ? r.innerText.replace(/\s+/g, ' ').slice(0, 220) : 'no row'; });
    log(v + ' Put back after reload', { taps, row: mo, dock: await dock(p) });
    await p.context().close();
    // a cook's Home
    p = await open(b, v, 390, ex, 'sam', '#/prep');
    await p.evaluate(() => { location.hash = '#/'; }); await L.settle(p, 1500);
    const full = p.locator('text=View today\'s full team'); if (await full.count()) { await full.first().click(); await L.settle(p, 400); }
    await p.evaluate(() => { const e = document.querySelector('.tm-home-off') || document.getElementById('hm-team'); if (e) window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 500); }); await L.settle(p, 200);
    log(v + ' Sous chef Home (On today) mentions Mo', await p.evaluate(() => (document.body.innerText.match(/[^\n]*\bMo\b[^\n]*/g) || []).slice(0, 3)));
    await p.screenshot({ path: OUT + v + '-home-390.png', fullPage: false });
    await p.context().close();
  }
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
