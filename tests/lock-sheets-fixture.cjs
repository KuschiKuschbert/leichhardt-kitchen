// A lock and a hand-over take every sheet off the screen (24 Dec 2026, docs/device-sessions.md). A sheet sits over the
// page, so one left open kept the last person's day, guide, video or list in front of the PIN box. Each kind that
// sheetOpen() in js/prep.js knows is opened here the way a person opens it, then the screen locks or is handed over.
// A new kind of sheet named there without a row here fails the last check. A slip with Undo, the season's story and the
// paper's copy of Records are here too. Behind each one there must be a way in: the PIN box, the names or Try again.
// All of it is too long for one file on GitHub (FILE_TIMEOUT), so lock-sheets.test.js and lock-sheets-2 to -5 each run
// every fifth sheet of the list: one more sheet lands in one of them by itself. The first also checks the list.
const fs = require('fs'), path = require('path');
const L = require('./lib'), M = require('../js/functions.js');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN].concat(p).join('/');
const day = L.ymd(new Date(L.NOW)), t = hm => M.kat(day, M.hmMin(hm));
const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
const CFG = { people: [person('sam', 'Sam', 'head'), person('ann', 'Ann', 'sous'), person('bo', 'Bo', 'staff')], headId: 'sam', staffIds: ['sam', 'ann', 'bo'], sousIds: ['sam', 'ann'], pingIds: ['sam', 'ann'], fnIds: ['sam', 'ann'],
  kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'larder', name: 'Larder' }], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 1320 }], showBadges: true, staffSee: { guides: true, pings: true, minutes: true, cleaning: true } };
const lantern = M.derive({ v: 1, status: 'confirmed', name: 'Lantern dinner', date: day, start: t('18:00'), loc: 'Beer garden', guests: 60, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0, rounds: [{ at: t('18:30'), note: '' }],
  lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: '', fp: '', qty: 3, u: M.toU([3]) }], was: {}, chg: [], cBy: 'ann', cAt: L.NOW - 86400000, confBy: 'ann', confAt: L.NOW - 86400000, by: 'ann', upd: L.NOW - 3600000 });
const base = Object.assign({ [key('config', 'main')]: CFG,
  [key('team', day)]: { day, on: [{ id: 'sam', sh: 'lunch', sec: 'grill' }, { id: 'ann', sh: 'lunch', sec: 'larder' }, { id: 'bo', sh: 'lunch', sec: 'grill' }], br: [{ id: 'bo', sh: 'lunch', at: 960, len: 30 }, { id: 'ann', sh: 'lunch', at: 835, len: 60 }, { id: 'sam', sh: 'lunch', at: 960, len: 30 }], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'ann' },
  [key('functions', 'lantern')]: lantern, [key('tutorials', 'staff')]: { links: { prep: { w: 'AAAAAAAAAAA', t: 'BBBBBBBBBBB' } }, at: L.NOW - 86400000, by: 'sam' },
  [key('days', day, 'items', 'job0')]: { text: 'Quokka stock', station: 'Grill', qty: '1 tub', done: false, deleted: false, addedAt: L.NOW - 300000, addedBy: 'Ann', addedById: 'ann' } }, L.guides());
const DEC27 = Date.UTC(2026, 11, 26, 22, 0), recap = x => Object.assign({ season: '2026', from: '2026-11-05', to: '2026-12-24', until: { __fakeTimestamp: Date.UTC(2027, 4, 7, 14, 0) }, at: DEC27 - 86400000, by: 'season-script' }, x);
const back = n => L.ymd(new Date(L.NOW - n * 86400000));
const run = async (p, ms) => { await p.clock.runFor(ms).catch(() => {}); await L.settle(p, 300); };
const tap = async (p, sel) => { await L.waitFor(p, s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length), sel, 12000); await p.locator(sel).filter({ visible: true }).first().click(); await run(p, 500); };
// kind: its name in sheetOpen(); is: what is on the screen while it is open
const SHEETS = {
  'Your day': { kind: 'tmPop', hash: '#/', who: 'bo', is: '.tm-dw', open: p => tap(p, '[data-tm="day"]') },
  'Your section today': { kind: 'ksPop', hash: '#/prep', who: 'bo', is: '.ks-wrap', open: async p => { await p.evaluate(() => LK_PREP.secOpen()); await run(p, 400); } },
  Pings: { kind: 'npop', hash: '#/prep', is: '.nt-wrap', extra: { [key('notes', 'n1')]: { text: 'Safety: fryer 2 is out', tag: 'safety', start: day, until: day, dows: [], tm: 0, removed: false, at: 1, by: 'ann' } },
    open: async p => { if (!await p.$('.nt-wrap')) await tap(p, '[data-note="open"]'); } },
  'Mail waiting': { kind: 'mlPop', hash: '#/', is: '.mlp-wrap', first: '#/recipes', admin: true, extra: L.mail(), open: async p => { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await run(p, 900); } },   // it never comes up over a recipe
  'Holiday orders': { kind: 'hqPop', hash: '#/', is: '.hqp-wrap', admin: true, personal: true, holq: true, clock: Date.parse('2026-12-04T14:30:00+10:00'),
    extra: { [key('config', 'main')]: Object.assign({}, CFG, { cutoffs: [{ id: 'sg', name: 'Quokka Foods', dd: [1, 4], at: 840, pre: 1, lead: 240 }], pinOpen: { sam: 0, ann: 0, bo: 0 }, cutHols: {} }) }, open: p => L.waitFor(p, () => !!document.querySelector('.hqp-wrap'), null, 12000) },
  'A guide page': { kind: 'gz', hash: '#/guides/combi', is: '.gz-wrap', open: p => tap(p, '[data-p="g-zoom"][data-i="0"]') },
  'A guide video': { kind: 'gv', hash: '#/guides/v-prep', is: '.gv-wrap', open: async p => { await tap(p, '.g-vplay'); if (!await p.$('.gv-wrap iframe')) throw new Error('the video is not playing'); } },
  'Why was it wasted': { kind: 'S.sheet', hash: '#/waste', is: 'dialog.ux-picker',
    // no button opens this list today (the reasons are buttons in Log wastage), so the test adds one
    open: async p => { await L.wLog(p); await p.evaluate(() => { const b = document.createElement('button'); b.setAttribute('data-p', 'sheet'); document.querySelector('.w-sheet').appendChild(b); b.click(); }); await run(p, 500); } },
  'The chef hat menu': { kind: '.wm-wrap', hash: '#/prep', is: '.wm-wrap', open: p => tap(p, '.wtop-who') },
  'The cooling clock': { kind: '.cooling-wrap', hash: '#/prep', is: '.cooling-wrap', open: async p => { await p.evaluate(() => LK_PREP.coolingOpen(document.querySelector('.cooling-chip'))); await run(p, 400); } },
  'A function': { kind: '.fn-pop', hash: '#/fn', is: '.fn-pop', open: p => tap(p, '[data-fn="open"][data-id="lantern"]') },
  // the tick's slip carries the job's words and an Undo, and no line of its own
  'A slip with Undo': { kind: 'slip', hash: '#/todo', is: '.p-toasts .p-toast-btn', now: true, words: /quokka/i, extra: { [key('todos', 't1')]: { text: 'Call the quokka farm', st: 'open', due: '', for: 'sam', from: 'sam', at: L.NOW - 3600000, doneAt: 0, doneBy: '', upd: L.NOW - 3600000, by: 'sam' } },
    open: p => tap(p, '[data-p="todo-tick"][data-id="t1"]') },
  'Your season': { kind: 'story', hash: '#/', who: 'ann', is: '.ys-st', clock: DEC27, season: true, words: /pickled red onion/i, extra: { [key('recap', '2026_ann')]: recap({ mine: { name: 'Pickled red onion', n: 41 }, firsts: { n: 1, names: ['Chimichurri'] }, sections: { names: ['Larder'], fresh: [] }, note: 'Ann, you made the pickled red onion 41 times.' }),
    [key('recap', '2026_kitchen')]: recap({ from: '2026-10-06', lines: 9412, busiest: { day: '2026-12-13', lines: 412 }, deliveries: 214, functions: 38, dish: { name: 'Pulled pork', n: 186 } }) }, open: async p => { await tap(p, '[data-ys="open"]'); await L.waitFor(p, () => !!document.querySelector('.ys-st'), null, 8000); } },
  // hidden on the screen, on the paper only: it must not be there at all
  'Records to print': { kind: 'paper', hash: '#/admin', is: '#rec-print', there: true, admin: true, atab: 'records', extra: { [key('analysis', 'health')]: { at: L.NOW - 39600000, status: 'ok' }, [key('analysis', 'dashboard')]: { v: 1, generation: 'g1', at: L.NOW - 39600000, from: back(40), to: back(2),
    days: Array.from({ length: 39 }, (x, i) => ({ day: back(40 - i), p: { n: 20, w: 18, t: 17, r: 2, sec: {}, mins: {}, who: {} }, w: { n: 0, reason: {}, sec: {}, items: [] }, x: { out: 0, in: 0 }, fs: { v: 1, del: [], c: { cv: 1, due: 30, done: 30, miss: [], missN: 0, unable: [], unableN: 0, wait: [], waitN: 0, ev: 0, evRec: 0 }, cool: { k: 'none' } } })) } },
    open: async p => { await p.evaluate(() => { window.print = () => {}; }); await L.waitFor(p, () => { const x = document.querySelector('[data-p="rec-print"][data-v="month"]'); return !!x && !x.disabled; }, null, 12000); await p.evaluate(() => document.querySelector('[data-p="rec-print"][data-v="month"]').click()); await run(p, 300); } },
  'Add to prep': { kind: '.sheet-bg', hash: '#/prep', is: '.p-sheet', open: L.pLog },
  'Add to orders': { kind: '.sheet-bg', hash: '#/orders', is: '.o-sheet', open: L.oLog },
  'Log wastage': { kind: '.sheet-bg', hash: '#/waste', is: '.w-sheet', open: L.wLog },
  'Log a transfer': { kind: '.sheet-bg', hash: '#/transfers', is: '.tr-sheet', open: L.xLog },
  'A line on the list': { kind: '.sheet-bg', hash: '#/prep', is: '#lm-sheet', open: p => tap(p, '.nb-more') },
  'Find in Admin': { kind: '.sheet-bg', hash: '#/admin', is: '#fd-sheet', admin: true, open: p => tap(p, '[data-p="a-find"]') },
  'On this page in Admin': { kind: '.sheet-bg', hash: '#/admin', is: '#aj-sheet', admin: true, only: 390, atab: 'tools', open: p => tap(p, '.a-jumpbtn') },
  'The question at Update now': { kind: 'dialog[open]', hash: '#/prep', is: '#lk-update-confirm', open: async p => { await L.pLog(p); await p.fill('#p-text', 'Quokka stock'); await p.evaluate(() => { document.activeElement.blur(); LK_UPDATE.now(); }); await run(p, 900); } },
  'Changing this device': { kind: 'dialog[open]', hash: '#/prep', is: '#lk-device-choice', open: async p => { await p.evaluate(() => LK_DEVICE.settings()); await run(p, 600); } },
  'An open list': { kind: 'dialog[open]', hash: '#/prep', is: 'dialog.ux-picker', open: async p => { await L.pLog(p); await tap(p, '.p-sheet .ux-trigger, .p-sheet [aria-haspopup="dialog"], .p-sheet [aria-haspopup="listbox"]'); } }
};
const NOT_ME = async p => { if (!await p.$('[data-p="who-change"]')) { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 900); } for (let i = 0; i < 2; i++) if (await p.evaluate(() => !!LK_PREP.workLock())) { await p.evaluate(() => { const b = document.querySelector('[data-p="who-change"]'); if (b) b.click(); }); await run(p, 400); } };
const WAYS = {
  'locked at once, then Not me': { now: true, go: async p => { await p.evaluate(() => LK_PREP.nightLock()); await run(p, 500); }, then: NOT_ME },   // a slip is gone by itself before the idle lock
  'idle, then Not me': { go: p => run(p, 11 * 60000), // Home and Admin have no Not me: the person goes to Prep for it
    then: NOT_ME },
  '04:00': { personal: true, go: async (p, now) => { await p.clock.fastForward(Date.parse(L.ymd(new Date(now + 86400000)) + 'T04:00:30+10:00') - now); await run(p, 90000); } },
  'a changed sign-in': { go: async p => { await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); }); await run(p, 1200); } },
  'Sign out': { out: true, go: async p => { await p.evaluate(() => LK_PREP.signOut(true)); await run(p, 900); } }
};
const ANY = '.nt-wrap, .ks-wrap, .mlp-wrap, .gz-wrap, .wm-wrap, .cooling-wrap, .fn-pop, .sheet, .sheet-bg, dialog[open]:not([id^="lk-device"])';
// the ways in: the PIN box, the names or Try again. On Home it is Kitchen sign in, and Admin can ask for Google first
const DOORS = { '#pf1': 'PIN box', '.p-name, .p-shift-name': 'names', '.p-card [data-p="retry"], .p-card .btn[data-p="who"]': 'Try again' }, HOME = { '.wall-sign a[href="#/prep"]': 'Kitchen sign in' }, ADMIN = Object.assign({}, DOORS, { '[data-p="signin"]': 'Google sign in' });
// what is on the screen: this sheet, any other one, a video still there, and whether the way in can be tapped
const look = (p, is, there) => p.evaluate(([is, any, all, there]) => {
  const vis = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length), doors = all[location.hash] || all.page, door = Object.keys(doors).find(s => vis(s).length), box = door ? vis(door)[0] : null;
  if (box) box.scrollIntoView({ block: 'center' });
  const r = box && box.getBoundingClientRect(), top = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { same: !!window.__same, locked: !!LK_PREP.workLock(), who: LK_PREP.state.who || '', access: LK_PREP.privateAccess(), here: there ? !!document.querySelector(is) || document.body.classList.contains('rec-printing') : vis(is).length > 0, words: document.body.innerText + ' ' + (document.getElementById('lk-live') || {}).textContent, others: vis(any).filter(e => !e.matches(is)).map(e => e.id || e.className).slice(0, 4),
    back: (history.state && history.state.lkOv) || '', video: document.querySelectorAll('.gv-wrap iframe').length, held: document.documentElement.className.split(/\s+/).filter(c => /-open$/.test(c)).join(' '), pin: !box ? 'none' : top && (top === box || box.contains(top) || top.closest('.pin, .p-card, .p-names') && !top.closest(any)) ? doors[door] : 'covered' };
}, [is, ANY, { page: DOORS, '#/': HOME, '#/admin': ADMIN }, !!there]);
const say = x => JSON.stringify(Object.assign({}, x, { words: x.pin === 'none' ? x.words.replace(/\s+/g, ' ').slice(0, 260) : undefined }));
// part: 0 to PARTS - 1
const PARTS = 5;
module.exports = part => (async () => {
  const b = await L.start(), only = process.env.LK_ONLY, table = [];
  for (const name of Object.keys(SHEETS).filter((n, i) => i % PARTS === part)) for (const way of Object.keys(WAYS)) for (const width of [390, 1280]) {
    const s = SHEETS[name], w = WAYS[way], at = name + ', ' + way + ', ' + width + ': ', personal = !!(s.personal || w.personal), now = s.clock || L.NOW;
    if (only && !(name + ', ' + way).startsWith(only) || s.only && s.only !== width || s.personal && /idle/.test(way) || !!w.now && !s.now || s.now && /idle|04:00/.test(way)) continue;
    let p; const from = Date.now();
    try {
      // a page before this one, so there is a Back to take
      p = await L.open(b, s.first || '#/settings', { who: s.who || 'sam', admin: s.admin, deviceMode: personal ? 'personal' : 'shared', width, height: width === 390 ? 844 : 900, clock: now, holq: s.holq, season: s.season, wait: 1500, extra: Object.assign({}, base, s.extra) });
      await p.context().route(/^https:\/\/www\.youtube-nocookie\.com\//, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Video</title><p>Video</p>' }));
      await p.evaluate(h => { location.hash = h; }, s.hash); await run(p, 1500);
      if (s.atab) { await L.adminTab(p, s.atab); await run(p, 400); }
      await p.evaluate(() => { window.__same = true; }); await s.open(p); const was = await look(p, s.is, s.there);
      ok(was.here && was.access, at + 'it is open ' + say(was)); if (!was.here) continue;
      await w.go(p, now); let is = await look(p, s.is, s.there);
      const good = x => !x.here && !x.others.length && !x.video && !x.held && x.pin !== 'covered' && x.pin !== 'none' && !(s.words && s.words.test(x.words));
      table.push([name, way, width, is.here ? 'STAYS' : 'gone', is.pin, is.video ? 'video' : '', is.others.join('+')].join(' | '));
      // 04:00 also opens the book again when nothing holds it, and then it asks for the PIN with no lock to show
      ok(w.out ? !is.who && !is.access : !is.access && (is.locked || way === '04:00' && !is.same), at + (w.out ? 'signed out' : 'locked') + ' ' + say(is));
      ok(good(is), at + 'no sheet over the page, and nothing over the way in: the PIN box, the names or Try again ' + say(is));
      if (w.then) { await w.then(p); is = await look(p, s.is, s.there); table.push([name, 'Not me', width, is.here ? 'STAYS' : 'gone', is.pin, is.video ? 'video' : '', is.others.join('+')].join(' | ')); ok(!is.who && !is.access && good(is), at + 'handed over, and still none ' + say(is)); }
      // the sheet's Back step went with it. The next person's Back is one page back, still in the book, with nothing opened
      if (!is.who) {
        ok(!is.back, at + 'no Back step of a sheet is left: ' + is.back);
        const from = await p.evaluate(() => location.hash); await p.evaluate(() => history.back()); await run(p, 1200);
        const to = await p.evaluate(() => location.hash), b2 = await look(p, s.is, s.there); table.push([name, 'Back after ' + way, width, from + ' to ' + to, is.back].join(' | '));
        ok(to !== from && /^#\//.test(to) && !b2.who && !b2.access && !b2.here && !b2.others.length && !b2.video, at + 'Back goes one page back and opens nothing of theirs ' + JSON.stringify([from, to]) + say(b2));
      }
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | '));
    } catch (e) { ok(false, at + String(e.message || e).split('\n')[0]); }
    finally { if (p) await p.context().close(); table.push([name, way, width, 'took ' + ((Date.now() - from) / 1000).toFixed(1) + ' s'].join(' | ')); }
  }
  if (part === 0) {
    // every kind sheetOpen() names has a row above
    const src = fs.readFileSync(path.join(__dirname, '../js/prep.js'), 'utf8'), line = (/function sheetOpen\(\) \{ return !!\((.*)\); \}/.exec(src) || [])[1] || '';
    const kinds = line.replace(/document\.querySelector\('([^']*)'\)/, (m, sels) => sels.split(', ').join(' || ')).split(' || ').map(x => x.trim()).filter(Boolean), have = Object.values(SHEETS).map(s => s.kind);
    ok(kinds.length > 10 && kinds.every(k => have.includes(k)), 'every kind of sheet in sheetOpen() is locked here: ' + kinds.filter(k => !have.includes(k)).join(', '));
  }
  console.log('TABLE\n' + table.join('\n')); await b.close(); L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
