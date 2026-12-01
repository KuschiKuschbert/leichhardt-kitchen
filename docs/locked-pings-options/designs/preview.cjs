// Previews for the locked-screen pings council (1 Dec 2026). Opens the real book in the click-test stand-in
// (tests/fake, synthetic data, 15:05 Queensland, a shared kitchen screen locked by the 10-minute idle lock), then lays
// one design's markup and styles over the real locked page and takes a screenshot. Nothing here is loaded by the book.
// Run from the repo root: node docs/locked-pings-options/designs/preview.cjs [design ...]
// Each design file (a.cjs, b.cjs, c.cjs, m.cjs) exports { css, pin, who, home, quiet, fail, missed, setting }:
// functions returning HTML (or '') for each state; `where` says where it goes ({ after: selector } or 'body').
const path = require('path');
const L = require(path.join(__dirname, '../../../tests/lib'));
const OUT = path.join(__dirname, 'shots');
require('fs').mkdirSync(OUT, { recursive: true });
const today = L.ymd(new Date(L.NOW));
const MIN = 60000;
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
// 15:05: the gaming snacks ping popped up at 15:00 and is on until 15:30
const AT = L.NOW + 65 * MIN;
const ping = (id, text, x) => ({ [fsKey(['notes', id])]: Object.assign({ text, tag: 'none', start: today, until: today, dows: [], tm: 900, removed: false, at: 1, by: 'sam', author: 'sam' }, x || {}) });
const SEED = Object.assign({}, ping('n1', 'Gaming room snacks: 2 platters to the gaming room by 15:15', { tm: 900 }));
// a second ping on at the same time, for the Who are you? shots (two pings at once)
const SEED2 = Object.assign({}, SEED, ping('n2', 'Walk-in door sticks. Push it shut until the fridge tech comes.', { tag: 'safety', tm: 900 }));
// the lock screen piece is for shared kitchen screens: the pass tablet and the section screens; a missed ping reaches phones too
const LOCK_SIZES = [[768, 1024, '768'], [1920, 1080, '1920']];
const SIZES = [[390, 844, '390'], [768, 1024, '768'], [1920, 1080, '1920']];
// Preview measurements: where the sign-in card sits, how tall the new piece is, and the prep lines a cook can see
// (tick boxes wholly above the Add a line dock), so taps and lines can be compared before and after
const measure = p => p.evaluate(() => {
  const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), h: Math.round(b.height) }; };
  const dock = document.querySelector('.nb-addline');
  const dt = dock ? dock.getBoundingClientRect().top : innerHeight, limit = dt > innerHeight / 2 ? dt : innerHeight;
  // one per line: the tick box (the words carry the same data-p)
  const ticks = new Set(Array.from(document.querySelectorAll('button[data-p="tick"].nb-box, [data-p="tick"][data-id]')).filter(b => { const x = b.getBoundingClientRect(); return x.height && x.top >= 0 && x.bottom <= limit; }).map(b => b.getAttribute('data-id'))).size;
  return { card: r('.p-card'), piece: r('.pv-box'), ticks };
});
const METRICS = [];

async function lay(p, d, html, where, cls) {
  await p.evaluate(a => {
    let st = document.getElementById('pv-style');
    if (!st) { st = document.createElement('style'); st.id = 'pv-style'; document.head.appendChild(st); }
    st.textContent = a.css;
    const box = document.createElement('div'); box.className = 'pv-box'; box.innerHTML = a.html;
    if (a.where === 'body') document.body.appendChild(box);
    else if (a.where && a.where.before) { const t = document.querySelector(a.where.before); t.parentNode.insertBefore(box, t); }
    else if (a.where && a.where.inside) document.querySelector(a.where.inside).appendChild(box);
    else if (a.where && a.where.afterText) { const t = Array.from(document.querySelectorAll('.st-row')).filter(r => (r.querySelector('.st-l') || {}).textContent === a.where.afterText)[0]; t.parentNode.insertBefore(box, t.nextSibling); }
    else { const t = document.querySelector((a.where && a.where.after) || '.p-card'); t.parentNode.insertBefore(box, t.nextSibling); }
    if (a.cls) document.documentElement.classList.add(a.cls);
    if (a.where && a.where.parentCls) box.parentNode.classList.add(a.where.parentCls);
  }, { css: d.css, html, where, cls: cls || '' });
  await L.settle(p, 200);
}

async function locked(b, w, h, hash, seed) {
  // Ann (a cook) signed in at 14:54 and has not touched it since, so the idle lock came at 15:04
  const p = await L.open(b, hash, { who: 'ann', touch: true, deviceMode: 'shared', width: w, height: h, clock: AT - 11 * MIN, wait: 1500, extra: seed || SEED });
  await p.clock.runFor(11 * MIN); await L.settle(p, 600);
  return p;
}

async function run(name) {
  const d = require(path.join(__dirname, name + '.cjs'));
  const b = await L.start();
  const only = process.env.ONLY || '';
  for (const [w, h, sz] of only ? [] : LOCK_SIZES) {
    for (const st of ['pin', 'who', 'home', 'quiet', 'fail']) {
      if (!d[st]) continue;
      const hash = st === 'home' ? '#/' : '#/prep';
      const p = await locked(b, w, h, hash, st === 'who' ? SEED2 : SEED);
      if (st === 'who') { const nm = await p.$('[data-p="who-change"]'); if (nm) { await nm.click(); await L.settle(p, 400); } }
      const part = d[st](sz);
      const before = await measure(p);
      if (part) { await lay(p, d, part.html, part.where, part.cls); await p.screenshot({ path: path.join(OUT, name + '-' + st + '-' + sz + '.png') }); METRICS.push({ design: name, state: st, width: sz, before, after: await measure(p) }); }
      await p.context().close();
    }
  }
  for (const [w, h, sz] of only ? [] : SIZES) {
    if (d.missed) {
      // Bo signs in at 15:40, after the ping's 30 minutes ran out while the screen was locked
      const p = await L.open(b, '#/prep', { who: 'bo', touch: true, deviceMode: 'shared', width: w, height: h, clock: AT + 35 * MIN, wait: 1500, extra: SEED });
      const part = d.missed(sz);
      const before = await measure(p);
      if (part) { await lay(p, d, part.html, part.where, part.cls); await p.screenshot({ path: path.join(OUT, name + '-missed-' + sz + '.png') }); METRICS.push({ design: name, state: 'missed', width: sz, before, after: await measure(p) }); }
      await p.context().close();
    }
  }
  if (d.setting) {
    // 14:25, before the ping is on, so the pings sheet does not cover Settings
    const p = await L.open(b, '#/settings', { admin: true, touch: false, deviceMode: 'shared', width: 1280, height: 1400, clock: AT - 40 * MIN, wait: 1500, extra: SEED });
    const part = d.setting('1280');
    if (part) { await lay(p, d, part.html, part.where, part.cls); await p.screenshot({ path: path.join(OUT, name + '-setting-1280.png'), fullPage: false }); }
    await p.context().close();
  }
  await b.close();
}

const serve = require(path.join(__dirname, '../../../tests/serve'));
serve.listen(8777, '127.0.0.1', async () => {
  try { for (const n of (process.argv.slice(2).length ? process.argv.slice(2) : ['a', 'b', 'c'])) await run(n); require('fs').writeFileSync(path.join(OUT, 'metrics-' + process.argv.slice(2).join('') + '.json'), JSON.stringify(METRICS, null, 1)); console.log('ok'); process.exit(0); }
  catch (e) { console.error(e); process.exit(1); }
});
