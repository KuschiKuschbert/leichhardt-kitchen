// The Easter egg uses the signed-in cook, today's game and one visible ladder.
// All the names and scores below belong to the stand-in kitchen.
const L = require('./lib');
const G = require('./game-round');
const { R, ok } = L.results();
const config = ['kitchens', L.PIN, 'config', 'main'].join('/');
const { key, game, tap, status, read, other } = G;
const calls = p => p.evaluate(() => __fake.bill.filter(r => r.path.includes('/gameDays/')));
const writes = p => p.evaluate(() => __fake.writes.flat().filter(r => r.path.includes('/gameDays/')));
const fits = p => p.locator('#kitchen-games').evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth + 1);
const board = (by, scores) => ({ by, scores });
const text = p => game(p, '.ladder li').allTextContents();
const ready = (p, value) => status(p, '.ladder', value);
const tab = (p, index) => tap(p, '[data-tab="' + index + '"]');
const menu = async p => { await G.reveal(p); await G.play(p); };

(async () => {
  const b = await L.start();
  async function check(title, options, run) {
    const p = await G.open(b, options);
    try {
      await run(p);
      ok(!(await L.overflow(p)) && !p.errors.length, title + ' fits without page errors ' + p.errors.join(', '));
    } catch (e) {
      ok(false, title + ' ' + e.message + ' ' + p.errors.join(', '));
    } finally { await p.context().close(); }
  }
  await check('Reveal and live scores', { extra: {
    [key('rush')]: board('sam', { sam: 15000, ann: 15000, bo: 500 }),
    [key('pairs')]: board('bo', { bo: 31750 }),
    [key('burger')]: board('ann', { ann: 61900 }),
    [key('fridge1')]: board('sam', { sam: 91100 }),
    [key('fridge18')]: board('ann', { ann: 80401 })
  } }, async p => {
    // The pressed button briefly scales to 97%. Measure the layout boxes independently of that animation.
    const layout = () => p.evaluate(() => JSON.stringify(['.mascot', '#rtitle', '.wall-date', '#hm-day', '#hm-with'].map(selector => {
      const el = document.querySelector(selector);
      return el && [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight];
    })));
    await p.locator('.mascot').waitFor();
    const before = await layout();
    await G.reveal(p, 3);
    ok(!await G.quip(p) && await G.hidden(p), 'Three mascot taps still give ordinary replay');
    const lines = new Set();
    for (let i = 4; i <= 6; i++) {
      await G.reveal(p, 1);
      const line = await G.quip(p);
      ok(line && !lines.has(line) && await G.hidden(p), 'Tap ' + i + ' reveals the next line of the joke with no Play or games');
      lines.add(line);
      ok(await layout() === before, 'Tap ' + i + ' leaves the mascot, greeting and Home cards in place');
    }
    await G.reveal(p, 1);
    ok(await p.isVisible('#kitchen-play') && !await G.quip(p) && !await p.isVisible('#kitchen-games') && await layout() === before,
      'The seventh tap clears the remark and reveals Play without moving Home or starting a game');
    await G.play(p);
    ok(await game(p, '[data-game]').count() === 3 && await fits(p), 'The three choices fit on the phone');
    ok(!(await calls(p)).length, 'Home, replay and the secret menu read no scores');
    await tap(p, '#scores');
    await ready(p, '15,000');
    const rows = await text(p);
    ok(rows.length === 3 && rows.slice(0, 2).every(r => /#1/.test(r)) && /#3.*Bo/.test(rows[2]), 'Two equal scores share first and Bo is third');
    ok(await game(p, 'li.you').filter({ hasText: 'Ann' }).count() === 1, 'The person signed in is highlighted');
    await other(p, key('rush'), board('bo', { bo: 72000, sam: 15000, ann: 15000 }));
    await ready(p, '72,000');
    ok(/Bo.*72,000/.test((await text(p))[0]), 'Another phone takes first place without a refresh');
    for (const [index, points, label] of [[1, '31,750', 'Pairs'], [2, '61,900', 'Burger'], [3, '91,100', 'Fridge']]) {
      await tab(p, index);
      await ready(p, points);
      ok((await text(p)).length === 1 && await fits(p), label + ' shows only its own score');
    }
    await game(p, '#number').selectOption({ label: '18' });
    await ready(p, '80,401');
    ok((await text(p)).length === 1 && (await calls(p)).at(-1).path === key('fridge18'), 'Order 18 has its own ladder');
    const cost = (await calls(p)).length;
    await other(p, G.fridge, board('sam', { sam: 100000 }));
    ok((await calls(p)).length === cost && /80,401/.test((await text(p))[0]), 'The previous order is no longer watched');
    await p.keyboard.press('Escape');
    await p.locator('#kitchen-games').waitFor({ state: 'detached' });
    await other(p, key('fridge18'), board('bo', { ann: 80401, bo: 97500 }));
    ok((await calls(p)).length === cost && await p.isVisible('.mascot'), 'Escape restores Home and stops board reads');
  });

  await check('Ten mascot jokes', {}, async p => {
    await p.locator('.mascot').waitFor();
    const first = await G.jokes(p, 5);
    await p.reload();
    await p.locator('.mascot').waitFor();
    first.push(...await G.jokes(p, 5));
    ok(G.fullSet(first), 'Ann sees all ten jokes once, even with a reload halfway through');
    const next = await G.jokes(p, 10);
    const sorted = draws => draws.map(lines => JSON.stringify(lines)).sort().join();
    ok(G.fullSet(next) && sorted(first) === sorted(next), 'After ten draws the same jokes return with their three lines in order');
    ok(first[9][0] !== next[0][0], 'The first joke after a shuffle is different from the last one');
    ok(await G.hidden(p) && !(await calls(p)).length, 'Interrupted jokes never open a game or read scores');
    // Reads can still return the last saved joke after storage fills up.
    await p.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === 'lk.mascot.ann') throw new Error('Storage full');
        return set.call(this, k, v);
      };
    });
    ok(G.fullSet(await G.jokes(p, 10)), 'The next ten stay different when the phone cannot save');
  });

  await check('Interrupted taps', {}, async p => {
    await G.reveal(p, 3);
    await p.clock.fastForward(2100);
    await G.reveal(p, 1);
    ok(!await G.quip(p) && await G.hidden(p), 'A two-second gap starts the early taps again');
    await G.reveal(p, 3);
    const interrupted = await G.quip(p);
    ok(!!interrupted, 'The first line arrives on the new fourth tap');
    await p.clock.fastForward(3100);
    ok(!await G.quip(p) && await G.hidden(p), 'A three-second gap clears the remark');
    await G.reveal(p, 4);
    const fresh = await G.quip(p);
    ok(fresh && fresh !== interrupted, 'An interruption after line one still uses up that joke');
    await p.clock.fastForward(2500);
    await G.reveal(p, 2);
    const last = await G.quip(p);
    ok(last && last !== fresh && await G.hidden(p), 'A pause shorter than three seconds keeps the joke going through tap six');
    await p.locator('.wall-date').tap();
    await G.reveal(p, 1);
    ok(!await G.quip(p) && await G.hidden(p) && !(await calls(p)).length, 'Tapping elsewhere cancels the reveal without reading the ladder');
    await G.reveal(p, 6);
    await p.clock.fastForward(12010);
    ok(!await G.quip(p) && await G.hidden(p), 'Play goes away after twelve seconds');
    await p.locator('.mascot').focus();
    for (let i = 0; i < 8; i++) await p.keyboard.down('Enter');
    await p.keyboard.up('Enter');
    ok(!await G.quip(p) && await G.hidden(p), 'Holding Enter cannot discover or open the games');
  });

  await check('Send and retry', { extra: { [G.fridge]: board('sam', { sam: 75000, bo: 50000 }) } }, async p => {
    await menu(p);
    await tap(p, '[data-game="C"]');
    await G.order(p);
    await tap(p, '#undo');
    ok(!await game(p, '#go').count() && !(await writes(p)).length, 'Undo on move seven never publishes the provisional score');
    await game(p, '.tile').nth(21).tap();
    await p.evaluate(() => { __fake.failReads = /gameDays/; });
    await tap(p, '#go');
    await status(p, '#post-state', /not sent/i);
    ok(!('ann' in (await read(p)).scores) && await game(p, '#retry-post').isVisible(), 'A failed send keeps the result and offers retry');
    await p.evaluate(() => { __fake.failReads = null; __fake.liteCommitDelay = 650; });
    await tap(p, '#retry-post');
    await status(p, '#post-state', /sending/i);
    await other(p, G.fridge, board('bo', { sam: 75000, bo: 82000 }));
    await status(p, '#post-state', /best/i);
    const first = await read(p);
    ok(first.by === 'ann' && first.scores.ann === 98113 && first.scores.sam === 75000 && first.scores.bo === 82000,
      'The confirmed score is Ann’s and preserves both teammates, including the later finish');
    ok((await writes(p)).length === 1 && Object.keys(first).sort().join() === 'by,scores', 'Only the result is written, without a name or game history');
    await tap(p, '#team-fold > summary');
    await ready(p, '98,113');
    ok((await text(p)).length === 3 && /Ann/.test((await text(p))[0]), 'The receipt opens the same live order');
    await other(p, G.fridge, board('sam', { ...first.scores, sam: 100000 }));
    await ready(p, '100,000');
    ok(/Sam/.test((await text(p))[0]), 'A later finish changes the receipt order too');
    await tap(p, '#team-fold > summary');
    await tap(p, '#again');
    await G.order(p);
    await tap(p, '#go');
    await status(p, '#post-state', /best/i);
    ok((await writes(p)).length === 1, 'An equal replay makes no duplicate write');
    await tap(p, '#versus');
    await game(p, '[data-rival]').first().tap();
    await G.order(p, true);
    await tap(p, '#go');
    await status(p, '#post-state', /guest round/i);
    ok((await writes(p)).length === 1 && (await read(p)).scores.ann === 98113, 'A guest’s perfect round cannot replace Ann’s score');
  });

  await check('Waiting and refused reads', { cold: 'gameDays', extra: { [key('rush')]: board('ann', { ann: 42300 }) } }, async p => {
    await menu(p);
    await tap(p, '#scores');
    await status(p, '#live-state', /offline|connecting/i);
    ok(!await game(p, '.no-score').count() && !await game(p, '.ladder li').count(), 'An empty cache is not an empty board');
    await p.evaluate(() => { __fake.warm(); });
    await ready(p, '42,300');
    await p.evaluate(() => { __fake.denyListen = /gameDays/; });
    await tab(p, 2);
    await status(p, '#live-state', /could not load/i);
    ok(!await game(p, '.no-score').count() && !await game(p, '.ladder li').count(), 'A refused read does not show another game’s scores or claim a first round');
    await p.evaluate(() => { __fake.denyListen = null; });
    await tap(p, '#retry-read');
    await game(p, '.no-score').waitFor();
    ok(await game(p, '#live-state').filter({ hasText: /live/i }).isVisible(), 'An empty board is confirmed after retry');
  });

  const cfg = L.seed()[config];
  const long = 'Bo <img id=bad> ' + 'M'.repeat(49);
  cfg.people.find(r => r.id === 'bo').name = long;
  await check('Midnight', { clock: Date.parse('2026-12-17T23:59:00+10:00'), extra: {
    [config]: cfg, [key('rush')]: board('bo', { bo: 56000 }), [key('rush', '2026-12-18')]: board('sam', { sam: 29500 })
  } }, async p => {
    await menu(p);
    await tap(p, '#scores');
    await ready(p, '56,000');
    ok((await text(p))[0].includes('Bo <img id=bad>') && !await game(p, '#bad').count() && await fits(p), 'A long kitchen name stays text and fits');
    await p.clock.fastForward(65000);
    await ready(p, '29,500');
    ok((await text(p)).length === 1 && !(await text(p))[0].includes('56,000'), 'At Queensland midnight the previous scores leave the screen');
  });

  await check('Daily lock', { clock: Date.parse('2026-12-17T03:59:00+10:00'), extra: { [key('rush')]: board('ann', { ann: 50000 }) } }, async p => {
    await menu(p);
    await tap(p, '#scores');
    await ready(p, '50,000');
    await p.clock.fastForward(90000);
    await L.waitFor(p, () => !LK_PREP.privateAccess() && !!LK_PREP.workLock());
    ok(!await p.locator('#kitchen-games').count(), 'The 04:00 lock removes the open game and all names');
  });
  for (const [label, options] of [
    ['Shared tablet', { width: 768, height: 1024, deviceMode: 'shared' }],
    ['Functions only', { width: 1920, height: 1080, extra: { [config]: { ...cfg, fnOnlyIds: ['ann'] } } }]
  ]) await check(label, options, async p => {
    await G.reveal(p, 3);
    for (let i = 4; i <= 7; i++) {
      await G.reveal(p, 1);
      ok(!await G.quip(p) && await G.hidden(p), label + ' keeps the Easter egg private on tap ' + i);
    }
    ok(!(await calls(p)).length, label + ' reads no scores');
  });
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
