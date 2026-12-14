/* The Cleaning page as it is today, for the third council on its name and look (15 Dec 2026).
     (cd <a checkout at the packet's commit> && node docs/cleaning-name-look-options/designs/baseline.cjs)
   Uses the harness of the results-by-section study (docs/cleaning-tracking-options/designs/frame.cjs): the
   click-test stand-in, the book's own job lists under four made-up sections, the click tests' made-up people,
   Wednesday 2 December 2026 at 14:00. Writes pictures and baseline.json into ../baseline. Nothing is saved and no
   application file changes. */
const path = require('path'), fs = require('fs');
const F = require(path.join(process.cwd(), 'docs/cleaning-tracking-options/designs/frame.cjs'));
const OUT = path.join(__dirname, '..', 'baseline'), out = {};
fs.mkdirSync(OUT, { recursive: true });
const SIZES = { 390: [390, 844], 768: [768, 1024], 1280: [1280, 800], 1920: [1920, 1080] };

// what a person sees on the opening screen: rows fully in view above the tab bar, where the first tick box sits,
// how long the page is, what is written above the first job and what is loud (orange or handwritten)
const look = p => p.evaluate(() => {
  const vh = innerHeight, page = document.querySelector('.cln-page');
  const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const rows = [...page.querySelectorAll('.cln-row')].filter(vis);
  const bars = [...document.querySelectorAll('nav, .tabbar')].map(n => n.getBoundingClientRect()).filter(b => b.height > 0 && b.top > vh / 2 && b.bottom >= vh - 2), barTop = bars.length ? Math.min(...bars.map(b => b.top)) : vh;
  const inView = rows.filter(r => { const b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= barTop; });
  const box = [...page.querySelectorAll('.nb-box')].filter(vis)[0];
  const boxTop = box ? Math.round(box.getBoundingClientRect().top) : null;
  const lines = [...page.querySelectorAll('.cln-line')].filter(vis), linesInView = lines.filter(r => { const b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= barTop; });
  // the words above the first tick box, as a person reads them
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT), above = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (!t || !n.parentElement || !vis(n.parentElement)) continue; const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (box && b.top < box.getBoundingClientRect().top - 2) above.push(t); }
  // loud things on the opening screen: orange text or the handwritten face, larger than body text
  const loud = [...page.querySelectorAll('*')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).filter(e => { const b = e.getBoundingClientRect(); return b.top < barTop && b.bottom > 0; }).map(e => { const s = getComputedStyle(e); return { t: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), hand: /Caveat/i.test(s.fontFamily), orange: (() => { const m = s.color.match(/\d+/g); return m && +m[0] > 180 && +m[1] < 140 && +m[2] < 80; })(), size: parseFloat(s.fontSize) }; }).filter(x => x.orange || x.hand);
  const heads = [...page.querySelectorAll('h2, h3, h4, .cln-line-name')].filter(h => vis(h) && h.getBoundingClientRect().top >= 0 && h.getBoundingClientRect().bottom <= barTop).map(h => h.textContent.replace(/\s+/g, ' ').trim().slice(0, 50));
  return { rowsDrawn: rows.length, rowsInView: inView.length, foldLines: lines.length, foldLinesInView: linesInView.length, firstBoxTop: boxTop, pageHeight: document.documentElement.scrollHeight, screensLong: Math.round(document.documentElement.scrollHeight / vh * 10) / 10,
    sideways: document.documentElement.scrollWidth > innerWidth, aboveFirstBox: above, handwrittenOrOrangeInView: loud.length, loudSample: loud.slice(0, 12), headingsInView: heads };
});

// the phone tab bar with another word in place of Cleaning: does it fit on one line
const tabFit = (p, word) => p.evaluate(w => {
  const a = [...document.querySelectorAll('a[href="#/cleaning"]')].filter(x => x.getClientRects().length && x.getBoundingClientRect().top > innerHeight - 140)[0]; if (!a) return null;
  const label = [...a.querySelectorAll('*')].concat([a]).find(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())); if (!label) return null;
  const node = [...label.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); node.textContent = w;
  const lh = parseFloat(getComputedStyle(label).lineHeight) || 16;
  return { word: w, oneLine: label.getBoundingClientRect().height < lh * 1.6, labelWidth: Math.round(label.scrollWidth), tabWidth: Math.round(a.getBoundingClientRect().width), clipped: label.scrollWidth > label.clientWidth + 1 };
}, word);

const NAMES = ['Cleaning', 'Clean down', 'Clean', 'Pack down', 'Close', 'Clean & close', 'Clean up', 'Night clean', 'Jobs', 'Checklist'];

(async () => {
  await F.start();
  try {
    // Ann, a cook on Grill: her phone and the kitchen tablet
    for (const w of [390, 768]) {
      const p = await F.cook(w); await p.setViewportSize({ width: SIZES[w][0], height: SIZES[w][1] }); await F.L.settle(p, 500);
      out['cook-' + w] = await look(p); await p.screenshot({ path: path.join(OUT, 'cook-' + w + '.png') });
      await p.screenshot({ path: path.join(OUT, 'cook-' + w + '-full.png'), fullPage: true });
      if (w === 390) {
        // one plain tick on her phone: taps to the first job done
        const before = await p.evaluate(() => document.querySelectorAll('.cln-page [aria-pressed="true"]').length);
        await p.click('.cln-page .nb-box:not([disabled])'); await F.L.waitFor(p, () => !LK_PREP.unsent()); await F.L.settle(p, 300);
        out.cookTickTaps = (await p.evaluate(() => document.querySelectorAll('.cln-page [aria-pressed="true"]').length)) > before ? 1 : 'opened checks';
        await p.screenshot({ path: path.join(OUT, 'cook-390-ticked.png') });
        // a mate's section: open one line of Rest of the kitchen
        const line = await p.$('.cln-line-toggle'); if (line) { await line.click(); await F.L.settle(p, 400); await p.screenshot({ path: path.join(OUT, 'cook-390-line-open.png') }); out.mateLineOpenTaps = 1; }
        out.tabs = {};
        for (const [vw, text] of [[360, ''], [390, ''], [390, 'xlarge']]) {
          await p.evaluate(t => t ? document.documentElement.setAttribute('data-text', t) : document.documentElement.removeAttribute('data-text'), text);
          await p.setViewportSize({ width: vw, height: 844 }); await F.L.settle(p, 300);
          const k = vw + (text ? '-' + text : ''); out.tabs[k] = [];
          for (const word of NAMES) out.tabs[k].push(await tabFit(p, word));
        }
      }
      await p.context().close();
    }
    // a section screen: 1920 x 1080, touch, shared, set to Grill. Ann signs in, once on Grill, once on Pans
    const station = async picked => {
      const p = await F.L.open(F.browser(), '#/cleaning', { who: 'ann', width: 1920, height: 1080, touch: true, base: F.base(), extra: F.cleaning, clock: F.WED, wait: 1000, deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' },
        init: new Function("const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); localStorage.setItem('lk.sec.ann', JSON.stringify({ d, sec: '" + picked + "', name: '" + picked + "', self: true, at: Date.now() }));") });
      await F.L.waitFor(p, () => { const pg = document.querySelector('.cln-page'); return pg && !/Loading cleaning/.test(pg.textContent); });
      await F.fonts(p); await F.L.settle(p, 500); return p;
    };
    for (const [name, picked] of [['station-1920', 'grill'], ['station-1920-pans-cook', 'pans']]) {
      const p = await station(picked);
      out[name] = await look(p); await p.screenshot({ path: path.join(OUT, name + '.png') });
      if (name === 'station-1920') {
        // a plain tick on a shared screen: the box, then Who did this if the book asks (Others... when the person is not listed first)
        let taps = 1; await p.click('.cln-page .nb-box:not([disabled])'); await F.L.settle(p, 800);
        if (await p.locator('#cln-worker-sheet').count()) {
          await p.screenshot({ path: path.join(OUT, 'station-1920-who.png') });
          if (!(await p.locator('#cln-worker-sheet [data-cln-person="ann"]').isVisible())) { taps++; await p.click('[data-cln-picker="others"]'); }
          await p.click('#cln-worker-sheet [data-cln-person="ann"]'); taps++;
        } else out.stationOpened = await p.evaluate(() => (document.querySelector('.sheet') || {}).className || 'no sheet');
        await F.L.waitFor(p, () => !LK_PREP.unsent()); out.stationPlainTickTaps = taps;
      }
      await p.context().close();
    }
    // the head chef (Sam): the page he opens first, at a phone, a laptop and the section screen size
    for (const w of [390, 1280, 1920]) {
      const p = await F.L.open(F.browser(), '#/cleaning', { who: 'sam', width: SIZES[w][0], height: SIZES[w][1], base: F.base(), extra: F.cleaning, clock: F.WED, wait: 1000 });
      await F.L.waitFor(p, () => { const pg = document.querySelector('.cln-page'); return pg && !/Loading cleaning/.test(pg.textContent); });
      await F.fonts(p); await F.L.settle(p, 500);
      out['chef-' + w] = await look(p); await p.screenshot({ path: path.join(OUT, 'chef-' + w + '.png') });
      out['chef-' + w].views = await p.evaluate(() => [...document.querySelectorAll('.cln-page [data-cln="today"], .cln-page [data-cln="week"], .cln-page [data-cln="setup"], .cln-page .nav-step')].map(b => b.textContent.trim()));
      await p.context().close();
    }
  } finally { await F.stop(); }
  fs.writeFileSync(path.join(OUT, 'baseline.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(JSON.stringify(out, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
