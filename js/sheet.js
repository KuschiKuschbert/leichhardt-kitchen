/* Use a spreadsheet (owner, 2 Dec 2026, docs/chef-uploads-options/brief.md): a list goes out as a spreadsheet file and
   comes back, and the book shows what it read before anything is saved. Lazy: js/cleaning.js loads it only when a chef
   opens Use a spreadsheet. Never in the saved shell. Pure: no reads, no clock, no page. The phone (window.LK_SHEET)
   and node (tests/sheet.test.js) share it.

   cells(text): the rows of a CSV file (what every spreadsheet app opens and saves), or null for a broken one.
   cleaningRows(tasks, sections): the header and one row per current job, to download.
   cleaningRead(text, tasks, sections): { ok, why } or { ok: true, rows: [...], bad: [{ row, why }], same: n }
     each row: { kind: 'new' | 'changed' | 'check', on (ticked), row (the sheet's row number), draft, old, diffs, near }.
   A row is matched to a job by the Book ref the download wrote (the job's root), never by a guess. A row with no ref
   whose name is the same as a job's (case and spaces aside) is that job, left as it is; a close name is 'check',
   unticked, and is added only if the chef ticks it. */
(function (root) {
  var MAX_ROWS = 500, MAX_SAVE = 100;
  var HEAD = ['Job', 'Area', 'Section', 'Days', 'How to do it', 'Who', 'Checks', 'Book ref (leave as it is)'];
  var DAYS = [[1, 'Mon', 'monday'], [2, 'Tue', 'tuesday'], [3, 'Wed', 'wednesday'], [4, 'Thu', 'thursday'], [5, 'Fri', 'friday'], [6, 'Sat', 'saturday'], [0, 'Sun', 'sunday']];

  function cells(text, max) {
    text = String(text == null ? '' : text); max = max || MAX_ROWS;
    var rows = [], row = [], cell = '', q = false, i = 0, n = text.length, c;
    function end() { row.push(cell); cell = ''; }
    if (text.charCodeAt(0) === 0xFEFF) i = 1;
    for (; i < n; i++) {
      c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"' && cell === '') q = true;
      else if (c === ',' ) end();
      else if (c === '\r' || c === '\n') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        end(); rows.push(row); row = [];
        if (rows.length > max + 1) return null;
      } else cell += c;
    }
    if (q) return null;
    if (cell !== '' || row.length) { end(); rows.push(row); }
    return rows;
  }
  // The download guards a cell that starts like a formula with ' (js/prep.js csvCell()); bring it back as typed.
  function clean(v) { v = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return /^'[=+@-]/.test(v) ? v.slice(1) : v; }
  function key(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  // Close names: the same once a plural s or one or two letters differ (a typo), for names of 6 letters or more
  function near(a, b) {
    a = key(a).replace(/s\b/g, ''); b = key(b).replace(/s\b/g, '');
    if (!a || !b) return false;
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 6 || Math.abs(a.length - b.length) > 2) return false;
    var p = [], i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var prev = p[0], cur; p[0] = i;
      for (j = 1; j <= b.length; j++) { cur = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    }
    return p[b.length] <= 2;
  }
  function daysText(dows) {
    if (dows.length === 7) return 'Every day';
    return DAYS.filter(function (d) { return dows.indexOf(d[0]) >= 0; }).map(function (d) { return d[1]; }).join(', ');
  }
  function daysRead(s) {
    s = key(s);
    if (!s) return { why: 'no days. Write Mon, Tue, Wed, Thu, Fri, Sat, Sun or Every day' };
    if (s === 'every day' || s === 'everyday' || s === 'daily') return { dows: [0, 1, 2, 3, 4, 5, 6] };
    var out = [], bad = '';
    s.split(' ').forEach(function (w) {
      if (!w || w === 'and') return;
      var d = DAYS.filter(function (x) { return x[1].toLowerCase() === w || x[2] === w; })[0];
      if (!d) bad = bad || w; else if (out.indexOf(d[0]) < 0) out.push(d[0]);
    });
    if (bad) return { why: '"' + bad + '" is not a day. Write Mon, Tue, Wed, Thu, Fri, Sat, Sun or Every day' };
    return { dows: out.sort() };
  }
  function sectionName(task, sections) {
    if (task.shared || !task.section) return 'Shared';
    var s = sections.filter(function (x) { return x.id === task.section; })[0];
    return s ? s.name : task.sectionName || '';
  }
  function cleaningRows(tasks, sections) {
    return [HEAD].concat(tasks.map(function (t) {
      var plan = t.plan || {};
      return [t.text, t.area, sectionName(t, sections), daysText(t.dows || []), plan.method || '', plan.responsibility || '', (plan.checks || []).join('; '), t.root || t.id];
    }));
  }

  function cleaningRead(text, tasks, sections) {
    var grid = cells(text);
    if (!grid) return { ok: false, why: 'This file could not be read. Save it from your spreadsheet as CSV and bring it back.' };
    while (grid.length && grid[grid.length - 1].every(function (c) { return !clean(c); })) grid.pop();
    if (!grid.length) return { ok: false, why: 'This file is empty.' };
    var head = grid[0].map(function (h) { return key(h); }), col = {};
    HEAD.forEach(function (h, i) { var at = head.indexOf(key(h)); if (at < 0 && i === 7) at = head.indexOf('book ref'); col[i] = at; });
    if (col[0] < 0 || col[3] < 0) return { ok: false, why: 'The first row needs the headings Job and Days. Download your list to get the right headings.' };
    var byRoot = {}, byName = {};
    tasks.forEach(function (t) { byRoot[t.root || t.id] = t; byName[key(t.text)] = t; });
    var rows = [], bad = [], seen = {}, sameCount = 0, refs = {};
    grid.slice(1).forEach(function (r, i) {
      var n = i + 2, get = function (k) { return col[k] >= 0 ? clean(r[col[k]]) : ''; };
      if (r.every(function (c) { return !clean(c); })) return;
      var text = get(0), area = get(1), secText = get(2), days = daysRead(get(3)), how = get(4), who = get(5), ref = get(7);
      var checks = get(6) ? get(6).split(';').map(function (x) { return x.trim(); }).filter(Boolean) : [];
      function no(why) { bad.push({ row: n, text: text, why: why }); }
      if (!text) return no('no job name');
      if (text.length > 160) return no('the job name is longer than 160 letters');
      if (seen[key(text)]) return no('the same job as row ' + seen[key(text)]);
      seen[key(text)] = n;
      var old = ref ? byRoot[ref] : null;
      if (ref && !old) return no('its Book ref is not on your list any more. Clear the ref to add it as a new job');
      if (ref) { if (refs[ref]) return no('the same Book ref as row ' + refs[ref]); refs[ref] = n; }
      if (!area && old) area = old.area;
      if (!area) return no('no area or equipment');
      if (area.length > 80) return no('the area is longer than 80 letters');
      if (days.why) return no(days.why);
      var shared = !secText || key(secText) === 'shared', sec = shared ? null : sections.filter(function (s) { return key(s.name) === key(secText); })[0];
      if (!shared && !sec) return no('"' + secText + '" is not a kitchen section. Use one of: ' + sections.map(function (s) { return s.name; }).concat('Shared').join(', '));
      if (how.length > 1000) return no('How to do it is longer than 1000 letters');
      if (who.length > 120) return no('Who is longer than 120 letters');
      if (checks.length > 12) return no('more than 12 checks');
      if (checks.some(function (c) { return c.length > 160; })) return no('a check is longer than 160 letters');
      if (checks.some(function (c, j) { return checks.indexOf(c) !== j; })) return no('the same check twice');
      var base = old || null, plan;
      if (base && base.plan) plan = Object.assign(JSON.parse(JSON.stringify(base.plan)), { method: how, responsibility: who, checks: checks });
      else if (how || who || checks.length) plan = { template: '', method: how, responsibility: who, checks: checks, timing: 'daily', verification: false, verifiers: [], review: '' };
      var draft = { text: text, area: area, section: shared ? '' : sec.id, shared: shared, dows: days.dows, guide: base ? base.guide || '' : '' };
      if (plan) draft.plan = plan;
      if (!old) {
        var exact = byName[key(text)];
        if (exact) { sameCount++; return; }
        var close = tasks.filter(function (t) { return near(t.text, text); })[0];
        rows.push({ kind: close ? 'check' : 'new', on: !close, row: n, draft: draft, old: null, diffs: [], near: close ? close.text : '' });
        return;
      }
      var was = { text: old.text, area: old.area, section: sectionName(old, sections), days: daysText(old.dows || []), how: (old.plan || {}).method || '', who: (old.plan || {}).responsibility || '', checks: ((old.plan || {}).checks || []).join('; ') };
      var now = { text: text, area: area, section: shared ? 'Shared' : sec.name, days: daysText(days.dows), how: how, who: who, checks: checks.join('; ') };
      var names = { text: 'Job', area: 'Area', section: 'Section', days: 'Days', how: 'How to do it', who: 'Who', checks: 'Checks' };
      var diffs = Object.keys(names).filter(function (k) { return was[k] !== now[k]; }).map(function (k) { return { what: names[k], was: was[k], now: now[k] }; });
      if (!diffs.length) { sameCount++; return; }
      rows.push({ kind: 'changed', on: true, row: n, draft: draft, old: old, diffs: diffs, near: '' });
    });
    var over = rows.length > MAX_SAVE ? rows.splice(MAX_SAVE) : [];
    over.forEach(function (x) { bad.push({ row: x.row, text: x.draft.text, why: 'only ' + MAX_SAVE + ' jobs can come in at once. Bring the rest in next' }); });
    return { ok: true, rows: rows, bad: bad, same: sameCount };
  }

  /* Staff names (owner, 2 Dec 2026: names are added only). peopleRows(people): Name and Role, one row a person.
     peopleRead(text, people): { ok, why } or { ok: true, rows: [{ kind: 'new' | 'check', on, row, name, near }],
     bad, same }. A name already on the list (case and spaces aside) is that person; a close name is 'check', unticked,
     so "Dan" next to "Dan K" or "Jon" next to "John" is never a second person by mistake. Roles and PINs stay with the
     head chef: everyone added starts as a cook, as Add several names does. */
  var ROLE = { head: 'Head chef', sous: 'Sous chef', fnc: 'Functions', staff: 'Cook' };
  function peopleRows(people) {
    return [['Name', 'Role']].concat((people || []).filter(function (p) { return p && p.active !== false && p.name; }).map(function (p) { return [p.name, ROLE[p.role] || 'Cook']; }));
  }
  function nearName(a, b) {
    a = key(a); b = key(b);
    if (!a || !b) return false;
    if (a === b) return true;
    var fa = a.split(' ')[0], fb = b.split(' ')[0];
    if (fa === fb && (a.indexOf(' ') < 0 || b.indexOf(' ') < 0)) return true;      // "Dan" and "Dan K"
    if (fa.length >= 3 && fb.length >= 3 && Math.abs(fa.length - fb.length) <= 1 && fa[0] === fb[0]) {
      var p = [], i, j; for (j = 0; j <= fb.length; j++) p[j] = j;
      for (i = 1; i <= fa.length; i++) { var prev = p[0], cur; p[0] = i; for (j = 1; j <= fb.length; j++) { cur = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (fa[i - 1] === fb[j - 1] ? 0 : 1)); prev = cur; } }
      if (p[fb.length] <= 1 && a.split(' ').slice(1).join(' ') === b.split(' ').slice(1).join(' ')) return true;   // "Jon" and "John"
    }
    return false;
  }
  function peopleRead(text, people) {
    var grid = cells(text);
    if (!grid) return { ok: false, why: 'This file could not be read. Save it from your spreadsheet as CSV and bring it back.' };
    while (grid.length && grid[grid.length - 1].every(function (c) { return !clean(c); })) grid.pop();
    if (!grid.length) return { ok: false, why: 'This file is empty.' };
    var at = grid[0].map(function (h) { return key(h); }).indexOf('name');
    if (at < 0) return { ok: false, why: 'The first row needs the heading Name. Download your list to get it.' };
    var list = (people || []).filter(function (p) { return p && p.name; }), rows = [], bad = [], seen = {}, same = 0;
    grid.slice(1).forEach(function (r, i) {
      var n = i + 2, name = clean(r[at]);
      if (r.every(function (c) { return !clean(c); })) return;
      if (!name) { bad.push({ row: n, text: '', why: 'no name' }); return; }
      if (name.length > 80) { bad.push({ row: n, text: name, why: 'the name is longer than 80 letters' }); return; }
      if (seen[key(name)]) { bad.push({ row: n, text: name, why: 'the same name as row ' + seen[key(name)] }); return; }
      seen[key(name)] = n;
      if (list.some(function (p) { return key(p.name) === key(name); })) { same++; return; }
      var close = list.filter(function (p) { return nearName(p.name, name); })[0];
      rows.push({ kind: close ? 'check' : 'new', on: !close, row: n, name: name, near: close ? close.name : '' });
    });
    var over = rows.length > MAX_SAVE ? rows.splice(MAX_SAVE) : [];
    over.forEach(function (x) { bad.push({ row: x.row, text: x.name, why: 'only ' + MAX_SAVE + ' names can come in at once. Bring the rest in next' }); });
    return { ok: true, rows: rows, bad: bad, same: same };
  }

  /* Prep minimums for one section (owner, 2 Dec 2026: numbers may change, shown "was, now"). minimumsRows(items):
     Item, Minimum, Unit, Other names, What to check, Book ref. minimumsRead(text, items, room): { ok, why } or
     { ok: true, rows: [{ kind: 'new' | 'changed' | 'check', on, row, record, old, diffs, near }], bad, same }.
     A row with a ref, or with the same name as an item (case and spaces aside), is that item; a close name is
     'check', unticked. A blank minimum is To come. room: how many more items the section may hold (1,000 a section). */
  var MIN_HEAD = ['Item', 'Minimum', 'Unit', 'Other names', 'What to check', 'Book ref (leave as it is)'];
  function minText(v) { return v === null || v === undefined ? '' : String(v); }
  function minimumsRows(items) {
    return [MIN_HEAD].concat((items || []).filter(function (x) { return x && !x.archived; }).map(function (x) {
      return [x.name, minText(x.minimum), x.unit, (x.aliases || []).join('; '), x.instruction || '', x.id];
    }));
  }
  function minimumsRead(text, items, room) {
    var grid = cells(text);
    if (!grid) return { ok: false, why: 'This file could not be read. Save it from your spreadsheet as CSV and bring it back.' };
    while (grid.length && grid[grid.length - 1].every(function (c) { return !clean(c); })) grid.pop();
    if (!grid.length) return { ok: false, why: 'This file is empty.' };
    var head = grid[0].map(function (h) { return key(h); }), col = {};
    MIN_HEAD.forEach(function (h, i) { var at = head.indexOf(key(h)); if (at < 0 && i === 5) at = head.indexOf('book ref'); col[i] = at; });
    if (col[0] < 0 || col[1] < 0) return { ok: false, why: 'The first row needs the headings Item and Minimum. Download the section\'s minimums to get the right headings.' };
    var list = (items || []).filter(function (x) { return x && !x.archived; }), byId = {}, byName = {};
    list.forEach(function (x) { byId[x.id] = x; byName[key(x.name)] = x; });
    var rows = [], bad = [], seen = {}, refs = {}, same = 0, added = 0;
    grid.slice(1).forEach(function (r, i) {
      var n = i + 2, get = function (k) { return col[k] >= 0 ? clean(r[col[k]]) : ''; };
      if (r.every(function (c) { return !clean(c); })) return;
      var name = get(0), minS = get(1), unit = get(2), ref = get(5), instruction = get(4);
      var aliases = get(3) ? get(3).split(';').map(function (x) { return x.trim(); }).filter(Boolean) : [];
      function no(why) { bad.push({ row: n, text: name, why: why }); }
      if (!name) return no('no item name');
      if (name.length > 160) return no('the item name is longer than 160 letters');
      if (seen[key(name)]) return no('the same item as row ' + seen[key(name)]);
      seen[key(name)] = n;
      var old = ref ? byId[ref] : byName[key(name)];
      if (ref && !old) return no('its Book ref is not in this section any more. Clear the ref to add it as a new item');
      if (old) { if (refs[old.id]) return no('the same item as row ' + refs[old.id]); refs[old.id] = n; }
      var minimum = null;
      if (minS) { var num = Number(minS.replace(',', '.')); if (!/^\d+(?:[.,]\d+)?$/.test(minS) || !Number.isFinite(num) || num > 1000000) return no('"' + minS + '" is not a number. Write a number, or leave it blank for To come'); minimum = num; }
      if (!unit && old) unit = old.unit;
      if (!unit) return no('no unit (tubs, kg, trays...)');
      if (unit.length > 40) return no('the unit is longer than 40 letters');
      if (aliases.length > 12) return no('more than 12 other names');
      if (aliases.some(function (a) { return a.length > 160; })) return no('another name is longer than 160 letters');
      if (instruction.length > 500) return no('What to check is longer than 500 letters');
      var record = { id: old ? old.id : '', name: name, minimum: minimum, unit: unit, aliases: aliases, instruction: instruction, recipe: old ? old.recipe || '' : '', archived: false, v: old ? old.v : 0 };
      if (!old) {
        if (added >= room) return no('the section already holds 1,000 items. Archive old ones first');
        var close = list.filter(function (x) { return near(x.name, name); })[0];
        rows.push({ kind: close ? 'check' : 'new', on: !close, row: n, record: record, old: null, diffs: [], near: close ? close.name : '' });
        added++; return;
      }
      var was = { name: old.name, minimum: minText(old.minimum), unit: old.unit, aliases: (old.aliases || []).join('; '), instruction: old.instruction || '' };
      var now = { name: name, minimum: minText(minimum), unit: unit, aliases: aliases.join('; '), instruction: instruction };
      var names = { name: 'Item', minimum: 'Minimum', unit: 'Unit', aliases: 'Other names', instruction: 'What to check' };
      var diffs = Object.keys(names).filter(function (k) { return was[k] !== now[k]; }).map(function (k) { return { what: names[k], was: k === 'minimum' && !was[k] ? 'To come' : was[k], now: k === 'minimum' && !now[k] ? 'To come' : now[k] }; });
      if (!diffs.length) { same++; return; }
      rows.push({ kind: 'changed', on: true, row: n, record: record, old: old, diffs: diffs, near: '' });
    });
    var over = rows.length > MAX_SAVE ? rows.splice(MAX_SAVE) : [];
    over.forEach(function (x) { bad.push({ row: x.row, text: x.record.name, why: 'only ' + MAX_SAVE + ' items can come in at once. Bring the rest in next' }); });
    return { ok: true, rows: rows, bad: bad, same: same };
  }

  /* Supplier items and pars for one supplier (owner, 2 Dec 2026: pars may change, shown "was, now"). The public-repo
     rule holds here: no prices or supplier codes are ever kept. Only the named columns below are read; every other
     column (price, code, GP...) is left out by name, and the check says so. parsRows(items) and parsRead(text, items):
     { ok, why } or { ok: true, rows: [{ kind: 'new' | 'changed' | 'check', on, row, item, old, diffs, near }], bad,
     same, dropped (the headings left out) }. A row with a ref, or the same name and pack as an item, is that item; its
     name, pack and order unit stay as they are (change those in the book), only the par, par unit and other names
     change. A close name is 'check', unticked. */
  var PAR_HEAD = ['Item', 'Pack', 'Par', 'Par unit', 'Order unit', 'Other names', 'Book ref (leave as it is)'];
  function parsRows(items) {
    return [PAR_HEAD].concat((items || []).filter(function (x) { return x && !x.archived; }).map(function (x) {
      return [x.name, x.pack || '', x.par == null ? '' : String(x.par), x.parUnit || '', x.orderUnit || '', (x.aliases || []).join('; '), x.id];
    }));
  }
  function parsRead(text, items) {
    var grid = cells(text);
    if (!grid) return { ok: false, why: 'This file could not be read. Save it from your spreadsheet as CSV and bring it back.' };
    while (grid.length && grid[grid.length - 1].every(function (c) { return !clean(c); })) grid.pop();
    if (!grid.length) return { ok: false, why: 'This file is empty.' };
    var head = grid[0].map(function (h) { return key(h); }), col = {}, used = {};
    PAR_HEAD.forEach(function (h, i) { var at = head.indexOf(key(h)); if (at < 0 && i === 6) at = head.indexOf('book ref'); col[i] = at; if (at >= 0) used[at] = true; });
    if (col[0] < 0 || col[2] < 0) return { ok: false, why: 'The first row needs the headings Item and Par. Download the supplier\'s items to get the right headings.' };
    var dropped = grid[0].map(function (h, i) { return used[i] || !clean(h) ? '' : clean(h); }).filter(Boolean);
    var list = (items || []).filter(function (x) { return x && !x.archived; }), byId = {};
    list.forEach(function (x) { byId[x.id] = x; });
    var rows = [], bad = [], seen = {}, refs = {}, same = 0;
    grid.slice(1).forEach(function (r, i) {
      var n = i + 2, get = function (k) { return col[k] >= 0 ? clean(r[col[k]]) : ''; };
      if (r.every(function (c) { return !clean(c); })) return;
      var name = get(0), pack = get(1), par = get(2), parUnit = get(3), orderUnit = get(4), ref = get(6);
      var aliases = get(5) ? get(5).split(';').map(function (x) { return x.trim(); }).filter(Boolean) : [];
      function no(why) { bad.push({ row: n, text: name, why: why }); }
      if (!name) return no('no item name');
      if (name.length > 180) return no('the item name is longer than 180 letters');
      var k = key(name) + '|' + key(pack);
      if (seen[k]) return no('the same item as row ' + seen[k]);
      seen[k] = n;
      if (par && !/^\d+(?:[.,]\d+)?$/.test(par)) return no('"' + par + '" is not a number. Write a par, or leave it blank');
      if (aliases.length > 12) return no('more than 12 other names');
      var old = ref ? byId[ref] : list.filter(function (x) { return key(x.name) === key(name) && key(x.pack) === key(pack); })[0];
      if (ref && !old) return no('its Book ref is not on this supplier\'s list any more. Clear the ref to add it as a new item');
      if (old) {
        if (refs[old.id]) return no('the same item as row ' + refs[old.id]);
        refs[old.id] = n;
        if (key(old.name) !== key(name) || key(old.pack) !== key(pack) || orderUnit && key(old.orderUnit) !== key(orderUnit)) return no('the item name, pack and order unit stay as they are. Change those in the book');
        var item = Object.assign({}, old, { par: par.replace(',', '.'), parUnit: parUnit || (par ? old.parUnit : old.parUnit), aliases: aliases });
        var was = { par: String(old.par == null ? '' : old.par), parUnit: old.parUnit || '', aliases: (old.aliases || []).join('; ') };
        var now = { par: item.par, parUnit: item.parUnit || '', aliases: aliases.join('; ') };
        var names = { par: 'Par', parUnit: 'Par unit', aliases: 'Other names' };
        var diffs = Object.keys(names).filter(function (f) { return was[f] !== now[f]; }).map(function (f) { return { what: names[f], was: was[f], now: now[f] }; });
        if (!diffs.length) { same++; return; }
        rows.push({ kind: 'changed', on: true, row: n, item: item, old: old, diffs: diffs, near: '' });
        return;
      }
      var close = list.filter(function (x) { return near(x.name, name); })[0];
      rows.push({ kind: close ? 'check' : 'new', on: !close, row: n, item: { name: name, pack: pack, par: par.replace(',', '.'), parUnit: parUnit, orderUnit: orderUnit, aliases: aliases }, old: null, diffs: [], near: close ? close.name : '' });
    });
    var over = rows.length > MAX_SAVE ? rows.splice(MAX_SAVE) : [];
    over.forEach(function (x) { bad.push({ row: x.row, text: x.item.name, why: 'only ' + MAX_SAVE + ' items can come in at once. Bring the rest in next' }); });
    return { ok: true, rows: rows, bad: bad, same: same, dropped: dropped };
  }

  /* One file for every supplier or every section (owner, 3 Dec 2026, docs/chef-first.md): split(text, heading, names)
     reads the column called heading (Supplier, Section) and gives one CSV text per name the book has, with the other
     columns as they were, so each part is read by that list's own reader (parsRead, minimumsRead) with its own rules.
     A row with no name there, or a name the book does not have, is not read. Up to 5,000 rows. remap(res, part) puts
     the file's own row numbers back on what the reader found. */
  var SPLIT_ROWS = 5000;
  function csvText(rows) { return rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\r\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n'); }
  function split(text, heading, names) {
    var grid = cells(text, SPLIT_ROWS);
    if (!grid) return { ok: false, why: 'This file could not be read, or it has more than ' + SPLIT_ROWS.toLocaleString('en-AU') + ' rows. Save it from your spreadsheet as CSV and bring it back.' };
    while (grid.length && grid[grid.length - 1].every(function (c) { return !clean(c); })) grid.pop();
    if (!grid.length) return { ok: false, why: 'This file is empty.' };
    var heads = grid[0].map(function (h) { return key(h); }), at = heads.indexOf(key(heading)), itemAt = heads.indexOf('item');
    if (at < 0) return { ok: false, why: 'The first row needs the heading ' + heading + '. Download the file for every ' + heading.toLowerCase() + ' to get the right headings.' };
    var byKey = {}; (names || []).forEach(function (n) { if (n && !byKey[key(n)]) byKey[key(n)] = n; });
    var head = grid[0].filter(function (c, i) { return i !== at; }), parts = {}, order = [], bad = [];
    grid.slice(1).forEach(function (r, i) {
      if (r.every(function (c) { return !clean(c); })) return;
      var n = i + 2, v = clean(r[at]), name = byKey[key(v)], text = itemAt >= 0 ? clean(r[itemAt]) : '';
      if (!v) return bad.push({ row: n, text: text, why: 'no ' + heading.toLowerCase() });
      if (!name) return bad.push({ row: n, text: text, why: '"' + v + '" is not a ' + heading.toLowerCase() + ' in the book' });
      if (!parts[name]) { parts[name] = { name: name, rows: [head], map: [] }; order.push(name); }
      parts[name].rows.push(r.filter(function (c, k) { return k !== at; })); parts[name].map.push(n);
    });
    return { ok: true, parts: order.map(function (nm) { return { name: nm, text: csvText(parts[nm].rows), map: parts[nm].map }; }), bad: bad };
  }
  function remap(res, part) {
    function f(n) { return part.map[n - 2] || n; }
    function why(t) { return String(t || '').replace(/\brow (\d+)/g, function (m, d) { return 'row ' + f(+d); }); }
    (res.rows || []).forEach(function (r) { r.row = f(r.row); });
    (res.bad || []).forEach(function (b) { b.row = f(b.row); b.why = why(b.why); });
    return res;
  }

  var api = { api: 1, split: split, remap: remap, csvText: csvText, parsRows: parsRows, parsRead: parsRead, minimumsRows: minimumsRows, minimumsRead: minimumsRead, peopleRows: peopleRows, peopleRead: peopleRead, nearName: nearName, cells: cells, near: near, cleaningRows: cleaningRows, cleaningRead: cleaningRead, daysText: daysText, HEAD: HEAD, MAX_SAVE: MAX_SAVE };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LK_SHEET = api;
})(typeof window === 'undefined' ? this : window);
