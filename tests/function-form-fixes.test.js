// Manage functions form fixes (13 Nov 2026): a booking with its start TBC saves again, staggered times typed by hand move
// with the date, a duplicate keeps food after midnight on the next day, guests the page cannot save are named before the
// save, the review shows only what the kitchen sees, and a reschedule notice never shows a false time.
const L = require('./lib');
const M = require('../js/functions.js');
const { R, ok } = L.results(), { txt, tap } = L;
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const store = page => page.evaluate(() => window.__fake.dump());
const today = L.ymd(new Date(L.NOW)), tomorrow = M.addDays(today, 1), day2 = M.addDays(today, 2), day3 = M.addDays(today, 3);
// a time left at 0 shows as Thu 1 Jan 1970. The test's own days are taken out of the words first: around New Year one of
// them really is 1 Jan (30 Dec 2026)
const saysEpoch = t => /1970|(?<!\d)1 Jan/.test([today, tomorrow, day2, day3].reduce((w, d) => w.split(M.dayName(d)).join(''), t));
const at = (ymd, hm) => M.kat(ymd, M.hmMin(hm));
const PEOPLE = [
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'fay', name: 'Fay', role: 'fnc', add: false, tick: false, del: false, fn: true, active: true }
];
const CFG = { people: PEOPLE, sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'fay'], fnIds: ['fay'], showBadges: true };
const base = {
  [fsKey(['config', 'main'])]: CFG,
  [fsKey(['staffpins', 'fay'])]: { hash: L.sha('lk:fay:5151') }, [fsKey(['pinset', 'fay'])]: { at: 1 },
  [fsKey(['drinks', 'fay'])]: { kind: 'flat', at: 1, by: 'fay' }
};
// a saved function the way the book writes it
function fn(o) {
  const date = o.date || today, rounds = (o.rounds || ['18:30']).map(x => Array.isArray(x) ? { at: at(x[0], x[1]), note: '' } : { at: at(date, x), note: '' });
  const f = { v: o.v || 1, status: o.status || 'confirmed', name: o.name || 'Smith 50th', date, start: o.start === 0 ? 0 : at(date, o.start || '18:00'), st: o.start === 0, loc: 'Beer garden', guests: 60, gu: false,
    mode: rounds.length > 1 ? 'stag' : 'all', notes: o.notes || '', kc: '', kcBy: '', kcAt: 0, rounds,
    lines: (o.lines || [['pizza-platter', 'Pizza Platter', [3]]]).map(([rid, name, a]) => ({ rid, name, unit: 'platter', spec: 'Per platter.', fp: '', qty: a.reduce((s, x) => s + x, 0), u: M.toU(a) })),
    was: o.was || {}, chg: [], cBy: 'fay', cAt: L.NOW - 86400000, confBy: 'fay', confAt: L.NOW - 86400000, by: 'fay', upd: L.NOW - 3600000 };
  return M.derive(f);
}
const extra = docs => Object.assign({}, base, ...Object.keys(docs).map(id => ({ [fsKey(['functions', id])]: docs[id] })));
const setV = async (p, sel, v) => { await p.fill(sel, v); await p.$eval(sel, e => e.dispatchEvent(new Event('change', { bubbles: true }))); await L.settle(p, 80); };
const saved = async (p, name) => Object.values(await store(p)).filter(x => x && x.name === name && x.status)[0];

(async () => {
  const b = await L.start();
  let p;

  // 1. a function confirmed with its start TBC opens again with no 1970 date, and Save changes goes through
  p = await L.open(b, '#/functions/new', { who: 'fay', extra: base, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-ff="st"]'));
  await p.fill('[data-ff="name"]', 'Tbc party');
  await setV(p, '[data-ff="date"]', day2);
  await p.click('[data-ff="st"]'); await L.settle(p, 150);
  await p.click('[data-ff="gu"]'); await L.settle(p, 150);
  await L.pick(p, '#fe-platter', 'pizza-platter'); await L.settle(p, 100);
  await setV(p, '[data-ff="qty0"]', '4');
  await tap(p, '[data-fe="review"]'); await L.settle(p, 200);
  await tap(p, '[data-fe="confirm"]');
  await L.waitFor(p, () => /Confirmed/.test((document.querySelector('.fe-head') || {}).textContent || ''));
  let s = await store(p);
  const tbcKey = Object.keys(s).filter(k => /\/functions\/[^/]+$/.test(k) && s[k].name === 'Tbc party')[0], tbcId = tbcKey.split('/').pop();
  ok(s[tbcKey].start === 0 && s[tbcKey].rounds[0].at === 0, 'TBC: saved confirmed with no start and no food time');
  await p.context().close();
  p = await L.open(b, '#/functions/' + encodeURIComponent(tbcId), { who: 'fay', extra: s, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-ff="notes"]'));
  ok(await p.$eval('[data-ff="foodDate"]', e => e.value) === day2 && await p.$eval('[data-ff="foodT"]', e => e.value) === '' && !saysEpoch(await txt(p, '#fe-root') || ''),
    'TBC reopened: food goes out on the function\'s date with no time, never 01/01/1970 (' + await p.$eval('[data-ff="foodDate"]', e => e.value) + ')');
  await p.fill('[data-ff="notes"]', 'Cake at 20:00.');
  await tap(p, '[data-fe="save"]');
  await L.waitFor(p, () => /Version 2/.test((document.getElementById('fe-root') || {}).textContent || ''), null, 6000).catch(() => {});
  s = await store(p);
  ok(s[tbcKey].v === 2 && s[tbcKey].notes === 'Cake at 20:00.' && s[tbcKey].status === 'confirmed' && s[tbcKey].start === 0 && !(await p.$('.fe-probs')),
    'TBC reopened: Save changes saves the note, still confirmed and TBC (' + (await txt(p, '.fe-probs') || 'no problems') + ')');
  ok(p.errors.length === 0, 'TBC: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // 2. staggered rounds 18:00, 18:30 and 19:00; round 3 typed as 20:00 and saved; the date moves a day and 20:00 stays
  const stag = fn({ name: 'Stagger do', date: day2, start: '18:00', rounds: ['18:00', '18:30', '19:00'], lines: [['pizza-platter', 'Pizza Platter', [1, 1, 1]]] });
  p = await L.open(b, '#/functions/stag', { who: 'fay', extra: extra({ stag }), wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-ff="rt2"]'));
  await setV(p, '[data-ff="rt2"]', '20:00');
  await tap(p, '[data-fe="save"]');
  await L.waitFor(p, () => /Version 2/.test((document.getElementById('fe-root') || {}).textContent || ''), null, 6000).catch(() => {});
  ok((await store(p))[fsKey(['functions', 'stag'])].rounds[2].at === at(day2, '20:00'), 'staggered: round 3 saved at 20:00');
  await setV(p, '[data-ff="date"]', day3);
  const times = await p.$$eval('[data-ff^="rt"]', els => els.map(e => e.value));
  ok(JSON.stringify(times) === JSON.stringify(['18:00', '18:30', '20:00']), 'staggered: moving the date keeps every round\'s time, 20:00 included (' + times.join(', ') + ')');
  await tap(p, '[data-fe="save"]');
  await L.waitFor(p, () => /Version 3/.test((document.getElementById('fe-root') || {}).textContent || ''), null, 6000).catch(() => {});
  const moved = (await store(p))[fsKey(['functions', 'stag'])];
  ok(moved.date === day3 && JSON.stringify(moved.rounds.map(r => r.at)) === JSON.stringify([at(day3, '18:00'), at(day3, '18:30'), at(day3, '20:00')]), 'staggered: saved on the new day with round 3 at 20:00');
  ok(p.errors.length === 0, 'staggered: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // 3. a duplicate of a late function: event 22:00, rounds 23:30 and 00:30 the next day. Picked for another date, the
  // 00:30 round is on the day after that date, not before the event
  const late = fn({ name: 'Night owls', date: today, start: '22:00', rounds: [[today, '23:30'], [tomorrow, '00:30']], lines: [['pizza-platter', 'Pizza Platter', [2, 2]]] });
  p = await L.open(b, '#/functions/late', { who: 'fay', extra: extra({ late }), wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-fe="dup"]'));
  await tap(p, '[data-fe="dup"]'); await L.settle(p, 300);
  await setV(p, '[data-ff="date"]', day2);
  ok(/next day/.test(await txt(p, '.fe-grid') || '') && await p.$eval('[data-ff="rt1"]', e => e.value) === '00:30', 'duplicate: round 2 at 00:30 says the next day after the new date');
  await tap(p, '[data-fe="save"]');
  await L.waitFor(p, () => /Version 1\./.test((document.getElementById('fe-root') || {}).textContent || ''), null, 6000).catch(() => {});
  const copy = await saved(p, 'Night owls (copy)');
  ok(!!copy && copy.date === day2 && JSON.stringify(copy.rounds.map(r => r.at)) === JSON.stringify([at(day2, '23:30'), at(day3, '00:30')]),
    'duplicate: saved with 23:30 on the new date and 00:30 on the day after (' + (copy && copy.rounds.map(r => M.kday(r.at) + ' ' + M.kclock(r.at)).join(', ')) + ')');
  ok(p.errors.length === 0, 'duplicate: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  // the same with the date taken out and a new one picked on the function itself
  p = await L.open(b, '#/functions/late', { who: 'fay', extra: extra({ late }), wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-ff="rt1"]'));
  await setV(p, '[data-ff="date"]', '');
  await setV(p, '[data-ff="date"]', day2);
  await tap(p, '[data-fe="save"]');
  await L.waitFor(p, () => /Version 2/.test((document.getElementById('fe-root') || {}).textContent || ''), null, 6000).catch(() => {});
  const again = (await store(p))[fsKey(['functions', 'late'])];
  ok(again.date === day2 && JSON.stringify(again.rounds.map(r => r.at)) === JSON.stringify([at(day2, '23:30'), at(day3, '00:30')]),
    'date taken out and picked again: 23:30 on the new date, 00:30 the day after (' + again.rounds.map(r => M.kday(r.at) + ' ' + M.kclock(r.at)).join(', ') + ')');
  ok(p.errors.length === 0, 'date taken out: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // 4. guests the rules refuse (not a whole number, or over 2000) are named on Save draft too, and nothing is sent
  p = await L.open(b, '#/functions/new', { who: 'fay', extra: base, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-ff="guests"]'));
  await p.fill('[data-ff="name"]', 'Guest check');
  const fnDocs = async () => Object.keys(await store(p)).filter(k => /\/functions\/[^/]+$/.test(k)).length;
  for (const g of ['1.5', '-2', '1e3', '2500']) {
    await p.fill('[data-ff="guests"]', g);
    await tap(p, '[data-fe="save"]'); await L.settle(p, 300);
    ok(await fnDocs() === 0 && /Guests: a whole number(, 1 or more| up to 2000)/.test(await txt(p, '.fe-probs') || '') && ((await txt(p, '.fe-probs')) || '').split('Guests:').length === 2 && !/Functions/.test(await txt(p, '#fe-root .p-err') || ''),
      'guests "' + g + '": Save draft names the guests as wrong, once, and sends nothing (' + ((await txt(p, '.fe-probs')) || (await txt(p, '#fe-root .p-err')) || 'nothing said') + ')');
  }
  await p.fill('[data-ff="guests"]', '2000');
  await tap(p, '[data-fe="save"]');
  await L.waitFor(p, () => /Version 1\./.test((document.getElementById('fe-root') || {}).textContent || ''), null, 6000).catch(() => {});
  const gc = await saved(p, 'Guest check');
  ok(!!gc && gc.guests === 2000 && gc.status === 'draft', 'guests 2000: the draft saves');
  ok(p.errors.length === 0, 'guests: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // 5. Check before confirming shows what the kitchen sees, without the sheet's own Print, Change and Cancel buttons
  const draftDo = fn({ name: 'Draft do', date: day2, status: 'draft' });
  const offDo = Object.assign(fn({ name: 'Off do', date: day2, status: 'cancelled' }), { canBy: 'fay', canAt: L.NOW - 600000 });
  for (const [id, label] of [['draftDo', 'draft'], ['offDo', 'cancelled']]) {
    p = await L.open(b, '#/functions/' + id, { who: 'fay', extra: extra({ draftDo, offDo }), wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('[data-fe="review"]'));
    await tap(p, '[data-fe="review"]'); await L.settle(p, 200);
    const rv = await txt(p, '.fe-review') || '';
    ok(!!(await p.$('.fe-review .fn-sub')) && !(await p.$('.fe-review [data-fn]')) && !/Change this function|Cancel function|Undo cancel/.test(rv) && (await p.$$('.fe-review [data-fe="print"]')).length === 1 && !!(await p.$('.fe-review [data-fe="confirm"]')),
      label + ': the review has the sheet, one Print and Confirm, and none of the sheet\'s own buttons (' + (await p.$$eval('.fe-review [data-fn]', e => e.map(x => x.getAttribute('data-fn')).join(','))) + ')');
    ok(p.errors.length === 0, label + ' review: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  // 6. a function moved off today while its start and food times are TBC (0): the band and the sheet say TBC and the old
  // day, never "starts 10:00" or "Thu 1 Jan"
  const tbcMoved = M.derive(Object.assign(fn({ name: 'Brown TBC', date: day2 }), { start: 0, st: true, rounds: [{ at: 0, note: '' }],
    was: { date: today, start: 0, first: 0, from: at(today, '00:00'), until: at(tomorrow, '00:00') } }));
  p = await L.open(b, '#/recipes', { who: 'ann', extra: extra({ tbcMoved }), wait: 1200 });
  await L.waitFor(p, () => /Brown TBC/.test((document.getElementById('fn-band') || {}).textContent || ''));
  const mv = (await txt(p, '#fn-band .fn-row.is-moved') || '').replace(/\s+/g, ' ');
  ok(/Rescheduled/.test(mv) && new RegExp('now ' + M.dayName(day2) + ', starts TBC, food TBC').test(mv) && !/10:00/.test(mv), 'moved, times TBC: the band says starts TBC, food TBC (' + mv + ')');
  await tap(p, '#fn-band .fn-row'); await L.settle(p, 200);
  const ban = (await txt(p, '.fn-sheet .fn-banner.is-moved') || '').replace(/\s+/g, ' ');
  ok(new RegExp('Not on ' + M.dayName(today) + ' any more: now ' + M.dayName(day2)).test(ban) && !saysEpoch(ban), 'moved, times TBC: the sheet names the old day from its saved date (' + ban + ')');
  ok(p.errors.length === 0, 'moved, times TBC: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // 7. Duplicate never drops a new function typed and not saved yet without a second tap (21 Dec 2026). The old code
  // opened the copy over the kept new draft at once, and the half-typed booking was gone without a word.
  const smithD = fn({});
  p = await L.open(b, '#/functions/new', { who: 'fay', extra: extra({ smith: smithD }), wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-ff="name"]'));
  await p.fill('[data-ff="name"]', 'Jones wedding'); await p.$eval('[data-ff="name"]', e => e.dispatchEvent(new Event('change', { bubbles: true }))); await L.settle(p, 200);
  const keptName = () => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('lk.fe.draft.new')).d.name; } catch (e) { return null; } });
  ok(await keptName() === 'Jones wedding', 'duplicate: the half-typed new function is kept on this device');
  await p.evaluate(() => { location.hash = '#/functions/smith'; });
  await L.waitFor(p, () => !!document.querySelector('[data-fe="dup"]'), null, 8000);
  await tap(p, '[data-fe="dup"]'); await L.settle(p, 200);
  const armedTxt = (await txt(p, '[data-fe="dup"]') || '').replace(/\s+/g, ' ');
  ok(/Tap again: the new function "Jones wedding" not saved yet goes/.test(armedTxt), 'duplicate: the first tap names the unsaved new function and asks again (' + armedTxt + ')');
  ok(await keptName() === 'Jones wedding' && /#\/functions\/smith$/.test(await p.evaluate(() => location.hash)), 'duplicate: after one tap the new function is still kept and the page has not moved');
  await tap(p, '[data-fe="dup"]'); await L.settle(p, 300);
  ok(await p.$eval('[data-ff="name"]', e => e.value) === 'Smith 50th (copy)', 'duplicate: the second tap opens the copy');
  ok(p.errors.length === 0, 'duplicate over a new draft: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  // an empty New function left open asks nothing: one tap duplicates, as before
  p = await L.open(b, '#/functions/new', { who: 'fay', extra: extra({ smith: smithD }), wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-ff="name"]'));
  await p.evaluate(() => { location.hash = '#/functions/smith'; });
  await L.waitFor(p, () => !!document.querySelector('[data-fe="dup"]'), null, 8000);
  await tap(p, '[data-fe="dup"]'); await L.settle(p, 300);
  ok(await p.$eval('[data-ff="name"]', e => e.value) === 'Smith 50th (copy)', 'duplicate: with nothing typed in New function, one tap copies');
  ok(p.errors.length === 0, 'duplicate, nothing kept: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // The status tag in the form's head keeps its own height beside Print function at every width: from 768 px the row
  // stretched it to the button's 48 px with its words at the top (audit, 15 Nov 2026)
  for (const w of [390, 768, 1280]) {
    p = await L.open(b, '#/functions/stag', { who: 'fay', extra: extra({ stag }), wait: 1500, width: w });
    await L.waitFor(p, () => !!document.querySelector('.fe-head .fn-tag'), null, 8000).catch(() => {});
    const th = await p.evaluate(() => { const t = document.querySelector('.fe-head .fn-tag'); return t ? Math.round(t.getBoundingClientRect().height) : -1; });
    ok(th > 0 && th <= 24, w + ' px: the status tag is its own height beside Print function (' + th + ' px)');
    await p.context().close();
  }
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
