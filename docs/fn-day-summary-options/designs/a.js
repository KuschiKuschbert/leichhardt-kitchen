/* Design A, "The box opens": the least change. A light edge around every day (Today too, its buttons inside). The
   To make for the day box's heading is the toggle; closed it says what is inside and what is not known; open, one
   ingredient a row, amount first, house-made ones linked to their recipe. */
(function () {
  var dp = window.__dp, esc = dp.esc, OPEN = window.__dpA = window.__dpA || {};
  function closedWords(n) {
    var w = [n.items.length + ' ingredients'];
    if (n.toCome) w.push(n.toCome + (n.toCome === 1 ? ' amount' : ' amounts') + ' to come');
    return w.join(' · ');
  }
  function box(d, n, tot) {
    var open = !!OPEN[d.day], miss = n.missing.length ? '<p class="dpa-miss">' + n.missing.length + (n.missing.length === 1 ? ' platter has' : ' platters have') + ' no recipe card: ' + esc(n.missing.join(', ')) + '. Not in the ingredients.</p>' : '';
    var head = '<button type="button" class="dpa-tog" aria-expanded="' + open + '" data-dp="' + d.day + '"><span class="label">To make for the day</span><span class="dpa-sum">' + closedWords(n) + '</span><span class="dpa-chev" aria-hidden="true">' + (open ? '▴' : '▾') + '</span></button>';
    var list = open ? '<ul class="dpa-ings">' + n.items.map(function (e) {
      return '<li><b class="' + (e.read || e.ranged ? '' : 'dpa-tc') + '">' + esc(dp.amt(e)) + '</b><span>' + dp.recipeLink(e) + '<small> for ' + e.plat + ' platter' + (e.plat === 1 ? '' : 's') + '</small></span></li>';
    }).join('') + '</ul>' : '';
    return '<div class="fn-dtot dpa-box' + (open ? ' is-open' : '') + '">' + head + tot + miss + list + '</div>';
  }
  function draw() {
    dp.days().forEach(function (d) {
      d.el.classList.add('dpa-card'); d.el.setAttribute('data-dp-day', d.day);
      var t = d.el.querySelector('.fn-dtot'), n = dp.needs(d.day);
      if (!t || !n.fns.length) return;
      var ul = t.querySelector('ul'); t.outerHTML = box(d, n, ul ? ul.outerHTML : '');
    });
  }
  window.__dpOpen = function (day) { OPEN[day] = !OPEN[day]; var b = document.querySelector('.dpa-tog[data-dp="' + day + '"]'); if (!b) return false;
    var d = dp.days().filter(function (x) { return x.day === day; })[0], n = dp.needs(day), ul = b.parentNode.querySelector('ul:not(.dpa-ings)');
    b.parentNode.outerHTML = box(d, n, ul ? ul.outerHTML : ''); return { taps: 1, open: OPEN[day] }; };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.dpa-tog'); if (b) window.__dpOpen(b.getAttribute('data-dp')); });
  draw();
})();
