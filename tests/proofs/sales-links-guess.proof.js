// Proof (13 Dec 2026, docs/sales-links-recipe-options/brief.md): the till's own names rarely match a recipe card's
// name ("Add Prawns 1 - (Pasta/Salad Mod)" is the Prawn Topper). Sales links now says which card a dish looks like,
// and Link asks "Is it the recipe card ...?", filling only on Yes. The cards are the book's own; the till names follow
// the head chef's phone; the sales and the supplier item are made up.
// cd tests && npm run prove -- sales-links-guess --old <main before this change>
const F = require('../supplier-fixtures');
module.exports = {
  title: 'Sales links: the likely recipe card for a till name, asked before it fills',
  asked: 'The till names do not match the recipe cards, so Link found almost nothing. Build the suggested card: Link asks "Is it ...? Yes / Choose another".',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000), sid = 'northside';
    const base = F.items[0];
    const prawns = { ...base, id: 't-prawns', name: 'TEST PRAWNS RAW', par: '2', aliases: [], pack: '60 pieces', parUnit: 'pieces', orderUnit: 'bag', factor: 60,
      source: { ...base.source, row: 7, name: 'TEST PRAWNS RAW', par: '2' } };
    const add = 'Add Prawns 1 - (Pasta/Salad Mod)', wings = 'Chicken Wings - Small', parma = 'Chicken Parma (Special)(Mexican)', sauce = '$$ Sauce Dianne';
    const report = { start, end, rows: [{ name: add, qty: 21 }, { name: wings, qty: 53 }, { name: parma, qty: 48 }, { name: sauce, qty: 4 }] };
    const salesDoc = F.key(['suppliersales', 'weekly']);
    const extra = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3600000, by: 'bo', links: [], report } });
    const cat = extra[F.key(['suppliers', sid])];
    cat.items = cat.items.concat([prawns]);
    const su = n => '[data-su="' + n + '"]', part = n => '[data-sf="sales-' + n + '"][data-part="0"]';
    const row = name => p.locator('.su-sales-link-row').filter({ has: p.locator(su('sales-link') + '[data-name="' + name + '"]') });
    const form = () => L.txt(p, 'section[aria-labelledby="su-sales-link-title"]');
    const saved = name => p.evaluate(([k, n]) => ((window.__fake.dump()[k] || {}).links || []).find(l => l.name === n) || null, [salesDoc, name]);
    const show = sel => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);

    const p = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo, the head chef, opens Sales links: four till names, none the same as a recipe card', p, async () => {
      await p.click(su('sales-links'));
      await row(add).waitFor({ state: 'visible', timeout: 6000 });
      await show('.su-sales-link-list');
    });
    await P.check('Each dish says which card it looks like: Prawn Topper, Fried Chicken Wings, Chicken Parmy', async () =>
      /Looks like the Prawn Topper card/.test(await row(add).innerText()) && /Looks like the Fried Chicken Wings card/.test(await row(wings).innerText()) &&
      /Looks like the Chicken Parmy card/.test(await row(parma).innerText()));
    await P.check('No guess where no card fits: $$ Sauce Dianne says nothing about a card', async () => !/card/i.test(await row(sauce).innerText()));

    await P.step('Bo taps Link on Add Prawns 1: it asks before it fills', p, async () => {
      await p.click(su('sales-link') + '[data-name="' + add + '"]');
      await p.locator('.su-card-ask').waitFor({ state: 'visible', timeout: 6000 });
      await show('.su-card-ask');
    });
    await P.check('Link asks "Is it the recipe card Prawn Topper?" and fills nothing yet', async () =>
      /Is it the recipe card Prawn Topper\?/.test(await form()) && !(await p.locator('.su-card-line').count()) && await p.inputValue(part('item')) === '');

    await P.step('Bo taps Yes, fill from it', p, async () => {
      await p.click(su('sales-card-yes'));
      await p.locator('.su-card-line').first().waitFor({ state: 'visible', timeout: 6000 });
      await show('.su-card-line');
    });
    await P.check('The card fills 5 pieces of prawns, TEST PRAWNS RAW, found by its name', async () =>
      /Recipe card: Prawns, 5 pieces/.test(await form()) && await p.inputValue(part('item')) === prawns.id && await p.inputValue(part('amount')) === '5' &&
      /found by its name/.test(await form()));
    await P.step('Bo saves the link', p, async () => {
      await p.click(su('sales-save-link'));
      await L.waitFor(p, () => !document.querySelector('#su-sales-link-title'), null, 6000).catch(() => {});
    });
    await P.check('Saved: 5 prawns a sale, 60 in a bag from the catalogue', async () => {
      const link = await saved(add);
      return !!link && link.parts.length === 1 && link.parts[0].iid === prawns.id && link.parts[0].amount === 5 && link.parts[0].unit === 'pieces' && link.parts[0].perOrder === 60;
    });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
  }
};
