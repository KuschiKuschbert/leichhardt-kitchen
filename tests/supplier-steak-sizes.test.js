// Steak sizes from the cards (head chef, 15 Dec 2026, docs/supplier-sales.md "Steak sizes"): on Link from the recipe
// cards, the 250 g and 500 g Rump cards share a Rump line but each size is its own question, and a pre-cut steak of the
// card's weight links as 1 piece a sale, with the pieces in a carton from the catalogue and no trim. The till names,
// the sales and the supplier items are made up; the two Rump cards are the book's own (js/data.js).
const L = require('./lib');
const F = require('./supplier-fixtures');
const { R, ok } = L.results();
const sid = 'northside', salesDoc = F.key(['suppliersales', 'weekly']);
const start = L.ymd(new Date(L.NOW - 7 * 86400000)), end = L.ymd(new Date(L.NOW - 86400000));
const base = F.items[0];
function cut(id, name, factor) {
  return { ...base, id, name, par: '20', aliases: [], source: { ...base.source, row: 7, name, par: '20' }, pack: factor + ' pieces', parUnit: 'pieces', orderUnit: 'carton', factor };
}
const cut250 = cut('t-cut-250', 'RUMP STEAK 250G PORTION', 20), cut500 = cut('t-cut-500', 'RUMP STEAK 500G PORTION', 10);
const report = { start, end, rows: [{ name: '250g Rump', qty: 40 }, { name: '500G Rump', qty: 14 }] };
function seed() {
  const fixture = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3 * 86400000, by: 'bo', links: [], report } }), cat = fixture[F.key(['suppliers', sid])];
  cat.items = cat.items.concat([cut250, cut500]);
  return fixture;
}
const cmd = name => '[data-su="' + name + '"]';
const saved = p => p.evaluate(k => window.__fake.dump()[k], salesDoc);

async function run(browser) {
  const p = await L.open(browser, '#/suppliers/' + sid, { who: 'bo', extra: seed(), width: 390 });
  await p.locator(cmd('sales-links')).waitFor({ state: 'visible', timeout: 15000 });
  await L.waitFor(p, () => /Sales links \(\d+\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 20000);
  await p.click(cmd('sales-links'));
  await p.locator('.su-cards-line').waitFor({ state: 'visible', timeout: 20000 });
  await p.click(cmd('portion-open'));
  await p.locator(cmd('portion-cards-next') + ':enabled').waitFor({ timeout: 15000 });
  await p.click(cmd('portion-cards-next'));
  await p.getByText('Step 2 of 2: supplier items and trim', { exact: false }).waitFor();

  // one question for each size, each naming its own pre-cut steak
  const asks = await p.locator('section.su-portion-item:has([data-su="portion-line-yes"])').allInnerTexts();
  const rump = asks.filter(t => /^Rump \(120 days grain-fed, QLD\), \d+ g/.test(t));
  ok(rump.length === 2 && /, 250 g[\s\S]*250g Rump[\s\S]*Is it RUMP STEAK 250G PORTION\?/.test(rump[0]) && /, 500 g[\s\S]*500G Rump[\s\S]*Is it RUMP STEAK 500G PORTION\?/.test(rump[1]),
    'each steak size is its own question with its own pre-cut steak: ' + JSON.stringify(rump));
  ok(rump.every(t => /found by its name and weight\. Pre-cut: 1 piece a sale, no trim\./.test(t)), 'the question says it is one piece a sale, with no trim');
  while (await p.locator(cmd('portion-line-yes')).count()) {
    const before = await p.locator(cmd('portion-line-yes')).count();
    await p.click(cmd('portion-line-yes') + ' >> nth=0');
    await L.waitFor(p, n => document.querySelectorAll('[data-su="portion-line-yes"]').length < n, before);
  }
  await p.locator(cmd('portion-save') + ':enabled').waitFor();
  // the ready items are folded: open the fold to read them
  await p.click('section.su-portion details summary:has-text("supplier items ready")');
  const page = await p.locator('section.su-portion').innerText();
  ok(!await p.locator(cmd('portion-trim')).count() && !await p.locator('[data-sf="portion-ccount"]').count(), 'no trim and no carton count asked: the catalogue says 20 and 10 pieces');
  ok(/250g Rump 40 × 1 piece pre-cut, 250 g, on the cards/.test(page) && /500G Rump 14 × 1 piece pre-cut, 500 g, on the cards/.test(page), 'each dish says 1 piece pre-cut: ' + page.slice(0, 600));
  ok(/This week: 2 cartons as bought, from the cards\./.test(page) && /This week: 1\.4 cartons as bought, from the cards\./.test(page), 'the week in cartons: 40 of 20 and 14 of 10');
  await p.click(cmd('portion-save'));
  await L.waitFor(p, k => window.__fake.dump()[k].v === 2, salesDoc, 10000);
  const links = (await saved(p)).links;
  const parts = n => (links.find(l => l.name === n) || { parts: [] }).parts.map(x => [x.iid, x.amount, x.unit, x.perOrder, x.line]);
  ok(JSON.stringify(parts('250g Rump')) === JSON.stringify([[cut250.id, 1, 'pieces', 20, undefined]]) &&
    JSON.stringify(parts('500G Rump')) === JSON.stringify([[cut500.id, 1, 'pieces', 10, undefined]]), 'saved: 1 piece of each size’s own steak: ' + JSON.stringify(links));
  const wide = await L.overflow(p);
  ok(!wide, 'no sideways scroll at 390 px ' + (wide || ''));
  ok(p.errors.length === 0, 'no browser errors ' + p.errors.join(' | '));
  await p.context().close();
}
(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
