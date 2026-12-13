// Proof (14 Dec 2026, docs/sales-links-recipe-options/brief.md, "Step 4: link from the recipe cards"): many dishes linked
// at once from their recipe cards. Step 1 asks which card, one Yes for each dish or group of till names that differ only
// in brackets (version 1, the head chef's choice); step 2 asks once for each supplier item, then one Save. The cards are
// the book's own; the till names, the sales, the supplier items, the order and the links are made up.
// cd tests && npm run prove -- sales-links-many --old <main before this change>
const F = require('../supplier-fixtures');
const C = require('../../js/supplier-sales-core.js');
module.exports = {
  title: 'Link from the recipe cards: one Yes for each dish, each supplier item asked once, one Save',
  asked: 'Step 4: say yes to many dishes at once from their recipe cards. Version 1 (one Yes for each dish or group), and rename the Import portion map button.',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000), sid = 'northside';
    const base = F.items[0];
    const own = (id, name, par, row, extra) => ({ ...base, id, name, par, aliases: [], source: { ...base.source, row, name, par }, ...extra });
    const rump = own('t-rump', 'RUMP STEAK GRAIN FED', '5', 7, { pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 });
    const topside = own('t-topside', 'TEST TOPSIDE STEAK', '3', 8, { pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 });
    const roll = own('t-roll', 'TEST TURKISH ROLL', '2', 9, { pack: 'carton', parUnit: '', orderUnit: 'carton', factor: 0 });
    const schnitzel = own('t-schnitzel', 'TEST CHICKEN SCHNITZEL', '2', 10, { pack: '30 pieces', parUnit: 'pieces', orderUnit: 'case', factor: 30 });
    const rows = [['Chicken Wings - Small', 53], ['TEST COLA', 44], ['250g Rump', 40], ['500g Rump', 14], ['Steak Sandwich (Lunch)', 9], ['Steak Sandwich (Dinner)', 6],
      ['Chicken Schnitzel French (Kids)', 7], ['TEST SPECIAL', 2]].map(([name, qty]) => ({ name, qty }));
    // 500g Rump is linked already: 0.55 kg as bought against its 500 g card, 10 % trim
    const bigLink = { name: '500g Rump', parts: [{ sid, iid: rump.id, amount: 0.55, unit: 'kg', perOrder: 1, orderUnit: 'kg', catalogueKey: C.catalogKey(rump) }] };
    const salesDoc = F.key(['suppliersales', 'weekly']);
    const extra = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3600000, by: 'bo', links: [bigLink], report: { start, end, rows } } });
    const cat = extra[F.key(['suppliers', sid])];
    cat.items = cat.items.concat([rump, topside, roll, schnitzel]);
    // 3 kg of the rump ordered from Northside two days ago, inside the sales week
    extra[F.key(['suppliers', sid, 'orders', 'previous'])].lines.push({ itemId: rump.id, name: rump.name, pack: rump.pack, qty: '3 kg', amount: 3, unit: 'kg', par: '5', parUnit: 'kg', source: rump.source, suggestion: '', stock: '' });
    const su = n => '[data-su="' + n + '"]', sf = n => '[data-sf="' + n + '"]';
    const page = () => L.txt(p, 'section.su-portion');
    const links = () => p.evaluate(k => ((window.__fake.dump()[k] || {}).links || []), salesDoc);
    const show = sel => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);
    const top = () => p.evaluate(() => window.scrollTo(0, 0));

    const p = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo, the head chef, opens Sales links', p, async () => {
      await p.click(su('sales-links'));
      await p.locator(su('portion-open')).waitFor({ state: 'visible', timeout: 6000 });
      await show(su('portion-open'));
    });
    await P.check('The button is called Link from the recipe cards, with one line: 4 dishes look like a card and 1 matches by name', async () =>
      (await p.locator(su('portion-open')).innerText()).trim() === 'Link from the recipe cards' &&
      /^4 dishes look like a recipe card and 1 matches one by name\. Link them in one go\.$/.test(await L.txt(p, '.su-cards-line') || ''));

    await P.step('Bo taps Link from the recipe cards: step 1 asks which card', p, async () => {
      await p.click(su('portion-open'));
      await p.locator(su('portion-cards-next')).waitFor({ state: 'visible', timeout: 6000 });
      await show('.su-card-ask');
    });
    await P.check('Most sold first, and the two Steak Sandwich till names are one question: Yes, all 2', async () => {
      const asks = await p.$$eval('.su-card-ask h3', hs => hs.map(h => h.textContent));
      return asks.join(' | ') === 'Chicken Wings - Small | Steak Sandwich, 2 till names | Chicken Schnitzel French (Kids)' &&
        /3 of 3 to check · 1 matches a card by name · 2 stay in To link · 1 linked already/.test(await page()) && (await p.locator(su('portion-card-yes')).nth(1).innerText()) === 'Yes, all 2';
    });

    await P.step('Bo: the wings are not that card (Choose another, None of them), then Yes and Yes, all 2', p, async () => {
      await p.click(su('portion-card-other') + '[data-k^="g|chicken wings - small"]');
      await p.locator(sf('portion-card')).waitFor({ state: 'attached', timeout: 6000 });
      await L.pick(p, sf('portion-card'), '-');
      await L.waitFor(p, () => /Not a card: it stays in To link\./.test(document.querySelector('section.su-portion').textContent), null, 6000);
      await p.click(su('portion-card-yes'));
      await p.click(su('portion-card-yes'));
      await L.waitFor(p, () => !document.querySelector('.su-card-ask'), null, 6000);
      await show('.su-portion .su-sales-link-row');
    });
    await P.check('All 3 checked, each folded to one line with its card; nothing is saved yet', async () =>
      /All 3 checked/.test(await page()) && /Yes: the Steak Sandwich card\./.test(await page()) && (await links()).length === 1);

    await P.step('Bo taps Next: step 2 asks once for each supplier item', p, async () => {
      await p.click(su('portion-cards-next'));
      await p.getByText('Step 2 of 2: supplier items and trim', { exact: false }).waitFor({ timeout: 6000 });
      await show(su('portion-line-yes'));
    });
    await P.check('4 to answer: each ingredient found by name asked once, and the rump’s trim with 10 %, same as 500g Rump', async () =>
      /4 to answer/.test(await page()) && /Is it TEST TOPSIDE STEAK\?/.test(await page()) && /On the card for Steak Sandwich \(Lunch\), Steak Sandwich \(Dinner\)/.test(await page()) &&
      (await p.locator(su('portion-trim') + '[data-v="10"]').innerText()) === '10 %, same as 500g Rump');

    await P.step('Bo answers: three Yes, 10 % on the rump, No trim on the topside, 24 rolls to the carton, 1 schnitzel for the Kids serve', p, async () => {
      for (let n = 0; n < 3; n++) await p.click(su('portion-line-yes') + ' >> nth=0');
      await L.waitFor(p, () => !document.querySelector('[data-su="portion-line-yes"]'), null, 6000);
      await p.click(su('portion-trim') + '[data-v="10"]');
      await p.click(su('portion-trim') + '[data-k="northside:t-topside"][data-v="0"]');
      await p.fill(sf('portion-ccount'), '24');
      await p.keyboard.press('Tab');
      await L.waitFor(p, () => !!document.querySelector('[data-sf="portion-typed"]'), null, 6000);
      await p.fill(sf('portion-typed'), '1');
      await p.keyboard.press('Tab');
      await L.waitFor(p, () => /Nothing to answer/.test(document.querySelector('section.su-portion').textContent), null, 6000);
      await show('.su-portion .su-warn');
    });
    await P.check('The rump’s week from the cards, 11 kg, is 3.7 times the 3 kg ordered in the same days: said, with Keep in To link', async () =>
      /This week: 11 kg as bought, from the cards\. Ordered in the same days: 3 kg\./.test(await page()) && /That is 3\.7 times as much/.test(await page()) && await p.locator(su('portion-hold')).count() === 1);
    await P.check('Save says what it saves: Save 4 links', async () => (await p.locator(su('portion-save')).innerText()) === 'Save 4 links');

    await P.step('Bo taps Save 4 links', p, async () => {
      await p.click(su('portion-save'));
      await p.locator('#su-portion-status[role="status"]').waitFor({ timeout: 6000 });
      await top();
    });
    await P.check('One save: 250g Rump 275 g, both Steak Sandwiches 150 g topside and 1 roll, the Kids schnitzel 1 piece; 3 stay in To link', async () => {
      const all = await links(), parts = n => JSON.stringify(((all.find(l => l.name === n) || {}).parts || []).map(x => [x.iid, x.amount, x.unit]).sort());
      return /4 linked, 3 stay in To link\./.test(await L.txt(p, '#su-portion-status') || '') && parts('250g Rump') === '[["t-rump",275,"g"]]' &&
        parts('Steak Sandwich (Lunch)') === '[["t-roll",1,"pieces"],["t-topside",150,"g"]]' && parts('Steak Sandwich (Dinner)') === parts('Steak Sandwich (Lunch)') &&
        parts('Chicken Schnitzel French (Kids)') === '[["t-schnitzel",1,"pieces"]]' && !all.some(l => l.name === 'Chicken Wings - Small') && all.length === 5;
    });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
  }
};
