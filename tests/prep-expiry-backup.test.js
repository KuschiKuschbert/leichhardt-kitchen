// The owner's manual archive retains the physical links. Moving a PIN never replays historical stock actions.
const L = require('./lib');
const assert = require('node:assert/strict');
const source = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const old = L.ymd(new Date(L.NOW - 401 * 86400000)), today = L.ymd(new Date(L.NOW));
const tickAt = L.NOW - 401 * 86400000;
const id = old + '~batch-source~' + tickAt;
const closedId = old + '~other-tub~' + (tickAt + 1000);
const make = { sourceId:'batch-source', sourceDay:old, tickAt, name:'Soup', section:'Sauce', v:2, open:true, outcome:'',
  made:old, category:'Soups', storage:'freezer', useBy:'', bestBefore:'', qualityOn:'', checkOn:'', recheckOn:today,
  recheckNext:'', planDay:old, planId:'make-more', moreBefore:{created:true,planId:'',planDay:'',recheckOn:'',recheckNext:''},
  wasteDay:'', lastOp:'more', at:tickAt + 100000, by:'ann' };
const closed = {...make, sourceId:'other-tub', tickAt:tickAt + 1000, open:false, outcome:'discarded', wasteDay:old,
  recheckOn:'', planDay:'', planId:'', moreBefore:{}, lastOp:'discard', v:3};
const extra = {
  [source('expiryBatches',id)]: make, [source('expiryBatches',closedId)]: closed,
  [source('days',old,'items','batch-source')]: {text:'Soup',expiryId:id,done:true,doneAt:make.tickAt},
  [source('days',old,'items','other-tub')]: {text:'Soup',expiryId:closedId,done:true,doneAt:closed.tickAt},
  [source('days',old,'items','make-more')]: {text:'Soup',expiryPrep:true,done:false},
  [source('days',old,'items','unrelated')]: {text:'Unrelated older record'},
  [source('waste',old,'lines',closedId)]: {text:'Soup',expiryBatch:closedId,expiryVersion:3,amount:0.5,unit:'L'}
};
(async () => {
  const browser=await L.start();
  try {
    const p=await L.open(browser,'#/admin',{admin:true,extra});
    await L.adminTab(p,'tools');
    const download=p.waitForEvent('download');
    await p.click('[data-p="export"]');
    const chunks=[];
    for await (const chunk of await (await download).createReadStream()) chunks.push(chunk);
    const saved=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    assert.deepEqual(saved.expiryBatches.sort((a,b)=>a.id.localeCompare(b.id)), [{...make,id},{...closed,id:closedId}]);
    assert.deepEqual(saved.days[old].map(line=>line.id).sort(), ['batch-source','make-more','other-tub']);
    assert.deepEqual(saved.waste[old][0], {...extra[source('waste',old,'lines',closedId)],id:closedId});
    const next='4321';
    await p.fill('#a-newpin',next); await p.fill('#a-newpin2',next);
    await p.click('[data-p="move-pin"]'); await p.click('[data-p="move-pin"]');
    await L.waitFor(p,()=>!LK_PREP.state.moving && /Expiry batches need a reviewed recovery/.test(LK_PREP.state.moveMsg));
    assert.equal(await p.evaluate(()=>LK_PREP.state.pin),L.PIN);
    assert.deepEqual(await p.evaluate(prefix=>Object.keys(__fake.dump()).filter(k=>k.startsWith(prefix)), 'kitchens/'+next+'/'),[]);
    assert.deepEqual(p.errors,[]);
    await p.context().close();
    console.log('Owner Backup retains open and closed expiry history with its specific old Prep and Wastage rows. Move PIN stops before destination writes.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exit(1);});
