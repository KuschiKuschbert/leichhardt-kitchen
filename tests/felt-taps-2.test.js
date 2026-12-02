// Felt taps, round 2 (head chef, 1 Dec 2026, the service council's round 2, docs/felt-taps-options/brief.md): a new
// to-do flashes once and the flash leaves by itself; a guide's next step rises in, its Back and Next do not; a recipe
// opened from the list fades in and Back stays still; the supplier minus and plus take the shared press tint. The
// front of house wash and the new trip flash are checked in tests/fn-confirm-hold.test.js. Classes and words, not
// timing (docs/action-feedback.md, Tests). Synthetic data.
const L = require('./lib');
const { R, ok } = L.results();
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
(async () => {
  const b = await L.start();
  try {
    // ---- the chef to-do: a new job flashes once where it landed ----
    let p = await L.open(b, '#/todo', { who: 'sam', wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('[data-k="todo-text"]'), null, 6000);
    await p.fill('[data-k="todo-text"]', 'Book the hood clean');
    await L.tap(p, '[data-p="todo-save"]');
    await L.waitFor(p, () => [...document.querySelectorAll('.todo-row')].some(r => /Book the hood clean/.test(r.textContent)), null, 5000);
    const flashed = await p.evaluate(() => { const r = [...document.querySelectorAll('.todo-row')].find(x => /Book the hood clean/.test(x.textContent)); return r && r.classList.contains('is-flash') && /^-\d+ms$/.test(r.style.animationDelay); });
    ok(flashed, 'to-do: the new job flashes once where it landed, carried through redraws');
    await L.settle(p, 1800);
    ok(!(await p.$('.todo-row.is-flash')), 'to-do: the flash leaves by itself after 1.6 s, with no redraw needed');
    ok(p.errors.length === 0, 'to-do: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // ---- a guide, step by step: the new step's words rise in; Back and Next stay put ----
    p = await L.open(b, '#/guides', { who: 'ann', wait: 1500 });
    const card = await p.evaluate(() => [...document.querySelectorAll('a.g-card')].map(a => a.getAttribute('href')).find(Boolean));
    await p.evaluate(h => { location.hash = h; }, card); await L.settle(p, 900);
    const one = await p.$('[data-p="g-mode"][data-v="one"]');
    if (one) {
      await p.click('[data-p="g-mode"][data-v="one"]'); await L.settle(p, 400);
      ok(!(await p.$('.g-onetxt.lk-rise')), 'guide: the first step shown is drawn still');
      const nav = await p.$eval('.g-nav', e => Math.round(e.getBoundingClientRect().top));
      await p.click('.g-nav .btn.dark[data-p="g-step"]'); await L.settle(p, 60);
      ok(!!(await p.$('.g-onetxt.lk-rise')) && !(await p.$('.g-nav.lk-rise, .g-bar.lk-rise')), 'guide: Next step: the new step\'s words rise in, never the Back and Next bar or the step bar');
      await L.settle(p, 400);
      ok(await p.$eval('.g-nav', e => Math.round(e.getBoundingClientRect().top)) > 0 && nav > 0, 'guide: Back and Next are still on the screen');
    } else ok(false, 'guide: a guide with more than one step to page through');
    ok(p.errors.length === 0, 'guide: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // ---- a recipe opened from the list fades in; Back stays still ----
    p = await L.open(b, '#/recipes', { width: 390, wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('a.dish[href^="#/r/"], a.tile[href^="#/r/"]'), null, 6000);
    const watchFade = () => p.evaluate(() => { window.__faded = false; const t0 = performance.now(), go = () => { if (document.querySelector('#app .lk-fade-in')) __faded = true; if (performance.now() - t0 < 600) requestAnimationFrame(go); }; requestAnimationFrame(go); });
    const sawFade = async () => { await L.settle(p, 650); return p.evaluate(() => __faded); };
    await watchFade();
    await p.click('a.dish[href^="#/r/"], a.tile[href^="#/r/"]');
    await L.waitFor(p, () => /^#\/r\//.test(location.hash));
    ok(await sawFade(), 'recipe: a recipe opened from the list fades in');
    await L.settle(p, 400);
    // the fade's class goes once it has played, so the page Back leaves cannot still carry it (2 Dec 2026)
    ok(!(await p.$('#app .lk-fade-in')), 'recipe: the fade is gone once it has played');
    await watchFade();
    await p.goBack(); await L.waitFor(p, () => location.hash === '#/recipes');
    ok(!(await sawFade()), 'recipe: Back stays still');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await watchFade();
    await p.click('a.dish[href^="#/r/"], a.tile[href^="#/r/"]');
    await L.waitFor(p, () => /^#\/r\//.test(location.hash));
    ok(!(await sawFade()), 'recipe: with reduced motion it opens still');
    ok(p.errors.length === 0, 'recipe: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // ---- the supplier minus and plus take the shared press tint (a mouse press shows it in the headless browser) ----
    p = await L.open(b, '#/', { wait: 1200 });
    const tint = await p.evaluate(() => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'su-step-b'; b.textContent = '+'; document.body.appendChild(b);
      const t = getComputedStyle(b).transitionProperty; b.remove(); return t;
    });
    ok(/box-shadow/.test(tint), 'supplier minus and plus: in the press tint group (' + tint + ')');
    await p.context().close();
  } finally { await b.close(); }
  L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
