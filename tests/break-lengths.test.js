// Break lengths the book reads (31 Dec 2026, docs/break-lengths-options/brief.md): a saved break of 75, 95, 105 or 135
// minutes is shown at its true length and survives a save, Off today and Put back. The list for one person's break has
// the short choices, 75, 95 and 105 with them, plus the length that break has now. A length off the five minutes is still not read. Made-up people only.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const today = L.ymd(new Date(L.NOW)), TEAM = key('team', today);
const people = [
  { id: 'sam', name: 'Sam', role: 'sous', active: true, add: true, tick: true },
  { id: 'ann', name: 'Ann', role: 'staff', active: true, add: true, tick: true },
  { id: 'bo', name: 'Bo', role: 'staff', active: true, add: true, tick: true }
];
const day = br => ({
  [key('config', 'main')]: { people, staffIds: ['sam', 'ann', 'bo'], sousIds: ['sam'], kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'pans', name: 'Pans' }],
    kitShifts: [{ id: 'day', name: 'Day', from: 600, to: 1320 }] },
  [TEAM]: { day: today, on: ['sam', 'ann', 'bo'].map(id => ({ id, sh: 'day', sec: id === 'ann' ? 'grill' : 'pans' })), br, v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' }
});
const saved = p => p.evaluate(k => __fake.dump()[k], TEAM);
const lens = (p, id) => p.evaluate(x => { const s = document.querySelector('select[data-k^="tm-blen:' + x + ':"]'); return s && { value: s.value, label: s.options[s.selectedIndex].text, all: [...s.options].map(o => +o.value) }; }, id);
const LIST = [30, 45, 60, 75, 90, 95, 105, 120, 150, 180, 210, 240];
const save = async (p, v) => { await p.locator('[data-p="tm-save"]').click(); await L.waitFor(p, a => __fake.dump()[a[0]].v === a[1], [TEAM, v], 6000); await L.settle(p, 300); };

(async () => {
  const b = await L.start();
  for (const width of [390, 1280]) {
    const br = [{ id: 'ann', sh: 'day', at: 925, len: 95 }, { id: 'bo', sh: 'day', at: 870, len: 135 }];
    const p = await L.open(b, '#/team', { who: 'sam', width, extra: day(br), wait: 1200 });
    await L.waitFor(p, () => !!document.querySelector('select[data-k^="tm-blen:ann:"]'), null, 8000);
    let ann = await lens(p, 'ann'), bo = await lens(p, 'bo');
    ok(ann && ann.value === '95' && ann.label === '95 min', width + ': the picker shows the saved 95 minutes, not the first choice (' + JSON.stringify(ann) + ')');
    ok(bo && bo.value === '135' && bo.label === '2 h 15', width + ': 135 minutes reads 2 h 15, no decimal');
    // The stand-in blocks the book's own font, so what fits one line depends on the computer. A split's line taking no more
    // room than a plain break's holds in any font (in Barlow both fit at 390 px, the split at 360 px too, 31 Dec 2026).
    const room = await p.evaluate(() => ['ann', 'bo'].map(id => [...document.querySelectorAll('.tm-person-row[data-id="' + id + '"] .tm-brline button')].filter(e => e.offsetParent).reduce((n, e) => n + e.getBoundingClientRect().width, 0)));
    ok(room[0] > 0 && room[1] > 0 && room[1] <= room[0], width + ': a 2 h 15 split takes no more room on its line than a 95 min break (' + room.map(Math.round).join(' and ') + ')');
    ok(ann && JSON.stringify(ann.all) === JSON.stringify(LIST), width + ': the list offers 75, 95 and 105 with the usual lengths');
    ok(bo && JSON.stringify(bo.all) === JSON.stringify([...LIST, 135].sort((x, y) => x - y)), width + ': the list gains only the length this break has');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + ': no sideways scroll');
    // a save that changes something else keeps both breaks as they were
    await L.pick(p, 'select[data-k="tm-sec:ann:day"]', 'pans'); await save(p, 2);
    const kept = (await saved(p)).br;
    ok(kept.length === 2 && br.every(x => kept.some(y => y.id === x.id && y.at === x.at && y.len === x.len)), width + ': changing a section and saving keeps both breaks (' + JSON.stringify(kept) + ')');
    // Off today and Put back
    const off = p.locator('[data-p="tm-off-day"][data-id="ann"]');
    if (!await off.count()) await p.locator('[data-p="tm-off-pick"]').first().click();
    await off.first().click(); await L.settle(p, 300);
    if (!await p.locator('[data-p="tm-off-back"][data-id="ann"]').count() && await off.count()) { await off.first().click(); await L.settle(p, 300); }
    await save(p, 3);
    await p.reload(); await L.waitFor(p, () => !!document.querySelector('[data-p="tm-off-back"][data-id="ann"]'), null, 8000);
    await p.locator('[data-p="tm-off-back"][data-id="ann"]').click(); await L.settle(p, 400);
    ann = await lens(p, 'ann');
    ok(ann && ann.value === '95', width + ': Off today, saved and opened again, then Put back: the 95 minute break is back (' + JSON.stringify(ann) + ')');
    // a listed length picked instead: the odd one leaves the list, and the picked one is saved
    await L.pick(p, 'select[data-k^="tm-blen:bo:"]', '105'); await L.settle(p, 300);
    bo = await lens(p, 'bo');
    ok(bo && bo.value === '105' && JSON.stringify(bo.all) === JSON.stringify(LIST), width + ': after 105 is picked by hand the list is the usual one');
    await save(p, 4);
    ok((await saved(p)).br.some(x => x.id === 'bo' && x.at === 870 && x.len === 105), width + ': the 105 minutes picked by hand are saved');
    ok(p.errors.length === 0, width + ': no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }
  // what the cook sees
  let p = await L.open(b, '#/', { who: 'ann', extra: day([{ id: 'ann', sh: 'day', at: 925, len: 95 }]), wait: 1600 });
  await L.waitFor(p, () => /95 minutes/.test((document.querySelector('.hm-day-break') || {}).textContent || ''), null, 8000).catch(() => {});
  let home = await p.evaluate(() => (document.querySelector('.hm-day-break') || { textContent: '' }).textContent);
  ok(/95 minutes/.test(home) && /15:25/.test(home) && /17:00/.test(home), 'Home: Ann sees 15:25, 95 minutes, back at 17:00 (' + home + ')');
  await p.context().close();
  p = await L.open(b, '#/', { who: 'ann', extra: day([{ id: 'ann', sh: 'day', at: 900, len: 165 }]), wait: 1600 });
  await L.waitFor(p, () => /hours/.test((document.querySelector('.hm-day-break') || {}).textContent || ''), null, 8000).catch(() => {});
  home = await p.evaluate(() => (document.querySelector('.hm-day-break') || { textContent: '' }).textContent);
  ok(/2 hours 45 minutes/.test(home), 'Home: a 165 minute split reads 2 hours 45 minutes (' + home + ')');
  await p.context().close();
  // still not a length: named as unreadable, never guessed
  for (const len of [25, 77, 245, '95']) {
    p = await L.open(b, '#/', { who: 'ann', extra: day([{ id: 'ann', sh: 'day', at: 925, len }]), wait: 1600 });
    await L.waitFor(p, () => /Unavailable/.test((document.querySelector('.hm-day-break') || {}).textContent || ''), null, 6000).catch(() => {});
    home = await p.evaluate(() => (document.querySelector('.hm-day-break') || { textContent: '' }).textContent);
    ok(/Unavailable/.test(home), 'Home: a break of ' + JSON.stringify(len) + ' is not read and says so (' + home + ')');
    await p.context().close();
  }
  await b.close();
  L.report(R);
})().catch(e => { console.log(R.join('\n')); console.error(e); process.exit(1); });
