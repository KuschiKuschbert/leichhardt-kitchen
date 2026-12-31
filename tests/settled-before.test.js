// A save the server answered while the screen was locked, and then the device's own sign-in changed (25 Dec 2026,
// docs/device-sessions.md). Its answer is in, so nothing is left to send: once the same person has typed their PIN it
// settles, and Sign out works. Before, it counted as unsent until the tab was closed. A save with no answer stays held as before. One the
// server refused is told as Not saved with its words back, and nothing is ever sent a second time. The pages then do what they always do
// with an answer: a refused to-do or return is told to its person, and the rest of a guide is not sent by itself.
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

// every part of a guide that went out, in order: its page number and version, then the guide's own record and its pages
const parts = p => p.evaluate(() => __fake.writes.flat().map(w => { const m = /\/guides\/[^/]+(?:\/pages\/([^/]+))?$/.exec(w.path); return !m ? '' : m[1] ? 'page ' + m[1] + (w.kind === 'delete' ? ' off' : ' v' + w.data.v + (w.data.n === +m[1] ? '' : ' n' + w.data.n)) : 'guide v' + w.data.v + ' of ' + w.data.pages; }).filter(Boolean).join(', '));

// the page's own staff list without Ann, whatever the server says, until listBack()
const without = p => p.evaluate(() => {
  const S = LK_PREP.state, less = v => v && v.staffIds ? Object.assign({}, v, { staffIds: v.staffIds.filter(x => x !== 'ann') }) : v; let c = less(S.config);
  Object.defineProperty(S, 'config', { configurable: true, get: () => c, set: v => { c = less(v); } });
});
const listBack = p => p.evaluate(() => { const S = LK_PREP.state; Object.defineProperty(S, 'config', { configurable: true, writable: true, enumerable: true, value: S.config }); });

(async () => {
  const b = await L.start();
  const only = process.env.ONLY;
  const part = async (name, opts, fn) => {
    if (only && !only.split('|').some(x => name.includes(x))) return;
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
    // held as before: no answer yet
    await part('still held, no answer', {}, async (p, at) => {
      await add(p, 'Pickled plums'); await p.evaluate(() => { __fake.mode = 'ok'; });
      const n = await sent(p, 'Pickled plums');
      await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '2222'); const s = await look(p);
      ok(s.inside && s.unsent && s.rec === 'ann' && await out(p) === false, at + 'it still counts, and Sign out waits ' + JSON.stringify(s));
      ok(n === 1 && await sent(p, 'Pickled plums') === n, at + 'it is never sent by itself');
    });
    // refused behind the lock (permission-denied): after her PIN it says Not saved, gives her words back, and lets Sign out work
    await part('still held, refused', {}, async (p, at) => {
      await add(p, 'Pickled plums'); await lock(p); await answer(p, 'permission-denied');
      const n = await sent(p, 'Pickled plums');
      await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '2222'); await goPrep(p); const s = await look(p);
      const box = await p.$eval('#p-text', e => e.value).catch(() => null);
      ok(s.inside && !s.unsent && !s.rec && /Not saved: Pickled plums\. Check that it is not done already, then try again\./.test(s.slip) && !/Ask the head chef/.test(s.slip), at + 'she reads that it was not saved, by name ' + JSON.stringify(s));
      ok(box === 'Pickled plums', at + 'her words are back in the add box (' + box + ')');
      ok(await out(p) !== false, at + 'Sign out works');
      ok(n === 1 && await sent(p, 'Pickled plums') === n, at + 'it is not sent again (' + n + ')');
    });
    // somebody else, or a cook taken off the list, gets nothing: the refused save stays held for its person
    await part('refused, the next person', {}, async (p, at) => {
      await add(p, 'Pickled hake'); await lock(p); await answer(p, 'permission-denied'); await swap(p, 'anon-new'); await run(p, 1500);
      const n = await sent(p, 'Pickled hake');
      await p.locator('[data-p="who-change"]').first().click(); await run(p, 300); await p.locator('[data-p="who-change"]').first().click(); await run(p, 600);
      await p.locator('.p-name[data-id="bo"]').click(); await run(p, 300); await pin(p, '3333'); await goPrep(p); const s = await look(p);
      ok(s.who === 'bo' && s.inside && !s.unsent && !/Pickled hake|Not saved/.test(s.slip + await p.evaluate(() => [...document.querySelectorAll('input')].map(e => e.value).join(' '))), at + 'Bo reads nothing and sees none of her words ' + JSON.stringify(s));
      ok(n === 1 && await sent(p, 'Pickled hake') === n, at + 'it is not sent again');
    });
    await part('refused, off the list', {}, async (p, at) => {
      await add(p, 'Pickled hoki'); await lock(p); await answer(p, 'permission-denied');
      await without(p); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '2222'); const s = await look(p);
      ok(!s.inside && s.unsent && !/hoki|Not saved/.test(s.slip), at + 'not on the list: still held, and nothing is said ' + JSON.stringify(s));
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
    /* The review of 25 Dec 2026: what a page does with its answer once the device has another sign-in */
    // the answer comes after her PIN. A plain save's never does (the SDK drops it with the old sign-in); a look on the
    // server for a line whose answer was lost does, at the latest when its 8 seconds are over
    await part('look answered after the PIN', {}, async (p, at) => {
      await add(p, 'Pickled auk'); await p.evaluate(() => { __fake.stall = /\/items\//; }); await answer(p, 'unavailable');
      let s = await look(p); ok(s.unsent && s.inside, at + 'the book is looking for the line ' + JSON.stringify(s));
      const n = await sent(p, 'Pickled auk');
      await swap(p, 'anon-new'); await run(p, 1200); await pin(p, '2222'); s = await look(p); ok(s.inside && s.unsent, at + 'she is in again, and the look is still out ' + JSON.stringify(s));
      await run(p, 9000); s = await look(p);
      ok(!s.unsent && /Pickled auk/.test(s.slip) && /may not be saved/.test(s.slip), at + 'its answer settles it, and she reads that nobody knows ' + JSON.stringify(s));
      ok(n === 1 && await sent(p, 'Pickled auk') === n && await out(p) !== false, at + 'it is not sent again, and Sign out works');
    });
    // taken off the staff list while the look is out: no answer and no words for her, and the next person can take over.
    // The server's refusal locks her screen at once. 'list first' is the moment when only the new list is in
    for (const first of [false, true]) await part('taken off the list' + (first ? ', list first' : ''), {}, async (p, at) => {
      await add(p, 'Pickled kiwi'); await p.evaluate(() => { __fake.stall = /\/items\//; }); await answer(p, 'unavailable');
      const n = await sent(p, 'Pickled kiwi');
      await swap(p, 'anon-new'); await run(p, 1200); await pin(p, '2222'); let s = await look(p); ok(s.inside && s.unsent, at + 'she is in again, and the look is still out ' + JSON.stringify(s));
      const off = () => p.evaluate(k => { const c = __fake.dump()[k]; __fake.write(k, Object.assign({}, c, { staffIds: c.staffIds.filter(x => x !== 'ann') })); }, key('config', 'main'));
      if (first) await without(p); else await off();
      await run(p, 300);
      s = await look(p); ok(!s.inside && s.unsent, at + 'off the list: she reads nothing any more ' + JSON.stringify(s));
      await run(p, 9000); s = await look(p); const words = () => p.evaluate(() => document.body.innerText + [...document.querySelectorAll('input,textarea')].map(e => e.value).join(' '));
      ok(!s.inside && s.unsent && !/Pickled kiwi/.test(s.slip + await words()), at + 'the answer gives her no slip and no words ' + JSON.stringify(s));
      if (first) { await off(); await run(p, 300); }
      s = await look(p); ok(s.lock && s.unsent, at + 'her screen is locked ' + JSON.stringify(s));
      for (let i = 0; i < 2 && (await look(p)).unsent; i++) { await p.locator('[data-p="who-change"]').first().click({ timeout: 4000 }); await run(p, 600); }
      s = await look(p); ok(!s.unsent && !s.rec && !s.inside, at + 'Not me lets it go ' + JSON.stringify(s));
      await p.locator('.p-name[data-id="bo"]').click(); await run(p, 300); await pin(p, '3333'); await goPrep(p); s = await look(p);
      ok(s.who === 'bo' && s.inside && !s.unsent && !/Pickled kiwi/.test(s.slip) && await sent(p, 'Pickled kiwi') === n, at + 'Bo gets in, and it is not sent again ' + JSON.stringify(s));
    });
    // her save waits, the screen locks, she is taken off the staff list and the sign-in changes, then she types her PIN.
    // Like the rules (onList()), the stand-in opens no session for her
    await part('taken off the list, then her PIN', {}, async (p, at) => {
      await add(p, 'Pickled skua'); const n = await sent(p, 'Pickled skua'); await lock(p); await p.evaluate(() => { __fake.mode = 'ok'; });   // hers stays unanswered
      await p.evaluate(k => { const c = __fake.dump()[k]; __fake.write(k, Object.assign({}, c, { staffIds: c.staffIds.filter(x => x !== 'ann') })); }, key('config', 'main'));
      await swap(p, 'anon-new'); await run(p, 1500);
      const tries = () => p.evaluate(k => __fake.writes.flat().filter(w => w.path === k).length, key('tries', 'ann')), before = await tries(), box = !!await p.$('#pf1');
      await pin(p, '2222'); let s = await look(p);
      const opened = await p.evaluate(k => !!__fake.dump()[k], key('sessions', 'anon-new'));
      ok(box && await tries() === before + 1 && !opened && !s.inside && s.unsent, at + 'her PIN is checked, and no session is opened for her ' + JSON.stringify({ box, opened, s }));
      const wait = () => p.evaluate(() => /One moment/.test(document.body.innerText));
      await run(p, 25000); s = await look(p); ok(s.lock && s.unsent && !await wait(), at + 'the screen stays locked, not on One moment ' + JSON.stringify(s));
      for (let i = 0; i < 2; i++) { await p.locator('[data-p="who-change"]').first().click({ timeout: 4000 }); await run(p, 600); }
      s = await look(p); ok(!s.unsent && !s.rec && !s.inside, at + 'Not me twice lets it go ' + JSON.stringify(s));
      await p.locator('.p-name[data-id="bo"]').click(); await run(p, 300); await pin(p, '3333'); await goPrep(p); s = await look(p);
      ok(s.who === 'bo' && s.inside && !s.unsent && await sent(p, 'Pickled skua') === n, at + 'Bo gets in, and it is not sent again ' + JSON.stringify(s));
    });
    // and with nothing waiting: the same PIN box, and never One moment
    await part('off the list, nothing held, then her PIN', {}, async (p, at) => {
      await lock(p);
      await p.evaluate(k => { const c = __fake.dump()[k]; __fake.write(k, Object.assign({}, c, { staffIds: c.staffIds.filter(x => x !== 'ann') })); }, key('config', 'main'));
      await swap(p, 'anon-new'); await run(p, 1500);
      const box = !!await p.$('#pf1'); await pin(p, '2222'); await run(p, 25000);
      const s = await look(p), opened = await p.evaluate(k => !!__fake.dump()[k], key('sessions', 'anon-new')), wait = await p.evaluate(() => /One moment/.test(document.body.innerText));
      ok(box && !opened && !s.inside && s.lock && !s.unsent && !wait, at + 'no session, and the screen stays locked, not on One moment ' + JSON.stringify({ box, opened, wait, s }));
    });
    // an old copy of the list missed her just when the answer came. The server's own list then has her, or it has not
    for (const gone of [false, true]) await part('old staff list, ' + (gone ? 'really gone' : 'back again'), {}, async (p, at) => {
      await add(p, 'Pickled kiwi'); await p.evaluate(() => { __fake.stall = /\/items\//; }); await answer(p, 'unavailable'); const n = await sent(p, 'Pickled kiwi');
      await swap(p, 'anon-new'); await run(p, 1200); await pin(p, '2222'); let s = await look(p); ok(s.inside && s.unsent, at + 'she is in again, and the look is still out ' + JSON.stringify(s));
      await without(p); await run(p, 9000); s = await look(p); ok(!s.inside && s.unsent && !s.lock && !/kiwi/.test(s.slip), at + 'not on the list, so the answer waits ' + JSON.stringify(s));
      if (!gone) await listBack(p);
      const all = await p.evaluate(() => __fake.writes.length); await p.evaluate(k => { __fake.write(k, Object.assign({}, __fake.dump()[k], { touched: 1 })); }, key('config', 'main')); await run(p, 300); s = await look(p);
      if (gone) ok(!s.inside && s.unsent && !/kiwi/.test(s.slip), at + 'the server\'s list has not got her: still held, and no words ' + JSON.stringify(s));
      else ok(s.inside && !s.unsent && /Pickled kiwi may not be saved/.test(s.slip), at + 'the server\'s list has her: she reads how it went ' + JSON.stringify(s));
      ok(await p.evaluate(() => __fake.writes.length) === all && await sent(p, 'Pickled kiwi') === n, at + 'nothing is sent for it');
      if (!gone) ok(await out(p) !== false, at + 'and Sign out works');
    });
    // let go by Not me, and only then answered, while the next person's own save waits: theirs is left alone
    for (const code of ['unavailable', 'permission-denied']) await part('late answer after Not me, ' + code, {}, async (p, at) => {
      await add(p, 'Pickled ibis'); await p.evaluate(() => { __fake.stall = /\/items\//; }); if (code === 'unavailable') await answer(p, code); else await p.evaluate(() => { __fake.mode = 'ok'; });
      const n = await sent(p, 'Pickled ibis'); await swap(p, 'anon-new'); await run(p, 1200);
      for (let i = 0; i < 2; i++) { await p.locator('[data-p="who-change"]').first().click(); await run(p, 300); }
      let s = await look(p); ok(!s.unsent && !s.rec, at + 'hers is let go ' + JSON.stringify(s));
      await p.locator('.p-name[data-id="bo"]').click(); await run(p, 300); await pin(p, '3333'); await goPrep(p);
      if (code !== 'unavailable') await answer(p, code);   // hers is refused while Bo is in, before his own goes out
      s = await look(p); ok(s.who === 'bo' && s.inside && !s.unsent, at + 'a late answer does not lock Bo out ' + JSON.stringify(s));
      await add(p, 'Pickled wren'); await run(p, 9000); s = await look(p);
      ok(s.who === 'bo' && s.inside && s.unsent && !/Pickled/.test(s.slip), at + 'his own save still waits, and nothing is said of hers ' + JSON.stringify(s));
      await answer(p); s = await look(p); ok(!s.unsent && await there(p, 'Pickled wren') === 1 && await sent(p, 'Pickled wren') === 1 && await sent(p, 'Pickled ibis') === n, at + 'his answer settles his, and nothing went out twice ' + JSON.stringify(s));
    });
    await part('saved after the PIN', {}, async (p, at) => {
      await add(p, 'Pickled roe'); const n = await sent(p, 'Pickled roe'); await p.evaluate(() => { __fake.mode = 'ok'; });
      await swap(p, 'anon-new'); await run(p, 1200); await pin(p, '2222'); let s = await look(p); ok(s.inside && s.unsent, at + 'no answer yet, so it counts ' + JSON.stringify(s));
      await answer(p); s = await look(p); ok(!s.unsent && await sent(p, 'Pickled roe') === n && await out(p) !== false, at + 'the answer settles it ' + JSON.stringify(s));
    });
    // refused by the server after her PIN: it says Not saved and gives the words back, nothing is resent
    await part('refused after the PIN', {}, async (p, at) => {
      await add(p, 'Pickled eel'); const n = await sent(p, 'Pickled eel'); await p.evaluate(() => { __fake.mode = 'ok'; });
      await swap(p, 'anon-new'); await run(p, 1200); await pin(p, '2222'); await answer(p, 'permission-denied'); await goPrep(p);
      let s = await look(p); ok(s.inside && !s.unsent && !s.rec && /Not saved: Pickled eel\./.test(s.slip), at + 'it says Not saved ' + JSON.stringify(s));
      ok(await p.$eval('#p-text', e => e.value).catch(() => null) === 'Pickled eel', at + 'the words are back');
      await lock(p); if (!await p.$('#pf1')) { await p.click('[data-p="shift-name"][data-id="ann"]'); await run(p, 1500); } await pin(p, '2222'); s = await look(p);
      ok(s.inside && !s.unsent && await out(p) !== false, at + 'also after the next lock, Sign out works ' + JSON.stringify(s));
      ok(n === 1 && await sent(p, 'Pickled eel') === n, at + 'it is not sent again');
    });
    // a refused admin save by the head chef: Not saved once the new grant is there, never sent again
    await part('refused admin save', { who: 'head', admin: true, deviceMode: 'personal', clock: cutoff - 60000 }, async (p, at) => {
      await L.waitFor(p, () => LK_PREP.state.level === 'owner' && !LK_PREP.unsent(), null, 8000);
      await p.evaluate(async () => { const k = LK_PREP.book(), fb = await k.ready(); __fake.mode = 'hold'; window.__t = 'waiting';
        k.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'daily', 'admin-moa'), { example: fb.fs.increment(1) }, true]]).then(() => { window.__t = 'saved'; }, e => { window.__t = 'failed ' + (e && e.code); }); });
      await run(p, 90000); await answer(p, 'permission-denied'); const n = await sent(p, 'admin-moa');
      await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '4444'); await run(p, 2500); const s = await look(p);
      ok(s.inside && !s.unsent && /^failed/.test(s.t) && !/permission-denied/.test(s.t), at + 'the page is told it was not saved, once the grant is there ' + JSON.stringify(s));
      ok(n === 1 && await sent(p, 'admin-moa') === n, at + 'it is not sent again');
    });
    // his PIN alone is not enough for an admin's save: the grant is held back, then comes
    await part('grant held back', { who: 'head', admin: true, deviceMode: 'personal', clock: cutoff - 60000 }, async (p, at) => {
      await L.waitFor(p, () => LK_PREP.state.level === 'owner' && !LK_PREP.unsent(), null, 8000);
      await p.evaluate(async () => { const k = LK_PREP.book(), fb = await k.ready(); __fake.mode = 'hold'; window.__t = 'waiting';
        k.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'daily', 'admin-yak'), { example: fb.fs.increment(1) }, true]]).then(() => { window.__t = 'saved, ' + LK_PREP.state.level; }, e => { window.__t = 'failed ' + (e && e.code); }); });
      await run(p, 90000); await answer(p); const n = await sent(p, 'admin-yak');
      await p.evaluate(() => { __fake.failReads = /config\/admins$/; }); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '4444'); await run(p, 2500); let s = await look(p);
      ok(s.inside && s.unsent && s.t === 'waiting' && await p.evaluate(() => LK_PREP.state.level !== 'owner'), at + 'his PIN alone settles nothing ' + JSON.stringify(s));
      await p.evaluate(() => { __fake.failReads = null; window.dispatchEvent(new Event('online')); }); await run(p, 310000); s = await look(p);
      ok(!s.unsent && s.t === 'saved, owner' && n === 1 && await sent(p, 'admin-yak') === n, at + 'the grant does, and it is not sent again ' + JSON.stringify(s));
    });
    // a guide of two pages: page one was answered before the sign-in changed. The rest belongs to the old sign-in
    for (const kind of ['new', 'changed', 'same sign-in']) await part('guide, ' + kind, { who: 'head', admin: true, deviceMode: 'personal', clock: cutoff - 60000, width: 1280, extra: Object.assign({}, extra, L.guides()) }, async (p, at) => {
      await L.waitFor(p, () => LK_PREP.state.level === 'owner' && !LK_PREP.unsent(), null, 8000);
      await p.evaluate(() => { location.hash = '#/admin'; }); await L.settle(p, 600); await L.adminTab(p, 'guides'); await L.settle(p, 300);
      await p.click(kind !== 'changed' ? '[data-p="g-new"]' : '[data-p="g-edit"][data-id="combi"]'); await L.settle(p, 200);
      const png = n => ({ name: 'zebra ' + n + '.png', mimeType: 'image/png', buffer: Buffer.from(L.PNG.split(',')[1], 'base64') });
      await p.setInputFiles('#g-file', [png(1), png(2)]); await L.waitFor(p, () => { const f = LK_PREP.state.gf; return f && !f.busy && f.pages && f.pages.length === 2; }, null, 20000);
      await p.fill('#g-title', 'Zebra guide'); if (kind !== 'changed') await L.choose(p, '[data-p="g-fcat"][data-v="cleaning"]');
      const recs = () => p.evaluate(() => { const d = __fake.dump(), g = Object.keys(d).filter(k => /\/guides\/[^/]+$/.test(k) && d[k].title === 'Zebra guide'); return g.length; });
      const pages = () => p.evaluate(() => __fake.writes.flat().filter(w => /\/guides\/[^/]+\/pages\//.test(w.path)).length);
      const v = kind === 'changed' ? 2 : 1, whole = 'page 0 v' + v + ', page 1 v' + v + ', guide v' + v + ' of 2';
      await p.evaluate(() => { __fake.mode = 'hold'; }); await p.click('[data-p="g-save"]'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      const first = await pages(); await run(p, 90000); await answer(p); if (kind !== 'same sign-in') await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '4444'); await run(p, 3000);
      if (kind === 'same sign-in') { ok(await parts(p) === whole && await recs() === 1 && !(await look(p)).unsent, at + 'the rest goes after his PIN, as before ' + JSON.stringify([await parts(p), await recs(), await look(p)])); return; }
      let s = await look(p), f = await p.evaluate(() => { const g = LK_PREP.state.gf; return g && { saving: g.saving, msg: g.msg, pages: (g.pages || []).length, title: g.title }; });
      ok(s.inside && !s.unsent && first === 1 && await parts(p) === 'page 0 v' + v && await recs() === 0, at + 'only page one went out, and no guide is saved ' + JSON.stringify([first, await parts(p), await recs(), s]));
      ok(f && !f.saving && /Not saved/.test(f.msg) && f.pages === 2 && f.title === 'Zebra guide' && !/Saved "/.test(await p.evaluate(() => LK_PREP.state.gMsg || '')), at + 'he reads that it is not saved, and it is all still there ' + JSON.stringify(f));
      await p.evaluate(() => { location.hash = '#/admin'; }); await L.settle(p, 500); await L.adminTab(p, 'guides').catch(() => {}); await L.settle(p, 300);
      if (await p.$('[data-p="g-save"]')) { await p.click('[data-p="g-save"]'); await run(p, 3000); }
      ok(await recs() === 1 && await parts(p) === 'page 0 v' + v + ', ' + whole, at + 'Save again saves the whole guide once, all of one version ' + JSON.stringify([await recs(), await parts(p)]));
    });
    // a guide made shorter: page one and the old page two's removal were answered, the guide itself was still to go
    await part('guide, shorter', { who: 'head', admin: true, deviceMode: 'personal', clock: cutoff - 60000, width: 1280, extra: Object.assign({}, extra, L.guides()) }, async (p, at) => {
      await L.waitFor(p, () => LK_PREP.state.level === 'owner' && !LK_PREP.unsent(), null, 8000);
      await p.evaluate(() => { location.hash = '#/admin'; }); await L.settle(p, 600); await L.adminTab(p, 'guides'); await L.settle(p, 300);
      await p.click('[data-p="g-edit"][data-id="combi"]'); await L.settle(p, 200);
      await p.setInputFiles('#g-file', [{ name: 'zebra.png', mimeType: 'image/png', buffer: Buffer.from(L.PNG.split(',')[1], 'base64') }]); await L.waitFor(p, () => { const f = LK_PREP.state.gf; return f && !f.busy && f.pages && f.pages.length === 1; }, null, 20000);
      await p.fill('#g-title', 'Zebra guide'); await p.evaluate(() => { __fake.mode = 'hold'; }); await p.click('[data-p="g-save"]'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      await p.evaluate(() => { __fake.release(); }); await run(p, 300); const begun = 'page 0 v2, page 1 off'; ok(await parts(p) === begun, at + 'the old page is being taken off (' + await parts(p) + ')');
      await run(p, 90000); await answer(p); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '4444'); await run(p, 3000);
      const s = await look(p), f = await p.evaluate(() => { const g = LK_PREP.state.gf; return g && { saving: g.saving, msg: g.msg, pages: (g.pages || []).length, title: g.title }; });
      ok(s.inside && !s.unsent && await parts(p) === begun, at + 'the guide itself is not sent under the new sign-in ' + JSON.stringify([await parts(p), s]));
      ok(f && !f.saving && /Not saved/.test(f.msg) && f.pages === 1 && f.title === 'Zebra guide', at + 'he reads that it is not saved, and it is all still there ' + JSON.stringify(f));
      await p.evaluate(() => { location.hash = '#/admin'; }); await L.settle(p, 500); await L.adminTab(p, 'guides').catch(() => {}); await L.settle(p, 300);
      if (await p.$('[data-p="g-save"]')) { await p.click('[data-p="g-save"]'); await run(p, 3000); }
      ok(await parts(p) === begun + ', page 0 v2, page 1 off, guide v2 of 1', at + 'Save again saves the whole guide once, all of one version (' + await parts(p) + ')');
    });
    // the chef's to-do: refused behind the lock. The words come back, but never over newer typing
    for (const newer of [false, true]) await part('to-do' + (newer ? ', newer words' : ''), { who: 'sam' }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/todo'; }); await run(p, 800); const box = '[data-k="todo-text"]';
      await p.fill(box, 'Call zebra Pty Ltd'); await p.evaluate(() => { __fake.mode = 'hold'; }); await p.click('[data-p="todo-save"]'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      if (newer) await p.fill(box, 'Order tongs');
      const n = await sent(p, 'Call zebra'); await lock(p); await answer(p, 'permission-denied'); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '1111');
      await p.evaluate(() => { location.hash = '#/todo'; }); await run(p, 800); const s = await look(p), v = await p.$eval(box, e => e.value).catch(() => null);
      ok(s.inside && !s.unsent && /Not saved: Call zebra Pty Ltd\. Check that it is not done already, then try again\./.test(s.slip) && /still in the box/.test(s.slip) === !newer, at + 'Sam reads that it was not saved, by name ' + JSON.stringify(s));
      ok(v === (newer ? 'Order tongs' : 'Call zebra Pty Ltd'), at + (newer ? 'the newer words stay' : 'the words are back in the box') + ' (' + v + ')');
      ok(n === 1 && await sent(p, 'Call zebra') === n, at + 'it is not sent again');
    });
    // no words yet, but a date or a chef picked for the next job: the picked one stays, and the slip names the old job
    for (const pick of ['date', 'chef']) await part('to-do, next job\'s ' + pick, { who: 'sam', width: 1280 }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/todo'; }); await run(p, 800); const box = '[data-k="todo-text"]', next = L.ymd(new Date(L.NOW + 3 * 86400000));
      await p.fill(box, 'Call zebra Pty Ltd'); await p.evaluate(() => { __fake.mode = 'hold'; }); await p.click('[data-p="todo-save"]'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      if (pick === 'date') await p.fill('[data-k="todo-due"]', next); else await L.tap(p, '[data-p="todo-for"][data-v="head"]');
      const n = await sent(p, 'Call zebra'); await lock(p); await answer(p, 'permission-denied'); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '1111');
      await p.evaluate(() => { location.hash = '#/todo'; }); await run(p, 800);
      const s = await look(p), v = await p.evaluate(() => [document.querySelector('[data-k="todo-text"]').value, document.querySelector('[data-k="todo-due"]').value, document.querySelector('[data-p="todo-for"][aria-pressed="true"]').dataset.v]);
      ok(s.inside && !s.unsent && /Not saved: Call zebra Pty Ltd\./.test(s.slip) && await sent(p, 'Call zebra') === n, at + 'Sam reads which job was not saved ' + JSON.stringify(s));
      ok(JSON.stringify(v) === JSON.stringify(pick === 'date' ? ['', next, ''] : ['', '', 'head']), at + 'what was picked for the next job stays ' + JSON.stringify(v));
    });
    // the same for a job that was changed: the new words come back as a change to that job, or are named
    for (const newer of ['', 'words', 'date', 'chef']) await part('changed to-do' + (newer ? ', newer ' + newer : ''), { who: 'sam', width: 1280, extra: Object.assign({}, extra, { [key('todos', 'tz')]: { text: 'Call the zebra', st: 'open', due: '', for: '', from: 'sam', at: L.NOW - 3600000, doneAt: 0, doneBy: '', upd: L.NOW - 3600000, by: 'sam' } }) }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/todo'; }); await run(p, 800); const box = '[data-k="todo-text"]';
      await p.click('[data-p="todo-edit"][data-id="tz"]'); await run(p, 300); await p.fill(box, 'Call the okapi'); await p.evaluate(() => { __fake.mode = 'hold'; }); await p.click('[data-p="todo-save"]'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      const next = L.ymd(new Date(L.NOW + 3 * 86400000)), picked = newer === 'words' ? ['Order tongs', '', ''] : newer === 'date' ? ['', next, ''] : newer === 'chef' ? ['', '', 'head'] : ['Call the okapi', '', ''];
      if (newer === 'words') await p.fill(box, 'Order tongs'); else if (newer === 'date') await p.fill('[data-k="todo-due"]', next); else if (newer) await L.tap(p, '[data-p="todo-for"][data-v="head"]');
      const n = await sent(p, 'okapi'); await lock(p); await answer(p, 'permission-denied'); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '1111');
      await p.evaluate(() => { location.hash = '#/todo'; }); await run(p, 800); const s = await look(p), v = await p.evaluate(() => [document.querySelector('[data-k="todo-text"]').value, document.querySelector('[data-k="todo-due"]').value, document.querySelector('[data-p="todo-for"][aria-pressed="true"]').dataset.v]), b = await p.$eval('[data-p="todo-save"]', e => e.innerText).catch(() => '');
      ok(s.inside && !s.unsent && /Not saved: Call the okapi\./.test(s.slip) && /still in the box/.test(s.slip) === !newer, at + 'Sam reads that it was not saved, by name ' + JSON.stringify(s));
      ok(JSON.stringify(v) === JSON.stringify(picked) && /Save changes/.test(b) === !newer, at + (newer ? 'what is newer stays, for a new job' : 'the change is back in the box, for that job') + ' (' + v + ', ' + b + ')');
      ok(n === 1 && await sent(p, 'okapi') === n, at + 'it is not sent again');
    });
    // a loan marked returned, refused behind the lock
    const day = L.ymd(new Date(L.NOW - 5 * 86400000)), rec = { dir: 'out', venue: 'Other venue', person: 'Jo', text: 'Butter', amount: 2, unit: 'kg', note: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 5 * 86400000, deleted: false, by: 'bo' };
    for (const code of ['permission-denied', '']) await part('return, ' + (code ? 'refused' : 'saved'), { extra: Object.assign({}, extra, { [key('transfers', day, 'lines', 'loan')]: rec, [key('transferOpen', day + '_loan')]: { date: day, lineId: 'loan', record: rec, open: true } }) }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/transfers'; }); await run(p, 1000); await L.waitFor(p, () => !!document.querySelector('.tr-outstanding [data-p="tr-return"]'));
      await p.evaluate(() => { __fake.mode = 'hold'; }); await p.click('.tr-outstanding [data-p="tr-return"]'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      await lock(p); await answer(p, code); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '2222'); const s = await look(p);
      ok(s.inside && !s.unsent && (code ? /Not saved/ : /Returned: Butter/).test(s.slip) && await sent(p, 'returnedAt') === 1, at + 'Ann reads how the return went, and it is sent once ' + JSON.stringify(s));
    });
    // and a return taken back again
    const td = L.ymd(new Date(L.NOW)), back = Object.assign({}, rec, { addedAt: L.NOW - 3600000, returned: true, returnedBy: 'Bo', returnedById: 'bo', returnedAt: L.NOW - 1800000 });
    for (const code of ['permission-denied', '']) await part('undo return, ' + (code ? 'refused' : 'saved'), { who: 'sam', extra: Object.assign({}, extra, { [key('transfers', td, 'lines', 'loan')]: back }) }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/transfers'; }); await run(p, 1000); const undo = '[data-p="tr-unreturn"][data-id="loan"]'; await L.waitFor(p, u => !!document.querySelector(u), undo);
      await p.evaluate(() => { __fake.mode = 'hold'; }); await p.click(undo); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      await lock(p); await answer(p, code); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '1111'); const s = await look(p);
      ok(s.inside && !s.unsent && (code ? /Not saved/ : /Return undone\. Still outstanding\./).test(s.slip) && await sent(p, 'returnedAt') === 1, at + 'Sam reads how it went, and it is sent once ' + JSON.stringify(s));
    });
    // Mark all returned: refused it says so, saved it says what came back
    const two = {}; ['Butter', 'Cream'].forEach(t => { const r = Object.assign({}, rec, { text: t }); two[key('transfers', day, 'lines', t)] = r; two[key('transferOpen', day + '_' + t)] = { date: day, lineId: t, record: r, open: true }; });
    for (const code of ['permission-denied', '']) await part('return all, ' + (code ? 'refused' : 'saved'), { extra: Object.assign({}, extra, two) }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/transfers'; }); await run(p, 1000); const all = '.tr-outstanding [data-p="tr-return-all"]'; await L.waitFor(p, a => !!document.querySelector(a), all);
      const n = await p.evaluate(() => __fake.writes.length); await p.evaluate(() => { __fake.mode = 'hold'; }); await p.click(all); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      await lock(p); await answer(p, code); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '2222'); const s = await look(p);
      const went = await p.evaluate(n => __fake.writes.slice(n).filter(x => JSON.stringify(x).includes('returnedAt')).length, n);
      ok(s.inside && !s.unsent && (code ? /Not saved/ : /Returned all 2: Butter, Cream/).test(s.slip) && went === 1, at + 'Ann reads how it went, and it is sent once ' + JSON.stringify([went, s]));
    });
    // an earlier day's order line ticked: the mark that tells the other phones still goes out
    const was = L.ymd(new Date(L.NOW - 86400000));
    await part('order line', { who: 'sam', extra: Object.assign({}, extra, { [key('orders', was, 'lines', 'zeb')]: { text: 'Zebra flour', qty: '2', need: '', recipes: [], addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 86400000, ordered: false, deleted: false, by: 'bo' } }) }, async (p, at) => {
      const mark = () => p.evaluate(k => { const m = (__fake.dump()[k] || {}).pastEdit || {}; return m.o || 0; }, key('config', 'main'));
      await p.evaluate(() => { location.hash = '#/orders'; }); await run(p, 1000); await p.fill('#o-day', was); await run(p, 1000);
      const before = await mark(); await p.evaluate(() => { __fake.mode = 'hold'; }); await p.click('[data-id="zeb"][data-p="o-tick"], [data-id="zeb"] [data-p="o-tick"], [data-p="otick"][data-id="zeb"]'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      await lock(p); await answer(p); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '1111'); const s = await look(p);
      ok(s.inside && !s.unsent && await mark() > before, at + 'the day is marked as changed ' + JSON.stringify([before, await mark(), s]));
    });
    /* The review of #1232 (25 Dec 2026): a page whose own answer says nothing after a lock let a refused save go without a word.
       Now every refused save is told, by name, on one slip that stays until OK, and All sent never follows it. */
    const now0 = L.ymd(new Date(L.NOW)), prepLine = (text, x) => Object.assign({ text, qty: '1 tub', station: 'Larder', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 3600000, done: false, deleted: false, by: 'bo' }, x || {});
    // every word the signal band and the slips say from now on
    const listen = p => p.evaluate(() => { window.__heard = []; const say = () => document.querySelectorAll('.p-sync, .p-toast').forEach(e => { const t = e.innerText.replace(/\s+/g, ' ').trim(); if (t && __heard[__heard.length - 1] !== t) __heard.push(t); }); new MutationObserver(say).observe(document.body, { subtree: true, childList: true, characterData: true }); say(); });
    const heard = p => p.evaluate(() => __heard.join(' | '));
    const hold = async (p, tap) => { await listen(p); await p.evaluate(() => { __fake.mode = 'hold'; }); await tap(); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000); };
    const refused = async (p, no, o) => { o = o || {}; await run(p, 3500); await lock(p); if (!(await look(p)).lock) { await run(p, 90000); await lockedNow(p); } await answer(p, o.code || 'permission-denied'); if (!o.same) await swap(p, 'anon-new'); await run(p, 1500); await p.evaluate(() => { __heard.length = 0; }); if (!await p.$('#pf1')) { await p.locator('[data-p="shift-name"]').first().click().catch(() => {}); await run(p, 1500); } await pin(p, no); await run(p, 1500); };
    const lockedNow = async p => { if (!(await look(p)).lock) throw new Error('the screen is not locked'); };
    const nos = p => p.evaluate(() => (Array.from(document.body.children).filter(e => e.id !== 'lk-live').map(e => e.innerText).join(' ').match(/not saved(?! yet)|could not save/gi) || []).length);
    const told = async (p, at, name) => { const s = await look(p), h = await heard(p); ok(s.inside && !s.unsent && !s.rec && new RegExp('Not saved: ' + name + '\\. Check that it is not done already, then try again\\.').test(s.slip), at + 'reads Not saved, by name ' + JSON.stringify(s)); ok((s.slip.match(new RegExp(name, 'g')) || []).length <= 2, at + 'and on one slip'); ok(!/All sent/.test(h), at + 'All sent never follows (' + h + ')'); await run(p, 4000); ok(!/All sent/.test(await heard(p)), at + 'nor later'); };
    const oneLine = Object.assign({}, extra, { [key('days', now0, 'items', 'tz')]: prepLine('Slice zebra') });
    for (const same of [false, true]) for (const mode of ['personal', 'shared']) await part('tick, ' + mode + (same ? ', same sign-in' : ''), { deviceMode: mode, extra: oneLine, clock: mode === 'personal' ? cutoff - 60000 : undefined }, async (p, at) => {
      await L.waitFor(p, () => !!document.querySelector('.nb-box[data-id="tz"]'));
      await hold(p, async () => { await p.locator('.nb-box[data-id="tz"]').first().click(); if (mode === 'shared') { await run(p, 300); if (!await p.$('#pt-sheet [data-pt="choose"][data-id="ann"]')) await p.locator('#pt-sheet [data-pt="others"]').click(); await p.locator('#pt-sheet [data-pt="choose"][data-id="ann"]').click(); } });
      const n = await sent(p, 'preparedAt'); await refused(p, '2222', { same, code: same ? 'invalid-argument' : '' }); await told(p, at, 'Slice zebra');
      ok(n === 1 && await sent(p, 'preparedAt') === n && await out(p) !== false, at + 'sent once, and Sign out works');
    });
    // an older Not saved slip is still up when the screen locks: it is not mistaken for this save's word, nor put over it
    const older = async p => { await p.evaluate(() => { __fake.mode = 'ok'; __fake.failHeld('invalid-argument'); }); await run(p, 500); };
    for (const same of [false, true]) for (const mode of ['personal', 'shared']) await part('an older slip, ' + mode + (same ? ', same sign-in' : ''), { deviceMode: mode, extra: oneLine, clock: mode === 'personal' ? cutoff - 60000 : undefined }, async (p, at) => {
      await L.waitFor(p, () => !!document.querySelector('.nb-box[data-id="tz"]'));
      await add(p, 'Pickled yak'); await older(p); let s = await look(p); ok(/Not saved: Pickled yak/.test(s.slip), at + 'the older slip is up ' + JSON.stringify(s));
      await p.keyboard.press('Escape'); await run(p, 500);
      await hold(p, async () => { await p.locator('.nb-box[data-id="tz"]').first().click(); if (mode === 'shared') { await run(p, 300); if (!await p.$('#pt-sheet [data-pt="choose"][data-id="ann"]')) await p.locator('#pt-sheet [data-pt="others"]').click(); await p.locator('#pt-sheet [data-pt="choose"][data-id="ann"]').click(); } });
      await refused(p, '2222', { same, code: same ? 'invalid-argument' : '' }); s = await look(p);
      // on a personal device the tick's own Ticked slip took the older one's place before the lock, as it does with no lock
      const names = mode === 'shared' ? /Not saved: Pickled yak\..*Not saved: Slice zebra\./ : /Not saved: Slice zebra\./;
      ok(s.inside && !s.unsent && names.test(s.slip) && !/All sent/.test(await heard(p)), at + (mode === 'shared' ? 'both are named ' : 'the tick is named ') + JSON.stringify(s));
      ok(await out(p) !== false, at + 'and Sign out works');
    });
    // off the prep pages the slip sits on the page, taken away at the lock and put back after her PIN. The newer one is
    // a line her page still hears about, or a job whose page is gone
    for (const job of [false, true]) for (const same of [false, true]) for (const mode of ['personal', 'shared']) await part('an older slip on Recipes' + (job ? ' and a job' : '') + ', ' + mode + (same ? ', same sign-in' : ''), { who: job ? 'sam' : 'ann', deviceMode: mode, width: 1280, clock: mode === 'personal' ? cutoff - 60000 : undefined }, async (p, at) => {
      const recipes = async () => { await p.evaluate(() => { location.hash = '#/recipes'; }); await run(p, 500); };
      const name = job ? 'sam' : 'ann', digits = job ? '1111' : '2222';
      await add(p, 'Pickled yak'); await recipes(); await older(p); let s = await look(p); ok(/Not saved: Pickled yak/.test(s.slip), at + 'the older slip is up ' + JSON.stringify(s));
      if (job) { await p.evaluate(() => { location.hash = '#/todo'; }); await L.waitFor(p, () => !!document.querySelector('[data-k="todo-text"]'), null, 6000); await run(p, 500); await p.fill('[data-k="todo-text"]', 'Call the zebra man'); await hold(p, () => p.click('[data-p="todo-save"]')); }
      else { await goPrep(p); await listen(p); await add(p, 'Call the zebra man'); }
      await recipes(); await run(p, 3500); await lock(p); if (!(await look(p)).lock) { await run(p, 90000); await lockedNow(p); } await answer(p, same ? 'invalid-argument' : 'permission-denied'); if (!same) await swap(p, 'anon-new'); await run(p, 1500);
      await p.evaluate(() => { __heard.length = 0; LK_PREP.signIn('#/recipes'); }); await run(p, 1000); if (!await p.$('#pf1')) { await p.locator('[data-p="shift-name"][data-id="' + name + '"], .p-name[data-id="' + name + '"]').first().click().catch(() => {}); await run(p, 1000); } await pin(p, digits); await run(p, 2500); s = await look(p);
      ok(await p.evaluate(() => location.hash) === '#/recipes', at + 'back on Recipes');
      ok(s.inside && !s.unsent && /Not saved: Pickled yak\./.test(s.slip) && /Not saved: Call the zebra man\./.test(s.slip) && !/All sent/.test(await heard(p)), at + 'both are named ' + JSON.stringify(s));
    });
    // two refused together share the slip, and one that is told only once she has typed her PIN again is not lost
    await part('two ticks', { deviceMode: 'personal', clock: cutoff - 60000, extra: Object.assign({}, oneLine, { [key('days', now0, 'items', 'ty')]: prepLine('Peel yams') }) }, async (p, at) => {
      await L.waitFor(p, () => !!document.querySelector('.nb-box[data-id="ty"]'));
      await hold(p, async () => { await p.locator('.nb-box[data-id="tz"]').first().click(); await run(p, 300); await p.locator('.nb-box[data-id="ty"]').first().click(); });
      await refused(p, '2222'); const s = await look(p); ok(/Not saved: (Slice zebra, Peel yams|Peel yams, Slice zebra)\./.test(s.slip) && !s.unsent && !/All sent/.test(await heard(p)), at + 'both are named ' + JSON.stringify(s));
    });
    await part('locked again before it was told', { extra: oneLine }, async (p, at) => {
      await L.waitFor(p, () => !!document.querySelector('.nb-box[data-id="tz"]')); await hold(p, async () => { await p.locator('.nb-box[data-id="tz"]').first().click(); await run(p, 300); if (!await p.$('#pt-sheet [data-pt="choose"][data-id="ann"]')) await p.locator('#pt-sheet [data-pt="others"]').click(); await p.locator('#pt-sheet [data-pt="choose"][data-id="ann"]').click(); });
      await lock(p); await answer(p, 'permission-denied'); await swap(p, 'anon-new'); await run(p, 1500);
      await p.evaluate(() => { const S = LK_PREP.state; let a = S.authed; Object.defineProperty(S, 'authed', { configurable: true, get: () => a, set: v => { a = v; if (v) setTimeout(() => LK_PREP.nightLock(), 30); } }); });
      await pin(p, '2222'); await run(p, 1000); let s = await look(p); ok(!s.inside && !/zebra/.test(s.slip), at + 'locked, and nothing said ' + JSON.stringify(s));
      await p.evaluate(() => { const S = LK_PREP.state, a = S.authed; Object.defineProperty(S, 'authed', { configurable: true, writable: true, enumerable: true, value: a }); });
      if (!await p.$('#pf1')) { await p.locator('[data-p="shift-name"][data-id="ann"]').click().catch(() => {}); await run(p, 500); } await pin(p, '2222'); await run(p, 1500); s = await look(p);
      ok(s.inside && !s.unsent && /Not saved: Slice zebra\./.test(s.slip), at + 'told after the next PIN ' + JSON.stringify(s));
    });
    // a tally nobody typed is never a slip
    await part('a tally', {}, async (p, at) => {
      await hold(p, () => p.evaluate(async () => { const k = LK_PREP.book(), fb = await k.ready(); k.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'activity', 'ann'), { ticked: fb.fs.increment(1) }, true]]).catch(() => {}); }));
      await refused(p, '2222'); const s = await look(p); ok(s.inside && !s.unsent && !/Not saved/.test(s.slip) && !/All sent/.test(await heard(p)), at + 'says nothing, and not All sent ' + JSON.stringify(s));
    });
    for (const away of [false, true]) await part('shift ping' + (away ? ', on another page' : ''), { who: 'sam' }, async (p, at) => {
      await L.chef(p, 'pings'); await L.settle(p, 400); await L.tap(p, '[data-p="n-new"]'); await L.settle(p, 200); await p.fill('[data-k="n-text"]', 'Zebra crossing at 10:00');
      const here = await p.evaluate(() => location.hash); await hold(p, () => L.tap(p, '[data-p="n-save"]')); if (away) { await p.evaluate(() => { location.hash = '#/orders'; }); await run(p, 400); }
      await refused(p, '1111'); if (away) await told(p, at, 'Zebra crossing at 10:00'); else ok(/Not saved: Zebra crossing at 10:00\./.test((await look(p)).slip) && !/All sent/.test(await heard(p)), at + 'it says so, by name (' + await nos(p) + ', ' + await heard(p) + ')');
      if (away) { await p.evaluate(h => { location.hash = h; }, here); await run(p, 800); }
      const f = await p.evaluate(() => { const b = document.querySelector('[data-p="n-save"]'), t = document.querySelector('[data-k="n-text"]'); return { t: t && t.value, b: b && b.innerText, off: b && b.disabled, saving: LK_PREP.state.nSaving }; });
      ok(!f.saving && f.t === 'Zebra crossing at 10:00' && f.b && !/Saving/.test(f.b) && !f.off, at + 'the words are there and Save works again ' + JSON.stringify(f));
    });
    // a ping saved behind the lock, one Not me tap (it lets the answer in, but asks once more), then the same person's own PIN:
    // the button stayed on Saving until a hand-over or a reload (29 Dec 2026)
    const form = p => p.evaluate(() => { const b = document.querySelector('[data-p="n-save"]'), t = document.querySelector('[data-k="n-text"]'); return { t: t && t.value, b: b && b.innerText, off: b && b.disabled, saving: !!LK_PREP.state.nSaving, msg: LK_PREP.state.nMsg }; });
    const pings = p => p.evaluate(() => Object.entries(__fake.dump()).filter(([k, v]) => /\/notes\/[^/]+$/.test(k) && v && !v.removed).map(([k, v]) => v.text).sort().join(' | '));
    const write = async (p, text) => { await L.chef(p, 'pings'); await L.settle(p, 400); if (await p.$('[data-p="n-new"]')) await L.tap(p, '[data-p="n-new"]'); await L.settle(p, 200); await p.fill('[data-k="n-text"]', text); await p.evaluate(() => { __fake.mode = 'hold'; }); await L.tap(p, '[data-p="n-save"]'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000); };
    const lockUp = async p => { await lock(p); if (!(await look(p)).lock) await run(p, 90000); await lockedNow(p); };
    const notMe = async p => { await p.locator('[data-p="who-change"]').first().click(); await run(p, 400); };
    for (const mode of ['shared', 'personal']) await part('ping saved, Not me once, ' + mode, { who: 'sam', deviceMode: mode, clock: mode === 'personal' ? cutoff - 60000 : undefined }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await lockUp(p); await answer(p); await notMe(p); await lockedNow(p); await pin(p, '1111'); await run(p, 1500);
      let f = await form(p); ok((await look(p)).inside && !f.saving && !/Saving/.test(f.b || ''), at + 'the button is not on Saving any more ' + JSON.stringify(f));
      if (f.b && !f.off) await L.tap(p, '[data-p="n-save"]'); await run(p, 1500); ok(await pings(p) === 'Zebra crossing at 10:00', at + 'the ping is there once, and Save does not add it again (' + await pings(p) + ')');
      await p.fill('[data-k="n-text"]', 'Zebra crossing at 11:00'); f = await form(p); ok(f.off === false, at + 'a change can be saved ' + JSON.stringify(f));
      if (!f.off) await L.tap(p, '[data-p="n-save"]'); await run(p, 3000); ok(await pings(p) === 'Zebra crossing at 11:00', at + 'and it changes that ping (' + await pings(p) + ')');
      await write(p, 'Yak on the menu'); f = await form(p); ok(f.saving && /Saving/.test(f.b), at + 'a newer save says Saving until its own answer ' + JSON.stringify(f));
      await answer(p); await run(p, 3000); f = await form(p); ok(!f.saving && /^Saved: Yak/.test(f.msg), at + 'and then Saved ' + JSON.stringify(f));
    });
    // a form changed while its new ping was being saved stays a new ping: with the saved id on it, a follow-up for one person
    // would replace the ping for everyone (29 Dec 2026)
    const docs = (p, col) => p.evaluate(c => Object.entries(__fake.dump()).filter(([k, v]) => k.split('/').at(-2) === c && v && !v.removed).map(([k, v]) => [v.text, v.to || ''].join('>')).sort().join(' | '), col);
    const recipient = async p => { await L.pick(p, '#n-to', 'ann'); await p.fill('[data-k="n-text"]', 'Only Ann: zebra follow-up'); };
    const leaked = p => p.evaluate(() => __fake.writes.flat().filter(w => /\/notes\//.test(w.path) && JSON.stringify(w.data).includes('follow-up')).length);
    const kept = async (p, at) => {
      let f = await form(p), to = await p.evaluate(() => [LK_PREP.state.nf.id, LK_PREP.state.nf.to].join('>'));
      ok(!f.saving && f.t === 'Only Ann: zebra follow-up' && f.off === false && f.b.trim() === 'Save ping' && to === '>ann', at + 'the follow-up is kept as a new ping for Ann ' + JSON.stringify([f, to]));
      await L.tap(p, '[data-p="n-save"]'); await run(p, 3000);
      ok(await docs(p, 'notes') === 'Zebra crossing at 10:00>' && !await leaked(p), at + 'the ping for everyone is as it was, and nothing private is written there (' + await docs(p, 'notes') + ')');
      ok(await docs(p, 'directnotes') === 'Only Ann: zebra follow-up>ann', at + 'and Ann gets the follow-up once (' + await docs(p, 'directnotes') + ')');
    };
    // one rule (29 Dec 2026): the same people, the same ping; anyone else, a new one. The words never decide it
    const toAnn = async p => { await L.pick(p, '#n-to', 'ann'); await run(p, 100); }, toAll = async p => { await L.pick(p, '#n-to', ''); await run(p, 100); };
    const behind = async p => { await lockUp(p); await answer(p); await notMe(p); await pin(p, '1111'); await run(p, 1500); };
    const save = async p => { const f = await form(p); if (f.b && !f.off) { await L.tap(p, '[data-p="n-save"]'); await run(p, 3000); } };
    for (const [when, steps] of [['while Saving', [toAnn, toAll, behind]], ['away while Saving, back after the PIN', [toAnn, behind, toAll]], ['away while Saving, back after the answer, no lock', [toAnn, answer, p => run(p, 3000), toAll]], ['after the PIN', [behind, toAnn, toAll]]]) await part('ping recipient switched and back, ' + when, { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); for (const step of steps) await step(p);
      await save(p); ok(await docs(p, 'notes') === 'Zebra crossing at 10:00>' && await docs(p, 'directnotes') === '', at + 'the ping went once (' + await docs(p, 'notes') + ')');
      const f = await form(p); ok(!f.saving && (f.b === null || f.off === true), at + 'and there is nothing left to save ' + JSON.stringify(f));
    });
    await part('ping wording corrected while Saving, then lock', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await p.fill('[data-k="n-text"]', 'Zebra crossing at 12:00'); await behind(p);
      const f = await form(p); ok(!f.saving && f.t === 'Zebra crossing at 12:00' && f.off === false, at + 'the correction is kept, not taken as saved ' + JSON.stringify(f));
      await save(p); ok(await docs(p, 'notes') === 'Zebra crossing at 12:00>', at + 'and Save changes the same ping, so only the correction is out (' + await docs(p, 'notes') + ')');
    });
    await part('ping wording corrected while Saving, no lock', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await p.fill('[data-k="n-text"]', 'Zebra crossing at 12:00'); await answer(p); await run(p, 3000);
      const f = await form(p); ok(f.t === 'Zebra crossing at 12:00' && f.off === false, at + 'the correction is kept ' + JSON.stringify(f));
      await save(p); ok(await docs(p, 'notes') === 'Zebra crossing at 12:00>', at + 'and it changes the same ping (' + await docs(p, 'notes') + ')');
    });
    await part('ping form closed after its save', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await behind(p); await p.locator('[data-p="n-cancel"]').first().click(); await run(p, 300);
      await write(p, 'Yak on the menu'); await answer(p); await run(p, 3000);
      ok(await docs(p, 'notes') === 'Yak on the menu> | Zebra crossing at 10:00>', at + 'a new form remembers no ping (' + await docs(p, 'notes') + ')');
    });
    await part('ping saved, recipient changed meanwhile', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await recipient(p); await lockUp(p); await answer(p); await notMe(p); await pin(p, '1111'); await run(p, 1500);
      await kept(p, at);
    });
    await part('ping saved, recipient changed, locked while Saved shows', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await recipient(p); await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await L.waitFor(p, () => /Saved/.test((document.querySelector('[data-p="n-save"]') || {}).innerText || ''), null, 4000);
      await lock(p); await lockedNow(p); await run(p, 1500); await pin(p, '1111'); await run(p, 1500);
      await kept(p, at);
    });
    // the same with no lock at all: the recipient changed while Saved shows, or while the save is still out
    const shows = p => L.waitFor(p, () => /Saved/.test((document.querySelector('[data-p="n-save"]') || {}).innerText || ''), null, 4000);
    const send = p => p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await part('ping recipient changed while Saved shows', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await send(p); await shows(p); await recipient(p); await run(p, 3000);
      await kept(p, at);
    });
    await part('ping recipient changed while pending', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await recipient(p); await send(p); await run(p, 3000);
      await kept(p, at);
    });
    await part('ping removed while a follow-up for someone else is typed', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await send(p); await shows(p); await recipient(p); await run(p, 3000);
      const del = p.locator('[data-p="n-del"]').first(); await del.click(); await run(p, 300); await del.click(); await run(p, 3000);
      let f = await form(p); ok(f.t === 'Only Ann: zebra follow-up', at + 'the unsent words for Ann stay ' + JSON.stringify(f));
      await save(p); ok(await docs(p, 'notes') === '' && await docs(p, 'directnotes') === 'Only Ann: zebra follow-up>ann', at + 'Save sends one ping, to Ann (' + await docs(p, 'directnotes') + ')');
    });
    await part('ping removed with a correction not sent yet', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await p.fill('[data-k="n-text"]', 'Zebra crossing at 12:00'); await behind(p);
      // the list is read again, as at its next normal read
      await p.evaluate(() => { LK_PREP.state.notesAt = 0; }); await L.chef(p, 'pings'); await run(p, 600);
      await p.click('.nt-got', { timeout: 2000 }).catch(() => {}); await run(p, 300);   // the ping's own pop-up
      const del = p.locator('[data-p="n-del"]').first(); await del.click(); await run(p, 300); await del.click(); await run(p, 3000);
      let f = await form(p); ok(f.t === 'Zebra crossing at 12:00' && f.off === false && f.b.trim() === 'Save ping', at + 'the correction stays, as a new ping ' + JSON.stringify(f));
      await save(p); ok(await docs(p, 'notes') === 'Zebra crossing at 12:00>', at + 'and Save sends it once, leaving the removed one removed (' + await docs(p, 'notes') + ')');
    });
    // another device removes the ping this form remembers: Save sends a new one and never brings the removed one back.
    // A ping only missing from the list (past its day, 29 Dec 2026) is still the one Save changes
    for (const how of ['removed', 'missing']) await part('ping ' + how + ' on another device, then a correction', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await send(p); await shows(p); await lock(p); await lockedNow(p); await run(p, 1500); await pin(p, '1111'); await run(p, 1500);
      await p.fill('[data-k="n-text"]', 'Zebra crossing at 12:00');
      await p.evaluate(h => { const s = __fake.dump(), k = Object.keys(s).find(x => /\/notes\/[^/]+$/.test(x)); if (h === 'missing') s[k].until = '2026-12-28'; else s[k].removed = true; LK_PREP.state.notesAt = 0; }, how);
      await L.chef(p, 'pings'); await run(p, 600); await p.click('.nt-got', { timeout: 2000 }).catch(() => {}); await run(p, 300);
      const f = await form(p); ok(f.t === 'Zebra crossing at 12:00' && f.off === false && f.b.trim() === (how === 'missing' ? 'Save changes' : 'Save ping'), at + (how === 'missing' ? 'the ping is still remembered ' : 'the words stay, for a new ping ') + JSON.stringify(f));
      await save(p); const all = await p.evaluate(() => Object.entries(__fake.dump()).filter(([k]) => /\/notes\/[^/]+$/.test(k)).map(([, v]) => v.text + (v.removed ? ' (removed)' : '')).sort().join(' | '));
      ok(all === (how === 'missing' ? 'Zebra crossing at 12:00' : 'Zebra crossing at 10:00 (removed) | Zebra crossing at 12:00'), at + (how === 'missing' ? 'Save changes it, with no second ping (' : 'the removed ping stays removed (') + all + ')');
    });
    await part('ping words typed while Saved shows, then Edit', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await send(p); await shows(p); await p.fill('[data-k="n-text"]', 'Zebra crossing at 13:00'); await run(p, 3000);
      await p.locator('[data-p="n-edit"]').first().click(); await run(p, 300); const f = await form(p); ok(f.t === 'Zebra crossing at 13:00' && f.off === false, at + 'the words are still there ' + JSON.stringify(f));
    });
    await part('ping edit, more typed meanwhile', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await answer(p); await run(p, 3000);
      await p.locator('[data-p="n-edit"]').first().click(); await run(p, 300); await p.fill('[data-k="n-text"]', 'Zebra crossing at 11:00');
      await p.evaluate(() => { __fake.mode = 'hold'; }); await L.tap(p, '[data-p="n-save"]'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000); await p.fill('[data-k="n-text"]', 'Zebra crossing at 12:00');
      await lockUp(p); await answer(p); await notMe(p); await pin(p, '1111'); await run(p, 1500);
      const f = await form(p); ok(!f.saving && f.off === false, at + 'the newer words can be saved ' + JSON.stringify(f));
      await L.tap(p, '[data-p="n-save"]'); await run(p, 3000); ok(await docs(p, 'notes') === 'Zebra crossing at 12:00>', at + 'to the same ping, not a second one (' + await docs(p, 'notes') + ')');
    });
    await part('ping saved, locked while Saved shows', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await L.waitFor(p, () => /Saved/.test((document.querySelector('[data-p="n-save"]') || {}).innerText || ''), null, 4000);
      await lock(p); await lockedNow(p); await run(p, 1500); await pin(p, '1111'); await run(p, 1500);
      const f = await form(p); if (f.b && !f.off) await L.tap(p, '[data-p="n-save"]'); await run(p, 1500); ok(await pings(p) === 'Zebra crossing at 10:00', at + 'Save does not add it again ' + JSON.stringify([await pings(p), f]));
    });
    await part('ping saved, the next person', { who: 'sam' }, async (p, at) => {
      await write(p, 'Zebra crossing at 10:00'); await lockUp(p); await answer(p); await notMe(p); await notMe(p); await run(p, 600);
      await goPrep(p); await p.locator('.p-name[data-id="head"]').click(); await run(p, 300); await pin(p, '4444'); await run(p, 1500);
      await L.chef(p, 'pings'); await run(p, 600); let f = await form(p); ok(!await p.evaluate(() => LK_PREP.state.nfLast), at + 'and no ping is remembered for them'); ok((await look(p)).who === 'head' && !f.saving && !f.t && !/Zebra/.test(f.msg + (await look(p)).slip), at + 'reads no message and no words of Sam\'s ' + JSON.stringify(f));
      await write(p, 'Yak on the menu'); f = await form(p); ok(f.saving && f.t === 'Yak on the menu', at + 'their own save waits for its own answer ' + JSON.stringify(f));
      await answer(p); await run(p, 3000); f = await form(p); ok(!f.saving && /^Saved: Yak/.test(f.msg) && await pings(p) === 'Yak on the menu | Zebra crossing at 10:00', at + 'and both pings are there once ' + JSON.stringify([f, await pings(p)]));
    });
    for (const away of [false, true]) await part("today's team" + (away ? ', on another page' : ''), { who: 'sam', width: 1280, extra: Object.assign({}, extra, { [key('config', 'main')]: Object.assign({}, extra[key('config', 'main')], { kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'larder', name: 'Larder' }], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }] }), [key('team', now0)]: { day: now0, on: [{ id: 'sam', sh: 'lunch', sec: 'larder' }, { id: 'ann', sh: 'lunch', sec: 'grill' }], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' } }) }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/team'; }); await L.waitFor(p, () => !!document.querySelector('[data-p="tm-save"]'), null, 6000); await run(p, 500);
      await L.pick(p, 'select[data-k="tm-sec:sam:lunch"]', 'grill'); await run(p, 300);
      const sig = await p.evaluate(() => document.querySelector('[data-p="tm-save"]').innerText); await hold(p, () => p.locator('[data-p="tm-save"]').first().click()); if (away) { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 400); }
      await refused(p, '1111'); const s = await look(p); ok(s.inside && !s.unsent && /Not saved: the team for /.test(s.slip) && !/All sent/.test(await heard(p)), at + 'reads Not saved, by name ' + JSON.stringify(s));
      await p.evaluate(() => { location.hash = '#/team'; }); await run(p, 1200); const b = await p.evaluate(() => { const e = document.querySelector('[data-p="tm-save"]'); return e && [e.innerText, e.disabled, e.getAttribute('aria-busy')]; });
      ok(b && !b[1] && b[2] !== 'true', at + 'the draft is still there and can be saved again ' + JSON.stringify([sig, b]));
    });
    const task = { root: 'cz', prev: '', next: '', text: 'Wipe the zebra', area: 'Pass', section: '', sectionName: '', shared: true, dows: [0, 1, 2, 3, 4, 5, 6], guide: '', from: L.NOW - 14 * 86400000, until: 253402178400000, at: L.NOW - 15 * 86400000, by: 'sam' };
    for (const away of [false, true]) await part('cleaning check' + (away ? ', on another page' : ''), { extra: Object.assign({}, extra, { [key('cleaningTasks', 'cz')]: task, [key('config', 'main')]: Object.assign({}, extra[key('config', 'main')], { staffSee: Object.assign({}, base.staffSee, { cleaning: true }) }) }) }, async (p, at) => {
      const clean = async () => { await p.evaluate(() => { location.hash = '#/cleaning'; }); await run(p, 1200); if (await p.locator('[data-cln="group"][aria-expanded="false"]').count()) await p.locator('[data-cln="group"][aria-expanded="false"]').first().click(); await run(p, 300); };
      await clean(); await hold(p, async () => { await p.locator('[data-cln="tick"]').first().click(); await run(p, 300); const who = p.locator('#cln-worker-sheet [data-id="ann"]'); if (await who.count()) await who.first().click(); });
      if (away) { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 400); }
      await refused(p, '2222'); if (away) await told(p, at, 'Wipe the zebra'); const s = await look(p), t = await p.evaluate(() => document.body.innerText);
      ok(s.inside && !s.unsent && /Not saved: Wipe the zebra\./.test(s.slip) && !/words and days/.test(t) && !/All sent/.test(await heard(p)), at + 'it says Not saved, by name, and not Check its words and days ' + JSON.stringify([await nos(p), s, (t.match(/[^\n]*(not saved|could not)[^\n]*/gi) || [])]));
    });
    const mins = { no: 2, v: 1, status: 'published', date: now0, start: '14:00', loc: 'Kitchen', chair: 'sam', taker: 'sam', att: [{ id: 'ann', st: 'present' }], guests: '', decisions: 'Zebra on Friday', menu: '', safety: '', dates: '', other: '', acts: [], next: '', pubAt: L.NOW - 3600000, removed: false, at: 1, upd: 1, by: 'sam' };
    await part('minutes signed', { extra: Object.assign({}, extra, { [key('minutes', 'mz')]: mins }) }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/minutes'; }); await L.waitFor(p, () => !!document.querySelector('.mn-signbtn'), null, 6000); await hold(p, () => p.locator('.mn-signbtn').first().click());
      await refused(p, '2222'); await told(p, at, 'your signature on the minutes'); await p.evaluate(() => { location.hash = '#/minutes'; }); await run(p, 1500);
      ok(await p.locator('.mn-signbtn:not([disabled])').count() === 1 && await p.locator('.mn-sign.is-done').count() === 0, at + 'they are to sign again (' + await L.txt(p, '.mn-sign') + ')');
    });
    // a job added with batches used up: a new job goes as one save, one that is on the list already as a checked one
    const tickAt = L.NOW - 600000, tub = { sourceDay: now0, sourceId: 'zs', tickAt, name: 'Zebra soup', section: 'Larder', category: 'Soups', storage: 'fridge', made: now0, useBy: now0, bestBefore: '', checkOn: '', recheckOn: '', qualityOn: '', planDay: '', planId: '', wasteDay: '', recheckNext: '', moreBefore: {}, outcome: '', open: true, v: 1, at: tickAt, by: 'ann', lastOp: 'tick' };
    for (const twin of [false, true, 'let go']) await part('used batches, ' + (twin ? 'job on the list' + (twin === true ? '' : ', let go') : 'new job'), { extra: Object.assign({}, extra, { [key('config', 'main')]: Object.assign({}, extra[key('config', 'main')], { kitSecs: [{ id: 'larder', name: 'Larder' }] }), [key('expiryBatches', now0 + '~zs~' + tickAt)]: tub, [key('days', now0, 'items', 'tz')]: prepLine(twin ? 'Zebra soup' : 'Slice onions', twin ? { qty: '' } : {}) }) }, async (p, at) => {
      if (await p.locator('.ks-b[data-v="larder"]').isVisible().catch(() => false)) { await p.locator('.ks-b[data-v="larder"]').click(); await run(p, 400); }
      const tab = p.locator('[data-p="tab"][data-v="Larder"]'); if (await tab.count() && await tab.first().getAttribute('aria-pressed') !== 'true') { await tab.first().click(); await run(p, 400); }
      if (await p.locator('[data-p="write"]:visible').count()) await p.locator('[data-p="write"]:visible').first().click(); await p.fill('#p-text', 'Zebra soup'); if (twin && await p.locator('#p-qty').count()) await p.fill('#p-qty', '2 tubs');
      await L.waitFor(p, () => !!document.querySelector('.px-repeat input')); await p.locator('.px-repeat input').first().check(); let n = 1;
      if (twin) { await listen(p); await p.evaluate(() => { __fake.liteCommitDelay = 5000; }); await p.press('#p-text', 'Enter'); await run(p, 800); await lock(p); await p.evaluate(() => { __fake.deny = /expiryBatches/; }); await run(p, 6000); await p.evaluate(() => { __fake.deny = null; __fake.liteCommitDelay = 0; });
        let s = await look(p); ok(s.lock && s.unsent && s.rec === 'ann' && !/ebra/.test(s.slip), at + 'refused behind the lock: it waits for her ' + JSON.stringify(s)); n = await sent(p, 'expiryBatches'); await swap(p, 'anon-new'); await run(p, 1500);
        if (twin === 'let go') { for (let i = 0; i < 2; i++) { await p.locator('[data-p="who-change"]').first().click(); await run(p, 600); } await p.locator('.p-name[data-id="bo"]').click(); await run(p, 300); await pin(p, '3333'); await run(p, 1500); s = await look(p); ok(s.who === 'bo' && s.inside && !s.unsent && !/ebra|Not saved/.test(s.slip), at + 'Not me twice lets it go, and Bo reads nothing ' + JSON.stringify(s)); return; }
        await pin(p, '2222'); await run(p, 1500); }
      else { await hold(p, () => p.press('#p-text', 'Enter')); await refused(p, '2222'); }
      await goPrep(p); if (!twin) await told(p, at, 'Zebra soup'); else { const s = await look(p); ok(s.inside && !s.unsent && /Not saved: Zebra soup\./.test(s.slip), at + 'reads Not saved, by name ' + JSON.stringify(s)); }
      if (!await p.$('#p-text') && await p.locator('[data-p="write"]:visible').count()) await p.locator('[data-p="write"]:visible').first().click(); await run(p, 300);
      ok(await p.evaluate(() => LK_PREP.state.text) === 'Zebra soup', at + 'the words are still in the add box'); ok(await sent(p, 'expiryBatches') === n && !/All sent/.test(await heard(p)), at + 'nothing is resent, and not All sent (' + n + ')');
    });
    // a clean with checks: what was ticked and written stays, and it never says Check its words and days
    const flow = Object.assign({}, require('../js/cleaning-schedule').drafts().find(v => v.plan.template === 'c01'), { sectionName: '', root: 'cf', prev: '', next: '', from: L.NOW - 86400000, until: 253402178400000, at: L.NOW - 2 * 86400000, by: 'sam' });
    await part('clean with checks', { who: 'sam', extra: Object.assign({}, extra, { [key('cleaningTasks', 'cf')]: flow }) }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/cleaning'; }); await run(p, 1200); const panel = p.locator('.cln-plan-row[data-id="cf"] .cln-occurrence');
      if (!await panel.count()) { const g = p.locator('[data-cln="group"][data-group="general"][aria-expanded="false"]'); if (await g.count()) await g.click(); await run(p, 300); await p.locator('.cln-task-detail[data-id="cf"]').click(); await run(p, 300); }
      await panel.locator('[data-cln-check]').first().check(); await panel.locator('[data-cln-note]').fill('Zebra note'); await hold(p, () => panel.locator('[data-cln="flow-save"]').click());
      await refused(p, '1111'); const t = await p.evaluate(() => document.body.innerText), s = await look(p);
      ok(s.inside && !s.unsent && /Not saved: /.test(s.slip) && !/words and days/.test(t) && !/All sent/.test(await heard(p)), at + 'it says Not saved ' + JSON.stringify([await nos(p), s, t.match(/[^\n]*(not saved|could not)[^\n]*/gi)]));
      if (!await panel.count()) { const g = p.locator('[data-cln="group"][data-group="general"][aria-expanded="false"]'); if (await g.count()) await g.click(); await run(p, 300); if (!await panel.count()) await p.locator('.cln-task-detail[data-id="cf"]').click(); await run(p, 300); }
      ok(await panel.locator('[data-cln-note]').inputValue() === 'Zebra note' && await panel.locator('[data-cln-check]').first().isChecked(), at + 'the note and the check are still there');
    });
    // today's wastage review is a checked save: refused behind the lock it waits for its chef too, with its words
    await part('wastage review', { who: 'sam' }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/waste'; }); await L.waitFor(p, () => !!document.querySelector('[data-p="w-rv"]'), null, 6000); await L.wReview(p); await p.fill('.w-sheet #w-ra', 'Zebra trays'); await p.fill('.w-sheet #w-rc', 'Fewer zebras'); await listen(p);
      await p.evaluate(() => { __fake.liteCommitDelay = 5000; }); await p.click('.w-sheet [data-p="wreview"][data-v="page"]'); await run(p, 800); await lock(p); await p.evaluate(() => { __fake.deny = /\/waste\//; }); await run(p, 6000); await p.evaluate(() => { __fake.deny = null; __fake.liteCommitDelay = 0; });
      let s = await look(p); ok(s.lock && s.unsent && !/ebra/.test(s.slip), at + 'it waits for Sam ' + JSON.stringify(s)); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '1111'); await run(p, 1500); s = await look(p);
      ok(s.inside && !s.unsent && /Not saved: the wastage\./.test(s.slip) && !/All sent/.test(await heard(p)), at + 'Sam reads it ' + JSON.stringify([await nos(p), s]));
      await L.wReview(p); ok(await p.inputValue('.w-sheet #w-ra') === 'Zebra trays' && await p.inputValue('.w-sheet #w-rc') === 'Fewer zebras' && await p.locator('.w-sheet [data-p="wreview"][data-v="page"]').isEnabled(), at + 'the words are there, and Save works again');
    });
    // a delivery keeps its details for its own person, and can be saved again
    for (const away of [false, true]) await part('a delivery' + (away ? ', on another page' : ''), {}, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/deliveries'; }); await L.waitFor(p, () => !!document.querySelector('#dl-supplier'), null, 6000); await p.fill('#dl-supplier', 'Zebra Foods'); await p.fill('#dl-chilled', '3');
      await listen(p);
      // the save reads the record first, so the server holds only the write
      await p.evaluate(() => { const fs = LK_PREP.book().fs(), make = fs.writeBatch; fs.writeBatch = function () { const b = make.apply(fs, arguments), go = b.commit; b.commit = function () { __fake.mode = 'hold'; fs.writeBatch = make; return go.apply(b, arguments); }; return b; }; });
      await p.locator('[data-dl="save"]').click(); await L.waitFor(p, () => LK_PREP.unsent() && __fake.mode === 'hold', null, 4000); if (away) { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 400); }
      await refused(p, '2222'); const s = await look(p); if (away) await told(p, at, 'the delivery'); else ok(s.inside && !s.unsent && /Not saved: the delivery\./.test(s.slip) && !/All sent/.test(await heard(p)), at + 'it says so ' + JSON.stringify([await nos(p), s]));
      await p.evaluate(() => { location.hash = '#/deliveries'; }); await run(p, 1200); const f = await p.evaluate(() => { const g = i => (document.getElementById(i) || {}).value, b = document.querySelector('[data-dl="save"]'); return [g('dl-supplier'), g('dl-chilled'), b && b.disabled]; });
      ok(f[0] === 'Zebra Foods' && f[1] === '3' && f[2] === false, at + 'the details are there and Save works again ' + JSON.stringify(f));
    });
    // a supplier save is a checked save of its own (supplierApi().transact), refused behind the lock
    const F = require('./supplier-fixtures');
    await part('a supplier change', { who: 'bo', width: 1280, extra: F.fixture() }, async (p, at) => {
      await p.evaluate(() => { location.hash = '#/suppliers/northside/manage'; }); await L.waitFor(p, () => !!document.querySelector('[data-su="edit"][data-i="t-stock"]'), null, 10000);
      await L.choose(p, '[data-su="edit"][data-i="t-stock"]'); await p.fill('[data-sf="par"]', '12'); await listen(p); await p.evaluate(() => { __fake.liteCommitDelay = 5000; }); await L.choose(p, '[data-su="save-item"]'); await run(p, 800);
      await lock(p); await p.evaluate(() => { __fake.deny = /suppliers/; }); await run(p, 6000); await p.evaluate(() => { __fake.deny = null; __fake.liteCommitDelay = 0; });
      let s = await look(p); ok(s.lock && s.unsent && !/Not saved/.test(s.slip), at + 'it waits for Bo ' + JSON.stringify(s)); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '3333'); await run(p, 1500); s = await look(p);
      ok(s.inside && !s.unsent && /Not saved: the supplier change\./.test(s.slip) && !/All sent/.test(await heard(p)), at + 'Bo reads it ' + JSON.stringify(s));
      await p.evaluate(() => { location.hash = '#/suppliers/northside/manage'; }); await run(p, 1500); ok(await p.locator('[data-sf="par"]').inputValue().catch(() => '') === '12', at + 'what was typed is still there');
    });
    // the smart prep switch: it does not say Saving for ever
    await part('smart prep switch', { who: 'head', admin: true, deviceMode: 'personal', clock: cutoff - 60000, width: 1280 }, async (p, at) => {
      await L.waitFor(p, () => LK_PREP.state.level === 'owner' && !LK_PREP.unsent(), null, 8000);
      const room = async () => { await p.evaluate(() => { location.hash = '#/admin'; }); await L.settle(p, 500); await L.adminTab(p, 'prep-standards'); await L.waitFor(p, () => !!document.querySelector('#ps-rollout'), null, 8000); };
      await room(); await p.evaluate(() => { __fake.mode = 'hold'; }); await p.locator('#ps-rollout').check(); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      await run(p, 90000); await answer(p); await swap(p, 'anon-new'); await run(p, 1500); await pin(p, '4444'); await run(p, 3000); await room();
      const t = await p.locator('#ps-rollout-status').innerText(); ok(!/Saving/.test(t) && !(await p.locator('#ps-rollout').isDisabled()), at + 'it says how it went (' + t + ')');
    });
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
