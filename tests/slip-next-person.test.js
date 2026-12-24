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
    /* a slip with an action and no line of its own (24 Dec 2026): a ticked chef job says the job's words with Undo. The next
       person must not read it or tap it: not at the lock, not in the chip above Signed out, not off the prep pages */
    const job = 'Call the quokka farm', path = ['kitchens', L.PIN, 'todos', 't1'].join('/'), done = p => p.evaluate(k => __fake.dump()[k].st, path);
    const extra = { [path]: { text: job, st: 'open', due: '', for: 'sam', from: 'sam', at: L.NOW - 3600000, doneAt: 0, doneBy: '', upd: L.NOW - 3600000, by: 'sam' } };
    const undo = p => p.evaluate(() => ['toast-act', 'toast-old'].forEach(a => { const x = document.createElement('button'), r = document.querySelector('.prep-root, #prep-root') || LK_PREP.state.root; x.setAttribute('data-p', a); r.appendChild(x); x.click(); x.remove(); }));
    for (const how of ['Sign out', 'a lock', 'a new sign-in on the device']) for (const off of [false, true]) {
      const at = 'a slip with Undo, ' + how + (off ? ', on a recipe page' : '') + ': ', p = await L.open(b, '#/todo', { who: 'sam', deviceMode: 'shared', extra, wait: 1400 });
      if (off) {   // the same kind of slip where there is no prep page under it
        await p.evaluate(() => { location.hash = '#/recipes'; }); await run(p, 700);
        await p.evaluate(() => { window.__undone = 0; LK_PREP.toast('Done: Call the quokka farm', { label: 'Undo', fn: () => { window.__undone++; } }); });
      } else await p.click('[data-p="todo-tick"][data-id="t1"]');
      await run(p, 300);
      ok(/quokka/.test(await slip(p)) && !!await p.$('.p-toast-btn'), at + 'the slip says the job, with Undo (' + await slip(p) + ')');
      const btn = await p.$('.p-toast-btn');
      if (how === 'Sign out') await p.evaluate(() => LK_PREP.signOut(true));
      else if (how === 'a lock') await p.evaluate(() => LK_PREP.nightLock());
      else await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); });
      await run(p, 400);
      if (how === 'Sign out') ok(/Signed out/.test(await slip(p)), at + 'Signed out is said (' + await slip(p) + ')');
      ok(!/quokka/i.test(await page(p)) && !await p.$('.p-toast-btn'), at + 'the job, its Undo and the read-out words are gone (' + await slip(p) + ')');
      if (off) await btn.evaluate(e => e.click()).catch(() => {}); else await undo(p);
      await run(p, 300);
      ok(off ? !await p.evaluate(() => window.__undone && document.querySelector('.p-toast-btn')) : await done(p) === 'done', at + 'an Undo tapped here changes nothing');
      if (how === 'a lock' && !off) {
        // an answer with an Undo that comes only now
        await p.evaluate(() => LK_PREP.toast('Removed the quokka order', { label: 'Undo', fn: () => {} })); await run(p, 300);
        ok(!/quokka/i.test(await page(p)) && !await p.$('.p-toast-btn'), at + 'nor does one that comes after the lock show, or get read out');
        for (let i = 0; i < 2; i++) if (await p.evaluate(() => !!LK_PREP.workLock())) { await p.evaluate(() => { const x = document.querySelector('[data-p="who-change"]'); if (x) x.click(); }); await run(p, 400); }
      }
      if (how !== 'a new sign-in on the device' && !(how === 'a lock' && off)) {
        if (off) { await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 600); }
        ok(await enter(p, 'bo') === 'bo', at + 'Bo signs in inside its nine seconds');
        ok(!/quokka/i.test(await slip(p)) && !await p.evaluate(() => LK_PREP.state.toastOld), at + 'and has no slip or chip of Sam\'s (' + await slip(p) + ')');
        if (!off) { await undo(p); await run(p, 300); ok(await done(p) === 'done', at + 'nor an Undo to tap'); }
      }
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
    // the editors' own slip: a refusal stays for its person behind a lock, and goes at a hand-over
    for (const how of ['a lock', 'Sign out']) {
      const at = 'an editor\'s own slip, ' + how + ': ', p = await L.open(b, '#/recipes', { who: 'ann', deviceMode: 'shared', wait: 1200 });
      await p.evaluate(() => { const e = document.createElement('div'); e.className = 'p-toasts mg-toasts'; e.innerHTML = '<div class="p-toast p-toast-bad"><span class="p-toast-msg">Not saved: Quokka stock</span><button type="button" class="p-toast-btn">OK</button></div>'; document.body.appendChild(e); });
      await p.evaluate(how => how === 'a lock' ? LK_PREP.nightLock() : LK_PREP.signOut(true), how); await run(p, 400);
      ok(!/quokka/i.test(await page(p)), at + 'it is off the screen');
      await p.evaluate(() => { location.hash = '#/prep'; }); await run(p, 600);
      if (how === 'a lock') { ok(await enter(p, 'ann') === 'ann', at + 'Ann is back'); ok(/Not saved: Quokka stock/.test(await slip(p)), at + 'and reads it (' + await slip(p) + ')'); }
      else { ok(await enter(p, 'bo') === 'bo', at + 'Bo is in'); ok(!/quokka/i.test(await page(p)), at + 'and reads nothing of it'); }
      ok(!p.errors.length, at + 'no page errors ' + p.errors.join(' | ')); await p.context().close();
    }
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
