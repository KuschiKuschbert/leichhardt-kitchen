// Smarter Sales links (head chef, 13 Dec 2026, docs/sales-links-recipe-options/brief.md, "Smarter and easier"):
// the most sold dishes first with how far the links reach, the same link for a dish's other till names, and the trim
// another dish's link shows. The till names, the sales, the supplier items and the links are made up; the 250 g and
// 500 g Rump cards are the book's own (js/data.js).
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
const schnitzel = own('t-schnitzel', 'TEST CHICKEN SCHNITZEL', '2', 8, { pack: '30 pieces', parUnit: 'pieces', orderUnit: 'case', factor: 30 });
// A till name as a damaged export could hold it: words only, wherever it shows (no digits, so it stays in the offer)
const H = 'Zz<i id="pwn"></i><img src=x onerror="window.__pwn=true">" data-pwn="x \'Zz';
const cola = 'TEST COLA', steak = '250g Rump', big = '500g Rump', mexican = 'TEST PARMA (Special)(Mexican)', texan = 'TEST PARMA (Special)(Texan)';
const kids = 'TEST PARMA (Kids)', plain = 'TEST PARMA', odd = 'TEST PARMA (' + H + ')', last = 'TEST AARDVARK';
const report = { start, end, rows: [{ name: cola, qty: 80 }, { name: steak, qty: 39 }, { name: mexican, qty: 20 }, { name: texan, qty: 14 }, { name: big, qty: 12 },
  { name: kids, qty: 6 }, { name: plain, qty: 3 }, { name: odd, qty: 2 }, { name: last, qty: 1 }] };
// 500g Rump is linked already: 0.55 kg as bought against its 500 g card, 10 % trim
const bigLink = { name: big, parts: [{ sid, iid: rump.id, amount: 0.55, unit: 'kg', perOrder: 1, orderUnit: 'kg', catalogueKey: C.catalogKey(rump) }] };
const sales = { v: 1, at: L.NOW - 60 * 1000, by: 'bo', links: [bigLink], report };
const cmd = name => '[data-su="' + name + '"]';
const part = (name, n = 0) => '[data-sf="sales-' + name + '"][data-part="' + n + '"]';
const linkOf = name => cmd('sales-link') + '[data-name="' + name.replace(/["\\]/g, '\\$&') + '"]';
const form = p => L.txt(p, 'section[aria-labelledby="su-sales-link-title"]');
const closed = async p => {
  await L.waitFor(p, () => !document.querySelector('#su-sales-link-title') || document.querySelector('#su-sales-link-problem.su-error'));
  const refused = await p.locator('#su-sales-link-problem.su-error').count() ? await L.txt(p, '#su-sales-link-problem') : '';
  if (refused) throw new Error('Save refused: ' + refused);
};
const links = p => p.evaluate(k => window.__fake.dump()[k].links || [], salesDoc);
const rowNames = p => p.$$eval('.su-sales-link-row b', bs => bs.map(b => b.textContent));
const pwned = p => p.evaluate(() => document.querySelectorAll('#pwn, [data-pwn], img[src="x"]').length + (window.__pwn ? 1 : 0));

async function run(browser) {
  const fixture = F.fixture({ [salesDoc]: sales });
  const cat = fixture[F.key(['suppliers', sid])];
  cat.items = cat.items.concat([rump, schnitzel]);
  const p = await L.open(browser, '#/suppliers/' + sid, { who: 'bo', extra: fixture, width: 390 });
  await p.locator(cmd('sales-links')).waitFor({ state: 'visible' });
  await p.click(cmd('sales-links'));
  await p.locator('.su-sales-link-row').first().waitFor({ state: 'visible' });

  // 1. Most sold first, and how far the links reach
  ok((await rowNames(p)).join(' | ') === [cola, steak, mexican, texan, kids, plain, odd, last].join(' | '),
    'To link runs from the most sold dish down, not by name: TEST AARDVARK, sold once, is last');
  ok(/Most sold first\. Linked so far: 6 % of dishes sold\. Link or leave out the top 3 to reach 80 %\./.test(await L.txt(p, '.su-sales-cover')),
    'one line says how much of the dishes sold the links count, and how many of the most sold still to link reach 80 %');
  await p.fill('[data-sf="sales-q"]', 'parma');
  await L.waitFor(p, () => document.querySelectorAll('.su-sales-link-row').length === 5);
  ok(/Linked so far: 6 % of dishes sold\.$/.test(await L.txt(p, '.su-sales-cover')), 'with a search typed the line says no top N: the list is not those dishes');
  await p.click('.ux-search:has([data-sf="sales-q"]) .ux-search-clear');
  await L.waitFor(p, () => document.querySelectorAll('.su-sales-link-row').length === 8);

  // 2. The same dish under another till name: offered after the save, never a serve size, linked only on the tap
  await p.click(linkOf(mexican));
  await p.locator(part('item')).waitFor({ state: 'attached' });
  await L.pick(p, part('item'), schnitzel.id);
  await p.locator(part('amount')).waitFor({ state: 'visible' });
  await p.fill(part('amount'), '1');
  await p.fill(part('unit'), 'pieces');
  await p.locator(part('unit')).blur();
  await p.click(cmd('sales-save-link'));
  await closed(p);
  await p.locator('.su-sales-alike').waitFor({ state: 'visible' });
  const offer = await L.txt(p, '.su-sales-alike');
  ok(/Link these the same way\?/.test(offer) && /Same till name as TEST PARMA \(Special\)\(Mexican\) but for the words in brackets\. One sale uses 1 piece of TEST CHICKEN SCHNITZEL\./.test(offer),
    'after the save, the other till names of the same dish are offered, with what one sale uses');
  const offered = await p.$$eval('[data-sf="sales-alike-tick"]', xs => xs.map(x => [x.getAttribute('data-name'), x.checked]));
  ok(offered.map(o => o[0]).join(' | ') === [texan, plain, odd].join(' | ') && offered.every(o => o[1]),
    'the offer names each other till name, ticked, and never TEST PARMA (Kids): a serve size uses another amount');
  ok((await links(p)).filter(l => /^TEST PARMA/.test(l.name)).length === 1, 'nothing is linked the same way until the chef taps');
  ok(await pwned(p) === 0 && (await L.txt(p, '.su-sales-alike')).indexOf('TEST PARMA (Zz<i id="pwn">') >= 0, 'a damaged till name in the offer shows as words, with no markup added');
  await p.locator('[data-sf="sales-alike-tick"]').nth(1).uncheck();
  await L.waitFor(p, () => /Link 2 the same way/.test(document.querySelector('[data-su="sales-alike"]').textContent));
  ok(await p.locator('[data-sf="sales-alike-tick"]').nth(1).evaluate(x => document.activeElement === x), 'unticking one keeps the box in focus and says Link 2');
  await p.click(cmd('sales-alike'));
  await L.waitFor(p, () => /Linked the same way/.test(document.querySelector('#su-sales-status')?.textContent || ''));
  const after = await links(p), mex = after.find(l => l.name === mexican);
  const same = n => { const l = after.find(x => x.name === n); return !!l && JSON.stringify(l.parts) === JSON.stringify(mex.parts); };
  ok(same(texan) && same(odd) && !after.some(l => l.name === plain || l.name === kids), 'one tap links the ticked till names with the same parts; the unticked one and Kids stay to link');
  ok(/Linked the same way: TEST PARMA \(Special\)\(Texan\) and TEST PARMA \(Zz<i id="pwn">/.test(await L.txt(p, '#su-sales-status')) &&
    await p.locator(cmd('sales-undo')).getAttribute('aria-label') === 'Undo: unlink ' + texan + ' and ' + odd, 'the status names what was linked, with Undo that says unlink');
  await p.click(cmd('sales-undo'));
  await L.waitFor(p, () => /Undone\. Not linked: /.test(document.querySelector('#su-sales-status')?.textContent || ''));
  const undone = await links(p);
  ok(!undone.some(l => l.name === texan || l.name === odd) && undone.some(l => l.name === mexican), 'Undo takes the two links back off and keeps the Mexican one');
  ok(/Linked so far: 18 % of dishes sold\. Link or leave out the top 2 to reach 80 %\./.test(await L.txt(p, '.su-sales-cover')), 'the line moves on as dishes are linked');

  // 3. The trim another dish's link shows for the same supplier item, one tap and never chosen for the chef
  await p.click(linkOf(steak));
  await p.locator(cmd('sales-trim-same')).waitFor({ state: 'visible' });
  const chips = await p.$$eval('.su-trim .chip', cs => cs.map(c => [c.textContent, c.getAttribute('aria-pressed')]));
  ok(chips.map(c => c[0]).join(' | ') === 'No trim | 10 %, same as 500g Rump | Add trim, in %' && chips.every(c => c[1] === 'false') && !await p.locator(part('amount')).count(),
    'the trim question offers 10 %, same as 500g Rump, with nothing chosen and no amount yet');
  await p.click(cmd('sales-trim-same'));
  await p.locator(part('amount')).waitFor({ state: 'visible' });
  ok(await p.inputValue(part('amount')) === '275' && await p.inputValue(part('trim')) === '10' && await p.locator(cmd('sales-trim-same')).getAttribute('aria-pressed') === 'true' &&
    await p.locator(cmd('sales-trim-add')).getAttribute('aria-pressed') === 'false' && /250 g on the card \+ 10 % trim or cooking loss = 275 g as bought for one sale/.test(await form(p)),
    'one tap puts 10 % on the 250 g card: 275 g as bought, the chip in ink and the sum in words');
  await p.click(cmd('sales-save-link'));
  await closed(p);
  const rumpLink = (await links(p)).find(l => l.name === steak);
  ok(rumpLink && rumpLink.parts[0].amount === 275 && rumpLink.parts[0].unit === 'g' && Object.keys(rumpLink.parts[0]).sort().join() === 'amount,catalogueKey,iid,line,lineQ,orderUnit,perOrder,sid,unit',
    'the link saves 275 g with the usual fields and its card line: the trim is worked out, never stored');
  ok(!await p.locator('.su-sales-alike').count(), 'a till name with no other till name of the same dish gets no offer');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll at 390 px');
  ok(p.errors.length === 0, 'smarter sales links have no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // A sous chef sees the order and the line, with nothing to link
  const sous = await L.open(browser, '#/suppliers/' + sid, { who: 'sam', extra: fixture, width: 390 });
  await sous.locator(cmd('sales-links')).waitFor({ state: 'visible' });
  await sous.click(cmd('sales-links'));
  await sous.locator('.su-sales-link-row').first().waitFor({ state: 'visible' });
  ok(/^Most sold first\. Linked so far: 6 % of dishes sold\.$/.test(await L.txt(sous, '.su-sales-cover')) && (await rowNames(sous))[0] === cola,
    'a sous chef sees the most sold first and how far the links reach, with no Link the top N');
  await sous.context().close();
}
(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
