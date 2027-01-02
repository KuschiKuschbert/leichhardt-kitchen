/* Live service stock is keyed by the Prep line AND its completion stamp. The same line ticked
   again gets a different physical batch. No food, person, operation or read result is stored on disk. */
(function () {
  'use strict';
  const snapshots = new WeakMap();
  const undoTickets = new WeakMap();
  const recentTicks = new Map();
  // How long a saved label can be taken back. firestore.rules holds the same two minutes by the server's clock.
  const LABEL_UNDO_MS = 120000;
  // An Undo that has not left this phone this soon after the tap is dropped: it must never happen later by itself.
  const UNDO_SEND_MS = 5000;
  function rememberTick(id,s) {
    const cutoff=io().time()-120000;
    for(const [key,ticket] of recentTicks)if(ticket.at<cutoff || ticket.key!==s.key)recentTicks.delete(key);
    recentTicks.set(id,{key:s.key,at:io().time()});
  }
  const inFlight = new Set();
  const views = new Set();
  /* The chef's row on All is a picture of one server read. This count moves when a stock write on this device starts or
     ends, and when the signal drops: a read asked before then is not used, and one already shown may be old. */
  let generation=0;
  window.addEventListener('offline',()=>{generation++;});
  function counted(p) { const moved=()=>{generation++;}; moved(); p.then(moved,moved); return p; }
  function write(ops,context,check) { return counted(io().write(ops,context,check)); }
  function device() { return {generation}; }
  async function holdTerminal(rows,s,send) {
    if(!rows.length)return send();
    for(const b of rows)validRow(b,s);
    // the add path closes tubs through prep.js's own write, so it is counted here
    const write=()=>counted(Promise.resolve(send()));
    const entries=rows.map(batch=>({key:s.context.identity,batch}));
    entries.forEach(h=>inFlight.add(h));
    views.forEach(view=>view(s.context.identity,entries,'start'));
    let saved=false;
    try {const result=await write();saved=true;return result;}
    finally {
      entries.forEach(h=>{inFlight.delete(h);if(saved)recentTicks.delete(h.batch.id);});
      views.forEach(view=>view(s.context.identity,entries,saved?'saved':'failed'));
    }
  }
  function publish(s,batch) {
    // A later page is a bounded one-shot read. Apply this phone's acknowledged edit there even
    // when it lies outside the first page's live query, without another collection read.
    views.forEach(view=>view(s.context.identity,[{batch}],'changed'));
  }
  function trackUsed(rows,write) { return holdTerminal(rows || [],scope('tick'),write); }
  function io() { return window.LK_PREP_EXPIRY_IO; }
  function chart() { return window.LK_FOOD_EXPIRY; }
  function error(code, message) { return Object.assign(new Error(message), {code}); }
  function scope(capability,viewDay,trackedUndo) {
    const s = io() && io().scope(viewDay,trackedUndo);
    if (!s || capability && !s[capability]) throw error('permission-denied', 'Unlock Prep with your PIN, or ask the chef.');
    return s;
  }
  function current(s,viewDay,trackedUndo) {
    if (scope(null,viewDay,trackedUndo).key !== s.key) throw error('cancelled', 'Prep changed. Open it again.');
  }
  function sourceKey(day, id, stamp) { return day + '~' + id + '~' + stamp; }
  function normal(text) { return String(text || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function rawSection(item) { return item.station || 'General'; }
  function bind(batch, s) { snapshots.set(batch,{key:s.key,identity:s.context.identity}); return batch; }
  function validRow(b,s,retainDisposal) {
    if (b && [...inFlight].some(h=>h.key===s.context.identity && h.batch.id===b.id))throw error('failed-precondition','This tub is already used or thrown out. It is waiting to send.');
    const owner=b && snapshots.get(b);
    if (!owner || (owner.key!==s.key && !(retainDisposal && owner.identity===s.context.identity)) || !Number.isSafeInteger(b.v) || b.v < 1 ||
      b.id !== sourceKey(b.sourceDay, b.sourceId, b.tickAt)) throw error('failed-precondition', 'Open the section again and choose the tub.');
  }
  function labels(raw, day) {
    const data = {}, fields = raw || {};
    data.category = fields.category || '';
    if (data.category && !chart().categories.includes(data.category)) throw error('invalid-argument', 'Choose a kind of food from the list.');
    data.storage = fields.storage || 'unknown';
    if (!['unknown','fridge','vac','freezer'].includes(data.storage)) throw error('invalid-argument', 'Choose how it is stored.');
    for (const key of ['made','useBy','bestBefore','checkOn']) {
      data[key] = fields[key] || '';
      if (data[key] && !chart().validDate(data[key])) throw error('invalid-argument', 'Check the date you typed.');
    }
    if (data.made && data.made > day) throw error('invalid-argument', 'The day it was made or opened cannot be after the day it was ticked.');
    if(data.made && data.checkOn && data.checkOn<data.made)throw error('invalid-argument','The day to look at it cannot be before it was made.');
    return data;
  }
  function watch(section, next, fail) {
    let s;
    try { s = scope(); } catch (e) { fail(e); return function () {}; }
    if (!section || section === 'All') { fail(error('invalid-argument', 'Choose a section.')); return function () {}; }
    let active=true, previous=[], cursor=null, truncated=false, version=0, fresh=false, busy=false;
    function here() { return active && io().scope()?.key===s.key; }
    function append(docs) {
      const page=docs.slice(0,100);
      previous.push(...page.map(d=>bind(Object.assign({},d.data(),{id:d.id}),s)));
      cursor=page.at(-1);truncated=docs.length>100;
    }
    function sectionMatch(b) { return normal(io().section(b.section))===normal(io().section(section)); }
    function notify(pending) {
      const visible=previous.slice();
      // An open==true query can lose a locally closed document AND claim no pending writes on its
      // remaining docs. Keep this cook's exact outstanding tubs until W acknowledges the same operation.
      for(const h of inFlight){
        if(h.key!==s.context.identity || !sectionMatch(h.batch))continue;
        const at=visible.findIndex(b=>b.id===h.batch.id);
        const row=Object.assign({},h.batch,{_expiryPending:true});
        if(at<0)visible.push(row);else visible[at]=row;
        pending=true;
      }
      next({rows:visible,fresh,fromCache:!fresh,pending,truncated,loadMore});
    }
    function settle(key,entries,status) {
      if(!here() || key!==s.context.identity)return;
      const own=entries.filter(h=>sectionMatch(h.batch));
      if(!own.length)return;
      if(status==='changed'){
        for(const h of own){
          const at=previous.findIndex(b=>b.id===h.batch.id);
          if(at>=0 && previous[at].v<=h.batch.v)previous[at]=bind(Object.assign({},h.batch),s);
        }
      }
      if(status==='saved')previous=previous.filter(b=>!own.some(h=>h.batch.id===b.id));
      if(status==='failed')for(const h of own){if(!previous.some(b=>b.id===h.batch.id))previous.push(h.batch);}
      notify(false);
    }
    async function loadMore(){
      if(!here() || !fresh || !cursor || !truncated || busy)return;
      const v=version;busy=true;
      try {
        // Only a user's Load more tap reads another 100 active batches and one sentinel. No listener per page.
        const sn=await io().page(io().query(section,cursor));
        if(!here() || v!==version)return;
        if(sn.metadata?.fromCache || sn.metadata?.hasPendingWrites)throw error('unavailable','Get signal to show more tubs.');
        append(sn.docs);notify(false);
      } finally { if(v===version)busy=false; }
    }
    const stop=io().watch(io().query(section),function(snap){
      if(!here())return;
      version++;busy=false;
      const pending=!!snap.metadata?.hasPendingWrites || snap.docs.some(d=>d.metadata?.hasPendingWrites);
      fresh=!snap.metadata?.fromCache && !pending;
      if(fresh){previous=[];append(snap.docs);}
      // A pending close or an empty cache must not claim food has gone. Keep the last confirmed stock visible.
      notify(pending);
    },function(e){if(here())fail(e);});
    views.add(settle);
    return function(){active=false;previous=[];views.delete(settle);stop();};
  }
  /* Every section at once, for the chef's row on All (docs/expiry-seen-options/brief.md, step 1): one picture of the open
     tubs from the server, oldest tick first, or nothing. No listener, nothing kept on disk, never the cache. 1 tub read a
     tub and at most 101, plus the rules' own lookups. full, on a tap only: every page after the first too, as one picture.
     The answer carries the device's count from when it was asked, for the page to compare. */
  async function every() {
    const identity=scope().context.identity, asked=generation;
    const sn=await io().page(io().openQuery());
    if(scope().context.identity!==identity)throw error('cancelled','Prep changed. Open it again.');
    if(sn.metadata?.fromCache || sn.metadata?.hasPendingWrites || sn.docs.some(d=>d.metadata?.hasPendingWrites))
      throw error('unavailable','Get signal to check every section.');
    return {rows:sn.docs.slice(0,100).map(d=>Object.assign({},d.data(),{id:d.id})),more:sn.docs.length>100,asked};
  }
  async function readForDraft(id,version,identity) {
    const s=scope('tick');
    if(s.context.identity!==identity)throw error('cancelled','Use the PIN of the person who started this.');
    if(typeof id!=='string' || !/^\d{4}-\d{2}-\d{2}~[a-zA-Z0-9_-]{1,160}~[1-9]\d{0,15}$/.test(id) ||
      !Number.isSafeInteger(version) || version<1)throw error('failed-precondition','Choose the tub again.');
    // Explicit Resume after lock/day-change only: one server document, even when the cook's section has changed.
    const sn=await io().get(io().batchRef(id));
    current(s);
    if(sn.metadata?.fromCache || sn.metadata?.hasPendingWrites)throw error('unavailable','Get signal to check this tub.');
    const b=sn.exists() && sn.data();
    if(!b || !b.open || b.v!==version || id!==sourceKey(b.sourceDay,b.sourceId,b.tickAt))
      throw error('failed-precondition','This tub has changed. Check it, then try again.');
    return bind(Object.assign({},b,{id}),s);
  }
  async function tick(day, item, patch, facts, context, check) {
    const s = scope('tick');
    if (s.day !== day || !item || !item.id || item.deleted || !patch.done || !Number.isSafeInteger(patch.doneAt))
      throw error('failed-precondition', 'This Prep line changed. Check it again.');
    const id = sourceKey(day,item.id,patch.doneAt);
    const data = Object.assign(labels(facts,day), {sourceDay:day,sourceId:item.id,tickAt:patch.doneAt,
      name:item.text,section:rawSection(item),open:true,outcome:'',qualityOn:'',recheckOn:'',recheckNext:'',
      planDay:'',planId:'',wasteDay:'',moreBefore:{},v:1,lastOp:'tick',at:patch.doneAt});
    await write([['upd',io().itemRef(day,item.id),Object.assign({},patch,{expiryId:id})],
      ['set',io().batchRef(id),data]],context || s.context,check);
    if(io().scope()?.key===s.key){
      rememberTick(id,s);
      // A queued ordinary tick can be acknowledged in the same turn. Record this paired
      // commit before the ordinary tick's receipt checks which Prep lines are still pending.
      io().recordTickAck?.(item.id,patch.doneAt);
    }
    return id;
  }
  async function cancelTick(day,item,patch,context,check) {
    const s = scope('tick',day,true), id=item.expiryId;
    if (day>s.day || !io().canUntick(item) || !id || id !== sourceKey(day,item.id,item.doneAt) || patch.done)
      throw error('failed-precondition','This tub has changed. Check the tick again.');
    const ref=io().batchRef(id), ops=[];
    const sourceOp=['upd',io().itemRef(day,item.id),Object.assign({},patch,{expiryId:''})];
    const recent=recentTicks.get(id);
    if(!check && recent?.key===s.key && io().time()-recent.at<120000){
      // A just-confirmed personal tick has a known v1. Its native Undo can queue atomically offline;
      // a newer stock action makes the revision pair fail together, never reviving a discarded tub.
      try {
        await write([sourceOp,['upd',ref,change({v:1},'cancel',{open:false,outcome:'cancelled'})]],context || s.context);
        recentTicks.delete(id);return;
      } catch(e) {
        if(!['permission-denied','failed-precondition'].includes(e?.code))throw e;
        current(s,day,true);recentTicks.delete(id);
      }
    }
    // A tracked undo needs the current stock version, including other devices' outcomes. The paired untick
    // is never sent on its own; an offline transaction leaves the original tick and stock intact for retry.
    await write(ops,context || s.context,async tx=>{
      ops.length=0;current(s,day,true);
      if(check)await check(tx);
      const sn=await tx.get(ref);
      if(!sn.exists())throw error('failed-precondition','This tub could not be found.');
      const b=sn.data();
      ops.push(sourceOp);
      if(b.open)ops.push(['upd',ref,change(b,'cancel',{open:false,outcome:'cancelled'})]);
    });
  }
  function change(b,op,fields) {
    return Object.assign({v:b.v+1,lastOp:op,at:io().time()},fields);
  }
  function followup(b, tomorrow) {
    const days = [...new Set([b.recheckOn,b.recheckNext,tomorrow].filter(Boolean))].sort();
    // One carried-over check locates the same physical tub. Keep tomorrow separately until earlier checks are seen.
    return {recheckOn:days[0],recheckNext:days.length>1?days[days.length-1]:''};
  }
  function usedOps(rows,section,text) {
    if(!rows || !rows.length)return [];
    const s=scope('tick');
    const ids=new Set();
    return rows.map(b=>{
      validRow(b,s);
      const status=chart().classify(b,s.day);
      if(!b.open || ids.has(b.id) || normal(b.name)!==normal(text) || normal(io().section(b.section))!==normal(io().section(section || 'General')) ||
        !status.attention || status.state==='blocked' || status.state==='review') throw error('failed-precondition','Choose the tubs again.');
      ids.add(b.id);
      return ['upd',io().batchRef(b.id),change(b,'used',{outcome:'used',open:false})];
    });
  }
  // One exact-document read only after an uncertain acknowledgement. Never infer a save from cache,
  // or create a second measured entry. The same revision, recorder, action stamp and values prove this write.
  async function landed(ref,patch,s) {
    const sn=await io().get(ref).catch(()=>null);
    const saved=sn && sn.exists() && !sn.metadata?.fromCache && !sn.metadata?.hasPendingWrites && sn.data();
    // A second tap on Undo carries a new time: the version, the person and the values say the first one landed.
    return !!saved && saved.by===s.person.id && Object.keys(patch).every(k=>k==='labelBefore' || k==='at' && patch.lastOp==='undoLabel' || saved[k]===patch[k]);
  }
  async function act(b,op,input) {
    const s=scope(op==='more'?'add':'tick');
    const fields=input||{};
    const retained=op==='discard' && (fields.disposalDay!==undefined || fields.disposalAt!==undefined);
    validRow(b,s,retained);
    if(retained) {
      const at=fields.disposalAt, t=io().time();
      if(!Number.isSafeInteger(at) || at<b.at || at<t-86400000 || at>t+60000 ||
        !chart().validDate(fields.disposalDay) || io().dayAt(at)!==fields.disposalDay)
        throw error('failed-precondition','The time it was thrown out can no longer be saved. Check what you typed.');
      // Locked drafts may only resume under the same persistent device and original person.
      if(snapshots.get(b).key!==s.key)b=bind(Object.assign({},b),s);
    }
    if(op==='more')return planMore(b,s);
    if(!b.open)throw error('failed-precondition','This tub is already used up or thrown out.');
    const view=chart().classify(b,s.day), ref=io().batchRef(b.id);
    let delta, waste=null;
    if(op==='label'){
      delta=labels(Object.assign({},b,fields),b.sourceDay);
      for(const k of Object.keys(delta)) {
        if(b[k] && b[k]!=='unknown' && delta[k]!==b[k] && !(k==='category' && (!b.made || b.storage==='unknown')))throw error('failed-precondition','That part of the label is filled in already. It cannot change.');
        if(delta[k]===b[k])delete delta[k];
      }
      if(!Object.keys(delta).length)throw error('invalid-argument','Fill in something missing on the label.');
      // What this save replaces and the version it replaces, nothing more: the rules only let Undo put these back. at is
      // the server's time of this save, which the two minutes are counted from, not this phone's clock.
      delta.labelBefore=Object.assign({at:io().serverStamp()},Object.fromEntries(['v'].concat(Object.keys(delta)).map(k=>[k,b[k]])));
    }else if(op==='still'){
      if(!b.recheckOn || b.recheckOn>s.day)throw error('failed-precondition','You do not need to find this tub today.');
      delta={recheckOn:b.recheckNext>s.day?b.recheckNext:'',recheckNext:''};
    }else if(op==='quality'){
      if(view.kind!=='quality' && view.kind!=='bestbefore' || !view.attention || !view.qualityDue || view.qualityDue>s.day || b.qualityOn>=view.qualityDue)
        throw error('failed-precondition','This tub does not need checking today.');
      delta={qualityOn:s.day};
    }else if(op==='used' || op==='discard'){
      if(op==='used' && view.state==='blocked')throw error('failed-precondition','This food should not be stored like this. Ask the chef.');
      delta={open:false,outcome:op==='used'?'used':'discarded'};
      if(op==='discard'){
        if(!s.add)throw error('permission-denied','Your PIN cannot add to Wastage. Ask the chef.');
        const amount=Number(String(fields.amount ?? '').trim().replace(',','.'));
        if(!(amount>0 && amount<100000) || !/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(String(fields.amount).trim()) ||
          typeof (fields.action||'')!=='string' || (fields.action||'').length>120)throw error('invalid-argument','Type how much is left and choose a unit.');
        waste=io().waste(b,amount,fields.unit,fields.reason,fields.action||'',b.v+1);
        if(!waste)throw error('invalid-argument','Choose a unit and a reason.');
        if(retained)waste.addedAt=fields.disposalAt;
        delta.wasteDay=retained?fields.disposalDay:s.day;
      }
    }else throw error('invalid-argument','That did not work. Try again.');
    const patch=change(b,op,delta), ops=[['upd',ref,patch]];
    if(waste){patch.at=waste.addedAt;ops.push(['set',io().wasteRef(delta.wasteDay,b.id),waste]);}
    // W's native authenticated queue captures the exact day, paths and recorder. Revision rules reject
    // stale writes; one physical ID as the Wastage line ID prevents duplicate entries or half a discard.
    const commit=async()=>{
      try { await write(ops,s.context); }
      catch (e) {
        if(!['unknown','deadline-exceeded','unavailable'].includes(e?.code) || io().scope()?.key!==s.key)throw e;
        if(!await landed(ref,patch,s))throw e;
      }
    };
    if(delta.open===false)await holdTerminal([b],s,commit);else await commit();
    recentTicks.delete(b.id);
    if(waste)io().pastWaste(delta.wasteDay,s.context.identity);
    const saved=bind(Object.assign({},b,patch,{by:s.person.id}),s);
    if(saved.open)publish(s,saved);
    const result={id:b.id,batch:saved};
    // The save has just been answered, so the server stamped it no later than now. The button goes by that.
    if(op==='label'){
      result.undo={until:io().time()+LABEL_UNDO_MS};
      undoTickets.set(result.undo,{ledger:s.key,label:saved});
    }
    return result;
  }
  /* Takes back the last label save, from the phone that saved it. Nothing is read: the version, the person and the two
     minutes are checked by the rules. A check makes W use a transaction, and one attempt means Firebase never sends it
     again by itself (its default is five, so a tap with no signal could land later). The check also drops a tap that
     waited: no signal, another person, or more than a few seconds before it could go. */
  async function undoLabel(token) {
    const s=scope('tick'), u=undoTickets.get(token);
    if(!u || !u.label || u.ledger!==s.key || io().time()>=token.until)throw error('failed-precondition','This can no longer be undone.');
    const {v,at,...before}=u.label.labelBefore, patch=change(u.label,'undoLabel',Object.assign(before,{labelBefore:{}}));
    const ref=io().batchRef(u.label.id), tapped=performance.now();
    const once=Object.assign({},s.context,{transactionOptions:{maxAttempts:1}});
    const fresh=()=>navigator.onLine===false || io().scope()?.key!==s.key || performance.now()-tapped>UNDO_SEND_MS
      ? Promise.reject(error('unavailable','Get signal to undo this.')) : Promise.resolve();
    try { await write([['upd',ref,patch]],once,fresh); }
    catch(e) {
      // a lost answer is asked again by the SDK, and the second ask of an Undo that landed is refused
      const asked=['permission-denied','unknown','deadline-exceeded','unavailable'].includes(e?.code) && io().scope()?.key===s.key;
      if(!asked || !await landed(ref,patch,s))throw asked && e.code==='permission-denied'?error('failed-precondition','This can no longer be undone.'):e;
    }
    undoTickets.delete(token);
    const saved=bind(Object.assign({},u.label,patch,{by:s.person.id}),s);
    publish(s,saved);
    return saved;
  }
  function sameJob(job,b) {
    if(!job || job.done || job.deleted || normal(job.text)!==normal(b.name))return false;
    const target=rawSection(job);
    return target===b.section || io().sectionIndex(b.section,target)>=0;
  }
  async function planMore(b,s) {
    if(!s.freshItems)throw error('unavailable','Get signal to check today’s Prep list.');
    const compatible=s.items.filter(x=>!x.done && !x.deleted && normal(x.text)===normal(b.name) &&
      normal(io().section(rawSection(x)))===normal(io().section(b.section)));
    if(compatible.length>1 || compatible.some(x=>x._unsent || !sameJob(x,b)))
      throw error('failed-precondition','This is already on Prep. Check that line before you add another.');
    const hash=await io().hash(normal(b.name)+'\n'+normal(io().section(b.section)));
    current(s);
    const prefix='exp-'+hash.slice(0,48)+'-';
    let n=1;
    while(s.items.some(x=>x.id===prefix+n))n++;
    const planId=compatible.length?compatible[0].id:prefix+n;
    const item=io().itemRef(s.day,planId), ref=io().batchRef(b.id), ops=[];
    let result, ticket, createdJob, changed;
    // Only this deliberate tap reads two documents. Re-read inside W's transaction on a race, so two cooks
    // asking for the same food share the same unchecked job and each physical tub retains its own follow-up.
    await write(ops,s.context,async tx=>{
      current(s);ops.length=0;ticket=null;createdJob=null;changed=null;
      const [stock,planned]=await Promise.all([tx.get(ref),tx.get(item)]);
      const live=stock.exists()?stock.data():null, job=planned.exists()?planned.data():null;
      if(!live || live.name!==b.name || live.section!==b.section || live.open!==b.open)
        throw error('failed-precondition','This tub changed. Check if it is used up or thrown out.');
      if(job && !sameJob(job,b) || !job && compatible.length)
        throw error('failed-precondition','Today’s Prep line changed. Open the list again and try.');
      const created=!job, target=job?rawSection(job):io().section(b.section);
      const marker={expiryPrep:true,expiryPlanUse:b.id,dupOk:true};
      if(target!==b.section) {
        const slot=io().sectionIndex(b.section,target);
        if(slot<0)throw error('failed-precondition','Check which section this tub and its Prep line are in.');
        marker.expirySectionIndex=slot;
      }
      if(created){
        createdJob=Object.assign(io().item(b.name,target==='General'?'':target),marker,{by:s.person.id});
        ops.push(['set',item,createdJob]);
      }else if(Object.keys(marker).some(k=>job[k]!==marker[k]))ops.push(['upd',item,marker]);
      // A discarded replacement is ordinary new work; it cannot schedule a follow-up on closed stock.
      const next=live.open?io().tomorrow(s.day):'';
      const dates=live.open?followup(live,next):{};
      const linked=live.open && (live.planId!==planId || live.planDay!==s.day || dates.recheckOn!==live.recheckOn || dates.recheckNext!==live.recheckNext);
      if(linked){
        const before={recheckOn:live.recheckOn,recheckNext:live.recheckNext,planDay:live.planDay,planId:live.planId,created};
        const patch=change(live,'more',Object.assign(dates,{planId,planDay:s.day,moreBefore:before}));
        ops.push(['upd',ref,patch]);
        changed=Object.assign({},live,patch,{id:b.id,by:s.person.id});
      }
      result={id:b.id,planId,reused:!created,recheckOn:next};
      if(created || linked)ticket={ledger:s.key,day:s.day,batchId:b.id,planId,linked,created,createdJob,v:live.v+Number(linked),at:io().time()};
    });
    if(changed)publish(s,changed);
    if(ticket)recentTicks.delete(b.id);
    if(ticket){const token={created:ticket.created};undoTickets.set(token,ticket);result.undo=token;}
    return result;
  }
  async function undoMore(token) {
    const s=scope('add'), u=undoTickets.get(token);
    if(!u || u.ledger!==s.key || u.day!==s.day || io().time()-u.at>=120000)
      throw error('failed-precondition','This can no longer be undone.');
    const ref=io().batchRef(u.batchId),item=io().itemRef(u.day,u.planId),ops=[];
    let changed;
    await write(ops,s.context,async tx=>{
      current(s);ops.length=0;
      const [stock,plan]=await Promise.all([tx.get(ref),tx.get(item)]);
      const live=stock.exists() && stock.data(), job=plan.exists() && plan.data();
      if(!live || !job || job.done || job.deleted || u.created && (Object.keys(job).length!==Object.keys(u.createdJob).length || Object.keys(job).some(k=>job[k]!==u.createdJob[k])) ||
        u.linked && (live.v!==u.v || live.lastOp!=='more' || live.by!==s.person.id ||
          live.planDay!==u.day || live.planId!==u.planId))
        throw error('failed-precondition','Something else changed. Check the Prep line before you remove it.');
      if(u.linked){
        const prev=live.moreBefore;
        const patch=change(live,'undoMore',{recheckOn:prev.recheckOn,recheckNext:prev.recheckNext,
          planDay:prev.planDay,planId:prev.planId,moreBefore:{}});
        ops.push(['upd',ref,patch]);changed=Object.assign({},live,patch,{id:u.batchId,by:s.person.id});
      }
      if(u.created)ops.push(['upd',item,{deleted:true,deletedAt:io().time(),deletedBy:s.person.name}]);
    });
    if(changed)publish(s,changed);
    undoTickets.delete(token);
  }
  window.LK_PREP_EXPIRY_STORE=Object.freeze({watch,every,device,readForDraft,tick,cancelTick,usedOps,trackUsed,act,undoMore,undoLabel});
})();
