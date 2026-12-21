// KBSnap 2.12 (21 Dec 2026, docs/kbsnap-helper-screens-options/brief.md, the mix): two ODM screens at the venue both
// sent the covers report. The head chef's covers card names them at the top, with the fix on the extra screen.
// cd tests && npm run prove -- covers-two-screens
const DAY = 86400000;
module.exports = {
  title: 'Two screens sent the covers report',
  asked: 'If two KBSnap screens at one venue both send the daily report, the owner sees it in the book, with what to change on the extra screen.',
  async run(P) {
    const { L, b } = P;
    const ymd = i => L.ymd(new Date(L.NOW - i * DAY)), path = (...p) => ['kitchens', L.PIN, ...p].join('/');
    const days = {};
    for (let i = 8; i >= 1; i--) days[ymd(i)] = { l: { i: 100 + i, k: 10, f: 18, at: '15:45' }, d: { i: 200 + i, k: 14, f: 22, at: '21:15' }, pc: 'TESTPC1', got: L.NOW - i * DAY };
    days[ymd(1)].two = ['Kitchen ODM 1', 'Kitchen ODM 2'];
    days[ymd(3)].two = ['Kitchen ODM 1', 'Kitchen ODM 2'];
    const extra = {
      [path('kbsnap', 'days')]: { v: 1, okAt: L.NOW - 5 * 3600000, failedAt: 0, days },
      [path('kbsnap', 'fixes')]: { v: 2, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }
    };
    for (const width of [390, 1280]) {
      const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: 900, extra, wait: 1600 });
      await L.waitFor(p, () => { const c = document.querySelector('.cov'); return c && !/Loading/.test(c.textContent); }, null, 10000).catch(() => {});
      await P.step('The owner opens the Inbox at ' + width + ' px: the covers card', p, async () => {
        await p.evaluate(() => { const c = document.querySelector('.cov'); if (c) c.scrollIntoView({ block: 'start' }); });
      });
      await P.check(width + ': the card\'s top line says two screens sent the report, names them and the last day', () => p.evaluate(() => {
        const e = document.querySelector('.cov .cov-two');
        return !!e && /^Two screens sent the covers report on 2 days this week, the last on .+: Kitchen ODM 1 and Kitchen ODM 2\. Only one should\./.test(e.textContent);
      }));
      await P.check(width + ': it says what to change on the extra screen, in KBSnap\'s own words', () => p.evaluate(() => {
        const e = document.querySelector('.cov .cov-two');
        return !!e && /the KB icon by the clock, Settings, More settings, untick Send the daily report from this screen\.$/.test(e.textContent);
      }));
      await P.check(width + ': last night\'s numbers still show below it, with no new read', async () => {
        const reads = await p.evaluate(() => window.__fake.bill.filter(x => /\/kbsnap\//.test(x.path)).length);
        return reads === 3 && await p.evaluate(() => !!document.querySelector('.cov .cov-two + .cov-y, .cov .cov-two ~ .cov-y'));
      });
      await P.check(width + ': no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
  }
};
