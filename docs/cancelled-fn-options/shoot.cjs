/* Previews of designs A, B and C for cancelled functions (9 Dec 2026, docs/cancelled-fn-options/brief.md).
   Opens the real book in the click-test stand-in (no Firebase, nothing written to the real book) with the baseline's
   made-up day (capture-baseline.cjs), then draws each design's pieces into the page with the book's own classes.
   These are Preview pictures: the book is not changed. A state that only exists after a clear or a Got it is drawn
   from the same day with the cleared functions taken off the kitchen's list, which is what the band shows afterwards.
   Run from tests/: cp ../docs/cancelled-fn-options/shoot.cjs zz-cfs.test.js && npm test -- zz-cfs; rm zz-cfs.test.js */
const path = require('path'), fs = require('fs');
const root = path.resolve(process.cwd(), '..');
const L = require(path.join(root, 'tests/lib'));
const out = path.join(root, 'docs/cancelled-fn-options/previews');
fs.mkdirSync(out, { recursive: true });
const base = fs.readFileSync(path.join(root, 'docs/cancelled-fn-options/capture-baseline.cjs'), 'utf8');
const mod = {};
new Function('require', 'process', 'module', base.split('(async () => {')[0].replace('fs.mkdirSync(out, { recursive: true });', '') + '\nmodule.FN = FN; module.extra = extra;')(require, process, mod);
const FN = mod.FN, extra = mod.extra;
// the day after a clear or a Got it: the two cancelled functions are off the kitchen's list
const cleared = Object.assign({}, FN, { smith: Object.assign({}, FN.smith, { removed: true, kq: 0 }), brown: Object.assign({}, FN.brown, { removed: true, kq: 0 }) });
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);

function measure() {
  const vis = e => { const q = e.getBoundingClientRect(); return q.height && q.top >= 0 && q.bottom <= innerHeight; };
  const band = document.getElementById('fn-band'), r = band && !band.hidden ? band.getBoundingClientRect() : null;
  const fold = band && band.querySelector('.fn-fold');
  return { band: r ? Math.round(r.height) : 0, canFold: !!fold && fold.getAttribute('aria-disabled') !== 'true',
    rows: Array.prototype.filter.call(document.querySelectorAll('li.nb-row'), vis).length,
    liveOnFirstScreen: Array.prototype.some.call(document.querySelectorAll('#fn-band, .fn-ahead, .hm-paper'), e => vis(e) && /Jones wedding/.test(e.textContent)),
    bandText: band ? band.textContent.replace(/\s+/g, ' ').trim().slice(0, 200) : '', overflow: document.documentElement.scrollWidth - innerWidth };
}
// ---- the pieces each design draws, in the page ----
const draw = {
  // A: the end row of the sheet, for a head or sous chef: clear it for everyone
  aSheet() {
    const body = document.querySelector('.fn-sheet .fn-sheet-body'), acts = body.querySelector('.fn-acts');
    const row = document.createElement('div'); row.className = 'fn-end';
    row.innerHTML = '<button type="button" class="btn dark fn-cancel">Clear from the screens</button><span class="fn-end-s">Takes Smith 60th off the functions bar on every screen. Functions still lists it as cancelled.</span>';
    acts.after(row);
  },
  // A: the answer in place of the row, while it saves and after
  aAnswer(state) {
    const li = document.querySelector('#fn-band .fn-row.is-cancelled').closest('li');
    li.className = 'fn-li fn-li-out';
    li.innerHTML = '<div class="fn-row is-soon" role="status"><span class="fn-r2">' + (state === 'pending' ? '<span class="fn-tag fn-t-order">Not sent yet</span> Clearing <s>Smith 60th</s> for everyone…' : '<b>Cleared for everyone.</b> <s>Smith 60th</s> is off the functions bar.') + '</span></div>' +
      (state === 'pending' ? '' : '<button type="button" class="btn fn-out-b">Undo</button>');
    const f = document.querySelector('#fn-band .fn-fold'); if (f) { f.removeAttribute('aria-disabled'); f.setAttribute('aria-label', 'Hide functions'); }
  },
  // A: the card on #/fn names who cleared it
  aCard() {
    const card = Array.prototype.find.call(document.querySelectorAll('.fn-cards > li, .fn-cards .fn-card'), e => /Smith 60th/.test(e.textContent));
    if (!card) return;
    const p = document.createElement('p'); p.className = 'hint'; p.style.margin = '0.4rem 0 0';
    p.textContent = 'Off the functions bar: cleared by Sam, 14:05.';
    (card.querySelector('.fn-card') || card).appendChild(p);
  },
  // B: Got it beside the cancelled row, for everyone, on every page with the band
  bRow() {
    const li = document.querySelector('#fn-band .fn-row.is-cancelled').closest('li');
    li.className = 'fn-li fn-li-out';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn fn-out-b'; b.textContent = 'Got it';
    b.setAttribute('aria-label', 'Got it: Smith 60th is cancelled. Takes it off your screens.');
    li.appendChild(b);
  },
  bAnswer() {
    const li = document.querySelector('#fn-band .fn-row.is-cancelled').closest('li');
    li.className = 'fn-li fn-li-out';
    li.innerHTML = '<div class="fn-row is-soon" role="status"><span class="fn-r2"><b>Got it.</b> <s>Smith 60th</s> is off your screens, Ann.</span></div><button type="button" class="btn fn-out-b">Undo</button>';
    const f = document.querySelector('#fn-band .fn-fold'); if (f) { f.removeAttribute('aria-disabled'); f.setAttribute('aria-label', 'Hide functions'); }
  },
  // B: the Coming up line gets the same Got it, in place of "+1 more this week"
  bAhead() {
    const m = document.querySelector('.fn-ahead .fn-ahead-more'); if (!m) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fn-ahead-more'; b.innerHTML = '<span class="fn-ahead-m1">Got it</span>';
    b.setAttribute('aria-label', 'Got it: Brown wake is cancelled. Takes it off your screens.');
    m.replaceWith(b);
  },
  // B: the strip's sheet ends with Got it
  bSheet() {
    const body = document.querySelector('.fn-sheet .fn-sheet-body'), acts = body.querySelector('.fn-acts');
    const row = document.createElement('div'); row.className = 'fn-end';
    row.innerHTML = '<button type="button" class="btn dark fn-cancel">Got it</button><span class="fn-end-s">Takes Smith 60th off your screens. Your chefs see who has said Got it.</span>';
    acts.after(row);
  },
  // C: the quiet row after tonight's functions (no red, the minus works)
  cBand() {
    const ul = document.querySelector('#fn-band .fn-list'); if (!ul) return;
    const li = document.createElement('li'); li.className = 'fn-li';
    li.innerHTML = '<button type="button" class="fn-row is-soon" aria-haspopup="dialog"><span class="fn-r2"><span class="fn-tag fn-t-off">Cancelled</span> <b><s>Smith 60th</s></b> · was 18:30, 7 platters. Do not send.</span></button>';
    ul.appendChild(li);
  },
  // C: the folded line names the cancellation in words, after tonight's function
  cFold() {
    const sum = document.querySelector('#fn-band .fn-band-sum'); if (!sum) return;
    const s = document.createElement('span'); s.className = 'fn-sum-i'; s.innerHTML = '<span class="fn-late">Cancelled</span> <s>Smith 60th</s>';
    sum.classList.remove('is-one'); sum.appendChild(s);
    // as fitFold() does: what does not fit across the screen goes into "+N"
    if (sum.scrollWidth > sum.clientWidth + 1) { s.hidden = true; const more = document.querySelector('#fn-band .fn-sum-more'); if (more) { more.hidden = false; more.textContent = '+1'; } sum.classList.add('is-one'); }
  },
  // C: the strip leads with tonight's function; the cancellation is in "+1"
  cStrip() {
    const n = document.querySelector('#fn-band .fn-strip-b'); if (!n) return;
    const t = n.querySelector('.fn-strip-t'); t.innerHTML = '<b class="fn-due">19:00</b> All: <b>4 × Antipasto, 3 × Pizza</b> · Jones wedding';
    let c = n.querySelector('.fn-strip-n'); if (!c) { c = document.createElement('span'); c.className = 'fn-tag fn-strip-n'; n.appendChild(c); }
    c.innerHTML = '+1 <span class="fn-late">cancelled</span>';
  },
  // MIX (A's chef clear + C's order): tonight's function first, the cancellation second, still red and named
  mBand() {
    const ul = document.querySelector('#fn-band .fn-list'); if (!ul) return;
    const li = ul.querySelector('.fn-row.is-cancelled').closest('li'); ul.appendChild(li);
  },
  mStrip() {
    const n = document.querySelector('#fn-band .fn-strip-b'); if (!n) return;
    const wide = innerWidth >= 1100;
    // the name first, then the platters (screen designer's repair); on a phone the platters give way to the named pill
    n.querySelector('.fn-strip-t').innerHTML = '<b class="fn-due">19:00</b> Jones wedding' + (wide ? ' · All: <b>4 × Antipasto, 3 × Pizza</b> &nbsp; <span class="fn-tag fn-t-off">Cancelled</span> <span class="fn-late">do not send</span> · <s>Smith 60th</s>' : '');
    let c = n.querySelector('.fn-strip-n'); if (!c) { c = document.createElement('span'); n.appendChild(c); }
    c.remove();
    // on a phone and the tablet a second line while a cancellation is up: it names it with Do not send
    if (!wide) {
      n.querySelector('.fn-strip-t').innerHTML = '<b class="fn-due">19:00</b> Jones wedding · All: <b>4 × Antipasto, 3 × Pizza</b>';
      n.style.flexWrap = 'wrap'; n.style.rowGap = '2px'; n.style.paddingTop = n.style.paddingBottom = '4px';
      const l2 = document.createElement('span'); l2.className = 'fn-strip-t'; l2.style.flexBasis = '100%'; l2.style.paddingLeft = '0';
      l2.innerHTML = '<span class="fn-tag fn-t-off">Cancelled</span> <span class="fn-late">do not send</span> · <s>Smith 60th</s>';
      n.appendChild(l2);
    }
  },
  mSheet() {
    const body = document.querySelector('.fn-sheet .fn-sheet-body'), acts = body.querySelector('.fn-acts');
    const row = document.createElement('div'); row.className = 'fn-end';
    row.innerHTML = '<button type="button" class="btn fn-cancel">Clear for everyone</button><span class="fn-end-s">Takes Smith 60th off the work pages on every screen. Functions keeps it, marked cancelled.</span>';
    acts.after(row);
  },
  mAnswer(state) {
    const li = document.querySelector('#fn-band .fn-row.is-cancelled').closest('li');
    li.className = 'fn-li fn-li-out';
    li.innerHTML = '<div class="fn-row is-soon" role="status"><span class="fn-r2">' + (state === 'pending' ? '<span class="fn-tag fn-t-order">Not sent yet</span> Clearing <s>Smith 60th</s> for everyone…' : '<b>Cleared for everyone.</b> <s>Smith 60th</s> is off the work pages.') + '</span></div>' +
      (state === 'pending' ? '' : '<button type="button" class="btn fn-out-b">Undo</button>');
  },
  mFn() {
    const li = document.querySelector('#fn-band .fn-row.is-cancelled'); if (li) li.closest('li').remove();
    const f = document.querySelector('#fn-band .fn-fold'); if (f) { f.removeAttribute('aria-disabled'); f.setAttribute('aria-label', 'Hide functions'); }
    const card = Array.prototype.find.call(document.querySelectorAll('.fn-cards > li'), e => /Smith 60th/.test(e.textContent)); if (!card) return;
    const p = document.createElement('p'); p.className = 'hint'; p.style.margin = '0.4rem 0 0'; p.textContent = 'Cleared for everyone by Sam, 14:05. Not on the work pages.';
    const c3 = card.querySelector('.fn-c3'); const sp = document.createElement('span'); sp.className = 'fn-c2'; sp.style.display = 'block'; sp.textContent = p.textContent;
    if (c3) c3.after(sp); else card.appendChild(p);
  }
};
const SHOTS = [
  // name, design, hash, who, fixture, width, height, steps
  ['a-sheet', 'a', '#/orders', 'sam', FN, [390, 768, 1920], [['tap'], ['aSheet']]],
  ['a-answer', 'a', '#/orders', 'sam', FN, [390], [['aAnswer', 'done']]],
  ['a-pending', 'a', '#/orders', 'sam', FN, [390], [['aAnswer', 'pending']]],
  ['a-after-orders', 'a', '#/orders', 'ann', cleared, [390, 768, 1920], []],
  ['a-after-prep', 'a', '#/prep', 'ann', cleared, [390, 1920], []],
  ['a-after-home', 'a', '#/', 'ann', cleared, [390], []],
  ['a-fn', 'a', '#/fn', 'sam', FN, [390], [['aCard']]],
  ['b-row', 'b', '#/orders', 'ann', FN, [390, 768, 1920], [['bRow']]],
  ['b-answer', 'b', '#/orders', 'ann', FN, [390], [['bAnswer']]],
  ['b-prep-sheet', 'b', '#/prep', 'ann', FN, [390], [['tapStrip'], ['bSheet']]],
  ['b-home', 'b', '#/', 'ann', FN, [390], [['bAhead']]],
  ['c-orders', 'c', '#/orders', 'ann', cleared, [390, 768, 1920], [['cFold']]],
  ['c-recipes', 'c', '#/recipes', 'ann', cleared, [390, 1920], [['cBand']]],
  ['c-prep', 'c', '#/prep', 'ann', cleared, [390, 768, 1920], [['cStrip']]],
  ['c-home', 'c', '#/', 'ann', cleared, [390], []],
  ['m-orders', 'm', '#/orders', 'ann', FN, [390, 768, 1920], [['mBand']]],
  ['m-prep', 'm', '#/prep', 'ann', FN, [390, 768, 1920], [['mStrip']]],
  ['m-sheet', 'm', '#/orders', 'sam', FN, [390, 768], [['mBand'], ['tap'], ['mSheet']]],
  ['m-pending', 'm', '#/orders', 'sam', FN, [390], [['mBand'], ['mAnswer', 'pending']]],
  ['m-answer', 'm', '#/orders', 'sam', FN, [390], [['mBand'], ['mAnswer', 'done']]],
  ['m-after-orders', 'm', '#/orders', 'ann', cleared, [390, 1920], []],
  ['m-after-prep', 'm', '#/prep', 'ann', cleared, [390], []],
  ['m-fn', 'm', '#/fn', 'sam', FN, [390], [['mFn']]]
];
(async () => {
  const b = await L.start(), notes = [];
  for (const [name, design, hash, who, fns, widths, steps] of SHOTS) {
    if (ONLY.length && ONLY.indexOf(design) < 0) continue;
    for (const w of widths) {
      const h = w === 390 ? 844 : w === 768 ? 1024 : 1080;
      const p = await L.open(b, hash, { who, extra: extra(fns), width: w, height: h, touch: true, wait: 2500 });
      await L.settle(p, 1800);
      await p.evaluate(src => { window.__draw = (0, eval)('({' + src + '})'); }, Object.keys(draw).map(k => k + ': function' + draw[k].toString().slice(k.length)).join(','));
      for (const [step, arg] of steps) {
        if (step === 'tap') { await p.click('#fn-band .fn-row.is-cancelled'); await L.settle(p, 900); }
        else if (step === 'tapStrip') { await p.click('#fn-band .fn-strip-b'); await L.settle(p, 900); }
        else await p.evaluate(([fn, a]) => window.__draw[fn](a), [step, arg]);
      }
      await L.settle(p, 300);
      const m = await p.evaluate(measure);
      notes.push({ name, design, hash, who, width: w, height: h, ...m });
      await p.screenshot({ path: path.join(out, name + '-' + w + '.png') });
      if (p.errors && p.errors.length) console.log('page errors', name, p.errors.join(' | '));
      await p.context().close();
    }
  }
  fs.writeFileSync(path.join(out, 'measures' + (ONLY.length ? '-' + ONLY.join('') : '') + '.json'), JSON.stringify(notes, null, 1));
  notes.forEach(n => console.log([n.name, n.width, 'band', n.band, 'fold', n.canFold, 'rows', n.rows, 'live', n.liveOnFirstScreen, 'ovf', n.overflow, '|', n.bandText.slice(0, 90)].join(' ')));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
