// Pings for everyone on a locked kitchen screen, and missed pings (head chef, 1 Dec 2026, docs/locked-pings.md).
// The head chef turns a shared screen on in Settings; while nobody is signed in on it, a panel beside the sign-in card
// shows the pings for everyone on now, with the ping sound once, and says when it checked or that it could not. Pings
// for one person never show there. A ping nobody read or put off on a device shows as one line with Got it for the
// first person in there, once. The rules side is tests/rules/locked-pings.test.mjs.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const MIN = 60000, today = L.ymd(new Date(L.NOW));
const K = p => ['kitchens', L.PIN].concat(p).join('/');
const people = [{ id: 'sam', name: 'Sam', role: 'head', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true }];
const cfg = x => ({ [K(['config', 'main'])]: Object.assign({ people, headId: 'sam', sousIds: ['sam'], showBadges: true, staffSee: { cleaning: true } }, x || {}) });
const SNACKS = 'Gaming room snacks: 2 platters to the gaming room by 15:15';
const ping = (id, text, x) => ({ [K(['notes', id])]: Object.assign({ text, tag: 'none', start: today, until: today, dows: [], tm: 900, removed: false, at: 1, by: 'sam', author: 'sam' }, x || {}) });
const direct = (id, to, text) => ({ [K(['directnotes', id])]: { text, tag: 'none', start: today, until: today, dows: [], tm: 900, removed: false, at: 1, upd: 1, by: 'sam', author: 'sam', to } });
// a screen turned on before the page opened: its server record and this device's own note of it
const turnedOn = x => Object.assign({ [K(['pingscreens', 'anon-test'])]: { by: 'sam', at: 1, name: 'Kitchen tablet', v: 1 } }, x || {});
// (an init script runs in the page before the book starts: a string, so it can carry the kitchen PIN and the sound)
const keepOn = sound => 'localStorage.setItem("lk.pingscreen.v1", ' + JSON.stringify(JSON.stringify({ uid: 'anon-test', pin: L.PIN, on: true, sound, feat: true })) + ');';
const panel = p => p.evaluate(() => { const s = document.querySelector('.lp-slot'); return s ? s.textContent : null; });
const plays = p => p.evaluate(() => (window.__plays || []).slice());
async function countPlays(p) { await p.evaluate(() => { window.__plays = []; const C = window.LK_CHIME, o = C.play; C.play = function (v) { window.__plays.push(v); return o.apply(C, arguments); }; }); }
async function signIn(p, id, pin) {
  const nm = await p.$('[data-p="who-change"]'); if (nm) { await nm.click(); await L.settle(p, 300); }
  await p.click('.p-name[data-id="' + id + '"]'); await L.settle(p, 300);
  await p.locator('[data-k="pf1"]').fill(pin); await L.settle(p, 1500);
}

(async () => {
  const b = await L.start();
  let p;

  // the head chef turns the pass tablet on in Settings, signed in on it
  p = await L.open(b, '#/settings', { who: 'sam', touch: true, deviceMode: 'shared', width: 768, height: 1024, clock: L.NOW + 40 * MIN, wait: 1500,
    extra: Object.assign(cfg(), ping('n1', SNACKS), direct('d1', 'sam', 'Sam only: ring the gas man')) });
  await p.click('#st-h-lockpings'); await L.settle(p, 600);
  ok(/Off/.test(await txt(p, '#st-h-lockpings') || ''), 'Settings: Pings when locked is Off before');
  await p.click('[data-act="lockpings"][data-val="1"]'); await L.settle(p, 1500);
  const rec = await p.evaluate(k => window.__fake.dump()[k], K(['pingscreens', 'anon-test']));
  ok(rec && rec.by === 'sam' && rec.v === 1 && typeof rec.name === 'string', 'On writes this screen\'s record as the head chef (' + JSON.stringify(rec) + ')');
  const st = await txt(p, '#st-b-lockpings') || '';
  ok(/On\. While this screen is locked/.test(st) && /this screen/.test(st) && /Turn off/.test(st), 'Settings says it is on and lists this screen with Turn off');
  ok(/On/.test(await txt(p, '#st-h-lockpings') || ''), 'Settings: the row says On');

  // the idle lock at 14:51: one quiet line beside the sign-in card, nothing on yet
  await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 800);
  await p.clock.runFor(11 * MIN); await L.settle(p, 1000);
  ok(await p.$('.lp-wrap .p-card') !== null, 'locked: the sign-in card sits in the panel\'s row');
  ok(/^No pings for everyone on now\. Checked 14:5\d\.$/.test((await panel(p) || '').trim()), 'nothing on: one quiet line with the time it checked (' + await panel(p) + ')');
  const card0 = await p.evaluate(() => document.querySelector('.lp-wrap .p-card').getBoundingClientRect().top);
  await countPlays(p);

  // 15:00: the ping comes on beside the card, with the sound once; Sam's own ping stays private
  await p.clock.runFor(10 * MIN); await L.settle(p, 1000);
  const pn = await panel(p) || '';
  ok(pn.indexOf(SNACKS) >= 0 && /For everyone · sent 15:00 · from Sam/.test(pn) && /Checked 15:0\d\. Your own pings show after you sign in\./.test(pn), '15:01: the ping for everyone shows, sent time, who from, checked (' + pn + ')');
  ok(pn.indexOf('gas man') < 0, 'a ping for one person never shows on the lock screen');
  ok((await plays(p)).length === 1, 'the ping sound plays once as it comes on (' + JSON.stringify(await plays(p)) + ')');
  const pos = await p.evaluate(() => { const c = document.querySelector('.lp-wrap .p-card').getBoundingClientRect(), s = document.querySelector('.lp-slot').getBoundingClientRect(); return { top: c.top, cardRight: c.right, slotLeft: s.left }; });
  ok(pos.top === card0 && pos.slotLeft >= pos.cardRight, 'the sign-in card does not move, and the panel is beside it at 768 (' + JSON.stringify(pos) + ', was ' + card0 + ')');
  await p.clock.runFor(2 * MIN); await L.settle(p, 500);
  ok((await plays(p)).length === 1, 'no second sound for the same ping');

  // 15:31: its 30 minutes are up
  await p.clock.runFor(29 * MIN); await L.settle(p, 800);
  ok(/^No pings for everyone on now\./.test((await panel(p) || '').trim()), '15:31: gone from the panel');

  // Bo is the first in: the ping nobody read here waits for him as one line on Home, Got it clears it here
  await signIn(p, 'bo', '3333');
  ok(await p.evaluate(() => location.hash === '#/'), 'Bo\'s first sign-in of the day opens Home');
  await L.waitFor(p, () => !!document.querySelector('.lp-miss')).catch(() => {});
  const ms = await txt(p, '.lp-miss') || '';
  ok(/Missed ping, sent 15:00\./.test(ms) && ms.indexOf(SNACKS) >= 0 && /For everyone, from Sam\. Nobody read it here\. Check it is still needed\./.test(ms), 'the missed line names the ping, when it was sent and what to check (' + ms + ')');
  ok(await p.$$eval('.lp-miss', x => x.length) === 1, 'one line, not Sam\'s ping for one person');
  await p.click('[data-lp-miss]'); await L.settle(p, 800);
  ok(await p.$('.lp-miss') === null, 'Got it takes the line away at once');
  ok(!!(await p.evaluate(k => window.__fake.dump()[k], K(['notes', 'n1', 'seen', today + '_bo']))), 'Got it writes Bo\'s read receipt, as the sheet\'s Got it does');
  await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 600);
  ok(await p.$('.lp-miss') === null, 'not on Prep either once read');
  // Ann next on the same screen: nothing missed here any more
  await p.clock.runFor(11 * MIN); await L.settle(p, 800);
  await signIn(p, 'ann', '2222');
  await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 800);
  ok(await p.$('.lp-miss') === null, 'once per screen: the next person in does not get it again');
  ok(p.errors.length === 0, 'pass tablet: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // a ping popped up while Sam was signed in, then the idle lock wiped it with nobody tapping Got it: still missed
  p = await L.open(b, '#/prep', { who: 'sam', touch: true, deviceMode: 'shared', width: 390, height: 844, clock: L.NOW + 52 * MIN, wait: 1500, init: keepOn('bell'),
    extra: turnedOn(Object.assign(cfg(), ping('n1', SNACKS))) });
  await countPlays(p);
  await p.clock.runFor(9 * MIN); await L.settle(p, 800);
  await L.waitFor(p, () => !!document.querySelector('.nt-wrap')).catch(() => {});
  ok(await p.$('.nt-wrap') !== null, '15:01: the ping popped up for Sam');
  await p.clock.runFor(11 * MIN); await L.settle(p, 800);
  ok(await p.$('.nt-wrap') === null && (await panel(p) || '').indexOf(SNACKS) >= 0, 'the idle lock took the sheet away; the lock screen shows the ping (390: below the card)');
  ok((await plays(p)).length === 1, 'it rang once when it popped up for Sam, not again at the lock (' + JSON.stringify(await plays(p)) + ')');
  await p.clock.runFor(20 * MIN); await L.settle(p, 500);
  await signIn(p, 'bo', '3333');
  await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 800);
  ok(/Missed ping, sent 15:00\./.test(await txt(p, '.lp-miss') || ''), 'a ping nobody read before the lock is missed, on Prep at 390');
  ok(p.errors.length === 0, 'wiped by the lock: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Off stays off on the lock screen: the sound this screen last saw
  p = await L.open(b, '#/prep', { who: 'sam', touch: true, deviceMode: 'shared', width: 1920, height: 1080, clock: L.NOW + 40 * MIN, wait: 1500, init: keepOn('off'),
    extra: turnedOn(Object.assign(cfg({ pingSound: 'off' }), ping('n1', SNACKS))) });
  await p.clock.runFor(11 * MIN); await L.settle(p, 800);
  await countPlays(p);
  await p.clock.runFor(10 * MIN); await L.settle(p, 1000);
  ok((await panel(p) || '').indexOf(SNACKS) >= 0, '1920: the ping shows on the section screen');
  ok((await plays(p)).length === 0, 'the head chef\'s Off: no sound on the lock screen');
  const big = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.lp-i p')).fontSize));
  ok(big >= 30, 'the words are large on a section screen (' + big + ' px)');
  ok(p.errors.length === 0, 'sound off: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // turned off from another device (its record is gone): refused, it reads its own record once, forgets its switch and
  // shows nothing, so no warning stays on a screen turned off on purpose
  p = await L.open(b, '#/prep', { who: '', touch: true, deviceMode: 'shared', width: 768, height: 1024, clock: L.NOW + 62 * MIN, wait: 1500, init: keepOn('bell'),
    extra: Object.assign(cfg(), ping('n1', SNACKS)) });
  await L.settle(p, 1000);
  ok(!((await panel(p)) || '').trim() && !(await p.evaluate(() => localStorage.getItem('lk.pingscreen.v1'))), 'turned off elsewhere: no panel, and the screen forgets its switch (' + await panel(p) + ')');
  await p.context().close();
  // refused while its record is still there (the rules not published yet): said in words, never "no pings"
  p = await L.open(b, '#/prep', { who: '', touch: true, deviceMode: 'shared', width: 768, height: 1024, clock: L.NOW + 62 * MIN, wait: 1500,
    init: keepOn('bell') + ' window.__fake = { mode: "ok", writes: [], reads: [], denyListen: /\\/notes$/ };', extra: turnedOn(Object.assign(cfg(), ping('n1', SNACKS))) });
  await L.settle(p, 1000);
  ok(/^This screen cannot check pings\. The head chef can turn Pings when locked on again in Settings\.$/.test((await panel(p) || '').trim()), 'refused with its record there: the screen says it cannot check (' + await panel(p) + ')');
  await p.context().close();
  p = await L.open(b, '#/prep', { who: '', touch: true, deviceMode: 'shared', width: 768, height: 1024, clock: L.NOW + 62 * MIN, wait: 1500, init: keepOn('bell'), cold: '/notes$',
    extra: turnedOn(Object.assign(cfg(), ping('n1', SNACKS))) });
  ok(/^Checking pings for everyone\.\.\.$/.test((await panel(p) || '').trim()), 'no signal: an answer from the copy is not taken as the server\'s, it waits (' + await panel(p) + ')');
  await p.clock.runFor(11000); await L.settle(p, 500);
  ok(/^Could not check pings\. Sign in to see them\.$/.test((await panel(p) || '').trim()), 'no signal: says it could not check, never "no pings" (' + await panel(p) + ')');
  await p.context().close();

  // not turned on, or not a shared screen: no panel; a cook sees no switch
  p = await L.open(b, '#/prep', { who: '', touch: true, deviceMode: 'shared', width: 768, height: 1024, clock: L.NOW + 62 * MIN, wait: 1500, extra: Object.assign(cfg(), ping('n1', SNACKS)) });
  ok(await p.$('.lp-slot') === null && await p.$('.lp-wrap') === null, 'a shared screen not turned on shows no panel');
  await p.context().close();
  p = await L.open(b, '#/prep', { who: 'ann', touch: true, dailyLocked: true, width: 390, height: 844, clock: L.NOW + 62 * MIN, wait: 1500, init: keepOn('bell'),
    extra: turnedOn(Object.assign(cfg(), ping('n1', SNACKS))) });
  ok(await p.$('.lp-slot') === null, 'a personal phone never shows the panel');
  await p.context().close();
  p = await L.open(b, '#/settings', { who: 'ann', touch: true, deviceMode: 'shared', width: 768, height: 1024, clock: L.NOW + 40 * MIN, wait: 1500, extra: cfg() });
  ok(await p.$('#st-h-lockpings') === null, 'a cook has no Pings when locked row');
  await p.context().close();

  // the head chef turns a screen off from their own phone
  p = await L.open(b, '#/settings', { who: 'sam', touch: true, width: 390, height: 844, clock: L.NOW + 40 * MIN, wait: 1500,
    extra: Object.assign(cfg(), { [K(['pingscreens', 'pass-tablet'])]: { by: 'sam', at: L.NOW - 86400000, name: 'Kitchen tablet', v: 1 } }) });
  await p.click('#st-h-lockpings'); await L.settle(p, 1200);
  const row = await txt(p, '#st-b-lockpings') || '';
  ok(/Kitchen screens with pings/.test(await txt(p, '#st-h-lockpings') || '') && /Kitchen tablet/.test(row) && /On since/.test(row), 'on the head chef\'s phone: the list of screens with it on (' + row + ')');
  await p.click('[data-act="lockpingsoff"][data-val="pass-tablet"]'); await L.settle(p, 1200);
  ok(!(await p.evaluate(k => window.__fake.dump()[k], K(['pingscreens', 'pass-tablet']))), 'Turn off removes that screen\'s record');
  ok(/Turned off\./.test(await txt(p, '#st-b-lockpings') || '') && /No screen has it on yet\./.test(await txt(p, '#st-b-lockpings') || ''), 'it says so, and the list is empty');
  ok(p.errors.length === 0, 'turn off: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // read before this feature reached the phone (only the person's own Got it mark): not missed
  p = await L.open(b, '#/prep', { who: 'ann', touch: true, width: 390, height: 844, clock: L.NOW + 100 * MIN, wait: 2000, extra: Object.assign(cfg(), ping('n1', SNACKS)),
    init: 'localStorage.setItem("lk.note.seen.ann", ' + JSON.stringify(JSON.stringify({ d: today, sig: 'n1:1' })) + ');' });
  ok(await p.$('.lp-miss') === null, 'a ping read with Got it before the update is not missed');
  await p.context().close();
  // turned off from another device: Settings on that screen says Off once it reads the list
  p = await L.open(b, '#/settings', { who: 'sam', touch: true, deviceMode: 'shared', width: 768, height: 1024, clock: L.NOW + 40 * MIN, wait: 1500, init: keepOn('bell'), extra: cfg() });
  await p.click('#st-h-lockpings'); await L.settle(p, 1500);
  ok(/Off/.test(await txt(p, '#st-h-lockpings') || '') && /No screen has it on yet\./.test(await txt(p, '#st-b-lockpings') || ''), 'turned off elsewhere: this screen says Off (' + await txt(p, '#st-h-lockpings') + ')');
  ok(!(await p.evaluate(() => localStorage.getItem('lk.pingscreen.v1'))), 'and forgets its switch');
  await p.context().close();

  // a personal phone: Ann read it at 15:00, so nothing is missed; Bo never signed in, so it is, once; a ping Bo wrote is not
  p = await L.open(b, '#/prep', { who: 'ann', touch: true, width: 390, height: 844, clock: L.NOW + 59 * MIN, wait: 1500, extra: Object.assign(cfg(), ping('n1', SNACKS)) });
  await p.clock.runFor(2 * MIN); await L.settle(p, 600);
  await L.waitFor(p, () => !!document.querySelector('.nt-got')).catch(() => {});
  await p.click('.nt-got'); await L.settle(p, 500);
  await p.clock.runFor(40 * MIN); await L.settle(p, 600);
  ok(await p.$('.lp-miss') === null, 'read with Got it on this phone: not missed later');
  await p.context().close();
  p = await L.open(b, '#/prep', { who: 'bo', touch: true, width: 390, height: 844, clock: L.NOW + 100 * MIN, wait: 2000,
    extra: Object.assign(cfg(), ping('n1', SNACKS), ping('n3', 'Lunch special: pork belly', { tm: 630 }), ping('n2', 'Bo: fryer oil changed', { by: 'bo', author: 'bo', tm: 840 })) });
  await L.waitFor(p, () => !!document.querySelector('.lp-miss')).catch(() => {});
  const bo = await p.$$eval('.lp-miss', x => x.map(e => e.textContent));
  ok(bo.length === 1 && bo[0].indexOf('Missed ping, sent 15:00.') >= 0 && bo[0].indexOf(SNACKS) >= 0 && /1 more missed ping/.test(bo[0]) && /Got it, all 2/.test(bo[0]) && bo[0].indexOf('fryer oil') < 0,
    'Bo\'s phone, two missed: one line, the newest first, the 10:30 one in a fold, not his own ping (' + JSON.stringify(bo) + ')');
  const lines = await p.evaluate(() => { const d = document.querySelector('.nb-addline'), lim = d ? d.getBoundingClientRect().top : innerHeight; return new Set(Array.from(document.querySelectorAll('[data-p="tick"][data-id]')).filter(x => { const r = x.getBoundingClientRect(); return r.height && r.top >= 0 && r.bottom <= lim; }).map(x => x.getAttribute('data-id'))).size; });
  ok(lines >= 3, '390: prep lines still on the opening screen under the missed line (' + lines + ')');
  await p.click('[data-lp-miss]'); await L.settle(p, 800);
  const rc = await p.evaluate(a => Object.keys(window.__fake.dump()).filter(k => k.indexOf(a) >= 0).length, '/seen/' + today + '_bo');
  ok(await p.$('.lp-miss') === null && rc === 2, 'Got it covers both and writes both receipts (' + rc + ')');
  ok(p.errors.length === 0, 'phones: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
