// js/sheet.js: Use a spreadsheet for the cleaning list (owner, 2 Dec 2026, docs/chef-uploads-options/brief.md). Pure
// node, no browser. Made-up jobs and sections.
const S = require('../js/sheet.js');
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);
const sections = [{ id: 'grill', name: 'Grill' }, { id: 'pans', name: 'Pans' }];
const OPEN = 253402178400000;
const tasks = [
  { id: 'a1', root: 'a1', text: 'Degrease canopy filters', area: 'Canopy', section: 'grill', shared: false, dows: [0], until: OPEN,
    plan: { template: 'c09', method: 'Soak in hot water.', responsibility: 'Grill chef', checks: ['Filters soaked', 'Filters back in'], timing: 'daily', verification: false, verifiers: [], review: '' } },
  { id: 'b2', root: 'b1', text: 'Mop the floor', area: 'Floor', section: '', shared: true, dows: [0, 1, 2, 3, 4, 5, 6], until: OPEN }
];
const csv = rows => rows.map(r => r.map(c => /[",\n]/.test(c) ? '"' + String(c).replace(/"/g, '""') + '"' : c).join(',')).join('\r\n');

// the download
const down = S.cleaningRows(tasks, sections);
ok(down[0][0] === 'Job' && down[0][7] === 'Book ref (leave as it is)', 'the download has plain headings, the ref last');
ok(down[1].join('|') === 'Degrease canopy filters|Canopy|Grill|Sun|Soak in hot water.|Grill chef|Filters soaked; Filters back in|a1', 'a job reads back as words: section name, days, checks');
ok(down[2][2] === 'Shared' && down[2][3] === 'Every day' && down[2][7] === 'b1', 'a shared, every-day job, with its root as the ref');

// the same file back: nothing to do
let r = S.cleaningRead('﻿' + csv(down), tasks, sections);
ok(r.ok && r.rows.length === 0 && r.same === 2 && r.bad.length === 0, 'the downloaded file brought back unchanged: 2 the same, nothing to save');

// a change, a new job, a close name, an exact name, and bad rows
const up = down.map(x => x.slice());
up[1][3] = 'Sun, Wed';
up.push(['Descale dishwasher', 'Dishwasher', 'Pans', 'wednesday', '', '', '', '']);
up.push(['Degrease canopy filter', 'Canopy', 'Grill', 'Sun', '', '', '', '']);
up.push(['Polish the pass', 'Pass', '', 'Mon', '', '', '', '']);
up[2] = ['mop the FLOOR', 'Floor', '', 'Mon', '', '', '', ''];   // the same job, typed again with no ref
up.push(['', 'Walk-in', 'Grill', 'Mon', '', '', '', '']);
up.push(['Ice machine', 'Ice machine', 'Bar', 'Fri', '', '', '', '']);
up.push(['Clean ice machine', 'Ice machine', 'Pans', 'Fridays', '', '', '', '']);
up.push(['Old job', 'Shelf', 'Pans', 'Mon', '', '', '', 'gone']);
up.push(["'=HYPERLINK(1)", 'Shelf', 'Pans', 'Mon', '', '', '', '']);
r = S.cleaningRead(csv(up), tasks, sections);
const by = k => r.rows.filter(x => x.kind === k);
ok(by('changed').length === 1 && by('changed')[0].old.id === 'a1' && by('changed')[0].diffs.map(d => d.what + ':' + d.was + '>' + d.now).join() === 'Days:Sun>Wed, Sun', 'a changed day reads "was Sun, now Wed, Sun" (the kitchen week) on the job matched by its ref');
ok(by('changed')[0].draft.plan.template === 'c09' && by('changed')[0].draft.plan.checks.length === 2, 'a change keeps the job\'s plan, with the sheet\'s words');
const n = by('new');
ok(n.length === 3 && n[0].draft.text === 'Descale dishwasher' && n[0].draft.section === 'pans' && n[0].draft.dows.join() === '3' && n[0].on && !n[0].draft.plan, 'a new job, ticked, with its section and day, no plan when nothing was written');
ok(n[2].draft.text === '=HYPERLINK(1)' && n[1].draft.shared, 'a cell the download guarded with \' comes back as typed (and is shown as text)');
ok(by('check').length === 1 && !by('check')[0].on && by('check')[0].near === 'Degrease canopy filters', 'a close name is Check, unticked, naming the job it is close to');
ok(r.same === 1, 'the same name in other letters is the job already there, not a new one (' + r.same + ')');
const why = r.bad.map(b => b.row + ' ' + b.why);
ok(why.some(w => /^7 no job name/.test(w)), 'no job name: not read, with the row');
ok(why.some(w => /^8 "Bar" is not a kitchen section/.test(w)), 'an unknown section: not read, naming the sections');
ok(why.some(w => /^9 "fridays" is not a day/.test(w)), 'an unknown day: not read, saying what to write');
ok(why.some(w => /^10 its Book ref is not on your list/.test(w)), 'a ref for a job no longer there: not read');

// files that cannot be used
ok(!S.cleaningRead('Name,When\nx,y', tasks, sections).ok, 'without Job and Days headings: says to download the list for the headings');
ok(!S.cleaningRead('Job,Days\n"broken,Mon', tasks, sections).ok, 'a broken file: says so');
ok(!S.cleaningRead('', tasks, sections).ok, 'an empty file: says so');
const many = [S.HEAD].concat(Array.from({ length: 105 }, (_, i) => ['Job number ' + i, 'Shelf', 'Pans', 'Mon', '', '', '', '']));
r = S.cleaningRead(csv(many), tasks, sections);
ok(r.rows.length === 100 && r.bad.length === 5 && /only 100 jobs/.test(r.bad[0].why), 'more than 100 jobs: the first 100, the rest not read with the reason');
ok(S.near('Degrease canopy filter', 'Degrease canopy filters') && !S.near('Mop', 'Mob') && !S.near('Clean fridge seals', 'Clean the walk-in shelves'), 'close names: a plural or a typo, not short or different names');

// staff names: added only, a close name is never a second person by mistake
const people = [{ id: 'k', name: 'Kuschi', role: 'head', active: true }, { id: 'd', name: 'Dan K', role: 'staff', active: true }, { id: 'j', name: 'John Smith', role: 'sous', active: true }, { id: 'o', name: 'Old Cook', role: 'staff', active: false }];
const pd = S.peopleRows(people);
ok(pd.length === 4 && pd[0].join() === 'Name,Role' && pd[1].join() === 'Kuschi,Head chef' && pd[3].join() === 'John Smith,Sous chef', 'the staff download: Name and Role, active people only');
r = S.peopleRead(csv([['Name', 'Role'], ['Kuschi', 'Head chef'], ['kuschi ', ''], ['Mia Tran', 'Cook'], ['Dan', 'Cook'], ['Jon Smith', ''], ['', 'Cook'], ['Mia Tran', '']]), people);
ok(r.ok && r.same === 1, 'a name already on the list is that person (case and spaces aside)');
ok(r.rows.length === 3 && r.rows[0].kind === 'new' && r.rows[0].name === 'Mia Tran' && r.rows[0].on, 'a new name, ticked');
ok(r.rows[1].kind === 'check' && !r.rows[1].on && r.rows[1].near === 'Dan K', '"Dan" next to "Dan K": Check, unticked');
ok(r.rows[2].kind === 'check' && r.rows[2].near === 'John Smith', '"Jon Smith" next to "John Smith": Check');
ok(r.bad.map(b => b.why).join('|') === 'the same name as row 2|no name|the same name as row 4', 'a repeated name and a blank name are not read, with the reason (' + r.bad.map(b => b.why).join('|') + ')');
ok(!S.peopleRead('Who\nx', people).ok, 'without the Name heading: says to download the list');

// prep minimums: numbers change "was, now"; the same name is the item; a blank minimum is To come
const items = [{ id: 's1', sectionId: 'grill', name: 'Slice onions', minimum: 2, unit: 'tubs', aliases: ['onions'], instruction: '', recipe: '', archived: false, v: 3 },
  { id: 's2', sectionId: 'grill', name: 'Pickled cabbage', minimum: null, unit: 'tubs', aliases: [], instruction: 'Check the date', recipe: 'slaw', archived: false, v: 1 },
  { id: 's3', sectionId: 'grill', name: 'Old sauce', minimum: 1, unit: 'jar', aliases: [], instruction: '', recipe: '', archived: true, v: 2 }];
const md = S.minimumsRows(items);
ok(md.length === 3 && md[1].join('|') === 'Slice onions|2|tubs|onions||s1' && md[2][1] === '', 'the minimums download: active items, a To come minimum blank');
const mu = md.map(x => x.slice()); mu[1][1] = '3'; mu[2][1] = '4';
mu.push(['Chimichurri', '1', 'tub', '', '', ''], ['Slice onion', '2', 'tubs', '', '', ''], ['pickled CABBAGE', '6', 'tubs', '', '', ''], ['Salsa', 'lots', 'tub', '', '', ''], ['Herbs', '2', '', '', '', '']);
r = S.minimumsRead(csv(mu), items, 1000);
const chg = r.rows.filter(x => x.kind === 'changed');
ok(chg.length === 2 && chg[0].diffs.map(d => d.what + ':' + d.was + '>' + d.now).join() === 'Minimum:2>3' && chg[0].record.v === 3 && chg[0].record.id === 's1', 'a minimum change reads "was 2, now 3", keeping the item and its version');
ok(chg[1].diffs[0].was === 'To come' && chg[1].diffs[0].now === '4' && chg[1].record.recipe === 'slaw', 'To come to 4, keeping the linked recipe');
ok(r.rows.some(x => x.kind === 'new' && x.record.name === 'Chimichurri' && x.on && x.record.v === 0), 'a new item, ticked');
ok(r.rows.some(x => x.kind === 'check' && !x.on && x.near === 'Slice onions'), 'a close name is Check, unticked');
ok(r.bad.map(b => b.why).join('|') === 'the same item as row 3|"lots" is not a number. Write a number, or leave it blank for To come|no unit (tubs, kg, trays...)', 'the same item twice, a word for a minimum and no unit are not read (' + r.bad.map(b => b.why).join('|') + ')');
r = S.minimumsRead(csv([md[0], ['New one', '1', 'tub', '', '', ''], ['New two', '1', 'tub', '', '', '']]), items, 1);
ok(r.rows.length === 1 && /1,000 items/.test(r.bad[0].why), 'a full section takes no more than it has room for');

// supplier pars: named columns only, never a price or a code; name, pack and order unit stay as they are
const sitems = [{ id: 'i1', name: 'Chicken thigh', pack: '5kg', par: '2', parUnit: 'kg', orderUnit: 'ctn', aliases: [], archived: false, manual: false },
  { id: 'i2', name: 'Butter', pack: '500g', par: '', parUnit: '', orderUnit: 'each', aliases: ['unsalted'], archived: false, manual: true }];
const sd = S.parsRows(sitems);
ok(sd[0].join() === 'Item,Pack,Par,Par unit,Order unit,Other names,Book ref (leave as it is)' && sd[1].join('|') === 'Chicken thigh|5kg|2|kg|ctn||i1', 'the supplier download: items, packs, pars and units, nothing else');
const priced = [['Code', 'Item', 'Pack', 'Price', 'Par', 'Par unit', 'Order unit', 'GP'], ['AVC123', 'Chicken thigh', '5kg', '$42.50', '4', 'kg', 'ctn', '68%'], ['AVC999', 'Brioche buns', '12', '$9.90', '3', 'packs', 'pack', '70%'], ['X1', 'Butter', '500g', '$5', 'two', '', '', '']];
r = S.parsRead(csv(priced), sitems);
ok(r.ok && r.dropped.join() === 'Code,Price,GP', 'price, code and GP columns are left out by name, and said (' + r.dropped.join() + ')');
ok(JSON.stringify(r.rows).indexOf('42.50') < 0 && JSON.stringify(r.rows).indexOf('AVC') < 0 && JSON.stringify(r.rows).indexOf('68%') < 0, 'no price, code or GP reaches anything the book would save');
const sc = r.rows.filter(x => x.kind === 'changed');
ok(sc.length === 1 && sc[0].old.id === 'i1' && sc[0].diffs.map(d => d.what + ':' + d.was + '>' + d.now).join() === 'Par:2>4' && sc[0].item.name === 'Chicken thigh' && !('price' in sc[0].item), 'a par change reads "was 2, now 4" on the item with the same name and pack');
ok(r.rows.some(x => x.kind === 'new' && x.item.name === 'Brioche buns' && x.item.par === '3' && Object.keys(x.item).sort().join() === 'aliases,name,orderUnit,pack,par,parUnit'), 'a new item carries only its name, pack, par, units and other names');
ok(r.bad.some(b => /"two" is not a number/.test(b.why)), 'a word for a par is not read');
r = S.parsRead(csv([sd[0], ['Chicken thighs', '5kg', '2', 'kg', 'ctn', '', 'i1']]), sitems);
ok(r.bad.length === 1 && /name, pack and order unit stay as they are/.test(r.bad[0].why), 'renaming an item from the sheet is not read: change it in the book');

// One file for every supplier or section (3 Dec 2026): split() by a named column, remap() back to the file's rows.
{
  const t = csv([['Section', 'Item', 'Minimum', 'Unit'], ['Grill', 'Steak, rump', '4', 'kg'], ['pans', 'Rice', '2', 'tubs'], ['', 'Loose', '1', 'kg'], ['Bar', 'Lime', '3', 'each'], ['Grill', 'Steak, rump', '5', 'kg'], ['', '', '', '']]);
  const sp = S.split(t, 'Section', ['Grill', 'Pans']);
  ok(sp.ok && sp.parts.map(p => p.name).join('|') === 'Grill|Pans', 'split: one part per known name, in file order, case aside');
  ok(sp.parts[0].map.join(',') === '2,6' && sp.parts[1].map.join(',') === '3', 'split: each part keeps the file\'s row numbers');
  ok(sp.bad.length === 2 && sp.bad[0].row === 4 && sp.bad[0].why === 'no section' && sp.bad[0].text === 'Loose' && /"Bar" is not a section in the book/.test(sp.bad[1].why), 'split: no name, or a name the book does not have, is not read, by row and item');
  ok(/^Item,Minimum,Unit\n"Steak, rump",4,kg\n"Steak, rump",5,kg$/.test(sp.parts[0].text), 'split: the part keeps the other columns, quoted where needed (' + JSON.stringify(sp.parts[0].text) + ')');
  const res = S.remap(S.minimumsRead(sp.parts[0].text, [], 100), sp.parts[0]);
  ok(res.rows[0].row === 2 && res.bad[0].row === 6 && /same item as row 2/.test(res.bad[0].why), 'remap: rows and the rows named in a reason are the file\'s (' + JSON.stringify(res.bad) + ')');
  ok(!S.split(csv([['Item', 'Minimum'], ['Rice', '2']]), 'Section', ['Grill']).ok, 'split: a file with no Section column is refused, nothing read');
  const big = [['Supplier', 'Item', 'Par']]; for (let i = 0; i < 1200; i++) big.push(['North', 'Item ' + i, '1']);
  const bs = S.split(csv(big), 'Supplier', ['North']);
  ok(bs.ok && bs.parts[0].map.length === 1200, 'split: a file for every supplier may hold more than 500 rows (1,200)');
}

R.forEach(x => console.log(x));
const bad = R.filter(x => x.startsWith('FAIL')).length;
console.log(bad + ' failed of ' + R.length);
process.exit(bad ? 1 : 0);
