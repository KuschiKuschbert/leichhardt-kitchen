/* Round 2: three designs for Cleaning's counts, small lines and the chef's Today view (15 Dec 2026), drawn inside the
   real page. (cd <a checkout at the packet's commit> && node docs/cleaning-name-look-options/designs/build.cjs)
   The click-test stand-in opens the real Cleaning page (shell, top bar, tab bar, the real rows and their real tick).
   Each design rearranges that page and is put back after every redraw the page makes, so a real tick can be pressed and
   the next box measured. Same fixture as baseline.cjs. Writes pictures into ../designs and measurements.json beside
   this file. Nothing is saved outside the stand-in and no application file changes. */
const path = require('path'), fs = require('fs');
const F = require(path.join(process.cwd(), 'docs/cleaning-tracking-options/designs/frame.cjs'));
const OUT = __dirname, ONLY = process.env.ONLY || '';
const DAY = 86400000;
// the role words in the book's own lists (a row's "who does it"), so design B can move them off the row
const ROLES = [...new Set(Object.values(F.cleaning).map(t => t && t.plan && t.plan.responsibility).filter(Boolean))];

/* ---------- run in the page ---------- */
const PAGE = function (design, roles) {
  const css = {
    a: '.dz .nb-meta{white-space:normal!important;overflow:visible!important;text-overflow:clip!important}',
    b: '.dz-two{display:flex;flex-direction:column;align-items:flex-end;gap:2px}.dz-two b{font:700 1.3rem/1.2 var(--display)}@media (min-width:1100px){.dz-two b{font-size:1.75rem}.dz-two small{font-size:1rem}}.cln-chef-page .cln-fold-toggle{width:100%}.dz-two small{font:400 .875rem var(--body);color:var(--muted)}.dz-two .btn{margin-top:4px}',
    m: '.dz .nb-meta{white-space:normal!important;overflow:visible!important;text-overflow:clip!important}',
    c: '.dz .nb-meta{white-space:normal!important;overflow:visible!important;text-overflow:clip!important}.dz-notes{margin:.4rem 0}.dz-notes > button{display:flex;justify-content:space-between;width:100%;min-height:44px;align-items:center;background:none;border:0;border-top:1px solid var(--rule);border-bottom:1px solid var(--rule);font:600 .9375rem var(--body);color:var(--ink);padding:0 .2rem}.dz-notes > button small{font-weight:400;color:var(--muted)}'
  };
  const st = document.createElement('style'); st.textContent = css[design] + '.dz-line{display:flex;justify-content:space-between;align-items:center;gap:.6rem;min-height:52px;padding:.2rem .1rem;border-bottom:1px solid var(--rule)}.dz-line strong{font:700 1.1rem/1.2 var(--display);color:var(--ink)}.dz-line .dz-n{font:400 .9375rem var(--body);color:var(--muted)}.dz-quiet{font:700 1.05rem/1.2 var(--display);color:var(--ink)}'; document.head.appendChild(st);
  const often = /^(Every\b|(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b|Daily\b|Nightly\b|Twice\b)/, state = /(To do|Done|Not sent|Due|Missed|Awaiting|Unable|Refused|recorded|Record each|\d\d:\d\d)/;
  const plain = t => t.replace(/^(\d+)\/\d+ recorded; record each (.+)$/, (m, n, k) => +n ? n + ' recorded; record each ' + k : 'Record each ' + k);
  // the mix: each part of a small line on its own; "0/0 recorded; record each X" says Record each X, a real count says "n of m"
  const plainPart = t => t.replace(/^0\/0 recorded; record each (.+)$/, 'Record each $1').replace(/^(\d+)\/(\d+) recorded; record each (.+)$/, '$1 of $2 recorded; record each $3');
  const plainLine = t => t.split(' · ').map(plainPart).join(' · ');
  function cook(page) {
    const head = page.querySelector('.nb-ph .cln-count'), you = page.querySelector('.cln-you'), mine = page.querySelector('.cln-mine-title > span');
    const youText = you ? (you.querySelector('b') || {}).textContent || '' : '', m = /^You: (.+?), pack down (\d+ of \d+)$/.exec(youText.trim());
    const screen = mine && /^This screen: /.test(mine.textContent) ? mine.textContent.replace('This screen: ', '') : '';
    const screenCount = (page.querySelector('.cln-mine .cln-station-hd .cln-group-count') || {}).textContent || '';
    if (design === 'a') {
      // P1a: the header follows whoever the ticks go to; the screen's own count stays on its Pack down heading
      if (head && m) { head.innerHTML = '<b data-design>You: ' + m[1] + ' ' + m[2] + '</b>'; you.querySelector('b').textContent = 'You: ' + m[1]; }
      page.classList.add('dz');
      page.querySelectorAll('.nb-meta').forEach(e => { e.textContent = plain(e.textContent); });
    }
    if (design === 'b') {
      // P1c: both counts in the header with labels, the band goes (its one button moves under them)
      if (head && m) {
        const btn = you.querySelector('button'); head.className = 'dz-two'; head.setAttribute('data-design', '');
        head.innerHTML = '<b>You: ' + m[1] + ' ' + m[2] + '</b><small>This screen: ' + screen + ' ' + screenCount + '</small>'; if (btn) head.appendChild(btn); you.remove();
      }
      // on a cook's own page (not a shared screen): the header names the section and its count, the title under it goes
      if (head && !m && mine && !screen) { const t = mine.parentElement, n = mine.textContent, c = (head.querySelector('b') || {}).textContent || ''; head.className = 'dz-two'; head.setAttribute('data-design', ''); head.innerHTML = '<b>' + c + '</b><small>Your section today</small>'; t.remove(); }
      // P2b: the row keeps how often and its state; the place and who does it are in the job's details
      page.querySelectorAll('.nb-meta').forEach(e => { const parts = e.textContent.split(' · ').map(plain), kept = parts.filter(p => often.test(p) || state.test(p)); e.textContent = kept.join(' · '); e.setAttribute('data-design', ''); });
      page.querySelectorAll('.cln-checks-line').forEach(e => e.setAttribute('data-design', ''));
    }
    if (design === 'm') {
      // the mix: C's header (no count; Checked and Refresh in it, on the steel, no box of its own), A's small lines in full,
      // and the "0 of 0" of a recorded-each list said as Record each (as #1148 does)
      if (head) { const read = page.querySelector('.cln-readline'); if (read) { read.setAttribute('data-design', ''); read.style.cssText = 'flex-direction:column;align-items:flex-end;border:0;margin:0;padding:0;gap:2px;background:none;color:var(--muted)'; head.replaceWith(read); } else head.remove(); }
      page.classList.add('dz');
      page.querySelectorAll('.nb-meta').forEach(e => { e.textContent = plainLine(e.textContent); });
      page.querySelectorAll('.cln-group-count').forEach(e => { if (e.textContent.trim() === '0 of 0') e.textContent = 'Record each'; });
      // after the follow-up (head chef): on a section-clean day the line under the section name says the section clean
      // waits below, so Pack down's count is not read as the whole job
      const title = page.querySelector('.cln-mine-title'), why = title && [...title.children].filter(e => /Your section today/.test(e.textContent)).pop();
      const clean = [...page.querySelectorAll('.cln-station-hd')].filter(h => /section clean/i.test(h.textContent) && h.querySelector('.cln-group-count'))[0];
      if (why && clean) { why.textContent = 'Your section today · section clean ' + clean.querySelector('.cln-group-count').textContent; why.setAttribute('data-design', ''); }
    }
    if (design === 'c') {
      // P1b: no count in the header; each list keeps its count beside its heading; the band keeps whose ticks these are
      if (head) { const read = page.querySelector('.cln-readline'); if (read) { read.setAttribute('data-design', ''); read.style.cssText = 'flex-direction:column;align-items:flex-end;border:0;margin:0;padding:0;gap:2px'; head.replaceWith(read); } else head.remove(); }
      page.classList.add('dz');
      page.querySelectorAll('.nb-meta').forEach(e => { e.textContent = plain(e.textContent); });
    }
  }
  function chef(page) {
    const body = page.querySelector('.cln-body'), groups = page.querySelector('.cln-work-groups'); if (!body || !groups) return;
    const first = page.querySelector('.cln-first-date'), temp = page.querySelector('.cln-temperature'), cover = page.querySelector('.cln-coverage'), search = page.querySelector('.cln-searchbar'), prog = page.querySelector('.nb-ph .cln-progress');
    if (design === 'a') {
      // P3a: the same pieces, groups first, the notices after them
      [first, temp, cover].filter(Boolean).forEach(e => { e.setAttribute('data-design', ''); groups.after(e); });
      if (first && temp) temp.before(first);
    }
    if (design === 'b') {
      // P3c: the cook's layout: a quiet count, one line per group with its count, the notices and search after
      if (prog) { prog.className = 'dz-quiet'; prog.setAttribute('data-design', ''); const t = /(\d+)\/(\d+)/.exec(prog.textContent); prog.textContent = t ? t[1] + ' of ' + t[2] : prog.textContent; }
      groups.querySelectorAll('.cln-fold-toggle').forEach(b => {
        const name = (b.querySelector('strong') || {}).textContent || '', small = (b.querySelector('small') || {}).textContent || '', left = (b.querySelector('.cln-fold-count') || {}).textContent || '';
        const done = /(\d+)\/(\d+)/.exec(small), n = done ? (done[2] === '0' && /each service|each prep|each use/.test(small) ? 'Record each' : done[1] + ' of ' + done[2]) : left;
        b.innerHTML = '<span class="dz-line" data-design style="width:100%"><strong>' + name + (/Pack down/.test(small) ? ': pack down' : '') + '</strong><span class="dz-n">' + n + ' ▾</span></span>'; b.style.width = '100%';
      });
      [search, first, temp, cover].filter(Boolean).forEach(e => { e.setAttribute('data-design', ''); body.appendChild(e); });
    }
    if (design === 'm') {
      // the mix, chef's Today: the same pieces in the same order; each group line counts one way ("n left", as the pack
      // downs do), a list recorded each time says Record each, never "0/0 done so far" or "28 jobs" beside "0/27"
      groups.querySelectorAll('.cln-fold-toggle').forEach(b => {
        const sm = b.querySelector('small'), lab = b.querySelector('.cln-fold-count'); if (!sm || !lab) return;
        const t = /(\d+)\/(\d+) done so far/.exec(sm.textContent); if (!t) return;
        const left = +t[2] - +t[1]; lab.textContent = +t[2] ? left + ' left' : 'Record each'; lab.setAttribute('data-design', '');
        sm.textContent = sm.textContent.replace(/ · \d+\/\d+ done so far/, +t[2] ? '. Some are recorded each time.' : '');
      });
    }
    if (design === 'c') {
      // P3b: the notice, the temperature link and the hint fold into one closed line that still names the notice
      if (prog) prog.remove();
      const n = first ? (first.querySelector('b') || {}).textContent || '' : '';
      const wrap = document.createElement('div'); wrap.className = 'dz-notes'; wrap.setAttribute('data-design', '');
      wrap.innerHTML = '<button type="button" aria-expanded="false"><span>Notes for today</span><small>' + (n ? n.replace('repeat jobs need', 'need') : 'Temperature logs') + ' ▾</small></button><div hidden></div>';
      const inner = wrap.querySelector('div'); [first, temp, cover].filter(Boolean).forEach(e => inner.appendChild(e));
      wrap.querySelector('button').onclick = () => { inner.hidden = !inner.hidden; wrap.querySelector('button').setAttribute('aria-expanded', String(!inner.hidden)); };
      body.insertBefore(wrap, body.firstChild);
    }
  }
  function apply() {
    const page = document.querySelector('#cleaning-root .cln-page'); if (!page || page.dataset.dz) return; page.dataset.dz = design;
    if (page.classList.contains('cln-chef-page')) { if (page.dataset.clnView === 'today') chef(page); } else cook(page);
  }
  let busy = false;
  new MutationObserver(() => { if (busy) return; busy = true; try { apply(); } finally { busy = false; } }).observe(document.body, { childList: true, subtree: true });
  apply();
};

/* ---------- measuring ---------- */
const look = p => p.evaluate(() => {
  const vh = innerHeight, page = document.querySelector('.cln-page'), vis = e => e.getClientRects().length;
  const bars = [...document.querySelectorAll('nav, .tabbar')].map(n => n.getBoundingClientRect()).filter(b => b.height > 0 && b.top > vh / 2 && b.bottom >= vh - 2), barTop = bars.length ? Math.min(...bars.map(b => b.top)) : vh;
  const rows = [...page.querySelectorAll('.cln-row')].filter(vis), inView = rows.filter(r => { const b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= barTop; });
  const box = [...page.querySelectorAll('.nb-box')].filter(vis)[0];
  const groups = [...page.querySelectorAll('.cln-fold-toggle')].filter(vis), gIn = groups.filter(r => { const b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= barTop; });
  const cut = [...page.querySelectorAll('.nb-meta')].filter(e => vis(e) && e.scrollWidth > e.clientWidth + 1).length;
  const head = page.querySelector('.nb-ph'), headText = head ? head.innerText.replace(/\s+/g, ' ').trim() : '';
  const you = page.querySelector('.cln-you'), youText = you ? you.innerText.replace(/\s+/g, ' ').trim() : '';
  const rl = page.querySelector('.nb-ph .cln-readline'), rlc = rl ? getComputedStyle(rl.querySelector('span') || rl).color + ' on ' + getComputedStyle(page.querySelector('.nb-ph')).backgroundColor + ' / own bg ' + getComputedStyle(rl).backgroundColor : '';
  const metas = [...page.querySelectorAll('.nb-meta')].filter(vis).slice(0, 40).map(e => e.textContent.trim()).filter(Boolean);
  return { rowsInView: inView.length, firstBoxTop: box ? Math.round(box.getBoundingClientRect().top) : null, groupLinesInView: gIn.length, firstGroupTop: groups[0] ? Math.round(groups[0].getBoundingClientRect().top) : null,
    pageHeight: document.documentElement.scrollHeight, cutLines: cut, header: headText, band: youText, sideways: document.documentElement.scrollWidth > innerWidth, readColour: rlc, sampleLines: metas.slice(0, 12) };
});
// the next box stays under the thumb: its top before and after a real tick and its acknowledgement
async function still(p) {
  const sel = '.cln-mine .nb-box:not([disabled])';
  const second = await p.evaluate(s => { const l = [...document.querySelectorAll(s)]; return l[1] ? l[1].getAttribute('data-id') : ''; }, sel);
  const top = () => p.evaluate(id => { const b = document.querySelector('.cln-mine .nb-box[data-id="' + id + '"]'); return b ? Math.round(b.getBoundingClientRect().top + scrollY) : null; }, second);
  const before = await top();
  await p.click(sel); await F.L.waitFor(p, () => !LK_PREP.unsent()); await F.L.settle(p, 600);
  const after = await top();
  return { nextBoxBefore: before, nextBoxAfter: after, still: before === after };
}
const pick = sec => new Function("const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); localStorage.setItem('lk.sec.ann', JSON.stringify({ d, sec: '" + sec + "', name: '" + sec + "', self: true, at: Date.now() }));");
const ready = async p => { await F.L.waitFor(p, () => { const pg = document.querySelector('.cln-page'); return pg && !/Loading cleaning/.test(pg.textContent); }); await F.fonts(p); };

(async () => {
  await F.start();
  const out = {};
  try {
    for (const d of ['base', 'a', 'b', 'c', 'm'].filter(x => !ONLY || x === ONLY || x === 'base')) {
      const design = d === 'base' ? '' : d, m = out[d] = {};
      const apply = async p => { if (design) { await p.evaluate(`(${PAGE.toString()})(${JSON.stringify(design)}, ${JSON.stringify(ROLES)})`); await F.L.settle(p, 300); } };
      const open = async (width, height, clock, sec, o) => { const p = await F.L.open(F.browser(), '#/cleaning', { who: 'ann', width, height, base: F.base(), extra: F.cleaning, clock, wait: 1000, init: pick(sec), ...(o || {}) }); await ready(p); await apply(p); await F.L.settle(p, 300); return p; };
      // a Grill cook's phone, Wednesday (no section clean) and Monday (a section clean is due), and the tablet
      let p = await open(390, 844, F.WED, 'grill');
      m.cook390 = await look(p); if (design) await p.screenshot({ path: path.join(OUT, d + '-cook-390.png') });
      m.cook390Still = await still(p); await p.context().close();
      p = await open(390, 844, F.WED - 2 * DAY, 'hot');
      m.hotMonday390 = await look(p); if (design) await p.screenshot({ path: path.join(OUT, d + '-hot-monday-390.png') }); await p.context().close();
      p = await open(768, 1024, F.WED, 'grill');
      m.cook768 = await look(p); if (design) await p.screenshot({ path: path.join(OUT, d + '-cook-768.png') }); await p.context().close();
      // Extra large text on the phone: lines cut off, and the next box after a tick
      p = await open(390, 844, F.WED, 'grill'); await p.evaluate(() => document.documentElement.setAttribute('data-text', 'xlarge')); await F.L.settle(p, 400);
      m.xlarge390 = await look(p); if (design) await p.screenshot({ path: path.join(OUT, d + '-cook-390-xlarge.png') }); m.xlargeStill = await still(p); await p.context().close();
      // the Grill section screen, Ann signed in on Pans
      p = await open(1920, 1080, F.WED, 'pans', { touch: true, deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' } });
      m.screenPans = await look(p); if (design) await p.screenshot({ path: path.join(OUT, d + '-screen-pans-1920.png') }); await p.context().close();
      if (d === 'm' || d === 'base') {
        // a day with a section clean due (Hot larder, Tuesday: Pack down 0 of 5 and section clean 0 of 2)
        p = await open(390, 844, F.WED - DAY, 'hot'); m.hotTuesday390 = await look(p); await p.screenshot({ path: path.join(OUT, d + '-hot-tuesday-390.png') }); await p.context().close();
        // a Hot larder cook at the Grill screen on Monday (the skeptic's case)
        p = await open(1920, 1080, F.WED - 2 * DAY, 'hot', { touch: true, deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' } });
        m.screenHotMonday = await look(p); await p.screenshot({ path: path.join(OUT, d + '-screen-hot-monday-1920.png') }); await p.context().close();
      }
      // the head chef's Today view
      for (const [w, h] of [[390, 844], [1280, 800]]) {
        p = await F.L.open(F.browser(), '#/cleaning', { who: 'sam', width: w, height: h, base: F.base(), extra: F.cleaning, clock: F.WED, wait: 1000 }); await ready(p); await apply(p); await F.L.settle(p, 300);
        m['chef' + w] = await look(p); if (design) await p.screenshot({ path: path.join(OUT, d + '-chef-' + w + '.png') }); await p.context().close();
      }
      console.log(d, 'done');
    }
  } finally { await F.stop(); }
  fs.writeFileSync(path.join(OUT, 'measurements.json'), JSON.stringify(out, null, 1) + '\n');
})().catch(e => { console.error(e); process.exit(1); });
