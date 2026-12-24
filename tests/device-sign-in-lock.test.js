// The device's own sign-in ends or changes with somebody signed in (23 Dec 2026, docs/device-sessions.md). The session
// belongs to the sign-in before, so the screen locks at the change itself, for every role and on every page, with
// functions only too, and with a signal or without. What was on the page goes, the same as with the idle lock, and the page is
// back after their own PIN. A signal that only drops locks nobody, and the recipes stay readable.
const fs = require('fs'), path = require('path');
const L = require('./lib');
const M = require('../js/functions.js');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN].concat(p).join('/'), today = L.ymd(new Date(L.NOW)), t = hm => M.kat(today, M.hmMin(hm));
const CFG = L.seed()[key('config', 'main')], PINS = { sam: '1111', ann: '2222', bo: '3333', head: '4444' };
const extra = {
  [key('config', 'main')]: Object.assign({}, CFG, { fnIds: ['bo'], fnOnlyIds: ['bo'], staffSee: { guides: true, pings: true, minutes: true, cleaning: true } }),
  [key('functions', 'lantern')]: M.derive({ v: 1, status: 'confirmed', name: 'Lantern dinner', date: today, start: t('18:00'), loc: 'Beer garden', guests: 60, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0,
    rounds: [{ at: t('18:30'), note: '' }], lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: 'Per platter.', fp: '', qty: 3, u: M.toU([3]) }],
    was: {}, chg: [], cBy: 'bo', cAt: L.NOW - 86400000, confBy: 'bo', confAt: L.NOW - 86400000, by: 'bo', upd: L.NOW - 3600000 })
};
Object.assign(extra, L.guides());
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 250); };
const look = p => p.evaluate(() => {
  const s = LK_PREP.state, seen = q => !!(document.querySelector(q) || { getClientRects: () => [] }).getClientRects().length;
  return { who: s.who, authed: s.authed, locked: !!s.privacyLocked, inside: LK_PREP.privateAccess(), pin: seen('#pf1'), notMe: seen('.p-card [data-p="who-change"]'), signIn: seen('.wall-sign a[href="#/prep"]'),
    lantern: /Lantern dinner/.test(document.body.innerText), hash: location.hash, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, text: document.body.innerText.replace(/\s+/g, ' ').trim() };
});
const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await run(p, 1200); };
// the sign-in goes and the new one waits (away), or another one takes its place. quiet: no list is told, as with no signal.
// The answer is what the book says in the same moment
const lose = (p, away, quiet) => p.evaluate(async ([away, quiet]) => {
  const fb = await LK_PREP.book().ready(), stop = e => e.stopImmediatePropagation();
  if (quiet) window.addEventListener('fake-auth-changed', stop, true);
  window.__fakeNoAnon = away;
  if (away) await fb.au.signOut(fb.auth); else await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-' + Math.random().toString(36).slice(2, 8), isAnonymous: true });
  await Promise.resolve(); const now = { locked: !!LK_PREP.state.privacyLocked, inside: LK_PREP.privateAccess(), authed: LK_PREP.state.authed };
  if (quiet) window.removeEventListener('fake-auth-changed', stop, true);
  return now;
}, [away, !!quiet]);
const back = async p => { await p.evaluate(() => { window.__fakeNoAnon = false; window.dispatchEvent(new Event('online')); }); await run(p, 2500); };
const enter = async (p, who) => {
  if (!await p.$('#pf1')) { const l = await p.$('.wall-sign a[href="#/prep"]'); if (l) { await l.click(); await run(p, 500); } }
  // Settings and the admin panel have no PIN box of their own behind a lock, with the idle lock too
  if (!await p.$('#pf1') && !await p.$('.p-name')) await go(p, '#/prep');
  if (!await p.$('#pf1') && await p.$('.p-name[data-id="' + who + '"]')) { await p.click('.p-name[data-id="' + who + '"]'); await run(p, 300); }
  if (await p.$('#pf1')) { await p.fill('#pf1', ''); await p.fill('#pf1', PINS[who]); await run(p, 1500); if (!await p.evaluate(() => LK_PREP.privateAccess())) await run(p, 22000); }
  return p.evaluate(who => LK_PREP.privateAccess() && LK_PREP.state.who === who, who);
};

(async () => {
  const b = await L.start();
  try {
    // functions only, with a booking on the screen
    for (const w of [390, 768, 1280]) for (const how of ['gone', 'gone with no signal', 'another one']) {
      const at = 'functions only, ' + w + ' px, sign-in ' + how + ': ';
      const p = await L.open(b, '#/fn', { who: 'bo', deviceMode: w === 390 ? 'personal' : 'shared', width: w, extra, wait: 1800 });
      let s = await look(p); ok(s.inside && s.lantern, at + 'before, the booking is on the screen');
      const at0 = await lose(p, how !== 'another one', how === 'gone with no signal');
      ok(at0.locked && !at0.inside && !at0.authed, at + 'it locks at the change ' + JSON.stringify(at0));
      await run(p, 800); s = await look(p);
      ok(s.locked && !s.lantern, at + 'the booking leaves the screen (' + s.text.slice(0, 200) + ')');
      if (how !== 'another one') await back(p); s = await look(p);
      ok(!s.inside && !s.lantern && s.who === 'bo' && s.pin && s.notMe && /Bo, enter your PIN/.test(s.text), at + 'Bo\'s PIN card with Not me (' + s.text.slice(0, 200) + ')');
      ok(s.over <= 0, at + 'no sideways scroll');
      ok(await enter(p, 'bo'), at + 'his PIN lets him in'); s = await look(p);
      ok(s.hash === '#/fn' && s.lantern, at + 'and Functions is back with the booking (' + s.hash + ')');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // every role, every page they may open: the same screen as the idle lock leaves
    const PAGES = {
      ann: ['#/prep', '#/orders', '#/waste', '#/transfers', '#/fn', '#/fn/now', '#/fn/lantern', '#/drinks', '#/team', '#/cleaning', '#/cooling', '#/deliveries', '#/guides', '#/mail', '#/minutes', '#/night-close', '#/settings', '#/'],
      sam: ['#/prep', '#/fn/now', '#/team', '#/todo', '#/chef', '#/manage', '#/suppliers', '#/cleaning', '#/minutes', '#/deliveries', '#/settings', '#/'],
      bo: ['#/fn', '#/fn/now', '#/fn/lantern', '#/functions', '#/functions/lantern', '#/functions/new', '#/deliveries', '#/settings', '#/'],
      head: ['#/admin', '#/manage', '#/suppliers', '#/team', '#/cleaning', '#/functions', '#/minutes', '#/settings', '#/']
    };
    for (const who of Object.keys(PAGES)) {
      const p = await L.open(b, '#/', { who, deviceMode: 'shared', admin: who === 'head', extra, wait: 1600 });
      for (const h of PAGES[who]) {
        const at = who + ' on ' + h + ': ';
        if (!await p.evaluate(() => LK_PREP.privateAccess())) ok(await enter(p, who), at + 'in');
        await go(p, h); const open = await look(p);
        await p.evaluate(() => { localStorage.removeItem('lk.prep.shift'); LK_PREP.nightLock(); }); await run(p, 1200); const idle = await look(p);
        ok(idle.locked, at + 'the idle lock, to compare with'); ok(await enter(p, who), at + 'in again');
        await go(p, h); const again = await look(p), at0 = await lose(p, false, true); await run(p, 1200); const s = await look(p);
        ok(again.inside && at0.locked && !at0.inside, at + 'locked at the change ' + JSON.stringify(at0));
        ok(s.locked && !s.inside && s.text === idle.text, at + 'what is left is what the idle lock leaves' + (s.text === idle.text ? '' : ' (' + s.text.slice(0, 400) + ' / ' + idle.text.slice(0, 400) + ')'));
        ok(s.text !== again.text || h === '#/', at + 'the page itself is gone (' + open.text.length + ', ' + s.text.length + ')');
      }
      ok(!p.errors.length, who + ': no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // two tabs of one shared screen: the other tab has the new sign-in and a session on it before this tab hears of it.
    // This tab locks, and leaves the other tab's session and admin grant alone. The two tabs share one server here
    const fake = f => fs.readFileSync(path.join(__dirname, 'fake', f), 'utf8'), hears = "window.addEventListener('storage', event => {";
    const auth = fake('firebase-auth.js').replace(hears, hears + ' if (window.__late) return;');
    ok(auth.includes('__late'), 'two tabs: this tab can hear of the new sign-in later');
    // a tab that has not heard of the new sign-in yet saves nothing, so it never puts its older copy over the other's session
    const whole = 'function save() {', store = fake('firebase-firestore.js').replace(whole, whole + ' window.__saves = (window.__saves || 0) + 1; if (window.__late) return;') +
      "\nwindow.addEventListener('storage', e => { if (e.key === KEY) { store = load(); notify(); } });\n";
    ok(store.includes('window.__saves ='), 'two tabs: they share one server');
    for (const who of ['ann', 'head']) {
      const at = 'two tabs, ' + who + ': ', p = await L.open(b, '#/prep', { who, admin: who === 'head', deviceMode: 'shared', extra, wait: 1600, fakeSDK: { 'firebase-firestore.js': store, 'firebase-auth.js': auth } });
      await p.evaluate(() => { window.__late = true; });
      const q = await p.context().newPage(), errors = []; q.on('pageerror', e => errors.push(e.message)); q.loading = 0;
      await q.goto(p.url()); await run(q, 2500);
      await q.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-other-tab', isAnonymous: true }); }); await run(q, 800);
      ok(await enter(q, who), at + 'the other tab is in on the new sign-in ' + JSON.stringify(await look(q)));
      if (who === 'head') { await q.evaluate(() => { window.__fakeUser = { uid: 'owner', email: 'headchef@test.local', emailVerified: true, isAnonymous: false, authTime: Math.floor(Date.now() / 1000) }; }); await run(q, 2000); }
      const kept = () => q.evaluate(() => { const d = __fake.dump(), r = 'kitchens/' + LK_PREP.state.pin; return { session: (d[r + '/sessions/anon-other-tab'] || {}).by || '', grant: (d[r + '/adminDevices/anon-other-tab'] || {}).by || '', level: LK_PREP.state.level }; });
      const was = await kept(), old = await look(p);
      ok(old.inside && was.session === who && (who !== 'head' || was.grant === 'head' && was.level === 'owner'), at + 'this tab has not heard of it yet, the other one has its own session' + (who === 'head' ? ' and grant ' : ' ') + JSON.stringify(was));
      const at0 = await p.evaluate(async () => { window.__late = false; window.dispatchEvent(new StorageEvent('storage', { key: 'fake.anon' })); await Promise.resolve(); return { locked: !!LK_PREP.state.privacyLocked, inside: LK_PREP.privateAccess(), uid: LK_PREP.state.uid }; });
      ok(at0.locked && !at0.inside && at0.uid === 'anon-other-tab', at + 'this tab locks when it hears of it ' + JSON.stringify(at0));
      await run(p, 1500); await run(q, 1500); const is = await kept(), s = await look(q);
      ok(is.session === who, at + 'the other tab\'s session is still there ' + JSON.stringify(is));
      if (who === 'head') ok(is.grant === 'head' && is.level === 'owner', at + 'and its admin grant ' + JSON.stringify(is));
      ok(s.inside && s.who === who, at + 'the other tab stays open ' + JSON.stringify({ who: s.who, inside: s.inside, locked: s.locked }));
      ok(!(await look(p)).inside, at + 'this tab stays locked');
      // the lock of the tab that has the session still ends it
      await q.evaluate(() => LK_PREP.nightLock()); await run(q, 1200); const gone = await kept();
      ok(!gone.session && !gone.grant && !(await look(q)).inside, at + 'its own lock ends its session ' + JSON.stringify(gone));
      ok(!p.errors.length && !errors.length, at + 'no page errors ' + p.errors.concat(errors).join(' | ')); await p.context().close();
    }
    // the function form fails while it takes in a time still in its box, or it is another version of the file: the lock
    // and the new sign-in go on, and the error log says so
    for (const [how, take] of [['fails', () => { LK_FE.take = () => { throw new Error('take failed'); }; }], ['is another version', () => { LK_FE.take = 'old'; }], ['throws something with no words', () => { LK_FE.take = () => { throw Object.create(null); }; }]]) for (const away of [true, false]) {
      const at = 'the function form ' + how + ', sign-in ' + (away ? 'gone' : 'another one') + ': ';
      const p = await L.open(b, '#/functions/lantern', { who: 'bo', deviceMode: 'shared', extra, wait: 1800 });
      ok(await L.waitFor(p, () => !!document.querySelector('#fe-startT'), null, 15000).then(() => true, () => false), at + 'the form is open');
      const uid = await p.evaluate(() => LK_PREP.state.uid); await p.evaluate(take);
      const at0 = await lose(p, away).catch(e => ({ error: e.message.slice(0, 120) })); await run(p, 800);
      const s = await look(p), is = await p.evaluate(async () => ({ uid: LK_PREP.state.uid, now: ((await LK_PREP.book().ready()).auth.currentUser || {}).uid || '' }));
      ok(at0.locked && !at0.inside && !at0.authed && s.locked && !s.lantern, at + 'it still locks at the change ' + JSON.stringify([at0, s.locked]));
      ok(is.uid === is.now && is.uid !== uid, at + 'the new sign-in is taken ' + JSON.stringify([uid, is]));
      const said = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}));
      ok(said.some(x => x.kind === 'event' && x.msg === 'Typed time not kept' && !x.stack) && !/take failed/.test(JSON.stringify(said)), at + 'the error log has it, in fixed words only');
      if (away) await back(p); ok(await enter(p, 'bo'), at + 'and Bo is back with the PIN');
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // a cook reading a recipe keeps it
    {
      const p = await L.open(b, '#/r/laksa', { who: 'ann', deviceMode: 'shared', extra, wait: 1600 });
      const was = await p.evaluate(() => ({ h: location.hash, t: (document.querySelector('main h1, main h2') || {}).textContent || '' })), at0 = await lose(p, true); await run(p, 800);
      const s = await p.evaluate(() => ({ h: location.hash, t: (document.querySelector('main h1, main h2') || {}).textContent || '' }));
      ok(at0.locked && was.t && s.h === was.h && s.t === was.t, 'on a recipe: locked, and the recipe stays readable ' + JSON.stringify([was, s])); await p.context().close();
    }
    // a signal that only drops
    for (const who of ['ann', 'bo']) {
      const p = await L.open(b, who === 'bo' ? '#/fn' : '#/prep', { who, extra, wait: 1600 });
      for (let i = 0; i < 3; i++) { await p.context().setOffline(true); await run(p, 20000); await p.context().setOffline(false); await run(p, 5000); }
      await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, fb.auth.currentUser); }); await run(p, 800);
      const s = await look(p); ok(s.inside && !s.locked, who + ': the signal drops three times and the same sign-in is said again, nobody is locked ' + JSON.stringify({ locked: s.locked, hash: s.hash })); await p.context().close();
    }
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
