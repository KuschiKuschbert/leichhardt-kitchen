// Change this job (owner, 2 Dec 2026, Chef first: docs/cleaning-change-options/brief.md). A head chef or sous chef
// changes a cleaning job from its details on Today: the link opens the existing editor in Repeat tasks on the job's
// current version, Back to Today returns to the same open job, and a second change the same day opens the version
// that starts tomorrow (the row's own version is closed tonight and would be refused). Cooks see no link.
// Synthetic built-in jobs and people in the Firebase stand-in.
const L = require('./lib'), schedule = require('../js/cleaning-schedule');
const { R, ok } = L.results();
const DAY = 86400000, OPEN = 253402178400000, CLOCK = Date.parse('2026-11-09T08:00:00Z');
const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const source = schedule.drafts().concat(schedule.packDownDrafts());
const id = code => 'clean-template-' + code;
const OVENS = id('c01');
function fixture() {
  return Object.fromEntries(source.map(t => [key('cleaningTasks', id(t.plan.template)), {
    ...t, sectionName: '', root: id(t.plan.template), prev: '', next: '', from: CLOCK - 30 * DAY, until: OPEN, at: CLOCK - 31 * DAY, by: 'sam'
  }]));
}
const detail = '.cln-task-detail[data-id="' + OVENS + '"]';
const change = '[data-cln="change-job"][data-id="' + OVENS + '"]';
const note = p => p.evaluate(() => (document.querySelector('.cln-save-note') || {}).textContent || '');

(async () => {
  const b = await L.start(); let p;
  async function step(label, run) {
    try { await run(); }
    catch (e) { ok(false, label + ': ' + String(e.stack || e).split('\n').slice(0, 2).join(' ')); }
    finally { if (p) { ok(!p.errors.length, label + ': no browser errors ' + p.errors.join(' | ')); await p.context().close(); p = null; } }
  }

  await step('chef changes a job from Today and comes back to it', async () => {
    p = await L.open(b, '#/cleaning', { who: 'sam', clock: CLOCK, extra: fixture(), wait: 1000, width: 390, height: 844 });
    await L.waitFor(p, () => !!document.querySelector('.cln-page') && !document.querySelector('.cln-loading'));
    await p.click('[data-cln="group"][data-group="general"]');
    ok(await p.locator(change).count() === 0, 'the link stays inside the details: a closed row shows nothing new');
    await p.click(detail);
    ok(await p.locator(change).count() === 1 && /Change this job/.test(await p.locator(change).textContent()), 'an open job shows Change this job to a chef');
    const writesBefore = await p.evaluate(() => __fake.writes.length);
    await p.click(change);
    await L.waitFor(p, () => !!document.querySelector('#cln-text'));
    ok(await p.inputValue('#cln-text') === 'Ovens inside and out (pizza, combi)', 'one tap opens the existing editor on that job, no search');
    ok(await p.evaluate(() => document.querySelector('[data-cln-view]').getAttribute('data-cln-view')) === 'setup', 'the editor is the one in Repeat tasks, not a new form in the list');
    await p.fill('#cln-text', 'Ovens inside and out (pizza, combi, salamander)');
    await p.click('[data-cln="save"]');
    await L.waitFor(p, () => /Saved Ovens inside and out \(pizza, combi, salamander\)/.test((document.querySelector('.cln-save-note') || {}).textContent || ''));
    ok(/Starts tomorrow/.test(await note(p)), 'Save names the job and says it starts tomorrow');
    ok(await p.evaluate(n => __fake.writes.length > n, writesBefore), 'the change is written');
    await p.click('[data-cln="hide-setup"]');
    await L.waitFor(p, id => !!document.querySelector('#cln-detail-2026-11-09_' + id), OVENS);
    ok(await p.evaluate(() => document.querySelector('[data-cln-view]').getAttribute('data-cln-view')) === 'today', 'Back to Today returns to Today');
    ok(await p.locator('[data-cln="group"][data-group="general"]').getAttribute('aria-expanded') === 'true', 'the same group is still open');
    ok(await p.evaluate(id => document.activeElement && document.activeElement.id === 'cln-detail-2026-11-09_' + id, OVENS), 'the job\'s details are open and focused');
    ok(/Ovens inside and out \(pizza, combi\)/.test(await L.txt(p, detail)) && !/salamander/.test(await L.txt(p, detail)), 'today\'s job keeps today\'s wording');
    ok(/Changed from tomorrow/.test(await L.txt(p, detail)), 'the row says it changes from tomorrow, in words');
    ok(/Already changed\. The new version starts tomorrow\./.test(await L.txt(p, '#cln-detail-2026-11-09_' + OVENS)), 'the details say a change is already waiting');

    await p.click(change);
    await L.waitFor(p, () => !!document.querySelector('#cln-text'));
    ok(await p.inputValue('#cln-text') === 'Ovens inside and out (pizza, combi, salamander)', 'a second change the same day opens the version that starts tomorrow');
    await p.fill('#cln-text', 'Ovens and salamander inside and out');
    await p.click('[data-cln="save"]');
    await L.waitFor(p, () => /Saved Ovens and salamander inside and out|Try again|refused|Refresh/i.test((document.querySelector('.cln-save-note') || {}).textContent || ''));
    ok(/Saved Ovens and salamander inside and out/.test(await note(p)), 'the second change saves, not refused as out of date: ' + await note(p));
  });

  await step('a chef with unsaved changes is held, not sent away', async () => {
    p = await L.open(b, '#/cleaning', { who: 'sam', clock: CLOCK, extra: fixture(), wait: 1000, width: 768, height: 1024 });
    await L.waitFor(p, () => !!document.querySelector('.cln-page') && !document.querySelector('.cln-loading'));
    await p.click('[data-cln="group"][data-group="general"]');
    await p.click(detail); await p.click(change);
    await L.waitFor(p, () => !!document.querySelector('#cln-text'));
    await p.fill('#cln-text', 'Half typed');
    await p.click('[data-cln="hide-setup"]');
    ok(/Save or undo your unsaved changes/.test(await note(p)) && await p.inputValue('#cln-text') === 'Half typed', 'Back to Today with unsaved changes keeps them and says what to do');
    ok(!(await L.overflow(p)), 'no sideways scroll at 768 px');
  });

  await step('a cook sees no Change link', async () => {
    p = await L.open(b, '#/cleaning', { who: 'ann', clock: CLOCK, extra: fixture(), wait: 1000, width: 390, height: 844 });
    await L.waitFor(p, () => !!document.querySelector('.cln-page') && !document.querySelector('.cln-loading'));
    const opened = await p.evaluate(() => { const d = document.querySelector('.cln-task-detail'); if (d) d.click(); return !!d; });
    if (opened) await L.waitFor(p, () => !!document.querySelector('.cln-detail'));
    ok(opened && await p.locator('[data-cln="change-job"]').count() === 0, 'a cook\'s open job has no Change link');
  });

  /* Fix where you see it on a section screen (15 Dec 2026, docs/chef-first.md): a chef who signs in on a shared kitchen
     screen gets the same Change this job, so the role words a cook reads there ("CELLAR staff") are changed on the spot.
     A cook signed in on that screen gets none, as on a phone: changes go by who is signed in, not by the screen. */
  await step('a chef on a shared section screen changes a job there', async () => {
    p = await L.open(b, '#/cleaning', { who: 'sam', deviceMode: 'shared', clock: CLOCK, extra: fixture(), wait: 1000, width: 1920, height: 1008, touch: true });
    await L.waitFor(p, () => !!document.querySelector('.cln-page') && !document.querySelector('.cln-loading'));
    await p.click('[data-cln="group"][data-group="general"]');
    await p.click(detail);
    ok(await p.locator(change).count() === 1, 'section screen: an open job shows Change this job to the chef signed in');
    await p.click(change);
    await L.waitFor(p, () => !!document.querySelector('#cln-responsibility'));
    ok(await p.inputValue('#cln-responsibility') === 'Supper chef', 'section screen: one tap opens the editor with the job\'s Responsible role to change');
  });
  await step('a cook on a shared section screen sees no Change link', async () => {
    p = await L.open(b, '#/cleaning', { who: 'ann', deviceMode: 'shared', clock: CLOCK, extra: fixture(), wait: 1000, width: 1920, height: 1008, touch: true });
    await L.waitFor(p, () => !!document.querySelector('.cln-page') && !document.querySelector('.cln-loading'));
    const opened = await p.evaluate(() => { const d = document.querySelector('.cln-task-detail'); if (d) d.click(); return !!d; });
    if (opened) await L.waitFor(p, () => !!document.querySelector('.cln-detail'));
    ok(opened && await p.locator('[data-cln="change-job"]').count() === 0, 'section screen: a cook\'s open job has no Change link');
  });

  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
