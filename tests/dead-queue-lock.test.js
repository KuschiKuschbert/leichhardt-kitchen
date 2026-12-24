// A lock and a hand-over go on when the Firestore SDK has failed (24 Dec 2026, docs/device-sessions.md). Once its own
// queue has failed (an internal assertion, 10.14.1), every live list being stopped, every new one and every write throws
// at once. The lock stops its live lists before it clears the screen, so it stopped halfway: signed out inside, with the
// last person's page still showing. The screen then leads to Try again, which opens the book again, and the same person's
// PIN lets them in. tests/fake/firebase-firestore.js: __fake.dead.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN].concat(p).join('/');
const day = L.ymd(new Date(L.NOW)), cutoff = Date.parse(day + 'T04:00:00+10:00');
const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
const CFG = { people: [person('sam', 'Sam', 'sous'), person('ann', 'Ann', 'head'), person('bo', 'Bo', 'staff')], headId: 'ann', staffIds: ['sam', 'ann', 'bo'], sousIds: ['sam', 'ann'], fnIds: ['sam', 'ann'], kitSecs: [{ id: 'pans', name: 'Pans' }], showBadges: true };
const JOB = 'Quokka stock';
const run = async (p, ms) => { await p.clock.runFor(ms).catch(() => {}); await L.settle(p, 300); };
// the book opens itself again (window.__same is gone). The old page can go while it is asked: only then it is asked again
const opened = async p => {
  for (const end = Date.now() + 10000; Date.now() < end; await new Promise(r => setTimeout(r, 50))) {
    try { if (await p.evaluate(() => !window.__same && document.readyState === 'complete' && !!window.LK_PREP)) return true; } catch (e) { if (!/context was destroyed/.test(e.message)) throw e; }
  }
  return false;
};
const LIST = 'Live list not stopped';
const WAYS = {
  idle: { reason: 'idle', go: p => run(p, 11 * 60000) },
  '04:00': { reason: 'daily', clock: cutoff - 60000, go: p => run(p, 90000) },
  'a changed sign-in': { reason: 'revoked', go: async p => { await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); }); await run(p, 1200); } },
  'Sign out': { out: true, go: p => p.evaluate(() => { try { LK_PREP.signOut(true); } catch (e) {} }) },
  // locked while the SDK still worked, and it failed after that
  'Not me': { out: true, first: p => run(p, 11 * 60000), go: async p => { for (let i = 0; i < 2; i++) if (await p.evaluate(() => !!LK_PREP.workLock()) && await p.$('[data-p="who-change"]')) { await p.click('[data-p="who-change"]'); await run(p, 400); } } }
};
(async () => {
  const b = await L.start();
  for (const hash of ['#/prep', '#/orders', '#/deliveries', '#/fn', '#/guides']) for (const w of Object.keys(WAYS)) {
    const k = WAYS[w], at = hash + ', ' + w + ': ', now = k.clock || L.NOW, today = L.ymd(new Date(now));
    const extra = { [key('config', 'main')]: CFG, [key('days', today, 'items', 'job0')]: { text: JOB, station: 'Pans', qty: '1 tub', done: false, deleted: false, addedAt: now - 300000, addedBy: 'Ann', addedById: 'ann' } };
    const p = await L.open(b, hash, { who: 'sam', deviceMode: 'shared', extra, clock: now, wait: 1400 });
    try {
      if (hash === '#/prep') ok((await p.innerText('body')).includes(JOB), at + 'the list is on the screen');
      if (k.first) { await k.first(p); if (!await p.$('[data-p="who-change"]')) { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 600); } }
      // the book's own repair is used up for the day, so the person has to find the way back
      await p.evaluate(d => { window.__fake.dead = true; window.__same = true; localStorage.setItem('lk.fsheal', d); }, L.ymd(new Date(now + (w === '04:00' ? 120000 : 0))));
      await k.go(p); await run(p, 600);
      const s = await p.evaluate(() => ({ who: LK_PREP.state.who || '', authed: !!LK_PREP.state.authed, locked: !!LK_PREP.workLock(), access: LK_PREP.privateAccess() }));
      ok(!s.access && !s.authed && (k.out ? !s.who && !s.locked : s.locked), at + (k.out ? 'signed out ' : 'locked ') + JSON.stringify(s));
      const text = await p.innerText('body');
      ok(!text.includes(JOB) && !await p.$('[data-p="tick"], #dl-form'), at + 'the page they had open is gone from the screen');
      ok(await p.evaluate(() => document.getElementById('app').innerText.trim().length > 20), at + 'and the page is not blank');
      const log = await p.evaluate(() => { const l = (JSON.parse(localStorage.getItem('lk.errlog') || '{}').list) || {}; return Object.keys(l).map(k => ({ kind: l[k].kind, msg: l[k].msg, detail: l[k].stack || '' })); });
      ok(log.some(x => x.kind === 'event' && x.msg === LIST && !x.detail), at + 'the log has the fixed words');
      if (!k.out) ok(log.some(x => x.msg === 'Lock screen: ' + k.reason), at + 'and the lock in its own words');
      ok(log.some(x => x.kind === 'event' && x.msg === 'Database part failed' && !x.detail) && !log.some(x => /ASSERTION/.test(x.msg + x.detail)), at + 'the settings that could not be asked for are in fixed words, never the error ' + JSON.stringify(log.map(x => x.msg)));
      // a way back in that a person can see: the PIN box or the names lead to Try again while the SDK is dead, and Try
      // again loads the book again. Nothing here reloads the page for them
      const seen = q => p.evaluate(q => [...document.querySelectorAll(q)].some(e => e.getClientRects().length), q), AGAIN = '[data-p="retry"], .p-card .btn[data-p="who"]';
      const same = () => p.evaluate(() => !!window.__same).catch(e => { if (!/context was destroyed/.test(e.message)) throw e; return false; }), path = []; ok(await same(), at + 'the book has not opened again by itself');
      for (let i = 0; i < 6 && await same(); i++) {
        if (await seen(AGAIN)) { path.push('Try again'); await p.locator(AGAIN).filter({ visible: true }).first().click(); }
        else if (await seen('#pf1')) { path.push('PIN box'); await p.fill('#pf1', '1111'); }
        else if (await seen('.p-name[data-id="sam"]')) { path.push('names'); await p.click('.p-name[data-id="sam"]'); }
        else if (await seen('#app a[href="#/prep"]')) { path.push('Sign in'); await p.locator('#app a[href="#/prep"]').filter({ visible: true }).first().click(); }
        else { path.push('nothing: ' + (await p.innerText('body')).replace(/\s+/g, ' ').slice(0, 200)); break; }
        await L.settle(p, 1300); await run(p, 1500);
      }
      ok(path.length && path[path.length - 1] === 'Try again' && !await same() && await opened(p), at + 'the screen leads to Try again, and that opens the book again: ' + path.join(', '));
      await run(p, 900);
      if (!await p.$('#pf1') && await p.$('.p-name[data-id="sam"]')) { await p.click('.p-name[data-id="sam"]'); await run(p, 500); }
      ok(!!await p.$('#pf1') && !await p.evaluate(() => LK_PREP.privateAccess()), at + 'then it asks for the PIN');
      await p.fill('#pf1', '1111'); await run(p, 1500);
      ok(await p.evaluate(() => LK_PREP.privateAccess() && LK_PREP.state.who === 'sam'), at + 'and the PIN lets them in');
      if (hash === '#/prep' && w !== '04:00') ok((await p.innerText('body')).includes(JOB), at + 'with the list back');   // at 04:00 a new day's list
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    await p.context().close();
  }
  // a line typed before the lock: Try again asks first, and only the second tap lets it go
  {
    const at = '#/prep, a line half typed: ', p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', extra: { [key('config', 'main')]: CFG }, wait: 1400 });
    try {
      await L.pLog(p); await p.fill('#p-text', 'Wombat stock'); await p.evaluate(() => document.activeElement.blur());
      await p.evaluate(d => { window.__fake.dead = true; window.__same = true; localStorage.setItem('lk.fsheal', d); }, day);
      await run(p, 11 * 60000);
      const s = await p.evaluate(() => ({ locked: !!LK_PREP.workLock(), text: LK_PREP.state.text })), body = () => p.innerText('body');
      ok(s.locked && s.text === 'Wombat stock' && !(await body()).includes('Wombat'), at + 'locked, the words kept and not on the screen ' + JSON.stringify(s));
      // the browser's own question: said no to first, so it never lets a tap through that the book should have stopped
      const asked = []; let yes = false; p.on('dialog', d => { asked.push(d.type()); (yes ? d.accept() : d.dismiss()).catch(() => {}); });
      await p.click('[data-p="retry"]'); await run(p, 500);
      ok(await p.evaluate(() => window.__same && LK_PREP.state.text === 'Wombat stock') && (await body()).includes("Sam's work is kept in this tab. Tap again to let Sam's work go.") && !asked.length, at + 'the first tap says whose it is, keeps it, and the book itself stopped it ' + JSON.stringify(asked));
      await p.click('[data-p="retry"]').catch(() => {}); await L.settle(p, 1500);
      ok(await p.evaluate(() => window.__same && LK_PREP.state.text === 'Wombat stock') && asked.join() === 'beforeunload', at + 'the second tap goes on, and the browser asks once more: Stay keeps it ' + JSON.stringify(asked));
      yes = true; await run(p, 5000); await p.click('[data-p="retry"]'); await run(p, 500); await p.click('[data-p="retry"]').catch(() => {}); await opened(p); await L.settle(p, 1500); await run(p, 900);
      ok(!await p.evaluate(() => !!window.__same) && asked.length === 2, at + 'Leave opens the book again ' + JSON.stringify(asked));
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    await p.context().close();
  }
  // a change of Sam's still on its way when the SDK fails: it never finishes, and it must not keep everybody out
  {
    const at = '#/prep, a change still on its way: ', p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', extra: { [key('config', 'main')]: CFG }, wait: 1400 });
    try {
      await p.evaluate(async () => {
        const book = LK_PREP.book(), fb = await book.ready(); __fake.mute = /\/items\//;
        book.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'days', LK_TIME.day(), 'items', 'held'), { text: 'Wombat stock', qty: '2 tubs', station: 'Pans', done: false, deleted: false, addedBy: 'Sam', addedById: 'sam', addedAt: LK_TIME.now() }]]).catch(() => {});
      });
      await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
      await p.evaluate(d => { window.__fake.dead = true; window.__same = true; localStorage.setItem('lk.fsheal', d); }, day);
      await run(p, 11 * 60000);
      ok(await p.evaluate(() => !!LK_PREP.workLock() && LK_PREP.unsent() && LK_PREP.blockedRecorder() === 'sam'), at + 'locked, and kept for Sam');
      const asked = []; p.on('dialog', d => { asked.push(d.type()); d.accept().catch(() => {}); });
      await p.click('[data-p="retry"]'); await run(p, 500);
      ok(await p.evaluate(() => !!window.__same) && (await p.innerText('body')).includes("Sam's work is kept in this tab. Tap again to let Sam's work go.") && !asked.length, at + 'the first tap says whose it is');
      await p.click('[data-p="retry"]').catch(() => {}); await opened(p); await L.settle(p, 1500); await run(p, 900);
      ok(!await p.evaluate(() => !!window.__same) && asked.join() === 'beforeunload', at + 'the second tap opens the book again, after the browser\'s own question ' + JSON.stringify(asked));
      const s = await p.evaluate(() => ({ access: LK_PREP.privateAccess(), unsent: LK_PREP.unsent(), held: LK_PREP.blockedRecorder(), names: !!document.querySelector('.p-name'), pin: !!document.querySelector('#pf1'), saved: Object.keys(__fake.dump()).some(k => /items\/held$/.test(k)) }));
      ok(!s.access && !s.unsent && !s.held && !s.saved && (s.names || s.pin), at + 'nobody is signed in, nothing is held, and the next person can go on ' + JSON.stringify(s));
      await p.click('[data-p="who-change"]'); await run(p, 400); ok(!!await p.$('.p-name[data-id="bo"]'), at + 'one tap on Not me brings the names');
      await p.click('.p-name[data-id="bo"]'); await run(p, 500); await p.fill('#pf1', '3333'); await run(p, 1500);
      ok(await p.evaluate(() => LK_PREP.privateAccess() && LK_PREP.state.who === 'bo') && !(await p.innerText('body')).includes('Wombat'), at + 'Bo signs in, and the change is not on the list');
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    await p.context().close();
  }
  // the PIN box is open and the SDK fails after that: the card with Try again, not "Could not check your PIN" for ever
  for (const how of ['the check throws', 'the check gets no answer', 'the name gets no answer', 'choosing a PIN']) {
    const at = 'the PIN box, ' + how + ': ', set = how === 'choosing a PIN', extra = { [key('config', 'main')]: CFG };
    if (set) extra[key('pinset', 'bo')] = undefined;
    const p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', extra, wait: 1400 });
    try {
      await run(p, 11 * 60000);
      await p.evaluate(async ([d, how]) => { window.__same = true; localStorage.setItem('lk.fsheal', d); if (/no answer/.test(how)) { __fake.mute = /./; (await LK_PREP.book().ready()).fs.getDoc = () => new Promise(() => {}); } }, [day, how]);
      if (set || /name/.test(how)) { for (let i = 0; i < 2 && !await p.$('.p-name'); i++) { await p.click('[data-p="who-change"]'); await run(p, 400); } await p.click('.p-name[data-id="bo"]'); await run(p, 500); }
      else if (!await p.$('#pf1')) { await p.click('.p-name[data-id="sam"]'); await run(p, 500); }
      ok(!!await p.$('#pf1'), at + 'the PIN box is there');
      if (!/no answer/.test(how)) await p.evaluate(() => { window.__fake.dead = true; });
      if (set) { ok(!!await p.$('#pf2'), at + 'Bo has no PIN yet'); await p.fill('#pf1', '7070'); await p.fill('#pf2', '7070'); }   // the fourth digit sends it
      else if (!/name/.test(how)) await p.fill('#pf1', '1111');
      await run(p, 1200);
      if (/no answer/.test(how)) { await p.evaluate(() => { window.__fake.dead = true; window.dispatchEvent(new ErrorEvent('error', { error: new Error('FIRESTORE (10.14.1) INTERNAL ASSERTION FAILED: Unexpected state'), message: 'x' })); }); await run(p, 1200); }
      const text = (await p.innerText('body')).replace(/\s+/g, ' '), again = p.locator('.p-card .btn[data-p="who"]').filter({ visible: true });
      ok(!await p.$('#pf1') && /Could not check your PIN\./.test(text) && await again.count() === 1 && await again.innerText() === 'Try again', at + 'the card with Try again comes');
      await again.click(); await opened(p); await L.settle(p, 1500); await run(p, 900);
      ok(!await p.evaluate(() => !!window.__same), at + 'one tap opens the book again');
      const who = set || /name/.test(how) ? ['bo', '3333'] : ['sam', '1111'];
      if (!set) { if (!await p.$('#pf1')) { await p.click('.p-name[data-id="' + who[0] + '"]'); await run(p, 500); } await p.fill('#pf1', who[1]); await run(p, 1500); ok(await p.evaluate(id => LK_PREP.privateAccess() && LK_PREP.state.who === id, who[0]), at + 'and the PIN lets them in'); }
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    await p.context().close();
  }
  // Guides with a list in memory and the settings in error. Still signed in, the guides stay readable, as with no signal.
  // At a lock the card with Try again is there, not the guide
  for (const hash of ['#/guides', '#/guides/combi']) {
    const at = hash + ', settings in error: ', p = await L.open(b, hash, { who: 'sam', deviceMode: 'shared', extra: Object.assign({ [key('config', 'main')]: CFG }, L.guides()), wait: 1600 });
    const fail = () => p.evaluate(() => { const S = LK_PREP.state; S.configState = 'error'; LK_PREP.toast('Zz'); });
    try {
      const guide = async () => !!await p.$('.g-page, .g-doc') && !await p.$('.p-card [data-p="retry"]');
      await L.waitFor(p, () => (LK_PREP.state.guides || []).length > 0, null, 8000); ok(await guide(), at + 'the guide is open');
      await fail(); await run(p, 200);
      ok(await guide() && await p.evaluate(() => LK_PREP.privateAccess()), at + 'signed in, it stays readable');
      const list = await p.evaluate(() => LK_PREP.state.guides.slice());
      await p.evaluate(() => LK_PREP.nightLock()); await run(p, 200);
      await p.evaluate(l => { LK_PREP.state.guides = l; }, list); await fail(); await run(p, 200);
      ok(!await p.$('.g-page, .g-doc') && !!await p.$('.p-card [data-p="retry"]'), at + 'locked, the card with Try again is there instead');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | '));
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    await p.context().close();
  }
  // a name tapped on the shift card once the database part has failed: Try again comes at once, not after eight seconds
  {
    const at = 'a name on the shift card: ', p = await L.open(b, '#/prep', { who: 'bo', noTok: true, deviceMode: 'shared', extra: { [key('config', 'main')]: CFG }, wait: 1400 });
    try {
      if (!await p.$('#pf1')) { await p.click('.p-name[data-id="bo"]'); await run(p, 400); } await p.fill('#pf1', '3333'); await run(p, 1500);
      await run(p, 11 * 60000); await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 700);
      ok(!!await p.$('.p-shift-name[data-id="bo"]'), at + 'Bo is on the card');
      await p.evaluate(d => { localStorage.setItem('lk.fsheal', d); __fake.dead = true; window.dispatchEvent(new ErrorEvent('error', { error: new Error('FIRESTORE (10.14.1) INTERNAL ASSERTION FAILED: Unexpected state'), message: 'x' })); }, day); await run(p, 300);
      const n = p.errors.length; await p.click('.p-shift-name[data-id="bo"]'); await run(p, 1500);
      ok(!!await p.$('#pf1, .p-card .btn[data-p="who"], .p-card [data-p="retry"]'), at + 'a way on is there ' + (await p.innerText('body')).replace(/\s+/g, ' ').slice(0, 200));
      if (await p.$('#pf1')) { await p.fill('#pf1', '3333'); await run(p, 1500); }
      ok(!!await p.$('.p-card .btn[data-p="who"], .p-card [data-p="retry"]') && p.errors.length === n, at + 'and it is Try again, with no error on the page ' + p.errors.slice(n).join(' | '));
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    await p.context().close();
  }
  // an error that cannot be turned into text, thrown by a live list as the lock stops it: the lock still goes on
  for (const w of ['idle', 'Sign out']) {
    const at = 'an error with no text, ' + w + ': ', p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', extra: { [key('config', 'main')]: CFG, [key('days', day, 'items', 'job0')]: { text: JOB, station: 'Pans', qty: '1 tub', done: false, deleted: false, addedAt: L.NOW - 300000, addedBy: 'Ann', addedById: 'ann' } }, wait: 1400 });
    try {
      await p.evaluate(() => { __fake.deadStop = { get stack() { throw new Error('no text'); }, get message() { throw new Error('no text'); }, toString() { throw new Error('no text'); } }; });
      await WAYS[w].go(p); await run(p, 600);
      const s = await p.evaluate(() => ({ who: LK_PREP.state.who || '', locked: !!LK_PREP.workLock(), access: LK_PREP.privateAccess(), way: !!document.querySelector('#pf1, .p-name') }));
      ok(!s.access && (w === 'idle' ? s.locked : !s.who && !s.locked) && s.way && !(await p.innerText('body')).includes(JOB), at + 'the screen is covered and the PIN box or the names are there ' + JSON.stringify(s));
      await p.evaluate(() => { __fake.deadStop = null; });
      if (!await p.$('#pf1')) { await p.click('.p-name[data-id="sam"]'); await run(p, 500); } await p.fill('#pf1', '1111'); await run(p, 1500);
      ok(await p.evaluate(() => LK_PREP.privateAccess() && LK_PREP.state.who === 'sam'), at + 'and the PIN lets them in');
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    await p.context().close();
  }
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
