// Previews for the clean order names council (30 Dec 2026). Not loaded by the book and not part of the test suite.
// The real Orders page is opened in the click tests' stand-in, then patch() changes the page in the browser. So the
// shell, sheet, rows and fonts are the app's, and the new pieces are a Preview, not code.
const F = require('./fixture.cjs'), path = require('path'), fs = require('fs'), { L } = F;
const base = process.env.BASE || 'http://127.0.0.1:8777/';
// clean names: [name, usual amount]. No amount: the unit changed, so the book asks and never reuses the old number
const USUAL = [['Lemons', '1 box'], ['Cos lettuce', '2 boxes'], ['Chips', '4 boxes'], ['Parmesan', '1 kg'], ['Gloves, large blue', '1 box'],
  ['Baby spinach', '1 box'], ['Sour cream', '2 tubs'], ['Garlic', '1 kg'], ['Paper towel', '6 rolls'], ['Rump, 250 g', '1 box']];
const TYPED = [['Cream', '2 L', 'on'], ['Thickened cream', '2 L'], ['Sour cream', '2 tubs'], ['Cooking cream', '', 'carton']];
const NAMING = [['Cos lettuce', 'cos, Cos lettuce, baby cos', 'LETTUCE COS TWIN PK', 28], ['Gloves, large blue', 'blue gloves L, Gloves large', 'GLOVE NITRILE BLUE LGE 100', 26],
  ['', 'chips', 'CHIP STRAIGHT CUT 10MM', 26], ['', 'paper towel', 'TOWEL ROLL KITCHEN 2PLY', 14], ['', 'cooking cream', 'CREAM CULINARY 1L', 4]];

function patch({ d, stage, usual, typed, naming, chef }) {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const css = document.createElement('style');
  css.textContent = `
  .pv .chiprow, .pv #o-sugg { flex-wrap: wrap !important; overflow: visible !important; -webkit-mask-image: none !important; mask-image: none !important; }
  .pv .chip.pv-on { border-style: dashed; color: var(--muted); }
  .pv-ql { text-align: left !important; }
  .pv-rows { list-style: none; margin: .3rem 0 .4rem; padding: 0; }
  .pv-rows li { display: flex; align-items: center; gap: .7rem; min-height: 48px; border-bottom: 1px solid var(--line); }
  .pv-rows .pv-n { flex: 1 1 auto; font: 700 1.35rem/1.15 var(--hand, Caveat); min-width: 0; }
  .pv-rows .pv-n em { font: 600 1rem var(--body); font-style: normal; margin-left: .4rem; white-space: nowrap; }
  .pv-rows .pv-n small { display: block; font: 400 .8125rem/1.3 var(--body); color: var(--muted); }
  .pv-rows .chip { min-width: 64px; }
  .pv-link { background: none; border: 0; min-height: 44px; padding: 0 .2rem; font: 700 .9375rem var(--body); color: var(--ink); text-decoration: underline; cursor: pointer; }
  .pv-added { margin: .3rem 0 .6rem; padding: .6rem .8rem; border-radius: 8px; background: var(--beige); }
  .pv-added b { font: 700 1.35rem var(--hand, Caveat); }
  .pv-added .pv-a { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .4rem; }
  .pv-fold { border: 1px solid var(--line); border-radius: 8px; margin: .5rem 0; padding: 0 .8rem; }
  .pv-fold summary { min-height: 44px; display: flex; align-items: center; gap: .5rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
  .pv-fold summary span { font-weight: 400; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1 1 auto; }
  .pv-fold .chiprow { padding-bottom: .7rem; }
  .pv-side { display: grid; grid-template-columns: minmax(0,3fr) minmax(0,2fr); gap: 0 2.5rem; }
  .pv-side .chip { font-size: 1.125rem; min-height: 56px; }
  .pv-edit { padding: .7rem .8rem; border-radius: 8px; background: var(--beige); margin: .4rem 0; }
  .pv-edit input { width: 100%; }
  .pv-page { max-width: 1000px; margin: 1.2rem auto; padding: 1rem 1.4rem 1.4rem; }
  .pv-page table { width: 100%; border-collapse: collapse; } .pv-page th { text-align: left; font: 700 .8125rem var(--body); } .pv-page td, .pv-page th { padding: .5rem .6rem .5rem 0; border-bottom: 1px solid var(--line); vertical-align: middle; }
  .pv-page td:nth-child(3) { color: var(--muted); font-size: .875rem; }`;
  document.head.appendChild(css); document.body.classList.add('pv');
  const chip = (x, big) => x[2] === 'on' ? `<span class="chip sq pv-on" style="display:inline-flex;align-items:center">${esc(x[0])}&nbsp;<span class="nb-uq">on the list</span></span>` :
    `<button type="button" class="chip sq pv-u">${esc(x[0])} <span class="nb-uq">${x[1] ? esc(x[1]) : 'how many ' + esc(x[2]) + 's?'}</span></button>`;
  const row = x => `<li><span class="pv-n">${esc(x[0])}${x[1] && x[2] !== 'on' ? `<em>${esc(x[1])}</em>` : ''}${x[2] === 'on' ? '<small>Already on the list, 2 L, Ann</small>' : x[1] ? '' : '<small>Bought by the carton</small>'}</span>` +
    (chef ? '<button type="button" class="pv-link">Change name</button>' : '') +
    (x[2] === 'on' ? '' : `<button type="button" class="chip sq pv-u">${x[1] ? 'Add' : 'How many?'}</button>`) + '</li>';
  const q = s => document.querySelector(s), s = q('.o-sheet');
  if (s) {
    const f = s.querySelector('form'), addRow = f.querySelector('.nb-add-row'), units = f.querySelector('#o-units'), need = f.querySelector('#o-need'), sugg = f.querySelector('#o-sugg'), often = f.querySelector('.w-often');
    if (often) often.remove(); sugg.innerHTML = '';
    const box = document.createElement('div'); addRow.after(box);
    if (d === 'A') {
      box.className = 'w-often';
      if (stage === 'typed') box.innerHTML = `<span class="nb-ql pv-ql">Tap to add</span><div class="chiprow">${typed.map(x => chip(x)).join('')}</div>`;
      else box.innerHTML = `<span class="nb-ql pv-ql">Usual on a Tuesday. Tap to add</span><div class="chiprow">${usual.map(x => chip(x)).join('')}</div>`;
      if (stage === 'added') box.insertAdjacentHTML('beforebegin', '<div class="pv-added" role="status"><b>Lemons</b> 1 box, added <button type="button" class="pv-link">Undo</button></div>'), box.querySelector('.chip').remove();
    }
    if (d === 'B') {
      units.remove(); need.remove();
      const list = stage === 'typed' ? typed : usual.slice(stage === 'added' ? 1 : 0, stage === 'added' ? 5 : 5);
      box.innerHTML = (stage === 'added' ? '<div class="pv-added" role="status"><b>Lemons</b> 1 box, added<div class="pv-a"><button type="button" class="chip">Running low</button><button type="button" class="chip">Out now</button><button type="button" class="chip">Change amount</button><button type="button" class="pv-link">Undo</button></div></div>' : '') +
        `<span class="nb-ql">${stage === 'typed' ? 'Matches' : 'Usual on a Tuesday'}</span><ul class="pv-rows">${list.map(row).join('')}</ul>` + (stage === 'typed' ? '' : '<button type="button" class="pv-link">Show 5 more</button>');
    }
    if (d === 'C' && stage === 'typed') { box.className = 'w-often'; box.innerHTML = `<span class="nb-ql pv-ql">Tap to add</span><div class="chiprow">${typed.map(x => chip(x)).join('')}</div>`; }
  }
  if (d === 'C' && !s) {
    const work = q('.o-work'), wide = innerWidth >= 1100, rows = q('.o-main');
    if (wide) {
      const g = document.createElement('div'); g.className = 'pv-side'; const cols = q('.o-cols'); cols.before(g); g.appendChild(cols);
      g.insertAdjacentHTML('beforeend', `<aside><h3 class="nb-sh">Usual on a Tuesday</h3><p class="hint">Tap to add to the list.</p><div class="chiprow">${usual.map(x => chip(x)).join('')}</div></aside>`);
      q('.o-page').style.maxWidth = '72rem';
    } else work.insertAdjacentHTML('afterbegin', `<details class="pv-fold"${stage === 'open' ? ' open' : ''}><summary>Usual items <span>${usual.slice(0, 4).map(x => esc(x[0])).join(', ')}</span> ${stage === 'open' ? 'Hide' : 'Show'}</summary><div class="chiprow">${usual.map(x => chip(x)).join('')}</div></details>`);
  }
  if (stage === 'name') {
    const nm = d === 'B' ? ['Gloves, large blue', 'blue gloves L, Gloves large'] : ['Milk, full cream', 'Milk, full cream milk'];
    const edit = `<div class="pv-edit"><label class="nb-ql" style="display:block;text-align:left">Name staff see</label><input class="nb-in" value="${nm[0]}"><p class="hint">Also found by: ${nm[1]}. Your change shows on this device now, and on the others tomorrow morning.</p><div class="pv-added" style="padding:0;background:none"><div class="pv-a"><button type="button" class="nb-addbtn">Save</button><button type="button" class="chip">Cancel</button></div></div></div>`;
    if (d !== 'B') { q('.o-main .nb-row:nth-child(3)').insertAdjacentHTML('afterend', '<li style="list-style:none">' + edit + '</li>'); }
    else { const r = q('.pv-rows li:nth-child(5)'); r.insertAdjacentHTML('afterend', '<li style="display:block">' + edit + '</li>'); }
  }
  if (stage === 'setup') {
    const main = q('.o-page'); main.className = 'nb-page pv-page';
    main.innerHTML = `<h2 class="nb-title">Names staff see</h2><p class="hint">Most ordered first. 2 of 40 named. Staff keep seeing their own words until you name an item.</p><table><tr><th>Name staff see</th><th>What staff write</th><th>On the supplier list as</th><th>Times ordered</th><th></th></tr>` +
      naming.map(n => `<tr><td><input class="nb-in" aria-label="Name staff see" value="${esc(n[0])}" placeholder="${esc(n[0] ? '' : n[1][0].toUpperCase() + n[1].slice(1))}"></td><td>${esc(n[1])}</td><td>${esc(n[2])}</td><td>${n[3]}</td><td>${n[0] ? 'Named' : `<button type="button" class="chip">Use ${esc(n[1][0].toUpperCase() + n[1].slice(1))}</button>`}</td></tr>`).join('') + '</table>';
  }
}
const measure = p => p.evaluate(() => {
  const vis = (e, box) => { const b = e.getBoundingClientRect(); return b.width && b.top >= box.top - 1 && b.bottom <= Math.min(innerHeight, box.bottom) + 1 && b.left >= box.left - 1 && b.right <= box.right + 1; };
  const s = document.querySelector('.o-sheet'), sb = s && s.getBoundingClientRect(), u = [...document.querySelectorAll('.pv-u')].filter(e => e.offsetParent && !e.closest('details:not([open])')), full = { top: 0, left: 0, right: innerWidth, bottom: innerHeight };
  const dock = [...document.querySelectorAll('.wk-dock,.tabbar')].filter(e => getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().height).map(e => e.getBoundingClientRect().top);
  const top = document.querySelector('.wtop') ? document.querySelector('.wtop').getBoundingClientRect().bottom : 0;
  return { rowsWhole: s ? undefined : [...document.querySelectorAll('.o-main .nb-row')].filter(r => vis(r, { top, left: 0, right: innerWidth, bottom: Math.min(innerHeight, ...dock) })).length,
    sheetHeight: sb ? Math.round(sb.height) : undefined, sheetScrolls: s ? s.scrollHeight > s.clientHeight + 1 : undefined, usualWhole: u.filter(e => vis(e, sb || { top, left: 0, right: innerWidth, bottom: Math.min(innerHeight, ...dock) })).length, usualDrawn: u.length,
    firstUsualFromSheetTop: s && u[0] ? Math.round(u[0].getBoundingClientRect().top - sb.top) : undefined, smallestTarget: u.length ? Math.round(Math.min(...u.map(e => e.getBoundingClientRect().height))) : undefined,
    sidewaysPx: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
});
module.exports = { USUAL, TYPED, NAMING, patch, measure, base };
if (require.main === module) (async () => {
  const b = await L.start(), out = {}, W = [[390, 844], [768, 1024], [1920, 1080]];
  const jobs = [];
  for (const d of ['A', 'B']) for (const w of W) jobs.push([d, 'add', w], [d, 'typed', w]);
  for (const w of W) jobs.push(['C', 'list', w], ['C', 'typed', w]);
  jobs.push(['C', 'open', W[0]], ['C', 'open', W[1]], ['A', 'added', W[0]], ['B', 'added', W[0]], ['A', 'name', W[0], 1], ['B', 'name', W[0], 1], ['B', 'setup', [1280, 900], 1]);
  for (const [d, stage, [w, h], chef] of jobs) {
    // the chef pictures use Sam, the stand-in's chef; the real Change name is the head chef's only
    const p = await L.open(b, '#/orders', { base, who: chef ? 'sam' : 'ann', width: w, height: h, touch: w !== 1280, extra: F.extra(), clock: F.clock, wait: 1500 });
    await F.fonts(p, base);
    const sheet = ['add', 'typed', 'added'].includes(stage) || (d === 'B' && stage === 'name');
    if (sheet) { await p.click('[data-p="o-write"]'); await L.settle(p, 400); if (stage === 'typed') { await p.click('#o-text'); await p.keyboard.type('crea'); await L.settle(p, 250); } }
    await p.evaluate(patch, { d, stage, usual: USUAL, typed: TYPED, naming: NAMING, chef: !!chef }); await L.settle(p, 300);
    const n = d + '-' + w + '-' + stage; out[n] = await measure(p); if (p.errors.length) out[n].errors = p.errors;
    await p.screenshot({ path: path.join(__dirname, 'preview', n + '.png'), animations: 'disabled' }); await p.context().close();
  }
  fs.writeFileSync(path.join(__dirname, 'preview/measurements.json'), JSON.stringify(out, null, 1) + '\n');
  Object.entries(out).forEach(([k, v]) => console.log(k, JSON.stringify(v))); await b.close();
})();
