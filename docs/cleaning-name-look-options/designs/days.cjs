/* The skeptic's question (round 1, B3): on a day with a section clean due, does the header count still match the Pack
   down count? Opens a cook's Cleaning page on each day of one week and reads the counts a cook sees. Also measures the
   states the reviewers could not see: a held tick (Not sent), a refused tick, and Extra large text on a long section
   name, with the first row's top before and after a tick (K2). Same harness and fixture as baseline.cjs.
     (cd <a checkout at the packet's commit> && node docs/cleaning-name-look-options/designs/days.cjs) */
const path = require('path'), fs = require('fs');
const F = require(path.join(process.cwd(), 'docs/cleaning-tracking-options/designs/frame.cjs'));
const OUT = path.join(__dirname, '..', 'baseline'), out = { days: {} };
const DAY = 86400000;
const pick = sec => new Function("const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); localStorage.setItem('lk.sec.ann', JSON.stringify({ d, sec: '" + sec + "', name: '" + sec + "', self: true, at: Date.now() }));");
const open = (clock, sec, o = {}) => F.L.open(F.browser(), '#/cleaning', { who: 'ann', width: 390, height: 844, base: F.base(), extra: F.cleaning, clock, wait: 1000, init: pick(sec), ...o })
  .then(async p => { await F.L.waitFor(p, () => { const pg = document.querySelector('.cln-page'); return pg && !/Loading cleaning/.test(pg.textContent); }); await F.fonts(p); await F.L.settle(p, 400); return p; });
const counts = p => p.evaluate(() => {
  const t = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
  const subs = [...document.querySelectorAll('.cln-mine .cln-station-list, .cln-own-clean .cln-station-list')].map(s => s.querySelector('h4').textContent.replace(/\s+/g, ' ').trim());
  return { header: t('.cln-page .cln-count') || t('.cln-page .nb-ph .cln-progress'), mine: subs, firstBox: Math.round((document.querySelector('.cln-page .nb-box') || { getBoundingClientRect: () => ({ top: -1 }) }).getBoundingClientRect().top) };
});
(async () => {
  await F.start();
  try {
    // Monday 30 November to Sunday 6 December 2026, 14:00 in the kitchen; a Grill cook and a Hot larder cook
    for (let i = 0; i < 7; i++) {
      const clock = F.WED + (i - 2) * DAY, name = new Date(clock + 10 * 36e5).toUTCString().slice(0, 3);
      for (const sec of ['grill', 'hot']) {
        const p = await open(clock, sec);
        out.days[name + ' ' + sec] = await counts(p);
        if (i === 0 && sec === 'grill') await p.screenshot({ path: path.join(OUT, 'cook-390-monday.png') });
        await p.context().close();
      }
    }
    // a held tick (Not sent) and a refused tick on the Grill cook's phone, Wednesday
    let p = await open(F.WED, 'grill');
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.click('.cln-mine .nb-box:not([disabled])'); await F.L.settle(p, 600);
    out.notSent = await p.evaluate(() => { const r = document.querySelector('.cln-mine .cln-row.is-pending, .cln-mine .cln-row[aria-busy], .cln-mine .is-pending'); return r ? r.innerText.replace(/\s+/g, ' ').trim().slice(0, 160) : 'no pending row'; });
    await p.screenshot({ path: path.join(OUT, 'cook-390-not-sent.png') });
    await p.context().close();
    p = await open(F.WED, 'grill');
    await p.evaluate(() => { __fake.mode = 'deny'; });
    await p.click('.cln-mine .nb-box:not([disabled])'); await F.L.settle(p, 1200);
    out.refused = await p.evaluate(() => [...document.querySelectorAll('.cln-mine .cln-row-error, .cln-mine .p-err, .p-toast')].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | ').slice(0, 200) || 'no refusal shown');
    await p.screenshot({ path: path.join(OUT, 'cook-390-refused.png') });
    await p.context().close();
    // Extra large text, the longest section name: the first row's top before and after a tick (K2)
    p = await open(F.WED, 'fry');
    await p.evaluate(() => document.documentElement.setAttribute('data-text', 'xlarge')); await F.L.settle(p, 400);
    const top = () => p.evaluate(() => { const r = document.querySelector('.cln-page .cln-row'); return r ? Math.round(r.getBoundingClientRect().top + scrollY) : -1; });
    const before = await top(), header = await counts(p);
    await p.screenshot({ path: path.join(OUT, 'cook-390-fry-xlarge.png') });
    const box = await p.$('.cln-page .nb-box:not([disabled])');
    if (box) { await box.click(); await F.L.waitFor(p, () => !LK_PREP.unsent()); await F.L.settle(p, 500); }
    out.xlargeFry = { header: header.header, firstRowTopBefore: before, firstRowTopAfter: await top(), ticked: !!box };
    await p.context().close();
  } finally { await F.stop(); }
  fs.writeFileSync(path.join(OUT, 'days.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(JSON.stringify(out, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
