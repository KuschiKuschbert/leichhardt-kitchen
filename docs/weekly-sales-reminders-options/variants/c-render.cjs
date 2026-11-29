// Run with the repository's tests dependencies installed: node docs/weekly-sales-reminders-options/variants/c-render.cjs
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
const install = require('./c-fold.cjs');
const css = fs.readFileSync(path.join(__dirname, 'c-fold.css'), 'utf8');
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
  const name = 'c-' + role + '-' + screen + '-' + width + '.webp';
  const png = await p.screenshot({animations:'disabled'});
  cp.execFileSync('python', ['-c', 'from PIL import Image; import sys,io; Image.open(io.BytesIO(sys.stdin.buffer.read())).save(sys.argv[1],"WEBP",quality=90,method=4)', path.join(__dirname,name)], {input:png});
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
      fullyVisibleTools:rows.filter(row=>row.y>=0 && row.bottom<=edge).map(r=>r.label), rows, control:document.querySelector('.cu-cover') ? box(document.querySelector('.cu-cover')) : null};
  });
}
async function contrast(p) {
  return p.evaluate(()=>{
    const cover = document.querySelector('.cu-cover');
    const pixel = color => {
      const ctx = document.createElement('canvas').getContext('2d', {colorSpace:'srgb',willReadFrequently:true});
      ctx.fillStyle = color;ctx.fillRect(0,0,1,1);
      return [...ctx.getImageData(0,0,1,1).data].slice(0,3);
    };
    const lum = rgb => rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
    const bg = pixel(getComputedStyle(cover).backgroundColor);
    return ['strong','small'].map(tag => {
      const el = cover.querySelector(tag);
      const fg = pixel(getComputedStyle(el).color);
      const a=lum(bg), b=lum(fg);
      let opacity = 1; for(let n=el;n;n=n.parentElement) opacity*=Number(getComputedStyle(n).opacity);
      return {label:el.innerText,foreground:fg,background:bg,ancestorOpacity:opacity,ratio:+((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)};
    });
  });
}
async function journey(browser,base,role,width) {
  const admin = role === 'admin', sous = role === 'sous', kind = admin ? 'a':'c';
  const room = '[data-p="'+kind+'-group"][data-g="kitchen"]';
  const p = await L.open(browser,admin?'#/admin':'#/chef',{who:sous?'sam':'bo',width,height:heights[width],touch:width<1000,admin,clock,base,adminPage:'',dashIntro:true,extra:fixture(),wait:850});
  const result = {role,width,screens:{},checks:{}};
  const shot = async name => result.screens[name] = await capture(p, role, width, name);
  try {
    await click(p, room);
    if (admin && !await p.locator('.k-home').count()) await click(p,'[data-p="a-tab"][data-t="kitchen-home"]');
    await p.locator('.c-tool,.k-home').first().waitFor();
    result.baseline = await measure(p);
    await p.addStyleTag({content:css});
    await p.evaluate(install,role);
    await p.locator('.cu-cover').waitFor();
    result.closed = await measure(p);
    result.coverContrast = await contrast(p);
    await shot('closed');
    await click(p,'.cu-cover');
    result.open = await measure(p);
    result.checks.routes = await p.locator('.cu-row').allTextContents();
    await shot('open');
    if (width === 390) {
      await p.locator('.cu-cover').evaluate(el=>{
        const strip=document.querySelector('.a-nav').getBoundingClientRect();
        window.scrollBy({top:el.getBoundingClientRect().top - strip.height - 15,behavior:'instant'});
      });
      await shot('open-context');
      if (admin) {
        await click(p,'.cu-help > summary');
        await p.locator('.cu-help').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await shot('other-files');
        await click(p,'.cu-help > summary');
      }
    }
    await click(p,'.cu-reminder > summary');
    if (!await p.locator('.cu-form').isVisible()) throw Error('Reminder did not open');
    await p.locator('.cu-subhead').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await shot('reminder');
    const form = p.locator('.cu-form');
    await L.pick(p,'.cu-form [name="day"]','Monday');
    await form.locator('[name="time"]').fill('10:30');
    await form.locator('[type=submit]').click();
    result.checks.personalEdit = await p.locator('.cu-subhead small').textContent();
    await form.locator('[name="enabled"]').uncheck();
    await form.locator('[type=submit]').click();
    result.checks.disabledSummary = await p.locator('.cu-subhead small').textContent();
    await click(p,'[data-p="'+kind+'-group"][data-g="today"]');
    if (admin && !await p.locator('#rtitle').getByText('Inbox').count()) await click(p,'[data-p="a-tab"][data-t="inbox"]');
    result.checks.noCueWhenDisabled = !await p.locator('.cu-cue').count();
    await click(p,'.a-find:visible');
    await p.locator('#fd-q').fill('sales reminder');
    if (role === 'head' && width === 390) await shot('find');
    await click(p,'[data-cu-find]');
    await p.locator('.cu-form').waitFor();
    result.checks.findOpensReminder = await p.locator('.cu-reminder').evaluate(el=>el.open && el.parentElement.closest('details').open);
    await form.locator('[name="enabled"]').check();
    await L.pick(p,'.cu-form [name="day"]','Sunday');
    await form.locator('[name="time"]').fill('09:00');
    await form.locator('[type=submit]').click();
    await click(p,'[data-p="'+kind+'-group"][data-g="today"]');
    await p.locator('.cu-cue').waitFor();
    await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await shot('due');
    for (const status of ['unknown','received']) {
      await p.evaluate(s=>window.cPreview.setPeriod(s),status);
      result.checks[status+'CueHidden'] = !await p.locator('.cu-cue').count();
    }
    await p.evaluate(()=>window.cPreview.setPeriod('due'));
    await click(p,'.cu-cue');
    result.checks.dueFocus = await p.evaluate(()=>document.activeElement?.dataset.cu);
    await click(p,'[data-cu="sales"]');
    if (sous) {
      // The read-only handoff opens the last approved report in its owning workspace.
      await p.locator('#su-sales-links').waitFor();
      result.checks.readOnly = !await p.locator('[data-su="sales-import"],[data-su="sales-save"]').count();
      result.checks.oldReport = await p.locator('#su-sales-links p').first().textContent();
      await p.locator('#su-sales-links').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await shot('sales');
    } else {
      await p.locator('[data-su="sales-import"]:enabled').waitFor();
      await shot('sales');
      const [chooser] = await Promise.all([p.waitForEvent('filechooser'),p.locator('[data-su="sales-import"]').click()]);
      result.checks.salesChooser = await chooser.element().getAttribute('accept');
    }
    await p.goBack();
    await p.locator('.cu-fold[open]').waitFor();
    result.checks.back = await p.locator('#rtitle').textContent();
    if (!sous) {
      await click(p,'[data-cu="catalogue"]');
      const [chooser] = await Promise.all([p.waitForEvent('filechooser'),p.locator('[data-su="import"]').click()]);
      result.checks.catalogueChooser = await chooser.element().getAttribute('accept');
      await p.goBack();
      await p.locator('.cu-fold[open]').waitFor();
    }
    if (admin) {
      await click(p,'[data-cu="roster"]');
      const [chooser] = await Promise.all([p.waitForEvent('filechooser'),p.locator('[data-p="tm-roster-choose"]').click()]);
      result.checks.rosterChooser = await chooser.element().getAttribute('accept');
    }
    result.checks.pageErrors = p.errors;
    for (const key of ['noCueWhenDisabled','findOpensReminder','unknownCueHidden','receivedCueHidden']) {
      if (result.checks[key] !== true) throw Error('Unmet check: '+key);
    }
    if (result.checks.dueFocus !== 'sales' || result.checks.back !== 'Kitchen' || (sous && !result.checks.readOnly)) throw Error('Unexpected route or access');
    if (result.checks.personalEdit !== 'Monday at 10:30 · Queensland time' || result.checks.disabledSummary !== 'Off') throw Error('Personal settings did not update');
    console.log(role, width, 'complete', result.closed.firstTool - result.baseline.firstTool);
    return result;
  } finally { await p.context().close(); }
}
(async()=>{
  const server = require(path.join(repo,'tests/serve')).make({});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const browser = await L.start();
  const data = [];
  const roleArg = process.argv[2], wArg = Number(process.argv[3]);
  const pairs = roleArg ? [[roleArg,wArg]] : [['head',390],['sous',390],['admin',390],['head',768],['head',1280],['head',1920]];
  try {
    for (const [role,width] of pairs) data.push(await journey(browser,'http://127.0.0.1:'+server.address().port+'/',role,width));
    const file = roleArg ? '/tmp/c-'+roleArg+'-'+wArg+'.json' : path.join(__dirname,'c-measurements.json');
    fs.writeFileSync(file, JSON.stringify(data,null,2)+'\n');
  } finally { await browser.close(); await new Promise(r=>server.close(r)); }
})().catch(error=>{console.error(error);process.exitCode=1});
