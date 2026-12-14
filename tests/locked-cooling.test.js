// Cooling on a locked kitchen screen (owner, 14 Dec 2026, docs/cooling-locked-options/brief.md, docs/locked-pings.md).
// On a shared screen with Pings when locked on and nobody signed in, an Operandio check that is due and not recorded
// shows first in the panel, with the cooling chimes once per stage. The person who signs in gets the existing cooling
// ping without the chimes again. Could not check is its own line. The automatic update waits while a stage is running or
// due. The rules side is tests/rules/locked-pings.test.mjs.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const MIN = 60000, HOUR = 3600000;
const K = p => ['kitchens', L.PIN].concat(p).join('/');
const RUN = 'locked-cooling-run-0001', stamp = v => ({ __fakeTimestamp: v });
const people = [{ id: 'sam', name: 'Sam', role: 'head', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true }];
const cfg = () => ({ [K(['config', 'main'])]: { people, headId: 'sam', sousIds: ['sam'], staffIds: ['sam', 'ann'], showBadges: true } });
// a batch started at `at`: its 2-hour check is due 2 hours later
const batch = at => ({ [K(['cooling', 'current'])]: { v: 1, run: RUN, rev: 1, firstAt: stamp(at), firstBy: 'ann', secondAt: 0, secondBy: '', by: 'ann' } });
const recorded2 = () => ({ v: 1, run: RUN, firstAt: stamp(L.NOW + 40 * MIN), firstBy: 'ann', secondAt: 0, secondBy: '', by: 'ann' });
const turnedOn = x => Object.assign({ [K(['pingscreens', 'anon-test'])]: { by: 'sam', at: 1, name: 'Kitchen tablet', v: 1 } }, cfg(), x || {});
const keepOn = sound => 'localStorage.setItem("lk.pingscreen.v1", ' + JSON.stringify(JSON.stringify({ uid: 'anon-test', pin: L.PIN, on: true, sound, feat: true })) + ');';
const panel = p => p.evaluate(() => { const s = document.querySelector('.lp-slot'); return s ? s.innerText.replace(/\s+/g, ' ').trim() : null; });
// the cooling chimes counted, not played; allowed: false is a screen nobody has tapped since it reloaded
async function countChimes(p, allowed) {
  await p.evaluate(a => { window.__cool = 0; window.__coolOk = a; const C = window.LK_CHIME; C.playCooling = function (done) { window.__cool++; if (window.__coolOk && done) done(); return window.__coolOk; }; }, allowed !== false);
}
const chimes = p => p.evaluate(() => window.__cool);
const rang = p => p.evaluate(() => localStorage.getItem('lk.pingscreen.coolrang'));
const hold = p => p.evaluate(() => window.LK_PREP.coolHold());
async function signIn(p, id, pin) {
  const nm = await p.$('[data-p="who-change"]'); if (nm) { await nm.click(); await L.settle(p, 300); }
  await p.click('.p-name[data-id="' + id + '"]'); await L.settle(p, 300);
  await p.locator('[data-k="pf1"]').fill(pin); await L.settle(p, 1500);
}
const open = (b, o) => L.open(b, '#/prep', Object.assign({ who: '', touch: true, deviceMode: 'shared', width: 768, height: 1024, wait: 1500, init: keepOn('bell') }, o));

(async () => {
  const b = await L.start();
  let p;

  // a batch started at 12:30: running at 14:20, due at 14:30
  p = await open(b, { clock: L.NOW + 20 * MIN, extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  await countChimes(p);
  ok(!/cooling/i.test(await panel(p) || ''), '14:20, the 2-hour check not due yet: no cooling line (' + await panel(p) + ')');
  ok(await hold(p) === true, '14:20: a stage running, so the automatic update waits');
  const card0 = await p.evaluate(() => document.querySelector('.lp-wrap .p-card').getBoundingClientRect().top);
  await p.clock.runFor(11 * MIN); await L.settle(p, 1000);
  const pn = await panel(p) || '';
  ok(/^Cooling check due 2-hour check, due since 14:30 Enter it in Operandio, then sign in and tap I’ve recorded this in Operandio\. Checked 14:3\d\./.test(pn), '14:31: the check that is due shows first, with the button\'s own words (' + pn + ')');
  ok(await p.evaluate(() => { const s = document.querySelector('.lp-slot'); return s.firstElementChild && s.firstElementChild.classList.contains('lc'); }), 'cooling is first in the panel, above the pings');
  ok(await chimes(p) === 1 && !!await rang(p), 'the cooling chimes ring once as it comes due, and the screen notes it rang');
  ok(await p.evaluate(() => document.querySelector('.lp-wrap .p-card').getBoundingClientRect().top) === card0, 'the sign-in card does not move');
  const head = await p.evaluate(() => [parseFloat(getComputedStyle(document.querySelector('.lc-h')).fontSize), getComputedStyle(document.querySelector('.lc')).borderLeftWidth]);
  ok(head[0] >= 22 && head[1] === '6px', 'a large headline and the accent edge (' + head + ')');
  const reds = await p.evaluate(() => { const e = document.createElement('p'); e.className = 'lp-bad'; document.body.appendChild(e); const bad = getComputedStyle(e).color; e.remove();
    return [bad, ...Array.from(document.querySelectorAll('.lc, .lc *')).map(x => getComputedStyle(x).color)]; });
  ok(reds.slice(1).every(c => c !== reds[0]), 'due is attention, never the could-not-check red (' + reds.join(' ') + ')');
  ok(await hold(p) === true, '14:31: due and not recorded, so the automatic update waits');
  await p.clock.runFor(3 * MIN); await L.settle(p, 800);
  ok(await chimes(p) === 1, 'no second ring for the same stage');
  // Ann signs in: the existing cooling ping opens for her, without ringing again
  await signIn(p, 'ann', '2222');
  await L.waitFor(p, () => !!document.querySelector('.cooling-ping'), null, 8000).catch(() => {});
  ok(await p.$('.cooling-ping') !== null, 'Ann signs in: the cooling ping with the button opens, as it does today');
  ok(await chimes(p) === 1, 'it opens without the chimes the lock screen already rang (' + await chimes(p) + ')');
  ok(await p.$('.lp-slot') === null, 'signed in: no lock panel');
  // Ann records it: nothing more due, the update may go
  await p.locator('[data-cooling="confirm"][data-confirm-stage="2"]').first().click(); await L.settle(p, 1500);
  ok(!!(await p.evaluate(k => window.__fake.dump()[k], K(['cooling', 'recorded']))), 'Ann records the check with the existing button');
  ok(await hold(p) === false, 'recorded, and no 4-hour stage started: the automatic update goes again');
  ok(p.errors.length === 0, 'due and recorded: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // due while Ann is signed in on the turned-on screen: her ping rings once; Not yet, the idle lock and a reload never
  // ring it again (the stage counts as rung here)
  p = await open(b, { who: 'ann', clock: L.NOW + 29 * MIN, extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  await countChimes(p);
  await p.clock.runFor(2 * MIN); await L.settle(p, 1000);
  await L.waitFor(p, () => !!document.querySelector('.cooling-ping'), null, 8000).catch(() => {});
  ok(await p.$('.cooling-ping') !== null && await chimes(p) === 1, 'due while Ann is signed in: her cooling ping rings once (' + await chimes(p) + ')');
  await p.getByRole('button', { name: 'Not yet', exact: true }).click(); await L.settle(p, 500);
  await p.clock.runFor(11 * MIN); await L.settle(p, 1000);
  ok(/Cooling check due/.test(await panel(p) || ''), 'the idle lock: the lock panel shows the check');
  ok(await chimes(p) === 1, 'Not yet and the idle lock: the lock screen does not ring it again (' + await chimes(p) + ')');
  await p.reload(); await L.settle(p, 1500);
  await countChimes(p);
  await p.clock.runFor(2 * MIN); await L.settle(p, 800);
  ok(/Cooling check due/.test(await panel(p) || '') && await chimes(p) === 0, 'after a reload: still shown, still not rung again (' + await chimes(p) + ')');
  ok(p.errors.length === 0, 'rung while signed in: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // recorded on another device while the screen is locked: the line goes, nothing rings
  p = await open(b, { clock: L.NOW + 35 * MIN, extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  await countChimes(p);
  await p.clock.runFor(MIN); await L.settle(p, 800);
  ok(/Cooling check due/.test(await panel(p) || ''), 'locked, 14:36: due');
  await p.evaluate(({ k, v }) => window.__fake.write(k, v), { k: K(['cooling', 'recorded']), v: recorded2() }); await L.settle(p, 1000);
  ok(!/cooling/i.test(await panel(p) || ''), 'recorded on another device: the line goes at once (' + await panel(p) + ')');
  await p.context().close();

  // the signal goes mid-run: no hold (an outage never keeps the update back all afternoon), and one record coming back from
  // the server is not enough: the other is still a copy, so it still says could not check
  p = await open(b, { clock: L.NOW + 29 * MIN, extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  await countChimes(p);
  await p.clock.runFor(2 * MIN); await L.settle(p, 1000);
  ok(/^Cooling check due/.test(await panel(p) || '') && await hold(p) === true, '14:31: due, the update waits');
  // quiet: like the SDK, a listener whose copy has not changed hears nothing more
  await p.evaluate(() => { window.__fake.quiet = true; window.__fake.chill(/\/cooling\//); }); await L.settle(p, 600);
  ok(/^Could not check cooling/.test(await panel(p) || '') && await hold(p) === false, 'the signal goes: could not check, and no update hold (' + await panel(p) + ')');
  await p.evaluate(() => window.__fake.warmOne(/\/cooling\/current$/)); await L.settle(p, 600);
  ok(/^Could not check cooling/.test(await panel(p) || '') && await hold(p) === false, 'only the timer comes back: still could not check, the confirmations are still a copy (' + await panel(p) + ')');
  await p.evaluate(() => window.__fake.warm()); await L.settle(p, 800);
  ok(/^Cooling check due/.test(await panel(p) || '') && await hold(p) === true && await chimes(p) === 1, 'both back: due again, the update waits, no second ring');
  await p.context().close();

  // a screen reloaded and not tapped since cannot play yet: it does not mark the stage, so the person who signs in hears it
  p = await open(b, { clock: L.NOW + 35 * MIN, extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  await countChimes(p, false);
  await p.clock.runFor(MIN); await L.settle(p, 800);
  ok(/Cooling check due/.test(await panel(p) || '') && !(await rang(p)), 'not allowed to play yet: the line shows, and the stage is not marked rung');
  await p.evaluate(() => { window.__coolOk = true; window.__cool = 0; });
  await signIn(p, 'ann', '2222');
  await L.waitFor(p, () => !!document.querySelector('.cooling-ping'), null, 8000).catch(() => {});
  ok(await p.$('.cooling-ping') !== null && await chimes(p) >= 1, 'Ann signs in: the cooling ping opens with its chimes (' + await chimes(p) + ')');
  await p.context().close();

  // Off stays off on the lock screen
  p = await open(b, { clock: L.NOW + 35 * MIN, init: keepOn('off'), extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  await countChimes(p);
  await p.clock.runFor(MIN); await L.settle(p, 800);
  ok(/Cooling check due/.test(await panel(p) || '') && await chimes(p) === 0, 'sound Off: the line shows, no chimes');
  await p.context().close();

  // 390: below the card; 1920: as large as a ping's headline
  p = await open(b, { width: 390, height: 844, clock: L.NOW + 35 * MIN, extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  const sx = await p.evaluate(() => { const c = document.querySelector('.lp-wrap .p-card').getBoundingClientRect(), s = document.querySelector('.lc').getBoundingClientRect(); return { below: s.top >= c.bottom, wide: document.documentElement.scrollWidth <= innerWidth }; });
  ok(sx.below && sx.wide, '390: the cooling block is below the card, no sideways scroll (' + JSON.stringify(sx) + ')');
  await p.context().close();
  p = await open(b, { width: 1920, height: 1080, clock: L.NOW + 35 * MIN, extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  const big = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.lc-h')).fontSize));
  ok(big >= 30, '1920: the headline reads from the bench (' + big + ' px)');
  await p.context().close();

  // 4-hour stage due: the same line with 4
  // (started 10:05, 2-hour check recorded 12:15, 4-hour stage started 12:30, so due 16:30)
  p = await open(b, { clock: L.NOW + 155 * MIN, extra: turnedOn({ [K(['cooling', 'current'])]: { v: 1, run: RUN, rev: 2, firstAt: stamp(L.NOW - 235 * MIN), firstBy: 'ann', secondAt: stamp(L.NOW - 90 * MIN), secondBy: 'ann', by: 'ann' },
    [K(['cooling', 'recorded'])]: { v: 1, run: RUN, firstAt: stamp(L.NOW - 105 * MIN), firstBy: 'ann', secondAt: 0, secondBy: '', by: 'ann' } }) });
  ok(/^Cooling check due 4-hour check, due since 16:30/.test(await panel(p) || ''), '16:35: the 4-hour check due (' + await panel(p) + ')');
  await p.context().close();

  // no signal: an answer from the copy is never "nothing due"; it says so in its own line, while the pings still answer
  p = await open(b, { clock: L.NOW + 35 * MIN, cold: '/cooling/', extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  await p.clock.runFor(11000); await L.settle(p, 500);
  const nc = await panel(p) || '';
  ok(/^Could not check cooling\. Sign in to see it\./.test(nc) && /No pings for everyone on now/.test(nc), 'no signal for cooling: its own could-not-check line, the pings line still there (' + nc + ')');
  ok(await hold(p) === false, 'could not check: no update hold, so an outage never keeps the update back all afternoon');
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.lc-bad')).color) === await p.evaluate(() => { const e = document.createElement('p'); e.className = 'lp-bad'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; }), 'could not check is the could-not-check red');
  await p.context().close();
  // refused (the rules not published yet): the same words, never "nothing due"
  p = await open(b, { clock: L.NOW + 35 * MIN, init: keepOn('bell') + ' window.__fake = { mode: "ok", writes: [], reads: [], denyListen: /\\/cooling\\// };', extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  await L.settle(p, 800);
  ok(/^Could not check cooling\. Sign in to see it\./.test(await panel(p) || ''), 'refused: could not check, in words (' + await panel(p) + ')');
  await p.context().close();

  // boundaries: due at 20:30, gone at 21:00; at 10:01 yesterday's batch shows nothing and holds nothing
  p = await open(b, { clock: L.NOW + 6 * HOUR + 58 * MIN, extra: turnedOn(batch(L.NOW + 4 * HOUR + 30 * MIN)) });
  await countChimes(p);
  ok(/Cooling check due 2-hour check, due since 20:30/.test(await panel(p) || ''), '20:58: due since 20:30');
  await p.clock.runFor(3 * MIN); await L.settle(p, 800);
  ok(!/cooling/i.test(await panel(p) || '') && await hold(p) === false, '21:01: the cooling day is over, no line and no hold (' + await panel(p) + ')');
  await p.context().close();
  p = await open(b, { clock: L.NOW - 4 * HOUR + MIN, extra: turnedOn(batch(L.NOW - 24 * HOUR)) });
  await countChimes(p);
  await p.clock.runFor(MIN); await L.settle(p, 600);
  ok(!/cooling/i.test(await panel(p) || '') && await chimes(p) === 0 && await hold(p) === false, '10:02 with yesterday\'s batch: nothing shows, rings or holds (' + await panel(p) + ')');
  await p.context().close();

  // not turned on: no cooling line and no hold
  p = await L.open(b, '#/prep', { who: '', touch: true, deviceMode: 'shared', width: 768, height: 1024, clock: L.NOW + 35 * MIN, wait: 1500, extra: Object.assign(cfg(), batch(L.NOW - 90 * MIN)) });
  ok(await p.$('.lc') === null && await hold(p) === false, 'a screen not turned on: no cooling line, no hold');
  await p.context().close();

  // the signed-out Home on the same screen: drawn before the screen knew it was turned on, the panel still comes in
  // under Kitchen sign in, with the cooling line first
  p = await L.open(b, '#/', { who: '', touch: true, deviceMode: 'shared', width: 768, height: 1024, wait: 1500, init: keepOn('bell'), clock: L.NOW + 35 * MIN, extra: turnedOn(batch(L.NOW - 90 * MIN)) });
  await p.clock.runFor(5000); await L.settle(p, 800);
  const hm = await p.evaluate(() => { const s = document.querySelector('.lp-slot.lp-home'), w = document.querySelector('.wall-sign');
    return s && w ? { text: s.innerText.replace(/\s+/g, ' ').trim(), after: w.nextElementSibling === s } : null; });
  ok(!!hm && hm.after && /^Cooling check due 2-hour check, due since 14:30/.test(hm.text), 'Home, signed out: the panel under Kitchen sign in, cooling first (' + JSON.stringify(hm) + ')');
  await p.context().close();

  // Settings says it covers cooling, and that updates wait
  p = await L.open(b, '#/settings', { who: 'sam', touch: true, deviceMode: 'shared', width: 768, height: 1024, clock: L.NOW + 40 * MIN, wait: 1500, extra: cfg() });
  await p.click('#st-h-lockpings'); await L.settle(p, 600);
  ok(/Also shows a cooling check that is due\. Updates wait while a cooling check is running or due\./.test(await txt(p, '#st-b-lockpings') || ''), 'Settings: the switch says it covers cooling and that updates wait');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
