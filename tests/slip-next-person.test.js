// A Not saved slip is the person's it was raised for (23 Dec 2026, docs/device-sessions.md). A shared screen locks with the
// slip still up, that person is taken off the staff list, so the names come up without a handover, and somebody else signs
// in: they read neither the slip, nor the Undo chip above it, nor the first person's line in a slip of their own. The
// same person still gets it back after their PIN.
const L = require('./lib');
const { R, ok } = L.results();
const PINS = { ann: '2222', bo: '3333' };
const run = async (p, ms) => { await p.clock.runFor(ms); await L.settle(p, 300); };
const page = p => p.evaluate(() => document.body.innerText + ' ' + (document.getElementById('lk-live') || {}).textContent);
const slip = p => p.evaluate(() => [...document.querySelectorAll('.p-toast')].map(e => e.textContent).join(' | '));
const refuse = (p, on) => p.evaluate(on => { __fake.deny = on ? /\/items\// : null; }, on);
const add = async (p, text) => { if (!await p.$('#p-text')) await L.pLog(p); await p.fill('#p-text', text); await p.press('#p-text', 'Enter'); await run(p, 1200); };
const shut = p => p.evaluate(() => { const x = document.querySelector('.p-sheet .sheet-x[data-p="p-log-close"]'); if (x) x.click(); });
const enter = async (p, who) => {
  const n = p.locator('.p-name[data-id="' + who + '"]');
  if (!await p.$('#pf1') && await n.count()) { await n.first().click(); await run(p, 400); }
  if (await p.$('#pf1')) { await p.fill('#pf1', PINS[who]); await run(p, 1000); }
  await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 600);
  return p.evaluate(() => LK_PREP.privateAccess() && LK_PREP.state.who);
};

(async () => {
  const b = await L.start();
  try {
    for (const how of ['the idle lock', 'a new sign-in on the device']) for (const next of ['bo', 'ann']) {
      const at = how + ', then ' + (next === 'bo' ? 'the next person: ' : 'the same person: ');
      const p = await L.open(b, '#/prep', { who: 'ann', deviceMode: 'shared', wait: 1400 });
      await refuse(p, true); await add(p, 'Pick mint');
      ok(/Not saved: Pick mint/.test(await slip(p)), at + 'the slip names the line (' + await slip(p) + ')');
      // the next line is saved: its Undo sits above the slip. The form is empty, the sheet closed
      await p.fill('#p-text', ''); await refuse(p, false); await add(p, 'Slice lemon'); await shut(p); await L.settle(p, 300);
      ok(await p.evaluate(() => /lemon/.test((LK_PREP.state.toastOld || {}).msg || '')), at + 'the chip is above it (' + await slip(p) + ')');
      await p.evaluate(async how => {
        if (how === 'the idle lock') { LK_PREP.nightLock(); return; }
        const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true });
      }, how);
      await run(p, 700);
      ok(!/Pick mint/.test(await page(p)), at + 'the locked screen does not name it');
      if (next === 'bo') {
        await p.evaluate(() => { const k = 'kitchens/' + LK_PREP.state.pin + '/config/main', c = __fake.dump()[k];
          __fake.write(k, Object.assign({}, c, { people: c.people.filter(x => x.id !== 'ann'), staffIds: c.staffIds.filter(x => x !== 'ann') })); });
        await run(p, 700);
      }
      ok(await enter(p, next) === next, at + 'in with their own PIN');
      if (next === 'ann') ok(/Not saved: Pick mint/.test(await slip(p)), at + 'the slip is back (' + await slip(p) + ')');
      else {
        ok(!/Pick mint/.test(await page(p)), at + 'they never read the slip (' + await slip(p) + ')');
        ok(await p.evaluate(() => !LK_PREP.state.toastOld && !/mint|lemon/.test(LK_PREP.state.toast || '')), at + 'nor the chip, and neither is kept');
        await refuse(p, true); await add(p, 'Zest limes');
        ok(/Not saved: Zest limes/.test(await slip(p)) && !/mint/.test(await slip(p)), at + 'a refusal of their own names their own line only (' + await slip(p) + ')');
      }
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
