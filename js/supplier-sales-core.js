/* Confirmed POS portion links and sales-based supplier suggestions. No reads or writes. */
(function (root, make) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = make(require('./supplier-core.js'));
  else root.LK_SUP_SALES_CORE = make(root.LK_SUP_CORE, root.LK_TIME);
})(typeof window === 'object' ? window : this, function (C, T) {
  'use strict';
  var MAX_ROWS = 1000, MAX_PARTS = 8, MAX_SALES = 1000000, MAX_AMOUNT = 100000;
  var DAY_MS = 86400000;

  function invalid(field, message) {
    var error = new Error(message);
    error.code = 'invalid';
    error.field = field;
    throw error;
  }

  function fields(value, allowed, field) {
    if (!value || typeof value !== 'object' || (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)
      || Object.keys(value).some(function (key) { return allowed.indexOf(key) < 0; })) {
      invalid(field, 'Check the fields for ' + field + '.');
    }
  }

  function sortedKeys(map) { return Array.from(map.keys()).sort(); }
  function nameKey(name) { return C.normaliseName(name); }
  function itemKey(sid, iid) { return sid + ':' + iid; }

  function cleanName(value) {
    if (typeof value !== 'string' || /[\u0000-\u001f\u007f-\u009f]/.test(value)) invalid('name', 'Check the sales item name.');
    var name = value.trim().replace(/\s+/g, ' ');
    if (!name || name.length > 180) invalid('name', 'Use a sales item name of 1 to 180 characters.');
    return name;
  }

  function dateValue(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    var ms = Date.parse(value + 'T00:00:00.000Z');
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value ? ms : NaN;
  }

  function validateReport(report, today) {
    fields(report, ['start', 'end', 'rows'], 'sales report');
    var start = dateValue(report.start), end = dateValue(report.end);
    if (end - start !== 6 * DAY_MS) invalid('dates', 'Choose exactly seven calendar days for the sales report.');
    if (today == null && T) today = T.day();
    if (today != null && !(end <= dateValue(today))) invalid('dates', 'The sales week must end today or earlier.');
    if (!Array.isArray(report.rows) || !report.rows.length || report.rows.length > MAX_ROWS) {
      invalid('rows', 'Use a report with 1 to ' + MAX_ROWS + ' sales rows.');
    }
    var names = new Map();
    for (var row of report.rows) {
      fields(row, ['name', 'qty'], 'sales row');
      var name = cleanName(row.name), key = nameKey(name);
      if (!Number.isFinite(row.qty) || row.qty < 0 || row.qty > MAX_SALES) invalid('qty', 'Check the sales quantity for ' + name + '.');
      if (!names.has(key)) names.set(key, { name: name, counts: [] });
      var entry = names.get(key);
      if (name < entry.name) entry.name = name;
      entry.counts.push(row.qty);
    }
    var rows = sortedKeys(names).map(function (key) {
      var entry = names.get(key);
      var qty = entry.counts.sort(function (a, b) { return a - b; }).reduce(function (sum, count) { return sum + count; }, 0);
      if (qty > MAX_SALES) invalid('qty', 'Check the combined sales quantity for ' + entry.name + '.');
      return { name: entry.name, qty: qty };
    });
    return { start: report.start, end: report.end, rows: rows };
  }

  function catalogKey(item) {
    return JSON.stringify([C.normaliseUnit(item.orderUnit), C.normaliseName(item.pack), item.factor || 0, C.normaliseUnit(item.parUnit)]);
  }

  function cleanId(value) {
    if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(value)) {
      invalid('item', 'Choose a saved supplier item.');
    }
    return value;
  }

  function cleanUnit(value) {
    var unit = C.normaliseUnit(value);
    if (!unit) invalid('unit', 'Confirm both the portion unit and the order unit.');
    return unit;
  }

  function cleanAmount(value, field) {
    if (!Number.isFinite(value) || value < 0.000001 || value >= MAX_AMOUNT) {
      invalid(field, 'Enter a positive amount below ' + MAX_AMOUNT + ' for ' + field + '.');
    }
    return value;
  }

  function sameAmount(a, b) { return Math.abs(a - b) <= Math.max(a, b) * 1e-12; }

  function validateLink(link) {
    fields(link, ['name', 'parts'], 'sales link');
    var name = cleanName(link.name);
    if (!Array.isArray(link.parts) || link.parts.length > MAX_PARTS) {
      invalid('parts', 'Use up to ' + MAX_PARTS + ' supplier items per sales item.');
    }
    var items = new Map();
    for (var part of link.parts) {
      fields(part, ['sid', 'iid', 'amount', 'unit', 'perOrder', 'orderUnit', 'catalogueKey'], 'sales portion');
      var sid = cleanId(part.sid), iid = cleanId(part.iid), key = itemKey(sid, iid);
      if (items.has(key)) invalid('item', 'Combine portions for the same supplier item into one line.');
      var unit = cleanUnit(part.unit), orderUnit = cleanUnit(part.orderUnit);
      var amount = cleanAmount(part.amount, 'portion per sale');
      var known = C.convert(1, orderUnit, unit);
      var perOrder = part.perOrder == null && known !== null ? known : cleanAmount(part.perOrder, 'portion units per order unit');
      if (known !== null && !sameAmount(perOrder, known)) invalid('perOrder', 'The conversion does not match those units.');
      if (typeof part.catalogueKey !== 'string' || !part.catalogueKey || part.catalogueKey.length > 400
        || /[\u0000-\u001f\u007f-\u009f]/.test(part.catalogueKey)) {
        invalid('catalogueKey', 'Confirm the supplier item and its current order details.');
      }
      items.set(key, { sid: sid, iid: iid, amount: amount, unit: unit, perOrder: known === null ? perOrder : known,
        orderUnit: orderUnit, catalogueKey: part.catalogueKey });
    }
    return { name: name, parts: sortedKeys(items).map(function (key) { return items.get(key); }) };
  }

  function checkLinkList(links) {
    if (!Array.isArray(links) || links.length > MAX_ROWS) invalid('links', 'Use up to ' + MAX_ROWS + ' sales links.');
  }

  function validateSales(report, links, today) {
    checkLinkList(links);
    var names = new Map();
    for (var link of links) {
      var linked = validateLink(link), key = nameKey(linked.name);
      if (names.has(key)) invalid('links', 'Confirm just one link for ' + linked.name + '.');
      names.set(key, linked);
    }
    return {
      report: report == null ? null : validateReport(report, today),
      links: sortedKeys(names).map(function (key) { return names.get(key); })
    };
  }

  function catalogueItems(catalogue) {
    var items = new Map();
    for (var supplier of catalogue) {
      for (var item of supplier.items) {
        var key = itemKey(supplier.id, item.id);
        items.set(key, items.has(key) ? null : item);
      }
    }
    return items;
  }

  function checkPart(part, item) {
    if (!item || item.archived) return 'A linked supplier item is missing or archived.';
    if (catalogKey(item) !== part.catalogueKey) return 'A linked item’s pack or conversion changed. Confirm the link again.';
    var orderUnit = C.normaliseUnit(item.orderUnit);
    if (orderUnit && orderUnit !== part.orderUnit) return 'The linked order unit differs from the supplier catalogue.';
    var known = item.factor > 0 ? C.convert(item.factor, item.parUnit, part.unit) : null;
    if (known !== null && !sameAmount(known, part.perOrder)) return 'The linked conversion differs from the supplier catalogue.';
    return '';
  }

  function inspectRow(row, links, items) {
    var matches = links.get(nameKey(row.name));
    var entry = { row: row, link: matches && matches.length === 1 ? matches[0] : undefined, uses: [], reason: '' };
    if (!matches) entry.reason = 'Confirm a portion and supplier item.';
    else if (!entry.link) entry.reason = 'More than one sales link matches. Confirm one link.';
    else {
      try { entry.link = validateLink(entry.link); }
      catch (error) { entry.reason = error.message; return entry; }
      for (var part of entry.link.parts) {
        var key = itemKey(part.sid, part.iid);
        entry.reason = checkPart(part, items.get(key));
        if (entry.reason) break;
        entry.uses.push({ key: key, part: part, total: row.qty * part.amount });
      }
    }
    return entry;
  }

  function quantityBuckets(entries) {
    var items = new Map();
    for (var entry of entries) {
      if (entry.reason) continue;
      for (var use of entry.uses) {
        if (!items.has(use.key)) items.set(use.key, []);
        items.get(use.key).push(use);
      }
    }
    return items;
  }

  function conflicting(uses) {
    var factors = new Map(), orderUnit = uses[0].part.orderUnit;
    return uses.some(function (use) {
      var part = use.part;
      if (part.orderUnit !== orderUnit) return true;
      var unit = part.unit === 'kg' ? 'g' : part.unit === 'L' ? 'ml' : part.unit;
      var factor = C.convert(part.perOrder, part.unit, unit);
      if (!factors.has(unit)) factors.set(unit, factor);
      return !sameAmount(factors.get(unit), factor);
    });
  }

  function displayAmount(amount, unit) { return Number(amount.toPrecision(12)) + ' ' + unit; }

  function makeSuggestion(uses, report) {
    var orderUnit = uses[0].part.orderUnit;
    var step = ['g', 'kg', 'ml', 'L'].indexOf(orderUnit) < 0 ? 1 : 1000;
    var orderAmount = uses.reduce(function (sum, use) { return sum + use.total / use.part.perOrder; }, 0);
    var steps = orderAmount * step;
    // Leave exact boundaries alone when division and addition introduce floating-point noise.
    var amount = Math.max(1, Math.ceil(steps - steps * Number.EPSILON * 8)) / step;
    var qty = amount + ' ' + orderUnit;
    var parsed = C.parseQuantity(qty);
    if (!parsed || parsed.amount !== amount || parsed.unit !== orderUnit) return null;
    var groups = new Map();
    for (var use of uses) {
      var part = use.part;
      if (!groups.has(part.unit)) groups.set(part.unit, { total: 0, perOrder: part.perOrder });
      groups.get(part.unit).total += use.total;
    }
    var usage = sortedKeys(groups).slice(0, 3).map(function (unit) {
      return displayAmount(groups.get(unit).total, unit);
    }).join(' + ');
    if (groups.size > 3) usage += ' and other confirmed portions';
    var reason = 'Matched sales, ' + report.start + ' to ' + report.end + ', used ' + usage + '.';
    if (groups.size === 1) {
      var unit = groups.keys().next().value;
      if (unit !== orderUnit) reason += ' Each order unit contains ' + displayAmount(groups.get(unit).perOrder, unit) + '.';
    }
    if (!sameAmount(amount, orderAmount)) reason += ' Rounded up from ' + displayAmount(orderAmount, orderUnit) + '.';
    return { amount: amount, unit: orderUnit, qty: qty, reason: reason };
  }

  function holdAffected(entries, reasons) {
    for (var entry of entries) {
      if (entry.reason) continue;
      var held = entry.uses.find(function (use) { return reasons.has(use.key); });
      if (held) entry.reason = reasons.get(held.key);
    }
  }

  function suggest(report, links, catalogue) {
    var suggestions = new Map(), review = [];
    if (report == null) return { suggestions: suggestions, review: review };
    var checked = validateReport(report);
    checkLinkList(links);
    var byName = new Map(), items = catalogueItems(catalogue);
    for (var link of links) {
      var key = link && typeof link.name === 'string' ? nameKey(link.name) : '';
      if (!key) continue;
      if (!byName.has(key)) byName.set(key, []);
      byName.get(key).push(link);
    }
    var entries = checked.rows.filter(function (row) { return row.qty > 0; }).map(function (row) {
      return inspectRow(row, byName, items);
    });
    var reasons = new Map();
    quantityBuckets(entries).forEach(function (uses, key) {
      if (conflicting(uses)) reasons.set(key, 'Sales links disagree on a supplier item’s unit or conversion.');
    });
    holdAffected(entries, reasons);
    quantityBuckets(entries).forEach(function (uses, key) {
      if (!makeSuggestion(uses, checked)) reasons.set(key, 'The suggested amount or unit cannot be entered in the order form.');
    });
    holdAffected(entries, reasons);
    quantityBuckets(entries).forEach(function (uses, key) {
      var suggestion = makeSuggestion(uses, checked);
      if (suggestion) suggestions.set(key, suggestion);
    });
    for (var entry of entries) {
      if (!entry.reason) continue;
      var row = { name: entry.row.name, qty: entry.row.qty, reason: entry.reason };
      if (entry.link) row.link = entry.link;
      review.push(row);
    }
    return { suggestions: suggestions, review: review };
  }

  // Weekly rows are still the authoritative totals. Retain detail only if every nonzero
  // sale is accounted for, even when names occur more than once in the export.
  function validateDays(report, days) { return checkedDays(validateReport(report), days); }

  function checkedDays(report, days) {
    if (!Array.isArray(days) || days.length > 7 * MAX_ROWS) invalid('days', 'Use up to seven days of sales detail.');
    if (!days.length) return [];
    var products = new Map(), amounts = new Map();
    report.rows.forEach(function (row) {
      products.set(nameKey(row.name), { name: row.name, qty: row.qty, dated: 0 });
    });
    for (var row of days) {
      fields(row, ['date', 'name', 'qty'], 'dated sales row');
      if (!Number.isFinite(dateValue(row.date)) || row.date < report.start || row.date > report.end) {
        invalid('days', 'A trading date is outside the confirmed sales week.');
      }
      var name = nameKey(cleanName(row.name)), product = products.get(name);
      if (!product || !Number.isFinite(row.qty) || row.qty < 0 || row.qty > MAX_SALES) {
        invalid('days', 'Check the product names and quantities in the daily detail.');
      }
      var dayKey = row.date + ':' + name;
      if (!amounts.has(dayKey)) amounts.set(dayKey, { date: row.date, name: product.name, qty: 0 });
      amounts.get(dayKey).qty += row.qty;
      product.dated += row.qty;
    }
    products.forEach(function (product) {
      if (!sameAmount(product.dated, product.qty)) invalid('days', 'Daily quantities must add up to the weekly sales for ' + product.name + '.');
    });
    return sortedKeys(amounts).map(function (key) { return amounts.get(key); });
  }

  function emptyForecast(reason) {
    return { amount: null, unit: '', orderUnit: '', perOrder: null, weekly: null,
      weeks: 0, datedWeeks: 0, dates: [], source: 'none', reason: reason };
  }

  // A pack link may use pieces, grams or a chef-defined unit. Never translate differently
  // sized pre-cut items by label, or count one confirmed part of a stale multi-part dish.
  function planningPortions(links, catalogue, sid, iid) {
    checkLinkList(links);
    var wanted = itemKey(cleanId(sid), cleanId(iid)), items = catalogueItems(catalogue);
    var byName = new Map(), wantedNames = new Set(), factors = new Map();
    for (var link of links) {
      if (!link || typeof link.name !== 'string') continue;
      var name = nameKey(link.name);
      if (!byName.has(name)) byName.set(name, []);
      byName.get(name).push(link);
      if (Array.isArray(link.parts) && link.parts.some(function (part) { return part && part.sid === sid && part.iid === iid; })) {
        wantedNames.add(name);
      }
    }
    if (!wantedNames.size) return { reason: 'Confirm a sales link for this supplier item first.' };
    var entries = sortedKeys(byName).map(function (name) { return inspectRow({ name: name, qty: 1 }, byName, items); });
    var reasons = new Map();
    quantityBuckets(entries).forEach(function (uses, key) {
      if (conflicting(uses)) reasons.set(key, 'Sales links disagree on a supplier item’s unit or conversion.');
    });
    holdAffected(entries, reasons);
    var first = null;
    for (var entry of entries) {
      if (!wantedNames.has(entry.row.name)) continue;
      if (entry.reason) return { reason: entry.reason };
      var part = entry.uses.find(function (use) { return use.key === wanted; }).part;
      if (!first) first = part;
      var quantity = C.convert(part.amount, part.unit, first.unit);
      var perOrder = C.convert(part.perOrder, part.unit, first.unit);
      if (quantity === null || perOrder === null || !sameAmount(first.perOrder, perOrder)) {
        return { reason: 'Confirm a common portion unit and pack conversion for this item.' };
      }
      factors.set(entry.row.name, quantity);
    }
    return { factors: factors, unit: first.unit, orderUnit: first.orderUnit, perOrder: first.perOrder };
  }

  function measured(amount) { return Number.isFinite(amount) && amount >= 0 && amount < MAX_AMOUNT; }

  // Validate and index an opt-in read once. The opaque snapshot has no private fields to
  // persist, and expires with the planner. Raw arrays still work for one-off callers.
  var historySnapshots = new WeakMap();
  function prepareHistory(weeks) {
    if (historySnapshots.has(weeks)) return weeks;
    if (!Array.isArray(weeks)) invalid('weeks', 'Check the approved planning weeks.');
    var byStart = new Map();
    for (var week of weeks) {
      var report = validateReport(week.report), totals = new Map(), days = new Map();
      report.rows.forEach(function (row) { totals.set(nameKey(row.name), row.qty); });
      for (var row of checkedDays(report, week.days || [])) {
        var weekday = new Date(dateValue(row.date)).getUTCDay();
        if (!days.has(weekday)) days.set(weekday, new Map());
        days.get(weekday).set(nameKey(row.name), row.qty);
      }
      byStart.set(report.start, { start: report.start, end: report.end, totals: totals, days: days });
    }
    var snapshot = Object.freeze({});
    historySnapshots.set(snapshot, sortedKeys(byStart).map(function (start) { return byStart.get(start); }));
    return snapshot;
  }

  function itemTotal(counts, factors) {
    var total = null; // Keep a missing item distinct from an explicit zero.
    factors.forEach(function (factor, name) {
      if (counts.has(name)) total = (total || 0) + counts.get(name) * factor;
    });
    return total;
  }

  function sampleForecast(weeks, factors, start, end) {
    var result = emptyForecast('No earlier approved sales week contains this item.');
    var from = dateValue(start), until = dateValue(end);
    if (!Number.isFinite(from) || !Number.isFinite(until) || until < from || until - from > 365 * DAY_MS) {
      result.reason = 'Choose a planning period of one to 366 days.';
      return result;
    }
    // A corrected week supersedes its predecessor. Overlapping periods from different
    // uploads must be resolved before their days can count as independent history.
    var periods = historySnapshots.get(prepareHistory(weeks));
    var lastEnd = '', sum = 0, samples = new Map(), neededWeekdays = new Set();
    for (var dateMs = from; dateMs <= until && neededWeekdays.size < 7; dateMs += DAY_MS) {
      neededWeekdays.add(new Date(dateMs).getUTCDay());
    }
    for (var period of periods) {
      if (period.end >= start) continue;
      if (lastEnd >= period.start) return emptyForecast('Two approved weeks overlap. Check their trading dates.');
      lastEnd = period.end;
      var weekly = itemTotal(period.totals, factors);
      if (weekly === null) continue;
      result.weeks++;
      sum += weekly;
      var contributed = false;
      period.days.forEach(function (counts, weekday) {
        if (!neededWeekdays.has(weekday)) return;
        // A zero is evidence only on a trading date actually present in a reconciled export.
        var amount = itemTotal(counts, factors) || 0;
        if (!samples.has(weekday)) samples.set(weekday, { count: 0, total: 0 });
        var sample = samples.get(weekday);
        sample.count++;
        sample.total += amount;
        contributed = true;
      });
      if (contributed) result.datedWeeks++;
    }
    if (!result.weeks) return result;
    result.weekly = sum / result.weeks;
    result.source = 'weekly';
    var horizon = [], total = 0;
    for (var when = from; when <= until; when += DAY_MS) {
      var calendar = new Date(when), sample = samples.get(calendar.getUTCDay());
      if (!sample) {
        result.reason = 'Weekly demand is available. Enter an expected count for this period, or import matching trading dates.';
        return result;
      }
      var amount = sample.total / sample.count;
      horizon.push({ date: calendar.toISOString().slice(0, 10), amount: amount });
      total += amount;
    }
    result.amount = total;
    result.dates = horizon;
    result.source = 'daily';
    result.reason = 'Average sales for the matching weekdays in approved reports.';
    return result;
  }

  function productForecast(weeks, productName, start, end) {
    var name = nameKey(cleanName(productName));
    var result = sampleForecast(weeks, new Map([[name, 1]]), start, end);
    result.unit = 'pieces';
    return result;
  }

  function forecast(weeks, links, catalogue, options) {
    var portions = planningPortions(links, catalogue, options.sid, options.iid);
    if (portions.reason) return emptyForecast(portions.reason);
    var result = sampleForecast(weeks, portions.factors, options.start, options.end);
    result.unit = portions.unit;
    result.perOrder = portions.perOrder;
    result.orderUnit = portions.orderUnit;
    if (options.allocation != null && result.weeks) {
      if (!measured(options.allocation)) invalid('allocation', 'Enter an expected quantity from zero to below 100,000.');
      result.amount = options.allocation;
      result.source = 'allocation';
      result.dates = [];
      result.reason = 'Chef-entered demand for the selected period.';
    }
    return result;
  }

  function quantityInUnit(value, unit) {
    if (measured(value)) return value;
    if (!value || !measured(value.amount)) return null;
    return C.convert(value.amount, value.unit, unit);
  }

  function roundedTopUp(amount, unit, reason) {
    var scale = ['g', 'kg', 'ml', 'L'].indexOf(unit) >= 0 ? 1000 : 1;
    var steps = amount * scale;
    var rounded = Math.ceil(steps - steps * Number.EPSILON * 8) / scale;
    if (!measured(rounded)) return null;
    var qty = rounded + ' ' + unit;
    if (rounded > 0 && !C.parseQuantity(qty)) return null;
    if (rounded !== amount && !sameAmount(rounded, amount)) reason += ' Rounded up to ' + qty + '.';
    return { amount: rounded, unit: unit, qty: qty, reason: reason };
  }

  function prepTopUp(demand, onHand, minimum) {
    if (!demand || !Number.isFinite(demand.amount) || demand.amount < 0 || !demand.unit) return null;
    var usable = quantityInUnit(onHand, demand.unit);
    var floor = quantityInUnit(minimum === undefined ? 0 : minimum, demand.unit);
    if (usable === null || floor === null) return null;
    var target = Math.max(demand.amount, floor);
    var reason = 'Target ' + displayAmount(target, demand.unit) + ', usable ' + displayAmount(usable, demand.unit) + '.';
    return roundedTopUp(Math.max(0, target - usable), demand.unit, reason);
  }

  function orderTopUp(demand, onHand, dueIn) {
    if (!demand || !Number.isFinite(demand.amount) || demand.amount < 0 || !(demand.perOrder > 0) || !demand.orderUnit) return null;
    var usable = quantityInUnit(onHand, demand.unit), incoming = quantityInUnit(dueIn, demand.unit);
    if (usable === null || incoming === null) return null;
    var need = Math.max(0, demand.amount - usable - incoming);
    var reason = 'Demand ' + displayAmount(demand.amount, demand.unit) + ', usable ' + displayAmount(usable, demand.unit)
      + ', due in ' + displayAmount(incoming, demand.unit) + '. Each order unit contains ' + displayAmount(demand.perOrder, demand.unit) + '.';
    return roundedTopUp(need / demand.perOrder, demand.orderUnit, reason);
  }

  return { API: 1, nameKey: nameKey, itemKey: itemKey, catalogKey: catalogKey, validateReport: validateReport,
    validateLink: validateLink, validateSales: validateSales, suggest: suggest, validateDays: validateDays,
    prepareHistory: prepareHistory, productForecast: productForecast, forecast: forecast, prepTopUp: prepTopUp, orderTopUp: orderTopUp };
});
