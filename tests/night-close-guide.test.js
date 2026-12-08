// The bundled guide "Night close, step by step" (4 Dec 2026): under Opening and closing, found by its words, one picture of
// the close's screen per step that travels with the book, no reads, on no recipe card, read only for the admin.
const L = require('./lib');
const { R, ok } = L.results();
(async () => {
  const b = await L.start();
  const ID = 'lk-night-close', CARD = '.g-card[href="#/guides/' + ID + '"]';
  for (const width of [390, 768, 1280]) {
    const p = await L.open(b, '#/guides', { who: 'ann', width, wait: 1000 });
    ok(await p.locator('.g-grp[aria-label="Opening and closing"] ' + CARD).count() === 1, 'night close guide: listed under Opening and closing at ' + width);
    for (const q of ['night close', 'pack down', 'end of night']) {
      await p.fill('#g-q', q);
      await L.waitFor(p, (c) => !!document.querySelector(c), CARD);
      ok(await p.locator(CARD).count() === 1, 'night close guide: search "' + q + '" finds it at ' + width);
    }
    await p.click(CARD);
    await p.waitForSelector('.g-doc .g-pgb img');
    ok(await p.locator('.g-ol > li').count() === 7, 'night close guide: seven written steps at ' + width);
    ok(await p.locator('.g-pg').count() === 7, 'night close guide: seven pictures of the screen at ' + width);
    await L.waitFor(p, () => [...document.querySelectorAll('.g-pg img')].every(i => i.complete && i.naturalWidth === 780));
    ok(await p.evaluate(() => [...document.querySelectorAll('.g-pg img')].every(i => i.naturalWidth === 780 && i.naturalHeight === 1688)), 'night close guide: every picture loads at 780 x 1688 at ' + width);
    const text = await p.locator('.g-doc').innerText();
    ok(/Pack down/.test(text) && /Record done/.test(text) && /Finish section close/.test(text) && !/\[/.test(text) && !/—/.test(text), 'night close guide: the steps name the close\'s own buttons, nothing to confirm, no em dash at ' + width);
    ok(await p.locator('.g-rchip').count() === 0, 'night close guide: on no recipe card at ' + width);
    ok(await p.locator('[data-p="g-change"]').count() === 0 && await p.locator('.g-doc a[download]').count() === 0, 'night close guide: bundled, outside upload editing, no PDF at ' + width);
    await p.click('[data-p="g-mode"][data-v="one"]');
    await L.waitFor(p, () => !!document.querySelector('.g-onepg img'));
    ok(/night-close-1\.png$/.test(await p.getAttribute('.g-onepg img', 'src')), 'night close guide: step by step opens on the first picture at ' + width);
    ok(!(await L.overflow(p)), 'night close guide: no sideways scroll at ' + width);
    ok(await p.evaluate((id) => !window.__fake.readLog.some(k => k.indexOf('guides/' + id) >= 0), ID), 'night close guide: no guide database reads at ' + width);
    if (width === 390) await p.screenshot({ path: __dirname + '/shots/night-close-guide-phone.png', fullPage: true });
    await p.goto(L.BASE + '#/r/rice'); await L.settle(p, 600);
    ok(await p.locator('#r-guides a[href="#/guides/' + ID + '"]').count() === 0, 'night close guide: not on a recipe card at ' + width);
    ok(p.errors.length === 0, 'night close guide: no browser errors at ' + width);
    await p.context().close();
  }
  const admin = await L.open(b, '#/guides/' + ID, { admin: true, who: '', wait: 800 });
  ok(await admin.locator('.g-pg').count() === 7 && await admin.locator('[data-p="g-change"]').count() === 0, 'night close guide: admin reads it without an editing action');
  await admin.context().close();
  const locked = await L.open(b, '#/guides/' + ID, { who: '', wait: 800 });
  ok(await locked.locator('.g-doc').count() === 0, 'night close guide: personal login boundary stays');
  await locked.context().close();
  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
