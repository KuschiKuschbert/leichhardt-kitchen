// Supplier items and pars from a spreadsheet (owner, 2 Dec 2026, docs/chef-uploads-options/brief.md): download one
// supplier's items, change a par and add an item in a sheet that also has Price, Code and GP columns, bring it back,
// check, save. No price, code or GP is ever stored. Every supplier and product here is synthetic.
const L = require('./lib');
const F = require('./supplier-fixtures');
const { R, ok } = L.results();
const key = F.key(['suppliers', 'northside']);
const csvLine = r => r.map(c => /[",\r\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(',');
(async () => {
  const b = await L.start(); let p;
  try {
    p = await L.open(b, '#/suppliers/northside', { who: 'bo', width: 390, extra: F.fixture(), wait: 1400 });
    await L.waitFor(p, () => !!document.querySelector('input[data-sf="qty"]'), null, 15000);
    await L.choose(p, '[data-su="manage"]');
    await L.waitFor(p, () => !!document.querySelector('[data-su="sheet"]'), null, 8000);
    await p.click('[data-su="sheet"]');
    await L.waitFor(p, () => !!document.querySelector('[data-su="sheet-down"]'), null, 8000);
    const pending = p.waitForEvent('download'); await p.click('[data-su="sheet-down"]');
    const dl = await pending, chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
    const lines = Buffer.concat(chunks).toString('utf8').replace(/^﻿/, '').split(/\r\n/);
    ok(/^Item,Pack,Par,Par unit,Order unit,Other names,Book ref/.test(lines[0]) && lines.length > 2, 'the download: the supplier\'s items, pars and units (' + lines.length + ' lines)');
    const before = await p.evaluate(k => JSON.parse(JSON.stringify(__fake.dump()[k])), key);
    const first = before.items.filter(i => !i.archived)[0];
    // the chef pastes the rows into a sheet that also has Code, Price and GP columns
    const rows = lines.slice(1).map(l => l.split(','));
    const head = ['Code', 'Item', 'Pack', 'Par', 'Par unit', 'Order unit', 'Other names', 'Price', 'Book ref (leave as it is)', 'GP'];
    const out = [head].concat(rows.map((r, i) => ['AVC' + i, r[0], r[1], r[6] === first.id ? '7' : r[2], r[3], r[4], r[5], '$42.50', r[6], '68%']));
    out.push(['AVC900', 'TEST SHEET PRODUCT', '6 x 1kg', '3', '', 'ctn', '', '$19.95', '', '70%']);
    await p.setInputFiles('input[data-sf="sheet-file"]', { name: 'northside-items.csv', mimeType: 'text/csv', buffer: Buffer.from(out.map(csvLine).join('\r\n')) });
    await L.waitFor(p, () => !!document.querySelector('.su-sheet-review'), null, 8000);
    const count = await L.txt(p, '.su-sheet-count');
    ok(/1 changed/.test(count) && /1 new/.test(count), 'the check: ' + count);
    ok(/Left out, never kept: Code, Price, GP/.test(await L.txt(p, '.su-sheet-dropped')), 'the check says price, code and GP are left out, by name');
    ok(/Par: was .*, now 7/.test(await L.txt(p, '.su-sheet-list')), 'a par change reads was and now');
    ok(!(await L.overflow(p)), 'no sideways scroll at 390 px');
    await p.click('[data-su="sheet-save"]');
    await L.waitFor(p, () => /from the spreadsheet/.test(document.body.textContent), null, 10000);
    const after = await p.evaluate(k => __fake.dump()[k], key);
    const text = JSON.stringify(after);
    ok(after.items.find(i => i.id === first.id).par === '7' && after.v === before.v + 1, 'the par is saved as 7, one new catalogue version');
    const added = after.items.filter(i => i.name === 'TEST SHEET PRODUCT');
    ok(added.length === 1 && added[0].manual === true && added[0].pack === '6 x 1kg' && added[0].par === '3', 'the new item is added once, as a manual item');
    ok(text.indexOf('42.50') < 0 && text.indexOf('19.95') < 0 && text.indexOf('AVC') < 0 && text.indexOf('68%') < 0, 'no price, code or GP is stored anywhere in the supplier record');
    const audit = await p.evaluate(() => Object.entries(__fake.dump()).filter(([k]) => /suppliers\/northside\/audit\//.test(k)).map(([, v]) => JSON.stringify(v)).join(''));
    ok(audit.indexOf('42.50') < 0 && audit.indexOf('AVC') < 0, 'nor in its audit record');
    ok(!p.errors.length, 'no page errors ' + p.errors.join(' | '));
  } catch (e) { ok(false, String(e.stack || e).split('\n').slice(0, 3).join(' ')); }
  if (p) await p.context().close();
  // Every supplier in one file (owner, 3 Dec 2026): a Supplier column first; each part is checked against its own
  // supplier, the file's row numbers stay, prices are left out, and each supplier saves with its own version.
  try {
    p = await L.open(b, '#/suppliers/northside', { who: 'bo', width: 390, extra: F.fixture(), wait: 1400 });
    await L.waitFor(p, () => !!document.querySelector('input[data-sf="qty"]'), null, 15000);
    await L.choose(p, '[data-su="manage"]');
    await L.waitFor(p, () => !!document.querySelector('[data-su="sheet"]'), null, 8000);
    await p.click('[data-su="sheet"]');
    await L.waitFor(p, () => !!document.querySelector('[data-su="sheet-down-all"]'), null, 8000);
    const pending = p.waitForEvent('download'); await p.click('[data-su="sheet-down-all"]');
    const dl = await pending, chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
    const lines = Buffer.concat(chunks).toString('utf8').replace(/^﻿/, '').split(/\r\n/).filter(Boolean);
    ok(/^Supplier,Item,Pack,Par,Par unit,Order unit,Other names,Book ref/.test(lines[0]) && lines.some(l => /^Northside Test Foods,/.test(l)) && lines.some(l => /^West Bay Test Supply,TEST OTHER SUPPLIER PRODUCT/.test(l)), 'the download: every supplier\'s items, each row with its supplier (' + lines.length + ' lines)');
    const nKey = F.key(['suppliers', 'northside']), wKey = F.key(['suppliers', 'west-bay']);
    const before = await p.evaluate(k => JSON.parse(JSON.stringify(__fake.dump())), null);
    const first = before[nKey].items.filter(i => !i.archived)[0], other = before[wKey].items[0];
    const head = ['Supplier', 'Item', 'Pack', 'Par', 'Par unit', 'Order unit', 'Other names', 'Price', 'Book ref (leave as it is)'];
    const out = [head,
      ['Northside Test Foods', first.name, first.pack, '9', first.parUnit, first.orderUnit, (first.aliases || []).join('; '), '$42.50', first.id],
      ['west bay test supply', other.name, other.pack, '4', 'each', other.orderUnit, '', '$3.10', other.id],
      ['Nowhere Foods', 'TEST LOST ROW', '', '1', '', '', '', '$1.00', ''],
      ['', 'TEST NO SUPPLIER ROW', '', '1', '', '', '', '', ''],
      ['West Bay Test Supply', 'TEST WEST NEW PRODUCT', '2 x 5 L', '2', '', 'ctn', '', '$19.95', '']];
    await p.setInputFiles('input[data-sf="sheet-file-all"]', { name: 'every-supplier-items.csv', mimeType: 'text/csv', buffer: Buffer.from(out.map(csvLine).join('\r\n')) });
    await L.waitFor(p, () => !!document.querySelector('.su-sheet-review'), null, 8000);
    ok(/^Every supplier: check what the book read$/.test(await L.txt(p, '#su-sheet-h')), 'the check is for every supplier');
    const count = await L.txt(p, '.su-sheet-count');
    ok(/2 changed/.test(count) && /1 new/.test(count) && /2 not read/.test(count), 'the check counts every part: ' + count);
    const subs = await p.$$eval('.su-sheet-sup', els => els.map(e => e.textContent));
    ok(subs.join('|') === 'Northside Test Foods|West Bay Test Supply', 'one heading a supplier, in the book\'s order (' + subs.join('|') + ')');
    const notRead = await L.txt(p, '.cln-attention');
    ok(/Row 4 \(TEST LOST ROW\): "Nowhere Foods" is not a supplier in the book/.test(notRead) && /Row 5 \(TEST NO SUPPLIER ROW\): no supplier/.test(notRead), 'rows not read name the file\'s own row numbers (' + notRead + ')');
    ok(/Left out, never kept: Price/.test(await L.txt(p, '.su-sheet-dropped')), 'Price is left out, by name');
    ok(!(await L.overflow(p)), 'every supplier: no sideways scroll at 390 px');
    await p.click('[data-su="sheet-save"]');
    await L.waitFor(p, () => /Saved from the spreadsheet/.test(document.body.textContent), null, 10000);
    const after = await p.evaluate(() => JSON.parse(JSON.stringify(__fake.dump())));
    ok(after[nKey].items.find(i => i.id === first.id).par === '9' && after[nKey].v === before[nKey].v + 1, 'Northside: the par is 9, one new version');
    ok(after[wKey].items.find(i => i.id === other.id).par === '4' && after[wKey].items.some(i => i.name === 'TEST WEST NEW PRODUCT' && i.manual) && after[wKey].v === before[wKey].v + 1, 'West Bay: its par and new item, one new version');
    ok(/Northside Test Foods, 1 change; West Bay Test Supply, 1 change and 1 new item/.test(await p.evaluate(() => document.body.textContent)), 'it says what was saved for each supplier, by name');
    const all = JSON.stringify(after);
    ok(all.indexOf('42.50') < 0 && all.indexOf('19.95') < 0 && all.indexOf('3.10') < 0 && !/TEST LOST ROW|TEST NO SUPPLIER ROW/.test(all), 'no price is stored, and the rows not read are not saved');
    ok(!p.errors.length, 'every supplier: no page errors ' + p.errors.join(' | '));
  } catch (e) { ok(false, String(e.stack || e).split('\n').slice(0, 3).join(' ')); }
  if (p) await p.context().close();
  await b.close(); L.report(R);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
