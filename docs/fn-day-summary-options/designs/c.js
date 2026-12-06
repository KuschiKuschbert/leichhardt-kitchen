/* Design C, "The day's prep comes first": each day is a card whose head holds the date, a quiet count and, right under
   it, the day's platters in one line, each linked to its recipe card. Ingredients opens from that line, so the prep
   for the day reads before the functions. The To make for the day box at the foot goes (say it once). Missing cards
   and amounts to come are said in the head, closed or open. */
(function () {
  var dp = window.__dp, esc = dp.esc, OPEN = window.__dpC = window.__dpC || {};
  function head(d, n) {
    var tot = {}, order = [];
    n.fns.forEach(function (f) { (f.lines || []).forEach(function (l) { if (!tot[l.rid]) { tot[l.rid] = { rid: l.rid, name: dp.M.short(l.name), q: 0 }; order.push(tot[l.rid]); } tot[l.rid].q += +l.qty || 0; }); });
    order.sort(function (a, b) { return b.q - a.q || (a.name < b.name ? -1 : 1); });
    var plats = order.reduce(function (s, x) { return s + x.q; }, 0), open = !!OPEN[d.day];
    var warn = [];
    if (n.missing.length) warn.push('<span class="dpc-miss">No card: ' + esc(n.missing.join(', ')) + '</span>');
    if (n.toCome) warn.push(n.toCome + (n.toCome === 1 ? ' amount' : ' amounts') + ' to come');
    var list = open ? '<ul class="dpc-ings">' + n.items.map(function (e) {
      return '<li><b class="' + (e.read || e.ranged ? '' : 'dpc-tc') + '">' + esc(dp.amt(e)) + '</b> ' + dp.recipeLink(e) + '</li>'; }).join('') + '</ul>' : '';
    return '<div class="dpc-prep"><p class="dpc-count">' + n.fns.length + (n.fns.length === 1 ? ' function' : ' functions') + ' · ' + plats + ' platters</p>' +
      '<p class="dpc-plats">' + order.map(function (x) { return '<a href="#/r/' + encodeURIComponent(x.rid) + '"><b>' + x.q + '</b> ' + esc(x.name) + '</a>'; }).join('<span aria-hidden="true"> · </span>') + '</p>' +
      '<button type="button" class="tm-fold dpc-tog" aria-expanded="' + open + '" data-dp="' + d.day + '">' + (open ? 'Hide the ingredients' : 'Ingredients for the day (' + n.items.length + ')') + (warn.length ? '<span class="dpc-warn"> · ' + warn.join(' · ') + '</span>' : '') + '</button>' + list + '</div>';
  }
  function draw() {
    dp.days().forEach(function (d) {
      d.el.classList.add('dpc-card'); d.el.setAttribute('data-dp-day', d.day);
      var n = dp.needs(d.day), t = d.el.querySelector('.fn-dtot');
      if (!n.fns.length) return;
      if (t) t.remove();
      var h = d.el.querySelector('.fn-day-h, .fn-sec-acts'), x = document.createElement('div'); x.innerHTML = head(d, n);
      h.parentNode.insertBefore(x.firstChild, h.nextSibling);
    });
  }
  window.__dpOpen = function (day) { OPEN[day] = !OPEN[day]; var b = document.querySelector('.dpc-tog[data-dp="' + day + '"]'); if (!b) return false;
    var d = dp.days().filter(function (x) { return x.day === day; })[0], n = dp.needs(day), x = document.createElement('div'); x.innerHTML = head(d, n);
    b.parentNode.replaceWith(x.firstChild); return { taps: 1, open: OPEN[day] }; };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.dpc-tog'); if (b) window.__dpOpen(b.getAttribute('data-dp')); });
  draw();
})();
