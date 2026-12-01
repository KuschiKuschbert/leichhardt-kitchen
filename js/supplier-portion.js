/* Import portion map (council B, chosen by the head chef 1 Dec 2026; docs/sales-portion-import-options/brief.md).
   The head chef's protein order workbook gives each sales product its order item and quantity per sale. This page
   matches each order item to a supplier catalogue item, checks the units, shows what would change, and saves the sales
   links in one revision-checked write. The first import goes one order item at a time, with every dish that uses it;
   later imports show what changed first. The workbook and the choices live only in this page, in this person's session. */
(function () {
  'use strict';

  // Words too common in dish names to say two dishes share an item
  var COMMON = ['entree', 'main', 'side', 'special', 'kids', 'seniors', 'small', 'large', 'mixed', 'with', 'bowl', 'plate', 'add', 'pasta', 'salad', 'sauce'];

  function create(B) {
    var esc = B.esc, button = B.button, field = B.field, core = B.core, units = B.units;
    var S = null;

    function reset() { S = null; }
    function isOpen() { return !!S; }
    // Unsaved work worth a leave warning: a workbook was read and nothing has been saved from it yet
    function dirty() { return !!(S && S.map && !S.done); }
    function open(file) {
      S = { step: 'choose', fileName: '', map: null, reading: false, problem: '', note: '', chosen: new Map(), counts: new Map(),
        extra: new Map(), replace: new Set(), idx: 0, setup: false, saving: false, done: null, stale: false };
      if (file) read(file); else B.draw();
      B.focus('#rtitle');
    }
    function key(name) { return core.nameKey(name); }
    // a name in an attribute selector, so a quote or backslash in a dish name cannot break focusing
    function sel(v) { v = String(v); return window.CSS && CSS.escape ? CSS.escape(v) : v.replace(/["\\]/g, '\\$&'); }
    function data() { return B.data() || { links: [], report: null, v: 0 }; }
    function words(text) { return core.nameKey(text).split(/[^a-z0-9]+/).filter(function (w) { return w.length > 3 && COMMON.indexOf(w) < 0; }); }

    function read(file) {
      if (!S || S.reading) return;
      S.reading = true; S.problem = ''; S.fileName = file && file.name || ''; B.draw();
      var run = S;
      B.reader().then(function (reader) { return reader.portionMap(file); }).then(function (map) {
        if (S !== run || !B.active()) return;
        S.reading = false; S.map = map;
        var links = data().links, linked = map.rows.some(function (r) {
          var l = links.find(function (x) { return key(x.name) === key(r.name); });
          return l && l.parts.length;
        });
        core.portionSuggestions(map, links, B.catalogue()).forEach(function (pick, k) {
          S.chosen.set(k, { sid: pick.sid, iid: pick.iid, from: pick.from });
          if (pick.perOrder > 0) S.counts.set(k, String(pick.perOrder));
        });
        // The first import walks through every order item; a later one opens on what needs attention, or the check
        S.setup = !linked; S.idx = 0;
        S.step = S.setup ? 'setup' : attention().length ? 'match' : 'check';
        B.draw(); B.focus('#rtitle');
      }, function (e) {
        if (S !== run || !B.active()) return;
        S.reading = false; S.problem = e && e.message ? e.message : 'The workbook could not be read. Choose it again.';
        B.draw(); B.focus('#su-portion-status');
      });
    }

    // The map as imported plus the dishes the chef added during setup
    function effectiveMap() {
      var rows = S.map.rows.slice();
      S.extra.forEach(function (dishes, k) {
        var item = orderItems().find(function (o) { return o.key === k; });
        dishes.forEach(function (d) {
          var qty = Number(String(d.qty).replace(',', '.'));
          if (item && qty > 0) rows.push({ line: 0, name: d.name, item: item.name, qty: qty, partial: false, extra: true });
        });
      });
      return { rows: rows, ignore: S.map.ignore, problems: S.map.problems, units: S.map.units };
    }
    function chosen() {
      var out = new Map();
      S.chosen.forEach(function (pick, k) {
        var count = Number(String(S.counts.get(k) || '').replace(',', '.'));
        out.set(k, { sid: pick.sid, iid: pick.iid, perOrder: count > 0 ? count : undefined });
      });
      return out;
    }
    function plan() { return core.planPortionMap(effectiveMap(), data().report, data().links, B.catalogue(), chosen(), S.replace); }
    function orderItems() {
      var seen = new Map();
      S.map.rows.forEach(function (r) {
        var k = key(r.item);
        if (!seen.has(k)) seen.set(k, { key: k, name: r.item, dishes: [] });
        seen.get(k).dishes.push(r);
      });
      return Array.from(seen.values());
    }
    function attention() {
      var p = plan();
      return p.items.filter(function (o) { var pick = S.chosen.get(o.key); return o.problem || (pick && pick.from === 'name' && !pick.confirmed); });
    }
    function sold(name) {
      var report = data().report, row = report && report.rows.find(function (r) { return key(r.name) === key(name); });
      return row ? row.qty : null;
    }
    function amount(n) { return String(Math.round(n * 1000) / 1000); }
    // "1 piece", "0.5 pieces", "30 pieces"; units are kept plural in the book
    function one(unit) { return /[a-z]s$/.test(unit) && unit.length > 3 ? unit.slice(0, -1) : unit; }
    function unitWords(n, unit) { return amount(n) + ' ' + (Math.round(n * 1000) === 1000 ? one(unit) : unit); }

    function catalogueSelect(o) {
      var pick = S.chosen.get(o.key), value = pick ? pick.sid + ':' + pick.iid : '';
      var options = '<option value="">Choose a catalogue item</option>' + (B.catalogue() || []).map(function (s) {
        var list = (s.items || []).filter(function (i) { return !i.archived; });
        if (!list.length) return '';
        return '<optgroup label="' + esc(s.name) + '">' + list.map(function (i) {
          var v = s.id + ':' + i.id;
          return '<option value="' + esc(v) + '"' + (v === value ? ' selected' : '') + '>' + esc(i.name + ' (' + (i.orderUnit || 'unit not set') + ')') + '</option>';
        }).join('') + '</optgroup>';
      }).join('');
      return '<label class="field"><span class="label">Catalogue item for ' + esc(o.name) + '</span><select class="search" data-sf="portion-item" data-k="' + esc(o.key) + '">' + options + '</select></label>';
    }
    function countField(o, settings) {
      var hint = settings && settings.pack ? 'Your workbook: ' + amount(settings.pack) : 'e.g. 30';
      return '<label class="field"><span class="label">' + esc('How many ' + (o.portionUnit || 'pieces') + ' in one ' + one(o.orderUnit || 'order unit')) + '</span><input class="search" inputmode="decimal" maxlength="12" data-sf="portion-count" data-k="' + esc(o.key) + '" value="' + esc(S.counts.get(o.key) || '') + '" placeholder="' + esc(hint) + '"></label>';
    }
    function itemCheck(o) {
      if (o.problem && !o.needsCount) return '<p class="su-warn">' + esc(o.problem) + '</p>';
      if (o.problem) return '';
      var pick = S.chosen.get(o.key);
      var fit = o.orderUnit === o.portionUnit ? 'Both in ' + o.orderUnit + '.' : 'One ' + one(o.orderUnit) + ' is ' + unitWords(o.perOrder, o.portionUnit) + '.';
      return '<p class="hint">' + (pick && pick.from === 'name' && !pick.confirmed ? 'Matched by name. Check it is the right item. ' : '') + esc(fit) + '</p>';
    }
    function settingsFor(o) { return (S.map.units || []).find(function (u) { return key(u.name) === o.key; }) || null; }
    function status() {
      if (S.problem) return '<p class="su-error" id="su-portion-status" tabindex="-1" role="alert">' + esc(S.problem) + (S.stale ? ' ' + button('portion-reload', 'Load the latest') : '') + '</p>';
      if (S.note) return '<p class="su-status" id="su-portion-status" tabindex="-1" role="status">' + esc(S.note) + '</p>';
      return '';
    }
    function dock(left, right) { return '<div class="su-order-actions sv-dock su-portion-dock">' + left + right + '</div>'; }
    function head(step) {
      return '<h2 id="rtitle" tabindex="-1">Import portion map</h2><p class="hint">' + esc(step) + (S.fileName ? ' · ' + esc(S.fileName) : '') + '</p>' + status();
    }

    function chooseHTML() {
      return head('Choose') + '<p>Choose your protein order workbook. The book reads only its Portion Map and Order Settings, in this browser, and keeps nothing else from the file.</p>' +
        '<p class="hint">Nothing is saved until you tap Save. Your order draft is not changed. Set each supplier item’s order unit and par unit in Manage catalogue first.</p>' +
        (S.reading ? B.loading('Reading the workbook...') : '<div class="btn-row">' + button('portion-choose', 'Choose the workbook', B.edit() ? '' : ' disabled', true) + '</div>') +
        '<input class="visually-hidden" type="file" tabindex="-1" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-sf="portion-file" aria-label="Protein order workbook">';
    }

    // The first import: one order item at a time, every dish that uses it, and dishes that might
    function setupHTML() {
      var list = orderItems(), o = list[Math.min(S.idx, list.length - 1)], p = plan(), checked = p.items.find(function (x) { return x.key === o.key; }) || {};
      var mapped = new Set(S.map.rows.map(function (r) { return key(r.name); }).concat(S.map.ignore.map(function (r) { return key(r.name); })));
      var linked = new Set(data().links.filter(function (l) { return l.parts.length; }).map(function (l) { return key(l.name); }));
      var mine = words(o.name + ' ' + o.dishes.map(function (d) { return d.name; }).join(' '));
      var added = S.extra.get(o.key) || [];
      var others = ((data().report && data().report.rows) || []).filter(function (r) {
        var k = key(r.name);
        return !mapped.has(k) && !linked.has(k) && words(r.name).some(function (w) { return mine.indexOf(w) >= 0; });
      }).sort(function (a, b) { return b.qty - a.qty; }).slice(0, 8);
      var unit = checked.portionUnit || (settingsFor(o) && settingsFor(o).unit) || '';
      var html = head('Set up · item ' + (S.idx + 1) + ' of ' + list.length) +
        '<section class="su-sales-form su-portion-item" aria-labelledby="su-portion-item"><h3 id="su-portion-item">' + esc(o.name) + '</h3><p class="hint">' + esc(unit ? unit + ' in your map' : 'No unit in Order Settings') + '</p>' +
        catalogueSelect(o) + (checked.needsCount ? countField(checked, settingsFor(o)) : '') + itemCheck(checked) +
        '<h4>Dishes in your map (' + o.dishes.length + ')</h4><ul class="su-portion-dishes">' + o.dishes.map(function (d) {
          var n = sold(d.name);
          return '<li><b>' + esc(d.name) + '</b> · ' + esc(unitWords(d.qty, unit || 'units')) + ' per sale' + (n === null ? '' : ' · ' + esc(n) + ' sold') + (d.partial ? ' · partial recipe, left for review' : '') + '</li>';
        }).join('') + '</ul>';
      if (others.length) {
        html += '<h4>Other dishes that might use it</h4><p class="hint">From this week’s sales. Tick a dish only if it uses ' + esc(o.name) + ', and enter its amount per sale.</p>' + others.map(function (r) {
          var on = added.find(function (d) { return key(d.name) === key(r.name); });
          return '<div class="su-portion-other"><label class="su-sales-check"><input type="checkbox" data-sf="portion-extra" data-k="' + esc(o.key) + '" data-n="' + esc(r.name) + '"' + (on ? ' checked' : '') + '> ' + esc(r.name) + ' · ' + esc(r.qty) + ' sold</label>' +
            (on ? '<label class="field"><span class="label">' + esc((unit || 'Amount') + ' per sale for ' + r.name) + '</span><input class="search" inputmode="decimal" maxlength="12" data-sf="portion-extra-qty" data-k="' + esc(o.key) + '" data-n="' + esc(r.name) + '" value="' + esc(on.qty) + '"></label>' : '') + '</div>';
        }).join('');
      }
      html += '</section>';
      var last = S.idx >= list.length - 1;
      return html + '<div class="btn-row">' + B.small('portion-skip', 'Skip to the check') + '</div>' +
        dock(button('portion-prev', S.idx ? 'Previous item' : 'Back'), button(last ? 'portion-check' : 'portion-next', last ? 'Check all' : 'Next item', '', true));
    }

    // A later import: what needs attention first, the rest folded
    function matchHTML() {
      var p = plan(), need = attention(), needKeys = new Set(need.map(function (o) { return o.key; }));
      var fine = p.items.filter(function (o) { return !needKeys.has(o.key); });
      return head('Match') + '<p>' + (need.length ? '<span class="su-attn">' + need.length + ' need attention</span> · ' : '') + fine.length + ' of ' + p.items.length + ' matched</p>' +
        need.map(function (o) {
          return '<section class="su-sales-form su-portion-item"><h3>' + esc(o.name) + '</h3><p class="hint">' + esc((o.portionUnit || 'no unit') + ' in your map · ' + o.products + ' dish' + (o.products === 1 ? '' : 'es')) + '</p>' +
            catalogueSelect(o) + (o.needsCount ? countField(o, settingsFor(o)) : '') + itemCheck(o) +
            (S.chosen.get(o.key) && S.chosen.get(o.key).from === 'name' && !S.chosen.get(o.key).confirmed && !o.problem ? B.small('portion-confirm', 'It is the right item', ' data-k="' + esc(o.key) + '"') : '') + '</section>';
        }).join('') +
        (fine.length ? '<details class="su-portion-fold"><summary>' + fine.length + ' matched · Show</summary><ul class="su-portion-dishes">' + fine.map(function (o) {
          return '<li><b>' + esc(o.name) + '</b> · ' + esc(o.pick ? o.pick.name : '') + ' ' + B.small('portion-change', 'Change', ' data-k="' + esc(o.key) + '" aria-label="Change the catalogue item for ' + esc(o.name) + '"') + '</li>';
        }).join('') + '</ul></details>' : '') +
        '<div class="btn-row">' + B.small('portion-walk', 'Go through them one by one') + '</div>' +
        dock(button('portion-back', 'Back'), button('portion-check', 'Next: check', '', true));
    }

    function partText(part, item) { return unitWords(part.amount, part.unit) + ' of ' + item; }
    function bookText(link) {
      if (!link.parts.length) return 'Ignore';
      return link.parts.map(function (part) {
        var hit = B.item(part.sid, part.iid);
        return partText(part, hit ? hit.name : 'a removed item');
      }).join(' + ');
    }
    function checkHTML() {
      var p = plan(), changes = p.differ.filter(function (d) { return d.replace; }).length;
      var adding = p.link.length + p.ignore.length + changes;
      var counts = [p.link.length + ' to link', p.ignore.length + ' to ignore', p.review.length + ' left for review'].concat(p.differ.length ? [p.differ.length + ' different from the book'] : []).concat(p.same.length ? [p.same.length + ' already the same'] : []);
      var html = head('Check · Your order draft is not changed.') + '<p class="su-portion-counts">' + counts.map(esc).join(' · ') + '</p>';
      if (S.done) {
        html += '<div class="btn-row">' + button('portion-close', 'Back to supplier order', '', true) + '</div>';
      }
      if (p.differ.length) html += '<h3>Different from the book (' + p.differ.length + ')</h3>' + p.differ.map(function (d) {
        var next = d.line.parts.length ? d.line.parts.map(function (x) { return unitWords(x.amount, x.unit) + ' of ' + x.item; }).join(' + ') : 'Ignore';
        var k = key(d.name);
        return '<div class="su-sales-link-row su-portion-differ"><div><b>' + esc(d.name) + '</b><p>The book has ' + esc(bookText(d.current)) + '. Your map has ' + esc(next) + '.</p>' +
          (d.catalogueChanged ? '<p class="su-warn">The supplier item’s units or pack changed since this was linked. Check the amount, then use the map.</p>' : '') + '</div><div class="btn-row">' +
          button('portion-keep', 'Keep the book', ' data-n="' + esc(k) + '" aria-pressed="' + !d.replace + '"') + button('portion-use', 'Use the map', ' data-n="' + esc(k) + '" aria-pressed="' + d.replace + '"') + '</div></div>';
      }).join('');
      if (p.review.length) html += '<h3>Left for review (' + p.review.length + ')</h3><p class="hint">These stay in Needs review in Sales links.</p>' + p.review.map(function (r) {
        return '<div class="su-sales-link-row"><div><b>' + esc(r.name) + '</b><p class="hint">' + esc(r.reason) + '</p></div></div>';
      }).join('');
      if (p.link.length) {
        var byItem = new Map();
        p.link.forEach(function (l) {
          l.parts.forEach(function (x) {
            if (!byItem.has(x.item)) byItem.set(x.item, { item: x.item, unit: x.unit, orderUnit: x.orderUnit, total: 0, orders: 0, known: true, lines: [] });
            var g = byItem.get(x.item);
            g.lines.push(l.name + (l.sold === null ? ', not sold last week' : ' ' + l.sold + ' × ' + amount(x.amount)));
            if (x.total === null) g.known = false; else { g.total += x.total; g.orders += x.orders; }
          });
        });
        html += '<h3>Link ' + p.link.length + ' dish' + (p.link.length === 1 ? '' : 'es') + '</h3>' + Array.from(byItem.values()).map(function (g) {
          var sum = g.total ? unitWords(g.total, g.unit) + (g.orderUnit !== g.unit ? ' = ' + unitWords(Math.round(g.orders * 10) / 10, g.orderUnit) : '') + ' last week' : 'no sales last week';
          return '<div class="su-sales-link-row"><div><b>' + esc(g.item) + '</b>: ' + esc(sum) + '<p class="hint">' + esc(g.lines.join(' · ')) + '</p></div></div>';
        }).join('');
      }
      if (p.ignore.length) html += '<details class="su-portion-fold"><summary>Ignore ' + p.ignore.length + ' dish' + (p.ignore.length === 1 ? '' : 'es') + ' · Show</summary><p>' + esc(p.ignore.join(', ')) + '</p></details>';
      if (p.notInMap) html += '<p class="hint">' + (p.notInMap === 1 ? '1 link not in your map stays as it is.' : p.notInMap + ' links not in your map stay as they are.') + '</p>';
      if ((S.map.problems || []).length) html += '<p class="hint">Rows the book could not read: ' + esc(S.map.problems.map(function (x) { return x.reason; }).join(' ')) + '</p>';
      var label = S.saving ? B.ink('Saving...') : 'Save ' + p.link.length + ' link' + (p.link.length === 1 ? '' : 's') + ', ' + p.ignore.length + ' ignore' + (p.ignore.length === 1 ? '' : 's') + (changes ? ', ' + changes + ' change' + (changes === 1 ? '' : 's') : '');
      return html + dock(button('portion-back', 'Back', S.saving ? ' disabled' : ''), S.done ? '' : button('portion-save', label, S.saving || !adding || S.stale ? ' disabled' + (S.saving ? ' aria-busy="true"' : '') : '', true));
    }

    function html() {
      if (!S) return '';
      if (!B.edit()) return '<h2 id="rtitle" tabindex="-1">Import portion map</h2><p class="empty">The head chef or the verified admin imports the portion map.</p>';
      if (!B.ready()) return head('Choose') + B.loading('Reading the sales links...');
      if (S.step === 'choose' || !S.map) return chooseHTML();
      if (S.step === 'setup') return setupHTML();
      if (S.step === 'match') return matchHTML();
      return checkHTML();
    }

    function go(step, focus) { S.step = step; S.problem = ''; B.draw(); B.focus(focus || '#rtitle'); }
    function save() {
      if (!S || S.saving || S.done || !B.edit() || !B.ready()) return;
      var p = plan(), changes = p.differ.filter(function (d) { return d.replace; }).length;
      if (!(p.link.length + p.ignore.length + changes)) return;
      var counts = { linked: p.link.length, ignored: p.ignore.length, review: p.review.length, changed: changes };
      S.saving = true; S.problem = ''; S.note = ''; B.draw();
      var run = S;
      B.save(data().v || 0, p.links).then(function () {
        if (S !== run) return;
        S.saving = false;
        S.done = counts;
        S.note = 'Saved ' + B.clock() + '. ' + counts.linked + ' linked, ' + counts.ignored + ' ignored' + (counts.changed ? ', ' + counts.changed + ' changed' : '') + ', ' + counts.review + ' left in Needs review.';
        B.draw(); B.focus('#su-portion-status');
      }, function (e) {
        if (S !== run) return;
        S.saving = false; S.stale = !!(e && e.code === 'stale');
        S.problem = S.stale ? 'The sales links changed on another device. Load the latest, then check again. Your choices are kept.' :
          e && e.message && e.code === 'invalid' ? e.message : 'Could not confirm the save. Check the connection and try again. Your choices are kept.';
        B.draw(); B.focus('#su-portion-status');
      });
    }

    function click(cmd, el) {
      if (!S) return false;
      var k = el.getAttribute('data-k') || '', n = el.getAttribute('data-n') || '', list = S.map ? orderItems() : [];
      if (cmd === 'portion-choose') { var input = B.root().querySelector('[data-sf="portion-file"]'); if (input) input.click(); return true; }
      if (S.saving) return true;
      if (cmd === 'portion-next') { if (S.idx < list.length - 1) S.idx++; go('setup'); return true; }
      if (cmd === 'portion-prev') { if (S.idx > 0) { S.idx--; go('setup'); } else { S.map = null; S.chosen.clear(); S.counts.clear(); S.extra.clear(); go('choose'); } return true; }
      if (cmd === 'portion-skip' || cmd === 'portion-check') { go('check'); return true; }
      if (cmd === 'portion-walk') { S.setup = true; S.idx = 0; go('setup'); return true; }
      if (cmd === 'portion-change') { S.setup = true; S.idx = Math.max(0, list.findIndex(function (o) { return o.key === k; })); go('setup', '[data-sf="portion-item"]'); return true; }
      if (cmd === 'portion-confirm') { var pick = S.chosen.get(k); if (pick) pick.confirmed = true; B.draw(); B.focus('#rtitle'); return true; }
      if (cmd === 'portion-back') { back(); return true; }
      if (cmd === 'portion-keep' || cmd === 'portion-use') {
        if (cmd === 'portion-use') S.replace.add(n); else S.replace.delete(n);
        B.draw(); B.focus('[data-su="' + cmd + '"][data-n="' + sel(n) + '"]'); return true;
      }
      if (cmd === 'portion-save') { save(); return true; }
      if (cmd === 'portion-reload') { S.problem = ''; S.stale = false; B.reload(); return true; }
      return false;
    }
    function change(name, el, committed) {
      if (!S) return false;
      var k = el.getAttribute('data-k') || '';
      if (name === 'portion-file') { var file = el.files && el.files[0]; if (file) read(file); return true; }
      if (name === 'portion-item') {
        var v = el.value.split(':');
        if (el.value && v.length === 2) S.chosen.set(k, { sid: v[0], iid: v[1], from: 'chef', confirmed: true }); else S.chosen.delete(k);
        S.counts.delete(k); B.draw(); B.focus('[data-sf="portion-item"][data-k="' + sel(k) + '"]'); return true;
      }
      if (name === 'portion-count') { S.counts.set(k, el.value); if (committed) { B.draw(); B.focus('[data-sf="portion-count"][data-k="' + sel(k) + '"]'); } return true; }
      if (name === 'portion-extra' || name === 'portion-extra-qty') {
        var dish = el.getAttribute('data-n') || '', list = (S.extra.get(k) || []).filter(function (d) { return key(d.name) !== key(dish); });
        var had = (S.extra.get(k) || []).find(function (d) { return key(d.name) === key(dish); });
        if (name === 'portion-extra' && el.checked) list.push({ name: dish, qty: had ? had.qty : '' });
        if (name === 'portion-extra-qty') list.push({ name: dish, qty: el.value });
        S.extra.set(k, list);
        if (name === 'portion-extra' || committed) { B.draw(); B.focus('[data-sf="' + (name === 'portion-extra' && el.checked ? 'portion-extra-qty' : name) + '"][data-n="' + sel(dish) + '"]'); }
        return true;
      }
      return false;
    }
    // Back walks the steps; false means leave the page
    function back() {
      if (!S || S.saving) return true;
      if (S.done || S.step === 'choose' || !S.map) return false;
      if (S.step === 'check') { go(S.setup ? 'setup' : 'match'); return true; }
      if (S.step === 'setup' && S.idx > 0) { S.idx--; go('setup'); return true; }
      S.map = null; S.chosen.clear(); S.counts.clear(); S.extra.clear(); S.replace.clear(); go('choose');
      return true;
    }
    function backLabel() { return S && S.map && !S.done && S.step !== 'choose' ? 'Back' : 'Back to supplier order'; }

    return { api: 1, open: open, reset: reset, isOpen: isOpen, dirty: dirty, html: html, click: click, change: change, back: back, backLabel: backLabel };
  }

  /* After the weekly report is saved from a workbook: does its Portion Map differ from the links in the book?
     Counts only, nothing is saved. Null when the file has no Portion Map. */
  async function detect(reader, core, file, data, catalogue) {
    var map;
    try { map = await reader.portionMap(file); } catch (e) { return null; }
    var picks = new Map();
    core.portionSuggestions(map, data.links, catalogue).forEach(function (pick, k) { picks.set(k, pick); });
    var plan = core.planPortionMap(map, data.report, data.links, catalogue, picks, new Set());
    return { link: plan.link.length, ignore: plan.ignore.length, differ: plan.differ.length };
  }

  window.LK_SUP_PORTION = { api: 1, create: create, detect: detect };
})();
