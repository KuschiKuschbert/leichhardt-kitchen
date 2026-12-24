// An open form that throws never stops the lock (24 Dec 2026, docs/device-sessions.md). The lock asks every open form
// for unsaved work, and puts the batch label sheet away, before it goes on. One that threw stopped the idle lock, the
// 04:00 lock and the lock at a changed sign-in, with the page left open. Now the lock goes on. Work the book cannot read
// counts as held: only its own person's PIN or Not me, twice, ends it, and the next person sees none of it. The error log
// gets fixed words for each cause and nothing of the error itself.
const L = require('./lib');
const M = require('../js/functions.js');
const F = require('./supplier-fixtures');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN].concat(p).join('/');
const day = L.ymd(new Date(L.NOW)), cutoff = Date.parse(day + 'T04:00:00+10:00');
const PINS = { sam: '1111', bo: '3333' }, WORD = 'Quokka';
const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
const CFG = { people: [person('sam', 'Sam', 'sous'), person('ann', 'Ann', 'head'), person('bo', 'Bo', 'sous')], headId: 'ann', staffIds: ['sam', 'ann', 'bo'],
  sousIds: ['sam', 'ann', 'bo'], pingIds: ['sam', 'ann'], fnIds: ['sam', 'ann', 'bo'], kitSecs: [{ id: 'pans', name: 'Pans' }], showBadges: true };
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await run(p, 1200); };
const seen = p => p.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('input,textarea')].map(e => e.value).join(' ') + ' ' + document.querySelectorAll('dialog.px-sheet[open]').length + ' sheets');
// every fault says a made-up recipe and a name, so a log that keeps the error's words is caught
const broken = (p, obj, fn) => p.evaluate(([obj, fn, word]) => { const o = window[obj], was = o[fn]; window.__broken = true; o[fn] = function () { if (window.__broken) throw new Error(word + ' pavlova for Sam'); return was.apply(this, arguments); }; }, [obj, fn, WORD]);
const lantern = at => { const d = L.ymd(new Date(at)), t = hm => M.kat(d, M.hmMin(hm));
  return M.derive({ v: 1, status: 'draft', name: 'Lantern dinner', date: d, start: t('18:00'), loc: 'Beer garden', guests: 60, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0, rounds: [{ at: t('18:30'), note: '' }],
    lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: 'Per platter.', fp: '', qty: 3, u: M.toU([3]) }], was: {}, chg: [], cBy: 'bo', cAt: at - 86400000, by: 'bo', upd: at - 3600000 }); };
const batch = at => { const made = L.ymd(new Date(at - 2 * 86400000)), tickAt = at - 2 * 86400000 - 600000, id = made + '~soup~' + tickAt;
  return { id, k: key('expiryBatches', id), v: { sourceDay: made, sourceId: 'soup', tickAt, name: 'Pumpkin soup', section: 'Pans', category: 'Soups', storage: 'fridge', made, useBy: '', bestBefore: '', checkOn: '', recheckOn: '', qualityOn: '',
    planDay: '', planId: '', wasteDay: '', recheckNext: '', moreBefore: {}, outcome: '', open: true, v: 1, at: tickAt, by: 'ann', lastOp: 'tick' } }; };
const discard = async (p, id) => {
  if (await p.locator('.ks-b[data-v="pans"]').isVisible()) await p.locator('.ks-b[data-v="pans"]').click();
  const tab = p.locator('[data-p="tab"][data-v="Pans"]'), row = p.locator('[data-p="px-batch"][data-id="' + id + '"]');
  if (await tab.count() && await tab.getAttribute('aria-pressed') !== 'true') await tab.click();
  await row.waitFor({ state: 'attached' });
  for (let i = 0; i < 3 && !await row.isVisible(); i++) { await row.locator('xpath=ancestor::details[not(@open)][last()]').locator(':scope > summary').click(); await L.settle(p, 200); }
  if (await row.getAttribute('aria-expanded') !== 'true') await row.click();
  await p.locator('[data-p="px-discard"]').click();
  await p.fill('[data-px-form="discard"] [name="amount"]', '1.75');
};
const SHEET = '[data-px-form="discard"] [name="amount"]';

/* open: types something. fault: breaks the form. log: the words, and which form. field: where the words are, back after
   the same person's PIN once the fault is over (heal) */
const UNREAD = 'Unsaved work not read at a lock', REMIND = 'Sales reminder not read at a lock', LABELS = 'Batch labels not put away', CLOSE = 'Open form not closed at a lock';
const CAUSES = [UNREAD, REMIND, LABELS, CLOSE];
const KINDS = {
  'the prep pages': { hash: '#/prep', open: async p => { await L.pLog(p); await p.fill('#p-text', WORD + ' stock'); }, fault: p => broken(p, 'LK_PREP_EXPIRY_UI', 'hasDraft'), log: [UNREAD, 'Prep pages'] },
  'a function': { hash: '#/functions/lantern', field: '#fe-name', words: WORD + ' birthday', back: true,
    // the form's own check: the dietary boxes it compares throw for that one caller
    fault: p => p.evaluate(word => { const M = LK_FN.M, was = M.NEEDS; Object.defineProperty(M, 'NEEDS', { configurable: true, get() { if (window.__broken && /at (Object\.)?canSave/.test(new Error().stack)) throw new Error(word + ' pavlova for Sam'); return was; } }); window.__broken = true; }, WORD), log: [UNREAD, 'Functions'] },
  'a recipe': { hash: '#/manage/r/burger', field: '#mg-name', words: WORD + ' burger', back: true, fault: p => broken(p, 'LK_MG', 'dirty'), log: [UNREAD, 'Recipes'] },
  'a drawing': { hash: '#/manage/draw/new/burger/plate', width: 1280, open: async p => { await L.dwAdd(p); await p.fill('#dw-q', 'rump'); await p.click('.dw-tile[data-v="rump"]'); },
    fault: p => p.evaluate(word => { window.__broken = true; LK_DRAW.state().d.els[0].toJSON = function () { if (window.__broken) throw new Error(word + ' pavlova for Sam'); return Object.assign({}, this, { toJSON: undefined }); }; }, WORD), log: [UNREAD, 'Recipes'], gone: '.dw-svg', also: { 'a changed sign-in': [CLOSE, 'Recipes'] } },
  'a delivery': { hash: '#/deliveries', field: '#dl-supplier', words: WORD + ' Foods', back: true, fault: p => broken(p, 'LK_DELIVERY', 'dirty'), log: [UNREAD, 'Delivery'] },
  'cleaning': { hash: '#/cleaning', fault: p => broken(p, 'LK_CLEANING', 'dirty'), log: [UNREAD, 'Cleaning'] },
  'a supplier order': { hash: '#/suppliers/northside', supplier: true, fault: p => broken(p, 'LK_SUP', 'dirty'), log: [UNREAD, 'Suppliers'] },
  // the time only: the check reads the saved time through Math.floor, which throws for this one caller
  'the sales reminder': { hash: '#/chef', supplier: true, remind: true, open: async p => {
    await p.click('[data-p="c-group"][data-g="kitchen"]'); await p.click('[data-p="uploads-toggle"]'); await p.click('[data-p="uploads-reminder"]'); await p.fill('[data-k="uploads-time"]', '10:20'); },
    fault: p => p.evaluate(word => { const was = Math.floor; window.__broken = true; Math.floor = function (x) { if (window.__broken && /uploadDirty/.test(new Error().stack)) throw new Error(word + ' pavlova for Sam'); return was(x); }; }, WORD), log: [REMIND, ''], gone: '[data-k="uploads-time"]' },
  'the batch sheet, its reset': { hash: '#/prep', batch: true, fault: p => broken(p, 'LK_PREP_EXPIRY_UI', 'reset'), log: [LABELS, ''], gone: SHEET },
  // for real: the live list of batches throws as it is let go, inside reset()
  'the batch sheet, its live list': { hash: '#/prep', batch: true, stop: true, fault: p => p.evaluate(() => { window.__broken = true; }), log: [LABELS, ''], gone: SHEET, kept: true }
};
const WHY = {
  idle: { reason: 'idle', go: p => run(p, 11 * 60000) },
  '04:00': { reason: 'daily', clock: cutoff - 60000, go: p => run(p, 90000) },
  'a changed sign-in': { reason: 'revoked', go: async p => { await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); }); await run(p, 1200); } }
};
const logged = p => p.evaluate(() => { const l = (JSON.parse(localStorage.getItem('lk.errlog') || '{}').list) || {}; return Object.keys(l).map(k => ({ kind: l[k].kind, msg: l[k].msg, detail: l[k].stack || '', n: l[k].n })); });
const locked = p => p.evaluate(() => !!LK_PREP.workLock() && !LK_PREP.privateAccess());
async function enter(p, who) {
  if (!await p.$('#pf1') && !await p.$('.p-name')) await go(p, '#/prep');
  if (!await p.$('#pf1')) { await p.click('.p-name[data-id="' + who + '"]'); await run(p, 400); }
  await p.fill('#pf1', PINS[who]); await run(p, 1800); if (!await p.evaluate(() => LK_PREP.privateAccess())) await run(p, 22000);
  return p.evaluate(who => LK_PREP.privateAccess() && LK_PREP.state.who === who, who);
}
async function prepare(b, k, why) {
  const at = why.clock || L.NOW, tub = batch(at), base = k.supplier ? F.fixture({}) : {};
  const extra = Object.assign(base, { [key('config', 'main')]: Object.assign({}, base[key('config', 'main')], CFG), [key('functions', 'lantern')]: lantern(at) }, k.remind ? { [key('salesreminders', 'sam')]: { v: 1, by: 'sam', day: 0, minute: 540, enabled: true } } : {}, k.batch ? { [tub.k]: tub.v, [key('days', L.ymd(new Date(at)), 'items', 'job0')]: { text: 'Service job', station: 'Pans', qty: '1 tub', done: false, deleted: false, addedAt: at - 300000, addedBy: 'Ann', addedById: 'ann' } } : {});
  const p = await L.open(b, k.hash, { who: 'sam', deviceMode: 'shared', extra, clock: at, wait: 1400, width: k.width || 390,
    init: k.stop ? () => { let store; Object.defineProperty(window, 'LK_PREP_EXPIRY_STORE', { configurable: true, get: () => store, set: v => { store = Object.assign({}, v, { watch() { const stop = v.watch.apply(v, arguments); return () => { stop(); if (window.__broken) throw new Error('Quokka pavlova for Sam'); }; } }); } }); } : undefined });
  if (k.field) { await L.waitFor(p, s => !!document.querySelector(s), k.field, 15000); await L.reveal(p, k.field); await p.fill(k.field, k.words); }
  if (k.open) await k.open(p);
  if (k.batch) await discard(p, tub.id);
  // the box is left before the form breaks, so its own change does not run into the fault
  if (!k.batch) await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
  await L.settle(p, 700);
  return p;
}

(async () => {
  const b = await L.start();
  for (const name of Object.keys(KINDS)) for (const w of Object.keys(WHY)) {
    const k = KINDS[name], why = WHY[w], at = name + ', ' + w + ': ';
    let p;
    try {
      p = await prepare(b, k, why);
      if (k.gone) ok(await p.locator(k.gone).count() > 0, at + 'the form is open');
      await k.fault(p); await why.go(p).catch(() => {}); await L.settle(p, 300);   // on the old book the throw comes out here: the checks say what it did
      ok(await locked(p), at + 'the book locks');
      const left = await seen(p);
      ok(!left.includes(WORD) && / 0 sheets$/.test(left) && !(k.gone && await p.locator(k.gone).count()), at + 'the form and its words leave the screen');
      ok(!!await p.$('[data-p="who-change"]') || !!await p.$('.p-name') || !!await p.$('a[href="#/prep"]'), at + 'the lock card is there, not a blank page');
      ok(await p.evaluate(() => LK_PREP.blockedRecorder()) === 'sam', at + 'the work counts as held for Sam');
      const log = await logged(p), mine = log.filter(x => CAUSES.includes(x.msg));
      ok(log.filter(x => x.msg === 'Lock screen: ' + why.reason).length === 1, at + 'the lock is in the log once, in its own words');
      const want = [k.log].concat(k.also && k.also[w] ? [k.also[w]] : []);   // a drawing asks itself again as it closes under a new sign-in
      ok(mine.length === want.length && want.every((x, i) => mine[i].kind === 'event' && mine[i].msg === x[0] && mine[i].detail === x[1]), at + 'and the cause, in fixed words ' + JSON.stringify(mine));
      ok(!log.some(x => /Quokka|pavlova/i.test(x.msg + x.detail)), at + 'nothing of the error is in the log ' + JSON.stringify(log.filter(x => /Quokka|pavlova/i.test(x.msg + x.detail))).slice(0, 900));
      // Not me, with the form still broken: asks first, then the next person gets in and finds nothing of it
      if (!await p.$('[data-p="who-change"]')) await go(p, '#/prep');
      await p.click('[data-p="who-change"]'); await run(p, 300);
      ok(await locked(p) && await p.evaluate(() => LK_PREP.blockedRecorder()) === 'sam', at + 'the first Not me tap keeps it');
      await p.click('[data-p="who-change"]'); await run(p, 500);
      ok(await p.evaluate(() => !LK_PREP.workLock() && !LK_PREP.blockedRecorder() && !LK_PREP.state.who), at + 'the second lets it go');
      await p.evaluate(() => { window.__broken = false; });   // it was Sam's form that was broken
      ok(await enter(p, 'bo'), at + 'the next person signs in');
      await go(p, k.hash); const next = await seen(p);
      ok(!next.includes(WORD) && !/1\.75/.test(next) && !await p.evaluate(() => LK_PREP.dirtyForUpdate()), at + 'and finds nothing of it');
      ok(!p.errors.some(e => /pavlova/.test(e)), at + 'no page errors ' + p.errors.join(' | ').slice(0, 900));
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    if (p) await p.context().close();
  }

  // the same person: their PIN brings them in, and what they typed is where it was
  for (const name of Object.keys(KINDS).filter(n => KINDS[n].back || KINDS[n].kept)) for (const w of ['idle', '04:00']) {
    const k = KINDS[name], at = name + ', ' + w + ', the same person: ';
    let p;
    try {
      p = await prepare(b, k, WHY[w]); await k.fault(p); await WHY[w].go(p).catch(() => {}); await p.evaluate(() => { window.__broken = false; });
      ok(await enter(p, 'sam'), at + 'their PIN brings them back');
      if (await p.evaluate(h => location.hash !== h, k.hash)) await go(p, k.hash);
      if (k.kept) {
        if (await p.locator('.ks-b[data-v="pans"]').isVisible()) { await p.locator('.ks-b[data-v="pans"]').click(); await run(p, 500); }
        ok(await p.locator('[data-p="px-resume-draft"]').count() === 1 && /1\.75/.test(await seen(p)), at + 'the batch sheet is kept as their draft');
      } else { await L.waitFor(p, s => !!document.querySelector(s), k.field, 8000); ok(await p.inputValue(k.field) === k.words, at + 'the words are still in the form'); }
      ok(!p.errors.some(e => /pavlova/.test(e)), at + 'no page errors ' + p.errors.join(' | ').slice(0, 900));
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    if (p) await p.context().close();
  }

  // nothing broken: held only when something is typed, and no word of it in the log
  for (const typed of [false, true]) {
    const at = 'nothing broken, ' + (typed ? 'a line typed: ' : 'nothing typed: '), p = await L.open(b, '#/prep', { who: 'sam', deviceMode: 'shared', extra: { [key('config', 'main')]: CFG }, wait: 1400 });
    if (typed) { await L.pLog(p); await p.fill('#p-text', WORD + ' stock'); }
    await WHY.idle.go(p);
    ok(await locked(p) && await p.evaluate(() => LK_PREP.blockedRecorder()) === (typed ? 'sam' : ''), at + 'locked, and ' + (typed ? 'held' : 'not held'));
    ok(!(await logged(p)).some(x => CAUSES.includes(x.msg)), at + 'no cause in the log'); await p.context().close();
  }
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
