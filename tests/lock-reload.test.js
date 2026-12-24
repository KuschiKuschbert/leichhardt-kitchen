// A locked shared screen stays locked after a reload (24 Dec 2026, docs/device-sessions.md): it asks for a PIN, whatever
// the server answered and whoever touched the screen meanwhile. A personal device keeps its own rules.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN].concat(p).join('/');
const cutoff = Date.parse(L.ymd(new Date(L.NOW)) + 'T04:00:00+10:00');
const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
const CFG = { people: [person('sam', 'Sam', 'sous'), person('ann', 'Ann', 'head'), person('bo', 'Bo', 'staff')], headId: 'ann', staffIds: ['sam', 'ann', 'bo'], sousIds: ['sam', 'ann'], fnIds: ['sam', 'ann'], kitSecs: [{ id: 'pans', name: 'Pans' }] };
const JOB = 'Quokka stock', WORDS = 'Quokka burger by Sam';
const run = async (p, ms) => { await p.clock.runFor(ms).catch(() => {}); await L.settle(p, 300); };
const idle = p => run(p, 11 * 60000);
const reload = async p => { await p.reload({ waitUntil: 'load' }); await L.settle(p, 1100); };
// The book reloads itself: wait until the old page (window.__mark) is gone and the new one is up. A question asked at the
// very moment the page goes gets no answer ("context was destroyed"): it is asked again. Any other error still fails.
const reloadedItself = async p => {
  const end = Date.now() + 12000;
  for (;;) {
    const up = await p.evaluate(() => window.__mark !== 1 && document.readyState === 'complete' && !!window.LK_PREP)
      .catch(e => { if (/context was destroyed/.test(e.message)) return false; throw e; });
    if (up) return L.settle(p, 1200);
    if (Date.now() > end) throw new Error('the page did not load again by itself');
    await L.sleep(50);
  }
};
// two moves, over the 5 seconds between two saves of the last use
const touch = async p => { await run(p, 6000); await p.mouse.move(40, 300); await p.mouse.move(80, 340); await run(p, 300); };
const pin = async (p, id, digits) => {
  const name = p.locator('.p-name[data-id="' + id + '"]').first();
  if (await name.count() && await name.isVisible()) { await name.click(); await L.settle(p, 300); }
  await p.locator('[data-k="pf1"]').first().fill(digits);
  await L.waitFor(p, who => LK_PREP.state.authed && LK_PREP.state.who === who, id, 8000); await L.settle(p, 500);
};
async function open(b, o) {
  const now = (o && o.clock) || L.NOW, day = L.ymd(new Date(now));
  const extra = { [key('config', 'main')]: CFG, [key('days', day, 'items', 'job0')]: { text: JOB, station: 'Pans', qty: '1 tub', done: false, deleted: false, addedAt: now - 300000, addedBy: 'Ann', addedById: 'ann' } };
  const p = await L.open(b, '#/prep', Object.assign({ who: 'sam', deviceMode: 'shared', extra, clock: now, wait: 1300,
    // the signal stays away over a reload: no read and no write reaches the server
    init: () => { if (sessionStorage.getItem('test.away')) window.__fake = { mode: 'ok', writes: [], reads: [], cold: /./, mute: /./ }; } }, o));
  p.day = day; return p;
}
// what is on the screen, and whether this device could still save as the last person
async function look(p) {
  const r = await p.evaluate(a => {
    const s = LK_PREP.state; window.__saved = 'no answer';
    LK_PREP.book().ready().then(fb => fb.fs.updateDoc(fb.fs.doc(fb.db, 'kitchens', s.pin, 'days', a.day, 'items', 'job0'), { qty: '9 tubs', by: 'sam' })).then(() => { window.__saved = 'saved'; }, e => { window.__saved = e.code || 'failed'; });
    return { who: s.who || '', authed: !!s.authed, access: !!LK_PREP.privateAccess(), locked: !!LK_PREP.workLock(), list: document.body.innerText.includes(a.JOB), session: !!__fake.dump()['kitchens/' + s.pin + '/sessions/' + s.uid] };
  }, { JOB, day: p.day });
  await L.settle(p, 300); r.save = await p.evaluate(() => window.__saved); r.card = await card(p); return r;
}
// the card a person would really use: their PIN box, or the names, on the screen and taking a tap
async function card(p) {
  for (const [kind, sel] of [['PIN', '[data-k="pf1"]'], ['names', '.p-name, .p-shift-name']]) {
    const el = p.locator(sel).first();
    if (await el.count() && await el.isVisible() && await el.isEnabled() && await el.click({ trial: true, timeout: 2000 }).then(() => true, () => false)) return kind;
  }
  return '';
}
const shut = (r, kind) => !r.authed && !r.access && !r.list && r.card === (kind || 'PIN');
const WAYS = {
  'left alone': { go: idle },
  '04:00': { clock: cutoff - 60000, go: p => run(p, 90000) },
  'a changed sign-in': { go: async p => { await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); }); await run(p, 1200); } },
  'Sign out': { out: true, go: async p => { await p.evaluate(() => LK_PREP.signOut(true)); await run(p, 500); } },
  'Not me': { out: true, go: async p => { await idle(p); for (let i = 0; i < 3; i++) if (await p.evaluate(() => !!LK_PREP.workLock()) && await p.$('[data-p="who-change"]')) { await p.click('[data-p="who-change"]'); await run(p, 500); } } }
};
const SERVER = {
  'with signal': () => {},
  'with no signal': () => { __fake.mute = /./; },
  'with no answer': () => { __fake.mute = /\/sessions\//; },
  'with a refusal': () => { __fake.deny = /\/sessions\//; }
};
(async () => {
  const b = await L.start();
  const step = async (name, fn) => { let p; try { p = await fn(x => (p = x)); } catch (e) { ok(false, name + ': ' + String(e.message || e).split('\n')[0]); } if (p && p.context) await p.context().close().catch(() => {}); };

  for (const w of Object.keys(WAYS)) for (const s of Object.keys(SERVER)) await step(w + ', ' + s, async keep => {
    const k = WAYS[w], at = w + ', ' + s + ': ', p = keep(await open(b, { clock: k.clock }));
    ok((await p.innerText('body')).includes(JOB), at + 'the list is on the screen');
    await p.evaluate(SERVER[s]); await k.go(p); await touch(p);
    for (const n of ['a reload', 'a second one']) {
      await reload(p); const r = await look(p);
      ok(shut(r, k.out && 'names') && (k.out ? !r.who : r.who === 'sam'), at + n + (k.out ? ' has nobody signed in ' : ' asks for the PIN ') + JSON.stringify(r));
      if (!k.out) ok(r.save !== 'saved' && !r.session, at + n + ': the kept session has ended on the server too, ' + r.save);
      await touch(p);
    }
    return p;
  });

  await step('signal away', async keep => {
    const at = 'the signal stays away over two reloads: ', p = keep(await open(b));
    await p.evaluate(() => { __fake.mute = /./; sessionStorage.setItem('test.away', '1'); }); await idle(p); await touch(p);
    for (const n of [1, 2]) { await reload(p); const r = await look(p); ok(!r.authed && !r.access && !r.list && /No signal\. The kitchen pages open when the phone is back online/.test(await p.innerText('body')), at + n + ' says No signal, with no list ' + JSON.stringify(r)); await touch(p); }
    await p.evaluate(() => { __fake.mute = null; __fake.warm(); }); await run(p, 1500); ok(shut(await look(p)), at + 'the PIN box comes by itself when it is back');
    await p.evaluate(() => sessionStorage.removeItem('test.away')); await reload(p);
    const r = await look(p); ok(shut(r) && !r.session, at + 'once it is back the PIN is asked and the kept session ends ' + JSON.stringify(r));
    await pin(p, 'sam', '1111');
    const back = await look(p); ok(back.authed && back.list && back.session && back.save === 'saved', at + 'Sam\'s PIN opens the list again, and a save goes in ' + JSON.stringify(back));
    await run(p, 9000); ok((await look(p)).session, at + 'and the new session is still there a while later');
    await reload(p); const again = await look(p); ok(again.authed && again.list, at + 'a reload while signed in stays signed in ' + JSON.stringify(again));
    return p;
  });

  await step('kept words', async keep => {
    const at = 'a recipe typed before the lock: ', p = keep(await open(b));
    await p.evaluate(() => { location.hash = '#/manage/r/burger'; }); await p.locator('.mg-ed').waitFor({ timeout: 8000 });
    await L.reveal(p, '#mg-name'); await p.fill('#mg-name', WORDS); await run(p, 1500);
    const kept = () => p.evaluate(w => Object.keys(localStorage).some(k => k.indexOf('lk.mg.draft.') === 0 && localStorage.getItem(k).includes(w)), WORDS);
    ok(await kept(), at + 'it is kept on this device');
    await p.evaluate(() => { __fake.mute = /\/sessions\//; }); await idle(p); await touch(p); await reload(p);
    ok(shut(await look(p)) && !(await p.innerText('body')).includes(WORDS) && await kept(), at + 'behind the lock after a reload, not on the screen');
    await pin(p, 'sam', '1111'); await p.evaluate(() => { location.hash = '#/manage/r/burger'; }); await L.settle(p, 1500);
    ok(await p.locator('.mg-ed').count() > 0 && /not saved yet/i.test(await p.innerText('body')) && await kept(), at + 'Sam\'s PIN offers it back');
    return p;
  });

  await step('personal', async keep => {
    const at = 'a personal device: ', p = keep(await open(b, { deviceMode: 'personal', sessBefore: true }));
    await idle(p); await touch(p); await reload(p);
    const r = await look(p); ok(r.authed && r.list && r.save === 'saved', at + 'left alone and opened again, it is still signed in ' + JSON.stringify(r));
    return p;
  });
  await step('personal 04:00', async keep => {
    const at = 'a personal device at 04:00: ', p = keep(await open(b, { deviceMode: 'personal', clock: cutoff - 60000 }));
    await run(p, 90000); await touch(p); await reload(p);
    const r = await look(p); ok(shut(r) && r.who === 'sam', at + 'it asks for the PIN ' + JSON.stringify(r));
    return p;
  });

  // a page that reloads itself behind the lock: the book's own 04:00 refresh
  await step('04:00 refresh', async keep => {
    const at = 'the 04:00 refresh behind a lock: ', p = keep(await open(b, { clock: cutoff - 20 * 60000 }));
    await p.evaluate(() => { window.__mark = 1; __fake.mute = /\/sessions\//; }); await idle(p); await touch(p);
    ok(await p.evaluate(() => window.__mark === 1 && !!LK_PREP.workLock()), at + 'locked before it');
    await p.clock.fastForward('00:12:00'); await reloadedItself(p);
    const r = await look(p); ok(shut(r), at + 'it asks for the PIN ' + JSON.stringify(r));
    return p;
  });

  await step('two tabs', async keep => {
    const at = 'two tabs: ', p = keep(await open(b)), q = await p.context().newPage(); q.day = p.day;
    await q.goto(p.url()); await L.settle(q, 1300);
    ok((await look(q)).authed, at + 'both are signed in');
    await p.evaluate(() => { __fake.mute = /\/sessions\//; }); await q.evaluate(() => { __fake.mute = /\/sessions\//; });
    await p.evaluate(() => LK_PREP.nightLock()); await run(p, 500); await L.settle(q, 400);
    ok(await q.evaluate(() => LK_PREP.state.who === 'sam'), at + 'a lock in one does not sign the other out');
    await touch(q); await reload(q); ok(shut(await look(q)), at + 'the other asks for the PIN after a reload');
    await reload(p); ok(shut(await look(p)), at + 'so does the locked one');
    await pin(p, 'sam', '1111'); ok((await look(p)).authed, at + 'the PIN opens it');
    await reload(q); ok((await look(q)).authed, at + 'and the other follows after a reload, as before');
    return p;
  });

  await step('older book', async keep => {
    const at = 'a session kept by an older book: ', p = keep(await open(b));
    await p.evaluate(() => { location.hash = '#/manage/r/burger'; }); await p.locator('.mg-ed').waitFor({ timeout: 8000 });
    await L.reveal(p, '#mg-name'); await p.fill('#mg-name', WORDS); await run(p, 1500);
    const kept = () => p.evaluate(w => Object.keys(localStorage).some(k => k.indexOf('lk.mg.draft.') === 0 && localStorage.getItem(k).includes(w)), WORDS);
    await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('lk.prep.sess')); delete v.holds; localStorage.setItem('lk.prep.sess', JSON.stringify(v)); });
    await reload(p); const r = await look(p);
    ok(shut(r) && r.who === 'sam' && !r.session && !(await p.innerText('body')).includes(WORDS), at + 'a shared screen asks once ' + JSON.stringify(r));
    ok(await kept(), at + 'and what was typed before still waits');
    await pin(p, 'sam', '1111'); await p.evaluate(() => { location.hash = '#/manage/r/burger'; }); await L.settle(p, 1500);
    ok(/not saved yet/i.test(await p.innerText('body')) && await kept(), at + 'Sam\'s PIN offers it back');
    for (const n of [1, 2]) { await reload(p); const a = await look(p); ok(a.authed && a.save === 'saved', at + 'reload ' + n + ' after the PIN does not ask again ' + JSON.stringify(a)); }
    return p;
  });

  // a draft kept only on the device asks before a hand-over clears it, like any unsaved work
  const DRAFTS = {
    recipe: { hash: '#/manage/r/burger', type: async p => { await p.locator('.mg-ed').waitFor({ timeout: 8000 }); await L.reveal(p, '#mg-name'); await p.fill('#mg-name', WORDS); } },
    drawing: { hash: '#/manage/draw/new/burger/plate', width: 1280, type: async p => { await p.locator('.dw-svg').waitFor({ timeout: 8000 }); await L.dwAdd(p); await p.fill('#dw-q', 'rump'); await p.click('.dw-tile[data-v="rump"]'); } },
    function: { hash: '#/functions/new', type: async p => { await p.locator('#fe-name').waitFor({ timeout: 8000 }); await p.fill('#fe-name', WORDS); await p.evaluate(() => document.activeElement.blur()); } }
  };
  const drafts = p => p.evaluate(() => Object.keys(localStorage).filter(k => /^lk\.(mg|dw|fe)\.draft\./.test(k) && localStorage.getItem(k)));
  const change = p => p.locator('[data-p="who-change"]').first();
  const older = p => p.evaluate(() => { const v = JSON.parse(localStorage.getItem('lk.prep.sess')); delete v.holds; localStorage.setItem('lk.prep.sess', JSON.stringify(v)); });
  for (const d of Object.keys(DRAFTS)) for (const from of ['a locked screen', 'the update']) await step(d + ' draft, ' + from, async keep => {
    const k = DRAFTS[d], at = 'a kept ' + d + ' draft, after ' + from + ': ', p = keep(await open(b, { width: k.width || 390 }));
    await p.evaluate(h => { location.hash = h; }, k.hash); await k.type(p); await run(p, 1500);
    ok((await drafts(p)).length === 1, at + 'it is kept on this device');
    if (from === 'the update') await older(p); else { await p.evaluate(() => { __fake.mute = /\/sessions\//; }); await idle(p); await touch(p); }
    await reload(p); const r = await look(p); ok(shut(r) && r.who === 'sam', at + 'the PIN is asked ' + JSON.stringify(r));
    ok(await p.evaluate(() => { try { return lkUnsaved() === false; } catch (e) { return false; } }), at + 'it holds no update, since it is safe on the device');
    await change(p).click(); await run(p, 400);
    ok((await look(p)).who === 'sam' && (await drafts(p)).length === 1 && /Discard work and change person/.test(await change(p).innerText()), at + 'the first tap on Not me asks, and the draft stays');
    await change(p).click(); await run(p, 600);
    const g = await look(p); ok(!g.who && shut(g, 'names') && !(await drafts(p)).length, at + 'the second tap lets it go, and the names show ' + JSON.stringify(g));
    return p;
  });
  await step('draft, another name', async keep => {
    const at = 'a kept draft and another name on the card: ', p = keep(await open(b));
    // Sam and Bo both on this shift's card
    // (the first PIN of the day opens Home, where Kitchen sign in goes to the card)
    const locks = async () => { await idle(p); const go = p.locator('.wall-sign a[href="#/prep"]'); if (await go.count()) { await go.click(); await run(p, 600); } await change(p).click(); await run(p, 500); };
    await locks(); await pin(p, 'bo', '3333'); await run(p, 1500);
    await locks(); await pin(p, 'sam', '1111'); await run(p, 1500);
    await p.evaluate(h => { location.hash = h; }, DRAFTS.recipe.hash); await DRAFTS.recipe.type(p); await run(p, 1500);
    await p.evaluate(() => { __fake.mute = /\/sessions\//; }); await idle(p); await touch(p); await reload(p);
    const bo = p.locator('.p-shift-name[data-id="bo"]'); ok(await bo.count() === 1 && await bo.isVisible(), at + 'the card still shows the names');
    await bo.click(); await run(p, 400);
    ok((await drafts(p)).length === 1 && /Not saved\. Tap again/.test(await bo.innerText()) && !await p.evaluate(() => LK_PREP.state.authed), at + 'the first tap asks, and the draft stays');
    await bo.click(); await L.waitFor(p, () => LK_PREP.state.authed && LK_PREP.state.who === 'bo', null, 8000);
    ok(!(await drafts(p)).length, at + 'the second tap lets it go, and Bo is in');
    return p;
  });
  // what an untouched new function keeps does not ask; one thing in any of its fields does, whoever kept it
  await step('new function fields', async keep => {
    const at = 'a new function on the device: ', p = keep(await open(b)), K = 'lk.fe.draft.new';
    await p.evaluate(() => { location.hash = '#/functions/new'; }); await p.locator('#fe-name').waitFor({ timeout: 8000 }); await run(p, 600);
    const raw = await p.evaluate(k => localStorage.getItem(k), K), d = JSON.parse(raw || '{}').d || {};
    ok(Object.keys(d).length > 15, at + 'opening the form keeps it, untouched'); await idle(p); await reload(p);
    const put = v => p.evaluate(([k, v]) => localStorage.setItem(k, v), [K, JSON.stringify(Object.assign(JSON.parse(raw), v))]);
    const asked = async () => { await change(p).click(); await run(p, 300); const yes = await p.evaluate(() => LK_PREP.state.who === 'sam') && /Discard work/.test(await change(p).innerText()); await run(p, 4500); return yes; };
    const missed = [];
    for (const f of Object.keys(d)) {
      const v = d[f], one = Array.isArray(v) ? [{ t: '18:00', note: '', name: 'Platter' }] : v && typeof v === 'object' ? Object.assign({}, v, { [Object.keys(v)[0]]: '2' }) : typeof v === 'boolean' ? true : f === 'mode' ? 'stag' : '18:00';
      await put({ d: Object.assign({}, d, { [f]: one }) }); if (!await p.evaluate(() => !!LK_PREP.workLock()) || !await asked()) { missed.push(f); break; }
    }
    ok(!missed.length, at + 'something in any one of its ' + Object.keys(d).length + ' fields asks first' + (missed.length ? ', missed: ' + missed : ''));
    await put({ d, identity: '' }); await change(p).click(); await run(p, 600);
    ok(!await p.evaluate(() => LK_PREP.state.who), at + 'untouched, one tap on Not me goes on');
    return p;
  });
  await step('food time only', async keep => {
    const at = 'a new function with only its food time: ', p = keep(await open(b));
    await p.evaluate(() => { location.hash = '#/functions/new'; }); const box = p.locator('[data-ff="foodT"]').first(); await box.waitFor({ state: 'attached', timeout: 8000 });
    await L.reveal(p, '[data-ff="foodT"]'); await box.fill('18:00'); await p.evaluate(() => document.activeElement.blur()); await run(p, 900);
    await idle(p); await reload(p); await change(p).click(); await run(p, 400);
    ok((await drafts(p)).length === 1 && await p.evaluate(() => LK_PREP.state.who === 'sam'), at + 'the first tap asks'); await change(p).click(); await run(p, 600);
    ok(!(await drafts(p)).length && !await p.evaluate(() => LK_PREP.state.who), at + 'the second lets it go');
    return p;
  });
  await step('somebody else\'s draft', async keep => {
    const at = 'a draft another person kept: ', p = keep(await open(b));
    await p.evaluate(w => localStorage.setItem('lk.mg.draft.burger', JSON.stringify({ identity: [LK_PREP.state.pin, 'another-device', 'ann'].join('|'), at: 1, v: 0, e: { id: 'burger', d: { name: w } } })), WORDS);
    await idle(p); await reload(p); await change(p).click(); await run(p, 400);
    ok((await drafts(p)).length === 1 && await p.evaluate(() => LK_PREP.state.who === 'sam'), at + 'the first tap asks'); await change(p).click(); await run(p, 600);
    ok(!(await drafts(p)).length && !await p.evaluate(() => LK_PREP.state.who), at + 'the second lets it go');
    return p;
  });
  // the editor marks an untouched one itself (plain). One kept by the book before has no mark, so it asks once
  for (const plain of [true, undefined]) await step('an empty drawing' + (plain ? '' : ' with no mark'), async keep => {
    const at = 'a drawing kept with nothing on it' + (plain ? '' : ', by the book before') + ': ', p = keep(await open(b));
    await p.evaluate(plain => localStorage.setItem('lk.dw.draft.new-burger-plate', JSON.stringify({ identity: '', at: 1, id: 'x1', v: 0, surf: { fam: 'round' }, els: [], name: 'Burger, plate', defs: {}, from: '', plain })), plain);
    await idle(p); await reload(p); await change(p).click(); await run(p, 600); let g = await look(p);
    if (!plain) { ok(g.who === 'sam' && g.locked, at + 'the first tap on Not me asks'); await change(p).click(); await run(p, 600); g = await look(p); }
    ok(!g.who && shut(g, 'names'), at + (plain ? 'one tap' : 'the second tap') + ' on Not me shows the names ' + JSON.stringify(g));
    return p;
  });
  // a chef who looks for their PIN keeps the box: the hand-over is use, so the idle lock starts again from there
  for (const way of ['another name', 'Not me']) await step('PIN box after ' + way, async keep => {
    const at = 'a locked screen handed over with ' + way + ': ', p = keep(await open(b)), box = p.locator('[data-k="pf1"]').first();
    const home = async () => { const go = p.locator('.wall-sign a[href="#/prep"]'); if (await go.count()) { await go.click(); await run(p, 600); } };
    const hold = () => p.evaluate(() => ({ who: LK_PREP.state.who || '', locked: !!LK_PREP.state.privacyLocked }));
    const over = async () => {
      if (way === 'another name') await p.locator('.p-shift-name[data-id="ann"]').click();
      else { await change(p).click(); await run(p, 500); await p.locator('.p-name[data-id="ann"]').first().click(); }
      await run(p, 400);
    };
    if (way === 'another name') { await idle(p); await home(); await change(p).click(); await run(p, 500); await pin(p, 'ann', '2222'); await run(p, 1500); await idle(p); await home(); await change(p).click(); await run(p, 500); await pin(p, 'sam', '1111'); await run(p, 1500); }
    await idle(p); await home(); ok((await hold()).locked, at + 'it is locked'); await over();
    ok(await box.isVisible() && await box.isEnabled() && !(await hold()).locked, at + 'Ann\'s PIN box opens');
    for (const s of [20, 40]) { await run(p, 20000); const h = await hold(); ok(h.who === 'ann' && !h.locked && await box.isVisible(), at + 'after ' + s + ' seconds Ann\'s PIN box is still there ' + JSON.stringify(h)); }
    await box.fill('2222'); await L.waitFor(p, () => LK_PREP.state.authed && LK_PREP.state.who === 'ann', null, 8000).catch(() => {});
    ok(await p.evaluate(() => LK_PREP.state.authed && LK_PREP.state.who === 'ann'), at + 'and the PIN lets Ann in'); await run(p, 1500);
    await idle(p); await home(); await (way === 'Not me' ? over() : (async () => { await p.locator('.p-shift-name[data-id="sam"]').click(); await run(p, 400); })());
    await box.fill('1').catch(() => {}); await idle(p); const g = await look(p);
    ok(g.locked && !g.authed && !g.access && !g.list && await box.inputValue().catch(() => '') !== '1', at + 'left alone for 10 minutes it locks again and the box is cleared, as before ' + JSON.stringify(g));
    return p;
  });
  await step('Google window', async keep => {
    const at = 'the Google window closed on a locked screen: ', p = keep(await open(b, { who: 'ann' }));
    await idle(p); await p.evaluate(() => { window.__fakePopup = 'auth/popup-closed-by-user'; location.hash = '#/admin'; }); await run(p, 800);
    await p.locator('[data-p="signin"]').click(); await run(p, 800); ok(!(await look(p)).authed, at + 'nobody is signed in');
    await p.evaluate(() => { location.hash = '#/prep'; });
    for (const n of [1, 2]) { await reload(p); const g = await look(p); ok(shut(g) && g.who === 'ann' && !g.session, at + 'reload ' + n + ' asks for the PIN ' + JSON.stringify(g)); }
    return p;
  });
  await step('cannot be read', async keep => {
    const at = 'a draft that cannot be read: ', p = keep(await open(b));
    await p.evaluate(() => localStorage.setItem('lk.mg.draft.burger', '{"identity":')); await idle(p); await reload(p);
    await change(p).click(); await run(p, 600); const g = await look(p);
    ok(!g.who && shut(g, 'names'), at + 'one tap on Not me shows the names ' + JSON.stringify(g));
    return p;
  });
  // the book's own reloads go on over a stored draft behind the lock, and the draft is still there after them
  for (const how of ['the 04:00 refresh', 'Update now']) await step('draft, ' + how, async keep => {
    const at = 'a kept draft behind the lock, ' + how + ': ', four = how !== 'Update now', p = keep(await open(b, { clock: four ? cutoff - 20 * 60000 : undefined }));
    await p.evaluate(h => { location.hash = h; }, DRAFTS.recipe.hash); await DRAFTS.recipe.type(p); await run(p, 1500);
    await idle(p); await reload(p); await p.evaluate(() => { window.__mark = 1; });
    if (four) await p.clock.fastForward('00:12:00');
    else { await p.clock.fastForward(10000); await p.evaluate(() => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: 'lk-new' }))); await L.updateNow(p); }
    await reloadedItself(p);
    ok(shut(await look(p)) && (await drafts(p)).length === 1, at + 'the page loads again by itself, still locked, with the draft kept');
    return p;
  });

  await step('two tabs, half a line', async keep => {
    const at = 'half a line in the other tab: ', LINE = 'Quokka gravy', p = keep(await open(b)), q = await p.context().newPage(); q.day = p.day;
    await q.goto(p.url()); await L.settle(q, 1300); await L.pLog(q); await q.fill('#p-text', LINE);
    await p.evaluate(() => LK_PREP.nightLock()); await run(p, 500);
    ok(await p.evaluate(() => !!JSON.parse(localStorage.getItem('lk.prep.sess')).locked), at + 'the lock is kept on the device');
    // the server's session has ended for both tabs: each tab has its own copy of the stand-in's server
    await q.evaluate(() => { const s = LK_PREP.state; __fake.write('kitchens/' + s.pin + '/sessions/' + s.uid, null); }); await L.settle(q, 600);
    ok(await q.evaluate(l => LK_PREP.state.who === 'sam' && LK_PREP.state.text === l, LINE), at + 'it keeps its words and its person');
    const lines = () => q.evaluate(l => { const d = __fake.dump(); return Object.keys(d).filter(k => /\/items\//.test(k) && d[k].text === l).map(k => d[k].addedById); }, LINE);
    const add = async () => { if (await q.locator('.p-sheet #p-text').count()) { await q.press('#p-text', 'Enter'); await run(q, 600); } };
    if (await q.evaluate(() => LK_PREP.state.authed)) await add();
    ok(!(await lines()).length && !await q.evaluate(() => LK_PREP.state.authed), at + 'nothing is saved before the PIN, and the PIN is asked');
    ok(await card(q) === 'PIN', at + 'the PIN box is on the screen');
    await q.locator('[data-k="pf1"]').first().fill('1111'); await L.waitFor(q, () => LK_PREP.state.authed, null, 8000); await run(q, 4000);
    const sent = (await lines()).length > 0;
    if (!sent) { await L.pLog(q); ok(await q.inputValue('#p-text') === LINE, at + 'after the PIN the words are back in the box'); await add(); await run(q, 4000); }
    const l = await lines(); ok(l.length === 1 && l[0] === 'sam', at + 'and the line goes in once, under Sam ' + JSON.stringify({ l, sent }));
    return p;
  });

  await step('two tabs, storage', async keep => {
    const at = 'storage that refuses the write, half a line in the other tab: ', p = keep(await open(b)), q = await p.context().newPage(); q.day = p.day;
    await q.goto(p.url()); await L.settle(q, 1300); await L.pLog(q); await q.fill('#p-text', 'Quokka gravy');
    await p.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'lk.prep.sess') throw new Error('full'); return set.call(this, k, v); }; });
    await p.evaluate(() => LK_PREP.nightLock()); await run(p, 500); await L.settle(q, 600);
    // the lock wins (docs/device-sessions.md): the other tab signs out and its half line goes
    const r = await q.evaluate(() => ({ who: LK_PREP.state.who || '', authed: !!LK_PREP.state.authed, text: LK_PREP.state.text }));
    ok(!r.who && !r.authed && !r.text, at + 'that tab signs out, and the half line goes with it ' + JSON.stringify(r));
    return p;
  });

  await step('storage', async keep => {
    const at = 'storage that refuses the write: ', p = keep(await open(b));
    await p.evaluate(() => { __fake.mute = /\/sessions\//; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'lk.prep.sess') throw new Error('full'); return set.call(this, k, v); }; });
    await idle(p); ok(await p.evaluate(() => !!LK_PREP.workLock() && !localStorage.getItem('lk.prep.sess')), at + 'it locks and the saved session goes');
    await touch(p); await reload(p); const r = await look(p); ok(shut(r) && r.who === 'sam', at + 'the PIN is asked after a reload ' + JSON.stringify(r));
    return p;
  });

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
