// Proof (13 Dec 2026, docs/kbsnap.md): the covers card says when KBSnap's email could not be read. Made-up numbers only.
// cd tests && npm run prove -- covers-mail-not-read
const path = (L, ...p) => ['kitchens', L.PIN, ...p].join('/');
function extra(L) {
  const DAY = 86400000, ymd = i => L.ymd(new Date(L.NOW - i * DAY)), days = {};
  // last night never came in: a failed read adds no day
  for (let i = 8; i >= 2; i--) days[ymd(i)] = { l: { i: 100 + i, k: 10, f: 18, at: '15:45' }, d: { i: 200 + i, k: 14, f: 22, at: '21:15' }, pc: 'TESTPC1', got: L.NOW - i * DAY };
  return {
    [path(L, 'kbsnap', 'days')]: { v: 1, okAt: L.NOW - 30 * 3600000, failedAt: L.NOW - 2 * 3600000, days },
    [path(L, 'kbsnap', 'team')]: { v: 1, day: L.ymd(new Date(L.NOW)), y: { day: ymd(2), i: 304, rec: null }, held: [] },
    [path(L, 'kbsnap', 'fixes')]: { v: 2, teamOn: false, days: {}, release: {}, at: 1, by: 'head' }
  };
}
module.exports = {
  title: 'The covers card says when KBSnap\'s email could not be read',
  asked: 'When the night job could not read KBSnap\'s email, the head chef sees one line saying so, naming the newest day with numbers, and that day\'s numbers stay under it.',
  async run(P) {
    const { L, b } = P;
    const ready = p => L.waitFor(p, () => { const c = document.querySelector('.cov'); return c && !/Loading/.test(c.textContent); }, null, 10000).catch(() => {});
    for (const width of [1280, 390]) {
      const p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: 900, extra: extra(L), wait: 1600 });
      await ready(p);
      await P.step('Admin Inbox, ' + width + ' px: the covers card after a night the email could not be read', p, () => p.evaluate(() => { const c = document.querySelector('.cov'); if (c) c.scrollIntoView({ block: 'start' }); }));
      await P.check('The card says the email could not be read', () => p.evaluate(() => /Could not read KBSnap's email last night\. The numbers below are from /.test((document.querySelector('.cov') || {}).textContent || '')));
      await P.check('The numbers from the last day are still shown', () => p.evaluate(() => /304 meals\. Lunch 102 meals/.test((document.querySelector('.cov .cov-y') || {}).textContent || '')));
      await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
  }
};
