// Proof (15 Dec 2026): sales planning in plain words (chef first, docs/chef-first.md). Tomorrow's prep on a supplier
// item said "Weekly average", "Expected demand", "Adjust expected demand, optional", "Section standard", "Calculate
// prep" and "Target 20 pieces, usable 6 pieces"; Sales links said "1 planning week · 0 with trading dates" and
// "Include current weekly totals". Now it says what the team usually sells, the sales need, the prep minimum, Work
// out the prep, and what was needed and what is still usable.
// cd tests && npm run prove -- sales-plan-words
const F = require('../supplier-fixtures');
const C = require('../../js/supplier-sales-core.js');
module.exports = {
  title: 'Sales planning in plain words',
  asked: 'Plain words on the supplier order\'s sales planning: no "Weekly average", "Expected demand", "Calculate prep", "planning weeks" or "section standards".',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const item = F.items.find(i => i.id === 't-case'), sid = 'northside', iid = item.id;
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000), name = 'SAMPLE CUT PLATE';
    const part = { sid, iid, amount: 1, unit: 'pieces', perOrder: 5, orderUnit: 'cases', catalogueKey: C.catalogKey(item) };
    const report = { start, end, rows: [{ name, qty: 25 }] };
    const extra = F.fixture({ [F.key(['suppliersales', 'weekly'])]: { v: 1, at: L.NOW - 60000, by: 'bo', links: [{ name, parts: [part] }], report } });
    extra[F.key(['config', 'main'])].kitSecs = [{ id: 'grill', name: 'Grill' }];
    const tomorrow = (new Date(L.NOW).getDay() + 1) % 7;
    extra[F.key(['config', 'main'])].cutoffs = [{ id: sid, name: 'Northside Test Foods', dd: [tomorrow, (tomorrow + 3) % 7], at: 15 * 60, pre: 1, lead: 240 }];
    const su = n => '[data-su="' + n + '"]', own = n => su('sales-plan-' + n) + '[data-i="' + iid + '"]', field = n => '[data-sf="sales-plan-' + n + '"]';
    const show = sel => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);

    const p = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await p.click(su('sales-links'));
    await p.locator(su('sales-plan-archive')).waitFor({ state: 'visible', timeout: 8000 });
    await show(su('sales-plan-archive'));
    await P.step('Bo, the head chef, opens Sales links: this week\'s sales are not saved with the weeks yet', p);
    await P.check('The button says "Add this week’s sales"', async () => (await p.locator(su('sales-plan-archive')).innerText()).trim() === 'Add this week’s sales');
    await P.check('No "planning week", "trading dates" or "weekly totals"', async () => !/planning week|trading dates|weekly totals/.test(await L.txt(p, '.su-sales-links')));
    await p.click(su('sales-plan-archive'));
    await L.waitFor(p, () => /1 week of sales saved/.test(document.querySelector('.su-sales-links')?.textContent || ''), null, 8000).catch(() => {});
    await p.click(su('sales-links'));

    await p.fill('[data-sf="stock"][data-i="' + iid + '"]', '6 pieces');
    await p.click(own('open'));
    await p.locator(field('expected')).waitFor({ state: 'visible' });
    await p.click(own('prep'));
    await p.locator(field('section')).waitFor({ state: 'attached' });
    await L.pick(p, field('section'), 'grill');
    await p.getByText('Check the kitchen minimum for this item.', { exact: false }).waitFor();
    await p.fill(field('expected'), '18'); await p.fill(field('ready'), '6'); await p.fill(field('minimum'), '20');
    await p.evaluate(() => { const e = document.querySelector('#su-plan-title'); window.scrollBy(0, e.getBoundingClientRect().top - 140); }); await L.settle(p, 200);
    await P.step('Tomorrow’s prep for the plate: 18 expected, 6 still usable, a minimum of 20', p);
    await P.check('It says "You usually sell about 25 pieces a week, going by last week."', async () => /You usually sell about 25 pieces a week, going by last week\./.test(await L.txt(p, '.su-sales-row .su-sales-form')));
    await P.check('The button says "Work out the prep"', async () => (await p.locator(own('calculate')).innerText()).trim() === 'Work out the prep');
    await P.check('No "Weekly average", "Expected demand", "Calculate" or "standard"', async () => !/Weekly average|[Ee]xpected demand|Calculate|standard/.test(await L.txt(p, '.su-sales-row .su-sales-form')));
    await p.click(own('calculate'));
    await L.waitFor(p, () => /Get ready/.test(document.querySelector('.su-plan-result')?.textContent || ''), null, 6000).catch(() => {});
    await show('.su-plan-result');
    await P.step('Work out the prep', p);
    await P.check('The answer says "Get ready 14 pieces" and "Needed: 20 pieces (the prep minimum). Still usable: 6 pieces."', async () => { const t = await L.txt(p, '.su-plan-result'); return /Get ready 14 pieces/.test(t) && /Needed: 20 pieces \(the prep minimum\)\. Still usable: 6 pieces\./.test(t); });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
