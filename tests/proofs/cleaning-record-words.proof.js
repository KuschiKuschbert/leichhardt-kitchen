// Proof (15 Dec 2026): one way of saying "record each" (chef first, plain words, docs/chef-first.md). A chef's Cleaning
// page said "Jobs done after each service, prep or use count each time one is recorded"; it now says the cook's
// sentence. Night close's line for a step with a job recorded each service, read aloud on the section screen, said
// "Record each occurrence"; it says "Record each", as its step tab does.
// cd tests && npm run prove -- cleaning-record-words
const schedule = require('../../js/cleaning-schedule');
const MON = Date.parse('2026-11-30T04:00:00Z');   // Monday 30 November 2026, 14:00 in the kitchen
const CLOSE = Date.parse('2026-11-30T21:01:00+10:00');
const OPEN = 253402178400000, DAY = 86400000;
const all = () => schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
function extra(L, list, at) {
  const k = (...p) => ['kitchens', L.PIN, ...p].join('/'), out = {};
  if (at === MON) out[k('sections', 'grill')] = { name: 'Grill', uses: 5, hidden: false };
  // Night close: the close test's own kitchen (tests/night-close-look.test.js), Grill and Pass
  out[k('config', 'main')] = { ...L.seed()[k('config', 'main')], kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'pass', name: 'Pass' }], nightCloseTime: '21:00' };
  list.forEach(([code, id, sec]) => {
    const d = JSON.parse(JSON.stringify(all().find(t => t.plan.template === code)));
    out[k('cleaningTasks', id)] = Object.assign(d, { section: sec || '', sectionName: sec ? 'Grill' : '', shared: !sec, root: id }, { from: at - 7 * DAY, until: OPEN, at: at - 7 * DAY, by: 'sam', prev: '', next: '' });
  });
  return out;
}
module.exports = {
  title: 'Cleaning: one way of saying record each',
  asked: 'Plain words: a chef reads the same sentence about jobs recorded each time as a cook, and Night close says Record each, not Record each occurrence.',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/cleaning', { who: 'sam', width: 390, height: 844, wait: 1000, clock: MON, extra: extra(L, [['c01', 'clean-template-c01'], ['c03', 'clean-template-c03']], MON) });
    await L.waitFor(p, () => !!document.querySelector('.cln-coverage'), null, 8000);
    await P.step('Sam, the head chef, opens Cleaning on his phone. The line under the header', p);
    await P.check('The chef reads "record each one. The count only knows the ones recorded.", the cook\'s sentence', async () => /record each one\. The count only knows the ones recorded\./.test(await p.locator('.cln-coverage').innerText()));
    await P.check('No "count each time one is recorded"', async () => !/count each time one is recorded/.test(await p.locator('.cln-page').innerText()));
    await p.context().close();

    const day = '2026-11-30';
    p = await L.open(b, '#/', { who: 'ann', width: 390, height: 844, wait: 1000, clock: CLOSE, touch: true, deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' },
      init: `localStorage.setItem('lk.sec.ann', ${JSON.stringify(JSON.stringify({ d: day, sec: 'grill', name: 'Grill', self: true, at: CLOSE }))});`,
      extra: extra(L, [['pd-grill-01', 'pd-grill-01'], ['pd-grill-04', 'pd-grill-04'], ['sc-grill-01', 'sc-grill-01', 'grill'], ['c03', 'c03', 'grill']], CLOSE) });
    await L.waitFor(p, () => location.hash === '#/night-close' && !/Checking/.test(document.querySelector('[data-night-status]').textContent) && document.querySelectorAll('[data-night-book] .cln-page[aria-label="Pack down"] .cln-row').length === 3, null, 15000);
    await L.settle(p, 300);
    await P.step('21:01 on the Grill screen: Night close, Pack down, with a floor clean recorded after each service tied to Grill', p);
    await P.check('The line read aloud for Pack down says "Record each"', async () => (await p.locator('[data-night-book] .cln-page[aria-label="Pack down"] > [role="status"]').textContent()).trim() === 'Record each');
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
