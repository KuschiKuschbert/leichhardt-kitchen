// #1211 (23 Dec 2026): a Prep line the server refused is no longer listed under Added just now.
// cd tests && npm run prove -- refused-add
module.exports = {
  title: 'A refused Prep line is not shown as added',
  asked: 'Remove only the refused line\'s receipt and Undo, keep the text for a retry and the earlier receipts, and leave a line waiting for signal alone.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/prep', { who: 'sam', width: 390, height: 844, wait: 1500 });
    const receipt = () => p.evaluate(() => [...document.querySelectorAll('.p-sheet .just-r .just-l')].map(l => l.querySelector('.just-n').textContent.trim() + (l.querySelector('[data-p="just-undo"]') ? ' [Undo]' : '')).join(' | '));
    const saved = text => p.evaluate(t => Object.entries(window.__fake.dump()).filter(([k, v]) => /\/items\//.test(k) && v.text === t && !v.deleted).length, text);
    const add = async (text) => { await p.fill('#p-section', 'Sauce'); await p.fill('#p-text', text); await p.press('#p-text', 'Enter'); await L.settle(p, 300); };
    const bad = () => L.waitFor(p, () => /Not saved/.test((document.querySelector('.p-toast-bad') || {}).textContent || ''), null, 5000);
    await P.step('Sam adds Slice tomatoes: saved', p, async () => { await L.pLog(p); await add('Slice tomatoes'); });
    await P.step('The stand-in refuses Pick mint', p, async () => {
      await p.evaluate(() => { window.__fake.deny = /\/items\//; });
      await add('Pick mint'); await bad(); await L.settle(p, 300);
    });
    await P.check('Pick mint is not on the server', async () => await saved('Pick mint') === 0);
    await P.step('Sam taps OK', p, async () => { await p.click('.p-toast-bad .p-toast-btn'); await L.settle(p, 300); });
    await P.check('Added just now lists only Slice tomatoes, with its Undo', async () => await receipt() === 'Slice tomatoes to Sauce [Undo]');
    await P.check('Pick mint is still in the box', async () => await p.inputValue('#p-text') === 'Pick mint');
    await P.step('The save works again: Sam taps Enter once more', p, async () => {
      await p.evaluate(() => { window.__fake.deny = null; });
      await p.press('#p-text', 'Enter'); await L.settle(p, 500);
    });
    await P.check('The retry adds one line, and both lines are listed once with Undo', async () => await saved('Pick mint') === 1 && await receipt() === 'Slice tomatoes to Sauce [Undo] | Pick mint to Sauce [Undo]');
    await P.step('No signal: Reduce stock waits, and stays listed', p, async () => {
      await p.evaluate(() => { window.__fake.mode = 'hold'; });
      await add('Reduce stock'); await p.clock.runFor(4000); await L.settle(p, 300);
    });
    await P.check('A line waiting for signal keeps its receipt and Undo, with no Not saved', async () => /Reduce stock to Sauce \[Undo\]$/.test(await receipt()) && !(await p.$('.p-toast-bad')));
    await P.step('Sam starts the next line, then the server refuses Reduce stock', p, async () => {
      await p.fill('#p-text', 'Peel garlic');
      await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.failHeld('permission-denied'); });
      await bad(); await L.settle(p, 300);
    });
    await P.check('The slip names Reduce stock, and Peel garlic is left in the box', async () => /Not saved: Reduce stock/.test(await L.txt(p, '.p-toast-bad') || '') && await p.inputValue('#p-text') === 'Peel garlic');
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
