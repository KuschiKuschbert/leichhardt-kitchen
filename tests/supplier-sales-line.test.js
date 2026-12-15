// Open item 21 (owner, 14 Dec 2026, docs/sales-links-recipe-options/brief.md): a saved link part can say which card
// line it was linked for (line, the card line's name and note key) and the card's amount for it then (lineQ). Every
// phone reads and keeps them before any phone saves them. The page opens a link with them, a Change keeps them with the
// card's amount now, and a copy to another dish name drops them. The till names, the sales, the supplier items and the
// links are made up; the Steak Sandwich card is the book's own (js/data.js), changed the way the recipe editor saves it.
const L = require('./lib');
const F = require('./supplier-fixtures');
const C = require('../js/supplier-sales-core.js');
const { R, ok } = L.results();
global.window = global.window || {}; require('../js/data.js');
const D = global.window.LK_DATA, book = id => JSON.parse(JSON.stringify(D.recipes.find(r => r.id === id)));
// js/overlay.js fingerprint(): how the editor marks the js/data.js copy a change was made on
function fingerprint(x) {
  const s = JSON.stringify(x, (k, v) => k === 'none' ? undefined : v); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
const sid = 'northside', salesDoc = F.key(['suppliersales', 'weekly']);
const start = L.ymd(new Date(L.NOW - 7 * 86400000)), end = L.ymd(new Date(L.NOW - 86400000));
const base = F.items[0];
const kg = { pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 };
const topside = { ...base, id: 't-topside', name: 'TOPSIDE STEAK', par: '4', aliases: [], source: { ...base.source, row: 7, name: 'TOPSIDE STEAK', par: '4' }, ...kg };
const rump = { ...base, id: 't-rump', name: 'RUMP STEAK GRAIN FED', par: '5', aliases: [], source: { ...base.source, row: 8, name: 'RUMP STEAK GRAIN FED', par: '5' }, ...kg };
const sarnie = 'Steak Sandwich', takeaway = 'Steak Sandwich (Takeaway)';
const report = { start, end, rows: [{ name: sarnie, qty: 40 }, { name: takeaway, qty: 6 }] };
const topsideLine = C.cardLines(book('steak-sandwich')).find(l => l.name === 'Topside steak');
// 165 g is the card's 150 g plus 10 %, linked from the card for its Topside steak line
const part = { sid, iid: topside.id, amount: 165, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(topside), line: topsideLine.key, lineQ: '150 g' };
const sales = { v: 1, at: L.NOW - 3 * 86400000, by: 'bo', links: [{ name: sarnie, parts: [part] }], report };
// The head chef raised the topside to 180 g two days ago
const raised = book('steak-sandwich'); raised.ingredients.find(i => i.name === 'Topside steak').q = '180 g';
function seed() {
  const fixture = F.fixture({ [salesDoc]: sales, [F.key(['book', 'index'])]: { r: { 'steak-sandwich': 1 } },
    [F.key(['recipes', 'steak-sandwich'])]: { r: raised, v: 1, upd: L.NOW - 2 * 86400000, by: 'bo', src: 'book', base: fingerprint(book('steak-sandwich')), removed: false } });
  // the stand-in's catalogue can be shared between pages: add the two items once
  const cat = fixture[F.key(['suppliers', sid])];
  cat.items = cat.items.filter(i => i.id !== topside.id && i.id !== rump.id).concat([topside, rump]);
  return fixture;
}
const cmd = name => '[data-su="' + name + '"]';
const row = (p, name) => p.locator('.su-sales-link-row', { has: p.locator('b', { hasText: new RegExp('^' + name.replace(/[()]/g, '\\$&') + '$') }) });
const saved = p => p.evaluate(k => window.__fake.dump()[k].links, salesDoc);
const amount = '[data-sf="sales-amount"][data-part="0"]';

async function run(browser) {
  ok(topsideLine && topsideLine.q === '150 g', 'the book card has a 150 g Topside steak line');
  const p = await L.open(browser, '#/suppliers/' + sid, { who: 'bo', extra: seed(), width: 390 });
  await p.locator(cmd('sales-links')).waitFor({ state: 'visible' });

  // 1. A saved link with the card line opens: the page counts it and says the card changed, as for any link
  await L.waitFor(p, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 20000);
  await p.click(cmd('sales-links'));
  await row(p, sarnie).waitFor({ state: 'visible' });
  ok(/Topside steak is now 180 g, was 150 g\. Update keeps the same trim: 198 g as bought for one sale\./.test(await row(p, sarnie).innerText()), 'the link with its card line opens and says the raise, with Update (step 2)');

  // 2. Change to 198 g: the item keeps its card line, with the card's amount now, as the chef saved it against the card
  await row(p, sarnie).locator(cmd('sales-link')).click();
  await p.locator(amount).waitFor({ state: 'visible' });
  await p.fill(amount, '198');
  await p.click(cmd('sales-save-link'));
  await L.waitFor(p, () => !!document.querySelector('[data-su="sales-alike"]'), null, 10000);
  let after = (await saved(p)).find(l => l.name === sarnie).parts[0];
  ok(after.amount === 198 && after.line === topsideLine.key && after.lineQ === '180 g', 'Change keeps the card line with the card amount now: ' + JSON.stringify(after));

  // 3. Linked the same way for the takeaway: another dish name has its own card, so its copy has no card line
  await p.click(cmd('sales-alike'));
  await L.waitFor(p, k => (window.__fake.dump()[k].links || []).some(l => /takeaway/i.test(l.name)), salesDoc, 10000);
  const copy = (await saved(p)).find(l => l.name === takeaway).parts[0];
  ok(copy && copy.amount === 198 && !('line' in copy) && !('lineQ' in copy), 'the copy for another dish name drops the card line: ' + JSON.stringify(copy));
  after = (await saved(p)).find(l => l.name === sarnie).parts[0];
  ok(after.line === topsideLine.key && after.lineQ === '180 g', 'the Steak Sandwich keeps its card line after the copy');
  ok(p.errors.length === 0, 'no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // 4. Change to another supplier item: the card line was for the topside, so it goes
  // 5. Change kept short of the card (170 g against 180 g): the line goes, so a later Update never works from 150 g
  for (const [what, edit, iid, grams] of [
    ['a different supplier item', async q => { await L.pick(q, '[data-sf="sales-item"][data-part="0"]', rump.id); await q.fill('[data-sf="sales-unit"][data-part="0"]', 'g'); await q.fill(amount, '198'); }, rump.id, 198],
    ['an amount short of the card', async q => { await q.fill(amount, '170'); }, topside.id, 170]]) {
    const q = await L.open(browser, '#/suppliers/' + sid, { who: 'bo', extra: seed(), width: 390 });
    await L.waitFor(q, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 20000);
    await q.click(cmd('sales-links'));
    await row(q, sarnie).locator(cmd('sales-link')).click();
    await q.locator(amount).waitFor({ state: 'visible' });
    await edit(q);
    await q.click(cmd('sales-save-link'));
    await L.waitFor(q, k => window.__fake.dump()[k].v === 2, salesDoc, 10000);
    const x = (await saved(q)).find(l => l.name === sarnie).parts[0];
    ok(x.iid === iid && x.amount === grams && !('line' in x) && !('lineQ' in x), 'Change to ' + what + ' drops the card line: ' + JSON.stringify(x));
    ok(q.errors.length === 0, 'no browser errors with ' + what + ' ' + q.errors.join(' | '));
    await q.context().close();
  }
}
(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
