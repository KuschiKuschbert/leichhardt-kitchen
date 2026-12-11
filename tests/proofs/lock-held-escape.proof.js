// Proof (11 Dec 2026): a locked shared screen held for a cook who has gone home lets the next cook in with two taps.
// cd tests && npm run prove -- lock-held-escape
const day = L => L.ymd(new Date(L.NOW));
module.exports = {
  title: 'The next cook gets past a held screen with two taps on Not me',
  asked: 'A shared screen said "Bal, enter your PIN" and nobody else could log in. Make sure it never happens again.',
  async run(P) {
    const { L, b } = P;
    const cutoff = Date.parse(day(L) + 'T04:00:00+10:00');
    const p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', clock: cutoff - 60000, width: 1920, height: 1080, wait: 1200 });
    await P.step('Ann adds a line on the kitchen screen with no signal, then the screen locks at 04:00', p, async () => {
      await p.evaluate(async () => {
        const book = LK_PREP.book(), fb = await book.ready();
        __fake.mode = 'hold';
        book.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'days', LK_TIME.day(), 'items', 'proof-held'),
          { text: 'Laksa paste', qty: '2 tubs', station: 'Larder', done: false, deleted: false, addedBy: 'Ann', addedById: 'ann', addedAt: LK_TIME.now() }]]).catch(() => {});
      });
      await p.clock.runFor(90000); await L.settle(p, 300);
      // the server could not take it while the screen was locked: before, only Ann's PIN freed the screen
      await p.evaluate(() => { if (__fake.failHeld) { __fake.mode = 'ok'; __fake.failHeld('unavailable'); } }); await L.settle(p, 300);
    });
    P.ok(await p.evaluate(() => LK_PREP.workLock() && LK_PREP.blockedRecorder() === 'ann'), 'The lock keeps Ann\'s work for her');
    await P.check('The card names Ann and tells everyone else the way in', async () =>
      /Ann's work is kept in this tab\. Ann's PIN finishes it\. Not Ann\? Tap Not me twice to let it go\./.test(await p.locator('.p-card').first().innerText()));
    await P.step('Bo, not Ann, taps Not me once', p, async () => { await p.click('[data-p="who-change"]'); await L.settle(p, 300); });
    await P.check('The first tap keeps Ann\'s work and says a second tap lets it go', async () =>
      await p.evaluate(() => !!LK_PREP.workLock()) && /Tap again to let Ann's work go/.test(await p.locator('.p-toast').first().innerText().catch(() => '')));
    await P.step('Bo taps Not me again: the names show', p, async () => {
      await p.click('[data-p="who-change"]');
      await L.waitFor(p, () => !LK_PREP.workLock() && !!document.querySelector('.p-name[data-id="bo"]'), null, 4000).catch(() => {});
    });
    await P.check('The second tap hands the screen over', () => p.evaluate(() => !LK_PREP.workLock() && !LK_PREP.unsent() && !!document.querySelector('.p-name[data-id="bo"]')));
    await P.step('Bo picks his name and types his PIN: he is in', p, async () => {
      if (!(await p.$('.p-name[data-id="bo"]'))) return;
      await p.click('.p-name[data-id="bo"]'); await L.settle(p, 300);
      await p.fill('#pf1', '3333');
      await L.waitFor(p, () => LK_PREP.privateAccess(), null, 6000).catch(() => {});
      await L.settle(p, 800);
    });
    await P.check('Bo is signed in on the kitchen screen', () => p.evaluate(() => LK_PREP.privateAccess() && LK_PREP.state.who === 'bo'));
    await P.check('Nothing of Ann\'s is saved as Bo', () => p.evaluate(() => !Object.entries(__fake.dump()).some(([k, v]) => /\/items\//.test(k) && v && v.by === 'bo')));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
