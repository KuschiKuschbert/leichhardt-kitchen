// Another kitchen PIN on a device with two tabs of the book open (docs/device-sessions.md, Another kitchen PIN on this
// device; docs/error-log.md, Another kitchen). One tab: kitchen-pin-change.test.js.
const L = require('./lib');
const { R, ok, NEXT, kitchens, st, server, settings, twice, typeNew, nameAndPin, run, found, peer, LOG, errors, stored, hold, release, loadsAgain, second, enter, marks, arrives } = require('./kitchen-pin-change-fixture');

(async () => {
  const b = await L.start();
  // a second tab of the book: it is signed out with the first, as by any Sign out, and follows to the new kitchen by itself
  // (peer: the stand-in's server is one for both tabs)
  for (const mode of ['personal', 'shared']) await run(mode + ', two tabs', async open => {
    const name = mode + ', two tabs', p = await open(b, mode, { fakeSDK: { 'firebase-firestore.js': peer } }), q = await p.context().newPage(), errors = []; q.on('pageerror', e => errors.push(e.message));
    await q.goto(p.url()); await L.settle(q, 1300);
    if (await q.$('#pf1')) { await q.fill('#pf1', '1111'); await L.settle(q, 1200); }
    await q.evaluate(() => { location.hash = '#/prep'; }); await L.settle(q, 700);
    ok(/Slice onions/.test(await q.innerText('#app')), name + ': (the other tab is on the old kitchen\'s list)');
    let loads = 0; q.on('load', () => loads++); await p.evaluate(() => { window.__mark = 1; });
    await p.bringToFront(); await settings(p); await loadsAgain(q, () => twice(p)); await L.settle(q, 700);
    let s = await st(q);
    ok(!s.who && !s.authed && !s.pin && s.kitchenPin && !/Slice onions/.test(await q.innerText('#app')), name + ': the other tab is signed out too and asks for the kitchen PIN ' + JSON.stringify([s.who, s.authed, s.pin, s.kitchenPin]));
    await loadsAgain(q, () => typeNew(p)); await L.settle(q, 1500); s = await st(q);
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
      s = q; const left = await loadsAgain(q, () => release(q), 8000);
      await L.waitFor(q, pin => !window.__mark && window.LK_PREP && LK_PREP.state.pin === pin, NEXT, left()); await L.settle(q, 1500);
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
     Two ways there, neither with a reload; the third is in kitchen-pin-change-log.test.js. */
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
  await run('a second PIN card', async open => {
    const name = 'a second PIN card', p = await open(b, 'personal', { noPin: true, who: '', admin: false, fakeSDK: { 'firebase-firestore.js': peer } });
    const q = await p.context().newPage(); await q.goto(p.url()); await L.settle(q, 1300);
    await p.evaluate(() => { LK_ERR.leave(); });   // the mark changes while the second tab still asks for a PIN
    await q.bringToFront(); await q.fill('#p-pin', NEXT); await L.settle(q, 1500); await enter(q);
    const got = await arrives(q);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': once it takes the kitchen PIN its notes are kept and sent');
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
    await q.bringToFront(); const notMe = () => q.locator('[data-p="who-change"]').first().click();
    await notMe(); await L.settle(q, 500);
    await loadsAgain(q, notMe); await L.settle(q, 500); await L.settle(q, 2500); const t = await st(q);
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
    await loadsAgain(q, () => forget(p, NEXT)); await L.settle(q, 2500);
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
    await loadsAgain(q, () => release(q)); await L.settle(q, 2500);
    const s = await st(q); ok(!await q.evaluate(() => window.__mark) && s.pin === NEXT && s.names, name + ': then it goes to the new kitchen by itself');
  });
  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
