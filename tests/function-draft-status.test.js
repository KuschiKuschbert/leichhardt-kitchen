// Cancel and Undo from the booking sheet while a function edit is open.
const F = require('./function-draft-status-fixture.cjs');
const { R, ok } = F.L.results();
const closeSheet = page => page.click(F.sheet + ' .fn-close');
const room = '[data-ff="loc"]';
const time = '[data-ff="startT"]';
const ours = 'This function changed after you opened it.';
const theirs = 'Someone else saved this function';

async function withBooking(browser, width, run) {
  const page = await F.open(browser, width);
  try { await run(page); }
  finally { await page.context().close(); }
}

(async () => {
  const browser = await F.L.start();
  try {
    await withBooking(browser, 390, async page => {
      await F.colleagueSaves(page);
      await page.click(F.band);
      await F.status(page, 'cancel', 3);
      ok(await page.inputValue(room) === F.otherRoom && !await page.evaluate(() => window.LK_FE.dirty()),
        'Cancel refreshes an untouched form with the new room and leaves no edit to save');
      await F.status(page, 'undo', 4);
      await closeSheet(page);
      ok(await page.inputValue(room) === F.otherRoom && await page.isDisabled('[data-fe="save"]') && !await F.draft(page),
        'Undo leaves the new room in the untouched form, with Save off and no draft');
      await F.edit(page);
      const fresh = await F.draft(page);
      ok(fresh.v === 4 && fresh.base.includes(F.otherRoom) && !fresh.statusConflict,
        'notes typed after the refresh start a new draft from the room and version just opened');
    });

    await withBooking(browser, 390, async page => {
      await F.edit(page);
      const start = await F.draft(page);
      await F.colleagueSaves(page);
      await page.click(F.band);
      await F.status(page, 'cancel', 3);
      const cancelled = await F.draft(page);
      ok(cancelled.v === 1 && cancelled.base === start.base && cancelled.identity === start.identity,
        'Cancel keeps the starting version of the draft (kept version ' + cancelled.v + ')');
      await F.status(page, 'undo', 4);
      const restored = await F.draft(page);
      ok(restored.v === 1 && restored.base === start.base && restored.identity === start.identity,
        'Undo cancel keeps the same starting version (kept version ' + restored.v + ')');
      await closeSheet(page);
      ok(await page.inputValue(F.notes) === F.localNotes && (await F.record(page)).loc === F.otherRoom,
        'Cancel and Undo keep the draft in the form and the other manager’s booking on the server');
      await F.saveNotes(page, 4);
      const saved = await F.record(page), question = await F.L.txt(page, F.warning);
      ok(!!question && question.includes(ours) && saved.v === 4 && saved.loc === F.otherRoom,
        'Save asks first and keeps the other manager’s change (server version ' + saved.v + ', ' + saved.loc + ')');
      ok(!!question && question.includes('The last save was by you, ') && question.includes('version 4. Saving now would put your copy over the newer one.') &&
        question.includes('Sam also changed it.') && !question.includes(theirs),
        'the warning says you saved last and names Sam’s change from after the form opened');
      await page.click('[data-fe="theirs"]');
      ok(await page.inputValue(F.notes) === F.localNotes && (await F.record(page)).v === 4,
        'Load theirs asks for a second tap before it drops the draft');
      await page.click('[data-fe="theirs"]');
      await page.locator(F.notes).waitFor();
      ok(await page.inputValue(room) === F.otherRoom && await page.inputValue(F.notes) === saved.notes &&
        !await F.draft(page) && (await F.record(page)).v === 4,
        'Load theirs opens Sam’s room without making a save and drops the local draft');
      ok(!page.errors.length, 'no page errors after asking: ' + page.errors.join(' | '));
    });

    await withBooking(browser, 1280, async page => {
      await F.edit(page);
      await F.colleagueSaves(page, { contactOnly: true });
      await page.click(F.band);
      await F.status(page, 'cancel', 3);
      await F.status(page, 'undo', 4);
      await closeSheet(page);
      await F.reopen(page);
      ok(await page.inputValue(F.notes) === F.localNotes, 'reopening restores the manager’s notes after Undo');
      await F.saveNotes(page, 4);
      const saved = await F.record(page), question = await F.L.txt(page, F.warning);
      ok(saved.v === 4 && !!question && question.includes(ours),
        'reopening still asks when Cancel and Undo started on a newer version with the same booking details');
      ok(!!question && question.includes('The last save was by you, ') && !question.includes('also changed it.'),
        'the warning leaves out Sam when his only listed change was already in the copy Ann opened');
      ok(!page.errors.length, 'no page errors on reopening: ' + page.errors.join(' | '));
    });

    await withBooking(browser, 390, async page => {
      await F.colleagueSaves(page);
      await page.click(F.band);
      await F.holdCancellation(page);
      await closeSheet(page);
      await page.fill(time, '13:55');
      ok(await page.inputValue(time) === '13:55' && !await F.draft(page),
        'the typed time is still in its box when the cancellation is waiting to finish');
      await F.releaseCancellation(page, 3);
      const held = await F.draft(page);
      ok(await page.inputValue(time) === '13:55' && held && held.v === 1 && held.d.startT === '13:55',
        'the cancellation keeps the typed time on the version Ann opened');
      await page.click(F.band);
      await F.status(page, 'undo', 4);
      await closeSheet(page);
      await F.saveNotes(page, 4);
      ok(!!await F.L.txt(page, F.warning) && (await F.record(page)).loc === F.otherRoom,
        'Save asks before the typed time can replace the newer booking');
      await page.click('[data-fe="mine"]');
      await F.L.waitFor(page, () => !document.querySelector('.fe-conflict') && !document.querySelector('.fe-saving'));
      const saved = await F.record(page);
      ok(saved.v === 5 && saved.start === F.L.NOW - 5 * 60000 && saved.loc === 'Beer garden',
        'Keep mine and save over theirs writes the typed time only after the explicit choice');
      ok(!page.errors.length, 'no page errors when keeping the typed time: ' + page.errors.join(' | '));
    });

    await withBooking(browser, 390, async page => {
      await F.edit(page);
      await page.click(F.band);
      await F.status(page, 'cancel', 2);
      await F.colleagueSaves(page, { confirms: true });
      await page.getByRole('button', { name: 'Undo', exact: true }).click();
      await F.L.waitFor(page, () => document.body.innerText.includes('This function changed on another device.'));
      ok((await F.record(page)).v === 3 && (await F.record(page)).loc === F.otherRoom && (await F.draft(page)).v === 2,
        'Undo refuses a change that came in after Cancel and leaves both copies alone');
      await closeSheet(page);
      await page.click(F.band);
      await F.status(page, 'cancel', 4);
      await F.status(page, 'undo', 5);
      await closeSheet(page);
      await F.saveNotes(page, 5);
      const question = await F.L.txt(page, F.warning);
      ok(!!question && question.includes(ours) && question.includes('Sam also changed it.') && (await F.record(page)).loc === F.otherRoom,
        'a later Cancel and Undo still ask before replacing the change made between the earlier taps');
      ok(!page.errors.length, 'no page errors after the late change: ' + page.errors.join(' | '));
    });

    await withBooking(browser, 1280, async page => {
      await F.edit(page);
      await page.click(F.band);
      await F.status(page, 'cancel', 2);
      ok((await F.draft(page)).v === 2, 'Cancel on the version opened moves the kept draft to version 2');
      await F.status(page, 'undo', 3);
      ok((await F.draft(page)).v === 3, 'Undo on that cancellation moves the kept draft to version 3');
      await closeSheet(page);
      await F.saveNotes(page, 3);
      const saved = await F.record(page);
      ok(saved.v === 4 && saved.notes === F.localNotes && !await F.L.txt(page, F.warning),
        'Cancel and Undo on the starting version let the notes save without an extra question');
      ok(!page.errors.length, 'no page errors when starting from the current version: ' + page.errors.join(' | '));
    });
  } finally { await browser.close(); }
  console.log(R.join('\n'));
  process.exit(R.some(line => line.startsWith('FAIL')) ? 1 : 0);
})().catch(error => { console.error(R.join('\n')); console.error(error); process.exit(1); });
