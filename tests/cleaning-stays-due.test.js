// A missed weekly or monthly cleaning job stays due until done (owner, 16 Dec 2026, docs/cleaning-schedule.md).
// The 03:00 run writes today's list (cleaningCarry/<day>); the page reads it once with today's list. All fixtures are
// synthetic jobs for the Firebase stand-in, not the kitchen's cleaning programme.
const L = require('./lib');
const schedule = require('../js/cleaning-schedule');
const { R, ok } = L.results();
const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const DAY = 86400000, OPEN = 253402178400000;
const day = offset => L.ymd(new Date(L.NOW + offset * DAY));
const today = day(0), tomorrow = day(1), turn = day(-6);
const at = value => Date.parse(value + 'T00:00:00+10:00');
const dow = new Date(L.NOW).getDay(), notToday = [(dow + 1) % 7];
const task = (id, changes = {}) => ({ root: id, prev: '', next: '', text: 'Job ' + id, area: 'Coldroom',
  section: 'larder', sectionName: 'Larder', shared: false, dows: [0, 1, 2, 3, 4, 5, 6], guide: '',
  from: at(day(-30)), until: OPEN, at: L.NOW - 31 * DAY, by: 'sam', ...changes });
const grill = () => {
  const draft = schedule.sectionDrafts().find(value => value.plan.template === 'sc-grill-01');
  return task('sc-grill-01', { ...draft, section: 'grill', sectionName: 'Grill', dows: notToday });
};
const carryDoc = (c, d = today) => ({ day: d, c, at: L.NOW - 11 * 3600000 });
function fixture(changes = {}, staffSee = { cleaning: true }) {
  return {
    [key('sections', 'larder')]: { name: 'Larder', uses: 5, hidden: false },
    [key('sections', 'grill')]: { name: 'Grill', uses: 3, hidden: false },
    [key('cleaningTasks', 'nightly')]: task('nightly', { text: 'Wipe coldroom handles' }),
    [key('cleaningTasks', 'wk')]: task('wk', { text: 'Deep clean the larder fridge', area: 'Larder fridge', dows: notToday }),
    [key('cleaningTasks', 'other')]: task('other', { text: 'Not carried, not due', dows: notToday }),
    [key('cleaningTasks', 'sc-grill-01')]: grill(),
    [key('cleaningCarry', today)]: carryDoc({ wk: turn, 'sc-grill-01': turn }),
    ...changes,
    [key('config', 'main')]: { ...L.seed()[key('config', 'main')], staffSee,
      kitSecs: [{ id: 'larder', name: 'Larder' }, { id: 'grill', name: 'Grill' }] }
  };
}
const record = (p, id) => p.evaluate(k => __fake.dump()[k] || null, key('cleaningDone', id));
const carryReads = p => p.evaluate(() => (__fake.reads || []).filter(k => /\/cleaningCarry\//.test(k)).length);
const row = id => '.cln-row[data-id="' + id + '"]';
const words = p => p.evaluate(() => document.querySelector('.cln-page').innerText);
const sinceWords = new Date(at(turn) + 12 * 3600000).toLocaleDateString('en-AU', { timeZone: 'Australia/Brisbane', weekday: 'short', day: 'numeric', month: 'short' }).replace(/,/g, '');
async function open(b, options = {}) {
  const p = await L.open(b, '#/cleaning', { who: 'ann', extra: options.extra || fixture(), wait: 1000, init: () => {
    const date = new Date(Date.now() + 10 * 3600000).toISOString().slice(0, 10);
    ['ann', 'bo', 'sam'].forEach(id => localStorage.setItem('lk.sec.' + id, JSON.stringify({ d: date, sec: 'larder', name: 'Larder', self: true, at: Date.now() })));
  }, ...options });
  await L.waitFor(p, () => !!document.querySelector('.cln-page') && !document.querySelector('.cln-loading') && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent));
  return p;
}
async function openGroups(p) {
  for (const button of await p.$$('[data-cln="group"][aria-expanded="false"], [data-cln="line"][aria-expanded="false"]')) await button.click();
  await L.settle(p, 150);
}

(async () => {
  const b = await L.start(); let p;
  async function step(label, run) {
    try { await run(); }
    catch (e) { ok(false, label + ': ' + String(e.stack || e).split('\n').slice(0, 2).join(' ')); }
    finally {
      if (p) { ok(!p.errors.length, label + ': no browser errors ' + p.errors.join(' | ')); await p.context().close(); p = null; }
    }
  }

  await step('a cook sees and ticks a carried job', async () => {
    p = await open(b, { width: 390 });
    await openGroups(p);
    await L.waitFor(p, () => !!document.querySelector('.cln-row[data-id="wk"]'));
    const line = await L.txt(p, row('wk'));
    ok(line.includes('Not done since ' + sinceWords), 'the carried job is on today\'s list with Not done since its missed turn (' + line.replace(/\s+/g, ' ').trim() + ')');
    ok(!(await p.$(row('other'))), 'a job not on the list and not due today stays off');
    ok(await carryReads(p) === 1, 'opening Cleaning reads today\'s carried list once');
    ok(!(await L.overflow(p)), 'the longer line fits a 390 px phone with no sideways scroll');
    const progress = await p.evaluate(d => LK_CLEANING.readCloseProgress(d, 'larder'), today);
    ok(progress.clean.total === 0 && progress.clean.label === 'No jobs due', 'Night close does not wait for a carried job (' + progress.clean.label + ')');
    ok(await carryReads(p) === 1, 'Night close\'s own read leaves the carried list out');
    await p.click('[data-cln="tick"][data-id="wk"]');
    await L.waitFor(p, k => { const d = __fake.dump()[k]; return d && d.done === true && !LK_PREP.unsent(); }, key('cleaningDone', today + '_wk'));
    const saved = await record(p, today + '_wk');
    ok(saved.day === today && saved.task === 'wk' && saved.workerId === 'ann' && saved.by === 'ann', 'ticking a carried job saves it on today, for Ann');
    ok(/Ann/.test(await L.txt(p, row('wk'))), 'the row then shows who did it');
  });

  await step('a chef ticks a carried planned job', async () => {
    p = await open(b, { who: 'sam' });
    await openGroups(p);
    await L.waitFor(p, () => !!document.querySelector('.cln-row[data-id="sc-grill-01"]'));
    ok((await L.txt(p, row('sc-grill-01'))).includes('Not done since ' + sinceWords), 'a carried planned job shows Not done since');
    ok(!/not known yet/.test(await words(p)), 'with today\'s list in, the chef sees no not-known line');
    await p.click('[data-cln="flow-quick"][data-id="sc-grill-01"]');
    await L.waitFor(p, k => { const d = __fake.dump()[k]; return d && d.done === true && d.flow && d.flow.status === 'complete' && !LK_PREP.unsent(); }, key('cleaningDone', today + '_sc-grill-01__daily'));
    ok(true, 'the quick tick saves today\'s record for the carried planned job');
    ok(await p.evaluate(d => !LK_PREP.cleaning().carried({ id: 'wk', from: 0, until: 253402178400000, dows: [] }, d), tomorrow), 'a carried job is today\'s only, never another day');
  });

  await step('no list yet', async () => {
    const extra = fixture({ [key('cleaningCarry', today)]: undefined });
    delete extra[key('cleaningCarry', today)];
    p = await open(b, { who: 'sam', extra });
    await openGroups(p);
    ok(/Missed jobs from earlier days are not known yet/.test(await words(p)), 'after 05:00 with no list, the chef is told missed jobs are not known yet');
    ok(!(await p.$(row('wk'))), 'with no list, no carried job is shown or offered');
    await p.context().close();
    p = await open(b, { extra });
    await openGroups(p);
    ok(!/not known yet/.test(await words(p)) && !(await p.$(row('wk'))), 'a cook sees no carried job and no note');
    await p.context().close();
    p = await open(b, { who: 'sam', extra, clock: at(today) + 3 * 3600000 });
    await openGroups(p);
    ok(!/not known yet/.test(await words(p)), 'before 05:00 a missing list is the normal night: no note');
  });

  await step('a list for another day is not used', async () => {
    p = await open(b, { who: 'sam', extra: fixture({ [key('cleaningCarry', today)]: carryDoc({ wk: turn }, day(-1)) }) });
    await openGroups(p);
    ok(!(await p.$(row('wk'))) && /not known yet/.test(await words(p)), 'a list that says another day is not applied, and reads as not known');
  });

  await step('Cleaning for chefs only (owner, 17 Dec 2026: their missed jobs carry too)', async () => {
    p = await open(b, { who: 'sam', extra: fixture({}, { cleaning: false }) });
    await openGroups(p);
    await L.waitFor(p, () => !!document.querySelector('.cln-row[data-id="wk"]'));
    ok(await carryReads(p) === 1, 'with Cleaning on for chefs only, the carried list is read once');
    ok((await L.txt(p, row('wk'))).includes('Not done since ' + sinceWords), 'the chef sees the carried job with Not done since');
    await p.click('[data-cln="tick"][data-id="wk"]');
    await L.waitFor(p, k => { const d = __fake.dump()[k]; return d && d.done === true && !LK_PREP.unsent(); }, key('cleaningDone', today + '_wk'));
    ok((await record(p, today + '_wk')).task === 'wk', 'and ticks it on today');
  });

  await step('Cleaning for chefs only, no list after 05:00', async () => {
    const extra = fixture({}, { cleaning: false });
    delete extra[key('cleaningCarry', today)];
    p = await open(b, { who: 'sam', extra });
    await openGroups(p);
    ok(/Missed jobs from earlier days are not known yet/.test(await words(p)), 'the chef is told missed jobs are not known yet');
  });

  await step('midnight', async () => {
    p = await open(b, { deviceMode: 'shared', clock: at(tomorrow) - 120000 });
    await openGroups(p);
    await L.waitFor(p, () => !!document.querySelector('.cln-row[data-id="wk"]'));
    await p.clock.runFor(180000); await L.settle(p, 300);
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await L.waitFor(p, d => [...document.querySelectorAll('.cln-row [data-day]')].length > 0 && [...document.querySelectorAll('.cln-row [data-day]')].every(e => e.getAttribute('data-day') === d), tomorrow);
    const dueTomorrow = notToday[0] === new Date(at(tomorrow) + 12 * 3600000).getDay();
    const line = await p.$(row('wk')) ? await L.txt(p, row('wk')) : '';
    ok(!line.includes('Not done since'), 'after midnight yesterday\'s list carries nothing' + (dueTomorrow ? ' (the job is simply due today)' : ''));
    ok(await p.evaluate(([d, t]) => !LK_PREP.cleaning().carried(t, d), [tomorrow, { id: 'wk', from: 0, until: OPEN, dows: [] }]), 'the book refuses to treat it as carried after midnight');
  });

  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
