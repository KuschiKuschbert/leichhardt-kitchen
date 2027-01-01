// Take the drawings: node docs/expiry-seen-options/draw.cjs   (needs tests/node_modules, Chrome and Python with Pillow)
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const { L, fixture } = require('./shift.cjs');
const server = require('../../tests/serve');
const out = path.join(__dirname, 'shots'), H = { 390: 844, 768: 1024, 1280: 900, 1920: 1080 };
const fonts = fs.readFileSync(path.join(__dirname, '../reminder-options/index.html'), 'utf8').match(/@font-face\{[^}]+\}/g).join('\n');
const report = {};
const whole = () => [...document.querySelectorAll('.nb-row[id^="nbr-job"]')].filter(e => { const r = e.getBoundingClientRect();
  return r.top >= 0 && r.bottom <= innerHeight && [r.top + 2, r.bottom - 3].every(y => e.contains(document.elementFromPoint(r.x + r.width / 2, y))); }).length;
// the lowest contrast of the drawn words against what is really behind them, and controls under 44 px
const measure = () => {
  const num = c => { const m = c.match(/[\d.]+/g).map(Number); return /^color\(srgb/.test(c) ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1]; };
  const lum = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const back = e => { for (; e; e = e.parentElement) { const c = num(getComputedStyle(e).backgroundColor); if (c[3] > .99) return c; } return [255, 255, 255]; };
  let low = [99, ''];
  const boxes = [...document.querySelectorAll('.xs-put, #lm-sheet .sheet, .xs-names')];
  boxes.forEach(b => b.querySelectorAll('*').forEach(e => { if (!e.getClientRects().length || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) return;
    const f = lum(num(getComputedStyle(e).color)), g = lum(back(e)), r = (Math.max(f, g) + .05) / (Math.min(f, g) + .05); if (r < low[0]) low = [r, e.textContent.trim().slice(0, 30)]; }));
  const small = boxes.flatMap(b => [...b.querySelectorAll('button, summary, input')]).filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).map(e => e.textContent.trim().slice(0, 20));
  return { lowest: low[0].toFixed(2) + ' ' + low[1], small, sideways: document.documentElement.scrollWidth > innerWidth };
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/', b = await L.start();
  async function page(w, kind, hash) {
    const p = await L.open(b, hash || '#/prep', { base, width: w, height: H[w], who: 'head', extra: fixture(kind), touch: w !== 1280, wait: 900 });
    await p.addStyleTag({ content: fonts }); await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.evaluate(fs.readFileSync(path.join(__dirname, 'draw.js'), 'utf8')); await p.evaluate(() => document.fonts.ready.then(() => 1)); await L.settle(p, 300);
    return p;
  }
  async function shot(p, name, o) {
    report[name] = await p.evaluate(measure); report[name].lines = await p.evaluate(whole);
    await p.screenshot(Object.assign({ path: path.join(out, name + '.png'), animations: 'disabled' }, o || {}));
    if (p.errors.length) throw Error(name + ': ' + p.errors.join(' | '));
  }
  const dots = async (p, name) => { await p.locator('.nb-row', { hasText: name }).first().locator('.nb-more').click(); await p.locator('#lm-sheet .sheet').waitFor(); await L.settle(p, 250); };
  try {
    for (const w of [390, 768, 1920]) {
      const p = await page(w);
      await shot(p, '0-today-all-' + w); await p.evaluate(() => xs.state('busy')); await shot(p, '1-every-section-closed-' + w);
      await p.evaluate(() => xs.state('open')); await shot(p, '1-every-section-open-' + w, w === 390 ? { fullPage: false } : {});
      if (w === 390) { await p.evaluate(() => { const e = document.querySelector('.xs-put'); scrollBy(0, e.getBoundingClientRect().top - 190); }); await L.settle(p, 200); await shot(p, '1-every-section-open-scrolled-390');
        for (const s of ['none', 'failed', 'signal', 'part']) { await p.evaluate(() => scrollTo(0, 0)); await p.evaluate(k => xs.state(k), s); await shot(p, 'state-' + s); } }
      // a tap on Potato salad: its section, that tub open, today's own buttons (the real app draws the tub)
      await p.evaluate(() => scrollTo(0, 0)); await p.locator('[data-p="tab"][data-v="Larder"]').click(); await p.locator('.px-expiry > summary').first().click();
      if (w === 390) await shot(p, '0-today-larder-390');
      await p.locator('.px-batch', { hasText: 'Potato salad' }).click(); await L.settle(p, 200);
      const tub = await p.evaluate(() => { const li = [...document.querySelectorAll('.px-batches > li')].find(e => /Potato salad/.test(e.textContent)).cloneNode(true);
        li.querySelector('.px-batch small').textContent = 'Ticked by Bo · ' + li.querySelector('.px-batch small').textContent.split(' · ').pop();
        return '<ul class="px-batches">' + li.outerHTML + '</ul>'; });
      await p.evaluate(t => xs.section(true, 0, t), tub); await shot(p, '1-tub-in-its-section-' + w);
      await p.evaluate(() => xs.section(true, 9)); 
      if (w !== 1920) await p.evaluate(() => { const e = document.querySelector('.xs-hd'); scrollBy(0, e.getBoundingClientRect().top - 190); });
      await L.settle(p, 200); await shot(p, '2-labels-' + w);
      if (w === 390) { await p.evaluate(() => xs.section(true, 8)); await L.settle(p, 100); await shot(p, '2-labels-question-390'); await p.evaluate(() => xs.section(true, 7)); await L.settle(p, 100); await shot(p, '2-labels-trouble-390'); }
      await p.context().close();
      const q = await page(w, 'before');
      await dots(q, 'Slaw'); await q.evaluate(() => xs.sheet('line')); await shot(q, '2-line-menu-' + w);
      await q.evaluate(() => xs.sheet('choose')); await shot(q, '2-choose-food-' + w);
      if (w === 390) { await q.evaluate(() => xs.sheet('change')); await shot(q, '2-change-390'); await q.keyboard.press('Escape'); await q.context().close();
        const g = await page(390, 'before'); await dots(g, 'Gravy'); await g.evaluate(() => xs.sheet('gravy')); await shot(g, '2-gravy-390'); await g.context().close(); }
      else await q.context().close();
    }
    const a = await page(1280, 'before', '#/chef');
    await a.locator('[data-p="c-group"][data-g="prep"]').click(); await a.locator('.ps-manager').waitFor(); await L.settle(a, 300);
    await a.evaluate(() => document.querySelector('.ps-manager').insertAdjacentHTML('beforebegin', xs.names())); await L.settle(a, 200); await shot(a, '2-names-1280', { clip: { x: 0, y: 0, width: 1280, height: 1150 }, fullPage: true });
  } finally { await b.close(); server.close(); }
  execFileSync('python3', [path.join(__dirname, 'sheets.py'), out], { stdio: 'inherit' });
  fs.writeFileSync(path.join(__dirname, 'measured.json'), JSON.stringify(report, null, 1) + '\n');
  console.log(Object.entries(report).map(([k, v]) => k + ' lines ' + v.lines + ' low ' + v.lowest + (v.small.length ? ' SMALL ' + v.small : '') + (v.sideways ? ' SIDEWAYS' : '')).join('\n'));
})().catch(e => { console.error(e); process.exit(1); });
