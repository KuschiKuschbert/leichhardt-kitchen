// Text on screen (coding rules, 22 Oct 2026): everything a person typed or Firestore holds is shown as plain text. Each
// record below carries a booby-trapped line, as another phone (or a damaged record) could have saved it, and every page
// that shows it must show the words and add no markup: no <i id="pwn">, no img with onerror, no attribute broken open.
// Prep chart report text, sections and categories are also exercised in prep-chart-report.test.js.
// The editable source name and the linked stock row are checked together in prep-expiry-hints.test.js.
// Recipe card words in Sales links (the card line on a row, the filled form, its line picker) are checked in
// supplier-sales-cards.test.js.
// Kitchen ladder names and long roster text are exercised in kitchen-games.test.js.
// Scores and private activity counts accept only integers. The staff report rejects malformed rows
// and escapes each name and staff id. See kitchen-games.test.js for the hostile counter check.
const L = require('./lib');
const { R, ok } = L.results();
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const today = L.ymd(new Date(L.NOW));
const P = 'Zz<i id="pwn"></i><img src=x onerror="window.__pwn=1">" data-pwn="1 \'Zz';
const extra = {};
// a function's dietary needs (the mix M, 21 Dec 2026): the counts as a damaged record could hold them, beside notes with
// the trap; only numbers and the book's own words reach the board, the card and the sheet (its own data, so the events
// check on #/fn keeps its page as it was)
const dietX = {};
{
  const FM = require('../js/functions.js'), t0 = L.NOW + 20 * 60000;
  dietX[fsKey(['functions', 'diet-x'])] = FM.derive({ v: 1, status: 'confirmed', name: 'Fn ' + P, date: today, start: L.NOW - 30 * 60000, st: false, loc: 'Room ' + P, guests: 40, gu: false, mode: 'all',
    notes: 'Diet ' + P, diet: 'coeliac:2;<img src=x onerror="window.__pwn=1">;nut:1;" data-pwn="1', kc: '', kcBy: '', kcAt: 0, rounds: [{ at: t0, note: '' }],
    lines: [{ rid: 'antipasto-platter', name: 'Platter ' + P, unit: 'platter', spec: '', fp: '', qty: 2, u: [0, 0] }],
    was: {}, chg: [], cBy: 'sam', cAt: 1, confBy: 'sam', confAt: 1, by: 'sam', upd: L.NOW - 3600000 });
}
extra[fsKey(['deliveries', 'bad-delivery'])] = { day: today, receivedAt: L.NOW - 60000, recordedAt: L.NOW, supplier: 'Delivery ' + P, chilled: 0, frozen: -18.5, note: 'Goods ' + P, receivedBy: 'Receiver ' + P, receivedById: 'ann', by: 'ann' };
extra[fsKey(['days', today, 'items', 'x1'])] = { text: 'Line ' + P, station: 'Larder' + P, qty: '2' + P, recipe: '', addedBy: 'Ann' + P, addedById: 'ann', addedAt: L.NOW - 600000, done: false, deleted: false, onBy: 'Bo' + P, onById: 'bo', onAt: L.NOW - 60000 };
extra[fsKey(['orders', today, 'lines', 'x1'])] = { text: 'Order ' + P, qty: '1' + P, need: 'out' + P, recipes: [], addedBy: 'Ann' + P, addedById: 'ann', addedAt: L.NOW - 600000, ordered: false, deleted: false };
extra[fsKey(['waste', today, 'lines', 'x1'])] = { text: 'Waste ' + P, amount: 1, unit: 'kg', reason: 'prep', action: 'Act ' + P, station: 'Sec' + P, addedBy: 'Bo' + P, addedById: 'bo', addedAt: L.NOW - 600000, deleted: false,
  // Change amount (4 Nov 2026): the amount before and who changed it, shown in the admin log; a damaged unit too
  was: { amount: 2, unit: 'kg' + P }, chgBy: 'Chg' + P, chgAt: L.NOW - 300000 };
// transfers between venues (23 Oct 2026): every word, and a way and a unit as a damaged record could hold them; the nightly summary too
extra[fsKey(['transfers', today, 'lines', 'x1'])] = { dir: 'out" data-pwn="1', venue: 'Venue ' + P, person: 'Who ' + P, text: 'Transfer ' + P, amount: 1, unit: 'kg' + P, note: 'Note ' + P, addedBy: 'Bo' + P, addedById: 'bo', addedAt: L.NOW - 600000, deleted: false , was: { amount: 2, unit: 'kg' + P }, chgBy: 'Chg' + P, chgAt: L.NOW - 300000 };
extra[fsKey(['summary', 'transfers'])] = { day: today, from: today, to: today, venues: [{ v: 'Venue ' + P, n: 3, out: 3, in: 0, people: ['Who ' + P, 'Pal ' + P] }],
  items: [{ t: 'Taken ' + P, n: 3, unit: 'kg" data-pwn="1', amt: '2" data-pwn="1', dir: 'out', venue: 'Venue ' + P }] };
// the hotel's events (13 Dec 2026): a name, an act (14 Dec 2026), a kind and times as a damaged record could hold them
extra[fsKey(['summary', 'events'])] = { v: 1, from: today, okAt: L.NOW - 3600000, failedAt: 0, days: { [today]: [{ id: 'x', n: 'Event ' + P, a: 'with ' + P, t: '18:30" data-pwn="1', e: '<i id="pwn">', k: 'Kind ' + P, g: 'Genre ' + P, one: true }] },
  // the season (17 Dec 2026): a show far ahead and a cancelled one, every field as a damaged record could hold it
  shows: [{ id: 'oz-1', d: L.ymd(new Date(L.NOW + 40 * 86400000)), t: '20:00" data-pwn="1', n: 'Show ' + P, a: 'with ' + P, k: 'Kind ' + P, g: 'Genre ' + P }, { id: 'oz-2', d: today, t: '17:00', n: 'Gone ' + P, k: P, g: P, x: 'c' }] };
extra[fsKey(['waste', today])] = { avoidable: 'Avoid ' + P, change: 'Change ' + P, reviewBy: 'Sam' + P, reviewAt: L.NOW - 300000 };
extra[fsKey(['notes', 'x1'])] = { text: 'Ping ' + P, tag: 'none', start: today, until: today, dows: [], tm: 835, removed: false, by: 'sam', author: 'sam' };
extra[fsKey(['mail', 'x1'])] = { from: 'ann', by: 'ann', cat: 'equipment', pri: 'today', text: 'Mail ' + P, at: L.NOW - 3600000, done: false, seen: false };
extra[fsKey(['mailstat', 'x1'])] = { seen: false, done: false, by: 'ann' };
// the chef to-do list (23 Oct 2026): the words, and a who-for and a due day as a damaged record could hold them
extra[fsKey(['todos', 'x1'])] = { text: 'Todo ' + P, st: 'open', due: '2026-10-30" data-pwn="1', for: 'sam" data-pwn="1', from: 'sam', at: L.NOW - 3600000, doneAt: 0, doneBy: '', upd: L.NOW - 3600000, by: 'sam' };
extra[fsKey(['todos', 'x2'])] = { text: 'Done ' + P, st: 'done', due: '', for: '', from: 'x" data-pwn="1', at: L.NOW - 7200000, doneAt: L.NOW - 3600000, doneBy: 'y" data-pwn="1', upd: L.NOW - 3600000, by: 'sam' };
extra[fsKey(['drinks', 'ann'])] = { kind: 'flat', size: 'reg', milk: 'oat', shot: '', sugar: '1', note: 'Note ' + P, other: 'Other ' + P, at: L.NOW - 86400000, by: 'ann' };
extra[fsKey(['guides', 'x1'])] = { title: 'Guide ' + P, cat: 'cleaning', sum: 'Sum ' + P, steps: 'Step ' + P, kw: '', text: '', thumb: '', pages: 0, dims: [], v: 1, file: '', removed: false, at: L.NOW - 86400000, upd: L.NOW - 86400000 };
extra[fsKey(['sections', 'x1'])] = { name: 'Section ' + P, uses: 3, hidden: false };
// Cleaning keeps immutable task wording, area/section names and the completion's worker snapshot as plain text.
extra[fsKey(['cleaningTasks', 'x1'])] = { root: 'x1', prev: '', next: '', text: 'Cleaning ' + P, area: 'Area ' + P,
  section: 'x1', sectionName: 'Section ' + P, shared: false, dows: [0, 1, 2, 3, 4, 5, 6], guide: 'guide" data-pwn="1',
  from: Date.parse(today + 'T00:00:00+10:00'), until: 253402178400000, at: L.NOW - 600000, by: 'sam' };
extra[fsKey(['cleaningDone', today + '_x1'])] = { day: today, task: 'x1', version: 1, done: true, doneAt: L.NOW - 60000,
  doneById: 'ann', doneBy: 'Recorder ' + P, workerId: 'ann', worker: 'Worker ' + P, by: 'ann' };
// Enhanced cleaning instructions and exception notes are still data, including inside inline disclosures and inputs.
extra[fsKey(['cleaningTasks', 'x2'])] = { ...extra[fsKey(['cleaningTasks', 'x1'])], root: 'x2', text: 'Checked cleaning ' + P,
  guide: '', plan: { template: 'synthetic-safe-text', method: 'Method ' + P, responsibility: 'Role ' + P,
    checks: ['Check ' + P], timing: 'daily', verification: false, verifiers: [], review: 'Review ' + P } };
extra[fsKey(['cleaningDone', today + '_x2__daily'])] = { day: today, task: 'x2', version: 1, done: false,
  doneAt: 0, doneById: '', doneBy: '', workerId: '', worker: '', by: 'ann',
  flow: { slot: 'daily', kind: 'daily', status: 'blocked', checked: [], note: 'Blocked ' + P, verifiedBy: '', verifiedAt: 0 } };
Object.assign(extra, L.wasteSum([{ t: 'Often ' + P, n: 3, r: { prep: 3 }, unit: 'kg', reason: 'prep', sec: 'Sec' + P, amt: 1, last: { unit: 'kg', reason: 'prep', sec: 'Sec' + P, amt: 1 } }]));

// what a page must not have: the marker element, an injected image, an attribute broken out of its quotes, the handler run
const bad = p => p.evaluate(() => ({ i: document.querySelectorAll('#pwn').length, img: document.querySelectorAll('img[src="x"]').length, attr: document.querySelectorAll('[data-pwn]').length, run: !!window.__pwn }));
const clean = b => !b.i && !b.img && !b.attr && !b.run;
async function check(b, hash, o, name, see, then) {
  const p = await L.open(b, hash, Object.assign({ extra, wait: 2000 }, o));
  if (then) await then(p);
  await L.settle(p, 800);
  const r = await bad(p), text = await p.evaluate(() => document.body.innerText);
  ok(clean(r), name + ': no markup added (' + JSON.stringify(r) + ')');
  if (see) ok(text.indexOf(see + ' Zz<i id="pwn">') >= 0, name + ': the words show as typed');
  ok(p.errors.length === 0, name + ': no page errors ' + p.errors.join(' | '));
  await p.context().close();
}
(async () => {
  const b = await L.start();
  await check(b, '#/prep', { who: 'ann' }, 'prep list', 'Line');
  await check(b, '#/orders', { who: 'ann' }, 'order list', 'Order');
  // the names the head chef gives ordered items (30 Dec 2026, docs/order-names.md): on staff's buttons and on their page
  const nmx = Object.assign({}, extra, require('./order-names-fixture').extra(), { [fsKey(['summary', 'ordnames'])]: { v: 1, at: L.NOW, by: 'bo', items: [{ name: 'Name ' + P.slice(0, 30), also: ['Word ' + P] }] },
    [fsKey(['summary', 'ordlearned'])]: { day: today, at: L.NOW, namesAt: L.NOW, names: [{ name: 'Name ' + P.slice(0, 30), also: ['Word ' + P] }], items: [{ id: 'w', text: 'Word ' + P, uses: 9, dow: { 0: 9, 1: 9, 2: 9, 3: 9, 4: 9, 5: 9, 6: 9 } }] } });
  await check(b, '#/orders', { who: 'ann', extra: nmx }, 'order buttons with a name', 'Name', L.oLog);
  await check(b, '#/order-names', { who: 'bo', extra: nmx }, 'Names staff see', 'Word');
  // pings on a locked kitchen screen and a missed ping (1 Dec 2026, docs/locked-pings.md): the ping's words as typed
  const screenKey = 'localStorage.setItem("lk.pingscreen.v1", ' + JSON.stringify(JSON.stringify({ uid: 'anon-test', pin: L.PIN, on: true, sound: 'off', feat: true })) + ');';
  await check(b, '#/prep', { who: '', deviceMode: 'shared', width: 768, height: 1024, init: screenKey,
    extra: Object.assign({}, extra, { [fsKey(['pingscreens', 'anon-test'])]: { by: 'sam', at: 1, name: 'Kitchen tablet', v: 1 } }) }, 'locked screen pings', 'Ping');
  await check(b, '#/prep', { who: 'ann', clock: L.NOW + 60 * 60000 }, 'missed ping line', 'Ping');
  await check(b, '#/waste', { who: 'sam' }, 'wastage', 'Waste', async p => { await L.wLog(p); await p.fill('#w-text', 'Of'); await L.settle(p, 300); });
  await check(b, '#/transfers', { who: 'sam' }, 'transfers', 'Transfer', async p => {
    // the venue chip (from the line and the summary), then who came for it and what they often take, then a suggestion while typing
    await L.waitFor(p, () => !!document.querySelector('[data-p="tr-log"]'), null, 5000).catch(() => {}); await L.xLog(p);
    await L.waitFor(p, () => !!document.querySelector('[data-p="tr-vpick"]'), null, 5000).catch(() => {});
    // a click in the page, not a pointer tap: today's booby-trapped ping pops up over it
    await p.evaluate(() => document.querySelector('[data-p="tr-vpick"]').click()); await L.settle(p, 300);
    await p.evaluate(() => { const o = document.querySelector('[data-p="tr-often"]'); if (o) o.click(); }); await L.settle(p, 300);
    await p.fill('#tr-text', 'Ta'); await L.settle(p, 300);
  });
  await check(b, '#/deliveries', { who: 'ann' }, 'deliveries', 'Delivery');
  await check(b, '#/fn', { who: 'ann' }, 'events at the hotel', 'Event');
  await check(b, '#/fn', { who: 'ann', extra: Object.assign({}, extra, dietX) }, 'function card dietary needs', 'Diet');
  await check(b, '#/fn/now', { who: 'sam', extra: Object.assign({}, extra, dietX) }, 'service board dietary needs and allergens', 'Diet');
  await check(b, '#/fn/diet-x', { who: 'ann', extra: Object.assign({}, extra, dietX) }, 'function sheet dietary needs and allergens', 'Diet');
  // Section cleaning (26 Nov 2026): a cook's Cleaning page leads with their section's name, and a shared kitchen screen's
  // Settings names the section the screen is set to. Both are the kitchen's own section names, shown as typed.
  const secCfg = { [fsKey(['config', 'main'])]: Object.assign({}, L.seed()[fsKey(['config', 'main'])], { kitSecs: [{ id: 'x1', name: 'Section ' + P, off: false }] }) };
  await check(b, '#/cleaning', { who: 'ann', extra: Object.assign({}, extra, secCfg), init: () => { const d = new Date(Date.now() + 36e5 * 10).toISOString().slice(0, 10); localStorage.setItem('lk.sec.ann', JSON.stringify({ d, sec: 'x1', name: 'x', self: true, at: Date.now() })); } }, 'cleaning, a cook on a section', 'Section', async p => {
    await L.waitFor(p, () => !!document.querySelector('.cln-mine-title'));
    ok((await L.txt(p, '.cln-mine-title')).includes('Section ' + P), 'cleaning, a cook on a section: the leading section\'s name is literal text');
  });
  await check(b, '#/settings', { who: 'ann', deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'x1' }, extra: Object.assign({}, extra, secCfg) }, 'settings, this screen\'s section', 'Section', async p => {
    await L.waitFor(p, () => !!document.querySelector('[data-row="screensec"]'), null, 10000);
    ok((await L.txt(p, '[data-row="screensec"]')).includes('Section ' + P), 'settings, this screen\'s section: the section\'s name is literal text on the row');
  });
  await check(b, '#/cleaning', { who: 'sam' }, 'cleaning', 'Cleaning', async p => {
    await L.waitFor(p, () => !!document.querySelector('[data-cln="group"][data-group="general"]'));
    await L.tap(p, '[data-cln="group"][data-group="general"]');
    await L.waitFor(p, () => !!document.querySelector('.cln-row'));
    const words = await L.txt(p, '.cln-page');
    ok(words.includes('Area ' + P) && words.includes('Worker ' + P) && words.includes('Section ' + P), 'cleaning: area, worker and responsible section remain literal text');
    await L.tap(p, '[data-cln="details"][data-id="x2"]');
    const details = await L.txt(p, '.cln-plan-row[data-id="x2"]');
    ok(['Method ', 'Role ', 'Check ', 'Review '].every(label => details.includes(label + P)), 'cleaning details: method, responsibility, required checks and clarification remain literal text');
    ok(await p.inputValue('textarea[data-cln-note][data-id="x2"]') === 'Blocked ' + P, 'cleaning details: the saved blocked reason remains a literal textarea value');
    await L.tap(p, '[data-cln="setup"]'); await L.tap(p, '[data-cln="edit"][data-id="x1"]');
    ok(await p.inputValue('#cln-text') === 'Cleaning ' + P && await p.inputValue('#cln-area') === 'Area ' + P, 'cleaning editor: saved text and area remain literal input values');
    await L.tap(p, '[data-cln="edit"][data-id="x2"]');
    ok(await p.inputValue('#cln-method') === 'Method ' + P && await p.inputValue('#cln-responsibility') === 'Role ' + P && await p.inputValue('#cln-checks') === 'Check ' + P && await p.inputValue('#cln-review') === 'Review ' + P, 'cleaning editor: enhanced method, responsibility, checks and clarification remain literal input values');
  });
  await check(b, '#/drinks', { who: 'sam' }, 'drinks run', null);
  await check(b, '#/todo', { who: 'sam' }, 'chef to-do', 'Todo', async p => { await L.waitFor(p, () => !!document.querySelector('.todo-row'), null, 5000).catch(() => {}); await L.tap(p, '.todo-donebox summary'); await L.waitFor(p, () => !!document.querySelector('[data-lv="tododone"] .todo-row'), null, 5000).catch(() => {}); });
  await check(b, '#/guides', { who: 'ann' }, 'guides', 'Guide');
  await check(b, '#/guides/x1', { who: 'ann' }, 'a guide', 'Step');
  // a cut-off's name (typed by the head chef) on the bar and on the card for a cut-off with no catalogue supplier (27 Oct 2026)
  const F = require('./supplier-fixtures'), cx = Object.assign({}, extra, F.fixture());
  cx[F.key(['config', 'main'])].cutoffs = [{ id: 'veg', name: 'Cut ' + P, dd: [(new Date(L.NOW).getDay() + 1) % 7], at: 15 * 60, pre: 1, lead: 240 }];
  await check(b, '#/suppliers/cutoff/veg/' + today, { who: 'sam', extra: cx }, 'unlinked cut-off card', 'Cut', async p => {
    await L.waitFor(p, () => !!document.querySelector('.su-cut-card'), null, 10000).catch(() => {});
    ok(!!(await p.$('.su-cut-card')) && /Cut Zz<i id="pwn">/i.test(await p.textContent('.su-cut-card')), 'unlinked cut-off card: the card shows the name as typed');
  });
  for (const t of ['waste', 'transfers', 'notes', 'mail', 'people', 'insights']) {
    await check(b, '#/admin', { admin: true, who: '' }, 'admin ' + t, t === 'waste' ? 'Waste' : t === 'transfers' ? 'Transfer' : t === 'notes' ? 'Ping' : t === 'mail' ? 'Mail' : null, async p => { await L.adminTab(p, t); });
  }
  // Records (13 Nov 2026): the nightly count's supplier, note, receiver and task names, on the month, the day and Everything
  // Records lists one month at a time: until the 9th this check's clock is the last day of last month (2 Dec 2026)
  const DOM = +L.ymd(new Date(L.NOW)).slice(8), RNOW = DOM <= 8 ? L.NOW - DOM * 86400000 : L.NOW;
  const yd = L.ymd(new Date(RNOW - 2 * 86400000)), rx = Object.assign({}, extra, {
    [fsKey(['analysis', 'dashboard'])]: { v: 1, generation: 'g1', at: RNOW - 3600000, from: yd, to: yd, days: [{ day: yd, p: { n: 1, w: 1, t: 1, r: 0 }, w: {}, x: {},
      fs: { v: 1, del: [{ at: '07:42', s: 'Supplier ' + P, c: 3, f: null, n: 'Note ' + P, by: 'By ' + P }], c: { cv: 1, due: 2, done: 0, miss: ['Task ' + P], missN: 1, unable: [{ t: 'Unable ' + P, n: 'Why ' + P }], unableN: 1, wait: [], waitN: 0, ev: 0, evRec: 0 }, cool: { k: 'batch', start: '14:05', by: 'Cook ' + P, s2: '', s2by: '', r1: '16:07', r1by: 'Rec ' + P, r2: '', r2by: '' } } }] } });
  await check(b, '#/admin', { admin: true, who: '', clock: RNOW, extra: rx }, 'admin records', 'Supplier', async p => {
    await L.adminTab(p, 'records'); await L.waitFor(p, () => !!document.querySelector('.rec-dayrow'), null, 5000).catch(() => {});
    // clicks in the page: the fixture's shift ping note sits over it on a phone-sized check
    await p.evaluate(d => document.querySelector('.rec-dayrow[data-d="' + d + '"]').click(), yd); await L.settle(p, 300);
    await p.evaluate(() => document.querySelector('[data-p="rec-show"][data-v="all"]').click()); await L.settle(p, 500);
  });
  // Cleaning results by section (26 Nov 2026): the job name, the section name it was saved with, who did it, the
  // unable note, and who was on with their shift, on the Records night (fold open) and in the Inbox row
  const y1 = L.ymd(new Date(L.NOW - 86400000)), cc = { cv: 2, due: 3, done: 1, miss: ['Task ' + P], missN: 1, unable: [], unableN: 0, wait: [], waitN: 0, ev: 0, evRec: 0,
    r: [{ k: 'k1 ' + P, t: 'Job ' + P, s: 'gone ' + P, sn: 'Sec ' + P, st: 'm' }, { k: 'k2', t: 'Done ' + P, s: 'gone ' + P, sn: 'Sec ' + P, st: 'd', by: 'Doer ' + P, at: 'At ' + P }, { k: 'k3', t: 'Unable ' + P, s: 'gone ' + P, sn: 'Sec ' + P, st: 'u', n: 'Why ' + P }],
    rN: 3, rn: { due: 2, done: 1, miss: 1, unable: 1, wait: 0 }, l: [{ k: 'k9', t: 'Late ' + P, s: 'gone ' + P, sn: 'Sec ' + P, st: 'd', turn: y1, by: 'Late doer ' + P, at: 'At ' + P }], lN: 1, lu: [{ k: 'k8', t: 'Late no ' + P, s: 'gone ' + P, sn: 'Sec ' + P, st: 'u', turn: y1, n: 'Late note ' + P, by: 'Late marker ' + P, at: '' }], luN: 1, ro: [{ s: 'gone ' + P, k: 'l', pk: 1, w: [{ n: 'On ' + P, sh: 'Shift ' + P, by: 'p' }, { n: 'Pick ' + P, sh: '', by: 'k' }] }] };
  const cr = Object.assign({}, extra, { [fsKey(['analysis', 'health'])]: { at: L.NOW - 3600000, status: 'ok' },
    [fsKey(['analysis', 'dashboard'])]: { v: 1, generation: 'g1', at: L.NOW - 3600000, from: y1, to: y1, cleanFrom: y1, needs: { links: 0 }, days: [{ day: y1, p: { n: 1, w: 1, t: 1, r: 0 }, w: {}, x: {}, fs: { v: 1, del: [], c: cc, cool: { k: 'none' } } }] } });
  await check(b, '#/admin', { admin: true, who: '', extra: cr }, 'admin records, cleaning by section', 'Job', async p => {
    await L.adminTab(p, 'records'); await L.waitFor(p, () => !!document.querySelector('.rec-dayrow'), null, 5000).catch(() => {});
    await p.evaluate(d => document.querySelector('.rec-dayrow[data-d="' + d + '"]').click(), y1); await L.settle(p, 300);
    await p.evaluate(() => { const f = document.querySelector('.rec-who'); if (f) f.click(); }); await L.settle(p, 300);
    ok(await p.evaluate(() => !!document.querySelector('.rec-who-list') && /On Zz/.test(document.querySelector('.rec-who-list').textContent) && /Doer Zz/.test(document.querySelector('.rec-clean').textContent)), 'admin records, cleaning by section: who was on and who did the job are on the page as typed');
  });
  await check(b, '#/admin', { admin: true, adminPage: '', who: '', extra: cr }, 'admin inbox, missed cleaning', 'Job', async p => { await L.waitFor(p, () => !!document.querySelector('.dsh-need-miss'), null, 8000).catch(() => {}); });
  // Backup and overnight checks (14 Dec 2026): the overnight check's step and address as a damaged record could hold
  // them. The step is never shown, and an address that is not GitHub's draws no button and goes in no attribute.
  const jx = Object.assign({}, cr, { [fsKey(['analysis', 'jobs'])]: { v: 1, at: L.NOW - 3600000, jobs: {
    backup: { st: 'failed', last: L.NOW - 7200000, good: L.NOW - 86400000, url: 'javascript:window.__pwn=1//" data-pwn="1', step: 'Step ' + P },
    lock: { st: 'failed', last: L.NOW - 7200000, good: 0, url: 'https://github.com/KuschiKuschbert/leichhardt-kitchen/actions/runs/1/job/2" data-pwn="1', step: 'Step ' + P },
    learn: { st: 'ok', last: L.NOW - 7200000, good: L.NOW - 7200000 }, analysis: { st: 'ok', last: L.NOW - 7200000, good: L.NOW - 7200000 }, rules: { st: '<img src=x onerror="window.__pwn=1">', last: 'x" data-pwn="1' } } } });
  await check(b, '#/admin', { admin: true, adminPage: '', who: '', extra: jx }, 'admin inbox, overnight checks', null, async p => {
    await L.waitFor(p, () => /The nightly backup failed/.test((document.querySelector('.dsh-needs') || {}).textContent || ''), null, 8000).catch(() => {});
    ok(await p.evaluate(() => /The nightly backup failed/.test(document.querySelector('.dsh-needs').textContent) && !document.querySelector('[data-dsh="gh"]') && !/Step Zz/.test(document.body.textContent)),
      'admin inbox, overnight checks: the row shows, with no GitHub button for a damaged address and no step words');
  });
  // KBSnap 2.12: the screens that sent one day's report (kbsnap/days, days[d].two), as a damaged record could hold them.
  // A name that is not plain words is never drawn; the plain ones still show, so the line still says two screens sent.
  const y2 = L.ymd(new Date(L.NOW - 86400000));
  const kx = { [fsKey(['kbsnap', 'days'])]: { v: 1, okAt: L.NOW - 3600000, failedAt: 0, days: { [y2]: { l: null, d: { i: 200, k: 14, f: 20, at: '21:15' }, pc: 'PC1', got: L.NOW - 3600000, two: ['Kitchen ODM 1', 'Screen ' + P, '<img src=x onerror="window.__pwn=1">', 'Kitchen ODM 2'] } } } };
  await check(b, '#/admin', { admin: true, adminPage: '', who: '', extra: Object.assign({}, extra, kx) }, 'admin inbox, two screens sent the covers report', null, async p => {
    await L.waitFor(p, () => !!document.querySelector('.cov-two'), null, 8000).catch(() => {});
    ok(await p.evaluate(() => /Two screens sent the covers report on .+: Kitchen ODM 1 and Kitchen ODM 2\./.test((document.querySelector('.cov-two') || {}).textContent || '') && !/Screen Zz/.test(document.body.textContent)),
      'admin inbox, two screens: the plain names show and the damaged ones are dropped');
  });
  // Settings' Backup row (14 Dec 2026): only fixed words and times worked out from numbers reach it. The step and the
  // address never show; a time that is not a number is never drawn, and never reads as a good copy.
  await check(b, '#/settings', { admin: true, who: '', extra: jx }, 'settings, backup row', null, async p => {
    await L.waitFor(p, () => /^Failed\./.test((document.querySelector('[data-row="backup"] .st-v') || {}).textContent || ''), null, 8000).catch(() => {});
    ok(await p.evaluate(() => /^Failed\. Last copy .+ at \d\d:\d\d$/.test(document.querySelector('[data-row="backup"] .st-v').textContent) && !/Step Zz|github|javascript/.test(document.querySelector('[data-row="backup"]').textContent)),
      'settings, backup row: Failed with the last copy, no step words and no address');
  });
  const jy = Object.assign({}, cr, { [fsKey(['analysis', 'jobs'])]: { v: 1, at: L.NOW - 3600000, jobs: { backup: { st: 'ok', last: 'x" data-pwn="1', good: '<img src=x onerror="window.__pwn=1">' + P } } } });
  await check(b, '#/settings', { admin: true, who: '', extra: jy }, 'settings, backup row with damaged times', null, async p => {
    await L.waitFor(p, () => window.__fake.reads.some(k => /\/analysis\/jobs$/.test(k)), null, 8000).catch(() => {}); await L.settle(p, 500);
    ok(await p.evaluate(() => document.querySelector('[data-row="backup"] .st-v').textContent === 'Late. No copy found'), 'settings, backup row: times that are not numbers draw no time and no good copy');
  });
  // Chef looked (2 Dec 2026): last night's close by station from the nightly run (job names, who), and a saved look
  // (its job, note and who) on the Records night, with the fold and the To fix picker open
  const pkS = (g, q) => ({ g, due: 2, done: 1, miss: ['Miss ' + P], unable: [{ t: 'Unable ' + P, n: 'Why ' + P }], wait: ['Wait ' + P], w: ['Ticker ' + P], from: '21:00' + P, to: '21:30', se: 1, sew: ['Else ' + P], re: [{ t: 'Redo ' + P, d: 1, at: ['21:10' + P] }], j: ['Job ' + P, 'Other ' + P], q });
  const ck = Object.assign({}, cr, { [fsKey(['analysis', 'dashboard'])]: { v: 1, generation: 'g1', at: L.NOW - 3600000, from: y1, to: y1, cleanFrom: y1, needs: { links: 0 },
    days: [{ day: y1, p: { n: 1, w: 1, t: 1, r: 0 }, w: {}, x: {}, fs: { v: 1, del: [], c: cc, cool: { k: 'none' }, pk: { v: 1, s: [pkS('hot', 0), pkS('grill', 0), pkS('pans" data-pwn="1', 1)] } } }] },
    [fsKey(['closeLooks', y1 + '_hot'])]: { day: y1, g: 'hot', st: 'fix', job: 'Fixjob ' + P, note: 'Note ' + P, who: 'Looker ' + P, at: L.NOW - 600000, by: 'kit' } });
  await check(b, '#/admin', { admin: true, who: '', extra: ck }, 'admin records, Chef looked', 'Job', async p => {
    await L.adminTab(p, 'records'); await L.waitFor(p, () => !!document.querySelector('.rec-dayrow'), null, 5000).catch(() => {});
    await p.evaluate(d => document.querySelector('.rec-dayrow[data-d="' + d + '"]').click(), y1); await L.waitFor(p, () => !!document.querySelector('[data-p="clk-fix"]'), null, 5000).catch(() => {});
    await p.evaluate(() => { const f = document.querySelector('.clk .rec-who'); if (f) f.click(); }); await L.settle(p, 300);
    await p.evaluate(() => { const f = document.querySelector('[data-p="clk-fix"]'); if (f) f.click(); }); await L.settle(p, 300);
    ok(await p.evaluate(() => { const t = document.querySelector('.clk').textContent; return /Fixjob Zz/.test(t) && /Note Zz/.test(t) && /Looker Zz/.test(t) && /Ticker Zz/.test(t) && /Redo Zz/.test(t) && !!document.querySelector('#clk-job'); }), 'admin records, Chef looked: the look and the night\'s facts are on the page as typed');
  });
  // Filled for you (13 Nov 2026): the line under the boxes names the section from the nightly summary
  await check(b, '#/waste', { who: 'bo', touch: true }, 'wastage filled line', null, async p => {
    await L.wLog(p); await p.fill('#w-text', 'Often ' + P); await p.evaluate(() => { const el = document.querySelector('#w-text'); el.dispatchEvent(new Event('change', { bubbles: true })); el.blur(); });
    await L.settle(p, 300);
    ok(/Last time \(logged 3 times in the last 2 weeks\): SecZz<i id="pwn">/.test(await p.textContent('#w-fill') || ''), 'wastage filled line: the section shows as typed');
  });
  // Today's team (7 Nov 2026): a shift and a section named with markup, on the staff side (the day line, Your day, the
  // chef hat) and on the chef's page
  const tmPeople = [{ id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true }, { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true }, { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true }];
  const tx = Object.assign({}, extra, {
    [fsKey(['config', 'main'])]: { people: tmPeople, sousIds: ['sam'], staffIds: ['sam', 'ann', 'bo'], showBadges: true, kitSecs: [{ id: 'grill', name: 'Grill ' + P, off: false }], kitShifts: [{ id: 'lunch', name: 'Shift ' + P, from: 600, to: 900, off: false }, { id: 'dinner', name: 'Late ' + P, from: 960, to: 1320, off: false }] },
    [fsKey(['team', today])]: { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'ann', sh: 'dinner', sec: 'grill' }, { id: 'bo', sh: 'lunch', sec: 'grill' }], br: [{ id: 'ann', sh: 'lunch', at: 870, len: 30 }, { id: 'bo', sh: 'lunch', at: 825, len: 45 }], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' }
  });
  await check(b, '#/prep', { who: 'ann', extra: tx }, 'staff day line and Your day', 'Shift', async p => {
    await L.waitFor(p, () => !!document.querySelector('.wtop .tm-slot .tm-chip'), null, 8000).catch(() => {});
    // today's booby-trapped ping comes up first: closed, then the chip
    await p.evaluate(() => { const x = document.querySelector('.nt-wrap:not(.tm-dw) [data-note="dismiss"]'); if (x) x.click(); }); await L.settle(p, 400);
    await p.click('.wtop .tm-slot .tm-chip'); await L.settle(p, 300);
    ok(/Shift Zz<i id="pwn">/.test(await p.textContent('.tm-dw') || ''), 'Your day: the shift name shows as typed');
    await p.keyboard.press('Escape'); await L.settle(p, 300);
    await p.click('.wtop-who'); await L.settle(p, 300);
  });
  await check(b, '#/team', { who: 'sam', extra: tx }, 'chef\'s Today\'s team', 'Shift');
  // Dishy (5 Dec 2026): the chef's Dishy line and the cook's "and Dishy at <shift>" on Home, with a shift named with markup
  const tx3 = Object.assign({}, tx, { [fsKey(['team', today])]: Object.assign({}, tx[fsKey(['team', today])], { dishy: [{ sh: 'dinner', sec: 'grill' }] }) });
  await check(b, '#/team', { who: 'sam', extra: tx3 }, 'chef\'s Dishy line', 'Late', async p => {
    await L.settle(p, 600);
    ok(/Late Zz<i id="pwn">/.test(await p.textContent('.tm-dishy') || ''), 'Dishy line: the shift name shows as typed');
  });
  await check(b, '#/', { who: 'ann', extra: tx3 }, 'Home Dishy words', 'Dishy at Late', async p => {
    await L.waitFor(p, () => !!document.querySelector('#hm-day .hm-dishy'), null, 8000).catch(() => {});
  });
  // Off today (8 Dec 2026): a person named with markup, marked off, on the chef's off line and on staff Home
  const offCfg = tx[fsKey(['config', 'main'])], offTeam = tx[fsKey(['team', today])];
  const tx4 = Object.assign({}, tx, { [fsKey(['config', 'main'])]: Object.assign({}, offCfg, { people: offCfg.people.map(x => x.id === 'bo' ? Object.assign({}, x, { name: 'Bo ' + P }) : x) }),
    [fsKey(['team', today])]: Object.assign({}, offTeam, { on: offTeam.on.filter(o => o.id !== 'bo'), br: offTeam.br.filter(x => x.id !== 'bo'), off: [{ id: 'bo', by: 'sam', at: L.NOW - 3600000, was: [{ sh: 'lunch', sec: 'grill' }], br: [] }] }) });
  await check(b, '#/team', { who: 'sam', extra: tx4 }, 'chef\'s off line', 'Bo', async p => {
    await L.settle(p, 600);
    ok(/Bo Zz<i id="pwn">/.test(await p.textContent('.tm-offline') || ''), 'off line: the name shows as typed');
  });
  await check(b, '#/', { who: 'ann', extra: tx4 }, 'Home off line', 'Off today: Bo', async p => {
    await L.waitFor(p, () => !!document.querySelector('#hm-full-team'), null, 8000).catch(() => {});
    await p.evaluate(() => { const d = document.querySelector('#hm-full-team'); if (d) { d.hidden = false; d.open = true; } }); await L.settle(p, 300);
  });
  // Accept for today (16 Nov 2026): the accepting chef's name in the band's quiet line ("By Ann ... at 13:00"), at 12:30
  // while Lunch's busy time is short and accepted (2 on, 3 needed; 1 with Bo's break)
  const okCfg = tx[fsKey(['config', 'main'])], okTeam = tx[fsKey(['team', today])];
  const tx2 = Object.assign({}, tx, {
    [fsKey(['config', 'main'])]: Object.assign({}, okCfg, { people: okCfg.people.map(x => x.id === 'ann' ? Object.assign({}, x, { name: 'Ann ' + P }) : x), kitShifts: okCfg.kitShifts.map(x => x.id === 'lunch' ? Object.assign({}, x, { busy: { from: 720, to: 840, n: 3 } }) : x) }),
    [fsKey(['team', today])]: Object.assign({}, okTeam, { ok: [{ sh: 'lunch', from: 750, to: 840, n: 3, low: 1, by: 'ann', at: L.NOW - 3600000 }] })
  });
  await check(b, '#/team', { who: 'sam', extra: tx2, clock: L.NOW - 90 * 60000 }, 'accepted short time', 'Ann', async p => {
    await L.settle(p, 800);
    ok(/By Ann Zz<i id="pwn"><\/i>/.test(await p.textContent('.tm-short-line') || ''), 'accepted short time: the chef\'s name shows as typed in the band (' + (await p.textContent('.tm-short-line') || '').slice(0, 80) + ')');
  });
  // the drawing editor: a damaged drawing record with markup in its colours and anchors (the head chef's own drawing)
  const P2 = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
  const dx = {
    [fsKey(['config', 'main'])]: { people: [P2('sam', 'Sam', 'sous'), P2('ann', 'Ann', 'head'), P2('bo', 'Bo', 'staff')], headId: 'ann', sousIds: ['sam', 'ann'], pingIds: ['sam', 'ann'], showBadges: true },
    [fsKey(['drawings', 'bad1'])]: { rid: 'burger', slot: 'plate', name: 'Bad', v: 1, surf: { fam: 'none' }, defs: '{}', svgS: '', svgF: '', els: [
      { t: 'text', s: 'Hi', x: 0, y: 0, size: 10, col: '"/><i id="pwn"></i><x y="', anchor: 'start" data-pwn="1' },
      { t: 'line', pts: '0,0 10,10', col: 'red"><i id="pwn"></i><x y="', w: 1 },
      { t: 'rect', x: 0, y: 0, w: 10, h: 10, fill: '"><i id="pwn"></i>', stroke: 'x" data-pwn="1' },
      { t: 'ellipse', x: 20, y: 0, w: 10, h: 10, fill: 'url(#x)" data-pwn="1', stroke: '#123' }
    ] }
  };
  const pd = await L.open(b, '#/manage/draw/bad1', { who: 'ann', extra: dx, wait: 1500, width: 1280, height: 900 });
  await L.waitFor(pd, () => !!document.querySelector('.dw-svg'), null, 15000);
  await L.settle(pd, 600);
  const rd = await bad(pd);
  ok(clean(rd), 'drawing editor: markup in a saved colour or anchor is not added to the drawing (' + JSON.stringify(rd) + ')');
  ok(await pd.evaluate(() => !!document.querySelector('.dw-svg rect[stroke="#1C1D1F"]') && !!document.querySelector('.dw-svg ellipse[stroke="#123"]')), 'drawing editor: a bad colour falls back to the default, a good one is kept');
  ok(pd.errors.length === 0, 'drawing editor: no page errors ' + pd.errors.join(' | '));
  await pd.context().close();

  await b.close();
  L.report(R);
})();
