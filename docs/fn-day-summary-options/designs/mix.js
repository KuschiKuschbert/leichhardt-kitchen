/* The recommended mix (lead synthesis after round 2): A's box at the foot of the day, opening in place; B's rule on a
   phone and edge from 768 px; the book's fold (.tm-fold) with plain words, "Show the day's ingredients"; a platter
   with no card said in words outside the fold (it stops a mistake, so it is never folded); the open list in the
   groups Orders already uses (Made in the kitchen, Check you have, To order), amount first, "for N platters"; links
   only where a card exists (each platter in the counts, each house-made ingredient). No ingredient count. */
(function () {
  var dp = window.__dp, esc = dp.esc, OPEN = window.__dpM = window.__dpM || {}, D = window.LK_DATA;
  var KINDS = [['made', 'Made in the kitchen'], ['check', 'Check you have'], ['order', 'To order']];
  function hasCard(rid) { return D.recipes.some(function (r) { return r.id === rid; }); }
  function counts(n) {
    var tot = {}, order = [];
    n.fns.forEach(function (f) { (f.lines || []).forEach(function (l) { if (!tot[l.rid]) { tot[l.rid] = { rid: l.rid, name: l.name, q: 0 }; order.push(tot[l.rid]); } tot[l.rid].q += +l.qty || 0; }); });
    order.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
    return '<ul>' + order.map(function (x) { return '<li><b>' + x.q + '</b> × ' + (hasCard(x.rid) ? '<a href="#/r/' + encodeURIComponent(x.rid) + '">' + esc(x.name) + '</a>' : esc(x.name)) + '</li>'; }).join('') + '</ul>';
  }
  function box(d, n) {
    var open = !!OPEN[d.day];
    var miss = n.missing.length ? '<p class="dpm-miss">No recipe card for ' + esc(n.missing.join(', ')) + '. Its ingredients are not in the list below. Check before prep.</p>' : '';
    var tog = '<button type="button" class="tm-fold dpm-tog" aria-expanded="' + open + '" data-dp="' + d.day + '">' + (open ? 'Hide the day’s ingredients' : 'Show the day’s ingredients') +
      (n.toCome ? '<span class="dpm-tc-n"> · ' + n.toCome + (n.toCome === 1 ? ' amount' : ' amounts') + ' to come</span>' : '') + '</button>';
    var list = !open ? '' : '<div class="dpm-groups">' + KINDS.map(function (k) {
      var xs = n.items.filter(function (e) { return e.kind === k[0]; });
      return xs.length ? '<section class="dpm-g"><h5>' + k[1] + '</h5><ul>' + xs.map(function (e) {
        return '<li><b class="' + (e.read || e.ranged ? '' : 'dpm-tc') + '">' + esc(e.read || e.ranged ? dp.amt(e) : 'Amount to come') + '</b><span>' + dp.recipeLink(e) + '<small> for ' + e.plat + ' platter' + (e.plat === 1 ? '' : 's') + '</small></span></li>'; }).join('') + '</ul></section>' : '';
    }).join('') + '</div>';
    return '<div class="fn-dtot dpm-box"><span class="label">To make for the day</span>' + counts(n) + miss + tog + list + '</div>';
  }
  function draw() {
    dp.days().forEach(function (d) {
      d.el.classList.add('dpm-card'); d.el.setAttribute('data-dp-day', d.day);
      var t = d.el.querySelector('.fn-dtot'), n = dp.needs(d.day);
      if (t && n.fns.length) t.outerHTML = box(d, n);
    });
  }
  window.__dpOpen = function (day) { OPEN[day] = !OPEN[day]; var b = document.querySelector('.dpm-tog[data-dp="' + day + '"]'); if (!b) return false;
    var d = dp.days().filter(function (x) { return x.day === day; })[0]; b.parentNode.outerHTML = box(d, dp.needs(day)); return { taps: 1, open: OPEN[day] }; };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.dpm-tog'); if (b) window.__dpOpen(b.getAttribute('data-dp')); });
  draw();
})();
