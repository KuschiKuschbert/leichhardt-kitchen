/* Design A, "In the Next week fold" (changes the least; frame placement a). The card keeps its two weeks. Next week's
   fold ends with its own closed line, "Shows ahead · 9 shows, to 27 Aug": a tap lists every ticketed show past the 14
   days, each date with its month. Closed by default on every width, so the season adds one line, never a list. The genre joins the grey
   line on every show ("Concert · Hip hop, rap · one-off"); two shows on one night stack their times in the time column;
   a cancelled show keeps its row, "Cancelled:" in bold words, its name struck through. Today's team is unchanged. */
window.SN_DRAW = function (view) {
  var SN = window.SN; if (/^team/.test(view)) return;
  var ahead = SN.ahead(), r1 = SN.rows(SN.week(0)), r2 = SN.rows(SN.week(1));
  var rs = ahead.map(function (x) { return SN.row(x, SN.day(x.d, true)); });
  var foldSum = '<summary class="tm-fold">Next week<small>' + r2.length + ' events</small></summary>';
  var lastDay = SN.day(ahead[ahead.length - 1].d, true).replace(/^\w+ /, '');
  var inner = '<div class="ev-cols"><div class="ev-wk"><h4 class="ev-wl">This week</h4>' + SN.list(r1) + '</div>' +
    '<div class="ev-wk"><details id="ev-next"' + (SN.wide() ? ' open' : '') + '>' + foldSum + '<h4 class="ev-wl">Next week</h4>' + SN.list(r2) +
    '<details class="sn-season sn-keep" id="sn-ahead"><summary class="tm-fold">Shows ahead<small>' + ahead.length + ' shows, to ' + lastDay + '</small></summary>' + SN.list(rs) + '</details></details></div></div>';
  SN.card(inner);
  SN.css('#sn-ahead { margin-top: 0.45rem; } #ev-next[open] > #sn-ahead > summary { display: flex; }');
};
