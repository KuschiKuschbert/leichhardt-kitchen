// Proof (16 Dec 2026): the head chef wants the grill drip tray every night, not every 2 days. The live book loaded it
// every 2 days, so a chef takes the repeat off in the job's editor. Synthetic data: the stand-in kitchen, Sam a chef,
// the drip tray saved as the live book has it (every 2 days from 9 November).
// cd tests && npm run prove -- drip-tray-nightly
const schedule = require('../../js/cleaning-schedule');
module.exports = {
  title: 'Cleaning: the grill drip tray every night',
  asked: 'Grill drip tray every night.',
  async run(P) {
    const { L, b } = P;
    const DAY = 86400000, OPEN = 253402178400000, CLOCK = Date.parse('2026-11-10T02:00:00Z');
    const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
    const ID = 'clean-template-pd-grill-03';
    const drip = schedule.packDownDrafts().find(t => t.plan.template === 'pd-grill-03');
    const saved = { ...drip, plan: { ...drip.plan, method: 'Change the grill drip trays every two days. Do not use aluminium foil, as it may block the gas valves.', repeat: { days: 2, anchor: '2026-11-09' } },
      sectionName: '', root: ID, prev: '', next: '', from: CLOCK - 30 * DAY, until: OPEN, at: CLOCK - 31 * DAY, by: 'sam' };
    for (const [width, height] of [[390, 844], [1280, 900]]) {
      const p = await L.open(b, '#/cleaning', { who: 'sam', clock: CLOCK, extra: { [key('cleaningTasks', ID)]: saved }, wait: 1000, width, height });
      await L.waitFor(p, () => !!document.querySelector('.cln-page') && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent));
      await p.locator('[data-cln="setup"]').first().click();
      await L.waitFor(p, () => !!document.querySelector('#cln-repeat-search'));
      await p.fill('#cln-repeat-search', 'drip');
      await p.click('[data-cln="edit"][data-id="' + ID + '"]');
      await L.waitFor(p, () => !!document.querySelector('#cln-repeat-days'));
      await p.evaluate(() => document.querySelector('#cln-repeat-days').scrollIntoView({ block: 'center' }));
      await L.settle(p, 200);
      await P.step(width + ' px: Sam opens the drip tray job in Repeat tasks. It repeats every 2 days', p);
      await P.check(width + ' px: the job shows a way to go back to the ticked days', async () => !!(await p.$('[data-cln="repeat-off"]')));
      await p.click('[data-cln="repeat-off"]', { timeout: 2000 }).catch(() => {});
      await L.settle(p, 200);
      await P.step(width + ' px: Sam taps Repeat on the ticked days instead', p);
      await P.check(width + ' px: the every-2-days box goes and the page says what happened', async () => !(await p.$('#cln-repeat-days')) &&
        /Now on the ticked days, not every few days\. Check the method words: they may still say every few days\. Save to start it tomorrow\./.test(await p.locator('.cln-save-note').innerText()));
      await p.click('[data-cln="save"]', { timeout: 2000 }).catch(() => {});
      await L.waitFor(p, () => /^Saved/.test((document.querySelector('.cln-save-note') || {}).textContent || '') && !LK_PREP.unsent(), null, 5000).catch(() => {});
      await L.settle(p, 200);
      await P.step(width + ' px: Sam saves. It starts tomorrow', p);
      await P.check(width + ' px: from tomorrow the drip tray is due every night, the 12th too (it was off that day before)', async () => p.evaluate(id => {
        const t = Object.values(__fake.dump()).find(r => r.root === id && r.until === 253402178400000 && r.prev);
        return !!t && !t.plan.repeat && ['2026-11-11', '2026-11-12', '2026-11-13'].every(day => LK_PREP.cleaning().due(t, day));
      }, ID));
      await P.check(width + ' px: the built-in Pack down list says every night', async () => p.evaluate(() => !!window.LK_CLEANING_SCHEDULE &&
        /^Every night take out the drip tray/.test(LK_CLEANING_SCHEDULE.packDownDrafts().find(t => t.plan.template === 'pd-grill-03').plan.method)));
      await P.check(width + ' px: no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
  }
};
