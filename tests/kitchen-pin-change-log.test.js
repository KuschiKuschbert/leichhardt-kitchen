// The error log when the kitchen PIN on a device changes, and when the phone has no room for it (docs/error-log.md, Another
// kitchen). Two tabs writing it: kitchen-pin-change-tabs.test.js.
const L = require('./lib');
const { R, ok, NEXT, DAY, old, kitchens, st, server, settings, twice, typeNew, run, LOG, errors, stored, enter, marks, arrives } = require('./kitchen-pin-change-fixture');

(async () => {
  const b = await L.start();
  await run('a mark from a tab this one never heard', async open => {
    const name = 'a mark from a tab this one never heard', p = await open(b, 'personal');
    await p.evaluate(() => { localStorage.setItem('lk.err.mark', '1another'); });   // no storage event reaches the page that writes
    const got = await arrives(p, L.PIN);
    ok(got.some(x => /^New kitchen note/.test(x)), name + ': the next note is kept and sent');
    await p.evaluate(() => { localStorage.setItem('lk.err.mark', '1more'); localStorage.setItem('lk.prep.pin', '9999'); LK_ERR.event('Live list not stopped'); LK_ERR.flush(); });
    await L.settle(p, 11000);
    ok(!/Live list not stopped/.test(await stored(p)) && !(await errors(p, L.PIN)).some(x => /Live list/.test(x)), name + ': on another PIN than the saved one nothing is kept or sent');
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
  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
