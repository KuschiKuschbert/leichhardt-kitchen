// Proof (13 Dec 2026, docs/sales-links-recipe-options/brief.md, step 2 of the mix): the recipe cards fill the one-dish
// link, with the trim question and the item's whole week. The cards are the book's own; the rest is made up.
// cd tests && npm run prove -- sales-links-cards --old <step 1 commit or main once step 1 merged>
const F = require('../supplier-fixtures');
const C = require('../../js/supplier-sales-core.js');
module.exports = {
  title: 'Sales links filled from the recipe cards',
  asked: 'Link the sales items to the book’s recipe cards, to make Sales links even smarter and easier for the chef. Step 2 of the chosen mix: the recipe cards fill the one-dish link.',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000), sid = 'northside';
    const base = F.items[0];
    const own = (id, name, par, row, extra) => ({ ...base, id, name, par, aliases: [], source: { ...base.source, row, name, par }, ...extra });
    const rump = own('t-rump', 'RUMP STEAK GRAIN FED', '5', 7, { pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 });
    const schnitzel = own('t-schnitzel', 'CHICKEN SCHNITZEL BOUGHT IN', '2', 8, { pack: '30 pieces', parUnit: 'pieces', orderUnit: 'case', factor: 30 });
    const steak = '250g Rump', big = '500g Rump', french = 'Chicken Schnitzel French', drink = 'TEST COLA 375ML';
    const report = { start, end, rows: [{ name: steak, qty: 39 }, { name: big, qty: 12 }, { name: french, qty: 30 }, { name: drink, qty: 41 }] };
    // 500 g Rump was linked before: 550 g of rump as bought a plate
    const links = [{ name: big, parts: [{ sid, iid: rump.id, amount: 0.55, unit: 'kg', perOrder: 1, orderUnit: 'kg', catalogueKey: C.catalogKey(rump) }] }];
    const salesDoc = F.key(['suppliersales', 'weekly']);
    const extra = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3600000, by: 'bo', links, report } });
    const cat = extra[F.key(['suppliers', sid])];
    cat.items = cat.items.concat([rump, schnitzel]);
    const su = n => '[data-su="' + n + '"]', part = n => '[data-sf="sales-' + n + '"][data-part="0"]';
    const form = () => L.txt(p, 'section[aria-labelledby="su-sales-link-title"]');
    const saved = name => p.evaluate(([k, n]) => ((window.__fake.dump()[k] || {}).links || []).find(l => l.name === n) || null, [salesDoc, name]);
    const show = sel => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);
    const closed = () => L.waitFor(p, () => !document.querySelector('#su-sales-link-title'), null, 6000).then(() => true, () => false);

    const p = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo, the head chef, opens Sales links on the Northside order', p, async () => {
      await p.click(su('sales-links'));
      await p.locator(su('sales-link') + '[data-name="' + steak + '"]').waitFor({ state: 'visible', timeout: 6000 });
      await show(su('sales-link') + '[data-name="' + steak + '"]');
    });
    await P.check('A dish still to link says what its recipe card says: 250 g Rump', async () => /Recipe card: 250 g Rump/.test(await L.txt(p, '.su-sales-link-list')));

    await P.step('Bo taps Link on 250g Rump: the card fills the rump and asks about trim', p, async () => {
      await p.click(su('sales-link') + '[data-name="' + steak + '"]');
      await p.locator('.su-card-line').first().waitFor({ state: 'visible', timeout: 6000 }).catch(() => {});
      await show('#su-sales-link-title');
    });
    await P.check('The card fills the supplier item: RUMP STEAK GRAIN FED, the one 500 g Rump was linked to', async () => await p.locator(part('item')).count() > 0 && await p.inputValue(part('item')) === rump.id && /Recipe card: Rump/.test(await form()));
    await P.check('The plate amount is not taken as the bought amount: Save waits for the trim answer', async () => !(await p.locator(part('amount')).count()) && /Answer trim or cooking loss to save/.test(await form()) && await p.locator(su('sales-save-link')).isDisabled());
    await P.check('It says what the card does not count here: salt, the sauce, the chips and salad', async () => /Not counted here: Sea salt flakes \(no supplier item found\); Mushroom sauce and Chips and salad \(house recipes\)/.test(await form()));

    await P.step('Bo taps Add trim and types 10 %', p, async () => {
      await p.click(su('sales-trim-add'));
      await p.locator(part('trim')).waitFor({ state: 'visible', timeout: 4000 });
      await p.fill(part('trim'), '10');
      await L.waitFor(p, () => document.querySelector('[data-sf="sales-amount"][data-part="0"]')?.value === '275', null, 4000).catch(() => {});
      await show('.su-trim');
    });
    await P.check('250 g on the card + 10 % = 275 g as bought, and the rump’s whole week with 500g Rump', async () => {
      const t = await form();
      return /250 g on the card \+ 10 % trim or cooking loss = 275 g as bought for one sale/.test(t) && /With 500g Rump, RUMP STEAK GRAIN FED comes to/.test(t);
    });
    await P.step('Bo taps Save link', p, async () => {
      await p.click(su('sales-save-link'));
      await closed();
      await L.settle(p, 300);
      await show('#su-sales-status');
    });
    await P.check('The link is saved: 275 g of rump a plate, with the usual fields only', async () => {
      const l = await saved(steak);
      return !!l && l.parts.length === 1 && l.parts[0].amount === 275 && l.parts[0].unit === 'g' && Object.keys(l.parts[0]).length === 7;
    });

    await P.step('Bo taps Link on Chicken Schnitzel French: the card says 1 schnitzel, with no unit', p, async () => {
      await p.click(su('sales-link') + '[data-name="' + french + '"]');
      await p.locator('.su-card-line').first().waitFor({ state: 'visible', timeout: 6000 }).catch(() => {});
      await show('#su-sales-link-title');
    });
    await P.check('A bare 1 fills 1 schnitzel and asks only its unit: no trim question for a count', async () => await p.locator(part('amount')).count() > 0 && await p.inputValue(part('amount')) === '1' && !(await p.locator(su('sales-trim-none')).count()) && /Type the unit, like pieces/.test(await form()));
    await P.step('Bo types pieces and taps Save link', p, async () => {
      await p.fill(part('unit'), 'pieces');
      await p.locator(part('unit')).blur();
      await p.click(su('sales-save-link'));
      await closed();
      await L.settle(p, 300);
      await show('#su-sales-status');
    });
    await P.check('Saved: 1 schnitzel a plate, 30 in a case from the catalogue', async () => {
      const l = await saved(french);
      return !!l && l.parts[0].amount === 1 && l.parts[0].unit === 'pieces' && l.parts[0].perOrder === 30;
    });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
