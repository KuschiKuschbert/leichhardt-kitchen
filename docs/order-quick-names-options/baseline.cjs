// Today's Orders page, unchanged. From the repo root, with a file server on 8777:
//   CHROME=<chrome> node docs/order-quick-names-options/baseline.cjs
const F = require('./fixture.cjs'), path = require('path'), fs = require('fs'), { L } = F;
const base = process.env.BASE || 'http://127.0.0.1:8777/';
const rows = p => p.evaluate(() => {
  const top = document.querySelector('.wtop') ? document.querySelector('.wtop').getBoundingClientRect().bottom : 0;
  const lows = ['.wk-dock', '.tabbar', '.o-page .nb-addline'].map(s => document.querySelector(s)).filter(e => e && e.getBoundingClientRect().height > 0 && getComputedStyle(e).position === 'fixed').map(e => e.getBoundingClientRect().top);
  const bot = Math.min(innerHeight, ...lows);
  return [...document.querySelectorAll('.o-main .nb-row')].filter(r => { const b = r.getBoundingClientRect(); return b.height && b.top >= top && b.bottom <= bot; }).length;
});
const sheet = p => p.evaluate(() => { const s = document.querySelector('.o-sheet').getBoundingClientRect(); const vis = e => { const b = e.getBoundingClientRect(); return b.width && b.left >= s.left && b.right <= Math.min(innerWidth, s.right) && b.bottom <= Math.min(innerHeight, s.bottom) && b.top >= s.top; };
  const c = [...document.querySelectorAll('.o-sheet .w-often .chip')]; return { height: Math.round(s.height), scroll: document.querySelector('.o-sheet').scrollHeight > document.querySelector('.o-sheet').clientHeight + 1, regulars: c.length, regularsWhole: c.filter(vis).length, regularChipHeight: c[0] ? Math.round(c[0].getBoundingClientRect().height) : 0 }; });
(async () => {
  const b = await L.start(), out = {};
  for (const [w, h] of [[390, 844], [768, 1024], [1920, 1080]]) {
    const p = await L.open(b, '#/orders', { base, who: 'ann', width: w, height: h, touch: true, extra: F.extra(), clock: F.clock, wait: 1800 });
    await F.fonts(p, base);
    const o = out[w] = { requestRowsWhole: await rows(p) };
    const shot = n => p.screenshot({ path: path.join(__dirname, 'shots', 'today-' + w + '-' + n + '.png'), animations: 'disabled' });
    await shot('list');
    await p.click('[data-p="o-write"]'); await L.settle(p, 500);
    o.addSheet = await sheet(p); await shot('add');
    await p.click('#o-text'); await p.keyboard.type('crea'); await L.settle(p, 300);
    o.typedCrea = await p.evaluate(() => [...document.querySelectorAll('#o-sugg .chip')].map(e => e.textContent.trim())); await shot('typed');
    await L.clear(p, '#o-text'); await p.click('#o-text'); await p.keyboard.type('glove'); await L.settle(p, 300);
    o.typedGlove = await p.evaluate(() => [...document.querySelectorAll('#o-sugg .chip')].map(e => e.textContent.trim()));
    o.errors = p.errors; await p.context().close();
  }
  fs.writeFileSync(path.join(__dirname, 'shots/baseline.json'), JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out, null, 1)); await b.close();
})();
