/* The mix, M (lead's synthesis of the seven scores, 17 Dec 2026): A's rows, with the repairs the scorers asked for.
   - The genre on every show line, both weeks too (A).
   - A cancelled show keeps its row: "Cancelled:" first in bold ink, the name in ink, nothing struck (A's word, without
     its strike: the screen designer, the new starter and the cook). "Postponed:" the same way.
   - Two shows one night: the times stacked in the time column (A) and "2 shows" in the grey line, so 18:00 over 20:00
     never reads as 18:00 to 20:00 (the new starter).
   - The season: its own closed line at the card's foot, under both weeks, closed at every width (B's own fold, A's
     closed default; the screen designer, the UI and UX designer, the skeptic). Its closed line says what is inside:
     "Shows ahead · 8 shows, to 27 Aug · 1 cancelled", the cancelled one not counted as a show.
   - The month on every far date, no month headings; one small year line where the year turns ("2027").
   - Today's team: unchanged, except a cancelled show is skipped in the strip (C's strip idea, without "Cancelled" in a
     roster cell). No foot line pointing to Today's team, no list under its strip. */
window.SN_DRAW = function (view) {
  var SN = window.SN; if (/^team/.test(view)) return;
  if (view === 'fn-cancel') SN.shows[0].x = 'Cancelled';
  var two = function (x) { return x.t2 ? Object.assign({}, x, { g: [x.g, '2 shows'].filter(Boolean).join(' \u00b7 ') }) : x; };
  var rows = function (days) { var o = []; days.forEach(function (d) { SN.on(d).forEach(function (x, i) { o.push(SN.row(two(x), i ? '' : SN.day(d))); }); }); return o; };
  var ahead = SN.ahead(), on = ahead.filter(function (x) { return !x.x; }), off = ahead.length - on.length, rs = [], yr = SN.today.slice(0, 4);
  ahead.forEach(function (x) {
    if (x.d.slice(0, 4) !== yr) { yr = x.d.slice(0, 4); rs.push('</ul><h5 class="sn-mh">' + yr + '</h5><ul>'); }
    rs.push(SN.row(two(x), SN.day(x.d, true)));
  });
  var lastDay = SN.day(on[on.length - 1].d, true).replace(/^\w+ /, '');
  var sum = on.length + ' shows, to ' + lastDay + (off ? ' \u00b7 ' + off + ' cancelled' : '');
  var r2 = rows(SN.week(1));
  SN.card('<div class="ev-cols"><div class="ev-wk"><h4 class="ev-wl">This week</h4>' + SN.list(rows(SN.week(0))) + '</div>' +
    '<div class="ev-wk"><details id="ev-next"' + (SN.wide() ? ' open' : '') + '><summary class="tm-fold">Next week<small>' + r2.length + ' events</small></summary><h4 class="ev-wl">Next week</h4>' + SN.list(r2) + '</details></div></div>' +
    '<details class="sn-season sn-keep" id="sn-ahead"><summary class="tm-fold">Shows ahead<small>' + sum + '</small></summary><ul>' + rs.join('') + '</ul></details>');
  SN.css('.ev-card li.sn-x .ev-n, .ev-card li.sn-x .ev-a { text-decoration: none; color: inherit; }' +
    '#sn-ahead { margin-top: 0.45rem; } .ev-card #sn-ahead[open] > summary { display: flex; } .ev-card #sn-ahead > ul:first-of-type:empty { display: none; }' +
    '@media (min-width: 1100px) { #sn-ahead[open] > ul { columns: 2; column-gap: 1.6rem; } #sn-ahead li { break-inside: avoid; } }');
};
