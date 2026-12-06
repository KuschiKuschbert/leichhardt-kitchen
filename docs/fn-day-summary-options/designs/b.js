/* Design B, "Prep beside the cards": a rule on the phone, an edge from 768 px. The day's box keeps its platter counts
   and ends with one quiet line that opens the ingredients, sorted the way a cook works them: Make (house recipes,
   linked), Check you have it (kept in stock), Order. From 1100 px the box sits beside the day's cards, so the list opens
   in its own column and the cards do not move. */
(function () {
  var dp = window.__dp, esc = dp.esc, OPEN = window.__dpB = window.__dpB || {};
  var KINDS = [['made', 'Make'], ['check', 'Check you have it'], ['order', 'Order']];
  function foot(n, open) {
    var w = open ? 'Hide the ingredients' : 'Show the day’s ingredients (' + n.items.length + ')';
    var bits = [];
    if (n.missing.length) bits.push('<span class="dpb-miss">' + n.missing.length + (n.missing.length === 1 ? ' platter has' : ' platters have') + ' no card</span>');
    if (n.toCome) bits.push(n.toCome + ' to come');
    return w + (bits.length ? '<span class="dpb-note"> · ' + bits.join(' · ') + '</span>' : '');
  }
  function box(d, n, tot) {
    var open = !!OPEN[d.day], list = '';
    if (open) {
      list = (n.missing.length ? '<p class="dpb-misst">No recipe card for ' + esc(n.missing.join(', ')) + '. Its ingredients are not here.</p>' : '') +
        KINDS.map(function (k) {
          var xs = n.items.filter(function (e) { return e.kind === k[0]; });
          return xs.length ? '<h5 class="dpb-k">' + k[1] + '</h5><ul class="dpb-ings">' + xs.map(function (e) {
            return '<li><span>' + dp.recipeLink(e) + '</span><b class="' + (e.read || e.ranged ? '' : 'dpb-tc') + '">' + esc(dp.amt(e)) + '</b></li>'; }).join('') + '</ul>' : '';
        }).join('');
    }
    return '<div class="fn-dtot dpb-box' + (open ? ' is-open' : '') + '"><span class="label">To make for the day</span>' + tot + list +
      '<button type="button" class="tm-fold dpb-tog" aria-expanded="' + open + '" data-dp="' + d.day + '">' + foot(n, open) + '</button></div>';
  }
  function draw() {
    dp.days().forEach(function (d) {
      d.el.classList.add('dpb-card'); d.el.setAttribute('data-dp-day', d.day);
      var t = d.el.querySelector('.fn-dtot'), n = dp.needs(d.day), cards = d.el.querySelector('.fn-cards');
      if (!t || !n.fns.length) return;
      var ul = t.querySelector('ul'); t.outerHTML = box(d, n, ul ? ul.outerHTML : '');
      // the cards and the box share a row from 1100 px
      var wrap = document.createElement('div'); wrap.className = 'dpb-row'; cards.parentNode.insertBefore(wrap, cards);
      wrap.appendChild(cards); wrap.appendChild(d.el.querySelector('.dpb-box'));
    });
  }
  window.__dpOpen = function (day) { OPEN[day] = !OPEN[day]; var b = document.querySelector('.dpb-tog[data-dp="' + day + '"]'); if (!b) return false;
    var d = dp.days().filter(function (x) { return x.day === day; })[0], n = dp.needs(day), ul = b.parentNode.querySelector('ul:not(.dpb-ings)');
    b.parentNode.outerHTML = box(d, n, ul ? ul.outerHTML : ''); return { taps: 1, open: OPEN[day] }; };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.dpb-tog'); if (b) window.__dpOpen(b.getAttribute('data-dp')); });
  draw();
})();
