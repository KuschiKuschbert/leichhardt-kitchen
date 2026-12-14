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

  /* A row's On hand count ({ amount, unit }, in the unit the chef counted in) in a forecast's portion unit: 1.5 kg is
     1500 g; a count in the order unit uses the link's pack size (2 cases of 3000 g is 6000 g). null: the units do not
     go together, so the chef is asked, never given 0. */
  function countIn(count, demand) {
    if (!count || !measured(count.amount) || !demand || !demand.unit) return null;
    var same = C.convert(count.amount, count.unit, demand.unit);
    if (same !== null) return same;
    if (demand.perOrder > 0 && demand.orderUnit && C.normaliseUnit(count.unit) === C.normaliseUnit(demand.orderUnit)) return count.amount * demand.perOrder;
    return null;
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

  /* The protein order workbook's Portion Map (council, 1 Dec 2026). The chef matches each order item to a catalogue item
     once; a re-import offers the item that confirmed links already use. Nothing is kept beyond the links themselves. */
  function words(text) {
    return C.normaliseName(text).split(/[^a-z0-9]+/).filter(Boolean).map(function (w) { return w.replace(/^(\d+)(?:gm|g|grams?)$/, '$1'); });
  }
  // Words that say nothing about which item it is
  var PLAIN_WORDS = ['supplier', 'product', 'confirm', 'item', 'items', 'each', 'pack', 'case', 'carton', 'bag', 'box', 'the', 'and', 'for', 'with'];
  /* A name match only when every word of the chef's name is in the catalogue item's name (2 points each), and no size
     disagrees: 500gm Rump never matches a 250 g rump, Lamb Mince never matches a lamb shoulder. A size that agrees adds 1.
     0 means no suggestion: the chef chooses. */
  function nameScore(orderItem, item) {
    var have = words(item.name + ' ' + (item.aliases || []).join(' '));
    var mine = words(orderItem), named = mine.filter(function (w) { return !/^\d+$/.test(w) && w.length > 2 && PLAIN_WORDS.indexOf(w) < 0; });
    if (!named.length || named.some(function (w) { return have.indexOf(w) < 0; })) return 0;
    var sizes = mine.filter(function (w) { return /^\d+$/.test(w); });
    var theirs = have.map(function (h) { var m = /^(\d+)/.exec(h); return m ? m[1] : null; }).filter(Boolean);
    var agree = sizes.filter(function (n) { return theirs.indexOf(n) >= 0; }).length;
    if (sizes.length && theirs.length && !agree) return 0;
    return named.length * 2 + agree;
  }
  // How many words of a line's note are in the item's name: only to tell apart two items its name names as well
  function noteScore(note, item) {
    var have = words(item.name + ' ' + (item.aliases || []).join(' '));
    return words(note).filter(function (w) { return !/^\d+$/.test(w) && w.length > 2 && PLAIN_WORDS.indexOf(w) < 0 && have.indexOf(w) >= 0; }).length;
  }
  // The workbook marks an order item it has not settled yet: never matched by name
  function unsettled(name) { return /\bto confirm\b/i.test(name); }
  function activeItems(catalogue) {
    var list = [];
    (catalogue || []).forEach(function (supplier) {
      (supplier.items || []).forEach(function (item) { if (!item.archived) list.push({ sid: supplier.id, supplier: supplier.name, item: item }); });
    });
    return list;
  }
  // For each order item: the catalogue item confirmed links already use for its products, else one clear name match
  function portionSuggestions(map, links, catalogue) {
    var byName = new Map((links || []).map(function (l) { return [nameKey(l.name), l]; })), all = activeItems(catalogue), out = new Map();
    var groups = new Map();
    (map.rows || []).forEach(function (row) {
      var k = nameKey(row.item);
      if (!groups.has(k)) groups.set(k, { name: row.item, names: [] });
      groups.get(k).names.push(row.name);
    });
    groups.forEach(function (group, k) {
      var used = new Set(), perOrder = null;
      group.names.forEach(function (name) {
        var link = byName.get(nameKey(name));
        if (link && link.parts.length === 1) { used.add(itemKey(link.parts[0].sid, link.parts[0].iid)); perOrder = perOrder || link.parts[0].perOrder; }
      });
      // the confirmed links also carry the count per order unit the chef gave last time
      if (used.size === 1) {
        var key = used.values().next().value, hit = all.find(function (c) { return itemKey(c.sid, c.item.id) === key; });
        if (hit) { out.set(k, { sid: hit.sid, iid: hit.item.id, from: 'links', perOrder: perOrder }); return; }
      }
      if (unsettled(group.name)) return;
      var scored = all.map(function (c) { return { c: c, score: nameScore(group.name, c.item) }; }).filter(function (x) { return x.score > 0; })
        .sort(function (a, b) { return b.score - a.score; });
      if (scored.length && (scored.length === 1 || scored[0].score > scored[1].score)) out.set(k, { sid: scored[0].c.sid, iid: scored[0].c.item.id, from: 'name' });
    });
    return out;
  }
  /* Recipe cards fill the one-dish link (step 2 of the sales links mix, chosen 13 Dec 2026). The card is a starting point:
     nothing here is saved, guessed or copied in silently. recipes is the book's list at the time of the call
     (window.LK_DATA.recipes, with the head chef's in-book changes laid over it), so a card changed today is read as it is.
     No reads: the recipes, the catalogue and the links are already in memory. */
  var DISH_KINDS = ['batch', 'component'];
  // "250G Rump S26", "250g rump" and "250 g Rump" are the same dish name; the AVC season tag (S26) is not part of it
  /* A pure name rule kept by its text, so a busy Sales links page matches each name once (a page with 100 links and
     150 cards matched the same names hundreds of thousands of times). The same text always gives the same answer, so
     nothing kept goes out of date. Callers never change what it gives back */
  function keptByText(rule) {
    var kept = new Map();
    return function (text, flag) {
      var key = (flag ? '1|' : '0|') + String(text == null ? '' : text), hit = kept.get(key);
      if (hit === undefined) { if (kept.size > 5000) kept.clear(); hit = rule(text, flag); kept.set(key, hit); }
      return hit;
    };
  }
  var dishKey = keptByText(function (name) {
    return C.normaliseName(name).replace(/[^a-z0-9.]+/g, ' ').replace(/(\d)\s*(?:gms?|grams?|g)\b/g, '$1 g')
      .replace(/(\d)\s*(kg|ml|l)\b/g, '$1 $2').replace(/\s+s\d{2}$/, '').replace(/\s+/g, ' ').trim();
  });
  /* The one dish card a till name belongs to: its name, short name or AVC name, the same once spacing and case are set
     aside. None, or more than one, gives no card: the chef chooses. */
  function dishCard(name, recipes) {
    var key = dishKey(name), found = [];
    if (!key) return { recipe: null, reason: 'none' };
    (Array.isArray(recipes) ? recipes : []).forEach(function (r) {
      if (!r || !r.id || DISH_KINDS.indexOf(r.kind) >= 0 || found.indexOf(r) >= 0) return;
      if ([r.name, r.short, r.avc].some(function (n) { return typeof n === 'string' && n && dishKey(n) === key; })) found.push(r);
    });
    return found.length === 1 ? { recipe: found[0], reason: '' } : { recipe: null, reason: found.length ? 'several' : 'none' };
  }
  /* The till's own words for a dish rarely match the card's name ("Chicken Wings - Small" is Fried Chicken Wings, "Add Prawns 1
     - (Pasta/Salad Mod)" is the Prawn Topper). A guess finds the one card whose name has every word the till name has,
     after the till's extras are set aside: $$, numbers, Add, Special, a serve size, then the words in brackets if that
     finds none. An "Add" line goes to a topper or side when several cards share its word. More than one card, or none:
     no guess. A guess is only offered: nothing fills until the chef says yes (head chef, 13 Dec 2026). */
  var GUESS_SKIP = ['add', 'the', 'and', 'with', 'of', 'a', 's', 'special', 'mod', 'dessert', 'regular', 'serve'];
  var PORTION_WORDS = ['small', 'large', 'half', 'kids', 'kid', 'mini', 'double', 'entree'];
  function guessStem(w) {
    w = w.replace(/ies$/, 'y');
    if (w.length > 3 && /[^s]s$/.test(w)) w = w.slice(0, -1);
    return w.length > 4 ? w.replace(/[aeiouy]$/, '') : w;
  }
  var guessWords = keptByText(function (name, brackets) {
    var text = C.normaliseName(name).replace(/\$/g, ' ');
    if (!brackets) text = text.replace(/\([^)]*\)/g, ' ');
    return text.replace(/[^a-z]+/g, ' ').split(' ').filter(function (w) {
      return w && GUESS_SKIP.indexOf(w) < 0 && PORTION_WORDS.indexOf(w) < 0;
    }).map(guessStem);
  });
  // The serve size a till name names ("Chicken Wings - Small": Small), as written; '' when none
  function tillPortion(name) {
    var m = String(name || '').match(/\b(small|large|half|kids?|mini|double|entree)\b/i);
    return m ? m[1] : '';
  }
  function dishGuess(name, recipes) {
    var dishes = (Array.isArray(recipes) ? recipes : []).filter(function (r) { return r && r.id && r.name && DISH_KINDS.indexOf(r.kind) < 0; });
    var holds = function (r, words) {
      return [r.name, r.short, r.avc].some(function (n) {
        if (typeof n !== 'string' || !n) return false;
        var own = guessWords(n, true);
        return words.every(function (w) { return own.indexOf(w) >= 0; });
      });
    };
    var pick = function (words) {
      if (!words.length) return [];
      return dishes.filter(function (r) { return holds(r, words); });
    };
    var found = pick(guessWords(name, true));
    if (!found.length) found = pick(guessWords(name, false));
    if (found.length > 1 && /^\s*add\b/i.test(String(name || ''))) {
      var tops = found.filter(function (r) { return r.kind === 'side' || /topper/i.test(r.name); });
      if (tops.length) found = tops;
    }
    return found.length === 1 ? { recipe: found[0], reason: 'guess' } : { recipe: null, reason: found.length ? 'several' : 'none' };
  }
  // Sizes written in a till name ("300g Rump Special": 300 g), to check against the card's amount
  function tillSizes(name) {
    var out = [], re = /(\d+(?:\.\d+)?)\s*(kg|gms?|grams?|g|ml|l)\b/g, m, text = C.normaliseName(name);
    while ((m = re.exec(text))) out.push({ amount: Number(m[1]), unit: C.normaliseUnit(m[2]) });
    return out;
  }
  function weighed(unit) { return C.convert(1, unit, 'g') !== null || C.convert(1, unit, 'ml') !== null; }
  /* Each ingredient line of a card: a readable amount (unit '' when the card wrote none: the form asks), a house recipe
     (counted on its own card, not here) or To come ([Qty]). The name and note together tell two schnitzels apart. */
  function cardLines(recipe) {
    return ((recipe && recipe.ingredients) || []).map(function (i, n) {
      var name = String(i && i.name || '').trim(), note = String(i && i.note || '').trim(), q = String(i && i.q || '').trim();
      var line = { n: n, name: name, note: note, q: q, key: nameKey(name) + ' | ' + nameKey(note), kind: '', amount: 0, unit: '' };
      if (i && i.link) { line.kind = 'house'; return line; }
      var p = !/\[/.test(q) && C.parseQuantity(q);
      if (!p || !(p.amount > 0)) { line.kind = 'toCome'; return line; }
      line.kind = 'amount'; line.amount = p.amount; line.unit = C.normaliseUnit(p.unit) || '';
      return line;
    }).filter(function (l) { return l.name; });
  }
  // A saved part that could have come from a card line: the same kind of unit, and as bought at least the card's
  // amount and no more than twice it (trim and cooking loss under half)
  function fits(part, line) {
    if (!line.unit) return !weighed(part.unit) && Number(part.amount) === line.amount;
    var bought = C.convert(Number(part.amount), part.unit, line.unit);
    return bought !== null && bought >= line.amount * 0.999 && bought <= line.amount * 2;
  }
  /* Ingredient memory, worked out from the saved links, never stored: which supplier item a card line (name and note)
     was linked to before. A part counts only when it pairs with exactly one line of its dish's card and that line with
     only that part. Links that disagree give no memory for the line. */
  function cardMemory(links, recipes, catalogue) { return votedMemory(memoryVotes(links, recipes, catalogue)); }
  // What each link says for the memory: [{ at: its place in links, key: the card line, sid, iid }]
  function memoryVotes(links, recipes, catalogue) {
    var active = new Set(activeItems(catalogue).map(function (c) { return itemKey(c.sid, c.item.id); })), votes = [];
    (links || []).forEach(function (link, at) {
      var card = link && link.parts && link.parts.length ? dishCard(link.name, recipes).recipe : null;
      if (!card) return;
      var lines = cardLines(card).filter(function (l) { return l.kind === 'amount'; });
      var pairs = link.parts.map(function (p) { return lines.filter(function (l) { return fits(p, l); }); });
      pairs.forEach(function (hits, i) {
        if (hits.length !== 1 || pairs.filter(function (h) { return h.indexOf(hits[0]) >= 0; }).length !== 1) return;
        var p = link.parts[i];
        if (active.has(itemKey(p.sid, p.iid))) votes.push({ at: at, key: hits[0].key, sid: p.sid, iid: p.iid });
      });
    });
    return votes;
  }
  // The memory those votes give, without the links skip(at) leaves out
  function votedMemory(votes, skip) {
    var memory = new Map(), clash = new Set();
    votes.forEach(function (v) {
      if (skip && skip(v.at)) return;
      var had = memory.get(v.key);
      if (had && itemKey(had.sid, had.iid) !== itemKey(v.sid, v.iid)) clash.add(v.key);
      else memory.set(v.key, { sid: v.sid, iid: v.iid });
    });
    clash.forEach(function (k) { memory.delete(k); });
    return memory;
  }
  /* What a dish's card can fill in its link. Each line with an amount gets its supplier item from memory, else one clear
     name match; lines without one are named as not counted, with house recipes and To come. A size in the till name
     that differs from the card's ("300g Rump Special" against the 250 g card) leaves that amount for the chef to type. */
  function cardFill(name, recipe, links, recipes, catalogue) {
    if (!recipe) return null;
    var others = (links || []).filter(function (l) { return nameKey(l.name) !== nameKey(name); });
    var memory = cardMemory(others, recipes, catalogue), all = activeItems(catalogue), sizes = tillSizes(name), portion = tillPortion(name);
    var lines = cardLines(recipe).map(function (l) {
      if (l.kind !== 'amount') return l;
      var pick = memory.get(l.key), from = pick ? 'links' : '';
      if (!pick && !unsettled(l.name)) {
        var scored = all.map(function (c) { return { c: c, score: nameScore(l.name, c.item) }; }).filter(function (x) { return x.score > 0; })
          .sort(function (a, b) { return b.score - a.score; });
        if (scored.length && (scored.length === 1 || scored[0].score > scored[1].score)) { pick = { sid: scored[0].c.sid, iid: scored[0].c.item.id }; from = 'name'; }
      }
      var clash = l.unit && weighed(l.unit) ? sizes.find(function (s) {
        var same = C.convert(s.amount, s.unit, l.unit);
        return same !== null && Math.abs(same - l.amount) > 1e-9;
      }) : null;
      var out = Object.assign({}, l, { item: pick || null, from: from });
      if (clash) out.till = { amount: clash.amount, unit: clash.unit };
      // a Small or Kids serve is not the card's usual serve: the amount is the chef's to type
      if (portion) out.portion = portion;
      return out;
    });
    return { recipe: { id: recipe.id, name: recipe.name }, lines: lines };
  }
  /* What one sale uses as bought: the card's amount with the trim or cooking loss added on top (250 g and 10 % is 275 g),
     rounded to the gram or millilitre, or to 3 places in kg and L. */
  function withTrim(amount, unit, percent) {
    var pct = Number(percent);
    if (!(amount > 0) || !(pct >= 0) || pct >= 100) return null;
    var bought = amount * (1 + pct / 100), small = unit === 'g' || unit === 'ml';
    return small ? Math.round(bought) : Math.round(bought * 1000) / 1000;
  }
  /* One supplier item's use in the sales week across the links given: the total in unit, and the dishes it came from.
     A part in a unit that does not convert to unit is left out and said (partial). */
  function itemWeek(report, links, sid, iid, unit) {
    var sold = new Map(((report && report.rows) || []).map(function (r) { return [nameKey(r.name), r.qty]; }));
    var out = { total: 0, names: [], partial: false };
    (links || []).forEach(function (link) {
      var qty = sold.get(nameKey(link.name));
      (link.parts || []).forEach(function (p) {
        if (p.sid !== sid || p.iid !== iid || !(qty > 0)) return;
        var each = C.convert(Number(p.amount), p.unit, unit);
        if (each === null) { out.partial = true; return; }
        out.total += qty * each;
        if (out.names.indexOf(link.name) < 0) out.names.push(link.name);
      });
    });
    out.total = Math.round(out.total * 1000) / 1000;
    return out;
  }
  /* Smarter sales links (head chef, 13 Dec 2026). Worked out from what is already on the phone; nothing new is saved. */
  /* Most sold first: how much of what was sold the linked dishes count, and how many of the most sold dishes still to
     link take it to the goal (80 %). rows: [{ qty, linked }] for the dishes that count: left out and not sold are set
     aside by the caller. top 0: the goal is reached, or nothing was sold. */
  function salesCover(rows, goal) {
    goal = goal || 0.8;
    var total = 0, linked = 0, left = [];
    (rows || []).forEach(function (r) {
      if (!(r && r.qty > 0)) return;
      total += r.qty;
      if (r.linked) linked += r.qty; else left.push(r.qty);
    });
    var out = { total: total, linked: linked, share: total ? linked / total : 0, top: 0 };
    left.sort(function (a, b) { return b - a; });
    for (var got = linked; out.top < left.length && got < goal * total - 1e-9; out.top++) got += left[out.top];
    return out;
  }
  /* The same dish under another till name: "Chicken Parma (Special)(Mexican)" and "(Texan)" differ only in the words in
     brackets. Never when the brackets hold a size, a count or a serve ("(300g)", "(2 pc)", "(Kids)", "(Regular)"): those
     use other amounts. A size outside the brackets ("Chicken Wings - Small") is part of the name, so it never matches
     another size. '' when there is no such key. Only offered: the chef says which to link (head chef, 13 Dec 2026). */
  var SIZE_WORDS = /\b(small|large|half|kids?|mini|double|entree|regular|reg|sml|lge|lrg|bowl|share|jumbo)\b/i;
  function siblingKey(name) {
    var text = C.normaliseName(name), inside = (text.match(/\([^)]*\)/g) || []).join(' ');
    if (/\d/.test(inside) || SIZE_WORDS.test(inside)) return '';
    return text.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').replace(/[\s\-:,]+$/, '').trim();
  }
  /* The trim or cooking loss a saved link shows for its supplier item: the amount as bought against its card's amount
     (275 g against the 250 g card is 10 %). Never stored: worked out from the saved links and the cards, the card by its
     name or the one card it looks like (dishGuess). A part counts only when it pairs with exactly one weighed line of the
     card, and never from a till name with a serve size or another size than the card's (a Large is not 60 % trim). No trim is not kept: No trim is one tap already. Returns Map(item key -> [{ pct, name, n }]): each different
     answer with the first dish that gave it and how many did, most used first, at most two. */
  function trimSaid(bought, line) {
    var raw = (bought / line.amount - 1) * 100, whole = Math.round(raw), back = withTrim(line.amount, line.unit, whole);
    var small = line.unit === 'g' || line.unit === 'ml';
    return back !== null && Math.abs(back - bought) <= (small ? 0.5 : 0.0005) + 1e-9 ? whole : Math.round(raw * 10) / 10;
  }
  function trimMemory(links, recipes, catalogue) { return votedTrims(trimVotes(links, recipes, catalogue)); }
  // What each link says for the trims: [{ at: its place in links, k: the item key, pct, name }]
  function trimVotes(links, recipes, catalogue) {
    var active = new Set(activeItems(catalogue).map(function (c) { return itemKey(c.sid, c.item.id); })), votes = [];
    (links || []).forEach(function (link, at) {
      if (!link || !link.parts || !link.parts.length) return;
      // a serve size or another size in the till name is not the card's serve: its extra is not trim
      var card = tillPortion(link.name) ? null : dishCard(link.name, recipes).recipe || dishGuess(link.name, recipes).recipe;
      if (!card) return;
      var sizes = tillSizes(link.name);
      var lines = cardLines(card).filter(function (l) {
        return l.kind === 'amount' && l.unit && weighed(l.unit) && !sizes.some(function (z) {
          var same = C.convert(z.amount, z.unit, l.unit);
          return same !== null && Math.abs(same - l.amount) > 1e-9;
        });
      });
      var pairs = link.parts.map(function (p) { return lines.filter(function (l) { return fits(p, l); }); });
      pairs.forEach(function (hits, i) {
        if (hits.length !== 1 || pairs.filter(function (h) { return h.indexOf(hits[0]) >= 0; }).length !== 1) return;
        var p = link.parts[i], k = itemKey(p.sid, p.iid), line = hits[0];
        var bought = C.convert(Number(p.amount), p.unit, line.unit), pct = bought === null ? 0 : trimSaid(bought, line);
        if (active.has(k) && pct > 0 && pct < 100) votes.push({ at: at, k: k, pct: pct, name: link.name });
      });
    });
    return votes;
  }
  // The trims those votes give, without the links skip(at) leaves out
  function votedTrims(votes, skip) {
    var said = new Map();
    votes.forEach(function (v) {
      if (skip && skip(v.at)) return;
      var list = said.get(v.k) || [], same = list.find(function (m) { return m.pct === v.pct; });
      if (same) same.n++; else list.push({ pct: v.pct, name: v.name, n: 1 });
      said.set(v.k, list);
    });
    said.forEach(function (list, k) {
      said.set(k, list.map(function (m, i) { return { m: m, i: i }; }).sort(function (a, b) { return b.m.n - a.m.n || a.i - b.i; })
        .slice(0, 2).map(function (x) { return x.m; }));
    });
    return said;
  }
  /* Link from the recipe cards, many dishes at once (step 4; head chef 14 Dec 2026: version 1, one Yes for each dish
     or group). Worked out from what is already on the phone: no reads, nothing saved or guessed here. */
  function brief(recipe) { return { id: recipe.id, name: recipe.name }; }
  function mostSold(a, b) { return b.qty - a.qty || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); }
  /* The sales week's dishes with no link and no Leave out, sorted for step 1. A card with the dish's own name: byName.
     One likely card: ask, where till names that differ only in brackets and look like the same card are one question
     ("Chicken Schnitzel (Mexican)" and "(French)" look like two cards, so two questions). More than one card or none:
     left, they stay in To link. A dish with a link or a Leave out is not on the page (linked counts them). Most sold first. */
  function cardWeek(report, links, recipes) {
    var have = new Set((links || []).map(function (l) { return nameKey(l.name); })), groups = new Map();
    var out = { byName: [], ask: [], left: [], linked: 0 };
    ((report && report.rows) || []).forEach(function (row) {
      if (!row || !(row.qty > 0)) return;
      if (have.has(nameKey(row.name))) { out.linked++; return; }
      var dish = { name: row.name, qty: row.qty }, exact = dishCard(row.name, recipes);
      if (exact.recipe) { dish.recipe = brief(exact.recipe); out.byName.push(dish); return; }
      var guess = exact.reason === 'none' ? dishGuess(row.name, recipes) : exact;
      if (!guess.recipe) { dish.reason = guess.reason; out.left.push(dish); return; }
      var k = (siblingKey(row.name) || nameKey(row.name)) + '|' + guess.recipe.id;
      if (!groups.has(k)) groups.set(k, { key: k, recipe: brief(guess.recipe), names: [], qty: 0 });
      groups.get(k).names.push(dish); groups.get(k).qty += row.qty;
    });
    groups.forEach(function (g) { g.names.sort(mostSold); g.name = g.names[0].name; out.ask.push(g); });
    out.ask.sort(mostSold); out.byName.sort(mostSold); out.left.sort(mostSold);
    return out;
  }
  /* Step 2: the answered dishes' cards, one question per supplier item. dishes: [{ name, qty, recipeId }]. answers, all
     from the chef on this page: items Map(card line key -> { sid, iid }, or null for not from a supplier), confirmed
     Set(line key) for a name match the chef said yes to, trim Map(item key -> %), typed Map(dish key + '#' + line ->
     amount as bought), counts Map(order item key -> how many units in one order unit), hold Set(item key).
     Each card line with an amount gets its supplier item from the chef, the links saved before (cardMemory) or one clear
     name match, asked once per ingredient. A line with none is not counted, named once per ingredient with a way to
     choose. A weighed line asks trim once for its supplier item; a serve size or another size in the till name asks
     that dish's amount as bought; a count without a unit (1 Chicken schnitzel) is counted in pieces. A dish goes in
     the map only when every line it counts is answered; the rest stay in To link. map and chosen are planPortionMap's,
     with one order item per supplier item and kind of unit, so 250 g and 1 piece of one item never add up. */
  function unitKind(unit) { return C.convert(1, unit, 'g') !== null ? 'g' : C.convert(1, unit, 'ml') !== null ? 'ml' : unit; }
  function cardPlan(dishes, recipes, links, catalogue, answers) {
    answers = answers || {};
    var chefItems = answers.items || new Map(), confirmed = answers.confirmed || new Set(), trims = answers.trim || new Map();
    var typed = answers.typed || new Map(), counts = answers.counts || new Map(), hold = answers.hold || new Set();
    var byItem = new Map(activeItems(catalogue).map(function (c) { return [itemKey(c.sid, c.item.id), c]; }));
    var byId = new Map((Array.isArray(recipes) ? recipes : []).filter(function (r) { return r && r.id; }).map(function (r) { return [r.id, r]; }));
    var out = { dishes: [], ingredients: [], notCounted: [], items: [], review: [], map: { rows: [], ignore: [], units: [], problems: [] }, chosen: new Map() };
    var ask = new Map(), none = new Map(), items = new Map();
    (dishes || []).forEach(function (d) {
      var recipe = byId.get(d.recipeId);
      if (!recipe) { out.review.push({ name: d.name, reason: 'Its recipe card is not in the book any more.' }); return; }
      var mine = { name: d.name, qty: d.qty, recipe: brief(recipe), entries: [], open: false, held: false };
      cardFill(d.name, recipe, links, recipes, catalogue).lines.forEach(function (l) {
        if (l.kind !== 'amount') return;
        var chef = chefItems.has(l.key), pick = chef ? chefItems.get(l.key) : l.item, from = chef ? 'chef' : l.from;
        var c = pick && byItem.get(itemKey(pick.sid, pick.iid));
        if (!c) {
          if (!none.has(l.key)) none.set(l.key, { key: l.key, name: l.name, note: l.note, skipped: chef, dishes: [] });
          none.get(l.key).dishes.push(d.name);
          return;
        }
        if (from === 'name' && !confirmed.has(l.key)) {
          if (!ask.has(l.key)) ask.set(l.key, { key: l.key, name: l.name, note: l.note, sid: c.sid, iid: c.item.id, item: c.item.name, supplier: c.supplier, dishes: [] });
          ask.get(l.key).dishes.push(d.name); mine.open = true;
          return;
        }
        var k = itemKey(c.sid, c.item.id), unit = l.unit || 'pieces';
        var e = { dish: d.name, qty: d.qty, n: l.n, line: l, item: k, unit: unit, amount: null, need: '' };
        if (l.portion || l.till) {
          e.need = 'typed';
          var v = Number(typed.get(nameKey(d.name) + '#' + l.n));
          if (v > 0 && v < MAX_AMOUNT) e.amount = v;
        } else if (weighed(unit)) {
          e.need = 'trim';
          if (trims.has(k)) e.amount = withTrim(l.amount, unit, trims.get(k));
        } else e.amount = l.amount;
        if (!items.has(k)) items.set(k, { key: k, sid: c.sid, iid: c.item.id, name: c.item.name, supplier: c.supplier, entries: [], held: hold.has(k), trim: trims.has(k) ? trims.get(k) : null, kinds: [] });
        var it = items.get(k);
        it.entries.push(e); mine.entries.push(e);
        if (it.kinds.indexOf(unitKind(unit)) < 0) it.kinds.push(unitKind(unit));
        if (e.amount === null) mine.open = true;
        if (it.held) mine.held = true;
      });
      out.dishes.push(mine);
    });
    // one order item per supplier item and kind of unit; a name two suppliers share says whose it is
    var names = new Map();
    items.forEach(function (it) { names.set(nameKey(it.name), (names.get(nameKey(it.name)) || 0) + 1); });
    items.forEach(function (it) {
      it.trimNeeded = it.entries.some(function (e) { return e.need === 'trim'; });
      it.orders = it.kinds.map(function (kind) {
        var label = it.name + (names.get(nameKey(it.name)) > 1 ? ' (' + it.supplier + ')' : '') + (it.kinds.length > 1 ? ', in ' + kind : '');
        return { key: nameKey(label), label: label, unit: kind };
      });
      it.orders.forEach(function (o) {
        out.map.units.push({ name: o.label, unit: o.unit, yield: null });
        var n = Number(counts.get(o.key));
        out.chosen.set(o.key, { sid: it.sid, iid: it.iid, perOrder: n > 0 ? n : undefined });
      });
      out.items.push(it);
    });
    out.dishes.forEach(function (mine) {
      mine.ready = !mine.open && !mine.held && mine.entries.length > 0;
      if (!mine.open && !mine.entries.length) out.review.push({ name: mine.name, reason: 'Nothing on its card has a supplier item yet.' });
      if (!mine.ready) return;
      var sums = new Map();
      mine.entries.forEach(function (e) {
        var it = items.get(e.item), kind = unitKind(e.unit), o = it.orders.find(function (x) { return x.unit === kind; });
        var each = kind === e.unit ? e.amount : C.convert(e.amount, e.unit, kind);
        sums.set(o.label, Math.round(((sums.get(o.label) || 0) + each) * 1e6) / 1e6);
      });
      sums.forEach(function (qty, label) { out.map.rows.push({ line: 0, name: mine.name, item: label, qty: qty, partial: false }); });
    });
    out.ingredients = Array.from(ask.values());
    out.notCounted = Array.from(none.values());
    return out;
  }
  /* The week from the cards against what was ordered for the same days: how many times as much, when it is 3 times or
     more and both are known; 0 otherwise. Advice only: the chef still decides. */
  function farOff(week, ordered) {
    if (!(week > 0) || !(ordered > 0)) return 0;
    var times = week / ordered;
    return times >= 3 ? Math.round(times * 10) / 10 : 0;
  }
  /* A recipe card the head chef changed in the book after a dish was linked (council condition 10; head chef 14 Dec
     2026, docs/sales-links-recipe-options/brief.md). Only a sure short is said: a card line the change raised, and a
     link part for that line's supplier item that now counts less, as bought, than the line, when it did not before. A
     link filled from a card is never below it, so this needs no clock, it clears itself once the link is raised, and it
     never fires on a link made from the newest card. A lower card amount is never said (the link may hold a trim), nor
     a card with no copy before the change on this phone (made in the book, or folded into js/data.js): nothing then
     tells the change from what was there before. Worked out from what is on the phone: no reads, nothing saved.
     changes: Map(card id -> { before, exact, moved, v, upd, by }) for the cards the page may compare: synced after the
     sales links were read and laid over the book as shown (js/suppliers.js salesCardChanges()). before: the js/data.js card
     before the change, null once folded or for a card made in the book. exact: the head chef's first change on this
     js/data.js, so before is the card they changed. moved: not sure js/data.js is the card before the change (anything
     but the first change on the file this phone has: the owner's newer card waiting for their choice, or a later save
     such as Keep mine stamped on it), so the line before is no "was" and the card is never found by its name before.
     Returns Map(dish name key -> { name, card: { id, name, was }, v, upd, by, parts: [{ i, sid, iid, amount, unit, line,
     now, was, pct, offer, why, till }] }). A part pairs with one card line and a line with one part: the line's name
     clearly names the part's supplier item, and the part is the line before the change plus a whole trim under 50 %, or
     the same count; else that name alone. Never when another part or line could be it (alone()). A line whose name
     names no one item is not checked. offer is the one-tap amount that keeps the trim, only when exact,
     paired by the line before, the trim is one a chef types (a multiple of 5 %, or the one another link holds for the
     item), nothing else could explain the part, and the amount, rounded to the gram or millilitre, is not below the line. */
  function lineWords(name) {
    return C.normaliseName(name).replace(/[^a-z]+/g, ' ').split(' ').filter(function (w) { return w.length > 2 && GUESS_SKIP.indexOf(w) < 0; });
  }
  // The same counted unit, one or many: a card says "1 slice", then "2 slices" (leaf and leaves, scoop and scoops)
  function sameCount(a, b) {
    return a === b || a + 's' === b || b + 's' === a || a + 'es' === b || b + 'es' === a || a.replace(/f$/, 'ves') === b || b.replace(/f$/, 'ves') === a;
  }
  // A part and a line whose amounts compare: a weight with a weight, a volume with a volume, a count with its count
  function sameKind(part, line) {
    if (line.unit && weighed(line.unit)) return C.convert(1, part.unit, line.unit) !== null;
    var unit = C.normaliseUnit(part.unit) || '';
    return line.unit ? sameCount(unit, line.unit) : unit === 'pieces';
  }
  // The trim a part shows on one card line, or null: weighed, as bought the line plus a whole % under 50; a count, the
  // same number in pieces (a bare count) or in the line's own unit
  function lineTrim(part, line) {
    if (!line || line.kind !== 'amount') return null;
    if (!line.unit || !weighed(line.unit)) return sameKind(part, line) && Number(part.amount) === line.amount ? 0 : null;
    if (!fits(part, line)) return null;
    var pct = trimSaid(C.convert(Number(part.amount), part.unit, line.unit), line);
    return pct >= 0 && pct < 50 && Math.round(pct) === pct ? pct : null;
  }
  // As bought below the line: in the line's unit under 99.9 % of it; a count below it in the same unit
  function shortOf(part, line) {
    if (!weighed(line.unit)) return sameKind(part, line) && Number(part.amount) < line.amount;
    var bought = C.convert(Number(part.amount), part.unit, line.unit);
    return bought !== null && bought < line.amount * 0.999;
  }
  // The amount in a part's own unit: g and ml whole, the rest to 3 places
  function inPartUnit(amount, unit, partUnit) {
    var v = C.convert(amount, unit, partUnit);
    if (v === null) return null;
    return partUnit === 'g' || partUnit === 'ml' ? Math.round(v) : Math.round(v * 1000) / 1000;
  }
  function cardShort(links, recipes, catalogue, changes) {
    var out = new Map(), list = Array.isArray(recipes) ? recipes : [], all = activeItems(catalogue);
    if (!changes || !changes.size) return out;
    var byId = new Map(list.filter(function (r) { return r && r.id; }).map(function (r) { return [r.id, r]; }));
    var trims = new Map(), named = new Map(), cur = '', curLink = null, ownLines = [], allLines = [], seen = null;
    // each supplier item by its key, with the words of its name, worked out once
    var itemWords = new Map(all.map(function (c) { return [itemKey(c.sid, c.item.id), { item: c.item, words: words(c.item.name + ' ' + (c.item.aliases || []).join(' ')) }]; }));
    /* What the other dishes' links say, for the trims below. A link has no time it was saved, so a changed card's link
       may be for the card before (linked before the change) or for the card as shown (an Update, a Change or a new link
       since), and a link fits a line by its amount alone, sometimes by chance: 180 g of chicken thigh fits a 150 g Chips
       line on a card that counts the thigh as 1. So another dish's link never says which item a line is. A trim it shows
       counts only when it says it on both (165 g on a card raised to 160 g reads as 3 %), and never from a card folded,
       made in the book or changed more than once, which may hold a change this phone cannot see. The dish being checked
       is left out, with every link that finds its card, by name or guess, before the change or as shown. The links are
       read once; each dish checked gets its own trims */
    function readings() {
      if (seen) return seen;
      var before = list.map(function (r) { var ch = r && changes.get(r.id); return ch && ch.before ? Object.assign({}, ch.before, { id: r.id }) : r; });
      seen = { lists: [before, list], trims: null, whose: (links || []).map(function (l) {
        return [before, list].map(function (rs) { var c = l && (dishCard(l.name, rs).recipe || dishGuess(l.name, rs).recipe); return c ? c.id : ''; });
      }) };
      return seen;
    }
    function skip(at) { return links[at] === curLink || seen.whose[at].indexOf(cur) >= 0; }
    // the votes a link gives in both readings
    function agreed(a, b, same) {
      var byLink = new Map();
      b.forEach(function (w) { if (!byLink.has(w.at)) byLink.set(w.at, []); byLink.get(w.at).push(w); });
      return a.filter(function (v) { return (byLink.get(v.at) || []).some(function (w) { return same(v, w); }); });
    }
    // The one supplier item a line's name clearly names, or null. Two items the name names as well are told apart by the
    // line's note when only one has its words ("Chicken schnitzel", hand cut: the hand cut schnitzel, not the panko)
    function nameOf(name, note) {
      if (unsettled(name)) return null;
      var k = name + '|' + (note || '');
      if (!named.has(k)) {
        var scored = all.map(function (c) { return { c: c, score: nameScore(name, c.item) }; }).filter(function (x) { return x.score > 0; })
          .sort(function (a, b) { return b.score - a.score; });
        var top = scored.filter(function (x) { return x.score === (scored.length ? scored[0].score : 0); });
        if (top.length > 1 && note) {
          var noted = top.map(function (x) { return { c: x.c, n: noteScore(note, x.c.item) }; }).sort(function (a, b) { return b.n - a.n; });
          top = noted[0].n > 0 && noted[0].n > noted[1].n ? [noted[0]] : top;
        }
        named.set(k, top.length === 1 ? { sid: top[0].c.sid, iid: top[0].c.item.id } : null);
      }
      return named.get(k);
    }
    /* A line's supplier item: the one item its own name clearly names, or null. Not sure, so null, when another line of
       the card names that item more fully ("Mozzarella" names the buffalo mozzarella when no other item has the word,
       but the card's "Buffalo mozzarella" line is that one) */
    function pickOf(line) {
      var name = nameOf(line.name, line.note);
      return name && !fuller(line, name) ? name : null;
    }
    function itemOf(x) { var c = itemWords.get(itemKey(x.sid, x.iid)); return c ? c.item : null; }
    function sameItem(a, b) { return !!a && !!b && a.sid === b.sid && a.iid === b.iid; }
    // A word of the line's name is in the item's name: "Crumbed chicken thigh" and CHICKEN THIGH FILLET
    function shares(name, x) {
      var c = itemWords.get(itemKey(x.sid, x.iid)), have = c ? c.words : [];
      return words(name).some(function (w) { return !/^\d+$/.test(w) && w.length > 2 && PLAIN_WORDS.indexOf(w) < 0 && have.indexOf(w) >= 0; });
    }
    // Another line of this card names the item more fully (Buffalo mozzarella, against Mozzarella)
    function fuller(line, x) {
      var item = itemOf(x), mine = item ? nameScore(line.name, item) : 0;
      return !!item && ownLines.some(function (o) { return o.key !== line.key && nameScore(o.name, item) > mine; });
    }
    // The part is for this line: the line's name clearly names the part's supplier item. A part for the steak never
    // pairs with the bun's line by its count, nor the thigh with the Chips line by its weight
    function forLine(p, line) {
      var pick = pickOf(line);
      return !!pick && pick.sid === p.sid && pick.iid === p.iid;
    }
    /* Nothing else could be this part or this line. Every other part that could be the line (the line plus a trim under
       50 %, or the same count) is named by another line, and every other line the part could be names another item. The lasagne's Cheese 30 g
       names only the shaved parmesan, but its 33 g of mozzarella fits the Cheese line too and no line names it, and the
       parmesan fits its Hard cheese 30 g line: not sure. With no amount to go by (a line changed between units or an odd
       trim) any other part weighed the same way counts, and so does another line that names the item as well */
    function alone(p, i, line, lines, noAmount) {
      var parts = curLink.parts, item = itemOf(p);
      // the line plus a trim under 50 %, or the same count: what a chef links for a line
      function could(q, l) {
        if (!l.unit || !weighed(l.unit)) return lineTrim(q, l) !== null;
        var bought = C.convert(Number(q.amount), q.unit, l.unit);
        return bought !== null && bought >= l.amount * 0.999 && bought < l.amount * 1.5;
      }
      // another line says q is its own: it names q clearly, or shares a word with q and none with this part
      function claimed(q) {
        return allLines.some(function (m) { return m.key !== line.key && (sameItem(nameOf(m.name, m.note), q) || (shares(m.name, q) && !shares(m.name, p))); });
      }
      if (noAmount && (!item || ownLines.some(function (o) { return o.key !== line.key && nameScore(o.name, item) >= nameScore(line.name, item); }))) return false;
      var rivals = parts.some(function (q, j) {
        return j !== i && (noAmount ? sameKind(q, line) : could(q, line)) && (shares(line.name, q) || !claimed(q));
      });
      return !rivals && lines.every(function (m) {
        if (m.key === line.key || !could(p, m)) return true;
        var x = nameOf(m.name, m.note);
        if (x) return !sameItem(x, p);
        return parts.some(function (r, j) { return j !== i && could(r, m) && shares(m.name, r) && !shares(m.name, p); });
      });
    }
    // A trim a chef types: a multiple of 5 %, or the one another link holds for the same supplier item
    function sureTrim(p, pct) {
      if (pct % 5 === 0) return true;
      if (!trims.has(cur)) {
        var r = readings(), folded = function (at) {
          if (skip(at)) return true;
          var id = r.whose[at][1] || r.whose[at][0], c = id ? changes.get(id) : null;
          return !!c && (!c.before || !c.exact);
        };
        if (!r.trims) {
          var said = r.lists.map(function (rs) { return trimVotes(links, rs, catalogue); });
          r.trims = agreed(said[0], said[1], function (v, w) { return v.k === w.k && v.pct === w.pct; });
        }
        trims.set(cur, votedTrims(r.trims, folded));
      }
      return (trims.get(cur).get(itemKey(p.sid, p.iid)) || []).some(function (m) { return m.pct === pct; });
    }
    (links || []).forEach(function (link) {
      if (!link || !link.parts || !link.parts.length || tillPortion(link.name)) return;
      // the dish's card by its own name; a card renamed in the change is found by its name before
      var found = dishCard(link.name, list), card = found.recipe, renamed = false;
      if (!card && found.reason === 'none') {
        var olds = [];
        changes.forEach(function (ch, id) { if (ch.before && !ch.moved && byId.has(id) && dishCard(link.name, [ch.before]).recipe) olds.push(id); });
        if (olds.length === 1) { card = byId.get(olds[0]); renamed = true; }
      }
      var ch = card && changes.get(card.id);
      if (!ch || !ch.before) return;
      cur = card.id; curLink = link;
      var was = renamed && ch.before.name !== card.name ? ch.before.name : '';
      var before = cardLines(ch.before).filter(function (l) { return l.kind === 'amount'; });
      var after = cardLines(card).filter(function (l) { return l.kind === 'amount'; });
      ownLines = before.concat(after);
      // every line of the card, To come and house recipes too, for what another line names
      allLines = cardLines(ch.before).concat(cardLines(card));
      // a till size that is on neither card was typed for that size ("300g Rump Special" against a 250 g card)
      var sizes = tillSizes(link.name), sized = function (lines, z) {
        return lines.some(function (l) { var same = l.unit && weighed(l.unit) ? C.convert(z.amount, z.unit, l.unit) : null; return same !== null && Math.abs(same - l.amount) <= 1e-9; });
      };
      if (sizes.some(function (z) { return !sized(before, z) && !sized(after, z); })) return;
      // the parts that pair with one line before the change, each line with one part
      var oldHits = link.parts.map(function (p) { return before.filter(function (l) { return lineTrim(p, l) !== null && forLine(p, l); }); });
      var pairs = link.parts.map(function (p, i) {
        var hits = oldHits[i];
        if (hits.length === 1 && oldHits.filter(function (h) { return h.indexOf(hits[0]) >= 0; }).length === 1) {
          if (!alone(p, i, hits[0], before)) return null;
          var same = after.filter(function (l) { return l.key === hits[0].key; });
          // the line is gone or doubled: not a short the book can name
          return same.length === 1 ? { line: same[0], old: hits[0], how: 'before' } : null;
        }
        // no sure line before the change: the one line whose name names this part's supplier item, when the part was not
        // already below it before the change (a lowered or unchanged line never is). The line before must be in units
        // the part compares with: "1 pc" before and "200 g" now says nothing about whether it went up
        var mine = after.filter(function (l) { var pick = pickOf(l); return !!pick && pick.sid === p.sid && pick.iid === p.iid; });
        if (mine.length !== 1) return null;
        var prior = before.filter(function (l) { return l.key === mine[0].key; });
        if (prior.length !== 1 || !sameKind(p, prior[0]) || shortOf(p, prior[0]) || !alone(p, i, prior[0], before, true)) return null;
        return { line: mine[0], old: prior[0], how: 'item' };
      });
      // a line two parts claim is not said for either (a saved link never holds one item twice, but old data might)
      var claims = new Map();
      pairs.forEach(function (x) { if (x) claims.set(x.line, (claims.get(x.line) || 0) + 1); });
      var parts = [];
      pairs.forEach(function (x, i) {
        var p = link.parts[i];
        if (!x || claims.get(x.line) > 1 || !shortOf(p, x.line)) return;
        var line = x.line, old = x.old, pct = x.how === 'before' ? lineTrim(p, old) : null, why = '', offer = null, till = null;
        // the till name still says the size before the change: the chef types what one sale uses (condition 3)
        if (weighed(old.unit)) sizes.forEach(function (z) {
          var same = C.convert(z.amount, z.unit, old.unit);
          if (same !== null && Math.abs(same - old.amount) <= 1e-9) till = { amount: z.amount, unit: z.unit };
        });
        if (x.how !== 'before') why = 'item';
        else if (!ch.exact) why = 'version';
        else if (renamed) why = 'renamed';
        else if (till) why = 'till';
        else if (weighed(old.unit) && before.some(function (o) {
          // a part summed from this line and another of the same name (Rump and Rump strips) has no one trim
          if (o === old || !o.unit || !weighed(o.unit) || C.convert(1, o.unit, old.unit) === null) return false;
          if (!lineWords(o.name).some(function (w) { return lineWords(old.name).indexOf(w) >= 0; })) return false;
          var sum = { kind: 'amount', amount: old.amount + C.convert(o.amount, o.unit, old.unit), unit: old.unit };
          return lineTrim(p, sum) !== null;
        })) why = 'sum';
        else if (!sureTrim(p, pct)) why = 'trim';
        if (!why) {
          var amount = weighed(line.unit) ? inPartUnit(withTrim(line.amount, line.unit, pct), line.unit, p.unit) : line.amount;
          // rounded to the gram it can still fall below the card (5 g raised to 6.25 g with no trim is 6 g): no one tap,
          // or the saved 6 g would read as a 20 % trim on the card before and be offered again at 8 g
          if (amount !== null && amount > Number(p.amount) && !shortOf({ amount: amount, unit: p.unit }, line)) offer = { amount: amount, unit: p.unit }; else why = 'trim';
        }
        parts.push({ i: i, sid: p.sid, iid: p.iid, amount: Number(p.amount), unit: p.unit, line: { name: line.name, note: line.note },
          now: { amount: line.amount, unit: line.unit, q: line.q }, was: ch.moved ? null : { amount: old.amount, unit: old.unit, q: old.q },
          pct: pct, offer: offer, why: why, till: till });
      });
      if (parts.length) out.set(nameKey(link.name), { name: link.name, card: { id: card.id, name: card.name, was: was }, v: ch.v, upd: ch.upd, by: ch.by, parts: parts });
    });
    return out;
  }
  function samePart(a, b) {
    return a.sid === b.sid && a.iid === b.iid && sameAmount(a.amount, b.amount) && a.unit === b.unit && sameAmount(a.perOrder, b.perOrder) &&
      a.orderUnit === b.orderUnit && a.catalogueKey === b.catalogueKey;
  }
  function sameLink(a, b) {
    if (a.parts.length !== b.parts.length) return false;
    var mine = a.parts.slice().sort(function (x, y) { return itemKey(x.sid, x.iid) < itemKey(y.sid, y.iid) ? -1 : 1; });
    var theirs = b.parts.slice().sort(function (x, y) { return itemKey(x.sid, x.iid) < itemKey(y.sid, y.iid) ? -1 : 1; });
    return mine.every(function (p, i) { return samePart(p, theirs[i]); });
  }
  /* What an import would do. chosen: Map(order item key -> { sid, iid, perOrder }). replace: Set of product name keys whose
     current, different link the chef chose to replace; every other current link is kept. Returns the order items with their
     checks, the products to link, ignore, leave for review, already the same, or different from the book, and the links to save. */
  function planPortionMap(map, report, links, catalogue, chosen, replace) {
    var items = new Map(activeItems(catalogue).map(function (c) { return [itemKey(c.sid, c.item.id), c]; }));
    var units = new Map((map.units || []).map(function (u) { return [nameKey(u.name), u]; }));
    var sold = new Map(((report && report.rows) || []).map(function (r) { return [nameKey(r.name), r.qty]; }));
    var current = new Map((links || []).map(function (l) { return [nameKey(l.name), l]; }));
    replace = replace || new Set(); chosen = chosen || new Map();
    var orderItems = new Map(), products = new Map();
    (map.rows || []).forEach(function (row) {
      var k = nameKey(row.item), n = nameKey(row.name);
      if (!orderItems.has(k)) orderItems.set(k, { key: k, name: row.item, products: 0, unit: units.has(k) ? units.get(k).unit : '', settings: units.get(k) || null });
      orderItems.get(k).products++;
      if (!products.has(n)) products.set(n, { name: row.name, rows: [] });
      products.get(n).rows.push(row);
    });
    // each order item: its catalogue item and whether the units let the book convert the amounts
    orderItems.forEach(function (o) {
      var pick = chosen.get(o.key), hit = pick && items.get(itemKey(pick.sid, pick.iid));
      o.pick = hit ? { sid: hit.sid, iid: hit.item.id, name: hit.item.name, supplier: hit.supplier } : null;
      var unit = C.normaliseUnit(o.unit), orderUnit = hit ? C.normaliseUnit(hit.item.orderUnit) : '';
      o.portionUnit = unit; o.orderUnit = orderUnit; o.perOrder = null; o.problem = '';
      if (!hit) { o.problem = unsettled(o.name) ? 'Your map says this item is still to confirm.' : 'Choose its catalogue item.'; return; }
      if (!unit) { o.problem = 'Order Settings has no unit for ' + o.name + '.'; return; }
      if (o.settings && o.settings.yield !== null && o.settings.yield < 1) { o.problem = 'Order Settings has a yield under 100 %. Enter Qty per sale as bought, then import again.'; return; }
      if (!orderUnit) { o.problem = hit.item.name + ' has no order unit yet. Set it in Manage catalogue first.'; return; }
      var known = hit.item.factor > 0 ? C.convert(hit.item.factor, hit.item.parUnit, unit) : null;
      if (known === null) known = C.convert(1, orderUnit, unit);
      if (known === null && pick.perOrder > 0) known = pick.perOrder;
      if (known === null) { o.problem = 'Enter how many ' + unit + ' make one order unit (' + orderUnit + ').'; o.needsCount = true; return; }
      o.perOrder = known;
    });
    var plan = { items: Array.from(orderItems.values()), link: [], ignore: [], review: [], same: [], differ: [], notInMap: 0, problems: map.problems || [] };
    var next = new Map(current);
    products.forEach(function (p, n) {
      var reason = '';
      if (p.rows.some(function (r) { return r.partial; })) reason = 'Your map marks it as a partial recipe.';
      var parts = [];
      if (!reason) p.rows.forEach(function (r) {
        var o = orderItems.get(nameKey(r.item));
        if (reason) return;
        if (o.problem) { reason = o.name + ': ' + o.problem; return; }
        var hit = items.get(itemKey(o.pick.sid, o.pick.iid));
        parts.push({ sid: o.pick.sid, iid: o.pick.iid, amount: r.qty, unit: o.portionUnit, perOrder: o.perOrder, orderUnit: o.orderUnit, catalogueKey: catalogKey(hit.item) });
      });
      var link = null;
      if (!reason) {
        try { link = validateLink({ name: p.name, parts: parts }); parts.forEach(function (part) { var why = checkPart(part, items.get(itemKey(part.sid, part.iid)).item); if (why) invalid('link', why); }); }
        catch (e) { reason = e.message || 'Check this product in Sales links.'; }
      }
      if (reason) { plan.review.push({ name: p.name, reason: reason }); return; }
      var qty = sold.has(n) ? sold.get(n) : null;
      var line = { name: p.name, sold: qty, parts: link.parts.map(function (part) {
        var hit = items.get(itemKey(part.sid, part.iid)), total = qty === null ? null : qty * part.amount;
        return { amount: part.amount, unit: part.unit, item: hit.item.name, total: total, orders: total === null ? null : total / part.perOrder, orderUnit: part.orderUnit };
      }) };
      var had = current.get(n);
      if (!had) { plan.link.push(line); next.set(n, link); return; }
      if (sameLink(had, link)) { plan.same.push(p.name); return; }
      plan.differ.push({ name: p.name, line: line, current: had, replace: replace.has(n), catalogueChanged: had.parts.some(function (part) {
        var c = items.get(itemKey(part.sid, part.iid));
        return !c || catalogKey(c.item) !== part.catalogueKey;
      }) });
      if (replace.has(n)) next.set(n, link);
    });
    (map.ignore || []).forEach(function (row) {
      var n = nameKey(row.name), had = current.get(n), link = { name: cleanName(row.name), parts: [] };
      if (products.has(n)) return;   // a product with both a portion and Ignore stays with its portion
      if (!had) { plan.ignore.push(row.name); next.set(n, link); return; }
      if (!had.parts.length) { plan.same.push(row.name); return; }
      plan.differ.push({ name: row.name, line: { name: row.name, sold: sold.has(n) ? sold.get(n) : null, parts: [] }, current: had, replace: replace.has(n) });
      if (replace.has(n)) next.set(n, link);
    });
    current.forEach(function (l, n) { if (!products.has(n) && !(map.ignore || []).some(function (r) { return nameKey(r.name) === n; })) plan.notInMap++; });
    plan.links = Array.from(next.values());
    return plan;
  }

  /* The days an order covers by default (council, 13 Dec 2026, condition 7): from the kitchen's today, so today's own
     On hand count is used up first, to the day before the delivery after the one being ordered. occurrences are the
     supplier cut-offs on the phone ({ cutoffId, at, deliveryDay, hol, done }); the order being made now is for the
     first one still open at nowMs, so the days move at the cut-off, not at midnight or 04:00. null when the book cannot
     tell: no cut-off, no second delivery in the list (a weekly supplier), a holiday order, or dates out of order. Then
     the chef chooses the days. */
  function coverDays(occurrences, cutoffId, nowMs, today) {
    if (!cutoffId || !Array.isArray(occurrences) || !Number.isFinite(nowMs) || !Number.isFinite(dateValue(today))) return null;
    var open = occurrences.filter(function (o) { return o && o.cutoffId === cutoffId && typeof o.at === 'number' && o.at > nowMs; })
      .sort(function (a, b) { return a.at - b.at; });
    var first = open[0], second = open[1];
    if (!first || !second || first.hol || second.hol) return null;
    var delivery = dateValue(first.deliveryDay), next = dateValue(second.deliveryDay);
    if (!Number.isFinite(delivery) || !Number.isFinite(next) || next <= delivery || delivery < dateValue(today)) return null;
    var until = new Date(next - DAY_MS).toISOString().slice(0, 10);
    return { from: today, until: until, delivery: first.deliveryDay, next: second.deliveryDay, placed: !!first.done };
  }

  return { API: 1, coverDays: coverDays, countIn: countIn, nameKey: nameKey, itemKey: itemKey, catalogKey: catalogKey, validateReport: validateReport, portionSuggestions: portionSuggestions, planPortionMap: planPortionMap,
    validateLink: validateLink, validateSales: validateSales, suggest: suggest, validateDays: validateDays,
    prepareHistory: prepareHistory, productForecast: productForecast, forecast: forecast, prepTopUp: prepTopUp, orderTopUp: orderTopUp,
    dishCard: dishCard, dishGuess: dishGuess, tillPortion: tillPortion, cardLines: cardLines, cardMemory: cardMemory, cardFill: cardFill, withTrim: withTrim, itemWeek: itemWeek,
    salesCover: salesCover, siblingKey: siblingKey, trimMemory: trimMemory, cardWeek: cardWeek, cardPlan: cardPlan, farOff: farOff, cardShort: cardShort };
});
