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
  /* Every section in one row on All, for the head chef and sous chefs (docs/expiry-seen-options/brief.md, step 1).
     all: a picture of one server read, never added to or changed (memory only, gone at a lock, a hand-over, another
     person, midnight and on leaving Prep). whole: All is on screen. from: where Back returns to. want: the tub to open
     once its section's list has it. */
  var all = null, whole = false, from = null, want = null;
  var LOOK_WAIT = 15000, WEEK_OLD = 7;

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
  function short(date) { return engine().validDate(date) ? api.short(date) : 'Not known'; }
  var sameStamp = new Set();
  function shortStamp(batch) {
    return String(batch.sourceId || '').slice(-4) + '·' + Number(batch.tickAt).toString(36).slice(-4);
  }
  function stamp(batch) {
    // A source and completion stamp identify one physical tub, including simultaneous completions on different lines.
    var mark = shortStamp(batch);
    return 'Tub ' + (sameStamp.has(mark) ? batch.id : mark);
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
  // options.keepAll: only the section changes, so the chef's look at every section stays
  function putAway(options) {
    generation++;
    if (!(options && options.keepAll)) { dropAll(); lastTap=null; }
    loadMore=null; loadingMore=false; scope=''; scopeDay=''; section=''; rows=[]; sameStamp.clear(); read='idle'; open=false; selected=''; folds.clear(); busy.clear();
    clearTimeout(receiptTimer); receipt=null; clearAdd(); shiftKey=''; shiftIds=[]; shiftSeen=false;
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
    var tub = want && want.section===section ? want : null;
    if (tub && read!=='ok') { getShift(); redraw(); return; }
    want=null;
    if (!rows.some(function (b) {return b.id===selected;})) selected='';
    if (tub && selected) unfoldTo(selected);
    getShift(); redraw();
    if (tub) { if (selected) api.show('[data-p="px-batch"][data-id="'+CSS.escape(selected)+'"]'); else say(truncated?'Not all tubs are shown. Tap Show more tubs to find '+tub.name+'.':tub.name+(api.unsent()?' is not in '+section+' right now. A change on this phone is still waiting to send.':' is not on the '+section+' list any more.')); }
  }
  // the folds a tub sits in, so the one the chef tapped is never behind another tap
  function unfoldTo(id) {
    var list=ranked(sectionRows()), due=list.filter(function (r) {return r.status.attention;}), at=due.findIndex(function (r) {return r.batch.id===id;});
    if (at>2) folds.add('more');
    if (at<0) folds.add(list.some(function (r) {return r.batch.id===id && r.status.state==='quiet';})?'stock':'upcoming');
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
        retainPanel(scope);want=null;
      }
      redraw();
    }
    try {
      stop=store().watch(section,yes,no);
    } catch (error) {no(error);}
  }
  function bind(adapter, wanted, onAll) {
    api=adapter;
    var id=api.identity();
    // a sheet or draft that could not be put away at a hand-over goes now, whoever is back (handOver() in js/prep.js)
    if (api.handOver && turn!==api.handOver()) { turn=api.handOver(); reset(); }
    if (!api.active() || !id) { if(scope)reset({retainDraft:true,identity:id});return; }
    var same=id===scope && api.day()===scopeDay;
    if (same && wanted===section) {getShift();arrive(onAll);return;}
    reset({retainDraft:true,identity:id,keepAll:same}); scope=id; scopeDay=api.day(); section=wanted;
    if (want && want.section===section) { open=true; selected=want.id; } else want=null;
    if(section) refresh(section);
    arrive(onAll);
  }
  /* When every section is read: each time the chef comes to All (from another page, another day, a lock or a section),
     and on a tap of Check again. Never on a redraw or when the row is opened, with Add a line open, by a timer or when
     the signal returns. bind() runs on every draw, so a look that failed waits for a tap. While the book has anything
     the server has not confirmed (api.unsent()), nothing is asked: the look is owed until it is sent. */
  function arrive(onAll) {
    if (onAll===null) return; // the wall board is All in another shape: nothing is read or forgotten for it
    if (onAll && (!whole || !all)) { from=null; want=null; whole=true; look(); }
    else if (onAll && all.due && !all.busy && !api.unsent()) look();
    whole=!!onAll;
  }
  function dropAll() {
    if (all) clearTimeout(all.timer);
    all=null; whole=false; from=null; want=null;
  }
  // The row's own news (a read landing or failing, a write sent) repaints the row alone. Nothing else on the page is
  // replaced, so the keyboard and typed words elsewhere stay where they are.
  function repaint() {
    var old=document.querySelector('details.px-every'), holder=document.createElement('template');
    if (!old) { redraw(); return; }
    holder.innerHTML=every();
    var next=holder.content.querySelector('details.px-every');
    if (!next) return;
    var a=document.activeElement, mine=old.contains(a) && a.getAttribute('data-p'), id=mine && a.getAttribute('data-id');
    old.replaceWith(next);
    if (mine) api.restoreFocus(mine,id);
  }
  // everything is sent: a row drawn as waiting is drawn again, and a look that was owed is asked.
  // A cooling write is still held when lk-sent fires, so its own event is heard too.
  function sent() {
    if (!all || !whole || !current() || !(all.waiting || all.due)) return;
    if (all.due && !all.busy && !api.unsent()) look();
    repaint();
  }
  window.addEventListener('lk-sent', sent);
  window.addEventListener('lk-cooling', sent);
  // a half-dropped line gets 15 seconds, then the row says so; a late answer still counts
  function look() {
    if (!all) all={rows:[],more:false,at:0,asked:-1,failed:false,denied:false,busy:false,due:false,waiting:false,turn:0,open:false,folds:new Set(),timer:0};
    var mine=all, n=++mine.turn;
    clearTimeout(mine.timer);
    function latest() { return mine===all && n===mine.turn && current(); }
    function failed() { clearTimeout(mine.timer); mine.busy=false; mine.due=false; mine.failed=true; if (whole) repaint(); }
    mine.due=true; mine.busy=false;
    if (api.unsent()) return;
    if (navigator.onLine===false) { mine.due=false; mine.failed=true; return; }
    mine.busy=true;
    mine.timer=setTimeout(function () { if (latest() && mine.busy) failed(); },LOOK_WAIT);
    Promise.resolve().then(function () { return latest() && store().every(); }).then(function (got) {
      if (!got || !latest()) return;
      clearTimeout(mine.timer); mine.busy=false;
      // a tub was written here or the signal dropped while it was read: the answer is dropped, and nothing more is asked
      // until Check again or the next arrival. Anything else still unsent changes no tub: the answer is kept, and the
      // row says Waiting to send until it is sent
      if (got.asked!==store().device().generation) { mine.due=false; mine.failed=false; if (whole) repaint(); return; }
      mine.rows=got.rows; mine.more=got.more; mine.asked=got.asked; mine.at=api.time(); mine.due=false; mine.failed=false; mine.denied=false;
      if (whole) repaint();
    }).catch(function (error) {
      if (!latest()) return;
      if (error && ['permission-denied','unauthenticated'].includes(error.code)) { mine.rows=[]; mine.more=false; mine.at=0; mine.denied=true; }
      failed();
    });
  }
  function link(action,text,id) { return '<button type="button" class="px-link" data-p="px-'+action+'"'+(id?' data-id="'+esc(id)+'"':'')+'>'+esc(text)+'</button>'; }
  function many(n,one,more) { return n+' '+(n===1?one:more); }
  function everyTub(r,named) {
    var b=r.batch, s=r.status;
    return '<button type="button" class="px-batch px-go" data-p="px-every-tub" data-id="'+esc(b.id)+'"><span><b>'+esc(b.name)+'</b><small>'+esc((named?r.section+' · ':'')+(b.made?'Made '+short(b.made):'Made date not known'))+'</small></span><span class="px-due"><strong>'+esc(statusText(s))+'</strong>'+
      (s.due && (s.state!=='due' || s.kind==='useby')?'<small>'+esc(deadline(b,s))+'</small>':'')+'</span></button>';
  }
  /* The row: how many tubs are on hold, past their date and due today, every section together, and when they were read.
     "Nothing to check today" is only said of a whole read that nothing has changed since, with nothing waiting to send. An unlabelled tub from an earlier day is counted too, as a section's own
     check counts it; today's labels are named beside "Nothing to check today", because a tub with no label has no date. */
  function every() {
    if (!whole || !all || !current()) return '';
    var today=day(), off=navigator.onLine===false, order=api.sections();
    var items=ranked(all.rows.map(function (b) { return {batch:b,status:stateOf(b),section:api.sectionNow(b.section)}; })
      .filter(function (r) { return r.batch.open!==false && r.status.state!=='terminal'; }));
    function of(states) { return items.filter(function (r) { return states.includes(r.status.state); }); }
    var held=of(['blocked']), past=of(['overdue']), due=of(['due','quality','stock']), labels=of(['review']);
    var old=labels.filter(function (r) { return r.batch.sourceDay<today; });
    var kinds=[[held.length,'ask chef'],[past.length,'too old'],[due.length,'check today'],[old.length,old.length===1?'old label':'old labels',old.length===1?'label':'labels']].filter(function (k) {return k[0];});
    // the closed row is one height: three kinds or more, or a partial list, take the short word for labels, and + means at least
    var brief=all.more || kinds.length>2, parts=kinds.map(function (k) { return k[0]+(all.more?'+':'')+' '+(brief && k[2] || k[1]); });
    var waiting=!!api.unsent(), checking=all.busy, changed=all.asked!==store().device().generation;
    all.waiting=waiting;
    var never=!all.at, failed=all.failed, denied=all.denied, time=never?'':api.clock(all.at);
    // short words: these lines never wrap, so the row keeps its height
    var said=waiting?'Not sent':checking?'Checking':off?'No signal':failed?'No answer':changed?'May be old':all.more?'Not all shown':'';
    // the state and the time each have their own line, so the name's column stays narrow and the counts have room
    var sub=denied || never?'All sections':esc(said || 'All')+'<br>at '+esc(time);
    // what it found stays up, with the time. With nothing found it never says none due unless the picture is whole and current
    var count=denied?'Not allowed':never?(waiting?'Waiting to send':checking?'Loading':off?'No signal':failed?'Could not load':'Not checked'):
      parts.length?parts.join(' · '):waiting?'Waiting to send':checking?'Checking':all.more?'Check each section':
      off || failed || changed?'Not checked':'Nothing to check today'+(labels.length?', '+many(labels.length,'needs a label','need labels'):'');
    var tone=denied || never && !checking && !waiting?' px-read-error':!never && (parts.length || all.more || said)?' px-attention':'';
    return '<li class="px-line"><details class="px-expiry px-every'+tone+'"'+(all.open?' open':'')+'><summary data-p="px-every-fold"><b>Expiry check <small>'+sub+'</small></b><span>'+esc(count)+'</span></summary>'+
      (all.open?everyBody():'')+'</details></li>';

    function everyBody() {
      function p(text) { return '<p class="px-note">'+esc(text)+'</p>'; }
      function again(text,word) { return '<p class="px-note px-foot-note">'+(text?'<span class="px-words">'+esc(text)+'</span> ':'')+link('every-check',word || 'Check again')+'</p>'; }
      if (denied) return again('You cannot see the expiry checks with this sign-in. Ask the chef.','Try again');
      if (never) return '<div class="px-every-never">'+(waiting?p('Waiting to send your changes. '+(all.due?'Then the list loads.':'Then tap Check again.'))+(all.due?'':again('')):checking?p('Getting the list of tubs.'):
        again((off?'No signal, so the list could not load.':failed?'The list of tubs could not load.':'Something may have changed while the list loaded.')+' This does not show what to check. Try the expiry check in each section.','Try again'))+'</div>';
      var head='';
      if (all.more) head+=p('Not all tubs are shown. Only the oldest '+all.rows.length+' are here. Some tubs to check today may be missing. Check each section.');
      var weekAgo=engine().addDays(today,-WEEK_OLD), stale=past.filter(function (r) { return r.status.due<weekAgo; });
      if (stale.length<4) stale=[];
      var groups={};
      items.forEach(function (r) {
        if (!r.status.attention || stale.includes(r)) return;
        var g=groups[r.section] || (groups[r.section]={name:r.section,tubs:[],labels:[],rank:2});
        g[r.status.state==='review'?'labels':'tubs'].push(r);
        g.rank=Math.min(g.rank,['blocked','overdue'].includes(r.status.state)?0:r.status.state==='review'?2:1);
      });
      function place(g) { var i=order.indexOf(g.name); return i<0?order.length:i; }
      var list=Object.values(groups).sort(function (a,b) { return a.rank-b.rank || place(a)-place(b) || a.name.localeCompare(b.name); });
      function labelRow(g,named) {
        // the oldest first: its section opens on that tub, with today's Fill in label button
        var waiting=g.labels.slice().sort(function (a,b) { return a.batch.tickAt-b.batch.tickAt; }), before=waiting.filter(function (r) { return r.batch.sourceDay<today; });
        var days=new Set(before.map(function (r) { return r.batch.sourceDay; }));
        return '<button type="button" class="px-batch px-go px-go-labels" data-p="px-every-tub" data-id="'+esc(waiting[0].batch.id)+'"><span>'+esc((named?g.name+': ':'')+many(waiting.length,'label','labels')+' to fill in'+
          (before.length?', '+before.length+' from '+(days.size===1?short(before[0].batch.sourceDay):'earlier days'):''))+'</span></button>';
      }
      function fold(key,title,small,content) {
        return '<details class="px-group px-every-group"'+(all.folds.has(key)?' open':'')+'><summary data-p="px-every-group" data-id="'+key+'"><span>'+esc(title)+(small?'<small>'+esc(small)+'</small>':'')+'</span></summary>'+content+'</details>';
      }
      var body=stale.length?fold('old',stale.length+' tubs more than a week too old','Nobody has tapped Used up or Thrown out',stale.map(function (r) { return everyTub(r,true); }).join('')):'';
      if (parts.length) body+=list.map(function (g) {
        return '<h3 class="px-sec">'+esc(g.name)+'</h3>'+g.tubs.map(function (r) { return everyTub(r); }).join('')+(g.labels.length?labelRow(g):'');
      }).join('');
      else {
        var next=of(['upcoming']).filter(function (r) { return r.status.due; })[0], sure=!all.more && !said;
        // when the picture is not sure the line keeps its room, unseen, so nothing under it moves
        if (!all.more) body+='<p class="px-note'+(sure?'':' px-every-unsure')+'">'+esc(next?'Next to check: '+next.batch.name+', '+next.section+', '+short(next.status.due)+'.':items.length?'No tub has a later date.':'No tubs in any section.')+'</p>';
        if (labels.length) body+=fold('labels',many(labels.length,'label','labels')+' to fill in, by section','',list.map(function (g) { return labelRow(g,true); }).join(''));
      }
      // what is going on sits under the list, on the line that is always there: coming back from a tub must not move it
      var older=off?', from before the signal dropped':failed?', the last time it loaded':'';
      return head+body+'<div class="px-every-state">'+again(waiting?'Waiting to send. This is from '+time+'.':checking?'Checking again. This is from '+time+'.':
        older?'This is from '+time+older+'. Tubs used since then may still show.':changed?'This may have changed since '+time+'.':'This list does not change by itself.')+'</div>';
    }
  }
  function openTub(id) {
    var b=all && all.rows.find(function (x) { return x.id===id; });
    if (!b) return;
    // The name whose own list holds this tub. A section that is switched off, or was written another way, keeps its own name
    var name=api.sectionNow(b.section);
    if (!api.sectionNames(name).includes(b.section)) name=b.section;
    want={id:id,section:name,name:b.name};
    from={section:name,id:id,place:api.place()};
    api.openTab(name);
    if (want) api.show('.px-expiry > summary');
  }
  function backToAll() {
    var spot=from;
    want=null;
    api.openTab('');
    if (!spot) return;
    from=null;
    api.putPlace(spot.place);
    api.show('[data-p="px-every-tub"][data-id="'+CSS.escape(spot.id)+'"]',true) || api.show('.px-every > summary',true);
  }
  function btn(action,text,id,extras) {
    return '<button type="button" class="nb-btn px-btn'+(action==='prep-more'||action==='replacement'?' nb-addbtn px-primary':'')+'" data-p="px-'+action+'"'+
      (id?' data-id="'+esc(id)+'"':'')+(extras||'')+'>'+esc(text)+'</button>';
  }
  function statusText(status) {return status.label || ({blocked:'Ask the chef',review:'Check label',quality:'Is it still good?',stock:'Find this tub',upcoming:'Later',due:'Last day today',overdue:'Too old'}[status.state] || 'Check label');}
  function deadline(batch,s) {
    if(!s.due)return '';
    var label=s.kind==='useby' ? 'Use-by' : s.kind==='bestbefore' ? 'Best-before' : ['quality','wibit'].includes(s.kind)?'Check on':'Last day';
    return label+' '+short(s.due);
  }
  function prompt(batch,s) {
    if(s.state==='blocked')return 'Do not use it yet. Ask the chef to check how it is stored.';
    if(s.state==='overdue' && ['useby','fixed'].includes(s.kind))return 'Take it away. Do not serve it.';
    if(s.state==='review')return s.reason || 'Read the label. Fill in the food and how it is stored.';
    if(s.state==='quality')return 'Look at the food. Is it still good?';
    if(s.recheck)return 'Find this tub and check its label.';
    return 'Check the tub and its label.';
  }
  function storageName(value) {return {fridge:'Fridge',vac:'Vacuum packed',freezer:'Freezer',unknown:'Not known'}[value] || 'Not known';}
  /* One tap for a tub with no details yet (head chef, 2 Jan 2027, docs/expiry-seen-options/brief.md, step 2): the food's
     usual spot and the day it was ticked, as the button says them, or null. Only for the food saved on the tub, with
     nothing else filled in and no label half typed here. The name alone is never enough: a tub saved with no food is one
     the hourly check or a person was not sure of, and this phone cannot tell which. The button names the food, so the
     cook confirms that too. made is the day of the tick, never the day on the clock, so a tub ticked before midnight
     keeps its day. */
  function usual(b,s) {
    if(!b.category || s.state!=='review' || b.storage && b.storage!=='unknown' || b.made || b.useBy || b.bestBefore || b.checkOn)return null;
    if(Array.from(drafts.values()).some(function(d){return d.type==='label' && d.batch===b.id;}))return null;
    var made=Number.isSafeInteger(b.tickAt) && b.tickAt>0 ? api.tickDay(b.tickAt) : '', storage=engine().usualSpot(b.category);
    if(!storage || !made || made!==b.sourceDay || made>day())return null;
    var fields={storage:storage,made:made}, last=stateOf(Object.assign({},b,fields)).chartDue;
    if(!last)return null;
    return {fields:fields,text:b.category+'. '+storageName(storage)+', made '+(made===day()?'today':short(made))+'. Last day '+short(last)};
  }
  function detail(b,s) {
    var key='details:'+b.id, rule=engine().rule(b.category,b.storage), p=api.permissions(), held=busy.has(b.id) || b._expiryPending;
    var facts=[['Tub number',stamp(b)],['Section',b.section],['Kind of food',b.category || 'Not known'],['How it is stored',storageName(b.storage)],
      ['Made or opened',short(b.made)],['Ticked on Prep',b.tickAt?api.tickDate(b.tickAt):'Not known'],['Food chart says',rule && rule.text],['Check it is good on',s.qualityDue && short(s.qualityDue)],['Record number',b.id],
      ['Use-by on packet',b.useBy && short(b.useBy)],['Best-before',b.bestBefore && short(b.bestBefore)],['Look for it on',s.recheck && short(s.recheck)]];
    var controls=[], quick=p.tick && !held ? usual(b,s) : null;
    if(held)controls.push('<span role="status">'+(b._expiryPending || navigator.onLine===false ? 'Not sent yet. Waiting to send.' : 'Saving. Please wait.')+'</span>');
    else {
      if(p.tick && s.recheck) controls.push(btn('still','Still here',b.id));
      if(p.tick && s.state==='quality' && !s.qualityChecked) controls.push(btn('quality','Checked',b.id));
      if(p.tick && !quick && (s.state==='review'||s.state==='blocked' && (!b.made||!b.category||!b.storage||b.storage==='unknown')))controls.push(btn('label','Fill in label',b.id));
      if(p.tick && s.state!=='blocked')controls.push(btn('used','Used up',b.id));
      if(p.tick && p.add)controls.push(btn('discard','Thrown out',b.id));
      if(p.add)controls.push(btn('prep-more','Prep more',b.id));
    }
    return '<div class="px-detail"><details class="px-chart"'+(folds.has(key)?' open':'')+'><summary data-p="px-details" data-id="'+esc(b.id)+'"><span>'+esc(prompt(b,s))+'</span><span>Details</span></summary><dl>'+
      facts.filter(function (f) { return !!f[1]; }).map(function (f) {return '<div><dt>'+esc(f[0])+'</dt><dd>'+esc(f[1])+'</dd></div>';}).join('')+
      '</dl>'+(p.tick && !held && s.state!=='review' && s.state!=='blocked' && !b.useBy ? btn('label','Add date from packet',b.id) : '')+
      '</details>'+(quick?'<div class="px-usual">'+btn('usual',quick.text,b.id)+btn('label','Something different',b.id)+'</div>':'')+'<div class="px-actions">'+controls.join('')+'</div></div>';
  }
  function batches(items) {
    return '<ul class="px-batches">'+items.map(function (r) {
      var b=r.batch,s=r.status,sel=b.id===selected;
      return '<li><button type="button" data-p="px-batch" data-id="'+esc(b.id)+'" aria-expanded="'+sel+'" class="px-batch"><span><b>'+esc(b.name)+'</b><small>'+
        esc(stamp(b)+(sel?' · '+(b.made?'Made or opened '+short(b.made):'Made date not known'):''))+
        (s.recheck?' · '+esc('Look for it '+short(s.recheck)):'')+'</small></span><span class="px-due"><strong>'+esc(statusText(s))+'</strong>'+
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
      (r.waste?' <a href="#/waste">See Wastage</a> '+(api.permissions().add?btn('replacement','Prep more'):''):'')+'</p>';
  }
  function row(name, showSection) {
    if(!current() || !section || name!==section)return '';
    var list=ranked(sectionRows()), due=list.filter(function (r){return r.status.attention;}), later=list.filter(function (r){return !r.status.attention && !['quiet','future'].includes(r.status.state);});
    // A confirmed empty section keeps its ordinary Prep layout. The last tub's receipt stays within reach.
    // A chef who came from every section keeps the row, with the way back.
    var came=!!from && from.section===section;
    if(!came && !list.length && read==='ok' && !truncated && !busy.size){
      return receipt && (!receipt.planId || !api.planVisible(receipt.planId)) ? '<li class="px-line">'+noticeHTML()+'</li>' : '';
    }
    var quiet=list.filter(function(r){return r.status.state==='quiet';});
    var overdue=due.filter(function(r){return r.status.state==='overdue';}).length, held=due.filter(function(r){return r.status.state==='blocked';}).length;
    var count=due.length+' to check'+(held?' · '+held+' ask chef':overdue?' · '+overdue+' too old':'');
    if(!due.length)count='Nothing to check today';
    var pending=rows.some(function(b){return b._expiryPending;});
    var tone = '';
    if (read === 'error' || read === 'denied') {
      count = read === 'error' ? 'Could not load' : 'Not allowed';
      tone = ' px-read-error';
    } else if (read === 'loading') {
      count = 'Loading';
    } else if (truncated) {
      count = 'Not all shown' + (pending ? ' · not sent' : read === 'cached' ? ' · old copy' : '');
      tone = ' px-attention';
    } else if (pending) {
      count = read === 'ok' && due.length ? due.length+' to check · not sent' : 'Not sent';
      tone = ' px-attention';
    } else if (read === 'cached') {
      count = rows.length ? 'Old copy' : 'Waiting for signal';
    } else if (due.length) {
      tone = ' px-attention';
    }
    var contents = (came?link('every-back','‹ Back to every section'):'')+(read==='error'?'<p class="px-note">The checks for this section could not load. '+btn('retry','Try again')+'</p>':'')+
      (read==='denied'?'<p class="px-note">You cannot see these checks with this sign-in. Ask the chef. '+btn('retry','Try again')+'</p>':'')+
      (read==='cached'?'<p class="px-note">This is an old copy saved on this phone. Get signal to see the new list.</p>':'')+
      (truncated?'<p class="px-note">Not all tubs are shown. There may be more to check. '+(loadMore?btn('load',loadingMore?'Loading tubs…':'Show more tubs'):'')+'</p>':'')+
      (due.length?batches(due.slice(0,3)):read==='ok'&&!truncated?'<p class="px-note">Nothing to check today.</p>':'')+
      (due.length>3?group('more','Show '+(due.length-3)+' more'+(due.slice(3).some(function(r){return r.status.state==='overdue';})?' · some too old':''),batches(due.slice(3))):'')+
      (later.length?group('upcoming','To check later ('+later.length+')',batches(later)):'')+
      (quiet.length?group('stock','Checked ('+quiet.length+')',batches(quiet)):'');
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
    return '<fieldset class="px-repeat"><legend>Earlier tubs used up?</legend><p>Tick only the tubs used up in service, not tubs thrown out.</p>'+
      matches.map(function(r){var b=r.batch;return '<label><input type="checkbox" data-px-repeat-id="'+esc(b.id)+'"'+(checked.has(b.id)?' checked':'')+'><span>'+
        esc(b.name+' · '+stamp(b)+' · '+(b.made?'made or opened '+short(b.made):'made date not known')+' · '+(deadline(b,r.status)||statusText(r.status)))+'</span></label>';}).join('')+'</fieldset>';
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
    return '<div class="px-shift"><b>'+esc(section)+'</b><span>'+esc((truncated?'At least ':'')+active.length+' '+(active.length===1?'tub':'tubs')+(allStock?' to find this shift':' to check this shift'))+'</span>'+
      btn('shift-open','Show tubs')+btn('shift-hide','Hide')+'</div>';
  }
  function clearNotice() {clearTimeout(receiptTimer); receipt=null;}
  function armNotice() {
    clearTimeout(receiptTimer);
    if(!receipt || !receipt.timed)return;
    var saved=receipt;
    receiptTimer=setTimeout(function(){
      if(saved!==receipt)return;
      // a saved label keeps its words. Only its Undo goes, when its two minutes are up
      if(saved.label){saved.undo=null;saved.timed=false;redraw();return;}
      if(document.activeElement && document.activeElement.closest('[data-p="px-undo"]'))return;
      clearNotice(); redraw();
    },receipt.label?Math.max(0,receipt.undo.until-api.time()):receipt.undo?9000:3500);
  }
  function say(text,extra) {
    clearNotice();receipt=Object.assign({text:text},extra || {});armNotice();redraw();
  }
  document.addEventListener('focusin',function(e){if(e.target.closest('[data-p="px-undo"]'))clearTimeout(receiptTimer);});
  document.addEventListener('focusout',function(e){if(e.target.closest('[data-p="px-undo"]'))armNotice();});
  function errorText(error) {
    // told after the PIN (tellNo() in js/prep.js): never Firestore's own words
    if(error && error.told)return error.unsure ? 'No signal. It may not have saved. Check again when the signal is back.' : 'Not saved. Check the signal and try again.';
    if(error && ['permission-denied','unauthenticated'].includes(error.code))return 'Not saved. Unlock with your PIN first.';
    if(error && ['unavailable','deadline-exceeded'].includes(error.code))return 'No signal. It may not have saved. Check again when the signal is back.';
    return error && error.message || 'Not saved. Open the section and try again.';
  }
  // Keep a trailing physical tap on the old button from hitting its replacement after the page moves.
  var lastTap=null;
  function guardTap(e) {
    if(!e || !e.detail)return false;
    var t=performance.now(), blocked=lastTap && t-lastTap.t<480 && Math.abs(lastTap.x-e.clientX)<12 && Math.abs(lastTap.y-e.clientY)<12;
    lastTap={t:t,x:e.clientX,y:e.clientY};return !!blocked;
  }
  /* Saving closes the gap the tapped button left, so for a moment the whole place of that button takes no second tap.
     rows: opening a tub closes the one above, which puts Used up where the tapped row was. There the quick button is held
     back in the row's whole place, and the tub's other buttons around the finger: a tap meant for Used up still answers. */
  var TAP_MS=480, SAVE_MS=3000, EDGE_PX=12, FINGER_PX=40, hold=null;
  function holdPlace(el,e,rows) {
    if(!e || !e.detail)return null;
    var r=el.getBoundingClientRect(), t=performance.now();
    hold={left:r.left-EDGE_PX,right:r.right+EDGE_PX,top:r.top-EDGE_PX,bottom:r.bottom+EDGE_PX,x:e.clientX,y:e.clientY,at:t,until:t+TAP_MS,rows:!!rows};
    return hold;
  }
  // The save has landed and the page has moved again. Not after a long wait for signal: that finger left long ago.
  function holdAgain(place) {
    var t=performance.now();
    if(place && place===hold && t-place.at<SAVE_MS)place.until=t+TAP_MS;
  }
  document.addEventListener('click',function(e){
    if(!hold || !current() || !e.detail || performance.now()>=hold.until || e.clientX<hold.left || e.clientX>hold.right || e.clientY<hold.top || e.clientY>hold.bottom)return;
    if(hold.rows){
      var near=Math.abs(hold.x-e.clientX)<FINGER_PX && Math.abs(hold.y-e.clientY)<FINGER_PX;
      if(!e.target.closest || !e.target.closest(near?'.px-usual,.px-actions':'[data-p="px-usual"]'))return;
    }
    e.preventDefault();e.stopImmediatePropagation();
  },true);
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
      else if(action==='still')say(stamp(b)+' found. The dates did not change.');
      else if(action==='quality')say(stamp(b)+' was checked.');
      else if(action==='used')say(stamp(b)+' used up.');
      else say('Label saved for '+stamp(b)+'.',r.undo?{undo:r.undo,label:b.id,timed:true}:null);
    }finally{busy.delete(id);if(current() && serial===generation)redraw();}
  }
  // What the button said is what is saved, through the label's own save. If the tub changed since it was drawn, draw it again.
  async function saveUsual(b,el,e) {
    var quick=usual(b,stateOf(b)), serial=generation, place=holdPlace(el,e), back='px-batch';
    if(!quick || quick.text!==el.textContent){redraw();return;}
    try{await run(b,'label',quick.fields);}
    catch(err){back='px-usual';if(current() && serial===generation)say(errorText(err));}
    holdAgain(place);
    if(current() && serial===generation && document.activeElement===document.body)api.restoreFocus(back,b.id);
  }
  // The tub goes back to what it was before its label was saved, and its own buttons come back with it
  async function undoLabel(token,id,el,e) {
    var serial=generation, place=holdPlace(el,e);
    clearTimeout(receiptTimer);busy.add('undo');busy.add(id);redraw();
    function here(){return current() && serial===generation;}
    try{var b=await store().undoLabel(token);busy.delete(id);if(here())say('Undone. '+stamp(b)+' is back as it was.');}
    // no answer: Undo stays while it can still work. Refused: it has gone for good
    catch(err){busy.delete(id);if(here())say(errorText(err),err && err.code==='failed-precondition'?null:{undo:token,label:id,timed:true});}
    finally{busy.delete('undo');busy.delete(id);}
    holdAgain(place);
    if(here() && document.activeElement===document.body)api.restoreFocus('px-batch',id);
  }
  async function undo(el,e) {
    if(!receipt || !receipt.undo || busy.has('undo'))return;
    if(receipt.label)return undoLabel(receipt.undo,receipt.label,el,e);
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
      var kind=d.type==='discard'?'Wastage':'Tub label';
      var fields=d.values || {};
      var words=[d.section,d.batch?d.batchStamp:'Prep line '+d.source,short(d.day)].filter(Boolean).join(' · ');
      var measured=d.type==='discard'?[fields.amount,fields.unit].filter(Boolean).join(' '):
        [fields.category,fields.storage && storageName(fields.storage),fields.made && 'Made or opened '+short(fields.made),
          fields.useBy && 'Use-by '+short(fields.useBy),fields.bestBefore && 'Best-before '+short(fields.bestBefore),
          fields.checkOn && 'Check it '+short(fields.checkOn)].filter(Boolean).join(' · ');
      return '<div class="px-note"><b>'+esc('Not finished: '+kind+' · '+d.name)+'</b> '+esc(words)+
        (measured?' · '+esc(measured):'')+(d.error?' <span role="status">'+esc(d.error)+'</span>':'')+' '+
        (d.sending?'Saving. Please wait.':btn('resume-draft','Finish it',d.key)+' '+btn('forget-draft','Delete it',d.key))+'</div>';
    }).join('');
  }
  async function resumeDraft(key) {
    var d=drafts.get(key), serial=generation;
    if (!d || d.identity!==scope || d.sending || panel || !current()) return;
    function here(){return current() && serial===generation && drafts.get(key)===d && !panel;}
    try {
      if(!api.permissions().tick || d.type==='discard' && !api.permissions().add) throw new Error('Unlock with your PIN to finish this.');
      if (!d.batch) {
        if (!api.resumeLabel(d)) throw new Error('The Prep line for this cannot be found. What you typed is kept here.');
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
    if(a.indexOf('every-')===0){
      if(a==='every-fold'){if(all)all.open=!all.open;redraw();return;}
      if(a==='every-group'){if(all){if(all.folds.has(id))all.folds.delete(id);else all.folds.add(id);}redraw();return;}
      // one look at a time: a second tap while it reads does nothing
      if(a==='every-check'){if(all && !all.busy){look();redraw();}return;}
      // the page moves under the finger: a second tap in the same place must not land on Used up
      if(guardTap(e))return;
      if(a==='every-tub'){holdPlace(el,e,true);openTub(id);}
      else if(a==='every-back')backToAll();
      return;
    }
    if(a==='resume-draft'){resumeDraft(id);return;}
    if(a==='forget-draft'){var old=drafts.get(id);if(old && old.identity===scope && !old.sending){drafts.delete(id);redraw();}return;}
    if(a==='fold'){open=!open;redraw();return;}
    if(['more','upcoming','stock','details'].includes(a)){toggleKey(a==='details'?a+':'+id:a);redraw();return;}
    if(a==='batch'){holdPlace(el,e,true);want=null;selected=selected===id?'':id;redraw();return;}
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
    if(a==='undo'){undo(el,e);return;}
    var b=a==='replacement'?receipt && receipt.waste:rows.find(function(x){return x.id===id;});
    if(!b || b._expiryPending || busy.has(b.id))return;
    var p=api.permissions();
    var action=a==='prep-more'||a==='replacement'?'more':a;
    if((action==='more'?!p.add:!p.tick) || action==='discard'&&!p.add){say('Unlock with your PIN first.');return;}
    if(action==='discard'){discard(b);return;}
    if(action==='label'){batchLabel(b);return;}
    if(action==='usual'){saveUsual(b,el,e);return;}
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
      submit.disabled=true;info.textContent='Saving. Please wait.';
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
    var html='<div class="px-fields">'+select('category','Kind of food',[['','Not known']].concat(choices),category,!!b.category && !!b.made && b.storage!=='unknown')+
      select('storage','How is it stored?',[['unknown','Not known'],['fridge','Fridge'],['vac','Vacuum packed'],['freezer','Freezer']],b.storage||'unknown',!!b.storage&&b.storage!=='unknown')+
      '<div class="px-date">'+dateField('made','Day made or opened',latestMade)+(!b.made && latestMade===spec.day?'<button type="button" class="nb-btn" data-px-today>Made today · '+esc(short(spec.day))+'</button>':'')+'</div>'+
      dateField('useBy','Use-by on packet, if any')+dateField('bestBefore','Best-before on packet, if any')+
      '<div data-px-quality-date>'+dateField('checkOn','Day to look at it again')+'</div></div><p class="px-hint" data-px-rule></p>';
    function validate(values) {
      if (!spec.batch && (!values.made || values.storage === 'unknown')) return 'Fill in the day it was made or opened, and how it is stored.';
      if (values.made && values.checkOn && values.checkOn < values.made) return 'The day to look at it cannot be before it was made.';
      return '';
    }
    var record=spec.draft || {type:'label',key:'label|'+spec.day+'|'+spec.source,day:spec.day,identity:scope,
      name:spec.name,source:spec.source,section:b.section || spec.station || 'General',station:spec.station || '',
      sourceRoot:spec.sourceRoot,sourceSignature:spec.sourceSignature,batch:b.id,version:b.v,batchStamp:b.id && stamp(b)};
    var description=spec.name+(b.id?' · '+stamp(b):'')+' · Read the label on the tub. The day it was made or opened is day 1.';
    if (spec.draft && record.day!==day()) description+=' Started on '+short(record.day)+'. '+(b.id?'Saving changes this tub.':
      'Check today’s Prep line for '+record.section+' on '+short(day())+' before you tick it.');
    var form=modal({type:'label',validate:validate,title:'Fill in the tub label',description:description,
      html:html,submitText:'Save label',record:record,save:spec.onConfirm,onCancel:spec.onCancel});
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
    var html='<div class="px-fields">'+field('Amount left','<input name="amount" type="number" inputmode="decimal" min="0.000000001" max="99999.999999" step="any" required>')+
      field('Unit','<select name="unit" required>'+options([['','Choose unit']].concat(w.units),w.unit)+'</select>')+
      field('Reason','<select name="reason" required>'+options([['','Choose reason']].concat(w.reasons),reason)+'</select>')+'</div>';
    var record=retained || {type:'discard',key:'discard|'+day()+'|'+b.id,day:day(),at:api.time(),identity:scope,
      name:b.name,section:b.section,batch:b.id,version:b.v,batchStamp:stamp(b)};
    var earlier=record.day!==day(), title='Log wastage';
    if(earlier) html+=field('What day was this tub thrown out?','<select name="disposalDay" required>'+
      options([['','Choose the day'],[record.day,short(record.day)+' · when you started'],[day(),short(day())+' · today']],'')+'</select>');
    var large='';
    modal({type:'discard',title:title,description:b.name+' · '+stamp(b)+' · '+b.section+' · '+short(record.day)+'. Weigh or count what you threw out.',
      record:record,html:html,submitText:title,
      validate:function(v){var key=v.amount+' '+v.unit;if(+v.amount>w.big[v.unit] && large!==key){large=key;return 'Check '+key+'. If it is right, tap Log wastage again.';}return '';},
      save:function(v){
        if(earlier && v.disposalDay!==record.day && v.disposalDay!==day())throw new Error('Choose the day it was thrown out.');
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
  window.LK_PREP_EXPIRY_UI={bind:bind,reset:reset,refresh:refresh,row:row,every:every,cameFrom:function(){return from?from.section:'';},shiftHTML:shiftHTML,click:click,change:change,addHTML:addHTML,
    clearAdd:clearAdd,selected:selectedAdd,section:function(){return current()?section:'';},label:label,
    draftHTML:draftHTML,hasDraft:function(){return !!(panel && (panel.edited || panel.busy) || drafts.size);},planNotice:planNotice};
})();
