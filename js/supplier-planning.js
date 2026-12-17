/* Sales planning on the supplier sheet (live for every chef since 1 Dec 2026). Inputs and calculated quantities
   live only in this person's supplier session. Order from sales (council, 13 Dec 2026, step 1 of the mix,
   docs/sales-links-recipe-options/brief.md): the days to cover in words from the supplier's cut-offs, On hand from
   the row's own count, one question (anything else coming?) and then the answer, with no Calculate step.
   Order a whole supplier from sales, step 1 (owner, 17 Dec 2026, docs/supplier-sales-order-options/brief.md): a
   counted linked row shows its answer itself, From sales 6.5 kg · Use, with the working and a quiet Sales plan that
   opens the plan above. Coming is asked once for the supplier and delivery, in the first linked row drawn. */
(function () {
  'use strict';

  function create(B) {
    var weeks = null, prepared = null, reading = false, readError = '', sequence = 0, form = null;
    var indexedSales = null, indexedWeeks = null, currentWeek = null, currentMatches = false, linkedItems = new Set();
    var recipe = null, recipeOpen = false, recipeError = '', recipeLoading = false;
    // The row answers: Coming once per supplier and delivery, the row that asks it, and the amount each row showed
    var asks = {}, askAt = null, shown = {};
    var esc = B.esc, button = B.button, field = B.field, core = B.core;

    function redraw() { if (B.active()) B.draw(); }
    function reset() {
      sequence++; weeks = null; prepared = null; form = null; reading = false; recipeOpen = false;
      if (recipe) recipe.reset();
      recipe = null; indexedSales = null; indexedWeeks = null; currentWeek = null; linkedItems.clear();
      asks = {}; askAt = null; shown = {};
    }
    // One query for at most eight weeks, only when a chef opens Sales links, an import or Plan order or prep;
    // again after a save or on explicit retry. No reads while calculating.
    function need() { if (!weeks && !reading) reload(); }
    function refresh() { if (weeks || reading || readError) reload(); }
    async function reload() {
      var run = ++sequence;
      weeks = null; prepared = null; reading = true; readError = ''; B.clearSwap();
      if (form) form.result = null;
      redraw();
      try {
        var result = await B.history();
        if (B.active() && run === sequence) {
          var history = core.prepareHistory(result);
          weeks = result; prepared = history;
        }
      } catch (e) {
        if (B.active() && run === sequence) readError = 'Could not read planning history. Check the connection and your chef access.';
      } finally {
        if (B.active() && run === sequence) { reading = false; redraw(); }
      }
    }
    // Rebuild the link index once per snapshot. Rendering the supplier rows only looks up their stable IDs.
    function index() {
      var sales = B.sales();
      if (sales === indexedSales && weeks === indexedWeeks) return;
      if (sales !== indexedSales) {
        linkedItems.clear();
        (sales && sales.links || []).forEach(function (link) {
          link.parts.forEach(function (part) { linkedItems.add(core.itemKey(part.sid, part.iid)); });
        });
      }
      indexedSales = sales; indexedWeeks = weeks;
      currentWeek = sales && sales.report && weeks && weeks.find(function (week) { return week.report.start === sales.report.start; });
      currentMatches = !currentWeek || JSON.stringify(currentWeek.report) === JSON.stringify(sales.report);
    }
    function historyReady() { index(); return !!(B.available() && weeks && weeks.length && currentMatches); }
    function panel(preview) {
      if (reading) return '<p class="hint" role="status">Reading the last eight weeks of sales...</p>';
      if (readError) return '<p class="su-error" role="alert">' + esc(readError) + '</p>' + button('sales-plan-retry', 'Try reading weeks again');
      if (!weeks) return '';
      index();
      var latest = B.sales(), mismatch = !!currentWeek && !currentMatches;
      var count = weeks.length, dated = weeks.filter(function (w) { return w.days.length; }).length;
      var text = count ? count + ' week' + (count === 1 ? '' : 's') + ' of sales saved, ' + dated + ' with daily sales.' : 'No weeks of sales saved yet.';
      var html = '<p class="hint">' + esc(text) + (!count && !B.edit() ? ' The head chef adds the week in Sales links.' : '') + '</p>';
      if (preview) return html + '<p class="hint">Saving keeps this report with the weeks of sales.</p>';
      if (mismatch) html += '<p class="su-error">This week’s sales report was changed. Add it again to see suggestions.</p>';
      if (latest && latest.report && (!currentWeek || mismatch) && B.edit()) {
        html += button('sales-plan-archive', 'Add this week’s sales') + '<p class="hint">For a guess day by day, import a report with daily sales.</p>';
      }
      if (!historyReady()) return html;
      html += '<p class="hint">Count a linked item in On hand and its order from sales shows on its row. For pre-cut steaks, link each cut and size in pieces.</p>' +
        button('sales-plan-recipe', recipeOpen ? 'Close recipe prep' : 'Plan recipe prep', ' aria-expanded="' + recipeOpen + '"');
      if (recipeOpen) html += recipeLoading ? '<p role="status">Opening recipe prep...</p>' :
        recipeError ? '<p class="su-error" role="alert">' + esc(recipeError) + '</p>' :
        recipe ? recipe.html(weeks, B.bridge().prepTomorrow(), prepared) : '';
      return html;
    }
    function linked(sid, iid) {
      index(); return linkedItems.has(core.itemKey(sid, iid));
    }
    function tomorrow() { return B.bridge().prepTomorrow(); }
    function fresh(item, mode) {
      var cover = mode === 'order' ? B.cover() : null;
      return { sid: B.sid(), iid: item.id, mode: mode, today: B.day(), tomorrow: tomorrow(), cover: cover, days: !cover, coming: cover && cover.placed ? 'typed' : '',
        need: false, from: B.day(), until: cover ? cover.until : '', expected: '', stock: '', incoming: '', ready: '', minimum: '', section: '', name: item.name,
        standard: null, standards: null, standardsError: '', standardsBusy: false,
        result: null, error: '' };
    }
    function current(item) { return form && item && form.sid === B.sid() && form.iid === item.id; }
    function forecast(item, state, includeOverride) {
      var sales = B.sales(), until = state.mode === 'prep' ? state.tomorrow : state.until || state.from;
      return core.forecast(prepared, sales.links, B.items(), { sid: state.sid, iid: item.id,
        start: state.mode === 'prep' ? state.tomorrow : state.from, end: until,
        allocation: includeOverride && state.expected.trim() ? number(state.expected, 'the sales need') : undefined });
    }
    function number(value, name) {
      if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(String(value).trim()) || !Number.isFinite(Number(value))) {
        throw new Error('Type ' + name + ' as a number, or 0 when there is none.');
      }
      return Number(value);
    }
    function minimumInUnit(state, unit) {
      var saved = state.standard;
      if (!saved) return state.minimum.trim() ? number(state.minimum, 'the minimum') : 0;
      if (saved.minimum === null) return number(state.minimum, 'the confirmed minimum');
      var converted = B.units.convert(saved.minimum, saved.unit, unit);
      if (converted == null) throw new Error('The prep minimum is in a different unit. Check the portion unit in Sales links.');
      return converted;
    }
    function resultFor(item) {
      if (!current(item) || !historyReady()) throw new Error('Refresh the sales plan and try again.');
      if (form.today !== B.day()) throw new Error('The kitchen day changed. Close this plan and open it again.');
      var prep = form.mode === 'prep';
      if (!prep && (!form.from || !form.until || form.from < form.today || form.until < form.from)) throw new Error('Choose the days this order covers, from today onwards.');
      var projected = forecast(item, form, true);
      if (projected.amount == null) throw new Error(projected.reason || 'Type the sales need for these days.');
      var top;
      if (prep) {
        if (!form.section || !form.name.trim()) throw new Error('Choose a section and enter the prep item.');
        if (form.standardsBusy || form.standardsError) throw new Error('Wait for the prep minimums, or try reading them again.');
        top = core.prepTopUp(projected, number(form.ready, 'usable stock'), minimumInUnit(form, projected.unit));
      } else {
        return orderFor(item, form, projected);
      }
      if (!top) throw new Error('Check the quantities and units against this item’s confirmed sales links.');
      return top;
    }
    // The one order sum, for the open plan and for a row's own answer alike
    function orderFor(item, state, projected) {
      if (!projected) {
        if (!historyReady()) throw new Error('Refresh the sales plan and try again.');
        if (state.today !== B.day()) throw new Error('The kitchen day changed. Close this plan and open it again.');
        if (!state.from || !state.until || state.from < state.today || state.until < state.from) throw new Error('Choose the days this order covers, from today onwards.');
        projected = forecast(item, state, true);
        if (projected.amount == null) throw new Error(projected.reason || 'Type the sales need for these days.');
      }
      var count = onHand(item, projected);
      if (count.problem) throw new Error(count.problem);
      if (!state.coming) throw new Error('Answer: anything else coming?');
      var top = core.orderTopUp(projected, count.amount, state.coming === 'none' ? 0 : state.likeCount ? comingIn(item, state.incoming, projected) : number(state.incoming, 'what is coming'));
      if (!top) throw new Error('Check the quantities and units against this item’s confirmed sales links.');
      return top;
    }
    function select(name, label, value, choices) {
      return '<label class="field"><span class="label">' + label + '</span><select class="search" data-sf="sales-plan-' + name + '">' +
        '<option value="">Choose a section</option>' + choices.map(function (s) {
          return '<option value="' + esc(s.id) + '"' + (s.id === value ? ' selected' : '') + '>' + esc(s.name) + '</option>';
        }).join('') + '</select></label>';
    }
    function input(key, label, options) {
      return field('sales-plan-' + key, label, form[key], options || { decimal: true, max: 20 });
    }
    // The row's own On hand count in the forecast's unit, or what to do about it. Never 0 for a blank or a unit
    // that does not go with the link (council, 13 Dec 2026).
    function onHand(item, f) {
      var count = B.onHand(item.id), unit = B.stockUnit(item.id) || f.unit;
      var ask = 'Count what is on hand first: type it in On hand above, like 2 ' + unit + '.';
      if (!count) return { problem: ask };
      var amount = core.countIn(count, f);
      if (amount === null) return { problem: count.unit ? 'On hand is in ' + count.unit + '. Type it in ' + f.unit + (f.orderUnit ? ' or ' + f.orderUnit : '') + ' in On hand above.' : ask };
      return { amount: amount, text: count.text };
    }
    function amountText(n, unit) {
      var u = unit;
      if (u === 'g' && n >= 1000) { n /= 1000; u = 'kg'; }
      if (u === 'ml' && n >= 1000) { n /= 1000; u = 'L'; }
      return String(Math.round(n * 1000) / 1000) + ' ' + u;
    }
    function dishes(item) {
      var sales = B.sales(), names = (sales && sales.links || []).filter(function (l) {
        return l.parts.some(function (p) { return p.sid === B.sid() && p.iid === item.id; });
      }).map(function (l) { return l.name; });
      return names.length <= 3 ? names.join(', ') : names.slice(0, 3).join(', ') + ' and ' + (names.length - 3) + ' more';
    }
    function daysText() {
      var c = form.cover, until = B.date(form.until);
      var from = form.from === form.today ? 'today' : B.date(form.from);
      if (c && !form.days && form.until === c.until) return 'To last until the delivery on ' + B.date(c.next) + ': sales from ' + from + ' to ' + until + '.';
      return 'Sales from ' + from + ' to ' + until + '.';
    }
    /* The answer, drawn again while the chef types what is coming, without touching the box being typed in. It is
       also what Use takes: form.result is the order shown, and Use works it out again and refuses a different one. */
    function answerHTML(item) {
      var attrs = ' data-i="' + esc(item.id) + '"', f, top, count;
      form.result = null;
      try { f = forecast(item, form, true); } catch (e) { return '<p class="su-error">' + esc(e.message) + '</p>'; }
      if (f.amount == null) return '';
      count = onHand(item, f);
      if (count.problem) return '<p class="su-warn">' + esc(count.problem) + '</p>';
      if (!form.coming) return '<p class="hint">The order shows once you answer.</p>';
      if (form.coming === 'typed' && !String(form.incoming).trim()) return '<p class="hint">Type what is coming, or 0.</p>';
      try { top = resultFor(item); } catch (e) { return '<p class="su-error">' + esc(e.message) + '</p>'; }
      form.result = top;
      var coming = form.coming === 'none' ? 0 : Number(form.incoming), short = Math.max(0, f.amount - count.amount - coming);
      var html = '<p class="su-plan-answer"><b>' + esc(top.amount ? 'Order ' + top.qty : 'Enough on hand for these days') + '</b></p>';
      if (top.amount) html += button('sales-plan-use', 'Use ' + esc(top.qty) + ' in draft', attrs, true);
      html += '<dl class="su-plan-sum"><dt>Sales need</dt><dd>' + esc(amountText(f.amount, f.unit)) + '</dd><dt>On hand</dt><dd>' + esc(amountText(count.amount, f.unit)) + ', your count</dd>' +
        '<dt>Coming</dt><dd>' + esc(form.coming === 'none' ? 'nothing, you said' : amountText(coming, f.unit)) + '</dd></dl>' +
        '<p class="hint">' + esc(amountText(f.amount, f.unit) + ' less ' + amountText(count.amount + coming, f.unit) + ' is ' + amountText(short, f.unit) + '.' +
          (f.orderUnit && f.orderUnit !== f.unit && B.units.convert(1, f.orderUnit, f.unit) === null ? ' One ' + f.orderUnit.replace(/s$/, '') + ' holds ' + amountText(f.perOrder, f.unit) + '.' : '') +
          (top.amount && top.amount * f.perOrder > short + 1e-9 ? ' Rounded up to ' + top.qty + '.' : '')) + '</p>';
      var swap = B.swap(), saved = B.draftText(item.id);
      if (swap && swap.id === core.itemKey(B.sid(), item.id) && swap.saved === saved && swap.qty === top.qty) {
        html += '<div class="su-confirm su-sales-replace"><p>Replace your existing draft for ' + esc(item.name) + '?</p>' +
          button('sales-plan-keep', 'Keep ' + esc(saved), attrs) + button('sales-plan-replace', 'Replace with ' + esc(top.qty), attrs, true) + '</div>';
      }
      return html;
    }
    function orderHTML(item, attrs) {
      var f, html = '';
      try { f = forecast(item, form, false); }
      catch (e) { f = { unit: '', reason: e.message }; }
      if (form.days) html += '<div class="su-form-grid">' + input('from', 'From', { type: 'date' }) + input('until', 'To, the last day this order covers', { type: 'date' }) + '</div>';
      if (f.weekly == null) return html + '<p class="hint">' + esc(B.words(f.reason) || 'Link a dish to this supplier item to use it here.') + '</p>';
      if (!form.until) return html + '<p class="hint">Choose the last day this order covers. The book cannot tell from the cut-offs.</p>';
      html += '<p>' + esc(daysText()) + (form.days ? '' : ' ' + button('sales-plan-days', 'Change days', attrs)) + '</p>';
      var unit = ' (' + esc(f.unit) + ')';
      if (f.amount == null || form.need) {
        html += '<p class="hint">' + (f.amount == null ? esc(f.weeks + ' week' + (f.weeks === 1 ? '' : 's') + ' of sales, about ' + amountText(f.weekly, f.unit) + ' a week. The weeks have no trading days, so type the need for these days.') :
          'The sales say ' + esc(amountText(f.amount, f.unit)) + '. Type your own need instead, or leave it blank.') + '</p>' +
          '<div class="su-form-grid">' + input('expected', 'Sales need for these days' + unit) + '</div>';
      } else html += '<p>Sales need ' + esc(amountText(f.amount, f.unit)) + ' ' + button('sales-plan-need', 'Change the need', attrs) + '</p>';
      var c = form.cover;
      if (c && c.placed && !form.days) {
        html += '<p class="su-q">An order for ' + esc(B.date(c.delivery)) + ' is already placed. What is still coming before ' + esc(B.date(c.next)) + '?</p>';
      } else if (!form.coming) {
        html += '<p class="su-q">Anything else coming ' + (c && !form.days && form.until === c.until ? 'before ' + esc(B.date(c.next)) : 'in these days') + '?</p>' +
          '<div class="btn-row">' + button('sales-plan-none', 'Nothing coming', attrs) + button('sales-plan-type', 'Type it', attrs) + '</div>';
      } else if (form.coming === 'none') {
        html += '<p>Coming: nothing, you said. ' + button('sales-plan-coming', 'Change coming', attrs) + '</p>';
      }
      if (form.coming === 'typed') html += '<div class="su-form-grid">' + input('incoming', 'Coming in these days' + unit) + '</div>';
      return html;
    }
    /* The row's own answer (owner, 17 Dec 2026). Coming is kept for this supplier, kitchen day and delivery, so a new
       cut-off asks again. Nothing is saved: like the counts, it lives on this page until the order goes. */
    function askFor(cover) {
      var key = [B.sid(), B.day(), cover ? cover.until + '>' + cover.next + (cover.placed ? ' placed' : '') : '-'].join('|');
      return asks[key] || (asks[key] = { mode: '', incoming: {} });
    }
    // A row's Coming box reads like its On hand box: the same unit, and 2 kg or 1 carton typed in full also works
    function comingUnit(item, f) { return B.stockUnit(item.id) || f.unit; }
    function comingIn(item, text, f) {
      var q = B.units.parseStock(String(text).trim(), comingUnit(item, f)), n = q ? core.countIn(q, f) : null;
      if (n == null || !Number.isFinite(n) || n < 0) throw new Error('Type what is coming like On hand, for example 2 ' + comingUnit(item, f) + ', or 0.');
      return n;
    }
    function quickState(item) {
      var state = fresh(item, 'order'), cover = state.cover, a = askFor(cover), typed = String(a.incoming[item.id] || '').trim();
      if (cover && cover.placed) state.incoming = typed;
      else if (a.mode === 'none' || (a.mode === 'some' && !typed)) state.coming = 'none';
      else if (a.mode === 'some') { state.coming = 'typed'; state.incoming = typed; }
      state.likeCount = true;
      return state;
    }
    // The working and the Use button, drawn again while Coming is typed in the row, without touching the box
    function quickLine(item) {
      var attrs = ' data-i="' + esc(item.id) + '"', state = quickState(item), f, count, top;
      var plan = '<button type="button" class="p-x" data-su="sales-plan-open"' + attrs + ' aria-expanded="false" aria-label="Sales plan for ' + esc(item.name) + '">Sales plan</button>';
      function quiet(text) { return '<span class="hint su-quick-work">' + esc(text) + '</span>' + plan; }
      delete shown[item.id];
      if (!historyReady()) {
        if (!B.onHand(item.id)) return plan;
        if (reading) return '<span class="hint su-quick-work" role="status">Reading the sales weeks...</span>' + plan;
        if (readError) return '<span class="su-error su-quick-work">Could not read the sales weeks. Sales plan has Try again.</span>' + plan;
        return plan;
      }
      if (!state.cover) return quiet('Choose the days for this order in the Sales plan.');
      try { f = forecast(item, state, false); } catch (e) { return quiet(e.message); }
      if (f.amount == null) return quiet(f.weekly == null ? B.words(f.reason) || 'Link a dish to this item to order from sales.' : 'Only weekly sales are saved. Type the need in the Sales plan.');
      var need = amountText(f.amount, f.unit);
      count = onHand(item, f);
      if (count.problem) return B.onHand(item.id) ? '<span class="su-warn su-quick-work">' + esc(count.problem) + '</span>' + plan : quiet('Sales need ' + need + '. Count it for the order.');
      var have = 'need ' + need + ', have ' + amountText(count.amount, f.unit), first = askAt && B.item(askAt);
      if (!state.coming) return quiet('Sales ' + have + '. ' + (askAt === item.id ? 'Answer Coming above.' : 'Answer Coming at ' + (first ? first.name : 'the first linked item') + ' first.'));
      if (state.coming === 'typed' && !state.incoming) return quiet('Sales ' + have + '. Type what is still coming, or 0.');
      try { top = orderFor(item, state); } catch (e) { return '<span class="su-error su-quick-work">' + esc(e.message) + '</span>' + plan; }
      var coming = state.coming === 'none' ? 0 : comingIn(item, state.incoming, f), mode = askFor(state.cover).mode;
      var work = have + (state.coming === 'typed' ? ', ' + amountText(coming, f.unit) + ' coming' : mode === 'some' ? ', nothing coming' : '') + '.';
      if (!top.amount) return quiet('Enough on hand: ' + work);
      var saved = B.draftText(item.id);
      if (saved === top.qty) return quiet('In draft from sales: ' + top.qty + '. ' + work.charAt(0).toUpperCase() + work.slice(1));
      shown[item.id] = top.qty;
      var html = button('sales-plan-use', 'From sales ' + esc(top.qty) + ' · Use', attrs + ' aria-label="Use ' + esc(top.qty) + ' from sales for ' + esc(item.name) + '"') +
        quiet(work.charAt(0).toUpperCase() + work.slice(1));
      var swap = B.swap();
      if (swap && swap.id === core.itemKey(B.sid(), item.id) && swap.saved === saved && swap.qty === top.qty) {
        html += '<div class="su-confirm su-sales-replace"><p>Replace your existing draft for ' + esc(item.name) + '?</p>' +
          button('sales-plan-keep', 'Keep ' + esc(saved), attrs) + button('sales-plan-replace', 'Replace with ' + esc(top.qty), attrs, true) + '</div>';
      }
      return html;
    }
    // Coming, asked once in the first linked row; an order already placed asks each row what is still coming
    function askHTML(cover, attrs) {
      var a = askFor(cover), when = 'before ' + B.date(cover.next), name = B.supplierName() || 'this supplier';
      if (cover.placed) return '<p class="hint su-ask">An order for ' + esc(B.date(cover.delivery)) + ' is already placed. Each counted item asks what is still coming ' + esc(when) + '.</p>';
      if (!a.mode) return '<div class="su-ask" role="group" aria-label="Coming for ' + esc(name) + '"><p class="su-q">' + esc('Anything else coming ' + when + '? Asked once for ' + name + '.') + '</p>' +
        '<div class="btn-row">' + button('sales-plan-ask-none', 'Nothing coming', attrs) + button('sales-plan-ask-some', 'For some items', attrs) + '</div></div>';
      return '<p class="hint su-ask">' + esc(a.mode === 'none' ? 'Coming ' + when + ': nothing else for ' + name + '.' : 'Coming ' + when + ': typed on each counted item. Blank is nothing.') + ' ' +
        '<button type="button" class="p-x" data-su="sales-plan-ask-change"' + attrs + ' aria-label="Change what is coming for ' + esc(name) + '">Change</button></p>';
    }
    function quickHTML(item, attrs) {
      var html = '<div class="su-sales-row su-quick">', cover = historyReady() ? B.cover() : null, box = '';
      if (cover && askAt === item.id) html += askHTML(cover, attrs);
      if (cover && (cover.placed || askFor(cover).mode === 'some')) {
        var state = quickState(item), f = null;
        try { f = forecast(item, state, false); } catch (e) { f = null; }
        if (f && f.amount != null && !onHand(item, f).problem) {
          box = '<label class="su-onhand su-quick-coming"><span>' + esc((cover.placed ? 'Still coming (' : 'Coming (') + comingUnit(item, f) + ')') + '</span>' +
            '<input class="search" data-sf="sales-plan-rowcoming"' + attrs + ' aria-label="' + esc((cover.placed ? 'Still coming before ' : 'Coming before ') + B.date(cover.next) + ': ' + item.name) + '" value="' + esc(askFor(cover).incoming[item.id] || '') + '" placeholder="0" inputmode="decimal" maxlength="20"></label>';
        }
      }
      return html + box + '<div class="su-quick-answer" aria-live="polite">' + quickLine(item) + '</div></div>';
    }
    function row(item) {
      if (!B.available() || !linked(B.sid(), item.id)) return '';
      var attrs = ' data-i="' + esc(item.id) + '"', opened = current(item);
      if (!opened && askAt === null) askAt = item.id;
      if (!opened) return quickHTML(item, attrs);
      var html = '<div class="su-sales-row">' + button('sales-plan-open', 'Close', attrs + ' aria-label="' + esc('Close the plan for ' + item.name) + '" aria-expanded="true"');
      // The weeks are read on the first open: say so, or what is missing, inside the plan.
      if (!historyReady()) return html + '<section class="su-sales-form su-sales-explain" aria-label="Plan ' + esc(item.name) + '">' +
        '<h3 tabindex="-1" id="su-plan-title">' + esc(item.name) + '</h3>' + panel(false) + '</section></div>';
      var prep = form.mode === 'prep', from = dishes(item);
      html += '<section class="su-sales-form su-sales-explain" aria-label="Plan ' + esc(item.name) + '">' +
        '<h3 tabindex="-1" id="su-plan-title">' + (prep ? 'Tomorrow’s prep' : 'Order from sales') + '</h3>' +
        '<div class="chips">' + button('sales-plan-order', 'Supplier order', attrs + ' aria-pressed="' + !prep + '"') +
        button('sales-plan-prep', 'Tomorrow’s prep', attrs + ' aria-pressed="' + prep + '"') + '</div>';
      if (!prep) {
        html += orderHTML(item, attrs) + '<div class="su-plan-result" tabindex="-1" aria-live="polite">' + answerHTML(item) + '</div>';
        return html + (from ? '<p class="hint">From the sales of ' + esc(from) + '.</p>' : '') + '</section></div>';
      }
      var f;
      try { f = forecast(item, form, false); }
      catch (e) { f = { unit: '', reason: e.message }; }
      if (f.weekly == null) return html + '<p class="hint">' + esc(B.words(f.reason) || 'Link a dish to this supplier item to use it here.') + '</p></section></div>';
      var unit = ' (' + esc(f.unit) + ')', counts = f.weeks + ' week' + (f.weeks === 1 ? '' : 's');
      html += '<p class="hint">You usually sell about ' + esc(amountText(f.weekly, f.unit)) + ' a week, going by ' + (f.weeks === 1 ? 'last week' : 'the last ' + esc(counts)) + '.</p>';
      html += '<p><b>Prep for ' + esc(B.date(form.tomorrow)) + '</b></p>';
      if (f.amount != null) {
        html += '<p>Sales need tomorrow: about ' + esc(amountText(f.amount, f.unit)) + ', from ' + esc(f.datedWeeks) + ' week' + (f.datedWeeks === 1 ? '' : 's') + ' of daily sales.</p>';
      } else html += '<p class="hint">' + esc(B.words(f.reason)) + '</p>';
      html += '<div class="su-form-grid">' + input('expected', (f.amount == null ? 'Sales need tomorrow' : 'Your own sales need, if different') + unit);
      var sections = B.bridge().prepSections();
      html += select('section', 'Prep section', form.section, sections) + input('name', 'Prep item', { max: 160 }) +
        (form.standard && form.standard.minimum != null ? '' : input('minimum', (form.standard ? 'Confirm minimum for this plan' : 'Minimum ready before service, if set') + unit)) +
        input('ready', 'Usable for tomorrow' + unit);
      html += '</div>';
      if (form.section) {
        if (form.standardsBusy) html += '<p class="hint" role="status">Checking prep minimums...</p>';
        else if (form.standardsError) html += '<p class="su-error">' + esc(form.standardsError) + '</p>' + button('sales-plan-standards', 'Try the prep minimums again', attrs);
        else if (form.standard) html += '<p class="hint">Prep minimum: ' + esc(form.standard.name) + ', ' +
          esc(form.standard.minimum == null ? 'Minimum to come' : form.standard.minimum + ' ' + form.standard.unit) + '.</p>';
        else html += '<p class="hint">Check the kitchen minimum for this item. Leave it blank if none is set.</p>';
      }
      html += button('sales-plan-calculate', 'Work out the prep', attrs);
      html += '<div class="su-plan-result" aria-live="polite">';
      if (form.error) html += '<p class="su-error">' + esc(form.error) + '</p>';
      if (form.result) {
        var result = form.result;
        html += '<p><b>' + esc(result.amount ? 'Get ready ' + result.qty : 'Enough ready for service') + '</b></p><p class="hint">' + esc(result.reason) + '</p>';
        if (result.amount) html += button('sales-plan-add', 'Review in Prep', attrs);
      }
      return html + '</div></section></div>';
    }
    function matchStandard() {
      var key = B.units.normaliseName(form.name), matches = (form.standards || []).filter(function (s) {
        return [s.name].concat(s.aliases || []).some(function (n) { return B.units.normaliseName(n) === key; });
      });
      var old = form.standard;
      form.standard = matches.length === 1 ? matches[0] : null;
      form.ambiguous = matches.length > 1;
      if (old !== form.standard) form.minimum = '';
    }
    async function standards() {
      var state = form, section = state.section, token = {};
      state.standardToken = token;
      state.standardsBusy = !!section; state.standards = null; state.standard = null; state.standardsError = ''; state.minimum = '';
      redraw(); if (!section) return;
      try {
        var rows = await B.bridge().prepStandards(section);
        if (form === state && form.standardToken === token && B.active()) { form.standards = rows; matchStandard(); }
      } catch (e) {
        if (form === state && form.standardToken === token) form.standardsError = 'Could not read the prep minimums for this section.';
      } finally {
        if (form === state && form.standardToken === token) { form.standardsBusy = false; redraw(); }
      }
    }
    function change(key, el, changed) {
      if (key === 'rowcoming') {
        var id = el.getAttribute('data-i'), it = B.item(id), cover = B.cover();
        if (!it || !cover || !linked(B.sid(), id)) return;
        askFor(cover).incoming[id] = el.value;
        if (changed) return;
        B.clearSwap();
        var line = el.closest('.su-sales-row'), region = line && line.querySelector('.su-quick-answer');
        if (region) region.innerHTML = quickLine(it);
        return;
      }
      if (!form || form.sid !== B.sid() || !['from','until','expected','incoming','section','name','minimum','ready'].includes(key)) return;
      if (key === 'minimum' && form.standard && form.standard.minimum != null) return;
      if (key === 'section' && !changed) return;
      // Leaving a box the chef typed in changes nothing more: redrawing then would move Use from under the finger
      if (form.mode === 'order' && changed && (key === 'expected' || key === 'incoming') && form[key] === el.value) return;
      form[key] = el.value; form.result = null; form.error = ''; B.clearSwap();
      var result = el.closest('.su-sales-form').querySelector('.su-plan-result'), item = B.item(form.iid);
      // Order from sales answers while the chef types the need or what is coming; the box keeps its focus
      if (form.mode === 'order' && (key === 'expected' || key === 'incoming')) {
        if (result && item) result.innerHTML = answerHTML(item);
        return;
      }
      if (result) result.textContent = '';
      if (key === 'section') { standards(); return; }
      if (changed && key === 'name') matchStandard();
      if (changed && (key === 'from' || key === 'until' || key === 'name')) redraw();
    }
    function orderSuggestion(item) {
      if (!current(item)) {
        // A row's own Use: worked out again at the tap through the same sum, and refused if it is not the one shown
        var was = shown[item.id];
        try { var top = orderFor(item, quickState(item)); if (was && top.amount > 0 && top.qty === was) return top; } catch (e) { /* drawn again below */ }
        B.clearSwap(); redraw(); return null;
      }
      if (form.mode !== 'order' || !form.result) return null;
      try {
        var next = resultFor(item);
        if (next.amount > 0 && next.qty === form.result.qty) return next;
      } catch (e) { form.error = e.message; }
      form.result = null; B.clearSwap(); redraw(); return null;
    }
    async function openRecipe() {
      recipeOpen = !recipeOpen; recipeError = '';
      if (!recipeOpen || recipe) { redraw(); return; }
      recipeLoading = true; redraw();
      try {
        if (!window.LK_SALES_RECIPE_PREP) await B.app.load('js/sales-recipe-prep.js?v=1');
        if (!B.active() || !recipeOpen) return;
        var bridge = B.bridge();
        recipe = window.LK_SALES_RECIPE_PREP.create({ getRecipes: B.app.recipes, sections: bridge.prepSections,
          standards: bridge.prepStandards, addPrep: bridge.prepForTomorrow });
      } catch (e) { recipeError = 'Could not open recipe prep. Close it and try again.'; }
      finally { recipeLoading = false; redraw(); }
    }
    function act(action, id) {
      if (!B.active()) return;
      if (action === 'retry') { reload(); return; }
      if (action === 'archive') {
        index();
        if (weeks && B.available() && B.edit() && (!currentWeek || !currentMatches)) B.archive();
        return;
      }
      if (action === 'recipe' && historyReady()) { openRecipe(); return; }
      var item = B.item(id);
      if (!item || !linked(B.sid(), id)) return;
      if (action === 'ask-none' || action === 'ask-some' || action === 'ask-change') {
        var cover = B.cover();
        if (!cover || cover.placed || !historyReady()) return;
        askFor(cover).mode = action === 'ask-none' ? 'none' : action === 'ask-some' ? 'some' : '';
        B.clearSwap(); redraw();
        var box = '[data-sf="sales-plan-rowcoming"][data-i="' + id + '"]';
        B.focus(action === 'ask-change' ? '[data-su="sales-plan-ask-none"]' : action === 'ask-some' && document.querySelector(box) ? box : '[data-su="sales-plan-ask-change"]');
        return;
      }
      if (action === 'open') {
        form = current(item) ? null : fresh(item, 'order'); B.clearSwap();
        if (form) need();
        redraw();
        if (form) B.focus('#su-plan-title'); return;
      }
      if (!historyReady()) return;
      if (!current(item)) return;
      if (action === 'order' || action === 'prep') {
        if (form.mode !== action) { form = fresh(item, action); B.clearSwap(); redraw(); }
        return;
      }
      if (action === 'standards') { standards(); return; }
      if (form.mode === 'order' && ['days', 'need', 'none', 'type', 'coming'].includes(action)) {
        if (action === 'days') { form.days = true; form.result = null; }
        if (action === 'need') form.need = true;
        if (action === 'none') { form.coming = 'none'; form.incoming = ''; }
        if (action === 'type') form.coming = 'typed';
        if (action === 'coming') { form.coming = ''; form.incoming = ''; }
        B.clearSwap(); redraw();
        B.focus(action === 'days' ? '[data-sf="sales-plan-until"]' : action === 'need' ? '[data-sf="sales-plan-expected"]' : action === 'type' ? '[data-sf="sales-plan-incoming"]' :
          action === 'coming' ? '[data-su="sales-plan-none"][data-i="' + id + '"]' : '.su-sales-row .su-plan-result');
        return;
      }
      if (action !== 'calculate' && action !== 'add') return;
      try {
        form.error = '';
        if (form.ambiguous) throw new Error('More than one prep minimum has this name. Type the prep item’s full name.');
        var next = resultFor(item);
        if (action === 'add' && form.mode === 'prep' && form.result && form.result.qty === next.qty && next.amount > 0) {
          var reason = B.bridge().prepForTomorrow({ sectionId: form.section, name: form.name.trim(), amount: next.amount, unit: next.unit, day: form.tomorrow });
          if (reason) throw new Error(reason);
        }
        form.result = next;
      } catch (e) { form.result = null; form.error = e.message; }
      redraw();
    }
    function recipeAction(el) { if (recipe && recipeOpen && B.active()) Promise.resolve(recipe.act(el.getAttribute('data-recipe-action'))).then(redraw); }
    function recipeChange(el, changed) {
      if (!recipe || !recipeOpen || !B.active() || (el.tagName === 'SELECT') !== changed) return;
      var pending = recipe.change(el.getAttribute('data-recipe-field'), el.value);
      if (changed) Promise.resolve(pending).then(redraw);
      else {
        var result = el.closest('.su-sales-form').querySelector('[data-recipe-result]');
        if (result) result.replaceChildren();
      }
    }
    // While the plan is open the row shows its answer only: today's par top-up button goes (council, 13 Dec 2026)
    function isOpen(id) { return !!form && form.sid === B.sid() && form.iid === id; }
    // A linked row's sales answer takes the par top-up's place, unless the sales cannot answer for this delivery
    function owns(id) {
      var item = B.item(id), f;
      if (!item || !B.available() || !linked(B.sid(), id) || !B.cover() || readError) return false;
      if (!weeks) return reading;
      if (!historyReady()) return false;
      try { f = forecast(item, fresh(item, 'order'), false); } catch (e) { return false; }
      return f.amount != null;
    }
    // The weeks are read once, when a linked row is first counted (one query, at most eight docs; none again after).
    // After a failed read only Try again reads, never the next keystroke
    function counted(id) { if (!readError && B.available() && linked(B.sid(), id) && B.onHand(id)) need(); }
    // A whole list is about to be drawn: its first linked row asks Coming
    function beginRows() { askAt = null; }
    return { reload: reload, need: need, refresh: refresh, reset: reset, panel: panel, row: row, act: act, change: change,
      recipeAction: recipeAction, recipeChange: recipeChange, orderSuggestion: orderSuggestion, isOpen: isOpen,
      owns: owns, counted: counted, beginRows: beginRows };
  }
  window.LK_SUP_PLANNING = { api: 3, create: create };
})();
