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
    const t = await L.open(b, '#/transfers', { who: 'sam', width: 390, height: 844, wait: 1500 });
    const log = () => t.evaluate(() => document.querySelector('.tr-sheet form [type="submit"]').click());
    const listed = () => t.evaluate(() => [...document.querySelectorAll('.just-r .just-l')].map(l => l.querySelector('.just-n').textContent.trim() + (l.querySelector('[data-p="just-undo"]') ? ' [Undo]' : '')).join(' | '));
    const times = text => t.evaluate(x => Object.entries(window.__fake.dump()).filter(([k, v]) => /\/transfers\//.test(k) && v.text === x && !v.deleted).length, text);
    await P.step('Transfers: a pick-up of Cream and Flour, and the stand-in refuses Flour', t, async () => {
      await L.xLog(t);
      await t.fill('#tr-venue', 'Riviera'); await t.fill('#tr-person', 'Tom'); await t.fill('#tr-text', 'Cream'); await t.fill('#tr-amt', '2');
      await t.evaluate(() => document.querySelector('.tr-sheet [data-p="tr-bk-add"]').click()); await L.settle(t, 200);
      await t.fill('#tr-text', 'Flour'); await t.fill('#tr-amt', '5');
      await t.evaluate(() => { let n = 0; window.__fake.deny = { test: k => /\/transfers\//.test(k) && ++n === 2 }; });
      await log(); await L.waitFor(t, () => /Not saved/.test((document.querySelector('.p-toast-bad') || {}).textContent || ''), null, 5000); await L.settle(t, 300);
    });
    await P.check('Cream was saved: it stays listed with its Undo', async () => await times('Cream') === 1 && /^Cream .*\[Undo\]$/.test(await listed()));
    await P.check('Only Flour is back in the form', async () => await t.inputValue('#tr-text') === 'Flour' && !(await t.$('.tr-basket')));
    await P.step('The save works again: Sam logs Flour', t, async () => { await t.evaluate(() => { window.__fake.deny = null; }); await log(); await L.settle(t, 500); });
    await P.check('Cream and Flour are each logged once', async () => await times('Cream') === 1 && await times('Flour') === 1);
    await t.context().close();
  }
};
