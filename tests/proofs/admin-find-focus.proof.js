// Proof (14 Dec 2026): a keyboard's place on the admin panel stays put when the panel draws again by itself.
// cd tests && npm run prove -- admin-find-focus
// The kitchen settings can come in a moment late and draw the panel again. Before, that left the keyboard on nothing:
// the heading Find had just gone to, or the On this page button. The red ring is added for the pictures only.
const ring = p => p.addStyleTag({ content: ':focus { outline: 4px solid #d22 !important; outline-offset: 2px !important; }' });
const redraw = p => p.evaluate(() => { const before = document.activeElement; window.dispatchEvent(new Event('lk-clock')); return before !== document.body && !before.isConnected; });
const closed = async (L, p) => { await L.waitFor(p, () => !document.querySelector('#fd-sheet, #aj-sheet') && !history.state?.lkOv); await L.settle(p, 260); };
module.exports = {
  title: 'The keyboard stays where Find put it',
  asked: 'A flaky click test: Find and On this page lost the keyboard when the panel drew again a moment later. Fix the cause.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/admin', { admin: true, who: '', width: 390, height: 844, touch: true });
    await ring(p);
    await L.adminTab(p, 'tools');
    await L.waitFor(p, () => !!document.querySelector('#a-newpin'));
    await P.step('The head chef uses Find on a 390 px phone and picks Kitchen PIN', p, async () => {
      await p.locator('.a-find:visible').click();
      await p.fill('#fd-q', 'kitchen pin');
      await p.keyboard.press('Enter');
      await closed(L, p);
    });
    P.ok(await p.evaluate(() => document.activeElement.textContent.trim() === 'Kitchen PIN'), 'Find puts the keyboard on the Kitchen PIN heading');
    let drawn = false;
    await P.step('The kitchen settings come in and the panel draws again', p, async () => { drawn = await redraw(p); });
    await P.check('After the panel draws again, the keyboard is still on Kitchen PIN', async () => drawn && p.evaluate(() => document.activeElement.textContent.trim() === 'Kitchen PIN' && document.activeElement.tabIndex === -1));
    await P.check('The next Tab still goes to the new PIN box', async () => { await p.keyboard.press('Tab'); return p.evaluate(() => document.activeElement.id === 'a-newpin'); });
    await P.step('The head chef opens On this page, then presses Escape; the panel draws again', p, async () => {
      await p.locator('.a-jumpbtn:visible').click();
      await p.keyboard.press('Escape');
      await closed(L, p);
      drawn = await redraw(p);
    });
    await P.check('The keyboard is back on the On this page button after the panel draws again', async () => drawn && p.evaluate(() => document.activeElement.matches('.a-jumpbtn')));
    await P.step('Find, then People; the panel draws again', p, async () => {
      await p.locator('.a-find:visible').click();
      await p.fill('#fd-q', 'people');
      await p.keyboard.press('Enter');
      await closed(L, p);
      drawn = await redraw(p);
    });
    await P.check('The keyboard is still on the People heading after the panel draws again', async () => drawn && p.evaluate(() => document.activeElement.id === 'rtitle' && LK_PREP.state.atab === 'people'));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
