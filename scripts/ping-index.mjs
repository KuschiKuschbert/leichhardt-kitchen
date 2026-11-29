// The release workflow checks the query first. It can add one named composite, never delete an index or a record.
import { pathToFileURL } from 'node:url';
import venues from './venues.cjs';
const ping = { collection: 'directnotes', name: 'Personal-ping', fields: ['to', 'until'] };
const expiry = { collection: 'expiryBatches', name: 'Prep expiry', fields: ['open', 'section'] };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const failedPrecondition = e => e.code === 9 || e.code === 'failed-precondition';

async function ensureIndex(spec, api, pause = sleep, conflicts = 0) {
  const fields = spec.fields.map(fieldPath => ({fieldPath, order: 'ASCENDING'}));
  const parent = 'collectionGroups/' + spec.collection + '/indexes';
  let index, token = '';
  do {
    const page = await api(parent + (token ? '?pageToken=' + encodeURIComponent(token) : ''));
    index = (page.indexes || []).find(x => {
      const parts = x.fields || [], last = parts.at(-1);
      const ordered = last?.fieldPath === '__name__' ? parts.slice(0, -1) : parts;
      return x.queryScope === 'COLLECTION' && ordered.length === fields.length &&
        (!last || last.fieldPath !== '__name__' || last.order === 'ASCENDING') &&
        fields.every((f,i) => ordered[i].fieldPath === f.fieldPath && ordered[i].order === f.order);
    });
    token = page.nextPageToken || '';
  } while (!index && token);
  if (!index) {
    try {
      let op = await api(parent, 'POST', {queryScope:'COLLECTION', fields});
      for (let tries=0; !op.done && tries<96; tries++) { await pause(5000); op=await api(op.name); }
      if (!op.done) throw new Error(spec.name + ' index creation timed out.');
      if (op.error) throw new Error(spec.name + ' index creation failed with code ' + op.error.code);
      index=op.response;
    } catch (e) {
      if (e.status !== 409 || conflicts >= 2) throw e;
      await pause(5000);
      return ensureIndex(spec, api, pause, conflicts + 1);
    }
  }
  for (let tries=0; index && index.state!=='READY' && tries<96; tries++) {
    if (index.state==='NEEDS_REPAIR') throw new Error(spec.name + ' index needs repair.');
    await pause(5000); index=await api(index.name);
  }
  if (!index || index.state!=='READY') throw new Error(spec.name + ' index is not ready.');
}
export function ensurePingIndex(api, pause, conflicts) { return ensureIndex(ping, api, pause, conflicts); }
export async function preparePingQuery(check, api, pause) {
  try { await check(); return; } catch(e) { if (!failedPrecondition(e)) throw e; }
  await ensureIndex(ping,api,pause);
  await check();
}

// Query only the empty probe kitchen; collection-scope indexes apply to every parent path.
// A reference cursor creates the same logical __name__ startAfter bound as the last result of a page.
export function expiryChecks(collection, documentId) {
  const checks = [];
  const current = '__index_probe_current__', previous = '__index_probe_previous__';
  for (const names of [current, [current, previous]]) {
    const query = collection.where('section', Array.isArray(names) ? 'in' : '==', names)
      .where('open', '==', true).orderBy(documentId);
    checks.push(() => query.limit(101).get(), () => query.startAfter(collection.doc('expiry-index-page-cursor')).limit(101).get());
  }
  return { sections: checks, open: () => collection.where('open','==',true).get(),
    recent: () => collection.where('at','>=',0).get() };
}

export async function prepareExpiryQueries(checks, api, pause) {
  // A single-field exemption needs an explicit field-level decision. Never replace its settings.
  for (const [check, field] of [[checks.open, 'open'], [checks.recent, 'at']]) {
    try { await check(); }
    catch (e) {
      if (failedPrecondition(e) && /index/i.test(e.message)) {
        throw new Error('Prep expiry archive query requires the ' + field + ' ascending single-field collection index.');
      }
      throw e;
    }
  }
  async function sections() { for (const check of checks.sections) await check(); }
  try { await sections(); }
  catch (e) {
    if (!failedPrecondition(e) || !/index/i.test(e.message)) throw e;
    await ensureIndex(expiry, api, pause);
    await sections();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const prep = args.length === 1 && args[0] === '--prep-expiry';
  if (args.length && !prep) throw new Error('Unrecognised index check.');
  if (prep && (!process.env.VENUE || venues.venueById(process.env.VENUE).prepChart !== true)) {
    throw new Error('Prep expiry indexing needs a venue opted into the Prep chart.');
  }
  const {cert, initializeApp, deleteApp} = await import('firebase-admin/app');
  const {getFirestore, FieldPath} = await import('firebase-admin/firestore');
  let account;
  try { account=JSON.parse(process.env.FIREBASE_SA||'{}'); } catch { throw new Error('The existing Firebase service-account configuration is invalid.'); }
  if (account.project_id !== venues.scriptProject()) throw new Error('Use this venue\'s own Firebase service account.');
  const credential=cert(account), app=initializeApp({credential, projectId:account.project_id});
  const base='projects/'+account.project_id+'/databases/(default)/';
  const api=async (path,method='GET',body)=>{
    const name=path.startsWith('projects/') ? path : base+path;
    if (!name.startsWith(base) || /(^|\/)\.\.(\/|$)/.test(name)) throw new Error('Unexpected index resource.');
    let token;
    try { token=await credential.getAccessToken(); } catch { throw new Error('Existing Firebase credentials could not authorize index preparation.'); }
    const response=await fetch('https://firestore.googleapis.com/v1/'+name,{method,headers:{Authorization:'Bearer '+token.access_token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
    if (!response.ok) { const e=new Error('Firestore index API returned HTTP '+response.status);e.status=response.status;throw e; }
    return response.json();
  };
  try {
    const db=getFirestore(app);
    if (prep) {
      await prepareExpiryQueries(expiryChecks(db.collection('kitchens').doc('expiry-index-probe').collection('expiryBatches'), FieldPath.documentId()), api);
      console.log('Open and renamed section pages and both expiry archive queries are ready with the deployed indexes.');
    } else {
      const check=()=>db.collection('kitchens').doc(process.env.KITCHEN_PIN||'index-check').collection('directnotes')
        .where('to','==','__index_probe__').where('until','>=',new Date().toISOString().slice(0,10)).limit(1).get().catch(e=>{const failure=new Error('Recipient/date query validation failed with code '+e.code);failure.code=e.code;throw failure;});
      await preparePingQuery(check,api);
      console.log('The recipient/date query is ready with the deployed indexes. No kitchen records changed.');
    }
  } catch(e) {
    if(e.status===403) {
      const spec = prep ? expiry : ping;
      console.error('Create a COLLECTION-scope '+spec.collection+' index with '+spec.fields.join(' ASCENDING and ')+' ASCENDING in Firebase, then rerun. No broader service-account role is needed once the query works.');
    }
    // Firestore may include the project, document path and a signed-in console link in raw errors.
    console.error(/^(Firestore index API|Personal-ping index|Prep expiry (?:index|archive query)|Existing Firebase credentials|Recipient\/date query)/.test(e.message||'') ? e.message : 'Index preparation failed. Check the venue, query indexes, service-account permissions and connectivity.');
    process.exitCode=1;
  } finally { await deleteApp(app); }
}
