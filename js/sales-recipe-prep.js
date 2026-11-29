/* A chef confirms which reported dishes use a prepared component. All choices live in the open planner. */
(function (root) {
  'use strict';

  function create(adapter) {
    var esc = root.LK_APP.esc, core = root.LK_SUP_SALES_CORE, units = root.LK_SUP_CORE;
    var state, weeks, samples, products, day, readVersion = 0;

    function reset() {
      readVersion++;
      state = { product: '', recipe: '', ingredient: '', component: '', unit: '', uses: [], section: '',
        ready: '', minimum: '', standard: null, checking: false, readFailed: false, confirmMinimum: false, result: null, message: '' };
      weeks = null; samples = null; products = null; day = '';
    }
    reset();

    function recipes() { return adapter.getRecipes() || []; }
    function card(id) { return recipes().find(function (r) { return r.id === id; }); }
    function names() {
      if (products) return products;
      var seen = new Map();
      (weeks || []).forEach(function (week) { week.report.rows.forEach(function (row) {
        var key = core.nameKey(row.name);
        if (!seen.has(key)) seen.set(key, row.name);
      }); });
      products = Array.from(seen.values()).sort(function (a, b) { return a.localeCompare(b); });
      return products;
    }
    function dishes() { return recipes().filter(function (r) {
      return r.id && r.name && r.kind !== 'batch' && r.kind !== 'component' && Array.isArray(r.ingredients);
    }); }
    function fixedParts(dish) {
      if (!dish || !Array.isArray(dish.ingredients)) return [];
      return dish.ingredients.flatMap(function (part, index) {
        var linked = part.link && card(part.link), portion = root.LK_AMT.parse(part.q);
        if (!linked || !['batch', 'component'].includes(linked.kind) || !portion || !portion.u) return [];
        if (/\b(choice|optional|either|instead|costed|or)\b/i.test((part.note || '') + ' ' + (part.name || ''))) return [];
        if (dish.ingredients.filter(function (p) { return p.link === part.link; }).length !== 1) return [];
        return [{ index: String(index), id: linked.id, name: linked.name, amount: portion.n, unit: portion.u }];
      });
    }
    function selectedPart() {
      return fixedParts(card(state.recipe)).find(function (part) { return part.index === state.ingredient; });
    }
    function number(value) {
      if (!/^\d+(?:\.\d+)?$/.test(String(value).trim())) return null;
      var n = Number(value);
      return n <= 1000000 ? n : null;
    }
    function cleanNumber(value) { return String(Number(value.toFixed(3))); }
    function field(name, label, value) {
      return '<label class="field"><span class="label">' + esc(label) + '</span><input class="search" type="text" inputmode="decimal" data-recipe-field="' + esc(name) +
        '" value="' + esc(value) + '"></label>';
    }
    function select(name, label, current, options) {
      return '<label class="field"><span class="label">' + esc(label) + '</span><select class="search" data-recipe-field="' + esc(name) + '"><option value="">Choose</option>' +
        options.map(function (o) { return '<option value="' + esc(o.value) + '"' +
          (o.value === current ? ' selected' : '') + '>' + esc(o.text) + '</option>'; }).join('') + '</select></label>';
    }
    function button(action, label) {
      return '<button type="button" class="btn" data-su="recipe-plan-action" data-recipe-action="' + esc(action) + '">' + esc(label) + '</button>';
    }
    async function loadMinimum() {
      var token = ++readVersion;
      state.standard = null; state.minimum = ''; state.checking = false; state.readFailed = false; state.confirmMinimum = false;
      if (!state.section || !state.component) return;
      state.checking = true;
      try {
        var list = await adapter.standards(state.section);
        if (readVersion !== token) return;
        var target = card(state.component);
        if (!target) return;
        var matches = list.filter(function (row) {
          return row.recipe === target.id || [row.name].concat(row.aliases || []).some(function (s) {
            return core.nameKey(s) === core.nameKey(target.name);
          });
        });
        if (matches.length === 1 && matches[0].minimum != null) {
          var n = units.convert(matches[0].minimum, matches[0].unit, state.unit);
          if (n !== null) state.standard = n;
          else {
            state.confirmMinimum = true;
            state.message = 'Check the section minimum in ' + matches[0].unit + ' and confirm its amount in ' + state.unit + '.';
          }
        } else if (matches.length === 1) {
          state.confirmMinimum = true;
          state.message = 'This standard has no confirmed minimum yet. Enter a minimum for this plan or confirm 0.';
        } else if (matches.length > 1) {
          state.confirmMinimum = true;
          state.message = 'Several section standards match. Confirm the applicable minimum.';
        }
      } catch (e) {
        if (readVersion === token) {
          state.readFailed = true; state.confirmMinimum = true; state.message = 'The section minimum could not be checked. Retry or confirm the minimum yourself.';
        }
      } finally { if (readVersion === token) state.checking = false; }
    }
    function change(fieldName, value) {
      state.message = ''; state.result = null;
      if (fieldName === 'section') {
        state.section = value;
        return loadMinimum();
      }
      if (fieldName === 'product') {
        state.product = value; state.ingredient = '';
        var exact = dishes().filter(function (r) { return [r.name, r.avc].some(function (name) {
          return name && core.nameKey(name) === core.nameKey(value);
        }); });
        state.recipe = exact.length === 1 ? exact[0].id : '';
      } else if (fieldName === 'recipe') { state.recipe = value; state.ingredient = ''; }
      else if (fieldName === 'ingredient') state.ingredient = value;
      else if (fieldName === 'ready' || fieldName === 'minimum') state[fieldName] = value;
      else if (/^count-\d+$/.test(fieldName)) {
        var use = state.uses[Number(fieldName.slice(6))];
        if (use) use.override = value;
      }
    }
    function calculate() {
      if (!state.uses.length || !card(state.component)) throw Error('Include a dish and its recipe component first.');
      if (!state.section) throw Error('Choose a section to check the minimum ready before service.');
      if (state.checking) throw Error('Wait for the section minimum.');
      var ready = number(state.ready);
      if (ready === null) throw Error('Enter the amount that will still be usable tomorrow. Enter 0 if there is none.');
      var minimum = state.standard;
      if (minimum === null) {
        minimum = state.minimum.trim() ? number(state.minimum) : (state.confirmMinimum ? null : 0);
        if (minimum === null) throw Error('Confirm a numeric minimum or retry the section check.');
      }
      var demand = 0;
      state.uses.forEach(function (use) {
        var part = fixedParts(card(use.recipe)).find(function (p) { return p.id === state.component; });
        if (!part || part.amount !== use.portion || part.unit !== use.unit) throw Error('A recipe changed. Remove and confirm that dish again.');
        var count = use.override.trim() ? number(use.override) : core.productForecast(samples, use.product, day, day).amount;
        if (count == null || !Number.isFinite(count)) throw Error('Enter expected sales for ' + use.product + ' on the selected day.');
        var qty = units.convert(count * part.amount, part.unit, state.unit);
        if (qty === null) throw Error('The ingredient units need a confirmed conversion.');
        demand += qty;
      });
      var top = core.prepTopUp({amount:demand,unit:state.unit}, ready, minimum);
      if (!top) throw Error('Check the component amount and unit.');
      return { amount: top.amount, unit: top.unit, demand: demand, minimum: minimum, ready: ready };
    }
    async function act(action) {
      state.message = '';
      try {
        if (action === 'include') {
          var part = selectedPart();
          if (!names().includes(state.product) || !part) throw Error('Choose the sales item, dish and fixed component it uses.');
          if (state.uses.some(function (use) { return core.nameKey(use.product) === core.nameKey(state.product); }))
            throw Error('That sales item is already included.');
          if (state.uses.length && (state.component !== part.id || units.convert(part.amount, part.unit, state.unit) === null))
            throw Error('Choose the same component in compatible units for each included dish.');
          state.component = part.id;
          if (!state.uses.length) state.unit = part.unit;
          state.uses.push({ product: state.product, recipe: state.recipe, portion: part.amount, unit: part.unit, override: '' });
          state.product = ''; state.recipe = ''; state.ingredient = ''; state.result = null;
          return;
        }
        if (action.startsWith('remove-')) {
          state.uses.splice(Number(action.slice(7)),1); state.result = null;
          if (!state.uses.length) {
            var priorWeeks = weeks, priorSamples = samples, priorDay = day;
            reset(); weeks = priorWeeks; samples = priorSamples; day = priorDay;
          }
          return;
        }
        if (action === 'retry') return loadMinimum();
        if (action === 'calculate') { state.result = calculate(); return; }
        if (action === 'add') {
          var current = calculate();
          if (!state.result || JSON.stringify(current) !== JSON.stringify(state.result)) {
            state.result = current; throw Error('Review the updated amount before opening Prep.');
          }
          if (!current.amount || !state.section) throw Error('Choose a section and a positive top-up to open Prep.');
          var reason = adapter.addPrep({ sectionId: state.section, name: card(state.component).name,
            amount: current.amount, unit: current.unit, day: day });
          if (reason) throw Error(reason);
        }
      } catch (error) { state.message = error.message || 'Check the recipe plan.'; }
    }
    function html(history, tomorrow, prepared) {
      if (day && tomorrow !== day) reset();
      if (history !== weeks || prepared && prepared !== samples) {
        weeks = history || []; products = null;
        samples = prepared || (core.prepareHistory ? core.prepareHistory(weeks) : weeks);
        state.result = null;
      }
      day = tomorrow;
      var target = card(state.component), dish = card(state.recipe), parts = fixedParts(dish).filter(function (p) {
        return !state.component || state.component === p.id;
      });
      var form = select('product','Sales item',state.product,names().map(function (name) { return {value:name,text:name}; }));
      if (state.product) form += select('recipe','Dish served',state.recipe,dishes().map(function (r) {return {value:r.id,text:r.name};}));
      if (dish) form += parts.length ? select('ingredient','Prepared component per sale',state.ingredient,parts.map(function (p) {
        return {value:p.index,text:p.name + ', ' + p.amount + ' ' + p.unit};
      })) + button('include','Include dish') : '<p class="hint">No fixed linked component in this dish matches this plan.</p>';
      if (target && state.uses.length) {
        form += '<h4>' + esc(target.name) + '</h4>' + state.uses.map(function (use,i) {
          var forecast = core.productForecast(samples,use.product,day,day);
          var estimate = forecast.amount == null ? 'Enter tomorrow’s expected sales' : 'Expected tomorrow: ' + cleanNumber(forecast.amount);
          return '<div><p>' + esc(use.product + ' × ' + use.portion + ' ' + use.unit + ' per sale') + '</p>' +
            '<p class="hint">' + esc(estimate + (forecast.weekly == null ? '' : '. Weekly average ' + cleanNumber(forecast.weekly))) + '</p>' +
            field('count-'+i,'Expected sales for tomorrow' + (forecast.amount == null ? '' : ' override (optional)'),use.override) +
            button('remove-'+i,'Remove ' + use.product) + '</div>';
        }).join('');
        form += select('section','Prep section',state.section,adapter.sections().map(function (s) {return {value:s.id,text:s.name};})) +
          field('ready','Usable tomorrow ('+state.unit+')',state.ready);
        if (state.checking) form += '<p class="hint">Checking section minimum…</p>';
        else if (state.standard !== null) form += '<p>Section minimum: ' + esc(cleanNumber(state.standard)+' '+state.unit) + '</p>';
        else form += field('minimum','Confirmed minimum ('+state.unit+')' + (state.confirmMinimum ? ' (required)' : ' (if set)'),state.minimum);
        if (state.readFailed) form += button('retry','Retry minimum');
        if (target.yield) form += '<p class="hint">Recipe yield: ' + esc(target.yield) + '</p>';
        form += button('calculate','Calculate amount to make');
      }
      form += '<div data-recipe-result aria-live="polite">';
      if (state.result) {
        var r = state.result;
        form += '<p role="status"><strong>' + esc(r.amount ? 'Make '+r.amount+' '+r.unit : 'Enough ready for tomorrow') +
          '</strong><br>' + esc('Expected '+cleanNumber(r.demand)+' '+r.unit+', minimum '+cleanNumber(r.minimum)+', usable '+cleanNumber(r.ready)+'.') + '</p>';
        if (r.amount > 0 && state.section) form += button('add','Review in Prep');
      }
      if (state.message) form += '<p role="status">' + esc(state.message) + '</p>';
      return '<section class="su-sales-form" aria-label="Recipe prep"><h3>Recipe prep for tomorrow</h3>' +
        '<p class="hint">Include each sales item that uses this component. Confirm the fixed portion on its dish card.</p>' + form + '</div></section>';
    }
    return { html: html, change: change, act: act, reset: reset };
  }
  root.LK_SALES_RECIPE_PREP = { api: 1, create: create };
})(window);
