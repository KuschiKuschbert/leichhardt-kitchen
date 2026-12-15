// Link from the recipe cards (step 4, head chef 14 Dec 2026, docs/sales-links-recipe-options/brief.md): many dishes
// linked at once. Step 1 asks which card, one Yes for each dish or group of till names that differ only in brackets;
// step 2 asks once for each supplier item (its name match, trim, a serve size, a pack count), then one Save.
// The till names, the sales, the supplier items, the order and the links are made up; the cards are the book's own (js/data.js).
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
const topside = own('t-topside', 'TEST TOPSIDE STEAK', '3', 8, { pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 });
const roll = own('t-roll', 'TEST TURKISH ROLL', '2', 9, { pack: 'carton', parUnit: '', orderUnit: 'carton', factor: 0 });
const schnitzel = own('t-schnitzel', 'TEST CHICKEN SCHNITZEL', '2', 10, { pack: '30 pieces', parUnit: 'pieces', orderUnit: 'case', factor: 30 });
// A till name as a damaged export could hold it: shown in the fold of dishes that stay in To link
const H = 'Zz<i id="pwn"></i><img src=x onerror="window.__pwn=true">" data-pwn="x \'Zz';
const rows = [['Chicken Wings - Small', 53], ['TEST COLA', 44], ['250g Rump', 40], ['500g Rump', 14], ['Steak Sandwich (Lunch)', 9], ['Steak Sandwich (Dinner)', 6],
  ['Chicken Schnitzel French (Kids)', 7], ['TEST ODD ' + H, 2]].map(([name, qty]) => ({ name, qty }));
// 500g Rump is linked already: 0.55 kg as bought against its 500 g card, 10 % trim
const bigLink = { name: '500g Rump', parts: [{ sid, iid: rump.id, amount: 0.55, unit: 'kg', perOrder: 1, orderUnit: 'kg', catalogueKey: C.catalogKey(rump) }] };
const cmd = name => '[data-su="' + name + '"]';
const fld = name => '[data-sf="' + name + '"]';
const page = p => L.txt(p, 'section.su-portion');
const links = p => p.evaluate(k => window.__fake.dump()[k].links || [], salesDoc);
const pwned = p => p.evaluate(() => document.querySelectorAll('#pwn, [data-pwn], img[src="x"]').length + (window.__pwn ? 1 : 0));

async function run(browser) {
  const fixture = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 60 * 1000, by: 'bo', links: [bigLink], report: { start, end, rows } } });
  const cat = fixture[F.key(['suppliers', sid])];
  cat.items = cat.items.concat([rump, topside, roll, schnitzel]);
  // 3 kg of the rump ordered from Northside two days ago, inside the sales week
  fixture[F.key(['suppliers', sid, 'orders', 'previous'])].lines.push({ itemId: rump.id, name: rump.name, pack: rump.pack, qty: '3 kg', amount: 3, unit: 'kg', par: '5', parUnit: 'kg', source: rump.source, suggestion: '', stock: '' });
  const p = await L.open(browser, '#/suppliers/' + sid, { who: 'bo', extra: fixture, width: 390 });
  await p.locator(cmd('sales-links')).waitFor({ state: 'visible', timeout: 15000 });
  await p.click(cmd('sales-links'));
  await p.locator(cmd('portion-open')).waitFor({ state: 'visible' });

  // The way in: one line says what the cards can answer
  ok((await p.locator(cmd('portion-open')).innerText()).trim() === 'Link from the recipe cards' &&
    /^4 dishes look like a recipe card and 1 matches one by name\. Link them in one go\.$/.test(await L.txt(p, '.su-cards-line')),
    'Sales links offers Link from the recipe cards with what the cards can answer: ' + await L.txt(p, '.su-cards-line'));
  await p.click(cmd('portion-open'));
  await p.locator(cmd('portion-cards-next')).waitFor({ state: 'visible' });

  // Step 1: one question per likely card, most sold first; the brackets group asked once
  let text = await page(p);
  ok(/Link from the recipe cards/.test(text) && /3 of 3 to check · 1 matches a card by name · 2 stay in To link · 1 linked already/.test(text),
    'step 1 counts what to check, what matches by name, what stays and what is linked: ' + text.slice(0, 400));
  const asks = await p.$$eval('.su-card-ask h3', hs => hs.map(h => h.textContent));
  ok(asks.join(' | ') === 'Chicken Wings - Small | Steak Sandwich, 2 till names | Chicken Schnitzel French (Kids)', 'the questions run most sold first, the two Steak Sandwich till names as one: ' + asks.join(' | '));
  ok(/Is it the Steak Sandwich card\?/.test(text) && /Only the words in brackets differ: one Yes for all 2\./.test(text) && await p.locator(cmd('portion-card-yes')).nth(1).innerText() === 'Yes, all 2',
    'the group says why it is one question and its Yes counts the till names');
  ok(await pwned(p) === 0, 'a damaged till name shows as words only');

  // Not that card: Choose another, then none of them keeps it in To link
  await p.click(cmd('portion-card-other') + '[data-k^="g|chicken wings - small"]');
  await p.locator(fld('portion-card')).waitFor({ state: 'attached' });
  await L.pick(p, fld('portion-card'), '-');
  await L.waitFor(p, () => /Not a card: it stays in To link\./.test(document.querySelector('section.su-portion').textContent));
  ok(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-su') === 'portion-card-yes'), 'after an answer the next question’s Yes has the focus');
  await p.click(cmd('portion-card-yes'));
  await p.click(cmd('portion-card-yes'));
  await L.waitFor(p, () => !document.querySelector('.su-card-ask'));
  text = await page(p);
  ok(/All 3 checked/.test(text) && /Yes: the Steak Sandwich card\./.test(text) && /Yes: the Chicken Schnitzel French card\. Kids: you type the serve in step 2\./.test(text),
    'each answer folds to one line with the card it said yes to');
  await p.click(cmd('portion-cards-next'));
  await p.getByText('Step 2 of 2: supplier items and trim', { exact: false }).waitFor();

  // Step 2: a name match is asked once for every dish that uses the ingredient
  text = await page(p);
  ok(/4 to answer/.test(text) && /Topside steak/.test(text) && /On the card for Steak Sandwich \(Lunch\), Steak Sandwich \(Dinner\)/.test(text) && /Is it TEST TOPSIDE STEAK\?/.test(text) && /Is it TEST TURKISH ROLL\?/.test(text) && /Is it TEST CHICKEN SCHNITZEL\?/.test(text),
    'each ingredient found by its name is asked once, with the dishes that use it: ' + text.slice(0, 500));
  // the 500g Rump's link is the 500 g card's memory only (steak sizes, 15 Dec 2026): the 250 g card asks its rump by name
  ok(/Rump \(120 days grain-fed, QLD\), 250 g\s*On the card for 250g Rump\s*Is it RUMP STEAK GRAIN FED\?/.test(text), 'the 250 g Rump is asked by name, never filled from the 500g Rump: ' + text.slice(0, 300));
  ok(await p.locator(cmd('portion-save')).innerText() === 'Save 0 links' && await p.locator(cmd('portion-save')).isDisabled(), 'nothing can be saved before an answer');
  for (let n = 0; n < 4; n++) await p.click(cmd('portion-line-yes') + ' >> nth=0');
  await L.waitFor(p, () => !document.querySelector('[data-su="portion-line-yes"]'));
  ok(await p.locator(cmd('portion-trim') + '[data-v="10"]').innerText() === '10 %, same as 500g Rump', 'the rump’s trim is asked with the trim 500g Rump holds one tap away');
  await p.click(cmd('portion-trim') + '[data-v="10"]');
  await p.click(cmd('portion-trim') + '[data-k="northside:t-topside"][data-v="0"]');
  await p.fill(fld('portion-ccount'), '24');
  await p.keyboard.press('Tab');
  await L.waitFor(p, () => !!document.querySelector('[data-sf="portion-typed"]'));
  await p.fill(fld('portion-typed'), '1');
  await p.keyboard.press('Tab');
  await L.waitFor(p, () => /Nothing to answer/.test(document.querySelector('section.su-portion').textContent));
  text = await page(p);
  ok(/250 g on the 250g Rump card \+ 10 % = 275 g as bought\./.test(text), 'one trim answer shows its sum on the first card it covers');
  ok(/This week: 11 kg as bought, from the cards\. Ordered in the same days: 3 kg\./.test(text) && /That is 3\.7 times as much\. Check the amounts on the cards before you save\./.test(text),
    'the week from the cards is checked against what was ordered in the same days: ' + (text.match(/This week: [^.]*\.[^.]*\./) || [''])[0]);
  ok(await p.locator(cmd('portion-save')).innerText() === 'Save 4 links', 'Save counts the dishes ready: ' + await p.locator(cmd('portion-save')).innerText());
  await p.click(cmd('portion-hold'));
  ok(await p.getAttribute(cmd('portion-hold'), 'aria-pressed') === 'true' && await p.locator(cmd('portion-save')).innerText() === 'Save 3 links', 'Keep in To link holds the rump dish back');
  await p.click(cmd('portion-hold'));

  // Back keeps every answer
  await p.click(cmd('portion-back'));
  await p.locator(cmd('portion-cards-next')).waitFor({ state: 'visible' });
  ok(/All 3 checked/.test(await page(p)), 'Back to step 1 keeps the answers');
  await p.click(cmd('portion-cards-next'));
  await p.locator(cmd('portion-save') + ':enabled').waitFor();
  await p.click(cmd('portion-save'));
  await p.locator('#su-portion-status[role="status"]').waitFor();
  ok(/Saved \d\d:\d\d\. 4 linked, 3 stay in To link\./.test(await L.txt(p, '#su-portion-status')), 'the save says what it did: ' + await L.txt(p, '#su-portion-status'));
  const saved = await links(p), byName = name => saved.find(l => l.name === name);
  const parts = name => (byName(name) || { parts: [] }).parts.map(x => [x.iid, x.amount, x.unit, x.perOrder]).sort();
  ok(JSON.stringify(parts('250g Rump')) === JSON.stringify([['t-rump', 275, 'g', 1000]]), '250g Rump: 275 g of the rump as bought ' + JSON.stringify(parts('250g Rump')));
  ok(JSON.stringify(parts('Steak Sandwich (Lunch)')) === JSON.stringify([['t-roll', 1, 'pieces', 24], ['t-topside', 150, 'g', 1000]]) && JSON.stringify(parts('Steak Sandwich (Dinner)')) === JSON.stringify(parts('Steak Sandwich (Lunch)')),
    'both Steak Sandwich till names: 150 g of topside and 1 roll, 24 to the carton ' + JSON.stringify(parts('Steak Sandwich (Dinner)')));
  ok(JSON.stringify(parts('Chicken Schnitzel French (Kids)')) === JSON.stringify([['t-schnitzel', 1, 'pieces', 30]]), 'the Kids serve is the 1 piece typed, 30 to the case');
  ok(!byName('Chicken Wings - Small') && !byName('TEST COLA') && JSON.stringify(byName('500g Rump')) === JSON.stringify(bigLink) && saved.length === 5,
    'a dish answered None, one with no card and the link saved before are not changed');
  await p.click(cmd('portion-close'));
  await p.locator(cmd('portion-open')).waitFor({ state: 'visible' });
  ok(true, 'Back to supplier order returns to Sales links');
  ok(p.errors.length === 0, 'Link from the recipe cards has no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // The page at a tablet's and a kitchen screen's width has no sideways scroll
  for (const width of [768, 1280]) {
    const wide = await L.open(browser, '#/suppliers/' + sid, { who: 'bo', extra: fixture, width });
    await wide.locator(cmd('sales-links')).waitFor({ state: 'visible', timeout: 15000 });
    await wide.click(cmd('sales-links'));
    await wide.click(cmd('portion-open'));
    await wide.locator(cmd('portion-cards-next')).waitFor({ state: 'visible' });
    ok(await wide.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + ' px: no sideways scroll');
    await wide.context().close();
  }
}

(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
