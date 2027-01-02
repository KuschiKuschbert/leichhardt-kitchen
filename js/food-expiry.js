// Food Acceptance Chart v2.0, 6 May 2024, page 1. Storage columns are separate.
// Each row holds the category, fridge, vacuum pack, freezer, exact names and possible names.
// Numbers are days. Blank and dashed cells in the chart do not authorise a shelf life.
(function () {
  'use strict';
  const rows = [
    ['Fresh beef steaks', 3, 7, '8 months', ['raw beef steak', 'raw beef steaks', 'fresh beef steak'], ['beef steaks', 'beef steak', 'steak', 'steaks']],
    ['Fresh pork chops', 5, 7, '6 months', ['raw pork chops', 'raw pork chop', 'fresh pork chop'], ['pork chop', 'pork chops']],
    ['Fresh lamb chops', 4, 7, '8 months', ['raw lamb chops', 'raw lamb chop', 'fresh lamb chop'], ['lamb chop', 'lamb chops']],
    ['Fresh primals and roasts', 5, 7, '8 months', ['fresh primal', 'raw beef roast', 'raw pork roast', 'raw lamb roast'], ['roast', 'roasts']],
    ['Fresh minced meat and burgers', 2, 3, '3 months', ['raw mince', 'raw beef mince', 'fresh beef mince', 'raw burger patties'], ['mince', 'burgers', 'burger patties']],
    ['Fresh whole chicken or turkey', 3, 6, '9 months', ['whole raw chicken', 'raw whole chicken', 'fresh whole chicken', 'whole raw turkey', 'raw whole turkey', 'fresh whole turkey'], ['chicken', 'turkey', 'whole chicken', 'whole turkey']],
    ['Fresh chicken or turkey pieces', 2, 4, '6 months', ['raw chicken pieces', 'fresh chicken pieces', 'raw chicken breast', 'raw chicken breasts', 'raw turkey pieces', 'fresh turkey pieces'], ['chicken', 'turkey', 'chicken pieces', 'chicken breast', 'chicken breasts', 'turkey pieces']],
    ['Fresh lean fish', 2, 8, '6 months', ['raw lean fish', 'fresh snapper', 'raw snapper', 'fresh barramundi', 'raw barramundi', 'lean fish (e.g. snapper, barramundi)'], ['fish', 'fish fillets', 'snapper', 'barramundi']],
    ['Fresh fatty fish', 4, 8, '2 months', ['raw fatty fish', 'fresh salmon', 'raw salmon', 'raw salmon fillets', 'fatty fish (e.g. salmon)'], ['fish', 'fish fillets', 'salmon']],
    ['Cooked fish (seafood row)', 3, 5, '6 months', ['freshly cooked fish'], ['fish', 'fish fillets', 'cooked fish', 'salmon', 'snapper', 'barramundi', 'cooked salmon']],
    ['Fresh shellfish', 2, 4, '3 months', ['raw shellfish', 'raw prawns', 'fresh prawns', 'raw lobster', 'raw crab', 'raw mussels', 'raw octopus', 'raw squid'], ['shellfish', 'prawns', 'squid', 'mussels']],
    ['Cooked shellfish', 4, 8, '3 months', ['cooked prawns', 'cooked lobster', 'cooked crab', 'cooked mussels', 'cooked octopus', 'cooked squid'], ['shellfish', 'prawns', 'squid', 'mussels', 'cooked oysters']],
    ['Oysters', 3, 'Do not vacuum pack', '2 months', ['fresh oysters', 'raw oysters'], ['cooked oysters']],
    ['Leftover cooked meat or vegetable dishes', 3, 6, '2 months', ['leftover cooked meat', 'leftover cooked vegetables', 'cooked meat or vegetable dishes'], ['roast', 'roasts']],
    ['Powdered gravy and steak sauces', 'Check BB', 'Check BB', 'Do not freeze', ['powdered gravy', 'gravy powder', 'powdered steak sauce', 'gravy & steak sauces - powdered'], ['gravy', 'steak sauce', 'sauce', 'sauces']],
    ['Stock-based gravy and steak sauces', 3, 6, '4 months', ['stock gravy', 'stock based gravy', 'gravy made from stock', 'gravy from stock', 'stock based steak sauce', 'gravy & steak sauces - stock'], ['gravy', 'steak sauce', 'sauce', 'sauces']],
    ['Leftover cooked poultry and fish', 3, 6, '4 months', ['leftover cooked chicken', 'leftover cooked turkey', 'leftover cooked poultry', 'leftover cooked fish'], ['cooked fish', 'cooked salmon', 'chicken', 'turkey', 'salmon', 'snapper', 'barramundi', 'fish', 'fish fillets', 'chicken breast', 'chicken breasts', 'whole chicken', 'whole turkey', 'chicken pieces', 'turkey pieces']],
    ['Soups', 3, 6, '4 months', ['soup', 'soup of the day', 'pumpkin soup', 'tomato soup', 'vegetable soup', 'chicken soup', 'chicken noodle soup', 'chicken and corn soup', 'mushroom soup', 'pea and ham soup', 'potato and leek soup', 'leek and potato soup', 'cauliflower soup', 'minestrone soup']],
    ['Vegetable-based pasta sauces', 5, 8, '6 months', ['vegetable based pasta sauce', 'pasta sauces (vegetable based)', 'vegetable pasta sauce', 'house made tomato pasta sauce'], ['pasta sauce', 'pasta sauces', 'sauce', 'sauces']],
    ['Cream-based sauces', 3, 6, 'Do not freeze', ['cream based sauce', 'cream based sauces (carbonara)', 'house made carbonara sauce', 'house made cream sauce'], ['pasta sauce', 'pasta sauces', 'sauce', 'sauces', 'carbonara']],
    ['Cooked rice and pasta', 3, 'Do not vacuum pack', '3 months', ['cooked rice', 'cook rice', 'cooked pasta', 'cook pasta', 'cooked white rice', 'cooked brown rice', 'cooked penne', 'cooked spaghetti'], ['rice', 'pasta']],
    ['Deli meats and processed smallgoods', 4, 8, '1 month', ['deli meat', 'deli meats', 'processed smallgoods', 'hotdogs', 'hot dogs', 'hot dog sausages']],
    ['Prepared coleslaw, potato or pasta salad', 4, 'Do not vacuum pack', 'Do not freeze', ['coleslaw', 'prepared coleslaw', 'potato salad', 'pasta salad', 'prepared potato salad', 'prepared pasta salad'], ['salad', 'salads', 'prepared salad', 'prepared salads']],
    ['Prepared side or garden salads', 3, 'Do not vacuum pack', 'Do not freeze', ['garden salad', 'garden salads', 'prepared garden salad', 'side salad', 'side salads'], ['salad', 'salads', 'prepared salad', 'prepared salads']],
    ['Fresh eggs in shell', '4 weeks', 'Do not vacuum pack', 'Do not freeze', ['fresh in shell eggs', 'fresh shell eggs', 'raw eggs in shell'], ['eggs', 'fresh eggs']],
    ['Fresh eggs out of shell', 1, 'Do not vacuum pack', 'Do not freeze', ['cracked eggs', 'fresh out of shell eggs', 'raw eggs out of shell', 'fresh cracked eggs'], ['eggs', 'fresh eggs']],
    ['Hard-cooked eggs', 2, 'Do not vacuum pack', 'Do not freeze', ['hard boiled eggs', 'hard boiled egg'], ['eggs', 'boiled eggs', 'cooked eggs']],
    ['Soft or semi-cooked eggs', 1, 'Do not vacuum pack', 'Do not freeze', ['soft cooked eggs', 'semi cooked eggs', 'soft boiled eggs', 'soft boiled egg'], ['eggs', 'boiled eggs', 'cooked eggs']],
    ['Pasteurised eggs', 'Check BB', 'Do not vacuum pack', 'Check BB', ['pasteurised liquid eggs', 'pasteurized eggs', 'eggs pasteurised'], ['eggs']],
    ['Milk', 'Check UB', 'Do not vacuum pack', 'Do not freeze', ['dairy milk', 'full cream milk', 'skim milk']],
    ['Cottage cheese (package use-by)', 'Check UB', 'Do not vacuum pack', 'Do not freeze', ['unopened cottage cheese', 'sealed cottage cheese'], ['cottage cheese', 'cheese']],
    ['Opened cottage cheese', 3, 'Do not vacuum pack', 'Unspecified', ['cottage cheese opened'], ['cottage cheese', 'cheese']],
    ['Yoghurt or sour cream (package use-by)', 'Check UB', 'Do not vacuum pack', 'Do not freeze', ['unopened yoghurt', 'unopened yogurt', 'unopened sour cream', 'sealed yoghurt', 'sealed yogurt', 'sealed sour cream'], ['yoghurt', 'yogurt', 'sour cream']],
    ['Opened yoghurt or sour cream', 5, 'Do not vacuum pack', 'Do not freeze', ['opened yoghurt', 'opened yogurt', 'opened sour cream', 'yoghurt opened', 'yogurt opened', 'sour cream opened'], ['yoghurt', 'yogurt', 'sour cream']],
    ['Soft cheese', 'Check BB', 'Do not vacuum pack', 'Do not freeze', ['cheese soft'], ['cheese']],
    ['Semi-soft cheese', 'Check BB', 'Do not vacuum pack', 'Do not freeze', ['cheese semi soft'], ['cheese']],
    ['Firm cheese (cheddar)', 'Check BB', '1 month', '3 months', ['firm cheese', 'cheddar', 'cheddar cheese', 'cheese-firm (cheddar)'], ['cheese']],
    ['Hard cheese (Parmesan)', 'Check BB', '2 months', 'Up to a year', ['hard cheese', 'parmesan', 'parmesan cheese', 'cheese-hard (parmesan)'], ['cheese']],
    ['Processed cheese', 'Check BB', 'Do not vacuum pack', '3 months', ['cheese processed'], ['cheese']],
    ['Unopened butter', 'Check BB', 'Do not vacuum pack', '3 months', ['butter unopened', 'sealed butter'], ['butter']],
    ['Opened butter', 'Check BB', 'Do not vacuum pack', 'Do not freeze', ['butter opened'], ['butter']],
    ['House-made desserts', 4, 'Do not vacuum pack', 'Do not freeze', ['house made dessert', 'housemade desserts', 'housemade dessert', 'desserts (house made)'], ['dessert', 'desserts']],
    ['Pre-made portioned or single-serve desserts', 'Check BB', 'Do not vacuum pack', 'Refer to BB', ['pre made portioned dessert', 'pre made single serve dessert', 'pre made single serve desserts', 'pre-made desserts-portioned/single serve'], ['dessert', 'desserts']],
    ['Commercial mayonnaise, sauces and condiments', 'Check BB', 'Do not vacuum pack', 'Do not freeze', ['commercial mayonnaise', 'commercial mayo', 'commercial sauce', 'commercial sauces', 'commercial condiment', 'commercial condiments'], ['mayonnaise', 'mayo', 'condiments', 'pasta sauce', 'pasta sauces', 'steak sauce', 'sauce', 'sauces']],
    ['Whole fruit or vegetables', 'WIBIT', 'Unspecified', 'Do not freeze', ['whole fruit', 'whole vegetables', 'whole apples', 'whole carrots', 'whole potatoes'], ['fruit', 'vegetables']],
    ['Cut or processed fruit and vegetables', 5, 10, 'Do not freeze', ['cut fruit', 'cut vegetables', 'processed fruit', 'processed vegetables', 'diced tomatoes', 'chopped onions', 'sliced onions', 'diced onions', 'cut carrots', 'diced carrots'], ['fruit', 'vegetables']],
    ['Mesclun, rocket or spinach', 4, 8, 'Do not freeze', ['mesclun', 'mesclun lettuce', 'rocket', 'fresh rocket', 'fresh spinach', 'baby spinach', 'lettuce mesclun, rocket, spinach'], ['lettuce', 'spinach']],
    ['Iceberg or cos lettuce', 7, 10, 'Do not freeze', ['iceberg lettuce', 'cos lettuce', 'iceberg', 'cos', 'lettuce. iceberg, cos'], ['lettuce']],
    ['Frozen fruit and vegetables', 5, 10, 'Refer to BB', ['frozen fruit', 'frozen vegetables', 'frozen peas', 'frozen spinach'], ['fruit', 'vegetables', 'spinach']]
  ];

  // The usual spot, for one tap (head chef, 2 Jan 2027: "assume a usual storage spot and let us confirm it", then "yeah
  // one tap" for cracked eggs and loose lettuce). Only foods whose fridge time above is a number of days. Raw meat and
  // fish, dairy, deli, frozen veg, eggs in shell, whole fruit and veg and packet goods have none: one tap would skip the
  // use-by on their packet. The cook always confirms it before it is saved.
  const usualSpots = new Map([
    'Cooked fish (seafood row)', 'Cooked shellfish', 'Leftover cooked meat or vegetable dishes', 'Stock-based gravy and steak sauces',
    'Leftover cooked poultry and fish', 'Soups', 'Vegetable-based pasta sauces', 'Cream-based sauces', 'Cooked rice and pasta',
    'Prepared coleslaw, potato or pasta salad', 'Prepared side or garden salads', 'Hard-cooked eggs', 'Soft or semi-cooked eggs',
    'House-made desserts', 'Cut or processed fruit and vegetables', 'Fresh eggs out of shell', 'Mesclun, rocket or spinach',
    'Iceberg or cos lettuce'
  ].map(category => [category, 'fridge']));
  function usualSpot(category) { return usualSpots.get(category) || ''; }

  function normalise(text) {
    return text.toLowerCase().replace(/[-\u2010-\u2014]/g, ' ').replace(/&/g, ' and ').replace(/[^\S\r\n]+/g, ' ').trim();
  }

  // These categories name a finished dish that the line can ask someone to make.
  // In "prep raw chicken", the operation on the chicken is unknown.
  const dishes = new Set([
    'Soups', 'Prepared coleslaw, potato or pasta salad', 'Prepared side or garden salads',
    'Vegetable-based pasta sauces', 'Cream-based sauces', 'House-made desserts'
  ]);
  const matches = new Map();
  const chart = new Map();
  const reviews = new Map();
  for (const [category, fridge, vac, freezer, names, uncertain = []] of rows) {
    chart.set(category, { fridge, vac, freezer });
    for (const name of [category, ...names]) {
      const key = normalise(name);
      if (matches.has(key) && matches.get(key) !== category) throw new Error('Two food categories match ' + key);
      matches.set(key, category);
    }
    for (const name of uncertain) {
      const key = normalise(name);
      if (!reviews.has(key)) reviews.set(key, []);
      reviews.get(key).push(category);
    }
  }

  function matchFoodCategory(text) {
    const line = typeof text === 'string' && text.length <= 400 ? normalise(text) : '';
    const name = line.replace(/^(?:make|prep|prepare) /, '');
    const choices = reviews.get(name);
    if (choices) return { status: 'review', categories: [...choices] };
    const category = matches.get(name);
    if (category && (line === name || dishes.has(category))) return { status: 'matched', categories: [category] };
    return { status: 'unmatched', categories: [] };
  }

  const categories = Object.freeze([...chart.keys()]);
  const storageNames = ['fridge', 'vac', 'freezer'];
  const dayMs = 86400000;
  const stateLabels = {
    blocked: 'Ask the chef', review: 'Check label', upcoming: 'Later', due: 'Last day today',
    overdue: 'Too old', quality: 'Is it still good?', stock: 'Find this tub',
    quiet: 'Checked', terminal: 'Finished', future: 'Not saved yet'
  };

  function rule(category, storage) {
    if (!chart.has(category)) return { kind: 'review', text: 'Choose the kind of food.' };
    if (!storageNames.includes(storage)) return { kind: 'review', text: 'Choose how the tub is stored.' };
    const cell = chart.get(category)[storage];
    if (typeof cell === 'number') return { kind: 'fixed', days: cell, text: cell + (cell === 1 ? ' day' : ' days') };
    if (cell === '4 weeks') return { kind: 'fixed', days: 28, text: cell };
    if (/^\d+ months?$/.test(cell)) return { kind: 'fixed', months: parseInt(cell, 10), text: cell };
    switch (cell) {
      case 'Up to a year': return { kind: 'review', maxMonths: 12, text: 'Up to a year. Ask the chef for the real limit.' };
      case 'Check UB': return { kind: 'useby', text: 'Check the use-by on the packet.' };
      case 'Check BB':
      case 'Refer to BB': return { kind: 'bestbefore', text: 'Check the best-before on the packet for quality.' };
      case 'WIBIT': return { kind: 'quality', text: 'Would I buy it? Look at how good the fruit or vegetables are.' };
      case 'Do not vacuum pack':
      case 'Do not freeze': return { kind: 'blocked', text: cell + '.' };
      default: return { kind: 'review', text: 'The food chart gives no time for this. Ask the chef.' };
    }
  }

  // Work only with a supplied calendar date. Today and the tick instant come from the book's kitchen clock.
  function dateMs(value) {
    if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return NaN;
    const ms = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value ? ms : NaN;
  }
  function isoDay(ms) {
    if (!Number.isFinite(ms) || Math.abs(ms) > 8640000000000000) return '';
    const value = new Date(ms).toISOString().split('T')[0];
    return Number.isFinite(dateMs(value)) ? value : '';
  }
  function addDays(date, days) {
    return Number.isSafeInteger(days) ? isoDay(dateMs(date) + days * dayMs) : '';
  }
  // Month limits use the calendar anniversary. At month end, clamp the anniversary first.
  // The prep/opening day counts as day one for days, weeks and calendar months.
  function monthLimit(made, months) {
    const ms = dateMs(made);
    if (!Number.isFinite(ms)) return '';
    const start = new Date(ms), year = start.getUTCFullYear(), month = start.getUTCMonth() + months;
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return isoDay(Date.UTC(year, month, Math.min(start.getUTCDate(), last) - 1));
  }
  function validDate(value) { return Number.isFinite(dateMs(value)); }
  function earlier(a, b) { return !a ? b : !b || a < b ? a : b; }

  // Only the physical outcome closes the tub. A quality assessment and an acknowledgement of
  // finding stock have independent dates. The caller supplies the outstanding recheck, if any.
  function classify(batch, day) {
    batch = batch && typeof batch === 'object' && !Array.isArray(batch) ? batch : {};
    const selected = rule(batch.category, batch.storage);
    const useBy = validDate(batch.useBy) ? batch.useBy : '';
    const made = validDate(batch.made) ? batch.made : '';
    const tickDay = Number.isSafeInteger(batch.tickAt) && batch.tickAt > 0 ? isoDay(batch.tickAt + 10 * 3600000) : '';
    const chartDue = selected.days ? addDays(made, selected.days - 1) :
      selected.months ? monthLimit(made, selected.months) : '';
    const chartCeiling = selected.maxMonths ? monthLimit(made, selected.maxMonths) : '';
    const quality = selected.kind === 'bestbefore' || selected.kind === 'quality';
    const qualityValue = selected.kind === 'bestbefore' ? batch.bestBefore : batch.checkOn;
    const qualityDue = quality && validDate(qualityValue) ? qualityValue : '';
    const qualityChecked = !!(qualityDue && validDate(batch.qualityOn) && batch.qualityOn >= qualityDue && batch.qualityOn <= day);
    const safetyDue = earlier(chartDue, useBy);
    const recheck = validDate(batch.recheckOn) && batch.recheckOn <= day ? batch.recheckOn : '';
    const due = quality && !qualityChecked ? earlier(qualityDue, safetyDue) : safetyDue || qualityDue;
    let kind = selected.kind;
    if (useBy && due === useBy && kind !== 'blocked' && kind !== 'review') kind = 'useby';
    function result(state, activeRecheck = recheck, reason = selected.text) {
      return { state, kind, due, chartDue, chartCeiling, useBy, qualityDue, safetyDue, qualityChecked, recheck: activeRecheck,
        attention: ['blocked', 'review', 'due', 'overdue', 'quality', 'stock'].includes(state),
        label: stateLabels[state], reason };
    }
    if (['used', 'discarded', 'cancelled'].includes(batch.outcome)) return result('terminal', '');
    if (!validDate(day)) return result('review', '', 'The date of this check is wrong. Ask the chef.');
    if (tickDay && day < tickDay || !tickDay && made && day < made) return result('future', '');
    if (selected.kind === 'blocked') return result('blocked');
    // A readable package deadline applies even while the cook is filling in the other facts.
    if (useBy && useBy <= day && (safetyDue === useBy || !made || (tickDay && made > tickDay))) {
      kind = 'useby';
      return Object.assign(result(useBy === day ? 'due' : 'overdue'), { due:useBy, safetyDue:useBy });
    }
    if (!made || (tickDay && made > tickDay)) return result('review', recheck, 'Check the date on the tub. Fill in the day it was made or opened.');
    if (batch.tickAt != null && !tickDay ||
        ['useBy', 'bestBefore', 'checkOn', 'qualityOn', 'recheckOn'].some(k => batch[k] != null && batch[k] !== '' && !validDate(batch[k]))) {
      return result('review', recheck, 'Check the dates against the labels on the packets.');
    }
    if (selected.kind === 'review') return result('review');
    if (safetyDue && safetyDue <= day) {
      // A package use-by still applies after an earlier quality check, and wins a same-day tie.
      if (safetyDue === useBy) kind = 'useby';
      const answer = result(safetyDue === day ? 'due' : 'overdue');
      answer.due = safetyDue;
      return answer;
    }
    if (selected.kind === 'useby' && !useBy) return result('review', recheck, 'Add the use-by date from the packet.');
    if (quality && !qualityDue) return result('review', recheck, selected.kind === 'bestbefore' ?
      'Add the best-before date from the packet.' : 'Choose a day to look at this tub again.');
    if (selected.kind === 'fixed' && !chartDue) return result('review', recheck, 'Check the date on the tub.');
    if (quality && !qualityChecked && qualityDue <= day) return result('quality');
    if (recheck) return result('stock');
    if (qualityChecked && !safetyDue) return result('quiet');
    return result('upcoming');
  }

  // Dated records owned or named by this ledger row. A long-lived tub can outlast the ordinary backup window.
  function linkedLines(b) {
    if (!b || !validDate(b.sourceDay) || !/^[a-zA-Z0-9_-]{1,160}$/.test(b.sourceId || '') ||
        !Number.isSafeInteger(b.tickAt) || b.tickAt <= 0 || b.id !== b.sourceDay + '~' + b.sourceId + '~' + b.tickAt) {
      throw new Error('Invalid expiry batch identity in backup.');
    }
    const links = [{ group: 'days', day: b.sourceDay, id: b.sourceId }];
    for (const plan of [b, b.moreBefore || {}]) {
      if (!plan.planDay && !plan.planId) continue;
      if (!validDate(plan.planDay) || !/^[a-zA-Z0-9_-]{1,160}$/.test(plan.planId || '')) throw new Error('Invalid expiry Prep link in backup.');
      links.push({ group: 'days', day: plan.planDay, id: plan.planId });
    }
    if (b.wasteDay || b.outcome === 'discarded') {
      if (!validDate(b.wasteDay)) throw new Error('Invalid expiry Wastage link in backup.');
      links.push({ group: 'waste', day: b.wasteDay, id: b.id });
    }
    return links;
  }

  const api = Object.freeze({ categories, matchFoodCategory, usualSpot, rule, classify, validDate, addDays, linkedLines });
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  window.LK_FOOD_EXPIRY = api;
})();
