// A locked shared screen never keeps the kitchen out for someone who has gone home (head chef, 11 Dec 2026).
// "Bal, enter your PIN": Bal's work was held on the shared screen, Not me only said Bal's PIN finishes it, and nobody
// else could sign in. Now, whatever holds it (a save on its way, one the server refused, one waiting for a new PIN), the
// first Not me tap says whose work it is and the second lets it go. Nothing is ever saved as the next person.
// Each case fails on the code before this change: the second tap still held the screen for Ann.
const L = require('./lib');
const { R, ok } = L.results();
const day = L.ymd(new Date(L.NOW)), cutoff = Date.parse(day + 'T04:00:00+10:00');
async function unlock(p, pin) {
  await p.locator('#pf1').fill(pin);
  await L.waitFor(p, () => LK_PREP.privateAccess(), null, 8000);
}
// Ann starts a save that waits (no signal), then the 04:00 lock comes; answer says how the server answers it while locked
async function heldSave(p, answer) {
  await p.evaluate(async () => {
    const book = LK_PREP.book(), fb = await book.ready();
    __fake.mode = 'hold'; window.__held = 'waiting';
    book.W([['set', fb.fs.doc(fb.db, 'kitchens', LK_PREP.state.pin, 'days', LK_TIME.day(), 'items', 'held-example'),
      { text: 'Held original work', qty: '2 tubs', station: 'Larder', done: false, deleted: false, addedBy: 'Ann', addedById: 'ann', addedAt: LK_TIME.now() }]])
      .then(() => { window.__held = 'saved'; }, e => { window.__held = e && e.dropped ? 'dropped' : 'failed ' + (e && e.code); });
  });
  await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
  await p.clock.runFor(90000); await L.settle(p, 250);
  if (answer) { await p.evaluate(code => { __fake.mode = 'ok'; __fake.failHeld(code); }, answer); await L.settle(p, 250); }
}

(async () => {
  const browser = await L.start();
  let p;
  // slot: the hold's slot in the daily counts (holdNote() in js/prep.js)
  for (const c of [{ name: 'a save on its way', answer: '', slot: 2 }, { name: 'a save the server could not take', answer: 'unavailable', slot: 0 },
    { name: 'a save waiting for a new PIN', answer: 'permission-denied', slot: 1 }]) {
    try {
      p = await L.open(browser, '#/prep', { who: 'ann', deviceMode: 'shared', clock: cutoff - 60000, wait: 1000 });
      await heldSave(p, c.answer);
      ok(await p.evaluate(() => LK_PREP.workLock() && LK_PREP.blockedRecorder() === 'ann' && LK_PREP.unsent()), c.name + ': the lock keeps Ann\'s work for her');
      ok(/Ann's work is kept in this tab\. Ann's PIN finishes it\. Not Ann\? Tap Not me twice to let it go\./.test(await p.locator('.p-err[role="status"]').first().innerText()), c.name + ': the card names Ann and says how someone else gets in');
      await p.locator('[data-p="who-change"]').click(); await L.settle(p, 200);
      ok(await p.evaluate(() => LK_PREP.workLock() && LK_PREP.unsent() && LK_PREP.state.who === 'ann') &&
        /Not Ann\? Tap again to let Ann's work go\./.test(await p.locator('.p-toast-msg').first().innerText()) &&
        /Discard work and change person/.test(await p.locator('[data-p="who-change"]').first().innerText()), c.name + ': the first Not me tap keeps it and says the second lets it go');
      await p.locator('[data-p="who-change"]').click();
      await L.waitFor(p, () => !LK_PREP.workLock() && !LK_PREP.unsent() && !LK_PREP.blockedRecorder() && !LK_PREP.state.who, null, 5000);
      ok(await p.evaluate(() => __held === 'dropped'), c.name + ': the second tap lets Ann\'s work go and hands the screen over');
      const log = await p.evaluate(() => ({ log: LK_PREP.holdLog(), hold: JSON.parse(localStorage.getItem('lk.daily')).pf.hold }));
      ok(log.log.length === 2 && log.log[0].cause === c.slot && log.log[0].who === 'ann' && log.log[1].cause === 6 && log.hold[c.slot] === 1 && log.hold[6] === 1,
        c.name + ': what held the screen is counted for Insights and kept on the device ' + JSON.stringify(log));
      await p.evaluate(late => { __fake.mode = 'ok'; if (!late) __fake.release(); }, !c.answer);
      await p.locator('.p-name[data-id="bo"]').click(); await unlock(p, '3333');
      // a save still on its way is refused after Bo is in (Ann's session ended at 04:00): Bo stays in
      if (!c.answer) { await p.evaluate(() => __fake.failHeld('permission-denied')); await L.settle(p, 500); }
      await L.waitFor(p, () => !LK_PREP.unsent(), null, 5000); await L.settle(p, 300);
      ok(await p.evaluate(() => LK_PREP.privateAccess() && !LK_PREP.workLock()), c.name + ': Bo stays signed in whatever happens later to Ann\'s save');
      ok(await p.evaluate(() => LK_PREP.state.who === 'bo' && !LK_PREP.blockedRecorder() && __held === 'dropped'), c.name + ': Bo signs in and nothing of Ann\'s waits');
      ok(await p.evaluate(() => !Object.entries(__fake.dump()).some(([k, v]) => /\/items\//.test(k) && v && v.by === 'bo')), c.name + ': nothing of Ann\'s is saved as Bo');
      ok(!p.errors.length, c.name + ': no browser errors ' + p.errors.join(' | '));
    } catch (error) { ok(false, c.name + ': ' + String(error.message || error).split('\n')[0]); }
    if (p) await p.context().close();
  }

  // the shift card: Ann's work waits and her name is on the card. Bo, tapping his own name twice, lets it go and gets in
  try {
    p = await L.open(browser, '#/prep', { who: 'ann', noTok: true, deviceMode: 'shared', wait: 1200 });
    await unlock(p, '2222'); await L.settle(p, 300);
    await L.waitFor(p, () => (JSON.parse(localStorage.getItem('lk.prep.shift') || '{}').l || []).some(x => x.id === 'ann' && x.p), null, 4000);
    if (await p.evaluate(() => location.hash) !== '#/prep') { await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 500); }
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.fill('#p-text', 'Laksa paste held'); await p.keyboard.press('Enter'); await L.settle(p, 400);
    await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
    await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('lk.prep.shift')); v.l = v.l.concat([{ id: 'bo', at: 1, p: true }]); localStorage.setItem('lk.prep.shift', JSON.stringify(v)); });
    await p.clock.runFor(11 * 60000); await L.settle(p, 400);
    if (!(await p.$('.p-shift')) && await p.$('.wall-sign a[href="#/prep"]')) { await p.click('.wall-sign a[href="#/prep"]'); await L.settle(p, 500); }
    ok(!!(await p.$('.p-shift-name[data-id="bo"]')) && await p.evaluate(() => LK_PREP.blockedRecorder() === 'ann'), 'shift card: Ann\'s work waits and Bo is on the card');
    await p.click('.p-shift-name[data-id="bo"]'); await L.settle(p, 300);
    ok(await p.evaluate(() => LK_PREP.workLock() && LK_PREP.unsent()) && /Not Ann\? Tap your name again to let Ann's work go\./.test(await p.textContent('.p-toast')), 'shift card: Bo\'s first tap keeps it and says the second lets it go');
    await p.click('.p-shift-name[data-id="bo"]');
    await L.waitFor(p, () => !LK_PREP.unsent() && !LK_PREP.blockedRecorder() && LK_PREP.state.who === 'bo', null, 6000); await L.settle(p, 400);
    // the signal is back (the held write is answered as Ann's), then Bo's PIN where the card asks for it
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); }); await L.settle(p, 300);
    if (await p.$('#pf1')) await unlock(p, '3333');
    await L.waitFor(p, () => LK_PREP.privateAccess() && LK_PREP.state.who === 'bo', null, 6000);
    ok(true, 'shift card: Bo\'s second tap lets Ann\'s work go and Bo is in');
    ok(await p.evaluate(() => !Object.entries(__fake.dump()).some(([k, v]) => /\/items\//.test(k) && v && /laksa paste held/i.test(v.text || '') && v.by !== 'ann')), 'shift card: Ann\'s line is never saved as Bo');
    ok(!p.errors.length, 'shift card: no browser errors ' + p.errors.join(' | '));
  } catch (error) { ok(false, 'shift card: ' + String(error.message || error).split('\n')[0]); }
  if (p) await p.context().close();

  // Stopped working here (the reviewer, 15 Dec 2026): Ann's typed line is held, then the head chef takes her off the
  // list. Her name and her PIN box go, so "Who are you?" itself offers Not me; before, every name was turned away
  try {
    p = await L.open(browser, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1200 });
    await p.fill('#p-text', 'Half typed line');
    await p.clock.runFor(11 * 60000); await L.settle(p, 400);
    ok(await p.evaluate(() => LK_PREP.workLock() && LK_PREP.blockedRecorder() === 'ann'), 'stopped working here: the idle lock keeps Ann\'s typed line for her');
    await p.evaluate(() => { const k = 'kitchens/' + LK_PREP.state.pin + '/config/main', v = __fake.dump()[k];
      __fake.write(k, Object.assign({}, v, { people: v.people.map(x => x.id === 'ann' ? Object.assign({}, x, { active: false }) : x) })); });
    await L.settle(p, 600);
    if (await p.$('.wall-sign a[href="#/prep"]')) { await p.click('.wall-sign a[href="#/prep"]'); await L.settle(p, 500); }
    ok(!(await p.$('.p-name[data-id="ann"]')) && !!(await p.$('[data-p="who-change"]')) &&
      /Ann's work is kept in this tab\. Not Ann\? Tap Not me twice to let it go\./.test(await p.locator('.p-card').first().innerText()), 'stopped working here: Ann\'s name is gone and the screen offers Not me, without asking for her PIN');
    await p.locator('[data-p="who-change"]').click(); await L.settle(p, 200);
    ok(/Discard work and change person/.test(await p.locator('[data-p="who-change"]').first().innerText()) && await p.evaluate(() => LK_PREP.workLock()), 'stopped working here: the first tap keeps the line and asks again');
    await p.locator('[data-p="who-change"]').click();
    await L.waitFor(p, () => !LK_PREP.workLock() && !LK_PREP.blockedRecorder(), null, 5000); await L.settle(p, 300);
    await p.locator('.p-name[data-id="bo"]').click(); await unlock(p, '3333'); await L.settle(p, 400);
    ok(await p.evaluate(() => LK_PREP.state.who === 'bo' && !LK_PREP.blockedRecorder()), 'stopped working here: the second tap lets it go and Bo signs in');
    ok(await p.evaluate(() => !/Half typed line/.test((document.getElementById('p-text') || {}).value || '') &&
      !Object.values(__fake.dump()).some(v => v && /Half typed line/.test(v.text || ''))), 'stopped working here: Ann\'s line is neither shown to Bo nor saved');
    ok(!p.errors.length, 'stopped working here: no browser errors ' + p.errors.join(' | '));
  } catch (error) { ok(false, 'stopped working here: ' + String(error.message || error).split('\n')[0]); }
  if (p) await p.context().close();

  // a cleaning draft (the reviewer's nit, 15 Dec 2026): Sam's unsaved repeat job is held by the idle lock; Not me twice
  // lets it go, and Bo never sees it or saves it
  try {
    const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
    const extra = { [key('sections', 'larder')]: { name: 'Larder', uses: 5, hidden: false },
      [key('cleaningTasks', 'coldroom')]: { root: 'coldroom', prev: '', next: '', text: 'Wipe coldroom handles', area: 'Coldroom', section: 'larder', sectionName: 'Larder',
        shared: false, dows: [0, 1, 2, 3, 4, 5, 6], guide: '', from: L.NOW - 14 * 86400000, until: 253402178400000, at: L.NOW - 15 * 86400000, by: 'sam' },
      [key('config', 'main')]: { ...L.seed()[key('config', 'main')], kitSecs: [{ id: 'larder', name: 'Larder' }] } };
    p = await L.open(browser, '#/cleaning', { who: 'sam', deviceMode: 'shared', extra, wait: 1200 });
    await L.waitFor(p, () => !!document.querySelector('.cln-page') && !document.querySelector('.cln-loading'), null, 8000);
    await p.locator('[data-cln="setup"]').first().click(); await p.click('[data-cln="add"]');
    await p.fill('#cln-text', 'Held oven job'); await p.fill('#cln-area', 'Oven');
    await p.clock.runFor(11 * 60000); await L.settle(p, 400);
    ok(await p.evaluate(() => LK_CLEANING.dirty() && LK_PREP.workLock() && LK_PREP.blockedRecorder() === 'sam'), 'cleaning draft: the lock keeps Sam\'s unsaved job for him');
    if (await p.$('.wall-sign a')) { await p.click('.wall-sign a'); await L.settle(p, 500); }
    await p.locator('[data-p="who-change"]').first().click(); await L.settle(p, 200);
    ok(await p.evaluate(() => LK_CLEANING.dirty() && !!LK_PREP.workLock()), 'cleaning draft: the first Not me tap keeps it');
    await p.locator('[data-p="who-change"]').first().click();
    await L.waitFor(p, () => !LK_PREP.workLock() && !LK_PREP.blockedRecorder() && !LK_CLEANING.dirty(), null, 5000); await L.settle(p, 300);
    await p.locator('.p-name[data-id="bo"]').click(); await unlock(p, '3333'); await L.settle(p, 600);
    ok(await p.evaluate(() => LK_PREP.state.who === 'bo' && !document.querySelector('#cln-form') && !LK_CLEANING.dirty() &&
      !(__fake.writes || []).flat().some(x => /\/cleaningTasks\//.test(x.path))), 'cleaning draft: Bo signs in, never sees Sam\'s job, and nothing is saved');
    ok(!p.errors.length, 'cleaning draft: no browser errors ' + p.errors.join(' | '));
  } catch (error) { ok(false, 'cleaning draft: ' + String(error.message || error).split('\n')[0]); }
  if (p) await p.context().close();

  // another kitchen PIN on this device (25 Dec 2026): the head chef's unsent line never keeps the device from it. The rest
  // of that change: tests/kitchen-pin-change.test.js
  try {
    const cfg = Object.assign({}, L.seed()[['kitchens', L.PIN, 'config', 'main'].join('/')], { headId: 'sam' });
    p = await L.open(browser, '#/prep', { admin: true, who: 'sam', deviceMode: 'shared', extra: { [['kitchens', L.PIN, 'config', 'main'].join('/')]: cfg }, wait: 1500 });
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.fill('#p-text', 'Laksa paste held'); await p.keyboard.press('Enter'); await L.waitFor(p, () => LK_PREP.unsent(), null, 4000);
    await p.evaluate(() => { location.hash = '#/settings'; }); await L.settle(p, 500); await L.setRow(p, 'kpin');
    await p.click('[data-act="stkpin"]'); await L.settle(p, 200);
    ok(await p.evaluate(() => LK_PREP.unsent() && LK_PREP.state.authed && !!localStorage.getItem('lk.prep.pin')), 'another kitchen PIN: the first tap keeps the line and the person');
    await p.click('[data-act="stkpin"]'); await L.waitFor(p, () => !LK_PREP.unsent() && !LK_PREP.workLock() && !LK_PREP.state.who, null, 5000); await L.settle(p, 300);
    ok(!!(await p.$('#p-pin')) && await p.evaluate(() => !localStorage.getItem('lk.prep.pin') && !LK_PREP.blockedRecorder()), 'another kitchen PIN: the second lets it go, and the device asks for a kitchen PIN');
    ok(!p.errors.length, 'another kitchen PIN: no browser errors ' + p.errors.join(' | '));
  } catch (error) { ok(false, 'another kitchen PIN: ' + String(error.message || error).split('\n')[0]); }
  if (p) await p.context().close();

  // Bal answers his own PIN: the escape does not change the way back for the person whose work it is
  try {
    p = await L.open(browser, '#/prep', { who: 'ann', deviceMode: 'shared', clock: cutoff - 60000, wait: 1000 });
    await heldSave(p, 'unavailable');
    await unlock(p, '2222');
    await L.waitFor(p, () => !LK_PREP.unsent() && !LK_PREP.blockedRecorder(), null, 5000);
    ok(await p.evaluate(() => LK_PREP.state.who === 'ann' && __held === 'failed unavailable'), 'her own PIN: Ann is back in and hears what happened to her save');
    ok(!p.errors.length, 'her own PIN: no browser errors ' + p.errors.join(' | '));
  } catch (error) { ok(false, 'her own PIN: ' + String(error.message || error).split('\n')[0]); }
  if (p) await p.context().close();
  await browser.close(); L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
