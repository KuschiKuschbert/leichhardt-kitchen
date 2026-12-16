// Proof (17 Dec 2026): the owner's two answers on missed cleaning. 1: where only chefs use Cleaning, a weekly job missed
// on its turn still carries ("Not done since"). 2: Unable to complete ends the carry, and Records says so, with its note.
// A made-up kitchen: Sam the sous chef, Grill.
// cd tests && npm run prove -- carry-chefs-unable
const schedule = require('../../js/cleaning-schedule');
const MON = Date.parse('2026-11-30T04:00:00Z');   // Monday 30 November 2026, 14:00 in the kitchen
const OPEN = 253402178400000, DAY = 86400000, TODAY = '2026-11-30';
const id = code => 'clean-template-' + code;
function cleaning(L) {
  const k = (...p) => ['kitchens', L.PIN, ...p].join('/'), out = {};
  const all = schedule.sectionDrafts();
  out[k('sections', 'grill')] = { name: 'Grill', uses: 5, hidden: false };
  // Cleaning is on for chefs only: the team does not see it yet
  out[k('config', 'main')] = { ...L.seed()[k('config', 'main')], staffSee: { ...(L.seed()[k('config', 'main')].staffSee || {}), cleaning: false }, kitSecs: [{ id: 'grill', name: 'Grill' }] };
  ['sc-grill-01', 'sc-grill-04'].forEach(code => {
    const d = all.find(t => t.plan.template === code);
    out[k('cleaningTasks', id(code))] = { ...d, section: 'grill', sectionName: 'Grill', shared: false, root: id(code), prev: '', next: '', from: Date.parse('2026-11-01T00:00:00+10:00'), until: OPEN, at: MON - 20 * DAY, by: 'sam' };
  });
  // the 03:00 run's list: "Shelves in the dishpit" (every Tuesday) was not done on Tuesday 24 November
  out[k('cleaningCarry', TODAY)] = { day: TODAY, c: { [id('sc-grill-04')]: '2026-11-24' }, at: MON - 11 * 3600000 };
  return out;
}
// Records: the hood job missed on Monday 7 December, marked Unable to complete on Wednesday 9 December
const NOW = Date.parse('2026-12-10T04:00:00Z');
const ymd = t => new Date(t + 10 * 3600000).toISOString().slice(0, 10), day = n => ymd(NOW - n * DAY);
const turn = day(3), late = day(1);
const whole = o => Object.assign({ cv: 2, due: 52, done: 50, miss: [], missN: 0, unable: [], unableN: 0, wait: [], waitN: 0, ev: 0, evRec: 0, r: [], rN: 0, rn: { due: 0, done: 0, miss: 0, unable: 0, wait: 0 } }, o);
const job = (st, more) => Object.assign({ k: 'w6', t: 'Degrease the extraction hood', s: 'grill', sn: 'Grill', st }, more || {});
function records(L) {
  const key = (...p) => ['kitchens', L.PIN, ...p].join('/'), days = [];
  for (let i = 6; i >= 1; i--) {
    const d = day(i), c = d === turn ? whole({ done: 49, missN: 1, miss: ['Degrease the extraction hood'], r: [job('m')], rN: 1, rn: { due: 1, done: 0, miss: 1, unable: 0, wait: 0 } })
      : d === late ? whole({ lu: [job('u', { turn, n: 'Hood fan out, booked for Friday', by: 'Ann', at: '' })], luN: 1 }) : whole({});
    days.push({ day: d, p: { n: 20, w: 18, t: 17, r: 2, sec: {}, mins: {}, who: {} }, w: { n: 0, reason: {}, sec: {}, items: [] }, x: { out: 0, in: 0 }, fs: { v: 1, del: [], c, cool: { k: 'none' } } });
  }
  return { [key('analysis', 'dashboard')]: { v: 1, generation: 'g1', at: NOW - 11 * 3600000, from: day(6), to: late, days, cleanFrom: day(6), needs: { links: 0 } },
    [key('analysis', 'health')]: { at: NOW - 11 * 3600000, status: 'ok' },
    [key('config', 'main')]: { ...L.seed()[key('config', 'main')], kitSecs: [{ id: 'grill', name: 'Grill' }] } };
}
const ROW = '.cln-row[data-id="' + id('sc-grill-04') + '"]';
const recText = p => p.evaluate(() => (document.querySelector('.rec-dayv') || document.body).innerText);
async function openDay(L, p, d) {
  await p.evaluate(() => { const bk = document.querySelector('[data-p="rec-back"]'); if (bk) bk.click(); }); await L.settle(p, 200);
  await p.evaluate(dd => document.querySelector('.rec-dayrow[data-d="' + dd + '"]').click(), d);
  await L.waitFor(p, () => !!document.querySelector('.rec-dayv .rec-clean'), null, 8000); await L.settle(p, 300);
}

module.exports = {
  title: 'Missed cleaning: chefs-only kitchens carry, and Unable to complete ends it',
  asked: '1: in a kitchen where only chefs use Cleaning, missed jobs carry too. 2: Unable to complete ends the carry, and Records shows it.',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/cleaning', { who: 'sam', width: 390, height: 844, wait: 1000, clock: MON, extra: cleaning(L) });
    await L.waitFor(p, () => !!document.querySelector('.cln-page') && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent), null, 8000);
    for (const button of await p.$$('[data-cln="group"][aria-expanded="false"], [data-cln="line"][aria-expanded="false"]')) await button.click();
    await L.settle(p, 300);
    await p.evaluate(s => { const r = document.querySelector(s); if (r) r.scrollIntoView({ block: 'center' }); }, ROW); await L.settle(p, 200);
    await P.step('Sam the sous chef, Monday 14:00. Cleaning is on for chefs only. Shelves in the dishpit was missed last Tuesday', p);
    await P.check('The missed job is on today\'s list with "Not done since Tue 24 Nov"', async () => /Not done since Tue 24 Nov/.test(await p.evaluate(s => (document.querySelector(s) || {}).innerText || '', ROW)));
    await p.context().close();

    p = await L.open(b, '#/admin', { clock: NOW, admin: true, adminPage: '', who: '', width: 390, height: 844, extra: records(L), wait: 1800 });
    await L.adminTab(p, 'records');
    await L.waitFor(p, () => !!document.querySelector('.rec-dayrow'), null, 8000);
    await openDay(L, p, turn);
    await p.evaluate(() => document.querySelector('#rec-clean-sec').scrollIntoView({ block: 'start' })); await L.settle(p, 200);
    await P.step('Records, Monday 7 December: the hood job was missed, then marked Unable to complete on Wednesday', p);
    await P.check('The missed job says "Not possible Wed 9 Dec" with the note', async () => /Missed: Degrease the extraction hood\. Not ticked by midnight\. Not possible Wed 9 Dec \(Hood fan out, booked for Friday\)\./.test(await recText(p)));
    await P.check('It is never called done late (a phone on the old book shows nothing rather than "Done late")', async () => !/Done late/.test(await recText(p)));
    await openDay(L, p, late);
    await P.step('Wednesday 9 December: the day it was marked', p);
    await P.check('It is listed as not possible, with the turn it missed and the note, and no name', async () => {
      const t = await recText(p);
      return /Not possible, from an earlier day: Degrease the extraction hood \(missed Mon 7 Dec: Hood fan out, booked for Friday\)\./.test(t) && !/\bAnn\b/.test(t);
    });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
