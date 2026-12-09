/*
  Cancelled functions (head chef, 9 Dec 2026, docs/cancelled-fn-options/brief.md):
    1. Tonight's function leads the band and the Prep strip; a cancellation for today comes second, named, with
       "do not send" (on a phone the strip gives it a second line), never counted away in "+N".
    2. Anyone in the kitchen with a PIN (never Functions-only staff) taps Clear for everyone in the function's sheet.
       One read and one write of seen alone (by and the version stay); it leaves the band, the strip, Home and Coming
       up; #/fn and the sheet say who cleared it; their own Undo puts it back.
    3. No signal: nothing is cleared, and the page says so in red.
  The checks marked (old) failed on the code before this change. People and bookings are made up.
*/
const L = require('./lib');
const M = require('../js/functions.js');
const { R, ok } = L.results();
const key = p => ['kitchens', L.PIN].concat(p).join('/');
const DAY = 86400000, today = L.ymd(new Date(L.NOW)), at = (d, hm) => M.kat(d, M.hmMin(hm));
const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
const cfg = { people: [P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'staff'), P('bo', 'Bo', 'staff'), { id: 'finn', name: 'Finn', role: 'fnc', active: true }],
  headId: 'sam', sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'bo', 'finn'], fnIds: ['finn'], fnOnlyIds: ['finn'], showBadges: true };
function fn(id, name, plus, start, round, o) {
  o = o || {};
  const date = M.addDays(today, plus);
  const f = { v: 2, status: o.status || 'confirmed', name, date, start: at(date, start), loc: 'Function room', guests: 40, mode: 'all', notes: '', kc: '', kcBy: '', kcAt: 0,
    rounds: [{ at: at(date, round), note: '' }], lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: '', fp: '', qty: 4, u: M.toU([4]) }],
    was: {}, chg: [], cBy: 'finn', cAt: L.NOW - 9 * DAY, confBy: 'finn', confAt: L.NOW - 8 * DAY, by: 'finn', upd: L.NOW - DAY, od: '' };
  if (f.status === 'cancelled') { f.canBy = 'finn'; f.canAt = o.canAt || L.NOW - 4 * 3600000; f.upd = f.canAt; }
  if (o.seen) f.seen = Object.assign({ c: f.canAt }, o.seen);
  return M.derive(f);
}
const FN = {
  smith: fn('smith', 'Smith 60th', 0, '18:00', '18:30', { status: 'cancelled' }),
  jones: fn('jones', 'Jones wedding', 0, '18:30', '19:00'),
  brown: fn('brown', 'Brown wake', 1, '11:30', '12:00', { status: 'cancelled', canAt: L.NOW - DAY }),
  lee: fn('lee', 'Lee birthday', 3, '18:00', '18:30')
};
const extra = fns => Object.assign({ [key(['config', 'main'])]: cfg, [key(['pinset', 'finn'])]: { at: 1 }, [key(['staffpins', 'finn'])]: { hash: L.sha('lk:finn:5252') } }, ...Object.entries(fns).map(([id, f]) => ({ [key(['functions', id])]: f })));
const open = (b, hash, fns, o) => L.open(b, hash, Object.assign({ who: 'ann', width: 390, height: 844, touch: true, wait: 1800, extra: extra(fns) }, o || {}));
const bandText = p => p.evaluate(() => ((document.getElementById('fn-band') || {}).textContent || '').replace(/\s+/g, ' ').trim());
const stored = (p, id) => p.evaluate(k => __fake.dump()[k], key(['functions', id]));

(async () => {
  // the order and the mark, without a page
  ok(JSON.stringify(M.liveFirst([{ kind: 'cancelled', n: 1 }, { kind: 'on', n: 2 }, { kind: 'on', n: 3 }]).map(x => x.n)) === '[2,1,3]', 'a cancellation goes right after the first function on');
  ok(JSON.stringify(M.liveFirst([{ kind: 'cancelled', n: 1 }, { kind: 'tomorrow', n: 2 }]).map(x => x.n)) === '[1,2]', 'with nothing on tonight a cancellation still leads');
  ok(M.cleared(Object.assign({}, FN.smith, { seen: { c: FN.smith.canAt, by: 'ann', at: L.NOW } })) && !M.cleared(Object.assign({}, FN.smith, { seen: { c: FN.smith.canAt - 1, by: 'ann', at: L.NOW } })),
    'a clear counts only for the cancellation it names (a new cancel after Back on shows again)');

  const b = await L.start();
  let p, bt;
  try {
    // 1. Prep: tonight's function leads the strip, the cancellation has its own line
    p = await open(b, '#/prep', FN);
    await L.waitFor(p, () => /Smith 60th/.test((document.getElementById('fn-band') || {}).textContent || ''), null, 8000).catch(() => {});
    bt = await bandText(p);
    ok(/^Functions\s*19:00 .*Jones wedding/.test(bt), '(old) Prep: tonight\'s function leads the strip, not the cancellation (' + bt + ')');
    const strip = await p.evaluate(() => {
      const x = document.querySelector('#fn-band .fn-strip-x'), b = document.querySelector('#fn-band .fn-strip-b'), t = document.querySelector('#fn-band .fn-strip-t');
      return { x: x ? x.textContent.replace(/\s+/g, ' ').trim() : '', n: !!document.querySelector('#fn-band .fn-strip-n'), h: Math.round(b.getBoundingClientRect().height),
        below: x && t ? x.getBoundingClientRect().top >= t.getBoundingClientRect().bottom - 2 : false };
    });
    ok(/Cancelled do not send · Smith 60th/.test(strip.x) && !strip.n, '(old) the cancellation is named with do not send, not counted in +N (' + strip.x + ')');
    ok(strip.below && strip.h <= 80, 'on a phone it takes a second line under tonight\'s function (' + strip.h + ' px)');
    ok(!await L.overflow(p), 'no sideways scroll at 390 px');
    await p.context().close();
    p = await open(b, '#/prep', FN, { width: 1920, height: 1080 });
    await L.waitFor(p, () => !!document.querySelector('#fn-band .fn-strip-x'), null, 8000).catch(() => {});
    ok(await p.evaluate(() => { const x = document.querySelector('#fn-band .fn-strip-x'), t = document.querySelector('#fn-band .fn-strip-t'); return !!x && Math.abs(x.getBoundingClientRect().top - t.getBoundingClientRect().top) < 6; }),
      'on a section screen the cancellation sits beside tonight\'s function, on one line');
    await p.context().close();

    // 2. Orders: the band lists tonight's function first; the cancellation keeps the band open until it is cleared
    p = await open(b, '#/orders', FN);
    await L.waitFor(p, () => document.querySelectorAll('#fn-band .fn-row').length >= 2, null, 8000).catch(() => {});
    const rows = await p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('#fn-band .fn-row'), r => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)));
    ok(/Jones wedding/.test(rows[0] || '') && /Cancelled\s*Smith 60th/.test(rows[1] || ''), '(old) the band lists tonight\'s function first, the cancellation second (' + rows.join(' | ') + ')');
    ok(await p.evaluate(() => (document.querySelector('#fn-band .fn-fold') || {}).getAttribute('aria-disabled') === 'true'), 'until it is cleared the cancellation keeps the band open');

    // 3. Ann clears it from its sheet
    await p.click('#fn-band .fn-row.is-cancelled'); await L.settle(p, 700);
    const btn = '.fn-sheet [data-fn="clear"][data-id="smith"]';
    ok(/Clear for everyone/.test(await p.locator(btn).innerText().catch(() => '')), '(old) a cook sees Clear for everyone in the cancelled function\'s sheet');
    ok(/Takes it off the work pages on every screen\. Functions keeps it, marked cancelled\./.test(await p.locator('.fn-sheet .fn-end').last().innerText()), 'one line says what it does');
    ok(await p.locator(btn).evaluate(e => e.getBoundingClientRect().height >= 44), 'the button is a 44 px tap');
    const before = await stored(p, 'smith'), reads0 = await p.evaluate(() => __fake.readLog.length);
    await p.click(btn);
    await L.waitFor(p, k => !!(__fake.dump()[k] || {}).seen, key(['functions', 'smith']), 8000).catch(() => {});
    const after = await stored(p, 'smith');
    ok(after.seen && after.seen.c === before.canAt && after.seen.by === 'ann' && after.v === before.v && after.by === before.by && after.upd === before.upd,
      'the write is the mark alone: the cancellation it is for, Ann, no new version, the booking\'s by and time kept');
    const changedKeys = [...new Set(Object.keys(before).concat(Object.keys(after)))].filter(x => JSON.stringify(before[x]) !== JSON.stringify(after[x]));
    ok(changedKeys.join() === 'seen', 'nothing else in the booking changes (' + changedKeys.join() + ')');
    // the tap's own server read of the booking, then the listener's copy of the changed booking: no other booking is read
    ok(await p.evaluate(n => __fake.readLog.slice(n).filter(r => /\/functions\/smith$/.test(r)).length <= 2, reads0), 'one read of the booking on the tap');
    await L.waitFor(p, () => /cleared for everyone/i.test(document.body.innerText), null, 5000).catch(() => {});
    ok(/Smith 60th: cleared for everyone/.test(await p.evaluate(() => document.body.innerText)), 'the answer names it, once the server has it');
    ok(/Cleared for everyone by Ann/.test(await p.locator('.fn-sheet .fn-banner').innerText()), 'the sheet says who cleared it');
    ok(/Undo clear/.test(await p.locator(btn).innerText().catch(() => '')), 'Ann gets Undo clear in the sheet');
    await p.keyboard.press('Escape'); await L.settle(p, 600);
    bt = await bandText(p);
    ok(!/Smith 60th/.test(bt) && /Jones wedding/.test(bt), 'the band no longer shows the cancellation (' + bt + ')');
    ok(await p.evaluate(() => (document.querySelector('#fn-band .fn-fold') || {}).getAttribute('aria-disabled') !== 'true'), 'the band can fold again');

    // 4. Ann's Undo puts it back
    await p.goto(L.BASE + '#/fn/smith'); await L.settle(p, 1200);
    const page = '[data-fn="clear"][data-id="smith"]';
    ok(/Undo clear/.test(await p.locator(page).innerText().catch(() => '')), 'the function\'s page offers Ann her Undo too');
    await p.click(page);
    await L.waitFor(p, k => !(__fake.dump()[k] || {}).seen, key(['functions', 'smith']), 8000).catch(() => {});
    ok(!(await stored(p, 'smith')).seen, 'Undo takes the mark off');
    await p.goto(L.BASE + '#/orders'); await L.settle(p, 1400);
    ok(/Cancelled\s*Smith 60th/.test(await bandText(p)), 'after Undo the cancellation is back on the band');
    ok(!p.errors.length, 'no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // 5. Bo, on another phone, may not undo Ann's clear; a cleared booking stays off Home and Coming up
    const done = Object.assign({}, FN, {
      smith: fn('smith', 'Smith 60th', 0, '18:00', '18:30', { status: 'cancelled', seen: { by: 'ann', at: L.NOW - 60000 } }),
      brown: fn('brown', 'Brown wake', 1, '11:30', '12:00', { status: 'cancelled', canAt: L.NOW - DAY, seen: { by: 'sam', at: L.NOW - 3600000 } }),
      // a damaged mark, as another phone could have saved it: shown as words, never markup (coding rules, Text on screen)
      evil: fn('evil', 'Odd do', 2, '18:00', '18:30', { status: 'cancelled', canAt: L.NOW - 3600000, seen: { by: 'x<i id="pwn"></i><img src=x onerror="window.__pwn=1">', at: L.NOW - 600000 } })
    });
    p = await open(b, '#/', done, { who: 'bo' });
    await L.settle(p, 800);
    const home = await p.evaluate(() => document.body.innerText);
    ok(!/Smith 60th/.test(home) && !/Brown wake/.test(home), '(old) Home and its Coming up leave cleared cancellations out');
    await p.goto(L.BASE + '#/fn/smith'); await L.settle(p, 1200);
    ok(!await p.$('[data-fn="clear"][data-id="smith"]'), 'Bo gets no Undo for Ann\'s clear');
    ok(/Cleared for everyone by Ann/.test(await p.evaluate(() => document.body.innerText)), 'the function\'s page still lists it, saying who cleared it');
    await p.goto(L.BASE + '#/fn'); await L.settle(p, 1200);
    ok(/Cleared for everyone by Ann/.test(await p.evaluate(() => (Array.prototype.find.call(document.querySelectorAll('.fn-card'), c => /Smith 60th/.test(c.textContent)) || {}).textContent || '')), 'the #/fn card says who cleared it');
    await p.goto(L.BASE + '#/fn/evil'); await L.settle(p, 1000);
    ok(await p.evaluate(() => !document.getElementById('pwn') && !window.__pwn && /Cleared for everyone by/.test(document.body.innerText)), 'a damaged name in the mark shows as words, never markup');
    await p.goto(L.BASE + '#/prep'); await L.settle(p, 1400);
    bt = await bandText(p);
    ok(/^Functions\s*19:00 .*Jones wedding/.test(bt) && !/Smith|Cancelled/.test(bt), 'a cleared cancellation is off the Prep strip (' + bt + ')');
    await p.context().close();

    // 6. Functions-only staff get no Clear; the head chef cannot clear from a phone with no signal
    p = await open(b, '#/fn/smith', FN, { who: 'finn' });
    await L.settle(p, 1200);
    ok(/Smith 60th/.test(await p.evaluate(() => document.body.innerText)) && !await p.$('[data-fn="clear"]'), 'Functions-only staff see the cancelled function but get no Clear');
    await p.context().close();
    p = await open(b, '#/fn/smith', FN, { who: 'sam' });
    await L.settle(p, 1200);
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.click('[data-fn="clear"][data-id="smith"]');
    await L.waitFor(p, () => /Not cleared\. Check the signal/.test(document.body.innerText), null, 8000).catch(() => {});
    ok(/Not cleared\. Check the signal and try again\./.test(await p.evaluate(() => document.body.innerText)) && !(await stored(p, 'smith')).seen, 'no signal: nothing is cleared, and it says so');
    ok(/Clear for everyone/.test(await p.locator('[data-fn="clear"][data-id="smith"]').innerText()), 'the button is back to try again');
    await p.context().close();
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
