'use strict';

const frame = document.getElementById('night-service-study');
const fixtureKey = 'lk.night-time.preview.3.';
const sampleEnd = 21 * 60;
const deviceViews = [
  ['shared-home', 'Shared screen · idle Home'],
  ['shared-prep', 'Shared screen · active Prep'],
  ['personal-prep', 'Personal phone · active Prep']
];
const stores = {venue: {}, tab: {}};
function readFixture(area, key, fallback) {
  try {
    const storage = area === 'venue' ? localStorage : sessionStorage;
    const saved = storage.getItem(fixtureKey + key);
    if (saved !== null) return JSON.parse(saved);
  } catch { /* The in-chat preview keeps its own memory. */ }
  return stores[area][key] ?? fallback;
}
function writeFixture(area, key, value) {
  stores[area][key] = value;
  try {
    const storage = area === 'venue' ? localStorage : sessionStorage;
    storage.setItem(fixtureKey + key, JSON.stringify(value));
  } catch { /* The in-chat preview keeps its own memory. */ }
}
function timeLabel(minute) {
  const m = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
function timeMinute(text) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(text)) return null;
  return Number(text.slice(0,2))*60 + Number(text.slice(3));
}
function dinnerEnd(time) {
  return time !== null && time < 240 ? time + 1440 : time;
}
let endMinute = readFixture('venue','end',sampleEnd);
let minute = readFixture('tab','minute', (dinnerEnd(endMinute) ?? sampleEnd)-1);
let scenario = readFixture('tab','scenario','shared-home');
let s, drafts, ledger = readFixture('venue','books',initialLedger());
let editor = null, heldEditor = null, timer = null, seconds = null;
let prepPicker = null;
const serviceData = readFixture('venue','prep',{
  Grill:[{text:'Portion beef for service',done:false},{text:'Top up pepper sauce',done:false},{text:'Slice onions',done:true,by:'Cook 3'}],
  Pans:[{text:'Portion gnocchi',done:false},{text:'Top up stock',done:false},{text:'Chop parsley',done:true,by:'Cook 3'}],
  'Hot larder':[{text:'Portion roast vegetables',done:false},{text:'Top up sauces',done:false}]
});
function due() {return !s?.newDay && endMinute !== null && minute >= dinnerEnd(endMinute);}
function sessionKey() {return 'clock.'+s.device+'.'+s.currentUser;}
function remember() {writeFixture('tab','device.'+s.device,s);writeFixture('tab','minute',minute);writeFixture('tab','scenario',scenario);}
function saveDrafts() {writeFixture('tab','draft.'+sessionKey(),drafts);}
function checkCount(section) {return steps.filter((_,i)=>statusFor(i,section).done).length;}
function notify(text) {const live=frame.querySelector('[data-night-status]');if(live)live.textContent=text;}
function commit(apply,message,fresh=()=>true) {
  ledger=readFixture('venue','books',ledger);
  if(!fresh())return false;
  apply();writeFixture('venue','books',ledger);saveDrafts();stationSaved();notify(message);return true;
}
function viewDevice(choice, recover=false) {
  const device=choice==='personal-prep'?'personal':'shared';
  const section=device==='personal'?'Pans':'Grill';
  const previous=readFixture('tab','device.'+device,{});
  s={device,currentUser:device==='personal'?'Cook 2':'Cook 1',mine:section,station:'Grill',section,
    step:0,page:'home',seen:false,started:false,deferred:false,parked:true,entryOpen:false,draft:'',origin:'home',originScroll:0,online:true,lastTouch:Date.now(),...previous};
  unlocking=false;selectedPerson='';
  if(!recover && !s.foreground && !s.locked && !s.newDay){s.page=choice==='shared-home'?'home':'prep';s.parked=s.page==='home';}
  drafts=readFixture('tab','draft.'+sessionKey(),{});
  prepPicker=null;
}
function button(action,label,cls='',attributes='') {
  return `<button type="button" class="nt-button ${cls}" data-night="${action}" ${attributes}>${label}</button>`;
}
function clockText() {return timeLabel(minute)+(seconds===null?'':':'+String(seconds).padStart(2,'0'));}
function ctx() {
  return {...s,page:editor?'admin':s.page,minute,endMinute,phase:due()?'due':'service',timeText:timeLabel(minute),actor:editor?'Owner admin':s.currentUser,
    prepRows: serviceData[s.section],...(editor||{})};
}
function controls() {
  if(s.locked)return '<aside class="nt-demo"><div class="nt-demo-inner">Design preview · Session locked '+
    (s.locked==='day'?'':button('day-lock','04:00 next day'))+'</div></aside>';
  if(s.newDay)return '<aside class="nt-demo"><div class="nt-demo-inner">Design preview · Monday 30 November '+button('new-service','Restart dinner preview')+'</div></aside>';
  const simulation=!editor && (s.foreground || s.started || s.takeoverPending) ?
    '<div class="st-sim"><span>Try a time jump</span>'+
    (s.trip ? button('trip-idle','2 min away') : '')+
    (s.device==='shared' ? button('idle-lock','10 min away') : '')+
    button('day-lock','04:00 next day')+'</div>' : '';
  const options=deviceViews.map(([value,title])=>`<option value="${value}" ${scenario===value?'selected':''}>${title}</option>`).join('');
  return `<aside class="nt-demo" aria-label="Preview controls"><div class="nt-demo-inner">
    <div class="nt-demo-title"><span>Design preview</span><strong>End of service</strong></div>
    <label class="nt-demo-device">Preview device<select data-night-scenario>${options}</select></label>
    <div class="nt-timeline"><span>Demo clock · Qld</span><time data-night-clock-display>${clockText()}</time></div>
    ${button('play', '', 'nt-play')}${(s.foreground||s.takeoverPending?'':button('admin',editor?'Back to kitchen':'Admin setting','nt-admin-toggle',`aria-pressed="${!!editor}"`))}
    </div>${simulation}</aside>`;
}
function playLabel() {
  if (timer!==null) return 'Playing…';
  if(endMinute===null)return 'Manual start';
  return due()?'Replay transition':'Play transition';
}
function updateClock() {
  const play=frame.querySelector('[data-night="play"]');
  if(play){play.textContent=playLabel();play.disabled=timer!==null||endMinute===null||Boolean(editor?.adminDirty);}
  for(const e of frame.querySelectorAll('[data-night-clock-display]'))e.textContent=clockText();
  for(const e of frame.querySelectorAll('[data-service-time]'))e.textContent=timeLabel(minute);
}
function cueContent() {
  let lead='Dinner service', detail=endMinute===null?'Manual close':`Ends at ${timeLabel(endMinute)} Qld`;
  let action='Open night close', later=false;
  if(s.takeoverPending)return stationPending(s);
  if(s.started){lead=checkCount(s.section)===5?'Section checked':'Night close in progress';detail=s.section;action='Resume close';}
  else if(s.deferred){lead='Still serving';detail='Start when your section is ready.';}
  else if(due()){lead='Time for pack down';detail=`Dinner service ended at ${timeLabel(endMinute)}.`;action='Start pack down';later=true;}
  return `<div class="nt-phase-text"><span class="nt-mark" aria-hidden="true">${icon(due()?'moon':'clock',20)}</span><div><strong>${lead}</strong><small>${detail}</small></div></div>
  <div class="nt-phase-actions">${later?button('defer','Still serving'):''}${button('start',action,later?'nt-action':'')}</div>`;
}
function cue() {
  return `<section data-night-cue class="nt-phase ${due()&&!s.deferred&&!s.started?'nt-due':''}" aria-label="Service phase">${cueContent()}</section>`;
}
function updateCue() {
  const el=frame.querySelector('[data-night-cue]');
  if(el){el.classList.toggle('nt-due',due()&&!s.deferred&&!s.started);el.innerHTML=cueContent();}
}
function openSection(fromTimer=false) {
  if(!['close','recap'].includes(s.page)){s.origin=s.page;s.originSection=s.section;s.originScroll=window.scrollY;}
  if(s.started&&s.guideSection) s.section=s.guideSection;
  if(!s.started){const first=steps.findIndex((_,i)=>!statusFor(i,s.section).done);s.step=first<0?0:first;}
  s.started=true;s.seen=true;s.deferred=false;s.parked=false;s.page='close';s.guideSection=s.section;
  s.autoEntry=fromTimer;
  remember();draw();
  if(fromTimer)frame.querySelector('.nc-notebook')?.classList.add('nt-jump');
  focusWork();
}
function focusWork() {
  const heading=frame.querySelector('.nc-writing h1, .nt-book h1, [data-night-screen] h1');
  if(!heading)return;
  heading.tabIndex=-1;heading.focus({preventScroll:true});
  if(s.foreground && (heading.getBoundingClientRect().bottom<0 || heading.getBoundingClientRect().top>window.innerHeight)){
    heading.scrollIntoView({block:'nearest'});
  }
}
function backToService() {
  if(s.foreground || s.takeoverPending || s.locked)return;
  s.guideSection=s.section;s.section=s.originSection||s.mine;s.page=s.origin||'home';s.parked=false;s.autoEntry=false;
  remember();draw();window.scrollTo(0,s.originScroll||0);
}
function deliver() {
  if(s.locked || !due() || editor || s.newDay)return;
  if(s.device==='shared'){
    if(s.foreground || (s.released && checkCount(s.station)===5))return;
    const typing=frame.querySelector('.nt-kitchen .nw-fields :is(input,select,textarea):focus');
    if(stationHasEntry() || typing){
      s.takeoverPending=true; remember(); updateCue();
      // Preserve the live input and keyboard while restricting navigation on the old page.
      const kitchen=frame.querySelector('.nt-kitchen');
      if(kitchen){
        kitchen.querySelector('.ns-top:not(.st-header)')?.replaceWith(stationHeaderElement());
        kitchen.querySelector('.ns-mobile-nav')?.remove();
      }
      return;
    }
    startStation(true); notify('Pack down is open for '+s.station+'.'); return;
  }
  if(s.page==='close'||s.page==='recap'||s.seen||s.started||s.deferred)return;
  s.seen=true;
  remember();updateCue();
  notify('Dinner service ended. Start pack down when your section is ready.');
}
function stopClock() {if(timer!==null)clearInterval(timer);timer=null;seconds=null;}
function play() {
  if(endMinute===null||timer!==null||editor?.adminDirty)return;
  if(editor){editor=null;}
  const replay=due()||s.started||s.deferred;
  s.foreground=s.released=s.takeoverPending=s.pickerOpen=s.trip=false;
  if(replay){
    s.started=false;s.seen=false;s.deferred=false;s.autoEntry=false;
    s.page=scenario==='shared-home'?'home':'prep';s.parked=s.page==='home';
  }
  minute=dinnerEnd(endMinute)-1;seconds=57;
  // Only the demo clock is accelerated. Real kitchen work stays put.
  if(replay||!frame.querySelector('[data-night-cue]'))draw();else updateCue();
  const target=dinnerEnd(endMinute);
  timer=setInterval(()=>{
    if(seconds<59){seconds++;updateClock();return;}
    stopClock();minute=target;remember();updateClock();deliver();updateCue();
  },680);
  updateClock();remember();
}
function resetEditor() {
  editor={manualOn:endMinute===null,timeInput:timeLabel(endMinute??sampleEnd),adminDirty:false,adminFeedback:''};
}
function editorDirty() {return editor.manualOn ? endMinute!==null : timeMinute(editor.timeInput)!==endMinute || endMinute===null;}
function syncEditor() {
  const save=frame.querySelector('[data-night="save-time"]'),cancel=frame.querySelector('[data-night="cancel-time"]');
  updateClock();
  if(save)save.disabled=!editor.adminDirty||(!editor.manualOn&&timeMinute(editor.timeInput)===null);
  if(cancel)cancel.disabled=!editor.adminDirty;
  const out=frame.querySelector('[data-night-clock]');if(out)out.textContent=editor.timeInput;
  const status=frame.querySelector('.night-admin-feedback');if(status)status.textContent=editor.adminFeedback||(editor.adminDirty?'Unsaved change.':'');
}
function saveTime() {
  if(!editor||!editor.adminDirty)return;
  const next=editor.manualOn?null:timeMinute(editor.timeInput);
  if(next===null&&!editor.manualOn)return;
  endMinute=next;writeFixture('venue','end',next);stopClock();
  resetEditor();editor.adminFeedback=next===null?'Saved · Manual start.':'Saved · '+timeLabel(next)+' Qld each dinner service.';
  draw();notify(editor.adminFeedback);
}
function swapAdmin() {
  if(s.foreground || s.takeoverPending || s.locked)return;
  if(!editor){stopClock();if(heldEditor){editor=heldEditor;heldEditor=null;}else resetEditor();}
  else {heldEditor=editor.adminDirty?editor:null;editor=null;}
  draw();
  if(!editor){deliver();updateCue();}
}
function bookArea(k) {
  const tabs=k<2?`<div class="nt-subtabs">${[0,1].map(i=>button('clean-tab',steps[i],i===k?'nt-chosen':'',`data-idx="${i}"`)).join('')}</div>`:'';
  return `<section class="nt-book"><header><div class="eyebrow">Kitchen book · ${esc(s.section)}</div><h1>${esc(books[k])}</h1></header>
    ${tabs}${workPanel(k,s.section)}</section>`;
}
function recap() {
  const count=checkCount(s.section);
  return `<section class="nt-book"><header><div class="eyebrow">Sunday dinner · ${esc(s.section)}</div><h1>Close handover</h1><p>${count} of 5 checked</p></header>
    <ul class="nt-recap">${steps.map((name,i)=>`<li><button type="button" data-act="step" data-val="${i}">${icon(stepIcons[i])}<strong>${name}</strong><span>${esc(statusFor(i,s.section).label)}</span></button></li>`).join('')}</ul>${s.foreground?(count===5?'<button class="nt-button" data-station="leave-finished">Back to service</button>':''):button('back','Back to service')}</section>`;
}
function screen() {
  const context=ctx();
  if(editor)return serviceAdmin(context);
  if(s.page==='home')return serviceHome(context);
  if(s.page==='prep'){
    const entries=savedRows(3,s.section);
    const addendum=entries.length?`<details class="nt-tomorrow"><summary>Tonight, for tomorrow · ${entries.length}</summary><ul>${entries.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>${button('tomorrow','Open Monday prep')}</details>`:'';
    return servicePrep(context)+addendum;
  }
  if(s.page==='close')return layoutNotebook(s.step,!s.foreground);
  if(s.page==='recap')return recap();
  const k=s.page==='orders'?4:s.page==='waste'?2:s.page==='tomorrow'?3:s.cleanTab||0;
  return bookArea(k);
}
function draw() {
  armStationTime();
  if(s.locked){frame.innerHTML=controls()+stationLock({unlocking,selectedPerson});return;}
  if(s.newDay){frame.innerHTML=controls()+'<main class="st-lock"><section class="st-lock-card"><span class="eyebrow">Monday · 04:00 Qld</span><h1>New kitchen day</h1><p>You’ve signed in for Monday. Sunday’s pack down belongs to the previous service.</p></section></main>';updateClock();return;}
  const restricted=s.foreground||s.takeoverPending;
  const finished=s.foreground && !s.trip && s.page!=='recap' && checkCount(s.station)===steps.length;
  const context=ctx(), isGuide=['close','recap'].includes(s.page);
  frame.innerHTML=controls()+`<div class="nt-kitchen"> ${restricted?stationHeader(context):serviceHeader(context)}
    <div class="nt-main" data-night-screen>${!editor&&!isGuide&&!s.foreground?cue():''}
    ${!editor&&s.autoEntry&&s.page==='close'?`<div class="nt-arrived">${icon('moon',18)} <strong>Dinner service ended at ${timeLabel(endMinute??minute)}</strong><span>This screen is ready for pack down.</span></div>`:''}
    ${s.foreground&&!finished?stationBar({...s,count:checkCount(s.station)}):''}
    ${s.foreground&&s.pickerOpen?stationBookPicker(s):''}
    ${finished?stationFinished({...s,count:checkCount(s.station)}):screen()}</div>${restricted?'':serviceNav(context)}</div><div data-night-status class="sr" aria-live="polite"></div>`;
  if(prepPicker!==null&&s.page==='prep'&&!editor){
    const tick=frame.querySelector('[data-night="prep-tick"][data-idx="'+prepPicker+'"]');
    const row=tick?.closest('li,article,[data-prep-row]')||tick?.parentElement;
    if(row)row.insertAdjacentHTML('afterend',`<div class="nt-worker"><strong>Who did this?</strong>${['Cook 1','Cook 2','Cook 3'].map(by=>button('worker',by,'',`data-worker="${by}"`)).join('')}${button('cancel-worker','Cancel')}</div>`);
  }
  updateClock();
}
function setPage(page) {
  if(s.locked||s.newDay||s.takeoverPending)return;
  if(s.foreground){
    if(s.trip && s.page==='prep' && page==='tomorrow'){s.page=page;remember();draw();}
    return;
  }
  if(page==='admin'){if(!editor)swapAdmin();return;}
  if(page==='close'){editor=null;openSection();return;}
  if(!['home','prep','orders','waste','clean','tomorrow','recap'].includes(page))return;
  if(['close','recap'].includes(s.page))s.guideSection=s.section;
  editor=null;prepPicker=null;s.page=page;s.parked=false;s.autoEntry=false;remember();draw();deliver();
}
function tickPrep(i,by) {
  const row=serviceData[s.section][i];if(!row)return;
  row.done=!row.done;row.by=row.done?by:'';
  writeFixture('venue','prep',serviceData);prepPicker=null;stationSaved();
}
function routeGuide(name,val) {
  if(s.foreground && (s.trip || name==='section' || name==='back-service'))return;
  switch(name){
    case 'back-service':backToService();return;
    case 'section':if(sections.includes(val)){s.section=val;s.guideSection=val;}break;
    case 'step':if(!/^[0-4]$/.test(val))return;s.page='close';s.step=Number(val);break;
    case 'next':if(s.step<4)s.step++;else s.page='recap';break;
    case 'prev':if(s.step>0)s.step--;else{backToService();return;}break;
    case 'summary':s.page='recap';break;
    case 'book':s.cleanTab=Number(val)===1?1:0;(s.foreground?stationTrip:setPage)(['clean','clean','waste','tomorrow','orders'][Number(val)]);return;
    default:return;
  }
  s.autoEntry=false;remember();draw();focusWork();
}
function registerKitchenActivity(event) {
  if(!editor && s.parked && s.page==='home' && event.target.closest('.nt-kitchen')){
    s.parked=false;remember();
  }
}
frame.addEventListener('pointerdown',registerKitchenActivity);
frame.addEventListener('focusin',registerKitchenActivity);
frame.addEventListener('click',event=>{
  const stationControl=event.target.closest('[data-station]');
  if(stationControl){stationAction(stationControl.dataset.station,stationControl);return;}
  if(s.locked){
    if(event.target.closest('[data-night="day-lock"]'))lockStation('day');
    return;
  }
  if(s.newDay){
    if(event.target.closest('[data-night="new-service"]')){
      s.newDay=s.seen=s.started=s.deferred=s.released=false;
      s.page=scenario==='shared-home'?'home':'prep';
      minute=(dinnerEnd(endMinute)??sampleEnd)-1; remember();draw();
    }
    return;
  }
  const square=event.target.closest('.nw-jobline .nw-stamp');
  if(square){
    const action=square.closest('.nw-jobline').querySelector('[data-act="nw-done"],[data-act="nw-detail"]');
    if(action)action.click();
    return;
  }
  const btn=event.target.closest('[data-night],[data-act]');
  if(!btn||btn.disabled)return;
  if(btn.dataset.act){
    if(!workAction(btn.dataset.act,btn.dataset.val||'',btn))routeGuide(btn.dataset.act,btn.dataset.val||'');
    if(s.takeoverPending)deliver();
    return;
  }
  const n=Number(btn.dataset.idx);
  switch(btn.dataset.night){
    case 'play':play();break;
    case 'idle-lock':case 'day-lock':lockStation(btn.dataset.night==='day-lock'?'day':'idle');break;
    case 'trip-idle':if(s.trip&&!stationHasEntry()){returnToStation();remember();draw();focusWork();}break;
    case 'admin':swapAdmin();break;
    case 'page':setPage(btn.dataset.target);break;
    case 'start':if(s.device==='shared'){startStation(false);}else openSection();break;
    case 'back':backToService();break;
    case 'defer':s.seen=true;s.deferred=true;remember();updateCue();notify('Still serving. Night close is available when you are ready.');break;
    case 'tomorrow':setPage('tomorrow');break;
    case 'clean-tab':s.cleanTab=n;draw();break;
    case 'prep-add':s.entryOpen=true;remember();draw();frame.querySelector('[data-night-draft]')?.focus();break;
    case 'prep-cancel':s.entryOpen=false;remember();draw();deliver();break;
    case 'prep-save':{
      const text=s.draft.trim();if(!text){frame.querySelector('[data-night-draft]')?.focus();break;}
      serviceData[s.section].push({text,done:false});writeFixture('venue','prep',serviceData);
      s.entryOpen=false;s.draft='';stationSaved();notify(text+' added to Prep.');break;
    }
    case 'prep-tick':if(!serviceData[s.section][n])break;if(s.device==='shared'){prepPicker=n;draw();}else tickPrep(n,s.currentUser);break;
    case 'worker':if(prepPicker!==null)tickPrep(prepPicker,btn.dataset.worker);break;
    case 'cancel-worker':prepPicker=null;draw();deliver();break;
    case 'set-scheduled':case 'set-manual':
      if(editor){editor.manualOn=btn.dataset.night==='set-manual';editor.adminDirty=editorDirty();editor.adminFeedback='';draw();}break;
    case 'save-time':saveTime();break;
    case 'cancel-time':if(editor){resetEditor();draw();}break;
  }
});
frame.addEventListener('input',event=>{
  if(s.locked || s.newDay)return;
  const target=event.target;
  if(target.matches('[data-night-time]')&&editor){editor.timeInput=target.value;editor.adminDirty=editorDirty();editor.adminFeedback='';syncEditor();return;}
  if(target.matches('[data-night-draft]')){
    s.draft=target.value;remember();
    const save=frame.querySelector('[data-night="prep-save"]');if(save)save.disabled=!s.draft.trim();return;
  }
  workInput(target);
});
frame.addEventListener('change',event=>{
  if(!event.target.matches('[data-night-scenario]'))return;
  const choice=event.target.value;if(!deviceViews.some(([name])=>name===choice))return;
  remember();saveDrafts();stopClock();editor=null;scenario=choice;viewDevice(choice);
  if(!checkStationTime()){remember();draw();deliver();}
});
window.addEventListener('storage',event=>{
  if(event.key===fixtureKey+'end'){
    endMinute=readFixture('venue','end',endMinute);stopClock();updateClock();
    if(!editor){deliver();updateCue();}else if(!editor.adminDirty){resetEditor();draw();}
  }
  if(event.key===fixtureKey+'books'){
    ledger=readFixture('venue','books',ledger);
    if(!s.locked&&!editor&&!stationHasEntry()&&!frame.querySelector('input:focus,textarea:focus,select:focus')){draw();deliver();}
  }
});
for(const name of ['pointerdown','pointermove','keydown','wheel','input','click']){
  frame.addEventListener(name,stationTouch,{capture:true});
}
window.addEventListener('focus',()=>{ if(!checkStationTime())deliver(); });
(document.ownerDocument || document).addEventListener('visibilitychange',()=>{ if(!checkStationTime())deliver(); });
viewDevice(scenario,true);if(!checkStationTime()){draw();deliver();}
