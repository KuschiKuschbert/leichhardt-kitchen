/* Front of house pilot, council round 2 (13 Dec 2026, docs/foh-side-options/brief.md): the three designs laid over the
   book's own frame (top bar, tab bar, styles) on the click-test stand-in. A preview, never the live book: the designs
   replace the page after it draws and never change the book's code. Synthetic day, made-up jobs and people.
     node docs/foh-side-options/round2/study.cjs     from the repo root, click test packages installed (CHROME=... in a cloud session)
   Out: round2/previews/<design>/<view>-<width>.png and study.json (where the first job row starts, how many job rows
   show without scrolling above the tab bar, the page height and any sideways scroll). */
const path = require('path'), fs = require('fs'), ROOT = process.cwd(), DIR = path.join(ROOT, 'docs/foh-side-options/round2');
const L = require(path.join(ROOT, 'tests/lib')), server = require(path.join(ROOT, 'tests/serve'));
const VIEWS = { staff: [390, 768], 'staff-close': [768], vm: [390, 1280], todo: [390], edit: [390], setup: [390, 1280] };
const JS = d => fs.readFileSync(path.join(DIR, 'designs/common.js'), 'utf8') + '\n' + fs.readFileSync(path.join(DIR, 'designs', d + '.js'), 'utf8');
(async () => {
  const port = 20000 + Math.floor(Math.random() * 20000); await new Promise(r => server.listen(port, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + port + '/', b = await L.start(), SJ = path.join(DIR, 'previews/study.json');
  const out = process.env.ONLY && fs.existsSync(SJ) ? JSON.parse(fs.readFileSync(SJ, 'utf8')) : {};
  for (const d of (process.env.ONLY || 'a,b,c,m').split(',')) for (const [v, widths] of Object.entries(VIEWS)) for (const w of widths) {
    const p = await L.open(b, '#/todo', { base, who: 'sam', width: w, height: w === 1280 ? 800 : w === 768 ? 1024 : 844, touch: w !== 1280, wait: 1800 });
    await L.settle(p, 500);
    await p.evaluate(([js, view]) => { window.FOH_VIEW = view; (0, eval)(js); }, [JS(d), v]);
    await L.settle(p, 300);
    const m = await p.evaluate(() => {
      const tab = document.querySelector('.tabbar'), bottom = tab && getComputedStyle(tab).display !== 'none' ? tab.getBoundingClientRect().top : innerHeight;
      const rows = [...document.querySelectorAll('#prep-root .nb-row')].map(r => r.getBoundingClientRect());
      return { firstRow: rows.length ? Math.round(rows[0].top) : null, rowsSeen: rows.filter(r => r.top < bottom - 30).length, rows: rows.length,
        viewBottom: Math.round(bottom), pageHeight: document.documentElement.scrollHeight, sideways: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    const dir = path.join(DIR, 'previews', d); fs.mkdirSync(dir, { recursive: true });
    await p.screenshot({ path: path.join(dir, v + '-' + w + '.png') });
    out[d + '/' + v + '-' + w] = m; console.log(d, v, w, JSON.stringify(m));
    await p.context().close();
  }
  fs.writeFileSync(SJ, JSON.stringify(out, null, 1) + '\n');
  await b.close(); server.close(); process.exit(0);
})();
