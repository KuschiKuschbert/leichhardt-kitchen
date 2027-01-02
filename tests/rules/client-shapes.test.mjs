/*
  The book's Firestore calls, as the book makes them, against the real rules for each sign-in (28 Oct 2026, r2-1-4).
  One row per call shape: the read, query, listener or batch with the book's own paths, filters, fields and merges,
  labelled with its file and function (not line numbers, they move). A call that sends what a row sends (Put back after
  Remove, a second page that asks the same read) shares that row; a change with a rule clause of its own (an untick, an
  Undo, an edit, sous chef mail switched on) is a row of its own, and so is each list with a rule of its own (a row
  that read two would hide one of them let through). W() is copied from js/prep.js: the authenticated PIN recorder's by
  on every set and update, and the public copy of a recipe, a drawing,
  book/index and book/matches in the same batch.

  Each row runs as 9 sign-ins (made-up people, the stand-in's own names):
    owner   the head chef's personal anonymous device, daily PIN and owner grant
    ownkit  a separate shared anonymous device, Kit's daily PIN and owner grant
    kit     Kit on their PIN only (headId, also in sousIds)
    sam     a sous chef (sousIds)
    ann     staff
    lou     a lead
    vic     view only
    fay     functions only (fnIds and fnOnlyIds, on the staff list but not kitchen staff)
    tab     Bo, staff, on a shared kitchen tablet (its own phone sign-in)
  ok lists who the rules let through; everyone else must be refused, and every cell is checked against it. asks lists
  the sign-ins whose pages make the call and need it to work, and the file checks that every one of them is in ok: a
  page that needs what the rules refuse is a live bug. Such a row is marked known for those sign-ins, with the pull
  request that fixes it, printed as KNOWN, and that need is kept out of the failure count. A known mark also notes a
  client bug that sends a call the rules rightly refuse. It never excuses the rules: a known cell that the rules start
  to answer the other way fails like any other.

  What the other files in tests/rules already check (not repeated here):
    rules.test.mjs         each rule with hand-made shapes: the staff lock, PIN tries and sessions, who sets a PIN,
                           config/main for sous chefs, tallies, pings, minutes and sign-offs, mail, drinks, sections,
                           the book and its versions, functions with the largest booking, Sent ticks, past days,
                           wastage, usage counts, transfers and returns, contacts and drafts (S9), to-do, pushes
    access.test.mjs        signed out, anonymous and a session that ran out: every private path refused, the public
                           recipe copies readable; what functions only and staff may read by path; public copies equal
                           to the canonical record
    owner-saves.test.mjs   a device with the head PIN and Google grant saving after a sous chef (recipe, drawing, picks, a Sent
                           tick, transfer Remove, Put back and Return, function Cancel and Undo), through W()
    direct-pings.test.mjs  personal pings: who writes, reads and marks them seen
    deliveries.test.mjs    delivery receipts: every field, the day window, immutable records
    suppliers.test.mjs     the supplier catalogue, its orders, links and ticks, through the real Lite SDK
    wastage-history.test.mjs  the admin wastage history query (collection group by full path)
    probe.test.mjs         the live lock probe's own checks
  So the PIN try itself, supplier writes, wastage history and the PIN move's writes are not rows here. The batch that
  opens the session after it is (31 Dec 2026, the last rows).
  Run with the other rules checks: cd tests/rules && npm test.
*/
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, getDocFromServer, getDocsFromServer, onSnapshot, collection, query, where, orderBy, limit, documentId, startAfter,
  setDoc, deleteDoc, deleteField, writeBatch, runTransaction, increment, serverTimestamp, Timestamp, setLogLevel } from 'firebase/firestore';
import { anonContext, dailySession, adminGrant, seedOwnerDevice, nextFour } from './device-auth-fixtures.mjs';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const functionModel = createRequire(import.meta.url)('../../js/functions.js');

setLogLevel('silent');   // a refusal is an answer here, not something to log
const PIN = '0000', OWNER = 'headchef@test.local', K = 'kitchens/' + PIN + '/';
const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8').replaceAll('KITCHEN_PIN', PIN).replaceAll('OWNER_EMAIL', OWNER).replaceAll('PLATFORM_EMAIL', OWNER).replaceAll('PLATFORM_ID', '');
let env = await initializeTestEnvironment({ projectId: 'demo-client-shapes', firestore: { rules } });
await env.clearFirestore();

// kitchen time is Queensland (UTC+10): today's date, its midnight, 18:00 tonight
// The rows keep today's date from here to the end and the rules read the real clock, so when midnight is less than three
// minutes away the file waits for it to pass, as device-auth-fixtures.mjs does for 04:00.
const toMidnight = 86400000 - (Date.now() + 36000000) % 86400000;
if (toMidnight < 180000) {
  console.log('Waiting ' + Math.ceil(toMidnight / 1000) + ' s for Queensland midnight to pass.');
  await new Promise(done => setTimeout(done, toMidnight + 1000));
}
const NOW = Date.now(), MIN = 60000, DAY = 86400000;
const kday = ms => new Date(ms + 10 * 3600000).toISOString().slice(0, 10);
const TODAY = kday(NOW), YDAY = kday(NOW - DAY), TMW = kday(NOW + DAY), PAST = kday(NOW - 5 * DAY);
const LATER = kday(NOW + 5 * DAY);   // a day the admin plans prep lines for (docs/prep-ahead-options/brief.md)
const TEAM_WEEK_START = kday(NOW - ((new Date(TODAY + 'T12:00:00+10:00').getUTCDay() + 6) % 7) * DAY);
const TEAM_WEEK_END = kday(Date.parse(TEAM_WEEK_START + 'T12:00:00+10:00') + 6 * DAY);
const MIDNIGHT = Date.parse(TODAY + 'T00:00:00Z') - 10 * 3600000, T0 = Date.parse(TODAY + 'T08:00:00Z');

const P = (id, name, role, x) => Object.assign({ id, name, role, add: true, tick: true, del: role !== 'staff', ping: false, fn: false, active: true }, x || {});
const PEOPLE = [P('kit', 'Kit', 'head', { ping: true }), P('sam', 'Sam', 'sous', { ping: true }), P('ann', 'Ann', 'staff'), P('bo', 'Bo', 'staff'),
  P('lou', 'Lou', 'lead'), P('vic', 'Vic', 'view', { add: false, tick: false, del: false }),
  P('fay', 'Fay', 'fnc', { add: false, tick: false, del: false, fn: true }), P('finn', 'Finn', 'fnc', { add: false, tick: false, del: false, fn: true })];
const IDS = PEOPLE.map(p => p.id);
const CFG = { people: PEOPLE, headId: 'kit', sousIds: ['kit', 'sam'], pingIds: ['kit', 'sam'], staffIds: IDS, fnIds: ['fay', 'finn'], fnOnlyIds: ['fay', 'finn'],
  pinOpen: {}, sousMail: false, showBadges: true, staffSee: { guides: true, pings: true, minutes: true, cleaning: true },
  kitSecs: [{ id: 'larder', name: 'Larder', off: false }], cutoffs: [{ id: 'northside', name: 'Northside Test Foods', dd: [1], at: 900, pre: 1, lead: 240 }] };
Object.assign(CFG, Object.fromEntries(['add', 'tick', 'del'].map(cap => [cap + 'Ids', PEOPLE.filter(p => p.active !== false && !CFG.fnOnlyIds.includes(p.id) && (p.id === CFG.headId || p[cap] === true)).map(p => p.id)])));
const ROSTER = { people: PEOPLE, staffIds: IDS, sousIds: CFG.sousIds, headId: 'kit', fnIds: CFG.fnIds, fnOnlyIds: CFG.fnOnlyIds };

/* ---------- the 9 sign-ins ---------- */
const ALL = ['owner', 'ownkit', 'kit', 'sam', 'ann', 'lou', 'vic', 'fay', 'tab'];
const WHO = { owner: 'kit', ownkit: 'kit', kit: 'kit', sam: 'sam', ann: 'ann', lou: 'lou', vic: 'vic', fay: 'fay', tab: 'bo' };
const UID = { owner: 'g-owner', ownkit: 'g-ownkit', kit: 'u-kit', sam: 'u-sam', ann: 'u-ann', lou: 'u-lou', vic: 'u-vic', fay: 'u-fay', tab: 'u-tab' };
const NAME = { owner: 'Kit', ownkit: 'Kit', kit: 'Kit', sam: 'Sam', ann: 'Ann', lou: 'Lou', vic: 'Vic', fay: 'Fay', tab: 'Bo' };
const google = { email: OWNER, email_verified: true, firebase: { sign_in_provider: 'google.com' } }, anon = { firebase: { sign_in_provider: 'anonymous' } };
const DB = Object.fromEntries(ALL.map(r => [r, anonContext(env, UID[r]).firestore()]));
// who the pages are: kitchenAccess() is everyone but functions only; the chefs are headId and sousIds, on their PIN
// or the head chef's Google device (todoOK(), cutWho(), bookEdit()); the crew are staff, the lead, view only and the tablet
const not = (...x) => ALL.filter(r => !x.includes(r));
const KITCHEN = not('fay'), PINS = ALL, KPINS = not('fay'), GOOGLE = ['owner', 'ownkit'];
const CHEFS = ['owner', 'ownkit', 'kit', 'sam'], CREW = ['ann', 'lou', 'vic', 'tab'];
const HEAD_CHEFS = ['owner', 'ownkit', 'kit'];
const ADDS = not('vic', 'fay'), TICKS = ADDS, DELS = ['owner', 'ownkit', 'kit', 'sam', 'lou'];   // can('add'), can('tick'), can('del')
const MAIL = ['sam', 'ann', 'lou', 'vic', 'tab'];   // Kitchen mail in the chef hat: everyone signed in but the head chef
const FNMGR = ['owner', 'fay'], FNCANCEL = ['owner', 'ownkit', 'kit', 'sam', 'fay'];   // fnOK(), fnCancelOK()

/* ---------- the data the reads find and the writes change ---------- */
async function off(fn) { await env.withSecurityRulesDisabled(async c => fn(c.firestore())); }
const at = p => p.startsWith('/') ? p.slice(1) : K + p;
// set records with the rules off: { path: data } (a path starting with / is outside the kitchen); null deletes it
async function put(map) {
  await off(async db => {
    const b = writeBatch(db);
    for (const [p, d] of Object.entries(map)) { if (d === null) b.delete(doc(db, at(p))); else b.set(doc(db, at(p)), d); }
    await b.commit();
  });
}
// a field or two of config/main changed with the rules off (a switch the head chef turns on for one row, then off)
const cfgMerge = x => off(db => setDoc(doc(db, at('config/main')), x, { merge: true }));
const fnRec = (id, x) => { const f = Object.assign({ v: 1, status: 'confirmed', name: 'Party ' + id, date: TODAY, start: T0, loc: 'Deck', guests: 30, mode: 'all',
  lines: [{ rid: 'pizza', name: 'Pizza Platter', unit: 'platter', spec: '', fp: '', qty: 2, u: [0, 0] }], rounds: [{ at: T0, note: '' }],
  notes: '', kc: '', kcBy: '', kcAt: 0, od: TODAY, first: T0, last: T0, from: T0 - 18 * 3600000, until: T0 + 7200000, kq: T0 + 7200000,
  was: {}, chg: [], cBy: 'fay', cAt: NOW - 3 * DAY, confBy: 'fay', confAt: NOW - 3 * DAY, by: 'fay', upd: NOW - 3 * DAY }, x || {}); f.effects = functionModel.effects(f, id); return f; };
const pline = id => { const f = fnRec(id); return functionModel.prepBody(f, f.lines[0], id); };
const oline = id => functionModel.orderBody(fnRec(id), id);
const line = x => Object.assign({ text: 'Slice onion', station: 'Larder', qty: '2 kg', qn: 2, qu: 'kg', recipe: '', addedBy: 'Ann', addedById: 'ann', addedAt: NOW - 3600000, done: false, deleted: false, by: 'ann' }, x || {});
const prepStandard = x => Object.assign({ sectionId: 'larder', name: 'Sliced onions', aliases: ['onions'], minimum: 4, unit: 'tubs', instruction: 'Sample check instruction', recipe: '', archived: false, v: 1, at: NOW, by: 'kit' }, x || {});
// a line as the page writes it: W() adds the writer
const newLine = x => { const d = line(x); delete d.by; return d; };
const xrec = x => Object.assign({ dir: 'out', venue: 'Causeway', person: 'Jo', text: 'Cream', amount: 2, unit: 'L', note: '', addedBy: 'Ann', addedById: 'ann', addedAt: NOW - 3600000, deleted: false, by: 'ann' }, x || {});
// a recipe record; with no by it is the record W() sends (W() adds the writer)
const recipe = (id, v, by, x) => Object.assign({ r: { id, kind: 'main', name: 'Recipe ' + id, yield: 'Per plate', ingredients: [], pins: [], sections: [] }, v, upd: NOW - DAY, src: 'new', base: '', removed: false }, by === undefined ? {} : { by }, x || {});
const drawing = (rid, v) => ({ rid, slot: 'plate', name: 'Plate', vb: '-110 -110 220 220', k: 1, surf: { fam: 'plate', size: 30 }, els: [], defs: '{}',
  svgS: '<circle cx="0" cy="0" r="100" fill="#FFFFFF"/>', svgF: '<circle cx="0" cy="0" r="20" fill="#8E5A22"/>', alt: 'Top-down drawing', from: '', layout: { auto: 1 }, v, upd: Date.now(), removed: false });
const mins = x => Object.assign({ no: 1, v: 1, status: 'published', pubAt: NOW - DAY, date: YDAY, start: '14:00', loc: 'Kitchen', guests: '', chair: 'sam', taker: 'sam', next: '',
  decisions: 'Label every tub', menu: '', safety: '', dates: '', other: '', att: [{ id: 'ann', st: 'present' }], acts: [], removed: false, at: 1, upd: 1, by: '' }, x || {});
const ping = x => Object.assign({ text: 'Fish delivery 10:00', tag: 'delivery', start: TODAY, until: TODAY, dows: [], tm: null, removed: false, upd: NOW, at: NOW, author: 'sam', by: 'sam' }, x || {});
const SUP_GOODS = ['stock', 'case', 'zero', 'dry', 'other'].map((name, index) => ({ id: 'parent-' + name, name: 'TEST ' + name.toUpperCase(),
  pack: '1 kg bag', group: 'Test goods', category: 'TEST CATEGORY', par: '0', parUnit: '', orderUnit: 'bag', factor: 0,
  aliases: [], archived: index < 3, manual: false, source: { file: 'test-client-shapes.pdf', page: 1, row: index + 1, name: 'TEST ' + name.toUpperCase(), par: '0' } }));
const SUP_SEAFOOD = SUP_GOODS.slice(0, 3).map((item, index) => ({ ...item, id: index < 2 ? item.id.replace('parent-', 'seafood-') : item.id, archived: false }));
const supOrder = (sid, supplierName, item, v, time) => ({ sid, supplierName, v, at: time, day: TODAY, deliveryDay: TMW,
  cutoffDay: '', cutoffId: '', by: 'sam', lines: [{ itemId: item.id, name: item.name, pack: item.pack, qty: '2 bags', amount: 2,
    unit: 'bag', par: item.par, parUnit: '', source: item.source, suggestion: '', stock: '' }] });

const seed = {
  'config/main': CFG, 'login/roster': ROSTER, 'config/admins': { x: 1 },
  'prepStandards/onions': prepStandard(),
  [`days/${TODAY}/items/l1`]: line(), [`days/${YDAY}/items/l0`]: line({ text: 'Pick herbs', addedAt: NOW - DAY }),
  [`orders/${TODAY}/lines/o1`]: { text: 'Cream', qty: '4 L', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: NOW - 3600000, ordered: false, deleted: false, by: 'ann' },
  [`orders/${PAST}/lines/o0`]: { text: 'Milk', qty: '10 L', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: NOW - 5 * DAY, ordered: true, deleted: false, by: 'ann' },
  [`waste/${TODAY}/lines/w1`]: { text: 'Bread', amount: 2, unit: 'kg', reason: 'excess', action: '', station: 'Larder', addedBy: 'Ann', addedById: 'ann', addedAt: NOW - 3600000, deleted: false, by: 'ann' },
  [`waste/${PAST}/lines/w0`]: { text: 'Chips', amount: 1, unit: 'kg', reason: 'excess', action: '', station: 'Fryer', addedBy: 'Ann', addedById: 'ann', addedAt: NOW - DAY, deleted: false, by: 'ann' },
  [`waste/${TODAY}`]: { avoidable: '', change: '', by: 'sam' }, [`waste/${YDAY}`]: { avoidable: 'Too many chips', change: 'Blanch two crates', by: 'sam' },
  [`transfers/${PAST}/lines/t1`]: xrec({ addedAt: NOW - 5 * DAY }), [`transferOpen/${PAST}_t1`]: { date: PAST, lineId: 't1', record: xrec({ addedAt: NOW - 5 * DAY }), open: true, by: 'ann' },
  [`transfers/${TODAY}/lines/t2`]: xrec(), [`transferOpen/${TODAY}_t2`]: { date: TODAY, lineId: 't2', record: xrec(), open: true, by: 'ann' },
  'notes/n1': ping({ dows: [] }), [`notes/n1/seen/${TODAY}_ann`]: { day: TODAY, at: NOW, by: 'ann' },
  'directnotes/d1': ping({ text: 'Ann, see me at 15:00', tag: 'none', to: 'ann' }), [`directnotes/d1/seen/${TODAY}_ann`]: { day: TODAY, at: NOW, by: 'ann' },
  'minutes/m1': mins(), 'minutes/m1/signs/1_ann': { v: 1, st: 'present', at: NOW, name: 'Ann', by: 'ann' }, 'minutes/m2': mins({ no: 2, status: 'draft', pubAt: null, date: TODAY }),
  'guides/g1': { title: 'Dishwasher', cat: 'equipment', pages: 1, v: 1, removed: false }, 'guides/g1/pages/0': { img: 'data:image/png;base64,AA', v: 1, n: 0 },
  'tutorials/staff': { links: { prep: { w: 'AAAAAAAAAAA', t: 'BBBBBBBBBBB' } }, at: 1, by: 'kit' }, 'tutorials/chefs': { links: { 'chef-panel': { w: 'CCCCCCCCCCC', t: '' } }, at: 1, by: 'kit' },
  'functions/f1': fnRec('f1'), 'functions/f1/hist/0': { was: {}, at: 1, by: 'fay' }, 'fncontact/f1': { cname: 'Jo Example', phone: '0400 000 000', email: '', upd: 1, by: 'fay' },
  [`fnsent/f1_${T0}`]: { fid: 'f1', at: T0, day: TODAY, sent: false, sentAt: 1, sentBy: 'ann', by: 'sam' },
  'fnseen/f1_ann_week_1abc2': { fid: 'f1', g: '1abc2', s: 'week', day: TODAY, at: NOW, by: 'ann' },
  'mail/x1': { from: 'ann', by: 'ann', cat: 'stock', pri: 'week', text: 'Out of foil', at: NOW, done: false, seen: false },
  'mail/x0': { from: 'ann', by: 'ann', cat: 'stock', pri: 'week', text: 'Gloves', at: NOW - 3 * DAY, done: true, doneAt: NOW - DAY, seen: true },
  'mailstat/x1': { by: 'ann', seen: false, done: false },
  'teamsum/main': { v: 1, at: NOW, day: TODAY, from: TODAY, to: TODAY, days: [], usual: {}, learn: {} },
  'todos/td1': { text: 'Call the fridge tech', st: 'open', due: '', for: '', from: 'sam', at: NOW, doneAt: 0, doneBy: '', upd: NOW, by: 'sam' },
  'todos/td0': { text: 'Fixed the dishwasher', st: 'done', due: '', for: '', from: 'sam', at: NOW - DAY, doneAt: NOW - DAY, doneBy: 'sam', upd: NOW - DAY, by: 'sam' },
  [`cutdone/${TODAY}_northside`]: { day: TODAY, sid: 'northside', on: true, at: NOW, by: 'sam' },
  'suppliers/s1': { name: 'Northside Test Foods', cutoffId: 'northside', v: 2, items: SUP_GOODS, at: NOW, by: 'kit' },
  'suppliers/s2': { name: 'Northside Test Seafood', cutoffId: 'seafood', v: 5, items: SUP_SEAFOOD, at: NOW, by: 'kit',
    historyFrom: 's1', historyBefore: NOW, historyItems: Object.fromEntries(SUP_GOODS.slice(0, 3).map((item, index) => [item.id, SUP_SEAFOOD[index].id])) },
  // The destination's own earlier order and the parent's same-named order keep their existing query shapes.
  'suppliers/s1/orders/previous': supOrder('s1', 'Northside Test Foods', SUP_GOODS[0], 1, NOW - 60000),
  'suppliers/s2/orders/previous': supOrder('s2', 'Northside Test Seafood', SUP_SEAFOOD[0], 4, NOW - 30000),
  [`supplierlinks/${TODAY}_northside`]: { sid: 's1', cutoffId: 'northside', day: TODAY, v: 1, orderId: 'o1', at: 1, by: 'sam' },
  'drinks/ann': { by: 'ann', kind: 'flat', at: 1 }, [`shifts/${TODAY}_ann`]: { by: 'ann', day: TODAY, sec: 'larder', name: 'Larder', auto: false, at: 1 },
  'activity/ann': { name: 'Ann', visits: 1, by: 'ann' }, 'sections/larder': { name: 'Larder', uses: 1, by: 'ann' },
  'learned/slice-onion': { text: 'Slice onion', uses: 3 }, 'ordlearned/cream': { text: 'Cream', uses: 3 },
  'summary/learned': { day: TODAY, items: [] }, 'summary/ordlearned': { day: TODAY, items: [] }, 'summary/waste': { day: TODAY, items: [] },
  'summary/transfers': { day: TODAY, venues: [], items: [] }, 'summary/events': { v: 1, from: TODAY, okAt: 1, triedAt: 1, failedAt: 0, days: {} }, 'summary/usage': { day: TODAY, days: {} }, 'summary/bookings': { v: 1, at: 1, days: {} },
  [`digest/${PAST}`]: { v: 1, day: PAST, at: 1, prep: [], orders: [] },
  'views/burger': { name: 'Burger', n: 1, by: 'ann' }, 'misses/tofu': { q: 'tofu', n: 1, by: 'ann' },
  'deliveries/del1': { day: TODAY, receivedAt: NOW - 60000, recordedAt: NOW, supplier: 'Valley Veg', chilled: 3, frozen: null, note: '', receivedBy: 'Ann', receivedById: 'ann', by: 'ann' },
  'deliveries/del0': { day: PAST, receivedAt: NOW - 5 * DAY, recordedAt: NOW - 5 * DAY, supplier: 'Valley Veg', chilled: 4, frozen: null, note: '', receivedBy: 'Ann', receivedById: 'ann', by: 'ann' },
  'book/index': { r: { burger: 1 }, d: { 'burger-plate': 1 }, by: 'sam', upd: 1 }, '/publicBook/index': { r: { burger: 1 }, d: { 'burger-plate': 1 }, by: 'sam', upd: 1 },
  'book/matches': { m: { onion: 'onion-ring' }, upd: 1, by: 'sam' }, '/publicBook/matches': { m: { onion: 'onion-ring' }, upd: 1, by: 'sam' },
  'recipes/burger': recipe('burger', 1, 'sam'), '/publicRecipes/burger': recipe('burger', 1, 'sam'), 'recipes/burger/hist/0': { was: {}, at: 1, by: 'sam' },
  'drawings/burger-plate': Object.assign(drawing('burger', 1), { by: 'sam' }), '/publicDrawings/burger-plate': Object.assign(drawing('burger', 1), { by: 'sam' }),
  'drawtpl/t1': { name: 'Round plate', slot: 'plate', surf: {}, els: [], v: 1, upd: 1, removed: false }, 'drawlib/p1': { type: 'surf', name: 'Board', v: 1, upd: 1, removed: false },
  'staffpins/ann': { hash: 'a'.repeat(64) }
};
for (const id of IDS) seed['pinset/' + id] = { at: 1 };
// every sign-in but the Google account alone has a running PIN session on its own phone (the tablet's is Bo's)
for (const r of PINS) seed['sessions/' + UID[r]] = dailySession(WHO[r],{at:NOW,mode:r==='ownkit'||r==='tab'?'shared':'personal'});
await put(seed);
for(const r of GOOGLE) await seedOwnerDevice(env,{uid:UID[r],headId:'kit',at:NOW,mode:r==='ownkit'?'shared':'personal'});

/* W() from js/prep.js: the writer's id (by) on every set and update (a by the caller set wins; '' on the Google device
   with nobody on PIN), the public copy in the same batch, the same merge */
const BY = Object.fromEntries(ALL.map(r => [r, WHO[r]]));
function W(role, ops) {
  const db = DB[role], b = writeBatch(db);
  for (const [kind, p, d, merge] of ops) {
    const path = at(p), ref = doc(db, path);
    if (kind === 'del') { b.delete(ref); continue; }
    const data = Object.assign({ by: BY[role] }, d), parts = path.split('/');
    const pub = parts.length === 4 && ({ book: 'publicBook', recipes: 'publicRecipes', drawings: 'publicDrawings' })[parts[2]];
    if (pub && (parts[2] !== 'book' || parts[3] === 'index' || parts[3] === 'matches')) {
      const m = doc(db, pub + '/' + parts[3]);
      if (kind === 'upd') b.update(m, data); else b.set(m, data, merge ? { merge: true } : {});
    }
    if (kind === 'upd') b.update(ref, data); else b.set(ref, data, merge ? { merge: true } : {});
  }
  return b.commit();
}
const D = (db, p) => doc(db, at(p)), C = (db, p) => collection(db, at(p));
// a listener: its first answer from the server, or its refusal
function listen(ref) {
  return new Promise((res, rej) => {
    let stop = null;
    const t = setTimeout(() => { if (stop) stop(); rej(new Error('no answer in 8 s')); }, 8000);
    stop = onSnapshot(ref, { includeMetadataChanges: true }, sn => { if (!sn.metadata.fromCache) { clearTimeout(t); stop(); res(sn); } }, e => { clearTimeout(t); rej(e); });
  });
}

/* ---------- the rows ----------
   row(label, { ok, asks, known, prep, run }): run(db, who, role) sends the call; prep(role, who) sets the record it
   finds first (rules off), so each sign-in starts from the same state. known: { roles, pr, why }. */
const ROWS = [];
const row = (label, o) => ROWS.push(Object.assign({ label }, o));
const ownId = (role, who) => who || 'owner';   // the owner's own record id, where a page would use one

// The daily ladder is for personal kitchen sessions, including people with no list editing ticks.
// These rows use the real emulator clock. game-boards.test.mjs checks midnight itself.
const PLAYERS = not('ownkit', 'tab', 'fay'), tallyPath = () => 'gameDays/' + kday(Date.now()), boardPath = () => tallyPath() + '/boards/rush';
const tallyCounts = { mascot: 12, games: 7, jokes: 2, unlocks: 1, visits: 1, rounds: 1 };
const tallyWrite = (db, w) => runTransaction(db, async tx => {
  // A guarded W() with no transaction read. Ordinary players cannot see the tally.
  const counts = { mascot: increment(7), games: increment(0), jokes: increment(1),
    unlocks: increment(1), visits: increment(0), rounds: increment(0) };
  tx.set(D(db, tallyPath()), { by: w, people: { [w]: counts } }, { merge: true });
});
row('Kitchen tally: only the chef and admin panels can listen on an empty day', { ok: CHEFS, asks: CHEFS,
  prep: () => put({ [tallyPath()]: null }), run: db => listen(D(db, tallyPath())) });
row('Kitchen tally: live counts on the panel, ordinary players cannot read even their own', { ok: CHEFS, asks: CHEFS,
  prep: (r, w) => put({ [tallyPath()]: { by: w, people: { [w]: tallyCounts } } }),
  run: db => listen(D(db, tallyPath())) });
row('Kitchen tally: the same restriction on a direct read', { ok: CHEFS, asks: [],
  prep: (r, w) => put({ [tallyPath()]: { by: w, people: { [w]: tallyCounts } } }),
  run: db => getDocFromServer(D(db, tallyPath())) });
row('Kitchen tally: first batch of increments through W()', { ok: PLAYERS, asks: PLAYERS,
  prep: () => put({ [tallyPath()]: null }), run: tallyWrite });
row('Kitchen tally: add to the existing totals through W()', { ok: PLAYERS, asks: PLAYERS,
  prep: (r, w) => put({ [tallyPath()]: { by: 'bo', people: { bo: tallyCounts, [w]: tallyCounts } } }),
  run: tallyWrite });
row('Kitchen tally: nobody can change another person’s counts', { ok: [], asks: [],
  run: (db, w, r) => W(r, [['set', tallyPath(), { people: { [w === 'ann' ? 'sam' : 'ann']: tallyCounts } }, true]]) });
row('Kitchen tally: no collection reads', { ok: [], asks: [], run: db => getDocs(C(db, 'gameDays')) });
row('Kitchen ladder: one live board on a personal device', { ok: PLAYERS, asks: PLAYERS,
  run: db => listen(D(db, boardPath())) });
row('Kitchen ladder: first result through a guarded W()', { ok: PLAYERS, asks: PLAYERS,
  prep: () => put({ [boardPath()]: null }),
  run: (db, w) => runTransaction(db, async tx => {
    const ref = D(db, boardPath());
    await tx.get(ref);
    tx.set(ref, { by: w, scores: { [w]: 10000 } }, { merge: true });
  }) });
row('Kitchen ladder: improve one result and keep the other player', { ok: PLAYERS, asks: PLAYERS,
  prep: (r, w) => put({ [boardPath()]: { by: 'bo', scores: { bo: 123, [w]: 10000 } } }),
  run: (db, w, r) => W(r, [['set', boardPath(), { scores: { [w]: 100000 } }, true]]) });
row('Kitchen ladder: server check after a stale result is refused', { ok: PLAYERS, asks: PLAYERS,
  run: db => getDocFromServer(D(db, boardPath())) });
row('Kitchen ladder: no collection reads', { ok: [], asks: [],
  run: db => getDocs(C(db, 'gameDays/' + kday(Date.now()) + '/boards')) });
row('Kitchen ladder: no player can post for someone else', { ok: [], asks: [],
  prep: () => put({ [boardPath()]: null }),
  run: (db, w, r) => W(r, [['set', boardPath(), { by: 'bo', scores: { bo: 75000 } }, true]]) });

// Station close uses the authentication day. A shared confirmation never changes the owning books.
const DINNER = kday(NOW - 4 * 3600000), NIGHT = 'nightClose/' + DINNER + '/sections/larder';
function stationMark(by, step = 'waste', revision = 'a'.repeat(64)) {
  return { step, sectionIndex: 0, [step]: { by, revision, at: serverTimestamp() } };
}
row('nightReviewLoad(): one named station record for this dinner', { ok: KITCHEN, asks: KITCHEN,
  run: db => getDocFromServer(D(db, NIGHT)) });
row('nightReviewMark(): a new source fingerprint acknowledged as the current cook', { ok: ADDS, asks: ADDS,
  prep: () => put({ [NIGHT]: null }), run: (db, by, role) => W(role, [['set', NIGHT, stationMark(by), true]]) });
row('nightReviewMark(): another writer can review Prep without losing the Wastage check', { ok: ADDS, asks: ADDS,
  prep: () => put({ [NIGHT]: { by: 'ann', step: 'waste', sectionIndex: 0, waste: { by: 'ann', revision: 'a'.repeat(64), at: Timestamp.fromMillis(NOW) } } }),
  run: (db, by, role) => W(role, [['set', NIGHT, stationMark(by, 'prep'), true]]) });
row('nightReviewMark(): Add-only Ann and Tick-only Lou cannot review the station', {
  ok: ADDS.filter(role => !['ann', 'lou'].includes(role)), asks: ADDS.filter(role => !['ann', 'lou'].includes(role)),
  prep: () => cfgMerge({ addIds: CFG.addIds.filter(id => id !== 'lou'), tickIds: CFG.tickIds.filter(id => id !== 'ann') }),
  run: (db, by, role) => W(role, [['set', NIGHT, stationMark(by, 'orders'), true]]),
  after: () => cfgMerge({ addIds: CFG.addIds, tickIds: CFG.tickIds }) });
row('Night close: another cook cannot be named as the reviewer', { ok: [], asks: [],
  run: (db, by, role) => W(role, [['set', NIGHT, stationMark(by === 'ann' ? 'sam' : 'ann'), true]]) });
row('Night close: an empty or unknown revision cannot mark Orders reviewed', { ok: [], asks: [],
  run: (db, by, role) => W(role, [['set', NIGHT, stationMark(by, 'orders', ''), true]]) });
row('Night close: station collection cannot be listed', { ok: [], asks: [],
  run: db => getDocs(C(db, 'nightClose/' + DINNER + '/sections')) });
row('Night close: a station outside the configured section cannot be marked', { ok: [], asks: [],
  run: (db, by, role) => W(role, [['set', 'nightClose/' + DINNER + '/sections/gone', stationMark(by), true]]) });
row('Night close: an earlier dinner cannot be reviewed', { ok: [], asks: [],
  run: (db, by, role) => W(role, [['set', 'nightClose/' + PAST + '/sections/larder', stationMark(by), true]]) });
row('Night close: release off closes operational station reads, including chef devices', { ok: [], asks: [],
  prep: () => cfgMerge({ staffSee: { cleaning: false } }), run: db => getDocFromServer(D(db, NIGHT)),
  after: () => cfgMerge({ staffSee: { cleaning: true } }) });
row('Night close: release off closes operational review writes', { ok: [], asks: [],
  prep: () => cfgMerge({ staffSee: { cleaning: false } }), run: (db, by, role) => W(role, [['set', NIGHT, stationMark(by), true]]),
  after: () => cfgMerge({ staffSee: { cleaning: true } }) });
row('Night close: the owner can pause the wizard', { ok: GOOGLE, asks: GOOGLE,
  prep: () => cfgMerge({ nightCloseEnabled: true }), run: (db, by, role) => W(role, [['set', 'config/main', { nightCloseEnabled: false }, true]]),
  after: () => cfgMerge({ nightCloseEnabled: true }) });
row('Night close: an older settings save cannot drop a pause', { ok: [], asks: [],
  prep: () => cfgMerge({ nightCloseEnabled: false }), run: (db, by, role) => W(role, [['set', 'config/main', { nightCloseEnabled: deleteField() }, true]]),
  after: () => cfgMerge({ nightCloseEnabled: true }) });
row('Night close: a disabled wizard refuses a station review', { ok: [], asks: [],
  prep: () => cfgMerge({ nightCloseEnabled: false }), run: (db, by, role) => W(role, [['set', NIGHT, stationMark(by), true]]),
  after: () => cfgMerge({ nightCloseEnabled: true }) });
row('Night close: only owner-admin sets the venue close time', { ok: GOOGLE, asks: GOOGLE,
  prep: () => cfgMerge({ nightCloseTime: '' }), run: (db, by, role) => W(role, [['set', 'config/main', { nightCloseTime: '21:00' }, true]]) });
row('Night close: invalid times are refused', { ok: [], asks: [],
  run: (db, by, role) => W(role, [['set', 'config/main', { nightCloseTime: '24:61' }, true]]) });
row('Night close: the owner can restore manual start', { ok: GOOGLE, asks: GOOGLE,
  prep: () => cfgMerge({ nightCloseTime: '21:00' }), run: (db, by, role) => W(role, [['set', 'config/main', { nightCloseTime: '' }, true]]),
  after: () => cfgMerge({ nightCloseTime: '' }) });

// sign-in and settings (js/prep.js)
row('js/prep.js connect(): login/roster listener (the name picker, and functions only)', { ok: ALL, asks: ALL, run: db => listen(D(db, 'login/roster')) });
row('js/prep.js connect(): config/main listener (the kitchen settings)', { ok: KITCHEN, asks: KITCHEN, run: db => listen(D(db, 'config/main')) });
row('js/prep.js pinAtOf() and pickName(): pinset/<me> get', { ok: ALL, asks: ALL, run: (db, w) => getDoc(D(db, 'pinset/' + (w || 'ann'))) });
row('js/prep.js loadAdmins(): config/admins get (the owner check)', { ok: GOOGLE, asks: GOOGLE, run: db => getDoc(D(db, 'config/admins')) });
// the platform owner's id for the venue admin's People page (24 Nov 2026, docs/venues.md), from the server once the grant
// is in; there is no record in this one-owner fixture, so the admin gets "not there". The Google app's own read of it
// (platformAsk()) is a Google sign-in, which tests/rules/venues.test.mjs checks at both venues.
row('js/prep.js platformLockLoad(): config/platform get from the server (the admin)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocFromServer(D(db, 'config/platform')) });

// The old stored KBSnap copy is gone (6 Dec 2026): the book links to the newest public file. Nobody reads or writes it.
row('KitchenSnap: the old stored download is closed to everyone', { ok: [], asks: [], run: db => getDocFromServer(doc(db, 'adminDownloads/kitchenSnap')) });
row('KitchenSnap: clients cannot replace the file', { ok: [], asks: [], run: db => setDoc(doc(db, 'adminDownloads/kitchenSnap'), { file: 'example' }) });
row('KitchenSnap: clients cannot list downloads', { ok: [], asks: [], run: db => getDocs(collection(db, 'adminDownloads')) });

// prep list
row('js/prep.js watchItems(): today\'s prep lines listener', { ok: KITCHEN, asks: KITCHEN, run: db => listen(C(db, `days/${TODAY}/items`)) });
row('Prep expiry: a bounded section list of open batches', { ok: KITCHEN, asks: KITCHEN,
  run: db => getDocsFromServer(query(C(db, 'expiryBatches'), where('section', '==', 'Larder'), where('open', '==', true), orderBy(documentId()), limit(101))) });
// the head chef's and sous chefs' look at every section (1 Jan 2027): one equality and the document's own name, no section
row('js/prep-expiry-store.js every(): a bounded list of every section\'s open batches', { ok: KITCHEN, asks: KITCHEN,
  run: db => getDocsFromServer(query(C(db, 'expiryBatches'), where('open', '==', true), orderBy(documentId()), limit(101))) });
row('Prep expiry: a known batch receipt for a guarded save', { ok: KITCHEN, asks: TICKS,
  run: db => getDocFromServer(D(db, 'expiryBatches/' + TODAY + '~fixture~1')) });
// The dedicated expiry suite also distinguishes independent Add/Tick grants, concurrent work and wrong-day pairs.
function expiryFixture(role, by) {
  const sourceId = 'expiry-' + role, id = TODAY + '~' + sourceId + '~' + NOW;
  return { id, path:'expiryBatches/' + id, source:'days/' + TODAY + '/items/' + sourceId,
    data:{ sourceDay:TODAY, sourceId, tickAt:NOW, name:'Pumpkin soup', section:'Pans', category:'Soups', storage:'fridge',
      made:TODAY, useBy:'', bestBefore:'', checkOn:'', recheckOn:'', recheckNext:'', qualityOn:'', outcome:'', open:true,
      v:1, at:NOW, by, lastOp:'tick', planDay:'',planId:'',wasteDay:'',moreBefore:{} } };
}
row('Prep expiry: native Prep tick and dated physical batch', { ok:TICKS, asks:TICKS,
  prep:(r,w) => { const f = expiryFixture(r,w); return put({ [f.path]:null, [f.source]:{text:f.data.name,station:'Pans',done:false,deleted:false,addedById:w,addedAt:NOW-1} }); },
  run:(db,w,r) => { const f = expiryFixture(r,w); return W(r,[['upd',f.source,{done:true,doneAt:NOW,doneById:w,doneBy:NAME[r],expiryId:f.id}],['set',f.path,f.data]]); } });
// the same pair on a Functions line, which ran past Google's 1000 steps until 31 Dec 2026 (prep-tick-budget.test.mjs)
row('js/prep-expiry-store.js tick(): a Functions line and its dated physical batch', { ok:TICKS, asks:TICKS,
  prep:r => put({ [`days/${TODAY}/items/fn-bt${r}-pizza`]: Object.assign(pline('bt' + r), { deleted: false, done: false, addedBy: 'Fay', addedById: 'fay', addedAt: NOW - 3 * DAY, by: 'fay' }) }),
  run:(db,w,r) => { const stamp = Date.now(), body = pline('bt' + r), sourceId = 'fn-bt' + r + '-pizza', id = TODAY + '~' + sourceId + '~' + stamp;
    return W(r,[['upd','days/'+TODAY+'/items/'+sourceId,{done:true,doneBy:NAME[r],doneById:w,doneAt:stamp,preparedBy:NAME[r],preparedById:w,preparedAt:stamp,expiryId:id}],
      ['set','expiryBatches/'+id,{...expiryFixture(r,w).data,sourceId,tickAt:stamp,at:stamp,name:body.text,section:body.station || 'General',category:'',storage:'unknown',made:''}]]); } });
row('Prep expiry: confirm one tub used up', { ok:TICKS, asks:TICKS,
  prep:(r,w) => { const f=expiryFixture(r,w); return put({[f.path]:f.data}); },
  run:(db,w,r) => W(r,[['upd',expiryFixture(r,w).path,{v:2,at:NOW,open:false,outcome:'used',lastOp:'used'}]]) });
row('js/prep-expiry-store.js act(): the usual details in one tap, with what they replaced', { ok:TICKS, asks:TICKS,
  prep:(r,w) => { const f=expiryFixture(r,w); return put({[f.path]:{...f.data,storage:'unknown',made:''}}); },
  run:(db,w,r) => W(r,[['upd',expiryFixture(r,w).path,{v:2,at:NOW,storage:'fridge',made:TODAY,lastOp:'label',labelBefore:{v:1,storage:'unknown',made:'',at:serverTimestamp()}}]]) });
row('js/prep-expiry-store.js undoLabel(): the last label save taken back by the person who saved it', { ok:TICKS, asks:TICKS,
  prep:(r,w) => { const f=expiryFixture(r,w); return put({[f.path]:{...f.data,v:2,at:Date.now(),lastOp:'label',labelBefore:{v:1,storage:'unknown',made:'',at:Timestamp.fromMillis(Date.now())}}}); },
  run:(db,w,r) => W(r,[['upd',expiryFixture(r,w).path,{v:3,at:Date.now(),storage:'unknown',made:'',lastOp:'undoLabel',labelBefore:{}}]]) });
row('Prep expiry: measured disposal and daily Wastage entry', { ok:TICKS.filter(r => ADDS.includes(r)), asks:TICKS.filter(r => ADDS.includes(r)),
  prep:(r,w) => { const f=expiryFixture(r,w); return put({[f.path]:f.data,['waste/'+TODAY+'/lines/'+f.id]:null}); },
  run:(db,w,r) => { const f=expiryFixture(r,w); return W(r,[
    ['upd',f.path,{v:2,at:NOW,open:false,outcome:'discarded',lastOp:'discard',wasteDay:TODAY}],
    ['set','waste/'+TODAY+'/lines/'+f.id,{text:f.data.name,amount:1.5,unit:'kg',reason:'expired',station:'Pans',addedAt:NOW,addedById:w,
      addedBy:NAME[r],action:'',recipe:'',deleted:false,expiryBatch:f.id,expiryVersion:2}]]); } });
row('js/prep.js sumList(): summary/learned get', { ok: KITCHEN, asks: KITCHEN, run: db => getDoc(D(db, 'summary/learned')) });
// Day digests (Plan B 2.1, 5 Nov 2026): read like the past lines, written only by the nightly job
row('js/prep.js digestRead(): digest/_index get (when the job last read the lines)', { ok: KITCHEN, asks: KITCHEN, run: db => getDoc(D(db, 'digest/_index')) });
row('js/prep.js digestRead(): the past days\' digests, one query by day', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(query(C(db, 'digest'), where('day', '>=', PAST), where('day', '<=', TODAY))) });
row('js/prep.js loadLearned(): learned, the 500 most used (summary missing or old)', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(query(C(db, 'learned'), orderBy('uses', 'desc'), limit(500))) });
row('js/prep.js loadSections(): the sections, once a day (a listener until 7 Nov 2026)', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(C(db, 'sections')) });
row('js/prep.js watchActivity(): activity listener (the Google device)', { ok: KITCHEN, asks: GOOGLE, run: db => listen(C(db, 'activity')) });
row('js/prep.js maybeRoll(): the last written day\'s prep lines', { ok: KITCHEN, asks: not('owner', 'vic', 'fay'), run: db => getDocs(C(db, `days/${YDAY}/items`)) });
row('js/prep.js tmrPlanLoad(): tomorrow\'s planned lines, for the night list\'s double-up check (19 Nov 2026)', { ok: KITCHEN, asks: ADDS,
  run: db => getDocs(query(C(db, `days/${TMW}/items`), where('plan', '==', TMW))) });
row('js/prep.js loadPast(): a past day\'s prep lines (14 days, dayCache)', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(C(db, `days/${YDAY}/items`)) });
row('js/prep.js mergeDups(): today\'s lines by id from the server', { ok: KITCHEN, asks: DELS.filter(r => r !== 'owner'), run: db => getDocsFromServer(query(C(db, `days/${TODAY}/items`), where(documentId(), 'in', ['l1', 'l9']))) });
row('js/prep.js loadUsage(): summary/usage get (admin)', { ok: KITCHEN, asks: GOOGLE, run: db => getDoc(D(db, 'summary/usage')) });
row('js/prep.js loadViews(): the views list (admin Insights)', { ok: KITCHEN, asks: GOOGLE, run: db => getDocs(C(db, 'views')) });
row('js/prep.js loadMisses(): the misses list (admin Insights)', { ok: KITCHEN, asks: GOOGLE, run: db => getDocs(C(db, 'misses')) });

// orders
row('js/prep.js watchOrders(): today\'s order lines listener', { ok: KITCHEN, asks: KITCHEN, run: db => listen(C(db, `orders/${TODAY}/lines`)) });
row('Combined function order: read progress for the dated bookings on this order list', { ok: KITCHEN, asks: KITCHEN,
  run: db => listen(query(C(db, 'fnorders'), where(documentId(), 'in', ['fn-a', 'fn-b']))) });
row('Combined function order: a chef saves one booking share in the shared order', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['functions/stock-' + r]: fnRec('stock-' + r), ['fnorders/stock-' + r]: null }),
  run: (db, w, r) => runTransaction(db, async tx => {
    const ref = D(db, 'fnorders/stock-' + r), current = await tx.get(ref);
    tx.set(ref, { by: w, at: Date.now(), rev: current.exists() ? current.data().rev + 1 : 1,
      coverage: { 'i_party%20pies%7Cpieces': { name: 'Party pies', u: 'pieces', read: true, ranged: false, n: 20, lo: 20, sig: '' } } });
  }) });
row('Function banner: a chef publishes the verified stock row on the functions feed', { ok: CHEFS, asks: CHEFS,
  prep: r => {
    const id = 'reminder-' + r, f = fnRec(id, { date: TMW });
    return put({ ['functions/' + id]: f, [`orders/${TODAY}/lines/fn-${id}`]: {
      ...f.effects.order, addedAt: NOW - 100, orderedAt: NOW, ordered: true, by: 'sam' } });
  },
  run: (db, w, r) => {
    const fid = 'reminder-' + r;
    return W(r, [['set', `fnsent/stock_${fid}_${TODAY}`, { fid, day: TODAY, date: TMW, line: 'fn-' + fid,
      stock: { pizza: 2 }, ordered: true, at: NOW }]]);
  } });
row('js/prep.js loadOrdHist(), ordRoll(), loadOrdStats(): a past day\'s order lines', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(C(db, `orders/${PAST}/lines`)) });
row('js/prep.js loadOrdLearned(): summary/ordlearned get', { ok: KITCHEN, asks: KITCHEN, run: db => getDoc(D(db, 'summary/ordlearned')) });
// Names staff see (30 Dec 2026, docs/order-names.md): the head chef's PIN or the admin saves one version at a time
const NAMES = (v, x) => Object.assign({ v, items: [{ name: 'Paper towel', also: ['PT'] }], at: NOW }, x || {});
const namesSave = (db, w, r, d) => runTransaction(db, async tx => { await tx.get(D(db, 'summary/ordnames')); tx.set(D(db, 'summary/ordnames'), Object.assign(d, { by: ownId(r, w) })); });
row('js/prep.js ordNamesApi(): summary/ordnames get, on the page', { ok: KITCHEN, asks: HEAD_CHEFS, run: db => getDocFromServer(D(db, 'summary/ordnames')) });
row('js/prep.js ordNamesApi(): the first names saved', { ok: HEAD_CHEFS, asks: HEAD_CHEFS, prep: () => put({ 'summary/ordnames': null }), run: (db, w, r) => namesSave(db, w, r, NAMES(1)) });
row('js/prep.js ordNamesApi(): the next version of the names', { ok: HEAD_CHEFS, asks: HEAD_CHEFS, prep: () => put({ 'summary/ordnames': NAMES(4, { by: 'kit' }) }), run: (db, w, r) => namesSave(db, w, r, NAMES(5)) });
for (const [what, d] of [['an old version', NAMES(4)], ['another field', NAMES(5, { supplier: 'x' })], ['no list', NAMES(5, { items: 'x' })], ['more than 200', NAMES(5, { items: Array(201).fill({ name: 'x', also: [] }) })]])
  row('summary/ordnames refused on a kitchen PIN: ' + what, { ok: GOOGLE, asks: [], prep: () => put({ 'summary/ordnames': NAMES(4, { by: 'kit' }) }), run: (db, w, r) => namesSave(db, w, r, Object.assign({}, d)) });
row('the names clause opens no other summary', { ok: GOOGLE, asks: [], run: (db, w, r) => setDoc(D(db, 'summary/ordlearned'), Object.assign(NAMES(1), { by: ownId(r, w) })) });
row('js/prep.js loadOrdLearned(): ordlearned, the 300 most used (summary missing or old)', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(query(C(db, 'ordlearned'), orderBy('uses', 'desc'), limit(300))) });
row('js/prep.js book().requests(): today\'s order lines not ordered yet (Supplier order)', { ok: KITCHEN, asks: CHEFS, run: db => getDocs(query(C(db, `orders/${TODAY}/lines`), where('ordered', '==', false))) });

// wastage
row('js/prep.js watchWaste(): today\'s wastage lines listener', { ok: KITCHEN, asks: KITCHEN, run: db => listen(C(db, `waste/${TODAY}/lines`)) });
row('js/booked.js load(): summary/bookings get', { ok: KITCHEN, asks: KITCHEN, run: db => getDoc(D(db, 'summary/bookings')) });
row('js/prep.js loadWSum(): summary/waste get', { ok: KITCHEN, asks: KITCHEN, run: db => getDoc(D(db, 'summary/waste')) });
row('js/prep.js loadPageReview() and loadWNote(): today\'s waste review and the last days\' (waste/<day>)', { ok: KITCHEN, asks: KITCHEN, run: db => Promise.all([getDoc(D(db, `waste/${TODAY}`)), getDoc(D(db, `waste/${YDAY}`))]) });
row('js/prep.js pastRead() (admin Reports): a past day\'s wastage lines', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, `waste/${PAST}/lines`)) });

// transfers
row('js/prep.js watchXOpen(): open loans listener (transferOpen, open == true)', { ok: KITCHEN, asks: KITCHEN, run: db => listen(query(C(db, 'transferOpen'), where('open', '==', true))) });
row('js/prep.js alreadySo(): a refused transfer\'s own open loan (transferOpen, open == true and lineId)', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(query(C(db, 'transferOpen'), where('open', '==', true), where('lineId', '==', 't1'))) });
row('js/prep.js alreadySo(): refused returns, one or a whole card (transferOpen, open == true and lineId in)', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(query(C(db, 'transferOpen'), where('open', '==', true), where('lineId', 'in', ['t1', 't2', 't3', 't4']))) });
row('js/prep.js dashHTML() loans(): the admin Dashboard\'s open loans, one query (transferOpen, open == true)', { ok: KITCHEN, asks: GOOGLE, run: db => getDocs(query(C(db, 'transferOpen'), where('open', '==', true))) });
row('Admin Prep reads the latest food acceptance chart matches', { ok: GOOGLE, asks: GOOGLE, run: db => getDocFromServer(D(db, 'analysis/prep-chart')) });
row('js/prep.js dashHTML() get(): the admin Dashboard\'s nightly numbers, run health and overnight checks (analysis/dashboard, analysis/health, analysis/jobs)', { ok: GOOGLE, asks: GOOGLE, run: db => Promise.all([getDocFromServer(D(db, 'analysis/dashboard')), getDocFromServer(D(db, 'analysis/health')), getDocFromServer(D(db, 'analysis/jobs'))]) });
row('js/prep.js jobsRead() from backupCheck(): Settings\' Backup row reads the overnight check alone, once a visit (analysis/jobs, 14 Dec 2026)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocFromServer(D(db, 'analysis/jobs')) });
row('js/prep.js dashHTML() watch(): the admin Dashboard\'s watch list get (dashwatch/main)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocFromServer(D(db, 'dashwatch/main')) });
row('js/prep.js dashHTML() saveWatch(): the admin Dashboard\'s watch list set (dashwatch/main)', { ok: GOOGLE, asks: GOOGLE, run: (db, w, r) => W(r, [['set', 'dashwatch/main', { list: ['sec:Larder', 'person:ann'], v: 2, at: Date.now() }]]) });
row('js/prep.js dashHTML() saveWatch(): a watch list longer than 12 is refused (never sent: the Dashboard caps at 12)', { ok: [], asks: [], run: (db, w, r) => W(r, [['set', 'dashwatch/main', { list: Array.from({ length: 13 }, (x, i) => 'sec:S' + i), v: 3, at: Date.now() }]]) });
row('js/prep.js dashHTML() saveWatch(): a watch list record under another id is refused (never sent)', { ok: [], asks: [], run: (db, w, r) => W(r, [['set', 'dashwatch/other', { list: [], v: 1, at: Date.now() }]]) });
// Chef looked (2 Dec 2026, docs/close-look-options/brief.md): admin only, like Records
row('js/prep.js clkLoad(): the looks at one night\'s close (closeLooks by day)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocsFromServer(query(C(db, 'closeLooks'), where('day', '==', YDAY))) });
row('js/prep.js clkSave(): All good for a station (closeLooks/<day>_<station>)', { ok: GOOGLE, asks: GOOGLE, run: (db, w, r) => W(r, [['set', 'closeLooks/' + YDAY + '_grill', { day: YDAY, g: 'grill', st: 'good', job: '', note: '', who: 'Kit', at: Date.now() }]]) });
row('js/prep.js clkSave(): To fix, with the kitchen mail and the chef to-do in one save', { ok: GOOGLE, asks: GOOGLE,
  run: (db, w, r) => { const t = Date.now(); return W(r, [['set', 'closeLooks/' + YDAY + '_hot', { day: YDAY, g: 'hot', st: 'fix', job: 'Turn off and clean fryers', note: 'Sides still greasy', who: 'Kit', at: t }],
    ['set', 'mail/' + MINE(r) + '-clk', { from: w, cat: 'safety', pri: 'today', text: 'To fix, Hot larder close, Fri 27 Nov: Turn off and clean fryers. Sides still greasy.', at: t, done: false, seen: false }], ['set', 'mailstat/' + MINE(r) + '-clk', { seen: false, done: false }],
    ['set', 'todos/' + MINE(r) + '-clk', { text: 'Fix: Turn off and clean fryers (Hot larder, Fri 27 Nov close). Sides still greasy', st: 'open', due: '', for: '', from: w, at: t, doneAt: 0, doneBy: '', upd: t }]]); } });
row('js/prep.js clkSave(): a look under another station or id is refused (never sent)', { ok: [], asks: [], run: (db, w, r) => W(r, [['set', 'closeLooks/' + YDAY + '_grill', { day: YDAY, g: 'hot', st: 'good', job: '', note: '', who: 'Kit', at: Date.now() }]]) });
row('js/prep.js clkSave(): a look with another field is refused (never sent)', { ok: [], asks: [], run: (db, w, r) => W(r, [['set', 'closeLooks/' + YDAY + '_pans', { day: YDAY, g: 'pans', st: 'good', job: '', note: '', who: 'Kit', at: Date.now(), cook: 'Ann' }]]) });
row('js/prep.js watchXfer(): today\'s transfer lines listener', { ok: KITCHEN, asks: KITCHEN, run: db => listen(C(db, `transfers/${TODAY}/lines`)) });
row('js/functions.js the events card: summary/events get, once a day', { ok: ALL, asks: ALL, run: db => getDoc(D(db, 'summary/events')) });
row('js/prep.js loadXSum(): summary/transfers get', { ok: KITCHEN, asks: KITCHEN, run: db => getDoc(D(db, 'summary/transfers')) });
row('js/prep.js xferStatsHTML() (admin Reports): a past day\'s transfer lines', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, `transfers/${PAST}/lines`)) });

// shift pings
row('js/prep.js loadNotes(): Everyone pings (notes, until >= today)', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(query(C(db, 'notes'), where('until', '>=', TODAY))) });
row('js/prep.js loadNotes(): my own personal pings (directnotes, until >= today, to == me)', { ok: KITCHEN, asks: CREW,
  run: (db, w) => getDocsFromServer(query(C(db, 'directnotes'), where('until', '>=', TODAY), where('to', '==', w))) });
row('js/prep.js loadNotes(): every personal ping, for those who manage pings', { ok: CHEFS, asks: CHEFS, run: db => getDocsFromServer(query(C(db, 'directnotes'), where('until', '>=', TODAY))) });
// a kitchen screen the head chef turns on (locked-screen pings, head chef 1 Dec 2026, docs/locked-pings.md): this device's
// own record, which lets it read pings for everyone while nobody is signed in on it; the list and Turn off in Settings.
// Not screens/: the removed Screens row's old records live there (below), and the rules still refuse that name to all
// Lunch and dinner covers (js/cover-chef.js through coversHTML(), 13 Dec 2026): the head chef and the admin read
// KBSnap's numbers, the night's summary and the fixes, and save fixes with v one up; nobody else, the sous chef included.
for (const d of ['days', 'team', 'fixes']) row('js/prep.js coversHTML() get(): the covers card reads kbsnap/' + d, { ok: HEAD_CHEFS, asks: HEAD_CHEFS,
  prep: () => put({ ['kbsnap/' + d]: { v: 1, at: NOW } }), run: db => getDocFromServer(D(db, 'kbsnap/' + d)) });
row('js/prep.js coversHTML() saveFixes(): the head chef changes a day, releases a record or turns the lines on (kbsnap/fixes)', { ok: HEAD_CHEFS, asks: HEAD_CHEFS,
  prep: () => put({ 'kbsnap/fixes': { v: 2, teamOn: false, days: {}, release: {}, at: NOW, by: 'kit' } }),
  run: (db, w, r) => W(r, [['set', 'kbsnap/fixes', { teamOn: true, days: { '2026-12-12': { l: { i: 140, k: 10, f: null, at: '15:45' }, d: null } }, release: { '2026-12-11': NOW }, at: NOW, v: 3 }]]) });
// Each cook's line from the covers (js/prep.js cheerRead(), 14 Dec 2026): the person reads only their own cheer/<id>
// on their own session; functions only and the tablet's view-only name read nothing; the admin reads any.
row('js/prep.js cheerRead(): a cook reads their own line (cheer/<me>)', { ok: not('fay'), asks: not('fay'),
  prep: (r, w) => put({ ['cheer/' + w]: { v: 1, day: '2026-12-14', at: NOW, lines: [] } }), run: (db, w) => getDocFromServer(D(db, 'cheer/' + w)) });
row('js/prep.js cheerRead(): never another person\'s line (cheer/ann)', { ok: GOOGLE, asks: [],
  prep: () => put({ 'cheer/ann': { v: 1, day: '2026-12-14', at: NOW, lines: [] } }), run: (db, w) => w === 'ann' ? Promise.reject({ code: 'permission-denied' }) : getDocFromServer(D(db, 'cheer/ann')) });
row('js/prep.js screenSet(): the head chef turns this screen on (pingscreens/<this device>)', { ok: HEAD_CHEFS, asks: HEAD_CHEFS,
  prep: role => put({ ['pingscreens/' + UID[role]]: null }), run: (db, w, r) => W(r, [['set', 'pingscreens/' + UID[r], { at: Date.now(), name: 'Pass tablet', v: 1 }]]) });
row('js/prep.js screensLoad(): the head chef lists the kitchen screens', { ok: HEAD_CHEFS, asks: HEAD_CHEFS, run: db => getDocs(C(db, 'pingscreens')) });
row('js/prep.js screenOff(): the head chef turns a kitchen screen off', { ok: HEAD_CHEFS, asks: HEAD_CHEFS,
  prep: () => put({ 'pingscreens/u-pass': { by: 'kit', at: 1, name: 'Pass tablet', v: 1 } }), run: (db, w, r) => W(r, [['del', 'pingscreens/u-pass']]) });
row('js/prep.js loadSeen(): who tapped Got it on an Everyone ping (notes/<id>/seen)', { ok: KITCHEN, asks: CHEFS, run: db => getDocs(query(C(db, 'notes/n1/seen'), where('day', '==', TODAY))) });
row('js/prep.js loadSeen(): who tapped Got it on a personal ping (directnotes/<id>/seen)', { ok: CHEFS, asks: CHEFS, run: db => getDocs(query(C(db, 'directnotes/d1/seen'), where('day', '==', TODAY))) });
row('js/functions.js seenLoad(): who said Got it to a function, on its page (fnseen, fid == id)', { ok: CHEFS, asks: CHEFS, run: db => getDocs(query(C(db, 'fnseen'), where('fid', '==', 'f1'))) });
// loadPastNotes(): the finished pings, for those who manage pings (noteQuery(): from the server, 30 at a time)
const pastPings = (db, col) => getDocsFromServer(query(C(db, col), where('until', '<', TODAY), orderBy('until', 'desc'), limit(30)));
row('js/prep.js loadPastNotes(): finished Everyone pings (notes, until < today, newest first)', { ok: KITCHEN, asks: CHEFS, run: db => pastPings(db, 'notes') });
row('js/prep.js loadPastNotes(): finished personal pings (directnotes, until < today, newest first)', { ok: CHEFS, asks: CHEFS, run: db => pastPings(db, 'directnotes') });

// meeting minutes
row('js/prep.js loadMinutes(): published minutes by pubAt (not the Google device)', { ok: KITCHEN, asks: KPINS.filter(r => r !== 'ownkit'),
  run: db => getDocs(query(C(db, 'minutes'), where('pubAt', '>=', NOW - 90 * DAY))) });
row('js/prep.js loadMinutes(): every minutes by meeting date, drafts too (the Google device)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(query(C(db, 'minutes'), where('date', '>=', kday(NOW - 90 * DAY)))) });
row('js/prep.js loadMine(): my own sign-off (minutes/<id>/signs/<v>_<me>)', { ok: KITCHEN, asks: KPINS, run: (db, w) => getDoc(D(db, 'minutes/m1/signs/1_' + w)) });
row('js/prep.js loadSigns(): the register (minutes/<id>/signs)', { ok: CHEFS, asks: CHEFS, run: db => getDocs(C(db, 'minutes/m1/signs')) });

// guides, recipes, drinks, sections, mail, to-do, cut-offs
row('js/prep.js loadGuides(): the guides list', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(C(db, 'guides')) });
row('js/prep.js gPagesFor(): a guide\'s pages (guides/<id>/pages)', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(C(db, 'guides/g1/pages')) });
row('js/prep.js gvLinksLoad(): the video links for everyone (tutorials/staff)', { ok: KITCHEN, asks: KITCHEN, run: db => getDoc(D(db, 'tutorials/staff')) });
row('js/prep.js gvLinksLoad(): the chefs\' video links (tutorials/chefs)', { ok: CHEFS, asks: CHEFS, run: db => getDoc(D(db, 'tutorials/chefs')) });
row('js/prep.js vfLoad() (admin Guides): both video link records, from the server', { ok: CHEFS, asks: GOOGLE,
  run: db => Promise.all([getDocFromServer(D(db, 'tutorials/staff')), getDocFromServer(D(db, 'tutorials/chefs'))]) });
row('js/prep.js rxSync(): book/index, a changed recipe and drawing (with the kitchen PIN)', { ok: ALL, asks: ALL,
  run: db => Promise.all([getDoc(D(db, 'book/index')), getDoc(D(db, 'recipes/burger')), getDoc(D(db, 'drawings/burger-plate'))]) });
row('js/prep.js dkCheck(): my usual drink (drinks/<me>)', { ok: KITCHEN, asks: KPINS, run: (db, w, r) => getDoc(D(db, 'drinks/' + ownId(r, w))) });
row('js/prep.js dkLoad(): the drinks run (the drinks list)', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(C(db, 'drinks')) });
row('js/prep.js dkLoad(): who was in today (the activity list)', { ok: KITCHEN, asks: KITCHEN, run: db => getDocs(C(db, 'activity')) });
row('js/prep.js ksCheck(): my section today (shifts/<today>_<me>)', { ok: KITCHEN, asks: ['ann', 'lou', 'tab'], run: (db, w, r) => getDoc(D(db, `shifts/${TODAY}_${ownId(r, w)}`)) });
row('js/prep.js loadShifts() (admin People, Manage staff): 14 days of sections', { ok: KITCHEN, asks: CHEFS, run: db => getDocs(query(C(db, 'shifts'), where('day', '>=', kday(NOW - 13 * DAY)))) });
row('js/prep.js teamLoad(): today\'s team (team/<today>), for the chip, Your day and the prep list line', { ok: KITCHEN, asks: KITCHEN, run: db => getDoc(D(db, `team/${TODAY}`)) });
row('js/prep.js tmPlanLoad(): one bounded Monday to Sunday team query for the chef planner', { ok: KITCHEN, asks: CHEFS,
  prep: () => put({ [`team/${TODAY}`]: { day: TODAY, on: [{ id: 'ann', sh: 'lunch', sec: 'larder' }], br: [], v: 1, at: NOW, upd: NOW, by: 'sam' } }),
  run: db => getDocsFromServer(query(C(db, 'team'), where('day', '>=', TEAM_WEEK_START), where('day', '<=', TEAM_WEEK_END), limit(8))) });
row('js/prep.js teamLast(): the same day last week, for Use it on the chef\'s page', { ok: KITCHEN, asks: CHEFS, run: db => getDoc(D(db, `team/${kday(NOW - 7 * DAY)}`)) });
row('js/prep.js tsumLoad() and the admin Training: the nightly training numbers (teamsum/main)', { ok: CHEFS, asks: CHEFS, run: db => getDoc(D(db, 'teamsum/main')) });
row('js/prep.js mlStatLoad(): what happened to a mail I sent (mailstat/<id>)', { ok: KITCHEN, asks: MAIL, run: db => getDoc(D(db, 'mailstat/x1')) });
row('js/prep.js loadMail(): open mail (mail, done == false; sous chef mail off)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(query(C(db, 'mail'), where('done', '==', false))) });
row('js/prep.js loadMailDone(): mail ticked in the last 30 days', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(query(C(db, 'mail'), where('doneAt', '>=', NOW - 30 * DAY))) });
row('js/prep.js todoLoad() and the Done list: todos, st == open and doneAt in 30 days', { ok: CHEFS, asks: CHEFS,
  run: db => Promise.all([getDocs(query(C(db, 'todos'), where('st', '==', 'open'))), getDocs(query(C(db, 'todos'), where('doneAt', '>=', NOW - 30 * DAY)))]) });
row('js/prep.js cutWatch(): supplier order ticks listener (cutdone, day in the next 8 days from today, 17 Nov 2026)', { ok: CHEFS, asks: CHEFS, run: db => listen(query(C(db, 'cutdone'), where('day', 'in', [0, 1, 2, 3, 4, 5, 6, 7].map(n => kday(NOW + n * DAY))))) });
row('js/supplier-store.js: the catalogue and a supplier (suppliers)', { ok: CHEFS, asks: CHEFS, run: db => Promise.all([getDocs(C(db, 'suppliers')), getDoc(D(db, 'suppliers/s1'))]) });
row('js/prep.js psRead(): first active section page, server read with overflow sentinel', { ok: KITCHEN, asks: KITCHEN,
  run: db => getDocsFromServer(query(C(db, 'prepStandards'), where('sectionId', '==', 'larder'), where('archived', '==', false), orderBy(documentId()), limit(101))) });
row('js/prep.js psRead(): next active section page using the last displayed document id', { ok: KITCHEN, asks: KITCHEN,
  run: db => getDocsFromServer(query(C(db, 'prepStandards'), where('sectionId', '==', 'larder'), where('archived', '==', false), orderBy(documentId()), startAfter('onions'), limit(101))) });
row('js/prep.js psRead(): first management page includes archived standards', { ok: KITCHEN, asks: CHEFS,
  run: db => getDocsFromServer(query(C(db, 'prepStandards'), where('sectionId', '==', 'larder'), orderBy(documentId()), limit(101))) });
row('js/prep.js psRead(): next management page using the last displayed document id', { ok: KITCHEN, asks: CHEFS,
  run: db => getDocsFromServer(query(C(db, 'prepStandards'), where('sectionId', '==', 'larder'), orderBy(documentId()), startAfter('onions'), limit(101))) });
row('js/prep.js psSave(): current item revision before saving', { ok: KITCHEN, asks: ['owner', 'ownkit', 'kit'],
  run: db => getDocFromServer(D(db, 'prepStandards/onions')) });
row('js/prep.js psSave(): create a head-owned minimum through W()', { ok: ['owner', 'ownkit', 'kit'], asks: ['owner', 'ownkit', 'kit'],
  run: (db, w, r) => W(r, [['set', 'prepStandards/new-' + r, prepStandard({ by: w })]]) });
row('js/prep.js psSave(): update an item with the next revision through W()', { ok: ['owner', 'ownkit', 'kit'], asks: ['owner', 'ownkit', 'kit'],
  prep: () => put({ 'prepStandards/edit': prepStandard() }),
  run: (db, w, r) => W(r, [['set', 'prepStandards/edit', prepStandard({ v: 2, minimum: 0, archived: true, by: w })]]) });
row('js/supplier-store.js: a supplier\'s own orders, including before lineage attachment (the last 21)', { ok: CHEFS, asks: CHEFS, run: db => getDocs(query(C(db, 'suppliers/s2/orders'), orderBy('at', 'desc'), limit(21))) });
row('js/supplier-store.js: inherited split history before its fixed cutoff (parent orders, bounded 21)', { ok: CHEFS, asks: CHEFS,
  run: db => getDocs(query(C(db, 'suppliers/s1/orders'), where('at', '<=', NOW), orderBy('at', 'desc'), limit(21))) });
row('js/supplier-store.js: a cut-off\'s link (supplierlinks/<day>_<cut-off>)', { ok: CHEFS, asks: CHEFS, run: db => getDoc(D(db, `supplierlinks/${TODAY}_northside`)) });
// The panel reads the signed-in person's preference. Its first save and each edit use W() and the displayed revision.
const reminderPath = who => 'salesreminders/' + who;
const reminder = (who, v) => ({ by: who, v, enabled: true, day: 1, minute: 600 });
function saveReminder(db, who, displayedVersion) {
  const ref = D(db, reminderPath(who));
  return runTransaction(db, async tx => {
    const saved = await tx.get(ref);
    if ((saved.exists() ? saved.data().v : 0) !== displayedVersion) throw new Error('stale reminder');
    tx.set(ref, reminder(who, displayedVersion + 1));
  });
}
row('js/prep.js: read own weekly sales reminder on panel entry', { ok: CHEFS, asks: CHEFS,
  run: (db, w) => getDocFromServer(D(db, reminderPath(w))) });
row('js/prep.js: create own weekly sales reminder', { ok: CHEFS, asks: CHEFS,
  prep: (r, w) => put({ [reminderPath(w)]: null }),
  run: (db, w) => saveReminder(db, w, 0) });
row('js/prep.js: change own weekly sales reminder from its saved revision', { ok: CHEFS, asks: CHEFS,
  prep: (r, w) => put({ [reminderPath(w)]: reminder(w, 1) }),
  run: (db, w) => saveReminder(db, w, 1) });
const SALES_PATH = 'suppliersales/weekly';
const weeklySales = { v: 1, report: { start: kday(NOW - 7 * DAY), end: YDAY, rows: [{ name: 'Synthetic meal', qty: 20 }] }, links: [], at: NOW - MIN, by: 'kit' };
row('js/supplier-store.js loadSales() and exportAll(): one private weekly sales document', { ok: CHEFS, asks: CHEFS,
  prep: () => put({ [SALES_PATH]: weeklySales }), run: db => getDoc(D(db, SALES_PATH)) });
function saveWeeklySales(db, who) {
  const ref = D(db, SALES_PATH);
  return runTransaction(db, async tx => {
    const old = (await tx.get(ref)).data();
    tx.set(ref, { ...weeklySales, v: old ? old.v + 1 : 1, at: NOW, by: who });
  });
}
row('js/supplier-store.js saveSales(): first weekly sales report transaction', { ok: HEAD_CHEFS, asks: HEAD_CHEFS,
  prep: () => put({ [SALES_PATH]: null }), run: saveWeeklySales });
row('js/supplier-store.js saveSales(): next revision of the weekly sales report', { ok: HEAD_CHEFS, asks: HEAD_CHEFS,
  prep: () => put({ [SALES_PATH]: { ...weeklySales, report: { ...weeklySales.report, rows: [{ name: 'Synthetic meal', qty: 19 }] } } }), run: saveWeeklySales });
const SALES_WEEK_PATH = 'supplierSalesWeeks/' + weeklySales.report.start;
row('js/supplier-store.js loadSalesWeeks(): eight latest week starts', { ok: CHEFS, asks: CHEFS,
  run: db => getDocs(query(C(db, 'supplierSalesWeeks'), orderBy('report.start', 'desc'), limit(8))) });
row('js/supplier-store.js checkWeekOverlap(): bounded date range', { ok: CHEFS, asks: HEAD_CHEFS,
  run: db => getDocs(query(C(db, 'supplierSalesWeeks'), where(documentId(), '>=', kday(NOW - 13 * DAY)), where(documentId(), '<=', YDAY), limit(2))) });
row('js/supplier-store.js exportAll(): complete trial history for backup', { ok: GOOGLE, asks: GOOGLE,
  run: db => getDocs(C(db, 'supplierSalesWeeks')) });
row('js/supplier-store.js saveSales(): atomic dated week and current snapshot', { ok: HEAD_CHEFS, asks: HEAD_CHEFS,
  prep: () => put({ [SALES_PATH]: null, [SALES_WEEK_PATH]: null }),
  run: (db, who) => runTransaction(db, async tx => {
    const wk = D(db, SALES_WEEK_PATH), latest = D(db, SALES_PATH);
    await tx.get(latest); await tx.get(wk);
    tx.set(latest, { ...weeklySales, v: 1, at: NOW, by: who });
    tx.set(wk, { v: 1, report: weeklySales.report, days: [], at: NOW, by: who });
  }) });
// the admin Backup (exportAll(), the Google device only): one row per list that has a rule of its own, so a rule
// loosened for one of them shows on its own row. The lists every kitchen phone reads are rows above.
const EXP_ALL = 'js/prep.js exportAll() (admin Backup): ';
row(EXP_ALL + 'the pinset list (who has a PIN)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, 'pinset')) });
// the head chef's People tab (pinsLoad(), 15 Dec 2026): the same list, from the server, so it says who has no PIN yet
row('js/prep.js pinsLoad() (admin People): the pinset list (who has a PIN)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocsFromServer(C(db, 'pinset')) });
row(EXP_ALL + 'every booking contact (the fncontact list)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, 'fncontact')) });
row(EXP_ALL + 'delivery receipts of the last 400 days', { ok: GOOGLE, asks: GOOGLE,
  run: db => getDocs(query(C(db, 'deliveries'), where('day', '>=', kday(NOW - 399 * DAY)), where('day', '<=', TODAY))) });
row(EXP_ALL + 'the mailstat list', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, 'mailstat')) });
row(EXP_ALL + 'every kitchen mail (the mail list, sous chef mail off)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, 'mail')) });
row(EXP_ALL + 'the usage counts (the daily list)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, 'daily')) });
row(EXP_ALL + 'every loan, returned and removed too (the transferOpen list)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, 'transferOpen')) });
row(EXP_ALL + 'every minutes record, drafts too (no filter)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, 'minutes')) });
row(EXP_ALL + 'a minutes record\'s earlier versions (minutes/<id>/hist)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, 'minutes/m1/hist')) });
row(EXP_ALL + 'every personal ping (the directnotes list, no filter)', { ok: CHEFS, asks: GOOGLE, run: db => getDocs(C(db, 'directnotes')) });
row(EXP_ALL + 'every chef job (the todos list, no filter)', { ok: CHEFS, asks: GOOGLE, run: db => getDocs(C(db, 'todos')) });
row(EXP_ALL + 'every day\'s team (the team list, no filter)', { ok: KITCHEN, asks: GOOGLE, run: db => getDocs(C(db, 'team')) });
row(EXP_ALL + 'every supplier order tick (the cutdone list, no filter)', { ok: CHEFS, asks: GOOGLE, run: db => getDocs(C(db, 'cutdone')) });
row(EXP_ALL + 'who said Got it to a function (the fnseen list, no filter)', { ok: CHEFS, asks: GOOGLE, run: db => getDocs(C(db, 'fnseen')) });
// the PIN move copies the PIN fingerprints too (copyCol(); its writes go to the new kitchen PIN, not rows here)
row('js/prep.js movePin() copyCol(): the staffpins list', { ok: GOOGLE, asks: GOOGLE, run: db => getDocs(C(db, 'staffpins')) });

// functions
row('js/functions.js watch(): functions from today (kq >= midnight, by kq, 150) listener', { ok: ALL, asks: ALL, run: db => listen(query(C(db, 'functions'), where('kq', '>=', MIDNIGHT), orderBy('kq'), limit(150))) });
row('js/functions.js watchSent(): rounds ticked sent (fnsent, day >= yesterday) listener', { ok: ALL, asks: ALL, run: db => listen(query(C(db, 'fnsent'), where('day', '>=', YDAY))) });
row('js/functions.js setStatus(): the function from the server (Cancel and Undo)', { ok: ALL, asks: FNCANCEL, run: db => getDocFromServer(D(db, 'functions/f1')) });
row('js/functions.js setStatus() Undo: the version before (functions/<id>/hist/<v>)', { ok: FNCANCEL, asks: FNCANCEL, run: db => getDocFromServer(D(db, 'functions/f1/hist/0')) });
row('js/fnedit.js loadList(): the managers\' list (functions by date, 400)', { ok: ALL, asks: FNMGR, run: db => getDocs(query(C(db, 'functions'), orderBy('date', 'desc'), limit(400))) });
row('js/fnedit.js openId(): the booking contact (fncontact/<id>)', { ok: ['owner', 'ownkit', 'fay'], asks: FNMGR, run: db => getDocFromServer(D(db, 'fncontact/f1')) });
row('js/fnedit.js loadHist(): every earlier version (functions/<id>/hist)', { ok: FNCANCEL, asks: FNMGR, run: db => getDocs(C(db, 'functions/f1/hist')) });

// deliveries
row('js/deliveries.js load(): today\'s receipts listener (deliveries, day == today)', { ok: ALL, asks: ALL, run: db => listen(query(C(db, 'deliveries'), where('day', '==', TODAY))) });
row('js/deliveries.js load(): a past day from the server (admin)', { ok: GOOGLE, asks: GOOGLE, run: db => getDocsFromServer(query(C(db, 'deliveries'), where('day', '==', PAST))) });
row('js/deliveries.js load(): the admin From to To range, up to 92 days (3 Nov 2026)', { ok: GOOGLE, asks: GOOGLE,
  run: db => getDocsFromServer(query(C(db, 'deliveries'), where('day', '>=', kday(NOW - 91 * DAY)), where('day', '<=', TODAY))) });
row('js/deliveries.js save(): the retry check of a new receipt id', { ok: ALL, asks: ALL, run: (db, w, r) => getDocFromServer(D(db, 'deliveries/new-' + r)) });

// Manage Recipes & Drawings
row('js/manage.js loadMine() and js/draw.js loadMine(): templates and own pieces (drawtpl, drawlib)', { ok: ALL, asks: CHEFS, run: db => Promise.all([getDocs(C(db, 'drawtpl')), getDocs(C(db, 'drawlib'))]) });
row('js/manage.js save(), js/draw.js commit(): the recipe and the drawing from the server', { ok: ALL, asks: CHEFS, run: db => Promise.all([getDocFromServer(D(db, 'recipes/burger')), getDocFromServer(D(db, 'drawings/burger-plate'))]) });
row('js/manage.js loadHist(): a recipe\'s earlier versions (recipes/<id>/hist)', { ok: KITCHEN, asks: CHEFS, run: db => getDocs(C(db, 'recipes/burger/hist')) });
row('js/smart.js loadLearned(): the head chef\'s picks (book/matches)', { ok: ALL, asks: CHEFS, run: db => getDoc(D(db, 'book/matches')) });

/* ---------- writes ---------- */
const MINE = r => 'z-' + r;   // each sign-in writes its own record, so one cell never changes the next
row('js/prep.js resume() and bump(): activity/<me> merge (visits, lastSeen)', { ok: KITCHEN, asks: KITCHEN,
  run: (db, w, r) => W(r, [['set', 'activity/' + ownId(r, w), { name: NAME[r], visits: increment(1), lastSeen: Date.now() }, true]]) });
// (functions only never sends them: the prep pages stop at the Functions account card before flushViews())
row('js/prep.js flushViews() and flushMisses(): views/<id> and misses/<q> merges', { ok: KITCHEN, asks: KPINS,
  run: (db, w, r) => W(r, [['set', 'views/burger', { name: 'Burger', n: increment(1), last: Date.now() }, true], ['set', 'misses/tofu', { q: 'tofu', n: increment(1), last: Date.now(), lastBy: NAME[r] }, true]]) });
row('js/prep.js newItem(): a prep line on today\'s list', { ok: ADDS, asks: ADDS,
  run: (db, w, r) => W(r, [['set', `days/${TODAY}/items/${MINE(r)}`, newLine({ text: 'Dice carrot', addedBy: NAME[r], addedById: w, addedAt: Date.now() })]]) });
row('js/prep.js newItem(): a prep line the admin plans for a later day (plan, 18 Nov 2026)', { ok: ['owner', 'ownkit'], asks: ['owner', 'ownkit'],
  run: (db, w, r) => W(r, [['set', `days/${LATER}/items/${MINE(r)}`, newLine({ text: 'Thaw brisket', addedBy: NAME[r], addedById: w, addedAt: Date.now(), plan: LATER })]]) });
row('js/prep.js maybeRoll(): a line rolled onto today (addedById empty)', { ok: ADDS, asks: not('owner', 'vic', 'fay'),
  run: (db, w, r) => W(r, [['set', `days/${TODAY}/items/r-${r}`, newLine({ addedBy: 'Rolled over', addedById: '', addedAt: Date.now(), rolled: 1, root: 'l0', from: 'l0', rolledFrom: YDAY, origBy: 'Ann', origAt: NOW - DAY, urgent: false, ahead: false })]]) });
row('js/prep.js tickNow(): tick a prep line', { ok: TICKS, asks: TICKS,
  prep: r => put({ [`days/${TODAY}/items/${MINE(r)}`]: line() }),
  run: (db, w, r) => { const stamp = Date.now(); return W(r, [['upd', `days/${TODAY}/items/${MINE(r)}`, { done: true, doneBy: NAME[r], doneById: w, doneAt: stamp, preparedBy: NAME[r], preparedById: w, preparedAt: stamp }]]); } });
row('js/prep.js shared tick: reported worker differs from the authenticated recorder', { ok: TICKS, asks: TICKS,
  prep: r => put({ [`days/${TODAY}/items/shared-${r}`]: line() }),
  run: (db, w, r) => { const stamp = Date.now(); return W(r, [['upd', `days/${TODAY}/items/shared-${r}`, { done: true, doneBy: NAME[r], doneById: w, doneAt: stamp, preparedBy: 'Ann', preparedById: 'ann', preparedAt: stamp }]]); } });
// an untick (canUntick()): a chef any time (canBrowse()), or the person who ticked it within 2 minutes. tickNow() then
// takes the tick off that person's tally, a write of its own (activity/<doneById>, ticked - 1)
const UNTICK = { done: false, doneBy: '', doneById: '', doneAt: 0, preparedBy: '', preparedById: '', preparedAt: 0 };
// I'm on it (5 Nov 2026): the first tap stamps who is on a prep line, the second ticks it and clears the stamp
row('js/prep.js stampNow(): I\'m on it, my name on an open prep line', { ok: TICKS, asks: TICKS,
  prep: r => put({ [`days/${TODAY}/items/${MINE(r)}`]: line() }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/${MINE(r)}`, { onBy: NAME[r], onById: w, onAt: Date.now() }]]) });
row('js/prep.js ptSave() Who\'s on it?: the shared device stamps the cook picked', { ok: TICKS, asks: ['tab'],
  prep: r => put({ [`days/${TODAY}/items/${MINE(r)}`]: line() }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/${MINE(r)}`, { onBy: 'Ann', onById: 'ann', onAt: Date.now() }]]) });
row('js/prep.js stampNow(): I\'m on it, on a function\'s platter line', { ok: TICKS, asks: TICKS,
  prep: r => put({ [`days/${TODAY}/items/fn-st${r}-pizza`]: Object.assign(pline('st' + r), { deleted: false, addedBy: 'Fay', addedById: 'fay', addedAt: NOW - 3 * DAY, by: 'fay' }) }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/fn-st${r}-pizza`, { onBy: NAME[r] || 'Kit', onById: w, onAt: Date.now() }]]) });
row('js/prep.js tickNow(): the tick keeps the On it stamp, for the time on it (10 Nov 2026)', { ok: TICKS, asks: TICKS,
  prep: (r, w) => put({ [`days/${TODAY}/items/${MINE(r)}`]: line({ onBy: NAME[r] || 'Kit', onById: w, onAt: NOW - 60000 }) }),
  run: (db, w, r) => { const stamp = Date.now(); return W(r, [['upd', `days/${TODAY}/items/${MINE(r)}`, { done: true, doneBy: NAME[r], doneById: w, doneAt: stamp, preparedBy: NAME[r], preparedById: w, preparedAt: stamp }]]); } });
// before 10 Nov 2026, and older copies of the book still on a phone: the tick clears the stamp
row('js/prep.js tickNow(): the second tap ticks a stamped line and clears the stamp', { ok: TICKS, asks: TICKS,
  prep: (r, w) => put({ [`days/${TODAY}/items/${MINE(r)}`]: line({ onBy: NAME[r] || 'Kit', onById: w, onAt: NOW - 60000 }) }),
  run: (db, w, r) => { const stamp = Date.now(); return W(r, [['upd', `days/${TODAY}/items/${MINE(r)}`, { done: true, doneBy: NAME[r], doneById: w, doneAt: stamp, preparedBy: NAME[r], preparedById: w, preparedAt: stamp, onBy: '', onById: '', onAt: 0 }]]); } });
row('js/prep.js tickNow(): a chef unticks a line Ann ticked 10 minutes ago', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ [`days/${TODAY}/items/u-${r}`]: line({ done: true, doneBy: 'Ann', doneById: 'ann', doneAt: Date.now() - 10 * MIN }) }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/u-${r}`, UNTICK]]) });
// (Ann may write her own tally, as every visit does; nobody else but a chef may write hers)
row('js/prep.js tickNow(): a chef\'s untick takes it off Ann\'s tally (activity/ann, ticked - 1)', { ok: CHEFS.concat('ann'), asks: CHEFS,
  run: (db, w, r) => W(r, [['set', 'activity/ann', { name: 'Ann', ticked: increment(-1) }, true]]) });
row('js/prep.js tickNow(): untick my own tick within 2 minutes, and off my tally', { ok: TICKS, asks: not('owner', 'vic', 'fay'),
  prep: (r, w) => put({ [`days/${TODAY}/items/m-${r}`]: line({ done: true, doneBy: NAME[r], doneById: w, doneAt: Date.now() - 30000 }) }),
  run: async (db, w, r) => { await W(r, [['upd', `days/${TODAY}/items/m-${r}`, UNTICK]]); return W(r, [['set', 'activity/' + ownId(r, w), { name: NAME[r], ticked: increment(-1) }, true]]); } });
row('js/prep.js removeItem(): remove a prep line', { ok: DELS, asks: DELS,
  prep: r => put({ [`days/${TODAY}/items/${MINE(r)}`]: line() }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/${MINE(r)}`, { deleted: true, deletedBy: NAME[r], deletedAt: Date.now() }]]) });
// Function sent, lines off (14 Nov 2026, docs/fn-sent-tidy-options/brief.md): a line added from What the platters need
// carries fnFor (the functions it is for); the rollover copies it; a merge only clears it; Put back writes keep
row('js/prep.js fnNeedAdd(): a line added for a function (fnFor)', { ok: ADDS, asks: ADDS,
  run: (db, w, r) => W(r, [['set', `days/${TODAY}/items/ff-${r}`, newLine({ text: 'Party pies', qty: '50', addedBy: NAME[r], addedById: w, addedAt: Date.now(), fnFor: ['smith'] })]]) });
row('js/prep.js maybeRoll(): a rolled line keeps its function link and keep', { ok: ADDS, asks: not('owner', 'vic', 'fay'),
  run: (db, w, r) => W(r, [['set', `days/${TODAY}/items/rf-${r}`, newLine({ text: 'Party pies', addedBy: 'Rolled over', addedById: '', addedAt: Date.now(), rolled: 1, root: 'l0', from: 'l0', rolledFrom: YDAY, origBy: 'Ann', origAt: NOW - DAY, urgent: false, ahead: false, fnFor: ['smith'], keep: true })]]) });
row('js/prep.js addToTwin() and foldDups(): a merge clears the function link', { ok: ADDS, asks: ADDS,
  prep: r => put({ [`days/${TODAY}/items/fu-${r}`]: line({ text: 'Party pies', fnFor: ['smith'] }) }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/fu-${r}`, { fnFor: [] }]]) });
// No rule limits fnFor (14 Nov 2026): a check on every prep line pushed the largest function cancellation past the rules'
// 1000 steps. The book only writes it with a new line and only clears it later; Put back recovers a line taken off.
row('js/prep.js: a function link added to a line later (never sent by the book; the rules allow it)', { ok: ADDS, asks: [],
  prep: r => put({ [`days/${TODAY}/items/fa-${r}`]: line({ text: 'Party pies' }) }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/fa-${r}`, { fnFor: ['smith'] }]]) });
row('js/prep.js removeItem() Put back: keep a line a sent function took off (not removed on the server yet)', { ok: ADDS, asks: DELS,
  prep: r => put({ [`days/${TODAY}/items/fk-${r}`]: line({ text: 'Party pies', fnFor: ['smith'] }) }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/fk-${r}`, { keep: true }]]) });
row('js/prep.js removeItem() Put back: keep a line the 03:00 job took off', { ok: DELS, asks: DELS,
  prep: r => put({ [`days/${TODAY}/items/fj-${r}`]: line({ text: 'Party pies', fnFor: ['smith'], deleted: true, deletedBy: 'Function sent', deletedAt: NOW - 3600000 }) }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/fj-${r}`, { deleted: false, deletedBy: '', deletedAt: 0, keep: true }]]) });
row('js/prep.js removeOrderLine() Put back: keep a function\'s stock line', { ok: ADDS, asks: CHEFS,
  prep: r => put({ [`orders/${TODAY}/lines/r-fn-smith-${r}`]: { text: 'Function stock: Smith 60th, Sat 14 Nov: 5 Pizza', qty: '5 platters', recipes: [], addedBy: 'Rolled over', addedById: '', addedAt: NOW - 3600000, ordered: false, deleted: false, rolled: 1, root: 'fn-smith', by: 'ann' } }),
  run: (db, w, r) => W(r, [['upd', `orders/${TODAY}/lines/r-fn-smith-${r}`, { keep: true }]]) });
row('js/prep.js noteSection(): sections/<name> merge (uses + 1)', { ok: KITCHEN, asks: ADDS,
  run: (db, w, r) => W(r, [['set', 'sections/' + MINE(r), { name: 'Grill ' + r, uses: increment(1), lastUsed: Date.now(), lastBy: NAME[r] }, true]]) });
row('js/prep.js dailyFlush(): daily/<day>_<tag> (usage counts)', { ok: KITCHEN, asks: KPINS,
  run: (db, w, r) => W(r, [['set', `daily/${YDAY}_${r}`, { day: YDAY, tag: r, sg: {}, pf: {}, at: Date.now() }]]) });
row('js/prep.js addOrder(): an order line', { ok: ADDS, asks: ADDS,
  run: (db, w, r) => W(r, [['set', `orders/${TODAY}/lines/${MINE(r)}`, { text: 'Lemons', qty: '2 kg', qn: 2, qu: 'kg', recipes: [], addedBy: NAME[r], addedById: w, addedAt: Date.now(), ordered: false, deleted: false }]]) });
row('js/prep.js addOrder(): a close-origin request carries its station', { ok: ADDS, asks: ADDS,
  run: (db, w, r) => W(r, [['set', `orders/${TODAY}/lines/station-${r}`, { text: 'Lemons', station: 'Grill', qty: '2 kg', qn: 2, qu: 'kg', recipes: [], addedBy: NAME[r], addedById: w, addedAt: Date.now(), ordered: false, deleted: false }]]) });
row('js/prep.js addOrder(): an order line marked Out (need, 5 Nov 2026)', { ok: ADDS, asks: ADDS,
  run: (db, w, r) => W(r, [['set', `orders/${TODAY}/lines/n-${r}`, { text: 'Lemons', qty: '2 kg', qn: 2, qu: 'kg', recipes: [], addedBy: NAME[r], addedById: w, addedAt: Date.now(), ordered: false, deleted: false, need: 'out' }]]) });
row('js/prep.js orderedOp(): tick an order line ordered', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ [`orders/${TODAY}/lines/${MINE(r)}`]: { text: 'Cream', qty: '4 L', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: NOW - 3600000, ordered: false, deleted: false, by: 'ann' } }),
  run: (db, w, r) => W(r, [['upd', `orders/${TODAY}/lines/${MINE(r)}`, { ordered: true, orderedBy: NAME[r], orderedAt: Date.now() }]]) });
// (canBrowse() and can('del'): the chefs only, so a lead never sends it)
row('js/prep.js removeOrderLine(): remove an order line', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ [`orders/${TODAY}/lines/${MINE(r)}`]: { text: 'Cream', qty: '4 L', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: NOW - 3600000, ordered: false, deleted: false, by: 'ann' } }),
  run: (db, w, r) => W(r, [['upd', `orders/${TODAY}/lines/${MINE(r)}`, { deleted: true, deletedBy: NAME[r], deletedAt: Date.now() }]]) });
row('js/prep.js addWaste(): a wastage line', { ok: ADDS, asks: ADDS,
  run: (db, w, r) => W(r, [['set', `waste/${TODAY}/lines/${MINE(r)}`, { text: 'Rice', amount: 1.5, unit: 'kg', reason: 'expired', action: '', station: 'Larder', recipe: '', addedBy: NAME[r], addedById: w, addedAt: Date.now(), deleted: false }]]) });
row('js/prep.js removeWaste(): remove someone\'s wastage line (the Google device)', { ok: GOOGLE, asks: GOOGLE,
  prep: r => put({ [`waste/${TODAY}/lines/${MINE(r)}`]: seed[`waste/${TODAY}/lines/w1`] }),
  run: (db, w, r) => W(r, [['upd', `waste/${TODAY}/lines/${MINE(r)}`, { deleted: true, deletedBy: NAME[r] || 'Head chef', deletedAt: Date.now() }]]) });
row('js/prep.js addWaste() Undo: take back my own line straight after (2 minutes)', { ok: CHEFS, asks: CHEFS,
  prep: (r, w) => put({ [`waste/${TODAY}/lines/u-${r}`]: Object.assign({}, seed[`waste/${TODAY}/lines/w1`], { addedById: w, addedAt: Date.now(), by: w }) }),
  run: (db, w, r) => W(r, [['upd', `waste/${TODAY}/lines/u-${r}`, { deleted: true, deletedBy: NAME[r] || 'Head chef', deletedAt: Date.now() }]]) });
// the line's ⋯, Change amount (4 Nov 2026): the person who logged it, or a chef on anyone's, today, the amount before kept
const AMT = (r, u) => ({ amount: 1.5, unit: u, was: { amount: 2, unit: u }, chgBy: NAME[r] || 'Head chef', chgAt: Date.now() });
row('js/prep.js wxFixSave(): change the amount on my own wastage line', { ok: ADDS, asks: ADDS,
  prep: (r, w) => put({ [`waste/${TODAY}/lines/${MINE(r)}`]: Object.assign({}, seed[`waste/${TODAY}/lines/w1`], { addedBy: NAME[r], addedById: w, by: w }) }),
  run: (db, w, r) => W(r, [['upd', `waste/${TODAY}/lines/${MINE(r)}`, AMT(r, 'kg')]]) });
row('js/prep.js wxFixSave(): a chef changes the amount on someone else\'s wastage line', { ok: CHEFS, asks: CHEFS,
  prep: (r, w) => put({ [`waste/${TODAY}/lines/${MINE(r)}`]: Object.assign({}, seed[`waste/${TODAY}/lines/w1`], w === 'ann' ? { addedBy: 'Bo', addedById: 'bo', by: 'bo' } : {}) }),
  run: (db, w, r) => W(r, [['upd', `waste/${TODAY}/lines/${MINE(r)}`, AMT(r, 'kg')]]) });
row('js/prep.js saveReview(): read and merge today\'s review in one Full SDK transaction (waste/<today>)', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => runTransaction(db, async tx => {
    const ref = D(db, `waste/${TODAY}`);
    await tx.get(ref);
    tx.set(ref, { avoidable: 'Over-prepped rice', change: 'Half a batch on Mondays', reviewBy: NAME[r], reviewAt: Date.now(), by: w }, { merge: true });
  }) });
row('js/prep.js addXfer() through xWrite(): a transfer line with its open copy', { ok: ADDS, asks: ADDS,
  run: (db, w, r) => { const rec = { dir: 'out', venue: 'Riviera', person: 'Jo', text: 'Butter', amount: 2, unit: 'kg', note: '', addedBy: NAME[r], addedById: w, addedAt: Date.now(), deleted: false };
    return W(r, [['set', `transfers/${TODAY}/lines/${MINE(r)}`, rec], ['set', `transferOpen/${TODAY}_${MINE(r)}`, { date: TODAY, lineId: MINE(r), record: Object.assign({}, rec, { by: BY[r] }), open: true }]]); } });
row('js/prep.js returnXfer() through xWrite(): an old loan marked returned', { ok: TICKS, asks: TICKS,
  prep: r => put({ [`transfers/${PAST}/lines/${MINE(r)}`]: xrec({ addedAt: NOW - 5 * DAY }), [`transferOpen/${PAST}_${MINE(r)}`]: { date: PAST, lineId: MINE(r), record: xrec({ addedAt: NOW - 5 * DAY }), open: true, by: 'ann' } }),
  run: (db, w, r) => { const ch = { returned: true, returnedBy: NAME[r] || 'Head chef', returnedById: w, returnedAt: Date.now() };
    return W(r, [['upd', `transfers/${PAST}/lines/${MINE(r)}`, ch], ['set', `transferOpen/${PAST}_${MINE(r)}`, { date: PAST, lineId: MINE(r), record: Object.assign(xrec({ addedAt: NOW - 5 * DAY }), ch, { by: BY[r] }), open: false }],
      ['set', 'config/main', { pastEdit: { x: Date.now() } }, true]]); } });
row('js/prep.js returnXferAll(): Mark all returned, two items of one old loan card in one write', { ok: TICKS, asks: TICKS,
  prep: r => put({ [`transfers/${PAST}/lines/${MINE(r)}`]: xrec({ addedAt: NOW - 5 * DAY }), [`transferOpen/${PAST}_${MINE(r)}`]: { date: PAST, lineId: MINE(r), record: xrec({ addedAt: NOW - 5 * DAY }), open: true, by: 'ann' },
    [`transfers/${PAST}/lines/${MINE(r)}b`]: xrec({ text: 'Butter', addedAt: NOW - 5 * DAY + 20000 }), [`transferOpen/${PAST}_${MINE(r)}b`]: { date: PAST, lineId: MINE(r) + 'b', record: xrec({ text: 'Butter', addedAt: NOW - 5 * DAY + 20000 }), open: true, by: 'ann' } }),
  run: (db, w, r) => { const ch = { returned: true, returnedBy: NAME[r] || 'Head chef', returnedById: w, returnedAt: Date.now() };
    return W(r, [['upd', `transfers/${PAST}/lines/${MINE(r)}`, ch], ['set', `transferOpen/${PAST}_${MINE(r)}`, { date: PAST, lineId: MINE(r), record: Object.assign(xrec({ addedAt: NOW - 5 * DAY }), ch, { by: BY[r] }), open: false }],
      ['upd', `transfers/${PAST}/lines/${MINE(r)}b`, ch], ['set', `transferOpen/${PAST}_${MINE(r)}b`, { date: PAST, lineId: MINE(r) + 'b', record: Object.assign(xrec({ text: 'Butter', addedAt: NOW - 5 * DAY + 20000 }), ch, { by: BY[r] }), open: false }],
      ['set', 'config/main', { pastEdit: { x: Date.now() } }, true]]); } });
row('js/prep.js removeXfer() through xWrite(): remove someone\'s transfer (the Google device)', { ok: GOOGLE, asks: GOOGLE,
  prep: r => put({ [`transfers/${TODAY}/lines/${MINE(r)}`]: xrec(), [`transferOpen/${TODAY}_${MINE(r)}`]: { date: TODAY, lineId: MINE(r), record: xrec(), open: true, by: 'ann' } }),
  run: (db, w, r) => { const ch = { deleted: true, deletedBy: NAME[r] || 'Head chef', deletedAt: Date.now() };
    return W(r, [['upd', `transfers/${TODAY}/lines/${MINE(r)}`, ch], ['set', `transferOpen/${TODAY}_${MINE(r)}`, { date: TODAY, lineId: MINE(r), record: Object.assign(xrec(), ch, { by: BY[r] }), open: false }]]); } });
// addXfer()'s Undo is offered to the chefs only (canBrowse()): their own line, straight after
row('js/prep.js addXfer() Undo through xWrite(): take back my own transfer within 2 minutes', { ok: CHEFS, asks: CHEFS,
  prep: (r, w) => { const rec = xrec({ addedBy: NAME[r], addedById: w, addedAt: Date.now() - 20000, by: w });
    return put({ [`transfers/${TODAY}/lines/u-${r}`]: rec, [`transferOpen/${TODAY}_u-${r}`]: { date: TODAY, lineId: 'u-' + r, record: rec, open: true, by: w } }); },
  run: async (db, w, r) => { const cur = await serverRec(`transfers/${TODAY}/lines/u-${r}`), ch = { deleted: true, deletedBy: NAME[r] || 'Head chef', deletedAt: Date.now() };
    return W(r, [['upd', `transfers/${TODAY}/lines/u-${r}`, ch], ['set', `transferOpen/${TODAY}_u-${r}`, { date: TODAY, lineId: 'u-' + r, record: Object.assign({}, cur, ch, { by: BY[r] }), open: false }]]); } });
// the line's ⋯ on Transfers, Change amount (4 Nov 2026): an open loan today, its open copy in the same write (xWrite())
const xAmt = (r, rec) => { const ch = AMT(r, 'L');
  return W(r, [['upd', `transfers/${TODAY}/lines/${MINE(r)}`, ch], ['set', `transferOpen/${TODAY}_${MINE(r)}`, { date: TODAY, lineId: MINE(r), record: Object.assign({}, rec, ch, { by: BY[r] }), open: true }]]); };
const xMine = (r, w) => xrec({ addedBy: NAME[r] || 'Head chef', addedById: w, by: w }), xTheirs = w => w === 'ann' ? xrec({ addedBy: 'Bo', addedById: 'bo', by: 'bo' }) : xrec();
const xPut = (r, rec) => put({ [`transfers/${TODAY}/lines/${MINE(r)}`]: rec, [`transferOpen/${TODAY}_${MINE(r)}`]: { date: TODAY, lineId: MINE(r), record: rec, open: true, by: rec.by } });
row('js/prep.js wxFixSave() through xWrite(): change the amount on my own open loan', { ok: ADDS, asks: ADDS,
  prep: (r, w) => xPut(r, xMine(r, w)), run: (db, w, r) => xAmt(r, xMine(r, w)) });
row('js/prep.js wxFixSave() through xWrite(): a chef changes the amount on someone else\'s open loan', { ok: CHEFS, asks: CHEFS,
  prep: (r, w) => xPut(r, xTheirs(w)), run: (db, w, r) => xAmt(r, xTheirs(w)) });
// returnXfer(..., undo): the person who marked it returned within 2 minutes, or a chef any time (xReturnBtn())
const RETURNED = (by, at) => ({ returned: true, returnedBy: by === 'ann' ? 'Ann' : by, returnedById: by, returnedAt: at });
const UNRETURN = { returned: false, returnedBy: '', returnedById: '', returnedAt: 0 };
const xUndo = (r, id, rec) => W(r, [['upd', `transfers/${PAST}/lines/${id}`, UNRETURN],
  ['set', `transferOpen/${PAST}_${id}`, { date: PAST, lineId: id, record: Object.assign({}, rec, UNRETURN, { by: BY[r] }), open: true }],
  ['set', 'config/main', { pastEdit: { x: Date.now() } }, true]]);
row('js/prep.js returnXfer() undo through xWrite(): my own return within 2 minutes', { ok: TICKS, asks: TICKS,
  prep: (r, w) => { const rec = Object.assign(xrec({ addedAt: NOW - 5 * DAY }), RETURNED(w, Date.now() - 30000), { by: w });
    return put({ [`transfers/${PAST}/lines/ur-${r}`]: rec, [`transferOpen/${PAST}_ur-${r}`]: { date: PAST, lineId: 'ur-' + r, record: rec, open: false, by: w } }); },
  run: async (db, w, r) => xUndo(r, 'ur-' + r, await serverRec(`transfers/${PAST}/lines/ur-${r}`)) });
row('js/prep.js returnXfer() undo through xWrite(): a chef reopens a loan Ann returned 10 minutes ago', { ok: CHEFS, asks: CHEFS,
  prep: r => { const rec = Object.assign(xrec({ addedAt: NOW - 5 * DAY }), RETURNED('ann', Date.now() - 10 * MIN));
    return put({ [`transfers/${PAST}/lines/uc-${r}`]: rec, [`transferOpen/${PAST}_uc-${r}`]: { date: PAST, lineId: 'uc-' + r, record: rec, open: false, by: 'ann' } }); },
  run: async (db, w, r) => xUndo(r, 'uc-' + r, await serverRec(`transfers/${PAST}/lines/uc-${r}`)) });
row('js/prep.js saveNote(): a new Everyone ping', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => W(r, [['set', 'notes/' + MINE(r), { text: 'Fryer 2 is out', tag: 'safety', start: TODAY, until: TODAY, dows: [], tm: 840, removed: false, upd: Date.now(), at: Date.now(), author: w }]]) });
row('js/prep.js saveNote(): a new personal ping to Ann (directnotes)', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => W(r, [['set', 'directnotes/' + MINE(r), { text: 'Ann, pastry cream first', tag: 'none', start: TODAY, until: TODAY, dows: [], tm: 839, removed: false, upd: Date.now(), at: Date.now(), author: w, to: 'ann' }]]) });
// an edit (Edit this ping, then Save): merged onto the ping as Sam wrote it, author and at kept, by the one who saves
const pingEdit = to => Object.assign({ text: 'Fryer 2 is out until 16:00', tag: 'safety', start: TODAY, until: TODAY, dows: [], tm: 845, upd: Date.now() }, to ? { to } : {});
row('js/prep.js saveNote(): change an Everyone ping Sam wrote (notes merge)', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['notes/e-' + r]: ping() }), run: (db, w, r) => W(r, [['set', 'notes/e-' + r, pingEdit(), true]]) });
row('js/prep.js saveNote(): change a personal ping to Ann that Sam wrote (directnotes merge)', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['directnotes/e-' + r]: ping({ text: 'Ann, see me at 15:00', tag: 'none', to: 'ann' }) }), run: (db, w, r) => W(r, [['set', 'directnotes/e-' + r, pingEdit('ann'), true]]) });
row('js/prep.js markPings() and markPast(): config/main pastEdit merge', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => W(r, [['set', 'config/main', { pastEdit: { n: Date.now() } }, true]]) });
row('js/prep.js markPast(): config/main pastEdit with the days that changed (Plan B 2.4)', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => W(r, [['set', 'config/main', { pastEdit: { p: Date.now(), pPrev: 0, pFor: Date.now(), pDays: [PAST] } }, true]]) });
row('js/prep.js whPatch(): config/main pastEdit with the wastage days that changed (7 Nov 2026)', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => W(r, [['set', 'config/main', { pastEdit: { w: Date.now(), wPrev: 0, wFor: Date.now(), wDays: [PAST] } }, true]]) });
row('js/prep.js noteWriteSeen(): Got it on an Everyone ping (notes/<id>/seen/<today>_<me>)', { ok: KITCHEN, asks: KPINS,
  prep: (r, w) => put({ [`notes/n1/seen/${TODAY}_${w}`]: null }),
  run: (db, w, r) => W(r, [['set', `notes/n1/seen/${TODAY}_${w}`, { day: TODAY, at: Date.now() }]]) });
row('js/prep.js noteWriteSeen(): Got it on my personal ping (directnotes/<id>/seen/<today>_<me>)', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ ['directnotes/' + MINE(r)]: ping({ text: 'For you', tag: 'none', to: w || 'ann' }), [`directnotes/${MINE(r)}/seen/${TODAY}_${w}`]: null }),
  run: (db, w, r) => W(r, [['set', `directnotes/${MINE(r)}/seen/${TODAY}_${w}`, { day: TODAY, at: Date.now() }]]) });
row('js/prep.js signMinutes(): sign the current version (minutes/<id>/signs/<v>_<me>)', { ok: KITCHEN, asks: KPINS,
  prep: r => put({ ['minutes/' + MINE(r)]: mins() }),
  run: (db, w, r) => W(r, [['set', `minutes/${MINE(r)}/signs/1_${w}`, { v: 1, st: 'present', at: Date.now(), name: NAME[r] }]]) });
row('js/prep.js saveMinutes() (admin): publish minutes', { ok: GOOGLE, asks: GOOGLE,
  run: (db, w, r) => W(r, [['set', 'minutes/p-' + r, mins({ pubAt: Date.now() })]]) });
row('js/prep.js saveGuide() (admin): a guide and its page picture', { ok: GOOGLE, asks: GOOGLE,
  run: (db, w, r) => W(r, [['set', `guides/${MINE(r)}/pages/0`, { img: 'data:image/png;base64,AA', w: 4, h: 6, v: 1, n: 0 }], ['set', 'guides/' + MINE(r), { title: 'Slicer', cat: 'equipment', sum: '', steps: 'Unplug it first.', kw: '', text: '', thumb: '', pages: 1, dims: [], v: 1, file: '', removed: false, at: Date.now(), upd: Date.now() }]]) });
row('js/prep.js saveVidLinks() (admin Guides): the video links, both records', { ok: GOOGLE, asks: GOOGLE,
  run: (db, w, r) => W(r, [['set', 'tutorials/staff', { links: { prep: { w: 'AAAAAAAAAAA', t: 'BBBBBBBBBBB' } }, at: Date.now() }], ['set', 'tutorials/chefs', { links: { 'chef-panel': { w: 'CCCCCCCCCCC', t: '' } }, at: Date.now() }]]) });
row('js/prep.js dkSave(): my usual drink (drinks/<me>)', { ok: KITCHEN, asks: KPINS,
  run: (db, w, r) => W(r, [['set', 'drinks/' + ownId(r, w), { kind: 'flat', size: 'reg', milk: 'oat', shot: '', sugar: '1', note: '', cold: '', other: '', at: Date.now() }]]) });
row('js/prep.js ksPick() and ksCheck(): my section today (shifts/<today>_<me>)', { ok: KITCHEN, asks: ['ownkit', 'kit', 'sam', 'ann', 'lou', 'tab'],
  run: (db, w, r) => W(r, [['set', `shifts/${TODAY}_${ownId(r, w)}`, { day: TODAY, sec: 'grill', name: 'Grill', auto: false, at: Date.now() }]]) });
row('js/prep.js ksPick() with Today\'s team: my section moved mid-shift, with the shift and the log', { ok: KITCHEN, asks: ['ann', 'lou', 'tab'],
  run: (db, w, r) => W(r, [['set', `shifts/${TODAY}_${ownId(r, w)}`, { day: TODAY, sec: 'pans', name: 'Pans', auto: false, at: Date.now(), sh: 'lunch', log: [{ sh: 'lunch', sec: 'grill', at: 1 }, { sh: 'lunch', sec: 'pans', at: 2 }] }]]) });
// each sign-in sets its own made-up day, so one cell never meets another cell's version
const TEAM_DAY = r => '2027-01-' + String(10 + ALL.indexOf(r));
row('js/prep.js teamSave(): set the day\'s team (version 1)', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => W(r, [['set', 'team/' + TEAM_DAY(r), { day: TEAM_DAY(r), on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }], br: [{ id: 'ann', sh: 'lunch', at: 870, len: 30 }], v: 1, at: NOW, upd: NOW }]]) });
// roster hours (15 Nov 2026): each person's start and finish ride on their entry; the rules check the list's size only
row('js/prep.js teamSave(): a day with roster hours on each entry (from, to in minutes)', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => { const day = '2027-03-' + String(10 + ALL.indexOf(r));   // a fresh day per role: version 1
    return W(r, [['set', 'team/' + day, { day, on: [{ id: 'ann', sh: 'lunch', sec: 'grill', from: 600, to: 1290 }, { id: 'ann', sh: 'dinner', sec: '', from: 600, to: 1290 }], br: [], v: 1, at: NOW, upd: NOW }]]); } });
// Accept for today (16 Nov 2026): the accepted short busy times ride on the same versioned save
row('js/prep.js teamSave(): a day with an accepted short busy time (ok)', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => { const day = '2027-04-' + String(10 + ALL.indexOf(r));   // a fresh day per role: version 1
    return W(r, [['set', 'team/' + day, { day, on: [{ id: 'ann', sh: 'dinner', sec: 'grill' }], br: [{ id: 'ann', sh: 'dinner', at: 1110, len: 30 }], ok: [{ sh: 'dinner', from: 1110, to: 1140, n: 6, low: 1, by: w || 'owner', at: NOW }], v: 1, at: NOW, upd: NOW }]]); } });
// Dishy (5 Dec 2026): the section per service that also does the dishes rides on the same versioned save
row('js/prep.js teamSave() and tmRsSaveAll(): a day with Dishy set', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => { const day = '2027-05-' + String(10 + ALL.indexOf(r));   // a fresh day per role: version 1
    return W(r, [['set', 'team/' + day, { day, on: [{ id: 'ann', sh: 'dinner', sec: 'grill' }], br: [], dishy: [{ sh: 'dinner', sec: 'grill' }, { sh: 'lunch', sec: '' }], v: 1, at: NOW, upd: NOW }]]); } });
// Off today (8 Dec 2026): who is off for the whole day, and what was taken, rides on the same versioned save
row('js/prep.js teamSave() and tmRsSaveAll(): a day with someone off today', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => { const day = '2027-06-' + String(10 + ALL.indexOf(r));   // a fresh day per role: version 1
    return W(r, [['set', 'team/' + day, { day, on: [{ id: 'ann', sh: 'dinner', sec: 'grill' }], br: [], off: [{ id: 'bo', by: w || 'owner', at: NOW, was: [{ sh: 'dinner', sec: 'larder', from: 1020, to: 1260, roster: [1020, 1290] }], br: [{ sh: 'dinner', at: 1110, len: 30 }] }], v: 1, at: NOW, upd: NOW }]]); } });
row('js/prep.js teamSave(): change it (the next version) and stamp pastEdit.t in one batch', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['team/2027-02-' + String(10 + ALL.indexOf(r))]: { day: '2027-02-' + String(10 + ALL.indexOf(r)), on: [], br: [], v: 1, at: NOW, upd: NOW, by: 'sam' } }),
  run: (db, w, r) => { const day = '2027-02-' + String(10 + ALL.indexOf(r));
    return W(r, [['set', 'team/' + day, { day, on: [{ id: 'ann', sh: 'dinner', sec: 'pans' }], br: [], v: 2, at: NOW, upd: NOW + 1 }], ['set', 'config/main', { pastEdit: { t: Date.now() } }, true]]); } });
row('js/prep.js cutOrdered(): tick a supplier order (cutdone; the Google device as owner, setDoc)', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => { const data = { day: TMW, sid: 'veg-' + r, on: true, at: Date.now(), by: w || 'owner' }, p = `cutdone/${data.day}_${data.sid}`;
    return w ? W(r, [['set', p, data]]) : setDoc(D(db, p), data); } });
// pushWhoId(): the Google device is 'owner' (setDoc, deleteDoc) also while the head chef is signed in by PIN there
row('js/prep.js pushSave(): this phone\'s push address (push/<hash>; the Google device as owner, setDoc)', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => { const data = { tok: 'token-' + r, at: Date.now(), ua: 'android' }, p = 'push/h' + r;
    return GOOGLE.includes(r) ? setDoc(D(db, p), Object.assign({ by: 'owner' }, data)) : W(r, [['set', p, data]]); } });
row('js/prep.js cutSave(), mlSousSet(), seedPinOpen(): admin settings merged into config/main (setDoc, no by)', { ok: GOOGLE, asks: GOOGLE,
  run: (db, w, r) => setDoc(D(db, 'config/main'), { cutoffs: [Object.assign({}, CFG.cutoffs[0], { at: 900 + ALL.indexOf(r) })], sousMail: false, pinOpen: { finn: NOW + DAY + ALL.indexOf(r) } }, { merge: true }) });
// Holiday orders (3 Dec 2026, docs/holiday-orders-options/brief.md): holSave() merges cutHols only, the same as Save cut-offs
row('js/prep.js holSave(): holiday orders merged into config/main (setDoc, cutHols only)', { ok: GOOGLE, asks: GOOGLE,
  run: (db, w, r) => setDoc(D(db, 'config/main'), { cutHols: { northside: { orders: [{ cut: '2026-12-21', at: 840 + ALL.indexOf(r), del: '2026-12-22' }], off: ['2026-12-27'], on: [] }, gone: { orders: [], off: [], on: [] } } }, { merge: true }) });
// the holiday question on Home (step 2, 3 Dec 2026): No notice yet and No changes merge cutHols._ask only (the states)
row('js/prep.js hqAnswer(): the holiday question\'s answer merged into config/main (setDoc, cutHols._ask only)', { ok: GOOGLE, asks: GOOGLE,
  prep: () => cfgMerge({ cutHols: { northside: { orders: [{ cut: '2026-12-21', at: 840, del: '2026-12-22' }], off: [], on: [] } } }),
  run: (db, w, r) => setDoc(D(db, 'config/main'), { cutHols: { _ask: { p: '2026-12-25', same: ['northside'], again: '2026-12-1' + ALL.indexOf(r) } } }, { merge: true }) });
// the rules guard (head chef, 3 Dec 2026): an older copy's full settings save, or a delete, cannot drop the holiday orders
row('rule: once stored, the holiday orders cannot be dropped from config/main (an older full save or a delete)', { ok: [], asks: [],
  prep: () => cfgMerge({ cutHols: { northside: { orders: [{ cut: '2026-12-21', at: 840, del: '2026-12-22' }], off: [], on: [] } } }),
  run: (db, w, r) => setDoc(D(db, 'config/main'), { cutHols: deleteField() }, { merge: true }) });
row('rule: an older copy\'s full settings save without the stored holiday orders is refused (batch, no by)', { ok: [], asks: [],
  prep: () => cfgMerge({ cutHols: { northside: { orders: [{ cut: '2026-12-21', at: 840, del: '2026-12-22' }], off: [], on: [] } } }),
  run: db => { const b = writeBatch(db); b.set(D(db, 'config/main'), Object.assign({}, CFG, { updated: Date.now(), updatedBy: 'Head chef' })); b.set(D(db, 'login/roster'), ROSTER); return b.commit(); } });
// the ping sound every phone plays (Shift pings tab, 3 Nov 2026): only the head chef's Google device with their PIN
row('js/prep.js psRolloutSet() (admin): smart prep availability merged into config/main through W()', { ok: GOOGLE, asks: GOOGLE,
  prep: () => cfgMerge({ prepStandardsEnabled: false }),
  run: (db, w, r) => W(r, [['set', 'config/main', { prepStandardsEnabled: true }, true]]),
  after: () => cfgMerge({ prepStandardsEnabled: false }) });
row('js/prep.js pingSoundSet() (admin): the ping sound merged into config/main', { ok: GOOGLE, asks: GOOGLE,
  run: (db, w, r) => W(r, [['set', 'config/main', { pingSound: ['bell', 'order', 'chime', 'marimba', 'timer', 'off'][ALL.indexOf(r) % 6] }, true]]) });
row('js/prep.js mlSend(): a mail to the head chef with its status (mail and mailstat)', { ok: KITCHEN, asks: MAIL,
  run: (db, w, r) => W(r, [['set', 'mail/' + MINE(r), { from: w, cat: 'stock', pri: 'week', text: 'Need gloves', at: Date.now(), done: false, seen: false }], ['set', 'mailstat/' + MINE(r), { seen: false, done: false }]]) });
row('js/prep.js mlTick(): tick a mail done (mail and mailstat updates)', { ok: GOOGLE, asks: GOOGLE,
  prep: r => put({ ['mail/' + MINE(r)]: seed['mail/x1'], ['mailstat/' + MINE(r)]: seed['mailstat/x1'] }),
  run: (db, w, r) => { const t = Date.now(); return W(r, [['upd', 'mail/' + MINE(r), { done: true, doneAt: t, seen: true, seenAt: t }], ['upd', 'mailstat/' + MINE(r), { seen: true, done: true }]]); } });
row('js/prep.js mlSeenAll(): config/admins mailOpened merge', { ok: GOOGLE, asks: GOOGLE, run: (db, w, r) => W(r, [['set', 'config/admins', { mailOpened: Date.now() }, true]]) });
// Roster name links (14 Nov 2026, docs/roster-import-options/brief.md): the head chef's admin device only
row('js/prep.js tmRsLinksRead(): config/rosterLinks get (roster name links)', { ok: GOOGLE, asks: GOOGLE,
  prep: () => put({ 'config/rosterLinks': { links: [{ name: 'Dee Kay', id: 'ann' }], upd: 1, by: 'kit' } }),
  run: db => getDoc(D(db, 'config/rosterLinks')) });
row('js/prep.js tmRsLinkSave(): config/rosterLinks set (link or unlink a roster name)', { ok: GOOGLE, asks: GOOGLE,
  run: (db, w, r) => W(r, [['set', 'config/rosterLinks', { links: [{ name: 'Dee Kay', id: 'ann' }], upd: Date.now() }]]) });
row('rule: config/rosterLinks with any other field is refused for everyone', { ok: [], asks: [],
  run: (db, w, r) => W(r, [['set', 'config/rosterLinks', { links: [], upd: Date.now(), wage: 1 }]]) });
row('rule: config/rosterLinks with more than 80 links is refused for everyone', { ok: [], asks: [],
  run: (db, w, r) => W(r, [['set', 'config/rosterLinks', { links: Array.from({ length: 81 }, (_, i) => ({ name: 'P ' + i, id: 'ann' })), upd: Date.now() }]]) });
row('js/prep.js mlSeenAll(): the open mail marked seen (mail and mailstat updates)', { ok: GOOGLE, asks: GOOGLE,
  prep: r => put({ ['mail/s-' + r]: seed['mail/x1'], ['mailstat/s-' + r]: seed['mailstat/x1'] }),
  run: (db, w, r) => W(r, [['upd', 'mail/s-' + r, { seen: true, seenAt: Date.now() }], ['upd', 'mailstat/s-' + r, { seen: true, done: false }]]) });
// sous chef mail switched on (config/main sousMail, mlSousSet()): a sous chef on #/mail reads and ticks it with their own
// PIN (mlSous()); the Google device still reads it as the head chef. Kit (headId, also in sousIds) is let through too,
// though the head chef's menu has no Kitchen mail
const SOUSMAIL = ['owner', 'ownkit', 'kit', 'sam'];
const mailOn = { prep: () => cfgMerge({ sousMail: true }), after: () => cfgMerge({ sousMail: false }) };
row('js/prep.js loadMail() and loadMailDone(), sous chef mail on: the open mail and the last 30 days ticked', Object.assign({ ok: SOUSMAIL, asks: ['owner', 'ownkit', 'sam'],
  run: db => Promise.all([getDocs(query(C(db, 'mail'), where('done', '==', false))), getDocs(query(C(db, 'mail'), where('doneAt', '>=', NOW - 30 * DAY)))]) }, mailOn));
row('js/prep.js mlTick(), sous chef mail on: a sous chef ticks a mail done (seen left for the head chef)', Object.assign({ ok: SOUSMAIL, asks: ['sam'],
  run: (db, w, r) => W(r, [['upd', 'mail/t-' + r, { done: true, doneAt: Date.now() }], ['upd', 'mailstat/t-' + r, { done: true }]]) }, mailOn,
  { prep: async r => { await cfgMerge({ sousMail: true }); await put({ ['mail/t-' + r]: seed['mail/x1'], ['mailstat/t-' + r]: seed['mailstat/x1'] }); } }));
row('js/prep.js mlSetPri(), sous chef mail on: how soon a mail matters', Object.assign({ ok: SOUSMAIL, asks: ['owner', 'ownkit', 'sam'],
  run: (db, w, r) => W(r, [['upd', 'mail/q-' + r, { pri: 'today' }]]) }, mailOn,
  { prep: async r => { await cfgMerge({ sousMail: true }); await put({ ['mail/q-' + r]: seed['mail/x1'] }); } }));
row('js/prep.js todoSave() and todoTick(): a new chef job, then ticked done', { ok: CHEFS, asks: CHEFS,
  run: async (db, w, r) => { const t = Date.now(), me = w || 'kit';
    await W(r, [['set', 'todos/' + MINE(r), { text: 'Book the hood clean', st: 'open', due: '', for: '', from: me, at: t, doneAt: 0, doneBy: '', upd: t }]]);
    return W(r, [['upd', 'todos/' + MINE(r), { st: 'done', doneAt: t + 1, doneBy: me, upd: t + 1 }]]); } });
// the other to-do changes, each on a job Sam wrote (from and at never change; an open job names no one)
const job = x => Object.assign({ text: 'Call the fridge tech', st: 'open', due: '', for: '', from: 'sam', at: NOW - DAY, doneAt: 0, doneBy: '', upd: NOW - DAY, by: 'sam' }, x || {});
const DONE_JOB = { st: 'done', doneAt: NOW - 3600000, doneBy: 'sam' };
row('js/prep.js todoTick(): untick a job Sam ticked done', { ok: CHEFS, asks: CHEFS, prep: r => put({ ['todos/u-' + r]: job(DONE_JOB) }),
  run: (db, w, r) => W(r, [['upd', 'todos/u-' + r, { st: 'open', doneAt: 0, doneBy: '', upd: Date.now() }]]) });
row('js/prep.js todoSave(): change a job (text, due day, for whom)', { ok: CHEFS, asks: CHEFS, prep: r => put({ ['todos/e-' + r]: job() }),
  run: (db, w, r) => W(r, [['upd', 'todos/e-' + r, { text: 'Call the fridge tech before 10:00', due: TMW, for: 'sam', upd: Date.now() }]]) });
row('js/prep.js todoRemove(): remove a job (st gone)', { ok: CHEFS, asks: CHEFS, prep: r => put({ ['todos/g-' + r]: job() }),
  run: (db, w, r) => W(r, [['upd', 'todos/g-' + r, { st: 'gone', upd: Date.now() }]]) });
row('js/prep.js todoRemove() Undo: an open job put back (names no one)', { ok: CHEFS, asks: CHEFS, prep: r => put({ ['todos/b-' + r]: job({ st: 'gone' }) }),
  run: (db, w, r) => W(r, [['upd', 'todos/b-' + r, { st: 'open', doneAt: 0, doneBy: '', upd: Date.now() }]]) });
row('js/prep.js todoRemove() Undo: a done job put back, who ticked it kept', { ok: CHEFS, asks: CHEFS, prep: r => put({ ['todos/d-' + r]: job(Object.assign({}, DONE_JOB, { st: 'gone' })) }),
  run: (db, w, r) => W(r, [['upd', 'todos/d-' + r, { st: 'done', upd: Date.now() }]]) });
row('js/prep.js saveConfig(), a sous chef: people and staffIds merged into config/main, with login/roster', { ok: CHEFS, asks: ['kit', 'sam'],
  run: (db, w, r) => { const people = PEOPLE.map(p => p.id === 'ann' ? Object.assign({}, p, { name: 'Ann ' + r }) : p);
    // pinOpenFor(staffIds): a window for everyone on the list
    const pinOpen = Object.fromEntries(IDS.map(id => [id, NOW + 7 * DAY]));
    return W(r, [['set', 'config/main', { people, staffIds: IDS, pinOpen, updated: Date.now(), updatedBy: NAME[r] }, true],
      ['set', 'login/roster', { people, staffIds: IDS, sousIds: CFG.sousIds, headId: 'kit', fnIds: CFG.fnIds, fnOnlyIds: CFG.fnOnlyIds }]]); } });
// saveConfig() carries the stored holiday orders (3 Dec 2026), which the rules now require once stored
const HOL_KEPT = { northside: { orders: [{ cut: '2026-12-21', at: 840, del: '2026-12-22' }], off: [], on: [] } };
row('js/prep.js saveConfig(), the Google device: config/main and login/roster (batch, no by)', { ok: GOOGLE, asks: GOOGLE,
  run: db => { const b = writeBatch(db); b.set(D(db, 'config/main'), Object.assign({}, CFG, { cutHols: HOL_KEPT, updated: Date.now(), updatedBy: 'Head chef' })); b.set(D(db, 'login/roster'), ROSTER); return b.commit(); } });
// Delete for good (19 Nov 2026): the person leaves the list and their PIN goes in the same batch; only the Google device
row('js/prep.js saveConfig(cfg, null, gone), the Google device: Delete for good (config/main, login/roster, staffpins and pinset deleted; batch, no by)', { ok: GOOGLE, asks: GOOGLE,
  prep: () => put({ 'staffpins/finn': { hash: 'f'.repeat(64) }, 'pinset/finn': { at: 1 } }),
  run: db => { const b = writeBatch(db); b.set(D(db, 'config/main'), Object.assign({}, CFG, { cutHols: HOL_KEPT, updated: Date.now(), updatedBy: 'Head chef' })); b.set(D(db, 'login/roster'), ROSTER); b.delete(D(db, 'staffpins/finn')); b.delete(D(db, 'pinset/finn')); return b.commit(); } });
row('js/prep.js resetPin(): Reset PIN (staffpins and pinset deleted, pinOpen merged; batch, no by)', { ok: GOOGLE, asks: GOOGLE,
  prep: () => put({ 'staffpins/finn': { hash: 'f'.repeat(64) }, 'pinset/finn': { at: 1 } }),
  run: db => { const b = writeBatch(db); b.delete(D(db, 'staffpins/finn')); b.delete(D(db, 'pinset/finn')); b.set(D(db, 'config/main'), { pinOpen: { finn: Date.now() + 30 * MIN } }, { merge: true }); return b.commit(); } });

// smaller changes the pages make with W() (the hide ticks, Remove, Undo and the next version of a template)
row('js/prep.js toggleUrgent(): mark a prep line urgent', { ok: ADDS, asks: ADDS,
  prep: r => put({ [`days/${TODAY}/items/${MINE(r)}`]: line() }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/${MINE(r)}`, { urgent: true, urgentBy: NAME[r], urgentById: w, urgentAt: Date.now() }]]) });
// Fix a line (3 Nov 2026, work pages redesign S5): the ⋯ menu's Change amount and Move to section, for anyone with Add
row('js/prep.js lmFixSave(): change a prep line\'s amount and section', { ok: ADDS, asks: ADDS,
  prep: r => put({ [`days/${TODAY}/items/${MINE(r)}`]: line() }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/${MINE(r)}`, { qty: '3 tubs', qn: 3, qu: 'tub', station: 'Sauce' }]]) });
row('js/prep.js lmFixSave(): change an order line\'s amount', { ok: ADDS, asks: ADDS,
  prep: r => put({ [`orders/${TODAY}/lines/${MINE(r)}`]: { text: 'Cream', qty: '4 L', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: NOW - 3600000, ordered: false, deleted: false, by: 'ann' } }),
  run: (db, w, r) => W(r, [['upd', `orders/${TODAY}/lines/${MINE(r)}`, { qty: '6 L', qn: 6, qu: 'L' }]]) });
row('js/prep.js oNeedSet(): Low or Out on an order line, after the add', { ok: ADDS, asks: ADDS,
  prep: r => put({ [`orders/${TODAY}/lines/${MINE(r)}`]: { text: 'Cream', qty: '', recipes: [], addedBy: 'Ann', addedById: 'ann', addedAt: NOW - 3600000, ordered: false, deleted: false, by: 'ann' } }),
  run: (db, w, r) => W(r, [['upd', `orders/${TODAY}/lines/${MINE(r)}`, { need: 'out' }]]) });
row('js/prep.js mergeDups(): a double up merged into the line it repeats', { ok: DELS, asks: DELS.filter(r => r !== 'owner'),
  prep: r => put({ [`days/${TODAY}/items/${MINE(r)}`]: line(), [`days/${TODAY}/items/${MINE(r)}-2`]: line({ qty: '1 kg', qn: 1 }) }),
  run: (db, w, r) => W(r, [['upd', `days/${TODAY}/items/${MINE(r)}`, { qty: '3 kg', qn: 3, qu: 'kg' }],
    ['upd', `days/${TODAY}/items/${MINE(r)}-2`, { deleted: true, deletedBy: NAME[r], deletedAt: Date.now(), mergedInto: MINE(r) }]]) });
row('js/prep.js ordRoll(): an order line rolled onto today (addedById empty)', { ok: ADDS, asks: not('owner', 'vic', 'fay'),
  run: (db, w, r) => W(r, [['set', `orders/${TODAY}/lines/r-${r}`, { text: 'Milk', qty: '10 L', recipes: [], addedBy: 'Rolled over', addedById: '', addedAt: Date.now(), ordered: false, deleted: false,
    rolled: 1, root: 'o0', from: 'o0', rolledFrom: PAST, origBy: 'Ann', origAt: NOW - 5 * DAY, ahead: false, since: PAST }]]) });
row('js/prep.js hideSection() and the learned items\' Hide: sections and learned, hidden merged', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['sections/h-' + r]: { name: 'Old pass', uses: 3, hidden: false, by: 'ann' }, ['learned/h-' + r]: { text: 'Old pass', uses: 3, hidden: false } }),
  run: (db, w, r) => W(r, [['set', 'sections/h-' + r, { hidden: true }, true], ['set', 'learned/h-' + r, { hidden: true }, true]]) });
row('js/prep.js miss-hide (admin Insights): a search that found nothing, hidden', { ok: KITCHEN, asks: GOOGLE,
  prep: r => put({ ['misses/h-' + r]: { q: 'pavlova', n: 2, last: NOW - DAY, lastBy: 'Ann', hidden: false } }),
  run: (db, w, r) => W(r, [['set', 'misses/h-' + r, { hidden: true, q: 'pavlova' }, true]]) });
row('js/prep.js removeNote(): remove a ping (removed merged)', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['notes/h-' + r]: ping() }),
  run: (db, w, r) => W(r, [['set', 'notes/h-' + r, { removed: true, upd: Date.now() }, true]]) });
row('js/prep.js minutes and guides Remove (admin): removed merged', { ok: GOOGLE, asks: GOOGLE,
  prep: r => put({ ['minutes/h-' + r]: mins(), ['guides/h-' + r]: seed['guides/g1'] }),
  run: (db, w, r) => W(r, [['set', 'minutes/h-' + r, { removed: true, upd: Date.now() }, true], ['set', 'guides/h-' + r, { removed: true, upd: Date.now() }, true]]) });
row('js/prep.js mlSetPri(): how soon a mail matters (mail update)', { ok: GOOGLE, asks: GOOGLE,
  prep: r => put({ ['mail/p-' + r]: seed['mail/x1'] }),
  run: (db, w, r) => W(r, [['upd', 'mail/p-' + r, { pri: 'today' }]]) });
row('js/prep.js seedPinOpen(), a sous chef: the PIN windows merged into config/main', { ok: CHEFS, asks: ['kit', 'sam'],
  run: (db, w, r) => W(r, [['set', 'config/main', { pinOpen: { finn: NOW + 7 * DAY + ALL.indexOf(r) } }, true]]) });
row('js/prep.js pushOff(): this phone\'s push address removed (the Google device: deleteDoc)', { ok: CHEFS, asks: CHEFS,
  prep: (r, w) => put({ ['push/off-' + r]: { tok: 'token-' + r, at: 1, ua: 'android', by: GOOGLE.includes(r) ? 'owner' : w } }),
  run: (db, w, r) => GOOGLE.includes(r) ? deleteDoc(D(db, 'push/off-' + r)) : W(r, [['del', 'push/off-' + r]]) });
row('js/manage.js mineHide(): hide a template or own piece (its next version)', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['drawtpl/h-' + r]: { name: 'Round plate', slot: 'plate', surf: {}, els: [], defs: '{}', vb: '', svgS: '', svgF: '', v: 1, upd: 1, removed: false, by: 'sam' } }),
  run: (db, w, r) => W(r, [['set', 'drawtpl/h-' + r, { name: 'Round plate', slot: 'plate', surf: {}, els: [], defs: '{}', vb: '', svgS: '', svgF: '', v: 2, upd: Date.now(), removed: true }]]) });

// Operandio uses an isolated 18:00 Queensland request clock and exact timestamp stand-ins.
// All unrelated call shapes keep the unmodified real server clock. Boundary enforcement is in cooling.test.mjs.
const COOL_NOW = Date.parse('2026-01-02T08:00:00Z');
const coolStamp = () => Timestamp.fromMillis(COOL_NOW);
const coolRow = (label, options) => row(label, { ...options, cooling: true });
const coolRun = (extra = {}) => ({ v: 1, run: 'run-1234567890123456', rev: 1,
  firstAt: Timestamp.fromMillis(COOL_NOW - 7200000 - 1000), firstBy: 'ann', secondAt: 0, secondBy: '', by: 'ann', ...extra });
coolRow('js/prep.js coolingWatch(): canonical current-run listener', { ok: KITCHEN, asks: KITCHEN,
  prep: () => put({ 'cooling/current': coolRun() }), run: db => listen(D(db, 'cooling/current')) });
coolRow('js/prep.js coolingRead(): current-run recovery after an uncertain save', { ok: KITCHEN, asks: KITCHEN,
  prep: () => put({ 'cooling/current': coolRun() }), run: db => getDocFromServer(D(db, 'cooling/current')) });
coolRow('js/prep.js coolingWrite(): first two-hour start through W()', { ok: KITCHEN, asks: KITCHEN,
  prep: () => put({ 'cooling/current': null }),
  run: (db, w, r) => W(r, [['set', 'cooling/current', coolRun({ windowAt: Math.floor((COOL_NOW + 36000000) / 86400000) * 86400000, firstAt: coolStamp(), firstBy: w, by: w })]]) });
coolRow('js/prep.js coolingWrite(): four-hour second stage through W()', { ok: KITCHEN, asks: KITCHEN,
  prep: () => put({ 'cooling/current': coolRun() }),
  run: (db, w, r) => W(r, [['upd', 'cooling/current', { rev: 2, secondAt: coolStamp(), secondBy: w }]]) });
coolRow('js/prep.js coolingWrite(): four-hour stage preserves the new first-start window through W()', { ok: KITCHEN, asks: KITCHEN,
  prep: () => put({ 'cooling/current': coolRun({ windowAt: Math.floor((COOL_NOW + 36000000) / 86400000) * 86400000 }) }),
  run: (db, w, r) => W(r, [['upd', 'cooling/current', { rev: 2, secondAt: coolStamp(), secondBy: w }]]) });
coolRow('js/prep.js coolingWrite(): new batch replaces an expired unfinished first stage through W()', { ok: KITCHEN, asks: KITCHEN,
  prep: () => put({ 'cooling/current': coolRun({ firstAt: Timestamp.fromMillis(COOL_NOW - 86400000) }) }),
  run: (db, w, r) => W(r, [['set', 'cooling/current', coolRun({ run: 'next-1234567890123456', rev: 2,
    windowAt: Math.floor((COOL_NOW + 36000000) / 86400000) * 86400000, firstAt: coolStamp(), firstBy: w, by: w })]]) });

const coolRecorded = (extra = {}) => ({ v: 1, run: 'run-1234567890123456', firstAt: 0, firstBy: '', secondAt: 0, secondBy: '', by: 'ann', ...extra });
const coolCompleted = () => coolRun({ rev: 2, firstAt: Timestamp.fromMillis(COOL_NOW - 21600000 - 1000),
  secondAt: Timestamp.fromMillis(COOL_NOW - 14400000 - 1000), secondBy: 'sam', by: 'sam' });
coolRow('js/prep.js coolingWatch(): shared Operandio declaration listener', { ok: KITCHEN, asks: KITCHEN,
  prep: () => put({ 'cooling/recorded': coolRecorded({ firstAt: Timestamp.fromMillis(COOL_NOW - 1000), firstBy: 'ann' }) }),
  run: db => listen(D(db, 'cooling/recorded')) });
for (const stage of [1, 2]) {
  const at = stage === 1 ? 'firstAt' : 'secondAt', by = stage === 1 ? 'firstBy' : 'secondBy';
  const otherAt = stage === 1 ? 'secondAt' : 'firstAt', otherBy = stage === 1 ? 'secondBy' : 'firstBy';
  coolRow('js/prep.js coolingWrite(): create stage ' + stage + ' Operandio declaration through W()', { ok: KITCHEN, asks: KITCHEN,
    prep: () => put({ 'cooling/current': coolCompleted(), 'cooling/recorded': null }),
    run: (db, w, r) => W(r, [['set', 'cooling/recorded', coolRecorded({ [at]: coolStamp(), [by]: w, by: w })]]) });
  coolRow('js/prep.js coolingWrite(): add stage ' + stage + ' while preserving the other declaration', { ok: KITCHEN, asks: KITCHEN,
    prep: () => put({ 'cooling/current': coolCompleted(), 'cooling/recorded': coolRecorded({ [otherAt]: Timestamp.fromMillis(COOL_NOW - 1000), [otherBy]: 'ann' }) }),
    run: (db, w, r) => W(r, [['upd', 'cooling/recorded', { run: 'run-1234567890123456', [at]: coolStamp(), [by]: w }]]) });
  coolRow('js/prep.js coolingWrite(): replace earlier run declaration at stage ' + stage, { ok: KITCHEN, asks: KITCHEN,
    prep: () => put({ 'cooling/current': coolCompleted(), 'cooling/recorded': coolRecorded({ run: 'previous-1234567890123456', firstAt: Timestamp.fromMillis(COOL_NOW - 1000), firstBy: 'ann' }) }),
    run: (db, w, r) => W(r, [['set', 'cooling/recorded', coolRecorded({ [at]: coolStamp(), [by]: w, by: w })]]) });
}

// functions
const FN = r => 'fn-' + r;
async function fnState(r, w, cancelled) {
  const id = FN(r), f = fnRec(id);
  const map = { ['functions/' + id]: f, [`days/${TODAY}/items/fn-${id}-pizza`]: Object.assign(pline(id), { deleted: false, addedBy: 'Fay', addedById: 'fay', addedAt: NOW - 3 * DAY, by: 'fay' }),
    [`orders/${TODAY}/lines/fn-${id}`]: Object.assign(oline(id), { deleted: false, addedBy: 'Fay', addedById: 'fay', addedAt: NOW - 3 * DAY, by: 'fay' }), [`functions/${id}/hist/1`]: null };
  if (cancelled) {
    const t = Date.now() - 20000;
    map['functions/' + id] = Object.assign({}, f, { v: 2, status: 'cancelled', od: '', canBy: w, canAt: t, upd: t, by: w, chg: [{ at: t, by: w, what: 'Cancelled' }] });
    map[`functions/${id}/hist/1`] = { was: f, at: t, what: 'Cancelled', by: w };
    map[`functions/${id}/hist/2`] = null;
  }
  await put(map);
}
// setStatus() in js/functions.js: the next version, its history, and the prep and order lines in one batch
async function setStatus(db, w, r, undo) {
  const id = FN(r), before = (await (async () => { let v; await off(async a => { v = (await getDoc(doc(a, at('functions/' + id)))).data(); }); return v; })());
  const f = JSON.parse(JSON.stringify(before)), t = Date.now(), who = NAME[r] || 'Head chef';
  if (undo) { f.od = TODAY; f.kq = fnRec(id).kq; }
  f.status = undo ? 'confirmed' : 'cancelled'; f.v = before.v + 1; f.upd = t; f.by = w;
  if (!undo) { f.canBy = w; f.canAt = t; f.od = ''; }
  const what = undo ? 'Cancellation undone' : 'Cancelled';
  f.chg = [{ at: t, by: w, what }].concat((before.chg || []).slice(0, 7));
  return W(r, [['set', 'functions/' + id, f], ['set', `functions/${id}/hist/${before.v}`, { was: before, at: t, what }],
    ['set', `days/${TODAY}/items/fn-${id}-pizza`, undo ? Object.assign(pline(id), { deleted: false, addedBy: who, addedById: w, addedAt: t }) : Object.assign(pline(id), { deleted: true, deletedBy: who, deletedAt: t }), true],
    ['set', `orders/${TODAY}/lines/fn-${id}`, undo ? Object.assign(oline(id), { deleted: false, addedBy: who, addedById: w, addedAt: t }) : Object.assign(oline(id), { deleted: true, deletedBy: who, deletedAt: t }), true]]);
}
row('js/functions.js setStatus(): Cancel a function (its history, prep and order lines in the batch)', { ok: FNCANCEL, asks: FNCANCEL,
  prep: (r, w) => fnState(r, w, false), run: (db, w, r) => setStatus(db, w, r, false) });
row('js/functions.js setStatus(): Undo my cancellation within 2 minutes', { ok: FNCANCEL, asks: FNCANCEL,
  prep: (r, w) => fnState(r, w, true), run: (db, w, r) => setStatus(db, w, r, true) });
// Clear for everyone (9 Dec 2026, docs/cancelled-fn-options/brief.md): seen alone on a cancelled booking, its by and
// version kept; anyone in the kitchen on their own PIN, never Functions-only staff; their own Undo within 2 minutes
async function fnClearState(r, w, mine) {
  const id = FN('clr-' + r), f = fnRec(id), t = Date.now() - 20000;
  const off = Object.assign({}, f, { v: 2, status: 'cancelled', od: '', canBy: 'fay', canAt: t, upd: t, by: 'fay' });
  if (mine) off.seen = { c: t, by: w, at: Date.now() - 10000 };
  await put({ ['functions/' + id]: off });
}
async function setCleared(r, w, undo) {
  const id = FN('clr-' + r), before = await serverRec('functions/' + id), f = JSON.parse(JSON.stringify(before));
  if (undo) delete f.seen; else f.seen = { c: f.canAt, by: w, at: Date.now() };
  f.by = before.by;
  return W(r, [['set', 'functions/' + id, f]]);
}
row('js/functions.js setCleared(): Clear for everyone (the kitchen\'s mark alone on a cancelled booking)', { ok: KITCHEN, asks: KITCHEN,
  prep: (r, w) => fnClearState(r, w, false), run: (db, w, r) => setCleared(r, w, false) });
row('js/functions.js setCleared(): Undo my clear within 2 minutes', { ok: KITCHEN, asks: KITCHEN,
  prep: (r, w) => fnClearState(r, w, true), run: (db, w, r) => setCleared(r, w, true) });
row('js/functions.js tickSent(): tick a round sent (fnsent merge)', { ok: ALL, asks: ALL,
  run: (db, w, r) => { const a = T0 + ALL.indexOf(r) + 1; return W(r, [['set', `fnsent/f1_${a}`, { fid: 'f1', at: a, day: TODAY, sent: true, sentAt: Date.now(), sentBy: w }, true]]); } });
row('js/functions.js tickSent(): a chef takes back a round someone else ticked', { ok: CHEFS, asks: ['ownkit', 'kit', 'sam'],
  prep: r => { const a = T0 + 100 + ALL.indexOf(r); return put({ [`fnsent/f1_${a}`]: { fid: 'f1', at: a, day: TODAY, sent: true, sentAt: NOW - 10 * MIN, sentBy: 'ann', by: 'ann' } }); },
  run: (db, w, r) => { const a = T0 + 100 + ALL.indexOf(r); return W(r, [['set', `fnsent/f1_${a}`, { fid: 'f1', at: a, day: TODAY, sent: false, sentAt: NOW - 10 * MIN, sentBy: 'ann' }, true]]); } });
row('js/functions.js tickSent(): take back my own tick within 2 minutes', { ok: ALL, asks: ALL,
  prep: (r, w) => { const a = T0 + 200 + ALL.indexOf(r), t = Date.now() - 30000; return put({ [`fnsent/f1_${a}`]: { fid: 'f1', at: a, day: TODAY, sent: true, sentAt: t, sentBy: w, by: w } }); },
  run: async (db, w, r) => { const a = T0 + 200 + ALL.indexOf(r), cur = await serverRec(`fnsent/f1_${a}`);
    return W(r, [['set', `fnsent/f1_${a}`, { fid: 'f1', at: a, day: TODAY, sent: false, sentAt: cur.sentAt, sentBy: cur.sentBy }, true]]); } });
// trips sent from the pass and Functions confirming each (14 Nov 2026, docs/function-handover-options/brief.md):
// fnsent/<fid>_<round time>_t<k>; the last trip of a round ticks the round's own Sent record in the same batch
const TRIP = (a, k) => `fnsent/f1_${a}_t${k || 1}`;
const tripRec = (a, w, x) => Object.assign({ fid: 'f1', at: a, day: TODAY, k: 1, n: { 'antipasto-platter': 2 }, sentAt: Date.now(), sentBy: w }, x || {});
row('js/functions.js sendTrip(): send a trip (part of a round)', { ok: KITCHEN, asks: KITCHEN,
  run: (db, w, r) => { const a = T0 + 300 + ALL.indexOf(r); return W(r, [['set', TRIP(a), tripRec(a, w)]]); } });
row('js/functions.js sendTrip(): the last trip with the round\'s Sent tick, one batch', { ok: KITCHEN, asks: KITCHEN,
  run: (db, w, r) => { const a = T0 + 400 + ALL.indexOf(r); return W(r, [['set', TRIP(a), tripRec(a, w)], ['set', `fnsent/f1_${a}`, { fid: 'f1', at: a, day: TODAY, sent: true, sentAt: Date.now(), sentBy: w }, true]]); } });
row('js/functions.js confirmTrip(): Functions confirms a trip someone else sent', { ok: ['fay'], asks: ['fay'],
  prep: r => { const a = T0 + 500 + ALL.indexOf(r); return put({ [TRIP(a)]: Object.assign(tripRec(a, 'zed'), { by: 'zed' }) }); },
  run: (db, w, r) => { const a = T0 + 500 + ALL.indexOf(r); return W(r, [['set', TRIP(a), { outAt: Date.now(), outBy: w, outFor: false }, true]]); } });
row('js/functions.js confirmTrip(): a chef confirms for Functions after 10 minutes', { ok: CHEFS, asks: CHEFS,
  prep: r => { const a = T0 + 600 + ALL.indexOf(r); return put({ [TRIP(a)]: Object.assign(tripRec(a, 'zed', { sentAt: Date.now() - 11 * MIN }), { by: 'zed' }) }); },
  run: (db, w, r) => { const a = T0 + 600 + ALL.indexOf(r); return W(r, [['set', TRIP(a), { outAt: Date.now(), outBy: w, outFor: true }, true]]); } });
row('js/functions.js undoTrip(): take back my own trip within 2 minutes', { ok: KITCHEN, asks: KITCHEN,
  prep: (r, w) => { const a = T0 + 700 + ALL.indexOf(r); return put({ [TRIP(a)]: Object.assign(tripRec(a, w, { sentAt: Date.now() - 30000 }), { by: w }) }); },
  run: (db, w, r) => { const a = T0 + 700 + ALL.indexOf(r); return W(r, [['set', TRIP(a), { void: true, voidAt: Date.now(), voidBy: w }, true]]); } });
row('js/functions.js undoTrip(): a chef takes back a trip someone else sent', { ok: CHEFS, asks: CHEFS,
  prep: r => { const a = T0 + 800 + ALL.indexOf(r); return put({ [TRIP(a)]: Object.assign(tripRec(a, 'zed', { sentAt: Date.now() - 10 * MIN }), { by: 'zed' }) }); },
  run: (db, w, r) => { const a = T0 + 800 + ALL.indexOf(r); return W(r, [['set', TRIP(a), { void: true, voidAt: Date.now(), voidBy: w }, true]]); } });
// April Fools (17 Nov 2026, docs/april-fools.md): once a year per person on any device (fools/<YYYY-04-01>_<me>)
const FOOL = w => `fools/2027-04-01_${w}`, foolRec = () => ({ day: '2027-04-01', at: Date.now() });
row('js/prep.js foolsSeen(): has my joke played on another device this year (my own fools record, from the server)', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ [FOOL(w)]: { day: '2027-04-01', at: NOW, by: w } }), run: (db, w) => getDocFromServer(D(db, FOOL(w))) });
row('js/prep.js foolsSeen(): the same question before it has played (no record yet)', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ [FOOL(w)]: null }), run: (db, w) => getDocFromServer(D(db, FOOL(w))) });
row('js/prep.js foolsMark(): my joke started (fools/<1 April>_<me>, once)', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ [FOOL(w)]: null }), run: (db, w, r) => W(r, [['set', FOOL(w), foolRec()]]) });
row('js/prep.js foolsMark(): my joke started, with which joke it was (joke: A1 to L2, 18 Nov 2026)', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ [FOOL(w)]: null }), run: (db, w, r) => W(r, [['set', FOOL(w), Object.assign(foolRec(), { joke: 'L2' })]]) });
row('js/prep.js foolsMark(): a joke that is not one of the 24 is refused', { ok: [], asks: [],
  prep: (r, w) => put({ [FOOL(w)]: null }), run: (db, w, r) => W(r, [['set', FOOL(w), Object.assign(foolRec(), { joke: 'M1' })]]) });
row('js/prep.js foolsMark(): written again from another device after the first (never changed; the joke is already kept)', { ok: [], asks: [],
  prep: (r, w) => put({ [FOOL(w)]: { day: '2027-04-01', at: NOW, by: w } }), run: (db, w, r) => W(r, [['set', FOOL(w), foolRec()]]) });
row('js/prep.js: another person\'s April Fools record, read or written (never sent)', { ok: GOOGLE, asks: [],
  prep: (r, w) => put({ [FOOL(w === 'ann' ? 'sam' : 'ann')]: { day: '2027-04-01', at: NOW, by: w === 'ann' ? 'sam' : 'ann' } }),
  run: (db, w) => getDocFromServer(D(db, FOOL(w === 'ann' ? 'sam' : 'ann'))) });
row('js/prep.js: an April Fools record in another person\'s name (never sent)', { ok: [], asks: [],
  prep: (r, w) => put({ [FOOL(w === 'ann' ? 'sam' : 'ann')]: null }),
  run: (db, w, r) => { const o = w === 'ann' ? 'sam' : 'ann'; return W(r, [['set', FOOL(o), Object.assign(foolRec(), { by: o })]]); } });
row('js/prep.js: an April Fools record for another day (never sent)', { ok: [], asks: [],
  prep: (r, w) => put({ [`fools/2027-04-02_${w}`]: null }), run: (db, w, r) => W(r, [['set', `fools/2027-04-02_${w}`, { day: '2027-04-02', at: Date.now() }]]) });
// Your season (1 Dec 2026, docs/staff-recap-options/brief.md): recap/<season>_<me> and _kitchen (the season script
// writes them; the admin writes only the head chef's line on them; I stamp seenAt on mine, once)
const RC = w => `recap/2026_${w}`;
const OTHER = w => w === 'ann' ? 'sam' : 'ann';
const OPEN = () => Timestamp.fromMillis(NOW + 30 * DAY), SHUT = () => Timestamp.fromMillis(NOW - DAY);
const recapRec = (w, until) => ({ season: '2026', by: 'season-script', until: until || OPEN(), mine: { name: 'Pickled red onion', n: 41 }, note: 'Thanks for every early start.', noteAt: NOW });
row('Your season: my own recap with my head chef\'s line (recap/<season>_<me>, from the server)', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ [RC(w)]: recapRec(w) }), run: (db, w) => getDocFromServer(D(db, RC(w))) });
row('Your season: my own recap when there is none (reads as missing, not refused)', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ [RC(w)]: null }), run: (db, w) => getDocFromServer(D(db, RC(w))) });
row('Your season: the kitchen\'s season (recap/<season>_kitchen)', { ok: KPINS, asks: KPINS,
  prep: () => put({ [RC('kitchen')]: recapRec('kitchen') }), run: db => getDocFromServer(D(db, RC('kitchen'))) });
row('Your season: my own recap after 7 May (until has passed; only the admin)', { ok: GOOGLE, asks: [],
  prep: (r, w) => put({ [RC(w)]: recapRec(w, SHUT()) }), run: (db, w) => getDocFromServer(D(db, RC(w))) });
row('Your season: another person\'s recap and line (only the admin, for the Seasons page)', { ok: GOOGLE, asks: GOOGLE,
  prep: (r, w) => put({ [RC(OTHER(w))]: recapRec(OTHER(w)) }), run: (db, w) => getDocFromServer(D(db, RC(OTHER(w)))) });
row('Your season: a recap made from a phone (only the season script makes them)', { ok: [], asks: [],
  prep: (r, w) => put({ [RC(w)]: null }), run: (db, w, r) => W(r, [['set', RC(w), recapRec(w)]]) });
row('Your season: the head chef writes a line on the Seasons page (admin only, not a chef PIN alone)', { ok: GOOGLE, asks: GOOGLE,
  prep: () => put({ [RC('bo')]: recapRec('bo') }), run: (db, w, r) => W(r, [['upd', RC('bo'), { note: 'Great season, Bo.', noteAt: Date.now() }]]) });
row('Your season: the head chef takes a line out (an empty line, admin only)', { ok: GOOGLE, asks: GOOGLE,
  prep: () => put({ [RC('bo')]: recapRec('bo') }), run: (db, w, r) => W(r, [['upd', RC('bo'), { note: '', noteAt: Date.now() }]]) });
row('Your season: a line longer than 400 characters (refused)', { ok: [], asks: [],
  prep: () => put({ [RC('bo')]: recapRec('bo') }), run: (db, w, r) => W(r, [['upd', RC('bo'), { note: 'x'.repeat(401), noteAt: Date.now() }]]) });
row('Your season: the numbers changed from a phone, even by the admin (refused)', { ok: [], asks: [],
  prep: () => put({ [RC('bo')]: recapRec('bo') }), run: (db, w, r) => W(r, [['upd', RC('bo'), { mine: { name: 'Pickled red onion', n: 99 } }]]) });
row('Your season: a cook writes their own line (refused)', { ok: GOOGLE, asks: [],
  prep: (r, w) => put({ [RC(w)]: recapRec(w) }), run: (db, w, r) => W(r, [['upd', RC(w), { note: 'I am great', noteAt: Date.now() }]]) });
row('Your season: my story opened (seenAt on my own recap, once)', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ [RC(w)]: recapRec(w) }), run: (db, w, r) => W(r, [['upd', RC(w), { seenAt: Date.now() }]]) });
row('Your season: seen stamped again (never changed)', { ok: [], asks: [],
  prep: (r, w) => put({ [RC(w)]: Object.assign(recapRec(w), { seenAt: NOW }) }), run: (db, w, r) => W(r, [['upd', RC(w), { seenAt: Date.now() }]]) });
row('Your season: seen stamped on another person\'s recap (refused)', { ok: [], asks: [],
  prep: (r, w) => put({ [RC(OTHER(w))]: recapRec(OTHER(w)) }), run: (db, w, r) => W(r, [['upd', RC(OTHER(w)), { seenAt: Date.now() }]]) });
row('Your season: seen stamped with my numbers changed (refused)', { ok: [], asks: [],
  prep: (r, w) => put({ [RC(w)]: recapRec(w) }), run: (db, w, r) => W(r, [['upd', RC(w), { seenAt: Date.now(), mine: { name: 'Pickled red onion', n: 99 } }]]) });
row('Your season: seen stamped with my own line (refused)', { ok: [], asks: [],
  prep: (r, w) => put({ [RC(w)]: recapRec(w) }), run: (db, w, r) => W(r, [['upd', RC(w), { seenAt: Date.now(), note: 'I am great' }]]) });
// Screens the book runs on (added and removed 26 Nov 2026, docs/device-coverage.md): the Screens row is gone, so the
// rules refuse screens/<device uid> to everyone, writes and the admin's list alike (stricter, published after the code)
const SCR = r => `screens/${UID[r]}`;
const scrRec = () => ({ sw: 1920, sh: 1080, w: 1920, h: 1008, dpr: 1, tp: 10, ptr: 'coarse', mouse: true, hov: true, app: true, kind: 'shared', sec: '', at: Date.now() });
row('js/prep.js: this device saving its screen (the Screens row, removed; never sent)', { ok: [], asks: [],
  prep: r => put({ [SCR(r)]: null }), run: (db, w, r) => W(r, [['set', SCR(r), scrRec()]]) });
row('js/prep.js: the admin reading every screen (the Screens row, removed; never sent)', { ok: [], asks: [],
  prep: r => put({ [SCR(r)]: Object.assign(scrRec(), { by: WHO[r], at: NOW }) }), run: db => getDocsFromServer(query(C(db, 'screens'), limit(201))) });
// who said Got it to a function on Home (fnseen, 10 Nov 2026): once, as myself; never changed or deleted
const SEEN = (w, s, g) => `fnseen/f1_${w}_${s || 'week'}_${g || '1abc2'}`;
const seenRec = (s, at, by) => Object.assign({ fid: 'f1', g: '1abc2', s: s || 'week', day: TODAY, at: at || Date.now() }, by ? { by } : {});
row('js/functions.js huSync(): Got it on Home\'s function card (fnseen/<fid>_<me>_<card>_<g>)', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ [SEEN(w)]: null }), run: (db, w, r) => W(r, [['set', SEEN(w), seenRec()]]) });
row('js/functions.js huSync(): the same record sent again from another phone (an exact retry)', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ [SEEN(w, 'tom')]: seenRec('tom', NOW, w) }), run: (db, w, r) => W(r, [['set', SEEN(w, 'tom'), seenRec('tom', NOW)]]) });
row('js/functions.js huSync(): a later Got it to the same card and version moves its time forward', { ok: KPINS, asks: KPINS,
  prep: (r, w) => put({ [SEEN(w, 'off')]: seenRec('off', NOW - MIN, w) }), run: (db, w, r) => W(r, [['set', SEEN(w, 'off'), seenRec('off', NOW)]]) });
row('js/functions.js huSync(): an older Got it never goes over a newer one (another phone; refused, counted, tried at a later load)', { ok: [], asks: [],
  prep: (r, w) => put({ [SEEN(w, 'week', 'old2')]: Object.assign(seenRec('week', NOW, w), { g: 'old2' }) }), run: (db, w, r) => W(r, [['set', SEEN(w, 'week', 'old2'), Object.assign(seenRec('week', NOW - MIN), { g: 'old2' })]]) });
row('js/functions.js: a Got it in another person\'s name (never sent; the admin copies one as it is in a PIN move)', { ok: GOOGLE, asks: [],
  prep: (r, w) => put({ [SEEN(w === 'ann' ? 'sam' : 'ann', 'tom', 'zz9')]: null }),
  run: (db, w, r) => { const o = w === 'ann' ? 'sam' : 'ann'; return W(r, [['set', SEEN(o, 'tom', 'zz9'), Object.assign(seenRec('tom'), { g: 'zz9', by: o })]]); } });
row('js/functions.js: a Got it whose id does not match its card (never sent)', { ok: [], asks: [],
  prep: (r, w) => put({ [SEEN(w, 'tom')]: null }), run: (db, w, r) => W(r, [['set', SEEN(w, 'tom'), seenRec('week')]]) });
row('js/functions.js: a Got it record deleted (never sent)', { ok: [], asks: [], run: (db, w, r) => W(r, [['del', 'fnseen/f1_ann_week_1abc2']]) });
row('js/fnedit.js save(): confirm a new function with its contact, prep line and order line', { ok: ['owner', 'ownkit', 'fay'], asks: FNMGR,
  prep: r => put({ ['functions/n' + FN(r)]: null }),
  run: (db, w, r) => { const id = 'n' + FN(r), t = Date.now(), f = fnRec(id, { cBy: w, cAt: t, confBy: w, confAt: t, by: w, upd: t });
    return W(r, [['set', 'functions/' + id, f], ['set', 'fncontact/' + id, { cname: 'Jo Example', phone: '0400 000 000', email: '', upd: t }],
      ['set', `days/${TODAY}/items/fn-${id}-pizza`, Object.assign(pline(id), { deleted: false, addedBy: NAME[r] || 'Head chef', addedById: w, addedAt: t }), true],
      ['set', `orders/${TODAY}/lines/fn-${id}`, Object.assign(oline(id), { deleted: false, addedBy: NAME[r] || 'Head chef', addedById: w, addedAt: t }), true]]); } });
// save() of a booking already confirmed: the next version and its history, the changed prep and order lines merged
// (prepOps(), orderOps(); the order day stays, so the order line changes in place). The contact is not sent: it did not change
row('js/fnedit.js save(): change a confirmed function (2 platters to 3)', { ok: ['owner', 'ownkit', 'fay'], asks: FNMGR,
  prep: r => { const id = 'e' + FN(r); return put({ ['functions/' + id]: fnRec(id), [`functions/${id}/hist/1`]: null,
    [`days/${TODAY}/items/fn-${id}-pizza`]: Object.assign(pline(id), { deleted: false, addedBy: 'Fay', addedById: 'fay', addedAt: NOW - 3 * DAY, by: 'fay' }),
    [`orders/${TODAY}/lines/fn-${id}`]: Object.assign(oline(id), { deleted: false, addedBy: 'Fay', addedById: 'fay', addedAt: NOW - 3 * DAY, by: 'fay' }) }); },
  run: async (db, w, r) => { const id = 'e' + FN(r), before = await serverRec('functions/' + id), t = Date.now(), what = 'Pizza Platter 2 to 3', who = NAME[r] || 'Head chef';
    const f = Object.assign(JSON.parse(JSON.stringify(before)), { v: before.v + 1, upd: t, by: w });
    f.stockAt = t; f.lines[0].qty = 3; f.lines[0].u = [0, 0, 0]; f.chg = [{ at: t, by: w, what }].concat(before.chg || []).slice(0, 8);
    f.effects = functionModel.effects(f, id);
    return W(r, [['set', 'functions/' + id, f], ['set', `functions/${id}/hist/${before.v}`, { was: before, at: t, what }],
      ['set', `days/${TODAY}/items/fn-${id}-pizza`, Object.assign(functionModel.prepBody(f, f.lines[0], id), { deleted: false, addedBy: who, addedById: w, addedAt: t }), true],
      ['set', `orders/${TODAY}/lines/fn-${id}`, Object.assign(functionModel.orderBody(f, id), { deleted: false, addedBy: who, addedById: w, addedAt: t }), true]]); } });
// 21 Dec 2026, the mix M: the dietary needs counts ride on the same save (toDoc(): "coeliac:2;nut:1;", only the needs with a number, 1 to 2000)
row('js/fnedit.js save(): a function with its dietary needs counts', { ok: ['owner', 'ownkit', 'fay'], asks: FNMGR,
  prep: r => put({ ['functions/d' + FN(r)]: null }),
  run: (db, w, r) => { const id = 'd' + FN(r), t = Date.now(), f = fnRec(id, { status: 'draft', cBy: w, cAt: t, by: w, upd: t, diet: functionModel.dietText({ coeliac: 2, nut: 1, vegan: 3 }) });
    return W(r, [['set', 'functions/' + id, f]]); } });
row('js/fnedit.js setRemoved(): delete a cancelled function from the list', { ok: ['owner', 'ownkit', 'fay'], asks: FNMGR,
  prep: r => { const id = 'd' + FN(r), f = fnRec(id, { v: 2, status: 'cancelled', od: '', canBy: 'fay', canAt: NOW - DAY, upd: NOW - DAY }); return put({ ['functions/' + id]: f, [`functions/${id}/hist/2`]: null }); },
  run: async (db, w, r) => { const id = 'd' + FN(r); let before; await off(async a => { before = (await getDoc(doc(a, at('functions/' + id)))).data(); });
    const t = Date.now(), f = Object.assign(JSON.parse(JSON.stringify(before)), { removed: true, status: 'cancelled', od: '', kq: 0, v: before.v + 1, upd: t, by: w, chg: [{ at: t, by: w, what: 'Deleted from list' }] });
    f.effects = functionModel.effects(f, id);
    return W(r, [['set', 'functions/' + id, f], ['set', `functions/${id}/hist/${before.v}`, { was: before, at: t, what: 'Deleted from list' }]]); } });

// Save changes and Keep mine use the ordinary editor write. The cancelling manager is a third person.
// Give Sam the Functions tick for these rows only. Kit's PIN alone still cannot edit a booking.
for (const [state, description] of [
  ['plain', 'after another manager cancelled'],
  ['seen', 'after Clear for everyone'],
  ['restored', 'after Restore to Cancelled']
]) {
  const bookingId = r => `save-${state}-${FN(r)}`;
  row('js/fnedit.js save(): save notes without putting the function back on ' + description, {
    ok: ['owner', 'ownkit', 'sam', 'fay'], asks: [...FNMGR, 'sam'],
    prep: async r => {
      const id = bookingId(r), canAt = NOW - 4 * MIN, canBy = 'finn';
      const cancelled = fnRec(id, {
        v: 2, status: 'cancelled', od: '', canAt, canBy, upd: canAt, by: canBy, diet: 'coeliac:2;',
        chg: [{ at: canAt, by: canBy, what: 'Cancelled' }]
      });
      const saved = { ...cancelled };
      if (state === 'seen') saved.seen = { c: canAt, by: 'ann', at: canAt + MIN };
      if (state === 'restored') {
        const deleted = { at: canAt + MIN, by: 'finn', what: 'Deleted from list' };
        const restored = { at: canAt + 2 * MIN, by: 'kit', what: 'Restored to cancelled list' };
        Object.assign(saved, { v: 4, removed: false, upd: restored.at, by: restored.by, chg: [restored, deleted, ...saved.chg] });
      }
      await cfgMerge({ fnIds: [...CFG.fnIds, 'sam'] });
      await put({ ['functions/' + id]: saved, [`functions/${id}/hist/${saved.v}`]: null });
    },
    after: () => cfgMerge({ fnIds: CFG.fnIds }),
    run: async (db, w, r) => {
      const id = bookingId(r), path = 'functions/' + id;
      const before = (await getDocFromServer(D(db, path))).data(), t = Date.now();
      const saved = { ...before, notes: 'Put the small platters aside', st: false, gu: false, v: before.v + 1, upd: t, by: w,
        stockAt: Math.max(before.stockAt || 0, before.canAt) };
      // The ordinary Save builds a fresh document. The Restore marker belongs to the history copy only.
      delete saved.removed;
      functionModel.derive(saved);
      saved.effects = functionModel.effects(saved, id);
      const what = functionModel.changes(before, saved).join('; ');
      saved.chg = [{ at: t, by: w, what }, ...before.chg].slice(0, 8);
      return W(r, [['set', path, saved], ['set', `${path}/hist/${before.v}`, { was: before, at: t, what }]]);
    }
  });
}

row('js/deliveries.js save(): a delivery receipt', { ok: ALL, asks: ALL,
  run: (db, w, r) => { const by = w || 'owner'; return W(r, [['set', 'deliveries/' + MINE(r), { day: TODAY, receivedAt: Date.now() - 60000, recordedAt: Date.now(), supplier: 'Valley Veg', chilled: 4, frozen: -18, note: '', receivedBy: NAME[r] || 'Admin', receivedById: by, by }]]); } });

// the book: a merge onto book/index or book/matches that another sign-in wrote last, with the public copies (#398)
async function lastWriter(by, extra) {
  let idx, mt;
  await off(async a => { idx = (await getDoc(doc(a, at('book/index')))).data(); mt = (await getDoc(doc(a, at('book/matches')))).data(); });
  await put(Object.assign({ 'book/index': Object.assign({}, idx, { by }), '/publicBook/index': Object.assign({}, idx, { by }),
    'book/matches': Object.assign({}, mt, { by }), '/publicBook/matches': Object.assign({}, mt, { by }) }, extra || {}));
}
async function serverRec(p) { let v = null; await off(async a => { const s = await getDoc(doc(a, at(p))); v = s.exists() ? s.data() : null; }); return v; }
// save() in js/manage.js: the recipe, book/index merged with its version, the version before kept
async function saveRecipe(r, id) {
  const cur = await serverRec('recipes/' + id), v = (cur ? cur.v : 0) + 1, t = Date.now();
  const ops = [['set', 'recipes/' + id, recipe(id, v, undefined, { upd: t })], ['set', 'book/index', { r: { [id]: v }, upd: t }, true]];
  if (cur) { const was = {}; ['r', 'v', 'upd', 'by', 'src', 'base', 'removed', 'off'].forEach(k => { if (cur[k] !== undefined) was[k] = cur[k]; }); ops.push(['set', `recipes/${id}/hist/${cur.v}`, { was, at: t }]); }
  return W(r, ops);
}
const rxPrep = by => async r => { const id = 'rx-' + r; await lastWriter(by, { ['recipes/' + id]: recipe(id, 1, by), ['/publicRecipes/' + id]: recipe(id, 1, by), [`recipes/${id}/hist/1`]: null }); await bumpIndex(id, 1); };
async function bumpIndex(id, v) { const idx = await serverRec('book/index'); idx.r[id] = v; await put({ 'book/index': idx, '/publicBook/index': idx }); }
row('js/manage.js save(): change a recipe after a sous chef saved last (book/index by Sam)', { ok: CHEFS, asks: CHEFS, prep: rxPrep('sam'), run: (db, w, r) => saveRecipe(r, 'rx-' + r) });
row('js/manage.js save(): change a recipe after the Google device saved last (book/index by nobody)', { ok: CHEFS, asks: CHEFS, prep: rxPrep(''), run: (db, w, r) => saveRecipe(r, 'rx-' + r) });
row('js/manage.js save(): a new recipe after a sous chef saved last', { ok: CHEFS, asks: CHEFS,
  prep: r => lastWriter('sam', { ['recipes/new-' + r]: null, ['/publicRecipes/new-' + r]: null }), run: (db, w, r) => saveRecipe(r, 'new-' + r) });
// commit() in js/draw.js: the drawing, the recipe's link (patchRecipe()), book/index merged, and the picks (book/matches,
// from LK_SMART.pendingOps(): teach() in js/smart.js only queues a pick, so the picks are only ever sent in this batch)
row('js/draw.js commit(): a new drawing with the recipe link and the picks (pendingOps()), after a sous chef saved last', { ok: CHEFS, asks: CHEFS,
  prep: async r => { const id = 'dr-' + r; await lastWriter('sam', { ['recipes/' + id]: recipe(id, 1, 'sam'), ['/publicRecipes/' + id]: recipe(id, 1, 'sam'), [`recipes/${id}/hist/1`]: null, [`drawings/${id}-plate`]: null, [`/publicDrawings/${id}-plate`]: null }); await bumpIndex(id, 1); },
  run: async (db, w, r) => { const id = 'dr-' + r, did = id + '-plate', t = Date.now(), rc = await serverRec('recipes/' + id), rv = rc.v + 1;
    const was = {}; ['r', 'v', 'upd', 'by', 'src', 'base', 'removed', 'off'].forEach(k => { if (rc[k] !== undefined) was[k] = rc[k]; });
    const rec = recipe(id, rv, undefined, { r: Object.assign({}, rc.r, { art: '@' + did }), upd: t });
    return W(r, [['set', 'drawings/' + did, drawing(id, 1)], ['set', 'recipes/' + id, rec], ['set', `recipes/${id}/hist/${rc.v}`, { was, at: t }],
      ['set', 'book/index', { d: { [did]: 1 }, r: { [id]: rv }, upd: t }, true], ['set', 'book/matches', { m: { ['leek-' + r]: 'leek-1' }, upd: t }, true]]); } });
row('js/draw.js saveTemplate(), savePiece(), saveWare(): drawtpl and drawlib', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => W(r, [['set', 'drawtpl/' + MINE(r), { name: 'Round plate', slot: 'plate', surf: {}, els: [], defs: '{}', vb: '-110 -110 220 220', svgS: '', svgF: '', v: 1, upd: Date.now(), removed: false }],
    ['set', 'drawlib/' + MINE(r), { type: 'surf', name: 'Board ' + r, p: {}, v: 1, upd: Date.now(), removed: false }]]) });

/* ---------- admin proofreader: the page's exact server reads and atomic writes ---------- */
row('js/prep.js proofAdapter.history(): newest private corrections from the server', { ok: GOOGLE, asks: GOOGLE,
  run: db => getDocsFromServer(query(C(db, 'proofHistory'), orderBy('at', 'desc'), limit(100))) });
row('js/prep.js proofWord(): current shared word config from the server before Save', { ok: KITCHEN, asks: GOOGLE,
  run: db => getDocFromServer(D(db, 'config/main')) });
for (const source of ['prep', 'orders']) {
  const kind = source === 'prep' ? 'p' : 'o', path = source === 'prep' ? `days/${TODAY}/items/proof-line` : `orders/${TODAY}/lines/proof-line`;
  const value = source === 'prep' ? line({ text: 'Cut brine', orig: 'cut brie' }) : { ...line({ text: 'Buy brine', orig: 'buy brie' }), recipes: [], ordered: false };
  row('js/prep.js proofSave(): ' + source + ' wording read from the server before Save', { ok: KITCHEN, asks: GOOGLE,
    prep: () => put({ [path]: value }), run: db => getDocFromServer(D(db, path)) });
  row('js/prep.js proofSave(): ' + source + ' repair, private audit and pastEdit stamp in one W() batch', { ok: GOOGLE, asks: GOOGLE,
    prep: r => put({ [path]: value, ['proofHistory/proof-' + source + '-' + r]: null }),
    run: (db, w, r) => {
      const event = 'proof-' + source + '-' + r;
      return W(r, [['upd', path, { text: value.orig, [source === 'prep' ? 'recipe' : 'recipes']: source === 'prep' ? '' : [], proofV: 1, proofEvent: event }],
        ['set', 'proofHistory/' + event, { kind: 'line', action: 'restore', source, day: TODAY, recordId: 'proof-line', before: value.text, after: value.orig, original: value.orig, v: 1, at: NOW }],
        ['set', 'config/main', { pastEdit: { [kind]: NOW } }, true]]);
    } });
}
row('js/prep.js proofWord(): protected word config and private audit in one W() batch', { ok: GOOGLE, asks: GOOGLE,
  prep: r => put({ 'config/main': CFG, ['proofHistory/proof-word-' + r]: null }), after: () => put({ 'config/main': CFG }),
  run: (db, w, r) => W(r, [['set', 'config/main', { proofWords: ['brie'], proofV: 1, proofEvent: 'proof-word-' + r }, true],
    ['set', 'proofHistory/proof-word-' + r, { kind: 'word', action: 'keep', word: 'brie', v: 1, at: NOW }]]) });

/* ---------- the error log (11 Dec 2026, docs/error-log.md): a send from any PIN session, the admin's read and marks ---------- */
const ERR_ID = TODAY + '_a1b2c3d4e5f6';
const errRecord = r => ({ day: TODAY, fp: 'a1b2c3d4e5f6', kind: 'error', msg: 'TypeError: x is undefined', src: 'js/prep.js:120:4', stack: 'at draw (js/prep.js:120:4)',
  page: '#/prep', ver: '2026-12-11 15:05', dev: 'iPhone Safari 18 app', role: 'staff', n: increment(1), last: NOW, done: false });
row('js/prep.js errSend(): one merged record per error per day, n as an increment', { ok: PINS, asks: PINS,
  prep: () => put({ ['errors/' + ERR_ID]: null }), run: (db, w, r) => W(r, [['set', 'errors/' + ERR_ID, errRecord(r), true]]) });
row('js/prep.js errSend(): a repeat of an error marked fixed opens it again', { ok: PINS, asks: PINS,
  prep: () => put({ ['errors/' + ERR_ID]: { ...errRecord(), n: 4, done: true, doneAt: NOW - DAY, doneBy: 'kit', by: 'ann' } }),
  run: (db, w, r) => W(r, [['set', 'errors/' + ERR_ID, errRecord(r), true]]) });
row('js/prep.js errAdapter().list(): the last 14 days, newest first, at most 300', { ok: GOOGLE, asks: GOOGLE,
  run: db => getDocsFromServer(query(C(db, 'errors'), where('day', '>=', PAST), orderBy('day', 'desc'), limit(300))) });
row('js/prep.js errAdapter().mark(): Mark fixed and Open again', { ok: GOOGLE, asks: GOOGLE,
  prep: () => put({ ['errors/' + ERR_ID]: { ...errRecord(), n: 4, by: 'ann' } }),
  run: (db, w, r) => W(r, [['upd', 'errors/' + ERR_ID, { done: true, doneAt: NOW, doneBy: 'kit' }]]) });

/* ---------- cleaning: on-open server reads and versioned W() writes ---------- */
const CLEAN_OPEN = 253402178400000;
const cleanTask = (id, x = {}) => ({ root: id, prev: '', next: '', text: 'Test shelf clean', area: 'Shelves', section: 'larder', sectionName: 'Larder',
  shared: false, dows: [0, 1, 2, 3, 4, 5, 6], guide: '', from: MIDNIGHT, until: CLEAN_OPEN, at: Date.now(), by: 'sam', ...x });
const cleanDone = (id, who, name, x = {}) => ({ day: TODAY, task: id, version: 1, done: true, doneAt: Date.now(), doneById: who,
  doneBy: name, workerId: who, worker: name, by: who, ...x });
row('js/prep.js cleaningLoad(): current task revisions, bounded once-on-open query', { ok: KITCHEN, asks: KITCHEN,
  run: db => getDocsFromServer(query(C(db, 'cleaningTasks'), where('until', '>', MIDNIGHT), limit(501))) });
row('js/prep.js cleaningLoad(): current day completions, bounded once-on-open query', { ok: KITCHEN, asks: CREW,
  run: db => getDocsFromServer(query(C(db, 'cleaningDone'), where('day', '==', TODAY), limit(2001))) });
row('js/prep.js cleaningLoad(): today\'s carried list, one server read on open (the client follows the rules)', { ok: KITCHEN, asks: CREW,
  prep: () => put({ ['cleaningCarry/' + TODAY]: { day: TODAY, c: {}, at: NOW } }),
  run: db => getDocFromServer(D(db, 'cleaningCarry/' + TODAY)) });
row('js/prep.js cleaningLoad(): chef weekly completion range, one bounded server query', { ok: CHEFS, asks: CHEFS,
  run: db => getDocsFromServer(query(C(db, 'cleaningDone'), where('day', '>=', PAST), where('day', '<=', TMW), limit(2001))) });
row('js/prep.js cleaningSave(): retry reads the generated revision from the server after a lost acknowledgement', { ok: KITCHEN, asks: CHEFS,
  prep: r => put({ ['cleaningTasks/clean-save-retry-' + r]: cleanTask('clean-save-retry-' + r) }),
  run: (db, w, r) => getDocFromServer(D(db, 'cleaningTasks/clean-save-retry-' + r)) });
row('js/prep.js cleaningSave(): chef creates a schedule starting today', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => W(r, [['set', 'cleaningTasks/clean-new-' + r, cleanTask('clean-new-' + r, { by: w })]]) });
row('js/prep.js cleaningSave(): a new job and its weight and kind in one batch (step 4c), merged into the weights record', { ok: CHEFS, asks: CHEFS,
  prep: () => put({ 'cleaningPlan/main': { v: 1, w: { seed: 2 }, at: NOW, by: 'kit' } }),
  run: (db, w, r) => W(r, [['set', 'cleaningTasks/clean-wnew-' + r, cleanTask('clean-wnew-' + r, { by: w, dows: [1] })],
    ['set', 'cleaningPlan/main', { v: 1, w: { ['clean-wnew-' + r]: 2 }, k: { ['clean-wnew-' + r]: 'Fridges' }, at: Date.now() }, true]]) });
row('js/prep.js cleaningSave(): chef replaces a schedule tomorrow in one batch', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['cleaningTasks/clean-old-' + r]: cleanTask('clean-old-' + r), ['cleaningTasks/clean-next-' + r]: null }),
  run: (db, w, r) => W(r, [['upd', 'cleaningTasks/clean-old-' + r, { until: MIDNIGHT + DAY, next: 'clean-next-' + r }],
    ['set', 'cleaningTasks/clean-next-' + r, cleanTask('clean-old-' + r, { prev: 'clean-old-' + r, from: MIDNIGHT + DAY, by: w })]]) });
// Repeat on the ticked days instead (head chef, 16 Dec 2026: the grill drip tray every night): the old revision had a
// two-day repeat, the new one from tomorrow has none
const dripPlan = x => ({ template: 'pd-grill-03', method: 'Every night take out the drip tray, clean it and hose it down.', responsibility: 'Grill', checks: ['Grill drip trays changed', 'No aluminium foil used'], timing: 'close', verification: false, verifiers: [], review: '', ...x });
row('js/prep.js cleaningSave(): a chef takes a two-day repeat off, the job is on its ticked days from tomorrow', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['cleaningTasks/clean-rep-' + r]: cleanTask('clean-rep-' + r, { plan: dripPlan({ repeat: { days: 2, anchor: TODAY } }) }), ['cleaningTasks/clean-rep-n-' + r]: null }),
  run: (db, w, r) => W(r, [['upd', 'cleaningTasks/clean-rep-' + r, { until: MIDNIGHT + DAY, next: 'clean-rep-n-' + r }],
    ['set', 'cleaningTasks/clean-rep-n-' + r, cleanTask('clean-rep-' + r, { prev: 'clean-rep-' + r, from: MIDNIGHT + DAY, by: w, plan: dripPlan() })]]) });
row('js/prep.js cleaningMoves(): Suggest the days saves 5 jobs in one batch, each replaced from tomorrow', { ok: CHEFS, asks: CHEFS,
  prep: r => { const m = {}; for (let i = 0; i < 5; i++) { m['cleaningTasks/mv-old-' + i + '-' + r] = cleanTask('mv-old-' + i + '-' + r, { dows: [2] }); m['cleaningTasks/mv-new-' + i + '-' + r] = null; } return put(m); },
  run: (db, w, r) => W(r, [0, 1, 2, 3, 4].flatMap(i => [['upd', 'cleaningTasks/mv-old-' + i + '-' + r, { until: MIDNIGHT + DAY, next: 'mv-new-' + i + '-' + r }],
    ['set', 'cleaningTasks/mv-new-' + i + '-' + r, cleanTask('mv-old-' + i + '-' + r, { prev: 'mv-old-' + i + '-' + r, dows: [3], from: MIDNIGHT + DAY, by: w })]])) });
row('js/prep.js cleaningMoves(): Send again reads a remembered new revision from the server after a lost answer', { ok: KITCHEN, asks: CHEFS,
  prep: r => put({ ['cleaningTasks/mv-lost-' + r]: cleanTask('mv-lost-' + r) }),
  run: (db, w, r) => getDocFromServer(D(db, 'cleaningTasks/mv-lost-' + r)) });
row('js/prep.js cleaningPlanRead(): a chef reads the weights once when the list opens', { ok: CHEFS, asks: CHEFS,
  prep: () => put({ 'cleaningPlan/main': { v: 1, w: { seed: 2 }, at: NOW, by: 'kit' } }),
  run: db => getDocFromServer(D(db, 'cleaningPlan/main')) });
row('js/prep.js cleaningPlanSave(): a chef saves weights and kinds, merged into the one record', { ok: CHEFS, asks: CHEFS,
  run: (db, w, r) => W(r, [['set', 'cleaningPlan/main', { v: 1, w: { ['job-' + r]: 2 }, k: { ['job-' + r]: 'Shelves' }, at: Date.now() }, true]]) });
row('js/prep.js cleaningPlanSave(): what each day takes, saved whole by a chef (head chef, sous chefs, the admin)', { ok: CHEFS, asks: CHEFS,
  prep: () => put({ 'cleaningPlan/main': { v: 1, w: { seed: 2 }, d: [1, 1, 1, 1, 1, 1, 1], at: NOW, by: 'kit' } }),
  run: (db, w, r) => W(r, [['set', 'cleaningPlan/main', { v: 1, d: [3, 3, 2, 3, 3, 1, 1], at: Date.now() }, true]]) });
row('js/prep.js cleaningArchive(): chef archives a schedule from tomorrow', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['cleaningTasks/clean-archive-' + r]: cleanTask('clean-archive-' + r) }),
  run: (db, w, r) => W(r, [['upd', 'cleaningTasks/clean-archive-' + r, { until: MIDNIGHT + DAY, next: '' }]]) });
row('js/prep.js cleaningTick(): tick an occurrence with recorder and worker', { ok: TICKS, asks: TICKS,
  prep: r => put({ ['cleaningTasks/clean-tick-' + r]: cleanTask('clean-tick-' + r), [`cleaningDone/${TODAY}_clean-tick-${r}`]: null }),
  run: (db, w, r) => W(r, [['set', `cleaningDone/${TODAY}_clean-tick-${r}`, cleanDone('clean-tick-' + r, w, NAME[r])]]) });
row('js/prep.js cleaningTick(): shared screen reports another active worker', { ok: ['ownkit', 'tab'], asks: ['ownkit', 'tab'],
  prep: r => put({ ['cleaningTasks/clean-worker-' + r]: cleanTask('clean-worker-' + r), [`cleaningDone/${TODAY}_clean-worker-${r}`]: null }),
  run: (db, w, r) => W(r, [['set', `cleaningDone/${TODAY}_clean-worker-${r}`, cleanDone('clean-worker-' + r, w, NAME[r], { workerId: 'vic', worker: 'Vic' })]]) });
row('js/prep.js cleaningUndo(): recorder Undo preserves the cycle audit and advances version', { ok: TICKS, asks: TICKS,
  prep: (r, w) => put({ ['cleaningTasks/clean-undo-' + r]: cleanTask('clean-undo-' + r), [`cleaningDone/${TODAY}_clean-undo-${r}`]: cleanDone('clean-undo-' + r, w, NAME[r]) }),
  run: (db, w, r) => W(r, [['upd', `cleaningDone/${TODAY}_clean-undo-${r}`, { done: false, version: 2 }]]) });

const cleanPlan = x => ({ template: '', method: 'Clean and dry.', responsibility: 'Kitchen team', checks: ['Clean', 'Dry'], timing: 'daily', verification: false, verifiers: [], review: '', ...x });
const cleanState = (task, by, x = {}) => ({ day: TODAY, task, version: 1, done: false, doneAt: 0, doneById: '', doneBy: '', workerId: '', worker: '', by,
  flow: { slot: 'daily', kind: 'daily', status: 'pending', checked: [], note: '', verifiedBy: '', verifiedAt: 0 }, ...x });
const cleanOccurrence = d => d.day + '_' + d.task + '__' + d.flow.slot;
function cleanAction(role, d, action) {
  const occurrence = cleanOccurrence(d);
  return W(role, [['set', 'cleaningDone/' + occurrence, d], ['set', 'cleaningActions/' + occurrence + '_v' + d.version,
    { day: d.day, task: d.task, occurrence, version: d.version, action, at: serverTimestamp(), by: d.by, snapshot: d }]]);
}
row('js/prep.js cleaningAct(): explicit lost-ack retry reads its exact current occurrence', { ok: KITCHEN, asks: TICKS,
  prep: (r, w) => { const d = cleanState('clean-act-retry-' + r, w); return put({ ['cleaningDone/' + cleanOccurrence(d)]: d }); },
  run: (db, w, r) => getDocFromServer(D(db, 'cleaningDone/' + TODAY + '_clean-act-retry-' + r + '__daily')) });
row('js/prep.js cleaningAct(): an advanced retry confirms the exact immutable accepted action', { ok: KITCHEN, asks: TICKS,
  prep: (r, w) => { const d = cleanState('clean-audit-retry-' + r, w), occurrence = cleanOccurrence(d); return put({ ['cleaningActions/' + occurrence + '_v1']:
    { day: TODAY, task: d.task, occurrence, version: 1, action: 'save', at: Timestamp.fromMillis(NOW), by: w, snapshot: d } }); },
  run: (db, w, r) => getDocFromServer(D(db, 'cleaningActions/' + TODAY + '_clean-audit-retry-' + r + '__daily_v1')) });
row('js/prep.js exportAll(): full immutable Cleaning audit collection for the owner backup', { ok: CHEFS, asks: GOOGLE,
  run: db => getDocs(C(db, 'cleaningActions')) });
row('js/prep.js cleaningImport(): explicit bounded query includes archived roots', { ok: KITCHEN, asks: CHEFS,
  run: db => getDocsFromServer(query(C(db, 'cleaningTasks'), limit(501))) });
row('js/prep.js cleaningImport(): deterministic checked task is created by a chef', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['cleaningTasks/clean-template-fixture-' + r]: null }),
  run: (db, w, r) => W(r, [['set', 'cleaningTasks/clean-template-fixture-' + r, cleanTask('clean-template-fixture-' + r, { by: w, plan: cleanPlan({ template: 'fixture-' + r }) })]]) });
// Section cleaning (25 Nov 2026): one Load batch holds a job saved to a kitchen section, a 28-day job with no first date
// yet (never due until a chef sets it) and a shared job that names two sections. A second Load finds the ids and writes
// nothing, so only the first write is a shape the rules see.
row('js/prep.js cleaningImport(): section cleaning, a section job, an undated 28-day job and a shared job in one batch', { ok: CHEFS, asks: CHEFS,
  prep: r => put({ ['cleaningTasks/clean-template-sc-a-' + r]: null, ['cleaningTasks/clean-template-sc-b-' + r]: null, ['cleaningTasks/clean-template-sc-c-' + r]: null }),
  run: (db, w, r) => W(r, [
    ['set', 'cleaningTasks/clean-template-sc-a-' + r, cleanTask('clean-template-sc-a-' + r, { by: w, dows: [1], plan: cleanPlan({ template: 'sc-a-' + r, method: '', checks: [] }) })],
    ['set', 'cleaningTasks/clean-template-sc-b-' + r, cleanTask('clean-template-sc-b-' + r, { by: w, plan: cleanPlan({ template: 'sc-b-' + r, method: '', checks: [], repeat: { days: 28, anchor: '' } }) })],
    ['set', 'cleaningTasks/clean-template-sc-c-' + r, cleanTask('clean-template-sc-c-' + r, { by: w, section: '', sectionName: '', shared: true, dows: [3], plan: cleanPlan({ template: 'sc-c-' + r, checks: [], responsibility: 'Grill and Pans', review: 'Set one responsible section.' }) })]]) });
for (const action of ['save', 'block', 'perform']) {
  row('js/prep.js cleaningAct(): ' + action + ' occurrence and immutable server-stamped audit atomically', { ok: TICKS, asks: TICKS,
    prep: r => put({ ['cleaningTasks/clean-flow-' + action + '-' + r]: cleanTask('clean-flow-' + action + '-' + r, { plan: cleanPlan() }) }),
    run: (db, w, r) => {
      const d = cleanState('clean-flow-' + action + '-' + r, w);
      if (action === 'block') d.flow = { ...d.flow, status: 'blocked', note: 'Equipment in use.' };
      if (action === 'perform') Object.assign(d, { done: true, doneAt: Date.now(), doneById: w, doneBy: NAME[r], workerId: w, worker: NAME[r], flow: { ...d.flow, checked: ['Clean', 'Dry'], status: 'complete' } });
      return cleanAction(r, d, action);
    } });
}
const cleanVerifyStates = {};
row('js/prep.js cleaningAct(): only the explicitly mapped second checker verifies a saved performance', { ok: ['sam'], asks: ['sam'],
  prep: r => {
    const id = 'clean-verify-' + r, d = cleanState(id, 'ann', { doneAt: Date.now(), doneById: 'ann', doneBy: 'Ann', workerId: 'ann', worker: 'Ann',
      flow: { slot: 'daily', kind: 'daily', status: 'awaiting', checked: ['Clean', 'Dry'], note: '', verifiedBy: '', verifiedAt: 0 } });
    cleanVerifyStates[r] = d;
    return put({ ['cleaningTasks/' + id]: cleanTask(id, { plan: cleanPlan({ verification: true, verifiers: ['sam'] }) }), ['cleaningDone/' + cleanOccurrence(d)]: d });
  }, run: (db, w, r) => {
    const d = { ...cleanVerifyStates[r], by: w, version: 2, done: true,
      flow: { slot: 'daily', kind: 'daily', status: 'complete', checked: ['Clean', 'Dry'], note: '', verifiedBy: w, verifiedAt: Date.now() } };
    return cleanAction(r, d, 'verify');
  } });
row('js/prep.js cleaningAct(): recorder reopens their recent occurrence with a reason and immutable audit', { ok: TICKS, asks: TICKS,
  prep: (r, w) => {
    const id = 'clean-reopen-' + r, d = cleanState(id, w, { done: true, doneAt: Date.now(), doneById: w, doneBy: NAME[r], workerId: w, worker: NAME[r],
      flow: { slot: 'daily', kind: 'daily', status: 'complete', checked: ['Clean', 'Dry'], note: '', verifiedBy: '', verifiedAt: 0 } });
    return put({ ['cleaningTasks/' + id]: cleanTask(id, { plan: cleanPlan() }), ['cleaningDone/' + cleanOccurrence(d)]: d });
  }, run: (db, w, r) => { const d = cleanState('clean-reopen-' + r, w, { version: 2 }); d.flow.note = 'Ticked the wrong job.'; return cleanAction(r, d, 'reopen'); } });

// The existing admin Save writes both documents atomically; changing Cleaning preserves the other page switches.
for (const enabled of [true, false]) {
  const see = { guides: true, pings: false, minutes: true, cleaning: enabled };
  row('js/prep.js adminSave()/saveConfig(): turn Cleaning ' + (enabled ? 'on' : 'off') + ' with the other staffSee settings preserved', { ok: GOOGLE, asks: GOOGLE,
    prep: () => put({ 'config/main': { ...CFG, staffSee: { ...see, cleaning: !enabled } } }),
    after: () => put({ 'config/main': CFG, 'login/roster': ROSTER }),
    run: async db => {
      const b = writeBatch(db);
      b.set(D(db, 'config/main'), { ...CFG, staffSee: see, updated: Date.now(), updatedBy: 'Head chef' });
      b.set(D(db, 'login/roster'), ROSTER);
      await b.commit();
      const saved = (await getDocFromServer(D(db, 'config/main'))).data().staffSee;
      if (!Object.keys(see).every(key => saved[key] === see[key]) || Object.keys(saved).length !== Object.keys(see).length) throw new Error('Saved page switches changed');
    } });
}
for (const [state, staffSee] of [['off', { ...CFG.staffSee, cleaning: false }], ['missing', { guides: true, pings: true, minutes: true }]]) {
  const release = { prep: () => put({ 'config/main': { ...CFG, staffSee } }), after: () => put({ 'config/main': CFG }) };
  row('js/prep.js cleaningLoad(): task query while release is ' + state, { ...release, ok: CHEFS, asks: CHEFS,
    run: db => getDocsFromServer(query(C(db, 'cleaningTasks'), where('until', '>', MIDNIGHT), limit(501))) });
  row('js/prep.js cleaningLoad(): current completion query while release is ' + state, { ...release, ok: CHEFS, asks: [],
    run: db => getDocsFromServer(query(C(db, 'cleaningDone'), where('day', '==', TODAY), limit(2001))) });
  row('js/prep.js cleaningLoad(): chef weekly completion query while release is ' + state, { ...release, ok: CHEFS, asks: CHEFS,
    run: db => getDocsFromServer(query(C(db, 'cleaningDone'), where('day', '>=', PAST), where('day', '<=', TMW), limit(2001))) });
  row('js/prep.js cleaningSave(): retry reads generated revision while release is ' + state, { ...release, ok: CHEFS, asks: CHEFS,
    prep: async r => { await release.prep(); await put({ ['cleaningTasks/clean-release-save-' + r]: cleanTask('clean-release-save-' + r) }); },
    run: (db, w, r) => getDocFromServer(D(db, 'cleaningTasks/clean-release-save-' + r)) });
  row('js/prep.js cleaningSave(): chef prepares schedule while release is ' + state, { ...release, ok: CHEFS, asks: CHEFS,
    run: (db, w, r) => W(r, [['set', 'cleaningTasks/clean-release-new-' + state + '-' + r, cleanTask('clean-release-new-' + state + '-' + r, { by: w })]]) });
  row('js/prep.js cleaningTick(): only chefs record completion while release is ' + state, { ...release, ok: CHEFS, asks: CHEFS,
    prep: async r => { await release.prep(); await put({ ['cleaningTasks/clean-release-tick-' + r]: cleanTask('clean-release-tick-' + r), [`cleaningDone/${TODAY}_clean-release-tick-${r}`]: null }); },
    run: (db, w, r) => W(r, [['set', `cleaningDone/${TODAY}_clean-release-tick-${r}`, cleanDone('clean-release-tick-' + r, w, NAME[r])]]) });
  row('js/prep.js cleaningUndo(): only chefs Undo their completion while release is ' + state, { ...release, ok: CHEFS, asks: CHEFS,
    prep: async (r, w) => { await release.prep(); await put({ ['cleaningTasks/clean-release-undo-' + r]: cleanTask('clean-release-undo-' + r), [`cleaningDone/${TODAY}_clean-release-undo-${r}`]: cleanDone('clean-release-undo-' + r, w, NAME[r]) }); },
    run: (db, w, r) => W(r, [['upd', `cleaningDone/${TODAY}_clean-release-undo-${r}`, { done: false, version: 2 }]]) });
}

/* ---------- a person's PIN reset while their book is open (r2-1-2) ----------
   The owner's Reset PIN deletes pinset/<id>; the person's running config/main listener is refused at once, which is
   right. login/roster still opens, so the page can tell this from a wrong kitchen PIN. Kept last: it takes PINs away. */
const resetPrep = (r, w) => w ? put({ ['pinset/' + w]: null }) : Promise.resolve();
const resetBack = (r, w) => w ? put({ ['pinset/' + w]: { at: 1 } }) : Promise.resolve();
row('js/prep.js connect(): config/main listener once my PIN is reset (Reset PIN, Stopped working here)', { ok: [], asks: [],
  prep: resetPrep, after: resetBack, run: db => listen(D(db, 'config/main')) });
row('js/prep.js connect(): login/roster once my PIN is reset (what the page falls back to)', { ok: ALL, asks: KPINS,
  prep: resetPrep, after: resetBack, run: db => getDoc(D(db, 'login/roster')) });
// Sign out and the idle lock end this phone's session (put back after, so each sign-in starts the same)
row('js/prep.js signOutPerson(): this phone\'s session deleted', { ok: ALL, asks: PINS,
  after: r => r === 'owner' ? Promise.resolve() : put({ ['sessions/' + UID[r]]: seed['sessions/' + UID[r]] }), run: (db, w, r) => deleteDoc(D(db, 'sessions/' + UID[r])) });

/* ---------- a fresh PIN or a name tap starts with no admin grant (31 Dec 2026, docs/device-sessions.md) ----------
   sessWrite() opens the session and takes this device's own grant off in one batch, whoever signs in and whether a grant
   is there or not. The batch gives nobody a grant and never touches another device's. */
const FRESH_HASH = 'b'.repeat(64);
const freshSession = (w, mode) => ({ by: w, pinAt: 1, exp: nextFour(Date.now()), at: serverTimestamp(), issuedAt: serverTimestamp(), mode, v: 2 });
// left over from an earlier unlock, or none; the person's PIN typed on this device a moment ago; no pass
const freshPrep = left => async (r, w) => put({ ['staffpins/' + w]: { hash: FRESH_HASH }, ['tries/' + w]: { tok: FRESH_HASH, uid: UID[r], at: Timestamp.now() },
  ['adminDevices/' + UID[r]]: left ? adminGrant(dailySession('kit', { at: Date.now() - 5 * MIN })) : null });
// a cook's pass from earlier in this shift, and no fresh PIN. Functions only never gets one (shift-pass.test.mjs)
const passPrep = left => async (r, w) => { await freshPrep(left)(r, w); await put({ ['tries/' + w]: null, ['sessions/' + UID[r]]: null,
  [`sessions/${UID[r]}/passes/${w}`]: r === 'fay' ? null : { by: w, pinAt: 1, at: Timestamp.now(), exp: nextFour(Date.now()), v: 1 } }); };
const freshAfter = async (r, w) => put({ ['staffpins/' + w]: seed['staffpins/' + w] || null, ['tries/' + w]: null, [`sessions/${UID[r]}/passes/${w}`]: null, 'adminDevices/u-other': null,
  ['sessions/' + UID[r]]: seed['sessions/' + UID[r]], ['adminDevices/' + UID[r]]: GOOGLE.includes(r) ? adminGrant(seed['sessions/' + UID[r]]) : null });
const openFresh = (mode, more) => async (db, w, r) => { const b = writeBatch(db); b.set(D(db, 'sessions/' + UID[r]), freshSession(w, mode)); if (more) more(b, db, w, r); else b.delete(D(db, 'adminDevices/' + UID[r])); await b.commit(); };
for (const left of [true, false]) {
  const say = left ? 'a grant left from an earlier unlock' : 'no grant there';
  for (const mode of ['personal', 'shared']) row('js/prep.js sessTry(): a fresh PIN opens a ' + mode + ' session and takes this device\'s own grant off, ' + say, { ok: ALL, asks: PINS,
    prep: freshPrep(left), after: freshAfter, run: openFresh(mode) });
  row('js/prep.js shiftOpen(): a name tap does the same with a shift pass, ' + say + ' (cooks only)', { ok: CREW, asks: ['tab'],
    prep: passPrep(left), after: freshAfter, run: openFresh('shared') });
  row('js/prep.js dropGoogle(): this device\'s own grant deleted when Google is signed out here, ' + say, { ok: ALL, asks: GOOGLE,
    prep: freshPrep(left), after: freshAfter, run: (db, w, r) => deleteDoc(D(db, 'adminDevices/' + UID[r])) });
}
row('the same batch with another device\'s grant', { ok: [], asks: [],
  prep: async (r, w) => { await freshPrep(true)(r, w); await put({ 'adminDevices/u-other': adminGrant(dailySession('kit')) }); }, after: freshAfter,
  run: openFresh('personal', (b, db) => b.delete(D(db, 'adminDevices/u-other'))) });
row('the same batch writing a grant instead', { ok: [], asks: [], prep: freshPrep(true), after: freshAfter,
  run: openFresh('personal', (b, db, w, r) => b.set(D(db, 'adminDevices/' + UID[r]), Object.assign(adminGrant(dailySession(w)), { issuedAt: serverTimestamp(), at: serverTimestamp() }))) });
row('the same batch with no PIN typed', { ok: [], asks: [],
  prep: async (r, w) => { await freshPrep(true)(r, w); await put({ ['tries/' + w]: null }); }, after: freshAfter, run: openFresh('personal') });


/* ---------- run ---------- */
const realEnv = env, realDB = { ...DB };
let coolingEnv = null, coolingMode = false;
async function useCoolingClock(enabled) {
  if (enabled === coolingMode) return;
  coolingMode = enabled;
  if (!enabled) { env = realEnv; Object.assign(DB, realDB); return; }
  const pinnedRules = rules.replaceAll('request.time', 'timestamp.value("' + new Date(COOL_NOW).toISOString() + '")');
  coolingEnv = await initializeTestEnvironment({ projectId: 'demo-client-shapes-cooling', firestore: { rules: pinnedRules } });
  env = coolingEnv;
  await env.clearFirestore();
  for (const r of ALL) DB[r] = anonContext(env, UID[r]).firestore();
  const fixture = { 'config/main': CFG, 'login/roster': ROSTER, 'config/admins': { x: 1 } };
  for (const id of IDS) fixture['pinset/' + id] = { at: 1 };
  for (const r of PINS) fixture['sessions/' + UID[r]] = dailySession(WHO[r], { at: COOL_NOW, mode: r === 'ownkit' || r === 'tab' ? 'shared' : 'personal' });
  await put(fixture);
  for (const r of GOOGLE) await seedOwnerDevice(env, { uid: UID[r], headId: 'kit', at: COOL_NOW, mode: r === 'ownkit' ? 'shared' : 'personal' });
}
let fails = 0, cells = 0;
const known = [], grid = [];
const mark = ok => ok ? '+' : '.';
for (const [n, x] of ROWS.entries()) {
  await useCoolingClock(!!x.cooling);
  const k = x.known || null, kr = k ? (k.roles || []) : [], bad = [], got = {};
  for (const r of ALL) {
    const w = WHO[r];
    if (x.prep) await x.prep(r, w);
    let ok;
    try { await x.run(DB[r], w, r); ok = true; }
    catch (e) { if (e && e.code !== 'permission-denied') { bad.push(r + ' failed: ' + String(e.code || e.message).slice(0, 80)); ok = null; } else ok = false; }
    if (x.after) await x.after(r, w);
    got[r] = ok; cells++;
    // every cell is checked against the rules, known or not: a known mark excuses what a page asks for, never a change
    // in what the rules let through
    const want = x.ok.includes(r);
    if (ok !== null && ok !== want) bad.push(r + (want ? ' refused, the rules should let it through' : ' let through, the rules should refuse it'));
  }
  // the pages' needs: every sign-in whose page makes the call must be let through, unless the row is known for it
  const need = (x.asks || []).filter(r => !x.ok.includes(r) && !kr.includes(r));
  if (need.length) bad.push('the page asks for it as ' + need.join(', ') + ', but the row expects a refusal (a live bug: mark it known with its fix)');
  const line = ALL.map(r => r + mark(got[r]) + (got[r] === null || got[r] !== x.ok.includes(r) ? '!' : kr.includes(r) ? '~' : '')).join(' ');
  grid.push(String(n + 1).padStart(3) + ' ' + line + '  ' + x.label);
  if (bad.length) { fails++; console.log('FAIL ' + x.label + ': ' + bad.join('; ')); }
  else console.log('PASS ' + x.label);
  if (k) { known.push(x.label + ' [' + kr.join(', ') + '] ' + k.why + ' (' + k.pr + ')'); console.log('KNOWN ' + x.label + ' [' + kr.join(', ') + ']: ' + k.why + ' (' + k.pr + ')'); }
}
await env.cleanup();
if (coolingEnv) await coolingEnv.cleanup();
console.log('\nWho the rules let through (+) or refuse (.), in the order ' + ALL.join(', ') + '. ! is not as expected, ~ is a known mark:\n' + grid.join('\n'));
console.log('\nKnown (what the page needs there is not counted as a failure; what the rules do there still is):\n' + known.map(s => '- ' + s).join('\n'));
console.log('\n' + (fails ? fails + ' of ' + ROWS.length + ' client shape rows FAILED' : ROWS.length + ' client shape rows passed') + ' (' + cells + ' calls, ' + ALL.length + ' sign-ins, ' + known.length + ' known).');
if (fails) process.exit(1);
