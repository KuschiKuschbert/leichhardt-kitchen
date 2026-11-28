// Release-runner checks use an empty stand-in and HTTP stubs. No live service account or query is used.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
(async () => {
  const { expiryChecks, prepareExpiryQueries } = await import('../scripts/ping-index.mjs');
  const paths=[], where=(...args)=>['where',...args];
  function query(parts) {
    return {
      doc:id=>({id}), where:(...args)=>query([...parts,where(...args)]), orderBy:id=>query([...parts,['orderBy',id]]),
      startAfter:ref=>query([...parts,['startAfter',ref.id]]), limit:n=>query([...parts,['limit',n]]),
      get:async()=>{paths.push(parts);return {};}
    };
  }
  const checks=expiryChecks(query([]),'__name__');
  const noAdmin=()=>{throw new Error('Existing indexes require no administrative permissions.');};
  await prepareExpiryQueries(checks,noAdmin);
  const expected=[[where('open','==',true)], [where('at','>=',0)]];
  for(const [op,names] of [['==','__index_probe_current__'],['in',['__index_probe_current__','__index_probe_previous__']]]) {
    const common=[where('section',op,names),where('open','==',true),['orderBy','__name__']];
    expected.push([...common,['limit',101]],[...common,['startAfter','expiry-index-page-cursor'],['limit',101]]);
  }
  assert.deepEqual(paths,expected,'both sections and their exact next-page cursor share the same index');
  const indexFields=[{fieldPath:'open',order:'ASCENDING'},{fieldPath:'section',order:'ASCENDING'}];
  const ready={name:'projects/test/databases/(default)/collectionGroups/expiryBatches/indexes/one',
    queryScope:'COLLECTION',fields:[...indexFields,{fieldPath:'__name__',order:'ASCENDING'}],state:'READY'};
  const missing=()=>Object.assign(new Error('The query requires an index.'),{code:9});
  let passes=0;const calls=[];
  await prepareExpiryQueries({ ...checks, sections:[async()=>{if(!passes++)throw missing();}] },async(url,method='GET',body)=>{
    calls.push([method,url]);
    if(method==='POST'){assert.deepEqual(body,{queryScope:'COLLECTION',fields:indexFields});return {done:true,response:ready};}
    if(!url.includes('?'))return {indexes:[{...ready,queryScope:'COLLECTION_GROUP'}],nextPageToken:'next token'};
    return {indexes:[{...ready,fields:[...indexFields,{fieldPath:'__name__',order:'DESCENDING'}]}]};
  },async()=>{});
  assert.deepEqual(calls,[['GET','collectionGroups/expiryBatches/indexes'],['GET','collectionGroups/expiryBatches/indexes?pageToken=next%20token'],['POST','collectionGroups/expiryBatches/indexes']]);
  assert.equal(passes,2);
  for (const [check,field] of [['open','open'],['recent','at']]) {
    await assert.rejects(prepareExpiryQueries({...checks,[check]:async()=>{throw missing();}},noAdmin),new RegExp(field+' ascending single-field'));
  }
  await assert.rejects(prepareExpiryQueries({...checks,sections:[async()=>{throw Object.assign(new Error('Database unavailable'),{code:9});}]},noAdmin),/Database unavailable/);
  await assert.rejects(prepareExpiryQueries({...checks,sections:[async()=>{throw Object.assign(new Error('Denied'),{code:7});}]},noAdmin),/Denied/);
  await assert.rejects(prepareExpiryQueries({...checks,sections:[async()=>{throw missing();}]},async()=>({indexes:[ready]})),/requires an index/,'a READY record never substitutes for a working query');
  const cli=path.join(root,'scripts','ping-index.mjs');
  for (const venue of ['', 'strand']) {
    const run=spawnSync(process.execPath,[cli,'--prep-expiry'],{env:{VENUE:venue},encoding:'utf8'});
    assert.notEqual(run.status,0);assert.match(run.stderr,/needs a venue opted into the Prep chart/);
  }
  const workflow=fs.readFileSync(path.join(root,'.github','workflows','publish-rules.yml'),'utf8');
  const step=workflow.split('- name: Check section expiry and archive indexes')[1].split('run: node ping-index.mjs --prep-expiry')[0];
  assert.match(step,/matrix\.venue\.prepChart == true/);
  assert.match(step,/inputs\.mode == 'publish'/);
  assert.ok(workflow.indexOf('run: node ping-index.mjs --prep-expiry')<workflow.indexOf('- name: Fill in the template'));
  console.log('Expiry indexes: six query shapes, additive creation, readiness, venue gate and refusal paths checked.');
})().catch(error=>{console.error(error);process.exit(1);});
