// Proof (15 Dec 2026, "Update old links"; docs/supplier-sales.md): a dish linked before the book kept the card line is
// filled again from its own card on Link from the recipe cards, so a raised card offers Update from then on. The
// change the head chef made to the card is said before Save (165 g becomes 198 g, the same 10 %), with Keep as it is,
// and the save has Undo. The Steak Sandwich card is the book's own, raised here the way the recipe editor saves a
// change; the till names, the sales, the supplier item and the links are made up.
// cd tests && npm run prove -- sales-links-old
const F = require('../supplier-fixtures');
const C = require('../../js/supplier-sales-core.js');
global.window = global.window || {}; require('../../js/data.js');
const D = global.window.LK_DATA, book = id => JSON.parse(JSON.stringify(D.recipes.find(r => r.id === id)));
function fingerprint(x) {
  const s = JSON.stringify(x, (k, v) => k === 'none' ? undefined : v); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
module.exports = {
  title: 'Sales links: bring the old links up to date from the recipe cards',
  asked: 'Update old links: links saved before the book kept the card line are filled again from their cards in one sitting, so a raised card offers Update.',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000), sid = 'northside';
    const base = F.items[0];
    const topside = { ...base, id: 't-topside', name: 'TOPSIDE STEAK', par: '4', aliases: [], source: { ...base.source, row: 7, name: 'TOPSIDE STEAK', par: '4' },
      pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 };
    const line = C.cardLines(book('steak-sandwich')).find(l => l.name === 'Topside steak');
    // 165 g is the card's 150 g plus 10 %, linked before the book kept the card line
    const old = { sid, iid: topside.id, amount: 165, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(topside) };
    const sarnie = 'Steak Sandwich';
    const raised = book('steak-sandwich'); raised.ingredients.find(i => i.name === 'Topside steak').q = '180 g';
    const salesDoc = F.key(['suppliersales', 'weekly']);
    const extra = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3 * 86400000, by: 'bo', report: { start, end, rows: [{ name: sarnie, qty: 40 }, { name: 'Lunch Special', qty: 9 }] }, links: [{ name: sarnie, parts: [old] }] },
      [F.key(['book', 'index'])]: { r: { 'steak-sandwich': 1 } },
      [F.key(['recipes', 'steak-sandwich'])]: { r: raised, v: 1, upd: L.NOW - 2 * 86400000, by: 'bo', src: 'book', base: fingerprint(book('steak-sandwich')), removed: false } });
    const cat = extra[F.key(['suppliers', sid])];
    cat.items = cat.items.filter(i => i.id !== topside.id).concat([topside]);
    const su = n => '[data-su="' + n + '"]';
    const show = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);
    const saved = p => p.evaluate(k => ((window.__fake.dump()[k].links || []).find(l => l.name === 'Steak Sandwich') || { parts: [] }).parts, salesDoc);
    const v = p => p.evaluate(k => window.__fake.dump()[k].v, salesDoc);

    const p = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo opens Sales links: the Steak Sandwich was linked before the book kept the card line, and its card went up to 180 g', p, async () => {
      await L.waitFor(p, () => /Sales links \(\d+\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 10000).catch(() => {});
      await p.click(su('sales-links')).catch(() => {});
      await p.locator(su('portion-open')).waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      await show(p, su('portion-open'));
    });
    await P.check('Above Link from the recipe cards: "1 dish linked before can be brought up to date from its card."', async () =>
      /1 dish linked before can be brought up to date from its card\./.test(await p.locator('.su-cards-line').innerText({ timeout: 2000 }).catch(() => '')));
    await P.step('Bo taps Link from the recipe cards: one question for the dishes linked before', p, async () => {
      await p.click(su('portion-open')).catch(() => {});
      await p.locator('.su-card-again').waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      await show(p, '.su-card-again');
    });
    await P.check('Step 1 asks once: "Linked before: 1 dish with its own card. Fill it again from its card?" with Yes and Not now', async () => {
      const t = await p.locator('.su-card-again').innerText({ timeout: 2000 }).catch(() => '');
      return /Linked before: 1 dish with its own card/.test(t) && /Fill it again from its card\?/.test(t) && await p.locator('.su-card-again ' + su('portion-again')).count() === 2;
    });
    await P.step('Yes, then Next: the topside found by its name is confirmed once, and the change is said before Save', p, async () => {
      await p.click('.su-card-again ' + su('portion-again') + '[data-v="1"]', { timeout: 3000 }).catch(() => {});
      await p.click(su('portion-cards-next'), { timeout: 3000 }).catch(() => {});
      for (let n = 0; n < 4 && await p.locator(su('portion-line-yes')).count(); n++) { await p.click(su('portion-line-yes') + ' >> nth=0').catch(() => {}); await L.settle(p, 300); }
      await p.locator('.su-again-row').waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
      await show(p, '.su-again-row');
    });
    await P.check('Step 2 says "Now 198 g of TOPSIDE STEAK. Was 165 g": the same 10 % on 180 g, no trim asked, Save says "Bring 1 up to date"', async () => {
      const t = await p.locator('.su-again-row').innerText({ timeout: 2000 }).catch(() => '');
      return /Now 198 g of TOPSIDE STEAK\./.test(t) && /Was 165 g of TOPSIDE STEAK\./.test(t) && !await p.locator(su('portion-trim')).count() &&
        (await p.locator(su('portion-save')).innerText({ timeout: 2000 }).catch(() => '')).trim() === 'Bring 1 up to date';
    });
    await P.step('Bo saves', p, async () => {
      await p.click(su('portion-save'), { timeout: 3000 }).catch(() => {});
      await L.waitFor(p, k => window.__fake.dump()[k].v === 2, salesDoc, 8000).catch(() => {});
      await p.locator(su('portion-undo')).waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    });
    await P.check('Saved: 198 g against the 180 g card line, "1 brought up to date", with Undo', async () => {
      const parts = await saved(p);
      return await v(p) === 2 && parts.length === 1 && parts[0].amount === 198 && parts[0].line === line.key && parts[0].lineQ === '180 g' &&
        /1 brought up to date/.test(await p.locator('#su-portion-status').innerText({ timeout: 2000 }).catch(() => '')) && await p.locator(su('portion-undo')).count() === 1;
    });
    await P.step('Back to Sales links: the Steak Sandwich counts the new card', p, async () => {
      await p.click(su('portion-close'), { timeout: 3000 }).catch(() => {});
      await L.settle(p, 800);
      if (!await p.locator(su('portion-open')).count()) await p.click(su('sales-links')).catch(() => {});
      await p.locator(su('sales-all')).click({ timeout: 3000 }).catch(() => {});
      await L.settle(p, 500);
      await show(p, '.su-sales-link-row');
    });
    await P.check('No Card changed warning on the Steak Sandwich, and its next raise can offer Update', async () =>
      await v(p) === 2 && !await p.locator('.su-card-changed').count());
    await P.check('No sideways scroll and no page errors at 390 px', async () => !(await L.overflow(p)) && p.errors.length === 0);
  }
};
