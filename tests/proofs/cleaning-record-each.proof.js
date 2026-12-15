// Proof (15 Dec 2026): a cook's Cleaning page heads the floor clean "Floors after shelving". That job is recorded after
// each service, so nobody knows how many there will be, and its heading said "0 of 0": it read as nothing to do while
// the floor was not done. It now says "Record each", then "1 recorded" once a cook records one, as Night close does.
// cd tests && npm run prove -- cleaning-record-each
const schedule = require('../../js/cleaning-schedule');
const MON = Date.parse('2026-11-30T04:00:00Z');   // Monday 30 November 2026, 14:00 in the kitchen
const OPEN = 253402178400000, DAY = 86400000;
const id = code => 'clean-template-' + code;
const all = () => schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
function extra(L, recorded) {
  const k = (...p) => ['kitchens', L.PIN, ...p].join('/'), out = {};
  out[k('sections', 'grill')] = { name: 'Grill', uses: 5, hidden: false };
  out[k('config', 'main')] = { ...L.seed()[k('config', 'main')], kitSecs: [{ id: 'grill', name: 'Grill' }] };
  ['pd-grill-01', 'pd-grill-02', 'c03'].forEach(code => {
    const d = all().find(t => t.plan.template === code);
    out[k('cleaningTasks', id(code))] = { ...d, section: '', sectionName: '', shared: true, root: id(code), prev: '', next: '', from: Date.parse('2026-11-01T00:00:00+10:00'), until: OPEN, at: MON - 20 * DAY, by: 'sam' };
  });
  if (recorded) out[k('cleaningDone', '2026-11-30_' + id('c03') + '__service-lunch')] = { day: '2026-11-30', task: id('c03'), version: 1, done: true, doneAt: MON - 3600000, doneById: 'ann', doneBy: 'Ann', workerId: 'ann', worker: 'Ann', by: 'ann',
    flow: { slot: 'service-lunch', kind: 'service', status: 'complete', checked: all().find(t => t.plan.template === 'c03').plan.checks, note: '', verifiedBy: '', verifiedAt: 0 } };
  return out;
}
const pickedGrill = () => { const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); localStorage.setItem('lk.sec.ann', JSON.stringify({ d, sec: 'grill', name: 'Grill', self: true, at: Date.now() })); };
const floorsCount = p => p.evaluate(sel => { const r = document.querySelector(sel); return r ? r.closest('section').querySelector('.cln-group-count').textContent.trim() : 'no floor row'; }, '.cln-row[data-id="' + id('c03') + '"]');
async function open(P, recorded) {
  const { L, b } = P;
  const p = await L.open(b, '#/cleaning', { who: 'ann', width: 390, height: 844, wait: 1000, clock: MON, init: pickedGrill, extra: extra(L, recorded) });
  await L.waitFor(p, sel => !!document.querySelector(sel), '.cln-row[data-id="' + id('c03') + '"]', 8000);
  await p.evaluate(sel => document.querySelector(sel).closest('section').scrollIntoView({ block: 'center' }), '.cln-row[data-id="' + id('c03') + '"]');
  await L.settle(p, 300);
  return p;
}
module.exports = {
  title: 'Cleaning: the floor clean says Record each, not 0 of 0',
  asked: 'A list of jobs recorded after each service no longer reads "0 of 0" (as if nothing were due). It says Record each, then how many are recorded.',
  async run(P) {
    const { L } = P;
    let p;
    p = await open(P, false);
    await P.step('Ann on Grill, Monday 14:00, her phone. Nothing recorded yet: the floor clean at the end of the page', p);
    await P.check('The floor clean\'s heading says "Record each"', async () => (await floorsCount(p)) === 'Record each');
    await P.check('No heading on the page says "0 of 0"', async () => !/\b0 of 0\b/.test(await p.$eval('.cln-page', e => e.innerText)));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
    p = await open(P, true);
    await P.step('After lunch service a cook recorded one floor clean', p);
    await P.check('The heading says "1 recorded", not "1 of 1" (which read as done for the day)', async () => (await floorsCount(p)) === '1 recorded');
    await p.context().close();
  }
};
