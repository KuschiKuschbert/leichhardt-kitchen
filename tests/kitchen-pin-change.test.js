// A device that forgets its kitchen PIN signs the last person out first (docs/device-sessions.md, Another kitchen PIN on
// this device). Before, Settings, "Use a different kitchen PIN on this device" cleared the PIN and left the person half
// signed in: after the new PIN was typed, Prep kept waiting with no name and no PIN box. Two made-up kitchens.
const fs = require('fs'), path = require('path');
const L = require('./lib');
const { R, ok } = L.results();
const NEXT = '4321', DAY = L.ymd(new Date(L.NOW)), old = (...x) => ['kitchens', L.PIN, ...x].join('/'), next = (...x) => ['kitchens', NEXT, ...x].join('/');
// Sam is the head chef in both kitchens. The new one has its own list, so a page that shows the old one is seen
function kitchens() {
  const a = L.seed(), cfg = a[old('config', 'main')], head = Object.assign({}, cfg, { headId: 'sam' }), x = {};
  x[old('config', 'main')] = head;
  const b = L.seed({ [old('config', 'main')]: head });
  Object.keys(b).forEach(k => { if (!/\/(items|lines)\//.test(k)) x[k.replace('kitchens/' + L.PIN + '/', 'kitchens/' + NEXT + '/')] = JSON.parse(JSON.stringify(b[k])); });
  x[next('days', DAY, 'items', 'n1')] = { text: 'New kitchen line', station: 'Larder', qty: '', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 60000, done: false, deleted: false };
  return x;
}
const BUTTON = '[data-act="stkpin"]';
const st = p => p.evaluate(() => { const s = LK_PREP.state, v = q => { const e = document.querySelector(q); return !!(e && e.getClientRects().length); };
  return { who: s.who, authed: s.authed, pin: s.pin, kept: localStorage.getItem('lk.prep.pin') || '', lsWho: localStorage.getItem('lk.prep.who') || '', sess: localStorage.getItem('lk.prep.sess') || '',
    google: !!window.__fakeUser, unsent: LK_PREP.unsent(), lock: !!LK_PREP.workLock(), kitchenPin: v('#p-pin'), names: v('.p-name'), pinBox: v('#pf1'), hash: location.hash, config: s.configState,
    text: (document.querySelector('#app') || document.body).innerText.slice(0, 300), toast: (document.querySelector('.p-toast-msg') || {}).textContent || '', ask: v('#lk-device-discard') }; });
const server = p => p.evaluate(() => __fake.dump());
async function begin(b, mode, o) {
  return L.open(b, '#/prep', Object.assign({ admin: true, who: 'sam', deviceMode: mode, extra: kitchens(), wait: 1500 }, o));
}
async function settings(p) { await p.evaluate(() => { location.hash = '#/settings'; }); await L.settle(p, 500); await L.setRow(p, 'kpin'); }
async function twice(p) { await p.click(BUTTON); await L.settle(p, 150); await p.click(BUTTON); await L.settle(p, 500); }
async function typeNew(p) { await p.fill('#p-pin', NEXT); await L.settle(p, 300); if (await p.$('[data-p="pin-go"]')) await p.click('[data-p="pin-go"]'); await L.settle(p, 1500); }
async function nameAndPin(p, id, pin) {
  await p.click('.p-name[data-id="' + id + '"]'); await p.waitForSelector('#pf1'); await p.fill('#pf1', pin);
  await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.configFull, null, 8000); await L.settle(p, 500);
}
async function run(name, f) { let p; try { await f(async (...a) => (p = await begin(...a))); if (p) ok(!p.errors.length, name + ': no browser errors ' + p.errors.join(' | ')); } catch (e) { ok(false, name + ': ' + String(e.message || e).split('\n')[0]); } if (p) await p.context().close(); }
// after the PIN is forgotten: nobody is signed in, and the only card is the kitchen PIN's
async function signedOut(p, name) {
  const s = await st(p);
  ok(!s.who && !s.authed && !s.lsWho && !s.sess && !s.lock, name + ': the person is signed out ' + JSON.stringify([s.who, s.authed, s.lsWho, s.sess, s.lock]));
  ok(!s.google, name + ': Google is signed out too');
  ok(!s.pin && !s.kept && s.kitchenPin && s.hash === '#/prep', name + ': the device has forgotten the kitchen PIN and asks for one ' + JSON.stringify([s.pin, s.kept, s.hash]));
}
async function fresh(p, name, who, pin) {
  await typeNew(p);
  let s = await st(p);
  ok(s.names && !s.pinBox && s.config === 'ok', name + ': after the new PIN the book asks who you are ' + JSON.stringify([s.names, s.pinBox, s.config, s.text.replace(/\s+/g, ' ').slice(0, 120)]));
  await nameAndPin(p, who, pin);
  if (await p.evaluate(() => location.hash) !== '#/prep') { await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 700); }
  s = await st(p);
  ok(s.who === who && s.pin === NEXT && /New kitchen line/.test(await p.innerText('#app')) && !/Slice onions/.test(await p.innerText('#app')), name + ': their own PIN opens the new kitchen\'s list');
}

(async () => {
  const b = await L.start();
  for (const mode of ['personal', 'shared']) for (const width of [390, 1280]) {
    const name = mode + ' ' + width;
    await run(name, async open => {
      const p = await open(b, mode, { width });
      ok((await st(p)).authed && (await st(p)).google, name + ': Sam is signed in, with Google');
      await settings(p); await twice(p);
      await signedOut(p, name);
      const d = await server(p);
      ok(!d[old('sessions', 'anon-test')] && !d[old('adminDevices', 'anon-test')], name + ': the old session and the admin grant are gone from the server');
      await fresh(p, name, mode === 'shared' ? 'bo' : 'sam', mode === 'shared' ? '3333' : '1111');
    });
  }
  // typed words are asked for first, with the question for a change of device
  for (const mode of ['personal', 'shared']) {
    const name = mode + ', typed words';
    await run(name, async open => {
      const p = await open(b, mode);
      await p.fill('#p-text', 'Half typed line'); await settings(p); await twice(p);
      let s = await st(p);
      ok(s.ask && s.authed && s.kept === L.PIN && /Changing this device signs you out\. Your unsaved changes will be discarded\./.test(await p.innerText('#lk-device-discard')), name + ': the question comes before anything goes');
      await p.click('#lk-device-discard [data-keep]'); await L.settle(p, 700);
      s = await st(p);
      ok(!s.ask && s.authed && s.google && s.kept === L.PIN && s.hash === '#/settings' && await p.evaluate(() => LK_PREP.state.text === 'Half typed line'), name + ': Keep working keeps the person, the PIN and the words');
      await L.setRow(p, 'kpin'); await L.settle(p, 4200); await twice(p);
      await p.click('#lk-device-discard [data-discard]'); await L.settle(p, 1200);
      await signedOut(p, name);
      ok(await p.evaluate(() => !LK_PREP.state.text && !document.querySelector('dialog[open]')), name + ': the words are gone and no window is left open');
      await fresh(p, name, mode === 'shared' ? 'bo' : 'sam', mode === 'shared' ? '3333' : '1111');
      ok(!JSON.stringify(await server(p)).includes('Half typed line'), name + ': the words are saved in neither kitchen');
    });
  }

  // a change not sent yet: the first tap says so, the second lets it go, and it never reaches the new kitchen. answer: what
  // the server says to it while the person is still signed in. late: what it says after the next person is in
  const line = (p, mute) => p.evaluate(m => { if (m) __fake.mute = /\/items\//; else __fake.mode = 'hold'; }, mute)
    .then(() => p.fill('#p-text', 'Line on its way')).then(() => p.keyboard.press('Enter')).then(() => L.waitFor(p, () => LK_PREP.unsent(), null, 4000));
  const found = async p => Object.entries(await server(p)).filter(([, v]) => v && v.text === 'Line on its way').map(([k, v]) => k.split('/')[1] + ' ' + (v.by || v.addedById));
  for (const mode of ['personal', 'shared']) for (const c of [{ say: 'it lands later', late: 'lands' }, { say: 'it is refused later', late: 'refused' }, { say: 'it never reaches the server', mute: true }]) {
    const name = mode + ', not sent, ' + c.say;
    await run(name, async open => {
      const p = await open(b, mode);
      await line(p, c.mute); await settings(p);
      await p.click(BUTTON); await L.settle(p, 200);
      let s = await st(p);
      const slip = () => p.evaluate(() => [...document.querySelectorAll('.p-toast, .plain-toast, [class*="toast"]')].map(e => e.textContent).join(' '));
      ok(/Not sent yet\. Wait until it is sent, or tap again to let it go\./.test(await slip()) && /Tap again: this device forgets the kitchen PIN/.test(await p.innerText(BUTTON)), name + ': the first tap says what waits');
      ok(s.authed && s.unsent && s.kept === L.PIN, name + ': and keeps the person, the change and the PIN');
      await p.click(BUTTON); await L.settle(p, 700);
      await signedOut(p, name);
      ok(!(await st(p)).unsent && !/Not sent yet/.test(await slip()), name + ': nothing waits on the device any more, and the slip is gone');
      await p.evaluate(m => { if (m) __fake.mute = null; else __fake.mode = 'ok'; }, !!c.mute);
      await fresh(p, name, mode === 'shared' ? 'bo' : 'sam', mode === 'shared' ? '3333' : '1111');
      if (c.late) await p.evaluate(l => { if (l === 'lands') __fake.release(); else __fake.failHeld('permission-denied'); }, c.late);
      await L.settle(p, 1200); await p.clock.runFor(400000); await L.settle(p, 500);
      s = await st(p);
      ok(s.authed && !s.lock && !s.unsent && s.who === (mode === 'shared' ? 'bo' : 'sam'), name + ': its late answer changes nothing for the person who is in now');
      const f = await found(p);
      ok(f.every(x => x === L.PIN + ' sam') && (!c.mute || !f.length), name + ': it is in the new kitchen for nobody, and in the old one only as its own person ' + JSON.stringify(f));
      ok(!/Line on its way/.test(await p.innerText('#app')), name + ': the new kitchen\'s list does not show it');
    });
  }
  // a change that went unsent between the two taps is said first too
  await run('unsent between the taps', async open => {
    const p = await open(b, 'shared');
    await settings(p); await p.click(BUTTON); await L.settle(p, 100);
    await p.evaluate(async () => { const book = LK_PREP.book(), fb = await book.ready(); __fake.mode = 'hold';
      book.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'days', LK_TIME.day(), 'items', 'late-one'), { text: 'Line on its way', station: 'Larder', done: false, deleted: false, addedBy: 'Sam', addedById: 'sam', addedAt: LK_TIME.now() }]]).catch(() => {}); });
    await L.waitFor(p, () => LK_PREP.unsent(), null, 3000);
    await p.click(BUTTON); await L.settle(p, 200);
    let s = await st(p);
    ok(s.authed && s.unsent && s.kept === L.PIN && /Tap again/.test(await p.innerText(BUTTON)), 'unsent between the taps: the second tap only says it');
    await p.click(BUTTON); await L.settle(p, 700);
    await signedOut(p, 'unsent between the taps');
  });
  // both at once: the slip, then the question, then the sign-out
  await run('typed words and a change not sent', async open => {
    const p = await open(b, 'personal');
    await line(p); await p.fill('#p-text', 'Half typed line'); await settings(p);
    await p.click(BUTTON); await L.settle(p, 200); await p.click(BUTTON); await L.settle(p, 400);
    ok((await st(p)).ask && (await st(p)).unsent, 'typed words and a change not sent: the question comes after the slip');
    await L.settle(p, 5000); await p.click('#lk-device-discard [data-discard]'); await L.settle(p, 1200);
    await signedOut(p, 'typed words and a change not sent');
  });

  // the screen locks while the question is open: it closes as Keep working, so nobody else can tap Discard
  await run('a lock behind the question', async open => {
    const p = await open(b, 'shared');
    await p.fill('#p-text', 'Half typed line'); await settings(p); await twice(p);
    ok((await st(p)).ask, 'a lock behind the question: the question is open');
    await p.clock.runFor(11 * 60000); await L.settle(p, 900);
    const s = await st(p);
    ok(!s.ask && s.lock && s.kept === L.PIN && s.lsWho === 'sam' && await p.evaluate(() => LK_PREP.blockedRecorder() === 'sam'), 'a lock behind the question: it closes, and the PIN and Sam\'s words are kept for Sam');
  });

  // the server refuses to end the old session or the admin grant, or never answers: the device goes on by itself
  for (const mode of ['personal', 'shared']) for (const how of ['refused', 'no answer']) {
    const name = mode + ', old session ' + how;
    await run(name, async open => {
      const p = await open(b, mode);
      await p.evaluate(h => { __fake[h === 'refused' ? 'deny' : 'mute'] = /^kitchens\/000000\/(sessions|adminDevices)\//; }, how);
      await settings(p); await twice(p);
      await signedOut(p, name);
      await fresh(p, name, mode === 'shared' ? 'bo' : 'sam', mode === 'shared' ? '3333' : '1111');
    });
  }

  // Google's own sign-out fails: the PIN is forgotten all the same, and nothing of the person opens without a PIN
  const auth = fs.readFileSync(path.join(__dirname, 'fake', 'firebase-auth.js'), 'utf8').replace(/export function signOut\(auth = getAuth\(\)\) \{/, m => m + " if (auth.app.name === 'kitchen-owner') return Promise.reject({ code: 'auth/internal-error' });");
  for (const mode of ['personal', 'shared']) {
    const name = mode + ', Google sign-out fails';
    await run(name, async open => {
      const p = await open(b, mode, { fakeSDK: { 'firebase-auth.js': auth } });
      await settings(p); await twice(p);
      let s = await st(p);
      ok(!s.who && !s.authed && !s.lsWho && !s.sess && !s.pin && !s.kept && s.kitchenPin, name + ': the person is signed out here and the kitchen PIN is forgotten');
      ok(/Sign-out could not finish\. Close this tab before handing over the device\./.test(await p.innerText('body')), name + ': Sign out\'s own slip says so');
      ok(s.google, name + ': (Google is still remembered by the browser here, as the case needs)');
      const shut = async when => {
        for (const page of ['#/admin', '#/chef', '#/prep', '#/manage', '#/settings', '#/']) {
          await p.evaluate(h => { location.hash = h; }, page); await L.settle(p, 500);
          const x = await p.evaluate(() => ({ access: LK_PREP.privateAccess(), authed: LK_PREP.state.authed, who: LK_PREP.state.who, level: LK_PREP.state.level, tab: !!document.querySelector('[data-p="atab"], .adm-nav, [data-act="stkpin"]'), old: /Slice onions|New kitchen line/.test(document.body.innerText) }));
          ok(!x.access && !x.authed && x.level !== 'owner' && !x.tab && !x.old, name + ', ' + when + ': ' + page + ' opens nothing without a PIN ' + JSON.stringify(x));
        }
      };
      await shut('straight away');
      await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 300);
      await p.reload(); await L.settle(p, 2500); await shut('after a reload');
      await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 500); await typeNew(p); s = await st(p);
      // a Google account the browser still remembers goes to its own person's PIN box, as after any Sign out that failed
      ok(!s.authed && s.pinBox && await p.locator('[data-p="who-change"]').count() > 0, name + ': the new PIN asks for the person\'s own PIN, with Not me'); await shut('with the new kitchen PIN');
      await p.reload(); await L.settle(p, 2500); await shut('with the new kitchen PIN, after a reload');
    });
  }
  // what the device keeps for sending later is the old kitchen's: a search that found nothing, cards opened, the counts of
  // yesterday and today, and the error log. None of it is sent to the next kitchen, under anybody's name
  for (const mode of ['personal', 'shared']) {
    const name = mode + ', kept for later';
    await run(name, async open => {
      const p = await open(b, mode), kept = () => p.evaluate(() => ['lk.miss', 'lk.views', 'lk.daily', 'lk.daily.out', 'lk.errlog'].filter(k => /old kitchen|oldkitchen|sashimi|"quick":\{"s":1,"t":7/i.test(localStorage.getItem(k) || '')));
      await settings(p); await p.click(BUTTON);
      await p.evaluate(day => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), id = LK_DATA.recipes[0].id;
        put('lk.miss', [{ q: 'old kitchen search', at: LK_TIME.now() }]); put('lk.views', { [id]: 3, sashimi: 1 });
        put('lk.daily.out', { tag: 'oldkitchen', day, sg: { quick: { s: 1, t: 7, d: 0 } }, pf: {} });
        LK_ERR.event('Old kitchen fault', 'Sam');
      }, L.ymd(new Date(L.NOW - 86400000)));
      ok((await kept()).join() === 'lk.miss,lk.views,lk.daily.out,lk.errlog', name + ': (all of it waits on the device before the second tap) ' + (await kept()).join());
      const used = () => p.evaluate(() => (JSON.parse(localStorage.getItem('lk.errlog') || 'null') || {}).madeEv || 0), was = await used();
      await p.click(BUTTON); await L.settle(p, 500);
      ok(was > 0 && await used() >= was, name + ': the log\'s allowance for the day stays ' + JSON.stringify([was, await used()]));
      ok(!(await kept()).length, name + ': none of it is left on the device ' + (await kept()).join());
      const before = Object.keys(await server(p)).filter(k => k.startsWith('kitchens/' + NEXT + '/views/')).length;
      await fresh(p, name, mode === 'shared' ? 'bo' : 'sam', mode === 'shared' ? '3333' : '1111');
      await p.clock.runFor(70000); await L.settle(p, 600);
      const d = await server(p), sent = Object.keys(d).filter(k => k.startsWith('kitchens/' + NEXT + '/') && /old kitchen|oldkitchen/i.test(k + JSON.stringify(d[k])));
      ok(!sent.length && Object.keys(d).filter(k => k.startsWith('kitchens/' + NEXT + '/views/')).length === before, name + ': none of it reaches the new kitchen ' + sent.join());
    });
  }
  // today's counts are kept in the page as well as on the device, and are sent tomorrow
  await run('today\'s counts', async open => {
    const p = await open(b, 'personal'), day = () => p.evaluate(() => JSON.parse(localStorage.getItem('lk.daily') || 'null'));
    const was = await day();
    ok(was && was.tag, 'today\'s counts: (this device is counting)');
    await settings(p); await twice(p); await fresh(p, 'today\'s counts', 'sam', '1111');
    const is = await day();
    ok(!is || is.tag !== was.tag, 'today\'s counts: the new kitchen starts its own');
  });

  // the suggestions: a read the old kitchen answers late, or never, does not hold up the new kitchen's nor fill it
  const list = (kitchen, text) => ({ ['kitchens/' + kitchen + '/summary/learned']: { day: DAY, items: [{ id: text.toLowerCase().replace(/ /g, '-'), text, uses: 9, dow: {} }], at: L.NOW },
    ['kitchens/' + kitchen + '/summary/ordlearned']: { day: DAY, items: [{ id: text.toLowerCase().replace(/ /g, '-'), text, uses: 9, dow: {}, qtys: {} }], at: L.NOW },
    ['kitchens/' + kitchen + '/sections/x1']: { name: text, uses: 3, lastUsed: L.NOW, lastBy: 'sam', hidden: false } });
  // __holdRead = /regex/: a read of a path that matches waits for __letRead()
  const slow = fs.readFileSync(path.join(__dirname, 'fake', 'firebase-firestore.js'), 'utf8').replace(/export function (getDocs?)\(ref\) \{/g, (m, n) => m + " if (!window.__letting && window.__holdRead && window.__holdRead.test(key(ref.path))) return new Promise(r => (window.__heldReads = window.__heldReads || []).push(r)).then(() => { window.__letting = true; try { return " + n + "(ref); } finally { window.__letting = false; } });");
  const know = p => p.evaluate(() => { const s = LK_PREP.state, t = a => (a || []).map(x => x.text || x.name).join(); return { prep: t(s.learned), orders: t(s.ordLearned), sections: t(s.sections) }; });
  const all = (k, re) => re.test(k.prep) && re.test(k.orders) && re.test(k.sections), any = (k, re) => re.test(k.prep + k.orders + k.sections);
  const orders = async p => { for (const h of ['#/orders', '#/prep']) { await p.evaluate(x => { location.hash = x; }, h); await L.settle(p, 900); } };
  const both = () => Object.assign(kitchens(), list(L.PIN, 'Old kitchen usual'), list(NEXT, 'New kitchen usual'));
  await run('suggestions asked for before', async open => {
    const name = 'suggestions asked for before', p = await open(b, 'personal', { extra: both(), fakeSDK: { 'firebase-firestore.js': slow }, init: () => { window.__holdRead = /^kitchens\/000000\/(summary\/(ord)?learned|sections)$/; } });
    await orders(p);
    ok(await p.evaluate(() => (window.__heldReads || []).length) === 3, name + ': (the old kitchen has not answered its three reads) ' + await p.evaluate(() => (window.__heldReads || []).length));
    await settings(p); await twice(p); await fresh(p, name, 'sam', '1111'); await orders(p);
    let k = await know(p);
    ok(all(k, /New kitchen usual/) && !any(k, /Old kitchen usual/), name + ': the new kitchen\'s own are there, with the old answers still out ' + JSON.stringify(k));
    await p.evaluate(() => { window.__holdRead = null; window.__heldReads.splice(0).forEach(f => f()); }); await L.settle(p, 800); await orders(p);
    k = await know(p);
    ok(all(k, /New kitchen usual/) && !any(k, /Old kitchen usual/), name + ': and the old answers, when they come, change nothing ' + JSON.stringify(k));
  });
  await run('suggestions already there', async open => {
    const name = 'suggestions already there', p = await open(b, 'personal', { extra: both(), fakeSDK: { 'firebase-firestore.js': slow } });
    await orders(p);
    ok(all(await know(p), /Old kitchen usual/), name + ': (the old kitchen\'s are there first) ' + JSON.stringify(await know(p)));
    await p.evaluate(() => { window.__holdRead = /^kitchens\/4321\/(summary\/(ord)?learned|sections)$/; });
    await settings(p); await twice(p); await fresh(p, name, 'sam', '1111'); await orders(p);
    ok(!any(await know(p), /Old kitchen usual/), name + ': none of them shows while the new kitchen has not answered ' + JSON.stringify(await know(p)));
    await p.evaluate(() => { window.__holdRead = null; window.__heldReads.splice(0).forEach(f => f()); }); await L.settle(p, 800);
    ok(all(await know(p), /New kitchen usual/), name + ': then its own are there ' + JSON.stringify(await know(p)));
  });

  // a phone that has the new Settings with an older prep book, or an older device card: the PIN is forgotten all the same
  for (const part of ['forgetWaits', 'discard']) await run('without ' + part, async open => {
    const p = await open(b, 'personal');
    if (part === 'discard') await p.fill('#p-text', 'Half typed line');
    await p.evaluate(x => { delete LK_PREP[x]; delete LK_DEVICE[x]; }, part);
    await settings(p); await p.click(BUTTON); await L.settle(p, 150);
    ok(/Tap again: this device forgets the kitchen PIN/.test(await p.innerText(BUTTON)) && (await st(p)).kept === L.PIN, 'without ' + part + ': the first tap still asks for a second');
    await p.click(BUTTON); await L.settle(p, 700);
    await signedOut(p, 'without ' + part);
  });
  // the same slip when a change not sent was let go first
  for (const mode of ['personal', 'shared']) await run(mode + ', let go, Google sign-out fails', async open => {
    const name = mode + ', let go, Google sign-out fails', p = await open(b, mode, { fakeSDK: { 'firebase-auth.js': auth } });
    await line(p, true); await settings(p); await twice(p);
    const s = await st(p);
    ok(!s.who && !s.authed && !s.pin && !s.kept && !s.lock && s.kitchenPin && s.google, name + ': signed out here, the PIN forgotten, Google still remembered');
    ok(/Sign-out could not finish\. Close this tab before handing over the device\./.test(await p.innerText('body')), name + ': Sign out\'s own slip says so');
  });
  // a second tab of the book: it is signed out with the first, as by any Sign out, and follows to the new kitchen by itself
  // (peer: the stand-in's server is one for both tabs)
  const peer = fs.readFileSync(path.join(__dirname, 'fake', 'firebase-firestore.js'), 'utf8') + "\nwindow.addEventListener('storage', e => { if (e.key === KEY) { store = load(); notify(); } });\n";
  for (const mode of ['personal', 'shared']) await run(mode + ', two tabs', async open => {
    const name = mode + ', two tabs', p = await open(b, mode, { fakeSDK: { 'firebase-firestore.js': peer } }), q = await p.context().newPage(), errors = []; q.on('pageerror', e => errors.push(e.message));
    await q.goto(p.url()); await L.settle(q, 1300);
    if (await q.$('#pf1')) { await q.fill('#pf1', '1111'); await L.settle(q, 1200); }
    await q.evaluate(() => { location.hash = '#/prep'; }); await L.settle(q, 700);
    ok(/Slice onions/.test(await q.innerText('#app')), name + ': (the other tab is on the old kitchen\'s list)');
    let loads = 0; q.on('load', () => loads++); await p.evaluate(() => { window.__mark = 1; });
    await p.bringToFront(); await settings(p); await twice(p); await L.settle(q, 700);
    let s = await st(q);
    ok(!s.who && !s.authed && !s.pin && s.kitchenPin && !/Slice onions/.test(await q.innerText('#app')), name + ': the other tab is signed out too and asks for the kitchen PIN ' + JSON.stringify([s.who, s.authed, s.pin, s.kitchenPin]));
    await typeNew(p); await L.settle(q, 1500); s = await st(q);
    ok(s.pin === NEXT && s.kept === NEXT && s.config === 'ok' && (s.names || s.pinBox) && !s.authed, name + ': with the new PIN typed in the first it asks who you are for the new kitchen ' + JSON.stringify([s.pin, s.kept, s.config, s.names, s.pinBox]));
    await q.bringToFront(); if (!s.pinBox) await nameAndPin(q, 'sam', '1111');
    if (await q.evaluate(() => location.hash) !== '#/prep') { await q.evaluate(() => { location.hash = '#/prep'; }); } await L.settle(q, 700);
    ok(/New kitchen line/.test(await q.innerText('#app')) && !/Slice onions/.test(await q.innerText('#app')), name + ': and opens its list with a PIN of their own');
    ok(loads === 2 && await p.evaluate(() => window.__mark === 1), name + ': it loaded once for each of the two changes, the first tab never ' + loads);
    await L.settle(q, 21000); ok(loads === 2, name + ': and not again after that');
    const logged = Object.entries(await server(p)).filter(([k, v]) => k.startsWith('kitchens/' + NEXT + '/errors/') && /Signed out|Lock screen/.test(v.msg)).map(([, v]) => v.msg + ' ' + v.stack);
    ok(!logged.length && !/Signed out|Lock screen/.test(await q.evaluate(() => localStorage.getItem('lk.errlog') || '')), name + ': the other tab writes nothing about the old person in the log ' + logged.join());
    ok(!errors.length, name + ': no browser errors in the other tab ' + errors.join(' | '));
  });
  /* The second tab writes the old kitchen's log back after the first has cleared it (docs/error-log.md, Another kitchen).
     The order is forced, not raced: late: its write reads the phone as it was before the change; name: it is still on the
     old kitchen when it logs one more; old: its copy has no mark, as a tab on the older book writes it, and the first tab
     does the sending; full: the phone has room for the new mark only once the log is gone; blocked: the new mark cannot
     be stored at all. What counts is what reaches the new kitchen's error records. */
  const LOG = 'lk.errlog', errors = async (p, kitchen) => Object.entries(await server(p)).filter(([k]) => k.startsWith('kitchens/' + kitchen + '/errors/')).map(([, v]) => v.msg + ' ' + v.stack);
  const stored = p => p.evaluate(k => localStorage.getItem(k) || '', LOG), hold = p => p.evaluate(() => { window.__mark = 1; window.__up = lkServerUp; lkServerUp = () => Promise.resolve(false); });
  const release = p => p.evaluate(() => { lkServerUp = window.__up; window.dispatchEvent(new Event('online')); });
  async function second(p) {
    const q = await p.context().newPage(); await q.goto(p.url()); await L.settle(q, 1300);
    if (await q.$('#pf1')) { await q.fill('#pf1', '1111'); await L.settle(q, 1200); }
    return q;
  }
  async function enter(p) {
    if (await p.$('#pf1')) { await p.fill('#pf1', '1111'); await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.configFull, null, 8000); } else await nameAndPin(p, 'sam', '1111');
  }
  // what the device had saved as its kitchen PIN each time a new mark was made on this page
  const marks = p => p.evaluate(() => {
    window.__marks = []; const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === 'lk.err.mark') __marks.push(localStorage.getItem('lk.prep.pin') || ''); return set.call(this, k, v); };
  });
  // a note made now is sent, and the new kitchen's records are read once two more sends have had their time
  async function arrives(p, kitchen = NEXT) {
    await p.evaluate(() => { LK_ERR.event('New kitchen note', 'plain words'); LK_ERR.flush(); });
    await L.waitFor(p, k => Object.keys(__fake.dump()).some(x => x.startsWith(k) && __fake.dump()[x].msg === 'New kitchen note'), 'kitchens/' + kitchen + '/errors/', 15000).catch(() => {});
    await L.settle(p, 11000);
    return errors(p, kitchen);
  }
  for (const how of ['late', 'name', 'old', 'full', 'blocked']) await run('two tabs, the old log written back, ' + how, async open => {
    const name = 'two tabs, the old log written back, ' + how, p = await open(b, 'personal', { fakeSDK: { 'firebase-firestore.js': peer } }), q = await second(p);
    await q.evaluate(k => { location.hash = '#/prep'; LK_ERR.event('Signed out', 'Sam (head). Handed over.'); const s = JSON.parse(localStorage.getItem(k)); s.dropped = 7; localStorage.setItem(k, JSON.stringify(s)); }, LOG);
    const before = await q.evaluate(() => Object.assign({}, localStorage));
    if (how === 'old') { const s = JSON.parse(before[LOG]); delete s.mark; before[LOG] = JSON.stringify(s); }
    ok(/Sam \(head\)/.test(before[LOG]), name + ': (the second tab holds a note with the old name)');
    await hold(q);   // it cannot load again yet
    await p.bringToFront(); await settings(p);
    if (how === 'full' || how === 'blocked') await p.evaluate(([how, k]) => {
      const set = window.__set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, v) { if (key === 'lk.err.mark' && (how === 'blocked' || this.getItem(k) !== null)) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, key, v); };
    }, [how, LOG]);
    await twice(p); await L.settle(q, 700);
    if (how === 'full' || how === 'blocked') await p.evaluate(() => { Storage.prototype.setItem = window.__set; });
    // the second tab can write its copy back before it has heard of the change: under the old mark, which no tab reads
    const kept = JSON.parse(await stored(p) || '{}'), mark = await p.evaluate(() => localStorage.getItem('lk.err.mark') || '');
    ok((await st(p)).kept === '' && (kept.mark && kept.mark !== mark || !/Sam \(head\)/.test(JSON.stringify(kept))), name + ': (the first tab has forgotten the kitchen PIN and cleared the log, or only an old-mark copy is there) ' + JSON.stringify([kept.mark, mark]));
    // with nowhere to keep a new mark, the counts go with the log (docs/error-log.md)
    if (how !== 'blocked') { const s = JSON.parse(await stored(p) || '{}'); ok(s.dropped === 7, name + ': this device\'s counts for the day stay ' + s.dropped); }
    await typeNew(p); await L.settle(q, 700);
    ok(await q.evaluate(() => window.__mark === 1), name + ': (the second tab is still the old page)');
    await q.evaluate(({ how, before, LOG }) => {
      if (how === 'old') return localStorage.setItem(LOG, before[LOG]);
      // the phone as this tab last saw it: every lk.err key together, for this one write
      const get = Storage.prototype.getItem;
      if (how !== 'name') Storage.prototype.getItem = function (k) { return /^lk\.err/.test(k) ? (k in before ? before[k] : null) : get.call(this, k); };
      try { LK_ERR.event(how === 'name' ? 'Signed out' : 'Live list not stopped', how === 'name' ? 'Sam (head). Tapped Sign out.' : ''); } finally { Storage.prototype.getItem = get; }
    }, { how, before, LOG });
    if (how !== 'name') ok(/Sam \(head\)/.test(await stored(q)), name + ': (the old log is back on the device)');
    let s = p;
    if (how !== 'old') {
      s = q; await release(q);
      await L.waitFor(q, pin => !window.__mark && window.LK_PREP && LK_PREP.state.pin === pin, NEXT, 8000); await L.settle(q, 1500);
    }
    await s.bringToFront(); await enter(s);
    const got = await arrives(s);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': a note made in the new kitchen reaches its error records');
    ok(!got.some(x => /Sam|Signed out|Live list/.test(x)), name + ': nothing of the old kitchen does ' + JSON.stringify(got));
    ok(!/Sam \(head\)/.test(await stored(s)), name + ': and the old name is off the device');
  });
  // two tabs on the kitchen PIN card: the second, never loaded again, types another kitchen's PIN over the first's
  await run('two tabs on the kitchen PIN', async open => {
    const name = 'two tabs on the kitchen PIN', THIRD = '8642', three = kitchens();   // the card takes 4 digits
    Object.keys(three).filter(k => k.startsWith('kitchens/' + NEXT + '/')).forEach(k => { three[k.replace(NEXT, THIRD)] = JSON.parse(JSON.stringify(three[k])); });
    const p = await open(b, 'personal', { noPin: true, who: '', admin: false, extra: three, fakeSDK: { 'firebase-firestore.js': peer } });
    const q = await p.context().newPage(); await q.goto(p.url()); await L.settle(q, 1300); await hold(q);
    await p.bringToFront(); await typeNew(p);
    await p.evaluate(() => { LK_ERR.event('Signed out', 'Sam (head). Handed over.'); });
    ok((await st(p)).kept === NEXT && /Handed over/.test(await stored(p)) && await q.evaluate(() => window.__mark === 1 && !!document.querySelector('#p-pin')), name + ': (a note of the first kitchen waits, and the second tab still asks for a PIN)');
    await q.bringToFront(); await marks(q); await q.fill('#p-pin', THIRD); await L.settle(q, 1500); await enter(q);
    ok((await st(q)).kept === THIRD, name + ': (the second tab is in the other kitchen)');
    const at = await q.evaluate(() => window.__marks);
    ok(at.length === 1 && at[0] === THIRD, name + ': the new PIN is saved before the new mark, so no tab takes it on the old one ' + JSON.stringify(at));
    const got = await arrives(q, THIRD);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': a note made there reaches its error records');
    ok(!got.some(x => /Handed over/.test(x)), name + ': the first kitchen\'s note does not ' + JSON.stringify(got));
  });
  // a send still on its way at the change lands after the new kitchen has logged the same thing
  await run('a send on its way at the change', async open => {
    const name = 'a send on its way at the change', p = await open(b, 'personal', { fakeSDK: { 'firebase-firestore.js': peer } });
    await p.evaluate(() => { LK_ERR.setSender(() => new Promise(done => { window.__done = window.__done || done; })); LK_ERR.event('Live list not stopped'); LK_ERR.flush(); });
    ok(await p.evaluate(() => !!window.__done), name + ': (the send is waiting)');
    await settings(p); await twice(p);
    await p.evaluate(() => { LK_ERR.event('Live list not stopped'); window.__done(); }); await L.settle(p, 500);
    await typeNew(p);
    const q = await second(p); await q.bringToFront(); if (!(await q.evaluate(() => LK_PREP.privateAccess()))) await enter(q);
    const got = await arrives(q);
    ok(got.some(x => /^Live list not stopped/.test(x)), name + ': the new kitchen\'s own note still reaches its records ' + JSON.stringify(got));
  });
  /* A page whose mark is old takes the current one when it next logs or sends, if it runs on the PIN the device has saved.
     Three ways there, none with a reload. */
  await run('two tabs, the same PIN again', async open => {
    const name = 'two tabs, the same PIN again', p = await open(b, 'personal', { fakeSDK: { 'firebase-firestore.js': peer } }), q = await second(p);
    await q.evaluate(() => { LK_ERR.event('Signed out', 'Sam (head). Handed over.'); });
    await hold(q);
    // what the first tab does when it leaves the kitchen and takes the same PIN again (the card takes only 4 digits, not the stand-in's 6)
    await p.evaluate(pin => { localStorage.removeItem('lk.prep.who'); localStorage.removeItem('lk.prep.sess'); localStorage.removeItem('lk.prep.pin'); LK_ERR.leave(); localStorage.setItem('lk.prep.pin', pin); }, L.PIN);
    await L.settle(q, 1500);
    ok(await q.evaluate(pin => window.__mark === 1 && LK_PREP.state.pin === pin, L.PIN), name + ': (the second tab has not loaded again, and is on that PIN)');
    await q.bringToFront(); await enter(q);
    const got = await arrives(q, L.PIN);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': its next note is kept and sent');
    ok(!got.some(x => /Handed over/.test(x)), name + ': without what it noted before the change ' + JSON.stringify(got));
  });
  await run('a mark from a tab this one never heard', async open => {
    const name = 'a mark from a tab this one never heard', p = await open(b, 'personal');
    await p.evaluate(() => { localStorage.setItem('lk.err.mark', '1another'); });   // no storage event reaches the page that writes
    const got = await arrives(p, L.PIN);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': the next note is kept and sent');
    await p.evaluate(() => { localStorage.setItem('lk.err.mark', '1more'); localStorage.setItem('lk.prep.pin', '9999'); LK_ERR.event('Live list not stopped'); LK_ERR.flush(); });
    await L.settle(p, 11000);
    ok(!/Live list not stopped/.test(await stored(p)) && !(await errors(p, L.PIN)).some(x => /Live list/.test(x)), name + ': on another PIN than the saved one nothing is kept or sent');
  });
  await run('a second PIN card', async open => {
    const name = 'a second PIN card', p = await open(b, 'personal', { noPin: true, who: '', admin: false, fakeSDK: { 'firebase-firestore.js': peer } });
    const q = await p.context().newPage(); await q.goto(p.url()); await L.settle(q, 1300);
    await p.evaluate(() => { LK_ERR.leave(); });   // the mark changes while the second tab still asks for a PIN
    await q.bringToFront(); await q.fill('#p-pin', NEXT); await L.settle(q, 1500); await enter(q);
    const got = await arrives(q);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': once it takes the kitchen PIN its notes are kept and sent');
  });
  // a phone with room for the mark but not for noting a send: what this page sent it does not send again
  await run('a nearly full phone', async open => {
    const name = 'a nearly full phone', ID = DAY + '_aaaaaaaaaaaa';
    // 64 characters are free for the book's own keys from the moment the page starts its log
    const init = "if (!sessionStorage.getItem('zz.once')) { sessionStorage.setItem('zz.once', '1'); const set = Storage.prototype.setItem, size = () => Object.keys(localStorage).filter(k => k.startsWith('lk.')).reduce((n, k) => n + k.length + localStorage.getItem(k).length, 0); let most = 0; Storage.prototype.setItem = function (k, v) { if (this === localStorage && k.startsWith('lk.')) { if (!most && k === 'lk.err.mark') most = size() + 64; const had = this.getItem(k); if (most && size() + String(v).length - (had === null ? -k.length : had.length) > most) throw new DOMException('full', 'QuotaExceededError'); } return set.call(this, k, v); }; localStorage.removeItem('lk.err.mark'); set.call(localStorage, 'lk.errlog', JSON.stringify({ day: '" + DAY + "', sends: 0, made: 0, dropped: 0, list: { '" + ID + "': { day: '" + DAY + "', fp: 'aaaaaaaaaaaa', kind: 'event', msg: 'Waiting note', src: '', stack: '', page: '', n: 1, sent: 0, at: 0, last: 1, fails: 0 } } })); }";
    const p = await open(b, 'personal', { init }), sent = async () => Object.entries(await server(p)).filter(([k, v]) => k.startsWith(old('errors') + '/') && v.msg === 'Waiting note').map(([, v]) => v.n);
    for (let i = 0; i < 3; i++) { await p.evaluate(() => LK_ERR.flush()); await L.settle(p, 400); }
    await L.settle(p, 16000);
    const noted = await p.evaluate(([k, id]) => (JSON.parse(localStorage.getItem(k)).list[id] || {}).sent, [LOG, ID]);
    ok(noted === 0, name + ': (the phone had no room to note the send) ' + noted);
    ok((await sent()).join() === '1', name + ': it is sent once ' + JSON.stringify(await sent()));
  });
  // a tab whose mark is old can be the one that changes the kitchen: the day's counts are the phone's, not its own
  await run('a change made by a tab left behind', async open => {
    const name = 'a change made by a tab left behind', p = await open(b, 'personal');
    const got = await p.evaluate(k => {
      LK_ERR.event('Live list not stopped'); const s = JSON.parse(localStorage.getItem(k)); s.dropped = 7; localStorage.setItem(k, JSON.stringify(s));
      localStorage.setItem('lk.err.mark', '1another'); localStorage.setItem('lk.prep.pin', '9999'); LK_ERR.leave();
      const after = JSON.parse(localStorage.getItem(k) || '{}'); return [after.dropped, Object.keys(after.list || {}).length];
    }, LOG);
    ok(got.join() === '7,0', name + ': the counts stay and the entries go ' + JSON.stringify(got));
  });
  // a PIN the server refuses takes what waits with it: the next one typed can be another kitchen's
  await run('a refused PIN', async open => {
    const name = 'a refused PIN', p = await open(b, 'personal', { noPin: true, who: '', admin: false });
    await p.evaluate(() => {
      const e = document.querySelector('#p-pin'); e.value = '9999'; e.dispatchEvent(new Event('input', { bubbles: true }));
      LK_ERR.event('Signed out', 'Sam (head). Handed over.');
    });
    await L.settle(p, 1500);
    ok((await st(p)).config === 'badpin' && (await st(p)).kept === '', name + ': (the PIN is refused and leaves the device)');
    await typeNew(p); await enter(p);
    const got = await arrives(p);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': a note made in the kitchen typed next reaches its records');
    ok(!got.some(x => /Handed over/.test(x)), name + ': what waited before it does not ' + JSON.stringify(got));
  });
  /* A shared screen with Sam's name tapped, and the server refuses the kitchen PIN it has. The name and the idle timer stay
     on the page, so its lock must not write that name into the log the next kitchen reads: with no kitchen PIN, and with
     the next one typed while the last kitchen's names are still all the page has. */
  for (const when of ['with no kitchen PIN', 'before the next kitchen\'s names']) await run('a lock after a refused PIN, ' + when, async open => {
    // the last kitchen's person has another name, so it is told apart from the next kitchen's Sam
    const name = 'a lock after a refused PIN, ' + when, two = kitchens(), cfg = two[old('config', 'main')];
    two[old('config', 'main')] = Object.assign({}, cfg, { people: cfg.people.map(x => x.id === 'sam' ? Object.assign({}, x, { name: 'Olive' }) : x) });
    const p = await open(b, 'shared', { noTok: true, admin: false, extra: two });
    ok(await p.evaluate(() => LK_PREP.state.who === 'sam' && !LK_PREP.state.authed && !!document.querySelector('#pf1')), name + ': (a name is tapped, the PIN box shows)');
    await p.evaluate(() => { __fake.denyListen = /^kitchens\/000000\//; const k = 'kitchens/000000/login/roster'; __fake.write(k, __fake.dump()[k]); });
    await L.settle(p, 1500);
    ok((await st(p)).config === 'badpin' && (await st(p)).kept === '', name + ': (the PIN is refused and leaves the device)');
    const lock = () => p.evaluate(() => { localStorage.setItem('lk.prep.seen', String(Date.now() - 3600000)); window.dispatchEvent(new Event('lk-clock')); });
    if (when === 'with no kitchen PIN') await lock();
    else {
      await p.evaluate(k => { __fake.cold = new RegExp('^kitchens/' + k + '/'); }, NEXT);   // no answer for the next kitchen yet
      await typeNew(p); await lock();
    }
    await L.settle(p, 500);
    ok(await p.evaluate(() => LK_PREP.state.privacyLocked === true), name + ': (the screen locked)');
    if (when === 'with no kitchen PIN') await typeNew(p); else await p.evaluate(() => __fake.warm());
    await L.settle(p, 1500);
    if (!await p.$('#pf1')) await p.click('text=Try again');
    await enter(p);
    const got = await arrives(p);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': a note made in the new kitchen reaches its records');
    ok(!got.some(x => /Olive|Lock screen/.test(x)), name + ': the last kitchen\'s name and lock do not ' + JSON.stringify(got));
  });
  /* Storage that cannot be read (blocked): no other tab can write there, so the log stays in the page and is sent from it,
     as before the mark. Only the log's own keys are blocked here, so that a person can still sign in. */
  await run('the log cannot be read from storage', async open => {
    const name = 'the log cannot be read from storage';
    const init = "for (const f of ['getItem', 'setItem', 'removeItem']) { const g = Storage.prototype[f]; Storage.prototype[f] = function (k) { if (this === localStorage && /^lk\\.err/.test(k)) throw new DOMException('blocked', 'SecurityError'); return g.apply(this, arguments); }; }";
    const p = await open(b, 'personal', { init });
    let got = await arrives(p, L.PIN);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': a note reaches the kitchen\'s records ' + JSON.stringify(got));
    await settings(p);
    await p.evaluate(() => { LK_ERR.event('Old kitchen note', 'Sam (head)'); });
    await twice(p);
    ok((await st(p)).kept === '' && !(await errors(p, L.PIN)).some(x => /^Old kitchen note/.test(x)), name + ': (the kitchen PIN is forgotten with a note still waiting)');
    await typeNew(p); await enter(p);
    got = await arrives(p);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': a note made in the next kitchen reaches its records');
    ok(!got.some(x => /Old kitchen|Sam/.test(x)), name + ': the one that waited does not ' + JSON.stringify(got));
  });
  // what a page remembers as sent is only for what the phone could not note: another tab may empty the list meanwhile
  await run('the list emptied by another tab', async open => {
    const name = 'the list emptied by another tab', p = await open(b, 'personal'), n = async () => (await errors(p, L.PIN)).length && Object.entries(await server(p)).filter(([k, v]) => k.startsWith(old('errors') + '/') && v.msg === 'Live list not stopped').map(([, v]) => v.n).join();
    await p.evaluate(() => { LK_ERR.event('Live list not stopped'); LK_ERR.flush(); }); await L.settle(p, 7000);
    ok(await n() === '1', name + ': (the note is sent) ' + await n());
    await p.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.list = {}; localStorage.setItem(k, JSON.stringify(s)); LK_ERR.event('Live list not stopped'); LK_ERR.flush(); }, LOG);
    await L.settle(p, 12000);
    ok(await n() === '2', name + ': the same note made again is sent again ' + await n());
  });
  // no room for a mark from the start: the old tab has none, and after the change the phone has none either
  await run('no room for a mark before or at the change', async open => {
    const name = 'no room for a mark before or at the change';
    const init = "const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'lk.err.mark' && localStorage.getItem('zz.room') !== '1') throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; if (localStorage.getItem('zz.room') !== '1') localStorage.removeItem('lk.err.mark');";
    const p = await open(b, 'personal', { init, fakeSDK: { 'firebase-firestore.js': peer } }), q = await second(p);
    await hold(q); await p.bringToFront(); await settings(p); await twice(p); await typeNew(p); await L.settle(q, 900);
    ok(await q.evaluate(pin => window.__mark === 1 && LK_PREP.state.pin === pin && !localStorage.getItem('lk.err.mark'), L.PIN), name + ': (the second tab is still on the old kitchen, and there is no mark)');
    await q.evaluate(() => { localStorage.setItem('zz.room', '1'); LK_ERR.event('Signed out', 'Sam (head). Tapped Sign out.'); });   // room again
    await p.close();   // the first tab would empty the list as it takes a mark: a tab opened now reads what the phone has
    const r = await second(p); await enter(r);
    const got = await arrives(r);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': a note made in the new kitchen reaches its error records');
    ok(!got.some(x => /Tapped Sign out/.test(x)), name + ': the old tab\'s note does not ' + JSON.stringify(got));
  });
  await run('a tab that started with no room takes a mark', async open => {
    const name = 'a tab that started with no room takes a mark', ID = DAY + '_aaaaaaaaaaaa';
    const init = "if (!sessionStorage.getItem('zz.once')) { sessionStorage.setItem('zz.once', '1'); window.__noMark = true; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'lk.err.mark' && window.__noMark) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; localStorage.removeItem('lk.err.mark'); }";
    const p = await open(b, 'personal', { init });
    ok(await p.evaluate(() => !localStorage.getItem('lk.err.mark')), name + ': (it has no mark)');
    // room again, and another tab has stored a mark and a note under it
    await p.evaluate(([k, id, day]) => {
      window.__noMark = false; localStorage.setItem('lk.err.mark', '1other');
      localStorage.setItem(k, JSON.stringify({ day, sends: 0, made: 1, dropped: 0, mark: '1other', list: { [id]: { day, fp: 'aaaaaaaaaaaa', kind: 'event', msg: 'Waiting note', src: '', stack: '', page: '', n: 1, sent: 0, at: 0, last: 1, fails: 0 } } }));
      LK_ERR.event('Live list not stopped'); LK_ERR.flush();
    }, [LOG, ID, DAY]);
    await L.settle(p, 12000);
    const got = await errors(p, L.PIN);
    ok(got.some(x => /^Live list not stopped/.test(x)), name + ': its own note is sent');
    ok(got.some(x => /^Waiting note/.test(x)), name + ': the note already stored under that mark is sent too ' + JSON.stringify(got));
  });
  /* Stopping the old kitchen's lists can log a note ("Live list not stopped"): that is the old kitchen's, not the next
     one's. No list is still open at that step today, so the note is forced there, as the guides are forgotten after them. */
  await run('a note while the old lists stop', async open => {
    const name = 'a note while the old lists stop', p = await open(b, 'personal');
    await settings(p); await marks(p);
    await p.evaluate(() => {
      const gone = Storage.prototype.removeItem;
      Storage.prototype.removeItem = function (k) { gone.call(this, k); if (k === 'lk.guides') LK_ERR.event('Live list not stopped'); };
    });
    await twice(p);
    const s = await stored(p);
    ok((await st(p)).kept === '' && !/Live list not stopped/.test(s), name + ': it is not kept for the next kitchen ' + s);
    const at = await p.evaluate(() => window.__marks);
    ok(at.length === 1 && at[0] === '', name + ': the old PIN is gone from the device before the new mark is made ' + JSON.stringify(at));
  });
  // a phone with no room for the mark sends nothing it kept: it could not be noted as sent, so it would go again and again
  await run('no room for the mark', async open => {
    const name = 'no room for the mark', ID = DAY + '_aaaaaaaaaaaa';
    const init = "if (!sessionStorage.getItem('zz.once')) { sessionStorage.setItem('zz.once', '1'); window.__noMark = true; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'lk.err.mark' && window.__noMark) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; localStorage.removeItem('lk.err.mark'); localStorage.setItem('lk.errlog', JSON.stringify({ day: '" + DAY + "', sends: 0, made: 0, dropped: 0, list: { '" + ID + "': { day: '" + DAY + "', fp: 'aaaaaaaaaaaa', kind: 'event', msg: 'Waiting note', src: '', stack: '', page: '', n: 1, sent: 0, at: 0, last: 1, fails: 0 } } })); }";
    const p = await open(b, 'personal', { init }), waiting = async () => Object.entries(await server(p)).filter(([k, v]) => k.startsWith(old('errors') + '/') && v.msg === 'Waiting note').map(([, v]) => v.n);
    for (let i = 0; i < 3; i++) { await p.evaluate(() => LK_ERR.flush()); await L.settle(p, 400); }
    await L.settle(p, 12000);
    ok(await p.evaluate(() => window.__noMark === true && !localStorage.getItem('lk.err.mark')) && !(await waiting()).length, name + ': nothing is sent while the mark cannot be stored ' + JSON.stringify(await waiting()));
    await p.evaluate(() => { window.__noMark = false; LK_ERR.flush(); }); await L.settle(p, 12000);
    ok((await waiting()).join() === '1', name + ': with room again it is sent once ' + JSON.stringify(await waiting()));
  });
  // a change not sent yet in the second tab stays there for its own person, on the kitchen it was made in
  await run('two tabs, one with a change not sent', async open => {
    const name = 'two tabs, one with a change not sent', p = await open(b, 'shared', { fakeSDK: { 'firebase-firestore.js': peer } }), q = await p.context().newPage();
    await q.goto(p.url()); await L.settle(q, 1300);
    if (await q.$('#pf1')) { await q.fill('#pf1', '1111'); await L.settle(q, 1200); }
    await q.evaluate(() => { location.hash = '#/prep'; }); await L.settle(q, 700);
    await L.pLog(q); await q.evaluate(() => { __fake.mode = 'hold'; }); await q.fill('#p-text', 'Line on its way'); await q.keyboard.press('Enter'); await L.waitFor(q, () => LK_PREP.unsent(), null, 4000);
    await p.bringToFront(); await settings(p); await twice(p); await typeNew(p); await L.settle(q, 900);
    const s = await st(q);
    ok(s.lock && s.unsent && !s.authed && s.who === 'sam' && s.pin === L.PIN && s.kept === NEXT, name + ': it locks for Sam with the change kept, and the device has the new PIN ' + JSON.stringify([s.lock, s.unsent, s.who, s.pin, s.kept]));
    ok((await found(q)).every(x => x === L.PIN + ' sam'), name + ': and the change is not in the new kitchen ' + JSON.stringify(await found(q)));
    await q.bringToFront(); for (const n of [1, 2]) { await q.locator('[data-p="who-change"]').first().click(); await L.settle(q, 500); }
    await L.settle(q, 2500); const t = await st(q);
    ok(t.pin === NEXT && !t.lock && !t.who && t.names && !t.unsent, name + ': two taps on Not me let it go, and the tab goes to the new kitchen ' + JSON.stringify([t.pin, t.lock, t.who, t.names, t.unsent]));
    ok((await found(q)).every(x => x === L.PIN + ' sam'), name + ': with the change still not in it');
  });
  // nobody signed in in the second tab: a name chosen and digits typed there are gone, and nothing of them reaches the new kitchen
  const tabs = async (open, mode) => {
    const p = await open(b, mode, { fakeSDK: { 'firebase-firestore.js': peer } }), q = await p.context().newPage();
    await q.goto(p.url()); await L.settle(q, 1300); await p.bringToFront(); await p.evaluate(() => LK_PREP.signOut(true)); await L.settle(p, 800); await L.settle(q, 800);
    return [p, q];
  };
  // what the first tab's change does to this one: no name and no session on the device, and another PIN
  const forget = (p, to) => p.evaluate(pin => { localStorage.removeItem('lk.prep.who'); localStorage.removeItem('lk.prep.sess'); localStorage.setItem('lk.prep.pin', pin); }, to);
  await run('two tabs, a name chosen', async open => {
    const name = 'two tabs, a name chosen', [p, q] = await tabs(open, 'shared');
    await q.click('.p-name[data-id="bo"]'); await L.waitFor(q, () => !!document.querySelector('#pf1'), null, 5000); await q.fill('#pf1', '33');
    ok((await st(q)).who === 'bo' && await q.inputValue('#pf1') === '33', name + ': (Bo is chosen there, two digits typed)');
    await forget(p, NEXT); await L.settle(q, 2500);
    const s = await st(q);
    ok(s.pin === NEXT && !s.who && !s.lsWho && s.names && !s.pinBox && !s.authed, name + ': it asks who you are for the new kitchen, with no name and no digits left ' + JSON.stringify([s.pin, s.who, s.lsWho, s.names, s.pinBox]));
  });
  // typed words, and no signal, hold it back as they do an update
  await run('two tabs, typed words', async open => {
    const name = 'two tabs, typed words', [p, q] = await tabs(open, 'shared');
    await q.evaluate(() => { window.__mark = 1; LK_PREP.state.text = 'Half typed line'; });
    await forget(p, NEXT); await L.settle(q, 2500);
    ok(await q.evaluate(pin => window.__mark === 1 && LK_PREP.state.text === 'Half typed line' && LK_PREP.state.pin === pin, L.PIN), name + ': the page stays while words are typed');
    await q.evaluate(() => { LK_PREP.state.text = ''; window.__up = lkServerUp; lkServerUp = () => Promise.resolve(false); document.body.click(); }); await L.settle(q, 1500);
    ok(await q.evaluate(() => window.__mark === 1), name + ': and while there is no signal');
    await q.evaluate(() => { lkServerUp = window.__up; window.dispatchEvent(new Event('online')); }); await L.settle(q, 2500);
    const s = await st(q); ok(!await q.evaluate(() => window.__mark) && s.pin === NEXT && s.names, name + ': then it goes to the new kitchen by itself');
  });

  // Google's sign-out fails late, after somebody else has signed in: the slip does not come over their page
  const lateAuth = fs.readFileSync(path.join(__dirname, 'fake', 'firebase-auth.js'), 'utf8').replace(/export function signOut\(auth = getAuth\(\)\) \{/, m => m + " if (auth.app.name === 'kitchen-owner') return new Promise((_, no) => { (window.__lateNo = window.__lateNo || []).push(() => no({ code: 'auth/internal-error' })); });");
  const SLIP = /Sign-out could not finish/;
  for (const how of ['Sign out', 'the kitchen PIN', 'the kitchen PIN, work let go', 'Sign out, nobody in yet']) await run('late Google answer, ' + how, async open => {
    const name = 'late Google answer, ' + how, p = await open(b, 'shared', { fakeSDK: { 'firebase-auth.js': lateAuth } });
    if (/let go/.test(how)) await line(p, true);
    if (/^Sign out/.test(how)) { await p.evaluate(() => LK_PREP.signOut(true)); await L.settle(p, 600); } else { await settings(p); await twice(p); await typeNew(p); }
    ok(await p.evaluate(() => (window.__lateNo || []).length) > 0 && !(await st(p)).authed, name + ': (signed out here, Google has not answered)');
    const next = !/nobody/.test(how);
    if (next) await nameAndPin(p, 'bo', '3333');
    await p.evaluate(() => window.__lateNo.splice(0).forEach(f => f())); await L.settle(p, 500);
    const seen = SLIP.test(await p.innerText('body'));
    ok(next ? (await st(p)).who === 'bo' && !seen : seen, name + (next ? ': no slip over Bo\'s page' : ': the slip still comes'));
  });

  // a search typed just before the change is not kept for the next kitchen: here, and in a second tab that cannot load yet
  for (const other of [false, true]) await run('a search typed just before', async open => {
    const name = 'a search typed just before' + (other ? ', second tab' : ''), p = await open(b, 'personal'); await p.evaluate(() => { location.hash = '#/recipes'; }); await L.settle(p, 700);
    await p.fill('#find', 'zzqqxx'); await p.clock.runFor(400);   // the box hands its words on a moment after the last key
    if (other) await p.evaluate(pin => { localStorage.setItem('lk.prep.pin', pin); }, NEXT); else await p.evaluate(() => LK_PREP.forgetPin(true));
    await p.clock.runFor(4000); await L.settle(p, 200);
    ok((await st(p)).kept === (other ? NEXT : '') && !/zzqqxx/.test(await p.evaluate(() => localStorage.getItem('lk.miss') || '')), name + ': it is not kept for the new kitchen');
  });
  // a wrong PIN's late answer leaves the PIN another tab has put on the device since
  await run('a wrong PIN answered late', async open => {
    const p = await open(b, 'shared'); await settings(p); await twice(p);
    await p.evaluate(pin => { const e = document.querySelector('#p-pin'); e.value = '9999'; e.dispatchEvent(new Event('input', { bubbles: true })); const go = document.querySelector('[data-p="pin-go"]'); if (go) go.click(); if (localStorage.getItem('lk.prep.pin') !== '9999') throw new Error('9999 was not tried'); localStorage.setItem('lk.prep.pin', pin); }, NEXT); await L.settle(p, 1500);
    const s = await st(p); ok(s.kept === NEXT && !s.authed, 'a wrong PIN answered late: the device keeps the newer PIN ' + JSON.stringify([s.pin, s.kept, s.config]));
  });
  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
