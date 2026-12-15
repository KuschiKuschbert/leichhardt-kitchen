// Who has set a PIN (15 Dec 2026, docs/chef-first.md, Sensible defaults): the head chef's People rows say who has no
// PIN yet, until when they can set one, and when that time ran out, with a No PIN yet filter. The pinset list is read
// once when People opens (one server query), never on a redraw, and a failed read shows no PIN line at all.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const row = id => '.pp-row[data-pid="' + id + '"]';
const PEOPLE = [
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'cy', name: 'Cy', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'dee', name: 'Dee', role: 'staff', add: true, tick: true, del: false, active: false }
];
const BO_UNTIL = L.NOW + 3 * 86400000, CY_UNTIL = L.NOW - 86400000;
const extra = {
  [fsKey(['config', 'main'])]: { people: PEOPLE, sousIds: ['sam'], showBadges: true, staffSee: { cleaning: true }, pinOpen: { bo: BO_UNTIL, cy: CY_UNTIL, dee: CY_UNTIL } },
  [fsKey(['pinset', 'bo'])]: undefined, [fsKey(['staffpins', 'bo'])]: undefined
};
const pinReads = p => p.evaluate(k => window.__fake.reads.filter(x => x === k).length, fsKey(['pinset']));
(async () => {
  const b = await L.start();
  const p = await L.open(b, '#/admin', { admin: true, extra, width: 1280, height: 900, wait: 1800 });
  await L.adminTab(p, 'people');
  await L.waitFor(p, () => !!document.querySelector('.pp-pin-st'));
  const until = await p.evaluate(ms => { const d = new Date(ms); return d.toLocaleDateString('en-AU', { weekday: 'short', timeZone: 'Australia/Brisbane' }) + ' ' + Number(d.toLocaleDateString('en-AU', { day: 'numeric', timeZone: 'Australia/Brisbane' })); }, BO_UNTIL);
  const boLine = await txt(p, row('bo') + ' .pp-pin-st') || '';
  ok(/^No PIN yet\. Can set one until /.test(boLine) && boLine.indexOf(until) >= 0 && /\d\d:\d\d$/.test(boLine) && await p.locator(row('bo') + ' .pp-pin-st.is-off').count() === 1,
    'Bo has no PIN and can still set one: a quiet line with the day and the time (' + boLine + ')');
  ok(/^No PIN yet\. The time to set one ran out: Reset PIN with them there$/.test(await txt(p, row('cy') + ' .pp-pin-st') || '') && await p.locator(row('cy') + ' .pp-pin-st.is-off').count() === 0,
    'Cy has no PIN and the time ran out: the line in the attention colour says what fixes it');
  ok(await p.locator(row('ann') + ' .pp-pin-st').count() === 0 && await p.locator(row('sam') + ' .pp-pin-st').count() === 0 && await p.locator(row('dee') + ' .pp-pin-st').count() === 0,
    'nothing for Ann and Sam, who have a PIN, or for Dee, who is off the list');
  ok(await pinReads(p) === 1, 'the PIN list was read once, from the server (' + await pinReads(p) + ')');
  const chip = p.locator('[data-p="lv-f"][data-lv="people"][data-v="nopin"]');
  ok(await chip.count() === 1 && /No PIN yet/.test(await chip.textContent()) && /2/.test(await chip.textContent()), 'the No PIN yet filter counts two');
  await L.tap(p, '[data-p="lv-f"][data-lv="people"][data-v="nopin"]'); await L.settle(p, 200);
  const shown = await p.$$eval('.pp-row[data-pid]', r => r.map(x => x.getAttribute('data-pid')).sort().join(','));
  ok(shown === 'bo,cy', 'the filter shows Bo and Cy only (' + shown + ')');
  await L.tap(p, '[data-p="a-person-open"][data-id="cy"]'); await L.settle(p, 200);
  ok(/^No PIN yet\. Their time to set one ended yesterday, \d\d:\d\d\. Reset PIN lets them set one in the next 30 minutes\.$/.test(await txt(p, '#pp-editor .pp-pin-note') || ''), 'Cy\'s editor says when the time ran out and what Reset PIN does');
  await L.tap(p, '[data-p="a-reset-pin"][data-id="cy"]'); await L.settle(p, 100);
  await L.tap(p, '[data-p="a-reset-pin"][data-id="cy"]'); await L.settle(p, 800);
  ok(/^No PIN yet\. They can set one until today, \d\d:\d\d, the first time they pick their name\.$/.test(await txt(p, '#pp-editor .pp-pin-note') || '') &&
    await p.locator(row('cy') + ' .pp-pin-st.is-off').count() === 1, 'after Reset PIN: Cy can set one, in the quiet colour, with no new read (' + await txt(p, '#pp-editor .pp-pin-note') + ')');
  ok(await pinReads(p) === 1, 'Reset PIN and the redraws read the PIN list no more');
  await L.adminTab(p, 'kitchen-home'); await L.settle(p, 200);
  await L.adminTab(p, 'people'); await L.settle(p, 400);
  ok(await pinReads(p) === 1, 'People opened again within 5 minutes: no new read');
  ok(await p.evaluate(() => !document.body.textContent.includes('Could not check who has set a PIN')), 'no failure line');
  await p.close();

  // Ann's editor: PIN set. A sous chef's Manage staff never lists who has a PIN.
  const q = await L.open(b, '#/admin', { admin: true, extra, width: 1280, height: 900, wait: 1800 });
  await L.adminTab(q, 'people');
  await L.waitFor(q, () => !!document.querySelector('.pp-pin-st'));
  await L.tap(q, '[data-p="a-person-open"][data-id="ann"]'); await L.settle(q, 200);
  ok(await txt(q, '#pp-editor .pp-pin-note') === 'PIN set.', 'Ann\'s editor says PIN set');
  await q.close();

  // a failed read: no line for anyone, one quiet note, and the next People open tries again
  const f = await L.open(b, '#/admin', { admin: true, extra, width: 1280, height: 900, wait: 1800 });
  await f.evaluate(() => { window.__fake.failReads = /\/pinset$/; });
  await L.adminTab(f, 'people');
  await L.waitFor(f, () => !!document.querySelector('.pp-pin-err'));
  ok(await f.locator('.pp-pin-st').count() === 0 && await f.locator('[data-p="lv-f"][data-v="nopin"]').count() === 0, 'a failed read: no PIN line and no filter, never No PIN yet for everyone');
  ok(/^Could not check who has set a PIN\. It checks again when you next open People\.$/.test(await txt(f, '.pp-pin-err') || ''), 'a failed read says so in one quiet line');
  await f.evaluate(() => { window.__fake.failReads = null; });
  await L.adminTab(f, 'kitchen-home'); await L.settle(f, 200);
  await L.adminTab(f, 'people');
  await L.waitFor(f, () => !!document.querySelector('.pp-pin-st'));
  ok(await f.locator('.pp-pin-err').count() === 0 && await f.locator(row('cy') + ' .pp-pin-st').count() === 1, 'People opened again: it reads again and the lines show');
  await f.close();

  // a sous chef's Manage staff: no PIN list read, no PIN line
  const s = await L.open(b, '#/prep', { who: 'sam', extra, width: 390, height: 844, wait: 1800 });
  await L.chef(s, 'staff'); await L.settle(s, 600);
  ok(!!(await s.$('[data-p="a-add-person"]')) && await pinReads(s) === 0 && await s.locator('.pp-pin-st').count() === 0, 'a sous chef\'s Manage staff reads no PIN list and shows no PIN line');
  await s.close();
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
