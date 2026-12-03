// The drinks run takes today's saved plan too (3 Dec 2026, the smart book audit's S20): anyone on a shift that is on now,
// starts within the hour or has no hours is on the run, with no tick until they open the book. It only adds people: with
// no plan the page is as before. The test clock is 14:00 in Brisbane.
const L = require('./lib');
const { R, ok } = L.results();
const key = p => ['kitchens', L.PIN].concat(p).join('/');
const today = L.ymd(new Date(L.NOW));
const person = (id, name, role) => ({ id, name, role: role || 'staff', active: true, add: true, tick: true });
const people = [person('sam', 'Sam', 'sous'), person('ann', 'Ann'), person('bo', 'Bo'), person('kim', 'Kim'), person('lee', 'Lee'), person('max', 'Max'), person('tom', 'Tom')];
// lunch is on now, late starts at 14:30 (within the hour), dinner at 16:00 (not yet), prep has no hours
const SHIFTS = [{ id: 'lunch', name: 'Lunch', from: 600, to: 900, off: false }, { id: 'late', name: 'Late', from: 870, to: 1200, off: false },
  { id: 'dinner', name: 'Dinner', from: 960, to: 1320, off: false }, { id: 'prep', name: 'Prep', off: false }];
const usual = (id, kind) => ({ kind, size: 'reg', milk: 'full', shot: '', sugar: '', note: '', cold: '', other: '', at: 1, by: id });
const KINDS = { sam: 'flat', ann: 'latte', bo: 'cap', kim: 'long', lee: 'chai', max: 'tea', tom: 'mocha' };
const plan = { day: today, on: [{ id: 'bo', sh: 'lunch', sec: '' }, { id: 'tom', sh: 'late', sec: '' }, { id: 'kim', sh: 'dinner', sec: '' }, { id: 'lee', sh: 'prep', sec: '' }],
  br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' };
function fixture(withPlan) {
  const out = { [key(['config', 'main'])]: { people, staffIds: people.map(p => p.id), sousIds: ['sam'], showBadges: true, kitShifts: SHIFTS },
    [key(['activity', 'ann'])]: { name: 'Ann', lastSeen: L.NOW - 3600000 },
    [key(['activity', 'kim'])]: { name: 'Kim', lastSeen: L.NOW - 86400000 } };
  Object.keys(KINDS).forEach(id => { out[key(['drinks', id])] = usual(id, KINDS[id]); });
  if (withPlan) out[key(['team', today])] = plan;
  return out;
}
const ready = p => L.waitFor(p, () => !!document.querySelector('.dr-notebook .dr-mine') && !/Loading/.test(document.querySelector('.dr-mine').textContent), null, 7000);
// "Name:tick" for each row on today, in order
const team = p => p.$$eval('.dr-team .dr-row', l => l.map(e => e.querySelector('.dr-who').textContent.replace(' (you)', '') + ':' + (e.querySelector('.dr-tick').textContent ? 'y' : '-')).join(' '));
const order = p => p.$$eval('.dr-order li', l => l.map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '));
const teamReads = p => p.evaluate(() => window.__fake.reads.filter(k => /\/team\//.test(k)).length);
const planShown = p => L.waitFor(p, () => /Bo/.test((document.querySelector('.dr-team') || {}).textContent || ''), null, 6000).catch(() => false);

(async () => {
  const b = await L.start();
  // the person on the phone is always in; Sam has not opened the book today, so he is on only as the viewer
  for (const [who, want, more] of [['sam', 'Ann:y Bo:- Lee:- Sam:y Tom:-', 2], ['ann', 'Ann:y Bo:- Lee:- Tom:-', 3]]) {
    const p = await L.open(b, '#/drinks', { who, extra: fixture(true), wait: 1200 });
    await ready(p); await planShown(p);
    const t = await team(p);
    ok(t === want, who + ': on today are who opened the book (ticked) and the plan on now, starting within the hour or with no hours (no tick) (' + t + ')');
    ok(!/Kim|Max/.test(t), who + ': the dinner crew (16:00) and anyone not on the plan stay off');
    const o = await order(p);
    ok(/Cappuccino/i.test(o) && /Mocha/i.test(o) && /Chai/i.test(o) && !/Long black/i.test(o) && !/Tea\b/.test(o), who + ': the order counts their drinks (' + o.slice(0, 160) + ')');
    ok(new RegExp('Not signed in today: ' + more + ' more').test(await L.txt(p, '.dr-more') || ''), who + ': the rest wait behind the same note (' + (await L.txt(p, '.dr-more') || '') + ')');
    ok(await teamReads(p) <= 1, who + ': today\'s plan is read at most once (' + await teamReads(p) + ')');
    ok(p.errors.length === 0, who + ': no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  // no plan saved today: the page is as it was, only who opened the book
  const p = await L.open(b, '#/drinks', { who: 'sam', extra: fixture(false), wait: 1200 });
  await ready(p); await L.settle(p, 800);
  ok(await team(p) === 'Ann:y Sam:y', 'no plan: on today is who opened the book, as before (' + await team(p) + ')');
  ok(/Not signed in today: 5 more/.test(await L.txt(p, '.dr-more') || ''), 'no plan: everyone else waits behind the note');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.log(R.join('\n')); console.error(e); process.exit(1); });
