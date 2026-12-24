const C = require('../function-stays-cancelled-fixture.cjs');
const { F, L } = C;

module.exports = {
  title: 'Keep mine leaves a cancelled function cancelled',
  asked: 'Tell Ann who cancelled the function while she was typing and who changed the details too. Keep her words without putting the function back on.',
  async run(P) {
    for (const width of [390, 1280]) {
      const screen = width === 390 ? 'Phone' : 'Laptop';
      const page = await C.open(P.b, width);
      try {
        await F.edit(page);
        if (width === 1280) {
          const reads = await C.bookingReads(page);
          await P.step(screen + ', Ann comes back after the screen locked while Sam cancelled the booking.', page, async () => {
            await C.lock(page);
            await C.remoteStatus(page, 'cancelled');
            await C.unlock(page);
          });
          await P.check(screen + ', the form shows Cancelled and keeps her words and starting copy without reading the booking again.', async () =>
            await L.txt(page, C.badge) === 'Cancelled' && await page.inputValue(F.notes) === F.localNotes &&
            (await F.draft(page)).v === 1 && await C.bookingReads(page) === reads);
        } else await C.remoteStatus(page, 'cancelled');

        await P.step(screen + ', Ann taps Save after Sam cancelled the booking.', page, async () => {
          await C.ask(page);
          await page.locator(F.warning).scrollIntoViewIfNeeded();
        });
        await P.check(screen + ', the question says Sam cancelled at 14:10 and her words are still unsaved.', async () => {
          const warning = await L.txt(page, F.warning);
          return !!warning && warning.includes('Sam cancelled this function at 14:10. Your changes are not saved yet.') &&
            (await F.record(page)).v === 2;
        });

        await P.step(screen + ', Ann chooses Keep mine. The cancelled form shows Save changes beside Put it back on.', page, async () => {
          await C.keepMine(page);
          await page.locator('.fe-btns').scrollIntoViewIfNeeded();
        });
        await P.check(screen + ', the notes save and the kitchen’s band, prep and order still show the cancellation.', async () => {
          const { doc, band, prep, order, history } = await C.cancellationEffects(page);
          return doc.status === 'cancelled' && doc.notes === F.localNotes && doc.od === '' &&
            band.includes('Cancelled') && prep.deleted && order.deleted && history.was.status === 'cancelled' &&
            history.what === 'Service and dietary notes changed';
        });
        await P.check(screen + ', Put it back on stays available and Save changes is off because the form has no edits left.', async () => {
          const save = page.locator(C.save), putBack = page.locator('[data-fe="review"]');
          return await save.count() === 1 && await putBack.count() === 1 &&
            await save.isVisible() && await putBack.isVisible() &&
            await save.textContent() === 'Save changes' && await save.isDisabled() &&
            await putBack.textContent() === 'Put it back on' && await putBack.isEnabled();
        });
      } finally { await page.context().close(); }
    }

    const phone = await C.open(P.b, 390);
    try {
      await F.edit(phone);
      const before = await F.record(phone);
      await C.remoteStatus(phone, 'cancelled');
      await C.remoteStatus(phone, 'cancelled', 'tom', false, {
        after: 60000, notes: before.notes, loc: F.otherRoom, action: 'Place now ' + F.otherRoom
      });
      await P.step('Phone, Ann taps Save after Sam cancelled and Tom changed the room.', phone, async () => {
        await C.ask(phone);
        await phone.locator(F.warning).scrollIntoViewIfNeeded();
      });
      await P.check('At 390 px, the question names the cancellation and the room edit and warns before Ann can replace it.', async () => {
        const question = phone.locator(F.warning), record = await F.record(phone);
        const warning = await question.textContent();
        return await question.isVisible() && warning.includes('Sam cancelled this function at 14:10.') &&
          warning.includes('Tom also changed the details. Keep mine puts your copy over theirs.') &&
          record.loc === F.otherRoom && record.v === 3;
      });
    } finally { await phone.context().close(); }
  }
};
