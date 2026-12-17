// Sales planning is on for every chef (head chef, 1 Dec 2026), with no trial switch. Order from sales (council, 13 Dec
// 2026): the days from the cut-offs, On hand from the row, one question, then the answer. All supplier IDs, sales and
// quantities are synthetic.
const L = require('./lib');
const F = require('./supplier-fixtures');
const C = require('../js/supplier-sales-core.js');
const { R, ok } = L.results();
const item = F.items.find(i => i.id === 't-case');
const bag = F.items.find(i => i.id === 't-stock');
const sid = 'northside', iid = item.id;
const key = F.key(['suppliersales','weekly']);
const start = L.ymd(new Date(L.NOW - 7 * 86400000)), end = L.ymd(new Date(L.NOW - 86400000));
const week = F.key(['supplierSalesWeeks',start]);
const name = 'SAMPLE CUT PLATE', steak = 'SAMPLE STEAK PLATE';
const part = { sid, iid, amount: 1, unit: 'pieces', perOrder: 5, orderUnit: 'cases', catalogueKey: C.catalogKey(item) };
// 250 g a plate from a bag sold by the kg: the row counts On hand in kg, the link in grams
const grams = { sid, iid: bag.id, amount: 250, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(bag) };
const report = { start, end, rows: [{ name, qty: 25 }, { name: steak, qty: 14 }] };
const sales = { v: 1, at: L.NOW - 60 * 1000, by: 'bo', links: [{name,parts:[part]}, {name: steak, parts: [grams]}], report };
const cmd = name => '[data-su="' + name + '"]';
const plan = name => cmd('sales-plan-' + name);
const field = name => '[data-sf="sales-plan-' + name + '"]';
const qty = '[data-sf="qty"][data-i="' + iid + '"]';
const stock = id => '[data-sf="stock"][data-i="' + id + '"]';
const own = (name, id = iid) => plan(name) + '[data-i="' + id + '"]';
const prefix = F.key(['suppliers',sid,'orders']) + '/';
const csv = text => ({ name:'sales.csv',mimeType:'text/csv',buffer:Buffer.from(text) });
const currentOrders = p => p.evaluate(prefix => Object.keys(window.__fake.dump()).filter(k => k.startsWith(prefix)).length,prefix);
const answer = p => L.txt(p, '.su-plan-result');
async function run(browser) {
  const fixture = F.fixture({[key]:sales});
  const config = fixture[F.key(['config','main'])];
  config.kitSecs = [{id:'grill',name:'Grill'}];
  // Northside delivers tomorrow (ordered by 15:00 today, the clock is 14:00) and again in four days
  const tomorrow = (new Date(L.NOW).getDay() + 1) % 7;
  config.cutoffs = [{ id: 'northside', name: 'Northside Test Foods', dd: [tomorrow, (tomorrow + 3) % 7], at: 15 * 60, pre: 1, lead: 240 }];
  const p = await L.open(browser, '#/suppliers/'+sid, { who:'bo', extra:fixture,width:390 });
  await p.locator(qty).waitFor({ state: 'visible' });
  await p.locator(cmd('sales-links')).waitFor({ state: 'visible' });
  const initialOrders = await currentOrders(p);
  await p.evaluate(() => {
    window.publishedPeriods = [];
    document.addEventListener('lk-weekly-sales-saved', event => window.publishedPeriods.push(event.detail));
  });
  ok(!await p.evaluate(() => window.__fake.bill.some(e => e.path.includes('supplierSalesWeeks'))), 'ordinary supplier work reads zero planning weeks');
  await p.fill(qty, '6');
  ok(!await p.locator(cmd('sales-trial')).count() && (await p.locator(own('open')).innerText()).trim() === 'Sales plan', 'a linked item shows a quiet Sales plan with no trial switch (17 Dec 2026: the answer itself shows on the row once counted)');
  await p.click(cmd('sales-links'));
  await p.locator(plan('archive')).waitFor({ state: 'visible' });
  const archiveWords = (await p.locator(plan('archive')).innerText()).trim() + ' / ' + await L.txt(p, '.su-sales-links');
  ok(/^Add this week’s sales \//.test(archiveWords) && /For a guess day by day, import a report with daily sales\./.test(archiveWords) && !/planning week|trading dates|weekly totals/.test(archiveWords), 'Sales links says Add this week’s sales, in plain words (' + archiveWords.slice(0, 160).replace(/\s+/g, ' ') + ')');
  await p.click(plan('archive'));
  await L.waitFor(p, path => window.__fake.dump()[path]?.v === 1, week);
  ok(!await p.evaluate(() => window.publishedPeriods.length), 'enrolling an existing week leaves the upload reminder alone');

  // The g against kg trap: the row's 1.5 (kg) is 1500 g for a link in grams. This week has weekly totals only, so the row
  // cannot answer by itself and keeps the par top-up; it goes while the plan is open
  await p.fill(stock(bag.id), '1.5');
  const topUp = cmd('apply') + '[data-i="' + bag.id + '"]';
  await p.locator(topUp).waitFor({ state: 'visible' });
  await p.click(own('open', bag.id));
  await p.locator(field('expected')).waitFor({ state: 'visible' });
  ok(!await p.locator(topUp).count(), 'the par top-up leaves the row while Order from sales is open, so the row has one answer');
  const days = await L.txt(p, '.su-sales-row .su-sales-form');
  ok(/To last until the delivery on \w{3} \d{1,2} \w{3}: sales from today to \w{3} \d{1,2} \w{3}\./.test(days), 'the days to cover are said in words from the cut-offs: ' + days.slice(0, 120));
  ok(!await p.locator(field('until')).count() && !await p.locator(own('calculate', bag.id)).count(), 'no date boxes and no Calculate step when the cut-offs say the days');
  await p.fill(field('expected'), '5300');
  await p.locator(own('none', bag.id)).waitFor({ state: 'visible' });
  ok(/Anything else coming before \w{3} \d{1,2} \w{3}\?/.test(await L.txt(p, '.su-sales-row .su-sales-form')), 'the one question names the next delivery');
  await p.click(own('none', bag.id));
  await L.waitFor(p, () => /Order /.test(document.querySelector('.su-plan-result')?.textContent || ''));
  const kg = await answer(p);
  ok(/Order 3\.8 kg/.test(kg) && /1\.5 kg, your count/.test(kg) && /nothing, you said/.test(kg), 'On hand 1.5 kg counts as 1500 g against a 5300 g need: order 3.8 kg (' + kg.replace(/\s+/g, ' ').slice(0, 140) + ')');
  ok((await p.locator(own('use', bag.id)).innerText()).trim() === 'Use 3.8 kg in draft', 'Use says the amount it puts in the draft');
  await p.click(own('open', bag.id));
  ok(await p.locator(topUp).isVisible(), 'closing the plan brings the par top-up back');

  await p.click(own('open'));
  await p.locator(field('expected')).waitFor({ state: 'visible' });
  await p.fill(field('expected'),'18');
  await p.locator(own('type')).waitFor({ state: 'visible' });
  ok(/Count what is on hand first/.test(await answer(p)), 'a blank On hand asks for the count in the row, never takes it as 0');
  await p.fill(stock(iid), '6 pieces');
  await p.click(own('type'));
  await p.fill(field('incoming'),'2');
  await L.waitFor(p, () => /Order 2 cases/.test(document.querySelector('.su-plan-result')?.textContent || ''));
  ok(/Order 2 cases/i.test(await answer(p)), '18 pre-cut pieces less six on hand and two coming gives two cases of five, as you type');
  for (const width of [390,768,1280,1920]) {
    await p.setViewportSize({width,height:width===390 ? 844 : 1080});
    ok(!await L.overflow(p), width + ' px open Order from sales fits without sideways scrolling');
  }
  await p.setViewportSize({width:390,height:844});
  await p.click(own('use'));
  ok(await p.inputValue(qty)==='6' && await p.locator(own('keep')).isVisible(), 'plan asks before replacing the existing order');
  await p.click(own('keep'));
  await p.click(own('use'));
  await p.click(own('replace'));
  ok(/^2(?: cases?)?$/.test(await p.inputValue(qty)) && initialOrders === await currentOrders(p), 'Use in draft updates the chosen item only and leaves recorded orders intact');
  await p.click(own('prep'));
  await p.locator(field('section')).waitFor({state:'attached'});
  const sections = await p.locator(field('section')+' option').evaluateAll(options => options.map(x=>x.value).filter(Boolean));
  ok(sections.length>0,'configured prep sections are selectable');
  await L.pick(p, field('section'),sections[0]);
  await p.getByText('Check the kitchen minimum for this item.', {exact:false}).waitFor();
  await p.fill(field('expected'),'18');
  await p.fill(field('ready'),'6');
  await p.fill(field('minimum'),'20');
  // plain words (chef first, 15 Dec 2026): what the team usually sells, the sales need, prep minimum and Work out the prep
  const prepWords = await L.txt(p, '.su-sales-row .su-sales-form');
  ok(/You usually sell about [\d.]+ \w+ a week, going by (last week|the last \d+ weeks)\./.test(prepWords) && (await p.locator(own('calculate')).innerText()).trim() === 'Work out the prep' && !/Weekly average|[Ee]xpected demand|Calculate|standard/.test(prepWords), 'Tomorrow’s prep says what the team usually sells and Work out the prep, with no Weekly average, Expected demand or Calculate (' + prepWords.replace(/\s+/g, ' ').slice(0, 160) + ')');
  await p.click(own('calculate'));
  const got = await L.txt(p,'.su-plan-result');
  ok(/Get ready 14 pieces/i.test(got) && /Needed: 20 pieces \(the prep minimum\)\. Still usable: 6 pieces\./.test(got), 'Tomorrow considers the confirmed floor and usable pieces, and says so in words (' + got.replace(/\s+/g, ' ') + ')');
  await p.click(plan('recipe'));
  await p.getByRole('heading',{name:'Recipe prep for tomorrow'}).waitFor({state:'visible'});
  ok(await p.locator('[data-recipe-field="product"]').count()===1, 'made components use the recipe planning flow');
  await p.click(plan('recipe'));
  await p.click(own('open'));
  ok(!await p.locator(own('calculate')).count() && /^2(?: cases?)?$/.test(await p.inputValue(qty)), 'closing the item plan keeps the supplier draft');
  await p.evaluate(path => { location.hash = path; }, '#/suppliers/upload/sales/' + start + '/' + end);
  await L.waitFor(p, () => document.querySelector('#su-upload-report')?.textContent.includes('Report received for this week.'));
  ok(/^2(?: cases?)?$/.test(await p.inputValue(qty)), 'opening the weekly upload from a reminder keeps the planned supplier draft');
  const dated = csv('Product Name,Quantity,Trading Date\n'+name+',18,'+start+'\n'+name+',9,'+end+'\n'+steak+',14,'+start+'\n');
  await p.locator('[data-sf="sales-file"]').setInputFiles(dated);
  await p.locator('[data-sf="sales-start"]').waitFor({state:'visible'});
  await p.fill('[data-sf="sales-start"]',start);
  await p.fill('[data-sf="sales-end"]',end);
  await p.check('[data-sf="sales-venue"]');
  ok(!await p.locator(cmd('sales-read-dates')).count(), 'the trading dates are read from the first file pick, with no second pick');
  await p.locator(cmd('sales-week-only')).waitFor();
  await p.locator(cmd('sales-save')+':enabled').waitFor();
  await p.click(cmd('sales-save'));
  await L.waitFor(p, path => window.__fake.dump()[path]?.v === 2,week);
  const stored = await p.evaluate(path => window.__fake.dump()[path],week);
  const periods = await p.evaluate(() => window.publishedPeriods);
  ok(periods.length === 1 && periods[0].start === start && periods[0].end === end, 'an approved report signals its published period once to the personal reminder');
  ok(stored.days.length===3 && stored.report.rows.find(r => r.name === name).qty===27, 'the ordinary import preview retains entered dates and replaces the corrected week with its dated counts');
  await p.locator(own('open')).waitFor();
  await p.fill(stock(iid), '0 pieces');
  await p.click(own('open'));
  // Today only, as the chef chooses: Change days shows the two date boxes
  await p.click(own('days'));
  await p.fill(field('until'),F.today);
  await p.locator(field('until')).dispatchEvent('change');
  await p.click(own('none'));
  await L.waitFor(p, () => /Order 4 cases/.test(document.querySelector('.su-plan-result')?.textContent || ''));
  ok(/Order 4 cases/.test(await answer(p)) && /Sales from today to /.test(await L.txt(p, '.su-sales-row .su-sales-form')), 'dated demand uses the matching weekday and rounds 18 pieces once to four cases');
  await p.fill(stock(iid), '18 pieces');
  await L.waitFor(p, () => /Enough on hand/.test(document.querySelector('.su-plan-result')?.textContent || ''));
  ok(!await p.locator(own('use')).count(), 'a new On hand count answers again at once, and no shortfall cannot replace an existing supplier order');
  ok(p.errors.length===0,'planning has no browser errors '+p.errors.join(' | '));
  await p.context().close();
}
(async () => {
  const browser=await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(error=>{console.log(R.join('\n'));console.error(error);process.exit(1);});
