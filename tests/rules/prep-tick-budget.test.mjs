/* A Prep tick stays inside Google's 1000 steps (31 Dec 2026, docs/rules-publication.md, The 1000 steps).
   Two ticks were refused and lost because the rule ran out of steps, not because the person may not tick: a head chef
   whose admin grant on this device no longer matched their PIN session, and a Functions line whose tick makes an expiry
   batch. The first part is those ticks, in a full-size kitchen. The rest is what a tick still may not do. Every refusal
   here must be a real answer: one that only ran out of steps fails the check. Made-up people and lines only.
   Last, the write that opens a session after a PIN or a name tap (docs/device-sessions.md, A fresh PIN starts clean): a
   refusal there would keep everyone out, so it is tried in the same full-size kitchen.
   RULES=<file> runs it against another rules file. */
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setLogLevel, Timestamp, writeBatch } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { anonContext, dailySession, adminGrant } from './device-auth-fixtures.mjs';

setLogLevel('silent');
const MIN = 60000, DAY = 86400000;
// The rows keep today's date and the rules read the real clock: near midnight, wait for it to pass.
const toMidnight = DAY - (Date.now() + 36000000) % DAY;
if (toMidnight < 2 * MIN) await new Promise(done => setTimeout(done, toMidnight + 1000));
const PIN = '0000', OWNER = 'headchef@test.local', K = `kitchens/${PIN}/`;
const rules = readFileSync(process.env.RULES || new URL('../../firestore.rules', import.meta.url), 'utf8')
  .replaceAll('KITCHEN_PIN', PIN).replaceAll('OWNER_EMAIL', OWNER).replaceAll('PLATFORM_EMAIL', OWNER).replaceAll('PLATFORM_ID', '');
const env = await initializeTestEnvironment({ projectId: 'demo-prep-tick-budget', firestore: { rules } });
await env.clearFirestore();
const NOW = Date.now(), kday = ms => new Date(ms + 36000000).toISOString().slice(0, 10);
const TODAY = kday(NOW), PAST = kday(NOW - 30 * DAY), LATER = kday(NOW + 5 * DAY);

/* ---------- a full-size kitchen: 80 people ---------- */
const NAME = { hd: 'Hedy', sam: 'Sam', bo: 'Bo', max: 'Max', tim: 'Tim', ada: 'Ada', vic: 'Vic', fay: 'Fay' };
const ids = Object.keys(NAME), crew = Array.from({ length: 80 - ids.length }, (_, i) => 'crew-' + i);
const config = headBooks => ({
  people: crew.concat(ids).map(id => ({ id, name: NAME[id] || 'Made-up ' + id, role: 'staff', active: true, add: true, tick: true, del: false })),
  headId: 'hd', staffIds: crew.concat(ids), sousIds: ['sam', 'hd'], pingIds: ['hd'], fnOnlyIds: ['fay'], fnIds: ['fay', 'max'].concat(headBooks ? ['hd'] : []),
  addIds: crew.concat(['hd', 'sam', 'bo', 'max', 'ada']), tickIds: crew.concat(['hd', 'sam', 'bo', 'max', 'tim']), delIds: ['hd', 'sam', 'max'],
  kitSecs: [{ id: 'pans', name: 'Pans', off: false }], pinOpen: {}
});
// a live session starts at NOW: the fixtures wait for 04:00 to pass, and a minute earlier could be yesterday's kitchen day
const session = (id, at = NOW) => dailySession(id, { at, pinAt: 9, mode: 'shared' });
const match = adminGrant(session('hd'));
const GRANTS = { none: null, matching: match,
  'from an earlier unlock': adminGrant(session('hd', NOW - 4 * MIN)), 'from yesterday': adminGrant(session('hd', NOW - DAY)),
  'from before a PIN reset': { ...match, pinAt: 1 }, 'of an older version': { ...match, v: 1 }, 'of another person': { ...match, by: 'sam' } };
const STALE = 'from an earlier unlock';
const db = Object.fromEntries(ids.concat('gone', 'expired').map(id => [id, anonContext(env, 'u-' + id).firestore()]));
const ref = (d, p) => doc(d, K + p);
async function put(map) {
  await env.withSecurityRulesDisabled(async c => {
    const d = c.firestore(), b = writeBatch(d);
    for (const [p, x] of Object.entries(map)) { if (x === null) b.delete(ref(d, p)); else b.set(ref(d, p), x); }
    await b.commit();
  });
}
const seed = { 'config/main': config(false), 'functions/sample': { v: 1, status: 'confirmed', date: TODAY, by: 'max', rounds: [] }, 'sessions/u-expired': session('bo', NOW - 2 * DAY) };
for (const id of ids) { seed['pinset/' + id] = { at: 9 }; seed['sessions/u-' + id] = session(id); }
await put(seed);
const grant = name => put({ 'adminDevices/u-hd': GRANTS[name] });

/* ---------- lines and writes, as js/prep.js and js/prep-expiry-store.js send them ---------- */
let made = 0;
// a line that has been through a day: edited, stamped, put back, with the fields older books left on it
const WORN = { urgent: true, orig: 'Earlier made-up words', origAt: NOW - DAY, origBy: 'Bo', qn: 2, qu: 'tubs', mergedInto: '', proofV: 2, proofEvent: 'made-up-2', onBy: 'Bo', onById: 'bo', onAt: NOW - 2 * MIN,
  doneBy: '', doneById: '', doneAt: 0, preparedBy: '', preparedById: '', preparedAt: 0, deletedBy: '', deletedAt: 0, expiryId: '', keep: true, ahead: false };
function line({ fn = false, day = TODAY, fields = 0, x = {} } = {}) {
  const id = (fn ? 'fn-sample-' : 'line-') + (++made);
  const data = { text: 'Cooked rice', station: fn ? 'Functions' : 'Pans', qty: '2 tubs', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: NOW - 10 * MIN, done: false, deleted: false, by: 'bo',
    ...WORN, ...(fn ? { fn: 'sample', dupOk: true } : {}), ...x };
  for (let i = 0; Object.keys(data).length < fields; i++) data['kept' + i] = true;
  return { id, day, path: `days/${day}/items/${id}`, data };
}
const tickOf = (who, at = Date.now()) => ({ done: true, doneBy: NAME[who], doneById: who, doneAt: at, preparedBy: NAME[who], preparedById: who, preparedAt: at, by: who });
const UNTICK = { done: false, doneBy: '', doneById: '', doneAt: 0, preparedBy: '', preparedById: '', preparedAt: 0 };
const stockId = (l, at) => `${l.day}~${l.id}~${at}`;
const stock = (l, who, at, x = {}) => ({ sourceDay: l.day, sourceId: l.id, tickAt: at, name: l.data.text, section: l.data.station, category: 'Cooked rice and pasta', storage: 'unknown', made: '', useBy: '', bestBefore: '', checkOn: '',
  recheckOn: '', recheckNext: '', qualityOn: '', planDay: '', planId: '', wasteDay: '', moreBefore: {}, outcome: '', open: true, v: 1, at, by: who, lastOp: 'tick', ...x });
// change: more fields on the line's write; batch: true, or fields that make the expiry batch wrong
function tick(who, l, { change = {}, batch = null } = {}) {
  const at = Date.now(), ops = [['update', l.path, { ...tickOf(who, at), ...(batch ? { expiryId: stockId(l, at) } : {}), ...change }]];
  if (batch) ops.push(['set', 'expiryBatches/' + stockId(l, at), stock(l, who, at, batch === true ? {} : batch)]);
  return ops;
}
async function send(who, ops) {
  const b = writeBatch(db[who]);
  for (const [kind, p, x] of ops) { if (kind === 'update') b.update(ref(db[who], p), x); else if (kind === 'delete') b.delete(ref(db[who], p)); else b.set(ref(db[who], p), x); }
  try { await b.commit(); return 'ok'; }
  catch (e) { return e.code !== 'permission-denied' ? 'error ' + e.message : outOfSteps(e.message) ? 'out of steps' : 'refused'; }
}
// The emulator tries each rule more than once and lists every answer: "<answer> for 'update' @ L635, ...". The first try
// has no stored line yet, so only the last answer of each rule counts.
function outOfSteps(message) {
  const last = {};
  for (const [, answer, rule] of message.replace(/\s+/g, ' ').matchAll(/(.*?) for ('\w+' @ L\d+)/g)) last[rule] = answer;
  return !Object.keys(last).length || Object.values(last).some(answer => /maximum of 1000 expressions/.test(answer));
}
let n = 0, fails = 0;
async function check(label, who, l, ops, want, before = {}) {
  await put({ [l.path]: l.data, ...before });
  const got = await send(who, ops);
  n++;
  if (got === want) console.log('PASS ' + label); else { fails++; console.log(`FAIL ${label}: ${got}, not ${want}`); }
}
const allowed = (label, who, l, ops, before) => check(label, who, l, ops, 'ok', before);
const refused = (label, who, l, ops, before) => check(label, who, l, ops, 'refused', before);

try {
  /* ---------- the ticks that were lost ---------- */
  for (const books of [false, true]) {
    await put({ 'config/main': config(books) });
    for (const g of Object.keys(GRANTS)) {
      await grant(g);
      for (const fn of [false, true]) for (const batch of [false, true]) for (const fields of [0, 60]) {
        const l = line({ fn, fields });
        await allowed(`head chef${books ? ' who books functions' : ''}, grant ${g}: ticks a ${fn ? 'Functions' : 'regular'} line${batch ? ' with an expiry batch' : ''}${fields ? ', 60 fields' : ''}`, 'hd', l, tick('hd', l, { batch }));
      }
    }
  }
  await put({ 'config/main': config(false) });
  for (const who of ['bo', 'max', 'sam', 'tim']) for (const fn of [false, true]) for (const batch of [false, true]) {
    const l = line({ fn });
    await allowed(`${NAME[who]} ticks a ${fn ? 'Functions' : 'regular'} line${batch ? ' with an expiry batch' : ''}`, who, l, tick(who, l, { batch }));
  }
  // the fullest label the sheet sends (labels() in js/prep-expiry-store.js): every date is checked, the dearest batch there is
  const full = { storage: 'fridge', made: TODAY, checkOn: kday(NOW + 2 * DAY), useBy: kday(NOW + 3 * DAY), bestBefore: kday(NOW + 4 * DAY) };
  for (const [who, g] of Object.keys(GRANTS).map(g => ['hd', g]).concat([['bo', ''], ['max', ''], ['sam', ''], ['tim', '']])) {
    if (g) await grant(g);
    for (const fn of [false, true]) {
      const l = line({ fn });
      await allowed(`${g ? 'head chef, grant ' + g : NAME[who]}: ticks a ${fn ? 'Functions' : 'regular'} line with every date on the label`, who, l, tick(who, l, { batch: full }));
    }
  }
  for (const g of ['none', 'matching', STALE]) {
    await grant(g);
    for (const fn of [false, true]) {
      const kind = fn ? 'a Functions' : 'a regular';
      let l = line({ fn });
      await allowed(`head chef, grant ${g}: ticks ${kind} line for the cook who did it`, 'hd', l, tick('hd', l, { change: { preparedBy: 'Bo', preparedById: 'bo' } }));
      l = line({ fn });
      await allowed(`head chef, grant ${g}: an older phone ticks ${kind} line with no worker`, 'hd', l, [['update', l.path, { done: true, doneBy: 'Hedy', doneById: 'hd', doneAt: Date.now(), by: 'hd' }]]);
      l = line({ fn });
      await allowed(`head chef, grant ${g}: I'm on it on ${kind} line`, 'hd', l, [['update', l.path, { onBy: 'Hedy', onById: 'hd', onAt: Date.now(), by: 'hd' }]]);
      l = line({ fn });
      await allowed(`head chef, grant ${g}: takes I'm on it off ${kind} line`, 'hd', l, [['update', l.path, { onBy: '', onById: '', onAt: 0, by: 'hd' }]]);
      l = line({ fn, x: tickOf('bo', NOW - 10 * MIN) });
      await allowed(`head chef, grant ${g}: a late Undo of someone else's tick on ${kind} line`, 'hd', l, [['update', l.path, { ...UNTICK, by: 'hd' }]]);
      const at = Date.now(); l = line({ fn, x: tickOf('hd', at) }); l.data.expiryId = stockId(l, at);
      const b = 'expiryBatches/' + l.data.expiryId, cancel = [b, { open: false, outcome: 'cancelled', lastOp: 'cancel', v: 2, at: at + 1, by: 'hd' }];
      // the label sheet with every date on it, and its Undo, are writes to the tub alone
      const was = { v: 1, category: '', storage: 'unknown', made: '', useBy: '', bestBefore: '', checkOn: '' }, label = { category: 'Cooked rice and pasta', storage: 'fridge', made: TODAY, useBy: LATER, bestBefore: LATER, checkOn: LATER };
      const t = 'expiryBatches/label-' + l.data.expiryId, tub = stock(l, 'hd', at, { category: '' });
      await allowed(`head chef, grant ${g}: saves every date on the label of ${kind} line's tub`, 'hd', l, [['update', t, { ...label, labelBefore: { ...was, at: serverTimestamp() }, lastOp: 'label', v: 2, at: at + 1, by: 'hd' }]], { [t]: tub });
      const { v, ...before } = was;
      await allowed(`head chef, grant ${g}: takes that label back on ${kind} line's tub`, 'hd', l, [['update', t, { ...before, labelBefore: {}, lastOp: 'undoLabel', v: 3, at: at + 2, by: 'hd' }]], { [t]: { ...tub, ...label, labelBefore: { ...was, at: Timestamp.fromMillis(Date.now()) }, lastOp: 'label', v: 2, at: at + 1 } });
      await allowed(`head chef, grant ${g}: Undo cancels the expiry batch of ${kind} line`, 'hd', l, [['update', l.path, { ...UNTICK, expiryId: '', by: 'hd' }], ['update', ...cancel]], { [b]: stock(l, 'hd', at) });
    }
  }

  /* ---------- only the exact grant does what needs admin ---------- */
  for (const g of Object.keys(GRANTS)) {
    await grant(g);
    const only = g === 'matching' ? allowed : refused;
    for (const fn of [false, true]) {
      const kind = fn ? 'a Functions line' : 'a regular line';
      let l = line({ fn, fields: 61 });
      await only(`grant ${g}: ticks ${kind} of 61 fields`, 'hd', l, tick('hd', l));
      l = line({ fn });
      await only(`grant ${g}: ticks ${kind} in another person's name`, 'hd', l, tick('hd', l, { change: { doneById: 'bo', doneBy: 'Bo' } }));
      l = line({ fn });
      await only(`grant ${g}: ticks ${kind} for a worker who is not on the list`, 'hd', l, tick('hd', l, { change: { preparedBy: 'Gone', preparedById: 'gone' } }));
      l = line({ fn });
      await only(`grant ${g}: a write on ${kind} signed by someone who is not signed in here`, 'hd', l, tick('hd', l, { change: { by: 'bo' } }));
      l = line({ fn, day: LATER, x: { plan: LATER } });
      await only(`grant ${g}: ticks ${kind} planned for a later day`, 'hd', l, tick('hd', l));
    }
  }

  /* ---------- what a tick still may not do ---------- */
  await grant(STALE);
  for (const [who, why] of [['ada', 'Add but not Tick'], ['vic', 'view only'], ['fay', 'functions only'], ['gone', 'no PIN session'], ['expired', 'a session that ran out']]) for (const fn of [false, true]) {
    const by = who === 'gone' || who === 'expired' ? 'bo' : who, on = fn ? 'a Functions line' : 'a regular line';
    let l = line({ fn });
    await refused(`${why}: no tick on ${on}`, who, l, tick(by, l));
    l = line({ fn });
    await refused(`${why}: no tick with an expiry batch on ${on}`, who, l, tick(by, l, { batch: true }));
    l = line({ fn });
    await refused(`${why}: no I'm on it on ${on}`, who, l, [['update', l.path, { onBy: 'Bo', onById: 'bo', onAt: Date.now(), by }]]);
    l = line({ fn, x: tickOf(by, NOW - 1000) });
    await refused(`${why}: no Undo on ${on}`, who, l, [['update', l.path, { ...UNTICK, by }]]);
  }
  // Tim ticks but may not add or remove, so any other field in the same write is refused
  const others = { text: 'Other words', qty: '9 tubs', qn: 9, qu: 'kg', station: 'Larder', recipe: 'made-up', urgent: false, deleted: true, deletedBy: 'Tim', deletedAt: NOW, mergedInto: 'line-x', keep: false, ahead: true, dupOk: false,
    addedBy: 'Tim', addedById: 'tim', addedAt: NOW, orig: 'Other', proofV: 3, proofEvent: 'made-up-3', plan: TODAY, fn: 'other', prepChartHint: { status: 'matched' }, expiryPrep: true, expiryPlanUse: 'made-up', expirySectionIndex: 1, junk: true };
  for (const [field, value] of Object.entries(others)) for (const fn of [false, true]) {
    const l = line({ fn });
    await refused(`Tick only: a tick on a ${fn ? 'Functions' : 'regular'} line cannot change ${field}`, 'tim', l, tick('tim', l, { change: { [field]: value } }));
  }
  for (const who of ['bo', 'hd']) {
    const as = who === 'hd' ? 'head chef, stale grant' : 'cook', at = NOW - 1000;
    for (const [what, change] of Object.entries({
      'in another person\'s name': { doneById: 'sam' }, 'with no name': { doneById: '' }, 'signed by someone else': { by: 'sam' }, 'signed by nobody': { by: '' },
      'for an unknown worker': { preparedById: 'gone' }, 'for a functions-only worker': { preparedById: 'fay' }, 'for a worker with no name': { preparedBy: '' }, 'for a worker with a blank name': { preparedBy: '   ' },
      'for a worker whose name is not text': { preparedBy: 7 }, 'for a worker with a long name': { preparedBy: 'x'.repeat(81) }, 'with a worker time that is not the tick\'s': { preparedAt: 5 }, 'with a new On it stamp': { onBy: 'Bo', onById: 'bo', onAt: NOW },
      'with a batch that is not there': { expiryId: 'made-up' }
    })) { const l = line(); await refused(`${as}: no tick ${what}`, who, l, tick(who, l, { change })); }
    for (const [what, batch] of Object.entries({
      'with another name': { name: 'Other' }, 'in another section': { section: 'Larder' }, 'for another day': { sourceDay: kday(NOW - DAY) }, 'for another line': { sourceId: 'line-x' }, 'with another time': { tickAt: at, at }, 'already closed': { open: false }, 'by another person': { by: 'sam' }, 'with a field of its own': { junk: true }
    })) for (const fn of [false, true]) { const l = line({ fn }); await refused(`${as}: no tick on a ${fn ? 'Functions' : 'regular'} line with a batch ${what}`, who, l, tick(who, l, { batch })); }
    let l = line({ x: { text: 'x'.repeat(161) } });
    await refused(`${as}: no tick on a line longer than 160 letters`, who, l, tick(who, l));
    l = line({ x: { qty: 5 } });
    await refused(`${as}: no tick on a line whose amount is not text`, who, l, tick(who, l));
    l = line({ x: tickOf('sam', at) });
    await refused(`${as}: a ticked line keeps its recorder`, who, l, [['update', l.path, { doneBy: NAME[who], doneById: who, by: who }]]);
    l = line({ x: tickOf(who, at) });
    await refused(`${as}: a ticked line keeps its worker`, who, l, [['update', l.path, { preparedBy: 'Sam', preparedById: 'sam', by: who }]]);
    l = line({ x: tickOf(who, at) });
    await refused(`${as}: a ticked line takes no On it stamp`, who, l, [['update', l.path, { onBy: NAME[who], onById: who, onAt: Date.now(), by: who }]]);
    const t0 = Date.now(); l = line({ x: tickOf(who, t0) }); l.data.expiryId = stockId(l, t0);
    await refused(`${as}: an Undo cannot leave the expiry batch open`, who, l, [['update', l.path, { ...UNTICK, expiryId: '', by: who }]], { ['expiryBatches/' + l.data.expiryId]: stock(l, who, t0) });
  }
  let l = line({ day: PAST });
  await refused('cook: no tick on a list 30 days ago', 'bo', l, tick('bo', l));
  l = line({ day: PAST });
  await allowed('head chef, stale grant: a past day is a chef\'s, as before', 'hd', l, tick('hd', l));
  l = line({ day: LATER });
  await refused('cook: no tick on a list 5 days ahead', 'bo', l, tick('bo', l));
  l = line({ x: tickOf('bo', NOW - 10 * MIN) });
  await refused('cook: no Undo after 2 minutes', 'bo', l, [['update', l.path, { ...UNTICK, by: 'bo' }]]);
  const at = Date.now(); l = line({ x: tickOf('sam', at) });
  await refused('cook: no Undo of someone else\'s tick', 'bo', l, [['update', l.path, { ...UNTICK, by: 'bo' }]]);

  /* ---------- a PIN or a name tap opens the session and takes this device's old grant off in one write ---------- */
  const HASH = 'a'.repeat(64);
  for (const books of [false, true]) for (const who of ['hd', 'sam', 'bo', 'fay']) for (const mode of ['personal', 'shared']) for (const g of ['none', STALE]) for (const by of ['PIN', 'name tap']) {
    if (by === 'name tap' && (who !== 'bo' || mode !== 'shared')) continue;   // only a cook's pass on a shared screen
    const uid = 'u-' + who, pin = by === 'PIN';
    await put({ 'config/main': config(books), ['adminDevices/' + uid]: GRANTS[g], ['sessions/' + uid]: null, ['staffpins/' + who]: { hash: HASH }, ['tries/' + who]: pin ? { tok: HASH, uid, at: Timestamp.now() } : null,
      [`sessions/${uid}/passes/${who}`]: pin ? null : { by: who, pinAt: 9, at: Timestamp.now(), exp: session(who).exp, v: 1 } });
    const got = await send(who, [['set', 'sessions/' + uid, { ...session(who), mode, at: serverTimestamp(), issuedAt: serverTimestamp() }], ['delete', 'adminDevices/' + uid]]);
    let left = '';
    await env.withSecurityRulesDisabled(async c => { const d = c.firestore(); if (!(await getDoc(ref(d, 'sessions/' + uid))).exists()) left += ' no session'; if ((await getDoc(ref(d, 'adminDevices/' + uid))).exists()) left += ' the grant is still there'; });
    const label = `${NAME[who]}${books ? ', the head chef books functions' : ''}, ${mode}, grant ${g}: a ${by} opens the session with no old grant`;
    n++; if (got === 'ok' && !left) console.log('PASS ' + label); else { fails++; console.log(`FAIL ${label}: ${got}${left}`); }
  }
  console.log(`${fails} failed of ${n} prep tick and sign-in step checks`);
} finally { await env.cleanup(); }
if (fails) process.exitCode = 1;
