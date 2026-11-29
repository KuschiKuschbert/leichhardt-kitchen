// The current Queensland business week, the server's accepted report and guarded personal preference saves.
const L = require('./lib');
const F = require('./supplier-fixtures');
const { R, ok } = L.results();
const prefPath = F.key(['salesreminders', 'bo']);
const reportPath = F.key(['suppliersales', 'weekly']);
const pref = { v: 1, by: 'bo', enabled: true, day: 6, minute: 1439 };
const cue = '[data-p="uploads-due"]';
const time = '[data-k="uploads-time"]';
const save = '[data-p="uploads-save"]';
const options = extra => ({ who: 'bo', extra: F.fixture({ [prefPath]: pref, ...extra }) });
const readCount = (p, path) => p.evaluate(key => __fake.reads.filter(r => r === key).length, path);

async function boundary(browser) {
  const due = Date.parse('2027-01-02T23:59:00+10:00');
  const p = await L.open(browser, '#/chef', { ...options(), clock: due - 60000, tz: 'America/Los_Angeles' });
  try {
    await L.waitFor(p, key => __fake.reads.includes(key), prefPath);
    await p.clock.pauseAt(new Date(due - 1));
    ok(!await p.locator(cue).count() && !await readCount(p, reportPath), 'One millisecond before Saturday 23:59 Queensland the open dashboard has no due cue or report read');
    // Advance across the minute without a click, clock correction or visibility event.
    await p.clock.runFor(1);
    await p.clock.resume();
    await p.locator(cue).waitFor();
    ok((await p.locator(cue).innerText()).includes('20–26 Dec'), 'The scheduled minute in a different device time zone checks the completed Sunday–Saturday, across the year boundary');
    const reads = await readCount(p, reportPath);
    await p.clock.pauseAt(new Date(due + 60000));
    await p.clock.resume();
    await p.locator(cue).waitFor({ state: 'detached' });
    ok(await readCount(p, reportPath) === reads, 'Sunday midnight resets the missed week and does not check the new report ahead of Saturday');
    ok(!p.errors.length, 'Week-boundary journey has no browser errors');
  } finally { await p.context().close(); }
}

async function openEditor(p) {
  await p.click('[data-p="c-group"][data-g="kitchen"]');
  const fold = p.locator('[data-p="uploads-toggle"]');
  if (await fold.getAttribute('aria-expanded') !== 'true') await fold.click();
  const editor = p.locator('[data-p="uploads-reminder"]');
  if (await editor.getAttribute('aria-expanded') !== 'true') await editor.click();
  await p.locator(time).waitFor();
}

async function edits(browser) {
  const p = await L.open(browser, '#/chef', options());
  try {
    await openEditor(p);
    await p.fill(time, '16:45');
    // Another device wins while the first editor is open.
    await p.evaluate(({ key, changed }) => __fake.write(key, changed), { key: prefPath, changed: { ...pref, v: 2, minute: 600 } });
    await p.click(save);
    const reload = p.locator('[data-p="uploads-reload"]');
    await reload.waitFor();
    ok(await p.evaluate(key => __fake.dump()[key].minute === 600 && __fake.dump()[key].v === 2, prefPath), 'A stale edit cannot replace the newer preference');
    await reload.click();
    await L.waitFor(p, sel => document.querySelector(sel)?.value === '10:00', time);
    await p.fill(time, '16:45');
    await p.evaluate(() => { __fake.lose = /\/salesreminders\/bo$/; });
    await p.click(save);
    const feedback = p.locator('#up-feedback');
    await feedback.getByRole('alert').filter({ hasText: 'Could not save' }).waitFor();
    await p.evaluate(() => { __fake.lose = null; });
    await p.click(save);
    await feedback.getByRole('status').filter({ hasText: 'Weekly sales reminder saved for Saturday at 16:45.' }).waitFor();
    ok(await p.evaluate(key => __fake.dump()[key].v === 3 && __fake.dump()[key].minute === 1005, prefPath), 'Retrying a lost acknowledgement confirms the same revision once');
    ok(!p.errors.length, 'Concurrent and retried preference edits have no browser errors');
  } finally { await p.context().close(); }
}

async function dailyLock(browser) {
  const cutoff = Date.parse('2027-01-02T04:00:00+10:00');
  const p = await L.open(browser, '#/chef', { ...options(), deviceMode: 'shared', clock: cutoff - 60000 });
  try {
    await openEditor(p);
    await p.fill(time, '17:06');
    await p.clock.runFor(90000);
    await L.waitFor(p, () => LK_PREP.workLock() && !LK_PREP.privateAccess());
    ok(!await p.locator(time + ', ' + cue).count() && await p.evaluate(() => LK_PREP.blockedRecorder() === 'bo'),
      'The daily lock hides the reminder editor and retains the unsaved schedule for its original recorder');
    await p.locator('#pf1').fill('3333');
    await L.waitFor(p, () => LK_PREP.privateAccess());
    await openEditor(p);
    ok(await p.inputValue(time) === '17:06' && await p.evaluate(key => __fake.dump()[key].v === 1, prefPath),
      'Unlocking with the same PIN restores the original draft without writing it');
  } finally { await p.context().close(); }
}

async function lateRead(browser) {
  const fs = require('node:fs');
  const fake = fs.readFileSync(require.resolve('./fake/firebase-firestore.js'), 'utf8')
    .replace('export function getDocFromServer(ref)', 'function readServer(ref)') + `
    export function getDocFromServer(ref) {
      const result = readServer(ref);
      if (ref.path.join('/').endsWith('/salesreminders/bo')) {
        return result.then(value => new Promise(resolve => { window.releaseOldPreference = () => resolve(value); }));
      }
      return result;
    }`;
  const p = await L.open(browser, '#/chef', { ...options({ [prefPath]: { ...pref, day: 0, minute: 0 } }),
    deviceMode: 'shared', fakeSDK: { 'firebase-firestore.js': fake } });
  try {
    await L.waitFor(p, () => typeof window.releaseOldPreference === 'function');
    await p.evaluate(() => LK_PREP.signOut(true, true));
    await p.locator('.p-name[data-id="sam"]').click();
    await p.locator('#pf1').fill('1111');
    await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.who === 'sam');
    await p.evaluate(() => { location.hash = '#/chef'; });
    await L.waitFor(p, key => __fake.reads.includes(key), F.key(['salesreminders', 'sam']));
    await p.evaluate(() => window.releaseOldPreference());
    await L.settle(p, 250);
    ok(!await p.locator(cue).count() && await readCount(p, reportPath) === 0,
      'A late head-chef preference after handover cannot trigger a sales read or a cue for the sous chef');
    await openEditor(p);
    ok(!await p.locator('[data-k="uploads-enabled"]').isChecked(), 'The new recorder sees their own off-by-default preference');
  } finally { await p.context().close(); }
}

(async () => {
  const b = await L.start();
  try { await boundary(b); await edits(b); await dailyLock(b); await lateRead(b); } finally { await b.close(); }
  L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
