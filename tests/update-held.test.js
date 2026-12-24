// Update now behind a lock that keeps somebody's work (24 Dec 2026, docs/device-sessions.md). It asked the ordinary
// question, with no name, and one tap on Discard let that work go with no PIN. Now it says whose work waits, in the lock
// card's own words. Not me stays the one way to let it go.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN].concat(p).join('/'), ASK = '#lk-update-confirm', BTN = '.upd-bar button', WORDS = 'Quokka stock';
const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
const CFG = { people: [person('sam', 'Sam', 'head'), person('ann', 'Ann', 'sous'), person('bo', 'Bo', 'staff')], headId: 'sam', staffIds: ['sam', 'ann', 'bo'], sousIds: ['sam', 'ann'] }, PINS = { sam: '1111', bo: '3333' };
const CARD = "Sam's work is kept in this tab. Sam's PIN finishes it. Not Sam? Tap Not me twice to let it go.", NOBODY = "Your work is kept in this tab. Enter the same person's PIN to finish. Keep the book open.", SHIFT = "Bo's work is kept in this tab. Bo taps their name to finish it.";
const run = async (p, ms) => { await p.clock.runFor(ms).catch(() => {}); await L.settle(p, 300); };
const go = async (p, hash) => { await p.evaluate(h => { location.hash = h; }, hash); await run(p, 800); };
const at0 = p => p.evaluate(() => ({ same: !!window.__same, who: LK_PREP.state.who || '', access: LK_PREP.privateAccess(), locked: !!LK_PREP.workLock(), held: LK_PREP.blockedRecorder() || '', text: LK_PREP.state.text || '' }));
const slip = p => p.evaluate(() => [...document.querySelectorAll('.p-toast-msg')].filter(e => e.getClientRects().length).map(e => e.textContent).join(' | '));
const asked = async p => !!await p.$(ASK);
// after a tap that updates at once the old page can go while it is asked: then no question is up (settled() looks at the new one next)
const askedGoing = p => asked(p).catch(e => { if (!/context was destroyed/.test(e.message)) throw e; return false; });
const tapUpdate = async p => { await p.locator(BTN).click(); await run(p, 500); };
// the book opens itself again (window.__same is gone). The old page can go while it is asked: only then it is asked again
const opened = async p => {
  for (const end = Date.now() + 10000; Date.now() < end; await new Promise(r => setTimeout(r, 50))) {
    try { if (await p.evaluate(() => !window.__same && document.readyState === 'complete' && !!window.LK_PREP)) return true; } catch (e) { if (!/context was destroyed/.test(e.message)) throw e; }
  }
  return false;
};
const settled = async p => { await opened(p); await L.settle(p, 900); await run(p, 900); };
const lock = async p => { await p.evaluate(() => LK_PREP.nightLock()); await run(p, 500); };
const pin = async (p, id) => { if (!/^#\/prep/.test(await p.evaluate(() => location.hash))) await go(p, '#/prep'); if (!await p.$('#pf1')) { await p.click('.p-name[data-id="' + id + '"]'); await run(p, 400); } await p.fill('#pf1', PINS[id]); await run(p, 1500); };
const notMe = async p => { if (!/^#\/prep/.test(await p.evaluate(() => location.hash))) await go(p, '#/prep'); for (let i = 0; i < 2; i++) if (await p.evaluate(() => !!LK_PREP.workLock())) { await p.click('[data-p="who-change"]'); await run(p, 400); } };
(async () => {
  const b = await L.start(), only = process.env.LK_ONLY;
  const test = async (at, o, fn) => {
    if (only && !at.startsWith(only)) return;
    const p = await L.open(b, '#/prep', Object.assign({ who: 'sam', deviceMode: 'shared', wait: 1400, width: 390, height: 844, extra: { [key('config', 'main')]: CFG } }, o));
    p.setDefaultTimeout(6000); const beside = []; p.on('dialog', d => { beside.push(d.type()); d.accept().catch(() => {}); });
    try {
      await p.evaluate(() => { window.__same = true; navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: 'lk-new' })); }); await run(p, 400);
      await fn(p, at + ': ', beside); ok(!p.errors.length, at + ': no page errors ' + p.errors.join(' | '));
    } catch (e) { ok(false, at + ': ' + String(e.message || e).split('\n')[0]); }
    await p.context().close();
  };
  const type = async p => { await L.pLog(p); await p.fill('#p-text', WORDS); await p.evaluate(() => document.activeElement.blur()); await run(p, 300); };
  // the strip is there before the lock (a tap on Update now, then Keep working), as it is when somebody walks off
  const strip = async p => { await p.evaluate(() => LK_UPDATE.now()); await run(p, 500); };

  for (const from of ['#/prep', '#/', '#/settings']) for (const width of [390, 1280]) for (const next of width === 390 ? ['sam', 'not me'] : ['sam']) await test('held work, ' + from + ', ' + width + ', then ' + next, { width, height: width === 390 ? 844 : 900 }, async (p, at) => {
    await type(p); await strip(p);
    ok(await asked(p) && /You have changes that are not saved/.test(await p.innerText(ASK)), at + 'signed in, Sam gets the ordinary question');
    await p.click('[data-update="keep"]'); await run(p, 300); await lock(p); if (from !== '#/prep') await go(p, from);
    for (const n of ['first', 'second']) {
      await tapUpdate(p); const s = await at0(p), said = await slip(p);
      ok(!await asked(p) && said === CARD, at + 'the ' + n + ' tap opens no question and says whose work waits (' + said + ')');
      ok(s.same && s.locked && !s.access && s.held === 'sam' && s.text === WORDS, at + 'and nothing has gone ' + JSON.stringify(s));
    }
    ok(await p.isVisible(BTN) && await p.evaluate(() => { const e = document.querySelector('.p-toast'), r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth; }), at + 'the strip stays and the slip fits');
    if (next === 'sam') {
      await pin(p, 'sam'); const s = await at0(p); ok(s.access && s.who === 'sam' && s.text === WORDS, at + 'Sam\'s PIN brings the words back ' + JSON.stringify(s));
      if (!await p.isVisible(BTN).catch(() => false)) await strip(p); else await p.evaluate(() => LK_UPDATE.now());
      await run(p, 500); ok(await asked(p), at + 'and Update now asks Sam as usual'); await p.click('[data-update="discard"]');
    } else { await notMe(p); const s = await at0(p); ok(!s.who && !s.locked && !s.text, at + 'Not me twice lets it go ' + JSON.stringify(s)); await tapUpdate(p); ok(!await askedGoing(p), at + 'then Update now asks nothing'); }
    await settled(p); ok(!(await at0(p)).same, at + 'and one tap updates the book');
  });
  await test('no name known', {}, async (p, at) => {
    await type(p); await lock(p); await p.evaluate(([k, c]) => __fake.write(k, Object.assign({}, c, { people: c.people.filter(x => x.id !== 'sam'), staffIds: ['ann', 'bo'] })), [key('config', 'main'), CFG]); await run(p, 600);
    await strip(p); const card = await p.innerText('body'), said = await slip(p), s = await at0(p);
    ok(!await asked(p) && s.same && s.text === WORDS && (said === NOBODY || said === CARD.replace("Sam's PIN finishes it. ", '')) && card.replace(said, '').includes(said), at + 'the slip says what the card says (' + said + ')');
  });
  await test('the shift card', { who: 'bo', noTok: true }, async (p, at) => {
    await pin(p, 'bo'); await go(p, '#/prep'); await type(p); await run(p, 11 * 60000); ok(!!await p.$('.p-shift'), at + 'the names are up');
    await strip(p); ok(!await asked(p) && await slip(p) === SHIFT && (await p.innerText('.p-shift')).includes(SHIFT), at + 'the slip uses the card\'s sentence (' + await slip(p) + ')');
    await p.click('.p-shift-name[data-id="bo"]'); await run(p, 1500); const s = await at0(p); ok(s.access && s.who === 'bo' && s.text === WORDS, at + 'Bo\'s name brings the words back ' + JSON.stringify(s));
  });
  await test('a personal phone at a lock', { deviceMode: 'personal' }, async (p, at) => {
    await type(p); await p.evaluate(async () => { const fb = await LK_PREP.book().ready(); await fb.au.updateCurrentUser(fb.auth, { uid: 'anon-new', isAnonymous: true }); }); await run(p, 1200);
    await strip(p); const s = await at0(p); ok(s.locked && !await asked(p) && await slip(p) === CARD && s.text === WORDS, at + 'the same words (' + await slip(p) + ')');
  });
  // Sam said Discard and update, the signal check is slow, and the screen locks before the answer (25 Dec 2026)
  const slow = async p => {
    let open, hit = false; const gate = new Promise(r => { open = r; });
    await p.route(u => u.pathname.endsWith('/index.html'), async r => { if (r.request().method() !== 'HEAD') return r.fallback(); hit = true; await gate; return r.fallback(); });
    await type(p); await strip(p); await p.click('[data-update="discard"]'); for (let i = 0; i < 40 && !hit; i++) await L.settle(p, 50);
    return { hit: () => hit, answer: async () => { open(); await L.settle(p, 600); await run(p, 300); } };
  };
  const bar = p => p.evaluate(() => (document.querySelector('.upd-bar') || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim());
  const MORE = WORDS + ' two trays', OFFER = 'New version available. Update now';
  for (const width of [390, 1280]) { const size = { width, height: width === 390 ? 844 : 900 };
    await test('new words after the yes, then the lock, ' + width, size, async (p, at) => {
      const s = await slow(p); ok(s.hit() && (await at0(p)).same, at + 'the update waits for its answer');
      await p.fill('#p-text', MORE); await p.evaluate(() => document.activeElement.blur()); await run(p, 200); await lock(p); await s.answer();
      let a = await at0(p); ok(!await asked(p) && !await slip(p), at + 'the answer opens no question and shows no slip by itself (' + await slip(p) + ')');
      ok(a.same && a.locked && !a.access && a.held === 'sam' && a.text === MORE && await bar(p) === OFFER, at + 'the update stops, the words stay and the strip offers it again (' + await bar(p) + ') ' + JSON.stringify(a));
      await run(p, 60000); ok((await at0(p)).same && !await asked(p), at + 'and it does not start again by itself');
      await strip(p); ok(!await asked(p) && await slip(p) === CARD, at + 'a tap says whose work waits (' + await slip(p) + ')');
      await pin(p, 'sam'); a = await at0(p); ok(a.access && a.text === MORE, at + 'Sam\'s PIN brings the new words back ' + JSON.stringify(a)); await strip(p); ok(await asked(p), at + 'and Sam is asked again');
    });
    await test('nothing new after the yes, then the lock, ' + width, size, async (p, at) => {
      const s = await slow(p); await lock(p); ok(s.hit() && (await at0(p)).same, at + 'the update waits for its answer'); await s.answer(); await settled(p);
      const a = await at0(p); ok(!a.same && a.locked && !a.access && !a.text && !await asked(p), at + 'it runs, as Sam agreed, and the screen is still locked ' + JSON.stringify(a));
    });
    for (const first of ['question', 'lock']) await test('the ' + first + ' first, in the same moment, ' + width, size, async (p, at) => {
      await type(p); await p.evaluate(f => { const both = [() => LK_UPDATE.now(), () => LK_PREP.nightLock()]; if (f === 'lock') both.reverse(); both.forEach(x => x()); }, first); await run(p, 600);
      const a = await at0(p); ok(!await asked(p) && a.same && a.locked && a.held === 'sam' && a.text === WORDS, at + 'no question is left over the lock ' + JSON.stringify(a));
      await strip(p); ok(!await asked(p) && await slip(p) === CARD, at + 'and the next tap says whose work waits (' + await slip(p) + ')');
    });
  }
  await test('Check for an update answers after the lock', {}, async (p, at) => {
    await type(p); await lock(p); await p.evaluate(() => LK_UPDATE.now(true)); await run(p, 500);
    ok(!await asked(p) && !await slip(p) && await bar(p) === OFFER && (await at0(p)).text === WORDS, at + 'the strip offers it, with no slip nobody tapped for (' + await slip(p) + ')');
  });
  // a refused line, with other words in the box: only the slip says that it did not save, so Update now must not take its place
  for (const width of [390, 1280]) for (const soon of [true, false]) await test('a Not saved slip behind the lock, ' + width + (soon ? ', the PIN at once' : ', the PIN later'), { width, height: width === 390 ? 844 : 900 }, async (p, at) => {
    await p.evaluate(() => { __fake.deny = /\/items\//; }); await L.pLog(p); await p.fill('#p-text', 'Refused quince'); await p.press('#p-text', 'Enter');
    await p.fill('#p-text', WORDS); await p.evaluate(() => document.activeElement.blur()); await run(p, 1500);
    const was = await slip(p); ok(/^Not saved: Refused quince\./.test(was), at + 'Sam is told (' + was + ')');
    await lock(p); ok(!await slip(p), at + 'the lock hides it');
    for (const n of ['first', 'second']) { await strip(p); ok(!await asked(p) && await slip(p) === CARD, at + 'the ' + n + ' tap says whose work waits (' + await slip(p) + ')'); }
    if (!soon) { await run(p, 10000); ok(!await slip(p), at + 'those words go by themselves, and the hidden slip stays hidden (' + await slip(p) + ')'); }
    await pin(p, 'sam'); const s = await at0(p); ok(s.access && s.text === WORDS && await slip(p) === was, at + 'after Sam\'s PIN the Not saved slip is there again, by itself (' + await slip(p) + ')');
    await p.click('.p-toast-bad button'); await run(p, 300); ok(!await slip(p), at + 'and OK puts it away');
  });
  await test('a Not saved slip behind the lock, then not me', {}, async (p, at) => {
    await p.evaluate(() => { __fake.deny = /\/items\//; }); await L.pLog(p); await p.fill('#p-text', 'Refused quince'); await p.press('#p-text', 'Enter');
    await p.fill('#p-text', WORDS); await p.evaluate(() => document.activeElement.blur()); await run(p, 1500); await lock(p); await strip(p); await notMe(p); await pin(p, 'bo'); await run(p, 10000);
    ok((await at0(p)).who === 'bo' && !/quince/i.test(await slip(p) + await p.innerText('body')), at + 'the next person never sees it (' + await slip(p) + ')');
  });
  await test('Check for an update in Settings, tapped behind the lock', {}, async (p, at) => {
    await type(p); await lock(p); await go(p, '#/settings'); await p.evaluate(() => { LK_UPDATE.state = () => 'current'; LK_UPDATE.check = () => Promise.resolve('ready'); document.querySelector('[data-act="updcheck"]').click(); }); await run(p, 600);
    ok(!await asked(p) && await slip(p) === CARD && (await at0(p)).same, at + 'it says whose work waits (' + await slip(p) + ')');
  });
  await test('Check for an update in Settings, the lock before its answer', {}, async (p, at) => {
    await type(p); await go(p, '#/settings'); await p.evaluate(() => { LK_UPDATE.state = () => 'current'; LK_UPDATE.check = () => new Promise(r => { window.__answer = r; }); document.querySelector('[data-act="updcheck"]').click(); }); await lock(p); await p.evaluate(() => __answer('ready')); await run(p, 600);
    ok(!await asked(p) && !await slip(p) && (await at0(p)).same, at + 'no question and no slip (' + await slip(p) + ')');
  });
  await test('no signal after the yes, then the lock', {}, async (p, at) => {
    await type(p); await strip(p); await p.context().setOffline(true); await p.click('[data-update="discard"]'); await run(p, 800); await lock(p); const a = await at0(p); await p.context().setOffline(false);
    await strip(p); await settled(p); const s = await at0(p); ok(a.same && a.locked && !s.same && s.locked && !s.access, at + 'the yes still counts at the next tap, and the screen stays locked ' + JSON.stringify(s));
  });
  await test('nothing held', {}, async (p, at) => {
    await lock(p); await strip(p); ok(!await askedGoing(p), at + 'no question'); await settled(p);
    const s = await at0(p); ok(!s.same && s.locked && !s.access && s.who === 'sam', at + 'the book updates and the screen is still locked ' + JSON.stringify(s));
  });
  await test('a change still being sent', {}, async (p, at) => {
    await L.pLog(p); await p.evaluate(() => { __fake.mode = 'hold'; }); await p.fill('#p-text', WORDS); await p.press('#p-text', 'Enter'); await run(p, 500); await lock(p); await strip(p);
    ok((await p.innerText('.upd-bar')).replace(/\s+/g, ' ').includes('Not sent yet. It updates once sent.') && !await asked(p) && !(await slip(p)).includes('work is kept') && (await at0(p)).same, at + 'Not sent yet comes first (' + await slip(p) + ')');
  });
  // js/prep.js from before this, or one that fails: today's question, never a dead button
  for (const how of ['missing', 'failing']) await test('the words are ' + how, {}, async (p, at) => {
    await type(p); await lock(p); await p.evaluate(how => { if (how === 'missing') delete LK_PREP.heldSay; else LK_PREP.heldSay = () => { throw new Error('made up'); }; }, how);
    await strip(p); ok(await asked(p) && (await at0(p)).same, at + 'the ordinary question comes'); await p.click('[data-update="keep"]'); await run(p, 300); ok(!await asked(p) && (await at0(p)).text === WORDS, at + 'and Keep working closes it');
  });
  await test('js/prep.js itself is missing', {}, async (p, at) => { await p.evaluate(() => { window.LK_PREP = undefined; LK_UPDATE.now(); }); await settled(p); ok(!(await at0(p)).same, at + 'Update now still updates'); });
  await b.close(); L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
