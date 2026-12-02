// Change this job from Night close (Chef first, 2 Dec 2026, docs/chef-first.md): a chef who opens a job's details in
// the close guide gets Change this job; it takes the usual trip to Cleaning with Back to Night close, and opens the
// editor on that job. A cook gets no link. Synthetic fixtures and the Firebase stand-in only.
const L = require('./lib');
const schedule = require('../js/cleaning-schedule');
const { R, ok } = L.results();
const day = '2026-11-30', clock = Date.parse(day + 'T20:00:00+10:00');
const key = name => 'kitchens/' + L.PIN + '/' + name;
const sections = [{ id: 'bench', name: 'Renamed bench' }, { id: 'salad', name: 'Salad' }];
const programme = schedule.packDownDrafts().concat(schedule.sectionDrafts());
const job = programme.find(t => t.plan.template === 'pd-grill-01');
function task(code, section) {
  const j = programme.find(t => t.plan.template === code);
  return { ...j, section, sectionName: section ? 'Renamed bench' : '', shared: !section, root: code,
    from: clock - 7 * 86400000, until: 253402178400000, at: clock - 7 * 86400000, by: 'sam' };
}
const extra = () => ({
  [key('config/main')]: { ...L.seed()[key('config/main')], kitSecs: sections },
  [key('cleaningTasks/pd-grill-01')]: task('pd-grill-01', ''),
  [key('cleaningTasks/sc-grill-01')]: task('sc-grill-01', 'bench')
});
async function openClose(browser, who) {
  const init = who === 'sam'
    ? () => { localStorage.setItem('lk.sec.sam', JSON.stringify({ d: '2026-11-30', sec: 'bench', name: 'Renamed bench', self: true, at: Date.now() })); }
    : () => { localStorage.setItem('lk.sec.ann', JSON.stringify({ d: '2026-11-30', sec: 'bench', name: 'Renamed bench', self: true, at: Date.now() })); };
  const p = await L.open(browser, '#/', { who, clock, deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'bench' }, init, extra: extra() });
  await p.click('.wtop-who');
  await p.click('[data-night-action="start"]');
  await p.locator('.cln-row[data-id="pd-grill-01"]').waitFor();
  return p;
}
(async () => {
  const browser = await L.start();
  try {
    let p = await openClose(browser, 'sam');
    await p.click('.cln-task-detail[data-id="pd-grill-01"]');
    const link = p.locator('[data-night-book] [data-cln="change-job"][data-id="pd-grill-01"]');
    ok(await link.count() === 1, 'a chef sees Change this job in a job\'s details in Night close');
    await link.click();
    await L.waitFor(p, () => location.hash === '#/cleaning' && !!document.querySelector('#cln-text'), null, 8000);
    ok(await p.inputValue('#cln-text') === job.text, 'the trip to Cleaning opens the editor on that job');
    ok(/Back to Night close/.test(await p.locator('body').innerText()), 'Back to Night close is there to return');
    ok(!p.errors.length, 'chef: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    p = await openClose(browser, 'ann');
    await p.click('.cln-task-detail[data-id="pd-grill-01"]').catch(() => {});
    await L.settle(p, 300);
    ok(await p.locator('[data-cln="change-job"]').count() === 0, 'a cook gets no Change this job in Night close');
    ok(!p.errors.length, 'cook: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  } catch (e) { ok(false, String(e.stack || e).split('\n').slice(0, 3).join(' ')); }
  await browser.close(); L.report(R);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
