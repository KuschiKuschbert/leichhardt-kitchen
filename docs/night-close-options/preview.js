'use strict';

const studyKey='lk.night.study.v1.';
const app=document.getElementById('app');
let s, ledger;
let drafts={}, settingsOpen=false, confirmingReset=false;
let memorySessions={},memoryLedgers={},memoryDrafts={};
let lastMessage='';
let returnScroll=0;
function currentVariant() {const k=location.hash.slice(1).split('/')[0];return Object.hasOwn(designs,k)?k:null;}
function sessionKey() {return s.variant+'.'+s.device;}
function saveSession() {if(!s)return; const key=sessionKey(); memorySessions[key]={...s};storePut(sessionStorage,studyKey+'session.'+key,s);}
function saveDrafts() {if(!s)return; const key=sessionKey();memoryDrafts[key]=drafts;storePut(sessionStorage,studyKey+'draft.'+key,drafts);}
function saveLedger() {memoryLedgers[s.variant]=ledger;storePut(localStorage,studyKey+'ledger.'+s.variant,ledger);}
function activate(variant,device) {
  const key=variant+'.'+device;
  const mine=device==='personal'?'Pans':'Grill';
  const base={variant,device,currentUser:device==='shared'?'Cook 1':'Cook 2',mine,station:'Grill',section:mine,workSection:mine,
    phase:'close',online:true,started:false,deferred:false,view:'home',book:0,step:variant==='D'?2:0,board:['B','D'].includes(variant),returnBook:null};
  s={...base,...storeRead(sessionStorage,studyKey+'session.'+key,memorySessions[key]||{}),variant,device};
  s.phase=storeRead(localStorage,studyKey+'phase.'+variant,s.phase);
  ledger=storeRead(localStorage,studyKey+'ledger.'+variant,memoryLedgers[variant]||initialLedger());
  drafts=storeRead(sessionStorage,studyKey+'draft.'+key,memoryDrafts[key]||{});
  lastMessage='';returnScroll=0;
}
function checkCount(section) {return steps.filter((_,k)=>statusFor(k,section).done).length;}
function progressDots(section) {return `<span class="prog-dots" aria-label="${checkCount(section)} of 5 checked">${steps.map((_,i)=>`<i class="${statusFor(i,section).done?'on':''}"></i>`).join('')}</span>`;}
function notify(message) {
  lastMessage=message;
  const box=document.getElementById('feedback');if(box)box.textContent=message;
  const live=document.getElementById('announcer');live.textContent=message;
}
function commit(change,successMessage,fresh=()=>true) {
  if(!s.online){notify('Not sent. Your work is here. Reconnect and retry.');return false;}
  // Re-read the confirmed fixture before applying an edit from this tab.
  ledger=storeRead(localStorage,studyKey+'ledger.'+s.variant,ledger);
  if(!fresh()) return false;
  change();saveLedger();saveDrafts();draw();notify(successMessage);return true;
}
function routeState() {
  return {variant:s.variant, device:s.device, view:s.view, step:s.step, section:s.section, book:s.book, board:s.board, returnBook:s.returnBook,returnSection:s.returnSection,guideSection:s.guideSection};
}
function keepRoute(replace=false) {
  const next=routeState();
  if(replace) history.replaceState(next,'');
  else if(JSON.stringify(history.state)!==JSON.stringify(next)) history.pushState(next,'');
}
function move(view,options={}) {
  const pathChanged=s.view!==view||options.force;
  if(pathChanged) s.holdBookCue=false;
  Object.assign(s,options.state||{});s.view=view;s.workSection=s.section;
  if(view==='guide')s.guideSection=s.section;lastMessage='';
  saveSession();keepRoute();draw();
  if(pathChanged){window.scrollTo(0,options.scroll||0);const target=(view==='guide'&&app.querySelector('.nc-writing h1, .nc-ticket h1, .nc-trail h1, .nc-assigned h1, .nc-stock-page h1'))||app.querySelector('[data-view-focus]');if(target){target.tabIndex=-1;target.focus({preventScroll:true});}}
}
function linkButton(action,label,value='',kind='',glyph='') {
  return `<button type="button" class="btn ${kind}" data-act="${action}" data-val="${esc(value)}">${glyph?icon(glyph,18):''}${esc(label)}</button>`;
}
function optionTags(values,current) {return values.map(([v,label])=>`<option value="${esc(v)}" ${String(current)===String(v)?'selected':''}>${esc(label)}</option>`).join('');}
function studyBar() {
  return `<div class="study-bar"><div class="shell-width"><button type="button" data-act="designs">${icon('back',17)} Designs</button>
    <select data-setting="variant" aria-label="Compare designs">${optionTags(Object.entries(designs).map(([k,v])=>[k,k+' · '+v.name]),s.variant)}</select>
    <button type="button" class="study-settings" data-act="settings" aria-expanded="${settingsOpen}">${icon('settings',16)} Demo</button></div></div>`+
    (settingsOpen?`<div class="study-controls"><div class="shell-width">
      <label>Try a device<select data-setting="device">${optionTags([['shared','Shared Grill screen'],['personal','Personal phone · Pans']],s.device)}</select></label>
      <label>Service stage<select data-setting="phase">${optionTags([['dinner','Dinner in service'],['close','After dinner']],s.phase)}</select></label>
      <label>Connection<select data-setting="online">${optionTags([['on','Connected'],['off','Offline']],s.online?'on':'off')}</select></label>
      ${linkButton('reset',confirmingReset?'Confirm reset for this design':'Reset this design','','')}
      ${confirmingReset?linkButton('cancel-reset','Cancel','','quiet'):''}
      <p>Each design has its own sample shift. The two devices share saved entries and keep their own drafts. Times are illustrative.</p></div></div>`:'');
}
function stageLabel() {
  if(s.phase==='dinner')return 'Dinner service';
  if(s.deferred)return 'After dinner';
  return s.started?'Night close in progress':'Night close available';
}
function header() {
  return `<header class="kb-header"><div class="shell-width"><button type="button" class="kb-brand" data-act="home" aria-label="Kitchen Book home"><span class="kb-mark">${icon('plate',25)}</span><span><small>Leichhardt Hotel</small>Kitchen Book</span></button>
    <span class="kb-device">${icon(s.device==='shared'?'monitor':'phone',19)} <span>${s.device==='shared'?'Grill screen':'Personal phone · Pans'}<small id="service-state">${stageLabel()}</small></span></span></div></header>`;
}
function closeArt() {
  return `<div class="invite-art" aria-hidden="true"><svg viewBox="0 0 250 165" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="1.8"><path d="M23 119h203M36 126h177M56 135h137M72 143h102"/><path d="M50 115a74 74 0 0 1 148 0M46 115h156M116 39v-4q8-6 16 0v4M58 84q10-24 35-32M64 84q8-17 20-24"/><path d="M171 24a18 18 0 0 0 24 23 21 21 0 0 1-24-23ZM214 61v10m-5-5h10M71 26v8m-4-4h8"/></g></svg></div>`;
}
function invitation() {
  if(s.phase==='dinner'||s.deferred) {
    const label=s.started?'Resume night close':'Open night close';
    return `<div class="manual-home"><div class="quiet-copy">${s.phase==='dinner'?'Dinner service':'Night close'}<small>${s.phase==='dinner'?'Open the close when your section is ready.':'Reminder tucked away on this device.'}</small></div>${linkButton('start',label,'','', 'moon')}</div>`;
  }
  const count=checkCount(s.section),finished=count===5;
  const title=finished?`${s.section} checked`:s.started?'Back to night close':'Time to close down?';
  const description=finished?'You can still add a missed item or reopen a check.':s.started?`${s.section} · ${count} of 5 steps checked. Pick up where you left off.`:'When the last docket is out, work through your section and leave tomorrow’s lists ready.';
  return `<section class="invite"><div class="invite-content"><div class="eyebrow">After dinner · ${esc(s.section)}</div><h2>${esc(title)}</h2><p>${esc(description)}</p><div class="row wrap">
   ${linkButton('start',finished?'Review section':s.started?'Resume night close':'Start night close','','primary','moon')}
   ${linkButton('defer',s.started?'Hide reminder':'Still serving','','quiet')}</div></div>${closeArt()}</section>`;
}
function homeHTML() {
  return `<div class="home-line"><div><div class="eyebrow">Sunday 29 November</div><h1>Kitchen home</h1></div><span class="session-date">${s.phase==='close'?'After dinner':'Dinner service'}</span></div>
    ${invitation()}<h2 class="home-books-title">Kitchen books</h2><div class="home-books">${[0,2,3,4].map(k=>`<button type="button" class="home-book" data-act="book" data-val="${k}">${icon(stepIcons[k],23)} ${books[k]} ${icon('arrow',17)}</button>`).join('')}</div>`;
}
function bookHTML() {
  const k=s.book;
  return `<div class="bk-line"><div><div class="eyebrow">Kitchen books</div><h1>${books[k]}</h1></div>${linkButton('home','Kitchen home','','','home')}</div>
    ${(s.phase==='close'&&!s.deferred&&!s.holdBookCue)||s.started?`<div class="book-cue"><div class="quiet-copy">${s.started?'Night close in progress':'Closing soon'}<small>${s.section} · ${checkCount(s.section)} of 5 checked</small></div><div class="row wrap">${linkButton('resume',s.started?'Resume close':'Start night close','','','moon')}${!s.started?linkButton('defer','Still serving','','quiet'):''}</div></div>`:''}
    <div class="bk-tools"><div class="row">${k<2?[0,1].map(i=>linkButton('book',steps[i],i,k===i?'primary':'')).join(''):''}</div>
    <label class="context-choice">Working section<select data-setting="work-section">${optionTags(sections.map(v=>[v,v]),s.section)}</select></label></div>
    <div class="bk-frame"><div class="bk-head"><span class="eyebrow">${esc(s.section)} · ${k===3?'For Mon 30 Nov':k===4?'Next order cycle':'Sun 29 Nov'}</span></div>${workPanel(k,s.section)}</div>`;
}
function summaryHTML() {
  const count=checkCount(s.section);
  return `<div class="sum-line"><div><div class="eyebrow">Night close · Sun 29 Nov</div><h1>${esc(s.section)} handover</h1></div>${linkButton('back-service','Back to service','','','back')}</div>
    <div class="sum-card"><header><div><h2>${count===5?'Section checked':count+' of 5 checked'}</h2><p>${count===5?'Reopen any step to add something you missed.':'Open a step to finish it or leave it for the next cook.'}</p></div>${progressDots(s.section)}</header>
    ${steps.map((step,k)=>{const st=statusFor(k,s.section),rows=savedRows(k,s.section);return `<div class="sum-item">${icon(stepIcons[k],22)}<div><h3>${esc(step)}</h3><p class="sum-state">${esc(st.label)}</p>${rows.length?`<p>${rows.map(esc).join('<br>')}</p>`:''}</div>${linkButton('step','Open',k)}</div>`;}).join('')}</div>
    <div class="sum-actions">${linkButton(count===5?'back-service':'outstanding',count===5?'Return to the book':'Continue first open step','','primary','arrow')}${linkButton('home','Kitchen home','','quiet','home')}</div>`;
}
function draw() {
  if(!s){app.innerHTML=galleryHTML();document.title='Night close · Design review';return;}
  const content=s.view==='guide'?guideHTML():s.view==='book'?bookHTML():s.view==='summary'?summaryHTML():homeHTML();
  app.innerHTML=studyBar()+header()+(s.online?'':'<div class="net-note"><div class="shell-width">Offline · Showing this device’s last saved view. Reconnect to record a change.</div></div>')+
    `<div class="shell-width preview-space" data-view-focus tabindex="-1">${content}<div id="feedback" class="feedback">${esc(lastMessage)}</div></div>
     <footer class="study-foot"><div class="shell-width">Interactive preview · Fictional dinner service · ${esc(designs[s.variant].name)}</div></footer>`;
  document.title=designs[s.variant].name+' · Night close';
}
function openVariant() {
  const variant=currentVariant();settingsOpen=false;confirmingReset=false;
  if(s){saveSession();saveDrafts();}
  if(variant){const dev=storeRead(sessionStorage,studyKey+'device','shared');activate(variant,dev);if(!history.state?.view){s.view='home';}keepRoute(true);}else{s=null;}
  draw();window.scrollTo(0,0);
}
function guideStart() {
  if(s.view==='book'||s.view==='home'){
    returnScroll=window.scrollY;
    s.returnBook=s.view==='book'?s.book:null;s.returnSection=s.section;
    if(s.started && sections.includes(s.guideSection))s.section=s.guideSection;
  }
  if(!s.started){
    s.board=['B','D'].includes(s.variant);s.step=s.variant==='D'?2:0;
    if(s.variant==='M'){const first=steps.findIndex((_,k)=>!statusFor(k,s.section).done);s.step=first===-1?0:first;}
  }
  s.started=true;s.deferred=false;
  move(checkCount(s.section)===5?'summary':'guide');
}
function goStep(k) {if(!Number.isInteger(k)||k<0||k>4)return;s.step=k;s.board=false;s.started=true;move('guide',{force:true});}
function restoreService() {
  const dest=s.returnBook===null||s.returnBook===undefined?'home':'book';
  if(dest==='book'){s.book=s.returnBook;if(sections.includes(s.returnSection))s.section=s.returnSection;}
  move(dest,{force:true,scroll:returnScroll});
}
function rootAction(name,val) {
  const order=s.variant==='D'?[2,3,4,0,1]:[0,1,2,3,4];
  switch(name){
    case 'designs':location.hash='';break;
    case 'settings':settingsOpen=!settingsOpen;confirmingReset=false;draw();break;
    case 'cancel-reset':confirmingReset=false;draw();break;
    case 'reset': {
      if(!confirmingReset){confirmingReset=true;draw();return;}
      const v=s.variant,device=s.device;
      for(const mode of ['shared','personal']){
        const key=v+'.'+mode;delete memorySessions[key];delete memoryDrafts[key];
        try{sessionStorage.removeItem(studyKey+'session.'+key);sessionStorage.removeItem(studyKey+'draft.'+key);}catch{}
      }
      ledger=initialLedger();saveLedger();storePut(localStorage,studyKey+'phase.'+v,'close');activate(v,device);confirmingReset=false;settingsOpen=false;draw();break;
    }
    case 'home':move('home');break;
    case 'back-service':restoreService();break;
    case 'defer':s.deferred=true;move(s.view);notify('Reminder hidden on this device for this service. Night close is available on Kitchen home.');break;
    case 'start':case 'resume':guideStart();break;
    case 'summary':move('summary');break;
    case 'outstanding':{const k=steps.findIndex((_,i)=>!statusFor(i,s.section).done);if(k<0)move('summary');else goStep(k);break;}
    case 'board':s.board=true;move('guide',{force:true});break;
    case 'step':goStep(Number(val));break;
    case 'section':if(sections.includes(val)){s.section=val;move('guide');}break;
    case 'book':if(/^[0-4]$/.test(val)){s.book=Number(val);move('book',{force:true});}break;
    case 'prev':case 'next':{
      const i=order.indexOf(s.step)+(name==='next'?1:-1);
      if(i>=order.length)move('summary');else if(i<0){if(['B','D'].includes(s.variant)){s.board=true;move('guide',{force:true});}else restoreService();}
      else goStep(order[i]);break;
    }
  }
}
app.addEventListener('click',e=>{
  const btn=e.target.closest('[data-act]');if(!btn||!s||btn.disabled)return;
  const name=btn.dataset.act,val=btn.dataset.val??'';
  if(workAction(name,val,btn))return;
  if(layoutAction(name,val,btn))return;
  rootAction(name,val);
});
app.addEventListener('input',e=>{if(s){workInput(e.target);if(typeof layoutInput==='function')layoutInput(e.target);}});
app.addEventListener('change',e=>{
  if(!s)return;const el=e.target;const val=el.value;
  if(!el.dataset.setting)return;
  switch(el.dataset.setting){
    case 'variant':location.hash=val;return;
    case 'device':{
      const v=s.variant;saveSession();saveDrafts();storePut(sessionStorage,studyKey+'device',val);activate(v,val);break;
    }
    case 'work-section':if(sections.includes(val))s.section=s.workSection=val;break;
    case 'online':s.online=val==='on';if(s.online)ledger=storeRead(localStorage,studyKey+'ledger.'+s.variant,ledger);lastMessage='';break;
    case 'phase':
      s.phase=val;s.deferred=false;storePut(localStorage,studyKey+'phase.'+s.variant,val);
      // Offer the invitation on the next visit to a book. A late docket keeps its place.
      s.holdBookCue=s.view==='book'&&!s.started;
      break;
  }
  saveSession();keepRoute(true);draw();
});
window.addEventListener('popstate',event=>{
  const state=event.state;
  if(!s||!state||currentVariant()!==s.variant||state.variant!==s.variant)return;
  if(state.device!==s.device){keepRoute(true);return;}
  Object.assign(s,state,{workSection:state.section});lastMessage='';saveSession();draw();window.scrollTo(0,0);
});
window.addEventListener('hashchange',openVariant);
window.addEventListener('storage',event=>{
  if(s&&event.key===studyKey+'phase.'+s.variant){
    s.phase=storeRead(localStorage,event.key,s.phase);
    s.holdBookCue=s.view==='book'&&!s.started;
    saveSession();
    // The small existing status line can change without moving any active field or job.
    const status=document.getElementById('service-state');
    if(status)status.textContent=stageLabel();
    if(s.view==='home')draw();
    return;
  }
  if(s&&s.online&&event.key===studyKey+'ledger.'+s.variant&&event.newValue){
    ledger=storeRead(localStorage,event.key,ledger);
    // Delay replacing a field while the cook is typing. Draft input stays on this device.
    if(!app.querySelector('input:focus,textarea:focus,select:focus'))draw();
  }
});
openVariant();
