// Order a whole supplier from sales, step 1 (owner, 17 Dec 2026, docs/supplier-sales-order-options/brief.md). A linked
// row counted in On hand shows its own answer, From sales 0.5 kg · Use, with the working and a quiet Sales plan. Coming
// is asked once for the supplier and delivery, in the first linked row. Synthetic data only: Bo and Sam, TEST items.
const L = require('./lib');
const F = require('./supplier-fixtures');
const C = require('../js/supplier-sales-core.js');
const { R, ok } = L.results();
const sid = 'northside';
const item = F.items.find(i => i.id === 't-case'), bag = F.items.find(i => i.id === 't-stock');
const key = F.key(['suppliersales','weekly']);
const start = L.ymd(new Date(L.NOW - 7 * 86400000)), end = L.ymd(new Date(L.NOW - 86400000));
const cut = 'SAMPLE CUT PLATE', steak = 'SAMPLE STEAK PLATE';
const part = { sid, iid: item.id, amount: 1, unit: 'pieces', perOrder: 5, orderUnit: 'cases', catalogueKey: C.catalogKey(item) };
const grams = { sid, iid: bag.id, amount: 250, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(bag) };
const report = { start, end, rows: [{ name: cut, qty: 25 }, { name: steak, qty: 14 }] };
const sales = { v: 1, at: L.NOW - 60000, by: 'bo', links: [{ name: cut, parts: [part] }, { name: steak, parts: [grams] }], report };
const cmd = name => '[data-su="' + name + '"]';
const own = (name, id) => cmd('sales-plan-' + name) + '[data-i="' + id + '"]';
const stock = id => '[data-sf="stock"][data-i="' + id + '"]';
const qty = id => '[data-sf="qty"][data-i="' + id + '"]';
const coming = id => '[data-sf="sales-plan-rowcoming"][data-i="' + id + '"]';
const line = (p, id) => p.locator('.su-row[data-item="' + id + '"] .su-sales-row').innerText().then(t => t.replace(/\s+/g, ' ').trim());
const weekReads = p => p.evaluate(() => window.__fake.bill.filter(e => e.path.includes('supplierSalesWeeks')).length);
function fixture() {
  // One dated week: the cut plate sells 4, 4, 4, 4, 3, 3, 3 and the steak plate 2 a day
  const days = [];
  for (let k = 0; k < 7; k++) {
    const date = L.ymd(new Date(L.NOW - (7 - k) * 86400000));
    days.push({ date, name: cut, qty: k < 4 ? 4 : 3 }, { date, name: steak, qty: 2 });
  }
  const data = F.fixture({ [key]: sales, [F.key(['supplierSalesWeeks', start])]: { v: 1, at: L.NOW - 60000, by: 'bo', report, days } });
  // Northside delivers tomorrow (ordered by 15:00 today, the clock is 14:00) and again in three days
  const tomorrow = (new Date(L.NOW).getDay() + 1) % 7;
  data[F.key(['config','main'])].cutoffs = [{ id: 'northside', name: 'Northside Test Foods', dd: [tomorrow, (tomorrow + 3) % 7], at: 15 * 60, pre: 1, lead: 240 }];
  return data;
}
async function open(browser, o = {}) {
  const p = await L.open(browser, '#/suppliers/' + sid, Object.assign({ who: 'bo', extra: fixture(), width: 390 }, o));
  await p.locator(qty(bag.id)).waitFor({ state: 'visible' });
  await L.settle(p, 200);
  return p;
}

async function rows(browser) {
  const p = await open(browser);
  ok(await weekReads(p) === 0 && (await line(p, bag.id)) === 'Sales plan' && !await p.locator(cmd('sales-plan-use')).count(), 'before a linked item is counted: no week reads, the row has only a quiet Sales plan');
  await p.fill(stock(bag.id), '1.5');
  await p.locator(own('ask-none', bag.id)).waitFor({ state: 'visible' });
  const reads = await weekReads(p);
  ok(reads > 0 && reads <= 8, 'counting a linked item reads the sales weeks once, at most eight (' + reads + ')');
  const ask = await line(p, bag.id);
  ok(/Anything else coming before \w{3} \d{1,2} \w{3}\? Asked once for Northside Test Foods\./.test(ask) && await p.locator(cmd('sales-plan-ask-none')).count() === 1 && await p.locator(cmd('sales-plan-ask-some')).count() === 1,
    'Coming is asked once, in the first linked row, naming the next delivery and the supplier (' + ask.slice(0, 120) + ')');
  ok(!await p.locator(cmd('sales-plan-use')).count() && /Sales need 2 kg, have 1\.5 kg\. Answer Coming above\./.test(ask), 'no answer and no Use before Coming is answered');
  ok(!await p.locator(cmd('apply') + '[data-i="' + bag.id + '"]').count(), 'the par top-up gives way to the sales answer on a linked row');
  await p.fill(stock(item.id), '6 pieces');
  await L.waitFor(p, id => /Answer Coming at/.test(document.querySelector('.su-row[data-item="' + id + '"] .su-sales-row')?.textContent || ''), item.id);
  ok(/Sales need 16 pieces, have 6 pieces\. Answer Coming at TEST STOCK 1KG BAG first\./.test(await line(p, item.id)), 'another counted row says where to answer Coming, by the item’s name');
  ok(await weekReads(p) === reads, 'a second count reads nothing more');

  await p.click(own('ask-none', bag.id));
  await p.locator(own('use', item.id)).waitFor({ state: 'visible' });
  ok(await p.evaluate(() => document.activeElement.getAttribute('data-su')) === 'sales-plan-ask-change', 'after Nothing coming the focus lands on its Change');
  const bagLine = await line(p, bag.id), caseLine = await line(p, item.id);
  ok(/Coming before \w{3} \d{1,2} \w{3}: nothing else for Northside Test Foods\. Change/.test(bagLine) && /From sales 0\.5 kg · Use Need 2 kg, have 1\.5 kg\./.test(bagLine), 'the first row says Coming in words and answers: 2 kg less 1.5 kg is 0.5 kg (' + bagLine + ')');
  ok(/From sales 2 cases · Use Need 16 pieces, have 6 pieces\./.test(caseLine), '16 pieces less 6 on hand is 10, two cases of five (' + caseLine + ')');
  ok((await p.locator(own('use', item.id)).getAttribute('aria-label')) === 'Use 2 cases from sales for TEST CASE PRODUCT 12 X 250G', 'Use names the amount and the item for a screen reader');

  // Use with an amount already typed asks Keep or Replace in the row, as in the plan
  await p.fill(qty(item.id), '3');
  await p.click(own('use', item.id));
  await p.locator(own('keep', item.id)).waitFor({ state: 'visible' });
  ok(await p.inputValue(qty(item.id)) === '3', 'Use asks before replacing the amount typed');
  await p.click(own('replace', item.id));
  await L.waitFor(p, sel => /^2(?: cases?)?$/.test(document.querySelector(sel)?.value || ''), qty(item.id));
  ok(/In draft from sales: 2 cases\./.test(await line(p, item.id)) && !await p.locator(own('use', item.id)).count(), 'after Replace the row says it is in the draft from sales, with no second Use');
  ok(await p.evaluate(() => document.activeElement.getAttribute('data-sf')) === 'qty', 'the focus goes to the To order box it filled');

  // For some items: a Coming box on each counted row, in the On hand unit, answering as it is typed
  await p.click(own('ask-change', bag.id));
  await p.click(own('ask-some', bag.id));
  await p.locator(coming(bag.id)).waitFor({ state: 'visible' });
  ok(await p.evaluate(() => document.activeElement.getAttribute('data-sf')) === 'sales-plan-rowcoming', 'For some items puts the focus in the row’s Coming box');
  ok(/Coming \(kg\)/.test(await line(p, bag.id)) && /Need 2 kg, have 1\.5 kg, nothing coming\./.test(await line(p, bag.id)), 'the box is in On hand’s unit, and blank says nothing coming');
  await p.type(coming(bag.id), '1');
  await L.waitFor(p, id => /Enough on hand/.test(document.querySelector('.su-row[data-item="' + id + '"] .su-quick-answer')?.textContent || ''), bag.id);
  ok(/Enough on hand: need 2 kg, have 1\.5 kg, 1 kg coming\./.test(await line(p, bag.id)) && await p.evaluate(() => document.activeElement.getAttribute('data-sf')) === 'sales-plan-rowcoming',
    '1 kg coming answers at once, and the box keeps the caret');

  // Sales plan keeps the days, the need and Tomorrow's prep one tap from the row
  await p.click(own('open', bag.id));
  await p.locator(own('prep', bag.id)).waitFor({ state: 'visible' });
  ok(await p.locator(own('order', bag.id)).count() === 1, 'Sales plan opens the plan, with Tomorrow’s prep');
  await p.click(own('open', bag.id));
  await p.locator(own('ask-change', bag.id)).waitFor({ state: 'visible' });

  for (const width of [390, 768, 1920]) {
    await p.setViewportSize({ width, height: width === 390 ? 844 : 1080 });
    ok(!await L.overflow(p), width + ' px rows with the sales answers fit without sideways scrolling');
  }
  await p.setViewportSize({ width: 390, height: 844 });

  // Across the cut-off the delivery changes: Use refuses the old answer and Coming is asked again
  await p.click(own('ask-change', bag.id));
  await p.click(own('ask-none', bag.id));
  await p.locator(own('use', bag.id)).waitFor({ state: 'visible' });
  const before = await line(p, bag.id);
  await p.clock.fastForward(61 * 60000);
  await p.click(own('use', bag.id));
  await L.settle(p, 300);
  const after = await line(p, bag.id);
  ok(!(await p.inputValue(qty(bag.id))).trim() && /Anything else coming before/.test(after) && after !== before,
    'after the 15:00 cut-off Use fills nothing and Coming is asked again for the next delivery (' + after.slice(0, 80) + ')');
  ok(p.errors.length === 0, 'rows have no browser errors ' + p.errors.join(' | '));
  await p.context().close();
}

// A failed weeks read: no answer and no Use, and the par top-up stays
async function failed(browser) {
  const p = await open(browser, { failReads: 'supplierSalesWeeks' });
  await p.fill(stock(bag.id), '1.5');
  await L.waitFor(p, id => /Could not read the sales weeks/.test(document.querySelector('.su-row[data-item="' + id + '"] .su-sales-row')?.textContent || ''), bag.id);
  ok(!await p.locator(cmd('sales-plan-use')).count() && !await p.locator(cmd('sales-plan-ask-none')).count(), 'a failed read gives no answer, no Use and no Coming question');
  ok(await p.locator(cmd('apply') + '[data-i="' + bag.id + '"]').isVisible(), 'the par top-up stays when the sales cannot answer');
  ok(p.errors.length === 0, 'a failed read has no browser errors ' + p.errors.join(' | '));
  await p.context().close();
}

// An order already placed for this delivery: each counted row asks what is still coming
async function placed(browser) {
  const p = await open(browser, { who: 'sam' });
  await p.fill(qty(bag.id), '3');
  await p.click(cmd('review'));
  await L.waitFor(p, () => !!document.querySelector('[data-su="record"]:not([disabled])'), null, 10000);
  await p.click(cmd('record'));
  await L.waitFor(p, () => /Order recorded/.test(document.querySelector('#supplier-root')?.textContent || ''), null, 10000);
  await L.settle(p, 300);
  if (!await p.locator(stock(bag.id)).count()) { await p.evaluate(h => { location.hash = h; }, '#/suppliers/' + sid); await p.locator(stock(bag.id)).waitFor(); }
  await p.fill(stock(bag.id), '1.5');
  await p.locator(coming(bag.id)).waitFor({ state: 'visible' });
  const words = await line(p, bag.id);
  ok(/An order for \w{3} \d{1,2} \w{3} is already placed\. Each counted item asks what is still coming before/.test(words) && !await p.locator(cmd('sales-plan-ask-none')).count(),
    'with an order placed there is no Nothing coming: the first row says so (' + words.slice(0, 120) + ')');
  ok(/Still coming \(kg\)/.test(words) && /Type what is still coming, or 0\./.test(words) && !await p.locator(cmd('sales-plan-use')).count(), 'a blank Still coming is asked for, never taken as nothing');
  await p.type(coming(bag.id), '0');
  await p.locator(own('use', bag.id)).waitFor({ state: 'visible' });
  ok(/From sales 0\.5 kg · Use/.test(await line(p, bag.id)), '0 still coming answers 0.5 kg');
  ok(p.errors.length === 0, 'a placed order has no browser errors ' + p.errors.join(' | '));
  await p.context().close();
}

// A shared screen locks when left: the next cook never inherits Bo's Coming answer or his amounts
async function handover(browser) {
  const p = await open(browser, { deviceMode: 'shared', wait: 900 });
  await p.fill(stock(bag.id), '1.5');
  await p.click(own('ask-none', bag.id));
  await p.locator(own('use', bag.id)).waitFor({ state: 'visible' });
  await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
  await p.clock.fastForward(11 * 60000);
  await L.waitFor(p, () => !!LK_PREP.workLock() && !LK_PREP.privateAccess());
  await L.settle(p, 250);
  if (!await p.locator('#pf1').count()) { await p.locator('#supplier-root a[href="#/prep"]').click(); await L.settle(p, 250); }
  // Bo's count is held for him: Sam taps Not me twice to let it go, then types his own PIN
  await p.locator('[data-p="who-change"]').first().click(); await L.settle(p, 200);
  await p.locator('[data-p="who-change"]').first().click();
  await L.waitFor(p, () => !LK_PREP.workLock(), null, 5000); await L.settle(p, 300);
  await p.locator('.p-name[data-id="sam"]').click();
  await p.fill('#pf1', '1111');
  await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.who === 'sam', null, 8000);
  await p.evaluate(h => { location.hash = h; }, '#/suppliers/' + sid);
  await p.locator(stock(bag.id)).waitFor({ state: 'visible' });
  await p.fill(stock(bag.id), '1.5');
  await p.locator(own('ask-none', bag.id)).waitFor({ state: 'visible' });
  ok(!await p.locator(cmd('sales-plan-use')).count() && /Anything else coming before/.test(await line(p, bag.id)), 'after the idle lock, Sam is asked Coming again and sees no amount to Use until he answers');
  ok(p.errors.length === 0, 'the handover has no browser errors ' + p.errors.join(' | '));
  await p.context().close();
}

// After a failed read, counting more items never reads again: only Try again does
async function noRetry(browser) {
  const p = await open(browser, { failReads: 'supplierSalesWeeks' });
  const tries = () => p.evaluate(() => window.__fake.reads.filter(r => /supplierSalesWeeks/.test(r.path || r)).length);
  await p.type(stock(bag.id), '1.5');
  await L.waitFor(p, id => /Could not read the sales weeks/.test(document.querySelector('.su-row[data-item="' + id + '"] .su-sales-row')?.textContent || ''), bag.id);
  const first = await tries();
  await p.type(stock(bag.id), '0');
  await p.type(stock(item.id), '6 pieces');
  await L.settle(p, 300);
  ok(first >= 1 && await tries() === first, 'after a failed read, more counting tries no more reads (' + first + ' then ' + await tries() + ')');
  await p.context().close();
}

(async () => {
  const browser = await L.start();
  try { await rows(browser); await failed(browser); await placed(browser); await handover(browser); await noRetry(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error => { console.log(R.join('\n')); console.error(error); process.exit(1); });
