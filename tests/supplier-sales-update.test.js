// Open item 21, step 2 (head chef, 15 Dec 2026, docs/supplier-sales.md "The card line on a link"): a link made from
// the dish's own recipe card saves which card line each item is for, Change on an older link can fill it again from
// the card, and a raised card line then offers Update: one tap keeps the same trim on the new amount, with Undo.
// A guessed or chosen card, a sous chef and a link with no card line get none of it. The till names, the sales, the
// supplier items and the links are made up; the Steak Sandwich card is the book's own (js/data.js), changed the way
// the recipe editor saves it.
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
const sarnie = 'Steak Sandwich', special = 'Lunch Special';
const report = { start, end, rows: [{ name: sarnie, qty: 40 }, { name: special, qty: 9 }] };
const topsideLine = C.cardLines(book('steak-sandwich')).find(l => l.name === 'Topside steak');
const topsidePart = more => ({ sid, iid: topside.id, amount: 165, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(topside), ...more });
// 165 g is the card's 150 g plus 10 %: with the card line it was linked from, and without (linked before step 2)
const withLine = topsidePart({ line: topsideLine.key, lineQ: '150 g' }), noLine = topsidePart();
// The head chef raised the topside to 180 g two days ago
const raised = book('steak-sandwich'); raised.ingredients.find(i => i.name === 'Topside steak').q = '180 g';
function seed(links) {
  const fixture = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3 * 86400000, by: 'bo', links, report }, [F.key(['book', 'index'])]: { r: { 'steak-sandwich': 1 } },
    [F.key(['recipes', 'steak-sandwich'])]: { r: raised, v: 1, upd: L.NOW - 2 * 86400000, by: 'bo', src: 'book', base: fingerprint(book('steak-sandwich')), removed: false } });
  // the stand-in's catalogue can be shared between pages: add the item once
  const cat = fixture[F.key(['suppliers', sid])];
  cat.items = cat.items.filter(i => i.id !== topside.id).concat([topside]);
  return fixture;
}
const cmd = name => '[data-su="' + name + '"]';
const row = (p, name) => p.locator('.su-sales-link-row', { has: p.locator('b', { hasText: new RegExp('^' + name.replace(/[()]/g, '\\$&') + '$') }) });
const saved = p => p.evaluate(k => window.__fake.dump()[k], salesDoc);
const mine = async (p, name) => ((await saved(p)).links.find(l => l.name === name) || { parts: [] }).parts;
const part = n => '[data-sf="sales-' + n + '"][data-part="0"]';
async function open(browser, who, links) {
  const p = await L.open(browser, '#/suppliers/' + sid, { who, extra: seed(links), width: 390 });
  await p.locator(cmd('sales-links')).waitFor({ state: 'visible' });
  await L.waitFor(p, () => /Sales links \(\d+\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 20000);
  await p.click(cmd('sales-links'));
  await row(p, sarnie).waitFor({ state: 'visible' });
  return p;
}
// Answer trim with 10 %, as a chef would for the topside
async function trimTen(p) {
  await p.click(cmd('sales-trim-add'));
  await p.locator('[data-sf="sales-trim"][data-part="0"]').waitFor({ state: 'visible' });
  await p.fill('[data-sf="sales-trim"][data-part="0"]', '10');
  await L.waitFor(p, () => document.querySelector('[data-sf="sales-amount"][data-part="0"]')?.value === '198');
}

async function run(browser) {
  ok(topsideLine && topsideLine.q === '150 g', 'the book card has a 150 g Topside steak line');

  // 1. A link saved with its card line, and the card raised: Update to 198 g, one tap, the same trim on 180 g
  const p = await open(browser, 'bo', [{ name: sarnie, parts: [withLine] }]);
  await row(p, sarnie).locator(cmd('sales-update')).waitFor({ state: 'visible' });
  const said = await row(p, sarnie).innerText();
  ok(/Topside steak is now 180 g, was 150 g\. Update keeps the same trim: 198 g as bought for one sale\./.test(said) && !/Check this link with Change/.test(said), 'the row offers Update with the new amount: ' + said);
  ok((await row(p, sarnie).locator(cmd('sales-update')).innerText()).trim() === 'Update to 198 g' &&
    await row(p, sarnie).locator(cmd('sales-update')).getAttribute('aria-label') === 'Update to 198 g for Steak Sandwich', 'the button says the amount and the aria label the dish');
  ok(await row(p, sarnie).locator(cmd('sales-link')).count() === 1, 'Change is still there beside Update');
  await row(p, sarnie).locator(cmd('sales-update')).click();
  await L.waitFor(p, k => window.__fake.dump()[k].v === 2, salesDoc, 10000);
  let after = (await mine(p, sarnie))[0];
  ok(after.amount === 198 && after.line === topsideLine.key && after.lineQ === '180 g' && after.iid === topside.id && after.perOrder === 1000,
    'one tap saves 198 g against the 180 g line, nothing else changed: ' + JSON.stringify(after));
  await L.waitFor(p, () => /Updated Steak Sandwich to 198 g, with the same trim\./.test(document.querySelector('#su-sales-status')?.textContent || ''), null, 10000);
  ok(!await row(p, sarnie).locator('.su-card-changed').count() && !await p.locator(cmd('sales-update')).count(), 'the card warning clears once the link counts the new card');

  // 2. Undo: the amount and the card line from before, so the warning comes back
  ok(await p.locator(cmd('sales-undo')).getAttribute('aria-label') === 'Undo: the update to Steak Sandwich', 'Undo says what it undoes');
  await p.click(cmd('sales-undo'));
  await L.waitFor(p, k => window.__fake.dump()[k].v === 3, salesDoc, 10000);
  after = (await mine(p, sarnie))[0];
  ok(after.amount === 165 && after.lineQ === '150 g' && after.line === topsideLine.key, 'Undo puts back 165 g against 150 g: ' + JSON.stringify(after));
  await L.waitFor(p, () => /has its amount from before/.test(document.querySelector('#su-sales-status')?.textContent || ''), null, 10000);
  await row(p, sarnie).locator(cmd('sales-update')).waitFor({ state: 'visible' });
  ok(p.errors.length === 0, 'no browser errors on Update and Undo ' + p.errors.join(' | '));
  await p.context().close();

  // 3. A sous chef: the raise and who to ask, no Update
  const sous = await open(browser, 'sam', [{ name: sarnie, parts: [withLine] }]);
  await row(sous, sarnie).locator('.su-card-changed').waitFor({ state: 'visible' });
  ok(/Ask the head chef to update it\.$/.test(await row(sous, sarnie).locator('.su-card-changed').innerText()) && !await sous.locator(cmd('sales-update')).count(), 'a sous chef sees the raise and no Update');
  ok(sous.errors.length === 0, 'no browser errors for the sous chef ' + sous.errors.join(' | '));
  await sous.context().close();

  // 4. A link from before step 2 (no card line): Check with Change, no Update. Change, Fill again from the recipe
  //    card, 10 % trim, Save: the item now keeps its card line, and the link counts the new card
  const old = await open(browser, 'bo', [{ name: sarnie, parts: [noLine] }]);
  await row(old, sarnie).locator('.su-card-changed').waitFor({ state: 'visible' });
  ok(/Check this link with Change\.$/.test(await row(old, sarnie).locator('.su-card-changed').innerText()) && !await old.locator(cmd('sales-update')).count(), 'a link with no card line gets no Update');
  await row(old, sarnie).locator(cmd('sales-link')).click();
  await old.locator(cmd('sales-card-again')).waitFor({ state: 'visible' });
  ok(await old.inputValue(part('amount')) === '165' && !await old.locator(cmd('sales-trim-add')).count(), 'Change opens the link as saved, with the card for reference');
  await old.click(cmd('sales-card-again'));
  await old.locator(cmd('sales-trim-add')).waitFor({ state: 'visible' });
  ok(await old.inputValue(part('item')) === topside.id && await old.locator('[data-sf="sales-item"]').count() === 1 && /Topside steak, 180 g/.test(await L.txt(old, '.su-card-line')),
    'Fill again from the recipe card fills the topside from the card now, once');
  ok(!await old.locator(cmd('sales-trim-same')).count(), 'the dish is never its own trim memory: its old 165 g against the raised card is no trim');
  await trimTen(old);
  ok(await old.inputValue(part('amount')) === '198', 'the 10 % trim on 180 g is 198 g');
  await old.click(cmd('sales-save-link'));
  await L.waitFor(old, k => window.__fake.dump()[k].v === 2, salesDoc, 10000);
  after = (await mine(old, sarnie))[0];
  ok(after.amount === 198 && after.line === topsideLine.key && after.lineQ === '180 g', 'filled again, the item keeps its card line: ' + JSON.stringify(after));
  await L.waitFor(old, () => !document.querySelector('.su-card-changed'), null, 10000);
  ok(old.errors.length === 0, 'no browser errors on Fill again ' + old.errors.join(' | '));
  await old.context().close();

  // 5. A new link filled from the dish's own card saves its card line; one filled from a card chosen for another till
  //    name does not, whatever the amount
  const fresh = await open(browser, 'bo', []);
  await row(fresh, sarnie).locator(cmd('sales-link')).click();
  await fresh.locator(cmd('sales-trim-add')).waitFor({ state: 'visible' });
  await trimTen(fresh);
  await fresh.click(cmd('sales-save-link'));
  await L.waitFor(fresh, k => window.__fake.dump()[k].v === 2, salesDoc, 10000);
  after = (await mine(fresh, sarnie))[0];
  ok(after.amount === 198 && after.line === topsideLine.key && after.lineQ === '180 g', 'a link filled from its own card saves the card line: ' + JSON.stringify(after));
  await fresh.click(cmd('sales-all'));
  await row(fresh, special).locator(cmd('sales-link')).click();
  await L.pick(fresh, '[data-sf="sales-card"]', 'steak-sandwich');
  await fresh.locator(cmd('sales-trim-add')).waitFor({ state: 'visible' });
  await trimTen(fresh);
  await fresh.click(cmd('sales-save-link'));
  await L.waitFor(fresh, k => window.__fake.dump()[k].v === 3, salesDoc, 10000);
  const chosen = (await mine(fresh, special))[0];
  ok(chosen && chosen.amount === 198 && !('line' in chosen) && !('lineQ' in chosen), 'a card chosen for another till name saves no card line: ' + JSON.stringify(chosen));
  ok(fresh.errors.length === 0, 'no browser errors on new links ' + fresh.errors.join(' | '));
  await fresh.context().close();

  // 6. The trim chip on another dish: an old link against the raised card offers no guess (it read "83 %, same as
  //    Steak Sandwich", 165 g on the 90 g bacon line); a link saved with its card line offers its own 10 %
  for (const [what, links, chip] of [['an old link', [{ name: sarnie, parts: [noLine] }], null], ['a link with its card line', [{ name: sarnie, parts: [withLine] }], '10 %, same as Steak Sandwich']]) {
    const t = await open(browser, 'bo', links);
    await row(t, sarnie).locator('.su-card-changed').waitFor({ state: 'visible' });
    await t.click(cmd('sales-all'));
    await row(t, special).locator(cmd('sales-link')).click();
    await L.pick(t, '[data-sf="sales-card"]', 'steak-sandwich');
    await t.locator(cmd('sales-trim-add')).waitFor({ state: 'visible' });
    const chips = await t.locator(cmd('sales-trim-same')).allInnerTexts();
    ok(chip ? chips.length === 1 && chips[0].trim() === chip : chips.length === 0, 'the trim chip from ' + what + ': ' + JSON.stringify(chips));
    ok(t.errors.length === 0, 'no browser errors with ' + what + ' ' + t.errors.join(' | '));
    await t.context().close();
  }
}
(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
