// Proof (13 Dec 2026): renamed admin pages use their new names everywhere. Food safety, Prep list, By person and
// Order deadlines are headed with their own names, and the Dashboard's Open buttons say the page names.
// The stand-in, no real data.
// cd tests && npm run prove -- old-page-names
module.exports = {
  title: 'Renamed admin pages use their new names in their headings and buttons',
  asked: 'The admin pages were renamed on 3 Dec 2026, but old names were still on screen: Records, Insights, Team, Order cut-offs (whole-app check, 13 Dec 2026).',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/admin', { admin: true, adminPage: 'records', width: 1280, wait: 1800 });
    const head = sel => p.locator(sel).allInnerTexts().then(a => (a[0] || '').trim());
    await P.step('Admin, Food safety on a 1280 laptop', p, async () => { await L.adminTab(p, 'records'); await L.settle(p, 500); });
    await P.check('Food safety is headed Food safety, not Records', async () => (await head('.a-pane h3.a-title')) === 'Food safety');
    await P.step('Prep list', p, async () => { await L.adminTab(p, 'insights'); await L.settle(p, 600); });
    await P.check('Prep list is headed Prep list, not Insights', async () => (await head('.a-pane h3.a-title')) === 'Prep list');
    await P.step('By person', p, async () => { await L.adminTab(p, 'team'); await L.settle(p, 600); });
    await P.check('By person is headed By person, not Team', async () => (await head('.a-pane h3.a-title')) === 'By person');
    await P.step('Order deadlines', p, async () => { await L.adminTab(p, 'cutoffs'); await L.settle(p, 600); });
    await P.check('Order deadlines is headed Order deadlines, not Order cut-offs', async () => (await head('.a-pane .a-cut .label')) === 'Order deadlines');
    await P.step('The Dashboard', p, async () => { await L.adminTab(p, 'dashboard'); await L.settle(p, 600); });
    await P.check('No Dashboard button says Open Insights', async () => !(await p.locator('.dsh-more').allInnerTexts()).some(t => /Insights/.test(t)));
    await P.check('No sideways scroll and no page errors at 1280', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
