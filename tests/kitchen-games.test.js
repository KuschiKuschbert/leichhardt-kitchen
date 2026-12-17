// The Easter egg uses the signed-in cook, today's game and one visible ladder.
// All the names and scores below belong to the stand-in kitchen.
const L = require('./lib');
const G = require('./game-round');
const { R, ok } = L.results();
const config = ['kitchens', L.PIN, 'config', 'main'].join('/');
const { key, game, tap, status, read, other, counted, noCounts, noActivityReads, activity } = G;
const daily = G.daily();
const ann = { mascot: 7, games: 0, jokes: 1, unlocks: 1, visits: 1, rounds: 0 };
const sam = { mascot: 14, games: 12, jokes: 2, unlocks: 2, visits: 2, rounds: 1 };
const team = { by: 'sam', people: { ann, sam } };
const calls = p => p.evaluate(() => __fake.bill.filter(r => r.path.includes('/boards/')));
const writes = p => p.evaluate(() => __fake.writes.flat().filter(r => r.path.includes('/boards/')));
const quiet = p => p.evaluate(() => !__fake.reads.some(k => k.includes('/gameDays/')) &&
  ![...__fake.bill, ...__fake.refused, ...__fake.writes.flat()].some(r => r.path.includes('/gameDays/')));
const tallyWrites = p => p.evaluate(k => __fake.writes.flat().filter(r => r.path === k).length, daily);
const tallyReads = p => p.evaluate(k => __fake.bill.filter(r => r.path === k && r.kind.startsWith('listen')).length, daily);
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
    [daily]: { by: 'sam', people: { sam } },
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
    ok(await G.clear(p) && await G.hidden(p), 'Three mascot taps still give ordinary replay');
    const lines = new Set();
    for (let i = 4; i <= 6; i++) {
      await G.reveal(p, 1);
      const line = await G.quip(p);
      ok(line && !lines.has(line) && await G.hidden(p), 'Tap ' + i + ' reveals the next line of the joke with no Play or games');
      lines.add(line);
      ok(await layout() === before, 'Tap ' + i + ' leaves the mascot, greeting and Home cards in place');
    }
    await G.reveal(p, 1);
    ok(await p.isVisible('#kitchen-play') && await G.clear(p) && !await p.isVisible('#kitchen-games') && await layout() === before,
      'Tap seven removes the joke and reaction and reveals Play without moving Home or starting a game');
    ok(await quiet(p), 'Home and all seven taps read and write nothing for the games');
    await G.play(p);
    ok(await game(p, '[data-game]').count() === 3 && await fits(p), 'The three choices fit on the phone');
    ok(await G.named(p, 'Ann') && await noCounts(p), 'Ann sees her own menu with no activity counts');
    await counted(p, 'mascot', 7);
    const saved = await read(p, daily);
    ok(await tallyWrites(p) === 1 && saved.by === 'ann' && Object.keys(saved).sort().join() === 'by,people' &&
      Object.keys(saved.people.ann).length === 6 && Object.entries(ann).every(([k, n]) => saved.people.ann[k] === n) &&
      saved.people.sam.mascot === 14, 'Play saves Ann’s six counters in one write and keeps Sam’s taps');
    ok(await noActivityReads(p), 'The game does not ask for the staff activity record');
    await tap(p, '#player');
    const option = game(p, '[data-player][aria-pressed="false"]').first();
    const nickname = await option.locator('span').innerText();
    await option.tap();
    await counted(p, 'games', 2);
    ok(await tallyWrites(p) === 2, 'Both nickname taps reach Ann’s record together on return to the menu');
    await tap(p, '#back');
    await p.locator('#kitchen-games').waitFor({ state: 'detached' });
    await counted(p, 'games', 3);
    ok(await tallyWrites(p) === 3, 'Leaving the menu sends the final tap once');
    await menu(p);
    await counted(p, 'mascot', 14);
    ok(await G.named(p, 'Ann') && await game(p, '#player').filter({ hasText: nickname }).isVisible() && await noCounts(p),
      'The challenge nickname survives a return Home without exposing tap counts');
    ok(!(await calls(p)).length && await noActivityReads(p), 'The menu reads neither scores nor staff activity');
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
    ok(G.fullSet(first), 'All ten jokes get their own three reactions, even with a reload halfway through');
    const next = await G.jokes(p, 10);
    const sorted = draws => draws.map(lines => JSON.stringify(lines)).sort().join();
    ok(G.fullSet(next) && sorted(first) === sorted(next), 'After ten draws the same jokes return with their three lines in order');
    ok(first[9].reaction !== next[0].reaction, 'The first joke after a shuffle is different from the last one');
    ok(await G.hidden(p) && await noActivityReads(p) && !(await calls(p)).length, 'Interrupted jokes never open a game or read activity');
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

  await check('Unfinished reveal', {}, async p => {
    await G.reveal(p, 4);
    await p.locator('.wall-date').tap();
    await p.clock.runFor(3200);
    ok(await quiet(p), 'An interrupted joke does not send individual taps');
    await p.clock.runFor(2200);
    await counted(p, 'mascot', 4);
    const record = (await read(p, daily)).people.ann;
    ok(record.jokes === 1 && !record.visits && !record.unlocks && await tallyWrites(p) === 1 && await noActivityReads(p),
      'After five quiet seconds one batch records four taps and a joke without a visit');
  });

  await check('Interrupted taps', {}, async p => {
    await G.reveal(p, 3);
    await p.clock.fastForward(2100);
    await G.reveal(p, 1);
    ok(await G.clear(p) && await G.hidden(p), 'A two-second gap starts the early taps again');
    await G.reveal(p, 2);
    const start = await G.frame(p, true);
    const interrupted = await G.quip(p);
    await p.clock.runFor(230);
    const middle = await G.frame(p);
    await p.clock.runFor(290);
    const end = await G.frame(p);
    ok(interrupted && start?.phase === '0' && end?.phase === '4' && start.art && middle?.art && end.art &&
      (start.art !== middle.art || middle.art !== end.art) &&
      await p.locator('.mascot canvas').count() === 2, 'Tap four animates a separate drawing over the ordinary mascot');
    await p.clock.fastForward(3100);
    ok(await G.clear(p) && await p.isVisible('.mascot canvas') && await G.hidden(p), 'A three-second gap restores the ordinary mascot');
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await G.reveal(p, 3);
    const still = await G.frame(p, true);
    const fresh = await G.quip(p);
    ok(still?.phase === '4' && !!still.art, 'Reduced motion shows the final pose straight away');
    ok(fresh && fresh !== interrupted, 'An interruption after line one still uses up that joke');
    await p.clock.fastForward(2500);
    await G.reveal(p, 2);
    const last = await G.quip(p);
    ok(last && last !== fresh && await G.hidden(p), 'A pause shorter than three seconds keeps the joke going through tap six');
    await p.locator('.wall-date').tap();
    await G.reveal(p, 1);
    ok(await G.clear(p) && await G.hidden(p) && await noActivityReads(p), 'Tapping elsewhere clears the reaction without reading activity');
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
    await counted(p, 'mascot', 7);
    await tap(p, '[data-game="C"]');
    await other(p, daily, team);
    await G.order(p);
    ok(await noActivityReads(p) && await tallyWrites(p) === 1, 'Seven moves make no extra writes and never read staff activity');
    await tap(p, '#undo');
    ok(!await game(p, '#go').count() && !(await writes(p)).length, 'Undo on move seven never publishes the provisional score');
    await game(p, '.tile').nth(21).tap();
    await p.evaluate(() => { __fake.failReads = /\/boards\//; });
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
    await counted(p, 'rounds', 2);
    const completed = await read(p, daily);
    ok(completed.people.sam.mascot === 14 && completed.people.ann.games > 7 && await tallyWrites(p) === 3,
      'Each round sends one batch including the moves and preserves the other phone’s contribution');
    await tap(p, '#versus');
    ok(await game(p, 'main').filter({ hasText: /still signed in to the Kitchen Book/i }).isVisible(),
      'The cook sees that the Kitchen Book stays signed in before choosing a guest');
    await game(p, '[data-rival]').first().tap();
    await p.clock.fastForward(6000);
    ok(await tallyWrites(p) === 3, 'A guest can pause to read the order without sending a batch');
    await other(p, daily, { by: 'sam', people: { ...completed.people, sam: { ...sam, games: 13 } } });
    await G.order(p, true);
    await tap(p, '#go');
    await status(p, '#post-state', /guest round/i);
    ok((await writes(p)).length === 1 && (await read(p)).scores.ann === 98113, 'A guest’s perfect round cannot replace Ann’s score');
    ok(await noActivityReads(p) && await tallyWrites(p) === 3, 'A guest turn neither watches nor updates staff activity');
    await tap(p, '#choose');
    ok((await read(p, daily)).people.ann.rounds === 2 && await noCounts(p), 'Only Ann’s two rounds count, and neither total appears in the games');
  });

  await check('Two devices for one cook', {}, async p => {
    await p.locator('.mascot').waitFor();
    const result = await p.evaluate(async ({ day, path }) => {
      const session = LK_PREP.gameSession();
      __fake.deny = /\/boards\//;
      // The other device wins between the transaction read and the server's refusal.
      __fake.server = { [path]: { by: 'ann', scores: { ann: 75000 } } };
      const higher = await session.post(day, 'burger', 50000);
      __fake.server[path] = { by: 'sam', scores: { ann: 25000, sam: 100000 } };
      const refused = await session.post(day, 'burger', 50000).then(() => false, e => e.code === 'permission-denied');
      return { higher, refused };
    }, { day: G.day, path: key('burger') });
    ok(result.higher === 75000 && result.refused, 'Only a confirmed higher best for the same cook settles a refused score');
  });

  await check('Slow game sends', {}, async p => {
    await p.evaluate(() => { __fake.liteCommitDelay = 20000; });
    await G.reveal(p, 1);
    await p.clock.runFor(5300);
    ok(await p.evaluate(() => !LK_PREP.unsent()), 'A delayed mascot count stays out of unsent kitchen work');
    const free = await p.evaluate(day => {
      const session = LK_PREP.gameSession();
      session.post(day, 'rush', 75).catch(() => {});
      return !LK_PREP.unsent() && LK_PREP.signOut() && !session.valid();
    }, G.day);
    ok(free, 'A delayed score and mascot tap still let the cook sign out');
  });

  for (const code of ['unavailable', 'cancelled']) await check('Lost tally answer ' + code, {}, async p => {
    await p.evaluate(error => { __fake.lose = /gameDays/; __fake.loseCode = error; }, code);
    await menu(p);
    await L.waitFor(p, path => __fake.dump()[path]?.people?.ann?.visits >= 1, daily);
    await p.evaluate(() => { __fake.lose = null; });
    await tap(p, '#back');
    await menu(p);
    await L.waitFor(p, path => __fake.dump()[path]?.people?.ann?.mascot >= 14, daily);
    const entry = (await read(p, daily)).people.ann;
    ok(entry.visits === 2 && entry.mascot === 14 && await noCounts(p) && await noActivityReads(p),
      'A lost ' + code + ' answer never repeats a batch or exposes counts (' + entry.mascot + ' taps, ' + entry.visits + ' visits)');
  });

  await check('Waiting and refused reads', { cold: 'gameDays', extra: { [key('rush')]: board('ann', { ann: 42300 }) } }, async p => {
    await menu(p);
    ok(await noCounts(p) && await noActivityReads(p), 'A cold kitchen leaves the games free of activity data');
    await tap(p, '#scores');
    await status(p, '#live-state', /offline|connecting/i);
    ok(!await game(p, '.no-score').count() && !await game(p, '.ladder li').count(), 'An empty cache is not an empty board');
    await p.evaluate(() => { __fake.warm(); });
    await ready(p, '42,300');
    await p.evaluate(() => { __fake.denyListen = /\/boards\//; });
    await tab(p, 2);
    await status(p, '#live-state', /could not load/i);
    ok(!await game(p, '.no-score').count() && !await game(p, '.ladder li').count(), 'A refused read does not show another game’s scores or claim a first round');
    await p.evaluate(() => { __fake.denyListen = null; });
    await tap(p, '#retry-read');
    await game(p, '.no-score').waitFor();
    ok(await game(p, '#live-state').filter({ hasText: /live/i }).isVisible(), 'An empty board is confirmed after retry');
  });

  const staff = L.seed()[config];
  staff.headId = 'ann';
  staff.people.find(r => r.id === 'ann').role = 'head';
  const tomorrow = G.daily('2026-12-18');
  const roster = { [config]: staff, [daily]: team, [tomorrow]: { by: 'sam', people: { sam } } };
  await check('Sous chef access removed', { route: '#/chef', who: 'sam', extra: roster }, async p => {
    await p.click('[data-p="c-group"][data-g="team"]');
    await p.click('[data-p="c-tab"][data-t="people"]');
    await G.total(p, 21);
    // The displayed role is still Sous chef. It cannot grant access on its own.
    await other(p, config, { ...staff, sousIds: [] });
    await p.locator('#game-activity').waitFor({ state: 'detached' });
    const cost = await tallyReads(p);
    await other(p, daily, { by: 'sam', people: { sam } });
    ok(await tallyReads(p) === cost && !await p.locator('[data-member]').count(),
      'Removing the canonical permission closes the report and stops the live read');
  });
  for (const route of ['#/chef', '#/admin']) await check('Ordinary staff at ' + route, { route, who: 'bo', extra: roster }, async p => {
    ok(!await p.locator('#game-activity').count() && await noActivityReads(p), 'Ordinary staff cannot see or request activity at ' + route);
  });
  for (const [label, options] of [
    ['Admin', { route: '#/admin', admin: true, width: 1280, height: 900 }],
    ['Head chef', { route: '#/chef', who: 'ann', width: 768, height: 1024, cold: 'gameDays' }],
    ['Sous chef', { route: '#/chef', who: 'sam', clock: Date.parse('2026-12-17T23:59:00+10:00') }]
  ]) await check(label + ' staff activity', { ...options, extra: roster }, async p => {
    const page = p.locator('#game-activity');
    ok(!await page.count() && await noActivityReads(p), label + ' opens the panel without loading activity');
    if (options.admin) await L.adminTab(p, 'people');
    else {
      await p.click('[data-p="c-group"][data-g="team"]');
      await p.click('[data-p="c-tab"][data-t="people"]');
    }
    if (options.cold) {
      await page.filter({ hasText: /offline/i }).waitFor();
      ok(!await page.locator('[data-count]:visible').count(), 'A cold reply does not present an empty day as zero activity');
      await p.evaluate(() => { __fake.warm(); });
    }
    await G.total(p, 21);
    const totals = await activity(p, 'total');
    ok(await page.locator('h3').filter({ hasText: /game activity today/i }).isVisible() &&
      (await activity(p, 'ann')).mascot === '7' && (await activity(p, 'sam')).mascot === '14' &&
      Object.keys(ann).every(k => Number(totals[k]) === ann[k] + sam[k]) && await tallyReads(p) === 1,
      label + ' sees two cooks and all six kitchen totals from one listener');
    const editor = p.locator('[data-k="a-bulk"]');
    await editor.fill('Synthetic roster draft');
    await other(p, daily, { by: 'ann', people: { ann: { ...ann, mascot: 9 }, sam } });
    await G.total(p, 23);
    ok(await editor.inputValue() === 'Synthetic roster draft' && await editor.evaluate(e => e === document.activeElement),
      label + ' keeps focus and the draft during a live count update');
    await editor.fill('');
    ok((await activity(p, 'ann')).mascot === '9' && (await activity(p, 'sam')).mascot === '14', label + ' sees Ann change without a reload');
    if (options.clock) {
      await p.clock.fastForward(65000);
      await G.total(p, 14);
      ok((await activity(p, 'total')).visits === '2', 'The staff page switches to the new kitchen day at midnight');
    } else if (options.admin) {
      await other(p, daily, { by: 'sam', people: { ann, sam: { ...sam, games: '<img id=bad>' } } });
      await page.filter({ hasText: /could not load/i }).waitFor();
      ok(!await page.locator('#bad, [data-count]:visible').count() && !(await page.innerText()).includes('img'),
        'Invalid activity clears stale numbers and adds no markup');
    } else {
      await p.evaluate(() => { __fake.denyListen = /gameDays/; });
      await other(p, daily, team);
      await page.filter({ hasText: /could not load/i }).waitFor();
      ok(!await page.locator('[data-count]:visible').count(), 'A refused activity read clears both the staff and kitchen rows');
    }
    await p.click('[data-p="' + (options.admin ? 'a' : 'c') + '-tab"][data-t="plan"]');
    await page.waitFor({ state: 'detached' });
    const cost = await tallyReads(p);
    await other(p, daily, team);
    ok(await tallyReads(p) === cost, label + ' stops following the activity when leaving the staff page');
  });

  const cfg = L.seed()[config];
  const long = 'Bo <img id=bad> ' + 'M'.repeat(49);
  cfg.people.find(r => r.id === 'bo').name = long;
  const full = 'Sam <img id=bad> Cook';
  cfg.people.find(r => r.id === 'sam').name = full;
  await check('Midnight', { who: 'sam', clock: Date.parse('2026-12-17T23:59:00+10:00'), extra: {
    [config]: cfg, [key('rush')]: board('bo', { bo: 56000 }), [key('rush', '2026-12-18')]: board('sam', { sam: 29500 })
  } }, async p => {
    await menu(p);
    ok(await G.named(p, full) && !await game(p, '#bad').count() &&
      !await game(p, '.mast h1').filter({ hasText: 'Cook' }).count(), 'Sam sees his first name in the heading and his full kitchen name as plain text');
    await tap(p, '#scores');
    await ready(p, '56,000');
    ok((await text(p))[0].includes('Bo <img id=bad>') && !await game(p, '#bad').count() && await fits(p), 'A long kitchen name stays text and fits');
    await p.clock.fastForward(65000);
    await ready(p, '29,500');
    ok((await text(p)).length === 1 && !(await text(p))[0].includes('56,000'), 'At Queensland midnight the previous scores leave the screen');
    await tap(p, '#back');
    ok(await noCounts(p) && await noActivityReads(p), 'Even a sous chef sees no activity on the games menu after midnight');
  });

  await check('Menu open at midnight', { clock: Date.parse('2026-12-17T23:59:00+10:00') }, async p => {
    await menu(p);
    await counted(p, 'mascot', 7);
    await p.clock.fastForward(65000);
    await game(p, '.mast span').filter({ hasText: /18 Dec/i }).waitFor();
    ok(await noCounts(p) && await noActivityReads(p) && !(await read(p, G.daily('2026-12-18'))),
      'The new day refreshes the menu without counting another visit');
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
      ok(await G.clear(p) && await G.hidden(p), label + ' keeps the Easter egg private on tap ' + i);
    }
    ok(!await p.locator('#chef-stats, #kitchen-stats').count() && await quiet(p), label + ' shows no counts and reads or writes no game data');
  });
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
