// Proof (15 Dec 2026, open item 21, step 1 of 2; docs/supplier-sales.md, "The card line on a link"): every phone reads
// and keeps which card line a linked supplier item is for, before any phone saves it. A link with the detail opens,
// Change keeps it with the card's amount now, and a copy to another till name drops it. Nothing new shows on screen:
// the pictures show where it would. The Steak Sandwich card is the book's own, changed here the way the recipe editor
// saves a change; the till names, the sales, the supplier item and the link are made up.
// cd tests && npm run prove -- sales-links-card-line
const F = require('../supplier-fixtures');
const C = require('../../js/supplier-sales-core.js');
global.window = global.window || {}; require('../../js/data.js');
const D = global.window.LK_DATA, book = id => JSON.parse(JSON.stringify(D.recipes.find(r => r.id === id)));
// js/overlay.js fingerprint(): how the editor marks the js/data.js copy a change was made on
function fingerprint(x) {
  const s = JSON.stringify(x, (k, v) => k === 'none' ? undefined : v); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
module.exports = {
  title: 'Sales links keeps which card line each item was linked for (step 1 of Update)',
  asked: 'Start the Update step for sales links: first every phone reads and keeps the card line on a link, then the book saves it and Update comes back.',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000), sid = 'northside';
    const base = F.items[0];
    const topside = { ...base, id: 't-topside', name: 'TOPSIDE STEAK', par: '4', aliases: [], source: { ...base.source, row: 7, name: 'TOPSIDE STEAK', par: '4' },
      pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 };
    const line = C.cardLines(book('steak-sandwich')).find(l => l.name === 'Topside steak');
    // linked from the card for its Topside steak line: 165 g is the card's 150 g plus 10 %
    const part = { sid, iid: topside.id, amount: 165, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(topside), line: line.key, lineQ: '150 g' };
    const rows = [{ name: 'Steak Sandwich', qty: 40 }, { name: 'Steak Sandwich (Takeaway)', qty: 6 }];
    const raised = book('steak-sandwich'); raised.ingredients.find(i => i.name === 'Topside steak').q = '180 g';
    const salesDoc = F.key(['suppliersales', 'weekly']);
    const extra = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3 * 86400000, by: 'bo', links: [{ name: 'Steak Sandwich', parts: [part] }], report: { start, end, rows } },
      [F.key(['book', 'index'])]: { r: { 'steak-sandwich': 1 } },
      [F.key(['recipes', 'steak-sandwich'])]: { r: raised, v: 1, upd: L.NOW - 2 * 86400000, by: 'bo', src: 'book', base: fingerprint(book('steak-sandwich')), removed: false } });
    extra[F.key(['suppliers', sid])].items.push(topside);
    const su = n => '[data-su="' + n + '"]';
    const row = p => p.locator('.su-sales-link-row', { has: p.locator('b', { hasText: /^Steak Sandwich$/ }) });
    const links = p => p.evaluate(k => window.__fake.dump()[k].links, salesDoc);
    const show = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);

    const p = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo opens Sales links: the Steak Sandwich link carries its card line from the recipe card', p, async () => {
      await L.waitFor(p, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 10000).catch(() => {});
      await p.click(su('sales-links')).catch(() => {});
      await row(p).waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      await show(p, '.su-sales-link-row');
    });
    await P.check('A saved link with the card line opens, and says the card went up as for any link', async () =>
      /Topside steak is now 180 g, was 150 g\. Check this link with Change\./.test(await row(p).innerText().catch(() => '')));

    await P.step('Bo taps Change, types 198 g and saves', p, async () => {
      await row(p).locator(su('sales-link')).click();
      await p.locator('[data-sf="sales-amount"][data-part="0"]').fill('198');
      await p.click(su('sales-save-link'));
      await L.waitFor(p, () => !!document.querySelector('[data-su="sales-alike"]'), null, 8000).catch(() => {});
      await show(p, '[data-su="sales-alike"]');
    });
    await P.check('The saved item keeps its card line, with the card amount now (180 g), for the Update to come', async () => {
      const x = ((await links(p)).find(l => l.name === 'Steak Sandwich') || { parts: [] }).parts[0] || {};
      return x.amount === 198 && x.line === line.key && x.lineQ === '180 g';
    });

    await P.step('Bo links the Takeaway the same way', p, async () => {
      await p.click(su('sales-alike'));
      await L.waitFor(p, k => (window.__fake.dump()[k].links || []).some(l => /Takeaway/.test(l.name)), salesDoc, 8000).catch(() => {});
    });
    await P.check('The Takeaway copy has no card line: another till name has its own card', async () => {
      const x = ((await links(p)).find(l => /Takeaway/.test(l.name)) || { parts: [] }).parts[0];
      return !!x && x.amount === 198 && !('line' in x) && !('lineQ' in x);
    });
    await P.check('No sideways scroll and no page errors at 390 px', async () => !(await L.overflow(p)) && p.errors.length === 0);
  }
};
