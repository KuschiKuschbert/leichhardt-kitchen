// A cook receives the hourly section match through the existing Prep line snapshot.
const assert = require('node:assert/strict');
const L = require('./lib');
const root = 'kitchens/' + L.PIN + '/';
const day = L.ymd(new Date(L.NOW)), items = root + 'days/' + day + '/items/';
const name = 'Lunch <b data-test-pot>pot</b>';
const config = Object.assign({}, L.seed()[root + 'config/main'], {kitSecs:[{id:'pans',name:'Pans'}]});
const hint = {day, text:name, station:'Pans', status:'matched', categories:['Soups']};
function line(text, prepChartHint) {
  return {text, prepChartHint, station:'Pans', qty:'', done:false, deleted:false, addedBy:'Ann', addedById:'ann', addedAt:L.NOW-5000};
}
async function tick(p, id) {
  await p.locator('#nbr-' + id + ' .nb-box').click();
  await L.waitFor(p, ref => window.__fake.dump()[ref]?.done === true, items + id);
}
(async () => {
  const b = await L.start();
  try {
    const extra = {[root+'config/main']:config, [items+'house']:line(name,hint), [items+'edited']:line('Set the pass',hint)};
    const p = await L.open(b,'#/prep',{who:'ann',extra});
    if (await p.locator('.ks-b[data-v="pans"]').isVisible()) await p.locator('.ks-b[data-v="pans"]').click();
    await p.locator('[data-p="tab"][data-v="Pans"]').click();
    await tick(p,'house');
    await tick(p,'edited');
    const records = await p.evaluate(()=>window.__fake.dump());
    const batch = records[root+'expiryBatches/'+records[items+'house'].expiryId];
    assert.equal(batch.category,'Soups'); assert.equal(batch.made,''); assert.equal(batch.storage,'unknown');
    assert.equal(records[items+'edited'].expiryId,undefined,'editing the source invalidates an hourly hint');
    await p.locator('.px-expiry > summary').click();
    await p.locator('[data-p="px-batch"]').filter({hasText:name}).waitFor();
    assert.equal(await p.locator('[data-test-pot]').count(),0,'source text is literal in the list and batch');
    assert.deepEqual(p.errors,[]);
    await p.context().close();
    const practice = await L.open(b,'#/prep',{who:'ann',settings:{practice:true},extra});
    if (await practice.locator('.ks-b[data-v="pans"]').isVisible()) await practice.locator('.ks-b[data-v="pans"]').click();
    await tick(practice,'house');
    assert.equal(await practice.evaluate(path => !!window.__fake.dump()[path].expiryId,items+'house'),false,'practice adds no physical stock');
    assert.equal(await practice.locator('.px-expiry').count(),0);
    assert.deepEqual(practice.errors,[]);
    await practice.context().close();
  } finally { await b.close(); }
  console.log('PASS live category hints, changed names, safe batch text and Practice isolation.');
})().catch(error=>{console.error(error);process.exit(1);});
