// Cancel and Undo from the booking sheet while a function edit is open.
const F = require('./function-draft-status-fixture.cjs');
const { R, ok } = F.L.results();
const closeSheet = page => page.click(F.sheet + ' .fn-close');

async function withBooking(browser, width, run) {
  const page = await F.open(browser, width);
  try { await run(page); }
  finally { await page.context().close(); }
}

(async () => {
  const browser = await F.L.start();
  try {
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
      ok(!!question && question.includes('Someone else saved this function') && saved.v === 4 && saved.loc === F.otherRoom,
        'Save asks first and keeps the other manager’s change (server version ' + saved.v + ', ' + saved.loc + ')');
      ok(!page.errors.length, 'no page errors after asking: ' + page.errors.join(' | '));
    });

    await withBooking(browser, 1280, async page => {
      await F.edit(page);
      await F.colleagueSaves(page, true);
      await page.click(F.band);
      await F.status(page, 'cancel', 3);
      await F.status(page, 'undo', 4);
      await closeSheet(page);
      await F.reopen(page);
      ok(await page.inputValue(F.notes) === F.localNotes, 'reopening restores the manager’s notes after Undo');
      await F.saveNotes(page, 4);
      const saved = await F.record(page), question = await F.L.txt(page, F.warning);
      ok(saved.v === 4 && !!question && question.includes('Someone else saved this function'),
        'reopening still asks when Cancel and Undo started on a newer version with the same booking details');
      ok(!page.errors.length, 'no page errors on reopening: ' + page.errors.join(' | '));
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
