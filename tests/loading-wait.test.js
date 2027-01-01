// The loading card's words and long wait (head chef, 24 Nov 2026, docs/loading-wait-options/brief.md). The roster and
// the kitchen settings are held back so the card stays up: it names the step, its rows breathe together from 1.5 s,
// carrying the breath on through a redraw, and past 8 s it says it is still waiting, with the rows at rest. Reduce
// motion keeps the words and stops the breathing. The test clock moves the time; synthetic data only.
const fs = require('fs');
const L = require('./lib');
const { R, ok } = L.results();

(async () => {
  const b = await L.start();
  try {
    const sdk = fs.readFileSync(__dirname + '/fake/firebase-firestore.js', 'utf8');
    const sub = '  const s = { ref, next, error: err, last: null, cold: cold(ref) };', del = 'function deliver(s) {';
    if (!sdk.includes(sub) || !sdk.includes(del)) throw new Error('The fixture must be able to hold the roster and the settings');
    // window.__hold names the documents to hold (a regex source); window.__let(source) lets the matching ones answer
    const held = sdk.replace(sub, sub + '\n  if (window.__hold && new RegExp(window.__hold).test(ref.path.join("/"))) { s.held = true; (window.__held = window.__held || []).push(s); }')
      .replace(del, del + '\n  if (s.held) return;') + '\nwindow.__let = src => (window.__held || []).forEach(s => { if (s.held && new RegExp(src).test(s.ref.path.join("/"))) { s.held = false; if (subs.has(s)) deliver(s); } });\n';
    // the card as it first showed, before the opening helper's own waits
    const init = 'window.__hold = "(login/roster|config/main)$"; new MutationObserver(function () { var c = document.querySelector("[data-wait]"); if (c && !window.__first) window.__first = { words: (c.querySelector(".ink-status") || {}).textContent || "", breathing: !!c.querySelector(".ink-skeleton.is-breathing") }; if (/You can read the book but not write/.test(document.body ? document.body.textContent : "")) window.__readOnly = true; }).observe(document, { childList: true, subtree: true });';
    const card = p => p.evaluate(() => {
      const c = document.querySelector('[data-wait]'), sk = c && c.querySelector('.ink-skeleton');
      const box = sk && sk.querySelector('.ink-skeleton-box');
      return c ? { words: (c.querySelector('.ink-status') || {}).textContent || '', breathing: !!(sk && sk.classList.contains('is-breathing')),
        phase: sk ? parseFloat(sk.style.getPropertyValue('--ink-phase')) : NaN, anim: box ? getComputedStyle(box).animationName : '',
        icon: (c.querySelector('.ink-status .ink-icon') || { dataset: {} }).dataset.state || '', statuses: c.querySelectorAll('[role="status"]').length, at: Date.now() } : null;
    });
    /* The page clock stands still from before the card first shows and moves only by runFor (24 Nov 2026). Running in
       real time, Playwright 1.48's clock (tests/package.json) put itself back after runFor(1600): the card was drawn at
       1.52 s, then again at 0.54 s, so it stopped breathing ("phase NaN", 2 of 36 runs at 10 at a time; the same fault as
       in tests/cooling-motion.test.js). still() stops it; until() moves it on 25 ms at a time until the page shows fn. */
    // pauseAt refuses a time already gone, and a busy runner can pass a few milliseconds between reading the clock and
    // pausing it: so 0.2 s ahead, and once more if that has gone too
    const still = async p => {
      for (let tries = 0; ; tries++) {
        try { await p.clock.pauseAt(await p.evaluate(() => Date.now()) + 200); break; } catch (e) { if (tries === 4) throw e; }
      }
      await L.settle(p, 100);
    };
    const until = async (p, fn, arg, ms) => { for (let t = 0; t <= ms; t += 25) { if (await p.evaluate(fn, arg)) return true; await p.clock.runFor(25); } return false; };

    // Opened on Recipes, then the Prep list: the card's own clock starts here, not during the opening helper's waits,
    // so a busy runner cannot reach the 8 s line before the checks below
    let p = await L.open(b, '#/recipes', { who: 'sam', wait: 100, fakeSDK: { 'firebase-firestore.js': held }, init });
    await still(p);
    await p.evaluate(() => { location.hash = '#/prep'; });
    await until(p, () => !!document.querySelector('[data-wait]'), null, 5000);
    let c = await p.evaluate(() => window.__first);
    ok(!!c && /Connecting to the kitchen book/.test(c.words) && !c.breathing, 'first: the card says it is connecting, the rows still ' + JSON.stringify(c));
    await p.clock.runFor(1600);
    await until(p, () => !!document.querySelector('[data-wait] .ink-skeleton.is-breathing'), null, 3000);
    const c1 = await card(p);
    ok(!!c1 && c1.breathing && c1.anim === 'ink-breathe-box' && c1.phase < -1.3 && c1.phase > -1.8, 'past 1.5 s: the rows breathe together, from where the wait began ' + JSON.stringify(c1));
    await p.clock.runFor(450);
    await p.evaluate(() => window.__let('login/roster$'));   // the roster answers: the sign-in carries on and the card is drawn again
    await until(p, () => /Getting today/.test((document.querySelector('[data-wait] .ink-status') || {}).textContent || ''), null, 5000);
    const c2 = await card(p);
    ok(!!c2 && /Getting today's prep list/.test(c2.words), 'then: it names the page\'s own list while the settings come ' + JSON.stringify(c2 && c2.words));
    // started again, the rows would rest for another 1.5 s and the 8 s line below would come about 2 s late
    ok(!!c2 && c2.breathing && c2.phase <= 0 && c2.phase > -1.8, 'a redraw carries the breath on instead of starting it again (phase ' + (c2 && c2.phase) + ')');
    await p.clock.runFor(6200);
    await until(p, () => /Still waiting/.test((document.querySelector('[data-wait] .ink-status') || {}).textContent || ''), null, 3000);
    const c3 = await card(p);
    ok(!!c3 && /Still waiting for an answer from the kitchen book\./.test(c3.words) && /You can use the recipes while you wait\./.test(c3.words), 'past 8 s: it says it is still waiting, and that the recipes work meanwhile ' + JSON.stringify(c3 && c3.words));
    ok(!!c3 && !c3.breathing && c3.icon === 'still' && c3.statuses === 1, 'past 8 s: the rows and the icon rest, one status line ' + JSON.stringify(c3));
    ok(await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}).some(x =>
      x.msg === 'Health: Slow kitchen load' && x.stack === 'settings' && x.page === '')),
    'a long, visible kitchen load leaves one safe health sample');
    await p.evaluate(() => window.__let('config/main$'));
    await until(p, () => [...document.querySelectorAll('.nb-row')].some(r => /Slice onions/.test(r.textContent)), null, 5000);
    ok(await p.evaluate(() => !document.querySelector('[data-wait]') && [...document.querySelectorAll('.nb-row')].some(r => /Slice onions/.test(r.textContent))), 'the list replaces the card once the settings are in');
    // Sam may add lines: between the roster and the settings no page is drawn from the roster alone (24 Nov 2026)
    ok(await p.evaluate(() => !window.__readOnly), 'between the roster and the settings the read-only notice never shows, not even for a frame');
    ok(p.errors.length === 0, 'no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // the same wait with a tab tapped halfway: the card carries on, so the sample is still left (review of #1212)
    p = await L.open(b, '#/recipes', { who: 'sam', wait: 100, fakeSDK: { 'firebase-firestore.js': held }, init });
    await still(p);
    await p.evaluate(() => { location.hash = '#/prep'; });
    await until(p, () => !!document.querySelector('[data-wait]'), null, 5000);
    await p.clock.runFor(4000);
    await p.evaluate(() => { location.hash = '#/orders'; });
    await p.clock.runFor(3500);
    ok(await p.evaluate(() => !!document.querySelector('[data-wait]') && !/Still waiting/.test(document.querySelector('[data-wait] .ink-status').textContent)), 'a tab tapped during the wait: before 8 s in all it has not said it is still waiting');
    await p.clock.runFor(900);   // 8.4 s in all: a wait counted again from the tap would only be at 4.4 s
    ok(await p.evaluate(() => /Still waiting/.test((document.querySelector('[data-wait] .ink-status') || {}).textContent || '')), 'a tab tapped during the wait: the 8 seconds count from the start, not from the tap');
    ok(await p.evaluate(() => location.hash === '#/orders' && Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}).filter(x => x.msg === 'Health: Slow kitchen load').length === 1),
      'a tab tapped during the wait still leaves the one slow load sample');
    await p.context().close();

    // reduce motion: the words still change, nothing breathes
    p = await L.open(b, '#/recipes', { who: 'sam', wait: 100, fakeSDK: { 'firebase-firestore.js': held }, init });
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await still(p);
    await p.evaluate(() => { location.hash = '#/orders'; });
    await until(p, () => !!document.querySelector('[data-wait]'), null, 5000);
    await p.clock.runFor(1600);
    await p.evaluate(() => window.__let('login/roster$'));
    await until(p, () => /Getting today/.test((document.querySelector('[data-wait] .ink-status') || {}).textContent || ''), null, 5000);
    c = await card(p);
    ok(!!c && /Getting today's order list/.test(c.words) && c.anim === 'none', 'reduce motion: the words name the order list and the rows do not move ' + JSON.stringify(c));
    ok(p.errors.length === 0, 'reduce motion: no page errors ' + p.errors.join(' | '));
    await p.context().close();
    // Today's team opened while the kitchen clock has no answer (1 Jan 2027): when the clock limit passes, the page
    // draws itself. With nobody signed in it used to stay on "Still waiting" until the person left and came back
    const slow = 'const f = window.fetch; window.fetch = function (u, o) { return o && o.method === "HEAD" ? new Promise(() => {}) : f.apply(this, arguments); };';
    for (const who of ['', 'sam']) {
      const name = who ? 'a chef signed in' : 'no name signed in';
      p = await L.open(b, '#/team', { who, wait: 100, init: slow });
      ok(await p.evaluate(() => !window.LK_TIME.ready() && !!document.querySelector('[data-wait]')), 'Today\'s team, ' + name + ': the card waits for the clock');
      await p.clock.runFor(11000);
      const drawn = await L.waitFor(p, () => !document.querySelector('[data-wait]'), null, 3000).then(() => true, () => false);
      const seen = await p.evaluate(() => ({ ready: window.LK_TIME.ready(), title: (document.querySelector('#rtitle') || {}).textContent || '', text: document.body.innerText.slice(0, 200) }));
      ok(drawn && seen.ready, 'Today\'s team, ' + name + ': past the clock limit the page replaces the card by itself ' + JSON.stringify(seen));
      ok(p.errors.length === 0, 'Today\'s team, ' + name + ': no page errors ' + p.errors.join(' | '));
      await p.context().close();
    }
  } catch (e) { console.error(e); process.exit(1); }
  await b.close();
  L.report(R);
})();
