// Proof (13 Dec 2026, docs/sales-links-recipe-options/brief.md, "Smarter and easier"): Sales links puts the most sold
// dishes first and says how many reach 80 %, offers a saved link to the dish's other till names (only the words in
// brackets differ), and offers the trim another dish's link shows for the same supplier item. The 250 g and 500 g Rump
// cards are the book's own; the till names, the sales, the supplier items and the links are made up.
// cd tests && npm run prove -- sales-links-smarter --old <main before this change>
const F = require('../supplier-fixtures');
const C = require('../../js/supplier-sales-core.js');
module.exports = {
  title: 'Sales links: most sold first, the same link for a dish’s other till names, and the trim said before',
  asked: 'Make Sales links smarter and easier: biggest sellers first, the same link for a till name’s variations, and remember the trim.',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000), sid = 'northside';
    const base = F.items[0];
    const own = (id, name, extra) => ({ ...base, id, name, par: '2', aliases: [], source: { ...base.source, row: 7, name, par: '2' }, ...extra });
    const rump = own('t-rump', 'TEST RUMP STEAK', { pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 });
    const schnitzel = own('t-schnitzel', 'TEST CHICKEN SCHNITZEL', { pack: '30 pieces', parUnit: 'pieces', orderUnit: 'case', factor: 30 });
    const mexican = 'Chicken Parma (Special)(Mexican)', texan = 'Chicken Parma (Special)(Texan)', plain = 'Chicken Parma', kids = 'Chicken Parma (Kids)';
    const steak = '250g Rump', big = '500g Rump', soup = 'Soup of the Day', chips = 'Bowl of Chips';
    const report = { start, end, rows: [{ name: chips, qty: 24 }, { name: soup, qty: 2 }, { name: mexican, qty: 31 }, { name: texan, qty: 22 }, { name: plain, qty: 9 },
      { name: kids, qty: 11 }, { name: steak, qty: 40 }, { name: big, qty: 14 }] };
    // 500g Rump is linked already: 550 g as bought against its 500 g card, 10 % trim
    const bigLink = { name: big, parts: [{ sid, iid: rump.id, amount: 550, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(rump) }] };
    const salesDoc = F.key(['suppliersales', 'weekly']);
    const extra = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3600000, by: 'bo', links: [bigLink], report } });
    const cat = extra[F.key(['suppliers', sid])];
    cat.items = cat.items.concat([rump, schnitzel]);
    const su = n => '[data-su="' + n + '"]', part = n => '[data-sf="sales-' + n + '"][data-part="0"]';
    const form = () => L.txt(p, 'section[aria-labelledby="su-sales-link-title"]');
    const links = () => p.evaluate(k => ((window.__fake.dump()[k] || {}).links || []), salesDoc);
    const names = () => p.$$eval('.su-sales-link-row b', bs => bs.map(x => x.textContent));
    const show = sel => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);

    const p = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo, the head chef, opens Sales links', p, async () => {
      await p.click(su('sales-links'));
      await p.locator('.su-sales-link-row').first().waitFor({ state: 'visible', timeout: 6000 });
      await show('.su-sales-count');
    });
    await P.check('The most sold dish is first: 250g Rump (40 sold), and Soup of the Day (2 sold) is last', async () => {
      const n = await names();
      return n[0] === steak && n[1] === mexican && n[n.length - 1] === soup;
    });
    await P.check('One line says how far the links reach: 9 % of dishes sold, and the top 4 reach 80 %', async () =>
      /Most sold first\. Linked so far: 9 % of dishes sold\. Link or leave out the top 4 to reach 80 %\./.test(await L.txt(p, '.su-sales-cover') || ''));

    await P.step('Bo links Chicken Parma (Special)(Mexican): one chicken schnitzel a sale', p, async () => {
      await p.click(su('sales-link') + '[data-name="' + mexican + '"]');
      await p.locator(part('item')).waitFor({ state: 'attached', timeout: 6000 });
      await L.pick(p, part('item'), schnitzel.id);
      await p.locator(part('amount')).waitFor({ state: 'visible', timeout: 6000 });
      await p.fill(part('amount'), '1');
      await p.fill(part('unit'), 'pieces');
      await p.locator(part('unit')).blur();
      await show('[data-su="sales-save-link"]');
    });
    await P.step('Bo saves it: the book offers the other Chicken Parma till names', p, async () => {
      await p.click(su('sales-save-link'));
      await p.locator('.su-sales-alike').waitFor({ state: 'visible', timeout: 6000 });
      await show('#su-sales-status');
    });
    await P.check('Texan and plain Chicken Parma are offered, ticked; Kids is not (a serve size uses another amount)', async () => {
      const offered = await p.$$eval('[data-sf="sales-alike-tick"]', xs => xs.map(x => x.getAttribute('data-name') + (x.checked ? ' ticked' : '')));
      return offered.join(' | ') === texan + ' ticked | ' + plain + ' ticked' && /One sale uses 1 piece of TEST CHICKEN SCHNITZEL/.test(await L.txt(p, '.su-sales-alike'));
    });
    await P.check('Nothing is linked the same way until Bo taps', async () => (await links()).filter(l => /^Chicken Parma/.test(l.name)).length === 1);

    await P.step('Bo taps Link 2 the same way', p, async () => {
      await p.click(su('sales-alike'));
      await L.waitFor(p, () => /Linked the same way/.test(document.querySelector('#su-sales-status')?.textContent || ''), null, 6000);
      await show('#su-sales-status');
    });
    await P.check('One tap links Texan and plain Chicken Parma like the Mexican, with Undo; Kids stays to link', async () => {
      const all = await links(), mex = all.find(l => l.name === mexican);
      const same = n => { const l = all.find(x => x.name === n); return !!l && JSON.stringify(l.parts) === JSON.stringify(mex.parts); };
      return same(texan) && same(plain) && !all.some(l => l.name === kids) && await p.locator(su('sales-undo')).count() === 1;
    });

    await P.step('Bo links 250g Rump: its card fills the rump and asks trim or cooking loss', p, async () => {
      await p.click(su('sales-link') + '[data-name="' + steak + '"]');
      await p.locator('.su-trim').waitFor({ state: 'visible', timeout: 6000 });
      await show('.su-trim');
    });
    await P.check('The trim question offers 10 %, same as 500g Rump, with nothing chosen', async () => {
      const chips = await p.$$eval('.su-trim .chip', cs => cs.map(c => c.textContent + (c.getAttribute('aria-pressed') === 'true' ? ' (chosen)' : '')));
      return chips.join(' | ') === 'No trim | 10 %, same as 500g Rump | Add trim, in %';
    });
    await P.step('Bo taps 10 %, same as 500g Rump', p, async () => {
      await p.click(su('sales-trim-same'));
      await p.locator(part('amount')).waitFor({ state: 'visible', timeout: 6000 });
      await show('.su-trim');
    });
    await P.check('One tap: 250 g on the card + 10 % = 275 g as bought for one sale', async () =>
      await p.inputValue(part('amount')) === '275' && /250 g on the card \+ 10 % trim or cooking loss = 275 g as bought for one sale/.test(await form()));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
  }
};
