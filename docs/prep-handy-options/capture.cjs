// Capture the chosen layout against the local click-test kitchen. To recreate the original A/B/C/M comparison, use commit b26481cb.
// node docs/prep-handy-options/capture.cjs Chosen 1280
// node docs/prep-handy-options/capture.cjs Chosen 1280 --try   opens a disposable Chrome window
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { L, fixture, offers, item } = require('./shift.cjs');
const server = require('../../tests/serve');
const [design, widthText, mode] = process.argv.slice(2);
const width = Number(widthText), height = ({390:844,768:1024,1280:900,1920:1080})[width];
if (!['A','B','C','M','Base','Chosen'].includes(design) || !height) throw Error('Choose a design and 390, 768, 1280 or 1920 px.');
const narrow = width < 900, closing = !!process.env.CLOSING_SOON;
const out = process.env.COUNCIL_SHOTS || path.join(__dirname, 'shots');
const stem = path.join(out, design + '-' + width + (closing ? '-closing' : ''));
const fontSource = fs.readFileSync(path.join(__dirname,'../reminder-options/index.html'),'utf8');
const fonts = fontSource.match(/@font-face\{[^}]+\}/g).join('\n');

function saveWebp(file, png) {
  const tmp = file + '.tmp.png';
  fs.writeFileSync(tmp, png);
  try { execFileSync('cwebp',['-quiet','-lossless',tmp,'-o',file]); }
  finally { fs.unlinkSync(tmp); }
}
async function capture(page, name, locator, output) {
  const file = output || stem + '-' + name + '.webp';
  const png = await (locator || page).screenshot({animations:'disabled'});
  saveWebp(file, png);
}
async function layout(page) {
  return page.evaluate(() => {
    function completelyVisible(el) {
      if (!el || !el.getClientRects().length) return false;
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) return false;
      for (let parent = el.parentElement; parent; parent = parent.parentElement) {
        if (!/scroll|auto|hidden|clip/.test(getComputedStyle(parent).overflowY)) continue;
        const b = parent.getBoundingClientRect();
        if (r.top < b.top || r.bottom > b.bottom + 1) return false;
      }
      return [r.top+1,(r.top+r.bottom)/2,r.bottom-2].every(y => el.contains(document.elementFromPoint(r.x+r.width/2,y)));
    }
    const side = document.querySelector('.nb-side'), history = side.querySelector('.nb-history') || side.querySelector('.nb-done');
    const expiry = document.querySelector('.px-expiry>summary');
    const receipt = history.querySelector('li');
    const undo = receipt?.querySelector('[data-p="tick"]');
    return {
      jobs:[...document.querySelectorAll('.nb-row[id^="nbr-fixture"]')].filter(completelyVisible).length,
      historyHeight:Math.round(history.getBoundingClientRect().height),
      expiryTop:Math.round(expiry.getBoundingClientRect().top), expiryInView:completelyVisible(expiry),
      receiptTop:receipt && Math.round(receipt.getBoundingClientRect().top),
      receiptInView:completelyVisible(receipt), undoInView:completelyVisible(undo),
      confirmed:document.querySelectorAll('.nb-side .nb-done li').length,
      overflow:document.documentElement.scrollWidth > innerWidth,
      fonts:['Barlow','Barlow Condensed','Caveat'].every(f=>document.fonts.check('700 16px "'+f+'"'))
    };
  });
}
async function currentOffer(page) {
  if (narrow) await L.pLog(page);
  const group = page.locator(narrow ? '.nb-qadd' : '.nb-quick');
  const first = group.locator('[data-p="quick"]:visible').first();
  await first.scrollIntoViewIfNeeded();
  return {group,first};
}

(async () => {
  fs.mkdirSync(out,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base = process.env.COUNCIL_BASE || 'http://127.0.0.1:'+server.address().port+'/';
  if (new URL(base).hostname !== '127.0.0.1') throw Error('The design fixture runs on loopback.');
  const browser = mode === '--try' ? await L.chromium.launch({...L.chromeOpts(),headless:false}) : await L.start();
  try {
    const p = await L.open(browser,'#/prep',{base,width,height,extra:fixture(),who:'ann',touch:width!==1280,
      deviceMode:width===768 || width===1920?'shared':'personal',wait:1000});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:fonts});
    const choose = p.locator('.ks-b[data-v="pans"]');
    if (await choose.isVisible()) await choose.click();
    const pans = p.locator('[data-p="tab"][data-v="Pans"]');
    if (await pans.getAttribute('aria-pressed') !== 'true') await pans.click();
    await p.locator('.px-expiry').waitFor();
    if (['B','C','M'].includes(design)) {
      // The variants decorate only this synthetic screen. They use its real click handlers.
      if (design === 'M') await p.evaluate(() => { window.prepCouncilMix = true; });
      const variant = design === 'M' ? 'b' : design.toLowerCase();
      const source = fs.readFileSync(path.join(__dirname,variant+'.js'),'utf8');
      await p.evaluate(source);
      await p.evaluate(()=>window.prepDesignSync());
    }
    await p.clock.fastForward(11000);
    await L.settle(p,300);
    await p.evaluate(()=>document.fonts.ready.then(()=>true));
    if (mode === '--try') { console.log('Close the test window to finish.'); await p.waitForEvent('close',{timeout:0}); return; }
    const metrics = await layout(p);
    assert.equal(metrics.overflow,false);
    await capture(p,'prep');
    if (closing || design==='Base') {
      fs.writeFileSync(stem+'.json',JSON.stringify(metrics,null,2)+'\n');
      return;
    }
    if (width===1280) {
      const bounds=await p.locator('.nb-side').boundingBox();
      const png=await p.screenshot({clip:{x:Math.floor(bounds.x),y:Math.floor(bounds.y),width:Math.floor(bounds.width),height:Math.min(Math.floor(bounds.height),476)}});
      saveWebp(path.join(out,design+'-handy.webp'), png);
    }
    const expiry=p.locator('.px-expiry > summary');
    await expiry.click();
    assert.equal(await expiry.evaluate(el=>el.parentElement.open),true);
    await expiry.click();
    const progress=p.locator('[data-p="donejump"]');
    await progress.click();
    await L.settle(p,300);
    const history=p.locator('#nb-history-list');
    assert.equal(await history.locator('li:visible').count(),12);
    metrics.historyTaps=1;
    metrics.latestUndo=await history.locator('li').first().locator('[data-p="tick"]:visible').count()===1;
    await capture(p,'done');
    const historyToggle=p.locator(design === 'Chosen' ? '[data-p="history-fold"]' : design === 'C' ? '[data-c-history]' : '[data-study-history-toggle]');
    if (await historyToggle.count() && await historyToggle.first().getAttribute('aria-expanded')==='true') await historyToggle.first().click();
    const {group,first}=await currentOffer(p);
    metrics.firstSize=await first.boundingBox();
    metrics.quickTaps=narrow?2:1;
    await capture(p,'quick');
    let pages=0;
    const last=group.locator('[data-p="quick"]').filter({hasText:offers.at(-1)});
    if (design==='C') {
      const next=group.locator('[data-c-pager="next"]');
      while (!(await last.isVisible()) && pages<12) { await next.click(); pages++; }
    } else if (design==='Chosen') {
      assert.equal(await group.locator('[data-p="quick"]:visible').count(),3);
      await group.locator('[data-p="quick-more"]').click();
      await group.locator('[data-k="p-quick-find"]').fill('chilled soup');
    } else if (design==='B' || design==='M') {
      await group.locator('[data-study-more]').click();
      const find=group.locator('[data-study-find]');
      await find.fill('chilled soup');
    } else if (!narrow) {
      await group.locator('[data-k="p-quick-find"]').fill('chilled soup');
      await L.waitFor(p,()=>document.querySelector('[data-k="p-quick-find"]').dataset.committedQuery==='chilled soup');
    }
    await last.scrollIntoViewIfNeeded();
    await L.settle(p,200);
    await capture(p,'find');
    metrics.nextTaps=pages;
    await last.click();
    await L.waitFor(p, ([prefix,name])=>Object.entries(__fake.dump()).some(([k,v])=>k.startsWith(prefix)&&v.text===name&&!v.deleted),[item(''),offers.at(-1)]);
    const written=await p.evaluate(([prefix,name])=>Object.entries(__fake.dump()).filter(([k,v])=>k.startsWith(prefix)&&v.text===name&&!v.deleted).map(([k,v])=>({station:v.station,qty:v.qty})),[item(''),offers.at(-1)]);
    assert.deepEqual(written,[{station:'Pans',qty:''}]);
    const receipt=p.locator(narrow?'.just-r':'.p-toast').filter({hasText:/Portion chilled soup/i}).last();
    await receipt.waitFor();
    await receipt.scrollIntoViewIfNeeded();
    await capture(p,'added');
    metrics.rareAdded=written.length;
    const undo=receipt.getByRole('button',{name:/undo/i}).last();
    await undo.click();
    await L.waitFor(p, ([prefix,name])=>!Object.entries(__fake.dump()).some(([k,v])=>k.startsWith(prefix)&&v.text===name&&!v.deleted),[item(''),offers.at(-1)]);
    metrics.receiptUndo=true;
    metrics.errors=p.errors;
    assert.deepEqual(p.errors,[]);
    fs.writeFileSync(stem+'.json',JSON.stringify(metrics,null,2)+'\n');
    console.log(design,width,metrics.jobs,metrics.historyHeight,metrics.expiryInView,pages);
  } finally { await browser.close(); server.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
