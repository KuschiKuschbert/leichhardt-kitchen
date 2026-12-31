/* Device policy on the real emulator: primary anonymous PIN sessions, secondary owner grants and 04:00 expiry. */
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp, setLogLevel } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { anonContext, dailySession, adminGrant, nextFour } from './device-auth-fixtures.mjs';
setLogLevel('silent');
const PIN = '0000', OWNER = 'headchef@test.local', K = `kitchens/${PIN}/`, NOW = Date.now();
const source = process.env.RULES || new URL('../../firestore.rules', import.meta.url);
const rules = readFileSync(source, 'utf8').replaceAll('KITCHEN_PIN', PIN).replaceAll('OWNER_EMAIL', OWNER).replaceAll('PLATFORM_EMAIL', OWNER).replaceAll('PLATFORM_ID', '');
const env = await initializeTestEnvironment({ projectId: 'demo-device-auth', firestore: { rules } });
await env.clearFirestore();
const person = (id, role) => ({ id, name: id.toUpperCase(), role, active: true });
const cfg = { people: [person('head','head'),person('staff','staff'),person('view','view'),person('fn','fnc')], headId:'head', staffIds:['head','staff','view','fn'], sousIds:['head'], fnIds:['fn'], fnOnlyIds:['fn'], pinOpen:{} };
const roster = c => Object.fromEntries(['people','headId','staffIds','sousIds','fnIds','fnOnlyIds'].map(k=>[k,c[k]]));
const db = uid => anonContext(env,uid).firestore();
const google = (uid, x={}) => env.authenticatedContext(uid,{email:OWNER,email_verified:true,auth_time:Math.floor(NOW/1000),firebase:{sign_in_provider:'google.com'},...x}).firestore();
const owner=google('google-owner'), remembered=google('google-stale',{auth_time:Math.floor(NOW/1000)-3600}), wrong=google('wrong-owner',{email:'other@test.local'}), unverified=google('unverified',{email_verified:false});
const a=db('primary-a'),b=db('primary-b'),staff=db('staff-device'),outsider=db('outsider');
const hash=id=>createHash('sha256').update('lk:'+id+':1111').digest('hex');
const off=fn=>env.withSecurityRulesDisabled(c=>fn(c.firestore()));
const put=(path,data)=>off(d=>setDoc(doc(d,K+path),data));
const config=changes=>put('config/main',{...cfg,...changes});
await off(async d=>{
 await setDoc(doc(d,K+'config/main'),cfg);await setDoc(doc(d,K+'login/roster'),roster(cfg));await setDoc(doc(d,K+'config/admins'),{});
 for(const id of cfg.staffIds){await setDoc(doc(d,K+'pinset/'+id),{at:1});await setDoc(doc(d,K+'staffpins/'+id),{hash:hash(id)});}
 await setDoc(doc(d,K+'days/2020-01-01/items/private'),{text:'Historical sample',done:false});
 await setDoc(doc(d,'publicBook/index'),{r:{}});
});
let n=0,fails=0;
async function check(label,fn,yes=true){n++;try{await(yes?assertSucceeds(fn()):assertFails(fn()));console.log('PASS '+label);}catch(e){fails++;console.log('FAIL '+label+': '+String(e.message||e).split('\n')[0].slice(0,160));}}
async function proof(uid,id,at=Date.now()){await put('tries/'+id,{uid,tok:hash(id),at:Timestamp.fromMillis(at)});}
async function issue(uid,id,mode='personal',pinAt=1){await proof(uid,id);const d={by:id,pinAt,exp:nextFour(Date.now()),at:serverTimestamp(),issuedAt:serverTimestamp(),mode,v:2};await setDoc(doc(db(uid),K+'sessions/'+uid),d);return(await getDoc(doc(db(uid),K+'sessions/'+uid))).data();}
const grant=(uid,s,changes={})=>setDoc(doc(owner,K+'adminDevices/'+uid),{...adminGrant(s),at:serverTimestamp(),...changes});
const privateRead=d=>getDoc(doc(d,K+'days/2020-01-01/items/private'));
try{
 await check('signed-out public recipe index remains readable',()=>getDoc(doc(env.unauthenticatedContext().firestore(),'publicBook/index')));
 await check('raw owner can verify its identity',()=>getDoc(doc(owner,K+'config/admins')));
 await check('remembered owner identity cannot read configured kitchen settings',()=>getDoc(doc(remembered,K+'config/main')),false);
 await check('raw verified owner has no operational bypass',()=>privateRead(owner),false);
 await check('raw owner cannot create a primary PIN session under Google UID',()=>setDoc(doc(owner,K+'sessions/google-owner'),{...dailySession('head'),at:serverTimestamp(),issuedAt:serverTimestamp()}),false);
 await check('an anonymous device without a PIN cannot read private records',()=>privateRead(outsider),false);
 await check('choosing personal mode cannot create a session without a PIN proof',()=>setDoc(doc(outsider,K+'sessions/outsider'),{...dailySession('head'),at:serverTimestamp(),issuedAt:serverTimestamp()}),false);
 await put('sessions/legacy',{by:'staff',pinAt:1,exp:NOW+30*86400000,at:Timestamp.fromMillis(NOW)});
 await check('old 30-day records do not grant v2 access',()=>getDoc(doc(db('legacy'),K+'config/main')),false);
 await check('old four-field session writes are refused after final policy',()=>setDoc(doc(outsider,K+'sessions/outsider'),{by:'head',pinAt:1,exp:NOW+30*86400000,at:serverTimestamp()}),false);
 let sa=await issue('primary-a','head');
 await check('head PIN alone retains kitchen access',()=>getDoc(doc(a,K+'config/main')));
 await check('head PIN alone does not grant admin access',()=>getDoc(doc(a,K+'config/admins')),false);
 await check('only verified secondary owner issues the device grant',()=>grant('primary-a',sa));
 await check('the granted primary device can use private admin operations',()=>getDoc(doc(a,K+'config/admins')));
 await check('another primary cannot borrow that device grant',()=>getDoc(doc(b,K+'config/admins')),false);
 await check('another primary cannot read the grant',()=>getDoc(doc(b,K+'adminDevices/primary-a')),false);
 await check('a primary cannot issue an admin grant to itself',()=>setDoc(doc(b,K+'adminDevices/primary-b'),{...adminGrant(sa),at:serverTimestamp()}),false);
 await check('wrong Google identity cannot issue grants',()=>setDoc(doc(wrong,K+'adminDevices/primary-b'),{...adminGrant(sa,{googleUid:'wrong-owner'}),at:serverTimestamp()}),false);
 await check('unverified Google identity cannot issue grants',()=>setDoc(doc(unverified,K+'adminDevices/primary-b'),{...adminGrant(sa,{googleUid:'unverified'}),at:serverTimestamp()}),false);
 for(const [label,x] of [['wrong worker',{by:'staff'}],['wrong PIN version',{pinAt:2}],['wrong cycle',{issuedAt:Timestamp.fromMillis(NOW-60000)}],['long expiry',{exp:sa.exp+86400000}],['wrong issuer',{googleUid:'someone-else'}],['extra field',{admin:true}]])await check('grant rejects '+label,()=>grant('primary-a',sa,x),false);
 await check('grants cannot be listed',()=>getDocs(collection(owner,K+'adminDevices')),false);
 const sb=await issue('primary-b','head','shared');await grant('primary-b',sb);
 await check('a second head device receives its own independent grant',()=>getDoc(doc(b,K+'config/admins')));
 await check('discarding one primary session leaves the other device signed in',()=>deleteDoc(doc(a,K+'sessions/primary-a')));
 await check('deleted session invalidates its old grant',()=>getDoc(doc(a,K+'config/admins')),false);
 await check('the other primary still has admin access',()=>getDoc(doc(b,K+'config/admins')));
 sa=await issue('primary-a','head');
 await check('new login cycle invalidates an older same-person grant',()=>getDoc(doc(a,K+'config/admins')),false);
 await grant('primary-a',sa);
 await proof('primary-a','head',NOW-3*60000);
 await check('a running session renews only within its exact cycle',()=>setDoc(doc(a,K+'sessions/primary-a'),{...sa,at:serverTimestamp()}));
 await check('renewal cannot extend beyond 04:00',()=>setDoc(doc(a,K+'sessions/primary-a'),{...sa,exp:sa.exp+1,at:serverTimestamp()}),false);
 await check('renewal cannot change personal/shared mode without a fresh PIN',()=>setDoc(doc(a,K+'sessions/primary-a'),{...sa,mode:'shared',at:serverTimestamp()}),false);
 await check('renewal cannot move its issuance time without a fresh PIN',()=>setDoc(doc(a,K+'sessions/primary-a'),{...sa,issuedAt:serverTimestamp(),at:serverTimestamp()}),false);
 const cut=nextFour(Date.now())-86400000;
 await proof('outsider','head',cut-1);
 await check('a proof from the previous 04:00 cycle cannot unlock today',()=>setDoc(doc(outsider,K+'sessions/outsider'),{...dailySession('head'),at:serverTimestamp(),issuedAt:serverTimestamp()}),false);
 await proof('outsider','head');
 await check('fresh authentication cannot request tomorrow expiry',()=>setDoc(doc(outsider,K+'sessions/outsider'),{...dailySession('head'),exp:nextFour(Date.now())+86400000,at:serverTimestamp(),issuedAt:serverTimestamp()}),false);
 await check('a session cannot invent its own issued timestamp',()=>setDoc(doc(outsider,K+'sessions/outsider'),{...dailySession('head'),issuedAt:Timestamp.fromMillis(NOW-1),at:serverTimestamp()}),false);
 await put('sessions/ended',dailySession('staff',{at:cut-1000}));
 await check('the prior app-day session is expired on the server',()=>getDoc(doc(db('ended'),K+'config/main')),false);
 await issue('primary-a','staff');
 await check('switching staff identity removes inherited owner access',()=>getDoc(doc(a,K+'config/admins')),false);
 await check('owner cannot issue a head grant for an ordinary staff session',()=>grant('primary-a',(dailySession('staff'))),false);
 await check('staff retains its ordinary kitchen access after handover',()=>getDoc(doc(a,K+'config/main')));

 // Two tabs of one browser share the device's uid (31 Dec 2026, docs/device-sessions.md, A fresh PIN starts clean). The head
 // chef is in with the PIN and Google on the newer tab when an older tab's opening write lands. Each case runs with
 // the session alone, as the book sent it before, and with this device's grant deleted in the same write: what the newer
 // tab may still do must be the same, and a grant only goes together with the session it belonged to.
 const tabs='primary-tabs',T1=db(tabs),T2=db(tabs),opened=(id,mode)=>({by:id,pinAt:1,exp:nextFour(Date.now()),at:serverTimestamp(),issuedAt:serverTimestamp(),mode,v:2});
 const lands=(id,mode,both)=>{const w=writeBatch(T1);w.set(doc(T1,K+'sessions/'+tabs),opened(id,mode));if(both)w.delete(doc(T1,K+'adminDevices/'+tabs));return w.commit().then(()=>true,e=>{if(e.code!=='permission-denied')throw e;return false;});};
 const may=()=>getDoc(doc(T2,K+'config/admins')).then(()=>true,()=>false);
 const kept=async()=>{let r;await off(async d=>{const x=await getDoc(doc(d,K+'sessions/'+tabs)),g=await getDoc(doc(d,K+'adminDevices/'+tabs));r={session:x.data(),grant:g.data()};});return r;};
 const pass=()=>put('sessions/'+tabs+'/passes/staff',{by:'staff',pinAt:1,at:Timestamp.now(),exp:nextFour(Date.now()),v:1});
 const newer=async()=>{const x=await issue(tabs,'head','shared');await grant(tabs,x);if(!await may())throw new Error('the newer tab is not admin to begin with');return x;};
 const CASES=[
  ['a PIN typed more than 2 minutes ago',{id:'head',in:false,then:()=>proof(tabs,'head',Date.now()-3*60000)}],
  ['a PIN from before the newer tab\'s own PIN',{id:'head',in:true}],
  ['a name tap with a pass',{id:'staff',in:true,then:pass}],
  ['a name tap whose pass has ended',{id:'staff',in:false,then:()=>put('sessions/'+tabs+'/passes/staff',{by:'staff',pinAt:1,at:Timestamp.fromMillis(Date.now()-86400000),exp:Date.now()-60000,v:1})}],
  ['the same write delivered twice, with the grant in between',{id:'head',in:true,twice:true}]];
 for(const [label,c] of CASES){
  const after={};
  for(const both of [false,true])await check('late opening write, '+label+(both?', with the grant':', session alone'),async()=>{
   if(c.twice){await proof(tabs,'head');if(!await lands('head','shared',both))throw new Error('the first one did not land');const x=(await getDoc(doc(T2,K+'sessions/'+tabs))).data();await grant(tabs,x);if(!await may())throw new Error('not admin in between');}
   else await newer();
   if(c.then)await c.then();
   const was=await kept(),landed=await lands(c.id,'shared',both),now=await kept(),same=now.session.issuedAt.isEqual(was.session.issuedAt);
   if(landed!==c.in)throw new Error(landed?'it landed':'it was refused');
   if(same===landed)throw new Error('the session was '+(same?'not ':'')+'replaced');
   if(!landed&&!now.grant)throw new Error('the grant went without its session');
   if(landed&&both&&now.grant)throw new Error('the old grant is still there');
   after[both]=await may();
   if(after[both]!==!landed)throw new Error('the newer tab '+(after[both]?'kept':'lost')+' admin');
  });
  await check('late opening write, '+label+': the grant in it changes nothing for the newer tab',()=>after[true]===after[false]?Promise.resolve():Promise.reject(new Error(JSON.stringify(after))));
 }
 await put('pinset/head',{at:2});
 await check('PIN reset invalidates the other primary and its grant',()=>getDoc(doc(b,K+'config/admins')),false);
 await check('owner cannot refresh a grant against an old PIN version',()=>grant('primary-b',sb),false);
 await put('pinset/head',{at:1});
 await config({staffIds:cfg.staffIds.filter(x=>x!=='head')});
 await check('removing the head from active membership revokes a grant',()=>getDoc(doc(b,K+'config/admins')),false);
 await config({});
 // a cook taken off the list (onList()) opens and renews no session. Each one passes again once they are back on it
 const without=()=>config({staffIds:cfg.staffIds.filter(x=>x!=='staff')});
 const open=()=>setDoc(doc(db('removed'),K+'sessions/removed'),{...dailySession('staff'),at:serverTimestamp(),issuedAt:serverTimestamp()});
 await proof('removed','staff');await without();
 await check('a removed cook with a fresh PIN try cannot open a session',open,false);
 await config({});
 await check('the same session opens once they are back on the list',open);
 const sr=(await getDoc(doc(db('removed'),K+'sessions/removed'))).data(),renew=()=>setDoc(doc(db('removed'),K+'sessions/removed'),{...sr,at:serverTimestamp()});
 await proof('removed','staff',Date.now()-3*60000);await without();
 await check('a removed cook cannot renew their running session',renew,false);
 await config({});
 await check('the same renewal passes once they are back on the list',renew);
 await check('remembered old Google authentication cannot reset the head PIN',()=>deleteDoc(doc(remembered,K+'staffpins/head')),false);
 await check('fresh owner recovery cannot reset another staff PIN',()=>deleteDoc(doc(owner,K+'staffpins/staff')),false);
 await check('fresh owner recovery cannot change general settings',()=>updateDoc(doc(owner,K+'config/main'),{showBadges:false}),false);
 await check('fresh owner recovery cannot open another staff setup window',()=>updateDoc(doc(owner,K+'config/main'),{'pinOpen.staff':Date.now()+60000}),false);
 await check('fresh owner can reset only the head PIN pair and setup window',()=>{const batch=writeBatch(owner);batch.delete(doc(owner,K+'staffpins/head'));batch.delete(doc(owner,K+'pinset/head'));batch.update(doc(owner,K+'config/main'),{'pinOpen.head':Date.now()+1800000,updated:Date.now(),updatedBy:'Owner'});return batch.commit();});
 await check('recovery revokes an already issued primary grant',()=>getDoc(doc(b,K+'config/admins')),false);
 await config({headId:'',sousIds:[]});
 await check('raw owner can inspect head-unset bootstrap settings',()=>getDoc(doc(owner,K+'config/main')));
 await check('raw owner can complete narrowly bounded head setup with mirrored roster',()=>{const c={...cfg,pinOpen:{head:Date.now()+1800000}},batch=writeBatch(owner);batch.set(doc(owner,K+'config/main'),c);batch.set(doc(owner,K+'login/roster'),roster(c));return batch.commit();});
 await check('raw owner cannot keep changing roles after setup',()=>updateDoc(doc(owner,K+'config/main'),{headId:'staff'}),false);
 await off(async d=>{await deleteDoc(doc(d,K+'config/main'));await deleteDoc(doc(d,K+'login/roster'));});
 await check('fresh owner creates destination config/roster and imports only the head PIN pair',()=>{const c={...cfg,proofWords:['brie'],proofV:1,proofEvent:'copied-word'},batch=writeBatch(owner);batch.set(doc(owner,K+'config/main'),c);batch.set(doc(owner,K+'login/roster'),roster(c));batch.set(doc(owner,K+'staffpins/head'),{hash:hash('head')});batch.set(doc(owner,K+'pinset/head'),{at:3});return batch.commit();});
 await check('raw owner cannot import an unrelated staff PIN',()=>setDoc(doc(owner,K+'staffpins/new-staff'),{hash:hash('staff')}),false);
 const moved=await issue('primary-moved','head','personal',3);await grant('primary-moved',moved);
 await check('destination primary gains admin only after its own PIN session and grant',()=>getDoc(doc(db('primary-moved'),K+'config/admins')));
 console.log(`${fails} failed of ${n} device-auth rule checks`);
}finally{await env.cleanup();}
if(fails)process.exitCode=1;
