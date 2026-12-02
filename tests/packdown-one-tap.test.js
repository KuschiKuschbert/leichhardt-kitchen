// Pack down in one tap (head chef, 2 Dec 2026, after the service council, docs/felt-taps-options/brief.md): a Pack down
// job with checks shows its checks as one line under its name and records in one tap with every check; the slip names
// the job; Not sent until the server has it; Undo, then a fresh tap, saves every check again. Guards: a job with a check
// already ticked on this device, or marked Unable to complete, opens its details; a job that is not Pack down keeps its
// own way. Night close's Pack down step on a section screen, synthetic data, the click-test stand-in.
const L = require('./lib');
const schedule = require('../js/cleaning-schedule');
const { R, ok } = L.results();
const day = '2026-11-30', clock = Date.parse(day + 'T21:01:00+10:00');
const key = name => 'kitchens/' + L.PIN + '/' + name;
const sections = [{ id: 'grill', name: 'Grill' }, { id: 'pass', name: 'Pass' }];
const all = schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
const base = { from: clock - 7 * 86400000, until: 253402178400000, at: clock - 7 * 86400000, by: 'sam', prev: '', next: '' };
function task(code, section) {
  const job = JSON.parse(JSON.stringify(all.find(t => t.plan.template === code)));
  const name = section ? sections.find(s => s.id === section).name : '';
  return Object.assign(job, { section: section || '', sectionName: name, shared: !section, root: code }, base);
}
const programme = {
  [key('config/main')]: { ...L.seed()[key('config/main')], kitSecs: sections, nightCloseTime: '21:00' },
  [key('cleaningTasks/pd-grill-01')]: task('pd-grill-01'),   // two checks
  [key('cleaningTasks/pd-grill-04')]: task('pd-grill-04'),   // no checks
  [key('cleaningTasks/sc-grill-01')]: task('sc-grill-01', 'grill')
};
const ROW = '.cln-row[data-id="pd-grill-01"]', BOX = ROW + ' .nb-box';
const record = p => p.evaluate(() => Object.values(__fake.dump()).find(r => r && r.flow && /pd-grill-01/.test(JSON.stringify(r))) || null);
async function station(b) {
  const p = await L.open(b, '#/', { who: 'ann', clock, width: 390, height: 844, touch: true, deviceMode: 'shared',
    profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' },
    init: `localStorage.setItem('lk.sec.ann', ${JSON.stringify(JSON.stringify({ d: day, sec: 'grill', name: 'Grill', self: true, at: clock }))});`, extra: programme });
  await L.waitFor(p, () => location.hash === '#/night-close' && !!document.querySelector('#night-guide [data-night-step]'), null, 12000);
  await L.waitFor(p, () => !/Checking/.test(document.querySelector('[data-night-status]').textContent), null, 12000);
  if (await p.getAttribute('[data-night-step="0"]', 'aria-current') !== 'step') await p.click('[data-night-step="0"]');
  await L.waitFor(p, () => !!document.querySelector('.cln-row[data-id="pd-grill-01"]'), null, 12000);
  return p;
}
(async () => {
  const b = await L.start();
  try {
    let p = await station(b);
    // the checks are one line under the name; the box records, it does not open
    const line = await p.evaluate(s => (document.querySelector(s + ' .cln-checks-line') || {}).textContent || '', ROW);
    ok(line === 'Grill scrubbed with brush and spatula · Build-up removed', 'row: the checks are one line under the job name (' + line + ')');
    ok(await p.getAttribute(BOX, 'data-cln') === 'flow-quick', 'row: the box records the job in one tap');
    // one tap: Not sent while it waits, then done with every check, and the slip names the job and the cook
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.click(BOX); await L.settle(p, 300);
    ok(/Not sent|Sending|Saving/i.test(await p.locator(ROW).innerText()) && !(await p.$(ROW + '.is-saved-now')), 'one tap: the row waits (Not sent), never green before the server');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.waitFor(p, () => { const r = Object.values(__fake.dump()).find(x => x && x.flow && /pd-grill-01/.test(JSON.stringify(x))); return r && r.flow.status === 'complete'; }, null, 6000).catch(() => {});
    let r = await record(p);
    ok(r && r.flow.status === 'complete' && r.flow.checked.length === 2 && r.flow.checked.includes('Build-up removed'), 'one tap: saved done with both checks (' + JSON.stringify(r && r.flow.checked) + ')');
    await L.waitFor(p, () => /Recorded Scrub grill and remove build-up done/.test(document.body.innerText), null, 4000).catch(() => {});
    const slip = await p.evaluate(() => (document.body.innerText.match(/Recorded Scrub grill and remove build-up done[^\n]*/) || [''])[0]);
    ok(/Recorded Scrub grill and remove build-up done/.test(slip) && /Ann/.test(slip), 'one tap: the slip names the job and the cook (' + slip + ')');
    // Undo within 2 minutes, then a fresh tap saves every check again
    await p.click(BOX); await L.settle(p, 800);
    r = await record(p);
    ok(r && r.flow.status === 'pending', 'Undo: the box takes it back (' + (r && r.flow.status) + ')');
    ok(await p.getAttribute(BOX, 'data-cln') === 'flow-quick', 'Undo: the job is one tap again');
    await p.click(BOX);
    await L.waitFor(p, () => { const r = Object.values(__fake.dump()).find(x => x && x.flow && /pd-grill-01/.test(JSON.stringify(x))); return r && r.flow.status === 'complete'; }, null, 6000).catch(() => {});
    r = await record(p);
    ok(r && r.flow.status === 'complete' && r.flow.checked.length === 2, 'Undo, then a fresh tap: done again with both checks (' + JSON.stringify(r && r.flow.checked) + ')');
    ok(p.errors.length === 0, 'no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // a check already ticked on this device: the box opens the details, so one tap never runs over work in hand
    p = await station(b);
    await p.click(ROW + ' .cln-task-detail'); await L.settle(p, 400);
    const ticked = await p.evaluate(() => { const c = document.querySelector('[id^="cln-detail-"] input[type="checkbox"]'); if (!c) return false; c.click(); return true; });
    await L.settle(p, 300);
    // the row is not drawn again for a tick in its details, so the box may still read one tap: tapping it opens the
    // details and records nothing
    await p.click(ROW + ' .cln-task-detail'); await L.settle(p, 300);   // fold it shut, the tick kept on this device
    await p.click(BOX); await L.settle(p, 500);
    const after = await record(p);
    ok(ticked && !(after && after.flow && after.flow.status === 'complete') && !!(await p.$('[id^="cln-detail-"] input[type="checkbox"]:checked')), 'a check ticked here: the box opens the details with the tick kept, and records nothing');
    // checks saved without Record done (this screen or another): the row keeps its details, the box opens them
    await p.click('[id^="cln-detail-"] button:has-text("Save checks")');
    await L.waitFor(p, () => { const r = Object.values(__fake.dump()).find(x => x && x.flow && /pd-grill-01/.test(JSON.stringify(x))); return r && r.flow.status === 'pending' && r.flow.checked.length === 1; }, null, 6000).catch(() => {});
    await L.settle(p, 300);
    r = await record(p);
    ok(r && r.flow.checked.length === 1 && await p.getAttribute(BOX, 'data-cln') === 'details', 'one check saved, not recorded: the box opens the details (' + JSON.stringify(r && r.flow.checked) + ')');
    // Unable to complete: the job keeps its details
    await p.evaluate(() => { const c = document.querySelector('[id^="cln-detail-"] input[type="checkbox"]:checked'); if (c) c.click(); });
    await p.fill('[id^="cln-detail-"] textarea', 'Brush broke');
    await p.click('[id^="cln-detail-"] [data-cln-flow="block"], [id^="cln-detail-"] button:has-text("Unable to complete")');
    await L.waitFor(p, () => { const r = Object.values(__fake.dump()).find(x => x && x.flow && /pd-grill-01/.test(JSON.stringify(x))); return r && r.flow.status === 'blocked'; }, null, 6000).catch(() => {});
    r = await record(p);
    ok(r && r.flow.status === 'blocked' && await p.getAttribute(BOX, 'data-cln') === 'details', 'Unable to complete: the job opens its details; one tap cannot bury the reason (' + (r && r.flow.status) + ')');
    ok(p.errors.length === 0, 'guards: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  } finally { await b.close(); }
  L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
