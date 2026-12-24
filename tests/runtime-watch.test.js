// Device health samples travel through the quiet error log. These checks use the synthetic kitchen.
const L = require('./lib'), M = require('../js/functions.js');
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
  await refuse(p, '/sections/');
  const nothing = await p.evaluate(() => { const book = LK_PREP.book(); return Promise.all([['del', book.docRef('sections', 'synthetic')], ['set', book.docRef('sections', 'synthetic2'), null]].map(op => book.W([op]).then(() => 'saved', e => e.code))).then(l => l.join()); });
  await waitHealth(p, 'Save refused');
  ok(nothing === 'permission-denied,permission-denied' && (await saves(p)).length === 1, 'a refused delete or a write with no fields is a failed save and nothing breaks (' + nothing + ')');
  await p.context().close();

  // The same two through the buttons a person taps: Got it on Home's function card, and Hide on the admin's list
  const day2 = M.addDays(today, 2), t2 = hm => M.kat(day2, M.hmMin(hm));
  const smith = M.derive({ v: 1, status: 'confirmed', name: 'Synthetic function', date: day2, start: t2('17:30'), loc: 'Function room', guests: 40, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0,
    rounds: [{ at: t2('18:30'), note: '' }], od: M.addDays(today, -2), lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: '', fp: '', qty: 5, u: M.toU([5]) }],
    was: {}, chg: [], cBy: 'sam', cAt: 1, confBy: 'sam', confAt: 1, by: 'sam', upd: L.NOW - 86400000 });
  p = await L.open(b, '#/', { who: 'ann', extra: { [at(['functions', 'smith'])]: smith } });
  await p.locator('#fn-hm .fn-hu-got').waitFor();
  await refuse(p, '/fnseen/');
  await p.clock.runFor(1500);   // a card that has only just shown ignores a tap (HU.shown)
  await p.click('#fn-hm .fn-hu-got');
  await p.locator('#fn-hm .fn-hu-undo').waitFor();
  await p.clock.runFor(12000);   // its Undo goes, then the mark is sent
  await L.waitFor(p, () => window.__tried.length > 0);
  await L.settle(p, 400);
  ok(!(await saves(p)).length, 'Got it tapped on Home, refused: no failed save');
  await p.context().close();
  p = await L.open(b, '#/admin', { admin: true, width: 1280, height: 900, extra: { [at(['misses', 'synthetic'])]: { q: 'synthetic', n: 2, last: 1 } } });
  await L.adminTab(p, 'insights');
  await p.locator('[data-p="miss-hide"]').first().waitFor({ state: 'attached' });
  await refuse(p, '/misses/');
  await p.evaluate(() => document.querySelector('[data-p="miss-hide"]').click());
  await waitHealth(p, 'Save refused');
  ok((await tried(p)).length === 1 && (await saves(p)).length === 1, 'Hide tapped on a missed search, refused: a failed save');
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
      ok(!(await saves(p)).length && /signed on/.test(await L.txt(p, '.mn-sign') || ''), 'minutes signed on another device first: the page says Signed, and no failed save ' + await L.txt(p, '.mn-sign'));
      await refuse(p, '/items/');
      await p.evaluate(() => { location.hash = '#/prep'; });
      await p.locator('[data-p="write"]').waitFor();
      await L.pLog(p); await add(p, 'Synthetic refused after signing');
      await waitHealth(p, 'Save refused');
      ok((await saves(p)).length === 1 && (await tried(p)).some(x => /\/items\//.test(x)), 'a real refusal after that signature leaves its sample');
    } else {
      await waitHealth(p, 'Save refused');
      ok((await saves(p)).length === 1, 'a signature refused with none on the server is a failed save');
      ok((await health(p, 'Save refused'))[0].stack === 'minutes sign', 'and its kind is a minutes sign-off');
    }
    await p.context().close();
  }

  // The look for that signature, held back: only the server's own answer counts, and only for the person who tapped
  const sdk = require('fs').readFileSync(__dirname + '/fake/firebase-firestore.js', 'utf8'), get = 'export function getDoc(ref) {\n';
  if (!sdk.includes(get)) throw new Error('The fixture must be able to hold the sign-off read');
  const heldSdk = { 'firebase-firestore.js': sdk.replace(get, get + `  if (window.__holdSign && /\\/signs\\//.test(key(ref.path))) return new Promise((yes, no) => { window.__holdSign = false; window.__sign = how => {
    window.__sign = null;
    if (how === 'unavailable') return no({ code: how });
    yes({ id: ref.path[ref.path.length - 1], ref, exists: () => how !== 'none', data: () => ({ v: 1, st: 'present', at: 1, name: 'Ann', by: 'ann' }),
      metadata: { fromCache: how === 'cache', hasPendingWrites: how === 'pending' } });
  }; });\n`) };
  const signRefused = async (p) => {
    await p.locator('.mn-signbtn').waitFor();
    await refuse(p, '/signs/');
    await p.evaluate(() => { window.__holdSign = true; });
    await p.click('.mn-signbtn');
    await L.waitFor(p, () => !!window.__sign);
  };
  for (const how of ['cache', 'pending', 'unavailable']) {
    p = await L.open(b, '#/minutes', { who: 'ann', extra: minutes, fakeSDK: heldSdk });
    await signRefused(p);
    await p.evaluate(x => window.__sign(x), how);
    await waitHealth(p, 'Save refused');
    await p.locator('.mn-signbtn').waitFor();
    const words = await L.txt(p, '.mn-sign');
    ok((await saves(p)).length === 1 && /Could not sign/.test(words) && !/signed on/.test(words), 'a refused signature the server has not confirmed (' + how + ') is a failed save and is never shown as Signed ' + words);
    await p.context().close();
  }
  const unlock = async (p, pin) => { await p.fill('#pf1', pin); await L.waitFor(p, () => LK_PREP.state.authed); await p.evaluate(() => { location.hash = '#/minutes'; }); await p.locator('.mn-signbtn').waitFor(); };
  for (const how of ['none', 'unavailable', 'server']) {
    p = await L.open(b, '#/minutes', { who: 'ann', deviceMode: 'shared', extra: minutes, fakeSDK: heldSdk });
    await signRefused(p);
    await p.evaluate(() => LK_PREP.signOut(true, true));
    await p.locator('.p-name[data-id="bo"]').click();
    await unlock(p, '3333');
    await p.evaluate(x => window.__sign(x), how);
    await L.settle(p, 600);
    ok(await p.evaluate(() => LK_PREP.state.who === 'bo' && LK_PREP.state.authed && !LK_PREP.state.mErr) && !(await saves(p)).length && await p.locator('.mn-signbtn:not([disabled])').count() === 1,
      'Ann\'s late sign-off answer (' + how + ') after Bo signs in leaves Bo\'s page and sample alone ' + JSON.stringify([await saves(p), await L.txt(p, '.mn-sign')]));
    await refuse(p, '/items/');
    await p.evaluate(() => { location.hash = '#/prep'; });
    await p.locator('[data-p="write"]').waitFor();
    await L.pLog(p); await add(p, 'Synthetic refused for Bo');
    await waitHealth(p, 'Save refused');
    ok((await saves(p)).length === 1, 'Bo\'s own refused line still leaves its sample (' + how + ')');
    await p.context().close();
  }
  // the signature itself still on its way when the shared screen locks: refused or saved, the late answer changes nothing
  for (const refusedLate of [true, false]) {
    p = await L.open(b, '#/minutes', { who: 'ann', deviceMode: 'shared', extra: minutes });
    await p.locator('.mn-signbtn').waitFor();
    await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await p.click('.mn-signbtn');
    await L.waitFor(p, () => LK_PREP.unsent());
    await p.evaluate(() => LK_PREP.nightLock());
    await L.waitFor(p, () => LK_PREP.state.privacyLocked);
    await p.evaluate(no => { window.__fake.mode = 'ok'; if (no) window.__fake.failHeld('permission-denied'); else window.__fake.release(); }, refusedLate);
    await L.settle(p, 600);
    ok(await p.evaluate(() => !LK_PREP.state.mErr && !LK_PREP.state.mSigning && !/^Signed|sign in again/.test(LK_PREP.state.toast || '')) && !(await saves(p)).length,
      'a signature ' + (refusedLate ? 'refused' : 'saved') + ' after the screen locked says nothing over the lock and spends no sample');
    await p.context().close();
  }

  // the same cook comes back and signs again before the old answer: the newer signature stands
  p = await L.open(b, '#/minutes', { who: 'ann', deviceMode: 'shared', extra: minutes, fakeSDK: heldSdk });
  await signRefused(p);
  await p.evaluate(() => { window.__late = window.__sign; LK_PREP.nightLock(); });
  await L.waitFor(p, () => LK_PREP.state.privacyLocked);
  await p.evaluate(() => { window.__fake.deny = null; });
  await unlock(p, '2222');
  await p.click('.mn-signbtn');
  await p.locator('.mn-sign.is-done').waitFor();
  await p.evaluate(() => { window.__fake.failReads = /\/signs\//; window.__late('none'); });
  await L.settle(p, 500);
  await p.evaluate(() => { location.hash = '#/recipes'; }); await L.settle(p, 200);
  await p.evaluate(() => { location.hash = '#/minutes'; }); await L.settle(p, 300);
  ok(await p.locator('.mn-sign.is-done').count() === 1 && !(await saves(p)).length, 'an old answer never takes away the same cook\'s newer signature ' + await L.txt(p, '.mn-sign'));
  await p.context().close();

  // Someone else has just done the very same thing, so the rules refuse it here: looked at once on the server, and no
  // failed save. The other device's records land in the moment before this one's write (stage: one step per refusal).
  const race = { init: '(' + (() => {
    window.__race = (source, stages) => { const match = new RegExp(source); window.__tried = [];
      window.__fake.deny = { test: path => { if (!match.test(path) || !stages.length) return false; window.__tried.push(path); const rows = stages.shift(); Object.keys(rows).forEach(k => window.__fake.write(k, rows[k])); return true; } }; };
    const wait = setInterval(() => { if (!window.__fake) return; clearInterval(wait); if (window.__stages) window.__race(window.__stages[0], window.__stages[1]); }, 1);
  }) + ')()' };
  const staged = (source, stages) => ({ init: 'window.__stages = ' + JSON.stringify([source, stages]) + ';' + race.init });
  const yday = L.ymd(new Date(L.NOW - 86400000)), old = { qty: '', addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 90000000, deleted: false };
  const lists = [
    ['Prep', 'prep', 'days', 'items', n => Object.assign({ text: 'Synthetic stock ' + n, station: 'Sauce', recipe: '', done: false }, old), 'lk.prep.rolled'],
    ['Orders', 'orders', 'orders', 'lines', n => Object.assign({ text: 'Synthetic cream ' + n, recipes: [], ordered: false }, old), 'lk.ord.rolled']
  ];
  for (const [label, page, col, sub, line, mark] of lists) {
    const id = n => at([col, today, sub, 'r' + today.replace(/-/g, '') + '-y' + n]), source = '/' + col + '/[^/]+/' + sub + '/r';
    const copy = n => ({ [id(n)]: Object.assign(line(n), { addedBy: 'Rolled over', addedById: '', rolled: 1, root: 'y' + n, from: 'y' + n, rolledFrom: yday }) });
    const before = Object.assign({}, ...[1, 2, 3].map(n => ({ [at([col, yday, sub, 'y' + n])]: line(n) })));
    // another device wins one row, then another one on the next try: no failed save, and the rest arrives without a wait
    p = await L.open(b, '#/' + page, Object.assign({ who: 'ann', wait: 0, extra: before }, staged(source, [copy(1), copy(2)])));
    await L.waitFor(p, key => localStorage.getItem(key) === LK_TIME.day(), mark);
    ok(await p.evaluate(ids => ids.every(k => window.__fake.dump()[k]), [1, 2, 3].map(id)) && (await tried(p)).length === 2 && !(await saves(p)).length, label + ': refused twice because another device wrote a line first, all three lines are on today\'s list and no failed save');
    await refuse(p, '/items/');
    if (page !== 'prep') await p.evaluate(() => { location.hash = '#/prep'; });
    await p.locator('[data-p="write"]').waitFor();
    await L.pLog(p); await add(p, 'Synthetic refused after a rollover');
    await waitHealth(p, 'Save refused');
    ok((await saves(p)).length === 1, label + ': a cook\'s refused line after that leaves its sample');
    await p.context().close();
    // refused with nothing there: a real one, said at once, so a reload before the retry cannot hide it
    p = await L.open(b, '#/' + page, Object.assign({ who: 'ann', wait: 0, extra: before }, staged(source, Array(9).fill({}))));
    await waitHealth(p, 'Save refused');
    ok((await tried(p)).length === 1 && (await saves(p)).length === 1, label + ': a rollover the server refuses for good is a failed save at the first try');
    await p.context().close();
    // another device wrote one line, and the next one is refused for good: it counts at once, not after a wait
    p = await L.open(b, '#/' + page, Object.assign({ who: 'ann', wait: 0, extra: before }, staged(source, [copy(1)].concat(Array(9).fill({})))));
    await waitHealth(p, 'Save refused');
    ok((await tried(p)).length === 2 && (await saves(p)).length === 1, label + ': one line there already, another refused for good, is a failed save without waiting for the retry');
    await p.context().close();
  }

  // Clear for everyone on a cancelled function, and Confirm out for a trip, done on another device a moment before
  const gone = Object.assign({}, smith, { status: 'cancelled', canBy: 'sam', canAt: L.NOW - 3600000, date: today, start: M.kat(today, M.hmMin('18:00')), rounds: [{ at: M.kat(today, M.hmMin('18:30')), note: '' }] });
  const live = Object.assign({}, gone, { status: 'confirmed', start: M.kat(today, M.hmMin('13:30')), rounds: [{ at: M.kat(today, M.hmMin('14:10')), note: '' }] }); delete live.canBy; delete live.canAt;
  const trip = 'live_' + live.rounds[0].at + '_t1', tripRec = { fid: 'live', at: live.rounds[0].at, day: today, k: 1, n: { 'antipasto-platter': 1 }, sentAt: L.NOW - 1200000, sentBy: 'sam', by: 'sam' };
  const cleared = Object.assign({}, gone, { seen: { c: gone.canAt, by: 'sam', at: L.NOW - 30000 } });
  const oldDay = L.ymd(new Date(L.NOW - 9 * 86400000)), loan = { dir: 'out', venue: 'Other venue', person: 'Jo', text: 'Butter', amount: 2, unit: 'kg', note: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 9 * 86400000, deleted: false, by: 'bo' };
  const loanAt = (day, more) => { const record = Object.assign({}, loan, day === today ? { addedAt: L.NOW - 3600000 } : {}, more); return { [at(['transfers', day, 'lines', 'loan'])]: record, [at(['transferOpen', day + '_loan'])]: { date: day, lineId: 'loan', record, open: !record.returned && !record.deleted } }; };
  const back = { returned: true, returnedBy: 'Bo', returnedById: 'bo', returnedAt: L.NOW };
  // a card of four, returned in one tap
  const four = (more, n = 4) => Object.assign({}, ...[1, 2, 3, 4].map(i => { const record = Object.assign({}, loan, { text: 'Item ' + i, addedAt: loan.addedAt + i * 1000 }, i <= n ? more : {}), id = 'four' + i;
    return { [at(['transfers', oldDay, 'lines', id])]: record, [at(['transferOpen', oldDay + '_' + id])]: { date: oldDay, lineId: id, record, open: !record.returned } }; }));
  const allBtn = '.tr-outstanding [data-p="tr-return-all"]';
  const doubles = [
    ['Mark all 4 returned', '#/transfers', four({}), allBtn, '/transfers/', four(back), 'ann'],
    ['Undo clear', '#/fn/gone', { [at(['functions', 'gone'])]: cleared }, '[data-fn="clear"][data-v="undo"]', '/functions/gone$', { [at(['functions', 'gone'])]: gone }],
    ['Mark returned, today\'s loan', '#/transfers', loanAt(today), '.tr-outstanding [data-p="tr-return"]', '/transfers/', loanAt(today, back), 'ann'],
    ['Mark returned, an older loan', '#/transfers', loanAt(oldDay), '.tr-outstanding [data-p="tr-return"]', '/transfers/', loanAt(oldDay, back), 'ann'],
    // removed first: the loan is closed all the same, and the rules hide from a cook which of the two it was
    ['Mark returned, today\'s loan removed,', '#/transfers', loanAt(today), '.tr-outstanding [data-p="tr-return"]', '/transfers/', loanAt(today, { deleted: true, deletedBy: 'Head chef', deletedAt: L.NOW }), 'ann'],
    ['Mark returned, an older loan removed,', '#/transfers', loanAt(oldDay), '.tr-outstanding [data-p="tr-return"]', '/transfers/', loanAt(oldDay, { deleted: true, deletedBy: 'Head chef', deletedAt: L.NOW }), 'ann'],
    ['Clear for everyone', '#/fn/gone', { [at(['functions', 'gone'])]: gone }, '[data-fn="clear"]', '/functions/gone$', { [at(['functions', 'gone'])]: Object.assign({}, gone, { seen: { c: gone.canAt, by: 'bo', at: L.NOW } }) }],
    ['Confirm out', '#/fn/now', { [at(['functions', 'live'])]: live, [at(['fnsent', trip])]: tripRec }, '[data-fn="trip-for"], [data-fn="trip-out"]', '/fnsent/', { [at(['fnsent', trip])]: Object.assign({}, tripRec, { outAt: L.NOW, outBy: 'bo', outFor: false }) }]
  ];
  for (const [label, hash, extra, button, source, other, who] of doubles) for (const first of [true, false]) {
    p = await L.open(b, hash, Object.assign({ who: who || 'sam', width: 1280, height: 900, wait: 1800, extra }, race));
    await p.locator(button).first().waitFor();
    await p.evaluate(([src, rows]) => window.__race(src, [rows]), [source, first ? other : {}]);
    await p.locator(button).first().click();
    await L.waitFor(p, () => window.__tried.length === 1);
    if (!first) await waitHealth(p, 'Save refused');
    await L.settle(p, 500);
    ok((await saves(p)).length === (first ? 0 : 1), label + (first ? ' already done on another device is no failed save' : ' refused with nothing done is a failed save') + ' ' + JSON.stringify(await saves(p)));
    await p.context().close();
  }
  p = await L.open(b, '#/transfers', Object.assign({ who: 'ann', width: 1280, height: 900, wait: 1800, extra: four({}) }, race));
  await p.locator(allBtn).first().waitFor();
  await p.evaluate(rows => window.__race('/transfers/', [rows]), four(back, 3));
  await p.locator(allBtn).first().click(); await waitHealth(p, 'Save refused');
  ok((await saves(p)).length === 1, 'Mark all 4 returned, three done on another device and one still out: a failed save');
  await p.context().close();
  // the cook looks at another app before the answer: a refusal still counts, a lost connection behind it does not
  for (const [code, name, n] of [['permission-denied', 'Save refused', 1], ['unavailable', 'Save connection failure', 0]]) {
    p = await L.open(b, '#/prep', { who: 'ann' });
    await L.pLog(p); await p.evaluate(() => { window.__fake.mode = 'hold'; });
    await add(p, 'Synthetic line behind another app'); await L.waitFor(p, () => LK_PREP.unsent());
    const see = on => p.evaluate(v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => !v }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v ? 'visible' : 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); }, on);
    await see(false); await see(true);
    await p.evaluate(c => { const all = window.__fake.dump(); Object.keys(all).filter(k => /\/items\//.test(k) && all[k].text === 'Synthetic line behind another app').forEach(k => window.__fake.write(k, null)); window.__fake.mode = 'ok'; window.__fake.failHeld(c); }, code);
    if (n) await waitHealth(p, name);
    await L.waitFor(p, () => !LK_PREP.unsent()); await L.settle(p, 500);
    ok((await health(p, name)).length === n, 'the page behind another app meanwhile: ' + (n ? 'a refused line is still a failed save' : 'a lost connection leaves no sample'));
    await p.context().close();
  }
  // the same record with something else in it is not the same thing, and only a time to change is never taken as done
  const rec = { name: 'Synthetic', uses: 1, at: 5, map: { a: 1 } };
  for (const [label, there, op] of [
    ['wrote something different', Object.assign({}, rec, { name: 'Other' }), ['set', rec]],
    ['kept a field this write takes away', Object.assign({}, rec, { extra: 1 }), ['set', rec]],
    ['kept a value in a list of values this write replaces', Object.assign({}, rec, { map: { a: 1, b: 2 } }), ['upd', { map: { a: 1 } }]],
    ['left an older time, and the time is all this write changes', rec, ['upd', { lastAt: 9 }]]
  ]) {
    p = await L.open(b, '#/prep', Object.assign({ who: 'sam', extra: { [at(['sections', 'synthetic'])]: rec } }, race));
    await p.evaluate(([k, x]) => window.__race('/sections/', [{ [k]: x }]), [at(['sections', 'synthetic']), Object.assign({ lastAt: 5 }, there)]);
    await p.evaluate(([kind, data]) => { const book = LK_PREP.book(); return book.W([[kind, book.docRef('sections', 'synthetic'), data]]).catch(() => {}); }, op);
    await waitHealth(p, 'Save refused');
    ok((await saves(p)).length === 1, 'another device ' + label + ': a refused write is a failed save');
    await p.context().close();
  }
  p = await L.open(b, '#/prep', Object.assign({ who: 'sam' }, race));
  await p.evaluate(([k, x]) => window.__race('/sections/', [{ [k]: x }]), [at(['sections', 'synthetic']), Object.assign({}, rec, { at: 4, by: 'bo' })]);
  await p.evaluate(data => { const book = LK_PREP.book(); return book.W([['set', book.docRef('sections', 'synthetic'), data]]).catch(() => {}); }, rec);
  await L.settle(p, 500);
  ok((await tried(p)).length === 1 && !(await saves(p)).length, 'another device wrote the same record, apart from who and when: no failed save');
  await p.context().close();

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
  ok(failures.length === 1 && failures[0].stack === 'prep line' && failures[0].page === '' &&
    !/Synthetic refused/.test(JSON.stringify(failures)), 'a terminal Prep save refusal records only its fixed kind');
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

  // the server said no, and the signal went before the page read the answer: still a refused save, not a lost connection
  p = await L.open(b, '#/prep', { who: 'sam' });
  await p.evaluate(() => { window.__fake.mode = 'hold'; });
  await add(p, 'Synthetic refused then offline');
  await L.waitFor(p, () => LK_PREP.unsent());
  await p.context().setOffline(true); await L.waitFor(p, () => navigator.onLine === false);
  await p.evaluate(() => {
    const all = window.__fake.dump(); Object.keys(all).filter(k => /\/items\//.test(k) && all[k].text === 'Synthetic refused then offline').forEach(k => window.__fake.write(k, null));
    window.__fake.mode = 'ok'; window.__fake.failHeld('permission-denied');
  });
  await L.waitFor(p, () => !LK_PREP.unsent()); await waitHealth(p, 'Save refused');
  ok((await health(p, 'Save refused')).length === 1 && !(await health(p, 'Save connection failure')).length, 'a refusal read after the signal went counts as refused, not as a lost connection');
  await p.context().setOffline(false);
  await p.context().close();

  p = await L.open(b, '#/prep', { who: 'sam' });
  const limits = await p.evaluate(() => {
    let releaseHealth;
    const deliveries = [];
    LK_ERR.setSender(list => {
      deliveries.push(list.map(x => x.msg));
      return list[0].msg.startsWith('Health: ') ? new Promise(resolve => { releaseHealth = resolve; }) : Promise.resolve();
    });
    const kinds = ['Book stylesheet did not load', 'Book script did not load', 'Slow startup', 'Slow kitchen load', 'Kitchen opened later', 'Save still waiting', 'Save refused', 'Save connection failure', 'Slow interaction', 'Repeated sign-in refusals', 'Save failed', 'Slow save', 'Prep add sheet reopened', 'Repeated tab returns'];
    for (const kind of kinds) for (let repeat = 0; repeat < 5; repeat++) LK_ERR.event('Health: ' + kind, 'test detail');
    LK_ERR.flush();
    for (let i = 0; i < 15; i++) LK_ERR.event('Normal event ' + String.fromCharCode(65 + i));
    LK_ERR.flush();
    const records = Object.values(JSON.parse(localStorage.getItem('lk.errlog')).list);
    releaseHealth();
    return { deliveries, stats: LK_ERR.stats(), count: records.filter(x => x.msg.startsWith('Health: ')).map(x => x.n) };
  });
  ok(limits.count.length === 14 && limits.count.every(n => n === 1) && limits.stats.events === 15, 'health repeats are capped and preserve all 15 ordinary event slots');
  ok(limits.deliveries.length === 2 && limits.deliveries[0].length === 5 &&
    limits.deliveries[1].every(msg => msg.startsWith('Normal event ')), 'a health batch in flight does not delay normal events');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
