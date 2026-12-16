// Proof (16 Dec 2026): a weekly or monthly cleaning job missed on its turn and done on a later day (it stays due until
// done) shows in Records as done late: on the missed turn, and on the day it was done. Made-up kitchen and names.
// cd tests && npm run prove -- records-late-clean
const NOW = Date.parse('2026-12-10T04:00:00Z');   // Thursday 10 December 2026, 14:00 in the kitchen (Records lists one month at a time)
const DAY = 86400000, ymd = t => new Date(t + 10 * 3600000).toISOString().slice(0, 10), day = n => ymd(NOW - n * DAY);
const turn = day(3), late = day(1);   // missed Monday 7 December, done late Wednesday 9 December
const whole = o => Object.assign({ cv: 2, due: 52, done: 50, miss: [], missN: 0, unable: [], unableN: 0, wait: [], waitN: 0, ev: 0, evRec: 0, r: [], rN: 0, rn: { due: 0, done: 0, miss: 0, unable: 0, wait: 0 } }, o);
const job = (st, more) => Object.assign({ k: 'w1', t: 'Shelves in the dishpit', s: 'grill', sn: 'Grill', st }, more || {});
function extra(L) {
  const key = (...p) => ['kitchens', L.PIN, ...p].join('/'), days = [];
  for (let i = 6; i >= 1; i--) {
    const d = day(i), c = d === turn ? whole({ done: 49, missN: 1, miss: ['Shelves in the dishpit'], r: [job('m')], rN: 1, rn: { due: 1, done: 0, miss: 1, unable: 0, wait: 0 } })
      : d === late ? whole({ l: [job('d', { turn, by: 'Ann', at: '15:10' })], lN: 1 }) : whole({});
    days.push({ day: d, p: { n: 20, w: 18, t: 17, r: 2, sec: {}, mins: {}, who: {} }, w: { n: 0, reason: {}, sec: {}, items: [] }, x: { out: 0, in: 0 }, fs: { v: 1, del: [], c, cool: { k: 'none' } } });
  }
  return { [key('analysis', 'dashboard')]: { v: 1, generation: 'g1', at: NOW - 11 * 3600000, from: day(6), to: late, days, cleanFrom: day(6), needs: { links: 0 } },
    [key('analysis', 'health')]: { at: NOW - 11 * 3600000, status: 'ok' },
    [key('config', 'main')]: { ...L.seed()[key('config', 'main')], kitSecs: [{ id: 'grill', name: 'Grill' }] } };
}
const text = p => p.evaluate(() => (document.querySelector('.rec-dayv') || document.body).innerText);
async function openDay(L, p, d) {
  await p.evaluate(() => { const bk = document.querySelector('[data-p="rec-back"]'); if (bk) bk.click(); }); await L.settle(p, 200);
  await p.evaluate(dd => document.querySelector('.rec-dayrow[data-d="' + dd + '"]').click(), d);
  await L.waitFor(p, () => !!document.querySelector('.rec-dayv .rec-clean'), null, 8000); await L.settle(p, 300);
}

module.exports = {
  title: 'Records: a missed weekly job done later shows as done late',
  asked: 'A weekly or monthly job missed on its turn and done on a later day shows in Records as done late, on the missed turn and on the day it was done.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/admin', { clock: NOW, admin: true, adminPage: '', who: '', width: 390, height: 844, extra: extra(L), wait: 1800 });
    await L.adminTab(p, 'records');
    await L.waitFor(p, () => !!document.querySelector('.rec-dayrow'), null, 8000);
    await openDay(L, p, turn);
    await p.evaluate(() => document.querySelector('#rec-clean-sec').scrollIntoView({ block: 'start' })); await L.settle(p, 200);
    await P.step('The owner opens Monday 7 December in Records: Shelves in the dishpit was missed', p);
    await P.check('The missed job says it was done late on Wed 9 Dec', async () => /Missed: Shelves in the dishpit\. Not ticked by midnight\. Done late Wed 9 Dec\./.test(await text(p)));
    await P.check('No person\'s name on the face of the page', async () => !/\bAnn\b/.test(await text(p)));
    await openDay(L, p, late);
    await P.step('Wednesday 9 December: the day it was done', p);
    await P.check('It is listed as done late, with the turn it missed', async () => /Done late: Shelves in the dishpit \(missed Mon 7 Dec\)\./.test(await text(p)));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
