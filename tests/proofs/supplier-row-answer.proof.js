// Proof (17 Dec 2026, docs/supplier-sales-order-options/brief.md, step 1): order a whole supplier from sales. Each
// counted linked row answers by itself, Coming is asked once for the supplier, and Sales plan keeps the plan.
// cd tests && npm run prove -- supplier-row-answer
const F = require('../supplier-fixtures');
const C = require('../../js/supplier-sales-core.js');
module.exports = {
  title: 'Order a whole supplier from sales: the answer in each row',
  asked: 'Order a whole supplier from sales, not one item at a time. The owner took the council’s recommendation: step 1 now, the answer in each linked row, with Coming asked once for the supplier.',
  async run(P) {
    const { L, b } = P;
    const sid = 'northside', bag = 't-stock', item = 't-case';
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000);
    const cut = 'SAMPLE CUT PLATE', steak = 'SAMPLE STEAK PLATE';
    const caseItem = F.items.find(i => i.id === item), bagItem = F.items.find(i => i.id === bag);
    const part = { sid, iid: item, amount: 1, unit: 'pieces', perOrder: 5, orderUnit: 'cases', catalogueKey: C.catalogKey(caseItem) };
    const grams = { sid, iid: bag, amount: 250, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(bagItem) };
    const report = { start, end, rows: [{ name: cut, qty: 25 }, { name: steak, qty: 14 }] };
    const days = [];
    for (let k = 0; k < 7; k++) { const date = day(L.NOW - (7 - k) * 86400000); days.push({ date, name: cut, qty: k < 4 ? 4 : 3 }, { date, name: steak, qty: 2 }); }
    const extra = F.fixture({ [F.key(['suppliersales', 'weekly'])]: { v: 1, at: L.NOW - 60000, by: 'bo', links: [{ name: cut, parts: [part] }, { name: steak, parts: [grams] }], report },
      [F.key(['supplierSalesWeeks', start])]: { v: 1, at: L.NOW - 60000, by: 'bo', report, days } });
    // Northside delivers tomorrow (order by 15:00 today; the clock is 14:00) and again three days later
    const tomorrow = (new Date(L.NOW).getDay() + 1) % 7;
    extra[F.key(['config', 'main'])].cutoffs = [{ id: 'northside', name: 'Northside Test Foods', dd: [tomorrow, (tomorrow + 3) % 7], at: 15 * 60, pre: 1, lead: 240 }];
    const su = (n, id) => '[data-su="' + n + '"]' + (id ? '[data-i="' + id + '"]' : '');
    const row = id => '.su-row[data-item="' + id + '"]';
    const words = id => p.locator(row(id) + ' .su-sales-row').innerText({ timeout: 3000 }).then(t => t.replace(/\s+/g, ' ').trim());
    const show = sel => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); }, sel);

    const p = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo opens the Northside order. The two linked items have only a quiet Sales plan; nothing has been read yet', p, async () => { await show(row(bag)); });
    await P.check('Before counting, a linked row shows only Sales plan, and no sales weeks are read', async () =>
      (await words(bag)) === 'Sales plan' && !(await p.evaluate(() => window.__fake.bill.some(e => e.path.includes('supplierSalesWeeks')))));

    await P.step('Bo counts On hand: 1.5 (kg) for the bag and 6 pieces for the case', p, async () => {
      await p.fill('[data-sf="stock"][data-i="' + bag + '"]', '1.5');
      await p.fill('[data-sf="stock"][data-i="' + item + '"]', '6 pieces');
      await p.locator(su('sales-plan-ask-none', bag)).waitFor({ state: 'visible', timeout: 4000 });
      await show(row(bag));
    });
    await P.check('Coming is asked once, in the first linked row, for Northside, with nothing pressed', async () =>
      /Anything else coming before \w{3} \d{1,2} \w{3}\? Asked once for Northside Test Foods\./.test(await words(bag)) && await p.locator(su('sales-plan-ask-none')).count() === 1);
    await P.check('No amount and no Use until Coming is answered; the case says where to answer', async () =>
      !(await p.locator(su('sales-plan-use')).count()) && /Answer Coming at TEST STOCK 1KG BAG first\./.test(await words(item)));

    await P.step('Bo taps Nothing coming once. Every counted row answers', p, async () => {
      await p.click(su('sales-plan-ask-none', bag));
      await p.locator(su('sales-plan-use', item)).waitFor({ state: 'visible', timeout: 4000 });
      await show(row(bag));
    });
    await P.check('The bag: From sales 0.5 kg · Use, Need 2 kg, have 1.5 kg', async () => /From sales 0\.5 kg · Use Need 2 kg, have 1\.5 kg\./.test(await words(bag)));
    await P.check('The case: From sales 2 cases · Use, Need 16 pieces, have 6 pieces', async () => /From sales 2 cases · Use Need 16 pieces, have 6 pieces\./.test(await words(item)));
    await P.check('The par top-up gives way on the linked bag, so the row has one answer', async () => !(await p.locator(su('apply', bag)).count()));

    await P.step('Bo taps From sales 2 cases · Use on the case', p, async () => {
      await p.click(su('sales-plan-use', item));
      await L.waitFor(p, sel => /^2(?: cases?)?$/.test(document.querySelector(sel)?.value || ''), '[data-sf="qty"][data-i="' + item + '"]', 4000);
      await show(row(item));
    });
    await P.check('To order for the case says 2 cases, and the row says it is in the draft from sales', async () =>
      /^2(?: cases?)?$/.test(await p.inputValue('[data-sf="qty"][data-i="' + item + '"]')) && /In draft from sales: 2 cases\./.test(await words(item)));

    await P.step('Some is coming for the bag: Bo taps Change, For some items, and types 1 (kg) in its Coming box', p, async () => {
      await p.click(su('sales-plan-ask-change', bag));
      await p.click(su('sales-plan-ask-some', bag));
      await p.type('[data-sf="sales-plan-rowcoming"][data-i="' + bag + '"]', '1');
      await L.waitFor(p, sel => /Enough on hand/.test(document.querySelector(sel)?.textContent || ''), row(bag) + ' .su-quick-answer', 4000);
      await show(row(bag));
    });
    await P.check('The bag says Enough on hand: need 2 kg, have 1.5 kg, 1 kg coming', async () => /Enough on hand: need 2 kg, have 1\.5 kg, 1 kg coming\./.test(await words(bag)));

    await P.step('Sales plan on the bag still opens the plan, with the days, the need and Tomorrow’s prep', p, async () => {
      await p.click(su('sales-plan-open', bag));
      await p.locator(su('sales-plan-prep', bag)).waitFor({ state: 'visible', timeout: 4000 });
      await show(row(bag));
    });
    await P.check('The plan opens with Supplier order and Tomorrow’s prep', async () => await p.locator(su('sales-plan-prep', bag)).isVisible() && await p.locator(su('sales-plan-order', bag)).isVisible());

    await P.step('On the kitchen tablet (768 px) the answer sits beside On hand', p, async () => {
      await p.click(su('sales-plan-open', bag));
      await p.setViewportSize({ width: 768, height: 1024 });
      await L.settle(p, 300);
      await show(row(bag));
    });
    await P.check('No sideways scroll at 390 and 768 px, and no page errors', async () => {
      const wide = await L.overflow(p);
      await p.setViewportSize({ width: 390, height: 844 }); await L.settle(p, 200);
      return !wide && !(await L.overflow(p)) && p.errors.length === 0;
    });
    await p.context().close();
  }
};
