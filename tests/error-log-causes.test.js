// The error log's fixed causes (docs/error-log.md): why a screen locked as revoked, what kind of save was refused, and
// which step a slow kitchen page waited on. Every one comes from a closed list, with no words, names, ids or errors from
// the page. Synthetic data in the mocked browser only.
const fs = require('fs');
const L = require('./lib');
const { R, ok } = L.results();

const LOCKS = ['held work', 'session time over / settings refused', 'session in date / settings refused', 'device sign-in lost',
  'device sign-in changed', 'locked before a reload', 'other'];
const KINDS = ['booking', 'cancellation clear', 'function sent', 'prep line', 'prep tick', 'order line', 'wastage', 'transfer', 'delivery',
  'batch label', 'recipe', 'drawing', 'minutes', 'minutes sign', 'guide', 'ping', 'mail', 'to-do', 'team', 'shift', 'section tally', 'close check',
  'cleaning', 'cooling', 'prep standard', 'drinks', 'suggestion', 'supplier order tick', 'setting', 'change mark', 'admin', 'other', 'mixed'];
const STEPS = ['clock', 'files', 'device sign-in', 'roster', 'settings', 'invalid setting', 'other'];

const logged = (p, msg) => p.evaluate(m => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}).filter(x => x.msg === m), msg);
const slow = async p => (await logged(p, 'Health: Slow kitchen load')).map(x => x.stack).join();
const later = async p => (await logged(p, 'Health: Kitchen opened later')).length;

(async () => {
  const b = await L.start();

  // ---- the words are the note's words ----
  const note = fs.readFileSync(__dirname + '/../docs/error-log.md', 'utf8');
  const missing = LOCKS.concat(KINDS, STEPS).filter(w => !note.includes('`' + w + '`'));
  ok(!missing.length, 'every word of the three lists is in docs/error-log.md ' + JSON.stringify(missing));

  // ---- Lock screen: revoked ----
  const cause = async p => { const l = await logged(p, 'Lock screen: revoked'); return l.length === 1 ? (/ Cause: ([^.]*)\.$/.exec(l[0].stack) || [])[1] : 'locks: ' + l.length; };
  const refuse = p => p.evaluate(() => { window.__fake.denyListen = /\/config\/main$/; window.__fake.warm(); });
  const locks = [
    ['session in date / settings refused', 'the settings refused in the middle of a session', refuse],
    ['session time over / settings refused', 'the settings refused after the session\'s own time', async p => { await p.evaluate(() => { LK_PREP.state.sessExp = LK_TIME.now() - 180000; }); await refuse(p); }],
    ['other', 'the settings refused in the last two minutes, where the two clocks may disagree', async p => { await p.evaluate(() => { LK_PREP.state.sessExp = LK_TIME.now() + 60000; }); await refuse(p); }],
    ['other', 'the settings refused in the first two minutes after it, the same', async p => { await p.evaluate(() => { LK_PREP.state.sessExp = LK_TIME.now() - 60000; }); await refuse(p); }],
    ['device sign-in lost', 'the device\'s own sign-in ended', p => p.evaluate(async () => { const f = await LK_PREP.book().ready(); await f.au.signOut(f.auth); })],
    ['device sign-in changed', 'another tab gave the device a new sign-in', p => p.evaluate(async () => { const f = await LK_PREP.book().ready(); await f.au.updateCurrentUser(f.auth, { uid: 'anon-replaced', isAnonymous: true }); })],
    // the head chef's role went to someone else while an admin save of theirs was out: the refusal locks, not the settings
    ['held work', 'an admin save refused after its person lost the role', async p => {
      await p.evaluate(async () => {
        const book = LK_PREP.book(), f = await book.ready();
        window.__fake.mode = 'hold';
        book.W([['set', f.fs.doc(f.db, 'kitchens', LK_PREP.state.pin, 'daily', 'synthetic-held'), { example: 1 }]], book.writeContext()).catch(() => {});
      });
      await L.settle(p, 300);
      await p.evaluate(() => {
        const k = 'kitchens/' + LK_PREP.state.pin + '/config/main', c = structuredClone(window.__fake.dump()[k]);
        c.headId = 'sam'; c.sousIds = ['sam']; c.people = c.people.map(x => x.id === 'head' ? Object.assign({}, x, { role: 'staff' }) : x.id === 'sam' ? Object.assign({}, x, { role: 'head' }) : x);
        window.__fake.write(k, c);
      });
      await L.settle(p, 300);
      await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.failHeld('permission-denied'); });
    }, { admin: true, who: 'head' }]
  ];
  for (const [word, label, make, as] of locks) {
    const p = await L.open(b, '#/prep', Object.assign({ who: 'ann', deviceMode: 'shared' }, as));
    await make(p);
    await L.waitFor(p, () => LK_PREP.state.privacyLocked).catch(() => {});
    const got = await cause(p);
    ok(got === word, 'revoked, ' + label + ': ' + got);
    ok(await p.evaluate(() => LK_PREP.state.lockReason === 'revoked' && !LK_PREP.privateAccess()), 'revoked, ' + label + ': the screen is locked as before');
    if (word === 'device sign-in lost') {
      await p.reload(); await L.settle(p, 1200, 300);
      const again = await logged(p, 'Lock screen: revoked');
      ok(again.length === 1 && again[0].n === 2 && / Cause: locked before a reload\.$/.test(again[0].stack), 'revoked, opened again while locked: ' + (again[0] && again[0].stack.replace(/^.*Page/, 'Page')));
    }
    await p.context().close();
  }
  let p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared' });
  await p.evaluate(() => LK_PREP.nightLock());
  await L.waitFor(p, () => LK_PREP.state.privacyLocked);
  const idle = await logged(p, 'Lock screen: idle');
  ok(idle.length === 1 && !/Cause/.test(idle[0].stack), 'any other lock keeps its line as it was');
  await p.context().close();

  // ---- Save refused ----
  p = await L.open(b, '#/prep', { admin: true });
  await p.evaluate(() => { window.__kinds = []; const real = LK_HEALTH.report; LK_HEALTH.report = (name, detail) => { if (name === 'Save refused') window.__kinds.push(detail); return real(name, detail); }; window.__fake.deny = /./; });
  const refused = list => p.evaluate(async list => {
    const book = LK_PREP.book(), f = await book.ready(), day = LK_TIME.day();
    window.__kinds.length = 0;
    const ops = list.map(([op, path, data, merge]) => [op, f.fs.doc.apply(null, [f.db, 'kitchens', LK_PREP.state.pin].concat(path.replace('DAY', day).split('/'))), data, merge]);
    let code = 'saved';
    await book.W(ops).catch(e => { code = e.code; });
    for (let i = 0; i < 40 && !window.__kinds.length; i++) await new Promise(r => setTimeout(r, 25));
    return code + ': ' + window.__kinds.join();
  }, list);
  const secret = { text: 'Synthetic private words' }, line = ['set', 'days/DAY/items/x1', Object.assign({ done: false }, secret)];
  const tick = ['upd', 'days/DAY/items/x1', { done: true, doneBy: 'Synthetic name' }], mark = ['set', 'config/main', { pastEdit: { p: 1 } }, true];
  const cases = [
    ['prep line', [line]], ['prep line', [['upd', 'days/DAY/items/x1', { qty: '4 tubs' }]]], ['prep tick', [tick]], ['prep line', [line, tick]],
    ['prep line', [line, ['upd', 'expiryBatches/x', { used: 1 }], mark]], ['batch label', [['upd', 'expiryBatches/x', { used: 1 }]]],
    ['order line', [['set', 'orders/DAY/lines/x', secret]]], ['wastage', [['set', 'waste/DAY/lines/x', secret]]],
    ['transfer', [['set', 'transfers/DAY/lines/x', secret], ['set', 'transferOpen/x', { open: true }], mark]],
    ['booking', [['set', 'functions/x', { v: 2, canAt: 5, name: 'Synthetic booking' }], ['set', 'functions/x/hist/1', { was: {} }], line, ['set', 'orders/DAY/lines/x', secret]]],
    ['booking', [['set', 'functions/x', { v: 1 }], ['set', 'fncontact/x', { phone: 'none' }]]],
    ['cancellation clear', [['set', 'functions/x', { v: 2, status: 'cancelled', canAt: 5 }]]], ['function sent', [['set', 'fnsent/x', { k: 1 }]]],
    ['delivery', [['set', 'deliveries/x', secret]]],
    ['recipe', [['set', 'recipes/x', { v: 2 }], ['set', 'book/index', { r: {} }, true], ['set', 'recipes/x/hist/1', { was: {} }]]], ['recipe', [['set', 'book/matches', { m: {} }, true]]],
    ['drawing', [['set', 'drawings/x', { v: 1 }], ['set', 'recipes/x', { v: 2 }], ['set', 'book/index', { d: {} }, true]]], ['drawing', [['set', 'drawlib/x', { v: 1 }]]],
    ['minutes', [['set', 'minutes/x/hist/1', {}], ['set', 'minutes/x', { v: 2 }]]], ['guide', [['set', 'guides/x/pages/0', { n: 0 }]]],
    ['ping', [['set', 'notes/x', secret]]], ['ping', [['set', 'directnotes/x', secret]]], ['mail', [['upd', 'mail/x', secret], ['upd', 'mailstat/x', { seen: true }]]],
    ['to-do', [['set', 'todos/x', secret]]], ['close check', [['set', 'closeLooks/x', { st: 'fix' }], ['set', 'mail/x', secret], ['set', 'mailstat/x', {}], ['set', 'todos/x', secret]]],
    ['team', [['set', 'team/DAY', { on: [] }], mark]], ['team', [['set', 'config/rosterLinks', { links: {} }]]], ['shift', [['set', 'shifts/x', { sec: 'x' }]]],
    ['section tally', [['set', 'sections/x', { name: 'Synthetic section' }, true]]], ['cleaning', [['set', 'cleaningDone/x', {}], ['set', 'cleaningActions/x', {}]]],
    // js/cooling.js: the 2 hour start, the 4 hour start and a recorded stage
    ['cooling', [['set', 'cooling/current', { v: 1, run: 'x', rev: 1, windowAt: 5, firstAt: 6, firstBy: 'ann', secondAt: 0, secondBy: '' }]]],
    ['cooling', [['upd', 'cooling/current', { rev: 2, secondAt: 7, secondBy: 'ann' }]]], ['cooling', [['upd', 'cooling/recorded', { run: 'x', firstAt: 7, firstBy: 'ann' }]]],
    ['prep standard', [['set', 'prepStandards/x', secret]]], ['drinks', [['set', 'drinks/x', secret]]], ['suggestion', [['set', 'learned/x', { hidden: true }, true]]],
    ['suggestion', [['set', 'misses/x', { hidden: true }, true]]], ['suggestion', [['set', 'summary/ordnames', secret]]], ['supplier order tick', [['set', 'cutdone/x', { on: true }]]],
    ['setting', [['set', 'config/main', { pingSound: 1 }, true]]], ['setting', [['set', 'config/main', { pinOpen: {} , pastEdit: {} }, true]]], ['setting', [['del', 'pingscreens/x']]],
    ['change mark', [mark]], ['change mark', [['set', 'config/admins', { mailOpened: 5 }, true]]], ['admin', [['set', 'dashwatch/main', { list: [] }]]],
    ['admin', [['upd', 'errors/x', { done: true, doneAt: 5, doneBy: 'Synthetic name' }]]],
    ['other', [['set', 'constructor/x', secret]]], ['mixed', [['set', 'todos/x', secret], ['set', 'waste/DAY/lines/x', secret]]]
  ];
  const seen = new Set();
  for (const [kind, ops] of cases) {
    const got = await refused(ops);
    seen.add(kind);
    ok(got === 'permission-denied: ' + kind, 'a refused save of ' + ops.map(o => o[0] + ' ' + o[1]).join(' + ') + ' is "' + kind + '": ' + got);
  }
  const untried = KINDS.filter(k => !seen.has(k) && k !== 'minutes sign');
  ok(!untried.length, 'every kind on the list is tried ' + JSON.stringify(untried));
  const kept = await logged(p, 'Health: Save refused');
  ok(kept.length === 1 && kept[0].stack === 'prep line' && kept[0].page === '' && !/Synthetic|\/x/.test(JSON.stringify(kept)), 'the log keeps the first kind of the day and nothing of the save itself');
  await p.context().close();

  // ---- Slow kitchen load ----
  const sdk = fs.readFileSync(__dirname + '/fake/firebase-firestore.js', 'utf8'), auth = fs.readFileSync(__dirname + '/fake/firebase-auth.js', 'utf8');
  const sub = '  const s = { ref, next, error: err, last: null, cold: cold(ref) };', del = 'function deliver(s) {', ready = 'authStateReady() { return Promise.resolve(); }';
  if (!sdk.includes(sub) || !sdk.includes(del) || !auth.includes(ready)) throw new Error('The fixture must be able to hold the answers');
  const held = sdk.replace(sub, sub + '\n  if (window.__hold && new RegExp(window.__hold).test(ref.path.join("/"))) { s.held = true; (window.__held = window.__held || []).push(s); }')
    .replace(del, del + '\n  if (s.held) return;') + '\nwindow.__let = src => { window.__hold = ""; (window.__held || []).forEach(s => { if (s.held && new RegExp(src).test(s.ref.path.join("/"))) { s.held = false; if (subs.has(s)) deliver(s); } }); };\n';
  const hold = src => 'window.__hold = ' + JSON.stringify(src) + ';';
  const still = async q => { for (let n = 0; ; n++) { try { await q.clock.pauseAt(await q.evaluate(() => Date.now()) + 200); break; } catch (e) { if (n === 4) throw e; } } await L.settle(q, 100); };
  const run = async (q, ms) => { for (let t = 0; t < ms; t += 250) { await q.clock.runFor(250); await q.evaluate(() => document.readyState); } };
  const go = async (q, hash) => { await q.evaluate(h => { location.hash = h; }, hash); await run(q, 250); };
  const begin = async (o, hash) => { const q = await L.open(b, '#/recipes', Object.assign({ who: 'sam', wait: 100, fakeSDK: { 'firebase-firestore.js': held } }, o)); await still(q); await go(q, hash || '#/prep'); return q; };
  const card = q => q.evaluate(() => !!document.querySelector('[data-wait]'));
  const listUp = q => q.evaluate(() => !!document.querySelector('.nb-row') && !document.querySelector('[data-wait]'));

  p = await begin({ init: hold('login/roster$') });
  await run(p, 8500);
  ok(await slow(p) === 'roster' && await later(p) === 0, 'waiting for the names: the step is "roster", and nothing says it opened ' + await slow(p));
  await p.evaluate(() => window.__let('.')); await run(p, 1500);
  ok(await listUp(p) && await later(p) === 1 && (await logged(p, 'Health: Kitchen opened later'))[0].stack === 'opened in the same visit', 'the list comes up in the same visit: one more note says so');
  await p.context().close();

  p = await begin({ init: hold('config/main$') });
  await run(p, 8500);
  ok(await slow(p) === 'settings', 'waiting for the kitchen\'s settings: ' + await slow(p));
  await go(p, '#/orders');
  await p.evaluate(() => window.__let('.')); await run(p, 1500);
  ok(await later(p) === 1, 'opened on Orders instead of Prep: the same visit');
  // the day has its slow note: a second slow visit adds none, so its opening is not said of the first
  await p.context().close();

  p = await begin({ init: hold('config/main$') });
  await run(p, 8500); await go(p, '#/recipes');
  await p.evaluate(() => window.__let('.')); await run(p, 1000); await go(p, '#/prep'); await run(p, 1500);
  ok(await listUp(p) && await slow(p) === 'settings' && await later(p) === 0, 'they went to Recipes before it opened: nobody knows, so no second note');
  await p.reload(); await L.settle(p, 300); await run(p, 9500);
  ok(await card(p) && (await logged(p, 'Health: Slow kitchen load')).length === 1, 'a second slow visit the same day adds no note');
  await p.evaluate(() => window.__let('.')); await run(p, 1500);
  ok(await listUp(p) && await later(p) === 0, 'and its opening is not said of the first one');
  await p.context().close();

  p = await begin({ init: hold('login/roster$') });
  await run(p, 1000); await go(p, '#/recipes'); await run(p, 9000); await go(p, '#/prep'); await run(p, 1000);
  ok(await card(p) && await p.evaluate(() => /Still waiting/.test(document.querySelector('[data-wait]').innerText)), 'back from Recipes: the card says the same words as before');
  ok(await slow(p) === '', 'the time spent on Recipes is not counted as waiting ' + await slow(p));
  await run(p, 5500);
  ok(await slow(p) === '', 'back for less than 8 seconds: still no note');
  await run(p, 2000);
  ok(await slow(p) === 'roster', 'back for 8 seconds: the wait counts from there ' + await slow(p));
  await p.context().close();

  p = await begin({ init: hold('login/roster$') });
  await run(p, 4000); await go(p, '#/orders'); await run(p, 4500);
  ok(await slow(p) === 'roster', 'straight from Prep to Orders the count goes on');
  await p.context().close();

  p = await begin({ init: hold('login/roster$'), noTok: true });
  await run(p, 8500);
  await p.evaluate(() => window.__let('.')); await run(p, 1500);
  ok(!await card(p) && await slow(p) === 'roster' && await later(p) === 0 && await p.evaluate(() => !!document.querySelector('#pf1')), 'a PIN box is not the kitchen opened');
  await p.context().close();

  p = await begin({ init: hold('config/main$') + 'window.__fake = { mode: "ok", writes: [], reads: [], denyListen: /\\/items$/ };' });
  await run(p, 8500);
  await p.evaluate(() => window.__let('.')); await run(p, 1500);
  ok(!await card(p) && await slow(p) === 'settings' && await later(p) === 0, 'a list that could not be read is not the kitchen opened');
  await p.context().close();

  p = await begin({ init: hold('login/roster$') });
  await run(p, 3000);
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await run(p, 7000);
  await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await run(p, 9500);
  ok(await card(p) && await slow(p) === '', 'a visit broken by another app is not counted');
  await p.context().close();

  const offline = q => q.evaluate(() => { Object.defineProperty(navigator, 'onLine', { configurable: true, value: false }); window.dispatchEvent(new Event('offline')); });
  p = await begin({ init: hold('login/roster$') });
  await run(p, 3000); await offline(p); await run(p, 1000);
  await p.evaluate(() => { delete navigator.onLine; window.dispatchEvent(new Event('online')); }); await run(p, 9500);
  ok(await card(p) && await slow(p) === '', 'a visit that lost its signal on the way is not counted');
  await p.context().close();

  // a lock between the slow note and the opening: another visit
  p = await begin({ who: 'ann', deviceMode: 'shared', init: hold('config/main$') });
  await run(p, 8500);
  ok(await slow(p) === 'settings', 'a shared screen waits for the settings ' + await slow(p));
  await p.evaluate(() => LK_PREP.nightLock()); await run(p, 500);
  ok(await p.evaluate(() => LK_PREP.state.privacyLocked), 'and locks while it waits');
  await p.fill('#pf1', '2222'); await run(p, 1500); await p.evaluate(() => window.__let('.')); await run(p, 1500);
  ok(await listUp(p) && await later(p) === 0, 'opened after the lock and a PIN: not said of the visit before');
  await p.context().close();

  // the list is on the device, the server has not answered for it yet
  p = await begin({ init: hold('config/main$') });
  await run(p, 8500);
  await p.evaluate(() => { window.__fake.chill(/\/items$/); window.__let('.'); }); await run(p, 1500);
  ok(await listUp(p) && await p.evaluate(() => LK_PREP.state.itemsState) === 'ok' && await later(p) === 0, 'a list from the copy on the device is not the kitchen opened');
  await p.evaluate(() => window.__fake.warmOne(/\/items$/)); await run(p, 500);
  ok(await later(p) === 1, 'the server answers for the same list: now it is');
  await p.context().close();

  p = await begin({ init: hold('config/main$') });
  await run(p, 8500);
  await p.evaluate(() => { window.__fake.chill(/\/items$/); window.__let('.'); }); await run(p, 1500);
  await go(p, '#/minutes'); await run(p, 1000);
  ok(!await card(p) && await p.evaluate(() => !!document.querySelector('#prep-root')), 'Minutes is up, on the same kind of page');
  await p.evaluate(() => window.__fake.warm()); await go(p, '#/prep'); await run(p, 1500);
  ok(await listUp(p) && await later(p) === 0, 'they went to Minutes and came back: the wait had ended, so no second note');
  await p.context().close();

  p = await begin({ init: hold('config/main$') });
  await run(p, 8500); await go(p, '#/guides');
  ok(await card(p) && await slow(p) === 'settings', 'on to Guides while it is still loading: the wait goes on');
  await p.evaluate(() => window.__let('.')); await run(p, 1500);
  ok(!await card(p) && await p.evaluate(() => LK_PREP.state.name) === 'guides', 'Guides is up');
  await go(p, '#/prep'); await run(p, 1500);
  ok(await listUp(p) && await later(p) === 0, 'back on Prep: the wait ended on Guides, so no second note');
  await p.context().close();

  // pages of their own wait behind the same card, then open in its place: the wait ends there too
  for (const hash of ['#/fn', '#/deliveries', '#/cleaning', '#/suppliers', '#/manage', '#/functions']) {
    p = await begin({ admin: true, who: 'head', init: hold('login/roster$') });
    await run(p, 8500); await go(p, hash);
    ok(await card(p) && await slow(p) === 'roster', 'on to ' + hash + ' while it is still loading: the wait goes on');
    await p.evaluate(() => window.__let('.')); await run(p, 2000);
    ok(!await card(p) && await p.evaluate(() => !document.querySelector('#prep-root') && LK_PREP.privateAccess()), hash + ' is up, on its own page');
    await go(p, '#/prep'); await run(p, 1500);
    ok(await listUp(p) && await later(p) === 0, 'back on Prep from ' + hash + ': the wait had ended, so no second note');
    await p.context().close();
  }

  // a device that slept: its timers come late, all at once, with nothing else to tell it by
  p = await begin({ init: hold('login/roster$') });
  await run(p, 1000); await p.clock.fastForward(12000); await run(p, 500);
  ok(await card(p) && await slow(p) === '', 'the 8 seconds were up while the device stood still: not a slow load ' + await slow(p));
  await run(p, 6500);
  ok(await slow(p) === '', 'it counts again from there: still no note at 7 seconds');
  await run(p, 1500);
  ok(await slow(p) === 'roster', 'and a true 8 seconds after it is noted ' + await slow(p));
  await p.context().close();

  // the card's own redraw at 8 seconds is the only one
  const drawn = q => q.evaluate(() => { window.__drawn = 0; new MutationObserver(l => { window.__drawn += l.filter(x => x.addedNodes.length).length ? 1 : 0; }).observe(LK_PREP.state.root, { childList: true }); });
  p = await begin({ init: hold('login/roster$') });
  await run(p, 7000); await drawn(p); await run(p, 1500);
  ok(await slow(p) === 'roster' && await p.evaluate(() => window.__drawn) === 1, 'at 8 seconds the card is drawn once ' + await p.evaluate(() => window.__drawn));
  await p.context().close();
  p = await begin({ init: hold('login/roster$') });
  await run(p, 1000); await go(p, '#/recipes'); await run(p, 9000); await go(p, '#/prep'); await run(p, 1000); await drawn(p); await run(p, 7500);
  ok(await slow(p) === 'roster' && await p.evaluate(() => window.__drawn) === 0, 'the count that began again on the way back draws nothing ' + await p.evaluate(() => window.__drawn));
  await p.context().close();

  // a phone whose storage is full: nothing is said to be kept, one try a call, and the next one can still be kept
  const full = 'window.__full = true; window.__tries = 0; { const was = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === "lk.errlog" && window.__full) { window.__tries++; throw new DOMException("full", "QuotaExceededError"); } return was.call(this, k, v); }; }';
  p = await begin({ init: hold('config/main$') + full });
  await p.evaluate(() => { window.__tries = 0; }); await run(p, 8500);
  ok(await p.evaluate(() => window.__tries) === 1, 'full storage: the slow note is tried once ' + await p.evaluate(() => window.__tries));
  await p.evaluate(() => { window.__full = false; window.__let('.'); }); await run(p, 1500);
  ok(await listUp(p) && await later(p) === 0, 'full storage: the slow note was not kept, so nothing says it opened');
  const tries = await p.evaluate(() => {
    window.__full = true; window.__tries = 0;
    const a = LK_HEALTH.report('Slow interaction', 'one'), n = window.__tries; window.__full = false;
    return [a, n, LK_HEALTH.report('Slow interaction', 'two'), LK_HEALTH.report('Slow interaction', 'three')];
  });
  ok(JSON.stringify(tries) === '[false,1,true,false]', 'full storage: one try, not kept; then kept once ' + JSON.stringify(tries));
  await p.context().close();

  // the allowance at its edge: all 14 kinds in one day are sent, and two days of them kept
  const FOURTEEN = Array.from({ length: 16 }, (x, i) => 'Health: Synthetic ' + String.fromCharCode(65 + i));
  p = await L.open(b, '#/recipes', { who: '' });
  await still(p);
  const all = await p.evaluate(async names => {
    localStorage.removeItem('lk.errlog');
    const sent = []; LK_ERR.setSender(l => { l.forEach(x => sent.push(x.msg)); return Promise.resolve(); });
    names.forEach(n => LK_ERR.event(n, 'synthetic'));
    for (let i = 0; i < 6; i++) { LK_ERR.flush(); await new Promise(r => r()); await null; await null; }
    return sent;
  }, FOURTEEN);
  ok(all.length === 14 && new Set(all).size === 14, '14 kinds are sent in a day, no more: ' + all.length);
  await p.evaluate(names => { LK_ERR.setSender(null); localStorage.removeItem('lk.errlog'); names.slice(0, 14).forEach(n => LK_ERR.event(n, 'synthetic')); }, FOURTEEN);
  await p.clock.setFixedTime(await p.evaluate(() => Date.now()) + 86400000);
  const kept28 = await p.evaluate(names => { names.forEach(n => LK_ERR.event(n, 'synthetic')); return Object.keys(JSON.parse(localStorage.getItem('lk.errlog')).list).length; }, FOURTEEN);
  ok(kept28 === 28, 'two days of them wait on a phone with no session, no more: ' + kept28);
  await p.context().close();

  p = await begin({ init: hold('/items$') });
  await run(p, 9500);
  ok(await slow(p) === '', 'only today\'s list is late: the page has its own rows, no note');
  await p.context().close();

  p = await begin({ fakeSDK: { 'firebase-firestore.js': 'await new Promise(() => {});\n' + sdk } });
  await run(p, 8500);
  ok(await slow(p) === 'files', 'waiting for the database files: ' + await slow(p));
  await p.context().close();

  p = await begin({ fakeSDK: { 'firebase-auth.js': auth.replace(ready, 'authStateReady() { return new Promise(() => {}); }') } });
  await run(p, 8500);
  ok(await slow(p) === 'device sign-in', 'waiting for the device\'s own sign-in: ' + await slow(p));
  await p.context().close();

  // js/boot.js stops waiting for the clock 10 seconds after the page opened. On a slow machine that came before the card had
  // stood for 8, so here it waits longer
  p = await begin({ init: 'const real = window.fetch, later = window.setTimeout; window.fetch = (u, o) => o && o.method === "HEAD" ? new Promise(() => {}) : real(u, o); window.setTimeout = (f, ms, ...a) => later(f, ms === 10000 ? 60000 : ms, ...a);' });
  await run(p, 8500);
  ok(await card(p) && await slow(p) === 'clock', 'waiting for the clock: ' + await slow(p));
  await p.context().close();

  p = await begin({ who: '', init: 'localStorage.setItem("lk.prep.pin", "not-a-code")' });
  await run(p, 8500);
  ok(await slow(p) === 'invalid setting', 'a kitchen code on the device that cannot be one: ' + await slow(p));
  ok(!JSON.stringify(await logged(p, 'Health: Slow kitchen load')).includes('not-a-code'), 'and the code itself is not in the note');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
