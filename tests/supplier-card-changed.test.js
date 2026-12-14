// A recipe card changed after its dish was linked (head chef 14 Dec 2026, docs/sales-links-recipe-options/brief.md):
// Sales links says the link now counts less than the card, Update puts the link's own trim on the new card in one tap
// with Undo, and nothing is said until this phone has looked for the head chef's recipe changes after the links came
// in. The till names, the sales, the supplier items and the links are made up; the Steak Sandwich and 250 g Rump
// cards are the book's own (js/data.js), changed here the way the recipe editor saves a change.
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
const own = (id, name, par, row, extra) => ({ ...base, id, name, par, aliases: [], source: { ...base.source, row, name, par }, ...extra });
const kg = { pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 };
const topside = own('t-topside', 'TOPSIDE STEAK', '4', 7, kg), rump = own('t-rump', 'RUMP STEAK GRAIN FED', '5', 8, kg);
const cola = 'TEST COLA', sarnie = 'Steak Sandwich', steak = '250g Rump', big = '500g Rump';
const report = { start, end, rows: [{ name: cola, qty: 80 }, { name: sarnie, qty: 40 }, { name: steak, qty: 30 }, { name: big, qty: 12 }] };
const grams = (item, amount) => ({ sid, iid: item.id, amount, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(item) });
// 165 g is the Steak Sandwich card's 150 g plus 10 %, 275 g the 250 g Rump card's 250 g plus 10 %
const links = [{ name: cola, parts: [] }, { name: sarnie, parts: [grams(topside, 165)] }, { name: steak, parts: [grams(rump, 275)] },
  { name: big, parts: [{ ...grams(rump, 0.55), unit: 'kg', perOrder: 1 }] }];
const sales = { v: 1, at: L.NOW - 3 * 86400000, by: 'bo', links, report };
// The head chef raised the Steak Sandwich's topside to 180 g and the 250 g Rump to 300 g in the book two days ago
const changed = (id, at, q, extra) => {
  const r = book(id), n = r.ingredients.findIndex(i => i.name === at);
  r.ingredients[n] = { ...r.ingredients[n], q };
  return Object.assign(r, extra || {});
};
const rec = (r, v, x) => ({ r, v, upd: L.NOW - 2 * 86400000, by: 'bo', src: 'book', base: fingerprint(book(r.id)), removed: false, ...x });
function seed(recipes, x) {
  const fixture = F.fixture({ [salesDoc]: sales, [F.key(['book', 'index'])]: { r: Object.fromEntries(recipes.map(([r, v]) => [r.id, v])) },
    ...Object.fromEntries(recipes.map(([r, v, more]) => [F.key(['recipes', r.id]), rec(r, v, more)])), ...x });
  const cat = fixture[F.key(['suppliers', sid])];
  cat.items = cat.items.concat([topside, rump]);
  return fixture;
}
const sandwich180 = changed('steak-sandwich', 'Topside steak', '180 g'), rump300 = changed('rump-250', 'Rump', '300 g');
const cmd = name => '[data-su="' + name + '"]';
const row = (p, name) => p.locator('.su-sales-link-row', { has: p.locator('b', { hasText: new RegExp('^' + name + '$') }) });
const warn = async (p, name) => (await row(p, name).locator('.su-card-changed').innerText()).replace(/\s+/g, ' ').trim();
const saved = p => p.evaluate(k => window.__fake.dump()[k].links, salesDoc);
const amountOf = (all, name) => { const l = all.find(x => x.name === name); return l && l.parts[0].amount; };
const indexReads = p => p.evaluate(() => (window.__fake.reads || []).filter(r => /book\/index/.test(typeof r === 'string' ? r : JSON.stringify(r))).length);
const status = p => p.evaluate(() => (document.querySelector('#su-sales-status') || {}).textContent || '');
const pwned = p => p.evaluate(() => document.querySelectorAll('#pwn').length + (window.__pwn ? 1 : 0));
async function open(browser, who, fixture, width, more) {
  const p = await L.open(browser, '#/suppliers/' + sid, { who, extra: fixture, width, ...more });
  await p.locator(cmd('sales-links')).waitFor({ state: 'visible' });
  return p;
}
async function linksOpen(p) {
  await p.click(cmd('sales-links'));
  await p.locator('.su-sales-link-row').first().waitFor({ state: 'visible' });
}

async function run(browser) {
  const fixture = seed([[sandwich180, 1], [rump300, 1]]);
  ok(fingerprint(book('steak-sandwich')) !== fingerprint(sandwich180), 'the change is a different card from the js/data.js one');

  // 1. The head chef at 390 px: the order page counts the changed cards, Sales links says each one
  const p = await open(browser, 'bo', fixture, 390);
  await L.waitFor(p, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
  ok(await p.evaluate(() => window.LK_RX.fingerprint('steak-sandwich')) === fingerprint(book('steak-sandwich')), 'the test marks the change the way the editor does');
  ok(await indexReads(p) >= 2, 'the recipe changes were looked at again after the sales links came in');
  await linksOpen(p);
  ok(/^Nothing to link · 2 cards changed · 1 linked · 1 left out$/.test(await L.txt(p, '.su-sales-count')), 'the count line says 2 cards changed, apart from linked');
  ok(/To link\s*2/.test(await L.txt(p, cmd('sales-needs'))), 'To link counts the two dishes to check');
  ok((await p.$$eval('.su-sales-link-row b', bs => bs.map(b => b.textContent))).join(' | ') === [sarnie, steak].join(' | '), 'To link shows the two dishes, most sold first');
  const sw = await warn(p, sarnie);
  ok(/^Card changed by Bo on \w{3} \d{1,2} \w{3}: Topside steak is now 180 g, was 150 g\. This link counts 165 g, less than the card, so the order comes up short\. With the same 10 % trim: 198 g\.$/.test(sw),
    'the Steak Sandwich says who changed the card and when, the line now and before, and the same trim on the new card: ' + sw);
  ok(await row(p, sarnie).locator(cmd('sales-card-update')).textContent() === 'Update to 198 g', 'one button: Update to 198 g');
  const rw = await warn(p, steak);
  ok(/Rump \(120 days grain-fed, QLD\) is now 300 g, was 250 g\. This link counts 275 g, less than the card, so the order comes up short\. The till name still says 250 g\. Check it with Change\.$/.test(rw),
    '250g Rump still says 250 g in the till name: no one tap, Check it with Change: ' + rw);
  ok(!await row(p, steak).locator(cmd('sales-card-update')).count() && await row(p, steak).locator(cmd('sales-link')).count() === 1, 'the 250g Rump has Change and no Update');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll at 390 px');

  // 2. Update: a fresh look at the recipe changes, then one save of the amount only, with Undo
  const before = await indexReads(p);
  await row(p, sarnie).locator(cmd('sales-card-update')).click();
  await L.waitFor(p, () => /now counts 198 g of TOPSIDE STEAK, from its card\./.test((document.querySelector('#su-sales-status') || {}).textContent || ''));
  ok(await indexReads(p) === before + 1, 'Update looks at the recipe changes once more before it saves (1 read)');
  const after = await saved(p), was = links.find(l => l.name === sarnie).parts[0], now = after.find(l => l.name === sarnie).parts[0];
  ok(now.amount === 198 && JSON.stringify({ ...now, amount: 165 }) === JSON.stringify(was) && amountOf(after, steak) === 275 && amountOf(after, big) === 0.55,
    'the Steak Sandwich saves 198 g with every other field as it was; the other links are untouched');
  ok(/^Steak Sandwich now counts 198 g of TOPSIDE STEAK, from its card\.\s*Undo$/.test(await status(p)) &&
    await p.locator(cmd('sales-undo')).getAttribute('aria-label') === 'Undo: the old amount for Steak Sandwich', 'the status names the new amount, with Undo');
  await L.waitFor(p, () => /^Nothing to link · 1 card changed · 2 linked · 1 left out$/.test(document.querySelector('.su-sales-count').textContent));
  ok(!await row(p, sarnie).count(), 'the Steak Sandwich leaves To link once it counts the card');
  await p.click(cmd('sales-undo'));
  await L.waitFor(p, () => /^Undone\. Steak Sandwich counts 165 g of TOPSIDE STEAK again\./.test((document.querySelector('#su-sales-status') || {}).textContent || ''));
  ok(amountOf(await saved(p), sarnie) === 165 && await row(p, sarnie).locator(cmd('sales-card-update')).count() === 1, 'Undo puts 165 g back and the dish is said again');

  // 3. The card changed again on another phone before the tap: nothing saved, and the dish says Check it with Change
  await p.evaluate(([idx, path, r]) => {
    window.__fake.write(idx, { r: { 'steak-sandwich': 2, 'rump-250': 1 } });
    window.__fake.write(path, r);
  }, [F.key(['book', 'index']), F.key(['recipes', 'steak-sandwich']), rec(changed('steak-sandwich', 'Topside steak', '200 g'), 2)]);
  const v = (await p.evaluate(k => window.__fake.dump()[k].v, salesDoc));
  await row(p, sarnie).locator(cmd('sales-card-update')).click();
  await L.waitFor(p, () => /card or this link changed\. Nothing saved\./.test((document.querySelector('#su-sales-status') || {}).textContent || ''));
  ok(/^The Steak Sandwich card or this link changed\. Nothing saved\. Check the dish again\.$/.test(await status(p)) && (await p.evaluate(k => window.__fake.dump()[k].v, salesDoc)) === v,
    'a card changed again since the line was drawn saves nothing and says so');
  ok(/Topside steak is now 200 g, was 150 g\. This link counts 165 g, less than the card, so the order comes up short\. Check it with Change\.$/.test(await warn(p, sarnie)) &&
    !await row(p, sarnie).locator(cmd('sales-card-update')).count(), 'the second change shows the new card, with no one tap: the link may have come from either');
  ok(p.errors.length === 0, 'the card-changed line has no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // 4. The same at 768 and 1280 px: the line and its buttons fit
  for (const width of [768, 1280]) {
    const w = await open(browser, 'bo', fixture, width);
    await L.waitFor(w, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
    await linksOpen(w);
    ok(await row(w, sarnie).locator(cmd('sales-card-update')).isVisible() && await w.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'at ' + width + ' px Update shows and nothing scrolls sideways');
    await w.context().close();
  }

  // 5. The changes are already on this phone, but the look after the sales links fails (no signal): nothing is said,
  //    as a card changed again on another phone could be read as it was
  const off = await open(browser, 'bo', fixture, 390);
  await L.waitFor(off, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
  await off.context().addInitScript(() => { window.__fake = window.__fake || { mode: 'ok', writes: [], reads: [] }; window.__fake.failReads = /book\/index/; });
  await off.reload();
  await off.locator(cmd('sales-links')).waitFor({ state: 'visible' });
  await L.waitFor(off, () => window.LK_PREP && ['error', 'offline'].indexOf(window.LK_PREP.rxState()) >= 0);
  ok(await off.evaluate(() => window.LK_DATA.recipes.find(r => r.id === 'steak-sandwich').ingredients.some(i => i.name === 'Topside steak' && i.q === '180 g')),
    'after a reload the head chef\'s change is still on the phone and drawn');
  await L.settle(off, 300);
  ok((await L.txt(off, cmd('sales-links'))).trim() === 'Sales links', 'with the look failed, the order page counts nothing to check');
  await off.click(cmd('sales-links'));
  await off.locator('.su-sales-count').waitFor({ state: 'visible' });
  ok(/^Nothing to link · 3 linked · 1 left out$/.test(await L.txt(off, '.su-sales-count')) && !await off.locator('.su-card-changed').count() && !/card/.test(await L.txt(off, '.su-sales-count')), 'and Sales links says nothing about the cards');
  await off.context().close();

  // 6. A sous chef: the line and who to ask, with no Update. The card renamed in the book is found by its old name;
  //    a name typed in the book shows as words
  const renamed = changed('steak-sandwich', 'Topside steak', '180 g', { name: 'Steak Sanga <i id="pwn"></i><img src=x onerror="window.__pwn=true">' });
  delete renamed.avc;
  const sous = await open(browser, 'sam', seed([[renamed, 1], [rump300, 1]]), 390);
  await L.waitFor(sous, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
  await linksOpen(sous);
  const ss = await warn(sous, sarnie);
  ok(/^Card changed Now called Steak Sanga <i id="pwn"><\/i><img src=x onerror="window\.__pwn=true">, by Bo on .*Topside steak is now 180 g, was 150 g\..* Ask the head chef to update it\.$/.test(ss) && await pwned(sous) === 0,
    'a renamed card says its new name as words, and a sous chef is told to ask the head chef: ' + ss);
  ok(!await sous.locator(cmd('sales-card-update')).count() && !await sous.locator(cmd('sales-link')).count(), 'a sous chef has no Update and no Change');
  ok(sous.errors.length === 0, 'the sous chef page has no browser errors ' + sous.errors.join(' | '));
  await sous.context().close();
}
(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
