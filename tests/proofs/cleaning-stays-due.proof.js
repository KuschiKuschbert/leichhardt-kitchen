// Proof (16 Dec 2026): a weekly or monthly cleaning job missed on its turn stays due until it is done (the owner took
// the open questions council's answer). The 03:00 run writes today's list; the page shows the job with "Not done since"
// and lets it be ticked. Night close does not wait for it. A made-up kitchen: Ann on Grill, Sam the sous chef.
// cd tests && npm run prove -- cleaning-stays-due
const schedule = require('../../js/cleaning-schedule');
const MON = Date.parse('2026-11-30T04:00:00Z');   // Monday 30 November 2026, 14:00 in the kitchen
const OPEN = 253402178400000, DAY = 86400000, TODAY = '2026-11-30';
const id = code => 'clean-template-' + code;
const JOBS = [['pd-grill-01'], ['sc-grill-01', 'grill'], ['sc-grill-04', 'grill'], ['sc-grill-06', 'grill'], ['c01']];
function extra(L, withList) {
  const k = (...p) => ['kitchens', L.PIN, ...p].join('/'), out = {};
  const all = schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
  out[k('sections', 'grill')] = { name: 'Grill', uses: 5, hidden: false };
  out[k('config', 'main')] = { ...L.seed()[k('config', 'main')], kitSecs: [{ id: 'grill', name: 'Grill' }] };
  JOBS.forEach(([code, sec]) => {
    const d = all.find(t => t.plan.template === code);
    out[k('cleaningTasks', id(code))] = { ...d, section: sec || '', sectionName: sec ? 'Grill' : '', shared: !sec, root: id(code), prev: '', next: '', from: Date.parse('2026-11-01T00:00:00+10:00'), until: OPEN, at: MON - 20 * DAY, by: 'sam' };
  });
  // the 03:00 run's list: "Shelves in the dishpit" (every Tuesday) was not done on Tuesday 24 November
  if (withList) out[k('cleaningCarry', TODAY)] = { day: TODAY, c: { [id('sc-grill-04')]: '2026-11-24' }, at: MON - 11 * 3600000 };
  return out;
}
const pickedGrill = () => { const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); ['ann', 'sam'].forEach(who => localStorage.setItem('lk.sec.' + who, JSON.stringify({ d, sec: 'grill', name: 'Grill', self: true, at: Date.now() }))); };
const ROW = '.cln-row[data-id="' + id('sc-grill-04') + '"]';
const text = (p, sel) => p.evaluate(s => (document.querySelector(s) || {}).innerText || '', sel);

module.exports = {
  title: 'Cleaning: a missed weekly job stays on the list until it is done',
  asked: 'A weekly or monthly job missed on its turn stays due until it is done: it shows "Not done since" on today\'s list and can be ticked; Night close does not wait for it.',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/cleaning', { who: 'ann', width: 390, height: 844, wait: 1000, clock: MON, init: pickedGrill, extra: extra(L, true) });
    await L.waitFor(p, () => !!document.querySelector('.cln-own-clean .cln-row'), null, 8000);
    await p.evaluate(() => document.querySelector('.cln-own-clean').scrollIntoView({ block: 'start' }));
    await L.settle(p, 300);
    await P.step('Ann on Grill, Monday 14:00. Shelves in the dishpit (every Tuesday) was missed last Tuesday', p);
    await P.check('The missed job is on today\'s Grill section clean', async () => !!(await p.$('.cln-own-clean ' + ROW)));
    await P.check('Its line says "Not done since Tue 24 Nov"', async () => /Not done since Tue 24 Nov/.test(await text(p, ROW)));
    await P.check('Night close does not wait for it', async () => {
      const progress = await p.evaluate(d => LK_CLEANING.readCloseProgress(d, 'grill'), TODAY);
      return progress.clean.total === 2 && !/dishpit/.test(JSON.stringify(progress));
    });
    await P.step('She ticks it: one tap, the same as any job', p, async () => {
      await p.click(ROW + ' [data-cln="flow-quick"]');
      await L.waitFor(p, k => { const d = __fake.dump()[k]; return d && d.done && !LK_PREP.unsent(); }, ['kitchens', L.PIN, 'cleaningDone', TODAY + '_' + id('sc-grill-04') + '__daily'].join('/'));
      await L.settle(p, 300);
    });
    await P.check('It is saved on today, for Ann, and the row names her', async () => /Ann/.test(await text(p, ROW)));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/cleaning', { who: 'sam', width: 1280, height: 900, wait: 1000, clock: MON, init: pickedGrill, extra: extra(L, false) });
    await L.waitFor(p, () => !!document.querySelector('.cln-page') && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent), null, 8000);
    await L.settle(p, 300);
    await P.step('If the night\'s list did not come in, Sam (sous chef) is told, after 05:00', p);
    await P.check('Sam sees that missed jobs from earlier days are not known yet', async () => /Missed jobs from earlier days are not known yet/.test(await text(p, '.cln-page')));
    await P.check('No page errors', async () => p.errors.length === 0);
    await p.context().close();
  }
};
