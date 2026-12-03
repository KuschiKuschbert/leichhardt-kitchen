// Prep minimums from a spreadsheet (owner, 2 Dec 2026, docs/chef-uploads-options/brief.md): one section's minimums
// go out and come back; a changed number reads "was, now"; the ticked rows save through the editor's save, each with
// its version. Synthetic sections, items and people in the Firebase stand-in.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const CFG = key('config', 'main'), day = L.ymd(new Date(L.NOW));
const people = [
  { id: 'sam', name: 'Sam', role: 'sous', active: true, add: true, tick: true, del: true },
  { id: 'ann', name: 'Ann', role: 'head', active: true, add: true, tick: true, del: true },
  { id: 'bo', name: 'Bo', role: 'staff', active: true, add: true, tick: true, del: false }
];
const sections = [{ id: 'larder', name: 'Larder', off: false }, { id: 'grill', name: 'Grill', off: false }];
function standard(sectionId, name, aliases, minimum, unit, patch) {
  return Object.assign({ sectionId, name, aliases, minimum, unit, instruction: 'Synthetic head-chef instruction.', recipe: '', archived: false, v: 1, at: L.NOW - 60000, by: 'ann' }, patch || {});
}
function fixture(patch) {
  return Object.assign({
    [CFG]: { people: JSON.parse(JSON.stringify(people)), headId: 'ann', sousIds: ['sam', 'ann'], staffIds: ['sam', 'ann', 'bo'], fnIds: [], fnOnlyIds: [], addIds: ['sam', 'ann', 'bo'], tickIds: ['sam', 'ann', 'bo'], delIds: ['sam', 'ann'], kitSecs: sections, showBadges: true, prepStandardsEnabled: true },
    [key('prepStandards', 'onions')]: standard('larder', 'Slice onions', ['onions', 'sliced onions'], 4, 'tubs'),
    [key('prepStandards', 'slaw')]: standard('larder', 'Slaw', ['coleslaw'], 2, 'tubs'),
    [key('prepStandards', 'herb')]: standard('larder', 'Herb sauce', ['sauce'], 1, 'L'),
    [key('prepStandards', 'tomato')]: standard('larder', 'Tomato sauce', ['sauce'], 2, 'L'),
    [key('prepStandards', 'lemons')]: standard('larder', 'Lemon wedges', ['lemons'], 0, 'trays'),
    [key('prepStandards', 'salt')]: standard('larder', 'Seasoning salt', ['salt'], null, 'kg'),
    [key('prepStandards', 'archived')]: standard('larder', 'Archived relish', ['relish'], 3, 'tubs', { archived: true }),
    [key('prepStandards', 'grill-onions')]: standard('grill', 'Grilled onions', ['onions'], 2, 'tubs'),
    [key('days', day, 'items', 'slaw-done')]: { text: 'Slaw', station: 'Larder', qty: '1 tub', recipe: '', done: true, deleted: false, addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 120000, doneBy: 'Bo', doneById: 'bo', doneAt: L.NOW - 60000 }
  }, patch || {});
}
const csvLine = r => r.map(c => /[",\r\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(',');
(async () => {
  const b = await L.start(); let p;
  try {
    p = await L.open(b, '#/admin', { admin: true, who: 'ann', adminPage: 'inbox', extra: fixture(), width: 390, height: 844, wait: 1400 });
    await L.adminTab(p, 'prep-standards');
    await L.waitFor(p, () => !!document.querySelector('[data-ps="sheet"]') && !document.querySelector('[data-ps="sheet"]').disabled, null, 8000);
    await p.click('[data-ps="sheet"]');
    await L.waitFor(p, () => !!document.querySelector('[data-ps="sheet-down"]'), null, 8000);
    ok(/Download Larder’s minimums/.test(await L.txt(p, '[data-ps="sheet-down"]')), 'the section\'s own download');
    const pending = p.waitForEvent('download'); await p.click('[data-ps="sheet-down"]');
    const dl = await pending, chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
    const lines = Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '').split(/\r\n/);
    ok(/^Item,Minimum,Unit,Other names,What to check,Book ref/.test(lines[0]) && lines.length === 7 && !lines.some(l => /Archived relish/.test(l)), 'the download: the six active items, archived left out (' + lines.length + ' lines)');
    const back = lines.map(l => l.startsWith('Slice onions,4,') ? l.replace('Slice onions,4,', 'Slice onions,6,') : l).concat([csvLine(['Chimichurri', '1', 'tub', '', '', '']), csvLine(['Salsa', 'lots', 'tub', '', '', ''])]).join('\r\n');
    await p.setInputFiles('input[data-ps-sheet="file"]', { name: 'larder-minimums.csv', mimeType: 'text/csv', buffer: Buffer.from(back) });
    await L.waitFor(p, () => !!document.querySelector('.ps-sheet-review'), null, 8000);
    const count = await L.txt(p, '.ps-sheet-count');
    ok(/1 changed/.test(count) && /1 new/.test(count) && /5 the same/.test(count) && /1 not read/.test(count), 'the check: ' + count);
    ok(/Minimum: was 4, now 6/.test(await L.txt(p, '.ps-sheet-list')), 'a changed minimum reads was 4, now 6');
    ok(!(await p.$('.ps-grid')), 'the check takes the list\'s place');
    ok(!(await L.overflow(p)), 'no sideways scroll at 390 px');
    await p.click('[data-ps="sheet-save"]');
    await L.waitFor(p, () => /from the spreadsheet/.test(document.body.textContent), null, 10000);
    const d = await p.evaluate(() => __fake.dump());
    const onions = d[key('prepStandards', 'onions')], chimi = Object.entries(d).filter(([k, v]) => /prepStandards\//.test(k) && v.name === 'Chimichurri');
    ok(onions.minimum === 6 && onions.v === 2 && onions.by === 'ann', 'Slice onions saved as 6, version 2, by name');
    ok(chimi.length === 1 && chimi[0][1].v === 1 && chimi[0][1].sectionId === 'larder', 'Chimichurri saved once, version 1, in Larder');
    ok(/Saved 1 change and 1 new item from the spreadsheet/.test(await p.evaluate(() => document.body.textContent)), 'after Save it says what was saved');
    ok(!p.errors.length, 'no page errors ' + p.errors.join(' | '));
  } catch (e) { ok(false, String(e.stack || e).split('\n').slice(0, 3).join(' ')); }
  if (p) await p.context().close();
  // Every section in one file (owner, 3 Dec 2026): a Section column first; every section is read whole before the
  // check, rows go to their own section, and the file's row numbers stay.
  try {
    p = await L.open(b, '#/admin', { admin: true, who: 'ann', adminPage: 'inbox', extra: fixture(), width: 390, height: 844, wait: 1400 });
    await L.adminTab(p, 'prep-standards');
    await L.waitFor(p, () => !!document.querySelector('[data-ps="sheet"]') && !document.querySelector('[data-ps="sheet"]').disabled, null, 8000);
    await p.click('[data-ps="sheet"]');
    await L.waitFor(p, () => !!document.querySelector('[data-ps="sheet-down-all"]'), null, 8000);
    const pending = p.waitForEvent('download'); await p.click('[data-ps="sheet-down-all"]');
    const dl = await pending, chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
    const lines = Buffer.concat(chunks).toString('utf8').replace(/^﻿/, '').split(/\r\n/).filter(Boolean);
    ok(/^Section,Item,Minimum,Unit,Other names,What to check,Book ref/.test(lines[0]) && lines.length === 8 && lines.some(l => /^Grill,Grilled onions,2,tubs/.test(l)) && !lines.some(l => /Archived relish/.test(l)), 'the download: both sections\' active items, each with its section (' + lines.length + ' lines)');
    const back = [lines[0]].concat(lines.slice(1).map(l => l.replace(/^Grill,Grilled onions,2,/, 'Grill,Grilled onions,3,')),
      [csvLine(['Grill', 'Charred corn', '4', 'each', '', '', '']), csvLine(['Pastry', 'Tart shells', '2', 'trays', '', '', '']), csvLine(['', 'Loose row', '1', 'kg', '', '', ''])]).join('\r\n');
    await p.setInputFiles('input[data-ps-sheet="file-all"]', { name: 'every-section-minimums.csv', mimeType: 'text/csv', buffer: Buffer.from(back) });
    await L.waitFor(p, () => !!document.querySelector('.ps-sheet-review'), null, 8000);
    ok(/^Every section: check what the book read$/.test(await L.txt(p, '#ps-sheet-h')), 'the check is for every section');
    const count = await L.txt(p, '.ps-sheet-count');
    ok(/1 changed/.test(count) && /1 new/.test(count) && /6 the same/.test(count) && /2 not read/.test(count), 'the check counts every section: ' + count);
    ok((await p.$$eval('.ps-sheet-sec', els => els.map(e => e.textContent))).join('|') === 'Grill', 'only a section with something to save has a heading');
    const notRead = await L.txt(p, '.cln-attention');
    ok(/Row 10 \(Tart shells\): "Pastry" is not a section in the book/.test(notRead) && /Row 11 \(Loose row\): no section/.test(notRead), 'rows not read name the file\'s own row numbers (' + notRead + ')');
    ok(!(await L.overflow(p)), 'every section: no sideways scroll at 390 px');
    await p.click('[data-ps="sheet-save"]');
    await L.waitFor(p, () => /from the spreadsheet/.test(document.body.textContent), null, 10000);
    const d = await p.evaluate(() => __fake.dump());
    const go = d[key('prepStandards', 'grill-onions')], corn = Object.entries(d).filter(([k, v]) => /prepStandards\//.test(k) && v.name === 'Charred corn');
    ok(go.minimum === 3 && go.v === 2 && go.sectionId === 'grill', 'Grilled onions saved as 3 in Grill, version 2');
    ok(corn.length === 1 && corn[0][1].sectionId === 'grill' && d[key('prepStandards', 'onions')].v === 1, 'Charred corn saved once in Grill; Larder untouched');
    ok(!Object.values(d).some(v => v && (v.name === 'Tart shells' || v.name === 'Loose row')), 'rows not read are not saved');
    // a failed read of a section says so and downloads nothing, never a part file
    await p.waitForSelector('[data-ps="sheet-down-all"]', { timeout: 8000 }).catch(() => {});
    if (await p.$('[data-ps="sheet-down-all"]')) {
      await p.evaluate(() => { window.__fake.failReads = 'prepStandards'; });
      let got = false; p.once('download', () => { got = true; });
      await p.click('[data-ps="sheet-down-all"]');
      await L.waitFor(p, () => /Could not read every section/.test(document.body.textContent), null, 8000);
      await L.settle(p, 300);
      ok(!got && /Could not read every section\. Check the signal and try again\. Nothing was downloaded\./.test(await p.evaluate(() => document.body.textContent)), 'a failed read says so, and no file is made from part of the lists');
      await p.evaluate(() => { window.__fake.failReads = null; });
    } else ok(false, 'Download every section is offered again after a save');
    ok(!p.errors.length, 'every section: no page errors ' + p.errors.join(' | '));
  } catch (e) { ok(false, String(e.stack || e).split('\n').slice(0, 3).join(' ')); }
  if (p) await p.context().close();
  await b.close(); L.report(R);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
