// The mix M (8 Dec 2026): B's Off today button and its name list (the first line of the list at every width), B's one
// off line under the services line and the quiet staff line, A's "off all day" in a Take off's answer; Put back skips a
// service already over today; putting an off person on a service clears the mark. Run from a checkout with the preview
// patches applied:  CHROME=<chrome-headless-shell> node docs/sick-day-options/mix-run.cjs
const path = require('path');
const L = require(path.join(__dirname, '../../tests/lib'));
const F = require('./fixture.cjs');
const OUT = __dirname + '/';
const log = (k, v) => console.log(k + ': ' + JSON.stringify(v));
let taps = 0;
const tap = async (p, sel) => { await p.locator(sel).first().click(); taps++; await L.settle(p, 150); };
const sizes = { 390: [390, 844], 768: [768, 1024], 1920: [1920, 1080] };
const open = (b, w, extra, o) => L.open(b, (o && o.hash) || '#/team', Object.assign({ who: 'sam', extra: extra || F.fixture(), wait: 1800, width: sizes[w][0], height: sizes[w][1], init: 'window.__off="M"' }, o || {}));
const ready = p => L.waitFor(p, () => document.querySelectorAll('.tm-person-row').length >= 7, null, 9000);
const dock = p => p.$eval('.tm-save', e => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 300));
const TEAMK = F.TEAM;
(async () => {
  const srv = require(path.join(__dirname, '../../tests/serve'));
  await new Promise(r => srv.listen(8777, '127.0.0.1', r));
  const b = await L.start();
  let saved = null;
  for (const w of [390, 768, 1920]) {
    let p = await open(b, w); await ready(p);
    log('M ' + w + ' opening: first row top px', await p.evaluate(() => Math.round(document.querySelector('.tm-tlrow').getBoundingClientRect().top + scrollY)));
    if (w === 390) await p.screenshot({ path: OUT + 'M-open-390.png' });
    const dateTop0 = await p.evaluate(() => Math.round(document.querySelector('.tm-date-controls, .tm-daypick').getBoundingClientRect().top));
    taps = 0; await tap(p, '[data-p="tm-off-pick"]');
    log('M ' + w + ' list open: date control moved px', (await p.evaluate(() => Math.round(document.querySelector('.tm-date-controls, .tm-daypick').getBoundingClientRect().top))) - dateTop0);
    if (w !== 768) await p.screenshot({ path: OUT + 'M-pick-' + w + '.png' });
    await tap(p, '.tm-off-pick [data-p="tm-off-day"][data-id="mo"]');
    log('M ' + w + ' Mo off all day (button)', { taps, dock: await dock(p) });
    if (w === 390) { await p.evaluate(() => window.scrollTo(0, document.querySelector('.tm-offline').getBoundingClientRect().top + scrollY - 300)); await L.settle(p, 200); await p.screenshot({ path: OUT + 'M-off-390.png' }); }
    if (w === 1920) await p.screenshot({ path: OUT + 'M-off-1920.png' });
    if (w === 768) await p.screenshot({ path: OUT + 'M-off-768.png' });
    await tap(p, '[data-p="tm-save"]');
    await L.waitFor(p, k => (window.__fake.dump()[k] || {}).v === 2, TEAMK, 8000).catch(() => {});
    const rec = (await p.evaluate(() => window.__fake.dump()))[TEAMK];
    log('M ' + w + ' then Save', { taps, moOn: rec.on.filter(o => o.id === 'mo').length, off: (rec.off || []).map(o => o.id + ' by ' + o.by + ' ' + o.was.length + ' services') });
    log('M ' + w + ' sideways scroll, errors', { over: await L.overflow(p), errors: p.errors });
    if (w === 390) saved = rec;
    await p.context().close();
  }
  // A's link: Take off one service, then off all day from its answer
  let p = await open(b, 390); await ready(p); taps = 0;
  await tap(p, '[data-p="tm-off"][data-id="bea"][data-sh="lunch"]'); await tap(p, '[data-p="tm-off"][data-id="bea"][data-sh="lunch"]');
  await p.evaluate(() => { const e = document.querySelector('.tm-tlundo'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 300); }); await L.settle(p, 200);
  await p.screenshot({ path: OUT + 'M-link-390.png' });
  log('M 390 the Take off answer', await p.$eval('.tm-tlundo', e => e.innerText.replace(/\s+/g, ' ')));
  await tap(p, '[data-p="tm-off-day"][data-id="bea"]');
  log('M 390 Bea off all day from the link', { taps, line: await p.$eval('.tm-offline', e => e.innerText.replace(/\s+/g, ' ')) });
  // never off and on: Add a service for Bea clears the mark
  await L.pick(p, 'select[data-k="tm-addsvc:mo"]', 'smoker').catch(() => {});
  await p.context().close();
  // after Save and a reload at 16:00: Put back skips Lunch (over at 15:00)
  const ex = F.fixture(); ex[TEAMK] = saved;
  p = await open(b, 390, ex, { clock: L.NOW + 2 * 3600000 }); await ready(p);
  log('M 390 reopened at 16:00', await p.$eval('.tm-offline', e => e.innerText.replace(/\s+/g, ' ')));
  taps = 0; await tap(p, '[data-p="tm-off-back"][data-id="mo"]');
  log('M 390 Put back at 16:00', { taps, dock: await dock(p), moServices: await p.$$eval('.tm-person-row[data-id="mo"] .tm-tlsvc', l => l.map(e => e.getAttribute('data-sh'))) });
  await p.context().close();
  // an off person put on a service by Add staff: the mark goes
  p = await open(b, 390, ex); await ready(p);
  await tap(p, '[data-p="tm-add-staff"]');
  await p.locator('input[data-k="tm-quick-person:mo"]').check(); await L.settle(p, 150);
  await tap(p, '[data-p="tm-quick-add"]');
  log('M 390 Add staff puts Mo on: off line left', await p.evaluate(() => { const e = document.querySelector('.tm-offline'); return e ? e.innerText.replace(/\s+/g, ' ') : 'gone'; }));
  await p.context().close();
  // a cook's view: the sous chef's Home, View today's full team
  p = await open(b, 390, ex, { hash: '#/prep' });
  await p.evaluate(() => { location.hash = '#/'; }); await L.settle(p, 1500);
  const full = p.locator('text=View today\'s full team'); if (await full.count()) { await full.first().click(); await L.settle(p, 400); }
  log('M Home full team mentions Mo', await p.evaluate(() => (document.body.innerText.match(/[^\n]*\bMo\b[^\n]*/g) || []).slice(0, 3)));
  await p.context().close();
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
