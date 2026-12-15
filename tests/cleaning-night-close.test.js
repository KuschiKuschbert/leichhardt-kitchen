// Night close reuses Cleaning's assigned rows and server-confirmed checks. All fixtures are synthetic.
const L = require('./lib');
const schedule = require('../js/cleaning-schedule');
const { R, ok } = L.results();
const day = '2026-11-30', clock = Date.parse(day + 'T20:00:00+10:00');
const key = name => 'kitchens/' + L.PIN + '/' + name;
const sections = [{ id: 'bench', name: 'Renamed bench' }, { id: 'salad', name: 'Salad' }];
const programme = schedule.packDownDrafts().concat(schedule.sectionDrafts());
function task(code, section) {
  const job = programme.find(t => t.plan.template === code);
  return { ...job, section, sectionName: section ? 'Renamed bench' : '', shared: !section, root: code,
    from: clock - 7 * 86400000, until: 253402178400000, at: clock - 7 * 86400000, by: 'sam' };
}
function run(taskId, kind, status) {
  return { day, task: taskId, done: status === 'complete', version: 1, by: 'ann', doneAt: clock - 60000,
    doneBy: 'Ann', doneById: 'ann', worker: 'Ann', workerId: 'ann',
    flow: { slot: kind, kind, status, checked: [], note: '', verifiedAt: 0, verifiedBy: '' } };
}
(async () => {
  const browser = await L.start();
  try {
    const extra = {
      [key('config/main')]: { ...L.seed()[key('config/main')], kitSecs: sections },
      [key('cleaningTasks/shared-bench')]: { text: 'Wipe shared bench', area: 'Pass', section: '', sectionName: '', shared: true,
        dows: [1], root: 'shared-bench', prev: '', next: '', guide: '', from: clock - 7 * 86400000, until: 253402178400000, at: clock, by: 'sam' },
      [key('cleaningTasks/pd-grill-01')]: task('pd-grill-01', ''),
      [key('cleaningTasks/sc-grill-01')]: task('sc-grill-01', 'bench'),
      [key('cleaningTasks/sc-gen-01')]: task('sc-gen-01', ''),
      [key('cleaningDone/' + day + '_pd-grill-01__close')]: run('pd-grill-01', 'close', 'blocked')
    };
    const p = await L.open(browser, '#/', { who: 'ann', clock, deviceMode: 'shared',
      profile: { v: 2, mode: 'shared', ownerId: '', sec: 'bench' },
      init: () => { localStorage.setItem('lk.sec.ann', JSON.stringify({ d: '2026-11-30', sec: 'bench', name: 'Renamed bench', self: true, at: Date.now() })); }, extra });
    await p.click('.wtop-who');
    await p.click('[data-night-action="start"]');
    await p.locator('.cln-row[data-id="pd-grill-01"]').waitFor();
    await p.evaluate(day => { window.closeOptions = { day, sectionId: 'bench' }; }, day);
    for (const [width,height] of [[390,844],[768,1024],[1280,900],[1920,1080]]) {
      await p.setViewportSize({width,height});
      const measure = await p.evaluate(() => {
        const row = document.querySelector('.cln-row'), rect = row.getBoundingClientRect();
        const box = row.querySelector('.cln-task-detail').getBoundingClientRect();
        return { fits: rect.left >= 0 && rect.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth,
          visible: rect.top >= 0 && rect.bottom <= innerHeight, target: Math.round(box.height) };
      });
      ok(measure.fits && measure.target >= 44, width + 'px: guide and assigned row fit, details target ' + measure.target + 'px, row above fold ' + measure.visible);
    }
    ok(await p.locator('.cln-row[data-id="pd-grill-01"]').count() === 1 && await p.locator('.cln-row').count() === 1, 'Pack down follows the linked section id and excludes shared jobs');
    ok(await p.locator('[data-night-book]').getByText('Unable to complete', {exact:false}).first().isVisible() && await p.locator('[data-night-step="0"] small').textContent() === 'Unable to complete', 'Blocked jobs hold the step open, and its tab says why');
    const recordKey = key('cleaningDone/' + day + '_pd-grill-01__close');
    await p.evaluate(({recordKey, value}) => __fake.write(recordKey, value), { recordKey, value: run('pd-grill-01', 'close', 'awaiting') });
    await p.click('[data-night-action="refresh"]');
    await L.waitFor(p, () => /Awaiting second check/.test(document.querySelector('[data-night-book]')?.textContent));
    ok(await p.locator('[data-night-step="0"] small').textContent() === 'Second check', 'Check again updates the mounted job and the step\'s words together when another cook changes its status');
    await p.click('[data-night-step="1"]');
    const quick = p.locator('[data-cln="flow-quick"][data-id="sc-grill-01"]');
    // a station tick goes to the cook signed in, in one tap (head chef, 1 Dec 2026)
    ok(/Ticks go to Ann\./.test(await p.locator('[data-night-book] .cln-who').innerText()), 'The close says who ticks go to');
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await quick.click();
    await L.waitFor(p, () => document.querySelector('.cln-row.is-pending'));
    ok(!(await p.$('#cln-worker-sheet')), 'A station tick asks no Who did this');
    ok(await p.locator('[data-night-step="1"] small').textContent() === 'Not sent' && /Not sent/.test(await p.locator('[data-night-book]').innerText()), 'An attributed shared tick stays incomplete while sending');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.waitFor(p, () => !LK_PREP.unsent() && !document.querySelector('#cln-worker-sheet') &&
      Object.values(__fake.dump()).some(r => r.task === 'sc-grill-01' && r.done));
    ok(Object.values(await p.evaluate(() => __fake.dump())).some(r => r.task === 'sc-grill-01' && r.done && r.workerId === 'ann' && r.by === 'ann'), 'The station tick is saved for Ann, by Ann');
    await L.waitFor(p, () => document.querySelector('[data-night-step="1"] small')?.textContent === 'Done');
    ok(await p.locator('[data-night-step="0"] small').textContent() === 'Second check', 'Only the acknowledged Cleaning step advances');
    await p.click('[data-night-action="books"]');
    await p.click('[data-night-action="book"][data-book="cleaning"]');
    // Someone else on the full Cleaning book: the tick asks, and goes to the cook chosen
    await p.click('[data-cln="who-ask"]');
    await p.click('[data-cln="tick"][data-id="shared-bench"]');
    await L.waitFor(p, () => document.querySelector('#cln-worker-sheet [data-cln-person], #cln-worker-sheet [data-cln-picker="others"]'));
    if (!await p.locator('[data-cln-person="bo"]').isVisible()) await p.click('[data-cln-picker="others"]');
    await p.click('[data-cln-person="bo"]');
    await p.waitForURL(/#\/night-close$/);
    ok(Object.values(await p.evaluate(() => __fake.dump())).some(r => r.task === 'shared-bench' && r.done && r.workerId === 'bo' && r.by === 'ann'), 'Someone else: saved for Bo, recorded by Ann');
    ok(await p.locator('[data-night-step="1"]').getAttribute('aria-current') === 'step', 'Saving a job in the full Cleaning book returns to the same station step');
    await p.click('[data-night-step="2"]');


    const read = () => p.evaluate(() => LK_CLEANING.readCloseProgress(closeOptions.day, closeOptions.sectionId));
    await p.evaluate(({ recordKey, value }) => {
      __fake.write(recordKey, value);
      const field = document.createElement('input');
      field.id = 'closing-form'; document.body.appendChild(field); field.value = 'Draft'; field.focus();
    }, { recordKey, value: run('pd-grill-01', 'close', 'awaiting') });
    let final = await read();
    ok(!final.pack.checked && final.pack.label === 'Awaiting second check' && final.clean.checked, 'Final check reads newer Pass state after leaving Cleaning');
    await p.evaluate(({ recordKey, value }) => { __fake.write(recordKey, value); }, { recordKey, value: run('pd-grill-01', 'close', 'complete') });
    final = await read();
    ok(final.pack.checked && final.clean.checked && await p.evaluate(() => document.activeElement.id === 'closing-form' && document.activeElement.value === 'Draft'), 'Final check sees acknowledgement without replacing current input or focus');
    const refused = await p.evaluate(async () => {
      const fs = LK_PREP.book().fs(), original = fs.getDocsFromServer;
      fs.getDocsFromServer = () => Promise.reject({ code: 'unavailable' });
      try { return await LK_CLEANING.readCloseProgress(closeOptions.day, closeOptions.sectionId); }
      finally { fs.getDocsFromServer = original; }
    });
    ok(!refused.pack.checked && !refused.clean.checked, 'A failed server recheck cannot reuse a previously complete result');
    const invalid = await p.evaluate(() => LK_CLEANING.readCloseProgress('2026-11-29', 'bench'));
    ok(!invalid.pack.checked && !invalid.clean.checked, 'Yesterday never borrows current-day rights or work');
    // Remove the section-job link in the server fixture. Shared pack down cannot be inferred from a station name.
    await p.evaluate(({ path, value }) => __fake.write(path, value), { path: key('cleaningTasks/sc-grill-01'), value: task('sc-grill-01', '') });
    final = await read();
    ok(!final.pack.checked && /section link/.test(final.pack.label) && final.clean.checked && final.clean.total === 0, 'An unlinked pack-down stays open while a confirmed empty section-clean list shows no jobs due');
  } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
