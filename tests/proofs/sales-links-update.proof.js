// Proof (15 Dec 2026, open item 21, step 2; docs/supplier-sales.md, "The card line on a link"): a raised recipe card
// line offers Update to 198 g on a link that kept its card line: one tap keeps the same trim on the new amount, with
// Undo. A link from before has no card line: Change, Fill again from the recipe card, trim once, Save, and it keeps
// its line from then on. The Steak Sandwich card is the book's own, changed here the way the recipe editor saves a
// change; the till names, the sales, the supplier item and the links are made up.
// cd tests && npm run prove -- sales-links-update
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
  title: 'Sales links: Update to the new card in one tap, and Fill again from the recipe card',
  asked: 'Start step 2: links made from the recipe card keep their card line, Update to 198 g comes back for them, and Change can fill an older link again from the card.',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000), sid = 'northside';
    const base = F.items[0];
    const topside = { ...base, id: 't-topside', name: 'TOPSIDE STEAK', par: '4', aliases: [], source: { ...base.source, row: 7, name: 'TOPSIDE STEAK', par: '4' },
      pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 };
    const line = C.cardLines(book('steak-sandwich')).find(l => l.name === 'Topside steak');
    // 165 g is the card's 150 g plus 10 %: linked from the card with its line, or before step 2 with none
    const part = more => ({ sid, iid: topside.id, amount: 165, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(topside), ...more });
    const sarnie = 'Steak Sandwich';
    const rows = [{ name: sarnie, qty: 40 }, { name: 'Lunch Special', qty: 9 }];
    const raised = book('steak-sandwich'); raised.ingredients.find(i => i.name === 'Topside steak').q = '180 g';
    const salesDoc = F.key(['suppliersales', 'weekly']);
    const seed = links => {
      const extra = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3 * 86400000, by: 'bo', report: { start, end, rows }, links },
        [F.key(['book', 'index'])]: { r: { 'steak-sandwich': 1 } },
        [F.key(['recipes', 'steak-sandwich'])]: { r: raised, v: 1, upd: L.NOW - 2 * 86400000, by: 'bo', src: 'book', base: fingerprint(book('steak-sandwich')), removed: false } });
      const cat = extra[F.key(['suppliers', sid])];
      cat.items = cat.items.filter(i => i.id !== topside.id).concat([topside]);
      return extra;
    };
    const open = async links => {
      const q = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra: seed(links), width: 390, height: 844, wait: 1200 });
      await q.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
      return q;
    };
    const su = n => '[data-su="' + n + '"]';
    const row = (p, name) => p.locator('.su-sales-link-row', { has: p.locator('b', { hasText: new RegExp('^' + name.replace(/[()]/g, '\\$&') + '$') }) });
    const saved = (p, name) => p.evaluate(([k, n]) => ((window.__fake.dump()[k].links || []).find(l => l.name === n) || { parts: [] }).parts[0] || {}, [salesDoc, name]);
    const v = p => p.evaluate(k => window.__fake.dump()[k].v, salesDoc);
    const show = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);

    const p = await open([{ name: sarnie, parts: [part({ line: line.key, lineQ: '150 g' })] }]);
    await P.step('Bo opens Sales links: the head chef raised the topside to 180 g on the Steak Sandwich card, linked from the card', p, async () => {
      await L.waitFor(p, () => /Sales links \(\d+\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 10000).catch(() => {});
      await p.click(su('sales-links')).catch(() => {});
      await row(p, sarnie).waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      await show(p, '.su-card-changed');
    });
    await P.check('The Steak Sandwich, linked from its card, says the new amount with the same trim and offers Update to 198 g', async () =>
      /Topside steak is now 180 g, was 150 g\. Update keeps the same trim: 198 g as bought for one sale\./.test(await row(p, sarnie).innerText().catch(() => '')) &&
      await row(p, sarnie).locator(su('sales-update')).count() === 1);

    await P.step('Bo taps Update to 198 g: one tap', p, async () => {
      await row(p, sarnie).locator(su('sales-update')).click();
      await L.waitFor(p, k => window.__fake.dump()[k].v === 2, salesDoc, 8000).catch(() => {});
      await show(p, '#su-sales-status');
    });
    await P.check('Saved: 198 g of topside against the 180 g line, the card warning gone, and the book says so with Undo', async () => {
      const x = await saved(p, sarnie);
      return x.amount === 198 && x.lineQ === '180 g' && x.line === line.key && !await row(p, sarnie).locator('.su-card-changed').count() &&
        /Updated Steak Sandwich to 198 g, with the same trim\./.test(await L.txt(p, '#su-sales-status')) && await p.locator(su('sales-undo')).count() === 1;
    });

    await P.step('Bo taps Undo', p, async () => {
      await p.click(su('sales-undo'));
      await L.waitFor(p, k => window.__fake.dump()[k].v === 3, salesDoc, 8000).catch(() => {});
      await show(p, '#su-sales-status');
    });
    await P.check('Undo puts back 165 g against 150 g, and the warning with Update comes back', async () => {
      const x = await saved(p, sarnie);
      return x.amount === 165 && x.lineQ === '150 g' && await row(p, sarnie).locator(su('sales-update')).count() === 1;
    });

    await P.check('No sideways scroll and no page errors at 390 px', async () => !(await L.overflow(p)) && p.errors.length === 0);

    // A link made before the book kept its card line
    const o = await open([{ name: sarnie, parts: [part()] }]);
    await P.step('Another phone: the Steak Sandwich was linked before the book kept the card line', o, async () => {
      await L.waitFor(o, () => /Sales links \(\d+\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 10000).catch(() => {});
      await o.click(su('sales-links')).catch(() => {});
      await row(o, sarnie).waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      await show(o, '.su-card-changed');
    });
    await P.check('A link with no card line says Check this link with Change, with no Update', async () =>
      /Check this link with Change\./.test(await row(o, sarnie).innerText().catch(() => '')) && await row(o, sarnie).locator(su('sales-update')).count() === 0);
    await P.step('Bo links another dish, the Lunch Special, from the Steak Sandwich card', o, async () => {
      await o.click(su('sales-all'));
      await row(o, 'Lunch Special').locator(su('sales-link')).click();
      await L.pick(o, '[data-sf="sales-card"]', 'steak-sandwich').catch(() => {});
      await o.locator('[data-su="sales-trim-add"][data-part="0"]').waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      await show(o, '.su-trim');
    });
    await P.check('The old 165 g is not read against the raised card: no "83 %" trim chip, and no topside offered for the bacon', async () => {
      const chips = await o.locator(su('sales-trim-same')).allInnerTexts();
      return await o.locator('[data-sf="sales-item"]').count() === 1 && !chips.some(t => /83/.test(t)) && chips.length === 0;
    });
    await P.step('Bo goes back to the list', o, async () => {
      await o.click(su('sales-close-link'));
      await row(o, sarnie).waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      await show(o, '.su-card-changed');
    });
    await P.step('Bo taps Change: the card shows with Fill again from the recipe card', o, async () => {
      await row(o, sarnie).locator(su('sales-link')).click();
      await o.locator(su('sales-card-again')).waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      await show(o, su('sales-card-again'));
    });
    await P.step('Fill again from the recipe card, then Add trim, 10 %', o, async () => {
      await o.click(su('sales-card-again'));
      await o.click(su('sales-trim-add'));
      await o.fill('[data-sf="sales-trim"][data-part="0"]', '10');
      await L.waitFor(o, () => document.querySelector('[data-sf="sales-amount"][data-part="0"]')?.value === '198', null, 8000).catch(() => {});
      await show(o, '.su-trim-sum');
    });
    await P.check('The card fills the topside at 180 g, and 10 % on top is 198 g as bought', async () =>
      await o.inputValue('[data-sf="sales-amount"][data-part="0"]').catch(() => '') === '198' && /Topside steak, 180 g/.test(await L.txt(o, '.su-card-line')));
    await P.check('No trim chip from the dish’s own old link: 165 g against the raised card is no trim', async () =>
      await o.locator(su('sales-trim-add')).count() === 1 && await o.locator(su('sales-trim-same')).count() === 0);
    await P.step('Bo saves', o, async () => {
      await o.click(su('sales-save-link'));
      await L.waitFor(o, k => window.__fake.dump()[k].v === 2, salesDoc, 8000).catch(() => {});
      await show(o, '#su-sales-status');
    });
    await P.check('The Steak Sandwich now keeps its card line (180 g), so the next raise offers Update; it counts the card now, so no warning', async () => {
      const x = await saved(o, sarnie);
      return await v(o) === 2 && x.amount === 198 && x.line === line.key && x.lineQ === '180 g' && !await row(o, sarnie).locator('.su-card-changed').count();
    });
    await P.check('No sideways scroll and no page errors at 390 px', async () => !(await L.overflow(o)) && o.errors.length === 0);
  }
};
