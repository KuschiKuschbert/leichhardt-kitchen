// A recipe card changed after its dish was linked (head chef 14 Dec 2026, docs/sales-links-recipe-options/brief.md):
// Sales links says each raised line, now and before, and asks the chef to check the link with Change. It never says
// which supplier item is the line's and offers no amount to save. Nothing is said until this phone has looked for the
// head chef's recipe changes after the links came in, and the line goes once the link counts the new card. The till names, the sales, the supplier items and the links are made up; the Steak Sandwich and 250 g Rump
// cards are the book's own (js/data.js), changed here the way the recipe editor saves a change.
const fs = require('fs');
const path = require('path');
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
// The stand-in, with a read that waits while __fake.stall matches its path (no answer, like a look that hangs);
// __fake.stalled holds what lets each one answer
const sdk = fs.readFileSync(path.join(__dirname, 'fake', 'firebase-firestore.js'), 'utf8');
const stallable = sdk.replace('export function getDoc(ref) {', 'export function getDoc(ref) {\n  if (window.__fake.stall && window.__fake.stall.test(key(ref.path))) { window.__fake.reads.push(key(ref.path)); ' +
  'return new Promise(r => { (window.__fake.stalled = window.__fake.stalled || []).push(() => r(delay(result(ref)))); }); }');
if (stallable === sdk) throw new Error('the stand-in getDoc moved: the stall cannot be added');
const row = (p, name) => p.locator('.su-sales-link-row', { has: p.locator('b', { hasText: new RegExp('^' + name + '$') }) });
const warn = async (p, name) => (await row(p, name).locator('.su-card-changed').innerText()).replace(/\s+/g, ' ').trim();
const saved = p => p.evaluate(k => window.__fake.dump()[k].links, salesDoc);
const indexReads = p => p.evaluate(() => (window.__fake.reads || []).filter(r => /book\/index/.test(typeof r === 'string' ? r : JSON.stringify(r))).length);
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

const CARDS_WAIT = 20000;
const amount = '[data-sf="sales-amount"][data-part="0"]';
async function run(browser) {
  const fixture = seed([[sandwich180, 1], [rump300, 1]]);
  ok(fingerprint(book('steak-sandwich')) !== fingerprint(sandwich180), 'the change is a different card from the js/data.js one');

  // 1. The head chef at 390 px: the order page counts the changed cards, Sales links says each one
  const p = await open(browser, 'bo', fixture, 390);
  await L.waitFor(p, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
  ok(await p.evaluate(() => window.LK_RX.fingerprint('steak-sandwich')) === fingerprint(book('steak-sandwich')), 'the test marks the change the way the editor does');
  ok(await indexReads(p) >= 2, 'the recipe changes were looked at again after the sales links came in');
  await linksOpen(p);
  ok(/^Nothing to link · 2 with a changed card · 1 linked · 1 left out$/.test(await L.txt(p, '.su-sales-count')), 'the count line says 2 with a changed card, apart from linked');
  ok(!/top \d/.test(await L.txt(p, '#su-sales-links')), 'no "top N to reach 80 %" line while dishes with a changed card are in the list');
  ok(/To link\s*2/.test(await L.txt(p, cmd('sales-needs'))), 'To link counts the two dishes to check');
  ok((await p.$$eval('.su-sales-link-row b', bs => bs.map(b => b.textContent))).join(' | ') === [sarnie, steak].join(' | '), 'To link shows the two dishes, most sold first');
  const sw = await warn(p, sarnie);
  ok(/^Card changed by Bo on \w{3} \d{1,2} \w{3}\. Topside steak is now 180 g, was 150 g\. Check this link with Change\.$/.test(sw),
    'the Steak Sandwich says who changed the card and when, the line now and before, and to check the link with Change: ' + sw);
  const rw = await warn(p, steak);
  ok(/^Card changed by Bo on [^.]+\. Rump \(120 days grain-fed, QLD\) is now 300 g, was 250 g\. The till name still says 250 g\. Check this link with Change\.$/.test(rw),
    '250g Rump also says the till name still says 250 g: ' + rw);
  ok(!/TOPSIDE|RUMP STEAK|counts|Update|198|275/.test(sw + rw), 'neither line names a supplier item or an amount to save');
  ok(!await p.locator('[data-su="sales-card-update"]').count() && await row(p, sarnie).locator(cmd('sales-link')).count() === 1 && await row(p, steak).locator(cmd('sales-link')).count() === 1,
    'each dish has Change, and there is no Update');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll at 390 px');

  // 2. Change: the card shows for reference, the chef types 198 g and saves; the line goes once the link counts the card
  await row(p, sarnie).locator(cmd('sales-link')).click();
  await p.locator(amount).waitFor({ state: 'visible' });
  ok(await p.inputValue(amount) === '165' && /Topside steak, 180 g/.test(await L.txt(p, '#su-sales-links')), 'Change opens on the saved 165 g, with the card now for reference');
  await p.fill(amount, '198');
  await p.click(cmd('sales-save-link'));
  await L.waitFor(p, () => /^Nothing to link · 1 with a changed card · 2 linked · 1 left out$/.test((document.querySelector('.su-sales-count') || {}).textContent || ''));
  const after = await saved(p), was = links.find(l => l.name === sarnie).parts[0], upd = after.find(l => l.name === sarnie).parts[0];
  ok(upd.amount === 198 && JSON.stringify({ ...upd, amount: 165 }) === JSON.stringify(was), 'Change saved 198 g with every other field as it was');
  ok(!await row(p, sarnie).count(), 'the Steak Sandwich leaves To link once it counts the card');

  // 3. The card changed again on another phone: the book's next look says it, with no was (a later save stamps the
  //    newer file as its base, so the file's line is not surely the card before)
  await p.evaluate(([idx, path, r]) => {
    window.__fake.write(idx, { r: { 'steak-sandwich': 2, 'rump-250': 1 } });
    window.__fake.write(path, r);
  }, [F.key(['book', 'index']), F.key(['recipes', 'steak-sandwich']), rec(changed('steak-sandwich', 'Topside steak', '250 g'), 2)]);
  await p.evaluate(() => window.LK_PREP.rxSync(true));
  await L.waitFor(p, () => /2 with a changed card/.test((document.querySelector('.su-sales-count') || {}).textContent || ''));
  const again = await warn(p, sarnie);
  ok(/\. The card says Topside steak, 250 g\. Check this link with Change\.$/.test(again) && !/was 150 g/.test(again), 'the second change shows the card as it is, with no was: ' + again);
  ok(p.errors.length === 0, 'the card-changed line has no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // 4. The same at 768 and 1280 px: the line and Change fit
  for (const width of [768, 1280]) {
    const w = await open(browser, 'bo', fixture, width);
    await L.waitFor(w, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
    await linksOpen(w);
    ok(await row(w, sarnie).locator('.su-card-changed').isVisible() && await row(w, sarnie).locator(cmd('sales-link')).isVisible() && await w.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'at ' + width + ' px the line and Change show and nothing scrolls sideways');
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
  // The book's next look ends well (a minute on, say a recipe opened): the cards are said again, with no read of their own
  await off.evaluate(() => { window.__fake.failReads = null; });
  await off.clock.fastForward(61000);
  const looked = await indexReads(off);
  await off.evaluate(() => window.LK_PREP.rxSync(true));
  await L.waitFor(off, () => /2 with a changed card/.test(document.querySelector('.su-sales-count').textContent));
  ok(await indexReads(off) === looked + 1 && await row(off, sarnie).locator('.su-card-changed').count() === 1, 'a later look that ends well says the cards again (its own 1 read, none more)');
  ok(off.errors.length === 0, 'the failed look page has no browser errors ' + off.errors.join(' | '));
  await off.context().close();

  // 6. A sous chef: the line and who to ask, with no Change. The card renamed in the book is found by its old name;
  //    a name typed in the book shows as words
  const renamed = changed('steak-sandwich', 'Topside steak', '180 g', { name: 'Steak Sanga <i id="pwn"></i><img src=x onerror="window.__pwn=true">' });
  delete renamed.avc;
  const sous = await open(browser, 'sam', seed([[renamed, 1], [rump300, 1]]), 390);
  await L.waitFor(sous, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
  await linksOpen(sous);
  const ss = await warn(sous, sarnie);
  ok(/^Card changed by Bo on [^.]+\. The card is now called Steak Sanga <i id="pwn"><\/i><img src=x onerror="window\.__pwn=true">\. Topside steak is now 180 g, was 150 g\. Ask the head chef to update it\.$/.test(ss) && await pwned(sous) === 0,
    'a renamed card says its new name as words, and a sous chef is told to ask the head chef: ' + ss);
  ok(!await sous.locator(cmd('sales-link')).count(), 'a sous chef has no Change');
  ok(sous.errors.length === 0, 'the sous chef page has no browser errors ' + sous.errors.join(' | '));
  await sous.context().close();

  // 7. No dish linked to a supplier item: nothing a card can change, so no look of its own and no read
  const none = await open(browser, 'bo', seed([[sandwich180, 1], [rump300, 1]], { [salesDoc]: { ...sales, links: [{ name: cola, parts: [] }] } }), 390);
  await L.waitFor(none, () => /Sales links \(3\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
  await L.settle(none, 500);
  ok(await indexReads(none) === 1, 'with no dish linked to an item the recipe changes are read once, by the book itself');
  await none.context().close();

  // 8. A dish still to link among those with a changed card: the line says how much is linked, and no "top N", as
  //    the list no longer shows only the dishes to link first. The Steak Sandwich change was made on a phone with
  //    another copy of the book file: the card as it is now, with no was
  const fish = 'Fish and Chips', mixed = await open(browser, 'bo', seed([[sandwich180, 1, { base: '00000000' }], [rump300, 1]],
    { [salesDoc]: { ...sales, report: { ...report, rows: [{ name: fish, qty: 100 }].concat(report.rows) } } }), 390);
  await L.waitFor(mixed, () => /Sales links \(3\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
  await linksOpen(mixed);
  ok(/^1 to link · 2 with a changed card · 1 linked · 1 left out$/.test(await L.txt(mixed, '.su-sales-count')) &&
    (await L.txt(mixed, '.su-sales-cover')).trim() === 'Most sold first. Linked so far: 45 % of dishes sold.', 'with a changed card in To link the cover line has no top N: ' + await L.txt(mixed, '.su-sales-cover'));
  const other = await warn(mixed, sarnie);
  ok(/\. The card says Topside steak, 180 g\. Check this link with Change\.$/.test(other) && !/was 150 g/.test(other),
    'a change made on another copy of the book file says the card now, with no was: ' + other);
  await mixed.context().close();

  // 9. The book's own look started before the sales links came in and was still running 20 seconds on: the cards are
  //    not said from it. Once it ends this phone looks once more (1 read), then says them
  const slow = await open(browser, 'bo', fixture, 390, { fakeSDK: { 'firebase-firestore.js': stallable }, init: () => { window.__fake = window.__fake || { mode: 'ok', writes: [], reads: [] }; window.__fake.stall = /book\/index/; } });
  await L.settle(slow, 300);
  const first = await indexReads(slow);
  await slow.clock.runFor(CARDS_WAIT);
  await L.settle(slow, 300);
  ok(first === 1 && (await L.txt(slow, cmd('sales-links'))).trim() === 'Sales links' && await indexReads(slow) === 1, 'while the earlier look runs, nothing is said and nothing more is read');
  await slow.evaluate(() => { window.__fake.stall = null; (window.__fake.stalled || []).forEach(f => f()); });
  await L.waitFor(slow, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
  ok(await indexReads(slow) === 2, 'the cards are said only after a look of this phone\'s own that started after the sales links (1 more read)');
  ok(slow.errors.length === 0, 'the slow look page has no browser errors ' + slow.errors.join(' | '));
  await slow.context().close();

  // 9b. The same slow look ends while the chef is on Prep: nothing is read with the order page closed, and opening it
  //     again looks once (1 read), then says the cards
  const away = await open(browser, 'bo', fixture, 390, { fakeSDK: { 'firebase-firestore.js': stallable }, init: () => { window.__fake = window.__fake || { mode: 'ok', writes: [], reads: [] }; window.__fake.stall = /book\/index/; } });
  await L.settle(away, 300);
  await away.clock.runFor(CARDS_WAIT);
  await L.settle(away, 300);
  await away.evaluate(() => { location.hash = '#/prep'; });
  await L.waitFor(away, () => !document.querySelector('[data-su="sales-links"]'));
  const closed = await indexReads(away);
  await away.evaluate(() => { window.__fake.stall = null; (window.__fake.stalled || []).forEach(f => f()); });
  await L.settle(away, 500);
  ok(await indexReads(away) === closed, 'the earlier look ends with the order page closed: nothing more is read');
  await away.evaluate(sup => { location.hash = '#/suppliers/' + sup; }, sid);
  await L.waitFor(away, () => /Sales links \(2\)/.test((document.querySelector('[data-su="sales-links"]') || {}).textContent || ''));
  ok(await indexReads(away) === closed + 1, 'back on the order page it looks once (1 read) and says the cards');
  ok(away.errors.length === 0, 'the page closed during the look has no browser errors ' + away.errors.join(' | '));
  await away.context().close();

  // 9c. The chef leaves before the 20 seconds are up and the earlier look ends while away: this phone's own look does
  //     not start with the page closed; opening the page again looks once (1 read), then says the cards
  const soon = await open(browser, 'bo', fixture, 390, { fakeSDK: { 'firebase-firestore.js': stallable }, init: () => { window.__fake = window.__fake || { mode: 'ok', writes: [], reads: [] }; window.__fake.stall = /book\/index/; } });
  await L.settle(soon, 300);
  await soon.evaluate(() => { location.hash = '#/prep'; });
  await L.waitFor(soon, () => !document.querySelector('[data-su="sales-links"]'));
  const gone = await indexReads(soon);
  await soon.evaluate(() => { window.__fake.stall = null; (window.__fake.stalled || []).forEach(f => f()); });
  await L.settle(soon, 500);
  await soon.clock.runFor(CARDS_WAIT);
  await L.settle(soon, 300);
  ok(await indexReads(soon) === gone, 'the earlier look ends before 20 seconds with the order page closed: nothing more is read');
  await soon.evaluate(sup => { location.hash = '#/suppliers/' + sup; }, sid);
  await L.waitFor(soon, () => /Sales links \(2\)/.test((document.querySelector('[data-su="sales-links"]') || {}).textContent || ''));
  ok(await indexReads(soon) === gone + 1, 'back on the order page it looks once (1 read) and says the cards');
  ok(soon.errors.length === 0, 'the page left early has no browser errors ' + soon.errors.join(' | '));
  await soon.context().close();

  // 10. A count that grows from one changes its word: the Steak Sandwich cheese, 1 slice to 2 slices
  const cheese = own('t-cheese', 'CHEESE SLICED', '2', 9, { pack: '20 slices', parUnit: 'packs', orderUnit: 'packs', factor: 1 });
  const slices = { name: sarnie, parts: [grams(topside, 165), { sid, iid: cheese.id, amount: 1, unit: 'slice', perOrder: 20, orderUnit: 'packs', catalogueKey: C.catalogKey(cheese) }] };
  const twoSlices = seed([[changed('steak-sandwich', 'Cheese', '2 slices'), 1]], { [salesDoc]: { ...sales, links: links.map(l => l.name === sarnie ? slices : l) } });
  twoSlices[F.key(['suppliers', sid])].items.push(cheese);
  const cp = await open(browser, 'bo', twoSlices, 390);
  await L.waitFor(cp, () => /Sales links \(1\)/.test(document.querySelector('[data-su="sales-links"]').textContent));
  await linksOpen(cp);
  ok(/\. Cheese is now 2 slices, was 1 slice\. Check this link with Change\.$/.test(await warn(cp, sarnie)), 'the cheese, 1 slice to 2 slices, is said: ' + await warn(cp, sarnie));
  ok(cp.errors.length === 0, 'the cheese page has no browser errors ' + cp.errors.join(' | '));
  await cp.context().close();
}
(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
