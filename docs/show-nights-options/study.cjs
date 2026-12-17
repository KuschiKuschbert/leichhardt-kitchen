/* Show nights, council round 2 (17 Dec 2026, docs/show-nights-options/brief.md): today's Functions and events and
   Today's team on the click-test stand-in, and each design (designs/a.js, b.js, c.js and the mix m.js over designs/common.js; now.js is today's card from the same shows) laid over
   them. A preview, never the live book: the designs redraw the Events at the hotel card (and the week strip's words)
   after the page draws, and never change the book's code.
     node docs/show-nights-options/study.cjs     from the repo root (ONLY=b retakes one design), click test packages
                                                  installed (CHROME=... in a cloud session)
   Out: previews/<design>/<view>-<width>.png at deviceScaleFactor 1 and previews/study.json: where Service view and the
   card start and end, how many event lines show without scrolling, and any sideways scroll. Synthetic data: today at
   14:00, a function on today (Club lunch), a show tonight, Ann (cook) on Functions and events, Sam (sous chef) on
   Today's team, Fay (front of house) on the 1920 screen. */
const path = require('path'), fs = require('fs'), ROOT = process.cwd(), DIR = path.join(ROOT, 'docs/show-nights-options');
const L = require(path.join(ROOT, 'tests/lib')), server = require(path.join(ROOT, 'tests/serve'));
const F = require(path.join(ROOT, 'tests/proofs/fn-events.proof.js'));
const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW));
const DESIGNS = (process.env.ONLY || 'now,a,b,c,m').split(',');
// views: fn (as opened), fn-open (the card opened by a tap on a phone), fn-season (scrolled to the shows ahead), team-week
const VIEWS = { fn: [390, 768, 1920], 'fn-open': [390], 'fn-season': [390, 1920], 'fn-cancel': [390], 'team-week': [390, 1920] };
const JS = d => d === 'today' ? '' : fs.readFileSync(path.join(DIR, 'designs/common.js'), 'utf8') + '\n' + fs.readFileSync(path.join(DIR, 'designs', d + '.js'), 'utf8');
(async () => {
  const port = 20000 + Math.floor(Math.random() * 20000); await new Promise(r => server.listen(port, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + port + '/', b = await L.start();
  const file = path.join(DIR, 'previews/study.json'), out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const d of DESIGNS) for (const [v, widths] of Object.entries(VIEWS)) for (const w of widths) {
    if (v === 'team-week' && !['now', 'c'].includes(d)) continue;   // only C changes Today's team
    if (v === 'fn-cancel' && d !== 'm') continue;   // the mix only: tonight's show cancelled, on the closed line
    const team = v === 'team-week', who = team ? 'sam' : w === 1920 ? 'fay' : 'ann';
    const extra = F.fixture(L);
    // the live card's own record for the 14 days, so "today" shows the book as it is; the designs redraw from designs/common.js
    const p = await L.open(b, team ? '#/team' : '#/fn', { base, who, extra, width: w, height: w === 1920 ? 1080 : w === 768 ? 1024 : 844,
      touch: true, deviceMode: w === 1920 ? 'shared' : undefined, wait: 2200 });
    await L.settle(p, 500);
    if (team) { await p.click('[data-p="tm-date-toggle"]').catch(() => {}); await L.settle(p, 300); }
    await p.evaluate(t => { window.SN_TODAY = t; }, today);
    if (d !== 'today') await p.evaluate(([js, view]) => { window.SN_VIEW = view; (0, eval)(js); if (window.SN_DRAW) window.SN_DRAW(view); }, [JS(d), v]);
    await L.settle(p, 200);
    // fn-open: a tap on the card's closed line (and Next week) on a phone; fn-season: every fold open, the shows ahead in view
    if (v === 'fn-open' || v === 'fn-season') await p.evaluate(all => { document.querySelectorAll('.ev-card details').forEach(x => { if (all || !/sn-keep|sn-more/.test(x.className)) x.open = true; }); }, v === 'fn-season');
    await L.settle(p, 200);
    if (v === 'fn-season') await p.evaluate(() => { const s = document.querySelector('.sn-season') || document.querySelector('#ev-next') || document.querySelector('.ev-card'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 70); });
    else if (v === 'fn-open') await p.evaluate(() => { const s = document.querySelector('.ev-card'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 70); });
    else await p.evaluate(() => window.scrollTo(0, 0));
    await L.settle(p, 200);
    const m = await p.evaluate(() => {
      const r = e => e ? Math.round(e.getBoundingClientRect().top) : null;
      const sv = [...document.querySelectorAll('a, button')].find(e => /^Service view$/.test(e.textContent.trim()));
      const card = document.querySelector('.ev-card'), tab = document.querySelector('.tabbar');
      const bottom = tab && getComputedStyle(tab).display !== 'none' ? tab.getBoundingClientRect().top : innerHeight;
      const rows = [...document.querySelectorAll('.ev-card li')].filter(e => e.offsetParent);
      return { serviceView: r(sv), cardTop: r(card), cardBottom: card ? Math.round(card.getBoundingClientRect().bottom) : null,
        rowsSeen: rows.filter(e => { const b = e.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= bottom; }).length, rowsAll: rows.length,
        viewBottom: Math.round(bottom), sideways: document.documentElement.scrollWidth > innerWidth + 1, errors: 0 };
    });
    m.errors = p.errors.length;
    const dir = path.join(DIR, 'previews', d); fs.mkdirSync(dir, { recursive: true });
    const png = path.join(dir, v + '-' + w + '.png');
    await p.screenshot({ path: png });
    out[d + '/' + v + '-' + w] = m; console.log(d, v, w, JSON.stringify(m));
    await p.context().close();
  }
  fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
  await b.close(); server.close(); process.exit(0);
})();
