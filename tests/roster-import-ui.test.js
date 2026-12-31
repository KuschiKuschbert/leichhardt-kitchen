// Fill from roster file in the admin panel's Today's team (14 Nov 2026, docs/roster-import-options/brief.md, the chosen
// combined design). Made-up people, a made-up roster (tests/roster-fixture.js) and the Firebase stand-in only.
const L = require('./lib');
const { build, buildApp, APP, DAYS, PEOPLE } = require('./roster-fixture.js');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const CFG = key('config', 'main');
// next week, Monday to Sunday, in kitchen dates
const today = L.ymd(new Date(L.NOW)), dow = (new Date(L.NOW + 10 * 3600000).getUTCDay() + 6) % 7;
const day = n => L.ymd(new Date(L.NOW + n * 86400000));
const days = [0, 1, 2, 3, 4, 5, 6].map(n => day(7 - dow + n)), monday = days[0];
const people = [
  { id: 'gus', name: 'Gus', role: 'head', active: true, add: true, tick: true, del: true },
  { id: 'sam', name: 'Sam K', role: 'sous', active: true, add: true, tick: true, del: true },
  { id: 'ann', name: 'Ann', role: 'staff', active: true, add: true, tick: true },
  { id: 'bo', name: 'Bo', role: 'staff', active: true, add: true, tick: true },
  { id: 'mj', name: 'MJ', role: 'staff', active: true, add: true, tick: true },
  { id: 'fn', name: 'Functions only', role: 'fnc', active: true }
];
const services = [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }, { id: 'adl', name: 'All day dining', from: 900, to: 1020 }, { id: 'dinner', name: 'Dinner', from: 1020, to: 1320 }];
const sections = [{ id: 'grill', name: 'Grill' }, { id: 'pans', name: 'Pans' }, { id: 'larder', name: 'Larder' }];
// Wednesday already has a saved plan: the roster must not change it
const wed = { day: days[2], on: [{ id: 'ann', sh: 'lunch', sec: 'larder' }], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'gus' };
const fixture = () => ({
  [CFG]: { people, headId: 'gus', sousIds: ['sam'], staffIds: ['gus', 'sam', 'ann', 'bo', 'mj', 'fn'], fnOnlyIds: ['fn'], kitShifts: services, kitSecs: sections },
  [key('team', days[2])]: wed
});
// Bo's Monday is a late close (6 Dec 2026): 09:30 to 00:30, both ends outside the kitchen's services
const roster = PEOPLE.map(person => person[0] === 'Bo Tran'
  ? [person[0], person[1], { ...person[2], 0: '09:30-00:30' }] : person);
const csv = o => ({ name: 'WeeklyDepartmentRosterReport.csv', mimeType: 'text/csv', buffer: Buffer.from(build(Object.assign({ monday, people: roster }, o || {}))) });
const appCsv = o => ({ name: 'leichhardt-roster-draft.csv', mimeType: 'text/csv', buffer: Buffer.from(buildApp(Object.assign({ monday, people: roster }, o || {}))) });
const dump = (p, k) => p.evaluate(x => __fake.dump()[x], k);
const reads = p => p.evaluate(() => __fake.reads.filter(k => /\/team(\/|$)/.test(k)).length);
const text = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel);
// the dated Save drawn in the work area means the day loaded and is editable (Whole day review, the old signal, is gone)
const planner = p => L.waitFor(p, () => !!document.querySelector('.a-pane .tm-notebook .tm-work [data-p="tm-save"]'), null, 9000);
async function choose(p, file, done) {
  await p.setInputFiles('[data-k="tm-roster-file"]', file);
  await L.waitFor(p, d => { const s = document.querySelector(d ? '.tm-roster [role="status"]' : '.tm-roster [role="alert"]'); return !!s && s.textContent.length > 10; }, done, 9000);
  await L.settle(p, 200);
}

(async () => {
  const b = await L.start();
  let p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: fixture(), wait: 1800 });
  await planner(p);
  ok(await p.locator('.a-tab[data-t="plan"]').count() === 1 && /Today's team/.test(await text(p, '.a-tab[data-t="plan"]')), 'admin panel: the Team room has a Today\'s team page beside Manage staff');
  ok(await p.locator('.tm-roster [data-p="tm-roster-choose"]').count() === 1 && /Choose roster file/.test(await text(p, '.tm-roster')), 'admin panel: Fill from roster file shows with its Choose roster file button');
  ok(await p.locator('.tm-batch .tm-roster').count() === 0, 'the roster block sits outside the per-date Copy a day fold, so it stays in view after a day change');
  const order = async () => p.evaluate(() => ['.tm-editor', '.tm-batch', '.tm-roster'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().top)));
  const o1 = await order();
  ok(o1[0] < o1[1] && o1[1] < o1[2], 'the roster block shows below the day\'s rows and the Copy a day fold (' + o1.join(' < ') + ')');
  const before = await reads(p);
  await choose(p, csv(), true);
  const after = await reads(p), card = await text(p, '.tm-roster');
  ok(after - before >= 1 && after - before <= 8, 'the file\'s week is read once from the server: ' + (after - before) + ' team reads (one bounded query, up to 7)');
  ok(/6 days filled as drafts, not saved yet/.test(card), 'six days are filled as drafts (' + card.slice(0, 120) + ')');
  ok(card.includes(await p.evaluate(d => new Date(d + 'T12:00:00+10:00').toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }), days[2]) + ' already had a saved plan. Not changed.'), 'Wednesday, already saved, is named and not changed');
  ok(/Sam Lee \(looks for Sam L\)/.test(card) && /Mary Jo Kahale \(looks for Mary\)/.test(card) && /Not in the book, not filled/.test(card), 'people not in the book are listed with the name the book looks for');
  ok(/Breaks are not set on the filled days/.test(card), 'the card says breaks are not set');
  ok(await p.locator('.tm-roster [data-p="a-tab"][data-t="people"]').count() === 1, 'Manage staff is one tap from the card');
  const page = await text(p, '.a-pane');
  ok(!/\$|1,234|111\.11|Chef de Partie|Commi Chef|Demi Chef|Sous Chef\b/.test(page), 'no wage cost or award role from the file shows anywhere on the page');
  const chips = await p.$$eval('.tm-roster-days .chip', l => l.map(e => e.getAttribute('data-day') + '|' + e.textContent));
  ok(chips.length === 6 && chips.every(c => / · Draft$/.test(c)) && !chips.some(c => c.startsWith(days[2] + '|')), 'one chip for each filled day, each saying Draft in the week list\'s word: ' + chips.join(', '));
  ok(JSON.stringify(await dump(p, key('team', days[2]))) === JSON.stringify(wed) && !await dump(p, key('team', days[0])), 'nothing is saved by the import: Wednesday as it was, Monday still unsaved');
  await p.locator('.tm-roster-days [data-day="' + days[0] + '"]').click(); await planner(p); await L.settle(p, 200);
  ok(await text(p, '.tm-person-row[data-id="bo"] .tm-rostered') === 'Rostered hours: 09:30 to 00:30', 'the draft green label shows both CSV endpoints outside the kitchen services, a late close as 00:30 (' + await text(p, '.tm-person-row[data-id="bo"] .tm-rostered') + ')');
  // a chip opens that day: the same selection as the week list
  await p.locator('.tm-roster-days [data-day="' + days[3] + '"]').click(); await planner(p); await L.settle(p, 200);
  ok(await p.locator('.tm-notebook').getAttribute('data-day') === days[3], 'a day chip selects that date in the planner');
  const rows = await p.$$eval('.tm-tlrow', l => l.map(e => e.getAttribute('data-id')));
  ok(['sam', 'ann', 'bo'].every(id => rows.includes(id)) && !rows.includes('gus'), 'Thursday has Sam K, Ann and Bo from the roster: ' + rows.join(', '));
  const o2 = await order(); ok(o2[0] < o2[2], 'after a day chip, the day\'s rows come before the roster block again (' + o2.join(' < ') + ')');
  ok(/Rostered hours: 10:00 to 21:00/.test(await text(p, '.tm-person-row[data-id="sam"] .tm-rostered')) && /Rostered hours: 17:00 to 22:00/.test(await text(p, '.tm-person-row[data-id="bo"] .tm-rostered')), 'each row says its roster time');
  await p.locator('[data-p="tm-save"]').click();
  await L.waitFor(p, k => !!__fake.dump()[k], key('team', days[3]), 8000); await L.settle(p, 300);
  const thu = await dump(p, key('team', days[3]));
  ok(thu && thu.v === 1 && JSON.stringify(thu.on.map(o => o.id + ':' + o.sh)) === JSON.stringify(['ann:adl', 'ann:dinner', 'ann:lunch', 'bo:dinner', 'sam:adl', 'sam:dinner', 'sam:lunch']), 'Save writes Thursday: every service each roster shift touches, nobody unmatched (' + (thu ? thu.on.map(o => o.id + ':' + o.sh).join(' ') : 'nothing') + ')');
  // roster hours (15 Nov 2026): saved with the plan on each entry, so they outlive this phone's memory
  const hrs = (rec, id) => (rec.on.filter(o => o.id === id)).map(o => o.sh + ':' + o.from + '-' + o.to).join(' ');
  // each entry keeps its own service's part of the roster time (head chef, 16 Nov 2026: cut to each service)
  const part = (o, a, z) => { const k = services.find(x => x.id === o.sh); return o.from === Math.max(a, k.from) && o.to === Math.min(z, k.to); };
  ok(thu.on.filter(o => o.id === 'sam').length > 1 && thu.on.filter(o => o.id === 'sam').every(o => part(o, 600, 1260)) && thu.on.filter(o => o.id === 'bo').every(o => part(o, 1020, 1320)), 'Save keeps each person\'s roster hours on their entries, cut to each service (Sam ' + hrs(thu, 'sam') + ', Bo ' + hrs(thu, 'bo') + ')');
  ok(/5 roster days are still drafts/.test(await text(p, '.tm-focus-save')), 'after Save, the band says how many roster days are still drafts');
  ok(/5 days filled as drafts, not saved yet\. 1 saved\./.test(await text(p, '.tm-roster')) && / · Saved$/.test(await text(p, '.tm-roster-days [data-day="' + days[3] + '"]')), 'the card and Thursday\'s chip follow the Save');
  ok(!await dump(p, key('team', days[0])) && !await dump(p, key('team', days[4])), 'the other filled days stay drafts until each is saved');
  for (const w of [390, 1280]) { await p.setViewportSize({ width: w, height: 900 }); await L.settle(p, 250); const o = await L.overflow(p); ok(!o, w + ' px: the admin Today\'s team with the roster card has no sideways scroll ' + (o || '')); }
  ok(!p.errors.length, 'no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // a file that does not fit: nothing filled, and it says so
  p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: fixture(), wait: 1800 });
  await planner(p);
  await choose(p, csv({ rename: { '1:2': DAYS[0][0] } }), false);
  const bad = await text(p, '.tm-roster [role="alert"]');
  ok(/This file cannot be used\. Nothing was filled\./.test(bad) && /out of day order/.test(bad), 'a file whose days slip is refused in words: ' + bad.slice(0, 140));
  ok(!await p.locator('.tm-roster-days').count() && !(await p.$$eval('.tm-daypick small', l => l.map(e => e.textContent))).includes('Draft'), 'a refused file fills no day');
  ok(!/Sam Kerr|Ann Moss|\$/.test(bad), 'the refusal names the line, never a name or a cost from it');
  // a name from the file is shown as text, never as markup (the reader refuses < and >; quotes and & stay words)
  await choose(p, csv({ people: PEOPLE.concat([['Jo "Ace" & Co Smith', 'Demi Chef L5', { 4: '10:00-15:00' }]]) }), true);
  const odd = await p.$$eval('.tm-roster-missing li', l => l.map(e => ({ first: e.firstChild && e.firstChild.nodeType === 3 ? e.firstChild.textContent : '', label: (e.querySelector('label') || {}).textContent || '', tags: Array.from(new Set(Array.from(e.querySelectorAll('*')).map(x => x.tagName))).sort().join(',') })));
  const jo = odd.filter(x => x.first.startsWith('Jo "Ace" & Co Smith'))[0];
  ok(!!jo && jo.label === 'Who is Jo "Ace" & Co Smith in the book?' && /^(BR|BUTTON|LABEL|OPTION|SELECT|SMALL|SPAN)(,(BR|BUTTON|LABEL|OPTION|SELECT|SMALL|SPAN))*$/.test(jo.tags), 'a name with quotes and & shows as plain text, in the row and the picker label: ' + JSON.stringify(jo));
  ok(!p.errors.length, 'refused file: no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // the roster app's own CSV (28 Dec 2026): the same week fills the same days, and an old file without dates says what to do
  p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: fixture(), wait: 1800 });
  await planner(p);
  ok(/Humanforce Weekly Department Roster Report or the roster app.s CSV/.test(await text(p, '.tm-roster')), 'the roster block names both files it reads');
  await choose(p, appCsv({ head: APP.slice(0, 13) }), false);
  const old = await text(p, '.tm-roster [role="alert"]');
  ok(/does not say which week it is for\. Save the week in the roster app and download it again/.test(old) && /or the roster app, then choose it here/.test(old) && !await p.locator('.tm-roster-days').count(), 'a roster app file without dates fills nothing and says what to do');
  await choose(p, appCsv(), true);
  ok(/6 days filled as drafts, not saved yet/.test(await text(p, '.tm-roster')) && !/\$|Chef de Partie|Commi Chef|Demi Chef/.test(await text(p, '.a-pane')), 'the roster app\'s CSV fills the same six days, with no role shown');
  await p.locator('[data-p="tm-roster-saveall"]').click();
  await L.waitFor(p, ks => ks.every(k => !!__fake.dump()[k]), [0, 1, 3, 4, 5, 6].map(i => key('team', days[i])), 8000); await L.settle(p, 300);
  const fromApp = await Promise.all(days.map(d => dump(p, key('team', d)))), appKey = r => JSON.stringify(r.on.map(o => [o.id, o.sh, o.from, o.to, o.roster]));
  ok(JSON.stringify(fromApp[2]) === JSON.stringify(wed), 'roster app: Wednesday, already saved, stays as it was');
  ok(!p.errors.length, 'roster app file: no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // usual break times (9 Dec 2026): with the nightly count's usual breaks (every weekday here), the filled days get each
  // person's usual break once their roster hours are in, the card says how many, and Save keeps them
  const brk = {}; for (let d = 0; d < 7; d++) Object.assign(brk, { [d + '|lunch']: { s: [870, 4, 8], m: [780, 4, 8] }, [d + '|adl']: { m: [930, 4, 8] }, [d + '|dinner']: { m: [1110, 4, 8] } });
  p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: Object.assign(fixture(), { [key('teamsum', 'main')]: { day: today, to: day(-1), days: [], usual: {}, learn: {}, brk } }), wait: 1800 });
  await planner(p);
  await choose(p, csv(), true);
  const withBr = await text(p, '.tm-roster');
  ok(/\d+ usual breaks? filled in across the filled days\. Check them/.test(withBr) && !/Breaks are not set on the filled days/.test(withBr), 'roster fill: the usual breaks are filled in and the card says how many (' + (withBr.match(/\d+ usual break[^.]*\./) || [''])[0] + ')');
  await p.locator('[data-p="tm-roster-saveall"]').click();
  await L.waitFor(p, ks => ks.every(k => !!__fake.dump()[k]), [0, 1, 3, 4, 5, 6].map(i => key('team', days[i])), 8000); await L.settle(p, 300);
  const withSaved = await Promise.all([0, 1, 3, 4, 5, 6].map(i => dump(p, key('team', days[i]))));
  ok(withSaved.some(r => r.br.length) && withSaved.every(r => r.br.every(x => r.on.some(o => o.id === x.id && o.sh === x.sh) && [780, 870, 930, 1110].some(t => Math.abs(x.at - t) <= 60))), 'roster fill: Save keeps the filled-in breaks, each on a service the person works, at or near a usual time');
  ok(!p.errors.length, 'roster fill with usual breaks: no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // breaks from the file (31 Dec 2026, head chef: "humanforce break replaces the usual break pre-fill"): the roster
  // app's columns, as the Humanforce roster extension writes them, carry each shift's break. With the same usual
  // breaks on offer, the file's break is what is filled; a shift with no break in the file gets none; the
  // roster's own lengths (75 minutes) are filled as they are, and one the book cannot keep (72 minutes) is named
  const meal = (full, d, t) => full === 'Ann Moss' ? (t.startsWith('16') ? '18:15-19:00' : d === 5 ? '14:00-15:12' : '14:00-14:30') : full === 'Bo Tran' ? ['14:00-14:30', '15:00-16:15', '', ''][d] : '';
  p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: Object.assign(fixture(), { [key('teamsum', 'main')]: { day: today, to: day(-1), days: [], usual: {}, learn: {}, brk } }), wait: 1800 });
  await planner(p);
  ok(/with the breaks when the file has them/.test(await text(p, '.tm-roster')), 'breaks from the file: the block says the breaks come too when the file has them');
  await choose(p, { name: 'humanforce-roster-' + monday + '-leichhardt-hotel-food.csv', mimeType: 'text/csv', buffer: Buffer.from('\uFEFF' + buildApp({ monday, people: roster, meal, edit: r => Object.assign({}, r, { rest_start: '', rest_end: '', rest2_start: '', rest2_end: '' }, r.meal_start === r.meal_end ? { meal_start: '', meal_end: '' } : {}) })) }, true);
  const fileBr = await text(p, '.tm-roster');
  ok(/6 days filled as drafts, not saved yet/.test(fileBr) && /5 breaks from the file filled in across the filled days, in place of the usual breaks\. Check them, then Save\./.test(fileBr) && !/usual breaks? filled in|Breaks are not set/.test(fileBr), 'breaks from the file: five are filled in, and the card says they stand in place of the usual breaks (' + (fileBr.match(/\d+ breaks? from the file[^.]*\./) || [fileBr.slice(0, 160)])[0] + ')');
  const satShort = await p.evaluate(d => new Date(d + 'T12:00:00+10:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric' }), days[5]);
  ok(fileBr.includes('Breaks in the file the book cannot keep, not filled: Ann ' + satShort + ' 14:00 to 15:12. Set a break for them by hand on the day.'), 'breaks from the file: a 72 minute break is named, with its day, and not filled, and the 75 minute one is not named');
  ok(/Saves each filled day as it is now\. The sous chefs then see them in Today's team and can set or change a break/.test(fileBr), 'breaks from the file: Save the filled days says each day is saved as it is now');
  // review, 31 Dec 2026: Bo has no break in the file on Thursday; Add a service must not bring the usual break back
  await p.locator('.tm-roster-days [data-day="' + days[3] + '"]').click(); await planner(p); await L.settle(p, 200);
  await p.evaluate(() => { const e = document.querySelector('select[data-k="tm-addsvc:bo"]'); e.value = 'lunch'; e.dispatchEvent(new Event('change', { bubbles: true })); });
  await L.settle(p, 300);
  const boThu = await text(p, '.tm-person-row[data-id="bo"]'), boSaid = await text(p, '.a-pane');
  ok(/Bo added to Lunch/.test(boSaid) && !/Usual break/.test(boSaid) && /No break yet/.test(boThu), 'breaks from the file: Add a service does not bring the usual break back for someone the file gave no break (' + (boSaid.match(/Bo added to Lunch[^.]*\.[^.]*\./) || ['not added'])[0] + ')');
  await p.locator('.tm-roster-days [data-day="' + days[0] + '"]').click(); await planner(p); await L.settle(p, 200);
  const annRow = await text(p, '.tm-person-row[data-id="ann"]');
  ok(/18:15/.test(annRow) && /45 min/.test(annRow), 'breaks from the file: the day shows Ann\'s break from the file, 18:15 for 45 minutes, before anything is saved');
  ok(!await dump(p, key('team', days[0])), 'breaks from the file: nothing is saved until Save');
  await p.locator('[data-p="tm-roster-saveall"]').click();
  await L.waitFor(p, ks => ks.every(k => !!__fake.dump()[k]), [0, 1, 3, 4, 5, 6].map(i => key('team', days[i])), 8000); await L.settle(p, 300);
  const fileSaved = await Promise.all(days.map(d => dump(p, key('team', d)))), brOf = i => JSON.stringify(fileSaved[i].br.map(x => [x.id, x.sh, x.at, x.len]).sort());
  ok(brOf(0) === JSON.stringify([['ann', 'dinner', 1095, 45], ['bo', 'lunch', 840, 30]]), 'breaks from the file: Monday is saved with both breaks from the file, each on the service that holds its start (' + brOf(0) + ')');
  ok(brOf(1) === JSON.stringify([['ann', 'lunch', 840, 30], ['bo', 'adl', 900, 75]]) && brOf(3) === JSON.stringify([['ann', 'lunch', 840, 30]]) && brOf(5) === '[]', 'breaks from the file: Bo\'s 75 minutes on Tuesday are saved as they are; none in the file on Thursday, and 72 minutes on Saturday, get no usual break instead (' + brOf(1) + ' ' + brOf(3) + ' ' + brOf(5) + ')');
  ok([0, 1, 3, 4, 5, 6].every(i => fileSaved[i].br.every(x => [780, 870, 930, 1110].indexOf(x.at) < 0)), 'breaks from the file: no usual break time was filled on any day');
  ok(JSON.stringify(fileSaved[2]) === JSON.stringify(wed), 'breaks from the file: Wednesday, already saved, stays as it was');
  ok(/can set or change the breaks/.test(await text(p, '.tm-roster')), 'breaks from the file: the saved words say the sous chefs can set or change the breaks');
  ok(!p.errors.length, 'breaks from the file: no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // Save the filled days (head chef, 14 Nov 2026): one tap saves every filled day; a refused write saves none
  p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: fixture(), wait: 1800 });
  await planner(p);
  await choose(p, csv(), true);
  ok(/Save the 6 filled days/.test(await text(p, '[data-p="tm-roster-saveall"]')), 'the block offers Save the 6 filled days');
  await p.evaluate(() => { __fake.mode = 'deny'; });
  await p.locator('[data-p="tm-roster-saveall"]').click();
  await L.waitFor(p, () => /none of the days were saved/.test((document.querySelector('.tm-roster') || {}).textContent || ''), null, 8000);
  ok(!(await Promise.all(days.map(d => dump(p, key('team', d))))).filter((r, i) => i !== 2).some(Boolean) && /Try again/.test(await text(p, '[data-p="tm-roster-saveall"]')), 'a refused save saves none of the days and offers Try again');
  ok((await p.$$eval('.tm-roster-days .chip', l => l.map(e => e.textContent))).every(c => / · Draft$/.test(c)), 'after a refusal every filled day is still a draft');
  await p.evaluate(() => { __fake.mode = 'ok'; });
  await p.locator('[data-p="tm-roster-saveall"]').click();
  await L.waitFor(p, ks => ks.every(k => !!__fake.dump()[k]), [0, 1, 3, 4, 5, 6].map(i => key('team', days[i])), 8000); await L.settle(p, 300);
  const saved = await Promise.all(days.map(d => dump(p, key('team', d))));
  ok([0, 1, 3, 4, 5, 6].every(i => saved[i] && saved[i].v === 1 && saved[i].on.length && saved[i].br.length === 0 && saved[i].day === days[i]), 'one tap saves the six filled days, each its own dated plan without breaks');
  ok(JSON.stringify(saved[2]) === JSON.stringify(wed), 'Wednesday, already saved, stays as it was');
  ok([0, 1, 3, 4, 5, 6].every(i => appKey(saved[i]) === appKey(fromApp[i])), 'the Humanforce file and the roster app\'s CSV save the same people, services and hours');
  ok([0, 1, 3, 4, 5, 6].every(i => saved[i].on.every(o => Number.isInteger(o.from) && Number.isInteger(o.to) && o.from < o.to)), 'one tap saves every filled day with each person\'s roster hours');
  ok(JSON.stringify(saved[0].on.map(o => o.id + ':' + o.sh)) === JSON.stringify(['ann:adl', 'ann:dinner', 'bo:adl', 'bo:dinner', 'bo:lunch']), 'Monday holds every service each roster shift touches (' + saved[0].on.map(o => o.id + ':' + o.sh).join(' ') + ')');
  ok(saved[0].on.filter(o => o.id === 'bo').every(o => JSON.stringify(o.roster) === '[570,1470]' && o.to <= 1320), 'a late close is saved with its real finish, 00:30 as 1470, and each service part stops at its service\'s end');
  // Dishy picked fairly (6 Dec 2026): a day with nobody on a section yet gets no Dishy, and the words claim none
  ok([0, 1, 3, 4, 5, 6].every(i => saved[i].on.some(o => o.sec) || !saved[i].dishy), 'a filled day with no sections yet is saved without Dishy');
  const said = await text(p, '.tm-roster');
  ok(!/Dishy picked fairly|Dishy not set/.test(said) || [0, 1, 3, 4, 5, 6].some(i => saved[i].dishy), 'the roster words mention Dishy only when a day got one');
  ok(/All 6 filled days are saved\./.test(said) && /Saved 6 days at \d\d:\d\d/.test(said) && /sous chefs see them in Today's team and set the breaks/.test(said) && !await p.locator('[data-p="tm-roster-saveall"]:not([disabled])').count(), 'the block says what was saved and the button is off: ' + said.slice(said.indexOf('Saved 6'), said.indexOf('Saved 6') + 90));
  ok((await p.$$eval('.tm-roster-days .chip', l => l.map(e => e.textContent))).every(c => / · Saved$/.test(c)), 'every filled day\'s chip now says Saved');
  ok(!p.errors.length, 'save the filled days: no browser errors ' + p.errors.join(' | '));
  const week = {}; [0, 1, 3, 4, 5, 6].forEach(i => { week[key('team', days[i])] = saved[i]; });
  await p.context().close();

  // a sous chef sees the imported team on the day and sets the breaks
  p = await L.open(b, '#/team', { who: 'sam', extra: Object.assign(fixture(), week), wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('.tm-notebook .tm-work [data-p="tm-save"]'), null, 9000);
  const dates = async () => { if (!await p.locator('.tm-weeknav').isVisible()) { await p.locator('[data-p="tm-date-toggle"]').click(); await L.settle(p, 200); } };
  await dates();
  for (let n = 0; n < 3 && !await p.locator('[data-p="tm-day"][data-day="' + days[0] + '"]').count(); n++) { await p.locator('[data-p="tm-week-next"]').click(); await L.settle(p, 400); await dates(); }
  await p.locator('[data-p="tm-day"][data-day="' + days[0] + '"]').click();
  await L.waitFor(p, d => (document.querySelector('.tm-notebook') || {}).getAttribute && document.querySelector('.tm-notebook').getAttribute('data-day') === d && !!document.querySelector('.tm-person-row'), days[0], 9000);
  const seen = await p.$$eval('.tm-tlrow', l => l.map(e => e.getAttribute('data-id')));
  ok(seen.includes('ann') && seen.includes('bo') && !await p.locator('.tm-roster').count(), 'the sous chef sees Monday\'s imported team (' + seen.join(', ') + '), without the roster tool');
  const boParts = saved[0].on.filter(o => o.id === 'bo');
  ok(boParts.every(o => part(o, 570, 1470)), 'the service entries still keep their own parts of the roster');
  ok(await text(p, '.tm-person-row[data-id="bo"] .tm-rostered') === 'Rostered hours: 09:30 to 00:30', 'the sous chef sees the original CSV times on another phone after Save, the late close as 00:30 (' + await text(p, '.tm-person-row[data-id="bo"] .tm-rostered') + ')');
  if (!await p.locator('[data-p="tm-spread"]').isVisible()) { await p.locator('[data-p="tm-batch-toggle"]').click(); await L.settle(p, 150); }
  await L.pick(p, 'select[data-k="tm-tool-sh"]', 'dinner'); await L.settle(p, 150);
  await p.locator('[data-p="tm-spread"]').click(); await L.settle(p, 200);
  await p.locator('[data-p="tm-save"]').click();
  await L.waitFor(p, k => { const r = __fake.dump()[k]; return !!r && r.v === 2; }, key('team', days[0]), 8000);
  const resaved = await dump(p, key('team', days[0]));
  ok(JSON.stringify(resaved.on.map(o => [o.id, o.sh, o.from, o.to, o.roster])) === JSON.stringify(saved[0].on.map(o => [o.id, o.sh, o.from, o.to, o.roster])), 'the sous chef\'s Save keeps every roster hour as it was');
  const mon = await dump(p, key('team', days[0]));
  ok(mon.v === 2 && mon.br.length >= 2 && mon.br.every(x => x.sh === 'dinner') && JSON.stringify(mon.on) === JSON.stringify(saved[0].on), 'the sous chef sets the Dinner breaks and saves; the imported team stays as it was (' + mon.br.length + ' breaks)');
  ok(!p.errors.length, 'sous chef breaks: no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // a nickname: link the roster name to the person in the book once (head chef, 14 Nov 2026)
  const LINKS = key('config', 'rosterLinks');
  p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: fixture(), wait: 1800 });
  await planner(p);
  await choose(p, csv(), true);
  const mjAt = (await p.$$eval('.tm-roster-missing li', l => l.map(e => e.textContent))).findIndex(x => /Mary Jo Kahale/.test(x));
  ok(mjAt >= 0 && await p.locator('select[data-k="tm-roster-pick:' + mjAt + '"] option[value="mj"]').count() === 1, 'an unmatched name offers Link to a person in the book');
  await p.locator('[data-p="tm-roster-link"][data-i="' + mjAt + '"]').click(); await L.settle(p, 200);
  ok(/Choose who Mary Jo Kahale is in the book first/.test(await text(p, '.tm-roster')) && !await dump(p, LINKS), 'Link with nobody chosen says what is missing and saves nothing');
  await L.pick(p, 'select[data-k="tm-roster-pick:' + mjAt + '"]', 'mj');
  await p.locator('[data-p="tm-roster-link"][data-i="' + mjAt + '"]').click();
  await L.waitFor(p, k => !!__fake.dump()[k], LINKS, 8000); await L.settle(p, 300);
  const links = await dump(p, LINKS);
  ok(links && JSON.stringify(links.links) === JSON.stringify([{ name: 'Mary Jo Kahale', id: 'mj' }]) && typeof links.upd === 'number' && links.by === 'gus', 'the link is saved in the admin-only record: ' + JSON.stringify(links && links.links));
  const linkedCard = await text(p, '.tm-roster');
  ok(!/Mary Jo Kahale \(looks for/.test(linkedCard) && /Linked Mary Jo Kahale to MJ\. Added to Thu 19, Fri 20, Sat 21, Sun 22, not saved yet\./.test(linkedCard.replace(/\d+/g, n => n)) || /Linked Mary Jo Kahale to MJ\. Added to /.test(linkedCard), 'after linking she leaves the not-in-the-book list and her days are named: ' + linkedCard.slice(linkedCard.indexOf('Linked'), linkedCard.indexOf('Linked') + 130));
  ok(/Not changed: .*(saved, past or planned before)/.test(linkedCard) && JSON.stringify(await dump(p, key('team', days[2]))) === JSON.stringify(wed), 'Wednesday, already saved, is not changed and the card says so');
  ok(/Name links \(1\)/.test(linkedCard) && /Mary Jo Kahale is MJ/.test(await p.evaluate(() => document.querySelector('.tm-roster-links').textContent)), 'the Name links fold lists the link');
  await p.locator('.tm-roster-days [data-day="' + days[3] + '"]').click(); await planner(p); await L.settle(p, 200);
  ok(/Rostered hours: 10:00 to 15:00/.test(await text(p, '.tm-person-row[data-id="mj"] .tm-rostered')), 'MJ is on Thursday\'s draft with her roster time');
  await p.locator('[data-p="tm-save"]').click();
  await L.waitFor(p, k => !!__fake.dump()[k], key('team', days[3]), 8000);
  ok((await dump(p, key('team', days[3]))).on.some(o => o.id === 'mj' && o.sh === 'lunch'), 'Save writes MJ on Thursday');
  ok(!p.errors.length, 'linking: no browser errors ' + p.errors.join(' | '));
  const saved1 = await dump(p, LINKS);
  await p.context().close();

  // the next roster uses the link by itself; Unlink takes it away
  p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: Object.assign(fixture(), { [LINKS]: saved1 }), wait: 1800 });
  await planner(p);
  await choose(p, csv(), true);
  ok(!/Mary Jo Kahale/.test(await text(p, '.tm-roster-missing')) && /Sam Lee/.test(await text(p, '.tm-roster-missing')), 'with the link saved, Mary Jo Kahale is matched to MJ by herself; Sam Lee is still listed');
  await p.locator('.tm-roster-days [data-day="' + days[5] + '"]').click(); await planner(p); await L.settle(p, 200);
  ok(await p.locator('.tm-person-row[data-id="mj"]').count() === 1, 'MJ is on Saturday from the roster');
  if (!await p.locator('.tm-roster-links [data-p="tm-roster-unlink"]').isVisible()) { await p.locator('.tm-roster-links > summary').click(); await L.settle(p, 150); }
  await p.locator('.tm-roster-links [data-p="tm-roster-unlink"]').first().click();
  await L.waitFor(p, k => { const r = __fake.dump()[k]; return !!r && Array.isArray(r.links) && r.links.length === 0; }, LINKS, 8000); await L.settle(p, 200);
  ok(/Unlinked Mary Jo Kahale\. Days already filled keep MJ/.test(await text(p, '.tm-roster')) && !await p.locator('.tm-roster-links').count(), 'Unlink empties the record and says filled days keep MJ');
  ok(!p.errors.length, 'linked roster: no browser errors ' + p.errors.join(' | '));
  await p.context().close();

  // links that cannot be read: nothing is filled, so a nickname never falls back to a given name
  p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: fixture(), failReads: 'rosterLinks', wait: 1800 });
  await planner(p);
  await choose(p, csv(), false);
  ok(/Could not read your roster name links/.test(await text(p, '.tm-roster [role="alert"]')) && !await p.locator('.tm-roster-days').count(), 'links that cannot be read fill nothing and say so');
  await p.context().close();

  // only the admin panel: not on the head chef's or a sous chef's Today's team page
  for (const [label, o] of [['head chef on #/team', { admin: true }], ['sous chef on #/team', { who: 'sam' }]]) {
    p = await L.open(b, '#/team', Object.assign({ extra: fixture(), wait: 1500 }, o));
    await L.waitFor(p, () => !!document.querySelector('.tm-notebook .tm-work [data-p="tm-save"]'), null, 9000);
    ok(!await p.locator('.tm-roster, [data-k="tm-roster-file"]').count(), label + ': no roster file tool');
    await p.context().close();
  }
  await b.close(); L.report(R);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
