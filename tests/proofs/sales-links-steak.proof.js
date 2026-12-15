// Proof (15 Dec 2026, "Steak sizes from cards"; docs/supplier-sales.md): on Link from the recipe cards the 250 g and
// 500 g Rump cards share a Rump line, but each size is asked on its own, and a pre-cut steak whose name says the
// card's weight links as 1 piece a sale, with the pieces in a carton from the catalogue and no trim. The Rump cards
// are the book's own; the till names, the sales and the supplier items are made up.
// cd tests && npm run prove -- sales-links-steak
const F = require('../supplier-fixtures');
module.exports = {
  title: 'Sales links: steak sizes from the recipe cards',
  asked: 'Steak sizes from cards: the 250 g and 500 g Rump each get their own pre-cut steak, linked as 1 piece a sale.',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000), sid = 'northside';
    const base = F.items[0];
    const cut = (id, name, factor) => ({ ...base, id, name, par: '20', aliases: [], source: { ...base.source, row: 7, name, par: '20' }, pack: factor + ' pieces', parUnit: 'pieces', orderUnit: 'carton', factor });
    const cut250 = cut('t-cut-250', 'RUMP STEAK 250G PORTION', 20), cut500 = cut('t-cut-500', 'RUMP STEAK 500G PORTION', 10);
    const salesDoc = F.key(['suppliersales', 'weekly']);
    const extra = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3 * 86400000, by: 'bo', links: [], report: { start, end, rows: [{ name: '250g Rump', qty: 40 }, { name: '500G Rump', qty: 14 }] } } });
    const cat = extra[F.key(['suppliers', sid])];
    cat.items = cat.items.concat([cut250, cut500]);
    const su = n => '[data-su="' + n + '"]';
    const show = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'start' }); }, sel);
    const parts = (p, n) => p.evaluate(([k, name]) => ((window.__fake.dump()[k].links || []).find(l => l.name === name) || { parts: [] }).parts, [salesDoc, n]);

    const p = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo opens Sales links and taps Link from the recipe cards: 250g Rump and 500G Rump have their cards by name', p, async () => {
      await L.waitFor(p, () => /Sales links \(\d+\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 10000).catch(() => {});
      await p.click(su('sales-links')).catch(() => {});
      await p.click(su('portion-open'), { timeout: 8000 }).catch(() => {});
      await p.locator(su('portion-cards-next') + ':enabled').waitFor({ timeout: 8000 }).catch(() => {});
      await p.click(su('portion-cards-next')).catch(() => {});
      await p.getByText('Step 2 of 2: supplier items and trim', { exact: false }).waitFor({ timeout: 8000 }).catch(() => {});
      await show(p, 'section.su-portion');
    });
    const asks = () => p.locator('section.su-portion-item:has([data-su="portion-line-yes"])').allInnerTexts().catch(() => []);
    await P.check('Each size is its own question: "Rump (120 days grain-fed, QLD), 250 g: Is it RUMP STEAK 250G PORTION?" and the same for 500 g', async () => {
      const t = (await asks()).filter(x => /^Rump /.test(x));
      return t.length === 2 && /, 250 g[\s\S]*Is it RUMP STEAK 250G PORTION\?/.test(t[0]) && /, 500 g[\s\S]*Is it RUMP STEAK 500G PORTION\?/.test(t[1]);
    });
    await P.check('The question says "Pre-cut: 1 piece a sale, no trim."', async () =>
      (await asks()).filter(x => /^Rump /.test(x)).every(x => /Pre-cut: 1 piece a sale, no trim\./.test(x)) && (await asks()).length > 0);
    await P.step('Bo taps Yes on both, then opens the supplier items ready', p, async () => {
      for (let n = 0; n < 4 && await p.locator(su('portion-line-yes')).count(); n++) { await p.click(su('portion-line-yes') + ' >> nth=0').catch(() => {}); await L.settle(p, 300); }
      await p.click('section.su-portion details summary:has-text("supplier items ready")', { timeout: 3000 }).catch(() => {});
      await show(p, 'section.su-portion details');
    });
    await P.check('No trim and no carton count asked; each dish says "1 piece pre-cut" and the week comes out in cartons', async () => {
      const t = await p.locator('section.su-portion').innerText({ timeout: 2000 }).catch(() => '');
      return !await p.locator(su('portion-trim')).count() && !await p.locator('[data-sf="portion-ccount"]').count() &&
        /250g Rump 40 × 1 piece pre-cut, 250 g/.test(t) && /500G Rump 14 × 1 piece pre-cut, 500 g/.test(t) && /This week: 2 cartons as bought/.test(t);
    });
    await P.step('Bo saves', p, async () => {
      await p.click(su('portion-save'), { timeout: 3000 }).catch(() => {});
      await L.waitFor(p, k => window.__fake.dump()[k].v === 2, salesDoc, 8000).catch(() => {});
      await L.settle(p, 500);
    });
    await P.check('Saved: 250g Rump is 1 piece of the 250 g steak (20 a carton), 500G Rump 1 piece of the 500 g steak (10 a carton)', async () => {
      const a = await parts(p, '250g Rump'), c = await parts(p, '500G Rump');
      return a.length === 1 && a[0].iid === cut250.id && a[0].amount === 1 && a[0].unit === 'pieces' && a[0].perOrder === 20 &&
        c.length === 1 && c[0].iid === cut500.id && c[0].amount === 1 && c[0].unit === 'pieces' && c[0].perOrder === 10;
    });
    await p.context().close();
  },
};
