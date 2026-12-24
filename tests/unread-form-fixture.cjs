// An open form that cannot be read counts as unsaved everywhere the book asks (24 Dec 2026, docs/device-sessions.md):
// Sign out, Update now, a change of device and closing the tab ask first and go on after the second tap; a reload nobody
// asked for does not wait for it. The error log gets fixed words. A draft goes with its person, also one an editor saves late.
// A form that could not be put away at a hand-over is given back to nobody, and a clean-up in another file that throws
// never stops the lock, Sign out or the PIN box.
// Two files, unread-form.test.js and unread-form-2.test.js, run every second step each, so neither is long on GitHub.
const L = require('./lib');
const M = require('../js/functions.js');
const F = require('./supplier-fixtures');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN].concat(p).join('/');
const WORD = 'Quokka', FAULT = 'Quokka pavlova for Sam', UNREAD = 'Unsaved work not read';
const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
const CFG = { people: [person('sam', 'Sam', 'head'), person('ann', 'Ann', 'sous'), person('bo', 'Bo', 'sous')], headId: 'sam', staffIds: ['sam', 'ann', 'bo'], sousIds: ['sam', 'ann', 'bo'],
  pingIds: ['sam', 'ann'], fnIds: ['sam', 'ann', 'bo'], kitSecs: [{ id: 'pans', name: 'Pans' }], showBadges: true };
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
const day = L.ymd(new Date(L.NOW)), t = hm => M.kat(day, M.hmMin(hm));
const lantern = M.derive({ v: 1, status: 'draft', name: 'Lantern dinner', date: day, start: t('18:00'), loc: 'Beer garden', guests: 60, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0, rounds: [{ at: t('18:30'), note: '' }],
  lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: 'Per platter.', fp: '', qty: 3, u: M.toU([3]) }], was: {}, chg: [], cBy: 'bo', cAt: L.NOW - 86400000, by: 'bo', upd: L.NOW - 3600000 });
const FORMS = {
  Cleaning: { hash: '#/cleaning', mod: 'LK_CLEANING', drop: 'reset' },
  Delivery: { hash: '#/deliveries', mod: 'LK_DELIVERY', drop: 'reset', field: '#dl-supplier', words: WORD + ' Foods' },
  Recipes: { hash: '#/manage/r/burger', mod: 'LK_MG', drop: 'drop', field: '#mg-name', words: WORD + ' burger', draft: true },
  'Recipes (a drawing)': { hash: '#/manage/draw/new/burger/plate', mod: 'LK_DRAW', drop: 'drop', log: 'Recipes', draft: true, width: 1280, open: async p => { await L.dwAdd(p); await p.fill('#dw-q', 'rump'); await p.click('.dw-tile[data-v="rump"]'); } },
  Functions: { hash: '#/functions/lantern', mod: 'LK_FE', drop: 'drop', field: '#fe-name', words: WORD + ' birthday', draft: true },
  Suppliers: { hash: '#/suppliers/northside', mod: 'LK_SUP', drop: 'reset', field: 'input[data-sf="qty"][data-i="t-stock"]', words: '271' },
  'Prep pages': { hash: '#/prep', mod: 'LK_PREP_EXPIRY_UI', ask: 'hasDraft', drop: 'reset', field: '#p-text', words: WORD + ' stock', open: L.pLog }
};
async function open(b, name, o) {
  const k = FORMS[name], base = F.fixture({}), main = key('config', 'main');
  const extra = Object.assign(base, { [main]: Object.assign({}, base[main], CFG), [key('functions', 'lantern')]: lantern });
  const p = await L.open(b, k.hash, Object.assign({ who: 'sam', deviceMode: 'shared', extra, wait: 1400, width: k.width || 390 }, o));
  if (k.open) await k.open(p);
  if (k.field) { await L.waitFor(p, s => !!document.querySelector(s), k.field, 15000); await L.reveal(p, k.field); await p.fill(k.field, k.words); await p.evaluate(() => document.activeElement.blur()); }
  await run(p, 900); return p;
}
const breakMod = (p, mod, fns) => p.evaluate(([mod, fns, words]) => { fns.forEach(fn => { const m = window[mod], was = m[fn]; m[fn] = function () { throw new Error(words); }; (window.__mend = window.__mend || []).push(() => { m[fn] = was; }); }); }, [mod, fns, FAULT]);
const breaks = (p, name, fns) => breakMod(p, FORMS[name].mod, fns);
const mend = p => p.evaluate(() => { (window.__mend || []).reverse().forEach(f => f()); window.__mend = []; });
const log = p => p.evaluate(() => { const l = (JSON.parse(localStorage.getItem('lk.errlog') || '{}').list) || {}; return Object.keys(l).map(k => ({ kind: l[k].kind, msg: l[k].msg, detail: l[k].stack || '' })); });
const asks = p => p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
const drafts = p => p.evaluate(() => Object.keys(localStorage).filter(k => /^lk\.(fe|mg|dw)\.draft\./.test(k) && localStorage.getItem(k)));
const here = p => p.evaluate(() => ({ who: LK_PREP.state.who || '', authed: !!LK_PREP.state.authed, locked: !!LK_PREP.workLock() }));
// Sam taps their name if it is asked for and types their PIN
const enter = async p => {
  if (!await p.$('#pf1') && !await p.$('.p-name')) { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 900); }
  if (!await p.$('#pf1') && await p.$('.p-name[data-id="sam"]')) { await p.click('.p-name[data-id="sam"]'); await run(p, 500); }
  if (await p.$('#pf1')) { await p.fill('#pf1', '1111'); await run(p, 1500); }
  return p.evaluate(() => LK_PREP.privateAccess() && LK_PREP.state.who === 'sam');
};
// the form opened again, and whether the words typed before are in it (a drawing: whether a food is on the plate)
// here: the page they signed in on is the form's own already. offered: the page offers changes this device kept
const again = async (p, name, here) => {
  const k = FORMS[name];
  if (!here) { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 900); await p.evaluate(h => { location.hash = h; }, k.hash); }
  await run(p, 1500); if (name === 'Prep pages') await L.pLog(p);
  const offered = await p.evaluate(() => /This device kept|not saved yet/i.test(document.getElementById('app').innerText));
  if (!k.field) return p.evaluate(offered => ({ open: !!document.querySelector('.dw-svg') || offered, words: offered || !!document.querySelector('.dw-svg [data-i]') }), offered);
  const there = await L.waitFor(p, s => !!document.querySelector(s), k.field, 15000).then(() => true, () => false);
  return { open: there, words: offered || there && (await p.locator(k.field).inputValue()).includes(k.words) };   // words typed after them too
};
// js/prep.js as it was before it asked for the forms: only its own parts, and nothing that says it asks for them
const olderPrep = src => {
  const own = src.replace('(draftsForUpdate(false, { readable: own }) || coolingBusy())', '(typedParts(false).some(f => f()) || coolingBusy())').replace(/ *closeAsks: true,.*\n/, '');
  if (own.includes('closeAsks: true') || !own.includes('typedParts(false).some')) throw new Error('js/prep.js asks in another place now');
  return 'window.__older = true;\n' + own;
};
const tap = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
// part: 0 or 1
module.exports = part => (async () => {
  const b = await L.start(), only = process.env.LK_ONLY; let nth = 0;
  const step = async (name, fn) => { if (nth++ % 2 !== part) return; if (only && !name.startsWith(only)) return; const box = {}; try { await fn(box); } catch (e) { ok(false, name + ': ' + String(e.message || e).split('\n')[0]); } if (box.p) await box.p.context().close(); };
  for (const name of Object.keys(FORMS)) for (const width of [390, 1280]) await step(name + ' ' + width, async box => {
    if (FORMS[name].width && FORMS[name].width !== width) return;
    const at = name + ', ' + width + ': ', k = FORMS[name], p = box.p = await open(b, name, { width });
    await breaks(p, name, [k.ask || 'dirty']);
    const said = await p.evaluate(() => { const go = f => { try { return f(); } catch (e) { return 'threw'; } }; return { unsaved: go(() => LK_PREP.unsaved()), here: go(() => LK_PREP.unsavedHere()), update: go(() => lkDirty()), self: go(() => lkUnsaved()), night: go(() => LK_PREP.nightBusy()) }; });
    ok(said.unsaved === true && said.here === true && said.update === true && said.night === true, at + 'it counts as unsaved ' + JSON.stringify(said));
    // on Prep only the batch labels are broken: the line typed beside them can be read, and holds the reload
    const typed = name === 'Prep pages';
    ok(said.self === typed, at + (typed ? 'the typed line beside the broken labels holds a reload nobody asked for' : 'a reload nobody asked for does not wait for it') + ' ' + JSON.stringify(said.self));
    await p.evaluate(() => { lkOwnAt = Date.now(); }); ok(await asks(p) === typed, at + (typed ? 'and that reload asks' : 'and that reload does not ask'));
    await p.evaluate(() => { lkOwnAt = 0; });
    ok(await asks(p) === true, at + 'closing the tab asks first');
    ok(await p.evaluate(() => LK_PREP.changeDevice('personal', false).then(x => x, () => 'threw')).catch(() => 'threw') === false && (await here(p)).authed, at + 'a change of device asks first');
    ok(await tap(p, '[data-who="menu"]'), at + 'the chef hat menu opens'); await run(p, 400);
    await tap(p, '[data-who="out"]'); await run(p, 400);
    const one = await here(p), words = await p.evaluate(() => (document.querySelector('[data-who="out"] small') || {}).textContent || '');
    ok(one.authed && one.who === 'sam' && words === 'Not saved yet. Tap again to sign out', at + 'the first tap on Sign out says so ' + JSON.stringify([one, words]));
    if (k.field) ok(await p.locator(k.field).inputValue().catch(() => '') === k.words, at + 'and keeps what was typed');
    await tap(p, '[data-who="out"]'); await run(p, 900);
    const two = await here(p); ok(!two.who && !two.authed && !two.locked, at + 'the second tap signs out ' + JSON.stringify(two));
    ok(!(await drafts(p)).length, at + 'no draft stays');
    const l = await log(p), mine = l.filter(x => x.msg === UNREAD);
    ok(mine.length === 1 && mine[0].kind === 'event' && mine[0].detail === (k.log || name), at + 'the log has the fixed words ' + JSON.stringify(mine));
    const sent = await p.evaluate(() => { const d = __fake.dump(); return Object.keys(d).filter(k => /errors|errlog/i.test(k)).map(k => JSON.stringify(d[k])).join(' '); });
    ok(!/pavlova/.test(JSON.stringify(l) + sent) && !p.errors.some(e => /pavlova/.test(e)), at + 'and never the error, on the device or in the shared log');
  });
  // a readable form beside the broken one still holds a reload nobody asked for
  await step('beside', async box => {
    // Recipes is asked before Suppliers, so the broken one comes first
    const p = box.p = await open(b, 'Suppliers'); await p.evaluate(() => LK_APP.load('js/manage.js')); await breaks(p, 'Recipes', ['dirty']);
    ok(await p.evaluate(() => lkUnsaved()) === true, 'beside a broken form, words that can be read still hold the reload');
    await p.evaluate(() => { lkOwnAt = Date.now(); }); ok(await asks(p) === true, 'and the reload asks for them');
    ok((await log(p)).some(x => x.msg === UNREAD && x.detail === 'Recipes'), 'the broken one was asked first');
    await breaks(p, 'Suppliers', ['dirty']); await p.evaluate(() => { lkOwnAt = Date.now(); }); ok(await asks(p) === false, 'the book\'s own reload is not stopped by forms that cannot be read');
    await run(p, 4000); ok(await asks(p) === true, 'a tab closed later asks again');
  });
  // an editor that cannot be put away saves its draft late: not once its person has gone
  // and the form itself is given back to nobody, the same person signed in again included
  for (const name of Object.keys(FORMS).filter(n => FORMS[n].field || FORMS[n].draft)) for (const way of ['Sign out', 'Not me']) await step('late ' + name + ' ' + way, async box => {
    const at = name + ', ' + way + ', a late save: ', k = FORMS[name], p = box.p = await open(b, name), n = k.draft ? 1 : 0;
    ok((await drafts(p)).length === n, at + 'the draft is kept while they are signed in');
    await breaks(p, name, [k.drop, 'unmount']);
    if (way === 'Sign out') {
      if (k.field) await p.fill(k.field, k.words + ' two'); else await p.keyboard.press('ArrowRight');   // the save is still to come
      await p.evaluate(() => LK_PREP.signOut(true));
    } else {
      await run(p, 11 * 60000); ok((await here(p)).locked && (await drafts(p)).length === n, at + 'a lock keeps it');
      if (!await p.$('[data-p="who-change"]')) { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 1000); }
      for (let i = 0; i < 2; i++) if (await p.$('[data-p="who-change"]') && (await here(p)).locked) { await p.click('[data-p="who-change"]'); await run(p, 400); }
    }
    ok(!(await here(p)).who, at + 'they are signed out'); await run(p, 1500); await asks(p); await run(p, 600);
    ok(!(await drafts(p)).length, at + 'no draft of theirs comes back ' + JSON.stringify(await drafts(p)));
    // Sign out: the same person signs in on the form's own page, straight into it. Not me: another page comes first
    const direct = way === 'Sign out';
    if (!direct) { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 1500); ok(!(await drafts(p)).length, at + 'nor on the next page'); }
    await mend(p); ok(await enter(p), at + 'the same person signs in again');
    const back = await again(p, name, direct); ok(!direct || await p.evaluate(h => location.hash === h, k.hash), at + 'on the same page'); ok(back.open && !back.words, at + 'and opens the same form without the words let go ' + JSON.stringify(back));
    await asks(p); await run(p, 1500); ok(!(await drafts(p)).length, at + 'and no draft of them comes back ' + JSON.stringify(await drafts(p)));
  });
  // an ordinary lock is no hand-over: the same person gets a form with a draft back
  for (const name of Object.keys(FORMS).filter(n => FORMS[n].draft)) await step('lock ' + name, async box => {
    const at = name + ', the screen locks and the same person is back: ', p = box.p = await open(b, name);
    await run(p, 11 * 60000); ok((await here(p)).locked && await enter(p), at + 'signed in again');
    await again(p, name);
    // the words themselves, in the form: straight away, or after the tap on Keep editing them. A kept draft alone is not enough
    const keep = p.locator('[data-mg="kept-use"], [data-dw="kept-use"], [data-fe="kept-use"]').filter({ visible: true }).first(), asked = await keep.count() > 0;
    if (asked) { await keep.click(); await run(p, 900); }
    const k = FORMS[name], shown = k.field ? await p.locator(k.field).inputValue().catch(() => '') : await p.evaluate(() => document.querySelectorAll('.dw-svg [data-i]').length);
    ok(k.field ? shown === k.words : shown > 0, at + 'the words are back in the form ' + JSON.stringify([asked, shown]));
  });
  // a clean-up in another file that throws: the page is covered, the person cleared, the session ended and the PIN box there
  // is: what is open on the screen when its own close throws; it has to be gone as well
  const CLEAN = { 'the Prep chart': ['LK_PREP_STANDARDS', 'clearChart'], 'the error log': ['LK_ERR', 'event'], 'the functions list': ['LK_FN', 'watch'],
    'the open list': ['LK_UX', 'close', 'dialog.ux-picker[open]', async p => { await p.locator('.p-sheet .ux-trigger, .p-sheet [aria-haspopup="dialog"], .p-sheet [aria-haspopup="listbox"]').filter({ visible: true }).first().click(); }],
    'the function sheet': ['LK_FN', 'sheetAway', '.fn-pop', async p => { await p.evaluate(() => { location.hash = '#/fn'; }); await run(p, 1200); await p.locator('[data-fn="open"][data-id="lantern"]').filter({ visible: true }).first().click(); }],
    // its own close cannot be reached from here, so taking it off the screen throws
    'the line sheet': ['', '', '#lm-sheet .sheet', async p => { await tap(p, '.sheet-bg[data-p="p-log-close"]'); await run(p, 400); await p.locator('.nb-more').filter({ visible: true }).first().click(); await run(p, 400); await p.evaluate(words => { document.querySelector('#lm-sheet').remove = () => { throw new Error(words); }; }, FAULT); }] };
  for (const what of Object.keys(CLEAN)) for (const way of ['idle', 'Sign out', 'Not me']) await step('clean ' + what + ' ' + way, async box => {
    const [mod, fn, is, show] = CLEAN[what]; if (is && way === 'Not me') return;   // the lock before it has closed it already
    const at = what + ' throws, ' + way + ': ', p = box.p = await open(b, 'Prep pages', { extra: Object.assign(F.fixture({}), { [key('config', 'main')]: Object.assign({}, F.fixture({})[key('config', 'main')], CFG), [key('functions', 'lantern')]: M.derive(Object.assign({}, lantern, { status: 'confirmed', confBy: 'bo', confAt: L.NOW - 86400000 })) }) });
    if (is) { await show(p); await run(p, 500); ok(await p.evaluate(s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length), is), at + 'it is open on the screen'); }
    if (mod === 'LK_PREP_STANDARDS') await p.evaluate(() => LK_APP.load('js/prep-standards.js'));
    if (way === 'Not me') { await run(p, 11 * 60000); ok((await here(p)).locked, at + 'locked first'); }
    if (mod) await breakMod(p, mod, [fn]);
    if (way === 'idle') await run(p, 11 * 60000);
    else if (way === 'Sign out') await p.evaluate(() => { try { LK_PREP.signOut(true); } catch (e) {} });
    else for (let i = 0; i < 2; i++) if ((await here(p)).locked && await p.$('[data-p="who-change"]')) { await p.click('[data-p="who-change"]'); await run(p, 400); }
    await run(p, 900);
    const s = await here(p), sess = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('lk.prep.sess') || '{}'); } catch (e) { return {}; } });
    ok(!s.authed && (way === 'idle' ? s.locked : !s.who && !s.locked) && !sess.by, at + (way === 'idle' ? 'locked' : 'signed out') + ', the session ended ' + JSON.stringify([s, sess]));
    ok(!(await p.innerText('body')).includes(WORD) && !await p.$('#p-text'), at + 'the page is covered');
    if (is) ok(!await p.$(is) && !(await p.evaluate(() => document.documentElement.className)).split(/\s+/).some(c => /-open$/.test(c)), at + 'and it is off the screen');
    ok(!!await p.$(way === 'idle' ? '#pf1' : '.p-name'), at + (way === 'idle' ? 'the PIN box is there' : 'the names are there'));
    ok(!/pavlova/.test(JSON.stringify(await log(p))), at + 'the log has no error text');
    ok(await enter(p), at + 'the PIN lets them in again, with the fault still there');
  });
  // Admin on a personal phone at 04:00 is no locked page to the app: the lock itself is asked. Admin has no PIN box of its
  // own; the page behind the lock still comes, and Prep has the box
  for (const width of [390, 1280]) for (const admin of [false, true]) await step('personal ' + width + (admin ? ' head chef' : ''), async box => {
    const cutoff = Date.parse(day + 'T04:00:00+10:00'), at = 'a personal device, ' + width + (admin ? ', the head chef with Google: ' : ', nobody on Google: ');
    const p = box.p = await open(b, 'Delivery', { deviceMode: 'personal', clock: cutoff - 120000, width, admin }); await p.evaluate(() => { location.hash = '#/admin'; }); await run(p, 1200);
    const root = () => p.evaluate(() => (document.getElementById('prep-root') || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim());
    const was = await root(); ok((await here(p)).authed && !await p.$('#pf1') && was.length > 20, at + 'Admin is open before 04:00');
    await breakMod(p, 'LK_DELIVERY', ['unmount']);
    await run(p, 150000); const s = await here(p), now = await root(), tabs = await p.$$eval('#prep-root [data-p="atab"]', l => l.length);
    ok(!s.authed && s.locked && now.length > 20 && !tabs, at + 'a form that throws as it closes at 04:00: locked, the page is not blank and nothing of Admin shows ' + JSON.stringify([s, tabs, now.slice(0, 160)]));
    ok((await log(p)).some(x => x.msg === 'Open form not closed at a lock' && x.detail === 'Delivery'), at + 'and the log says so in fixed words');
    // a way to the PIN box that a person can see and tap, not an address typed by the test
    const way = p.locator('#app a[href="#/prep"]:visible, #app [data-p="home"]:visible').first();
    if (!await p.$('#pf1')) { const words = await way.innerText().catch(() => ''); ok(!!words.trim(), at + 'a visible way to the PIN box: ' + words.trim()); await way.click().catch(() => {}); await run(p, 900); }
    ok(!!await p.$('#pf1'), at + 'the PIN box comes'); ok(await enter(p), at + 'and the PIN lets them in');
  });
  // an ordinary change of page: the next page opens, and the form's own words stay out of the log
  for (const name of ['Functions', 'Recipes', 'Delivery', 'Suppliers', 'Cleaning']) await step('page ' + name, async box => {
    const at = name + ' throws as its page closes, nobody locked: ', p = box.p = await open(b, name); await breaks(p, name, ['unmount']);
    await p.evaluate(() => { location.hash = '#/settings'; }); await run(p, 1200);
    ok(await p.evaluate(() => /Settings/.test((document.querySelector('main h1, main h2') || {}).textContent || '')) && (await here(p)).authed, at + 'Settings opens');
    await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 1200); ok(!!await p.$('#prep-root .nb'), at + 'and Prep after it');
    const l = await log(p), sent = await p.evaluate(() => { const d = __fake.dump(); return Object.keys(d).filter(k => /errors|errlog/i.test(k)).map(k => JSON.stringify(d[k])).join(' '); });
    ok(l.some(x => x.msg === 'Open form not put away' && x.detail === name) && !/pavlova/.test(JSON.stringify(l) + sent) && !p.errors.length, at + 'the log has the fixed words only ' + JSON.stringify(l.map(x => x.msg)));
  });
  // a new drawing with only its plate changed is work too; an untouched one is not
  // nor does one kept by the book before this one say which it is, so it asks (old)
  for (const changed of [true, false, 'old']) await step('plate ' + changed, async box => {
    const at = 'a new drawing, ' + (changed ? 'only the plate changed' + (changed === 'old' ? ', kept by the book before: ' : ': ') : 'untouched: '), p = box.p = await L.open(b, '#/manage/draw/new/burger/plate', { who: 'sam', deviceMode: 'shared', extra: Object.assign(F.fixture({}), { [key('config', 'main')]: Object.assign({}, F.fixture({})[key('config', 'main')], CFG) }), wait: 1400, width: 1280 });
    ok(await L.waitFor(p, () => !!document.querySelector('.dw-svg'), null, 15000).then(() => true, () => false), at + 'it is open');
    if (changed) { const was = await p.evaluate(() => document.querySelector('.dw-svg').innerHTML); await L.waitFor(p, () => !!document.querySelector('.dw-ctx'), null, 15000); await L.choose(p, '[data-dw="panel"][data-v="ware"]'); await L.settle(p, 200); await L.choose(p, '.dw-ware [data-dw="ware"][data-v="2"]'); await run(p, 900); ok(await p.evaluate(was => document.querySelector('.dw-svg').innerHTML !== was, was), at + 'the plate is another one'); }
    await run(p, 900); ok(!await p.$('.dw-svg [data-i]'), at + 'no food on it');
    await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 1200);
    if (changed === 'old') ok(await p.evaluate(() => { const k = Object.keys(localStorage).filter(k => /^lk\.dw\.draft\./.test(k)); k.forEach(k => { const v = JSON.parse(localStorage[k]); delete v.plain; localStorage.setItem(k, JSON.stringify(v)); }); return k.length; }) === 1, at + 'its draft says nothing about itself');
    await tap(p, '[data-who="menu"]'); await run(p, 400); await tap(p, '[data-who="out"]'); await run(p, 600);
    ok((await here(p)).authed === !!changed, at + (changed ? 'the first tap on Sign out asks' : 'one tap signs out'));
    if (changed) { await tap(p, '[data-who="out"]'); await run(p, 900); ok(!(await here(p)).who && !(await drafts(p)).length, at + 'the second lets it go'); }
  });
  // a draft that is only kept on the device: Sign out asks first, with its editor closed or not loaded since the page opened
  for (const name of Object.keys(FORMS).filter(n => FORMS[n].draft)) for (const how of ['closed', 'not loaded']) await step('stored ' + name + ' ' + how, async box => {
    const at = name + ', only kept on the device, its editor ' + how + ': ', p = box.p = await open(b, name);
    await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 1200);
    if (how === 'not loaded') { await p.reload({ waitUntil: 'load' }); await L.settle(p, 1300); }
    ok((await here(p)).authed && (await drafts(p)).length === 1 && !await p.evaluate(() => LK_PREP.unsaved()), at + 'signed in, the draft kept, and nothing holds an update');
    await tap(p, '[data-who="menu"]'); await run(p, 400); await tap(p, '[data-who="out"]'); await run(p, 400);
    const words = await p.evaluate(() => (document.querySelector('[data-who="out"] small') || {}).textContent || '');
    ok((await here(p)).authed && (await drafts(p)).length === 1 && words === 'Not saved yet. Tap again to sign out', at + 'the first tap asks ' + JSON.stringify(words));
    await tap(p, '[data-who="out"]'); await run(p, 900);
    ok(!(await here(p)).who && !(await drafts(p)).length, at + 'the second tap signs out and lets it go');
  });
  // changing or forgetting the device clears the same drafts, whoever kept them
  for (const name of Object.keys(FORMS).filter(n => FORMS[n].draft)) for (const how of ['Forget this device', 'Change device type']) await step('device ' + name + ' ' + how, async box => {
    const at = name + ', only kept on the device, ' + how + ': ', p = box.p = await open(b, name);
    await p.evaluate(() => { Object.keys(localStorage).filter(k => /^lk\.(fe|mg|dw)\.draft\./.test(k)).forEach(k => { const v = JSON.parse(localStorage[k]); if (v.identity) { v.identity = v.identity.replace(/[^|]*$/, 'ann'); localStorage.setItem(k, JSON.stringify(v)); } }); location.hash = '#/settings'; });
    await p.reload({ waitUntil: 'load' }); await L.settle(p, 1300);
    const go = async () => {
      await L.setRow(p, 'device');
      if (how === 'Forget this device') { await p.click('[data-act="device-forget"]'); }
      else { await p.click('[data-act="device-choice"]'); await run(p, 400); await p.click('[data-device="personal"]'); }
      await run(p, 500);
    };
    await go(); ok(!!await p.$('#lk-device-discard[open]') && (await here(p)).authed && (await drafts(p)).length === 1, at + 'it asks first');
    await p.click('#lk-device-discard [data-keep]'); await run(p, 500); ok((await here(p)).authed && (await drafts(p)).length === 1, at + 'Keep working keeps it');
    await go(); await p.click('#lk-device-discard [data-discard]'); await run(p, 1200);
    ok(!(await here(p)).authed && !(await drafts(p)).length, at + 'Discard changes the device and lets it go');
  });
  // each part of the pages js/prep.js draws is asked on its own: one that cannot be read never hides the words in the next
  await step('parts', async box => {
    const p = box.p = await open(b, 'Prep pages'); await p.fill('#p-text', ''); await run(p, 500);
    const said = await p.evaluate(word => {
      const S = LK_PREP.state, bad = { toString() { throw new Error('part'); }, toJSON() { throw new Error('part'); } }, out = { none: lkUnsaved() };
      const pair = (name, broken, beside) => { const was = {}; [broken, beside].forEach(x => Object.keys(x).forEach(k => { was[k] = S[k]; S[k] = x[k]; })); try { out[name] = lkUnsaved(); } catch (e) { out[name] = 'threw'; } Object.assign(S, was); };
      const wf = t => ({ text: t, amt: '', act: '' }), xf = t => ({ text: t, amt: '', note: '', basket: [] });
      pair('people, a list of names beside it', { draft: bad }, { bulk: word });
      pair('a list of names, a ping beside it', { bulk: bad }, { nf: { text: word }, nOpen: true, nfSnap: '' });
      pair('Prep, Orders beside it', { text: bad }, { otext: word });
      pair('Orders, Wastage beside it', { otext: bad }, { wf: wf(word) });
      pair('Wastage, Transfers beside it', { wf: bad }, { xf: xf(word) });
      pair('Transfers, a list of names beside it', { xf: bad }, { bulk: word });
      return out;
    }, WORD);
    ok(said.none === false, 'nothing typed on the Prep pages: nothing holds a reload nobody asked for');
    Object.keys(said).filter(k => k !== 'none').forEach(k => ok(said[k] === true, 'cannot be read: ' + k + ' still holds the reload ' + JSON.stringify(said[k])));
  });
  // a page opened before this book has a js/prep.js that asks only for its own parts when the tab closes, and gets the
  // newest form file: the form asks for itself there, and only there
  for (const name of ['Delivery', 'Recipes', 'Recipes (a drawing)', 'Functions', 'Suppliers']) for (const older of [true, false]) await step('older ' + name + ' ' + older, async box => {
    const at = name + (older ? ', in a page opened before this book: ' : ', in this book: '), p = box.p = await open(b, name, older ? { prepJs: olderPrep } : {});
    ok(await p.evaluate(() => LK_PREP.unsaved()) && await p.evaluate(() => !!window.__older) === older, at + 'something is not saved');
    const n = await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); let n = 0; e.preventDefault = function () { n++; Event.prototype.preventDefault.call(this); }; window.dispatchEvent(e); return n; });
    ok(older ? n > 0 : n === 1, at + 'closing the tab asks' + (older ? '' : ' once') + ' ' + n);
  });
  if (part === 0) ok(['cleaning', 'deliveries', 'draw', 'fnedit', 'manage', 'suppliers'].every(f => /beforeunload[^\n]*!\(window\.LK_PREP && window\.LK_PREP\.closeAsks\) && [^\n]*dirty\(\)/.test(require('fs').readFileSync(__dirname + '/../js/' + f + '.js', 'utf8'))), 'every form asks for itself in an older page');
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
