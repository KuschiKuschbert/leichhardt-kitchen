/*
  Amounts (22 Oct 2026): reads the amount typed on a prep or order line ("2 L", "2l", "2 litres", "1/2 tub", "3 tubs")
  into a number and one unit, so the book can add amounts up and group the usual amounts. What was typed is always kept
  as it is; this only reads it. Anything it cannot read for sure (a word, a range, two amounts) gives null, and the book
  treats the line as before.
  Shared: the phone (window.LK_AMT, loaded before js/prep.js) and node (scripts/nightly-learn.mjs, tests/amounts-check.js).
*/
(function () {
  'use strict';
  // one unit for each spelling people write; the units the book already shows (wastage: g, kg, L, portions, pieces)
  var UNITS = {
    g: 'g', gm: 'g', gms: 'g', gr: 'g', gram: 'g', grams: 'g', gramme: 'g', grammes: 'g',
    kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg',
    ml: 'ml', mls: 'ml', millilitre: 'ml', millilitres: 'ml', milliliter: 'ml', milliliters: 'ml',
    l: 'L', lt: 'L', ltr: 'L', ltrs: 'L', litre: 'L', litres: 'L', liter: 'L', liters: 'L',
    portion: 'portions', portions: 'portions', port: 'portions', serve: 'portions', serves: 'portions',
    pc: 'pieces', pcs: 'pieces', piece: 'pieces', pieces: 'pieces', ea: 'pieces', each: 'pieces', x: 'pieces',
    tub: 'tubs', tubs: 'tubs', tray: 'trays', trays: 'trays', batch: 'batches', batches: 'batches',
    bunch: 'bunches', bunches: 'bunches', pack: 'packs', packs: 'packs', packet: 'packs', packets: 'packs',
    box: 'boxes', boxes: 'boxes', bag: 'bags', bags: 'bags', bottle: 'bottles', bottles: 'bottles',
    tin: 'tins', tins: 'tins', can: 'tins', cans: 'tins', jar: 'jars', jars: 'jars', bucket: 'buckets', buckets: 'buckets',
    platter: 'platters', platters: 'platters', pan: 'pans', pans: 'pans', container: 'containers', containers: 'containers',
    slab: 'slabs', slabs: 'slabs', whole: 'whole', pkt: 'packs', pkts: 'packs', cob: 'cobs', cobs: 'cobs',
    doz: 'dozen', dozen: 'dozen', case: 'cases', cases: 'cases', carton: 'cartons', cartons: 'cartons', loaf: 'loaves', loaves: 'loaves'
  };
  var FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
  // "1,000" and "12,500.5" use the comma between groups of three digits (Australian); "1,5" is still 1.5
  var THOUSANDS = /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/;
  function num(s) {
    s = String(s).trim();
    if (FRAC[s] != null) return FRAC[s];
    var m = s.match(/^(\d+)\s*([½¼¾⅓⅔])$/);
    if (m) return +m[1] + FRAC[m[2]];
    m = s.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (m) return +m[2] ? +m[1] / +m[2] : NaN;
    m = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (m) return +m[3] ? +m[1] + +m[2] / +m[3] : NaN;
    if (THOUSANDS.test(s)) return +s.replace(/,/g, '');
    if (/^\d+([.,]\d+)?$/.test(s)) return +s.replace(',', '.');
    return NaN;
  }
  /* "2 L" -> { n: 2, u: 'L' }; "3" -> { n: 3, u: '' }; "half a tub", "2-3 kg", "1 kg + 500 g" -> null */
  function parse(text) {
    // "300 g total" on a platter card is the same as "300 g"
    var t = String(text == null ? '' : text).trim().toLowerCase().replace(/\s+/g, ' ').replace(/ total$/, '');
    if (!t || t.length > 40) return null;
    var m = t.match(/^(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?|\d+\s+\d+\s*\/\s*\d+|\d*\s*[½¼¾⅓⅔])\s*([a-z]+)?\.?$/);
    if (!m) return null;
    var n = num(m[1].replace(/\s+(?=[½¼¾⅓⅔])/, ''));
    if (!(n > 0) || n >= 100000) return null;
    var u = '';
    if (m[2]) { u = UNITS[m[2]]; if (!u) return null; }
    return { n: Math.round(n * 1000) / 1000, u: u };
  }
  /* A key that is the same for the same amount however it was typed ("2 L", "2l", "2 litres": "2 L"), and the typed text
     itself (lower case, single spaces) when it cannot be read. */
  function key(text) {
    var a = parse(text);
    if (a) return a.n + (a.u ? ' ' + a.u : '');
    return String(text == null ? '' : text).trim().toLowerCase().replace(/\s+/g, ' ');
  }
  /* An amount to show: grams over a kilo as kg, millilitres over a litre as L, no trailing zeros ("1.5 kg", "50 pieces"),
     and exactly one of a counted unit in the singular ("1 pack", not "1 packs", owner 6 Dec 2026). Only the words on
     screen and on paper change: key() and parse() still give "packs", so saved lines and groups are as before. */
  var ONE = {
    pieces: 'piece', portions: 'portion', tubs: 'tub', trays: 'tray', batches: 'batch', bunches: 'bunch', packs: 'pack',
    boxes: 'box', bags: 'bag', bottles: 'bottle', tins: 'tin', jars: 'jar', buckets: 'bucket', platters: 'platter',
    pans: 'pan', containers: 'container', slabs: 'slab', cobs: 'cob', cases: 'case', cartons: 'carton', loaves: 'loaf'
  };
  function say(n, u) {
    if (u === 'g' && n >= 1000) { n = n / 1000; u = 'kg'; }
    if (u === 'ml' && n >= 1000) { n = n / 1000; u = 'L'; }
    var v = String(Math.round(n * 100) / 100);
    if (v === '1' && ONE[u]) u = ONE[u];
    return u ? v + ' ' + u : v;
  }
  /* Recipe amounts: keep the unit as written and multiply only a clear amount or range. Reuse num() so fractions
     keep their precision. Descriptions, alternatives and placeholders need the chef's own check. */
  function scale(text, factor) {
    if (typeof factor !== 'number' || !isFinite(factor) || factor <= 0) return null;
    var t = String(text == null ? '' : text).trim();
    if (!t || t.length > 40) return null;
    var number = '(?:\\d+\\s+\\d+\\s*\\/\\s*\\d+|\\d+\\s*\\/\\s*\\d+|\\d*\\s*[½¼¾⅓⅔]|\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:[.,]\\d+)?)';
    var m = new RegExp('^(about\\s+|approx\\.?\\s+)?(' + number + ')(?:(\\s*(?:to|-)\\s*)(' + number + '))?(\\s*[a-z]+(?:\\s+total)?\\.?)?$', 'i').exec(t);
    if (!m) return null;
    var suffix = m[5] || '', unit = suffix.trim().toLowerCase().replace(/\.$/, '').replace(/ total$/, '');
    if (unit && !UNITS[unit] && !/^(?:slices?|leaf|leaves|scoops?|strips?|heads?|sprigs?|tsp|tbsp|teaspoons?|tablespoons?)$/.test(unit)) return null;
    function times(s) {
      var n = num(s) * factor, rounded = Math.round(n * 1000000) / 1000000;
      return isFinite(n) && n > 0 && n <= 9007199254740991 && rounded > 0 ? String(rounded) : null;
    }
    // "1-1/2 kg" is one and a half, not a range: a whole number, a dash, then a fraction under one
    var frac = m[4] && /^\s*-\s*$/.test(m[3]) && /^\d+$/.test(m[2]) && /^(\d+)\s*\/\s*(\d+)$/.exec(m[4]);
    if (frac && +m[2] > 0 && +frac[1] < +frac[2]) {
      var mixed = times(m[2] + ' ' + frac[1] + '/' + frac[2]);
      return mixed === null || ((m[1] || '') + mixed + suffix).length > 40 ? null : (m[1] || '') + mixed + suffix;
    }
    var first = times(m[2]), last = m[4] ? times(m[4]) : '';
    if (first === null || last === null) return null;
    var out = (m[1] || '') + first + (m[4] ? m[3] + last : '') + suffix;
    return out.length <= 40 ? out : null;
  }
  var A = { parse: parse, key: key, say: say, scale: scale, num: num, UNITS: UNITS };
  if (typeof module === 'object' && module.exports) { module.exports = A; return; }
  window.LK_AMT = A;
})();
