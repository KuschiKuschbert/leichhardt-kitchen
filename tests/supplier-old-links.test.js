// Update old links (head chef, 15 Dec 2026, docs/supplier-sales.md "Update old links"): a dish linked before the book
// kept the card line is filled again from its own card on Link from the recipe cards, so a raised card offers Update.
// It keeps its amount where it still counts the card; an amount that changes is said, with Keep as it is, and the
// save has Undo. The till names, the sales, the supplier item and the links are made up; the Steak Sandwich card is
// the book's own (js/data.js), changed the way the recipe editor saves it.
const L = require('./lib');
const F = require('./supplier-fixtures');
const C = require('../js/supplier-sales-core.js');
const { R, ok } = L.results();
global.window = global.window || {}; require('../js/data.js');
const D = global.window.LK_DATA, book = id => JSON.parse(JSON.stringify(D.recipes.find(r => r.id === id)));
function fingerprint(x) {
  const s = JSON.stringify(x, (k, v) => k === 'none' ? undefined : v); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
const sid = 'northside', salesDoc = F.key(['suppliersales', 'weekly']);
const start = L.ymd(new Date(L.NOW - 7 * 86400000)), end = L.ymd(new Date(L.NOW - 86400000));
const base = F.items[0];
const topside = { ...base, id: 't-topside', name: 'TOPSIDE STEAK', par: '4', aliases: [], source: { ...base.source, row: 7, name: 'TOPSIDE STEAK', par: '4' },
  pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 };
const sarnie = 'Steak Sandwich';
const report = { start, end, rows: [{ name: sarnie, qty: 40 }] };
const topsideLine = C.cardLines(book('steak-sandwich')).find(l => l.name === 'Topside steak');
// 165 g is the card's 150 g plus 10 %, linked before the book kept the card line
const old = { sid, iid: topside.id, amount: 165, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(topside) };
function seed(raise) {
  const extra = { [salesDoc]: { v: 1, at: L.NOW - 3 * 86400000, by: 'bo', links: [{ name: sarnie, parts: [old] }], report } };
  if (raise) {
    const raised = book('steak-sandwich'); raised.ingredients.find(i => i.name === 'Topside steak').q = '180 g';
    extra[F.key(['book', 'index'])] = { r: { 'steak-sandwich': 1 } };
    extra[F.key(['recipes', 'steak-sandwich'])] = { r: raised, v: 1, upd: L.NOW - 2 * 86400000, by: 'bo', src: 'book', base: fingerprint(book('steak-sandwich')), removed: false };
  }
  const fixture = F.fixture(extra), cat = fixture[F.key(['suppliers', sid])];
  cat.items = cat.items.filter(i => i.id !== topside.id).concat([topside]);
  return fixture;
}
const cmd = name => '[data-su="' + name + '"]';
const saved = p => p.evaluate(k => window.__fake.dump()[k], salesDoc);
const text = p => p.evaluate(() => document.querySelector('section.su-portion, #su-portion-status')?.closest('main, body').innerText || '');
async function open(browser, raise) {
  const p = await L.open(browser, '#/suppliers/' + sid, { who: 'bo', extra: seed(raise), width: 390 });
  await p.locator(cmd('sales-links')).waitFor({ state: 'visible', timeout: 15000 });
  // the raised card counts one to review; with nothing to review the button has no count, so wait for the links
  if (raise) await L.waitFor(p, () => /Sales links \(\d+\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 20000);
  await p.click(cmd('sales-links'));
  await p.locator('.su-cards-line').waitFor({ state: 'visible', timeout: 20000 });
  return p;
}
// Step 1 Yes, then step 2: the topside found by its name is confirmed once
async function fillAgain(p) {
  await p.click(cmd('portion-open'));
  await p.locator('.su-card-again').waitFor({ state: 'visible' });
  await p.click('.su-card-again ' + cmd('portion-again') + '[data-v="1"]');
  await p.click(cmd('portion-cards-next'));
  await p.getByText('Step 2 of 2: supplier items and trim', { exact: false }).waitFor();
  while (await p.locator(cmd('portion-line-yes')).count()) {
    const before = await p.locator(cmd('portion-line-yes')).count();
    await p.click(cmd('portion-line-yes') + ' >> nth=0');
    await L.waitFor(p, n => document.querySelectorAll('[data-su="portion-line-yes"]').length < n, before);
  }
}

async function run(browser) {
  ok(topsideLine && topsideLine.q === '150 g', 'the book card has a 150 g Topside steak line');

  // 1. The card raised to 180 g under an old link: filled again, the same 10 % on 180 g is 198 g, said before Save
  const p = await open(browser, true);
  const hint = await p.locator('.su-cards-line').innerText();
  ok(/1 dish linked before can be brought up to date from its card\./.test(hint), 'Sales links says an old link can be brought up to date: ' + hint);
  await fillAgain(p);
  const changed = p.locator('.su-again-row');
  await changed.waitFor({ state: 'visible' });
  const words = await changed.innerText();
  ok(/Now 198 g of TOPSIDE STEAK\./.test(words) && /Was 165 g of TOPSIDE STEAK\./.test(words), 'the changed amount is said, now and before: ' + words);
  ok(!await p.locator(cmd('portion-trim')).count(), 'no trim is asked: the dish keeps its own 10 %');
  ok((await p.locator(cmd('portion-save')).innerText()).trim() === 'Bring 1 up to date', 'Save says what it does: ' + await p.locator(cmd('portion-save')).innerText());
  // Keep as it is leaves the dish as it was, and nothing is left to save
  await p.click(cmd('portion-again-keep'));
  await L.waitFor(p, () => document.querySelector('[data-su="portion-again-keep"]').getAttribute('aria-pressed') === 'true');
  ok(/Would be 198 g/.test(await changed.innerText()) && await p.locator(cmd('portion-save')).isDisabled(), 'Keep as it is: the dish stays, Save is off');
  await p.click(cmd('portion-again-keep'));
  await p.locator(cmd('portion-save') + ':enabled').waitFor();
  await p.click(cmd('portion-save'));
  await L.waitFor(p, k => window.__fake.dump()[k].v === 2, salesDoc, 10000);
  const after = (await saved(p)).links.find(l => l.name === sarnie).parts;
  ok(after.length === 1 && after[0].amount === 198 && after[0].line === topsideLine.key && after[0].lineQ === '180 g' && after[0].iid === topside.id,
    'saved: 198 g against the 180 g line: ' + JSON.stringify(after));
  await L.waitFor(p, () => /brought up to date/.test(document.querySelector('#su-portion-status')?.textContent || ''), null, 10000);
  ok(/1 brought up to date/.test(await p.locator('#su-portion-status').innerText()), 'the book says what it saved: ' + await p.locator('#su-portion-status').innerText());
  // Undo puts the link back as it was
  await p.click(cmd('portion-undo'));
  await L.waitFor(p, k => window.__fake.dump()[k].v === 3, salesDoc, 10000);
  const back = (await saved(p)).links.find(l => l.name === sarnie).parts;
  ok(JSON.stringify(back) === JSON.stringify([old]), 'Undo puts back 165 g with no card line: ' + JSON.stringify(back));
  await L.waitFor(p, () => /Undone\. The sales links are as they were before you saved\./.test(document.querySelector('#su-portion-status')?.textContent || ''), null, 10000);
  ok(!await p.locator(cmd('portion-undo')).count(), 'Undo goes once it is used');
  const wide = await L.overflow(p);
  ok(!wide, 'no sideways scroll at 390 px ' + (wide || ''));
  ok(p.errors.length === 0, 'no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // 2. The card as it was: the dish keeps 165 g and gains its card line; Not now leaves it alone
  const q = await open(browser, false);
  await q.click(cmd('portion-open'));
  await q.locator('.su-card-again').waitFor({ state: 'visible' });
  await q.click('.su-card-again ' + cmd('portion-again') + '[data-v="0"]');
  await L.waitFor(q, () => /Not now: they stay as they are\./.test(document.querySelector('section.su-portion').textContent));
  ok(await q.locator(cmd('portion-cards-next')).isDisabled(), 'Not now with nothing else to link: nothing to go on with');
  await q.click(cmd('portion-again'));
  await q.locator(cmd('portion-cards-next') + ':enabled').waitFor();
  await q.click(cmd('portion-cards-next'));
  await q.getByText('Step 2 of 2: supplier items and trim', { exact: false }).waitFor();
  while (await q.locator(cmd('portion-line-yes')).count()) await q.click(cmd('portion-line-yes') + ' >> nth=0');
  await q.locator(cmd('portion-save') + ':enabled').waitFor();
  ok(/1 keeps its amounts and gains the card line/.test(await q.locator('section.su-portion').innerText()) && !await q.locator('.su-again-row').count(), 'the same amount is folded, not asked');
  await q.click(cmd('portion-save'));
  await L.waitFor(q, k => window.__fake.dump()[k].v === 2, salesDoc, 10000);
  const kept = (await saved(q)).links.find(l => l.name === sarnie).parts;
  ok(kept.length === 1 && kept[0].amount === 165 && kept[0].line === topsideLine.key && kept[0].lineQ === '150 g', 'saved: the same 165 g, now with its card line: ' + JSON.stringify(kept));
  ok(q.errors.length === 0, 'no browser errors ' + q.errors.join(' | '));
  await q.context().close();
}
(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
