/* The Prep book's section expiry fold. Every action refers to the physical batch document. */
(function () {
  'use strict';
  var api, section = '', scope = '', scopeDay = '', turn = 0, stop = null, generation = 0, read = 'idle', rows = [], truncated = false;
  var open = false, selected = '', folds = new Set(), busy = new Set(), receipt = null, receiptTimer;
  var addKey = '', checked = new Set(), panel = null;
  var drafts = new Map();
  var loadMore = null, loadingMore = false;
  var shiftKey = '', shiftIds = [], shiftSeen = false;
  var shiftStorage = 'lk.prep.expiry.shifts.v1';

  function seenShifts() {
    try {
      var entry = JSON.parse(localStorage.getItem(shiftStorage) || 'null');
      return entry && entry.day === day() && Array.isArray(entry.keys) ? entry.keys : [];
    } catch (_) { return []; }
  }
  var engine = function () { return window.LK_FOOD_EXPIRY; };
  var store = function () { return window.LK_PREP_EXPIRY_STORE; };
  function esc(value) { return api.esc(value); }
  function normal(value) { return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function current() { return !!(api && scope && api.identity() === scope && api.day() === scopeDay && api.active()); }
  function redraw() { if (current()) api.draw(); }
  function day() { return api.day(); }
  function short(date) { return engine().validDate(date) ? api.short(date) : 'Unconfirmed'; }
  var sameStamp = new Set();
  function shortStamp(batch) {
    return String(batch.sourceId || '').slice(-4) + '·' + Number(batch.tickAt).toString(36).slice(-4);
  }
  function stamp(batch) {
    // A source and completion stamp identify one physical tub, including simultaneous completions on different lines.
    var mark = shortStamp(batch);
    return 'Batch ' + (sameStamp.has(mark) ? batch.id : mark);
  }
  function stateOf(batch) { return engine().classify(batch,day()); }
  function sectionRows() {
    return rows.map(function (batch) { return {batch:batch, status:stateOf(batch)}; })
      .filter(function (r) { return r.batch.open !== false && r.status.state !== 'terminal'; });
  }
  function ranked(items) {
    var rank = {blocked:0, overdue:1, due:2, review:3, stock:4, quality:5};
    return items.sort(function (a,b) {
      var aa=a.status, bb=b.status;
      return (rank[aa.state] ?? 6) - (rank[bb.state] ?? 6) || String(aa.due || aa.recheck || '').localeCompare(String(bb.due || bb.recheck || '')) ||
        a.batch.name.localeCompare(b.batch.name) || a.batch.id.localeCompare(b.batch.id);
    });
  }
  function retainPanel(owner) {
    if (!panel) return;
    try {
      if (panel.record.identity === owner && (panel.edited || panel.busy)) {
        panel.record.values = Object.fromEntries(new FormData(panel.form));
        drafts.set(panel.record.key, panel.record);
      }
    } finally { dismissPanel(false); }
  }
  // The live list can throw as it is let go. The sheet is still put away and its words kept, and the caller hears of it
  // (labelsAway() in js/prep.js). Let go first, so the next reset() does not throw again (24 Dec 2026)
  function reset(options) {
    var end=stop; stop=null;
    try { if (end) end(); } finally { putAway(options); }
  }
  function putAway(options) {
    generation++;
    loadMore=null; loadingMore=false; scope=''; scopeDay=''; section=''; rows=[]; sameStamp.clear(); read='idle'; open=false; selected=''; folds.clear(); busy.clear();
    clearTimeout(receiptTimer); receipt=null; lastTap=null; clearAdd(); shiftKey=''; shiftIds=[]; shiftSeen=false;
    var owner = options && options.retainDraft && options.identity;
    retainPanel(owner);
    for (var entry of drafts.values()) if (entry.identity !== owner) drafts.delete(entry.key);
  }
  function getShift() {
    var next = api.shift(section);
    if (next !== shiftKey) {
      shiftKey=next; shiftIds=[]; shiftSeen=false;
      if (next) shiftSeen=seenShifts().includes(next);
    }
    if (next && !shiftSeen && !shiftIds.length && read==='ok') {
      shiftIds=sectionRows().filter(function (r) {
        return r.status.recheck || r.status.state==='overdue' && ['fixed','useby'].includes(r.status.kind);
      }).map(function (r) {return r.batch.id;});
      if (!shiftIds.length && !truncated) dismissShift();
    }
  }
  function dismissShift() {
    shiftSeen=true;
    if (shiftKey) try {
      var keys=seenShifts();
      if(!keys.includes(shiftKey))localStorage.setItem(shiftStorage,JSON.stringify({day:day(),keys:keys.concat(shiftKey)}));
    } catch (_) {}
  }
  window.addEventListener('storage',function(e){
    if(e.key===shiftStorage && current() && shiftKey && !shiftSeen && seenShifts().includes(shiftKey)){
      shiftSeen=true;redraw();
    }
  });
  function receive(value) {
    rows=value.rows || []; truncated=!!value.truncated; loadMore=value.loadMore || null; read=value.fresh ? 'ok' : 'cached';
    var seen = new Set();
    sameStamp.clear();
    rows.forEach(function (b) {
      var mark = shortStamp(b);
      if (seen.has(mark)) sameStamp.add(mark);
      seen.add(mark);
    });
    if (!rows.some(function (b) {return b.id===selected;})) selected='';
    getShift(); redraw();
  }
  function refresh(wanted) {
    if (!current() || !section || (wanted && wanted!==section)) return;
    if (stop) stop();
    var serial=++generation;
    read='loading';
    function yes(data) { if (serial===generation && current()) receive(data); }
    function no(error) {
      if(serial!==generation || !current())return;
      read='error';
      if(error && ['permission-denied','unauthenticated'].includes(error.code)){
        read='denied';rows=[];selected='';truncated=false;loadMore=null;shiftIds=[];clearNotice();clearAdd();
        retainPanel(scope);
      }
      redraw();
    }
    try {
      stop=store().watch(section,yes,no);
    } catch (error) {no(error);}
  }
  function bind(adapter, wanted) {
    api=adapter;
    var id=api.identity();
    // a sheet or draft that could not be put away at a hand-over goes now, whoever is back (handOver() in js/prep.js)
    if (api.handOver && turn!==api.handOver()) { turn=api.handOver(); reset(); }
    if (!api.active() || !id) { if(scope)reset({retainDraft:true,identity:id});return; }
    if (id===scope && api.day()===scopeDay && wanted===section) {getShift();return;}
    reset({retainDraft:true,identity:id}); scope=id; scopeDay=api.day(); section=wanted;
    if(section) refresh(section);
  }
  function btn(action,text,id,extras) {
    return '<button type="button" class="nb-btn px-btn'+(action==='prep-more'||action==='replacement'?' nb-addbtn px-primary':'')+'" data-p="px-'+action+'"'+
      (id?' data-id="'+esc(id)+'"':'')+(extras||'')+'>'+esc(text)+'</button>';
  }
  function statusText(status) {return status.label || ({blocked:'Check storage',review:'Check label',quality:'Quality check',stock:'Stock recheck',upcoming:'Coming up',due:'Due today',overdue:'Overdue'}[status.state] || 'Check label');}
  function deadline(batch,s) {
    if(!s.due)return '';
    var label=s.kind==='useby' ? 'Use-by' : s.kind==='bestbefore' ? 'Best-before' : ['quality','wibit'].includes(s.kind)?'Quality check':'Due';
    return label+' '+short(s.due);
  }
  function prompt(batch,s) {
    if(s.state==='blocked')return 'Hold this tub. Check its storage with the chef.';
    if(s.state==='overdue' && ['useby','fixed'].includes(s.kind))return 'Remove from service.';
    if(s.state==='review')return s.reason || 'Read the label and confirm the food and storage.';
    if(s.state==='quality')return 'Inspect the food and its quality.';
    if(s.recheck)return 'Find this tub and check its label.';
    return 'Check the tub and its label.';
  }
  function storageName(value) {return {fridge:'Refrigerator',vac:'Vacuum packed',freezer:'Freezer',unknown:'Unconfirmed'}[value] || 'Unconfirmed';}
  function detail(b,s) {
    var key='details:'+b.id, rule=engine().rule(b.category,b.storage), p=api.permissions(), held=busy.has(b.id) || b._expiryPending;
    var facts=[['Batch',stamp(b)],['Section',b.section],['Chart category',b.category || 'Unconfirmed'],['Storage',storageName(b.storage)],
      ['Prepared / opened',short(b.made)],['Prep tick',b.tickAt?api.tickDate(b.tickAt):'Unconfirmed'],['Chart instruction',rule && rule.text],['Quality check',s.qualityDue && short(s.qualityDue)],['Batch record',b.id],
      ['Package use-by',b.useBy && short(b.useBy)],['Best-before',b.bestBefore && short(b.bestBefore)],['Stock recheck',s.recheck && short(s.recheck)]];
    var controls=[];
    if(held)controls.push('<span role="status">'+(b._expiryPending || navigator.onLine===false ? 'Not sent yet. Waiting for confirmation.' : 'Waiting for confirmation.')+'</span>');
    else {
      if(p.tick && s.recheck) controls.push(btn('still','Still here',b.id));
      if(p.tick && s.state==='quality' && !s.qualityChecked) controls.push(btn('quality','Quality checked',b.id));
      if(p.tick && (s.state==='review'||s.state==='blocked' && (!b.made||!b.category||!b.storage||b.storage==='unknown')))controls.push(btn('label','Confirm label',b.id));
      if(p.tick && s.state!=='blocked')controls.push(btn('used','Used up',b.id));
      if(p.tick && p.add)controls.push(btn('discard','Discarded',b.id));
      if(p.add)controls.push(btn('prep-more','Prep more',b.id));
    }
    return '<div class="px-detail"><details class="px-chart"'+(folds.has(key)?' open':'')+'><summary data-p="px-details" data-id="'+esc(b.id)+'"><span>'+esc(prompt(b,s))+'</span><span>Details</span></summary><dl>'+
      facts.filter(function (f) { return !!f[1]; }).map(function (f) {return '<div><dt>'+esc(f[0])+'</dt><dd>'+esc(f[1])+'</dd></div>';}).join('')+
      '</dl>'+(p.tick && !held && s.state!=='review' && s.state!=='blocked' && !b.useBy ? btn('label','Add package date',b.id) : '')+
      '</details><div class="px-actions">'+controls.join('')+'</div></div>';
  }
  function batches(items) {
    return '<ul class="px-batches">'+items.map(function (r) {
      var b=r.batch,s=r.status,sel=b.id===selected;
      return '<li><button type="button" data-p="px-batch" data-id="'+esc(b.id)+'" aria-expanded="'+sel+'" class="px-batch"><span><b>'+esc(b.name)+'</b><small>'+
        esc(stamp(b)+(sel?' · '+(b.made?'Made/opened '+short(b.made):'Start date unconfirmed'):''))+
        (s.recheck?' · '+esc('Recheck '+short(s.recheck)):'')+'</small></span><span class="px-due"><strong>'+esc(statusText(s))+'</strong>'+
        (s.due?'<small>'+esc(deadline(b,s))+'</small>':'')+'</span></button>'+(sel?detail(b,s):'')+'</li>';
    }).join('')+'</ul>';
  }
  function group(key,text,content) {
    return '<details class="px-group"'+(folds.has(key)?' open':'')+'><summary data-p="px-'+key+'">'+esc(text)+'</summary>'+content+'</details>';
  }
  function noticeHTML() {
    if(!receipt)return '';
    var r=receipt;
    return '<p class="px-note px-receipt" role="status">'+esc(r.text)+(r.undo?' '+btn('undo','Undo'):'')+
      (r.waste?' <a href="#/waste">View wastage</a> '+(api.permissions().add?btn('replacement','Prep more'):''):'')+'</p>';
  }
  function row(name, showSection) {
    if(!current() || !section || name!==section)return '';
    var list=ranked(sectionRows()), due=list.filter(function (r){return r.status.attention;}), later=list.filter(function (r){return !r.status.attention && !['quiet','future'].includes(r.status.state);});
    // A confirmed empty section keeps its ordinary Prep layout. The last tub's receipt stays within reach.
    if(!list.length && read==='ok' && !truncated && !busy.size){
      return receipt && (!receipt.planId || !api.planVisible(receipt.planId)) ? '<li class="px-line">'+noticeHTML()+'</li>' : '';
    }
    var quiet=list.filter(function(r){return r.status.state==='quiet';});
    var overdue=due.filter(function(r){return r.status.state==='overdue';}).length, held=due.filter(function(r){return r.status.state==='blocked';}).length;
    var count=due.length+' to check'+(held?' · '+held+' on hold':overdue?' · '+overdue+' overdue':'');
    if(!due.length)count='None due';
    var pending=rows.some(function(b){return b._expiryPending;});
    var tone = '';
    if (read === 'error' || read === 'denied') {
      count = read === 'error' ? 'Could not load' : 'Access required';
      tone = ' px-read-error';
    } else if (read === 'loading') {
      count = 'Loading';
    } else if (truncated) {
      count = 'Partial list' + (pending ? ' · awaiting save' : read === 'cached' ? ' · from earlier' : '');
      tone = ' px-attention';
    } else if (pending) {
      count = read === 'ok' && due.length ? due.length+' to check · awaiting save' : 'Awaiting save';
      tone = ' px-attention';
    } else if (read === 'cached') {
      count = rows.length ? 'Saved copy' : 'Waiting for connection';
    } else if (due.length) {
      tone = ' px-attention';
    }
    var contents = (read==='error'?'<p class="px-note">Could not load section checks. '+btn('retry','Try again')+'</p>':'')+
      (read==='denied'?'<p class="px-note">This sign-in cannot read section checks. '+btn('retry','Try again')+'</p>':'')+
      (read==='cached'?'<p class="px-note">Showing the checks saved on this phone. Get signal back to check the list.</p>':'')+
      (truncated?'<p class="px-note">This is a partial list. More tubs may be due. '+(loadMore?btn('load',loadingMore?'Loading batches…':'Load more batches'):'')+'</p>':'')+
      (due.length?batches(due.slice(0,3)):read==='ok'&&!truncated?'<p class="px-note">No checks due today.</p>':'')+
      (due.length>3?group('more','Show remaining '+(due.length-3)+(due.slice(3).some(function(r){return r.status.state==='overdue';})?' · includes overdue':''),batches(due.slice(3))):'')+
      (later.length?group('upcoming','Upcoming checks ('+later.length+')',batches(later)):'')+
      (quiet.length?group('stock','Quality checked ('+quiet.length+')',batches(quiet)):'');
    return '<li class="px-line"><details class="px-expiry'+tone+'" data-section="'+esc(section)+'"'+(open?' open':'')+
      '><summary data-p="px-fold"><b>Expiry check'+(showSection?' <small>'+esc(name)+'</small>':'')+'</b><span>'+esc(count)+'</span></summary>'+contents+'</details>'+((!receipt || !receipt.planId || !api.planVisible(receipt.planId))?noticeHTML():'')+'</li>';
  }
  function clearAdd() { addKey=''; checked.clear(); }
  function matching(sectionName,text) {
    var key=normal(sectionName)+'|'+normal(text);
    if (key!==addKey) { checked.clear(); addKey=key; }
    if(!current() || normal(sectionName)!==normal(section) || !text || read!=='ok' || !api.permissions().tick)return [];
    return sectionRows().filter(function(r) {
      return !r.batch._expiryPending && normal(r.batch.name)===normal(text) && r.status.attention && !['blocked','review'].includes(r.status.state);
    });
  }
  function addHTML(sectionName,text) {
    var matches=matching(sectionName,text);
    if(!matches.length)return '';
    return '<fieldset class="px-repeat"><legend>Earlier tubs used up?</legend><p>Tick only the tubs finished in service.</p>'+
      matches.map(function(r){var b=r.batch;return '<label><input type="checkbox" data-px-repeat-id="'+esc(b.id)+'"'+(checked.has(b.id)?' checked':'')+'><span>'+
        esc(b.name+' · '+stamp(b)+' · '+(b.made?'made/opened '+short(b.made):'start date unconfirmed')+' · '+(deadline(b,r.status)||statusText(r.status)))+'</span></label>';}).join('')+'</fieldset>';
  }
  function selectedAdd(sectionName,text) {return matching(sectionName,text).filter(function(r){return checked.has(r.batch.id);}).map(function(r){return r.batch;});}
  function change(el) {
    if(!el.hasAttribute('data-px-repeat-id') || !current())return;
    var id=el.getAttribute('data-px-repeat-id');
    if(el.checked)checked.add(id);else checked.delete(id);
  }
  function shiftHTML() {
    if(!current() || !shiftKey || shiftSeen)return '';
    var active=sectionRows().filter(function(r){return shiftIds.includes(r.batch.id) && (r.status.recheck || r.status.state==='overdue' && ['fixed','useby'].includes(r.status.kind));});
    if(!active.length)return '';
    var allStock=active.every(function(r){return r.status.state!=='overdue';});
    return '<div class="px-shift"><b>'+esc(section)+'</b><span>'+esc((truncated?'At least ':'')+active.length+' '+(active.length===1?'tub':'tubs')+(allStock?' to locate this shift':' to check this shift'))+'</span>'+
      btn('shift-open','View checks')+btn('shift-hide','Dismiss')+'</div>';
  }
  function clearNotice() {clearTimeout(receiptTimer); receipt=null;}
  function armNotice() {
    clearTimeout(receiptTimer);
    if(!receipt || !receipt.timed)return;
    var saved=receipt;
    receiptTimer=setTimeout(function(){
      if(saved!==receipt)return;
      if(document.activeElement && document.activeElement.closest('[data-p="px-undo"]'))return;
      clearNotice(); redraw();
    },receipt.undo?9000:3500);
  }
  function say(text,extra) {
    clearNotice();receipt=Object.assign({text:text},extra || {});armNotice();redraw();
  }
  document.addEventListener('focusin',function(e){if(e.target.closest('[data-p="px-undo"]'))clearTimeout(receiptTimer);});
  document.addEventListener('focusout',function(e){if(e.target.closest('[data-p="px-undo"]'))armNotice();});
  function errorText(error) {
    // told after the PIN (tellNo() in js/prep.js): never Firestore's own words
    if(error && error.told)return error.unsure ? 'Connection unavailable. Check the entry again when online.' : 'Not saved. Check the connection and try again.';
    if(error && ['permission-denied','unauthenticated'].includes(error.code))return 'Not saved. Unlock with your PIN first.';
    if(error && ['unavailable','deadline-exceeded'].includes(error.code))return 'Connection unavailable. Check the entry again when online.';
    return error && error.message || 'Could not save this check. Open the section and try again.';
  }
  // Keep a trailing physical tap on the old button from hitting its replacement after the page moves.
  var lastTap=null;
  function guardTap(e) {
    if(!e || !e.detail)return false;
    var t=performance.now(), blocked=lastTap && t-lastTap.t<480 && Math.abs(lastTap.x-e.clientX)<12 && Math.abs(lastTap.y-e.clientY)<12;
    lastTap={t:t,x:e.clientX,y:e.clientY};return !!blocked;
  }
  document.addEventListener('click',function(e){
    if(!lastTap || !current() || !e.detail || performance.now()-lastTap.t>=480 || Math.abs(lastTap.x-e.clientX)>=12 || Math.abs(lastTap.y-e.clientY)>=12)return;
    e.preventDefault();e.stopImmediatePropagation();
  },true);
  async function run(b,action,payload) {
    var id=b.id, serial=generation;
    if(!current() || busy.has(id))return;
    busy.add(id);redraw();
    try{
      var r=await store().act(b,action,payload); if(!current() || serial!==generation)return;
      if(action==='more'){
        say(b.name+(r.reused?' is already on Prep.':' added to Prep.'),{undo:r.undo,planId:r.planId,timed:true,focusPlan:true});
      }else if(action==='discard')say('Wastage logged for '+b.name+' · '+stamp(b)+' · '+short(r.batch.wasteDay)+'.',{waste:r.batch});
      else if(action==='still')say(stamp(b)+' found. Original dates kept.');
      else if(action==='quality')say('Quality check recorded for '+stamp(b)+'.');
      else if(action==='used')say(stamp(b)+' used up.');
      else say('Label saved for '+stamp(b)+'.');
    }finally{busy.delete(id);if(current() && serial===generation)redraw();}
  }
  async function undo() {
    if(!receipt || !receipt.undo || busy.has('undo'))return;
    var serial=generation, token=receipt.undo;
    clearTimeout(receiptTimer);busy.add('undo');
    try{await store().undoMore(token);if(current() && generation===serial)say('Prep change undone.',{timed:true});}
    catch(e){if(current() && generation===serial)say(errorText(e));}
    finally{busy.delete('undo');}
  }
  function toggleKey(key) {if(folds.has(key))folds.delete(key);else folds.add(key);}
  function draftHTML() {
    if (!current() || read==='denied') return '';
    return Array.from(drafts.values()).filter(function (d) { return d.identity===scope; }).map(function (d) {
      var kind=d.type==='discard'?'Wastage':'Batch label';
      var fields=d.values || {};
      var words=[d.section,d.batch?d.batchStamp:'Prep job '+d.source,short(d.day)].filter(Boolean).join(' · ');
      var measured=d.type==='discard'?[fields.amount,fields.unit].filter(Boolean).join(' '):
        [fields.category,fields.storage && storageName(fields.storage),fields.made && 'Prepared/opened '+short(fields.made),
          fields.useBy && 'Use-by '+short(fields.useBy),fields.bestBefore && 'Best-before '+short(fields.bestBefore),
          fields.checkOn && 'Quality check '+short(fields.checkOn)].filter(Boolean).join(' · ');
      return '<div class="px-note"><b>'+esc(kind+' draft · '+d.name)+'</b> '+esc(words)+
        (measured?' · '+esc(measured):'')+(d.error?' <span role="status">'+esc(d.error)+'</span>':'')+' '+
        (d.sending?'Waiting for confirmation.':btn('resume-draft','Resume draft',d.key)+' '+btn('forget-draft','Discard draft',d.key))+'</div>';
    }).join('');
  }
  async function resumeDraft(key) {
    var d=drafts.get(key), serial=generation;
    if (!d || d.identity!==scope || d.sending || panel || !current()) return;
    function here(){return current() && serial===generation && drafts.get(key)===d && !panel;}
    try {
      if(!api.permissions().tick || d.type==='discard' && !api.permissions().add) throw new Error('Unlock with your PIN to finish this.');
      if (!d.batch) {
        if (!api.resumeLabel(d)) throw new Error('The original unfinished prep job or its roll into today is unavailable. The label details are kept here.');
        return;
      }
      var b=read==='ok' && rows.find(function (b) {return b.id===d.batch && !b._expiryPending && b.v===d.version;});
      if (!b) b=await store().readForDraft(d.batch,d.version,d.identity);
      if (!here()) return;
      if (d.type==='discard') discard(b,d);
      else batchLabel(b,d);
    } catch(error) {
      if (here()) {d.error=errorText(error);redraw();}
    }
  }
  function batchLabel(b,draft) {
    return label({day:day(),name:b.name,batch:b,source:b.id,identity:scope,draft:draft,onConfirm:function(v){return run(b,'label',v);}});
  }
  function click(el,e) {
    if(!current())return;
    var a=el.getAttribute('data-p').slice(3), id=el.getAttribute('data-id');
    e.preventDefault();
    if(a==='resume-draft'){resumeDraft(id);return;}
    if(a==='forget-draft'){var old=drafts.get(id);if(old && old.identity===scope && !old.sending){drafts.delete(id);redraw();}return;}
    if(a==='fold'){open=!open;redraw();return;}
    if(['more','upcoming','stock','details'].includes(a)){toggleKey(a==='details'?a+':'+id:a);redraw();return;}
    if(a==='batch'){selected=selected===id?'':id;redraw();return;}
    if(a==='load'){
      if(!loadMore || loadingMore)return;
      var page=generation;loadingMore=true;redraw();
      Promise.resolve().then(loadMore).catch(function(err){if(current() && page===generation)say(errorText(err));})
        .finally(function(){if(current() && page===generation){loadingMore=false;redraw();}});
      return;
    }
    if(a==='retry'){refresh(section);redraw();return;}
    if(a==='shift-open'||a==='shift-hide'){
      if(a==='shift-open'){open=true;selected=shiftIds.find(function(id){return rows.some(function(b){return b.id===id;});})||'';folds.add('more');}
      dismissShift();redraw();
      if(a==='shift-open')document.querySelector('.px-expiry > summary')?.focus();
      return;
    }
    if(guardTap(e))return;
    if(a==='undo'){undo();return;}
    var b=a==='replacement'?receipt && receipt.waste:rows.find(function(x){return x.id===id;});
    if(!b || b._expiryPending || busy.has(b.id))return;
    var p=api.permissions();
    var action=a==='prep-more'||a==='replacement'?'more':a;
    if((action==='more'?!p.add:!p.tick) || action==='discard'&&!p.add){say('Unlock with your PIN first.');return;}
    if(action==='discard'){discard(b);return;}
    if(action==='label'){batchLabel(b);return;}
    if(['more','still','used','quality'].includes(action)){
      var serial=generation;run(b,action).catch(function(err){if(current() && serial===generation)say(errorText(err));});
    }
  }

  function dismissPanel(restore) {
    var old=panel;if(!old)return;
    panel=null;old.dialog.close();old.dialog.remove();
    if(restore && current()) {
      if(old.focus && old.focus.isConnected)old.focus.focus({preventScroll:true});
      else api.restoreFocus(old.focusAction,old.focusId);
    }
  }
  function options(list,value) {
    return list.map(function(v){var pair=Array.isArray(v)?v:[v,v];return '<option value="'+esc(pair[0])+'"'+(pair[0]===value?' selected':'')+'>'+esc(pair[1])+'</option>';}).join('');
  }
  function field(caption,input){return '<label class="px-field"><span>'+esc(caption)+'</span>'+input+'</label>';}
  function modal(args) {
    if(!current() || panel)return;
    var dialog=document.createElement('dialog'), prior=document.activeElement;
    dialog.className='px-sheet';dialog.setAttribute('aria-labelledby','px-title');
    // the book's shared sheet (js/controls.js frames dialog.px-sheet): its header and × keep this sheet's own close path
    dialog.innerHTML='<form data-px-form="'+args.type+'"><header class="ux-modal-head"><h2 id="px-title">'+esc(args.title)+'</h2>'+
      '<button type="button" class="px-close ux-modal-close" data-px-close aria-label="Close">×</button></header><p class="px-sub">'+esc(args.description)+'</p>'+
      args.html+'<p class="px-feedback" role="status"></p><div class="px-foot"><button type="button" class="nb-btn" data-px-close>Cancel</button>'+
      '<button type="submit" class="nb-addbtn">'+esc(args.submitText)+'</button></div></form>';
    var form=dialog.querySelector('form'), record=args.record;
    var restored=drafts.get(record.key)===record;
    if(restored)Object.entries(record.values).forEach(function(pair){if(form.elements[pair[0]])form.elements[pair[0]].value=pair[1];});
    var session=panel={dialog:dialog,form:form,record:record,edited:restored,focus:prior,focusAction:prior?.dataset?.p,focusId:prior?.dataset?.id,busy:false};
    form.addEventListener('input',function(){session.edited=true;});
    form.addEventListener('change',function(){session.edited=true;});
    function close(){if(!session.busy && panel===session){
      if(restored)record.values=Object.fromEntries(new FormData(form));
      dismissPanel(true);if(args.onCancel)args.onCancel();if(restored)redraw();
    }}
    dialog.addEventListener('cancel',function(e){e.preventDefault();close();});
    dialog.addEventListener('click',function(e){
      if(args.type==='discard' && e.target.closest('[type="submit"]') && guardTap(e)){e.preventDefault();return;}
      if(e.target.closest('[data-px-close]'))close();
      if(e.target.closest('[data-px-today]')&&!session.busy){form.elements.made.value=day();form.elements.made.dispatchEvent(new Event('input',{bubbles:true}));}
    });
    form.addEventListener('submit',async function(e){
      e.preventDefault();if(!current() || panel!==session || session.busy || !form.reportValidity())return;
      var values=Object.fromEntries(new FormData(form)), info=form.querySelector('.px-feedback');
      if(args.validate){var message=args.validate(values);if(message){info.textContent=message;return;}}
      session.busy=true;record.sending=true;dialog.setAttribute('aria-busy','true');var submit=form.querySelector('[type="submit"]'), restoreAfterSave=false;
      submit.disabled=true;info.textContent='Waiting for confirmation.';
      try{
        var after=await args.save(values);
        // A shared screen still needs the native worker picker. Keep its physical label until
        // the paired tick is acknowledged, including a lock between confirming the label and choosing the worker.
        function acknowledged(){if(drafts.get(record.key)===record)drafts.delete(record.key);}
        if(typeof after==='function'){
          if(panel===session && current()){
            record.values=values;drafts.set(record.key,record);dismissPanel(true);after(acknowledged);
          }
        }else{
          acknowledged();
          if(panel===session && current()){dismissPanel(false);restoreAfterSave=true;}
        }
      }catch(err){if(panel===session)info.textContent=errorText(err);}
      finally{
        record.sending=false;
        dialog.removeAttribute('aria-busy');
        if(panel===session){session.busy=false;submit.disabled=false;}
        else {
          redraw();
          if(restoreAfterSave && current() && document.activeElement===document.body)api.restoreFocus(session.focusAction,session.focusId);
        }
      }
    });
    document.body.appendChild(dialog);dialog.showModal();
    var first=form.querySelector('input:not([readonly]),select:not([disabled])');if(first)first.focus({preventScroll:true});
    return form;
  }
  function label(spec) {
    if(!current() || !api.permissions().tick || spec.day!==day() || spec.identity && spec.identity!==scope)return false;
    if (!spec.draft) {
      var saved=Array.from(drafts.values()).find(function(d){return d.identity===scope && d.type==='label' &&
        (spec.batch?d.batch===spec.batch.id:!d.batch && d.day===spec.day && d.source===spec.source);});
      if (saved) {resumeDraft(saved.key);return true;}
    }
    var b=spec.batch || {}, match=spec.match || engine().matchFoodCategory(spec.name), category=b.category || (match.status==='matched'?match.categories[0]:'');
    var latestMade = b.tickAt ? api.tickDay(b.tickAt) : spec.day;
    var choices=match.categories.concat(engine().categories.filter(function(k){return !match.categories.includes(k);}));
    function select(name,title,items,val,immutable){
      var list=immutable?items.filter(function(v){return (Array.isArray(v)?v[0]:v)===val;}):items;
      return field(title,'<select name="'+name+'">'+options(list,val)+'</select>');
    }
    function dateField(name,title,max){return field(title,'<input type="date" name="'+name+'"'+(max?' max="'+esc(max)+'"':'')+' value="'+esc(b[name]||'')+'"'+(b[name]?' readonly':'')+'>');}
    var html='<div class="px-fields">'+select('category','Chart category',[['','Unconfirmed']].concat(choices),category,!!b.category && !!b.made && b.storage!=='unknown')+
      select('storage','Actual storage',[['unknown','Unconfirmed'],['fridge','Refrigerator'],['vac','Vacuum packed'],['freezer','Freezer']],b.storage||'unknown',!!b.storage&&b.storage!=='unknown')+
      '<div class="px-date">'+dateField('made','Actually prepared / opened',latestMade)+(!b.made && latestMade===spec.day?'<button type="button" class="nb-btn" data-px-today>Made today · '+esc(short(spec.day))+'</button>':'')+'</div>'+
      dateField('useBy','Package use-by, if marked')+dateField('bestBefore','Package best-before, if marked')+
      '<div data-px-quality-date>'+dateField('checkOn','Visual quality check date')+'</div></div><p class="px-hint" data-px-rule></p>';
    function validate(values) {
      if (!spec.batch && (!values.made || values.storage === 'unknown')) return 'Confirm the actual prep or opening date and how this tub is stored.';
      if (values.made && values.checkOn && values.checkOn < values.made) return 'Choose a quality check on or after the preparation date.';
      return '';
    }
    var record=spec.draft || {type:'label',key:'label|'+spec.day+'|'+spec.source,day:spec.day,identity:scope,
      name:spec.name,source:spec.source,section:b.section || spec.station || 'General',station:spec.station || '',
      sourceRoot:spec.sourceRoot,sourceSignature:spec.sourceSignature,batch:b.id,version:b.v,batchStamp:b.id && stamp(b)};
    var description=spec.name+(b.id?' · '+stamp(b):'')+' · Read the physical label. The prep or opening day counts as day one.';
    if (spec.draft && record.day!==day()) description+=' Draft from '+short(record.day)+'. '+(b.id?'Saving updates this tub.':
      'Confirm today’s rolled prep job for '+record.section+' on '+short(day())+' before ticking it.');
    var form=modal({type:'label',validate:validate,title:'Confirm batch label',description:description,
      html:html,submitText:'Confirm label',record:record,save:spec.onConfirm,onCancel:spec.onCancel});
    if(!form)return false;
    if(!spec.batch) form.elements.made.required=true;
    function describe(){
      var rule=engine().rule(form.elements.category.value,form.elements.storage.value);
      form.querySelector('[data-px-rule]').textContent=rule.text;
      var show=rule.kind==='quality'||!!b.checkOn;
      form.querySelector('[data-px-quality-date]').hidden=!show;
      form.elements.checkOn.disabled=!show;
    }
    form.addEventListener('change',describe);describe();return true;
  }
  function discard(b,retained) {
    if (!retained) {
      var saved=Array.from(drafts.values()).find(function(d){return d.identity===scope && d.type==='discard' && d.batch===b.id;});
      if (saved) {resumeDraft(saved.key);return;}
    }
    var s=stateOf(b), w=api.wastage(b.name), reason=s.state==='overdue' && ['fixed','useby'].includes(s.kind)?'expired':'';
    var html='<div class="px-fields">'+field('Measured amount left','<input name="amount" type="number" inputmode="decimal" min="0.000000001" max="99999.999999" step="any" required>')+
      field('Unit','<select name="unit" required>'+options([['','Choose unit']].concat(w.units),w.unit)+'</select>')+
      field('Reason','<select name="reason" required>'+options([['','Choose reason']].concat(w.reasons),reason)+'</select>')+'</div>';
    var record=retained || {type:'discard',key:'discard|'+day()+'|'+b.id,day:day(),at:api.time(),identity:scope,
      name:b.name,section:b.section,batch:b.id,version:b.v,batchStamp:stamp(b)};
    var earlier=record.day!==day(), title='Log wastage';
    if(earlier) html+=field('Which day was this tub discarded?','<select name="disposalDay" required>'+
      options([['','Choose disposal day'],[record.day,short(record.day)+' · original draft'],[day(),short(day())+' · today']],'')+'</select>');
    var large='';
    modal({type:'discard',title:title,description:b.name+' · '+stamp(b)+' · '+b.section+' · '+short(record.day)+'. Weigh or count what was discarded.',
      record:record,html:html,submitText:title,
      validate:function(v){var key=v.amount+' '+v.unit;if(+v.amount>w.big[v.unit] && large!==key){large=key;return 'Check '+key+'. Choose Log wastage again to confirm this amount.';}return '';},
      save:function(v){
        if(earlier && v.disposalDay!==record.day && v.disposalDay!==day())throw new Error('Choose the day of the physical disposal.');
        if(earlier && v.disposalDay===record.day)v.disposalAt=record.at;
        else {v.disposalDay=day();v.disposalAt=api.time();}
        return run(b,'discard',v);
      }});
  }
  // The job's list snapshot can arrive after its transaction. Focus it on the first draw that contains it.
  function planNotice(id) {
    if(!receipt || receipt.planId!==id)return '';
    if(receipt.focusPlan){
      var saved=receipt;receipt.focusPlan=false;
      queueMicrotask(function(){if(current() && receipt===saved)api.focusPlan(id);});
    }
    return noticeHTML();
  }
  window.LK_PREP_EXPIRY_UI={bind:bind,reset:reset,refresh:refresh,row:row,shiftHTML:shiftHTML,click:click,change:change,addHTML:addHTML,
    clearAdd:clearAdd,selected:selectedAdd,section:function(){return current()?section:'';},label:label,
    draftHTML:draftHTML,hasDraft:function(){return !!(panel && (panel.edited || panel.busy) || drafts.size);},planNotice:planNotice};
})();
