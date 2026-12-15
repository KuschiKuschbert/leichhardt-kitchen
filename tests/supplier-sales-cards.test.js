// Recipe cards fill the one-dish link in Sales links (step 2 of the sales links mix, head chef, 13 Dec 2026,
// docs/sales-links-recipe-options/brief.md). The cards are the book's own (js/data.js); the till names, the sales,
// the supplier items and the links are made up.
const L = require('./lib');
const F = require('./supplier-fixtures');
const C = require('../js/supplier-sales-core.js');
const { R, ok } = L.results();
const sid = 'northside';
const salesDoc = F.key(['suppliersales', 'weekly']);
const start = L.ymd(new Date(L.NOW - 7 * 86400000)), end = L.ymd(new Date(L.NOW - 86400000));
const base = F.items[0];
const own = (id, name, par, row, extra) => ({ ...base, id, name, par, aliases: [], source: { ...base.source, row, name, par }, ...extra });
const rump = own('t-rump', 'RUMP STEAK GRAIN FED', '5', 7, { pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 });
const ribs = own('t-ribs', 'TEST PORK RIBS', '3', 9, { pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 });
const schnitzel = own('t-schnitzel', 'CHICKEN SCHNITZEL BOUGHT IN', '2', 8, { pack: '30 pieces', parUnit: 'pieces', orderUnit: 'case', factor: 30 });
const steak = '250g Rump', big = '500g Rump', french = 'Chicken Schnitzel French', special = 'TEST HOUSE SPECIAL', bigger = '300g Rump Special', hostile = 'TEST HOSTILE CARD', small = 'TEST GLAZED RIBS - Small', pwnTill = 'TEST PWN GUESS';
const report = { start, end, rows: [{ name: steak, qty: 39 }, { name: big, qty: 12 }, { name: french, qty: 30 }, { name: special, qty: 5 }, { name: bigger, qty: 4 }, { name: hostile, qty: 3 }, { name: small, qty: 7 }, { name: pwnTill, qty: 2 }] };
// A card as a damaged in-book change could hold it (the head chef's changes come from Firestore): shown as words only
const P = 'Zz<i id="pwn"></i><img src=x onerror="window.__pwn=1">" data-pwn="1 \'Zz';
// 500 g Rump is linked already: 550 g of rump as bought a plate
const bigLink = { name: big, parts: [{ sid, iid: rump.id, amount: 0.55, unit: 'kg', perOrder: 1, orderUnit: 'kg', catalogueKey: C.catalogKey(rump) }] };
const sales = { v: 1, at: L.NOW - 60 * 1000, by: 'bo', links: [bigLink], report };
const cmd = name => '[data-su="' + name + '"]';
const part = (name, n = 0) => '[data-sf="sales-' + name + '"][data-part="' + n + '"]';
const linkOf = name => cmd('sales-link') + '[data-name="' + name + '"]';
const rowOf = (p, name) => p.locator('.su-sales-link-row').filter({ has: p.locator(linkOf(name)) });
const form = p => L.txt(p, 'section[aria-labelledby="su-sales-link-title"]');
// Save closes the form, or the test says what the form refused
const closed = async p => {
  await L.waitFor(p, () => !document.querySelector('#su-sales-link-title') || document.querySelector('#su-sales-link-problem.su-error'));
  const refused = await p.locator('#su-sales-link-problem.su-error').count() ? await L.txt(p, '#su-sales-link-problem') : '';
  if (refused) throw new Error('Save refused: ' + refused);
};
const saved = (p, name) => p.evaluate(([k, n]) => (window.__fake.dump()[k].links || []).find(l => l.name === n), [salesDoc, name]);

async function run(browser) {
  const fixture = F.fixture({ [salesDoc]: sales });
  const cat = fixture[F.key(['suppliers', sid])];
  cat.items = cat.items.concat([rump, schnitzel, ribs]);
  const p = await L.open(browser, '#/suppliers/' + sid, { who: 'bo', extra: fixture, width: 390 });
  await p.locator(cmd('sales-links')).waitFor({ state: 'visible' });
  await p.evaluate(P => window.LK_DATA.recipes.push({ id: 't-hostile', kind: 'main', name: 'TEST HOSTILE CARD', ingredients: [
    { q: '100 g', name: 'Rump ' + P, note: P }, { q: '[Qty]', name: 'Soon ' + P }, { q: '1 portion', name: 'House ' + P, link: 'x' }] },
    // the till calls it TEST GLAZED RIBS - Small; no card has that name, one card is likely
    { id: 't-ribs-card', kind: 'main', name: 'Smoky Test Glazed Ribs', ingredients: [{ q: '500 g', name: 'Pork ribs' }] },
    { id: 't-pwn-guess', kind: 'main', name: P + ' TEST PWN GUESS DISH', ingredients: [] }), P);
  await p.click(cmd('sales-links'));
  await rowOf(p, steak).waitFor({ state: 'visible' });

  // The list: a dish still to link says what its card says; a dish with no card is as before
  ok(/Recipe card: 250 g Rump and 1 more/.test(await rowOf(p, steak).innerText()) && !await rowOf(p, special).locator('.su-card-hint').count(),
    'a dish still to link says what its recipe card says, and a dish with no card has no card line');

  // One dish: the card fills the supplier item and waits for the trim answer before any amount
  await p.click(linkOf(steak));
  await p.locator('.su-card-line').first().waitFor({ state: 'visible' });
  // the 500 g Rump's link is the 500 g card's memory only (steak sizes, 15 Dec 2026): the 250 g finds the rump by name
  ok(/Recipe card: Rump \(120 days grain-fed, QLD\), 250 g/.test(await form(p)) && await p.inputValue(part('item')) === rump.id &&
    /Supplier item found by its name/.test(await form(p)) && !/linked for it before/i.test(await form(p)), 'the 250 g card line finds its item by name, never from the 500 g Rump’s link');
  ok(!await p.locator(part('amount')).count() && await p.locator(cmd('sales-save-link')).isDisabled() && /Answer trim or cooking loss to save/.test(await form(p)),
    'the card’s plate amount is not filled as the bought amount: no amount and Save off until trim is answered');
  ok(/Not counted here: Sea salt flakes \(no supplier item found\); Mushroom sauce and Chips and salad \(house recipes\)/.test(await form(p)),
    'the form names what the card does not count here: salt with no supplier item, and the house recipes');
  await p.click(cmd('sales-trim-none'));
  await p.locator(part('amount')).waitFor({ state: 'visible' });
  ok(await p.inputValue(part('amount')) === '250' && await p.inputValue(part('unit')) === 'g' && await p.locator(cmd('sales-trim-none')).getAttribute('aria-pressed') === 'true' &&
    /250 g on the card, no trim: 250 g as bought for one sale/.test(await form(p)) && await p.locator(cmd('sales-save-link')).isEnabled(),
    'No trim fills 250 g, shows the choice in ink, says the sum in words and turns Save on');
  ok(/39 sold x 250 g = 9\.75 kg in the sales week\. With 500g Rump, RUMP STEAK GRAIN FED comes to 16\.35 kg in the sales week/.test(await form(p)),
    'the sum adds the item’s whole week: the other dish already linked to it, with this one');
  await p.click(cmd('sales-trim-add'));
  await p.locator(part('trim')).waitFor({ state: 'visible' });
  await p.fill(part('trim'), '10');
  await L.waitFor(p, () => document.querySelector('[data-sf="sales-amount"][data-part="0"]')?.value === '275');
  ok(/250 g on the card \+ 10 % trim or cooking loss = 275 g as bought for one sale/.test(await form(p)), 'Add trim, 10 %, puts 10 % on top of the card: 275 g as bought');
  await p.click(cmd('sales-save-link'));
  await closed(p);
  const one = await saved(p, steak);
  ok(one && one.parts.length === 1 && one.parts[0].iid === rump.id && one.parts[0].amount === 275 && one.parts[0].unit === 'g' && one.parts[0].perOrder === 1000 &&
    Object.keys(one.parts[0]).sort().join() === 'amount,catalogueKey,iid,line,lineQ,orderUnit,perOrder,sid,unit' && one.parts[0].lineQ === '250 g',
    'the link saves 275 g of rump with the usual fields and the card line it came from (open item 21): ' + JSON.stringify(one.parts[0]));

  // A saved link is not filled over: Change shows what was saved, with the card for reference only
  await p.click(cmd('sales-all'));
  await p.locator(linkOf(steak)).waitFor({ state: 'visible' });
  ok(/Change/.test(await L.txt(p, linkOf(steak))), 'the linked dish shows Change in All dishes');
  await p.click(linkOf(steak));
  await p.locator(part('amount')).waitFor({ state: 'visible' });
  ok(await p.inputValue(part('amount')) === '275' && await p.inputValue(part('unit')) === 'g' && !await p.locator('.su-card-line').count() &&
    !await p.locator(cmd('sales-trim-none')).count() && /Recipe card 250 g Rump: Rump \(120 days grain-fed, QLD\), 250 g;/.test(await form(p)),
    'Change keeps the saved 275 g: the card shows for reference only and nothing is filled over it');
  await p.click(cmd('sales-close-link'));
  await p.click(cmd('sales-needs'));

  // A bare 1 on the card: no trim question, the unit is asked
  await p.click(linkOf(french));
  await p.locator('.su-card-line').first().waitFor({ state: 'visible' });
  ok(await p.inputValue(part('item')) === schnitzel.id && !await p.locator(cmd('sales-trim-none')).count() && await p.inputValue(part('amount')) === '1' &&
    await p.inputValue(part('unit')) === '' && /The card says 1 with no unit\. Type the unit, like pieces/.test(await form(p)),
    'a bare 1 on the card fills 1 schnitzel with no trim question and asks its unit');
  await p.click(cmd('sales-save-link'));
  await p.locator('#su-sales-link-problem').waitFor({ state: 'visible' });
  ok(/Type what one sale uses and its unit/.test(await L.txt(p, '#su-sales-link-problem')), 'Save without the unit is refused in the form');
  await p.fill(part('unit'), 'pieces');
  await p.locator(part('unit')).blur();
  await p.click(cmd('sales-save-link'));
  await closed(p);
  const two = await saved(p, french);
  ok(two && two.parts[0].amount === 1 && two.parts[0].unit === 'pieces' && two.parts[0].perOrder === 30, 'one schnitzel a plate saves with 30 pieces in a case from the catalogue');

  // No card has the name: the chef chooses one, and the card fills from the links saved before
  await p.click(linkOf(special));
  await p.locator('[data-sf="sales-card"]').waitFor({ state: 'attached' });
  ok(!await p.locator('.su-card-line').count() && /No recipe card has this name/.test(await form(p)), 'a dish with no card offers the cards to fill from, and fills nothing by itself');
  await L.pick(p, '[data-sf="sales-card"]', 'rump-500');
  await p.locator('.su-card-line').first().waitFor({ state: 'visible' });
  ok(/Recipe card: Rump \(120 days grain-fed, QLD\), 500 g/.test(await form(p)) && await p.inputValue(part('item')) === rump.id && /linked for it before/.test(await form(p)),
    'the chosen card fills the supplier item the same card line was linked to before');
  await p.click(cmd('sales-close-link'));

  // A size in the till name that differs from the card: the amount is the chef's to type
  await p.click(linkOf(bigger));
  await p.locator('[data-sf="sales-card"]').waitFor({ state: 'attached' });
  await L.pick(p, '[data-sf="sales-card"]', 'rump-250');
  await p.locator('.su-card-line').first().waitFor({ state: 'visible' });
  ok(/The till name says 300 g; the card says 250 g\. Type what one sale uses/.test(await form(p)) && await p.inputValue(part('amount')) === '' &&
    !await p.locator(cmd('sales-trim-none')).count(), 'a 300 g till name against the 250 g card leaves the amount for the chef to type');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the filled form has no sideways scroll at 390 px');
  await p.click(cmd('sales-close-link'));

  // The till's own name: a likely card is asked about, filled only on Yes, and a Small serve leaves the amount to the chef
  ok(/Looks like the Smoky Test Glazed Ribs card/.test(await rowOf(p, small).innerText()), 'a dish whose till name finds no card says which card it looks like');
  await p.click(linkOf(small));
  await p.locator('.su-card-ask').waitFor({ state: 'visible' });
  ok(/Is it the recipe card Smoky Test Glazed Ribs\?/.test(await form(p)) && !await p.locator('.su-card-line').count() && await p.inputValue(part('item')) === '' &&
    /Or fill from another card/.test(await form(p)), 'Link asks Is it the recipe card ...? and fills nothing until Yes, with another card still to choose');
  await p.click(cmd('sales-card-yes'));
  await p.locator('.su-card-line').first().waitFor({ state: 'visible' });
  ok(await p.inputValue(part('item')) === ribs.id && await p.inputValue(part('amount')) === '' && !await p.locator(cmd('sales-trim-none')).count() &&
    /The till name says Small\. The card is the usual serve: type what one small serve uses/.test(await form(p)) && !await p.locator('.su-card-ask').count(),
    'Yes fills the ribs from the card and leaves the amount of a Small serve to the chef, with no trim question');
  await p.fill(part('amount'), '300');
  await p.click(cmd('sales-save-link'));
  await closed(p);
  const ribLink = await saved(p, small);
  ok(ribLink && ribLink.parts.length === 1 && ribLink.parts[0].iid === ribs.id && ribLink.parts[0].amount === 300 && ribLink.parts[0].unit === 'g',
    'the Small serve saves 300 g of ribs, as the chef typed it');

  // Card words from a damaged in-book change show as words on the row, in the form and in its line picker, and add no markup
  await p.click(linkOf(hostile));
  await p.locator('[data-sf="sales-card-line"]').waitFor({ state: 'attached' });
  await L.pick(p, '[data-sf="sales-card-line"]', '0');
  await p.locator('.su-card-line').first().waitFor({ state: 'visible' });
  const pwn = await p.evaluate(() => ({ el: document.querySelectorAll('#pwn, [data-pwn], img[src="x"]').length, run: window.__pwn }));
  ok(pwn.el === 0 && pwn.run === undefined && /Recipe card: 100 g Rump Zz<i id="pwn">/.test(await L.txt(p, '.su-sales-link-list')) && /Rump Zz<i id="pwn">/.test(await form(p)),
    'recipe card words show as plain text on the row and in the form, with no markup added');
  await p.click(cmd('sales-close-link'));
  // the guessed card's name, on the row and in the question, is words too
  await p.click(linkOf(pwnTill));
  await p.locator('.su-card-ask').waitFor({ state: 'visible' });
  const pwnGuess = await p.evaluate(() => ({ el: document.querySelectorAll('#pwn, [data-pwn], img[src="x"]').length, run: window.__pwn }));
  ok(pwnGuess.el === 0 && pwnGuess.run === undefined && /Looks like the Zz<i id="pwn">/.test(await L.txt(p, '.su-sales-link-list')) && /Is it the recipe card Zz<i id="pwn">/.test(await form(p)),
    'a likely card’s name shows as plain text on the row and in the question, with no markup added');
  await p.click(cmd('sales-close-link'));
  ok(p.errors.length === 0, 'recipe card links have no browser errors ' + p.errors.join(' | '));
  await p.context().close();
}
(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
