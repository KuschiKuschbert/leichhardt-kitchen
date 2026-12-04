// The pictures for the bundled guide "Night close, step by step" (G_CLOSE in js/prep.js): one per step, from the book's own
// night close screen on a phone, with the click tests' stand-in for Firebase and made-up data (the real Grill pack down jobs,
// a made-up cook). Nothing is read from or written to the real book. Run it again when the close's screens change:
//   cd tests && npm install && cd .. && node docs/guide-sheets/night-close-shots.cjs
// In a cloud session put CHROME=<chrome-headless-shell path> first, as for the click tests (CLAUDE.md, How changes ship).
const path = require('path');
const L = require(path.join(__dirname, '../../tests/lib'));
const schedule = require(path.join(__dirname, '../../js/cleaning-schedule'));
const OUT = path.join(__dirname, '../../guides/night-close-');
const day = '2026-11-30', clock = Date.parse(day + 'T21:01:00+10:00'); // a Monday, a minute after the close time
const key = n => 'kitchens/' + L.PIN + '/' + n;
const sections = [{ id: 'grill', name: 'Grill' }, { id: 'pass', name: 'Pass' }];
const all = schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
const base = { from: clock - 7 * 86400000, until: 253402178400000, at: clock - 7 * 86400000, by: 'sam', prev: '', next: '' };
function task(code, section) {
  const job = JSON.parse(JSON.stringify(all.find(t => t.plan.template === code)));
  return Object.assign(job, { section: section || '', sectionName: section ? 'Grill' : '', shared: !section, root: code }, base);
}
const extra = { [key('config/main')]: { ...L.seed()[key('config/main')], kitSecs: sections, nightCloseTime: '21:00' } };
['01', '02', '03', '04'].forEach(n => { extra[key('cleaningTasks/pd-grill-' + n)] = task('pd-grill-' + n); });
extra[key('cleaningTasks/sc-grill-01')] = task('sc-grill-01', 'grill');
(async () => {
  const server = process.env.BASE ? null : await new Promise(r => { const s = require(path.join(__dirname, '../../tests/serve')); s.listen(8777, '127.0.0.1', () => r(s)); });
  const b = await L.start();
  // a sharp picture on a phone: twice the pixels (780 x 1688, the dims in G_CLOSE)
  // and the book's real fonts, which the click tests leave out
  const plain = b.newContext.bind(b);
  b.newContext = async o => {
    const ctx = await plain(Object.assign({}, o, { deviceScaleFactor: 2 })), route = ctx.route.bind(ctx);
    ctx.route = (url, fn) => String(url).indexOf('fonts') >= 0 ? Promise.resolve() : route(url, fn);
    return ctx;
  };
  const p = await L.open(b, '#/', { who: 'ann', clock, width: 390, height: 844, touch: true, deviceMode: 'shared', extra,
    profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' },
    init: `localStorage.setItem('lk.sec.ann', ${JSON.stringify(JSON.stringify({ d: day, sec: 'grill', name: 'Grill', self: true, at: clock }))});` });
  await L.waitFor(p, () => location.hash === '#/night-close' && !!document.querySelector('#night-guide [data-night-step]'));
  await L.waitFor(p, () => !/Checking/.test(document.querySelector('[data-night-status]').textContent) && !!document.querySelector('[data-night-book] .cln-row'));
  const shot = async n => { await L.settle(p, 900); await p.screenshot({ path: OUT + n + '.png' }); };
  await p.click('[data-night-step="0"]'); await shot(1);
  await p.locator('[data-night-book] .cln-row').first().click(); await L.settle(p, 500);
  await p.evaluate(() => { const r = document.querySelector('[data-night-book] .cln-row'); scrollTo(0, r.getBoundingClientRect().top + scrollY - 140); });
  await shot(2);
  for (let i = 1; i < 5; i++) { await p.evaluate(() => scrollTo(0, 0)); await p.click('[data-night-step="' + i + '"]'); await shot(i + 2); }
  await b.close(); if (server) server.close();
  console.log('Saved guides/night-close-1.png to -6.png');
})().catch(e => { console.error(e); process.exit(1); });
