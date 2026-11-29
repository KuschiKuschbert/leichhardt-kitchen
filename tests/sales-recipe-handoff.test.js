// A real recipe, a synthetic report and the normal Prep entry point.
const assert = require('node:assert/strict');
const L = require('./lib');
const F = require('./supplier-fixtures');

async function run(browser) {
  const daysAgo = days => L.ymd(new Date(L.NOW - days * 86400000));
  const report = {start:daysAgo(7),end:daysAgo(1),rows:[{name:'350 g Flank Steak',qty:20}]};
  const record = {report,v:1,at:L.NOW-3600000,by:'bo'};
  const fixture = F.fixture({
    [F.key(['suppliersales','weekly'])]: {...record,links:[]},
    [F.key(['supplierSalesWeeks',report.start])]: {...record,days:[]}
  });
  fixture[F.key(['config','main'])].kitSecs = [{id:'grill',name:'Grill',off:false}];
  const p = await L.open(browser,'#/suppliers/northside',{who:'bo',admin:true,extra:fixture});
  await p.click('[data-su="sales-links"]');
  await p.click('[data-su="sales-trial"]');
  await p.click('[data-su="sales-plan-recipe"]');
  const field = name => '[data-recipe-field="' + name + '"]';
  const action = name => '[data-recipe-action="' + name + '"]';
  await L.pick(p,field('product'),'350 g Flank Steak');
  await L.pick(p,field('ingredient'),'1');
  await p.click(action('include'));
  await L.pick(p,field('section'),'grill');
  await p.fill(field('count-0'),'12');
  await p.fill(field('ready'),'160');
  await p.click(action('calculate'));
  await p.getByText('Make 800 g',{exact:true}).waitFor();
  for (const width of [390, 768, 1280, 1920]) {
    await p.setViewportSize({width,height:width===1920?1080:844});
    assert.ok(!await L.overflow(p),'recipe prep fits at ' + width + ' px');
  }
  assert.equal(await p.evaluate(() => window.__fake.writes.some(batch=>batch.some(w=>w.path.includes('/items/')))),false);
  await p.click(action('add'));
  await p.locator('.p-sheet').waitFor();
  assert.equal(await p.inputValue('#p-text'),'Cowboy Butter');
  assert.equal(await p.inputValue('#p-qty'),'800 g');
  assert.equal(await p.evaluate(() => window.__fake.writes.some(batch=>batch.some(w=>w.path.includes('/items/')))),false);
  assert.deepEqual(p.errors,[]);
  await p.context().close();
  console.log('PASS sales trial: 12 flank steaks, 160 g ready, editable 800 g Cowboy Butter task for tomorrow; no automatic prep write');
}
(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exit(1);});
