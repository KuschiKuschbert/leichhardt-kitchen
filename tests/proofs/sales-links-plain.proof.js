// Proof (13 Dec 2026, docs/sales-links-recipe-options/brief.md, step 1 of the mix): Sales links in plain words, the
// hidden conversion gone, Leave out several with Undo, and Order from sales answering from the row's own count.
// cd tests && npm run prove -- sales-links-plain
const F = require('../supplier-fixtures');
module.exports = {
  title: 'Sales links in plain words, and Order from sales',
  asked: 'Make the sales links after a sales report upload simpler to read for a chef, with fewer taps, without losing what it does. Start with the fixes first.',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000);
    const steak = 'TEST 250 G STEAK', plate = 'TEST CASE PLATE', drinks = ['TEST DRINK ONE', 'TEST DRINK TWO'];
    const report = { start, end, rows: [{ name: steak, qty: 40 }, { name: plate, qty: 25 }, { name: drinks[0], qty: 30 }, { name: drinks[1], qty: 12 }] };
    const salesDoc = F.key(['suppliersales', 'weekly']);
    const extra = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3600000, by: 'bo', links: [], report },
      [F.key(['supplierSalesWeeks', start])]: { v: 1, at: L.NOW - 3600000, by: 'bo', report, days: [] } });
    // Northside delivers tomorrow (order by 15:00 today; the clock is 14:00) and again in four days
    const tomorrow = (new Date(L.NOW).getDay() + 1) % 7;
    extra[F.key(['config', 'main'])].cutoffs = [{ id: 'northside', name: 'Northside Test Foods', dd: [tomorrow, (tomorrow + 3) % 7], at: 15 * 60, pre: 1, lead: 240 }];
    const su = n => '[data-su="' + n + '"]', part = n => '[data-sf="sales-' + n + '"][data-part="0"]';
    const saved = () => P.L.waitFor(p, k => window.__fake.dump()[k]?.v > 1, salesDoc, 6000).then(() => true, () => false);
    const links = () => p.evaluate(k => (window.__fake.dump()[k] || {}).links || [], salesDoc);
    const show = sel => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);

    const p = await L.open(b, '#/suppliers/northside', { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo, the head chef, opens Sales links on the Northside order after the sales week came in', p, async () => {
      await p.click(su('sales-links'));
      await L.waitFor(p, () => /weeks? of sales saved|No weeks of sales/.test(document.querySelector('.su-sales-links')?.textContent || ''), null, 6000).catch(() => {});
      await show('#su-sales-links');
    });
    await P.check('Sales links counts every dish in words: 4 to link · 0 linked · 0 left out', async () => /^4 to link · 0 linked · 0 left out$/.test((await L.txt(p, '.su-sales-count')).trim()));

    await P.step('Bo taps Link on TEST 250 G STEAK, picks the 1 kg bag, and types 250 g', p, async () => {
      await p.click(su('sales-link') + '[data-name="' + steak + '"]');
      await L.pick(p, part('item'), 't-stock');
      await p.fill(part('amount'), '250');
      await p.fill(part('unit'), 'g');
      await p.locator(part('unit')).dispatchEvent('change');
      await show('.su-sales-sum');
    });
    await P.check('Before Save the form shows the sum: 40 sold x 250 g = 10 kg in the sales week', async () => /40 sold x 250 g = 10 kg in the sales week/.test(await L.txt(p, '.su-sales-sum')));
    await P.check('No box asks how many grams are in a kilo: the book works it out', async () => !(await p.locator(part('per-order')).count()) || !(await p.locator(part('per-order')).isVisible()));
    await P.step('Bo taps Save link', p, async () => {
      await p.click(su('sales-save-link'));
      await saved();
      await L.settle(p, 300);
      await show('#su-sales-status');
    });
    await P.check('The link is saved: 250 g a plate, 1000 g in one kg (the old form refused this Save)', async () => (await links()).some(l => l.name === steak && l.parts[0] && l.parts[0].perOrder === 1000 && l.parts[0].unit === 'g'));

    await P.step('Bo ticks the two drinks: the bar at the bottom says 2 dishes ticked', p, async () => {
      for (const d of drinks) await p.check('[data-sf="sales-tick"][data-name="' + d + '"]');
      await show('[data-sf="sales-tick"][data-name="' + drinks[1] + '"]');
    });
    await P.step('Bo taps Leave out 2: one save, with Undo beside the words', p, async () => {
      await p.click(su('sales-leave'));
      await L.waitFor(p, () => !!document.querySelector('[data-su="sales-undo"]'), null, 6000);
      await show('#su-sales-status');
    });
    await P.check('Both drinks are left out in one save, and the words name them with Undo', async () => {
      const l = await links();
      return drinks.every(d => l.some(x => x.name === d && !x.parts.length)) && /Left out: TEST DRINK ONE and TEST DRINK TWO\./.test(await L.txt(p, '#su-sales-status')) && await p.locator(su('sales-undo')).isVisible();
    });

    await P.step('Back on the order: Bo counts 1.5 (kg) On hand for the 1 kg bag and taps Order from sales', p, async () => {
      await p.click(su('sales-links'));
      await p.fill('[data-sf="stock"][data-i="t-stock"]', '1.5');
      await p.click(su('sales-plan-open') + '[data-i="t-stock"]');
      await p.locator('[data-sf="sales-plan-expected"]').waitFor({ state: 'visible', timeout: 6000 });
      await show('.su-sales-row .su-sales-form');
    });
    await P.check('The days are said in words from the cut-offs, with no date boxes', async () => /To last until the delivery on \w{3} \d{1,2} \w{3}/.test(await L.txt(p, '.su-sales-row .su-sales-form')) && !(await p.locator('[data-sf="sales-plan-until"]').count()));
    await P.check('The row\'s par top-up button goes while the plan is open, so the row has one answer', async () => !(await p.locator('[data-su="apply"][data-i="t-stock"]').count()));
    await P.step('The week has no trading days, so Bo types the need, 5300 g, and taps Nothing coming', p, async () => {
      await p.fill('[data-sf="sales-plan-expected"]', '5300');
      await p.click(su('sales-plan-none') + '[data-i="t-stock"]');
      await L.waitFor(p, () => /Order /.test(document.querySelector('.su-plan-result')?.textContent || ''), null, 4000);
      await show('.su-plan-result');
    });
    await P.check('The answer comes at once: Order 3.8 kg (5.3 kg less the 1.5 kg counted in the row)', async () => {
      const t = await L.txt(p, '.su-plan-result');
      return /Order 3\.8 kg/.test(t) && /1\.5 kg, your count/.test(t) && /nothing, you said/.test(t);
    });
    await P.step('Bo taps Use 3.8 kg in draft', p, async () => {
      await p.click(su('sales-plan-use') + '[data-i="t-stock"]');
      await show('[data-sf="qty"][data-i="t-stock"]');
    });
    await P.check('To order for the bag now says 3.8 kg', async () => /^3\.8(?: kg)?$/.test(await p.inputValue('[data-sf="qty"][data-i="t-stock"]')));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
