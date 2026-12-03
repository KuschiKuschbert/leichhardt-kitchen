/*
  Queensland public holidays (3 Dec 2026, docs/holiday-orders-options/brief.md, step 2). Worked out by rule, so there
  is no list to type in each year. The rules are the Queensland Government's (qld.gov.au, public holidays, read on
  3 Dec 2026), and tests/qld-holidays.test.js pins every date that page lists for 2026, 2027 and 2028:
    New Year's Day 1 Jan; on a Saturday or Sunday, the Monday after is added.
    Australia Day 26 Jan; on a Saturday or Sunday, it moves to the Monday after.
    Good Friday, the day after Good Friday, Easter Sunday and Easter Monday.
    Anzac Day 25 Apr; on a Sunday, it moves to Monday 26 Apr (on a Saturday it stays).
    Labour Day, the first Monday in May. The King's Birthday, the first Monday in October.
    Christmas Eve from 18:00 (a part day). Christmas Day and Boxing Day; one on a weekend adds the next free weekday.
  Show holidays are local and left out: [the Rockhampton show holiday: to come].
  Lazy: loaded by js/prep.js only for the holiday question on Home and the Holiday orders box. Never in the shell.
  Also run by node (the tests). Dates are YYYY-MM-DD, worked out in UTC so the phone's own time zone never moves them.
*/
(function () {
  'use strict';
  var DY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // holidays within this many days of each other are one holiday period (Christmas and New Year, Easter)
  var GAP = 6;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(t) { return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); }
  function utc(y, m, d) { return new Date(Date.UTC(y, m - 1, d)); }
  function at(day) { var p = String(day).split('-'); return utc(+p[0], +p[1], +p[2]); }
  function shift(day, n) { var t = at(day); t.setUTCDate(t.getUTCDate() + n); return ymd(t); }
  function dow(day) { return at(day).getUTCDay(); }
  function daysTo(a, b) { return Math.round((at(b) - at(a)) / 86400000); }
  function isDay(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(at(s)) === s; }
  // Easter Sunday (the Gregorian rule, Meeus)
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return ymd(utc(y, mo, da));
  }
  function firstMonday(y, m) { var d = ymd(utc(y, m, 1)); return shift(d, (8 - dow(d)) % 7); }
  /* One year's holidays, by date: [{ day, name, part }]. part: Christmas Eve, from 18:00 only. A weekend Christmas,
     Boxing Day or New Year's Day adds the next weekday that is not already a holiday (Christmas on a Saturday: Mon 27
     and, for Boxing Day on the Sunday, Tue 28). */
  function year(y) {
    var out = [], taken = {};
    function add(day, name, part) { out.push({ day: day, name: name, part: !!part }); if (!part) taken[day] = 1; }
    function extra(day, name) {
      var w = dow(day); if (w !== 0 && w !== 6) return;
      var d = shift(day, 1); while (dow(d) === 0 || dow(d) === 6 || taken[d]) d = shift(d, 1);
      add(d, name + ' (extra day)');
    }
    var ny = y + '-01-01'; add(ny, 'New Year\'s Day'); extra(ny, 'New Year\'s Day');
    var au = y + '-01-26'; add(dow(au) === 6 ? shift(au, 2) : dow(au) === 0 ? shift(au, 1) : au, 'Australia Day');
    var es = easter(y);
    add(shift(es, -2), 'Good Friday'); add(shift(es, -1), 'Easter Saturday'); add(es, 'Easter Sunday'); add(shift(es, 1), 'Easter Monday');
    var an = y + '-04-25'; add(dow(an) === 0 ? shift(an, 1) : an, 'Anzac Day');
    add(firstMonday(y, 5), 'Labour Day');
    add(firstMonday(y, 10), 'King\'s Birthday');
    add(y + '-12-24', 'Christmas Eve, from 18:00', true);
    var xm = y + '-12-25', bx = y + '-12-26';
    add(xm, 'Christmas Day'); add(bx, 'Boxing Day');
    extra(xm, 'Christmas Day'); extra(bx, 'Boxing Day');
    return out.sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : 0; });
  }
  // every holiday from one day to another, both included
  function between(from, to) {
    var out = [];
    for (var y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) year(y).forEach(function (h) { if (h.day >= from && h.day <= to) out.push(h); });
    return out;
  }
  // the holiday on a day, or null (a part day too)
  function on(day) { if (!isDay(day)) return null; return year(+day.slice(0, 4)).filter(function (h) { return h.day === day; })[0] || null; }
  // what a period is called: "Christmas and New Year", "Easter", "Australia Day"
  function label(n) {
    return /^Christmas|^Boxing/.test(n) ? 'Christmas' : /^New Year/.test(n) ? 'New Year' : /Easter|Good Friday/.test(n) ? 'Easter' :
      n === 'King\'s Birthday' ? 'the King\'s Birthday' : n;
  }
  /* The holiday periods whose first full day is from `from` on, up to `days` later: [{ id, name, days, first, last }].
     id is its first full day. Full days only: Christmas Eve's evening never starts or names a period. */
  function periods(from, days) {
    var to = shift(from, days || 60), hs = between(shift(from, -GAP), shift(to, 30)).filter(function (h) { return !h.part; }), out = [];
    hs.forEach(function (h) {
      var p = out[out.length - 1];
      if (p && daysTo(p.last, h.day) <= GAP) { p.days.push(h.day); p.last = h.day; if (p.names.indexOf(label(h.name)) < 0) p.names.push(label(h.name)); }
      else out.push({ days: [h.day], first: h.day, last: h.day, names: [label(h.name)] });
    });
    return out.filter(function (p) { return p.first >= from && p.first <= to; }).map(function (p) {
      var n = p.names.join(' and ');
      return { id: p.first, name: n.charAt(0).toUpperCase() + n.slice(1), days: p.days, first: p.first, last: p.last, many: p.names.length > 1 };
    });
  }
  // "Fri 25, Sat 26 and Mon 28 Dec, Fri 1 Jan": by month, the last of each month with its month
  function daysText(list) {
    var ms = [];
    list.forEach(function (d) {
      var t = at(d), m = MON[t.getUTCMonth()], g = ms[ms.length - 1], w = DY[t.getUTCDay()] + ' ' + t.getUTCDate();
      if (g && g.m === m) g.ws.push(w); else ms.push({ m: m, ws: [w] });
    });
    return ms.map(function (g) { return (g.ws.length < 2 ? g.ws[0] : g.ws.slice(0, -1).join(', ') + ' and ' + g.ws[g.ws.length - 1]) + ' ' + g.m; }).join(', ');
  }
  var Q = { v: 1, year: year, between: between, on: on, periods: periods, daysText: daysText, easter: easter, GAP: GAP };
  if (typeof module === 'object' && module.exports) { module.exports = Q; return; }
  window.LK_QLD = Q;
})();
