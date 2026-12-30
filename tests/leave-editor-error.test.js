// A page that cannot be put away never stops a hand-over (24 Dec 2026, docs/device-sessions.md). Sign out and the second
// Not me put every open page away before the person is signed out. One that threw stopped it halfway: the later pages kept
// what was typed, and the person was still signed in, or the lock was already off. Now every page has its turn, the
// person is signed out, and the next person finds nothing of theirs. The error log gets fixed words and the page's name.
const L = require('./lib');
const M = require('../js/functions.js');
const F = require('./supplier-fixtures');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN].concat(p).join('/');
const PINS = { sam: '1111', bo: '3333' }, WORD = 'Quokka', FAULT = 'Quokka pavlova for Sam';
const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
const CFG = { people: [person('sam', 'Sam', 'head'), person('ann', 'Ann', 'sous'), person('bo', 'Bo', 'sous')], headId: 'sam', staffIds: ['sam', 'ann', 'bo'], sousIds: ['sam', 'ann', 'bo'],
  pingIds: ['sam', 'ann'], fnIds: ['sam', 'ann', 'bo'], kitSecs: [{ id: 'pans', name: 'Pans' }], showBadges: true, prepStandardsEnabled: true };
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await run(p, 1200); };
const seen = p => p.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('input,textarea')].map(e => e.value).join(' '));
const lantern = () => { const d = L.ymd(new Date(L.NOW)), t = hm => M.kat(d, M.hmMin(hm));
  return M.derive({ v: 1, status: 'draft', name: 'Lantern dinner', date: d, start: t('18:00'), loc: 'Beer garden', guests: 60, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0, rounds: [{ at: t('18:30'), note: '' }],
    lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: 'Per platter.', fp: '', qty: 3, u: M.toU([3]) }], was: {}, chg: [], cBy: 'bo', cAt: L.NOW - 86400000, by: 'bo', upd: L.NOW - 3600000 }); };

const LEFT = 'Open form not put away', LIST = 'Live list not stopped';
// every page with a clean-up of its own, in the order a hand-over calls them
const ALL = { LK_PREP_STANDARDS: 'reset', LK_INTELLIGENCE: 'reset', LK_PROOFREADER: 'reset', LK_DELIVERY: 'reset', LK_CLEANING: 'reset', LK_SUP: 'reset', LK_ORDER_NAMES: 'reset', LK_MG: 'drop', LK_FE: 'drop' };
const TYPED = {
  standards: { hash: '#/chef', field: '[data-ps-field="instruction"]', words: WORD + ' first', open: async p => {
    await p.locator('[data-p="c-group"][data-g="prep"]').click(); await L.waitFor(p, () => !!document.querySelector('[data-ps="edit"][data-id="onions"]'), null, 8000);
    await p.locator('[data-ps="edit"][data-id="onions"]').click(); await L.waitFor(p, () => !!document.querySelector('[data-ps-field="instruction"]'), null, 8000); } },
  prep: { hash: '#/prep', field: '#p-text', words: WORD + ' stock', open: L.pLog },
  // the sales reminder in the chef panel is what loads the book's own supplier list
  reminder: { hash: '#/chef', field: '[data-k="uploads-time"]', words: '10:23', open: async p => {
    await p.click('[data-p="c-group"][data-g="kitchen"]'); await p.click('[data-p="uploads-toggle"]'); await p.click('[data-p="uploads-reminder"]'); } },
  names: { hash: '#/order-names', field: '[data-on-name]', words: WORD + ' beans' },
  delivery: { hash: '#/deliveries', field: '#dl-supplier', words: WORD + ' Foods' },
  cleaning: { hash: '#/cleaning' },
  supplier: { hash: '#/suppliers/northside', field: 'input[data-sf="qty"][data-i="t-stock"]', words: '271' },
  recipe: { hash: '#/manage/r/burger', field: '#mg-name', words: WORD + ' burger' },
  drawing: { hash: '#/manage/draw/new/burger/plate', width: 1280, open: async p => { await L.dwAdd(p); await p.fill('#dw-q', 'rump'); await p.click('.dw-tile[data-v="rump"]'); } },
  fn: { hash: '#/functions/lantern', field: '#fe-name', words: WORD + ' birthday' }
};
const breaks = (obj, fn) => p => p.evaluate(([obj, fn, words]) => { window[obj][fn] = function () { throw new Error(words); }; window[obj].__old = true; }, [obj, fn, FAULT]);
const CASES = {
  'prep standards': { typed: 'standards', fault: breaks('LK_PREP_STANDARDS', 'reset'), form: 'Prep standards', broken: 'LK_PREP_STANDARDS' },
  'admin insights': { typed: 'prep', fault: breaks('LK_INTELLIGENCE', 'reset'), form: 'Admin insights', broken: 'LK_INTELLIGENCE' },
  'the proofreader': { typed: 'prep', fault: breaks('LK_PROOFREADER', 'reset'), form: 'Proofreader', broken: 'LK_PROOFREADER' },
  'order names': { typed: 'names', fault: breaks('LK_ORDER_NAMES', 'reset'), form: 'Order names', broken: 'LK_ORDER_NAMES' },
  'a delivery': { typed: 'delivery', fault: breaks('LK_DELIVERY', 'reset'), form: 'Delivery', broken: 'LK_DELIVERY' },
  'a delivery, its timer': { typed: 'delivery', form: 'Delivery', fault: p => p.evaluate(words => { const was = clearTimeout; window.clearTimeout = function (x) { const at = new Error().stack; if (/deliveries\.js/.test(at) && /at leave/.test(at) && !/accessChanged|whoSync/.test(at)) throw new Error(words); return was(x); }; }, FAULT) },
  'cleaning': { typed: 'cleaning', fault: breaks('LK_CLEANING', 'reset'), form: 'Cleaning', broken: 'LK_CLEANING' },
  'a supplier order': { typed: 'supplier', fault: breaks('LK_SUP', 'reset'), form: 'Suppliers', broken: 'LK_SUP' },
  'a supplier order, its store': { typed: 'supplier', store: true, form: 'Suppliers', ways: ['Sign out'],   // a lock lets the store go before Not me
     fault: p => p.evaluate(() => { window.__storeBroken = true; }) },
  'the supplier list': { typed: 'reminder', store: true, form: 'Supplier list', fault: p => p.evaluate(() => { window.__storeBroken = true; }) },
  'a recipe': { typed: 'recipe', fault: breaks('LK_MG', 'drop'), form: 'Recipes', broken: 'LK_MG' },
  'a recipe, the print cards': { typed: 'recipe', form: 'Recipes', fault: p => p.evaluate(words => { window.LK_RCP = Object.assign({ api: 1, mount() {}, unmount() {} }, { drop() { throw new Error(words); } }); }, FAULT) },
  'a drawing': { typed: 'drawing', fault: breaks('LK_DRAW', 'drop'), form: 'Recipes', gone: '.dw-svg' },
  'a function': { typed: 'fn', fault: breaks('LK_FE', 'drop'), form: 'Functions', broken: 'LK_FE' }
};
const WAY = {
  'Sign out': { go: p => p.evaluate(() => { try { return LK_PREP.signOut(true); } catch (e) { return 'threw'; } }) },
  'Not me': { go: async p => {
    await run(p, 11 * 60000); ok(await p.evaluate(() => !!LK_PREP.workLock()), p.at + 'locked first');
    if (!await p.$('[data-p="who-change"]')) await go(p, '#/prep');
    for (let i = 0; i < 2; i++) if (await p.evaluate(() => !!LK_PREP.workLock()) && await p.$('[data-p="who-change"]')) { await p.click('[data-p="who-change"]'); await run(p, 400); }
  } }
};
const logged = p => p.evaluate(() => { const l = (JSON.parse(localStorage.getItem('lk.errlog') || '{}').list) || {}; return Object.keys(l).map(k => ({ kind: l[k].kind, msg: l[k].msg, detail: l[k].stack || '' })); });
async function enter(p, who) {
  if (!await p.$('#pf1') && !await p.$('.p-name')) await go(p, '#/prep');
  if (!await p.$('#pf1')) { await p.click('.p-name[data-id="' + who + '"]'); await run(p, 400); }
  await p.fill('#pf1', PINS[who]); await run(p, 1800); if (!await p.evaluate(() => LK_PREP.privateAccess())) await run(p, 22000);
  return p.evaluate(who => LK_PREP.privateAccess() && LK_PREP.state.who === who, who);
}
async function prepare(b, t, store) {
  const base = F.fixture({}), main = key('config', 'main');
  const extra = Object.assign(base, { [main]: Object.assign({}, base[main], CFG), [key('functions', 'lantern')]: lantern(), [key('salesreminders', 'sam')]: { v: 1, by: 'sam', day: 0, minute: 540, enabled: true },
    [key('ordlearned', 'beans')]: { text: 'Beans', uses: 9, dow: {}, qtys: {} },
    [key('prepStandards', 'onions')]: { sectionId: 'pans', name: 'Slice onions', aliases: ['onions'], minimum: 4, unit: 'tubs', instruction: 'Slice thin', recipe: '', archived: false, v: 1, at: L.NOW - 3600000, by: 'sam' } });
  const p = await L.open(b, t.hash, { who: 'sam', deviceMode: 'shared', extra, wait: 1400, width: t.width || 390,
    init: store ? () => { let s; Object.defineProperty(window, 'LK_SUP_STORE', { configurable: true, get: () => s, set: v => { s = Object.assign({}, v, { create() { const made = v.create.apply(v, arguments), was = made.reset; made.reset = function () { if (window.__storeBroken && /at leave/.test(new Error().stack)) throw new Error('Quokka pavlova for Sam'); return was.apply(made, arguments); }; return made; } }); } }); } : undefined });
  // the other pages too, so a page after the broken one can be seen to have its turn
  await p.evaluate(async () => { const want = [['LK_PREP_STANDARDS', 'js/prep-standards.js'], ['LK_ANALYSIS', 'js/analysis-core.js'], ['LK_INTELLIGENCE', 'js/admin-intelligence.js'], ['LK_PROOFREADER', 'js/proofreader-admin.js'], ['LK_DELIVERY', 'js/deliveries.js'], ['LK_CLEANING_SCHEDULE', 'js/cleaning-schedule.js'], ['LK_CLEANING_CORE', 'js/cleaning-core.js'],
    ['LK_CLEANING', 'js/cleaning.js'], ['LK_SUP_CORE', 'js/supplier-core.js'], ['LK_SUP_STORE', 'js/supplier-store.js'], ['LK_SUP', 'js/suppliers.js'], ['LK_ORDER_NAMES', 'js/order-names.js'], ['LK_MG', 'js/manage.js'], ['LK_FE', 'js/fnedit.js']];
    for (const [k, f] of want) if (!window[k]) await LK_APP.load(f); });
  if (t.open) await t.open(p);
  if (t.field) { await L.waitFor(p, s => !!document.querySelector(s), t.field, 15000); await L.reveal(p, t.field); await p.fill(t.field, t.words); await p.evaluate(() => document.activeElement.blur()); }
  await run(p, 700);
  return p;
}
const count = (p, skip) => p.evaluate(([ALL, skip]) => { window.__turns = {}; Object.keys(ALL).forEach(k => { const m = window[k]; if (!m || k === skip) return; const was = m[ALL[k]]; window.__turns[k] = 0; m[ALL[k]] = function () { window.__turns[k]++; return was.apply(this, arguments); }; }); }, [ALL, skip || '']);
const out = p => p.evaluate(() => ({ who: LK_PREP.state.who || '', authed: !!LK_PREP.state.authed, locked: !!LK_PREP.workLock(), access: LK_PREP.privateAccess() }));

(async () => {
  const b = await L.start(), only = process.env.LK_ONLY;
  for (const name of Object.keys(CASES)) for (const w of Object.keys(WAY)) {
    if (only && !name.startsWith(only) || CASES[name].ways && !CASES[name].ways.includes(w)) continue;
    const k = CASES[name], t = TYPED[k.typed], at = name + ', ' + w + ': ';
    let p;
    try {
      p = await prepare(b, t, k.store); p.at = at;
      if (t.field) ok((await seen(p)).includes(t.words), at + 'the words are in the form');
      await count(p, k.broken); await k.fault(p);
      await WAY[w].go(p); await run(p, 600);
      const s = await out(p);
      ok(!s.who && !s.authed && !s.locked && !s.access, at + 'the person is signed out ' + JSON.stringify(s));
      const turns = await p.evaluate(() => window.__turns);
      ok(Object.keys(turns).length >= 7 && Object.keys(turns).every(x => turns[x] > 0), at + 'every other page had its turn ' + JSON.stringify(turns));
      const left = await seen(p);
      ok(!left.includes(t.words || WORD) && !(k.gone && await p.locator(k.gone).count()), at + 'nothing of theirs on the screen');
      ok(await p.evaluate(() => document.getElementById('app').innerText.trim().length > 20), at + 'the page is not blank');
      const log = await logged(p), mine = log.filter(x => x.msg === LEFT || x.msg === LIST);
      ok(mine.length === 1 && mine[0].kind === 'event' && mine[0].msg === LEFT && mine[0].detail === k.form, at + 'the log has the fixed words ' + JSON.stringify(mine));
      ok(!log.some(x => /Quokka|pavlova/i.test(x.msg + x.detail)), at + 'and nothing of the error ' + JSON.stringify(log.filter(x => /Quokka|pavlova/i.test(x.msg + x.detail))).slice(0, 500));
      // an amount (271) counts as a number of its own: the times the book keeps can have those digits inside them
      const held = v => p.evaluate(([words, v]) => { if (v) localStorage.setItem('zz', v); const has = x => /^\d+$/.test(words) ? new RegExp('(^|\\D)' + words + '(\\D|$)').test(x) : x.includes(words), hit = Object.keys(localStorage).some(k => k !== 'fake.fs' && (/^lk\.(fe|mg|dw)\.draft\./.test(k) && localStorage.getItem(k) || has(localStorage.getItem(k)))); localStorage.removeItem('zz'); return hit; }, [t.words || WORD, v]);
      if (/^\d+$/.test(t.words || '')) ok(await held('{"qty":"' + t.words + '"}') && !await held('{"at":1798' + t.words + '085463}'), at + 'the check knows an amount from a time');
      ok(!await held(''), at + 'no draft of theirs stays on the device');
      // the clean-up stays broken: the next person must not depend on it
      ok(await enter(p, 'bo'), at + 'the next person signs in');
      ok(!await p.evaluate(() => LK_PREP.dirtyForUpdate()), at + 'and nothing counts as unsaved for them');
      await go(p, t.hash); if (t.open) await t.open(p).catch(() => {}); await run(p, 600);
      const next = await seen(p);
      ok(!next.includes(t.words || WORD) && (!t.field || ['standards', 'reminder', 'names'].includes(k.typed) || !!await p.$(t.field)), at + 'the page opens fresh, with nothing of the last person');
      ok(!p.errors.some(e => /pavlova/.test(e)), at + 'no page errors ' + p.errors.join(' | ').slice(0, 500));
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    if (p) await p.context().close();
  }
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
