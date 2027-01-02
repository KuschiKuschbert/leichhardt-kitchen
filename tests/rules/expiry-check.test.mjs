// The Prep tick, physical batch and measured disposal use the same versioned records on the emulator.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, serverTimestamp, setDoc, setLogLevel, startAfter, Timestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import { anonContext, dailySession, seedOwnerDevice } from './device-auth-fixtures.mjs';

setLogLevel('silent');
const PIN = '0000', OWNER = 'headchef@test.local', root = 'kitchens/' + PIN + '/';
const rules = readFileSync(process.env.RULES || new URL('../../firestore.rules', import.meta.url), 'utf8')
  .replaceAll('KITCHEN_PIN', PIN).replaceAll('OWNER_EMAIL', OWNER).replaceAll('PLATFORM_EMAIL', OWNER).replaceAll('PLATFORM_ID', '');
const env = await initializeTestEnvironment({ projectId: 'demo-expiry-check', firestore: { rules } });
const dayMs = 86400000, start = Date.now(), date = ms => new Date(ms + 36000000).toISOString().slice(0, 10);
const today = date(start), tomorrow = date(start + dayMs), yesterday = date(start - dayMs);
const time = () => Date.now();
const ids = ['head','sous','tick','add','both','lead','view','functions','tablet'];
const canTick = ['head','tick','both','lead','tablet'], canAdd = ['head','sous','add','both','lead','tablet'];
const batchId = d => [d.sourceDay, d.sourceId, d.tickAt].join('~');
const source = d => 'days/' + d.sourceDay + '/items/' + d.sourceId;
const batch = d => 'expiryBatches/' + batchId(d);
const waste = (d, day = today) => 'waste/' + day + '/lines/' + batchId(d);
const ref = (db, path) => doc(db, root + path);
const get = (db, path) => getDocFromServer(ref(db, path));
async function seed(records) {
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore(), writes = writeBatch(db);
    for (const [path, data] of Object.entries(records)) writes.set(ref(db, path), data);
    await writes.commit();
  });
}
function fixture(suffix, by = 'both', changes = {}) {
  const stamp = time() - 3000;
  return { sourceDay: today, sourceId: 'job-' + suffix, tickAt: stamp, name: 'Pumpkin soup', section: 'Pans',
    category:'Soups', storage:'fridge', made:today, useBy:'', bestBefore:'', checkOn:'', recheckOn:'', recheckNext:'',
    qualityOn:'', planId:'', planDay:'', moreBefore:{}, wasteDay:'', outcome:'', open:true, v:1, at:stamp, by, lastOp:'tick', ...changes };
}
function line(d) {
  return { text:d.name, station:d.section, qty:'2 tubs', done:false, deleted:false, addedById:d.by, addedBy:d.by, addedAt:d.at - 1000, by:d.by };
}
function tickFields(d) {
  return { done:true, doneAt:d.tickAt, doneBy:d.by, doneById:d.by, preparedBy:d.by, preparedById:d.by, preparedAt:d.tickAt, expiryId:batchId(d), by:d.by };
}
function tick(db, d) {
  const writes = writeBatch(db);
  writes.update(ref(db,source(d)),tickFields(d));
  writes.set(ref(db,batch(d)),d);
  return writes.commit();
}
function dispose(db, d, by, { day=today, at=time(), amount=1.25, unit='kg', wasteFields={}, batchFields={} } = {}) {
  const writes = writeBatch(db);
  writes.update(ref(db,batch(d)), { open:false, outcome:'discarded', lastOp:'discard', wasteDay:day, by, at, v:d.v+1, ...batchFields });
  writes.set(ref(db,waste(d,day)), { text:d.name.slice(0,80), station:d.section, recipe:'', reason:'expired', action:'', amount, unit, by, addedById:by,
    addedBy:by, addedAt:at, deleted:false, expiryBatch:batchId(d), expiryVersion:d.v+1, ...wasteFields });
  return writes.commit();
}
function change(db,d,by,op,extra) {
  return updateDoc(ref(db,batch(d)),{ by, at:time(), v:d.v+1, lastOp:op, ...extra });
}
let checks = 0;
const failures = [];
async function check(label, work, allowed=true) {
  try { await (allowed ? assertSucceeds(work) : assertFails(work)); }
  catch (e) { failures.push(label); console.error('FAIL ' + label + ': ' + String(e.message || e).split('\n')[0]); }
  checks++;
}
const phone = id => anonContext(env,id).firestore();
try {
  await env.clearFirestore();
  const setup = { 'config/main':{ headId:'head',staffIds:ids,sousIds:['head','sous'],fnIds:['functions'],fnOnlyIds:['functions'],tickIds:canTick,addIds:canAdd,delIds:[] } };
  for (const id of [...ids,'removed']) {
    setup['pinset/'+id] = { at:1 };
    setup['sessions/'+id] = dailySession(id,{ mode:id==='tablet'?'shared':'personal' });
  }
  setup['sessions/expired'] = dailySession('both',{ at:start-dayMs });
  setup['sessions/reset'] = dailySession('both',{ pinAt:0 });
  const member = fixture('active');
  setup[batch(member)] = member;
  await seed(setup);
  await seedOwnerDevice(env,{ uid:'owner',headId:'head' });
  const roles = [...ids.map(id => [id,phone(id),id,id!=='functions',canTick.includes(id),canAdd.includes(id)]),
    ['owner',phone('owner'),'head',true,true,true],
    ...['expired','reset','removed','locked'].map(id=>[id,phone(id),'both',false,false,false]),
    ['raw Google',env.authenticatedContext('oauth',{ email:OWNER,email_verified:true,firebase:{ sign_in_provider:'google.com' } }).firestore(),'head',false,false,false],
    ['signed out',env.unauthenticatedContext().firestore(),'both',false,false,false]];
  for (const [i,[role,db,by,read,ticking,adding]] of roles.entries()) {
    const d = fixture('role-'+i,by), d2 = fixture('disp-'+i);
    await seed({[source(d)]:line(d), [batch(d2)]:d2});
    const col = collection(db,root+'expiryBatches');
    await check(role+' reads known batch',get(db,batch(member)),read);
    await check(role+' reads section rows',getDocsFromServer(query(col,where('section','==','Pans'),where('open','==',true),orderBy(documentId()),limit(101))),read);
    await check(role+' reads section aliases',getDocsFromServer(query(col,where('section','in',['Pans','Sauce']),where('open','==',true),orderBy(documentId()),limit(101))),read);
    await check(role+' reads open rows of every section',getDocsFromServer(query(col,where('open','==',true),orderBy(documentId()),limit(101))),read);
    await check(role+' reads next active page',getDocsFromServer(query(col,where('section','==','Pans'),where('open','==',true),orderBy(documentId()),startAfter(batchId(member)),limit(101))),read);
    await check(role+' exports complete batch history',getDocsFromServer(col),role==='owner');
    await check(role+' creates tracked tick',tick(db,d),ticking);
    const checkSource=fixture('used-'+i), planSource=fixture('plan-'+i);
    const planId='plan-role-'+i, planPath='days/'+today+'/items/'+planId;
    await seed({[batch(checkSource)]:checkSource,[batch(planSource)]:planSource,
      [planPath]:{...line(planSource),expiryPrep:true,expiryPlanUse:batchId(planSource)}});
    await check(role+' records a physical outcome',change(db,checkSource,by,'used',{open:false,outcome:'used'}),ticking);
    await check(role+' links unfinished Prep and schedules a stock check',change(db,planSource,by,'more',{
      planDay:today,planId,recheckOn:tomorrow,recheckNext:'',moreBefore:{created:false,planId:'',planDay:'',recheckOn:'',recheckNext:''}}),adding);
    await check(role+' logs measured disposal',dispose(db,d2,by),ticking && adding);
    await check(role+' reads alternate kitchen batch',getDocFromServer(doc(db,'kitchens/111111/'+batch(member))),false);
    await check(role+' removes batch',deleteDoc(ref(db,batch(member))),false);
  }
  const db = phone('both'), other = phone('lead');
  const hinted = fixture('hint'), hint = {day:today,text:hinted.name,station:hinted.section,category:'Soups'};
  await seed({[source(hinted)]:{...line(hinted),prepChartHint:hint}});
  for (const uid of ['both','head','owner']) {
    const hdb=phone(uid), by=uid==='owner'?'head':uid;
    await check(uid+' cannot originate a catalogue hint',setDoc(ref(hdb,'days/'+today+'/items/hint-add-'+uid),{...line(hinted),addedById:by,by,prepChartHint:hint}),false);
    await check(uid+' cannot change a persisted server hint',updateDoc(ref(hdb,source(hinted)),{by,prepChartHint:{...hint,category:'Other'}}),false);
  }
  await check('normal Prep edit preserves a server hint',updateDoc(ref(db,source(hinted)),{qty:'3 tubs',by:'both'}));
  const d = fixture('operations');
  await seed({[source(d)]:line(d)});
  await check('standalone tick pointer',updateDoc(ref(db,source(d)),tickFields(d)),false);
  await check('standalone batch creation',setDoc(ref(db,batch(d)),d),false);
  await check('valid tracked tick',tick(db,d));
  await check('cannot change source of an open batch',change(db,d,'both','label',{sourceId:'other'}),false);
  await check('cannot extend an established made date',change(db,d,'both','label',{made:yesterday}),false);
  await check('cannot unpair an open tracked tick',updateDoc(ref(db,source(d)),{expiryId:'',done:false,doneAt:0,doneBy:'',doneById:'',preparedBy:'',preparedById:'',preparedAt:0,by:'both'}),false);
  await check('invalid calendar label cannot become immutable',change(db,d,'both','label',{useBy:'2027-02-30'}),false);
  await check('one label update supplies package date',change(db,d,'both','label',{useBy:tomorrow}));
  const updated = {...d,v:2};
  await check('no stale label write',change(db,d,'both','label',{useBy:today}),false);
  await check('only attributed recorder',change(db,updated,'lead','used',{open:false,outcome:'used'}),false);
  await check('used up preserves stock receipt',change(db,updated,'both','used',{open:false,outcome:'used'}));
  await check('cannot discard an item already used',dispose(db,{...updated,v:3},'both'),false);
  assert.equal((await get(db,waste(d))).exists(),false);
  await check('authorised untick preserves terminal batch history',updateDoc(ref(db,source(d)),{expiryId:'',done:false,doneAt:0,doneBy:'',doneById:'',preparedBy:'',preparedById:'',preparedAt:0,by:'both'}));
  assert.equal((await get(db,batch(d))).data().outcome,'used');

  // One tap for the usual details, the whole sheet, and Undo of the last label save (2 Jan 2027)
  const empty = (suffix,by='both',x={}) => fixture(suffix,by,{storage:'unknown',made:'',...x});
  const fill = {storage:'fridge',made:today}, replaced = {v:1,storage:'unknown',made:''}, back = {storage:'unknown',made:'',labelBefore:{}};
  // what a save keeps carries the server's time: sent as a server timestamp, seeded as one that long ago
  const sent = (was=replaced) => ({...was,at:serverTimestamp()}), keptAt = (ago=0) => ({...replaced,at:Timestamp.fromMillis(time()-ago)});
  for (const [i,[role,rdb,by,,ticking]] of roles.entries()) {
    const quick=empty('quick-'+i), done={...empty('undo-'+i,by),...fill,labelBefore:keptAt(),lastOp:'label',v:2};
    await seed({[batch(quick)]:quick,[batch(done)]:done});
    await check(role+' saves the usual details in one tap',change(rdb,quick,by,'label',{...fill,labelBefore:sent()}),ticking);
    await check(role+' takes back the label they just saved',change(rdb,done,by,'undoLabel',back),ticking);
  }
  const labelled = async (suffix,x={},ago=0) => { const t={...empty(suffix),...fill,labelBefore:keptAt(ago),lastOp:'label',v:2,at:time(),...x}; await seed({[batch(t)]:t}); return t; };
  const named = empty('named','both',{category:''});
  await seed({[batch(named)]:named});
  const typed={category:'Soups',storage:'vac',made:yesterday,useBy:tomorrow,bestBefore:tomorrow,checkOn:tomorrow};
  await check('the whole sheet keeps what it replaced',change(db,named,'both','label',{...typed,labelBefore:sent({v:1,category:'',storage:'unknown',made:'',useBy:'',bestBefore:'',checkOn:''})}));
  await check('a second device with the older copy is refused',change(other,named,'lead','label',{...fill,category:'Soups',labelBefore:sent({...replaced,category:''})}),false);
  await check('Undo of the whole sheet',change(db,{...named,v:2},'both','undoLabel',{category:'',storage:'unknown',made:'',useBy:'',bestBefore:'',checkOn:'',labelBefore:{}}));
  const restored=(await get(db,batch(named))).data();
  for (const k of ['category','storage','made','useBy','bestBefore','checkOn','open','outcome']) assert.equal(restored[k],named[k],k+' is back exactly as it was');
  await check('an Undo cannot be undone or repeated',change(db,{...named,v:3},'both','undoLabel',back),false);
  await check('the label can be filled in again after an Undo',change(db,{...named,v:3},'both','label',{...fill,category:'Soups',labelBefore:sent({v:3,category:'',storage:'unknown',made:''})}));
  for (const [label,was,asIs] of [['a made-up old date',{v:1,storage:'unknown',made:yesterday}],['a made-up old storage',{v:1,storage:'freezer',made:''}],['a wrong version',{...replaced,v:7}],
    ['a part left out',{v:1,storage:'unknown'}],['no version',{storage:'unknown',made:''}],['another field',{...replaced,name:'Pumpkin soup'}],['not a map','none'],['an empty map',{}],
    ['no server time',replaced,true],['a time the phone chose',{...replaced,at:Timestamp.fromMillis(time())},true],['a number for the time',{...replaced,at:time()},true]]) {
    const t=empty('forged-'+label.replaceAll(' ','-')); await seed({[batch(t)]:t});
    await check('a save cannot keep '+label,change(db,t,'both','label',{...fill,labelBefore:asIs || typeof was !== 'object' || !Object.keys(was).length ? was : sent(was)}),false);
  }
  let t=empty('older'); await seed({[batch(t)]:t});
  await check('a phone on the older copy still saves a label',change(db,t,'both','label',fill));
  await check('a label saved by the older copy has no Undo',change(db,{...t,v:2},'both','undoLabel',back),false);
  t=await labelled('older-after');
  await check('the older copy adds a packet date after a newer save',change(db,t,'both','label',{useBy:tomorrow}));
  await check('Undo then finds that the label it kept is not the last',change(db,{...t,v:3},'both','undoLabel',back),false);
  t=await labelled('person');
  await check('another person cannot undo it',change(other,t,'lead','undoLabel',back),false);
  await check('another person cannot undo it in the first one’s name',change(other,t,'both','undoLabel',back),false);
  for (const [label,x] of [['another old date',{...back,made:yesterday}],['a different storage',{...back,storage:'vac'}],['only part put back',{storage:'unknown',labelBefore:{}}],
    ['the kept values left behind',{storage:'unknown',made:''}],['a use-by added',{...back,useBy:tomorrow}],['the food changed',{...back,category:'Oysters'}],['the tub closed',{...back,open:false,outcome:'used'}],
    ['the name changed',{...back,name:'Other'}],['an old time stamp',{...back,at:time()-600000}],['a stale version',{...back,v:2}]]) await check('Undo cannot be sent with '+label,change(db,t,'both','undoLabel',x),false);
  await check('the same Undo as it was kept',change(db,t,'both','undoLabel',back));
  await check('just under two minutes is in time',change(db,await labelled('in-time',{at:time()-110000},110000),'both','undoLabel',back));
  await check('over two minutes is late',change(db,await labelled('late',{at:time()-121000},121000),'both','undoLabel',back),false);
  await check('a phone whose clock ran fast gets no extra time',change(db,await labelled('fast-phone',{at:time()-70000},121000),'both','undoLabel',back),false);
  await check('a save that reached the server late can still be undone',change(db,await labelled('queued',{at:time()-600000},5000),'both','undoLabel',back));
  await check('a label kept without a server time has no Undo',change(db,await labelled('no-time',{labelBefore:replaced}),'both','undoLabel',back),false);
  for (const [op,x] of [['used',{open:false,outcome:'used'}],['discard',{open:false,outcome:'discarded'}],['more',{}],['still',{}],['quality',{}],['undoMore',{}],['tick',{}]])
    await check('no Undo once the last thing done was '+op,change(db,await labelled('after-'+op,{lastOp:op,...x}),'both','undoLabel',back),false);
  await check('a saved label is otherwise still locked',change(db,await labelled('locked'),'both','label',back),false);

  const cancelled = fixture('cancelled');
  await seed({[source(cancelled)]:line(cancelled)});
  await check('new open source for Undo',tick(db,cancelled));
  const undo = writeBatch(db);
  undo.update(ref(db,source(cancelled)),{expiryId:'',done:false,doneAt:0,doneBy:'',doneById:'',preparedBy:'',preparedById:'',preparedAt:0,by:'both'});
  undo.update(ref(db,batch(cancelled)),{open:false,outcome:'cancelled',lastOp:'cancel',v:2,at:time(),by:'both'});
  await check('atomic open-source Undo',undo.commit());

  const measure = fixture('measure');
  await seed({[batch(measure)]:measure});
  for (const [label,options] of [
    ['zero',{amount:0}],['outside amount cap',{amount:100000}],['unknown unit',{unit:'tubs'}],
    ['earlier unrelated day',{day:yesterday}],['wrong revision',{wasteFields:{expiryVersion:3}}],
    ['different recorder',{wasteFields:{addedById:'lead'}}],['different source section',{wasteFields:{station:'Grill'}}],
    ['outside retained day',{at:start-dayMs-10000,day:yesterday}],['invalid reason',{wasteFields:{reason:'unknown'}}]
  ]) await check('reject '+label,dispose(db,measure,'both',options),false);
  await check('no closure without measured line',change(db,measure,'both','discard',{wasteDay:today,open:false,outcome:'discarded'}),false);
  assert.equal((await get(db,waste(measure))).exists(),false);
  const competing = await Promise.allSettled([dispose(db,measure,'both'),dispose(other,measure,'lead')]);
  assert.equal(competing.filter(result=>result.status==='fulfilled').length,1,'exactly one of two racing disposals commits');
  const accepted = (await get(db,batch(measure))).data(), logged = (await get(db,waste(measure))).data();
  assert.deepEqual([logged.addedById,logged.expiryVersion,logged.expiryBatch,logged.amount],[accepted.by,accepted.v,batchId(measure),1.25]);
  await check('repeating identical disposal cannot add another line',dispose(db,measure,'both'),false);
  await check('standalone linked Wastage is refused',setDoc(ref(db,'waste/'+today+'/lines/standalone'),{...logged,expiryBatch:'standalone'}),false);
  const long = fixture('long','both',{ name:'Pumpkin soup in large labelled tubs '.repeat(4) });
  await seed({[batch(long)]:long});
  await check('long name must match native Wastage truncation',dispose(db,long,'both',{wasteFields:{text:'Different item'}}),false);
  await check('native 80 character Wastage name',dispose(db,long,'both'));
  const closedJob={...line(measure),addedById:'both',by:'both',expiryPrep:true,expiryPlanUse:batchId(measure)};
  await check('ordinary replacement from terminal receipt',setDoc(ref(db,'days/'+today+'/items/from-closed'),closedJob));
  await check('automatic consolidation cannot remove a replacement Prep job',updateDoc(ref(phone('head'),'days/'+today+'/items/from-closed'),{deleted:true,mergedInto:'other',by:'head'}),false);
  await check('replacement remains in its exact physical section',setDoc(ref(db,'days/'+today+'/items/wrong-section'),{...closedJob,station:'Grill'}),false);
  await check('cannot link an unrelated ordinary Prep row',updateDoc(ref(db,'days/'+today+'/items/from-closed'),{expiryPlanUse:batchId(member),by:'both'}),false);
  const priorAt = Date.parse(today+'T00:00:00+10:00')-1;
  const oldTick = fixture('queued','both',{at:priorAt,tickAt:priorAt,sourceDay:yesterday,made:yesterday});
  await seed({[source(oldTick)]:line(oldTick)});
  await check('held native Prep tick lands on its original day',tick(db,oldTick));
  const held = fixture('held','both',{at:priorAt-10000,tickAt:priorAt-10000,sourceDay:yesterday,made:yesterday,checkOn:yesterday,recheckOn:yesterday,recheckNext:today});
  await seed({[batch(held)]:held});
  await check('late stock check keeps the following day',change(db,held,'both','still',{at:priorAt,recheckOn:today,recheckNext:''}));
  await check('late quality check keeps its actual day',change(db,{...held,v:2},'both','quality',{at:priorAt,qualityOn:yesterday}));
  const overnight = fixture('overnight','both',{at:priorAt-10000,tickAt:priorAt-10000,sourceDay:yesterday,made:yesterday});
  await seed({[batch(overnight)]:overnight});
  await check('late acknowledgement preserves original disposal day',dispose(db,overnight,'both',{day:yesterday,at:priorAt}));
  assert.equal((await get(db,batch(overnight))).data().wasteDay,yesterday);
  assert.equal((await get(db,waste(overnight))).exists(),false);

  const fromId='original-job', rollPrefix='r'+today.replaceAll('-','')+'-';
  const previousLine={...line(member),expiryPrep:true,expiryPlanUse:batchId(member)};
  await seed({['days/'+yesterday+'/items/'+fromId]:previousLine});
  const rolled={...line(member),addedBy:'Rolled over',addedById:'',expiryPrep:true,dupOk:true,root:fromId,from:fromId,rolledFrom:yesterday,rolled:1,by:'both'};
  const carry=writeBatch(db);
  carry.set(ref(db,'days/'+today+'/items/'+rollPrefix+fromId),rolled);
  carry.set(ref(db,'days/'+today+'/items/remainder-of-morning-roll'),line(member));
  await check('protected and ordinary rows roll together without rescheduling stock',carry.commit());
  await check('a made-up rollover root cannot create more protected rows',setDoc(ref(db,'days/'+today+'/items/'+rollPrefix+'invented'),{...rolled,root:'invented'}),false);
  const doneSource='completed-source';
  await seed({['days/'+yesterday+'/items/'+doneSource]:{...previousLine,done:true}});
  await check('completed replacement cannot roll',setDoc(ref(db,'days/'+today+'/items/'+rollPrefix+doneSource),{...rolled,root:doneSource,from:doneSource}),false);

  const plan = fixture('plan');
  await seed({[batch(plan)]:plan});
  const planId='planned-soup',planPath='days/'+today+'/items/'+planId;
  const before={planDay:'',planId:'',recheckOn:'',recheckNext:'',created:true};
  const scheduled={planDay:today,planId,recheckOn:tomorrow,recheckNext:'',moreBefore:before};
  const make = writeBatch(db);
  make.set(ref(db,planPath),{...line(plan),text:'  PUMPKIN  SOUP ',expiryPrep:true,expiryPlanUse:batchId(plan)});
  make.update(ref(db,batch(plan)),{...scheduled,lastOp:'more',v:2,at:time(),by:'both'});
  await check('whole new Prep job plus next-day check',make.commit());
  const planned={...plan,...scheduled,v:2};
  await check('cannot acknowledge tomorrow early',change(db,planned,'both','still',{recheckOn:'',recheckNext:''}),false);
  const inverse={planDay:'',planId:'',recheckOn:'',recheckNext:'',moreBefore:{}};
  await check('cannot withdraw a new plan leaving ghost job',change(db,planned,'both','undoMore',inverse),false);
  const undoPlan=writeBatch(db);
  undoPlan.update(ref(db,planPath),{deleted:true,deletedBy:'both',deletedAt:time(),by:'both'});
  undoPlan.update(ref(db,batch(plan)),{...inverse,lastOp:'undoMore',v:3,at:time(),by:'both'});
  await check('Undo retracts new job with its recheck',undoPlan.commit());
  const shares=fixture('shares'), next=fixture('shares-next');
  const sharedPlan='days/'+today+'/items/shared-soup';
  const linked={...shares,v:2,lastOp:'more',planDay:today,planId:'shared-soup',recheckOn:tomorrow,moreBefore:before};
  await seed({[batch(shares)]:linked,[batch(next)]:next,[sharedPlan]:{...line(shares),expiryPrep:true,expiryPlanUse:batchId(next)}});
  const staleUndo=writeBatch(db);
  staleUndo.update(ref(db,sharedPlan),{deleted:true,deletedBy:'both',deletedAt:time(),by:'both'});
  staleUndo.update(ref(db,batch(shares)),{...inverse,v:3,lastOp:'undoMore',at:time(),by:'both'});
  await check('Undo preserves another batch’s shared prep job',staleUndo.commit(),false);
  assert.equal((await get(db,sharedPlan)).data().deleted,false);

  const rename=fixture('renamed','both',{section:'Saute'});
  await seed({'config/main':{...setup['config/main'],kitSecs:[
    {id:'off',name:'Pans',was:['Saute'],off:true},{id:'pans',name:'Pans',was:['Saute']},{id:'grill',name:'Grill',was:['Chargrill']}]},
    [batch(rename)]:rename});
  function renamePlan(idx,section) {
    const planId='rename-target', path='days/'+today+'/items/'+planId;
    const w=writeBatch(db);
    w.set(ref(db,path),{...line(rename),station:section,expiryPrep:true,expiryPlanUse:batchId(rename),expirySectionIndex:idx});
    w.update(ref(db,batch(rename)),{...scheduled,planId,by:'both',at:time(),v:2,lastOp:'more'});
    return w.commit();
  }
  await check('cannot use an archived section slot to claim an alias',renamePlan(0,'Pans'),false);
  await check('unrelated section slot cannot link a plan',renamePlan(2,'Pans'),false);
  await check('unrelated current section cannot claim a batch',renamePlan(1,'Grill'),false);
  await check('known active old-name batch links to new-name job',renamePlan(1,'Pans'));
  const follow=fixture('follow','both',{recheckOn:today,recheckNext:tomorrow,checkOn:today});
  await seed({[batch(follow)]:follow});
  await check('still here preserves tomorrow',change(db,follow,'both','still',{recheckOn:tomorrow,recheckNext:''}));
  await check('physical quality inspection leaves independent recheck',change(db,{...follow,v:2},'both','quality',{qualityOn:today}));
  const kept=(await get(db,batch(follow))).data();
  assert.equal(kept.recheckOn,tomorrow);
  assert.equal(kept.open,true);
  assert.equal(kept.qualityOn,today);
  // Pin only the emulator request clock here. The preceding matrix uses the actual server clock.
  const beforeLock=Date.parse('2031-02-19T03:59:59+10:00'), afterLock=beforeLock+2000, lockDay=date(afterLock);
  const rollover=await initializeTestEnvironment({projectId:'demo-expiry-four',firestore:{rules:rules.replaceAll('request.time',
    'timestamp.value("'+new Date(afterLock).toISOString()+'")')}});
  try {
    await rollover.clearFirestore();
    const before=fixture('lock','both',{sourceDay:lockDay,tickAt:beforeLock-10000,at:beforeLock-10000,made:lockDay});
    const roleDb=uid=>anonContext(rollover,uid).firestore();
    async function session(uid,who,stamp) {
      await rollover.withSecurityRulesDisabled(ctx=>setDoc(ref(ctx.firestore(),'sessions/'+uid),dailySession(who,{at:stamp})));
    }
    await rollover.withSecurityRulesDisabled(async ctx=>{
      const d=ctx.firestore(), writes=writeBatch(d);
      writes.set(ref(d,'config/main'),setup['config/main']);
      writes.set(ref(d,'pinset/both'),{at:1});writes.set(ref(d,'pinset/lead'),{at:1});
      writes.set(ref(d,batch(before)),before);await writes.commit();
    });
    await session('shift','both',beforeLock-3600000);
    await check('04:00 lock refuses an unfinished measured save',dispose(roleDb('shift'),before,'both',{at:beforeLock,day:lockDay}),false);
    await session('shift','lead',afterLock);
    await check('another cook cannot inherit the pending recorder',dispose(roleDb('shift'),before,'both',{at:beforeLock,day:lockDay}),false);
    await session('shift','both',afterLock);
    await check('original recorder unlocks and saves the exact pending disposal',dispose(roleDb('shift'),before,'both',{at:beforeLock,day:lockDay}));
  } finally {await rollover.cleanup();}
  if (failures.length) throw Error(failures.length+' rule failures of '+checks+': '+failures.join(', '));
  console.log('Passed '+checks+' expiry access and transition checks, including racing disposals and dated receipts.');
} finally { await env.cleanup(); }
