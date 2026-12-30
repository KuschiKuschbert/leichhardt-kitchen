// The lead's mix, drawn after the seven scores (30 Dec 2026): A's sheet, B's Low and Out after the add, B's naming page.
// Same method as designs.cjs: a Preview on the real page, not code.
const F = require('./fixture.cjs'), G = require('./designs.cjs'), path = require('path'), fs = require('fs'), { L } = F;
function mix({ stage }) {
  const css = document.createElement('style');
  css.textContent = `
  .m-slot { min-height: 100px; margin: .5rem 0 .3rem; padding: .6rem .8rem; border-radius: 8px; background: var(--beige); box-sizing: border-box; }
  .m-slot p { margin: 0; } .m-slot b { font: 700 1.35rem var(--hand, Caveat); } .m-st { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.1; padding: 0 .3rem; } .m-st small { font: 600 .75rem var(--body); color: var(--ink); }
  .m-top { display: flex; align-items: center; justify-content: space-between; min-height: 32px; gap: .5rem; }
  .m-btns { display: flex; gap: .5rem; margin-top: .3rem; } .m-btns .chip[aria-pressed="true"] { background: var(--ink); color: #fff; }
  .m-slot .pv-link { min-height: 44px; margin: -6px 0; } .m-ns { font-weight: 700; }
  .pv .chip.pv-on { background: transparent; }
  .m-add .w-often { margin-top: .5rem; } .m-add .w-often .nb-ql { text-align: left; }`;
  document.head.appendChild(css);
  const s = document.querySelector('.o-sheet'), f = s.querySelector('form'); f.classList.add('m-add');
  s.querySelectorAll('.nb-who').forEach(e => e.remove()); f.querySelector('#o-need') && f.querySelector('#o-need').remove();
  s.querySelectorAll('.pv-added').forEach(e => e.remove());
  const often = f.querySelector('.w-often'), units = f.querySelector('#o-units');
  if (stage !== 'typed') units.remove(); else often.after(units);
  often.querySelectorAll('.pv-u .nb-uq').forEach(e => { if (!/^how/.test(e.textContent)) e.textContent = '· ' + e.textContent; });
  if (['added', 'out', 'unsent', 'outfail'].includes(stage)) { const c = often.querySelector('.pv-u'), w = c.getBoundingClientRect().width; c.classList.add('m-st'); const t = stage === 'unsent' ? 'not sent' : '✓ on the list'; c.innerHTML = 'Lemons<small>' + t + '</small>'; c.setAttribute('aria-label', 'Lemons, ' + t + '. Tap to change it'); c.style.width = w + 'px'; }
  const slot = document.createElement('div'); slot.className = 'm-slot'; slot.setAttribute('role', 'status');
  const added = (say, on) => `<div class="m-top"><p><b>Lemons</b> 1 box, ${say}</p><button type="button" class="pv-link">Undo</button></div><div class="m-btns"><button type="button" class="chip" aria-pressed="false">Running low</button><button type="button" class="chip" aria-pressed="${on}">Out now</button><button type="button" class="chip">Amount</button></div>`;
  slot.innerHTML = stage === 'added' ? added('added', false) : stage === 'out' ? added('added, out now', true) : stage === 'unsent' ? added('<span class="m-ns">not sent yet</span>', false) : stage === 'outfail' ? added('added', false).replace('</div><div class="m-btns">', '</div><p class="m-fail"><b style="font:inherit;font-weight:700">Out now not saved.</b> Lemons is still on the list. Tap Out now to try again.</p><div class="m-btns">') :
    '<p class="hint">Running low or out? Add it first, then say so here.</p>';
  often.before(slot);
}
function names() {
  const pg = document.querySelector('.pv-page'); pg.style.height = 'auto'; pg.style.maxHeight = 'none'; pg.style.overflow = 'visible'; pg.style.flex = 'none';
  document.querySelectorAll('.pv-page th')[1].textContent = 'Staff also write';
  document.querySelector('.pv-page tr:nth-child(4) td:nth-child(1)').insertAdjacentHTML('beforeend', '<p class="m-warn" style="margin:.3rem 0 0;font-size:.875rem;color:var(--small-ink);font-weight:700">Another item is already called Chips. Choose a different name.</p>');
  document.querySelector('.pv-page tr:nth-child(4) input').value = 'Chips'; document.querySelector('.pv-page tr:nth-child(4) .chip').remove();
}
(async () => {
  const b = await L.start(), out = {};
  const jobs = [['add', 390, 844], ['typed', 390, 844], ['added', 390, 844], ['out', 390, 844], ['unsent', 390, 844], ['outfail', 390, 844], ['add', 768, 1024], ['added', 768, 1024], ['add', 1920, 1080], ['added', 1920, 1080], ['names', 1280, 900]];
  const run = async ([stage, w, h]) => {
    const p = await L.open(b, '#/orders', { base: G.base, who: stage === 'names' ? 'sam' : 'ann', width: w, height: h, touch: w !== 1280, extra: F.extra(), clock: F.clock, wait: 1500 });
    await F.fonts(p, G.base);
    if (stage === 'names') { await p.evaluate(G.patch, { d: 'B', stage: 'setup', usual: G.USUAL, typed: G.TYPED, naming: G.NAMING, chef: true }); await p.evaluate(names); }
    else {
      await p.click('[data-p="o-write"]'); await L.settle(p, 400);
      if (stage === 'typed') { await p.click('#o-text'); await p.keyboard.type('crea'); await L.settle(p, 250); }
      await p.evaluate(G.patch, { d: 'A', stage: stage === 'typed' ? 'typed' : 'add', usual: G.USUAL, typed: G.TYPED, naming: G.NAMING });
      await p.evaluate(mix, { stage });
    }
    await L.settle(p, 300);
    const m = await G.measure(p);
    // where each usual button sits, so the pictures can show that nothing moves after a tap
    m.places = await p.evaluate(() => [...document.querySelectorAll('.o-sheet .w-often .chip')].map(e => { const r = e.getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top); }).join(' '));
    // text contrast against the nearest solid background behind it
    m.contrast = await p.evaluate(() => { const n = c => (c.match(/[\d.]+/g) || []).map(Number), l = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const bg = e => { for (; e; e = e.parentElement) { const c = n(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] === 1) return c; } return [255, 255, 255]; };
      const o = {}; [['amount on a button', '.pv-u .nb-uq'], ['on the list button', '.pv-on'], ['its small words', '.pv-on .nb-uq'], ['heading', '.w-often .nb-ql'], ['slot words', '.m-slot p'], ['button state words', '.m-st small'], ['duplicate name words', '.m-warn']].forEach(([k, q]) => { const e = document.querySelector(q); if (!e) return; const a = l(n(getComputedStyle(e).color)), z = l(bg(e)); o[k] = Math.round((Math.max(a, z) + .05) / (Math.min(a, z) + .05) * 100) / 100; }); return o; });
    if (p.errors.length) m.errors = p.errors;
    out['M-' + w + '-' + stage] = m; await p.screenshot({ path: path.join(__dirname, 'preview', 'M-' + w + '-' + stage + '.png'), animations: 'disabled' }); await p.context().close();
  };
  for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(run));
  fs.writeFileSync(path.join(__dirname, 'preview/mix-measurements.json'), JSON.stringify(out, null, 1) + '\n');
  Object.entries(out).forEach(([k, v]) => console.log(k, JSON.stringify(v))); console.log('buttons stay put:', [390, 768, 1920].map(w => w + ' ' + (out['M-' + w + '-add'].places === out['M-' + w + '-added'].places)).join(', ')); await b.close();
})();
