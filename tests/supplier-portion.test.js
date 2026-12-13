// Import portion map (head chef, 1 Dec 2026), the second choice on Link from the recipe cards since 14 Dec 2026: a synthetic
// protein workbook into Sales links. Made-up dishes and items only.
const L = require('./lib');
const F = require('./supplier-fixtures');
const X = require('./xlsx-fixture');
const { R, ok } = L.results();

const salesDoc = F.key(['suppliersales', 'weekly']);
const orderPrefix = F.key(['suppliers', 'northside', 'orders']) + '/';
const start = L.ymd(new Date(L.NOW - 7 * 86400000)), end = L.ymd(new Date(L.NOW - 86400000));
const report = { start, end, rows: [['Dish Stock', 40], ['Dish Case', 25], ['Dish Sauce', 100], ['Dish Partial', 5], ['Dish Other Stock', 8], ['Dish Unset', 3], ['Dish Fish', 10]].map(([name, qty]) => ({ name, qty })) };
const fixture = () => F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 60000, by: 'bo', links: [], report } });
const cmd = name => '[data-su="' + name + '"]';
const fld = name => '[data-sf="' + name + '"]';
const state = (p, key) => p.evaluate(k => window.__fake.dump()[k], key);
const orders = p => p.evaluate(prefix => Object.keys(window.__fake.dump()).filter(k => k.startsWith(prefix)).length, orderPrefix);
const text = async (p, sel) => (await L.txt(p, sel)).replace(/\s+/g, ' ');

function protein(stockQty, withSales) {
  return {
    name: 'protein.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: X.workbook([
      { name: 'Weekly Order', rows: [['Weekly Order']] },
      ...(withSales ? [{ name: 'Sales Import', rows: [['Product Name', 'Quantity']].concat(report.rows.map(r => [r.name, r.qty])) }] : []),
      { name: 'Portion Map', rows: [['Portion map'], [], [], [],
        ['Sales product name', 'Order item', 'Qty per sale', 'Partial recipe', 'Portion note', 'Sold'],
        ['Dish Stock', 'Stock Bag', stockQty, null, null, { formula: 'SUM(1,1)', value: 2 }],
        ['Dish Case', '250g Case Product', 1],
        ['Dish Unset', 'Unset Par', 0.2],
        ['Dish Partial', 'Stock Bag', 0.1, 'Yes'],
        ['Dish Fish', 'Fish (supplier product to confirm)', 0.17],
        ['Dish Sauce', 'Ignore'],
        [{ formula: 'IF(1,"","")', value: '' }, { formula: 'IF(1,"","")', value: '' }]] },
      { name: 'Order Settings', rows: [['Order settings'], [],
        ['Supplier item', 'Unit', 'Yield %', 'Pack size'],
        ['Stock Bag', 'kg', 1, null], ['250g Case Product', 'each', 1, 12], ['Unset Par', 'kg', 1, null], ['Fish (supplier product to confirm)', 'kg', 1, null]] }
    ])
  };
}

async function run(browser) {
  const p = await L.open(browser, '#/suppliers/northside', { who: 'bo', extra: fixture(), width: 390 });
  await p.locator(cmd('sales-links')).waitFor({ state: 'visible', timeout: 15000 });
  const ordersBefore = await orders(p);
  await p.click(cmd('sales-links'));
  await p.locator(cmd('portion-open')).waitFor({ state: 'visible' });
  ok(/^Link from the recipe cards$/.test((await p.locator(cmd('portion-open')).innerText()).trim()), 'the head chef finds Link from the recipe cards in Sales links');
  await p.click(cmd('portion-open'));
  await p.locator(cmd('portion-source') + '[data-v="workbook"]').waitFor({ state: 'visible' });
  ok(await p.getAttribute(cmd('portion-source') + '[data-v="cards"]', 'aria-pressed') === 'true', 'the page opens on the recipe cards; the workbook is the second choice');
  await p.click(cmd('portion-source') + '[data-v="workbook"]');
  await p.locator(cmd('portion-choose')).waitFor({ state: 'visible' });
  ok(/reads only its Portion Map and Order Settings/.test(await text(p, '#supplier-root')) && /Nothing is saved until you tap Save/.test(await text(p, '#supplier-root')),
    'Choose says what is read and that nothing is saved yet');
  await p.locator(fld('portion-file')).setInputFiles(protein(0.25));

  // The first import walks through each order item with its dishes
  await p.getByText('Set up · item 1 of 4', { exact: false }).waitFor();
  ok(await p.inputValue(fld('portion-item')) === 'northside:t-stock' && /Both in kg\./.test(await text(p, '.su-portion-item')),
    'Stock Bag is matched by name to the stock item and its units agree');
  ok(/Dish Stock · 0\.25 kg per sale · 40 sold/.test(await text(p, '.su-portion-dishes')) && /Dish Partial · 0\.1 kg per sale · 5 sold · partial recipe/.test(await text(p, '.su-portion-dishes')),
    'every dish that uses the item shows with its amount and sales');
  const other = fld('portion-extra') + '[data-n="Dish Other Stock"]';
  ok(await p.locator(other).count() === 1 && !await p.locator(other).isChecked(), 'a dish not in the map that shares a word is offered, not ticked');
  await p.check(other);
  await p.fill(fld('portion-extra-qty') + '[data-n="Dish Other Stock"]', '0.25');
  await p.keyboard.press('Tab');
  await p.click(cmd('portion-next'));
  await p.getByText('Set up · item 2 of 4', { exact: false }).waitFor();
  ok(await p.inputValue(fld('portion-item')) === '', 'an order item with no clear name match is never guessed');
  await L.pick(p, fld('portion-item'), 'northside:t-case');
  await p.locator(fld('portion-count')).waitFor({ state: 'visible' });
  ok(/How many pieces in one case/i.test(await text(p, '.su-portion-item')) && await p.getAttribute(fld('portion-count'), 'placeholder') === 'Your workbook: 12' && await p.inputValue(fld('portion-count')) === '',
    'an each item bought by the case asks for the count, with the workbook pack size only as a hint');
  await p.fill(fld('portion-count'), '12');
  await p.keyboard.press('Tab');
  await p.click(cmd('portion-next'));
  await p.getByText('Set up · item 3 of 4', { exact: false }).waitFor();
  ok(/has no order unit yet\. Set it in Manage catalogue first\./.test(await text(p, '.su-portion-item')), 'an item with no order unit is refused with the reason, units first');
  await p.click(cmd('portion-next'));
  await p.getByText('Set up · item 4 of 4', { exact: false }).waitFor();
  ok(await p.inputValue(fld('portion-item')) === '' && /still to confirm/.test(await text(p, '.su-portion-item')), 'an order item the map marks to confirm is never matched by name');
  await p.click(cmd('portion-check'));

  // The check: counts first, totals per supplier item, then one Save
  await p.getByText('Check · Your order draft is not changed.', { exact: false }).waitFor();
  const check = await text(p, '#supplier-root');
  ok(/3 to link · 1 to leave out · 3 stay in To link/.test(check), 'the check counts links, dishes left out and the rows that stay in To link: ' + check.slice(0, 160));
  ok(/Dish Unset.*no order unit yet/.test(check) && /Dish Partial.*partial recipe/.test(check) && /Dish Fish.*still to confirm/.test(check), 'each row left for review says why');
  ok(/TEST CASE PRODUCT 12 X 250G: 25 pieces = 2\.1 cases? last week/.test(check), 'the case item shows its week as pieces and cases');
  ok(/TEST STOCK 1KG BAG: 12 kg last week/.test(check), 'two dishes on one item add up: 40 × 0.25 kg and 8 × 0.25 kg');
  for (const width of [390, 768, 1280]) {
    await p.setViewportSize({ width, height: width === 768 ? 1024 : 844 });
    ok(!await L.overflow(p), width + ' px: the check fits without sideways scroll');
  }
  await p.setViewportSize({ width: 390, height: 844 });
  const save = p.locator(cmd('portion-save'));
  ok(/^Save 3 links, 1 left out$/.test((await save.innerText()).trim()), 'Save carries its counts');
  await save.click();
  await p.locator('#su-portion-status[role="status"]').waitFor();
  ok(/^Saved \d\d:\d\d\. 3 linked, 1 left out, 3 stay in To link\.$/.test((await L.txt(p, '#su-portion-status')).trim()), 'the message names what was saved');
  const saved = await state(p, salesDoc), byName = n => saved.links.find(l => l.name === n);
  ok(saved.v === 2 && saved.links.length === 4 && saved.report.rows.length === report.rows.length, 'one write of the sales document; the report is unchanged');
  const caseLink = byName('Dish Case').parts[0], otherLink = byName('Dish Other Stock').parts[0];
  ok(caseLink.iid === 't-case' && caseLink.amount === 1 && caseLink.unit === 'pieces' && caseLink.perOrder === 12 && otherLink.amount === 0.25 && otherLink.unit === 'kg' && !byName('Dish Sauce').parts.length,
    'links carry the item, the amount per sale, the count per case, the added dish and the ignore');
  ok(!byName('Dish Unset') && !byName('Dish Partial') && !byName('Dish Fish') && await orders(p) === ordersBefore, 'rows left for review are not linked, and no order is recorded');
  await p.click(cmd('portion-close'));
  await p.locator(cmd('sales-plan-open') + '[data-i="t-stock"]').waitFor({ state: 'visible' });
  ok(true, 'back on the order sheet, the linked item offers Plan order or prep');

  // A later import: matches come from the links, changes come first and are kept unless the chef chooses
  ok(await p.locator(cmd('portion-open')).isVisible(), 'back on the order sheet, Sales links stays open where the import started');
  await p.click(cmd('portion-open'));
  await p.click(cmd('portion-source') + '[data-v="workbook"]');
  await p.locator(fld('portion-file')).setInputFiles(protein(0.3));
  await p.getByText('Match ·', { exact: false }).waitFor();
  const match = await text(p, '#supplier-root');
  ok(/2 need attention · 2 of 4 matched/.test(match), 'a re-import opens on what needs attention, the rest folded: ' + match.slice(0, 220));
  await p.click(cmd('portion-check'));
  await p.getByText('Different from the book (1)', { exact: false }).waitFor();
  ok(/The book has 0\.25 kg of TEST STOCK 1KG BAG\. Your map has 0\.3 kg of TEST STOCK 1KG BAG\./.test(await text(p, '.su-portion-differ')) &&
    await p.getAttribute(cmd('portion-keep'), 'aria-pressed') === 'true' && await save.isDisabled(), 'a changed portion shows both numbers, Keep is chosen and nothing is saved by default');
  ok(/1 link not in your map stays? as it is/.test(await text(p, '#supplier-root')), 'a link the chef added that is not in the map is kept and counted');
  await p.click(cmd('portion-use'));
  ok(/^Save 0 links, 0 left out, 1 change$/.test((await save.innerText()).trim()), 'choosing the map counts the change on Save');
  // Another chef saves first: the save is refused and the choices are kept
  await p.evaluate(({ key }) => { const d = window.__fake.dump()[key]; window.__fake.write(key, Object.assign({}, d, { v: d.v + 1, at: d.at + 1000 })); }, { key: salesDoc });
  await save.click();
  await p.locator('#su-portion-status[role="alert"]').waitFor();
  ok(/changed on another device\. Load the latest/.test(await L.txt(p, '#su-portion-status')) && await p.getAttribute(cmd('portion-use'), 'aria-pressed') === 'true',
    'a second writer is not overwritten; the choice to use the map is kept');
  await p.click(cmd('portion-reload'));
  await L.waitFor(p, () => !document.querySelector('[data-su="portion-save"]')?.disabled);
  await save.click();
  await p.locator('#su-portion-status[role="status"]').waitFor();
  ok((await state(p, salesDoc)).links.find(l => l.name === 'Dish Stock').parts[0].amount === 0.3, 'after loading the latest, the change saves');
  ok(p.errors.length === 0, 'portion map import has no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // After the weekly report saves from the same workbook, one quiet line offers its portion map
  const weekly = await L.open(browser, '#/suppliers/northside', { who: 'bo', extra: fixture(), width: 390 });
  await weekly.locator(cmd('sales-import') + ':enabled').waitFor({ state: 'visible', timeout: 15000 });
  const [chooser] = await Promise.all([weekly.waitForEvent('filechooser'), weekly.click(cmd('sales-import'))]);
  await chooser.setFiles(protein(0.25, true));
  await weekly.locator(fld('sales-start')).waitFor({ state: 'visible' });
  await weekly.fill(fld('sales-start'), start);
  await weekly.fill(fld('sales-end'), end);
  await weekly.check(fld('sales-venue'));
  await weekly.click(cmd('sales-save'));
  await weekly.locator('.su-portion-hint').waitFor({ state: 'visible' });
  const hint = await text(weekly, '.su-portion-hint');
  ok(/This file also has a portion map: \d+ new links?, 1 to leave out\./.test(hint) && (await state(weekly, salesDoc)).links.length === 0,
    'after the weekly report saves, one quiet line counts what the portion map in the same file would change, and nothing is linked yet: ' + hint);
  await weekly.click(cmd('portion-from-report'));
  await weekly.getByText('Set up · item 1 of 4', { exact: false }).waitFor();
  ok(true, 'the line opens the workbook import with the same file already read');
  ok(weekly.errors.length === 0, 'weekly line has no browser errors ' + weekly.errors.join(' | '));
  await weekly.context().close();

  // Its address opens the import; a sous chef cannot import
  const direct = await L.open(browser, '#/suppliers/upload/portion', { who: 'bo', extra: fixture(), width: 390 });
  const opened = await direct.locator(cmd('portion-choose')).waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false);
  ok(opened, 'the address #/suppliers/upload/portion opens the workbook import' + (opened ? '' : ': ' + (await text(direct, 'main')).slice(0, 300)));
  await direct.context().close();
  const sous = await L.open(browser, '#/suppliers/northside', { who: 'sam', extra: fixture(), width: 390 });
  await sous.locator(cmd('sales-links')).waitFor({ state: 'visible', timeout: 15000 });
  await sous.click(cmd('sales-links'));
  await sous.locator('#su-sales-links').waitFor({ state: 'visible' });
  ok(!await sous.locator(cmd('portion-open')).count(), 'a sous chef sees no Link from the recipe cards');
  ok(sous.errors.length === 0, 'sous chef view has no browser errors ' + sous.errors.join(' | '));
  await sous.context().close();
}

(async () => {
  const browser = await L.start();
  try { await run(browser); }
  finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
