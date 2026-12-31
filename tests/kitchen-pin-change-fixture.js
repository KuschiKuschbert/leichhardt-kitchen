// What the kitchen PIN change tests share (tests/kitchen-pin-change*.test.js): two made-up kitchens, the steps a person
// takes, and the checks after them. One set of results per test file.
const fs = require('fs'), path = require('path');
const L = require('./lib');
const { R, ok } = L.results();
const NEXT = '4321', DAY = L.ymd(new Date(L.NOW)), old = (...x) => ['kitchens', L.PIN, ...x].join('/'), next = (...x) => ['kitchens', NEXT, ...x].join('/');
// Sam is the head chef in both kitchens. The new one has its own list, so a page that shows the old one is seen
function kitchens() {
  const a = L.seed(), cfg = a[old('config', 'main')], head = Object.assign({}, cfg, { headId: 'sam' }), x = {};
  x[old('config', 'main')] = head;
  const b = L.seed({ [old('config', 'main')]: head });
  Object.keys(b).forEach(k => { if (!/\/(items|lines)\//.test(k)) x[k.replace('kitchens/' + L.PIN + '/', 'kitchens/' + NEXT + '/')] = JSON.parse(JSON.stringify(b[k])); });
  x[next('days', DAY, 'items', 'n1')] = { text: 'New kitchen line', station: 'Larder', qty: '', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 60000, done: false, deleted: false };
  return x;
}
const BUTTON = '[data-act="stkpin"]';
const st = p => p.evaluate(() => { const s = LK_PREP.state, v = q => { const e = document.querySelector(q); return !!(e && e.getClientRects().length); };
  return { who: s.who, authed: s.authed, pin: s.pin, kept: localStorage.getItem('lk.prep.pin') || '', lsWho: localStorage.getItem('lk.prep.who') || '', sess: localStorage.getItem('lk.prep.sess') || '',
    google: !!window.__fakeUser, unsent: LK_PREP.unsent(), lock: !!LK_PREP.workLock(), kitchenPin: v('#p-pin'), names: v('.p-name'), pinBox: v('#pf1'), hash: location.hash, config: s.configState,
    text: (document.querySelector('#app') || document.body).innerText.slice(0, 300), toast: (document.querySelector('.p-toast-msg') || {}).textContent || '', ask: v('#lk-device-discard') }; });
const server = p => p.evaluate(() => __fake.dump());
async function begin(b, mode, o) {
  return L.open(b, '#/prep', Object.assign({ admin: true, who: 'sam', deviceMode: mode, extra: kitchens(), wait: 1500 }, o));
}
async function settings(p) { await p.evaluate(() => { location.hash = '#/settings'; }); await L.settle(p, 500); await L.setRow(p, 'kpin'); }
async function twice(p) { await p.click(BUTTON); await L.settle(p, 150); await p.click(BUTTON); await L.settle(p, 500); }
async function typeNew(p) { await p.fill('#p-pin', NEXT); await L.settle(p, 300); if (await p.$('[data-p="pin-go"]')) await p.click('[data-p="pin-go"]'); await L.settle(p, 1500); }
async function nameAndPin(p, id, pin) {
  await p.click('.p-name[data-id="' + id + '"]'); await p.waitForSelector('#pf1'); await p.fill('#pf1', pin);
  await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.configFull, null, 8000); await L.settle(p, 500);
}
async function run(name, f) { let p; try { await f(async (...a) => (p = await begin(...a))); if (p) ok(!p.errors.length, name + ': no browser errors ' + p.errors.join(' | ')); } catch (e) { ok(false, name + ': ' + String(e.message || e).split('\n')[0]); } if (p) await p.context().close(); }
// after the PIN is forgotten: nobody is signed in, and the only card is the kitchen PIN's
async function signedOut(p, name) {
  const s = await st(p);
  ok(!s.who && !s.authed && !s.lsWho && !s.sess && !s.lock, name + ': the person is signed out ' + JSON.stringify([s.who, s.authed, s.lsWho, s.sess, s.lock]));
  ok(!s.google, name + ': Google is signed out too');
  ok(!s.pin && !s.kept && s.kitchenPin && s.hash === '#/prep', name + ': the device has forgotten the kitchen PIN and asks for one ' + JSON.stringify([s.pin, s.kept, s.hash]));
}
async function fresh(p, name, who, pin) {
  await typeNew(p);
  let s = await st(p);
  ok(s.names && !s.pinBox && s.config === 'ok', name + ': after the new PIN the book asks who you are ' + JSON.stringify([s.names, s.pinBox, s.config, s.text.replace(/\s+/g, ' ').slice(0, 120)]));
  await nameAndPin(p, who, pin);
  if (await p.evaluate(() => location.hash) !== '#/prep') { await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 700); }
  s = await st(p);
  ok(s.who === who && s.pin === NEXT && /New kitchen line/.test(await p.innerText('#app')) && !/Slice onions/.test(await p.innerText('#app')), name + ': their own PIN opens the new kitchen\'s list');
}
const line = (p, mute) => p.evaluate(m => { if (m) __fake.mute = /\/items\//; else __fake.mode = 'hold'; }, mute)
  .then(() => p.fill('#p-text', 'Line on its way')).then(() => p.keyboard.press('Enter')).then(() => L.waitFor(p, () => LK_PREP.unsent(), null, 4000));
const found = async p => Object.entries(await server(p)).filter(([, v]) => v && v.text === 'Line on its way').map(([k, v]) => k.split('/')[1] + ' ' + (v.by || v.addedById));
// Google's own sign-out fails
const auth = fs.readFileSync(path.join(__dirname, 'fake', 'firebase-auth.js'), 'utf8').replace(/export function signOut\(auth = getAuth\(\)\) \{/, m => m + " if (auth.app.name === 'kitchen-owner') return Promise.reject({ code: 'auth/internal-error' });");
// two tabs: the stand-in's server is one for both
const peer = fs.readFileSync(path.join(__dirname, 'fake', 'firebase-firestore.js'), 'utf8') + "\nwindow.addEventListener('storage', e => { if (e.key === KEY) { store = load(); notify(); } });\n";
// the error log
const LOG = 'lk.errlog', errors = async (p, kitchen) => Object.entries(await server(p)).filter(([k]) => k.startsWith('kitchens/' + kitchen + '/errors/')).map(([, v]) => v.msg + ' ' + v.stack);
const stored = p => p.evaluate(k => localStorage.getItem(k) || '', LOG), hold = p => p.evaluate(() => { window.__mark = 1; window.__up = lkServerUp; lkServerUp = () => Promise.resolve(false); });
const release = p => p.evaluate(() => { lkServerUp = window.__up; window.dispatchEvent(new Event('online')); });
/* Does act, which makes page load again by itself, and returns once the new page is there, at most ms after act. The
   load is listened for before act, so one that comes early is not missed: a check that reads the page while it is loading
   again fails ("Execution context was destroyed").
   Two kinds of wait follow it. L.settle(page, n) is not a deadline, it is time for the page to go quiet: give it its full
   n after the load. A condition with a limit (L.waitFor) is a deadline: give it left(), what remains of ms, so the load
   and the condition share one limit. left() fails rather than give 0 or less. */
async function loadsAgain(page, act, ms = 8000) {
  let seen, timer; const loaded = new Promise(done => { seen = done; }); page.once('load', seen);
  const late = () => new Error('loadsAgain: no new page in ' + ms + ' ms');
  try {
    await act();
    const end = Date.now() + ms;
    await Promise.race([loaded, new Promise((_, no) => { timer = setTimeout(() => no(late()), ms); })]);
    return () => { const left = end - Date.now(); if (left <= 0) throw late(); return left; };
  } finally { clearTimeout(timer); page.off('load', seen); }
}
async function second(p) {
  const q = await p.context().newPage(); await q.goto(p.url()); await L.settle(q, 1300);
  if (await q.$('#pf1')) { await q.fill('#pf1', '1111'); await L.settle(q, 1200); }
  return q;
}
async function enter(p) {
  if (await p.$('#pf1')) { await p.fill('#pf1', '1111'); await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.configFull, null, 8000); } else await nameAndPin(p, 'sam', '1111');
}
// what the device had saved as its kitchen PIN each time a new mark was made on this page
const marks = p => p.evaluate(() => {
  window.__marks = []; const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (k === 'lk.err.mark') __marks.push(localStorage.getItem('lk.prep.pin') || ''); return set.call(this, k, v); };
});
// a note made now is sent, and the new kitchen's records are read once two more sends have had their time
async function arrives(p, kitchen = NEXT) {
  await p.evaluate(() => { LK_ERR.event('New kitchen note', 'plain words'); LK_ERR.flush(); });
  await L.waitFor(p, k => Object.keys(__fake.dump()).some(x => x.startsWith(k) && __fake.dump()[x].msg === 'New kitchen note'), 'kitchens/' + kitchen + '/errors/', 15000).catch(() => {});
  await L.settle(p, 11000);
  return errors(p, kitchen);
}
module.exports = { R, ok, NEXT, DAY, old, next, kitchens, BUTTON, st, server, begin, settings, twice, typeNew, nameAndPin, run, signedOut, fresh, line, found, auth, peer, LOG, errors, stored, hold, release, loadsAgain, second, enter, marks, arrives };
