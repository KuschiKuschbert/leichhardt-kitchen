// Proof (13 Dec 2026): renamed admin pages use their new names everywhere. Food safety, Prep list, By person and
// Order deadlines are headed with their own names (on a laptop the tab above says it, so the heading is not drawn twice), the Dashboard's Open buttons say Prep list, and Wastage says Log wastage.
// The stand-in, example numbers only.
// cd tests && npm run prove -- old-page-names
const DAY = 86400000;
// 30 finished nights of example numbers, so the Dashboard draws its headlines and Load by weekday (as admin-dashboard.test.js)
function dash(L) {
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const t = L.NOW - (i + 1) * DAY, day = L.ymd(new Date(t)), w = i < 7 ? 3 : 1;
    days.push({ day, p: { n: 20, w: 18, t: 17, r: 2, sec: { Larder: 8, Grill: 6, Garnish: 4 }, mins: { Larder: [60, 70, 80], Grill: [40, 45, 50], Garnish: [200, 210, 220] }, who: { sam: 5 } },
      w: { n: w, reason: { excess: w }, sec: { Larder: w }, items: [{ t: 'Brisket', u: 'kg', a: 0.5 * w, n: w }] }, x: { out: 1, in: 0 } });
  }
  const at = L.NOW - 11 * 3600000, path = (...p) => ['kitchens', L.PIN, ...p].join('/');
  return { [path('analysis', 'dashboard')]: { v: 1, generation: 'g1', at, from: days[0].day, to: days[days.length - 1].day, days },
    [path('analysis', 'health')]: { at, status: 'ok' } };
}
module.exports = {
  title: 'Renamed admin pages use their new names in their headings and buttons',
  asked: 'The admin pages were renamed on 3 Dec 2026, but old names were still on screen: Records, Insights, Team, Order cut-offs, Open Insights, Log waste (whole-app check, 13 Dec 2026).',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/admin', { admin: true, adminPage: 'records', width: 1280, extra: dash(L), wait: 1800 });
    // the page's heading now repeats its tab's name, so on a laptop it is kept for screen readers and not drawn twice
    // (head chef, 27 Nov 2026, the a-tab-echo rule): the check reads its words and that it is the tab's echo
    const head = sel => p.locator(sel).first().evaluate(el => el.classList.contains('a-tab-echo') ? el.textContent.trim() : 'drawn: ' + el.textContent.trim()).catch(() => '');
    await P.step('Admin, Food safety on a 1280 laptop', p, async () => { await L.adminTab(p, 'records'); await L.settle(p, 500); });
    await P.check('Food safety is named Food safety under its tab, not Records', async () => (await head('.a-pane h3.a-title')) === 'Food safety');
    await P.step('Prep list', p, async () => { await L.adminTab(p, 'insights'); await L.settle(p, 600); });
    await P.check('Prep list is named Prep list under its tab, not Insights', async () => (await head('.a-pane h3.a-title')) === 'Prep list');
    await P.step('By person', p, async () => { await L.adminTab(p, 'team'); await L.settle(p, 600); });
    await P.check('By person is named By person under its tab, not Team', async () => (await head('.a-pane h3.a-title')) === 'By person');
    await P.step('Order deadlines', p, async () => { await L.adminTab(p, 'cutoffs'); await L.settle(p, 600); });
    await P.check('Order deadlines is named Order deadlines under its tab, not Order cut-offs', async () => (await head('.a-pane .a-cut .label')) === 'Order deadlines');
    await P.step('The Dashboard (How we\'re going)', p, async () => {
      await L.adminTab(p, 'dashboard');
      await L.waitFor(p, () => document.querySelectorAll('.dsh-more').length >= 2, null, 10000);
      await p.evaluate(() => { const b = document.querySelector('.dsh-head .dsh-more'); if (b) b.scrollIntoView({ block: 'center' }); });
    });
    await P.check('The Dashboard says Open Prep list, never Open Insights', async () => { const o = (await p.locator('.dsh-more').allInnerTexts()).map(t => t.trim()); return o.includes('Open Prep list') && !o.some(t => /Insights/.test(t)); });
    await P.check('No sideways scroll and no page errors at 1280', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
    const w = await L.open(b, '#/waste', { who: 'sam', wait: 1600 });
    await P.step('Sam opens Wastage on a 390 px phone', w);
    await P.check('The Wastage button says Log wastage, like Night close', async () => ((await w.locator('.w-logbtn').allInnerTexts())[0] || '').trim() === 'Log wastage');
    await w.context().close();
  }
};
