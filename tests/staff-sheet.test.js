// Staff names from a spreadsheet (owner, 2 Dec 2026, docs/chef-uploads-options/brief.md): download the list, add
// names, bring it back, check, Add, then the list's own Save. Names are added only; a close name is unticked. Made-up
// people and the Firebase stand-in only.
const L = require('./lib');
const { R, ok } = L.results();
const CFG = ['kitchens', L.PIN, 'config', 'main'].join('/');
(async () => {
  const b = await L.start(); let p;
  try {
    p = await L.open(b, '#/admin', { admin: true, width: 390, height: 844, adminPage: '', wait: 2000 });
    await L.adminTab(p, 'people');
    await L.waitFor(p, () => !!document.querySelector('[data-p="st-sheet"]'), null, 8000);
    await p.click('[data-p="st-sheet"]');
    await L.waitFor(p, () => !!document.querySelector('[data-p="st-sheet-down"]'), null, 8000);
    const pending = p.waitForEvent('download'); await p.click('[data-p="st-sheet-down"]');
    const dl = await pending, chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
    const lines = Buffer.concat(chunks).toString('utf8').replace(/^﻿/, '').split(/\r\n/);
    ok(lines[0] === 'Name,Role' && lines.length > 2, 'the download is the staff list, Name and Role (' + lines.length + ' lines)');
    const known = lines[1].split(',')[0];
    const back = lines.concat(['Mia Tran,Cook', known.split(' ')[0] + ' Zed,Cook', ',Cook']).join('\r\n');
    await p.setInputFiles('input[data-k="st-sheet-file"]', { name: 'staff-names.csv', mimeType: 'text/csv', buffer: Buffer.from(back) });
    await L.waitFor(p, () => !!document.querySelector('.pp-sheet-review'), null, 8000);
    const count = await L.txt(p, '.pp-sheet-count');
    ok(/1 new/.test(count) && /already here/.test(count) && /1 not read/.test(count), 'the check: new, already here, not read (' + count + ')');
    const close = await p.locator('.pp-sheet-list li', { hasText: 'Close to' }).count();
    ok(close === 1, 'a name close to someone already here is Check, unticked (' + close + ')');
    ok(/Add 1 name/.test(await L.txt(p, '[data-p="st-sheet-add"]')), 'Add names only the ticked new name');
    await p.click('[data-p="st-sheet-add"]');
    await L.waitFor(p, () => /Added 1 name to the list\. Save to keep them\./.test(document.body.textContent));
    ok(/Mia Tran/.test(await p.evaluate(() => document.body.textContent)), 'the new name is on the list, not saved yet');
    await p.click('[data-p="a-save"]');
    await L.waitFor(p, () => (((__fake.dump()[arguments[0]] || {}).people) || []).some(x => x.name === 'Mia Tran'), CFG, 8000).catch(() => {});
    const saved = await p.evaluate(k => ((__fake.dump()[k] || {}).people || []).filter(x => x.name === 'Mia Tran'), CFG);
    ok(saved.length === 1 && saved[0].role === 'staff' && saved[0].active, 'Save keeps one new person, as a cook');
    ok(!(await L.overflow(p)) && !p.errors.length, 'no sideways scroll at 390 px, no page errors ' + p.errors.join(' | '));
  } catch (e) { ok(false, String(e.stack || e).split('\n').slice(0, 3).join(' ')); }
  if (p) await p.context().close();
  await b.close(); L.report(R);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
