// Weekly sales to supplier order, with a synthetic CSV and the Firebase stand-in only.
const L = require('./lib');
const F = require('./supplier-fixtures');
const { R, ok } = L.results();

const dish = 'TEST DISH, CASE PORTION';
const supplierId = 'northside';
const itemId = 't-case';
const salesDoc = F.key(['suppliersales', 'weekly']);
const orderPrefix = F.key(['suppliers', supplierId, 'orders']) + '/';
const fixture = {
  [orderPrefix + 'older']: undefined,
  [orderPrefix + 'previous']: undefined
};
// A cut from a case, 250 g a plate from a bag sold by the kg, and two drinks the kitchen does not order
const grams = 'TEST DISH, GRAMS FROM A BAG', drinks = ['TEST DRINK ONE', 'TEST DRINK TWO'];
const csv = { name: 'synthetic-sales.csv', mimeType: 'text/csv', buffer: Buffer.from('Product Name,Quantity\r\n"' + dish + '",25\r\n"' + grams + '",40\r\n' + drinks[0] + ',30\r\n' + drinks[1] + ',12\r\n') };
const daysSinceSunday = new Date(L.NOW).getDay() || 7;
const dateAgo = days => L.ymd(new Date(L.NOW - days * 86400000));
const start = dateAgo(daysSinceSunday + 6), end = dateAgo(daysSinceSunday);
const widths = [390, 768, 1280];
const root = '#supplier-root';
const qty = 'input[data-sf="qty"][data-i="' + itemId + '"]';
const untouched = 'input[data-sf="qty"][data-i="t-stock"]';
const action = name => '[data-su="' + name + '"]';
const field = name => '[data-sf="sales-' + name + '"]';
const part = name => field(name) + '[data-part="0"]';
const onItem = name => action('sales-' + name) + '[data-i="' + itemId + '"]';
const chip = action('filter') + '[data-f="sales"]';
const planOn = name => action('sales-plan-' + name) + '[data-i="' + itemId + '"]';
const state = (p, key) => p.evaluate(k => window.__fake.dump()[k], key);
const orders = p => p.evaluate(prefix => Object.entries(window.__fake.dump()).filter(([key]) => key.startsWith(prefix)), orderPrefix);
const weekDoc = F.key(['supplierSalesWeeks', start]);
// Reads of the planning weeks (the save's overlap check is one of them, so compare before and after)
const weekReads = p => p.evaluate(() => window.__fake.bill.filter(entry => entry.path.includes('supplierSalesWeeks')).length);
const salesReads = p => p.evaluate(key => window.__fake.bill.filter(entry => entry.path === key).map(entry => entry.kind), salesDoc);
const ready = p => p.locator(qty).waitFor({ state: 'visible', timeout: 15000 });

async function layout(p, stage, withSuggestion = false) {
  const sizes = {};
  for (const width of widths) {
    await p.setViewportSize({ width, height: width === 768 ? 1024 : 844 });
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.locator(untouched).waitFor({ state: 'visible' });
    sizes[width] = await p.evaluate(() => {
      const dock = document.querySelector('.su-order-actions').getBoundingClientRect();
      const bottom = Math.min(innerHeight, dock.top);
      const fits = element => {
        const rect = element.getBoundingClientRect();
        return rect.height > 0 && rect.top >= 0 && rect.bottom <= bottom;
      };
      const toolbar = document.querySelector('.su-toolbar');
      const find = toolbar.querySelector('[data-sf="q"]').getBoundingClientRect();
      const sales = toolbar.querySelector('[data-su="sales-links"]')?.getBoundingClientRect();
      return {
        rows: [...document.querySelectorAll('.su-row')].filter(fits).length,
        inputs: [...document.querySelectorAll('[data-sf="qty"]')].filter(fits).length,
        headerHeight: document.querySelector('.su-head').getBoundingClientRect().height,
        toolbarHeight: toolbar.getBoundingClientRect().height,
        linksBesideSearch: !!sales && sales.right <= innerWidth && sales.top < find.bottom && sales.bottom > find.top,
        // the room for words inside Find an item, past its padding (only "Ite" showed on a phone, 13 Dec 2026)
        findRoom: (q => { const cs = getComputedStyle(q); return find.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth); })(toolbar.querySelector('[data-sf="q"]'))
      };
    });
    const overflow = await L.overflow(p);
    ok(!overflow, width + ' px ' + stage + ': supplier order fits without sideways scroll' + (overflow ? ' (' + overflow + ')' : ''));
    if (withSuggestion) {
      const plan = p.locator(planOn('open'));
      await plan.scrollIntoViewIfNeeded();
      const target = await plan.boundingBox();
      ok(target && target.width >= 44 && target.height >= 44, width + ' px: Order from sales has a 44 px tap target');
    }
  }
  return sizes;
}

async function run(browser) {
  const p = await L.open(browser, '#/', { who: 'bo', extra: F.fixture(fixture), width: 390 });
  ok(!(await salesReads(p)).length, 'weekly sales are not read when the signed-in book opens at Home');
  await p.click('.wtop-who');
  await p.click('.wm a[href="#/suppliers"]');
  await ready(p);
  const before = await layout(p, 'before import');
  ok(!await p.locator(chip).count(), 'no With sales chip before a report is published');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click(qty);
  ok(await p.$eval(qty, input => document.activeElement === input), 'head chef can focus To order with one tap in the usual supplier sheet');
  await p.fill(qty, '1');
  await p.evaluate(() => {
    window.publishedPeriods = [];
    document.addEventListener('lk-weekly-sales-saved', e => window.publishedPeriods.push(e.detail));
  });
  const [fileChooser] = await Promise.all([p.waitForEvent('filechooser'), p.click(action('sales-import'))]);
  await fileChooser.setFiles(csv);
  await p.locator(field('start')).waitFor({ state: 'visible' });
  await p.fill(field('start'), start);
  await p.fill(field('end'), end);
  ok(!await p.locator(field('venue')).isChecked() && /Leichhardt/i.test(await L.txt(p, root)), 'CSV without venue metadata asks the chef to confirm this venue');
  await p.click(action('sales-save'));
  ok(/confirm the report is for Leichhardt/i.test(await L.txt(p, '#su-sales-status')) && !await state(p, salesDoc), 'a report with an unconfirmed venue is blocked before publication');
  await p.check(field('venue'));
  ok(await p.inputValue(field('start')) === start && await p.inputValue(field('end')) === end && !await state(p, salesDoc), 'the chef confirms both trading dates and sees an uncommitted report first');

  // A refused acknowledgement must leave the selected report available to retry.
  await p.evaluate(() => { window.__fake.deny = /\/suppliersales\/weekly$/; });
  await p.click(action('sales-save'));
  await L.waitFor(p, key => window.__fake.writes.some(batch => batch.some(write => write.path === key)), salesDoc);
  await p.locator('#su-sales-status[role="alert"]').waitFor({ state: 'visible' });
  ok(!await state(p, salesDoc) && await p.inputValue(field('start')) === start && await p.inputValue(field('end')) === end && await p.locator(field('venue')).isChecked(), 'failed publication keeps the report dates and venue confirmation for retry');
  ok(!await p.evaluate(() => publishedPeriods.length), 'file selection and a failed publication do not signal a received report');
  await p.evaluate(() => { window.__fake.deny = null; });
  await p.click(action('sales-save'));
  await L.waitFor(p, key => window.__fake.dump()[key]?.v === 1, salesDoc);
  await ready(p);
  const published = await state(p, salesDoc);
  ok(published.by === 'bo' && published.report.start === start && published.report.end === end && published.report.rows.length === 4 && published.report.rows.find(r => r.name === dish)?.qty === 25 && !published.links.length, 'publishing stores the confirmed dates and normalised count before any link');
  ok(await p.inputValue(qty) === '1' && await p.inputValue(untouched) === '' && !(await orders(p)).length, 'publishing never fills or replaces an order draft and writes no history');

  await p.click(action('sales-links'));
  const counts = await L.txt(p, '.su-sales-count');
  ok(/^4 to link · 0 linked · 0 left out$/.test(counts.trim()), 'Sales links counts every dish of the week, and the counts add up: ' + counts);
  ok(/To link\s*4/.test(await L.txt(p, action('sales-needs'))) && /All dishes\s*4/.test(await L.txt(p, action('sales-all'))), 'the two chips say To link and All dishes with their counts');
  // Opening Sales links reads the planning weeks once; wait for that read to be in
  await L.waitFor(p, () => /weeks? of sales saved|No weeks of sales/.test(document.querySelector('.su-sales-links')?.textContent || ''));
  const weeksAtLinks = await weekReads(p);

  // One dish, 250 g a plate from a bag sold by the kg. The old form kept the catalogue's 1 (kg in one kg) when the
  // unit became g, and Save refused "The conversion does not match those units."
  await p.getByRole('button', { name: 'Link ' + grams, exact: true }).click();
  ok(/Linking TEST DISH, GRAMS FROM A BAG\. Nothing saved yet\./.test(await L.txt(p, '.su-order-actions')) && !await p.locator(action('review')).count(),
    'the dock says a dish is being linked and nothing is saved yet, with no Review order a tap away');
  await L.pick(p, part('item'), 't-stock');
  ok(await p.inputValue(part('unit')) === 'kg' && !await p.locator(part('per-order')).count() && !await p.locator(part('order-unit')).count(),
    'choosing a supplier item fills its unit and asks no conversion the book knows');
  await p.click(action('sales-save-link'));
  const refusal = p.locator('.su-sales-form #su-sales-link-problem[role="alert"]');
  await refusal.waitFor({ state: 'visible' });
  ok(/Type what one sale uses and its unit/.test(await refusal.innerText()) && !await p.locator('#su-sales-status').count() &&
    await p.evaluate(() => document.activeElement?.id === 'su-sales-link-problem'), 'a refused Save says why beside Save, in the form, and takes the focus there');
  await p.fill(part('amount'), '250');
  await p.fill(part('unit'), 'g');
  await p.locator(part('unit')).dispatchEvent('change');
  ok(!await p.locator(part('per-order')).count(), 'grams against a kg order unit needs no conversion box');
  const sum = await L.txt(p, '.su-sales-sum');
  ok(/^40 sold x 250 g = 10 kg in the sales week\./.test(sum), 'the worked sum shows before Save: ' + sum);
  await p.click(action('sales-save-link'));
  await L.waitFor(p, key => window.__fake.dump()[key]?.v === 2, salesDoc);
  const bagLink = (await state(p, salesDoc)).links.find(l => l.name === grams)?.parts[0];
  ok(bagLink && bagLink.iid === 't-stock' && bagLink.amount === 250 && bagLink.unit === 'g' && bagLink.perOrder === 1000 && bagLink.orderUnit === 'kg',
    'the link saves 1000 g in one kg, worked out by the book');
  await L.settle(p, 300);
  ok(await weekReads(p) === weeksAtLinks, 'a links-only Save does not read the planning weeks again (' + weeksAtLinks + ' before, ' + await weekReads(p) + ' after)');

  await p.getByRole('button', { name: 'Link ' + dish, exact: true }).click();
  await L.pick(p, part('supplier'), 'west-bay');
  await L.pick(p, part('supplier'), supplierId);
  await L.pick(p, part('item'), itemId);
  await p.fill(part('amount'), '250');
  await p.fill(part('unit'), 'g');
  await p.locator(part('unit')).dispatchEvent('change');
  ok(/How many g in one case/.test(await L.txt(p, '.su-sales-part')) && !await p.locator(part('order-unit')).count(), 'grams against a case asks one question: how many g in one case');
  await p.fill(part('per-order'), '3000');
  ok(/That is about 2\.1 cases from Northside Test Foods\./.test(await L.txt(p, '.su-sales-sum')), 'the sum says the week in cases too');
  await p.click(action('sales-save-link'));
  await L.waitFor(p, key => window.__fake.dump()[key]?.v === 3, salesDoc);
  await ready(p);
  const periods = await p.evaluate(() => publishedPeriods);
  ok(periods.length === 1 && periods[0].start === start && periods[0].end === end,
    'only the confirmed report signals its trading dates, and saving a link sends no report signal');
  const linked = await state(p, salesDoc);
  const link = linked.links.find(l => l.name === dish), product = link?.parts[0];
  ok(link?.name === dish && product?.sid === supplierId && product.iid === itemId && product.amount === 250 && product.unit === 'g' && product.perOrder === 3000 && /^cases?$/.test(product.orderUnit), 'saved link contains stable supplier and product IDs and the confirmed portion and case conversion');
  ok(!(await orders(p)).length && await p.inputValue(qty) === '1', 'saving a link never orders anything or changes a typed amount');

  // Leave out several at once: tick the drinks, one Save, then Undo puts them back
  for (const d of drinks) await p.check('[data-sf="sales-tick"][data-name="' + d + '"]');
  ok(/2 dishes ticked\. Nothing saved yet\./.test(await L.txt(p, '.su-order-actions')), 'ticked dishes show in the dock wherever the list is scrolled');
  await p.click(action('sales-leave'));
  await L.waitFor(p, key => window.__fake.dump()[key]?.v === 4, salesDoc);
  const left = await state(p, salesDoc);
  ok(drinks.every(d => left.links.some(l => l.name === d && !l.parts.length)) && left.links.length === 4, 'Leave out 2 saves both drinks as left out in one save');
  await p.locator(action('sales-undo')).waitFor({ state: 'visible' });
  ok(/Left out: TEST DRINK ONE and TEST DRINK TWO\./.test(await L.txt(p, '#su-sales-status')) && /Nothing to link · 2 linked · 2 left out/.test(await L.txt(p, '.su-sales-count')),
    'the status names the dishes left out and the counts move');
  await p.click(action('sales-undo'));
  await L.waitFor(p, key => window.__fake.dump()[key]?.v === 5, salesDoc);
  const back = await state(p, salesDoc);
  ok(back.links.length === 2 && !back.links.some(l => drinks.includes(l.name)) && /Put back: TEST DRINK ONE and TEST DRINK TWO\./.test(await L.txt(p, '#su-sales-status')),
    'Undo puts the two links back as they were, by name');
  const linksToggle = p.locator(action('sales-links'));
  if (await linksToggle.getAttribute('aria-expanded') === 'true') await linksToggle.click();

  const readsBeforeRefresh = (await salesReads(p)).length;
  await p.click(action('refresh'));
  await L.waitFor(p, ({ key, count }) => window.__fake.bill.filter(entry => entry.path === key).length > count, { key: salesDoc, count: readsBeforeRefresh });
  await ready(p);
  const planOpen = p.locator(planOn('open'));
  await planOpen.waitFor({ state: 'visible' });
  ok(await p.inputValue(qty) === '1', 'refreshing the supplier sheet keeps the original draft');
  // Sales planning is the only sales view on the sheet (head chef, 1 Dec 2026: "Everything else is just too loud")
  ok(!await p.locator(onItem('use')).count() && !await p.locator(onItem('calc')).count() && !await p.locator(chip).count() && !await p.locator(action('sales-trial')).count(),
    'no weekly suggestion line, no With sales chip and no Try sales planning switch');
  ok((await state(p, weekDoc))?.report?.start === start, 'publishing the report put its week into the planning history without a trial switch');
  const after = await layout(p, 'after linking', true);
  for (const width of widths) {
    const first = before[width], next = after[width];
    console.log(width + ' px full-app counts before and after linking: ' + first.rows + ' → ' + next.rows + ' complete rows, ' + first.inputs + ' → ' + next.inputs + ' visible To order fields');
  }
  ok(after[390].linksBesideSearch && Math.abs(after[390].headerHeight - before[390].headerHeight) <= 1 &&
    Math.abs(after[390].toolbarHeight - before[390].toolbarHeight) <= 1, 'phone sales links share the item search row without adding height');
  ok(after[390].findRoom >= 100, 'beside Sales links on a phone, Find an item keeps at least 100 px for its words: ' + Math.round(after[390].findRoom) + ' px');
  ok(after[390].inputs >= Math.min(before[390].inputs, 1), 'weekly sales keep the first visible To order field in the phone workspace');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.fill(qty, '3');
  await p.click(action('review'));
  const record = p.locator(action('record') + ':enabled');
  await record.waitFor({ state: 'visible' });
  ok(/^3 cases?$/.test(await L.txt(p, '.su-review .su-lines strong')) && !(await orders(p)).length, 'review shows the draft amount and writes no order history');
  await record.click();
  await L.waitFor(p, prefix => Object.keys(window.__fake.dump()).some(key => key.startsWith(prefix)), orderPrefix, 10000);
  const recorded = await orders(p);
  const line = recorded[0][1].lines[0];
  ok(recorded.length === 1 && recorded[0][1].lines.length === 1 && line.itemId === itemId && line.amount === 3 && /^cases?$/.test(line.unit), 'Record order placed writes exactly one history snapshot using the chosen quantity');
  await ready(p);
  await p.reload();
  await ready(p);
  await p.locator(planOn('open')).waitFor({ state: 'visible' });
  await p.locator('[data-item="' + itemId + '"] .su-last').getByText(/^3 cases?$/).waitFor({ state: 'visible' });
  ok((await state(p, salesDoc))?.v === 5 && (await orders(p)).length === 1, 'reopening the book reads the saved report and link and retains the recorded order');
  await L.settle(p, 300);
  const weeksBefore = await weekReads(p), planOpen2 = p.locator(planOn('open'));
  ok(!weeksBefore, 'the planning weeks are not read until a chef asks for a plan');
  await planOpen2.scrollIntoViewIfNeeded();
  await planOpen2.click();
  await p.locator('[data-sf="sales-plan-expected"]').waitFor({ state: 'visible' });
  ok(await weekReads(p) === 1 && await p.locator('[data-sf="sales-plan-expected"]').isVisible(), 'one tap on Order from sales reads the planning weeks once and opens the plan');
  await planOpen2.click();
  ok(!await p.locator('[data-sf="sales-plan-expected"]').count() && await weekReads(p) === 1, 'Close folds it again with no further read');
  ok(p.errors.length === 0, 'head chef sales journey has no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  const savedFixture = F.fixture({ ...fixture, [salesDoc]: back });
  const sous = await L.open(browser, '#/suppliers/northside', { who: 'sam', extra: savedFixture, width: 768, height: 1024 });
  await ready(sous);
  await sous.locator(planOn('open')).waitFor({ state: 'visible' });
  ok((await salesReads(sous)).join() === 'lite-get', 'supplier order reads one shared weekly sales document on demand');
  ok(!await weekReads(sous), 'opening Supplier order reads no planning weeks');
  ok(!await sous.locator(action('sales-import')).count() && !await sous.locator(action('sales-save-link')).count(), 'sous chef can plan without access to publish reports or save links');
  // the rules refuse a sous chef's link saves, so Sales links shows the dishes with no ticks, Leave out or Link
  await sous.locator(action('sales-links')).click();
  await sous.locator('.su-sales-link-row').first().waitFor({ state: 'visible' });
  ok(!await sous.locator('[data-sf="sales-tick"]').count() && !await sous.locator(action('sales-leave')).count() && !await sous.locator(action('sales-link')).count(),
    'sous chef sees the dishes in Sales links with no ticks, Leave out or Link, which the rules refuse them');
  ok(sous.errors.length === 0, 'sous chef sales journey has no browser errors ' + sous.errors.join(' | '));
  await sous.context().close();

  const otherVenue = await L.open(browser, '#/suppliers/northside', {
    who: 'bo', extra: savedFixture,
    init: () => Object.defineProperty(window, 'LK_SUPPLIER_SALES_ENABLED', { get: () => false, set() {} })
  });
  await ready(otherVenue);
    ok(!await otherVenue.locator(action('sales-import')).count() && !await otherVenue.locator(planOn('open')).count() &&
    !(await salesReads(otherVenue)).length, 'a venue outside the pilot keeps manual supplier ordering and reads no sales data');
  await otherVenue.context().close();

  const staff = await L.open(browser, '#/suppliers/northside', { who: 'ann', extra: savedFixture });
  await staff.getByText('Chef access needed', { exact: true }).waitFor({ state: 'visible' });
  ok(!await staff.locator(qty).count() && !await staff.locator(planOn('open')).count() && !await staff.evaluate(key => window.__fake.reads.includes(key), salesDoc), 'ordinary staff see the existing chef access gate with no sales read or controls');
  ok(staff.errors.length === 0, 'staff access check has no browser errors ' + staff.errors.join(' | '));
  await staff.context().close();
}

(async () => {
  const browser = await L.start();
  try { await run(browser); }
  finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
