// Device health samples travel through the quiet error log. These checks use the synthetic kitchen.
const L = require('./lib');
const { R, ok } = L.results();
const local = p => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}));
const health = async (p, label) => (await local(p)).filter(x => x.msg === 'Health: ' + label);
const sent = p => p.evaluate(() => Object.entries(window.__fake.dump()).filter(([path]) => /\/errors\/[^/]+$/.test(path)).map(([, x]) => x));
const closeAdd = async (p, edit) => {
  await p.click('[data-p="write"]');
  if (edit) {
    await p.fill('#p-text', 'Synthetic example');
    await p.fill('#p-text', '');
  }
  await p.clock.runFor(650);
  await p.click('.p-sheet [data-p="p-log-close"]');
  await p.locator('.p-sheet').waitFor({ state: 'detached' });
};
const add = async (p, text) => {
  await p.fill('#p-text', text);
  await p.press('#p-text', 'Enter');
};
const waitHealth = (p, label) => L.waitFor(p, msg => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}).some(x => x.msg === msg), 'Health: ' + label);

(async () => {
  const b = await L.start();
  let p = await L.open(b, '#/recipes/private-test-fragment', {
    who: '', block: '/css/seasonal.css$', init: () => {
      window.PerformanceObserver = class {
        static supportedEntryTypes = ['event'];
        constructor(callback) { this.callback = callback; }
        observe(options) {
          if (options.type !== 'event' || options.buffered) return;
          window.__timingOptions = options;
          window.__timing = entries => this.callback({ getEntries: () => entries });
        }
      };
    }
  });
  const missing = await health(p, 'Book stylesheet did not load');
  ok(missing.length === 1 && missing[0].stack === 'Book stylesheet' && missing[0].page === '' &&
    !JSON.stringify(missing).includes('private-test-fragment'), 'a shell stylesheet that fails before boot is reported without the URL or route');
  await p.evaluate(() => {
    const t = performance.now();
    window.__timing([
      { name: 'pointerdown', interactionId: 1, startTime: t, duration: 600 },
      { name: 'click', interactionId: 2, startTime: t, duration: 160 },
      { name: 'click', interactionId: 3, startTime: t, duration: 600 },
      { name: 'click', interactionId: 3, startTime: t, duration: 600 }
    ]);
  });
  ok(!(await health(p, 'Slow interaction')).length, 'fast clicks, related pointer events and duplicate timings leave no slow interaction sample');
  await p.evaluate(() => window.__timing([{ name: 'click', interactionId: 4, startTime: performance.now(), duration: 600 }]));
  ok((await health(p, 'Slow interaction')).length === 1, 'two distinct slow interaction timings give one sample');
  ok(await p.evaluate(() => window.__timingOptions.type === 'event' && window.__timingOptions.durationThreshold === 500), 'the browser is asked for slow Event Timing entries only');
  await p.context().close();

  p = await L.open(b, '#/recipes/private-test-fragment', { who: '' });
  await p.evaluate(() => new Promise(resolve => {
    const image = new Image();
    image.onerror = resolve;
    image.src = 'js/runtime-watch-fixture-missing.png';
  }));
  ok(!(await health(p, 'Book script did not load')).length, 'a broken image is outside the app asset sample');
  await p.context().setOffline(true);
  await p.evaluate(() => new Promise(resolve => {
    const script = document.createElement('script');
    script.onerror = resolve;
    script.src = 'js/runtime-offline-fixture.js';
    document.head.appendChild(script);
  }));
  ok(!(await local(p)).some(x => /^Health: (?:App asset|Book script)/.test(x.msg)), 'an offline script failure spends no asset sample');
  await p.context().setOffline(false);
  await p.evaluate(() => new Promise(resolve => {
    const script = document.createElement('script');
    script.onerror = resolve;
    script.src = 'js/runtime-watch-fixture-missing.js?private-fixture';
    document.head.appendChild(script);
  }));
  const missingScript = await health(p, 'Book script did not load');
  ok(missingScript.length === 1 && missingScript[0].stack === 'Book script' && missingScript[0].page === '' &&
    !JSON.stringify(missingScript).includes('private-fixture'), 'a failed app script is reported with a fixed category');
  await p.evaluate(() => LK_ERR.flush());
  ok((await sent(p)).length === 0, 'a signed-out device keeps health entries on the device');
  await p.context().close();

  p = await L.open(b, '#/prep', { who: 'sam', oldTok: true, deviceMode: 'shared' });
  await p.locator('#pf1').waitFor();
  ok(!(await health(p, 'Repeated sign-in refusals')).length, 'a normal PIN prompt produces no refusal sample');
  for (let attempt = 0; attempt < 3; attempt++) {
    await p.fill('#pf1', '9999');
    await L.waitFor(p, () => /That PIN is not right|Too many wrong tries/.test(LK_PREP.state.pinMsg));
    if (attempt === 0) {
      ok(!(await health(p, 'Repeated sign-in refusals')).length, 'one refused PIN does not count as repeated');
      await p.fill('#pf1', '9999');
      await L.waitFor(p, () => /One try every 20 seconds/.test(LK_PREP.state.pinMsg));
      ok(!(await health(p, 'Repeated sign-in refusals')).length, 'a retry waiting for the normal rate limit is not a refusal');
      // That queued attempt becomes the next refused check after the rate limit.
      await p.clock.runFor(22000);
      await L.waitFor(p, () => /That PIN is not right/.test(LK_PREP.state.pinMsg));
      attempt++;
    }
    if (attempt < 2) await p.clock.runFor(22000);
  }
  const refused = await health(p, 'Repeated sign-in refusals');
  ok(refused.length === 1 && refused[0].stack === 'Three refused personal PIN checks triggered a wait. The sender may be a different person.' && refused[0].page === '' &&
    !/9999|sam/i.test(JSON.stringify(refused)), 'the actual lockout threshold keeps one local sample with no PIN or profile');
  await p.evaluate(() => LK_ERR.flush());
  ok((await sent(p)).length === 0, 'the refusal sample cannot send during the lockout');
  await p.clock.runFor(61000);
  await p.fill('#pf1', '1111');
  await L.waitFor(p, () => LK_PREP.state.authed);
  await p.clock.runFor(6000);
  await L.waitFor(p, () => Object.values(window.__fake.dump()).some(x => x.msg === 'Health: Repeated sign-in refusals'));
  ok((await sent(p)).some(x => x.msg === 'Health: Repeated sign-in refusals' && x.kind === 'event' && x.n === 1 && x.page === ''),
    'a valid personal PIN lets the quiet sender send the held sample');
  await p.context().close();

  p = await L.open(b, '#/prep', { who: 'sam' });
  await p.evaluate(() => { window.__fake.deny = /\/activity\//; });
  await add(p, 'Synthetic tally test');
  await L.waitFor(p, () => Object.values(__fake.dump()).some(v => v.text === 'Synthetic tally test') && !LK_PREP.unsent());
  await L.settle(p, 400);
  ok(!(await local(p)).some(x => /^Health: Save/.test(x.msg)), 'a refused background activity tally is not a failed item save');
  await p.context().close();

  // Marks a second device can be refused by design: April Fools started, Your season opened, a shift ping seen (to
  // everyone or to one person), and Got it on a function card when another device holds a newer one.
  // A second device is refused by design. A sample spent on it would hide a real refusal for the rest of the day.
  const today = L.ymd(new Date(L.NOW)), at = path => ['kitchens', L.PIN].concat(path).join('/');
  const note = { text: 'Synthetic ping', tag: 'none', start: today, until: today, dows: [], tm: 835, removed: false, at: 1, by: 'sam', author: 'sam' };
  const pinged = { [at(['notes', 'n1'])]: note, [at(['directnotes', 'd1'])]: Object.assign({}, note, { to: 'ann', by: 'sam' }) };
  const season = { [at(['recap', '2026_ann'])]: { by: 'season-script', at: 1, seenAt: 1 } };
  const saves = async p => (await local(p)).filter(x => /^Health: (?:Save|Slow save)/.test(x.msg)).map(x => x.msg);
  const tried = p => p.evaluate(() => window.__tried);
  const refuse = (p, pattern) => p.evaluate(source => {
    const match = new RegExp(source);
    window.__tried = [];
    window.__fake.deny = { test: path => { const hit = match.test(path); if (hit) window.__tried.push(path); return hit; } };
  }, pattern);
  const marks = [
    ['the April Fools mark', '/fools/', p => p.evaluate(() => LK_PREP.foolsMark('ann', '2027-04-01', 'A1')), 1],
    ['the Your season mark', '/recap/', p => p.evaluate(() => LK_PREP.seasonSeen('ann')), 1],
    ['Got it on the shift pings', '/(?:notes|directnotes)/[^/]+/seen/', async p => { await p.locator('.nt-got').waitFor(); await p.click('.nt-got'); }, 2],
    ['Got it on a function card', '/fnseen/', p => p.evaluate(() => { const book = LK_PREP.book(); return book.W([['set', book.docRef('fnseen', 'f1_ann_week_1'), { fid: 'f1', g: '1', s: 'week', day: '2026-12-23', at: 1 }]]).catch(() => {}); }), 1]
  ];
  for (const [label, pattern, mark, count] of marks) {
    p = await L.open(b, '#/prep', { who: 'ann', extra: Object.assign({}, label.includes('pings') ? pinged : {}, season) });
    await refuse(p, pattern);
    await mark(p);
    await L.waitFor(p, n => window.__tried.length >= n && !LK_PREP.unsent(), count);
    await L.settle(p, 400);
    ok((await tried(p)).length === count && !(await saves(p)).length, label + ' refused on a second device is no failed save ' + JSON.stringify([await tried(p), await saves(p)]));
    if (label.includes('pings')) ok((await tried(p)).some(x => /\/notes\//.test(x)) && (await tried(p)).some(x => /\/directnotes\//.test(x)), 'pings to everyone and to one person were both tried');
    await refuse(p, '/items/');
    await add(p, 'Synthetic refused after a mark');
    await waitHealth(p, 'Save refused');
    ok((await saves(p)).join() === 'Health: Save refused' && (await tried(p)).some(x => /\/items\//.test(x)), label + ': a real refusal later that day still leaves its sample');
    await p.context().close();
  }

  // A batch is refused whole, so a mark or a tally beside a real record is still a failed save, whichever comes first
  // and whichever of them the server refused.
  for (const markFirst of [true, false]) for (const pattern of ['/recap/', '/activity/', '/sections/']) {
    p = await L.open(b, '#/prep', { who: 'ann', extra: season });
    await refuse(p, pattern);
    await p.evaluate(first => {
      const book = LK_PREP.book(), real = [['set', book.docRef('sections', 'synthetic'), { name: 'Synthetic', uses: 1 }]];
      const quiet = [['upd', book.docRef('recap', '2026_ann'), { seenAt: 2 }], ['set', book.docRef('activity', 'ann'), { added: 1 }, true]];
      return book.W(first ? quiet.concat(real) : real.concat(quiet)).catch(() => {});
    }, markFirst);
    await waitHealth(p, 'Save refused');
    ok((await saves(p)).join() === 'Health: Save refused' && !(await p.evaluate(() => Object.keys(window.__fake.dump()).some(k => /\/sections\/synthetic$/.test(k)))),
      'a mark ' + (markFirst ? 'before' : 'after') + ' a real record, ' + pattern + ' refused: nothing saved, one failed save');
    await p.context().close();
  }

  // Only the marks are left out, never everything else in the same collection.
  const real = [
    ['another change to a season record', '/recap/', ['upd', 'recap', '2026_ann', { note: 'Synthetic', seenAt: 2 }]],
    ['a shift ping itself', '/notes/', ['set', 'notes', 'n2', { text: 'Synthetic ping' }]],
    ['a ping to one person', '/directnotes/', ['set', 'directnotes', 'd2', { text: 'Synthetic ping', to: 'ann' }]],
    ['Hide on a missed search', '/misses/', ['set', 'misses', 'synthetic', { hidden: true, q: 'synthetic' }, true]]
  ];
  for (const [label, pattern, op] of real) {
    p = await L.open(b, '#/prep', { who: 'sam', extra: season });
    await refuse(p, pattern);
    await p.evaluate(([kind, col, id, data, merge]) => { const book = LK_PREP.book(); return book.W([[kind, book.docRef(col, id), data, merge]]).catch(() => {}); }, op);
    await waitHealth(p, 'Save refused');
    ok((await saves(p)).length === 1, label + ', refused, is a real failed save');
    await p.context().close();
  }
  p = await L.open(b, '#/prep', { who: 'ann' });
  await refuse(p, '/misses/');
  await p.evaluate(() => { const book = LK_PREP.book(); return book.W([['set', book.docRef('misses', 'synthetic'), { q: 'synthetic', n: 1 }, true]]).catch(() => {}); });
  ok((await tried(p)).length === 1 && !(await saves(p)).length, 'a missed search counted in the background is no failed save');
  await p.context().close();

  // Minutes: the rules take one signature a version. Already signed on another device is Signed, not a failed save.
  const minutes = { [at(['minutes', 'm1'])]: { no: 1, v: 1, status: 'published', date: today, start: '14:00', loc: 'Kitchen', chair: 'sam', taker: 'sam', att: [{ id: 'ann', st: 'present' }], guests: '',
    decisions: 'Synthetic', menu: '', safety: '', dates: '', other: '', acts: [], next: '', pubAt: L.NOW - 3600000, removed: false, at: 1, upd: 1, by: 'sam' } };
  for (const already of [true, false]) {
    p = await L.open(b, '#/minutes', { who: 'ann', extra: minutes });
    await p.locator('.mn-signbtn').waitFor();
    if (already) await p.evaluate(k => window.__fake.write(k, { v: 1, st: 'present', at: 1, name: 'Ann', by: 'ann' }), at(['minutes', 'm1', 'signs', '1_ann']));
    await refuse(p, '/signs/');
    await p.click('.mn-signbtn');
    if (already) {
      await L.waitFor(p, () => !document.querySelector('.mn-signbtn') && window.__tried.length === 1);
      await L.settle(p, 300);
      ok(!(await saves(p)).length, 'minutes signed on another device first: Signed, and no failed save');
      await refuse(p, '/items/');
      await p.evaluate(() => { location.hash = '#/prep'; });
      await p.locator('[data-p="write"]').waitFor();
      await L.pLog(p); await add(p, 'Synthetic refused after signing');
      await waitHealth(p, 'Save refused');
      ok((await saves(p)).length === 1 && (await tried(p)).some(x => /\/items\//.test(x)), 'a real refusal after that signature leaves its sample');
    } else {
      await waitHealth(p, 'Save refused');
      ok((await saves(p)).length === 1, 'a signature refused with none on the server is a failed save');
    }
    await p.context().close();
  }

  p = await L.open(b, '#/prep', { who: 'sam' });
  await closeAdd(p, false);
  await closeAdd(p, true);
  await closeAdd(p, false);
  await closeAdd(p, false);
  ok(!(await health(p, 'Prep add sheet reopened')).length, 'a single look and a visit that included editing do not count towards repeated backtracking');
  await closeAdd(p, false);
  const friction = await health(p, 'Prep add sheet reopened');
  ok(friction.length === 1 && friction[0].stack === 'Three quick closes of the untouched Prep add sheet within 45 seconds',
    'three quick, consecutive and untouched visits to Add a line yield one health sample');
  await p.evaluate(() => { LK_HEALTH.report('Save connection failure', 'Connection failure'); window.__fake.deny = /\/items\//; });
  await add(p, 'Synthetic refused prep line');
  await waitHealth(p, 'Save refused');
  const failures = await health(p, 'Save refused');
  ok(failures.length === 1 && failures[0].stack === 'Save refused' && failures[0].page === '' &&
    !/Synthetic refused/.test(JSON.stringify(failures)), 'a terminal Prep save refusal records only its fixed reason');
  await p.evaluate(() => { window.__fake.deny = null; });
  await p.context().close();

  p = await L.open(b, '#/prep', { who: 'sam' });
  await p.evaluate(() => { window.__fake.mode = 'hold'; });
  await add(p, 'Synthetic late prep line');
  await L.waitFor(p, () => LK_PREP.unsent());
  await p.clock.runFor(30500);
  ok((await health(p, 'Save still waiting')).length === 1 && await p.evaluate(() => LK_PREP.unsent()),
    'a pending save is still intact after a single 30 second warning');
  ok(!(await health(p, 'Slow save')).length, 'a pending save has yet to confirm and is not counted as a slow confirmation');
  await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
  await waitHealth(p, 'Slow save');
  ok((await health(p, 'Slow save')).length === 1, 'an unusually slow foreground save is sampled when it confirms');
  await p.context().close();

  p = await L.open(b, '#/prep', { who: 'sam' });
  await p.evaluate(() => { window.__fake.mode = 'hold'; });
  await add(p, 'Synthetic offline prep line');
  await L.waitFor(p, () => LK_PREP.unsent());
  await p.evaluate(() => window.dispatchEvent(new Event('offline')));
  await p.clock.runFor(8300);
  await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
  await L.waitFor(p, () => !LK_PREP.unsent());
  ok(!(await health(p, 'Slow save')).length, 'an offline transition during a save does not produce a slow confirmation sample');
  await p.context().close();

  p = await L.open(b, '#/prep', { who: 'sam' });
  const limits = await p.evaluate(() => {
    let releaseHealth;
    const deliveries = [];
    LK_ERR.setSender(list => {
      deliveries.push(list.map(x => x.msg));
      return list[0].msg.startsWith('Health: ') ? new Promise(resolve => { releaseHealth = resolve; }) : Promise.resolve();
    });
    const kinds = ['Book stylesheet did not load', 'Book script did not load', 'Slow startup', 'Slow kitchen load', 'Save still waiting', 'Save refused', 'Save connection failure', 'Slow interaction', 'Repeated sign-in refusals', 'Save failed', 'Slow save', 'Prep add sheet reopened', 'Repeated tab returns'];
    for (const kind of kinds) for (let repeat = 0; repeat < 5; repeat++) LK_ERR.event('Health: ' + kind, 'test detail');
    LK_ERR.flush();
    for (let i = 0; i < 15; i++) LK_ERR.event('Normal event ' + String.fromCharCode(65 + i));
    LK_ERR.flush();
    const records = Object.values(JSON.parse(localStorage.getItem('lk.errlog')).list);
    releaseHealth();
    return { deliveries, stats: LK_ERR.stats(), count: records.filter(x => x.msg.startsWith('Health: ')).map(x => x.n) };
  });
  ok(limits.count.length === 13 && limits.count.every(n => n === 1) && limits.stats.events === 15, 'health repeats are capped and preserve all 15 ordinary event slots');
  ok(limits.deliveries.length === 2 && limits.deliveries[0].length === 5 &&
    limits.deliveries[1].every(msg => msg.startsWith('Normal event ')), 'a health batch in flight does not delay normal events');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
