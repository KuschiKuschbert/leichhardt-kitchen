// The device's own sign-in goes and comes back (23 Dec 2026, docs/device-sessions.md). The rules refuse the staff roster
// and the PIN check to a device with no sign-in. That is not a wrong kitchen PIN: the PIN stays, the person's card stays,
// and the book connects again by itself once the device is signed in. Only the person's own PIN opens the kitchen. A
// kitchen PIN that really is wrong is still refused and cleared, a sign-in that keeps changing never goes round and round,
// and a signal that comes and goes costs no reads.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const MIN = 60000, PINS = { sam: '1111', ann: '2222', bo: '3333' };
const look = p => p.evaluate(() => {
  const s = LK_PREP.state, seen = q => !!(document.querySelector(q) || { getClientRects: () => [] }).getClientRects().length;
  return { uid: s.uid, who: s.who, cfg: s.configState, step: s.pinStep, inside: LK_PREP.privateAccess(), locked: !!s.privacyLocked, pin: !!s.pin && localStorage.getItem('lk.prep.pin') === s.pin,
    gate: seen('#p-pin'), pinBox: seen('#pf1'), notMe: seen('[data-p="who-change"]'), retry: seen('[data-p="retry"]'), text: (document.querySelector('#rtitle') || {}).textContent || '' };
});
// the sign-in ends. away: the new one fails too (no signal to the sign-in service), until back()
const lose = async (p, away) => {
  await p.evaluate(async no => { window.__fakeNoAnon = no; const fb = await LK_PREP.book().ready(); await fb.au.signOut(fb.auth); }, !!away);
  await p.clock.runFor(1000); await L.settle(p, 300);
};
// another sign-in on this device (a second tab of the same browser)
const swap = (p, uid) => p.evaluate(async uid => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid, isAnonymous: true }); }, uid);
const back = async (p, online) => {
  await p.evaluate(on => { window.__fakeNoAnon = false; if (on) window.dispatchEvent(new Event('online')); }, online !== false);
  if (online !== false) { await p.clock.runFor(2500); await L.settle(p, 400); }
};
const enter = async (p, who) => {
  const n = p.locator('.p-name[data-id="' + who + '"]');
  if (!(await p.$('#pf1')) && await n.count()) { await n.first().click(); await L.settle(p, 300); }
  if (!(await p.$('#pf1'))) return;   // no way in: the check after it says so
  await p.fill('#pf1', PINS[who]); await L.waitFor(p, () => LK_PREP.privateAccess(), null, 8000).catch(() => {}); await L.settle(p, 500);
};
// what the PIN screens read: every roster and PIN check, with the rules' own lookups for them
const mark = p => p.evaluate(() => { window.__m = { b: __fake.bill.length, r: __fake.ruleBill.length, x: __fake.refused.length }; });
const reads = p => p.evaluate(() => {
  const m = window.__m, own = x => /\/(login\/roster|pinset\/[^/]+)$/.test(x.path), sum = l => l.reduce((n, x) => n + x.n, 0), b = __fake.bill.slice(m.b);
  return { all: sum(b), own: sum(b.filter(own)), rules: sum(__fake.ruleBill.slice(m.r).filter(own)), refused: __fake.refused.slice(m.x).filter(own).length };
});
const says = p => p.evaluate(() => [...document.querySelectorAll('.p-toast, .p-toasts, #lk-live')].map(e => e.textContent).join(' '));

(async () => {
  const b = await L.start();
  try {
    // working on Prep, the sign-in goes and cannot be renewed yet
    let p = await L.open(b, '#/prep', { who: 'ann', wait: 1500 });
    ok((await look(p)).inside && !!await p.$('#nbr-i1'), 'before: Ann is on her prep list');
    const was = (await look(p)).uid;
    await mark(p); await lose(p, true);
    let s = await look(p);
    ok(!s.inside && s.locked && !await p.$('#nbr-i1'), 'sign-in gone: the kitchen pages close at once');
    ok(s.pin && !s.gate, 'sign-in gone: the kitchen PIN is kept, nobody is asked for it ' + JSON.stringify(s));
    ok(/Ann/.test(s.text) && s.notMe, 'sign-in gone: Ann\'s own card stays, with Not me (' + s.text + ')');
    ok(!(await reads(p)).own, 'sign-in gone: nothing is read while it is away');
    await back(p); s = await look(p);
    ok(s.uid && s.uid !== was && s.cfg === 'ok' && s.pinBox && !s.inside, 'signal back: the device signs in again and Ann\'s PIN is asked, nothing opens by itself ' + JSON.stringify(s));
    let n = await reads(p);
    ok(n.own === 2 && n.own + n.rules <= 4, 'signal back: one roster and one PIN check, 4 with the rules\' lookups at most ' + JSON.stringify(n));
    await enter(p, 'ann');
    await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 600);
    ok((await look(p)).inside && !!await p.$('#nbr-i1'), 'after her PIN Ann is back on the prep list');
    ok(!p.errors.length, 'working: no page errors ' + p.errors.join(' | ')); await p.context().close();

    // renewed at once, or swapped for another one by a second tab: the same, with nobody waiting
    for (const how of ['renewed at once', 'swapped by another tab']) {
      p = await L.open(b, '#/prep', { who: 'ann', wait: 1500 });
      if (how === 'renewed at once') await lose(p);
      else { await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-other-tab', isAnonymous: true }); }); await p.clock.runFor(1000); await L.settle(p, 300); }
      s = await look(p);
      ok(s.locked && !s.inside && s.pin && s.cfg === 'ok' && s.pinBox, how + ': locked, the kitchen PIN kept, Ann\'s PIN asked ' + JSON.stringify(s));
      await enter(p, 'ann'); ok((await look(p)).inside, how + ': in with her PIN'); await p.context().close();
    }

    // no online event (wifi with no internet sends none): it tries again by itself after 5 minutes
    p = await L.open(b, '#/prep', { who: 'ann', wait: 1500 });
    await lose(p, true); await back(p, false);
    ok(!(await look(p)).uid, 'no online event: still away at first');
    await p.clock.runFor(5 * MIN + 2000); await L.settle(p, 400); s = await look(p);
    ok(s.uid && s.pin && s.pinBox && s.cfg === 'ok', 'no online event: signed in again within 5 minutes, Ann\'s PIN is asked ' + JSON.stringify(s));
    await p.context().close();

    // a shared screen already locked on Ann, then the sign-in goes
    p = await L.open(b, '#/prep', { who: 'ann', wait: 1500, deviceMode: 'shared' });
    await p.evaluate(() => LK_PREP.nightLock()); await L.settle(p, 600);
    await lose(p, true); s = await look(p);
    ok(s.pin && !s.gate && s.locked, 'locked shared screen: the kitchen PIN is kept ' + JSON.stringify(s));
    ok(s.notMe || !!await p.$('.p-name'), 'locked shared screen: the next person still has a way in');
    await back(p);
    if (await p.$('[data-p="who-change"]')) { await p.click('[data-p="who-change"]'); await L.settle(p, 600); }
    await enter(p, 'bo'); s = await look(p);
    ok(s.inside && s.who === 'bo', 'locked shared screen: Bo gets in with his own PIN ' + JSON.stringify(s));
    ok(!p.errors.length, 'locked: no page errors ' + p.errors.join(' | ')); await p.context().close();

    // nobody picked yet: the card says it could not connect, and the names come back by themselves
    p = await L.open(b, '#/prep', { who: '', wait: 1500, deviceMode: 'shared' });
    ok(!!await p.$('.p-name'), 'nobody signed in: the names show');
    await lose(p, true); s = await look(p);
    ok(s.pin && !s.gate && s.retry, 'nobody signed in, sign-in gone: Could not connect with Try again, the kitchen PIN kept ' + JSON.stringify(s));
    await back(p);
    ok(!!await p.$('.p-name') && (await look(p)).cfg === 'ok', 'nobody signed in: the names are back by themselves');
    await p.context().close();

    // the new sign-in is slow: Ann's card is up the whole time
    p = await L.open(b, '#/prep', { who: 'ann', wait: 1500 });
    await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.au.signInAnonymously;
      fb.au = Object.assign({}, fb.au, { signInAnonymously: a => new Promise(y => { window.__signIn = () => y(real(a)); }) }); });
    await lose(p); await p.clock.runFor(9000); await L.settle(p, 300); s = await look(p);
    ok(s.pin && !s.gate && /Ann/.test(s.text) && s.notMe && s.locked, 'slow sign-in: Ann\'s card and Not me, no kitchen PIN asked ' + JSON.stringify(s));
    await p.evaluate(() => window.__signIn()); await p.clock.runFor(1000); await L.settle(p, 400);
    await enter(p, 'ann'); ok((await look(p)).inside, 'slow sign-in: her PIN opens the kitchen once it is in');
    await p.context().close();

    // a kitchen PIN that is wrong, typed right after the sign-in came back
    p = await L.open(b, '#/prep', { noPin: true, who: '', wait: 1500 });
    await p.evaluate(async () => { await LK_PREP.book().ready(); __fake.denyListen = /^kitchens\/9999\/login\/roster$/; });
    await lose(p, true); await back(p);
    ok((await look(p)).uid && await p.$('#p-pin'), 'wrong kitchen PIN: signed in again, on the kitchen PIN page');
    await mark(p); await p.fill('#p-pin', '9999'); await L.settle(p, 300);
    if (await p.evaluate(() => LK_PREP.state.pinInput === '9999')) await p.click('[data-p="pin-go"]');
    await L.settle(p, 600); s = await look(p);
    ok(s.gate && await p.evaluate(() => !LK_PREP.state.pin && !localStorage.getItem('lk.prep.pin')) && /That PIN is not right\./.test(await txt(p, '.p-err') || ''), 'wrong kitchen PIN: refused, said so and cleared (' + await txt(p, '.p-err') + ')');
    await p.clock.runFor(11 * MIN); await L.settle(p, 300);
    ok((await reads(p)).refused === 1, 'wrong kitchen PIN: asked once, not again in the next 10 minutes ' + JSON.stringify(await reads(p)));
    await p.context().close();

    // the sign-in changes at every roster read
    p = await L.open(b, '#/prep', { who: 'ann', wait: 1500 });
    await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); window.__asks = 0;
      __fake.denyListen = { test: k => { if (!/\/login\/roster$/.test(k)) return false; window.__asks++; Promise.resolve().then(() => fb.au.signOut(fb.auth)); return true; } }; });
    await lose(p); await p.clock.runFor(10000); await L.settle(p, 400);
    const first = await p.evaluate(() => window.__asks); s = await look(p);
    ok(first >= 1 && first <= 2, 'sign-in keeps changing: asked at most twice, then it stops (' + first + ')');
    ok(s.pin && !s.gate && /Ann/.test(s.text) && s.notMe, 'sign-in keeps changing: the kitchen PIN and Ann\'s card are kept ' + JSON.stringify(s));
    await p.clock.runFor(4 * MIN); await L.settle(p, 300);
    ok(await p.evaluate(() => window.__asks) === first, 'sign-in keeps changing: nothing more for 4 minutes');
    await p.clock.runFor(56 * MIN); await L.settle(p, 300);
    const hour = await p.evaluate(() => window.__asks);
    ok(hour > first && hour <= first + 12, 'sign-in keeps changing: at most once in 5 minutes after that (' + hour + ' in an hour)');
    await p.evaluate(() => { __fake.denyListen = null; }); await p.clock.runFor(6 * MIN); await L.settle(p, 400);
    await enter(p, 'ann'); ok((await look(p)).inside, 'sign-in steady again: Ann gets in with her PIN');
    ok(!p.errors.length, 'changing: no page errors ' + p.errors.join(' | ')); await p.context().close();

    // ten changes in a row, the PIN check lost each time: the roster and the PIN check together, once more each and no more
    p = await L.open(b, '#/prep', { who: '', wait: 1500, deviceMode: 'shared' });
    await p.evaluate(() => { __fake.failReads = /\/pinset\//; window.__b = __fake.bill.length; });
    await p.click('.p-name[data-id="ann"]'); await p.clock.runFor(300); await L.settle(p, 300);
    const asks = () => p.evaluate(() => ({ pin: __fake.reads.filter(k => /\/pinset\/ann$/.test(k)).length, roster: __fake.bill.slice(window.__b).filter(x => /\/login\/roster$/.test(x.path)).length }));
    ok((await asks()).pin === 1, 'ten changes: Ann taps her name, one PIN check');
    for (let i = 0; i < 10; i++) { await swap(p, 'anon-ten-' + i); await p.clock.runFor(200); }
    await L.settle(p, 300); n = await asks();
    ok(n.pin === 2 && n.roster <= 1, 'ten changes: one more PIN check and one roster at most ' + JSON.stringify(n));
    await p.clock.runFor(4 * MIN); await L.settle(p, 300);
    ok((await asks()).pin === 2, 'ten changes: nothing more for 4 minutes ' + JSON.stringify(await asks()));
    await p.click('.p-card [data-p="who"][data-id="ann"]');
    await L.settle(p, 300);
    ok((await asks()).pin === 3, 'ten changes: Try again by hand goes at once ' + JSON.stringify(await asks()));
    await p.evaluate(() => { __fake.failReads = null; }); await p.clock.runFor(1.5 * MIN); await L.settle(p, 400); s = await look(p);
    ok(s.step === 'enter' && s.pinBox, 'ten changes: the next turn asks by itself and Ann\'s PIN box is up ' + JSON.stringify(s));
    await enter(p, 'ann'); ok((await look(p)).inside, 'ten changes: she gets in'); await p.context().close();

    // an hour of changes, one a minute, the roster refused and the PIN check lost each time: what it costs
    p = await L.open(b, '#/prep', { who: '', wait: 1500, deviceMode: 'shared' });
    await p.click('.p-name[data-id="ann"]'); await L.settle(p, 300); await mark(p);
    await p.evaluate(() => { const real = window.__m; real.p = __fake.reads.length;
      __fake.denyListen = { test: k => { if (!window.__no || !/\/login\/roster$/.test(k)) return false; window.__no = false; return true; } }; });
    for (let i = 0; i < 60; i++) {
      await p.evaluate(() => { window.__no = LK_PREP.state.configState === 'ok'; LK_PREP.state.pinStep = 'error'; }); await swap(p, 'anon-hour-' + i); await p.clock.runFor(MIN);
    }
    await L.settle(p, 300); n = await reads(p);
    const checks = await p.evaluate(() => __fake.reads.slice(window.__m.p).filter(k => /\/pinset\//.test(k)).length);
    ok(checks >= 10 && checks <= 13 && n.own - checks >= 10 && n.own - checks <= 13, 'an hour of changes: the roster and the PIN check 13 times each at most (' + (n.own - checks) + ', ' + checks + ')');
    ok(n.own + n.rules <= 52, 'an hour of changes: 52 reads at most with the rules\' lookups ' + JSON.stringify(n)); await p.context().close();

    // the same hour with the signal back once a minute, the roster kept or refused at each change: one PIN check at
    // each of those 60. The turns never come on top: only the one straight after the first change does
    for (const how of ['the roster kept', 'the roster refused']) {
      const at = 'an hour of changes with the signal back every minute, ' + how + ': ';
      p = await L.open(b, '#/prep', { who: '', wait: 1500, deviceMode: 'shared' });
      await p.evaluate(() => { __fake.failReads = /\/pinset\//; }); await p.click('.p-name[data-id="ann"]'); await L.settle(p, 300); await mark(p);
      await p.evaluate(() => { window.__m.p = __fake.reads.length;
        __fake.denyListen = { test: k => { if (!window.__no || !/\/login\/roster$/.test(k)) return false; window.__no = false; return true; } }; });
      const pinAsks = () => p.evaluate(() => __fake.reads.slice(window.__m.p).filter(k => /\/pinset\//.test(k)).length);
      let most = 0;
      for (let i = 0; i < 60; i++) {
        await p.evaluate(no => { window.__no = no && LK_PREP.state.configState === 'ok'; }, how === 'the roster refused'); await swap(p, 'anon-signal-' + i); await p.clock.runFor(MIN / 2);
        const n0 = [await pinAsks(), (await reads(p)).own]; await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.clock.runFor(MIN / 2);
        most = Math.max(most, await pinAsks() - n0[0], (await reads(p)).own - n0[1]);
      }
      await L.settle(p, 300); n = await reads(p); const signal = await pinAsks();
      ok(signal >= 60 && signal <= 61, at + 'one PIN check for each, the turns not on top (' + signal + ')');
      ok(n.own <= (how === 'the roster refused' ? 13 : 0), at + 'the roster keeps its turns (' + n.own + ')');
      ok(most <= 1, at + 'one PIN check and one roster at most each time (' + most + ')');
      await p.evaluate(() => { __fake.failReads = null; }); await p.clock.runFor(4 * MIN); const early = await pinAsks();
      await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.clock.runFor(2500); await L.settle(p, 300);
      ok(early === signal && await pinAsks() === signal + 1, at + 'then the PIN check goes at once with the signal, no 5 minutes to wait (' + early + ', ' + await pinAsks() + ')'); await p.context().close();
    }

    // two tabs: the other one signs this browser in again while this tab's own request is still out, then that one fails
    for (const who of ['ann', 'bo']) {
      const at = 'two tabs, ' + (who === 'ann' ? 'Ann\'s card' : 'Not me tapped meanwhile') + ': ';
      p = await L.open(b, '#/prep', { who: 'ann', wait: 1500, deviceMode: 'shared' });
      const q = await p.context().newPage(); await q.goto(L.BASE + '#/prep'); await L.waitFor(q, () => window.LK_PREP && LK_PREP.state.configState === 'ok'); await q.evaluate(() => { window.__fakeNoAnon = true; }); await p.bringToFront();
      const old = (await look(p)).uid; await mark(p);
      await p.evaluate(async () => { const fb = await LK_PREP.book().ready();
        fb.au = Object.assign({}, fb.au, { signInAnonymously: () => new Promise((y, no) => { window.__fail = () => no({ code: 'auth/network-request-failed' }); }) }); await fb.au.signOut(fb.auth); });
      await p.clock.runFor(1000); await L.settle(p, 300);
      if (who === 'bo') { await p.click('[data-p="who-change"]'); await p.clock.runFor(500); await L.settle(p, 300); }
      await swap(q, 'anon-second-tab'); await p.clock.runFor(2000); await L.settle(p, 400); s = await look(p);
      ok(s.uid === 'anon-second-tab' && s.uid !== old && await p.evaluate(() => !!window.__fail), at + 'the other tab signed in again, this tab\'s request is still out ' + JSON.stringify(s));
      await p.evaluate(() => window.__fail()); await p.clock.runFor(3000); await L.settle(p, 400); s = await look(p);
      ok(s.pin && s.cfg === 'ok' && (who === 'ann' ? s.pinBox && s.who === 'ann' : !!await p.$('.p-name')), at + (who === 'ann' ? 'her PIN box is up' : 'the names show') + ', nobody taps Try again ' + JSON.stringify(s));
      n = await reads(p); ok(n.own <= 2, at + 'one roster and one PIN check at most ' + JSON.stringify(n));
      await enter(p, who); ok((await look(p)).inside && (await look(p)).who === who, at + 'in with their own PIN');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }

    // the sign-in changes twice while her PIN is checked, then it is steady
    const twice = async () => { await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.fs.getDoc; window.__asks = 0;
      fb.fs.getDoc = r => r.path[2] !== 'pinset' || ++window.__asks > 2 ? real(r) : new Promise((y, no) => setTimeout(() => { fb.au.updateCurrentUser(fb.auth, { uid: 'anon-twice-' + window.__asks, isAnonymous: true }); no({ code: 'permission-denied' }); }, 100)); });
      await p.click('.p-name[data-id="ann"]'); await p.clock.runFor(1500); await L.settle(p, 300); };
    for (const how of ['', ', the phone\'s clock goes back an hour']) {
      p = await L.open(b, '#/prep', { who: '', wait: 1500, deviceMode: 'shared' }); await twice(); s = await look(p);
      ok(s.step === 'error' && await p.evaluate(() => window.__asks) === 2, 'two changes in the PIN check' + how + ': it could not check, after two tries ' + JSON.stringify(s));
      if (how) await p.clock.setSystemTime(await p.evaluate(() => Date.now()) - 60 * MIN);
      await p.clock.runFor(5 * MIN + 2000); await L.settle(p, 400); s = await look(p);
      ok(s.who === 'ann' && s.step === 'enter' && s.pinBox && await p.evaluate(() => window.__asks) === 3, 'two changes in the PIN check' + how + ': asked again by itself within 5 minutes ' + JSON.stringify(s));
      await p.context().close();
    }
    // the same with the roster: the clock goes back while it waits
    p = await L.open(b, '#/prep', { who: 'ann', wait: 1500 });
    await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); window.__asks = 0;
      __fake.denyListen = { test: k => { if (!/\/login\/roster$/.test(k) || ++window.__asks > 2) return false; const n = window.__asks; Promise.resolve().then(() => fb.au.updateCurrentUser(fb.auth, { uid: 'anon-back-' + n, isAnonymous: true })); return true; } }; });
    await swap(p, 'anon-back'); await p.clock.runFor(3000); await L.settle(p, 300); s = await look(p);
    ok(s.pin && s.cfg !== 'ok', 'clock back an hour: the roster waits for its next turn ' + JSON.stringify(s));
    await p.clock.setSystemTime(await p.evaluate(() => Date.now()) - 60 * MIN);
    await p.clock.runFor(5 * MIN + 2000); await L.settle(p, 400); s = await look(p);
    ok(s.cfg === 'ok' && s.pinBox, 'clock back an hour: it still connects within 5 minutes ' + JSON.stringify(s)); await p.context().close();

    // a turn still waiting asks for whoever is on the screen then, never for the person before
    for (const how of ['next person', 'locked', 'kitchen PIN taken off']) {
      p = await L.open(b, '#/prep', { who: '', wait: 1500, deviceMode: 'shared' }); await twice();
      const pins = () => p.evaluate(() => __fake.reads.filter(k => /\/pinset\/ann$/.test(k)).length + window.__asks), roster = () => p.evaluate(() => __fake.bill.filter(x => /\/login\/roster$/.test(x.path)).length);
      if (how === 'kitchen PIN taken off') await p.evaluate(() => { const s = LK_PREP.state; s.pin = ''; s.config = null; s.configState = 'idle'; });
      else {
        await p.click('[data-p="who-change"]'); await L.settle(p, 400);
        await enter(p, 'bo'); ok((await look(p)).who === 'bo' && (await look(p)).inside, 'waiting turn, ' + how + ': Bo is in');
        if (how === 'locked') { await p.evaluate(() => LK_PREP.nightLock()); await L.settle(p, 400); }
      }
      const was2 = [await pins(), await roster()]; await p.clock.runFor(6 * MIN); await L.settle(p, 300);
      ok(await pins() === was2[0] && (how !== 'kitchen PIN taken off' || await roster() === was2[1]), 'waiting turn, ' + how + ': Ann is never asked for again (' + was2 + ', ' + await pins() + ', ' + await roster() + ')');
      if (how !== 'kitchen PIN taken off') ok((await look(p)).who !== 'ann', 'waiting turn, ' + how + ': her name does not come back');
      ok(!p.errors.length, 'waiting turn, ' + how + ': no page errors ' + p.errors.join(' | ')); await p.context().close();
    }

    // Ann is taken off the staff list while her turn waits
    p = await L.open(b, '#/prep', { who: '', wait: 1500, deviceMode: 'shared' }); await twice();
    await p.evaluate(() => { for (const k of ['config/main', 'login/roster']) { const x = 'kitchens/' + LK_PREP.state.pin + '/' + k, c = __fake.dump()[x];
      __fake.write(x, Object.assign({}, c, { people: c.people.filter(y => y.id !== 'ann'), staffIds: c.staffIds.filter(y => y !== 'ann') })); } });
    await p.clock.runFor(700); await L.settle(p, 300); const gone = await p.evaluate(() => window.__asks);
    await p.clock.runFor(6 * MIN); await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.clock.runFor(2500); await L.settle(p, 300);
    ok(gone === 2 && await p.evaluate(() => window.__asks) === gone && !!await p.$('.p-name[data-id="bo"]') && !await p.$('.p-name[data-id="ann"]'), 'waiting turn, taken off the staff list: Ann is never asked for again (' + gone + ', ' + await p.evaluate(() => window.__asks) + ')');
    await p.context().close();

    // the sign-in goes and the same one comes back before the late refusal is in
    p = await L.open(b, '#/prep', { who: '', wait: 1500, deviceMode: 'shared' });
    await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), was = fb.auth.currentUser; window.__fakeNoAnon = true; await fb.au.signOut(fb.auth); await fb.au.updateCurrentUser(fb.auth, was); });
    await p.clock.runFor(1500); await L.settle(p, 400); s = await look(p);
    ok(s.pin && !s.gate && s.cfg === 'ok' && !!await p.$('.p-name'), 'same sign-in back at once: the kitchen PIN stays and the names show ' + JSON.stringify(s)); await p.context().close();
    p = await L.open(b, '#/prep', { who: '', wait: 1500, deviceMode: 'shared' });
    await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.fs.getDoc, was = fb.auth.currentUser; let first = true;
      fb.fs.getDoc = r => r.path[2] !== 'pinset' || !first ? real(r) : (first = false, new Promise((y, no) => setTimeout(async () => { await fb.au.signOut(fb.auth); await fb.au.updateCurrentUser(fb.auth, was); no({ code: 'permission-denied' }); }, 100))); });
    await p.click('.p-name[data-id="ann"]'); await p.clock.runFor(1500); await L.settle(p, 400); s = await look(p);
    ok(s.step === 'enter' && s.pinBox, 'same sign-in back during the PIN check: asked again, Ann\'s PIN box is up ' + JSON.stringify(s)); await p.context().close();

    // the very first sign-in fails: it goes again by itself, with the signal or within 5 minutes, one start at a time
    for (const how of ['online', 'no online event']) {
      p = await L.open(b, '#/prep', { noAnon: true, who: '', wait: 1600, deviceMode: 'shared' }); s = await look(p);
      ok(!s.uid && s.pin && s.retry, 'first sign-in fails, ' + how + ': Could not connect with Try again ' + JSON.stringify(s));
      if (how === 'online') { await p.evaluate(() => { window.__fakeNoAnon = false; for (let i = 0; i < 3; i++) window.dispatchEvent(new Event('online')); }); await p.clock.runFor(2500); }
      else {
        await p.clock.runFor(5 * MIN + 1000); await L.settle(p, 300); ok(!(await look(p)).uid && (await look(p)).pin, 'first sign-in fails twice, ' + how + ': the kitchen PIN is kept');
        await p.evaluate(() => { window.__fakeNoAnon = false; }); await p.clock.runFor(5 * MIN + 1000);
      }
      await L.settle(p, 500); s = await look(p);
      const once = await p.evaluate(() => __fake.bill.filter(x => /\/login\/roster$/.test(x.path)).length);
      ok(s.uid && s.cfg === 'ok' && !!await p.$('.p-name') && once === 1, 'first sign-in, ' + how + ': the names show by themselves, one roster read (' + once + ') ' + JSON.stringify(s));
      await enter(p, 'ann'); ok((await look(p)).inside, 'first sign-in, ' + how + ': Ann gets in with her PIN');
      ok(!p.errors.length, 'first sign-in, ' + how + ': no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // nobody has typed a kitchen PIN: nothing starts by itself
    p = await L.open(b, '#/prep', { noPin: true, noAnon: true, who: '', wait: 1600 });
    await p.evaluate(() => { LK_PREP.book().ready().catch(() => {}); }); await L.settle(p, 400);
    await p.evaluate(() => { window.__fakeNoAnon = false; window.dispatchEvent(new Event('online')); }); await p.clock.runFor(11 * MIN); await L.settle(p, 400); s = await look(p);
    ok(!s.uid && s.gate, 'first sign-in, no kitchen PIN typed: it does not start by itself ' + JSON.stringify(s)); await p.context().close();
    // a wrong kitchen PIN on a sign-in that never moved
    p = await L.open(b, '#/prep', { noPin: true, who: '', wait: 1500 });
    await p.evaluate(async () => { await LK_PREP.book().ready(); __fake.denyListen = /^kitchens\/9999\/login\/roster$/; });
    await p.fill('#p-pin', '9999'); await L.settle(p, 300);
    if (await p.evaluate(() => LK_PREP.state.pinInput === '9999')) await p.click('[data-p="pin-go"]');
    await L.settle(p, 600); s = await look(p); n = await p.evaluate(() => __fake.refused.filter(x => /\/9999\/login\/roster$/.test(x.path)).length);
    ok(s.gate && await p.evaluate(() => !LK_PREP.state.pin && !localStorage.getItem('lk.prep.pin')) && n === 1, 'wrong kitchen PIN, steady sign-in: refused and cleared at once, asked once (' + n + ') ' + JSON.stringify(s)); await p.context().close();

    // the signal comes and goes, the sign-in stays
    p = await L.open(b, '#/prep', { who: 'ann', wait: 1500 });
    await p.clock.runFor(5000); await L.settle(p, 400); await mark(p);
    const uid = (await look(p)).uid;
    for (let i = 0; i < 10; i++) { await p.evaluate(() => window.dispatchEvent(new Event('offline'))); await p.clock.runFor(8000); await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.clock.runFor(4000); }
    await L.settle(p, 400); n = await reads(p); s = await look(p);
    ok(!n.own && !n.refused && s.uid === uid && s.inside, 'signal drops ten times: no roster or PIN check is read, and Ann stays in ' + JSON.stringify(n));
    await p.context().close();

    // what Ann typed, and the slip about her line that was not saved, wait for her PIN and nobody else's
    for (const next of ['ann', 'bo']) for (const page of ['#/prep', '#/recipes']) {
      const at = (next === 'ann' ? 'same person' : 'next person') + ', ' + page + ': ';
      p = await L.open(b, '#/prep', { who: 'ann', wait: 1500, deviceMode: 'shared' });
      // refused on Prep itself, or while the cook is on another page (the slip is then drawn outside the prep pages)
      const away = page !== '#/prep';
      await L.pLog(p); await p.evaluate(hold => { if (hold) __fake.mode = 'hold'; else __fake.deny = /\/items\//; }, away);
      await p.fill('#p-text', 'Pick mint'); await p.press('#p-text', 'Enter');
      if (away) {
        await L.waitFor(p, () => LK_PREP.unsent());
        await p.evaluate(h => { document.querySelector('.p-sheet .sheet-x[data-p="p-log-close"]').click(); location.hash = h; }, page); await L.settle(p, 400);
        await p.evaluate(() => { const all = __fake.dump(); __fake.mode = 'ok';
          Object.keys(all).filter(k => /\/items\//.test(k) && all[k].text === 'Pick mint').forEach(k => __fake.write(k, null)); __fake.failHeld('permission-denied'); });
      }
      await L.waitFor(p, () => /Not saved: Pick mint/.test((document.querySelector('.p-toast-bad') || {}).textContent || ''), null, 6000).catch(() => {});
      ok(/Not saved: Pick mint/.test(await says(p)), at + 'the slip names the line');
      await p.evaluate(() => { __fake.deny = null; });
      await lose(p, true);
      ok((await look(p)).locked && !/Pick mint/.test(await says(p)), at + 'locked, the slip is away (' + await says(p) + ')');
      await back(p);
      await p.evaluate(() => { if (!/^#\/prep/.test(location.hash)) location.hash = '#/prep'; }); await L.settle(p, 500);
      if (next === 'bo') for (let i = 0; i < 2 && await p.$('[data-p="who-change"]'); i++) { await p.click('[data-p="who-change"]'); await L.settle(p, 500); }
      await enter(p, next); await p.clock.runFor(1500); await L.settle(p, 400);
      ok((await look(p)).inside && (await look(p)).who === next, at + 'in with their own PIN');
      const slip = /Not saved: Pick mint/.test(await says(p)), text = await p.evaluate(() => LK_PREP.state.text || '');
      if (next === 'ann') { ok(slip, at + 'the slip is back (' + await says(p) + ')'); ok(text === 'Pick mint', at + 'the words are still in the add box'); }
      else ok(!slip && !/mint/.test(text) && !/Pick mint/.test(await p.evaluate(() => document.body.innerText)), at + 'neither the slip nor the words');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // refused together with the check of her PIN: the slip asks for the PIN first and names the line after it
    for (const next of ['ann', 'bo']) {
      const at = 'refused with the PIN check, then ' + (next === 'ann' ? 'the same person' : 'the next person') + ': ';
      p = await L.open(b, '#/prep', { who: 'ann', wait: 1500, deviceMode: 'shared' });
      await L.pLog(p); await p.evaluate(() => { __fake.deny = /\/(items|activity)\//; });
      await p.fill('#p-text', 'Pick mint'); await p.press('#p-text', 'Enter');
      await L.waitFor(p, () => /sign in again with your PIN/.test((document.querySelector('.p-toast-bad') || {}).textContent || ''), null, 6000).catch(() => {});
      ok(/sign in again with your PIN/.test(await says(p)), at + 'the slip asks for the PIN (' + await says(p) + ')');
      await p.clock.runFor(1500); await L.settle(p, 600);   // the refusal also locks the screen, a moment later
      ok(/sign in again with your PIN/.test(await says(p)), at + 'and it is still there once the screen has locked (' + await says(p) + ')');
      await lose(p, true); await p.evaluate(() => { __fake.deny = null; }); await back(p);
      ok(!/Pick mint/.test(await says(p)), at + 'the PIN screen does not name the line');
      if (next === 'bo') for (let i = 0; i < 2 && await p.$('[data-p="who-change"]'); i++) { await p.click('[data-p="who-change"]'); await L.settle(p, 500); }
      await enter(p, next); await p.evaluate(() => { location.hash = '#/prep'; }); await p.clock.runFor(1500); await L.settle(p, 400);
      const slip = /Not saved: Pick mint/.test(await says(p));
      ok((await look(p)).inside && slip === (next === 'ann'), at + (next === 'ann' ? 'after her PIN the slip names it' : 'Bo never reads it') + ' (' + await says(p) + ')');
      await p.context().close();
    }
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
