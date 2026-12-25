// A save the server answered while the screen was locked, and then the device's own sign-in changed (25 Dec 2026,
// docs/device-sessions.md). Its answer is in, so nothing is left to send: once the same person has typed their PIN it
// settles, and Sign out works. Before, it counted as unsent until the tab was closed. A save with no answer, or one the
// server refused, stays held as before, and nothing is ever sent a second time.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN, ...p].join('/'), cutoff = Date.parse(L.ymd(new Date(L.NOW)) + 'T04:00:00+10:00');
const base = L.seed()[key('config', 'main')], sha = L.sha('lk:head:4444');
const extra = { [key('config', 'main')]: { ...base, headId: 'head', people: base.people.concat([{ id: 'head', name: 'Example head', role: 'head', active: true, add: true, tick: true, del: true, ping: true }]),
  staffIds: (base.staffIds || []).concat(['head']), sousIds: (base.sousIds || []).concat(['head']), pingIds: (base.pingIds || []).concat(['head']) }, [key('pinset', 'head')]: { at: 1 }, [key('staffpins', 'head')]: { hash: sha } };
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
const swap = (p, uid) => p.evaluate(async id => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: id, isAnonymous: true }); }, uid);
const look = p => p.evaluate(() => ({ inside: LK_PREP.privateAccess(), lock: !!LK_PREP.workLock(), unsent: LK_PREP.unsent(), who: LK_PREP.state.who, uid: LK_PREP.state.uid, rec: LK_PREP.blockedRecorder(), t: window.__t || '',
  slip: [...document.querySelectorAll('.p-toast')].map(e => e.innerText).join(' ').replace(/\s+/g, ' ') }));
// every time a line with this word went out, whatever became of it
const sent = (p, word) => p.evaluate(w => __fake.writes.filter(x => JSON.stringify(x).includes(w)).length, word);
const there = (p, word) => p.evaluate(w => Object.entries(__fake.dump()).filter(([k, v]) => /\/items\//.test(k) && v && v.text === w).length, word);
const pin = async (p, v) => { if (!await p.$('#pf1')) return; await p.fill('#pf1', ''); await p.fill('#pf1', v); await run(p, 1500); };
const goPrep = async p => { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 500); };
const out = p => p.evaluate(() => LK_PREP.signOut(true));
// the line typed and sent, its answer waiting; then the lock, the answer behind it, and another sign-in
const add = async (p, word) => { await p.evaluate(() => { __fake.mode = 'hold'; }); await p.fill('#p-text', word); await p.keyboard.press('Enter'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000); };
const lock = async p => { await p.evaluate(() => LK_PREP.nightLock()); await run(p, 300); };
const answer = async (p, code) => { await p.evaluate(c => { __fake.mode = 'ok'; if (c) __fake.failHeld(c); else __fake.release(); }, code || ''); await run(p, 300); };

(async () => {
  const b = await L.start();
  const only = process.env.ONLY;
  const part = async (name, opts, fn) => {
    if (only && !name.includes(only)) return;
    const p = await L.open(b, '#/prep', Object.assign({ who: 'ann', deviceMode: 'shared', wait: 1400, extra }, opts));
    try { await fn(p, name + ': '); ok(!p.errors.length, name + ': no page errors ' + p.errors.join(' | ')); }
    catch (e) { ok(false, name + ': ' + String(e.message || e).split('\n')[0]); }
    await p.context().close();
  };
  try {
    await part('saved behind the lock', {}, async (p, at) => {
      await add(p, 'Pickled zebra'); await lock(p); await answer(p);
      let s = await look(p); ok(s.lock && s.unsent && s.rec === 'ann', at + 'the answer waits for Ann ' + JSON.stringify(s));
      const n = await sent(p, 'Pickled zebra');
      await swap(p, 'anon-new'); await run(p, 1500); s = await look(p);
      ok(s.uid === 'anon-new' && s.unsent && !s.inside, at + 'another sign-in: still held for her, nobody is in ' + JSON.stringify(s));
      await pin(p, '2222'); s = await look(p);
      ok(s.inside && !s.unsent && !s.rec, at + 'after her PIN nothing waits any more ' + JSON.stringify(s));
      ok(n === 1 && await sent(p, 'Pickled zebra') === n && await there(p, 'Pickled zebra') === 1, at + 'the line is there once and was sent once');
      ok(await out(p) !== false, at + 'and Sign out works'); await run(p, 600);
      await goPrep(p); await p.click('.p-name[data-id="bo"]').catch(() => {}); await run(p, 300); await pin(p, '3333'); s = await look(p);
      ok(s.who === 'bo' && s.inside && !s.unsent, at + 'the next cook gets in ' + JSON.stringify(s));
    });
    await part('not taken, and the answer came behind the lock', {}, async (p, at) => {
      await add(p, 'Pickled yak'); await lock(p); await answer(p, 'invalid-argument');
      const n = await sent(p, 'Pickled yak');
      await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '2222'); await goPrep(p); const s = await look(p);
      ok(s.inside && !s.unsent, at + 'after her PIN nothing waits any more ' + JSON.stringify(s));
      ok(/Not saved/.test(s.slip) && /Pickled yak/.test(s.slip), at + 'Ann reads that it was not saved (' + s.slip + ')');
      ok(n === 1 && await sent(p, 'Pickled yak') === n, at + 'it is not sent again'); ok(await out(p) !== false, at + 'and Sign out works');
    });
    // the answer was lost on the way: the book looks for the line once, as it does without a sign-in change
    await part('answer lost behind the lock', {}, async (p, at) => {
      await add(p, 'Pickled gnu'); await lock(p); await answer(p, 'unavailable');
      const n = await sent(p, 'Pickled gnu');
      await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '2222'); await goPrep(p); await run(p, 1500); const s = await look(p);
      ok(s.inside && !s.unsent && !/Not saved/.test(s.slip), at + 'the line is on the list, so nothing waits and nothing says Not saved ' + JSON.stringify(s));
      ok(n === 1 && await sent(p, 'Pickled gnu') === n && await there(p, 'Pickled gnu') === 1, at + 'it is not sent again');
    });
    // only her own PIN settles it, and Not me twice lets it go as before
    await part('somebody else', {}, async (p, at) => {
      await add(p, 'Pickled emu'); await lock(p); await answer(p, 'invalid-argument'); await swap(p, 'anon-new'); await run(p, 1500);
      const n = await sent(p, 'Pickled emu');
      await pin(p, '9999'); let s = await look(p);
      ok(!s.inside && s.unsent && s.rec === 'ann', at + 'a wrong PIN settles nothing ' + JSON.stringify(s));
      await p.locator('[data-p="who-change"]').first().click(); await run(p, 300); s = await look(p);
      ok(s.unsent && s.rec === 'ann', at + 'the first Not me keeps it ' + JSON.stringify(s));
      await p.locator('[data-p="who-change"]').first().click(); await run(p, 600); s = await look(p);
      ok(!s.unsent && !s.rec && !s.inside, at + 'the second lets it go ' + JSON.stringify(s));
      await p.locator('.p-name[data-id="bo"]').click(); await run(p, 300); await pin(p, '3333'); await goPrep(p); s = await look(p);
      ok(s.who === 'bo' && s.inside && !s.unsent && !/Pickled emu/.test(s.slip + await p.evaluate(() => [...document.querySelectorAll('input')].map(e => e.value).join(' '))), at + 'Bo gets in, with no slip or typed words of hers ' + JSON.stringify(s));
      ok(n === 1 && await sent(p, 'Pickled emu') === n, at + 'it is not sent again');
    });
    // the head chef's own change, with the 04:00 lock between it and its answer
    await part('head chef', { who: 'head', admin: true, deviceMode: 'personal', clock: cutoff - 60000 }, async (p, at) => {
      await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.level === 'owner' && !LK_PREP.unsent(), null, 8000);
      await p.evaluate(async () => {
        const k = LK_PREP.book(), fb = await k.ready(), s = LK_PREP.state; __fake.mode = 'hold'; window.__t = 'waiting';
        k.W([['set', fb.fs.doc(fb.db, 'kitchens', s.pin, 'daily', 'admin-zebra'), { example: fb.fs.increment(1) }, true]])
          .then(() => { window.__t = 'saved, grant ' + (s.level === 'owner' && s.grantExp > LK_TIME.now()); }, e => { window.__t = 'failed ' + (e && e.code); });
      });
      await run(p, 300); ok((await look(p)).unsent, at + 'his change is on its way');
      await run(p, 90000); let s = await look(p);
      ok(s.lock && s.unsent, at + 'the 04:00 lock is on, and it is kept ' + JSON.stringify(s)); await answer(p); s = await look(p);
      ok(s.unsent && s.t === 'waiting', at + 'the answer waits for him ' + JSON.stringify(s));
      const n = await sent(p, 'admin-zebra');
      await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '4444'); await run(p, 2500); s = await look(p);
      ok(s.inside && !s.unsent && s.t === 'saved, grant true', at + 'it settles once his new grant is there ' + JSON.stringify(s));
      ok(n === 1 && await sent(p, 'admin-zebra') === n && await p.evaluate(k => (__fake.dump()[k] || {}).example, key('daily', 'admin-zebra')) === 1, at + 'it is not sent again (' + n + ')');
    });
    // held as before: no answer, or a clear refusal
    for (const how of ['no answer', 'refused']) await part('still held, ' + how, {}, async (p, at) => {
      await add(p, 'Pickled plums');
      if (how === 'refused') { await lock(p); await answer(p, 'permission-denied'); } else await p.evaluate(() => { __fake.mode = 'ok'; });
      const n = await sent(p, 'Pickled plums');
      await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '2222'); const s = await look(p);
      ok(s.inside && s.unsent && s.rec === 'ann' && await out(p) === false, at + 'it still counts, and Sign out waits ' + JSON.stringify(s));
      ok(n === 1 && await sent(p, 'Pickled plums') === n, at + 'it is never sent by itself');
    });
    // a list in parts: the first part settles, the next one belongs to the old sign-in and is not sent
    await part('a list in parts', {}, async (p, at) => {
      await p.evaluate(async () => {
        const k = LK_PREP.book(), fb = await k.ready(), s = LK_PREP.state, line = n => [['set', fb.fs.doc(fb.db, 'kitchens', s.pin, 'days', LK_TIME.day(), 'items', 'part-' + n), { text: 'Part ' + n, qty: '', station: 'Larder', done: false, deleted: false, addedBy: 'Ann', addedById: 'ann', addedAt: LK_TIME.now() }]];
        const old = { uid: s.uid, person: s.who, pin: s.pin, by: s.who, admin: false, platform: '', exp: s.sessExp, issuedAt: s.sessIssuedAt, canonicalSerial: s.canonicalSerial || 0 };
        __fake.mode = 'hold'; window.__t = 'waiting'; k.W(line(1), old).then(() => k.W(line(2), old)).then(() => { window.__t = 'all saved'; }, e => { window.__t = 'stopped ' + (e && e.code); });
      });
      await run(p, 200); await lock(p); await answer(p); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '2222'); const s = await look(p);
      ok(!s.unsent && s.t === 'stopped cancelled', at + 'the list stops and says so to the page ' + JSON.stringify(s));
      ok(await there(p, 'Part 1') === 1 && await there(p, 'Part 2') === 0 && await sent(p, 'Part 2') === 0, at + 'the next part is not sent under the new sign-in');
    });
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
