// A device that forgets its kitchen PIN signs the last person out first (docs/device-sessions.md, Another kitchen PIN on
// this device). Before, Settings, "Use a different kitchen PIN on this device" cleared the PIN and left the person half
// signed in: after the new PIN was typed, Prep kept waiting with no name and no PIN box. Two made-up kitchens.
// Two tabs of the book: kitchen-pin-change-tabs.test.js. The error log: kitchen-pin-change-log.test.js.
const fs = require('fs'), path = require('path');
const L = require('./lib');
const { R, ok, NEXT, DAY, old, kitchens, BUTTON, st, server, settings, twice, typeNew, nameAndPin, run, signedOut, fresh, line, found, auth } = require('./kitchen-pin-change-fixture');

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
