const C = require('../function-cancel-lost-answer-fixture.cjs');
const { F, L } = C;

module.exports = {
  title: 'Cancel and Undo say when the book could not confirm the answer',
  asked: 'When the answer to Cancel or Undo is lost, say so, let the manager read the booking again and keep their typed words.',
  async run(P) {
    for (const width of [390, 1280]) {
      for (const action of ['cancel', 'undo']) {
        const page = await F.open(P.b, width);
        const screen = width === 390 ? 'Phone' : 'Laptop';
        const name = action === 'cancel' ? 'Cancel' : 'Undo cancel';
        try {
          await F.edit(page);
          await C.ready(page, action);
          const before = (await F.record(page)).v;
          await P.step(screen + ', ' + name + ': Ann’s phone gets no answer.', page, async () => {
            await C.watchReply(page, { missed: true });
            await page.click(C.selectStatus(action));
            await C.settled(page, ['no answer came.', 'Not changed']);
          });
          const words = action === 'cancel' ? 'It may be cancelled.' : 'The cancellation may be undone.';
          await P.check(screen + ', ' + name + ' explains what might have happened and offers Read again.', async () =>
            (await L.txt(page, C.notice) || '').includes(words) && await L.txt(page, C.actionButton) === 'Read again');
          await P.step(screen + ', ' + name + ': Ann taps Read again but there is still no answer.', page, async () => {
            if (await L.txt(page, C.actionButton) !== 'Read again') return;
            await page.click(C.actionButton);
            await C.settled(page, ['still no answer.']);
          });
          await P.check(screen + ', ' + name + ' offers OK after the second check and keeps Ann’s notes.', async () => {
            const text = await L.txt(page, C.notice);
            return !!text && text.includes('still no answer.') && await L.txt(page, C.actionButton) === 'OK' &&
              (await F.record(page)).v === before && (await F.draft(page)).v === before && await page.inputValue(F.notes) === F.localNotes;
          });
        } finally { await page.context().close(); }
      }
      const screen = width === 390 ? 'Phone' : 'Laptop';
      const action = width === 390 ? 'cancel' : 'undo';
      const receipt = action === 'cancel' ? 'cancelled. The kitchen is told.' : 'cancellation undone.';
      const savedPage = await F.open(P.b, width);
      try {
        await F.edit(savedPage);
        await C.ready(savedPage, action);
        const before = (await F.record(savedPage)).v;
        await P.step(screen + ', the booking saves but Ann gets a refusal back.', savedPage, async () => {
          await C.watchReply(savedPage, { landedAs: 'permission-denied' });
          await savedPage.click(C.selectStatus(action));
          await C.settled(savedPage, ['Not changed', receipt]);
        });
        await P.check(screen + ', one booking check finds the save and gives Ann the receipt.', async () => {
          const run = await C.replyCounts(savedPage);
          return run.reads === 1 && run.attempts === 1 && (await F.record(savedPage)).v === before + 1 &&
            (await L.txt(savedPage, C.notice) || '').includes(receipt);
        });
      } finally { await savedPage.context().close(); }

      const page = await F.open(P.b, width);
      try {
        await page.evaluate(() => { location.hash = '#/fn/lantern'; });
        const cancel = '[data-fn="status"][data-id="lantern"][data-v="cancel"]';
        await page.locator(cancel).waitFor();
        const prepUndo = '#prep-root [data-p="toast-act"]';
        let gotReceipt = false, writes = 0;
        await P.step(screen + ', Ann gets the Cancel answer on Prep and taps Undo while the settings reload.', page, async () => {
          await C.watchReply(page, { holdWrite: true });
          await page.click(cancel);
          await C.waitForWrite(page);
          await page.evaluate(() => { location.hash = '#/prep'; });
          await page.locator('#prep-root').waitFor();
          await C.releaseWrite(page);
          await page.locator(prepUndo).waitFor();
          gotReceipt = (await F.record(page)).status === 'cancelled' &&
            (await L.txt(page, C.notice) || '').includes('cancelled. The kitchen is told.') &&
            await L.txt(page, C.actionButton) === 'Undo';
          writes = (await C.counts(page)).writes;
          await page.evaluate(() => { window.LK_PREP.state.configState = 'loading'; });
          await page.click(prepUndo);
        });
        P.ok(gotReceipt, screen + ', the Cancel answer reaches Ann on Prep with Undo.');
        await P.check(screen + ', the blocked Undo says why and leaves the booking cancelled.', async () =>
          await L.txt(page, C.notice) === 'Only a chef, function manager or admin can cancel a function.' &&
          (await F.record(page)).status === 'cancelled' && (await C.counts(page)).writes === writes);
      } finally { await page.context().close(); }
    }
  }
};
