/* Live service stock is keyed by the Prep line AND its completion stamp. The same line ticked
   again gets a different physical batch. No food, person, operation or read result is stored on disk. */
(function () {
  'use strict';
  const snapshots = new WeakMap();
  const undoTickets = new WeakMap();
  const recentTicks = new Map();
  function rememberTick(id,s) {
    const cutoff=io().time()-120000;
    for(const [key,ticket] of recentTicks)if(ticket.at<cutoff || ticket.key!==s.key)recentTicks.delete(key);
    recentTicks.set(id,{key:s.key,at:io().time()});
  }
  const inFlight = new Set();
  const views = new Set();
  async function holdTerminal(rows,s,write) {
    if(!rows.length)return write();
    for(const b of rows)validRow(b,s);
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
    if (!s || capability && !s[capability]) throw error('permission-denied', 'Unlock today’s Prep with the required permission.');
    return s;
  }
  function current(s,viewDay,trackedUndo) {
    if (scope(null,viewDay,trackedUndo).key !== s.key) throw error('cancelled', 'This Prep session changed. Open the item again.');
  }
  function sourceKey(day, id, stamp) { return day + '~' + id + '~' + stamp; }
  function normal(text) { return String(text || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function rawSection(item) { return item.station || 'General'; }
  function bind(batch, s) { snapshots.set(batch,{key:s.key,identity:s.context.identity}); return batch; }
  function validRow(b,s,retainDisposal) {
    if (b && [...inFlight].some(h=>h.key===s.context.identity && h.batch.id===b.id))throw error('failed-precondition','This batch already has a stock outcome waiting to send.');
    const owner=b && snapshots.get(b);
    if (!owner || (owner.key!==s.key && !(retainDisposal && owner.identity===s.context.identity)) || !Number.isSafeInteger(b.v) || b.v < 1 ||
      b.id !== sourceKey(b.sourceDay, b.sourceId, b.tickAt)) throw error('failed-precondition', 'Refresh the section and choose the tub again.');
  }
  function labels(raw, day) {
    const data = {}, fields = raw || {};
    data.category = fields.category || '';
    if (data.category && !chart().categories.includes(data.category)) throw error('invalid-argument', 'Choose a category from the acceptance chart.');
    data.storage = fields.storage || 'unknown';
    if (!['unknown','fridge','vac','freezer'].includes(data.storage)) throw error('invalid-argument', 'Choose the actual storage.');
    for (const key of ['made','useBy','bestBefore','checkOn']) {
      data[key] = fields[key] || '';
      if (data[key] && !chart().validDate(data[key])) throw error('invalid-argument', 'Check the date entered for this batch.');
    }
    if (data.made && data.made > day) throw error('invalid-argument', 'The actual prep or opening date cannot be later than the original prep tick.');
    if(data.made && data.checkOn && data.checkOn<data.made)throw error('invalid-argument','The quality check date must be on or after the prep date.');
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
        // a new tub comes with the live list's own answer
        if(!own.some(h=>previous.some(b=>b.id===h.batch.id)))return;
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
        if(sn.metadata?.fromCache || sn.metadata?.hasPendingWrites)throw error('unavailable','Reconnect to load more batches.');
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
  /* Every section at once, for the chef's row on All (docs/expiry-seen-options/brief.md, step 1). Never a listener: look()
     is one server read of the open tubs, oldest tick first: 1 tub read each and at most 101, plus the rules' own lookups.
     The page asks when a chef opens All and on Check again. more() is the next 100, on a tap only. Nothing here is kept on
     disk, and the cache is never used. One record of each tub, whoever read it last: this list's own pages, a section's
     live list and this phone's acknowledged saves all write to it, the newest version wins and a closed tub never comes
     back. The last two cost no read. */
  function every(next) {
    const identity=scope().context.identity, closed=new Set();
    let active=true, rows=[], cursor=null, more=false, read=0, turn=0;
    function learn(b) {
      if(b.open===false){close(b.id);return;}
      if(closed.has(b.id))return;
      const at=rows.findIndex(x=>x.id===b.id);
      if(at<0)rows.push(b);else if(!(rows[at].v>b.v))rows[at]=b;
    }
    function close(id) {closed.add(id);rows=rows.filter(b=>b.id!==id);}
    function notify() {
      const visible=rows.slice();
      for(const h of inFlight){
        if(h.key!==identity)continue;
        // A close still on its way is not a close yet: the tub stays on the list, marked, until the server has it.
        const at=visible.findIndex(b=>b.id===h.batch.id), row=Object.assign({},h.batch,{_expiryPending:true});
        if(at<0)visible.push(row);else visible[at]=row;
      }
      next({rows:visible,more,read});
    }
    function settle(key,entries,status) {
      if(!active || key!==identity)return;
      if(status==='saved')entries.forEach(h=>close(h.batch.id));
      if(status==='changed')entries.forEach(h=>learn(Object.assign({},h.batch)));
      notify();
    }
    async function page(from) {
      const t=++turn, sn=await io().page(io().openQuery(from));
      if(!active || t!==turn)return false;
      if(scope().context.identity!==identity)throw error('cancelled','This Prep session changed.');
      if(sn.metadata?.fromCache)throw error('unavailable','Reconnect to check every section.');
      const docs=sn.docs.slice(0,100), known=new Map(rows.map(b=>[b.id,b]));
      // A look from the top replaces the list: what it no longer has was closed.
      if(!from){rows=[];read=0;}
      for(const d of docs){
        const got=Object.assign({},d.data(),{id:d.id},d.metadata?.hasPendingWrites?{_expiryPending:true}:{}), old=known.get(d.id);
        learn(old && old.v>got.v?old:got);
      }
      read+=docs.length;more=sn.docs.length>100;cursor=more?docs.at(-1):null;
      notify();
      return true;
    }
    views.add(settle);
    return {
      look:()=>page(null),
      more:()=>cursor?page(cursor):Promise.resolve(false),
      // A section's own live list is newer than the last look. It overrides what it holds, and a tub it no longer has was
      // closed. A list of more than 100 is not complete: a tub past its last one is not missing.
      section(name,live,complete) {
        const names=io().sectionNames(name), have=new Set(live.map(b=>b.id));
        const last=live.filter(b=>!b._expiryPending).reduce((m,b)=>b.id>m?b.id:m,'');
        rows=rows.filter(b=>!names.includes(b.section) || have.has(b.id) || !complete && b.id>last);
        live.filter(b=>!b._expiryPending).forEach(b=>learn(Object.assign({},b)));
        notify();
      },
      drop(id) {close(id);notify();},
      stop() {active=false;rows=[];cursor=null;views.delete(settle);}
    };
  }
  // One named tub, on a tap, when its section's live list no longer has it: 1 read, to say who closed it and how.
  async function outcome(id) {
    const s=scope(), sn=await io().get(io().batchRef(id));
    current(s);
    if(sn.metadata?.fromCache)throw error('unavailable','Reconnect to check this tub.');
    const b=sn.exists() && sn.data();
    return b?{open:b.open!==false,outcome:b.outcome,by:b.by,at:b.at}:{open:false,outcome:'',by:'',at:0};
  }
  async function readForDraft(id,version,identity) {
    const s=scope('tick');
    if(s.context.identity!==identity)throw error('cancelled','Unlock with the original recorder’s PIN.');
    if(typeof id!=='string' || !/^\d{4}-\d{2}-\d{2}~[a-zA-Z0-9_-]{1,160}~[1-9]\d{0,15}$/.test(id) ||
      !Number.isSafeInteger(version) || version<1)throw error('failed-precondition','Choose the recorded tub again.');
    // Explicit Resume after lock/day-change only: one server document, even when the cook's section has changed.
    const sn=await io().get(io().batchRef(id));
    current(s);
    if(sn.metadata?.fromCache || sn.metadata?.hasPendingWrites)throw error('unavailable','Reconnect to verify this tub.');
    const b=sn.exists() && sn.data();
    if(!b || !b.open || b.v!==version || id!==sourceKey(b.sourceDay,b.sourceId,b.tickAt))
      throw error('failed-precondition','The stock record changed. Review the tub before recording a new action.');
    return bind(Object.assign({},b,{id}),s);
  }
  async function tick(day, item, patch, facts, context, check) {
    const s = scope('tick');
    if (s.day !== day || !item || !item.id || item.deleted || !patch.done || !Number.isSafeInteger(patch.doneAt))
      throw error('failed-precondition', 'This prep line changed. Review it again.');
    const id = sourceKey(day,item.id,patch.doneAt);
    const data = Object.assign(labels(facts,day), {sourceDay:day,sourceId:item.id,tickAt:patch.doneAt,
      name:item.text,section:rawSection(item),open:true,outcome:'',qualityOn:'',recheckOn:'',recheckNext:'',
      planDay:'',planId:'',wasteDay:'',moreBefore:{},v:1,lastOp:'tick',at:patch.doneAt});
    await io().write([['upd',io().itemRef(day,item.id),Object.assign({},patch,{expiryId:id})],
      ['set',io().batchRef(id),data]],context || s.context,check);
    if(io().scope()?.key===s.key){
      rememberTick(id,s);
      // A queued ordinary tick can be acknowledged in the same turn. Record this paired
      // commit before the ordinary tick's receipt checks which Prep lines are still pending.
      io().recordTickAck?.(item.id,patch.doneAt);
      publish(s,Object.assign({},data,{id}));
    }
    return id;
  }
  async function cancelTick(day,item,patch,context,check) {
    const s = scope('tick',day,true), id=item.expiryId;
    if (day>s.day || !io().canUntick(item) || !id || id !== sourceKey(day,item.id,item.doneAt) || patch.done)
      throw error('failed-precondition','This tub has changed. Review the tick again.');
    const ref=io().batchRef(id), ops=[];
    // Acknowledged: the tub is closed on every list this phone holds, with no read.
    const cancelled=()=>views.forEach(view=>view(s.context.identity,[{batch:{id,section:rawSection(item)}}],'saved'));
    const sourceOp=['upd',io().itemRef(day,item.id),Object.assign({},patch,{expiryId:''})];
    const recent=recentTicks.get(id);
    if(!check && recent?.key===s.key && io().time()-recent.at<120000){
      // A just-confirmed personal tick has a known v1. Its native Undo can queue atomically offline;
      // a newer stock action makes the revision pair fail together, never reviving a discarded tub.
      try {
        await io().write([sourceOp,['upd',ref,change({v:1},'cancel',{open:false,outcome:'cancelled'})]],context || s.context);
        recentTicks.delete(id);cancelled();return;
      } catch(e) {
        if(!['permission-denied','failed-precondition'].includes(e?.code))throw e;
        current(s,day,true);recentTicks.delete(id);
      }
    }
    // A tracked undo needs the current stock version, including other devices' outcomes. The paired untick
    // is never sent on its own; an offline transaction leaves the original tick and stock intact for retry.
    await io().write(ops,context || s.context,async tx=>{
      ops.length=0;current(s,day,true);
      if(check)await check(tx);
      const sn=await tx.get(ref);
      if(!sn.exists())throw error('failed-precondition','This recorded batch could not be found.');
      const b=sn.data();
      ops.push(sourceOp);
      if(b.open)ops.push(['upd',ref,change(b,'cancel',{open:false,outcome:'cancelled'})]);
    });
    cancelled();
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
        !status.attention || status.state==='blocked' || status.state==='review') throw error('failed-precondition','Choose each matching due tub again.');
      ids.add(b.id);
      return ['upd',io().batchRef(b.id),change(b,'used',{outcome:'used',open:false})];
    });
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
        throw error('failed-precondition','The recorded disposal day or time is no longer valid. Review the measured entry.');
      // Locked drafts may only resume under the same persistent device and original person.
      if(snapshots.get(b).key!==s.key)b=bind(Object.assign({},b),s);
    }
    if(op==='more')return planMore(b,s);
    if(!b.open)throw error('failed-precondition','This tub already has a final stock outcome.');
    const view=chart().classify(b,s.day), ref=io().batchRef(b.id);
    let delta, waste=null;
    if(op==='label'){
      delta=labels(Object.assign({},b,fields),b.sourceDay);
      for(const k of Object.keys(delta)) {
        if(b[k] && b[k]!=='unknown' && delta[k]!==b[k] && !(k==='category' && (!b.made || b.storage==='unknown')))throw error('failed-precondition','A confirmed label value already exists.');
        if(delta[k]===b[k])delete delta[k];
      }
      if(!Object.keys(delta).length)throw error('invalid-argument','Enter a missing label detail.');
    }else if(op==='still'){
      if(!b.recheckOn || b.recheckOn>s.day)throw error('failed-precondition','There is no stock recheck due for this tub.');
      delta={recheckOn:b.recheckNext>s.day?b.recheckNext:'',recheckNext:''};
    }else if(op==='quality'){
      if(view.kind!=='quality' && view.kind!=='bestbefore' || !view.attention || !view.qualityDue || view.qualityDue>s.day || b.qualityOn>=view.qualityDue)
        throw error('failed-precondition','This tub has no quality check due.');
      delta={qualityOn:s.day};
    }else if(op==='used' || op==='discard'){
      if(op==='used' && view.state==='blocked')throw error('failed-precondition','Check the prohibited storage with the chef.');
      delta={open:false,outcome:op==='used'?'used':'discarded'};
      if(op==='discard'){
        if(!s.add)throw error('permission-denied','Logging wastage also needs Add permission.');
        const amount=Number(String(fields.amount ?? '').trim().replace(',','.'));
        if(!(amount>0 && amount<100000) || !/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(String(fields.amount).trim()) ||
          typeof (fields.action||'')!=='string' || (fields.action||'').length>120)throw error('invalid-argument','Enter the measured quantity and a valid unit.');
        waste=io().waste(b,amount,fields.unit,fields.reason,fields.action||'',b.v+1);
        if(!waste)throw error('invalid-argument','Choose the wastage unit and reason.');
        if(retained)waste.addedAt=fields.disposalAt;
        delta.wasteDay=retained?fields.disposalDay:s.day;
      }
    }else throw error('invalid-argument','Unknown stock action.');
    const patch=change(b,op,delta), ops=[['upd',ref,patch]];
    if(waste){patch.at=waste.addedAt;ops.push(['set',io().wasteRef(delta.wasteDay,b.id),waste]);}
    // W's native authenticated queue captures the exact day, paths and recorder. Revision rules reject
    // stale writes; one physical ID as the Wastage line ID prevents duplicate entries or half a discard.
    const commit=async()=>{
      try { await io().write(ops,s.context); }
      catch (e) {
        if(!['unknown','deadline-exceeded','unavailable'].includes(e?.code) || io().scope()?.key!==s.key)throw e;
        // One exact-document read only after an uncertain acknowledgement. Never infer a save from cache,
        // or create a second measured entry. The same revision, recorder, action stamp and values prove this write.
        const sn=await io().get(ref).catch(()=>null);
        const saved=sn && sn.exists() && !sn.metadata?.fromCache && !sn.metadata?.hasPendingWrites && sn.data();
        if(!saved || saved.by!==s.person.id || !Object.keys(patch).every(k=>saved[k]===patch[k]))throw e;
      }
    };
    if(delta.open===false)await holdTerminal([b],s,commit);else await commit();
    recentTicks.delete(b.id);
    if(waste)io().pastWaste(delta.wasteDay,s.context.identity);
    const saved=bind(Object.assign({},b,patch,{by:s.person.id}),s);
    if(saved.open)publish(s,saved);
    return {id:b.id,batch:saved};
  }
  function sameJob(job,b) {
    if(!job || job.done || job.deleted || normal(job.text)!==normal(b.name))return false;
    const target=rawSection(job);
    return target===b.section || io().sectionIndex(b.section,target)>=0;
  }
  async function planMore(b,s) {
    if(!s.freshItems)throw error('unavailable','Reconnect to check today’s outstanding Prep jobs.');
    const compatible=s.items.filter(x=>!x.done && !x.deleted && normal(x.text)===normal(b.name) &&
      normal(io().section(rawSection(x)))===normal(io().section(b.section)));
    if(compatible.length>1 || compatible.some(x=>x._unsent || !sameJob(x,b)))
      throw error('failed-precondition','There is already matching prep to review. Open the existing job before adding another.');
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
    await io().write(ops,s.context,async tx=>{
      current(s);ops.length=0;ticket=null;createdJob=null;changed=null;
      const [stock,planned]=await Promise.all([tx.get(ref),tx.get(item)]);
      const live=stock.exists()?stock.data():null, job=planned.exists()?planned.data():null;
      if(!live || live.name!==b.name || live.section!==b.section || live.open!==b.open)
        throw error('failed-precondition','This batch changed. Check its stock outcome first.');
      if(job && !sameJob(job,b) || !job && compatible.length)
        throw error('failed-precondition','Today’s Prep job changed. Refresh the list and try again.');
      const created=!job, target=job?rawSection(job):io().section(b.section);
      const marker={expiryPrep:true,expiryPlanUse:b.id,dupOk:true};
      if(target!==b.section) {
        const slot=io().sectionIndex(b.section,target);
        if(slot<0)throw error('failed-precondition','Confirm the current section for this batch and prep job.');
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
      throw error('failed-precondition','This prep action can no longer be undone.');
    const ref=io().batchRef(u.batchId),item=io().itemRef(u.day,u.planId),ops=[];
    let changed;
    await io().write(ops,s.context,async tx=>{
      current(s);ops.length=0;
      const [stock,plan]=await Promise.all([tx.get(ref),tx.get(item)]);
      const live=stock.exists() && stock.data(), job=plan.exists() && plan.data();
      if(!live || !job || job.done || job.deleted || u.created && (Object.keys(job).length!==Object.keys(u.createdJob).length || Object.keys(job).some(k=>job[k]!==u.createdJob[k])) ||
        u.linked && (live.v!==u.v || live.lastOp!=='more' || live.by!==s.person.id ||
          live.planDay!==u.day || live.planId!==u.planId))
        throw error('failed-precondition','Another change has been saved. Review this prep job before removing it.');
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
  window.LK_PREP_EXPIRY_STORE=Object.freeze({watch,every,outcome,readForDraft,tick,cancelTick,usedOps,trackUsed,act,undoMore});
})();
