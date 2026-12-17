/* Design B, "A shows fold of its own" (rethinks the card; frame placement b, with the 1920 width used). The two weeks
   stay as they are, quiet: no genre there. The season is its own fold at the card's foot, "Shows ahead", grouped under
   month headings, each date with its month, the genre in its grey line. A second show the same night is said after the
   kind ("also 20:00"). A cancelled show keeps its row and says "Cancelled" in words, nothing struck. On the 1920 front of
   house screen the shows are a third column beside the two weeks: the next five, then "6 more shows" folded, so the
   column is about as tall as the weeks. */
window.SN_DRAW = function (view) {
  var SN = window.SN; if (/^team/.test(view)) return;
  var ahead = SN.ahead(), plain = function (days) { var o = []; days.forEach(function (d) { SN.on(d).forEach(function (x, i) { o.push(SN.row(Object.assign({}, x, { g: '' }), i ? '' : SN.day(d))); }); }); return o; };
  var r1 = plain(SN.week(0)), r2 = plain(SN.week(1)), groups = [], last = '';
  var cap = SN.wide() ? 5 : 99;
  ahead.forEach(function (x, i) {
    if (i === cap) { groups.push('</ul><details class="sn-more"><summary class="tm-fold">More shows<small>' + (ahead.length - cap) + ', to ' + SN.day(ahead[ahead.length - 1].d, true).replace(/^\w+ /, '') + '</small></summary><ul>'); last = ''; }
    var m = SN.month(x.d); if (m !== last) { groups.push('</ul><h5 class="sn-mh">' + SN.esc(m) + '</h5><ul>'); last = m; }
    var y = Object.assign({}, x, { t2: '' }); if (x.t2) y.g = [x.g, 'also ' + x.t2].filter(Boolean).join(' \u00b7 ');
    if (x.x) { y = Object.assign({}, y, { x: '' }); y.k = 'Cancelled'; y.g = ''; }
    groups.push(SN.row(y, SN.day(x.d, true)));
  });
  var lastDay = SN.day(ahead[ahead.length - 1].d, true).replace(/^\w+ /, '');
  var season = '<div class="ev-wk sn-season"><details id="sn-ahead" class="sn-keep"' + (SN.wide() ? ' open' : '') + '><summary class="tm-fold">Shows ahead<small>' + ahead.length + ' shows, to ' + lastDay + '</small></summary><h4 class="ev-wl">Shows ahead</h4><ul>' + groups.join('') + '</ul>' + (ahead.length > cap ? '</details>' : '') + '</details></div>';
  var inner = '<div class="ev-cols sn-3"><div class="ev-wk"><h4 class="ev-wl">This week</h4>' + SN.list(r1) + '</div>' +
    '<div class="ev-wk"><details id="ev-next"' + (SN.wide() ? ' open' : '') + '><summary class="tm-fold">Next week<small>' + r2.length + ' events</small></summary><h4 class="ev-wl">Next week</h4>' + SN.list(r2) + '</details></div>' + season + '</div>';
  SN.card(inner);
  SN.css('.sn-season h5.sn-mh:first-of-type { margin-top: 0.2rem; } .sn-more { margin-top: 0.35rem; } .ev-card .sn-more[open] > summary { display: flex; }' +
    '@media (min-width: 1100px) { .ev-cols.sn-3 { grid-template-columns: 1fr 1fr 1fr; } }' +
    '@media (max-width: 1099px) { .sn-season { margin-top: 0.4rem; } }');
};
