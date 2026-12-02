// Two of step 4's "Your OK" changes (head chef, 2 Dec 2026, docs/device-coverage/step4/findings.md):
// - Records: from 1100 px the note about what a finished day holds sits in the empty pane beside the nights, so the
//   nights start higher; the count line ("Counted by the nightly run to ... Read 14:00.") stays above them. On a phone
//   and a tablet, with no pane beside the list, the note stays above the nights as before.
// - Suppliers & pars opens the catalogue itself, from the rail, from Overview's row and from Find; the admin tab stays
//   where it was, so Back returns to the page the head chef came from.
// The third, Overview with only its own rows, was not built: the head chef kept the 30 Nov open list.
const L = require('./lib');
const { R, ok } = L.results();
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
// as in tests/records.test.js: in a month's first days the test's nights would sit on last month's page
const DOM = +L.ymd(new Date(L.NOW)).slice(8), NOW = DOM <= 8 ? L.NOW - DOM * 86400000 : L.NOW;
const day = n => L.ymd(new Date(NOW - n * 86400000));
const rows = [];
for (let i = 30; i >= 2; i--) {
  const d = day(i);
  rows.push({ day: d, p: { n: 20, w: 18, t: 17, r: 2, sec: {}, mins: {}, who: {} }, w: { n: 0, reason: {}, sec: {}, items: [] }, x: { out: 0, in: 0 },
    fs: { v: 1, del: [], c: { cv: 1, due: 30, done: 30, miss: [], missN: 0, unable: [], unableN: 0, wait: [], waitN: 0, ev: 0, evRec: 0 }, cool: { k: 'none' } } });
}
const extra = {
  [fsKey(['analysis', 'dashboard'])]: { v: 1, generation: 'g1', at: NOW - 11 * 3600000, from: day(30), to: day(2), days: rows },
  [fsKey(['analysis', 'health'])]: { at: NOW - 11 * 3600000, status: 'ok' }
};
const records = async p => { await L.adminTab(p, 'records'); await L.waitFor(p, () => !!document.querySelector('.rec-days'), null, 5000); await L.settle(p, 200); };
const look = p => p.evaluate(() => {
  const vis = e => !!e && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none';
  const above = document.querySelector('.rec-month .rec-about'), pane = document.querySelector('.rec-pick .rec-about');
  const nights = [...document.querySelectorAll('.rec-dayrow')].map(b => b.getBoundingClientRect());
  return { aboveShown: vis(above), paneShown: vis(pane), countShown: vis(document.querySelector('.rec-month .rec-count')),
    firstNight: nights.length ? Math.round(nights[0].top) : null, inView: nights.filter(r => r.top >= 0 && r.bottom <= innerHeight).length,
    paneWords: pane ? pane.textContent : '', count: (document.querySelector('.rec-month .rec-count') || {}).textContent || '' };
});
(async () => {
  const b = await L.start();

  // Records on the head chef's computer and a laptop: the note in the pane, the nights higher
  for (const [w, h, most] of [[1920, 1080, 6], [1280, 800, 3]]) {
    const p = await L.open(b, '#/admin', { admin: true, clock: NOW, extra, width: w, height: h, touch: false, wait: 2500 });
    await records(p);
    const s = await look(p);
    console.log('MEASURE Records at ' + w + ': first night at ' + s.firstNight + ' px, ' + s.inView + ' nights in view');
    ok(!s.aboveShown && s.paneShown && /Each finished day: deliveries recorded/.test(s.paneWords), w + ': the note about a day sits in the pane beside the nights, not above them (' + JSON.stringify(s) + ')');
    ok(s.countShown && /^Counted by the nightly run to .+\. Read \d\d:\d\d\.$/.test(s.count.trim()), w + ': the count line stays above the nights (' + s.count + ')');
    ok(s.inView >= most, w + ': at least ' + most + ' nights in view (' + s.inView + ')');
    await p.click('.rec-dayrow[data-d="' + day(3) + '"]'); await L.settle(p, 300);
    ok(await p.isVisible('.rec-dayv:not(.rec-pick)') && !(await p.$('.rec-pick')), w + ': a picked day fills the pane');
    ok(await L.overflow(p) <= 0 && !p.errors.length, w + ': no sideways scroll, no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }
  // a phone and a tablet: no pane beside the list, so the note stays above the nights, as before
  for (const [w, h] of [[390, 844], [768, 1024]]) {
    const p = await L.open(b, '#/admin', { admin: true, clock: NOW, extra, width: w, height: h, wait: 2500 });
    await records(p);
    const s = await look(p);
    ok(s.aboveShown && !s.paneShown && s.countShown, w + ': the note and the count line stay above the nights (' + JSON.stringify(s) + ')');
    ok(await L.overflow(p) <= 0 && !p.errors.length, w + ': no sideways scroll, no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  // Suppliers & pars opens the catalogue: from the rail, from Overview's row and from Find; Back returns to where it was
  {
    const p = await L.open(b, '#/admin', { admin: true, width: 1280, height: 800, touch: false, wait: 2000 });
    await L.adminTab(p, 'kitchen-home');
    const hash = () => p.evaluate(() => location.hash);
    const tab = () => p.evaluate(() => ((window.LK_PREP && window.LK_PREP.state) || {}).atab);
    await L.adminTab(p, 'suppliers'); await L.settle(p, 400);
    ok(await hash() === '#/suppliers/manage', 'the rail: Suppliers & pars opens the catalogue (' + await hash() + ')');
    const back = async () => { if (await hash() !== '#/admin') { await p.goBack(); await L.settle(p, 600); } };
    await back();
    ok(await hash() === '#/admin' && await tab() === 'kitchen-home', 'Back returns to Overview, where the head chef was (' + await hash() + ', ' + await tab() + ')');
    if (await tab() !== 'kitchen-home') await L.adminTab(p, 'kitchen-home');
    await L.waitFor(p, () => !!document.querySelector('[data-p="k-open"][data-t="suppliers"]'), null, 4000).catch(() => {});
    await p.click('[data-p="k-open"][data-t="suppliers"]'); await L.settle(p, 400);
    ok(await hash() === '#/suppliers/manage', 'Overview\'s Suppliers & pars row opens the catalogue (' + await hash() + ')');
    await back();
    await p.click('[data-p="a-find"]'); await L.settle(p, 300);
    await p.keyboard.type('Suppliers'); await L.settle(p, 300);
    const hit = await p.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button, [role="dialog"] [role="option"]')].find(e => /Suppliers & pars/.test(e.textContent)); if (b) b.click(); return !!b; });
    await L.settle(p, 500);
    ok(hit && await hash() === '#/suppliers/manage', 'Find: Suppliers & pars opens the catalogue (' + hit + ', ' + await hash() + ')');
    ok(!p.errors.length, 'Suppliers & pars: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  await b.close();
  L.report(R);
})();
