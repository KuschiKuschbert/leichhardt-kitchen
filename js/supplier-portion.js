/* Link from the recipe cards (step 4, head chef 14 Dec 2026; docs/sales-links-recipe-options/brief.md) and the
   protein order workbook (Import portion map, council B, head chef 1 Dec 2026; docs/sales-portion-import-options/brief.md).
   From the recipe cards: step 1 asks once for each dish, or each group of till names that differ only in brackets, which
   recipe card it is (one Yes each, version 1); step 2 asks once for each supplier item: its trim, a serve size's
   amount, a pack count. From the workbook: each sales product's order item and quantity per sale, one order item at a
   time the first time, what changed first after that. Either way the links are saved in one revision-checked write,
   and the choices live only in this page, in this person's session. No reads: the cards, the catalogue, the links and
   the order history already loaded for the open supplier are on the phone. */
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
    function dirty() { return !!(S && !S.done && (S.map || touched())); }
    function touched() { var c = S && S.c; return !!c && !!(c.yes.size || c.confirmed.size || c.items.size || c.trim.size || c.typed.size || c.counts.size || c.hold.size || c.again !== null || c.skip.size); }
    // source: 'cards' (Link from the recipe cards, the button in Sales links) or 'workbook' (a file, or its upload address)
    function open(file, source) {
      S = { step: 'choose', source: file ? 'workbook' : source === 'workbook' ? 'workbook' : 'cards', fileName: '', map: null, reading: false, problem: '', note: '',
        chosen: new Map(), counts: new Map(), extra: new Map(), replace: new Set(), idx: 0, setup: false, saving: false, done: null, stale: false,
        c: { yes: new Map(), pick: '', confirmed: new Set(), items: new Map(), find: '', trim: new Map(), adding: new Set(), typed: new Map(), counts: new Map(), hold: new Set(), again: null, skip: new Set() }, undo: null };
      if (S.source === 'cards') S.step = 'cards';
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
    function title() { return S && S.source === 'workbook' ? 'Link from the workbook' : 'Link from the recipe cards'; }
    function head(step) {
      return '<h2 id="rtitle" tabindex="-1">' + title() + '</h2><p class="hint">' + esc(step) + (S.fileName && S.source === 'workbook' ? ' · ' + esc(S.fileName) : '') + '</p>' + status();
    }
    // Where the links come from: the recipe cards first, the protein order workbook as it was
    function sources() {
      var chip = function (v, words) { return '<button type="button" class="chip" data-su="portion-source" data-v="' + v + '" aria-pressed="' + (S.source === v) + '">' + words + '</button>'; };
      return '<div class="chips" role="group" aria-label="Where the links come from">' + chip('cards', 'From the recipe cards') + chip('workbook', 'From the protein order workbook') + '</div>';
    }

    function chooseHTML() {
      return head('Choose') + sources() + '<p>Choose your protein order workbook. The book reads only its Portion Map and Order Settings, in this browser, and keeps nothing else from the file.</p>' +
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
      if (!link.parts.length) return 'Leave out';
      return link.parts.map(function (part) {
        var hit = B.item(part.sid, part.iid);
        return partText(part, hit ? hit.name : 'a removed item');
      }).join(' + ');
    }
    function checkHTML() {
      var p = plan(), changes = p.differ.filter(function (d) { return d.replace; }).length;
      var adding = p.link.length + p.ignore.length + changes;
      var counts = [p.link.length + ' to link', p.ignore.length + ' to leave out', p.review.length + ' stay in To link'].concat(p.differ.length ? [p.differ.length + ' different from the book'] : []).concat(p.same.length ? [p.same.length + ' already the same'] : []);
      var html = head('Check · Your order draft is not changed.') + '<p class="su-portion-counts">' + counts.map(esc).join(' · ') + '</p>';
      if (S.done) {
        html += '<div class="btn-row">' + button('portion-close', 'Back to supplier order', '', true) + '</div>';
      }
      if (p.differ.length) html += '<h3>Different from the book (' + p.differ.length + ')</h3>' + p.differ.map(function (d) {
        var next = d.line.parts.length ? d.line.parts.map(function (x) { return unitWords(x.amount, x.unit) + ' of ' + x.item; }).join(' + ') : 'Leave out';
        var k = key(d.name);
        return '<div class="su-sales-link-row su-portion-differ"><div><b>' + esc(d.name) + '</b><p>The book has ' + esc(bookText(d.current)) + '. Your map has ' + esc(next) + '.</p>' +
          (d.catalogueChanged ? '<p class="su-warn">The supplier item’s units or pack changed since this was linked. Check the amount, then use the map.</p>' : '') + '</div><div class="btn-row">' +
          button('portion-keep', 'Keep the book', ' data-n="' + esc(k) + '" aria-pressed="' + !d.replace + '"') + button('portion-use', 'Use the map', ' data-n="' + esc(k) + '" aria-pressed="' + d.replace + '"') + '</div></div>';
      }).join('');
      if (p.review.length) html += '<h3>Stay in To link (' + p.review.length + ')</h3><p class="hint">Link these one by one in Sales links.</p>' + p.review.map(function (r) {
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
      if (p.ignore.length) html += '<details class="su-portion-fold"><summary>Leave out ' + p.ignore.length + ' dish' + (p.ignore.length === 1 ? '' : 'es') + ' · Show</summary><p>' + esc(p.ignore.join(', ')) + '</p></details>';
      if (p.notInMap) html += '<p class="hint">' + (p.notInMap === 1 ? '1 link not in your map stays as it is.' : p.notInMap + ' links not in your map stay as they are.') + '</p>';
      if ((S.map.problems || []).length) html += '<p class="hint">Rows the book could not read: ' + esc(S.map.problems.map(function (x) { return x.reason; }).join(' ')) + '</p>';
      var label = S.saving ? B.ink('Saving...') : 'Save ' + p.link.length + ' link' + (p.link.length === 1 ? '' : 's') + ', ' + p.ignore.length + ' left out' + (changes ? ', ' + changes + ' change' + (changes === 1 ? '' : 's') : '');
      return html + dock(button('portion-back', 'Back', S.saving ? ' disabled' : ''), S.done ? '' : button('portion-save', label, S.saving || !adding || S.stale ? ' disabled' + (S.saving ? ' aria-busy="true"' : '') : '', true));
    }

    /* ---- Link from the recipe cards (step 4, head chef 14 Dec 2026: version 1, one Yes for each dish or group) ---- */
    function recipes() { return B.recipes(); }
    function week() { return core.cardWeek(data().report, data().links, recipes()); }
    // every dish the page is about: those it asks or matched by name, and those that stay in To link
    function onPage(w) { return w.byName.length + w.left.length + w.ask.reduce(function (n, g) { return n + g.names.length; }, 0); }
    function answer(k, fallback) { return S.c.yes.has(k) ? S.c.yes.get(k) : fallback; }
    function cardName(id) { var r = recipes().find(function (x) { return x && x.id === id; }); return r ? r.name : ''; }
    function answered(w) {
      var out = [];
      w.byName.forEach(function (d) { var v = answer('n|' + key(d.name), d.recipe.id); if (v && v !== '-') out.push({ name: d.name, qty: d.qty, recipeId: v }); });
      w.ask.forEach(function (g) { var v = answer('g|' + g.key, ''); if (v && v !== '-') g.names.forEach(function (d) { out.push({ name: d.name, qty: d.qty, recipeId: v }); }); });
      if (S.c.again) w.again.forEach(function (d) { out.push({ name: d.name, qty: d.qty, recipeId: d.recipe.id }); });
      return out;
    }
    // The linked dishes filled again from their own card (Update old links, head chef 15 Dec 2026), and those of them
    // the chef keeps as they are (Keep as it is): their old parts stay in the plan, so the chef can change their mind
    function againKeys(w) { return new Set(S.c.again ? w.again.map(function (d) { return key(d.name); }) : []); }
    function cardsPlan() {
      var c = S.c, w = week(), again = againKeys(w), replace = new Set(Array.from(again).filter(function (k) { return !c.skip.has(k); }));
      var cp = core.cardPlan(answered(w), recipes(), data().links, B.catalogue(),
        { items: c.items, confirmed: c.confirmed, trim: c.trim, typed: c.typed, counts: c.counts, hold: c.hold, short: B.short(), again: again });
      return { cp: cp, plan: core.planPortionMap(cp.map, data().report, data().links, B.catalogue(), cp.chosen, replace, again), again: again, w: w };
    }
    // What filling again does to each old link: brought up to date with the same amounts, changed (said, with Keep as it
    // is), or kept as it is (a question still open, or nothing the card can give it)
    function againSorted(r) {
      var out = { same: [], changed: [], kept: [] }, differ = new Map(r.plan.differ.map(function (d) { return [key(d.name), d]; }));
      r.w.again.forEach(function (d) {
        var k = key(d.name), diff = differ.get(k);
        if (!r.again.has(k)) return;
        if (!diff) { out.kept.push(d); return; }
        var now = diff.line.parts.map(function (x) { return unitWords(x.amount, x.unit) + ' of ' + x.item; }).join(' + '), was = bookText(diff.current);
        if (now === was) out.same.push({ name: d.name, qty: d.qty, on: diff.replace });
        else out.changed.push({ name: d.name, qty: d.qty, now: now, was: was, on: diff.replace });
      });
      return out;
    }
    function againCount(r) { var a = againSorted(r); return a.same.concat(a.changed).filter(function (d) { return d.on; }).length; }
    function cardSelect(k, name) {
      var dishes = recipes().filter(function (r) { return r && r.id && r.name && r.kind !== 'batch' && r.kind !== 'component'; })
        .slice().sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
      return '<label class="field"><span class="label">Which recipe card is ' + esc(name) + '?</span><select class="search" data-sf="portion-card" data-k="' + esc(k) + '">' +
        '<option value="">Choose a recipe card</option><option value="-">None of them: keep it in To link</option>' +
        dishes.map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>'; }).join('') + '</select></label>';
    }
    function groupTitle(g) {
      return g.names.length > 1 ? g.names[0].name.replace(/\([^)]*\)/g, ' ').replace(/[\s\-:,]+$/, '').replace(/\s+/g, ' ').trim() + ', ' + g.names.length + ' till names' : g.name;
    }
    function groupSold(g) { return g.names.length > 1 ? g.qty + ' sold: ' + g.names.map(function (d) { return d.name + ' ' + d.qty; }).join(', ') : g.qty + ' sold'; }
    // "1 stays", "2 stay": a count of one in the singular, as the rest of the book says it
    function stayWords(n) { return n + (n === 1 ? ' stays' : ' stay') + ' in To link'; }
    function matchWords(n) { return n + (n === 1 ? ' matches' : ' match') + ' a card by name'; }
    function yesWords(v, serve) { return v === '-' ? 'Not a card: it stays in To link.' : 'Yes: the ' + cardName(v) + ' card.' + (serve ? ' ' + serve + ': you type the serve in step 2.' : ''); }
    function cardsWhichHTML() {
      var w = week(), asked = w.ask.length, left = w.ask.filter(function (g) { return !S.c.yes.has('g|' + g.key); }).length;
      var dishes = w.ask.reduce(function (n, g) { return n + g.names.length; }, 0), chosen = answered(w).length;
      var counts = (asked ? (left ? '<span class="su-attn">' + left + ' of ' + asked + ' to check</span>' : asked === 1 ? '1 checked' : 'All ' + asked + ' checked') : 'Nothing to check') +
        ' · ' + matchWords(w.byName.length) + ' · ' + stayWords(w.left.length) + ' · ' + w.linked + ' linked already';
      var html = head('Step 1 of 2: which card? · Sales ' + B.period()) + sources() + '<p class="su-portion-counts">' + counts + '</p>';
      if (!asked && !w.byName.length) html += '<p class="empty">No dish still to link looks like a recipe card.' + (w.again.length ? '' : ' Link dishes one by one in Sales links.') + '</p>';
      else html += '<p class="hint">' + (dishes > asked ? dishes + ' dishes look like a card, in ' + asked + (asked === 1 ? ' question' : ' questions') + ': till names that differ only in brackets are asked once. ' : '') +
        'Is each one its recipe card? Most sold first. A dish you skip stays in To link. Nothing is linked until you save in step 2.</p>';
      html += w.ask.map(function (g) {
        var k = 'g|' + g.key, v = answer(k, ''), serve = core.tillPortion(g.name), picking = S.c.pick === k;
        if (v) return '<div class="su-sales-link-row"><div><b>' + esc(groupTitle(g)) + '</b><p>' + esc(yesWords(v, serve)) + '</p><p class="hint">' + esc(groupSold(g)) + '</p>' +
          (picking ? cardSelect(k, groupTitle(g)) : '') + '</div>' + B.small('portion-card-other', 'Choose another', ' data-k="' + esc(k) + '" aria-expanded="' + picking + '" aria-label="Choose another card for ' + esc(groupTitle(g)) + '"') + '</div>';
        return '<section class="su-sales-form su-portion-item su-card-ask" aria-label="' + esc(groupTitle(g)) + '"><h3>' + esc(groupTitle(g)) + '</h3><p class="hint">' + esc(groupSold(g)) + '</p>' +
          '<p class="su-q">Is it the ' + esc(g.recipe.name) + ' card?</p>' +
          (g.names.length > 1 ? '<p class="hint">Only the words in brackets differ: one Yes for all ' + g.names.length + '.</p>' : '') +
          (serve ? '<p class="hint">' + esc(serve) + ': you type what one ' + esc(serve.toLowerCase()) + ' serve uses in step 2.</p>' : '') +
          '<div class="btn-row">' + button('portion-card-yes', g.names.length > 1 ? 'Yes, all ' + g.names.length : 'Yes', ' data-k="' + esc(k) + '" data-id="' + esc(g.recipe.id) + '"', true) +
          button('portion-card-other', 'Choose another', ' data-k="' + esc(k) + '" aria-expanded="' + picking + '"') + '</div>' + (picking ? cardSelect(k, groupTitle(g)) : '') + '</section>';
      }).join('');
      if (w.byName.length) {
        var openFold = S.c.pick.indexOf('n|') === 0;
        html += '<details class="su-portion-fold"' + (openFold ? ' open' : '') + '><summary>' + matchWords(w.byName.length) + ' · Show</summary><ul class="su-portion-dishes">' + w.byName.map(function (d) {
          var k = 'n|' + key(d.name), v = answer(k, d.recipe.id), picking = S.c.pick === k;
          return '<li><b>' + esc(d.name) + '</b> · ' + esc(v === '-' ? 'stays in To link' : 'the ' + cardName(v) + ' card') + ' · ' + esc(d.qty) + ' sold ' +
            B.small('portion-card-other', 'Choose another', ' data-k="' + esc(k) + '" aria-expanded="' + picking + '" aria-label="Choose another card for ' + esc(d.name) + '"') + (picking ? cardSelect(k, d.name) : '') + '</li>';
        }).join('') + '</ul></details>';
      }
      if (w.left.length) html += '<details class="su-portion-fold"><summary>' + stayWords(w.left.length) + ': no card, or more than one · Show</summary><ul class="su-portion-dishes">' + w.left.map(function (d) {
        return '<li><b>' + esc(d.name) + '</b> · ' + esc(d.reason === 'several' ? 'more than one card' : 'no card like it') + ' · ' + esc(d.qty) + ' sold</li>';
      }).join('') + '</ul></details>';
      html += againHTML(w);
      var still = w.linked - w.again.length;
      if (still) html += '<p class="hint">' + still + ' linked or left out already: not changed here.</p>';
      return html + dock(button('portion-back', 'Back'), button('portion-cards-next', 'Next: supplier items', chosen ? '' : ' disabled', true));
    }
    // Linked before the book kept the card line: one question for all of them, most sold first
    function dishWords(n) { return n + ' dish' + (n === 1 ? '' : 'es'); }
    function againHTML(w) {
      var n = w.again.length;
      if (!n) return '';
      var names = w.again.slice(0, 2).map(function (d) { return d.name; }).join(', ') + (n > 2 ? ' and ' + (n - 2) + ' more' : '');
      var title = 'Linked before: ' + dishWords(n) + (n === 1 ? ' with its own card' : ' with their own cards');
      if (S.c.again !== null) return '<div class="su-sales-link-row"><div><b>' + esc(title) + '</b><p>' + esc(S.c.again ? 'Yes: filled again from their cards in step 2.' : 'Not now: they stay as they are.') + '</p><p class="hint">' + esc(names) + '</p></div>' +
        B.small('portion-again', S.c.again ? 'Not now' : 'Fill them again', ' data-v="' + (S.c.again ? '0' : '1') + '" aria-label="' + esc((S.c.again ? 'Not now: keep the ' : 'Fill again the ') + dishWords(n) + ' linked before as they are') + '"') + '</div>';
      return '<section class="su-sales-form su-portion-item su-card-ask su-card-again" aria-label="' + esc(title) + '"><h3>' + esc(title) + '</h3><p class="hint">' + esc(names) + '</p>' +
        '<p class="su-q">Fill ' + (n === 1 ? 'it' : 'them') + ' again from ' + (n === 1 ? 'its card' : 'their cards') + '?</p>' +
        '<p class="hint">Then a raised card offers Update. A dish keeps its amount where it still counts the card. You see any amount that changes before you save.</p>' +
        '<div class="btn-row">' + button('portion-again', n > 1 ? 'Yes, all ' + n : 'Yes', ' data-v="1"', true) + button('portion-again', 'Not now', ' data-v="0"') + '</div></section>';
    }
    // a line asked for one size of card says the size: Rump (grain-fed), 250 g
    function lineName(l) { return l.name + (l.note ? ' (' + l.note + ')' : '') + (l.size ? ', ' + l.size : ''); }
    function itemSelect(k, name) {
      var pick = S.c.items.get(k), value = pick === null ? '-' : pick ? pick.sid + ':' + pick.iid : '';
      var options = '<option value="">Choose a supplier item</option><option value="-"' + (value === '-' ? ' selected' : '') + '>Not from a supplier: not counted</option>' + (B.catalogue() || []).map(function (s) {
        var list = (s.items || []).filter(function (i) { return !i.archived; });
        if (!list.length) return '';
        return '<optgroup label="' + esc(s.name) + '">' + list.map(function (i) {
          var v = s.id + ':' + i.id;
          return '<option value="' + esc(v) + '"' + (v === value ? ' selected' : '') + '>' + esc(i.name + (i.pack ? ' · ' + i.pack : '')) + '</option>';
        }).join('') + '</optgroup>';
      }).join('');
      return '<label class="field"><span class="label">Supplier item for ' + esc(name) + '</span><select class="search" data-sf="portion-line-item" data-k="' + esc(k) + '">' + options + '</select></label>';
    }
    function trimChips(it) {
      var k = it.key, adding = S.c.adding.has(k), said = (B.trims().get(k) || []);
      var chip = function (cmd, on, words, more) { return '<button type="button" class="chip" data-su="' + cmd + '" data-k="' + esc(k) + '"' + (more || '') + ' aria-pressed="' + on + '">' + words + '</button>'; };
      var same = function (m) { return !adding && it.trim === m.pct; };
      var first = it.entries.find(function (e) { return e.need === 'trim'; });
      var sum = first && it.trim !== null ? amountWords(first.line.amount, first.unit) + ' on the ' + first.dish + ' card' + (it.trim ? ' + ' + it.trim + ' %' : ', no trim') + ' = ' + amountWords(first.amount, first.unit) + ' as bought.' : '';
      return '<div class="su-trim" role="group" aria-label="Trim or cooking loss for ' + esc(it.name) + '"><p class="su-q">Trim or cooking loss?</p><div class="chips">' +
        chip('portion-trim', !adding && it.trim === 0, 'No trim', ' data-v="0"') + said.map(function (m) { return chip('portion-trim', same(m), esc(m.pct + ' %, same as ' + m.name), ' data-v="' + esc(m.pct) + '"'); }).join('') +
        chip('portion-trim-add', adding || (it.trim > 0 && !said.some(same)), 'Add trim, in %') + '</div>' +
        (adding || (it.trim > 0 && !said.some(same)) ? '<label class="field"><span class="label">Trim or cooking loss for ' + esc(it.name) + ', in %</span><input class="search" inputmode="decimal" maxlength="6" data-sf="portion-trim-pct" data-k="' + esc(k) + '" value="' + esc(it.trim > 0 ? it.trim : '') + '"></label>' : '') +
        '<p class="hint" aria-live="polite">' + esc(sum || 'Asked once for ' + (it.entries.length === 1 ? 'this dish' : 'all ' + it.entries.length + ' dishes') + '.') + '</p></div>';
    }
    function amountWords(n, unit) { return unitWords(Math.round(n * 1000) / 1000, unit); }
    function typedField(e, it) {
      var k = key(e.dish) + '#' + e.n, serve = e.line.portion, till = e.line.till;
      // a pre-cut item another weight than the card, or with no weight in its name: how many pieces
      var words = e.cut ? e.dish + ', ' + e.qty + ' sold: the card says ' + amountWords(e.line.amount, e.line.unit) + '. How many pieces of ' + it.name + ' does one sale use?' : serve ? e.dish + ', ' + e.qty + ' sold: what does one ' + serve.toLowerCase() + ' serve use, as you buy it, in ' + e.unit + '?' :
        e.dish + ', ' + e.qty + ' sold: the till says ' + amountWords(till.amount, till.unit) + ', the card ' + amountWords(e.line.amount, e.unit) + '. What does one sale use, as you buy it, in ' + e.unit + '?';
      return '<label class="field"><span class="label">' + esc(words) + '</span><input class="search" inputmode="decimal" maxlength="12" data-sf="portion-typed" data-k="' + esc(k) + '" value="' + esc(S.c.typed.has(k) ? S.c.typed.get(k) : '') + '"></label>';
    }
    function countFor(it, o, order) {
      var v = S.c.counts.get(o.key) || '';
      return '<label class="field"><span class="label">' + esc('How many ' + o.unit + ' in one ' + one(order.orderUnit || 'order unit') + ' of ' + it.name + '?') + '</span><input class="search" inputmode="decimal" maxlength="12" data-sf="portion-ccount" data-k="' + esc(o.key) + '" value="' + esc(v) + '" placeholder="e.g. 30"></label>';
    }
    // The week from the cards, and what was ordered in the same days when the book has that order history already
    function weekWords(it, orders) {
      if (it.entries.some(function (e) { return e.amount === null; }) || it.orders.length !== 1) return { text: '', far: 0 };
      var o = it.orders[0], order = orders.get(o.key), per = order && order.perOrder;
      if (!(per > 0)) return { text: '', far: 0 };
      var total = it.entries.reduce(function (n, e) { var each = o.unit === e.unit ? e.amount : units.convert(e.amount, e.unit, o.unit); return n + e.qty * (each || 0); }, 0);
      var need = Math.round(total / per * 10) / 10, unit = order.orderUnit, got = B.ordered(it.sid, it.iid), same = got && units.normaliseUnit(got.unit) === unit;
      var far = same ? core.farOff(need, got.amount) : 0;
      return { far: far, text: 'This week: ' + unitWords(need, unit) + ' as bought, from the cards. ' +
        (same ? 'Ordered in the same days: ' + unitWords(Math.round(got.amount * 10) / 10, unit) + '.' : 'No recent order to compare.') };
    }
    function itemHTML(it, orders) {
      var problems = it.orders.map(function (o) { return orders.get(o.key); }).filter(function (o) { return o && o.problem && !o.needsCount; });
      var wk = weekWords(it, orders), shown = it.entries.filter(function (e) { return e.need !== 'typed' || e.amount !== null; });
      return '<section class="su-sales-form su-portion-item" aria-label="' + esc(it.name) + '"><h3>' + esc(it.name) + '</h3><p class="hint">' + esc(it.supplier + ' · ' + it.entries.length + ' dish' + (it.entries.length === 1 ? '' : 'es')) + '</p>' +
        (shown.length ? '<p class="hint">' + esc(shown.map(function (e) {
          return e.dish + ' ' + e.qty + ' × ' + (e.need === 'typed' ? amountWords(e.amount, e.unit) + ' typed' : e.cut ? amountWords(e.amount, e.unit) + ' pre-cut, ' + amountWords(e.line.amount, e.line.unit) : amountWords(e.line.amount, e.unit));
        }).join(' · ') + ', on the cards') + '</p>' : '') +
        problems.map(function (o) { return '<p class="su-warn">' + esc(o.problem) + '</p>'; }).join('') +
        it.entries.filter(function (e) { return e.need === 'typed'; }).map(function (e) { return typedField(e, it); }).join('') +
        it.orders.map(function (o) { var order = orders.get(o.key); return order && (order.needsCount || S.c.counts.has(o.key)) ? countFor(it, o, order) : ''; }).join('') +
        (it.trimNeeded ? trimChips(it) : '') +
        (wk.text ? '<p class="su-sales-sum">' + esc(wk.text) + '</p>' : '') +
        (wk.far ? '<p class="su-warn">That is ' + esc(wk.far) + ' times as much. Check the amounts on the cards before you save.</p>' : '') +
        (wk.far || it.held ? '<div class="btn-row">' + button('portion-hold', 'Keep in To link', ' data-k="' + esc(it.key) + '" aria-pressed="' + it.held + '"') + '</div>' : '') + '</section>';
    }
    function itemOpen(it, orders) {
      return it.trimNeeded && it.trim === null || it.entries.some(function (e) { return e.amount === null; }) ||
        it.orders.some(function (o) { var order = orders.get(o.key); return order && order.needsCount; });
    }
    function cardsItemsHTML() {
      var r = cardsPlan(), cp = r.cp, plan = r.plan, orders = new Map(plan.items.map(function (o) { return [o.key, o]; }));
      var open = cp.items.filter(function (it) { return itemOpen(it, orders); }), fine = cp.items.filter(function (it) { return !itemOpen(it, orders); });
      var warned = fine.filter(function (it) { return weekWords(it, orders).far || it.held; }), ready = fine.filter(function (it) { return warned.indexOf(it) < 0; });
      var ask = cp.ingredients.length + open.length;
      var html = head('Step 2 of 2: supplier items and trim · Your order draft is not changed.') +
        '<p class="su-portion-counts">' + (ask ? '<span class="su-attn">' + ask + ' to answer</span>' : 'Nothing to answer') + ' · ' + ready.length + ' supplier item' + (ready.length === 1 ? '' : 's') + ' ready</p>';
      html += cp.ingredients.map(function (q) {
        var finding = S.c.find === q.key;
        return '<section class="su-sales-form su-portion-item" aria-label="' + esc(lineName(q)) + '"><h3>' + esc(lineName(q)) + '</h3><p class="hint">' + esc('On the card for ' + q.dishes.join(', ')) + '</p>' +
          '<p class="su-q">Is it ' + esc(q.item) + '?</p><p class="hint">' + esc(q.supplier + ' · found by its name' + (q.each ? ' and weight. Pre-cut: 1 piece a sale, no trim.' : '')) + '</p><div class="btn-row">' +
          button('portion-line-yes', 'Yes, this one', ' data-k="' + esc(q.key) + '"', true) + button('portion-line-find', 'Find another', ' data-k="' + esc(q.key) + '" aria-expanded="' + finding + '"') + '</div>' +
          (finding ? itemSelect(q.key, lineName(q)) : '') + '</section>';
      }).join('');
      html += open.concat(warned).map(function (it) { return itemHTML(it, orders); }).join('');
      if (ready.length) html += '<details class="su-portion-fold"><summary>' + ready.length + ' supplier item' + (ready.length === 1 ? '' : 's') + ' ready · Show</summary>' + ready.map(function (it) { return itemHTML(it, orders); }).join('') + '</details>';
      if (cp.notCounted.length) html += '<details class="su-portion-fold"' + (cp.notCounted.some(function (q) { return S.c.find === q.key; }) ? ' open' : '') + '><summary>Not counted: ' + cp.notCounted.length + ' ingredient' + (cp.notCounted.length === 1 ? '' : 's') + ' with no supplier item · Show</summary>' +
        '<p class="hint">The dishes link without them. Choose a supplier item to count one.</p>' + cp.notCounted.map(function (q) {
          return '<div class="su-portion-other"><p><b>' + esc(lineName(q)) + '</b> · ' + esc(q.dishes.join(', ')) + (q.skipped ? ' · not from a supplier' : '') + '</p>' +
            (S.c.find === q.key ? itemSelect(q.key, lineName(q)) : B.small('portion-line-find', 'Choose its supplier item', ' data-k="' + esc(q.key) + '" aria-expanded="false" aria-label="Choose the supplier item for ' + esc(lineName(q)) + '"')) + '</div>';
        }).join('') + '</details>';
      html += againItemsHTML(r);
      var again = r.again, stay = cp.review.concat(plan.review).filter(function (d) { return !again.has(key(d.name)); });
      if (stay.length) html += '<details class="su-portion-fold"><summary>' + stayWords(stay.length) + ' · Show</summary><ul class="su-portion-dishes">' + stay.map(function (d) {
        return '<li><b>' + esc(d.name) + '</b> · ' + esc(d.reason) + '</li>';
      }).join('') + '</ul></details>';
      var n = plan.link.length, up = againCount(r);
      var label = S.saving ? B.ink('Saving...') : n && up ? 'Save ' + n + ' link' + (n === 1 ? '' : 's') + ', bring ' + up + ' up to date' : up ? 'Bring ' + up + ' up to date' : 'Save ' + n + ' link' + (n === 1 ? '' : 's');
      n += up;
      return html + '<p class="hint">' + esc(ask || stay.length ? 'What you leave stays in To link. Nothing is saved yet.' : 'Nothing is saved yet.') + '</p>' +
        dock(button('portion-back', 'Back', S.saving ? ' disabled' : ''), button('portion-save', label, S.saving || !n || S.stale ? ' disabled' + (S.saving ? ' aria-busy="true"' : '') : '', true));
    }
    function againItemsHTML(r) {
      if (!r.again.size) return '';
      var a = againSorted(r), html = '<h3>Linked before (' + r.again.size + ')</h3>';
      if (a.changed.length) html += '<p class="hint">These amounts change. Keep as it is leaves a dish as it was.</p>' + a.changed.map(function (d) {
        return '<div class="su-sales-link-row su-again-row"><div><b>' + esc(d.name) + '</b> · ' + esc(d.qty) + ' sold<p>' + esc((d.on ? 'Now ' : 'Would be ') + d.now + '.') + '</p><p class="hint">' + esc((d.on ? 'Was ' : 'Stays ') + d.was + '.') + '</p></div>' +
          button('portion-again-keep', 'Keep as it is', ' data-n="' + esc(key(d.name)) + '" aria-pressed="' + !d.on + '" aria-label="Keep ' + esc(d.name) + ' as it is"') + '</div>';
      }).join('');
      if (a.same.length) html += '<details class="su-portion-fold"><summary>' + esc(a.same.length + (a.same.length === 1 ? ' keeps its amounts' : ' keep their amounts') + ' and gain' + (a.same.length === 1 ? 's' : '') + ' the card line · Show') + '</summary><ul class="su-portion-dishes">' +
        a.same.map(function (d) { return '<li><b>' + esc(d.name) + '</b> · ' + esc(d.qty) + ' sold</li>'; }).join('') + '</ul></details>';
      if (a.kept.length) html += '<details class="su-portion-fold"><summary>' + esc(a.kept.length + (a.kept.length === 1 ? ' stays' : ' stay') + ' as linked for now · Show') + '</summary><p class="hint">Answer the questions above to bring them up to date, or change them one by one in Sales links.</p><ul class="su-portion-dishes">' +
        a.kept.map(function (d) {
          var why = r.cp.review.concat(r.plan.review).find(function (x) { return key(x.name) === key(d.name); });
          var same = r.plan.same.some(function (n) { return key(n) === key(d.name); });
          return '<li><b>' + esc(d.name) + '</b> · ' + esc(why ? why.reason : same ? 'its card has no single line for its supplier item, so it stays as it is' : 'a question above is still open') + '</li>';
        }).join('') + '</ul></details>';
      return html;
    }
    function cardsDoneHTML() {
      var undo = S.undo && data().v === S.undo.v;
      return head('Step 2 of 2: saved') + '<div class="btn-row">' + (undo ? button('portion-undo', 'Undo', ' aria-label="Undo: put the sales links back as they were"') : '') + button('portion-close', 'Back to supplier order', '', true) + '</div>';
    }
    // After a tap: the next question still open, or the step's own action
    function nextAsk() {
      var el = B.root().querySelector('.su-card-ask [data-su="portion-card-yes"]');
      B.focus(el ? '[data-su="portion-card-yes"][data-k="' + sel(el.getAttribute('data-k')) + '"]' :
        B.root().querySelector('.su-card-again [data-su="portion-again"]') ? '.su-card-again [data-su="portion-again"]' : '[data-su="portion-cards-next"]');
    }
    function cardsClick(cmd, el) {
      var k = el.getAttribute('data-k') || '', c = S.c;
      if (cmd === 'portion-source') { var v = el.getAttribute('data-v') === 'workbook' ? 'workbook' : 'cards'; if (v !== S.source) { S.source = v; S.step = v === 'cards' ? 'cards' : 'choose'; S.problem = ''; S.note = ''; } B.draw(); B.focus('[data-su="portion-source"][data-v="' + v + '"]'); return true; }
      if (S.source !== 'cards') return false;
      if (cmd === 'portion-card-yes') { c.yes.set(k, el.getAttribute('data-id') || ''); c.pick = ''; B.draw(); nextAsk(); return true; }
      if (cmd === 'portion-card-other') { c.pick = c.pick === k ? '' : k; B.draw(); B.focus(c.pick ? '[data-sf="portion-card"][data-k="' + sel(k) + '"]' : '[data-su="portion-card-other"][data-k="' + sel(k) + '"]'); return true; }
      if (cmd === 'portion-cards-next') { c.pick = ''; go('cards2'); return true; }
      if (cmd === 'portion-line-yes') { c.confirmed.add(k); c.find = ''; B.draw(); B.focus('#rtitle'); return true; }
      if (cmd === 'portion-line-find') { c.find = c.find === k ? '' : k; B.draw(); B.focus(c.find ? '[data-sf="portion-line-item"][data-k="' + sel(k) + '"]' : '[data-su="portion-line-find"][data-k="' + sel(k) + '"]'); return true; }
      if (cmd === 'portion-trim') { c.trim.set(k, Number(el.getAttribute('data-v'))); c.adding.delete(k); B.draw(); B.focus('[data-su="portion-trim"][data-k="' + sel(k) + '"][data-v="' + sel(el.getAttribute('data-v')) + '"]'); return true; }
      if (cmd === 'portion-trim-add') { c.adding.add(k); c.trim.delete(k); B.draw(); B.focus('[data-sf="portion-trim-pct"][data-k="' + sel(k) + '"]'); return true; }
      if (cmd === 'portion-again') { c.again = el.getAttribute('data-v') === '1'; if (!c.again) c.skip.clear(); B.draw(); nextAsk(); return true; }
      if (cmd === 'portion-again-keep') { var n = el.getAttribute('data-n') || ''; if (c.skip.has(n)) c.skip.delete(n); else c.skip.add(n); B.draw(); B.focus('[data-su="portion-again-keep"][data-n="' + sel(n) + '"]'); return true; }
      if (cmd === 'portion-undo') { undo(); return true; }
      if (cmd === 'portion-hold') { if (c.hold.has(k)) c.hold.delete(k); else c.hold.add(k); B.draw(); B.focus('[data-su="portion-hold"][data-k="' + sel(k) + '"]'); return true; }
      return false;
    }
    function cardsChange(name, el, committed) {
      if (S.source !== 'cards') return false;
      var k = el.getAttribute('data-k') || '', c = S.c, v = String(el.value || '').trim();
      if (name === 'portion-card') { if (v) { c.yes.set(k, v); c.pick = ''; B.draw(); if (k.indexOf('g|') === 0) nextAsk(); else B.focus('[data-su="portion-card-other"][data-k="' + sel(k) + '"]'); } return true; }
      if (name === 'portion-line-item') {
        var parts = v.split(':');
        if (v === '-') c.items.set(k, null); else if (v && parts.length === 2) { c.items.set(k, { sid: parts[0], iid: parts[1] }); c.confirmed.delete(k); } else c.items.delete(k);
        c.find = ''; B.draw(); B.focus('#rtitle'); return true;
      }
      if (name === 'portion-trim-pct') {
        var pct = Number(v.replace(',', '.'));
        if (v !== '' && pct >= 0 && pct < 100) c.trim.set(k, pct); else c.trim.delete(k);
        if (committed) { B.draw(); B.focus('[data-sf="portion-trim-pct"][data-k="' + sel(k) + '"]'); }
        return true;
      }
      if (name === 'portion-typed' || name === 'portion-ccount') {
        var map = name === 'portion-typed' ? c.typed : c.counts;
        if (v === '') map.delete(k); else map.set(k, v.replace(',', '.'));
        if (committed) { B.draw(); B.focus('[data-sf="' + name + '"][data-k="' + sel(k) + '"]'); }
        return true;
      }
      return false;
    }

    function html() {
      if (!S) return '';
      if (!B.edit()) return '<h2 id="rtitle" tabindex="-1">' + title() + '</h2><p class="empty">The head chef or the verified admin links the dishes.</p>';
      if (!B.ready()) return head(S.source === 'cards' ? 'Step 1 of 2: which card?' : 'Choose') + B.loading('Reading the sales links...');
      if (S.source === 'cards') return S.done ? cardsDoneHTML() : S.step === 'cards2' ? cardsItemsHTML() : cardsWhichHTML();
      if (S.step === 'choose' || !S.map) return chooseHTML();
      if (S.step === 'setup') return setupHTML();
      if (S.step === 'match') return matchHTML();
      return checkHTML();
    }

    function go(step, focus) { S.step = step; S.problem = ''; B.draw(); B.focus(focus || '#rtitle'); }
    function save() {
      if (!S || S.saving || S.done || !B.edit() || !B.ready()) return;
      var cards = S.source === 'cards', r = cards ? cardsPlan() : null, p = cards ? r.plan : plan(), changes = cards ? 0 : p.differ.filter(function (d) { return d.replace; }).length;
      var up = cards ? againCount(r) : 0;
      if (!(p.link.length + p.ignore.length + changes + up)) return;
      var counts = { linked: p.link.length, ignored: p.ignore.length, review: cards ? Math.max(0, onPage(r.w) - p.link.length) : p.review.length, changed: changes, up: up };
      var before = data().links;
      S.saving = true; S.problem = ''; S.note = ''; B.draw();
      var run = S;
      B.save(data().v || 0, p.links).then(function (saved) {
        if (S !== run) return;
        S.saving = false;
        S.done = counts;
        // Undo puts every link back as it was, while nobody else has saved (chef first)
        if (cards) S.undo = { v: saved && saved.v, links: before };
        S.note = 'Saved ' + B.clock() + '. ' + counts.linked + ' linked' + (cards ? '' : ', ' + counts.ignored + ' left out') + (counts.changed ? ', ' + counts.changed + ' changed' : '') +
          (counts.up ? ', ' + counts.up + ' brought up to date' : '') + ', ' + stayWords(counts.review) + '.';
        B.draw(); B.focus('#su-portion-status');
      }, function (e) {
        if (S !== run) return;
        S.saving = false; S.stale = !!(e && e.code === 'stale');
        S.problem = S.stale ? 'The sales links changed on another device. Load the latest, then check again. Your choices are kept.' :
          e && e.message && e.code === 'invalid' ? e.message : 'Could not confirm the save. Check the connection and try again. Your choices are kept.';
        B.draw(); B.focus('#su-portion-status');
      });
    }

    function undo() {
      var u = S && S.undo;
      if (!u || S.saving || !B.edit() || !B.ready() || data().v !== u.v) return;
      S.saving = true; S.problem = ''; S.note = ''; B.draw();
      var run = S;
      B.save(u.v, u.links).then(function () {
        if (S !== run) return;
        S.saving = false; S.undo = null;
        S.note = 'Undone. The sales links are as they were before you saved.';
        B.draw(); B.focus('#su-portion-status');
      }, function (e) {
        if (S !== run) return;
        S.saving = false; S.stale = !!(e && e.code === 'stale');
        S.problem = S.stale ? 'The sales links changed on another device, so Undo is off. Check them in Sales links.' : 'Could not undo. Check the connection and try again.';
        if (S.stale) S.undo = null;
        B.draw(); B.focus('#su-portion-status');
      });
    }
    function click(cmd, el) {
      if (!S) return false;
      var k = el.getAttribute('data-k') || '', n = el.getAttribute('data-n') || '', list = S.map ? orderItems() : [];
      if (cmd === 'portion-choose') { var input = B.root().querySelector('[data-sf="portion-file"]'); if (input) input.click(); return true; }
      if (S.saving) return true;
      if (cardsClick(cmd, el)) return true;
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
      if (cardsChange(name, el, committed)) return true;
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
      if (S.source === 'cards' && !S.done && S.step === 'cards2') { go('cards'); return true; }
      if (S.done || S.source === 'cards' || S.step === 'choose' || !S.map) return false;
      if (S.step === 'check') { go(S.setup ? 'setup' : 'match'); return true; }
      if (S.step === 'setup' && S.idx > 0) { S.idx--; go('setup'); return true; }
      S.map = null; S.chosen.clear(); S.counts.clear(); S.extra.clear(); S.replace.clear(); go('choose');
      return true;
    }
    function backLabel() { return S && !S.done && (S.source === 'cards' ? S.step === 'cards2' : S.map && S.step !== 'choose') ? 'Back' : 'Back to supplier order'; }

    return { api: 2, open: open, reset: reset, isOpen: isOpen, dirty: dirty, html: html, click: click, change: change, back: back, backLabel: backLabel };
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

  window.LK_SUP_PORTION = { api: 5, create: create, detect: detect };
})();
