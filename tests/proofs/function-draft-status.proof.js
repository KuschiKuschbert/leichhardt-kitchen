const F = require('../function-draft-status-fixture.cjs');

module.exports = {
  title: 'Cancel and Undo keep the starting version of a function draft',
  asked: 'When someone else changes a function, Cancel and Undo must still ask before an older draft saves over it.',
  async run(P) {
    for (const width of [390, 1280]) {
      const page = await F.open(P.b, width);
      const screen = width === 390 ? 'On a phone' : 'On a laptop';
      try {
        await P.step(screen + ', Ann types notes while Sam saves a change to the room.', page, async () => {
          await F.edit(page);
          await F.colleagueSaves(page);
          await F.L.reveal(page, F.notes);
        });
        await P.step(screen + ', Ann opens the function from the bar and cancels it.', page, async () => {
          await page.click(F.band);
          await F.status(page, 'cancel', 3);
          await page.locator(F.sheet + ' [data-fn="status"][data-v="undo"]').scrollIntoViewIfNeeded();
        });
        await P.check(screen + ', Cancel keeps Ann’s draft on version 1.', async () => (await F.draft(page)).v === 1);
        let keptAfterUndo = 0;
        await P.step(screen + ', Ann undoes the cancellation, closes the sheet and taps Save changes.', page, async () => {
          await F.status(page, 'undo', 4);
          keptAfterUndo = (await F.draft(page)).v;
          await page.click(F.sheet + ' .fn-close');
          await F.saveNotes(page, 4);
          if (await page.locator(F.warning).count()) await page.locator(F.warning).scrollIntoViewIfNeeded();
        });
        P.ok(keptAfterUndo === 1, screen + ', Undo cancel keeps the same starting version.');
        await P.check(screen + ', Save says Ann saved last, names Sam’s change and leaves his room saved.', async () => {
          const saved = await F.record(page), question = await F.L.txt(page, F.warning);
          return !!question && question.includes('The last save was by you, ') && question.includes('Sam also changed it.') &&
            saved.loc === F.otherRoom && saved.v === 4;
        });
        await P.check(screen + ', the notes are still in the form and the page has no errors or sideways scroll.', async () =>
          await page.inputValue(F.notes) === F.localNotes && !page.errors.length && !await F.L.overflow(page));
      } finally { await page.context().close(); }
    }
  }
};
