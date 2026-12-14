// Proof (14 Dec 2026, docs/overnight-checks.md): Backup and overnight checks in the owner's Inbox, design M. Made-up
// records only, on the click-test stand-in. cd tests && npm run prove -- overnight-checks
const path = (L, ...p) => ['kitchens', L.PIN, ...p].join('/');
const H = 3600000, DAY = 24 * H;
const RUN = 'https://github.com/KuschiKuschbert/leichhardt-kitchen/actions/runs/123/job/456';
function base(L, jobs) {
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const t = L.NOW - (i + 1) * DAY, n = 20 + (i % 3);
    days.push({ day: L.ymd(new Date(t)), p: { n, w: n - 2, t: n - 3, r: 2, sec: { Larder: 8 }, mins: { Larder: [60, 70] }, who: { sam: 5 } },
      w: { n: 1, reason: { excess: 1 }, sec: { Larder: 1 }, items: [{ t: 'Brisket', u: 'kg', a: 0.5, n: 1 }] }, x: { out: 1, in: 0 } });
  }
  const J = (st, x) => Object.assign({ st, last: L.NOW - 11 * H, good: L.NOW - 11 * H, url: '', step: '' }, x || {});
  return {
    [path(L, 'analysis', 'dashboard')]: { v: 1, generation: 'g1', at: L.NOW - 11 * H, from: days[0].day, to: days[days.length - 1].day, days, needs: { links: 3, training: 0, inTraining: 0 } },
    // the nightly numbers ran fine: this is what the old row read, so it said "The nightly run finished."
    [path(L, 'analysis', 'health')]: { at: L.NOW - 11 * H, status: 'ok' },
    [path(L, 'analysis', 'jobs')]: { v: 1, at: L.NOW - 9 * H, jobs: Object.assign({ backup: J('ok'), learn: J('ok'), analysis: J('ok'),
      lock: J('ok', { last: L.NOW - 2 * DAY, good: L.NOW - 2 * DAY }), rules: J('ok', { last: L.NOW - 5 * DAY, good: L.NOW - 5 * DAY }) }, jobs || {}) }
  };
}
const failedBackup = L => base(L, { backup: { st: 'failed', last: L.NOW - 10.5 * H, good: L.NOW - 34.5 * H, url: RUN, step: 'Check the key is there before reading anything' } });
const first = p => p.evaluate(() => { const e = document.querySelector('.dsh-needs .dsh-need'); return e ? { cls: e.className, text: e.textContent, btn: (e.querySelector(':scope > button') || {}).textContent || '' } : {}; });
const needs = p => p.evaluate(() => (document.querySelector('.dsh-needs') || {}).textContent || '');

module.exports = {
  title: 'Backup and overnight checks: a failed backup is the first row of the owner\'s Inbox',
  asked: 'Add a Nightly jobs row to the Inbox. Build M as you suggested: a failed backup, lock check or rules publish first and red, the name Backup and overnight checks, a dated all clear.',
  async run(P) {
    const { L, b } = P;
    const ready = (p, rx) => L.waitFor(p, r => new RegExp(r).test((document.querySelector('.dsh-needs') || {}).textContent || ''), rx, 10000).catch(() => {});
    for (const width of [390, 1280]) {
      let p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: width < 500 ? 844 : 900, extra: failedBackup(L), wait: 1600 });
      await L.waitFor(p, () => window.LK_PREP.state.platformSt === 'ok', null, 8000).catch(() => {});
      await ready(p, 'nightly backup failed|nightly run finished');
      await P.step('The owner opens the Inbox, ' + width + ' px, the morning after the backup failed at its first step', p, () => p.evaluate(() => { const e = document.querySelector('.dsh-needs'); if (e) { e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); } }));
      await P.check(width + ': the first row says the nightly backup failed, in red, and when the last copy was', async () => {
        const f = await first(p); return /dsh-need-due/.test(f.cls || '') && /FailedThe nightly backup failedNo copy since .+ at \d\d:\d\d\./i.test(f.text || '');
      });
      await P.check(width + ': its button opens the failed job in GitHub, in a new tab', async () => {
        await p.evaluate(() => { window.open = (...a) => { window.__opened = a; return null; }; });
        const btn = p.locator('.dsh-needs [data-dsh="gh"]');
        if (!(await btn.count())) return false;
        await btn.first().click(); await L.settle(p, 200);
        return JSON.stringify(await p.evaluate(() => window.__opened)) === JSON.stringify([RUN, '_blank', 'noopener']);
      });
      await P.check(width + ': the old words "The nightly run finished." are gone', async () => !/nightly run finished/i.test(await needs(p)));
      await P.check(width + ': no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();

      p = await L.open(b, '#/admin', { admin: true, adminPage: '', who: '', width, height: width < 500 ? 844 : 900, extra: base(L), wait: 1600 });
      await L.waitFor(p, () => window.LK_PREP.state.platformSt === 'ok', null, 8000).catch(() => {});
      await ready(p, 'overnight checks fine|nightly run finished');
      await P.step('A good morning, ' + width + ' px: no row, and the quiet line says when the checks ran', p, () => p.evaluate(() => { const e = document.querySelector('.dsh-needs .dsh-clear') || document.querySelector('.dsh-needs'); if (e) e.scrollIntoView({ block: 'center' }); }));
      await P.check(width + ': a good morning says "Backup and overnight checks fine, last checked today at 05:00."', async () => /Backup and overnight checks fine, last checked today at 05:00\./.test(await needs(p)));
      await p.context().close();
    }
  }
};
