// The device's own sign-in changes while a person signs in (23 Dec 2026, docs/device-sessions.md). A PIN whose check is on
// its way is never sent again by itself: the box is emptied, the card stays and says Type your PIN again, and the old
// answer, late, changes nothing. Digits typed before the book is ready stay in the box, a sign-in that finds no signal says
// so, and a roster that ended with an error comes back by itself.
const L = require('./lib');
const { R, ok } = L.results();
const MIN = 60000, AGAIN = /Type your PIN again\./;
const look = p => p.evaluate(() => {
  const s = LK_PREP.state, b = document.querySelector('#pf1');
  return { who: s.who, cfg: s.configState, step: s.pinStep, inside: LK_PREP.privateAccess(), box: b ? b.value : null, focus: !!b && document.activeElement === b, card: (document.querySelector('.p-card') || {}).innerText || '',
    tries: __fake.writes.filter(w => /\/tries\//.test(JSON.stringify(w))).length, wrong: Object.keys(localStorage).filter(k => /^lk\.prep\.lock/.test(k) && /"n":[1-9]/.test(localStorage.getItem(k))).length,
    kept: localStorage.getItem('lk.prep.sess') || '', session: Object.keys(__fake.dump()).filter(k => /\/sessions\/[^/]+$/.test(k)).length };
});
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
const swap = (p, uid) => p.evaluate(async uid => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid, isAnonymous: true }); }, uid);
const change = {
  'another sign-in': p => swap(p, 'anon-new'),
  'gone, and the same one back at once': p => p.evaluate(async () => { const fb = await LK_PREP.book().ready(), was = fb.auth.currentUser; window.__fakeNoAnon = true; await fb.au.signOut(fb.auth); await fb.au.updateCurrentUser(fb.auth, was); window.__fakeNoAnon = false; }),
  'gone for 3 seconds': async p => { await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); window.__fakeNoAnon = true; await fb.au.signOut(fb.auth); }); await run(p, 3000); await p.evaluate(() => { window.__fakeNoAnon = false; window.dispatchEvent(new Event('online')); }); await run(p, 2000); }
};

(async () => {
  const b = await L.start();
  try {
    // a typed PIN on its way
    for (const how of Object.keys(change)) for (const answer of ['right', 'refused']) {
      const at = 'PIN on its way, ' + how + ', the old answer ' + answer + ': ';
      const p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
      await p.click('.p-name[data-id="ann"]'); await run(p, 400);
      await p.evaluate(() => { __fake.mode = 'hold'; }); await p.fill('#pf1', '2222'); await run(p, 400);
      ok(/Checking your PIN/.test((await look(p)).card), at + 'it is being checked');
      const before = await look(p);
      await p.evaluate(() => { __fake.mode = 'ok'; }); await change[how](p); await run(p, 600); let s = await look(p);
      ok(!s.inside && s.who === 'ann' && s.step === 'enter' && AGAIN.test(s.card) && !/Checking|No signal/.test(s.card), at + 'Ann\'s card stays and says Type your PIN again ' + JSON.stringify(s));
      ok(s.box === '' && s.focus, at + 'the box is empty and ready to type in');
      await p.evaluate(a => a === 'right' ? __fake.release() : __fake.failHeld('permission-denied'), answer); await run(p, 9000); s = await look(p);
      ok(!s.inside && AGAIN.test(s.card) && s.box === '' && !s.kept && s.session === before.session, at + 'the old answer changes nothing ' + JSON.stringify(s));
      ok(s.tries === before.tries && !s.wrong, at + 'the PIN is not sent again, and no wrong try is counted (' + before.tries + ', ' + s.tries + ')');
      await run(p, 22000); ok((await look(p)).tries === before.tries, at + 'not after 20 seconds either');
      if (await p.$('#pf1')) { await p.fill('#pf1', ''); await p.fill('#pf1', '2222'); } await run(p, 1500);
      ok((await look(p)).inside, at + 'typed again, she is in');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // typed again within the 20 seconds, and a wrong PIN: both rules as before
    {
      const p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
      await p.click('.p-name[data-id="ann"]'); await run(p, 400);
      await p.evaluate(() => { __fake.mode = 'hold'; }); await p.fill('#pf1', '2222'); await run(p, 400);
      await p.evaluate(() => { __fake.mode = 'ok'; }); await change['another sign-in'](p); await run(p, 600);
      if (await p.$('#pf1')) { await p.fill('#pf1', ''); await p.fill('#pf1', '2222'); } await run(p, 500);
      ok(/One try every 20 seconds/.test((await look(p)).card), 'typed again straight away: one try every 20 seconds, as before'); await run(p, 22000);
      ok((await look(p)).inside, 'typed again straight away: it goes in by itself after them, as before');
      // the real SDK never answers a write whose sign-in changed (the stand-in still holds it here)
      ok(await p.evaluate(() => !LK_PREP.unsent()), 'the old check, never answered, does not count as unsent work'); await p.context().close();
    }

    // a new PIN: the save, or the sign-in after it, on its way
    for (const part of ['the new PIN on its way', 'saved, the sign-in on its way']) for (const how of ['another sign-in', 'gone, and the same one back at once']) {
      const at = part + ', ' + how + ': ';
      const p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
      await p.evaluate(() => { const r = 'kitchens/' + LK_PREP.state.pin; __fake.write(r + '/pinset/bo', null); __fake.write(r + '/staffpins/bo', null); __fake.write(r + '/pinreset/bo', { until: LK_TIME.now() + 1800000 }); });
      await p.click('.p-name[data-id="bo"]'); await run(p, 400);
      ok((await look(p)).step === 'set', at + 'Bo chooses his PIN');
      if (part === 'the new PIN on its way') await p.evaluate(() => { __fake.mode = 'hold'; });
      else await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.fs.setDoc; fb.fs.setDoc = function (r) { if (/^tries$/.test(r.path[2])) { __fake.mode = 'hold'; const x = real.apply(null, arguments); __fake.mode = 'ok'; fb.fs.setDoc = real; return x; } return real.apply(null, arguments); }; });
      await p.fill('#pf1', '5678'); await p.fill('#pf2', '5678'); await run(p, 500);
      const before = await look(p); await p.evaluate(() => { __fake.mode = 'ok'; });
      await change[how](p); await run(p, 800); let s = await look(p);
      ok(!s.inside && s.who === 'bo' && s.step === 'enter' && AGAIN.test(s.card) && s.box === '' && s.focus, at + 'his card asks for the PIN he saved ' + JSON.stringify(s));
      await p.evaluate(() => __fake.release()); await run(p, 30000); s = await look(p);
      ok(!s.inside && AGAIN.test(s.card) && s.tries === before.tries && !s.kept, at + 'the old answer changes nothing, the PIN is not sent again (' + before.tries + ', ' + s.tries + ')');
      if (await p.$('#pf1')) { await p.fill('#pf1', ''); await p.fill('#pf1', '5678'); } await run(p, 23000);
      ok((await look(p)).inside, at + 'typed again, he is in');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }

    // digits typed while the book asks again
    {
      const p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
      await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.fs.getDoc; let n = 0;
        fb.fs.getDoc = r => r.path[2] !== 'pinset' ? real(r) : ++n === 1 ? new Promise((y, no) => { window.__no = () => { fb.au.updateCurrentUser(fb.auth, { uid: 'anon-typed', isAnonymous: true }); no({ code: 'permission-denied' }); }; }) : new Promise(y => { window.__yes = () => y(real(r)); }); });
      await p.click('.p-name[data-id="ann"]'); await run(p, 300); await p.fill('#pf1', '22'); await p.evaluate(() => window.__no()); await L.settle(p, 300);
      let s = await look(p);
      ok(s.step === 'checking' && s.box === '22' && await p.evaluate(() => LK_PREP.state.pf1 === '22'), 'typed early: the digits stay in the box ' + JSON.stringify(s));
      await p.locator('#pf1').pressSequentially('22'); await p.evaluate(() => window.__yes()); await run(p, 1200);
      ok((await look(p)).inside, 'typed early: with the other two she is in'); await p.context().close();
    }

    // the sign-in finds no signal
    {
      const p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1400 });
      await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); window.__fakeNoAnon = true; await fb.au.signOut(fb.auth); }); await run(p, 1000);
      const s = await look(p);
      ok(/No signal\. You can sign in once the phone is back online\./.test(s.card) && !/Could not check/.test(s.card), 'no signal to the sign-in: the card says No signal (' + s.card.replace(/\s+/g, ' ') + ')');
      await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); fb.au = Object.assign({}, fb.au, { signInAnonymously: () => Promise.reject({ code: 'auth/too-many-requests' }) }); }); await p.click('.p-card [data-p="who"]'); await run(p, 600);
      ok(/Could not check your PIN\./.test((await look(p)).card), 'any other failure: Could not check your PIN, as before'); await p.context().close();
    }

    // the roster ends with an error that is not a refusal
    {
      const p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1400 });
      await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.fs.onSnapshot; window.__asks = 0; window.__bad = 0;
        fb.fs.onSnapshot = function (r, o, next, err) { if (!/^(login)$/.test(r.path && r.path[2])) return real.apply(null, arguments);
          window.__asks++; const stop = real.apply(null, arguments); window.__end = () => { stop(); err({ code: 'internal' }); }; if (window.__bad-- > 0) setTimeout(window.__end, 20); return stop; };
        LK_PREP.nightLock(); });
      await run(p, 800); if (await p.$('[data-p="who-change"]')) { await p.click('[data-p="who-change"]'); await run(p, 600); }
      ok(!!await p.$('.p-name') && await p.evaluate(() => window.__asks) >= 1, 'roster error: the names are up');
      const n0 = await p.evaluate(() => { window.__bad = 1; window.__end(); return window.__asks; }); await run(p, 1000); let s = await look(p);
      ok(await p.evaluate(() => window.__asks) === n0 + 1 && s.cfg === 'error', 'roster error: asked again once at once, and that failed too ' + JSON.stringify(s));
      await run(p, 4 * MIN); ok(await p.evaluate(() => window.__asks) === n0 + 1, 'roster error: nothing more for 4 minutes');
      await run(p, MIN + 2000); s = await look(p);
      ok(s.cfg === 'ok' && !!await p.$('.p-name') && await p.evaluate(() => window.__asks) === n0 + 2 && await p.evaluate(() => !!LK_PREP.state.pin), 'roster error: the names are back by themselves within 5 minutes ' + JSON.stringify(s));
      ok(!p.errors.length, 'roster error: no page errors ' + p.errors.join(' | ')); await p.context().close();
    }

    // two checks out at once, and somebody who leaves with one out (23 Dec 2026): neither is work to wait for
    const unsent = p => p.evaluate(() => LK_PREP.unsent());
    const hold = (p, on) => p.evaluate(on => { __fake.mode = on ? 'hold' : 'ok'; }, on);
    const retype = async (p, v) => { if (await p.$('#pf1')) { await p.fill('#pf1', ''); await p.fill('#pf1', v); } };
    const tapOpen = p => p.evaluate(() => { const f = document.querySelector('form[data-p-form="pin"]'); if (f) f.requestSubmit(); });
    const newPin = p => p.evaluate(() => { const r = 'kitchens/' + LK_PREP.state.pin; __fake.write(r + '/pinset/bo', null); __fake.write(r + '/staffpins/bo', null); __fake.write(r + '/pinreset/bo', { until: LK_TIME.now() + 1800000 }); });
    for (const kind of ['a typed PIN', 'a new PIN']) {
      const at = 'two taps, ' + kind + ': ', who = kind === 'a new PIN' ? 'bo' : 'ann', v = who === 'bo' ? '5678' : '2222';
      const p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
      if (who === 'bo') await newPin(p);
      await p.click('.p-name[data-id="' + who + '"]'); await run(p, 400); await hold(p, true);
      await p.fill('#pf1', v); if (who === 'bo') await p.fill('#pf2', v); await run(p, 400);
      const n = await p.evaluate(() => __fake.writes.length);
      await tapOpen(p); await run(p, 400);
      ok(/Checking your PIN|No signal/.test((await look(p)).card), at + 'the card says it is being checked, not One try every 20 seconds (' + (await look(p)).card.replace(/\s+/g, ' ').slice(0, 160) + ')');
      await run(p, 22000); await tapOpen(p); await run(p, 400);
      ok(await p.evaluate(() => __fake.writes.length) === n, at + 'one check is out, a second tap and the 20 seconds send no other (' + n + ', ' + await p.evaluate(() => __fake.writes.length) + ')');
      await hold(p, false); await change['another sign-in'](p); await run(p, 800);
      ok(!await unsent(p), at + 'after another sign-in nothing counts as unsent');
      ok(AGAIN.test((await look(p)).card), at + 'the card asks for the PIN again');
      await run(p, 22000); await retype(p, v); await run(p, 1500);
      ok((await look(p)).inside && !await unsent(p), at + 'typed again, in, and Sign out is free');
      ok(await p.evaluate(() => LK_PREP.signOut(true) !== false && !LK_PREP.privateAccess()), at + 'Sign out works');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    for (const how of ['Not me', 'Not me, then another sign-in']) {
      const at = how + ' during a check: ';
      const p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1400 });
      await p.evaluate(() => { localStorage.removeItem('lk.prep.shift'); LK_PREP.nightLock(); }); await run(p, 600);
      await hold(p, true); await retype(p, '2222'); await run(p, 6000);
      ok(/Checking your PIN/.test((await look(p)).card), at + 'Ann\'s PIN is being checked');
      for (let i = 0; i < 2 && await p.$('[data-p="who-change"]'); i++) { await p.click('[data-p="who-change"]'); await run(p, 200); }
      ok(!!await p.$('.p-name[data-id="bo"]') && !await unsent(p), at + 'the names are up and nothing of Ann\'s counts as unsent');
      if (how !== 'Not me') { await hold(p, false); await change['another sign-in'](p); await run(p, 600); await hold(p, true); }
      if (await p.$('.p-name[data-id="bo"]')) await p.click('.p-name[data-id="bo"]'); await run(p, 300); await retype(p, '3333'); await run(p, 3000);
      ok(/Checking your PIN/.test((await look(p)).card) && !/No signal/.test((await look(p)).card), at + 'Ann\'s 8 seconds do not put No signal on Bo\'s card (' + (await look(p)).card.replace(/\s+/g, ' ').slice(0, 140) + ')');
      await run(p, 6000); ok(/No signal/.test((await look(p)).card), at + 'his own 8 seconds do');
      await hold(p, false); await p.evaluate(() => __fake.release()); await run(p, 1500);
      const s = await look(p);
      ok(s.inside && s.who === 'bo' && !await unsent(p), at + 'Bo is in and nothing counts as unsent ' + JSON.stringify(s));
      ok(await p.evaluate(() => LK_PREP.signOut(true) !== false && !LK_PREP.privateAccess()), at + 'Bo can sign out');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // never the kitchen's own saves: they hold Sign out as before
    for (const page of ['prep', 'orders', 'waste']) {
      const at = 'a save on ' + page + ' on its way: ', col = { prep: ['days', 'items'], orders: ['orders', 'items'], waste: ['waste', 'lines'] }[page];
      const p = await L.open(b, '#/' + page, { who: 'ann', deviceMode: 'shared', wait: 1400 });
      await hold(p, true);
      await p.evaluate(async col => { const k = LK_PREP.book(), fb = await k.ready(); k.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, col[0], LK_TIME.day(), col[1], 'guard'), { text: 'Slice lemon', addedAt: LK_TIME.now(), addedById: 'ann', deleted: false }]]).catch(() => {}); }, col);
      await run(p, 300); await hold(p, false); await change['another sign-in'](p); await run(p, 800);
      ok(await unsent(p), at + 'it still counts after another sign-in'); await retype(p, '2222'); await run(p, 1500);
      ok((await look(p)).inside && await unsent(p) && await p.evaluate(() => LK_PREP.signOut(true) === false), at + 'and holds Sign out after her PIN'); await p.context().close();
    }
    // a tap on a name on its way
    {
      const at = 'a tap on a name on its way: ', p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
      for (const [id, v] of [['ann', '2222'], ['bo', '3333']]) {
        if (!await p.$('.p-name[data-id="' + id + '"]')) { await p.evaluate(() => LK_PREP.signOut(true)); await run(p, 500); await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 500); }
        await p.click('.p-name[data-id="' + id + '"]'); await run(p, 300); await retype(p, v); await run(p, 1500);
      }
      await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 400); await p.evaluate(() => LK_PREP.nightLock()); await run(p, 600);
      ok(!!await p.$('.p-shift-name[data-id="bo"]'), at + 'the names are on the card');
      await hold(p, true); await p.click('.p-shift-name[data-id="bo"]'); await run(p, 500);
      ok(await p.evaluate(() => LK_PREP.state.shiftBusy === 'bo') && await unsent(p), at + 'Bo\'s tap is on its way');
      await hold(p, false); await change['another sign-in'](p); await run(p, 9000);
      ok(!await unsent(p) && await p.evaluate(() => !LK_PREP.state.shiftBusy) && !/No signal/.test((await look(p)).card), at + 'after another sign-in it no longer counts, and nothing says No signal (' + (await look(p)).card.replace(/\s+/g, ' ').slice(0, 140) + ')');
      if (await p.$('.p-shift-name[data-id="bo"]')) { await p.click('.p-shift-name[data-id="bo"]'); await run(p, 1200); }
      ok(!(await look(p)).inside && !!await p.$('#pf1'), at + 'after another sign-in Bo types his PIN');
      await run(p, 22000); await retype(p, '3333'); await run(p, 1500); const s = await look(p);
      ok(s.inside && !await unsent(p) && await p.evaluate(() => LK_PREP.signOut(true) !== false), at + 'then he is in and can sign out ' + JSON.stringify(s));
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // the phone cannot work out the check of a PIN (crypto): the card says so, and the next tap tries again
    for (const kind of ['a typed PIN', 'a new PIN']) {
      const at = 'no check could be made, ' + kind + ': ', who = kind === 'a new PIN' ? 'bo' : 'ann', v = who === 'bo' ? '5678' : '2222';
      const p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
      if (who === 'bo') await newPin(p);
      await p.click('.p-name[data-id="' + who + '"]'); await run(p, 600);
      await p.evaluate(() => { window.__digest = crypto.subtle.digest; crypto.subtle.digest = () => { throw new Error('no digest'); }; });
      await p.fill('#pf1', v); if (who === 'bo') await p.fill('#pf2', v); await run(p, 600);
      let s = await look(p); ok(!s.inside && (who === 'bo' ? /Could not save your PIN/ : /Could not check your PIN\. Try again\./).test(s.card) && !/Checking/.test(s.card), at + 'the card says so (' + s.card.replace(/\s+/g, ' ') + ')');
      await p.evaluate(() => { crypto.subtle.digest = window.__digest; }); await tapOpen(p); await run(p, 1500);
      ok((await look(p)).inside, at + 'the next tap goes through ' + JSON.stringify(await look(p))); await p.context().close();
    }
    // Not me while the book looks up when the PIN was set (after a wrong PIN): the check of whoever left never starts
    {
      const at = 'Not me during the look-up: ', p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
      await p.click('.p-name[data-id="ann"]'); await run(p, 600); await p.fill('#pf1', '9999'); await run(p, 22000);
      await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.fs.getDoc; window.__asked = 0;
        fb.fs.getDoc = r => r.path[2] !== 'pinset' || r.path[3] !== 'ann' ? real(r) : (window.__asked++, new Promise(y => { window.__found = () => y(real(r)); })); });
      const n = (await look(p)).tries; await retype(p, '2222'); await run(p, 500);
      ok(await p.evaluate(() => window.__asked) === 1 && (await look(p)).tries === n, at + 'the look-up is out, no check yet');
      for (let i = 0; i < 2 && (await look(p)).who === 'ann'; i++) { await p.click('[data-p="who-change"]'); await run(p, 400); }
      ok((await look(p)).who === '', at + 'Ann left ' + JSON.stringify(await look(p)));
      await p.evaluate(() => window.__found()); await run(p, 1500); const s = await look(p);
      ok(s.tries === n && !s.inside && !s.kept, at + 'no check is sent for her ' + JSON.stringify(s) + ' ' + n);
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // digits typed early, and the PIN check asked again later by itself: fewer than four stay in the box, all four are
    // dropped and the card asks for them
    for (const [how, v] of [['after 5 minutes', '22'], ['after 5 minutes', '2222'], ['when the signal is back', '22'], ['when the signal is back', '2222']]) {
      const at = v.length + ' digits typed early, asked again ' + how + ': ', p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
      await p.evaluate(async online => { const fb = await LK_PREP.book().ready(), real = fb.fs.getDoc; window.__n = 0;
        fb.fs.getDoc = r => { if (r.path[2] !== 'pinset') return real(r); const n = ++window.__n; if (n > (online ? 1 : 2)) return real(r);
          return new Promise((y, no) => setTimeout(() => { if (!online) fb.au.updateCurrentUser(fb.auth, { uid: 'anon-early-' + n, isAnonymous: true }); no({ code: online ? 'unavailable' : 'permission-denied' }); }, 600)); }; }, how !== 'after 5 minutes');
      await p.click('.p-name[data-id="ann"]'); await L.settle(p, 200); await p.fill('#pf1', v); await run(p, 1500);
      let s = await look(p); const n = s.tries;
      ok(s.step === 'error', at + 'the check failed, the card says so ' + JSON.stringify(s));
      if (how === 'after 5 minutes') await run(p, 5 * MIN + 2000); else { await p.evaluate(() => window.dispatchEvent(new Event('online'))); await run(p, 3000); }
      s = await look(p);
      if (v === '22') ok(s.step === 'enter' && s.box === '22' && !AGAIN.test(s.card), at + 'they are back in the box ' + JSON.stringify(s));
      else {
        ok(!s.inside && s.who === 'ann' && s.tries === n && !s.kept, at + 'nothing is sent and nobody is signed in ' + JSON.stringify(s));
        ok(s.step === 'enter' && s.box === '' && AGAIN.test(s.card), at + 'the box is empty and the card says Type your PIN again');
        await run(p, 25000); ok(!(await look(p)).inside, at + 'not later either');
        if (await p.$('#pf1')) await p.fill('#pf1', '2222'); await run(p, 1500);
        ok((await look(p)).inside, at + 'typed again, she is in');
      }
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // the ask that goes at once, a second or two after typing, may still send all four
    {
      const at = 'four digits typed early, asked again at once: ', p = await L.open(b, '#/prep', { who: '', deviceMode: 'shared', wait: 1400 });
      await p.evaluate(async () => { const fb = await LK_PREP.book().ready(), real = fb.fs.getDoc; let n = 0;
        fb.fs.getDoc = r => r.path[2] !== 'pinset' || ++n > 1 ? real(r) : new Promise((y, no) => setTimeout(() => { fb.au.updateCurrentUser(fb.auth, { uid: 'anon-at-once', isAnonymous: true }); no({ code: 'permission-denied' }); }, 600)); });
      await p.click('.p-name[data-id="ann"]'); await L.settle(p, 200); await p.fill('#pf1', '2222'); await run(p, 2500);
      ok((await look(p)).inside, at + 'she is in ' + JSON.stringify(await look(p))); await p.context().close();
    }
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
