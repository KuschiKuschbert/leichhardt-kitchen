const C = require('./function-stays-cancelled-fixture.cjs');
const { F, L } = C;
const { R, ok } = L.results();

async function withForm(browser, width, status, run) {
  const page = await C.open(browser, width, status);
  try { await run(page); } finally { await page.context().close(); }
}

async function afterRemoteCancel(browser, width, locked, by = 'sam') {
  await withForm(browser, width, 'confirmed', async page => {
    const label = width + ' px' + (locked ? ' after Ann unlocks' : by === 'ann' ? ' after her own save' : ' with the form open');
    await F.edit(page);
    const reads = await C.bookingReads(page);
    if (locked) await C.lock(page);
    await C.remoteStatus(page, 'cancelled', by);
    if (locked) {
      await C.unlock(page);
      ok(await page.textContent(C.badge) === 'Cancelled' && await page.inputValue(F.notes) === F.localNotes &&
        (await F.draft(page)).v === 1 && await C.bookingReads(page) === reads,
      label + ': the form shows the live cancellation without reading the booking or moving the draft');
    }
    await C.ask(page);
    const question = await L.txt(page, F.warning);
    ok(question.includes((by === 'ann' ? 'You' : 'Sam') + ' cancelled this function at 14:10.') &&
      question.includes('Your changes are not saved yet.') && (await F.record(page)).v === 2,
      label + ': the Save question names the cancellation, with who and when');
    ok(question.includes('Keep mine saves your changes and keeps the function cancelled.') && !question.includes('also changed the details'),
      label + ': a status-only change uses the existing Keep mine message');
    await C.keepMine(page);
    const { doc, order, prep, band, history } = await C.cancellationEffects(page);
    ok(doc.status === 'cancelled' && doc.notes === F.localNotes && doc.canAt === C.at && doc.canBy === by &&
      doc.od === '' && order.deleted && prep.deleted && band.includes('Cancelled') && band.includes('Lantern dinner'),
      label + ': Keep mine saves the notes with the original cancellation and keeps service and buying off');
    ok(history.was.status === 'cancelled' && history.was.v === 2 && history.what === 'Service and dietary notes changed' &&
      doc.chg[0].what === history.what && doc.chg[1].what === 'Cancelled' && doc.chg[1].by === by,
      label + ': history records the notes separately from the cancellation');
  });
}

async function cancelAndDetailsChange(browser, separate) {
  await withForm(browser, separate ? 1280 : 390, 'confirmed', async page => {
    await F.edit(page);
    const initial = await F.record(page);
    if (separate) {
      await C.remoteStatus(page, 'cancelled');
      await C.remoteStatus(page, 'cancelled', 'tom', false, {
        after: 60000, notes: initial.notes, loc: F.otherRoom, action: 'Place now ' + F.otherRoom
      });
    } else await C.remoteStatus(page, 'cancelled', 'sam', false, {
      notes: C.remoteNotes, action: 'Cancelled; Service and dietary notes changed'
    });
    const before = await F.record(page), writes = await C.bookingWrites(page);
    await C.ask(page);
    const question = await L.txt(page, F.warning), person = separate ? 'Tom' : 'Sam';
    ok(question.includes('Sam cancelled this function at 14:10.') &&
      question.includes(person + ' also changed the details. Keep mine puts your copy over theirs.') &&
      await C.bookingWrites(page) === writes && (await F.record(page)).v === before.v,
      (separate ? 'a later room edit' : 'notes and cancellation in one save') + ' names both changes before any write');
    await C.keepMine(page, before.v + 1);
    const saved = await F.record(page);
    ok(saved.notes === F.localNotes && saved.loc === initial.loc && saved.status === 'cancelled',
      'the explicit choice writes the form details and leaves the booking cancelled');
  });
}

async function otherStatuses(browser) {
  for (const [before, after, message] of [
    ['confirmed', 'draft', 'Sam moved this function back to draft at 14:10.'],
    ['draft', 'confirmed', 'Sam confirmed this function at 14:10.']
  ]) {
    await withForm(browser, 390, before, async page => {
      await F.edit(page);
      await C.remoteStatus(page, after);
      await C.ask(page);
      ok((await L.txt(page, F.warning)).includes(message), 'the Save question names the move to ' + after);
      await C.keepMine(page);
      const saved = await F.record(page);
      ok(saved.status === after && saved.notes === F.localNotes, 'Keep mine follows the stored ' + after + ' status');
    });
  }
}

async function explicitActionConflict(browser, before, after) {
  await withForm(browser, 1280, before, async page => {
    await F.edit(page);
    await C.remoteStatus(page, after);
    const stored = await F.record(page);
    await page.click('[data-fe="review"]');
    await page.click('[data-fe="confirm"]');
    await page.locator(F.warning).waitFor();
    await C.keepMine(page);
    const saved = await F.record(page);
    ok(saved.status === after && saved.canAt === stored.canAt && saved.notes === F.localNotes && !(await page.$('.fe-review')),
      'Keep mine after ' + (before === 'draft' ? 'Confirm' : 'Put it back on') + ' only saves the words and returns to the form');
    await page.click('[data-fe="review"]');
    await page.click('[data-fe="confirm"]');
    await L.waitFor(page, () => window.LK_FN.list().some(f => f.id === 'lantern' && f.v === 4 && f.status === 'confirmed'));
    ok((await F.record(page)).notes === F.localNotes, 'an explicit Put it back on confirms only on the next tap through review');
  });
}


async function saveWhileCancelled(browser) {
  await withForm(browser, 390, 'cancelled', async page => {
    const before = await F.record(page);
    const save = page.locator(C.save);
    ok(await save.count() === 1 && await save.isDisabled() &&
      await L.txt(page, '[data-fe="review"]') === 'Put it back on',
      'Save changes is off on an untouched cancelled form beside Put it back on');
    await F.edit(page);
    await page.click(C.save);
    await L.waitFor(page, () => window.LK_FN.list().some(f => f.id === 'lantern' && f.v === 2) &&
      !document.querySelector('.fe-saving'));
    const after = await F.record(page);
    ok(after.status === 'cancelled' && after.notes === F.localNotes && after.by === 'ann' &&
      after.canBy === before.canBy && after.canAt === before.canAt && before.canBy === 'sam',
      'Ann can save words on a cancelled function without changing who cancelled it or when');
  });
}

async function keepMineWithNoChanges(browser) {
  await withForm(browser, 1280, 'cancelled', async page => {
    await page.fill(F.notes, C.remoteNotes);
    await L.waitFor(page, sel => !document.querySelector(sel).disabled, C.save);
    await C.remoteStatus(page, 'cancelled');
    await C.ask(page);
    const before = await F.record(page), writes = await C.bookingWrites(page);
    await page.click('[data-fe="mine"]');
    const notice = '.fe-toasts .p-toast-msg';
    await L.waitFor(page, sel => !document.querySelector(sel), F.warning);
    const after = await F.record(page);
    ok(after.v === before.v && after.notes === C.remoteNotes && await C.bookingWrites(page) === writes &&
      !(await F.draft(page)) && await page.isDisabled(C.save),
      'Keep mine clears the resolved draft without writing another booking version');
    ok((await L.txt(page, notice) || '').includes('No changes to save. The booking already has your changes.'),
      'Keep mine says the booking already has the changes');
  });
}

async function deletedStaysDeleted(browser) {
  await withForm(browser, 390, 'cancelled', async page => {
    await F.edit(page);
    await C.remoteStatus(page, 'cancelled', 'sam', true);
    await page.click(C.save);
    await L.waitFor(page, () => document.querySelector('.fe-head .fn-tag')?.textContent === 'Deleted');
    const saved = await F.record(page);
    ok(saved.removed && saved.status === 'cancelled' && saved.v === 2 && !await page.$('[data-fe="mine"]'),
      'a function deleted while the form was open stays deleted');
  });
}


const keepButton = '[data-fe="mine"]';
const review = '[data-fe="review"]';
const confirm = '[data-fe="confirm"]';
const saveMessage = '#fe-root .fe-bar .p-err';
const editorToast = '.fe-toasts .p-toast-msg';

async function untouchedAfterUnlock(browser, width, notesChanged) {
  await withForm(browser, width, 'confirmed', async page => {
    const before = await F.record(page), reads = await C.bookingReads(page);
    await C.lock(page);
    const notes = notesChanged ? C.remoteNotes : before.notes;
    await C.remoteStatus(page, 'cancelled', 'sam', false, { notes });
    await C.unlock(page);
    const label = notesChanged ? 'with new saved notes' : 'with the same saved notes';
    ok(await L.txt(page, C.badge) === 'Cancelled' && await page.inputValue(F.notes) === notes &&
      await page.isDisabled(C.save) && !(await F.draft(page)) && await C.bookingReads(page) === reads,
      label + ': the untouched form takes the saved copy after unlock without creating a draft or reading it again');
    await page.click(review);
    await page.click(confirm);
    await C.waitSaved(page, 3);
    const saved = await F.record(page);
    ok(saved.status === 'confirmed' && saved.notes === notes && !await page.$(F.warning) && !(await F.draft(page)),
      label + ': Put it back on confirms from the current version without an overwrite question');
  });
}

async function invalidWordsOnConfirmedBooking(browser) {
  await withForm(browser, 390, 'draft', async page => {
    await page.fill('[data-ff="name"]', '');
    await C.remoteStatus(page, 'confirmed');
    await C.ask(page);
    const writes = await C.bookingWrites(page);
    await page.click(keepButton);
    await L.waitFor(page, sel => document.querySelector(sel)?.textContent.includes('Not saved.'), saveMessage);
    ok(await L.txt(page, saveMessage) === 'Not saved. This function is confirmed now. Fix these first.' &&
      (await L.txt(page, '.fe-probs') || '').includes('Give the function a name') &&
      (await F.draft(page)).d.name === '' && (await F.record(page)).v === 2 && await C.bookingWrites(page) === writes,
      'Keep mine explains why invalid words were not saved after the booking was confirmed');
  });
}

async function restoreWithKeptWords(browser) {
  await withForm(browser, 390, 'confirmed', async page => {
    await F.edit(page);
    await C.remoteStatus(page, 'cancelled');
    await C.remoteStatus(page, 'cancelled', 'bo', true, { after: 30000 });
    await page.click(C.save);
    await L.waitFor(page, sel => document.querySelector(sel)?.textContent === 'Deleted', C.badge);
    ok((await L.txt(page, '#fe-root .fe-note') || '') === 'Your changes were not saved and are kept on this device.' &&
      (await F.draft(page)).d.notes === F.localNotes && (await F.record(page)).removed,
      'Save on a booking deleted meanwhile says the typed words are still kept');
    // Open Deleted again so Restore must carry the persisted words into the returning form.
    await page.evaluate(() => { location.hash = '#/functions'; });
    await page.locator(C.badge).waitFor({ state: 'detached' });
    await page.evaluate(() => { location.hash = '#/functions/lantern'; });
    await page.click('[data-fe="restore-row"]');
    await C.waitSaved(page, 4);
    await page.locator(F.notes).waitFor();
    const draft = await F.draft(page), restored = await F.record(page);
    ok(restored.status === 'cancelled' && !restored.removed && restored.notes !== F.localNotes &&
      await page.inputValue(F.notes) === F.localNotes && draft?.v === 4 && draft.status === 'cancelled' &&
      draft.base?.startsWith('cancelled') && !draft.statusConflict &&
      (await L.txt(page, editorToast) || '').includes('Your changes are still in the form and have not been saved.'),
      'Restore returns the kept words to the form on the restored version and says they are unsaved');
    await C.remoteStatus(page, 'cancelled', 'sam', false, { after: 60000 });
    await C.ask(page);
    const question = await L.txt(page, F.warning);
    ok(question.includes('Someone else saved this function') && !question.includes('cancelled this function'),
      'the next conflict after Restore does not reuse the pre-deletion status as the draft’s base');
    await C.keepMine(page, 6);
    ok((await F.record(page)).notes === F.localNotes, 'the restored words are written on the separate Save choice');
  });
}

async function restoreAfterColleagueEdits(browser, reopen) {
  await withForm(browser, reopen ? 1280 : 390, 'confirmed', async page => {
    await F.edit(page);
    const starting = await F.draft(page);
    await C.remoteStatus(page, 'confirmed', 'sam', false, { notes: C.remoteNotes });
    await C.remoteStatus(page, 'cancelled', 'sam', false, { after: 30000 });
    await C.remoteStatus(page, 'cancelled', 'bo', true, { after: 60000 });
    await page.click(C.save);
    await page.click('[data-fe="restore-row"]');
    await C.waitSaved(page, 5);
    await page.locator(F.notes).waitFor();
    if (reopen) await F.reopen(page);
    const kept = await F.draft(page), label = reopen ? 'after reopening' : 'with the restored form open';
    ok(kept?.v === starting.v && kept.base === starting.base && await page.inputValue(F.notes) === F.localNotes &&
      (await F.record(page)).notes === C.remoteNotes,
      label + ': Restore keeps both sets of notes and the draft’s starting version');
    const writes = await C.bookingWrites(page);
    await C.ask(page);
    const record = await F.record(page);
    ok((await L.txt(page, F.warning)).includes('Your changes are not saved yet.') &&
      record.v === 5 && record.notes === C.remoteNotes && await C.bookingWrites(page) === writes,
      label + ': Save asks before replacing the colleague’s notes');
  });
}

async function listRestoreWhileOpening(browser) {
  await withForm(browser, 390, 'cancelled', async page => {
    await F.edit(page);
    await C.remoteStatus(page, 'cancelled', 'sam', true);
    await page.evaluate(() => { location.hash = '#/functions'; });
    await L.choose(page, '[data-fe="chip"][data-v="deleted"]');
    await page.evaluate(() => {
      const book = window.LK_PREP.book;
      window.LK_PREP.book = function () {
        const api = book(), write = api.W;
        api.W = function (...args) {
          window.LK_PREP.book = book;
          return new Promise(resolve => { window.__sendRestore = () => resolve(write.apply(api, args)); });
        };
        return api;
      };
      window.__fake.stall = new RegExp('/fncontact/lantern$');
    });
    await page.click('[data-fe="restore-row"][data-id="lantern"]');
    await L.waitFor(page, () => typeof window.__sendRestore === 'function');
    await page.click('a.fe-row[href="#/functions/lantern"]');
    await page.getByText('Opening the function...', { exact: true }).waitFor();
    await page.evaluate(() => { window.__sendRestore(); });
    await L.waitFor(page, sel => document.querySelector(sel)?.textContent.startsWith('Restored to Cancelled.'), editorToast);
    ok((await F.draft(page))?.d.notes === F.localNotes && !await page.$(F.notes) && !(await F.record(page)).removed,
      'Restore from Deleted keeps the device draft while the form is still opening');
    await page.evaluate(() => { window.__fake.stall = null; location.hash = '#/functions'; });
    await L.choose(page, '[data-fe="chip"][data-v="cancelled"]');
    await page.click('a.fe-row[href="#/functions/lantern"]');
    await page.locator(F.notes).waitFor();
    ok(await page.inputValue(F.notes) === F.localNotes, 'the restored booking still opens with the kept notes');
  });
}

async function restoreAfterUndo(browser) {
  await withForm(browser, 1280, 'confirmed', async page => {
    await F.edit(page);
    await C.remoteStatus(page, 'cancelled', 'sam');
    await C.remoteStatus(page, 'confirmed', 'sam', false, { after: 30000, action: 'Cancellation undone' });
    await C.remoteStatus(page, 'cancelled', 'bo', true, { after: 60000 });
    await C.remoteStatus(page, 'cancelled', 'bo', false, { after: 600000 });
    await C.ask(page);
    const question = await L.txt(page, F.warning);
    ok(question.includes('Bo restored this function to the cancelled list at 14:20.') &&
      !question.includes('cancelled this function') && (await F.record(page)).v === 5,
      'the question names the restore after Cancel, Undo and Delete');
  });
}

async function olderDraft(browser, beforeBase) {
  await withForm(browser, 390, 'confirmed', async page => {
    await F.edit(page);
    await page.evaluate(() => { location.hash = '#/functions'; });
    await page.locator(F.notes).waitFor({ state: 'detached' });
    // This is the localStorage shape kept by 11fb985c, before the per-change starting list was recorded.
    await page.evaluate(beforeBase => {
      const key = 'lk.fe.draft.lantern', draft = JSON.parse(localStorage.getItem(key));
      delete draft.baseChanges;
      delete draft.statusConflict;
      if (beforeBase) delete draft.base;
      localStorage.setItem(key, JSON.stringify(draft));
    }, beforeBase);
    await C.remoteStatus(page, 'cancelled');
    await page.evaluate(() => { location.hash = '#/functions/lantern'; });
    await page.locator(F.notes).waitFor();
    const label = beforeBase ? 'a draft from before base' : 'a draft in the 11fb985c shape';
    const draft = await F.draft(page);
    ok(await page.inputValue(F.notes) === F.localNotes && await L.txt(page, C.badge) === 'Cancelled' &&
      draft.v === 1 && (beforeBase ? draft.base == null : typeof draft.base === 'string') && !draft.baseChanges,
      label + ' keeps the typed words and its original draft shape and shows the saved status on reopening');
    await C.ask(page);
    const question = await L.txt(page, F.warning);
    ok(question.includes('Sam cancelled this function at 14:10.'), label + ' still asks before saving');
    if (beforeBase) ok(question.includes('The details changed too. Keep mine puts your copy over them.') &&
      !question.includes('Sam also changed the details'), label + ' warns about overwriting without guessing who changed the details');
    await C.keepMine(page);
    const saved = await F.record(page);
    ok(saved.status === 'cancelled' && saved.notes === F.localNotes, label + ' saves only the words after the choice');
  });
}

async function retryRefusedSave(browser) {
  await withForm(browser, 390, 'confirmed', async page => {
    await F.edit(page);
    await C.remoteStatus(page, 'cancelled');
    await C.ask(page);
    await page.evaluate(() => { window.__fake.deny = new RegExp('/functions/lantern$'); });
    await page.click(keepButton);
    await L.waitFor(page, sel => document.querySelector(sel)?.textContent.trim() === 'Try again', C.save);
    ok((await L.txt(page, saveMessage) || '').includes('Not saved') && (await F.record(page)).v === 2 &&
      (await F.draft(page)).d.notes === F.localNotes, 'a refused Keep mine save keeps its words for Try again');
    await page.evaluate(() => { window.__fake.deny = null; });
    await page.click(C.save);
    await C.waitSaved(page, 3);
    const saved = await F.record(page);
    ok(saved.status === 'cancelled' && saved.notes === F.localNotes && !await page.$(F.warning),
      'Try again saves the kept words with the same cancelled status');
  });
}

async function statusRoundTrip(browser) {
  await withForm(browser, 1280, 'confirmed', async page => {
    await F.edit(page);
    await C.lock(page);
    await C.remoteStatus(page, 'cancelled');
    await C.remoteStatus(page, 'confirmed', 'sam', false, { after: 30000 });
    await C.unlock(page, 3);
    ok(await page.inputValue(F.notes) === F.localNotes && (await F.draft(page)).v === 1,
      'Cancel then Confirm while locked leaves the typed draft on its starting version');
    await C.ask(page);
    const question = await L.txt(page, F.warning);
    ok(question.includes('Someone else saved this function') && !question.includes('cancelled this function') &&
      (await F.record(page)).v === 3, 'Save still asks when the status returned to what the form showed');
    await C.keepMine(page, 4);
    const saved = await F.record(page);
    ok(saved.status === 'confirmed' && saved.notes === F.localNotes, 'Keep mine saves the words on the confirmed booking');
  });
}

(async () => {
  const browser = await L.start();
  try {
    await afterRemoteCancel(browser, 390, false);
    await afterRemoteCancel(browser, 1280, true);
    await afterRemoteCancel(browser, 390, false, 'ann');
    await cancelAndDetailsChange(browser, false);
    await cancelAndDetailsChange(browser, true);
    await otherStatuses(browser);
    await explicitActionConflict(browser, 'draft', 'cancelled');
    await explicitActionConflict(browser, 'cancelled', 'cancelled');
    await saveWhileCancelled(browser);
    await keepMineWithNoChanges(browser);
    await deletedStaysDeleted(browser);
    await untouchedAfterUnlock(browser, 390, false);
    await untouchedAfterUnlock(browser, 1280, true);
    await invalidWordsOnConfirmedBooking(browser);
    await restoreWithKeptWords(browser);
    await restoreAfterColleagueEdits(browser, false);
    await restoreAfterColleagueEdits(browser, true);
    await listRestoreWhileOpening(browser);
    await restoreAfterUndo(browser);
    await olderDraft(browser, false);
    await olderDraft(browser, true);
    await retryRefusedSave(browser);
    await statusRoundTrip(browser);
  } finally { await browser.close(); }
  console.log(R.join('\n'));
  const failures = R.filter(result => result.startsWith('FAIL')).length;
  console.log(failures + ' failed of ' + R.length);
  process.exit(failures ? 1 : 0);
})().catch(error => { console.error(R.join('\n')); console.error(error); process.exit(1); });
