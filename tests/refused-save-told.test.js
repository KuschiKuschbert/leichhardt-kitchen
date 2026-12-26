// A save the server refused, or whose answer was lost, while the screen was locked (tellNo() in js/prep.js,
// docs/device-sessions.md). tests/settled-before.test.js holds that it is told at all. This holds that it is told right
// (the reviews of 26 Dec 2026): a lost answer is never a plain Not saved, several refused saves are all named until OK,
// whatever other slips come, the words say to check first, since it may have been done elsewhere (nothing is looked for),
// a delivery or a trip is never recorded twice, and what the book writes by itself is no failed save.
const L = require('./lib'), M = require('../js/functions.js'), F = require('./supplier-fixtures');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW));
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
const slip = p => p.evaluate(() => [...document.querySelectorAll('.p-toast')].map(e => e.innerText).join(' ').replace(/\s+/g, ' '));
// what she can see now (a slip behind another one is hidden), and OK on it
const seen = p => p.evaluate(() => [...document.querySelectorAll('.p-toast')].filter(e => e.getClientRects().length).map(e => e.innerText).join(' ').replace(/\s+/g, ' '));
const okay = async p => { await p.locator('.p-toast-bad:visible .p-toast-btn').first().click(); await run(p, 300); };
const listen = p => p.evaluate(() => { window.__heard = []; const say = () => document.querySelectorAll('.p-sync, .p-toast').forEach(e => { const t = e.innerText.replace(/\s+/g, ' ').trim(); if (t && !__heard.includes(t)) __heard.push(t); }); new MutationObserver(say).observe(document.body, { subtree: true, childList: true, characterData: true }); say(); });
const heard = p => p.evaluate(() => __heard.join(' | '));
const hold = async (p, tap) => { await p.evaluate(() => { __fake.mode = 'hold'; }); await tap(); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000); };
const go = async (p, hash) => { await p.evaluate(h => { location.hash = h; }, hash); await run(p, 800); };
// locked, answered behind the lock (code; '' no answer), a new device sign-in unless same, then the same person's PIN
const lock = async (p, code, same) => {
  await run(p, 300); await p.evaluate(() => LK_PREP.nightLock()); await run(p, 300);
  await p.evaluate(c => { __fake.mode = 'ok'; if (c) __fake.failHeld(c); }, code); await run(p, 300);
  if (!same) await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); });
  await run(p, 1500);
};
const pin = async (p, v) => { if (!await p.$('#pf1')) { await p.locator('button:visible', { hasText: /^\s*Ann\s*$/ }).first().click().catch(() => {}); await run(p, 800); } await listen(p); await p.fill('#pf1', v); await run(p, 1500); };
const line = (text, x) => Object.assign({ text, qty: '1 tub', station: 'Larder', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 3600000, done: false, deleted: false, by: 'bo' }, x || {});
const tick = async p => { await L.waitFor(p, () => !!document.querySelector('.nb-box[data-id="tz"]')); await hold(p, async () => { await p.locator('.nb-box[data-id="tz"]').first().click(); await run(p, 300); if (!await p.$('#pt-sheet [data-pt="choose"][data-id="ann"]')) await p.locator('#pt-sheet [data-pt="others"]').click(); await p.locator('#pt-sheet [data-pt="choose"][data-id="ann"]').click(); }); };
const zebra = { [key('days', today, 'items', 'tz')]: line('Slice zebra') };
const inside = p => p.evaluate(() => LK_PREP.privateAccess() && !LK_PREP.unsent());

(async () => {
  const b = await L.start(), only = process.env.ONLY;
  const part = async (name, opts, fn) => {
    if (only && !only.split('|').some(x => name.includes(x))) return;
    const p = await L.open(b, '#/prep', Object.assign({ who: 'ann', deviceMode: 'shared', wait: 1400 }, opts));
    try { await fn(p, name + ': '); ok(!p.errors.length, name + ': no page errors ' + p.errors.join(' | ')); }
    catch (e) { ok(false, name + ': ' + String(e.message || e).split('\n')[0]); }
    await p.context().close();
  };
  try {
    // 1. A lost answer: the delivery may be there, so its try is kept and Save checks that same one, never a second record
    for (const same of [false, true]) await part('delivery, lost answer' + (same ? ', same sign-in' : ''), {}, async (p, at) => {
      await go(p, '#/deliveries'); await L.waitFor(p, () => !!document.querySelector('#dl-supplier'), null, 6000); await p.fill('#dl-supplier', 'Zebra Foods'); await p.fill('#dl-chilled', '3');
      // the save reads the record first, so only the write is held
      await p.evaluate(() => { const fs = LK_PREP.book().fs(), make = fs.writeBatch; fs.writeBatch = function () { const b = make.apply(fs, arguments), go = b.commit; b.commit = function () { __fake.mode = 'hold'; fs.writeBatch = make; return go.apply(b, arguments); }; return b; }; });
      await p.locator('[data-dl="save"]').click(); await L.waitFor(p, () => LK_PREP.unsent() && __fake.mode === 'hold', null, 4000);
      const w = await p.evaluate(() => { const x = __fake.writes.flat().filter(x => /\/deliveries\//.test(x.path)).pop(); return { path: x.path, data: x.data }; });
      await lock(p, 'unavailable', same); await p.evaluate(x => __fake.write(x.path, x.data), w);   // it was saved: only the answer was lost
      await pin(p, '2222'); await go(p, '#/deliveries'); const t = await p.evaluate(() => document.body.innerText);
      ok(/could not be confirmed/.test(t) && !/Not saved\. Your details are kept/.test(t), at + 'the page says it could not be confirmed, not Not saved');
      ok(/The delivery may not be saved\. Check before you do it again\./.test(await heard(p)) && !/Not saved/.test(await heard(p)), at + 'and so does the slip (' + await heard(p) + ')');
      await p.locator('[data-dl="save"]').click(); await run(p, 1500);
      const n = await p.evaluate(() => Object.keys(__fake.dump()).filter(k => /\/deliveries\//.test(k) && __fake.dump()[k].supplier === 'Zebra Foods').length);
      ok(n === 1, at + 'Save again records no second delivery (' + n + ')');
    });
    // its first send got there and only the answer was lost; the second send is refused. Nobody can tell that from a plain
    // refusal, so the try is kept and Save looks for that same delivery. there false: it never got there, and Save saves it
    for (const same of [false, true]) for (const there of [true, false]) await part('delivery, refused, ' + (there ? 'there after all' : 'not there') + (same ? ', same sign-in' : ''), {}, async (p, at) => {
      await go(p, '#/deliveries'); await L.waitFor(p, () => !!document.querySelector('#dl-supplier'), null, 6000); await p.fill('#dl-supplier', 'Zebra Foods'); await p.fill('#dl-chilled', '3');
      await p.evaluate(() => { const fs = LK_PREP.book().fs(), make = fs.writeBatch; fs.writeBatch = function () { const b = make.apply(fs, arguments), go = b.commit; b.commit = function () { __fake.mode = 'hold'; fs.writeBatch = make; return go.apply(b, arguments); }; return b; }; });
      await p.locator('[data-dl="save"]').click(); await L.waitFor(p, () => LK_PREP.unsent() && __fake.mode === 'hold', null, 4000);
      const w = await p.evaluate(() => { const x = __fake.writes.flat().filter(x => /\/deliveries\//.test(x.path)).pop(); return { path: x.path, data: x.data }; });
      await lock(p, 'permission-denied', same); if (there) await p.evaluate(x => __fake.write(x.path, x.data), w);
      if (same) await p.evaluate(() => { __fake.deny = /\/deliveries\//; });   // under the same sign-in the book sends it once more
      await pin(p, '2222'); await p.evaluate(() => { __fake.deny = null; }); await go(p, '#/deliveries');
      ok(/Not saved: the delivery\. Check that it is not done already, then try again\./.test(await heard(p)) && await inside(p), at + 'it says Not saved, and to check first (' + await heard(p) + ')');
      await p.locator('[data-dl="save"]').click(); await run(p, 1500);
      const d = await p.evaluate(() => Object.keys(__fake.dump()).filter(k => /\/deliveries\//.test(k) && __fake.dump()[k].supplier === 'Zebra Foods'));
      ok(d.length === 1 && d[0] === w.path, at + 'Save again leaves one delivery, that same one (' + d.length + ')');
    });
    const task = { root: 'cz', prev: '', next: '', text: 'Wipe the zebra', area: 'Pass', section: '', sectionName: '', shared: true, dows: [0, 1, 2, 3, 4, 5, 6], guide: '', from: L.NOW - 14 * 86400000, until: 253402178400000, at: L.NOW - 15 * 86400000, by: 'sam' };
    const main = L.seed()[key('config', 'main')];
    await part('clean, lost answer', { extra: { [key('cleaningTasks', 'cz')]: task, [key('config', 'main')]: Object.assign({}, main, { staffSee: Object.assign({}, main.staffSee, { cleaning: true }) }) } }, async (p, at) => {
      await go(p, '#/cleaning'); const g = p.locator('[data-cln="group"][aria-expanded="false"]'); if (await g.count()) await g.first().click(); await run(p, 300);
      await hold(p, async () => { await p.locator('[data-cln="tick"]').first().click(); await run(p, 300); const who = p.locator('#cln-worker-sheet [data-id="ann"]'); if (await who.count()) await who.first().click(); });
      await lock(p, 'unavailable'); await pin(p, '2222'); await go(p, '#/cleaning'); const t = await p.evaluate(() => document.body.innerText);
      const h = await heard(p); ok(/Wipe the zebra may not be saved|Could not confirm this tick\. Refresh to check/.test(h + t) && !/Not saved[.:]/.test(h + t), at + 'it may not be saved, never Not saved (' + h + ')');
    });
    // the page still shows the same words for an older one: this one is told on its own
    await part("a clean, an older one's words", { extra: { [key('cleaningTasks', 'cz')]: task, [key('config', 'main')]: Object.assign({}, main, { staffSee: Object.assign({}, main.staffSee, { cleaning: true }) }) } }, async (p, at) => {
      await go(p, '#/cleaning'); const g = p.locator('[data-cln="group"][aria-expanded="false"]'); if (await g.count()) await g.first().click(); await run(p, 300);
      await hold(p, async () => { await p.locator('[data-cln="tick"]').first().click(); await run(p, 300); const who = p.locator('#cln-worker-sheet [data-id="ann"]'); if (await who.count()) await who.first().click(); });
      await lock(p, 'permission-denied');
      // the older words stay up, and the page has them for this one too but does not draw them again
      await p.evaluate(() => { const d = document.createElement('p'); d.textContent = 'Not saved. Tap Refresh, then try again.'; document.body.appendChild(d); document.head.insertAdjacentHTML('beforeend', '<style>.cln-page{display:none}</style>'); });
      await pin(p, '2222'); const h = await heard(p); ok(/Not saved: Wipe the zebra\./.test(h), at + 'it is told by name (' + h + ')');
    });
    // the page's own words, with the answer as tellNo() gives it, since a new PIN most often draws the page anew
    await part("a clean, the page's words", { extra: { [key('cleaningTasks', 'cz')]: task, [key('config', 'main')]: Object.assign({}, main, { staffSee: Object.assign({}, main.staffSee, { cleaning: true }) }) } }, async (p, at) => {
      await p.evaluate(() => { const make = LK_PREP.cleaning; LK_PREP.cleaning = function () { return Object.assign({}, make.apply(this, arguments), { tick: () => Promise.reject({ code: 'unavailable', unsure: true, told: { names: [], said: false } }) }); }; });
      await go(p, '#/cleaning'); const g = p.locator('[data-cln="group"][aria-expanded="false"]'); if (await g.count()) await g.first().click(); await run(p, 300);
      await p.locator('[data-cln="tick"]').first().click(); await run(p, 300); const who = p.locator('#cln-worker-sheet [data-id="ann"]'); if (await who.count()) await who.first().click(); await run(p, 500);
      const t = await p.evaluate(() => document.body.innerText); ok(/Could not confirm this tick\. Refresh to check/.test(t) && !/Not saved\. Tap Refresh/.test(t), at + 'it says to check, not Not saved ' + JSON.stringify(t.match(/[^\n]*(not saved|could not)[^\n]*/gi)));
    });
    // looked for and not there: that is a plain Not saved again, by name, with the words back
    await part('line, lost answer and not there', {}, async (p, at) => {
      await hold(p, async () => { await p.fill('#p-text', 'Pickled yak'); await p.keyboard.press('Enter'); }); await lock(p, 'unavailable');
      await p.evaluate(() => { Object.keys(__fake.dump()).filter(k => __fake.dump()[k].text === 'Pickled yak').forEach(k => __fake.write(k, null)); }); await pin(p, '2222'); await go(p, '#/prep');
      ok(/Not saved: Pickled yak\. Check that it is not done already, then try again\. Pickled yak is kept in the add box on the prep list\./.test(await slip(p)) && await p.$eval('#p-text', e => e.value) === 'Pickled yak', at + 'Not saved, and the words are back (' + await slip(p) + ')');
    });

    // 2. another Not saved in the same moment, on the page or on a slip, is about something else
    for (const where of ['page', 'slip']) await part('another failure on the ' + where, { extra: zebra }, async (p, at) => {
      await tick(p); await lock(p, 'permission-denied');
      await p.evaluate(w => { let n = 0; const t = setInterval(() => {
        if (!LK_PREP.privateAccess()) return; if (/Slice zebra/.test([...document.querySelectorAll('.p-toast')].map(e => e.innerText).join()) || n > 20) { clearInterval(t); return; }
        n++; if (w === 'slip') { LK_PREP.toast('Could not save the menu.', { label: 'OK', fn() {} }, 0, 'bad'); return; }
        const d = document.createElement('p'); d.textContent = 'Not saved: menu ' + n; document.body.appendChild(d); }, 70); }, where);
      await pin(p, '2222');
      ok(/Not saved: Slice zebra\./.test(await heard(p)) && await inside(p), at + 'the tick is still told, by name (' + await heard(p) + ')');
    });

    // 3. nothing is looked for: it may have been done on another device meanwhile, so the words say to check before it is done
    // again. The same numbers are no proof either (review of 26 Dec 2026)
    await part('tick made on another device', { extra: zebra }, async (p, at) => {
      await tick(p); await lock(p, 'permission-denied');
      await p.evaluate(k => { const w = __fake.writes.flat().filter(x => x.path === k).pop(); __fake.write(k, Object.assign({}, __fake.dump()[k], w.data, { doneBy: 'Bo', doneById: 'bo', by: 'bo' })); }, key('days', today, 'items', 'tz'));
      await pin(p, '2222'); await go(p, '#/prep'); ok(/Not saved: Slice zebra\. Check that it is not done already, then try again\./.test(await heard(p)) && await inside(p), at + 'it says Not saved, and to check first (' + await heard(p) + ')');
    });
    const old = L.ymd(new Date(L.NOW - 5 * 86400000)), rec = { dir: 'out', venue: 'Other venue', person: 'Jo', text: 'Butter', amount: 2, unit: 'kg', note: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 5 * 86400000, deleted: false, by: 'bo' };
    for (const back of [true, false]) await part('loan ' + (back ? 'returned on another device' : 'still open'), { extra: { [key('transfers', old, 'lines', 'loan')]: rec, [key('transferOpen', old + '_loan')]: { date: old, lineId: 'loan', record: rec, open: true } } }, async (p, at) => {
      await go(p, '#/transfers'); await L.waitFor(p, () => !!document.querySelector('.tr-outstanding [data-p="tr-return"]'));
      await hold(p, () => p.click('.tr-outstanding [data-p="tr-return"]')); await lock(p, 'permission-denied');
      const bo = Object.assign({}, rec, { returned: true, returnedBy: 'Bo', returnedById: 'bo', returnedAt: L.NOW });
      if (back) await p.evaluate(([a, b, r, d]) => { __fake.write(a, r); __fake.write(b, { date: d, lineId: 'loan', record: r, open: false }); }, [key('transfers', old, 'lines', 'loan'), key('transferOpen', old + '_loan'), bo, old]);
      const n = await p.evaluate(() => __fake.writes.length); await pin(p, '2222'); const h = await heard(p);
      ok(/Not saved: Butter\. Check that it is not done already, then try again\./.test(h) && await inside(p), at + 'it says Not saved, and to check first (' + h + ')');
      ok(!(await p.evaluate(x => __fake.writes.slice(x).flat().some(w => /transfer/.test(w.path)), n)), at + 'nothing is sent again');
    });
    const at = hm => M.kat(today, M.hmMin(hm)), people = ['sam', 'ann', 'bo'].map(id => ({ id, name: id[0].toUpperCase() + id.slice(1), role: id === 'bo' ? 'head' : 'staff', add: true, tick: true, del: id === 'bo', active: true }));
    const wed = M.derive({ v: 1, status: 'confirmed', name: 'Wedding reception', date: today, start: at('17:30'), loc: 'Marquee', guests: 40, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0, rounds: [{ at: at('18:30'), note: '' }],
      lines: [['antipasto-platter', 'Antipasto Platter', 4], ['pizza-platter', 'Pizza Platter', 3]].map(([rid, name, q]) => ({ rid, name, unit: 'platter', spec: '', fp: '', qty: q, u: M.toU([q]) })), was: {}, chg: [], cBy: 'bo', cAt: 1, confBy: 'bo', confAt: 1, by: 'bo', upd: L.NOW - 3600000 });
    const trip = key('fnsent', 'wed_' + wed.rounds[0].at + '_t1');
    await part('trip confirmed on another device', { who: 'ann', clock: at('18:35'), extra: { [key('config', 'main')]: { people, headId: 'bo', sousIds: ['bo'], pingIds: ['bo'], fnIds: ['ann', 'bo'], staffIds: ['sam', 'ann', 'bo'], showBadges: true }, [key('functions', 'wed')]: wed,
      [trip]: { fid: 'wed', at: wed.rounds[0].at, day: today, k: 1, n: { 'antipasto-platter': 4 }, sentAt: at('18:34'), sentBy: 'sam', by: 'sam' } } }, async (p, a) => {
      await go(p, '#/fn/now'); await L.waitFor(p, () => !!document.querySelector('[data-fn="trip-out"]'), null, 6000).catch(async () => { throw new Error((await p.evaluate(() => document.body.innerText)).slice(0, 900).replace(/\s+/g, ' ')); }); await hold(p, () => p.locator('[data-fn="trip-out"]').first().click()); await lock(p, 'permission-denied');
      await p.evaluate(k => __fake.write(k, Object.assign({}, __fake.dump()[k], { outAt: LK_TIME.now(), outBy: 'bo', outFor: false, by: 'bo' })), trip);
      await pin(p, '2222'); ok(/Not saved: Wedding reception trip 1 \(4 Antipasto\) not confirmed\. It may have been confirmed or taken back already\./.test(await heard(p)) && await inside(p), a + 'it says it may have been confirmed already (' + await heard(p) + ')');
    });
    // the answer to a trip was lost and it is there: it may not be saved, never Not saved, and it is not picked again
    await part('trip, lost answer', { who: 'ann', clock: at('18:35'), extra: { [key('config', 'main')]: { people, headId: 'bo', sousIds: ['bo'], pingIds: ['bo'], fnIds: ['bo'], staffIds: ['sam', 'ann', 'bo'], showBadges: true }, [key('functions', 'wed')]: wed } }, async (p, a) => {
      await go(p, '#/fn/now'); await L.waitFor(p, () => !!document.querySelector('.fn-svc-row [data-fn="send"]'), null, 6000); await p.locator('.fn-svc-row [data-fn="pick"]', { hasText: 'Pizza' }).click(); await run(p, 200);
      await hold(p, () => p.locator('.fn-svc-row [data-fn="send"]').first().click()); await lock(p, 'unavailable'); await pin(p, '2222');
      const t = await seen(p), h = await heard(p); ok(/Trip 1 \(1 Pizza\) may not be saved\. Check before you do it again\./.test(t) && !/Not saved/.test(h) && await inside(p), a + 'it says to check (' + h + ')');
      const page = (await p.evaluate(() => document.querySelector('.fn-svc-row')?.parentNode.innerText || document.body.innerText)).replace(/\s+/g, ' '); ok(!/In this trip/.test(page) && /1 of 7 sent in 1 trip/.test(page), a + 'and the trip is there, not picked again (' + page.slice(0, 200) + ')');
    });
    /* A trip is an event: two cooks each carry 2 pizza platters of the round and both press Send. The second is refused, and
       its platters are not in the book, though the trip there has the same number and the same platters. all: everything
       left, so the round's own Sent goes with it. The very same send, there after all: her picks are not put up for a second trip */
    const cooks = { [key('config', 'main')]: { people, headId: 'bo', sousIds: ['bo'], pingIds: ['bo'], fnIds: ['bo'], staffIds: ['sam', 'ann', 'bo'], showBadges: true }, [key('functions', 'wed')]: wed }, round = key('fnsent', 'wed_' + wed.rounds[0].at);
    for (const [name, same, all, by] of [['same sign-in', true, false, 'sam'], ['new sign-in', false, false, 'sam'], ['everything left', false, true, 'sam'], ['her other phone', false, false, 'ann'], ['her own, there after all', false, false, 'own'], ['her own, taken back since', false, false, 'void']]) await part('two cooks send trip 1, ' + name, { who: 'ann', clock: at('18:35'), extra: cooks }, async (p, a) => {
      await go(p, '#/fn/now'); await L.waitFor(p, () => !!document.querySelector('.fn-svc-row [data-fn="send"]'), null, 6000);
      if (!all) { await p.locator('.fn-svc-row [data-fn="pick"]', { hasText: 'Pizza' }).click(); await run(p, 200); await p.locator('.fn-svc-row [data-fn="pick-more"][aria-label*="Pizza"]').click(); await run(p, 200); }
      await hold(p, () => p.locator('.fn-svc-row [data-fn="send"]').first().click()); await lock(p, 'permission-denied', same);
      const mine = await p.evaluate(k => __fake.writes.flat().filter(x => x.path === k).pop().data, trip);
      ok(JSON.stringify(mine.n) === JSON.stringify(all ? { 'antipasto-platter': 4, 'pizza-platter': 3 } : { 'pizza-platter': 2 }), a + 'she sent ' + JSON.stringify(mine.n));
      const there = by === 'own' ? mine : by === 'void' ? Object.assign({}, mine, { void: true, voidAt: at('18:36'), voidBy: 'bo', by: 'bo' }) : Object.assign({}, mine, { sentAt: mine.sentAt - 20000, sentBy: by, by });
      await p.evaluate(([k, d]) => __fake.write(k, d), [trip, there]); if (all) await p.evaluate(([k, d]) => __fake.write(k, d), [round, { fid: 'wed', at: wed.rounds[0].at, day: today, sent: true, sentAt: there.sentAt, sentBy: by, by }]);
      if (same) await p.evaluate(() => { __fake.deny = /fnsent/; }); await pin(p, '2222'); const h = await heard(p) + ' ' + await p.evaluate(() => document.querySelector('#lk-live')?.innerText || '');
      ok((all ? /Not saved: trip 1 \(4 Antipasto, 3 Pizza\) was not sent\. .*[Cc]heck what is left and send again\./ : /Not saved: trip 1 \(2 Pizza\) was not sent\. .*Your picks are kept: check what is left and send again\./).test(h) && !/Trip 1 sent/.test(h) && await inside(p), a + 'it says trip 1 was not sent (' + h + ')');
      await go(p, '#/fn/now'); const t = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
      if (by === 'sam' && !all) ok(/2 of 7 sent in 1 trip\. 5 left/.test(t), a + 'the page shows what is left (' + t.slice(0, 200) + ')');
      if (by === 'own') { ok(/2 of 7 sent in 1 trip\. 5 left/.test(t) && !/In this trip/.test(t), a + 'the trip is there, and nothing is picked again (' + t.slice(0, 300) + ')'); }
      if (by === 'void') ok(/In this trip: 2 Pizza/.test(t), a + 'taken back, so her picks are there to send (' + t.slice(0, 300) + ')');
      if (all) ok(!(await p.$('.fn-svc-row [data-fn="send"]')), a + 'the round stays sent by the other trip');
    });
    // two trips and a tick, all refused behind the lock: all three are named until OK, in either order. Only trip 1's picks
    // come back (the round holds one lot), so only its words say so
    for (const first of ['trips', 'tick']) for (const same of [false, true]) await part('two trips and a tick, ' + first + ' first' + (same ? ', same sign-in' : ''), { who: 'ann', clock: at('18:35'), extra: Object.assign({}, cooks, zebra) }, async (p, a) => {
      const trips = async () => { await go(p, '#/fn/now'); await L.waitFor(p, () => !!document.querySelector('.fn-svc-row [data-fn="send"]'), null, 6000);
        for (const kind of ['Pizza', 'Antipasto']) { await p.locator('.fn-svc-row [data-fn="pick"]', { hasText: kind }).click(); await run(p, 200); await p.evaluate(() => { __fake.mode = 'hold'; }); await p.locator('.fn-svc-row [data-fn="send"]').first().click(); await run(p, 1800); } };
      if (first === 'trips') { await trips(); await go(p, '#/prep'); await tick(p); } else { await tick(p); await trips(); }
      if (first === 'trips') await go(p, '#/fn/now');
      await lock(p, 'permission-denied', same); if (same) await p.evaluate(() => { __fake.deny = /fnsent|\/items\//; }); await pin(p, '2222'); await run(p, 1500);
      const t = await seen(p); ok(/Not saved: Slice zebra\./.test(t) && /trip 1 \(1 Pizza\) was not sent/.test(t) && /trip 2 \(1 Antipasto\) was not sent/.test(t), a + 'all three are on the slip (' + t + ')');
      ok((t.match(/Your picks are kept/g) || []).length === 1, a + 'only one says its picks are kept (' + (t.match(/Your picks are kept/g) || []).length + ')');
      await run(p, 15000); ok(await seen(p) === t, a + 'and stay there'); await okay(p); ok(!/ot saved/.test(await seen(p)) && await inside(p), a + 'until OK (' + await seen(p) + ')');
    });
    // any other slip in between, good or bad, takes nothing away: the refused save is there again after it
    for (const other of ['Done: menu', 'Could not save the menu.', 'Not saved.']) await part('another slip after it, ' + other, { extra: zebra }, async (p, a) => {
      await tick(p); await lock(p, 'permission-denied'); await pin(p, '2222'); ok(/Not saved: Slice zebra\./.test(await seen(p)), a + 'it is up (' + await seen(p) + ')');
      await p.evaluate(o => { if (/^Done/.test(o)) LK_PREP.toast(o, { label: 'Undo', fn() {} }); else LK_PREP.toast(o, { label: 'OK', fn() {} }, 0, 'bad'); }, other); await run(p, 300);
      ok((await seen(p)).indexOf(other) >= 0 && !/zebra/.test(await seen(p)), a + 'the newer one shows, not over the other (' + await seen(p) + ')');
      if (/^Done/.test(other)) await run(p, 10000); else await okay(p);
      ok(/Not saved: Slice zebra\./.test(await seen(p)), a + 'then the refused save again (' + await seen(p) + ')');
      await go(p, '#/recipes'); ok(/Not saved: Slice zebra\./.test(await seen(p)), a + 'also on another page');
      await p.evaluate(() => LK_PREP.nightLock()); await run(p, 500); ok(!/zebra/.test(await seen(p)), a + 'not behind a lock'); await run(p, 21000);   // one PIN try every 20 seconds
      await p.evaluate(() => LK_PREP.signIn('#/prep')); await run(p, 500); await pin(p, '2222'); ok(/Not saved: Slice zebra\./.test(await seen(p)), a + 'back after her PIN (' + await seen(p) + ')');
      await okay(p); ok(!/zebra/.test(await seen(p)), a + 'and gone with OK');
    });
    await part('the next person', { extra: zebra }, async (p, a) => {
      await tick(p); await lock(p, 'permission-denied'); await pin(p, '2222'); ok(/Not saved: Slice zebra\./.test(await seen(p)), a + 'she reads it');
      await p.evaluate(() => LK_PREP.signOut(true)); await run(p, 800); ok(!/Not saved: Slice zebra/.test(await slip(p)), a + 'it goes when she signs out (' + await slip(p) + ')');
    });
    // what the book writes by itself is no failed save: rolled lines, their ahead marks, a set section, a change mark
    await part("the book's own writes", {}, async (p, a) => {
      await hold(p, () => p.evaluate(async d => { const k = LK_PREP.book(), fb = await k.ready(), at = (...x) => fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, ...x);
        [[['set', at('days', d, 'items', 'r1'), { text: 'Rolled zebra', addedBy: 'Rolled over', addedAt: 1, done: false }]], [['set', at('orders', d, 'lines', 'r1'), { text: 'Rolled milk', addedBy: 'Rolled over', addedAt: 1 }]],
          [['upd', at('days', d, 'items', 'r2'), { ahead: true, origAt: 1 }]], [['set', at('shifts', d + '_ann'), { day: d, sec: 'larder', name: 'Larder', auto: true, at: 1 }]], [['set', at('config', 'main'), { pastEdit: { t: 1 } }, true]]].forEach(o => k.W(o).catch(() => {})); }, today));
      await lock(p, 'permission-denied'); await pin(p, '2222'); await run(p, 2500);
      ok(!/ot saved|All sent/.test(await heard(p)) && await inside(p), a + 'nobody reads Not saved, nor All sent (' + await heard(p) + ')');
    });

    // 4. the kept slip of a form and a newer refusal in the same tick: both are read
    await part('a form slip and a newer one', { extra: zebra }, async (p, a) => {
      await tick(p); await p.evaluate(() => { const d = document.createElement('div'); d.className = 'p-toasts mg-toasts'; d.innerHTML = '<div class="p-toast p-toast-bad"><span class="p-toast-msg">Not saved: the Zebra pie drawing.</span></div>'; document.body.appendChild(d); });
      await lock(p, 'permission-denied'); await pin(p, '2222'); const s = await slip(p);
      ok(/Not saved: the Zebra pie drawing\./.test(s) && /Not saved: Slice zebra\./.test(s), a + 'both are there (' + s + ')');
      ok(/Zebra pie/.test(await seen(p)), a + 'one at a time (' + await seen(p) + ')'); await okay(p); ok(/Not saved: Slice zebra\./.test(await seen(p)), a + 'the other after OK (' + await seen(p) + ')');
    });

    // 5. the words for a told refusal never hold a code or Firestore's own words
    const no = { code: 'invalid-argument', message: 'Missing or insufficient permissions.', told: { names: [], said: false } }, tickAt = L.NOW - 600000;
    const tub = { sourceDay: today, sourceId: 'zs', tickAt, name: 'Zebra soup', section: 'Larder', category: 'Soups', storage: 'fridge', made: today, useBy: today, bestBefore: '', checkOn: '', recheckOn: '', qualityOn: '', planDay: '', planId: '', wasteDay: '', recheckNext: '', moreBefore: {}, outcome: '', open: true, v: 1, at: tickAt, by: 'ann', lastOp: 'tick' };
    await part('expiry check words', { extra: { [key('config', 'main')]: Object.assign({}, main, { kitSecs: [{ id: 'larder', name: 'Larder' }] }), [key('expiryBatches', today + '~zs~' + tickAt)]: tub, ...zebra } }, async (p, a) => {
      if (await p.locator('.ks-b[data-v="larder"]').isVisible().catch(() => false)) { await p.locator('.ks-b[data-v="larder"]').click(); await run(p, 400); }
      const tab = p.locator('[data-p="tab"][data-v="Larder"]'); if (await tab.count() && await tab.first().getAttribute('aria-pressed') !== 'true') { await tab.first().click(); await run(p, 400); }
      const fold = p.locator('.px-expiry'); if (!await fold.evaluate(e => e.open)) await fold.locator(':scope > summary').click(); await run(p, 300);
      if (await p.locator('[data-p="px-batch"]').first().getAttribute('aria-expanded') !== 'true') await p.locator('[data-p="px-batch"]').first().click(); await run(p, 300);
      await p.evaluate(e => { window.LK_PREP_EXPIRY_STORE = Object.assign({}, window.LK_PREP_EXPIRY_STORE, { act: () => Promise.reject(e) }); }, no); await p.locator('[data-p="px-used"]').first().click(); await run(p, 500);
      const t = await p.evaluate(() => document.querySelector('.px-receipt').innerText); ok(/^Not saved\. Check the connection and try again\./.test(t) && !/permissions/.test(t), a + t);
    });
    await part('supplier words', { who: 'bo', width: 1280, extra: F.fixture() }, async (p, a) => {
      await p.evaluate(e => { const make = LK_PREP.supplier; LK_PREP.supplier = function () { const b = make.apply(this, arguments); return Object.assign({}, b, { transact: function () { return window.__no ? Promise.reject(e) : b.transact.apply(b, arguments); } }); }; }, no);
      await go(p, '#/suppliers/northside/manage'); await L.waitFor(p, () => !!document.querySelector('[data-su="edit"][data-i="t-stock"]'), null, 10000);
      await L.choose(p, '[data-su="edit"][data-i="t-stock"]'); await p.fill('[data-sf="par"]', '12'); await p.evaluate(() => { window.__no = true; }); await L.choose(p, '[data-su="save-item"]'); await run(p, 800);
      const t = await p.evaluate(() => document.body.innerText); ok(/Not saved\. Check the signal and try again\. Your draft is kept\./.test(t) && !/invalid-argument|Code for the owner/.test(t), a + JSON.stringify(t.match(/[^\n]*(not saved|could not|code for)[^\n]*/gi)));
    });

    // 6. a line taken back with Undo before the lock: she did not want it, so nobody tells her it was not saved
    for (const code of ['permission-denied', 'unavailable']) await part('undone line, ' + code, {}, async (p, a) => {
      await hold(p, async () => { await p.fill('#p-text', 'Pickled yak'); await p.keyboard.press('Enter'); await run(p, 300); await p.locator('.just-r [data-p="just-undo"]').last().click(); });
      ok(await p.evaluate(() => __fake.writes.flat().filter(w => /\/items\//.test(w.path)).length) === 2, a + 'the line and its Undo are both out');
      await lock(p, code); await pin(p, '2222'); await go(p, '#/prep'); const h = await heard(p);
      ok((code === 'unavailable' || !/ot saved|not be saved/.test(h)) && !/Not saved: Pickled yak/.test(h) && await inside(p), a + 'it is not told as Not saved (' + h + ')');
    });

    // 8. a new sign-in and an answer that never comes (Firebase gives none for the sign-in before): the page is not left on
    // Saving. What was typed stays, it may be saved, and Save works (review of 26 Dec 2026)
    const chefs = Object.assign({}, main, { kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'larder', name: 'Larder' }], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }], staffSee: Object.assign({}, main.staffSee, { cleaning: true }) });
    const team = { day: today, on: [{ id: 'sam', sh: 'lunch', sec: 'larder' }, { id: 'ann', sh: 'lunch', sec: 'grill' }], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' };
    const save = (p, sel) => p.evaluate(q => { const e = document.querySelector(q); return e ? { t: e.innerText.replace(/\s+/g, ' ').trim(), off: e.disabled, busy: e.getAttribute('aria-busy') } : null; }, sel), free = b => !!b && !b.off && b.busy !== 'true' && !/Saving/.test(b.t);
    // there: the save got there after all, so Save says so and never goes over it. Not there: Save puts it in
    for (const there of [false, true]) await part('no answer, team' + (there ? ', there after all' : ''), { who: 'sam', width: 1280, extra: { [key('config', 'main')]: chefs, [key('team', today)]: team } }, async (p, a) => {
      await go(p, '#/team'); await L.waitFor(p, () => !!document.querySelector('[data-p="tm-save"]'), null, 6000); await L.pick(p, 'select[data-k="tm-sec:sam:lunch"]', 'grill'); await run(p, 300);
      await hold(p, () => p.locator('[data-p="tm-save"]').first().click()); await lock(p, ''); if (!there) await p.evaluate(([k, d]) => __fake.write(k, d), [key('team', today), team]); await pin(p, '1111'); await go(p, '#/team');
      const b = await save(p, '[data-p="tm-save"]'), t = await p.evaluate(() => document.body.innerText), pick = await p.evaluate(() => document.querySelector('select[data-k="tm-sec:sam:lunch"]')?.value);
      ok(free(b) && pick === 'grill', a + 'the pick is kept and Save works again ' + JSON.stringify([b, pick])); ok(/may not be saved/.test(t) && !/Not saved/.test(t), a + 'it says it may not be saved ' + JSON.stringify([await heard(p), t.match(/[^\n]*(not saved|not be saved|saving)[^\n]*/gi)]));
      const n = await p.evaluate(() => __fake.writes.flat().filter(w => /\/team\//.test(w.path)).length); await p.locator('[data-p="tm-save"]').first().click({ timeout: 2000 }).catch(() => {}); await run(p, 1500);
      ok(n === 1 && await p.evaluate(k => __fake.dump()[k].on.find(o => o.id === 'sam').sec, key('team', today)) === 'grill', a + 'nothing went out by itself (' + n + '), and Save puts it in');
      const v = await p.evaluate(k => __fake.dump()[k].v, key('team', today)), u = await p.evaluate(() => document.body.innerText); ok(v === 2 && (there ? /saved the team for .* Your changes are still here/ : /Team for .* saved at/).test(u), a + (there ? 'it says the team is there already' : 'and it says saved') + ' (v' + v + ', ' + (u.match(/[^\n]*saved[^\n]*/gi) || []).join(' | ') + ')');
    });
    await part('no answer, delivery', {}, async (p, a) => {
      await go(p, '#/deliveries'); await L.waitFor(p, () => !!document.querySelector('#dl-supplier'), null, 6000); await p.fill('#dl-supplier', 'Zebra Foods'); await p.fill('#dl-chilled', '3');
      await p.evaluate(() => { const fs = LK_PREP.book().fs(), make = fs.writeBatch; fs.writeBatch = function () { const b = make.apply(fs, arguments), go = b.commit; b.commit = function () { __fake.mode = 'hold'; fs.writeBatch = make; return go.apply(b, arguments); }; return b; }; });
      await p.locator('[data-dl="save"]').click(); await L.waitFor(p, () => LK_PREP.unsent() && __fake.mode === 'hold', null, 4000); await lock(p, ''); await pin(p, '2222'); await go(p, '#/deliveries');
      const early = await save(p, '[data-dl="save"]'); await run(p, 10000); const b = await save(p, '[data-dl="save"]'), sup = await p.evaluate(() => document.querySelector('#dl-supplier')?.value); ok(free(b) && sup === 'Zebra Foods', a + 'the details are kept and Save works again ' + JSON.stringify([early, b, sup]));
      await p.locator('[data-dl="save"]').click({ timeout: 2000 }).catch(() => {}); await run(p, 1500); const d = await p.evaluate(() => Object.keys(__fake.dump()).filter(k => /\/deliveries\//.test(k) && __fake.dump()[k].supplier === 'Zebra Foods')); ok(d.length === 1, a + 'Save again leaves one delivery (' + d.length + ')');
    });
    await part('no answer, clean', { extra: { [key('cleaningTasks', 'cz')]: task, [key('config', 'main')]: chefs } }, async (p, a) => {
      const open = async () => { await go(p, '#/cleaning'); const g = p.locator('[data-cln="group"][aria-expanded="false"]'); if (await g.count()) await g.first().click(); await run(p, 300); };
      await open(); await hold(p, async () => { await p.locator('[data-cln="tick"]').first().click(); await run(p, 300); const who = p.locator('#cln-worker-sheet [data-id="ann"]'); if (await who.count()) await who.first().click(); });
      await lock(p, ''); await p.evaluate(() => Object.keys(__fake.dump()).filter(k => /\/cleaningDone\//.test(k)).forEach(k => __fake.write(k, null))); await pin(p, '2222'); await open(); const b = await save(p, '[data-cln="tick"]'), r = await save(p, '[data-cln="refresh"]'), t = await p.evaluate(() => document.body.innerText);
      ok(b && !b.off && b.busy !== 'true' && free(r) && /0 of 1/.test(t) && !/Not saved[.:]/.test(t), a + 'the list is read again, so the job is to do, and the tick and Refresh work ' + JSON.stringify([b, r]));
      await p.locator('[data-cln="tick"]').first().click({ timeout: 2000 }).catch(() => {}); await run(p, 300); const who = p.locator('#cln-worker-sheet [data-id="ann"]'); if (await who.count()) await who.first().click(); await run(p, 1200);
      ok(await p.evaluate(() => Object.keys(__fake.dump()).filter(k => /\/cleaningDone\//.test(k) && __fake.dump()[k].done).length) === 1, a + 'she ticks it again');
    });
    await part('no answer, cleaning job', { who: 'sam', width: 1280, extra: { [key('cleaningTasks', 'cz')]: task, [key('config', 'main')]: chefs } }, async (p, a) => {
      await go(p, '#/cleaning'); await p.locator('[data-cln="setup"]').first().click(); await run(p, 500); await p.locator('[data-cln="edit"][data-id="cz"]').first().click(); await run(p, 500); await p.fill('#cln-text', 'Wipe the zebra twice');
      await hold(p, () => p.locator('[data-cln="save"]').first().click()); await lock(p, ''); await pin(p, '1111'); await go(p, '#/cleaning'); if (!await p.$('#cln-text')) { await p.locator('[data-cln="setup"]').first().click().catch(() => {}); await run(p, 500); }
      const b = await save(p, '[data-cln="save"]'), v = await p.evaluate(() => document.querySelector('#cln-text')?.value), t = await p.evaluate(() => document.body.innerText);
      ok(free(b) && v === 'Wipe the zebra twice', a + 'the words are kept and Save works again ' + JSON.stringify([b, v])); ok(/may not be saved/.test(t) && !/Not saved[.:]/.test(t), a + 'it says it may not be saved ' + JSON.stringify([await heard(p), t.match(/[^\n]*(not saved|not be saved|could not)[^\n]*/gi)]));
    });
    // 9. a refused transfer she logs again is no longer on the slip, also with the amount changed in the form it came back in
    for (const amt of ['2', '3']) await part('transfer logged again, ' + amt, {}, async (p, a) => {
      await go(p, '#/transfers'); await L.xLog(p); await p.fill('#tr-text', 'Zebra butter'); await p.fill('#tr-amt', '2'); await p.fill('#tr-venue', 'Strand').catch(() => {}); await p.fill('#tr-person', 'Jo').catch(() => {}); await run(p, 200);
      await hold(p, () => p.locator('.tr-add .nb-addbtn').first().click()); await lock(p, 'permission-denied', true); await p.evaluate(() => { __fake.deny = /transfer/; }); await pin(p, '2222'); await p.evaluate(() => { __fake.deny = null; });
      ok(/Not saved: Zebra butter/.test(await slip(p)), a + 'it is told (' + await slip(p) + ')'); await go(p, '#/transfers'); await L.xLog(p); if (amt !== '2') await p.fill('#tr-amt', amt); await p.locator('.tr-add .nb-addbtn').first().click(); await run(p, 800);
      const n = await p.evaluate(() => Object.keys(__fake.dump()).filter(k => /\/transfers\//.test(k) && __fake.dump()[k].text === 'Zebra butter').length); ok(n === 1 && !/Not saved/.test(await slip(p)), a + 'logged once, and no longer Not saved (' + n + ', ' + await slip(p) + ')');
    });

    // the stand-in: a refused write leaves nothing behind, also when the record was changed again meanwhile
    await part('stand-in', { extra: zebra }, async (p, a) => {
      const r = await p.evaluate(async ([k, d]) => { const api = LK_PREP.book(), fb = await api.ready(), ref = fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'days', d, 'items', 'tz'), put = x => { api.W([['upd', ref, x]]).catch(() => {}); return new Promise(yes => setTimeout(yes, 50)); };
        __fake.mode = 'hold'; await put({ qty: '9 tubs' }); __fake.mode = 'ok'; await put({ station: 'Grill' }); __fake.mode = 'hold'; await put({ qty: '8 tubs' });
        const during = Object.assign({}, __fake.dump()[k]); __fake.mode = 'ok'; __fake.failHeld('permission-denied'); return [during, __fake.dump()[k]]; }, [key('days', today, 'items', 'tz'), today]);
      ok(r[0].qty === '8 tubs' && r[0].station === 'Grill' && r[1].qty === '1 tub' && r[1].station === 'Grill', a + 'the refused fields go, the later one stays (' + JSON.stringify(r[1]) + ')');
    });

    // 7. a slip raised with no PIN in between stays on its own page
    await part('a slip and another page', {}, async (p, a) => {
      await p.evaluate(() => { LK_PREP.toast('Not saved: Pickled yak.', { label: 'OK', fn() {} }, 0, 'bad'); }); ok(/Pickled yak/.test(await slip(p)), a + 'it is up on Prep');
      await p.evaluate(() => { location.hash = '#/recipes'; }); await L.settle(p, 400); await run(p, 400); ok(!/Pickled yak/.test(await slip(p)), a + 'it does not follow her to Recipes (' + await slip(p) + ')');
      await go(p, '#/prep'); ok(/Pickled yak/.test(await slip(p)), a + 'and is still there on Prep (' + await slip(p) + ')');
    });
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
