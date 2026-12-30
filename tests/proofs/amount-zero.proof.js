// An amount too small to show is refused and stays in the box (31 Dec 2026).
// cd tests && npm run prove -- amount-zero
const today = L => L.ymd(new Date(L.NOW));
module.exports = {
  title: 'Too small an amount stays in the box',
  asked: 'An amount that rounds to 0 is refused before sending, the number stays in the form, and plain words say the smallest amount.',
  async run(P) {
    const { L, b } = P;
    const extra = {};
    const key = ['kitchens', L.PIN, 'waste', today(L), 'lines', 'a1'].join('/');
    extra[key] = { text: 'Chips', amount: 2, unit: 'kg', reason: 'excess', action: '', station: 'Fryer', addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 1800000, deleted: false };
    const p = await L.open(b, '#/waste', { who: 'ann', extra, wait: 1600 });
    const line = async () => (await p.evaluate(() => window.__fake.dump()))[key];
    const said = () => p.evaluate(() => /smallest amount is 0\.01/.test((document.querySelector('.p-toast') || {}).textContent || ''));
    await P.step('Ann opens Change amount on Chips, 2 kg, and types 0.0004', p, async () => {
      await p.click('.nb-row[data-ln$="/a1"] .nb-more'); await L.settle(p, 200);
      await p.click('#lm-sheet [data-lm="qty"]'); await L.settle(p, 150);
      await p.fill('#lm-v', '0.0004');
    });
    await P.step('Ann taps Save amount', p, async () => { await p.press('#lm-v', 'Enter'); await L.settle(p, 500); });
    await P.check('The line is still 2 kg: nothing was sent', async () => (await line()).amount === 2);
    await P.check('0.0004 is still in the box', async () => !!(await p.$('#lm-v')) && await p.inputValue('#lm-v') === '0.0004');
    await P.check('The words name the smallest amount, 0.01', said);
    await P.check('The words can be seen, on top of the sheet', () => p.evaluate(() => { const t = document.querySelector('.p-toast'); if (!t) return false; const r = t.getBoundingClientRect(); return t.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }));
    await p.context().close();
    const q = await L.open(b, '#/waste', { who: 'ann', extra, wait: 1600 });
    const logged = async () => Object.keys(await q.evaluate(() => window.__fake.dump())).filter(k => k.indexOf(['kitchens', L.PIN, 'waste', today(L), 'lines', ''].join('/')) === 0).length;
    let before;
    await P.step('Ann logs new waste, Bread, 0.0004', q, async () => {
      await L.wLog(q); before = await logged();
      await q.fill('#w-text', 'Bread'); await q.fill('#w-amt', '0.0004'); await q.click('[data-p="wreason"][data-v="expired"]');
      await q.press('#w-amt', 'Enter'); await L.settle(q, 500);
    });
    await P.check('Nothing is logged and 0.0004 stays in the box', async () => await logged() === before && await q.inputValue('#w-amt') === '0.0004');
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(q)) && q.errors.length === 0);
    await q.context().close();
  }
};
