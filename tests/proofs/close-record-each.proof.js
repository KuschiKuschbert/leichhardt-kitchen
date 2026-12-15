// Proof (15 Dec 2026): a cleaning job recorded after each service no longer holds a section's Night close (owner,
// 15 Dec 2026). Before, its Pack down could never be done, so Finish never showed. Synthetic data: Grill's Pack down
// has only the floor clean recorded after each service.
// cd tests && npm run prove -- close-record-each --old origin/main
const schedule = require('../../js/cleaning-schedule');
const day = '2026-11-30', clock = Date.parse(day + 'T21:01:00+10:00'); // a Monday, a minute after the close time
module.exports = {
  title: 'Night close: jobs recorded after each service no longer hold Finish',
  asked: 'A job recorded after each service, tied to a section, stopped its Night close from ever showing Finish. The owner chose: the close finishes without it.',
  async run(P) {
    const { L, b } = P;
    const key = name => 'kitchens/' + L.PIN + '/' + name;
    const sections = [{ id: 'grill', name: 'Grill' }, { id: 'pass', name: 'Pass' }];
    const all = schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
    const base = { from: clock - 7 * 86400000, until: 253402178400000, at: clock - 7 * 86400000, by: 'sam', prev: '', next: '' };
    const job = JSON.parse(JSON.stringify(all.find(t => t.plan.template === 'c03')));
    const extra = {
      [key('config/main')]: { ...L.seed()[key('config/main')], kitSecs: sections, nightCloseTime: '21:00' },
      [key('cleaningTasks/c03')]: Object.assign(job, { section: 'grill', sectionName: 'Grill', shared: false, root: 'c03' }, base)
    };
    const p = await L.open(b, '#/', { who: 'ann', clock, width: 390, height: 844, touch: true, deviceMode: 'shared',
      profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' }, extra,
      init: `localStorage.setItem('lk.sec.ann', ${JSON.stringify(JSON.stringify({ d: day, sec: 'grill', name: 'Grill', self: true, at: clock }))});` });
    await L.waitFor(p, () => location.hash === '#/night-close' && !!document.querySelector('#night-guide [data-night-step]'), null, 9000).catch(() => {});
    await L.waitFor(p, () => !/Checking/.test((document.querySelector('[data-night-status]') || {}).textContent || 'Checking'), null, 9000).catch(() => {});
    await L.settle(p, 800);
    const tab = () => p.evaluate(() => ((document.querySelector('[data-night-step="0"] small') || {}).textContent || ''));
    await P.step('Ann closes Grill at 21:01. Its only Pack down job is the floor clean, recorded after each service', p);
    await P.check('Pack down says Done, not Record each', async () => (await tab()) === 'Done');
    await P.check('It counts toward Finish: Pack down and Cleaning (nothing due) are 2 of 5 done, so the guide moves on', async () => (await p.evaluate(() => document.querySelector('[data-night-status]').textContent)) === '2 of 5 done');
    await p.click('[data-night-step="0"]');
    await L.waitFor(p, () => !!document.querySelector('[data-night-book] .cln-row[data-id="c03"]'), null, 6000).catch(() => {});
    await L.settle(p, 400);
    await P.step('She taps Pack down: the floor clean is still there', p);
    await P.check('The floor clean is still there to record: Record each service', async () => /Record each service/.test(await p.evaluate(() => ((document.querySelector('[data-night-book] .cln-row[data-id="c03"]') || {}).innerText || ''))));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
