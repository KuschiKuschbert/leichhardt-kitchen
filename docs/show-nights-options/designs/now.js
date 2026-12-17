/* The card as it is today, drawn from the same synthetic shows as A, B and C, so the measurements compare like with
   like: 14 days only, no genre, a second show the same night not said, a cancelled show gone (preview only). */
window.SN_DRAW = function (view) {
  var SN = window.SN; if (/^team/.test(view)) return;
  var cut = function (days) { var o = []; days.forEach(function (d) { SN.on(d).filter(function (x) { return !x.x; }).forEach(function (x, i) { o.push(SN.row(Object.assign({}, x, { g: '', t2: '' }), i ? '' : SN.day(d).replace(/ \w{3}$/, ''))); }); }); return o; };
  var r1 = cut(SN.week(0)), r2 = cut(SN.week(1));
  SN.card('<div class="ev-cols"><div class="ev-wk"><h4 class="ev-wl">This week</h4>' + SN.list(r1) + '</div>' +
    '<div class="ev-wk"><details id="ev-next"' + (SN.wide() ? ' open' : '') + '><summary class="tm-fold">Next week<small>' + r2.length + ' events</small></summary><h4 class="ev-wl">Next week</h4>' + SN.list(r2) + '</details></div></div>');
};
