/* Sales planning on the supplier sheet (live for every chef since 1 Dec 2026). Inputs and calculated quantities
   live only in this person's supplier session. */
(function () {
  'use strict';

  function create(B) {
    var weeks = null, prepared = null, reading = false, readError = '', sequence = 0, form = null;
    var indexedSales = null, indexedWeeks = null, currentWeek = null, currentMatches = false, linkedItems = new Set();
    var recipe = null, recipeOpen = false, recipeError = '', recipeLoading = false;
    var esc = B.esc, button = B.button, field = B.field, core = B.core;

    function redraw() { if (B.active()) B.draw(); }
    function reset() {
      sequence++; weeks = null; prepared = null; form = null; reading = false; recipeOpen = false;
      if (recipe) recipe.reset();
      recipe = null; indexedSales = null; indexedWeeks = null; currentWeek = null; linkedItems.clear();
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
      if (reading) return '<p class="hint" role="status">Reading the last eight planning weeks...</p>';
      if (readError) return '<p class="su-error" role="alert">' + esc(readError) + '</p>' + button('sales-plan-retry', 'Try reading weeks again');
      if (!weeks) return '';
      index();
      var latest = B.sales(), mismatch = !!currentWeek && !currentMatches;
      var count = weeks.length, dated = weeks.filter(function (w) { return w.days.length; }).length;
      var text = count ? count + ' planning week' + (count === 1 ? '' : 's') + ' · ' + dated + ' with trading dates.' : 'No planning weeks saved yet.';
      var html = '<p class="hint">' + esc(text) + (!count && !B.edit() ? ' The head chef adds the week in Sales links.' : '') + '</p>';
      if (preview) return html + '<p class="hint">Saving includes this report in the planning history.</p>';
      if (mismatch) html += '<p class="su-error">The current sales report has been corrected. Update its planning week to use suggestions.</p>';
      if (latest && latest.report && (!currentWeek || mismatch) && B.edit()) {
        html += button('sales-plan-archive', 'Include current weekly totals') + '<p class="hint">For daily forecasts, import a report with trading dates.</p>';
      }
      if (!historyReady()) return html;
      html += '<p class="hint">Choose Plan order or prep beside a linked supplier item. For pre-cut steaks, use Sales links to confirm each cut and size in pieces.</p>' +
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
      return { sid: B.sid(), iid: item.id, mode: mode, today: B.day(), tomorrow: tomorrow(),
        from: B.day(), until: '', expected: '', stock: '', incoming: '', ready: '', minimum: '', section: '', name: item.name,
        standard: null, standards: null, standardsError: '', standardsBusy: false,
        result: null, error: '' };
    }
    function current(item) { return form && item && form.sid === B.sid() && form.iid === item.id; }
    function forecast(item, state, includeOverride) {
      var sales = B.sales(), until = state.mode === 'prep' ? state.tomorrow : state.until || state.from;
      return core.forecast(prepared, sales.links, B.items(), { sid: state.sid, iid: item.id,
        start: state.mode === 'prep' ? state.tomorrow : state.from, end: until,
        allocation: includeOverride && state.expected.trim() ? number(state.expected, 'expected demand') : undefined });
    }
    function number(value, name) {
      if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(String(value).trim()) || !Number.isFinite(Number(value))) {
        throw new Error('Enter ' + name + ' as a number, including zero when there is none.');
      }
      return Number(value);
    }
    function minimumInUnit(state, unit) {
      var saved = state.standard;
      if (!saved) return state.minimum.trim() ? number(state.minimum, 'the minimum') : 0;
      if (saved.minimum === null) return number(state.minimum, 'the confirmed minimum');
      var converted = B.units.convert(saved.minimum, saved.unit, unit);
      if (converted == null) throw new Error('The section minimum uses a different unit. Confirm the portion unit in Sales links.');
      return converted;
    }
    function resultFor(item) {
      if (!current(item) || !historyReady()) throw new Error('Refresh the sales plan and try again.');
      if (form.today !== B.day()) throw new Error('The kitchen day changed. Close this plan and open it again.');
      var prep = form.mode === 'prep';
      if (!prep && (!form.from || !form.until || form.from < form.today || form.until < form.from)) throw new Error('Choose the first and last service days to cover, from today onwards.');
      var projected = forecast(item, form, true);
      if (projected.amount == null) throw new Error(projected.reason || 'Enter expected demand for this period using the weekly figures.');
      var top;
      if (prep) {
        if (!form.section || !form.name.trim()) throw new Error('Choose a section and enter the prep item.');
        if (form.standardsBusy || form.standardsError) throw new Error('Wait for the section minimums or retry the read.');
        top = core.prepTopUp(projected, number(form.ready, 'usable stock'), minimumInUnit(form, projected.unit));
      } else {
        top = core.orderTopUp(projected, number(form.stock, 'usable stock'), number(form.incoming, 'incoming stock'));
      }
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
    function row(item) {
      if (!B.available() || !linked(B.sid(), item.id)) return '';
      var attrs = ' data-i="' + esc(item.id) + '"', opened = current(item);
      var html = '<div class="su-sales-row">' + button('sales-plan-open', opened ? 'Close item plan' : 'Plan order or prep',
        attrs + ' aria-label="' + esc((opened ? 'Close plan for ' : 'Plan order or prep for ') + item.name) + '" aria-expanded="' + !!opened + '"');
      if (!opened) return html + '</div>';
      // The weeks are read on the first open: say so, or what is missing, inside the plan.
      if (!historyReady()) return html + '<section class="su-sales-form su-sales-explain" aria-label="Plan ' + esc(item.name) + '">' +
        '<h3 tabindex="-1" id="su-plan-title">' + esc(item.name) + '</h3>' + panel(false) + '</section></div>';
      var prep = form.mode === 'prep', f;
      try { f = forecast(item, form, false); }
      catch (e) { f = { unit: '', reason: e.message }; }
      html += '<section class="su-sales-form su-sales-explain" aria-label="Plan ' + esc(item.name) + '">' +
        '<h3 tabindex="-1" id="su-plan-title">' + esc(item.name) + '</h3>' +
        '<div class="chips">' + button('sales-plan-order', 'Supplier order', attrs + ' aria-pressed="' + !prep + '"') +
        button('sales-plan-prep', 'Tomorrow’s prep', attrs + ' aria-pressed="' + prep + '"') + '</div>';
      if (!prep) html += '<div class="su-form-grid">' + input('from', 'First service day to cover', { type: 'date' }) + input('until', 'Last service day to cover, inclusive', { type: 'date' }) + '</div>';
      if (f.weekly == null) return html + '<p class="hint">' + esc(f.reason || 'Confirm this item’s sales links to use it in planning.') + '</p></section></div>';
      var unit = ' (' + esc(f.unit) + ')', counts = f.weeks + ' week' + (f.weeks === 1 ? '' : 's');
      html += '<p class="hint">Weekly average ' + esc(Number(f.weekly.toFixed(3))) + ' ' + esc(f.unit) + ' across ' + esc(counts) + '.</p>';
      if (prep) html += '<p><b>Prep for ' + esc(B.date(form.tomorrow)) + '</b></p>';
      if (f.amount != null && (prep || form.until)) {
        html += '<p>Expected demand: ' + esc(Number(f.amount.toFixed(3))) + ' ' + esc(f.unit) + ' using ' + esc(f.datedWeeks) + ' dated week' + (f.datedWeeks === 1 ? '' : 's') + '.</p>';
      } else if (f.amount == null) html += '<p class="hint">' + esc(f.reason) + '</p>';
      html += '<div class="su-form-grid">' + input('expected', (f.amount == null ? 'Expected demand' : 'Adjust expected demand, optional') + unit);
      if (prep) {
        var sections = B.bridge().prepSections();
        html += select('section', 'Prep section', form.section, sections) + input('name', 'Prep item', { max: 160 }) +
          (form.standard && form.standard.minimum != null ? '' : input('minimum', (form.standard ? 'Confirm minimum for this plan' : 'Minimum ready before service, if set') + unit)) +
          input('ready', 'Usable for tomorrow' + unit);
      } else html += input('stock', 'Usable on hand' + unit) + input('incoming', 'Incoming in time for these services' + unit);
      html += '</div>';
      if (prep && form.section) {
        if (form.standardsBusy) html += '<p class="hint" role="status">Checking section minimums...</p>';
        else if (form.standardsError) html += '<p class="su-error">' + esc(form.standardsError) + '</p>' + button('sales-plan-standards', 'Retry section minimums', attrs);
        else if (form.standard) html += '<p class="hint">Section standard: ' + esc(form.standard.name) + ' · ' +
          esc(form.standard.minimum == null ? 'Minimum to come' : form.standard.minimum + ' ' + form.standard.unit) + '.</p>';
        else html += '<p class="hint">Check the kitchen minimum for this item. Leave it blank if none is set.</p>';
      }
      html += button('sales-plan-calculate', prep ? 'Calculate prep' : 'Calculate order', attrs);
      html += '<div class="su-plan-result" aria-live="polite">';
      if (form.error) html += '<p class="su-error">' + esc(form.error) + '</p>';
      if (form.result) {
        var result = form.result;
        html += '<p><b>' + esc(result.amount ? (prep ? 'Get ready ' : 'Order ') + result.qty : prep ? 'Enough ready for service' : 'Enough stock for this period') +
          '</b></p><p class="hint">' + esc(result.reason) + '</p>';
        if (result.amount) html += button(prep ? 'sales-plan-add' : 'sales-plan-use', prep ? 'Review in Prep' : 'Use in draft', attrs);
        var swap = B.swap(), saved = B.draftText(item.id);
        if (swap && swap.id === core.itemKey(B.sid(), item.id) && swap.saved === saved && swap.qty === result.qty) {
          html += '<div class="su-confirm su-sales-replace"><p>Replace your existing draft for ' + esc(item.name) + '?</p>' +
            button('sales-plan-keep', 'Keep ' + esc(saved), attrs) + button('sales-plan-replace', 'Replace with ' + esc(result.qty), attrs, true) + '</div>';
        }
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
        if (form === state && form.standardToken === token) form.standardsError = 'Could not read the prep standards for this section.';
      } finally {
        if (form === state && form.standardToken === token) { form.standardsBusy = false; redraw(); }
      }
    }
    function change(key, el, changed) {
      if (!form || form.sid !== B.sid() || !['from','until','expected','stock','incoming','section','name','minimum','ready'].includes(key)) return;
      if (key === 'minimum' && form.standard && form.standard.minimum != null) return;
      if (key === 'section' && !changed) return;
      form[key] = el.value; form.result = null; form.error = ''; B.clearSwap();
      var result = el.closest('.su-sales-form').querySelector('.su-plan-result');
      if (result) result.textContent = '';
      if (key === 'section') { standards(); return; }
      if (changed && key === 'name') matchStandard();
      if (changed && (key === 'from' || key === 'until' || key === 'name')) redraw();
    }
    function orderSuggestion(item) {
      if (!current(item) || form.mode !== 'order' || !form.result) return null;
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
      if (action !== 'calculate' && action !== 'add') return;
      try {
        form.error = '';
        if (form.ambiguous) throw new Error('Several section standards match this name. Use a unique prep item.');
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
    return { reload: reload, need: need, refresh: refresh, reset: reset, panel: panel, row: row, act: act, change: change,
      recipeAction: recipeAction, recipeChange: recipeChange, orderSuggestion: orderSuggestion };
  }
  window.LK_SUP_PLANNING = { create: create };
})();
