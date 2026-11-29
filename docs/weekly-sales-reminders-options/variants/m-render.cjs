// Run with the repository's tests dependencies installed: node docs/weekly-sales-reminders-options/variants/m-render.cjs
// Set CHROME to an installed Chromium executable. Optionally pass role and width, e.g. head 390.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const repo = path.resolve(__dirname, '../../..');
const commonGit = cp.execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {cwd: repo, encoding: 'utf8'}).trim();
process.env.NODE_PATH = [path.join(repo, 'tests/node_modules'), path.join(path.dirname(commonGit), 'tests/node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
require('node:module').Module._initPaths();
if (!process.env.CHROME && fs.existsSync('/usr/bin/chromium')) process.env.CHROME = '/usr/bin/chromium';
const clock = Date.parse('2026-11-29T04:00:00Z');
const actualNow = Date.now;
Date.now = () => clock;
const L = require(path.join(repo, 'tests/lib'));
const F = require(path.join(repo, 'tests/supplier-fixtures'));
Date.now = actualNow;
const install = require('./m-fold.cjs');
const css = ['c-fold.css','m-fold.css'].map(name=>fs.readFileSync(path.join(__dirname,name),'utf8')).join('\n');
const heights = {390:844,768:1024,1280:800,1920:1080};
function fixture() {
  const doc = F.fixture();
  const config = doc[F.key(['config','main'])];
  config.kitShifts = [{id:'lunch',name:'Lunch',from:600,to:900}, {id:'dinner',name:'Dinner',from:1020,to:1320}];
  config.kitSecs = [{id:'grill',name:'Grill'},{id:'pans',name:'Pans'},{id:'larder',name:'Larder'}];
  const supplier = doc[F.key(['suppliers','northside'])];
  supplier.items = supplier.items.filter(i=>!['t-long','t-safe'].includes(i.id));
  doc[F.key(['suppliersales','weekly'])] = {v:1, at:clock-7*86400000, by:'bo', links:[],
    report:{start:'2026-11-15',end:'2026-11-21',rows:[{name:'Test lunch special',qty:24}]}};
  return doc;
}
async function click(p, selector) {
  await p.locator(selector).filter({visible:true}).first().click();
  await L.settle(p, 220);
}
async function capture(p, role, width, screen) {
  await p.evaluate(()=>document.fonts.ready);
  await L.settle(p, 100);
  const name = 'm-' + role + '-' + screen + '-' + width + '.webp';
  const png = await p.screenshot({animations:'disabled'});
  cp.execFileSync('python', ['-c', 'from PIL import Image; import sys,io; Image.open(io.BytesIO(sys.stdin.buffer.read())).save(sys.argv[1],"WEBP",quality=90,method=4)', path.join(__dirname,name)], {input:png});
  console.log('Captured', name);
  return name;
}
async function measure(p) {
  return p.evaluate(() => {
    window.scrollTo({top:0,behavior:'instant'});
    const nav = document.querySelector('.tabbar')?.getBoundingClientRect();
    const edge = nav?.height && nav.top > 0 ? Math.min(innerHeight,nav.top) : innerHeight;
    const box = el => {
      const r = el.getBoundingClientRect();
      return {x: Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height), bottom:Math.round(r.bottom)};
    };
    const rows = [...document.querySelectorAll('.a-pane .c-tool, .a-pane [data-p="k-open"], .a-pane [data-p="k-row"]')].map(el => ({label:el.innerText.split('\n')[0],...box(el)}));
    const rooms = [...document.querySelectorAll('.a-group')].filter(el=>el.offsetHeight).map(el => ({label:el.textContent.trim(),...box(el)}));
    return {viewport:[innerWidth,innerHeight], scrollY,usableBottom: Math.round(edge), horizontalOverflow:document.documentElement.scrollWidth-innerWidth,rooms, firstTool:rows[0]?.y,
      fullyVisibleTools:rows.filter(row=>row.y>=0 && row.bottom<=edge).map(r=>r.label), rows, control:document.querySelector('.m-toggle') ? box(document.querySelector('.m-toggle')) : null};
  });
}
async function headingContext(p) {
  await p.evaluate(()=>{
    const strip = document.querySelector('.a-nav');
    const sticky = strip && getComputedStyle(strip).position === 'sticky' ? strip.getBoundingClientRect().bottom : 0;
    const top = document.querySelector('.m-heading').getBoundingClientRect().top;
    if (innerWidth < 1000) {
      window.scrollBy({top:top - Math.max(sticky,127) - 30,behavior:'instant'});
      if(document.querySelector('.k-home')) {
        const heading=document.querySelector('.m-heading').getBoundingClientRect();
        window.scrollBy({top:heading.top - strip.getBoundingClientRect().bottom - 26,behavior:'instant'});
      }
    }
    else window.scrollTo({top:0,behavior:'instant'});
  });
}
async function contrast(p) {
  return p.evaluate(()=>{
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    function rgb(color) {
      ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
      return Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3);
    }
    const lum = a => a.map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0);
    const result={};
    for (const selector of ['.m-toggle','.cu-row strong','.cu-row small','.cu-state','.cu-subhead small','.cu-help summary']) {
      const el=document.querySelector(selector);
      if (!el) continue;
      let b=el;
      while (b && getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)') b=b.parentElement;
      const fg=rgb(getComputedStyle(el).color), bg=rgb(getComputedStyle(b).backgroundColor);
      const a=lum(fg), z=lum(bg);
      result[selector]={fg,bg,ratio:+((Math.max(a,z)+.05)/(Math.min(a,z)+.05)).toFixed(2)};
    }
    return result;
  });
}
async function run(browser,base,role,width) {
  const admin=role==='admin', sous=role==='sous', kind=admin?'a':'c';
  const room = id=>'[data-p="'+kind+'-group"][data-g="'+id+'"]';
  const tab = id=>'[data-p="a-tab"][data-t="'+id+'"]';
  const p=await L.open(browser,admin?'#/admin':'#/chef',{who:sous?'sam':'bo',width,height:heights[width],touch:width<1000,admin,clock,base,adminPage:'',dashIntro:true,extra:fixture(),wait:850});
  const result = {role,width,screens:{},checks:{}}, c=result.checks;
  const shot=async name=>result.screens[name]=await capture(p,role,width,name);
  const el=sel=>p.locator(sel);
  async function today(){
    await click(p,room('today'));
    if (admin && (await el('#rtitle').textContent())!=='Inbox') await click(p,tab('inbox'));
  }
  try {
    await click(p,room('kitchen'));
    if (admin && !await el('.k-home').count()) await click(p,tab('kitchen-home'));
    await el('.c-tool,.k-home').first().waitFor();
    result.baseline=await measure(p);
    await p.addStyleTag({content:css});
    await p.evaluate(install,role);
    await el('.m-toggle').waitFor();
    result.closed=await measure(p);
    if (width===390) await shot('closed');
    await el('.m-toggle').focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab');
    c.keyboard=await el('.m-toggle').evaluate(e=>({visible:e.matches(':focus-visible'),outline:getComputedStyle(e).outline,width:e.offsetWidth,height:e.offsetHeight}));
    await p.keyboard.press('Enter');
    await el('#m-jobs').waitFor();
    c.keyboard.expanded=await el('.m-toggle').getAttribute('aria-expanded');
    await el('.m-toggle').blur();
    await headingContext(p);
    await shot('open');
    result.colours=await contrast(p);
    result.open=await measure(p);
    if (width!==390) return result;
    await click(p,'.cu-subhead');
    c.sizes=await p.evaluate(()=>Array.from(document.querySelectorAll('.cu-fields input,.cu-fields select,.cu-help summary,.cu-check')).map(e=>[e.name||e.textContent,Math.round(e.getBoundingClientRect().height)]));
    await el('.cu-reminder').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    if (role==='head') await shot('reminder');
    await el('.cu-form [name="enabled"]').uncheck();
    await click(p,'.cu-form [type="submit"]');
    await today();
    c.disabledCue=await el('.cu-cue').count();
    if (admin) {
      await click(p,room('kitchen')); await click(p,tab('suppliers'));
      c.findFrom=await el('.a-tab[aria-pressed="true"]').getAttribute('data-t');
    }
    await click(p,'.a-find:visible');
    const field=el('#fd-q');
    c.aliases={};
    for(const word of ['report','sales','humanforce','JSON','sales reminder','upload']){
      await field.fill(word);
      await L.settle(p,40);
      c.aliases[word]=await el('[data-m-find] strong').allTextContents();
    }
    if (role==='head') await shot('find');
    await field.press('Enter');
    await el('#m-jobs').waitFor();
    c.findFold=await p.evaluate(()=>({hash:location.hash,tab:document.querySelector('.a-tab[aria-pressed="true"]')?.dataset.t,focus:document.activeElement.id,expanded:document.querySelector('.m-toggle').getAttribute('aria-expanded')}));
    if (c.findFold.expanded !== 'true' || (admin&&c.findFold.tab!=='kitchen-home')) throw Error('Find did not reopen Kitchen Overview');
    if (!await el('.cu-reminder').evaluate(e=>e.open)) await click(p,'.cu-subhead');
    await el('.cu-form [name="enabled"]').check();
    await L.pick(p,'.cu-form [name=day]','Monday');
    await click(p,'.cu-form [type="submit"]');
    await today(); c.futureCue=await el('.cu-cue').count();
    await click(p,'.a-find:visible'); await field.fill('sales reminder'); await field.press('Enter');
    await el('.cu-form').waitFor();
    await L.pick(p,'.cu-form [name=day]','Sunday');
    await click(p,'.cu-form [type="submit"]');
    await today(); await el('.cu-cue').waitFor();
    for(const status of ['unknown','received','due']){
      await p.evaluate(s=>window.mPreview.setPeriod(s),status);
      c[status+'Cue']=await el('.cu-cue').count();
    }
    await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    if (!sous) await shot('due');
    await click(p,'.cu-cue');
    const dest=sous?'#m-handoff':'[data-su="sales-import"]';
    await el(dest).waitFor(); await L.settle(p,250);
    c.directDue=await p.evaluate(s=>({focus:document.activeElement.matches(s),hash:location.hash,text:document.querySelector(s).innerText}),dest);
    if(!c.directDue.focus) throw Error('Due destination lost focus: '+JSON.stringify(c.directDue));
    if (sous) {
      await shot('handoff');
      c.noImport=await el('[data-su="sales-import"],[data-su="sales-save"]').count()===0;
      await click(p,'[data-su="sales-links"]');
      c.lastReport=await el('#su-sales-links p').first().innerText();
    } else {
      const [chooser]=await Promise.all([p.waitForEvent('filechooser'),el(dest).click()]);
      c.salesChooser=await chooser.element().getAttribute('accept');
    }
    await p.goBack(); await el('.cu-cue').waitFor();
    await L.settle(p,300);
    c.backFromDue=await p.evaluate(()=>({hash:location.hash,focus:document.activeElement.matches('.cu-cue')}));
    await click(p,room('kitchen'));
    if (admin&&!await el('.m-toggle').count()) await click(p,tab('kitchen-home'));
    if ((await el('.m-toggle').getAttribute('aria-expanded'))==='false') await click(p,'.m-toggle');
    if (!sous) {
      await click(p,'#m-jobs [data-cu="catalogue"]');await el('[data-su="import"]').waitFor();
      const [chooser]=await Promise.all([p.waitForEvent('filechooser'),el('[data-su="import"]').click()]);
      c.catalogueChooser=await chooser.element().getAttribute('accept');
      await p.goBack();await el('#m-jobs').waitFor();await L.settle(p,300);
      c.backFromJob=await p.evaluate(()=>({hash:location.hash,row:document.activeElement.dataset.cu,open:!document.querySelector('#m-jobs').hidden}));
    }
    if (admin) {
      await click(p,'#m-jobs [data-cu="roster"]');await el('[data-p="tm-roster-choose"]').waitFor();
      const [chooser]=await Promise.all([p.waitForEvent('filechooser'),el('[data-p="tm-roster-choose"]').click()]);
      c.rosterChooser=await chooser.element().getAttribute('accept');
    }
    c.pageErrors=p.errors;
    return result;
  } finally { await p.context().close(); }
}
(async()=>{
  const server=require(path.join(repo,'tests/serve')).make({});
  await new Promise((ok,bad)=>{server.once('error',bad);server.listen(0,'127.0.0.1',ok);});
  const browser=await L.start();
  const base='http://127.0.0.1:'+server.address().port+'/';
  const pairs=process.argv[2]?[[process.argv[2],Number(process.argv[3])]]:[['head',390],['sous',390],['admin',390],['head',768],['head',1280],['head',1920]];
  try {
    const all=await Promise.allSettled(pairs.map(async ([role,width])=>{
      const r=await run(browser,base,role,width);
      console.log(role,width,'complete',r.closed.firstTool-r.baseline.firstTool);
      return r;
    }));
    for(const x of all) if(x.status==='rejected') { console.error(x.reason); process.exitCode=1; }
    const passed=all.filter(x=>x.status==='fulfilled').map(x=>x.value);
    fs.writeFileSync(path.join(__dirname,process.argv[2]?'m-measurements-'+process.argv[2]+'-'+process.argv[3]+'.json':'m-measurements.json'),JSON.stringify(passed,null,2)+'\n');
  } finally { await browser.close();await new Promise(r=>server.close(r)); }
})().catch(error=>{console.error(error);process.exitCode=1});
