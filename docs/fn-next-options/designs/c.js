/* Design C, "Behind the name" (removes the most friction): the board stays as short as it is, so Send stays high. Each
   round keeps one short line with the counts; the typed notes and each platter's allergens move behind the function's
   name, into the sheet it already opens (no new pop-up). The card on #/fn does not change; Home's Notes row starts
   with the counts. The counts are added on the booking form by tapping a need ("+ Coeliac"), so nothing empty is
   shown. The run sheet carries the counts and the allergens by platter at its foot. A departure: the notes leave the
   board's rounds (head chef, 26 Nov 2026, put them on every round and trip). */
(function () {
  window.FX_DRAW = function (view) {
    var FX = window.FX;
    FX.style(FX.BASE + '.fx-c-line{margin:.35rem 0;font-size:1rem;line-height:1.35;color:#fff}.fx-c-line .fx-k{color:#e9e4da}' +
      '.fx-c-more{display:block;font-size:.85rem;opacity:.85}.fx-chips{display:flex;flex-wrap:wrap;gap:.4rem;margin:.4rem 0 .8rem}' +
      '.fx-chips button{min-height:44px;padding:0 .8rem;border:2px solid #2b2a27;border-radius:22px;background:#fff;font-size:.95rem}' +
      '.fx-chips .on{background:#2b2a27;color:#fff;font-weight:700}');
    FX.rows().forEach(function (r) {
      if (r.dataset.fx) return; r.dataset.fx = '1';
      var id = FX.idOf(r), box = r.querySelector('.fn-svc-diet'), has = !!box;
      if (box) box.parentNode.removeChild(box);
      var l = document.createElement('p'); l.className = 'fx-c-line';
      l.innerHTML = '<span class="fx-k">Dietary</span>' + FX.dietOr(id, true) + (has ? '<span class="fx-c-more">Notes and allergens: tap ' + FX.esc((r.querySelector('.fn-svc-name') || {}).textContent || 'the name') + '</span>' : '<span class="fx-c-more">Allergens: tap ' + FX.esc((r.querySelector('.fn-svc-name') || {}).textContent || 'the name') + '</span>');
      var at = r.querySelector('.fn-next-sent'); if (at) r.insertBefore(l, at); else r.appendChild(l);
    });
    // the sheet behind the name: counts and notes, then each platter's allergens
    var sh = FX.sheet();
    if (sh && !sh.querySelector('.fx-c-al')) {
      var id = FX.sheetId(), h = Array.prototype.find.call(sh.querySelectorAll('h3.fn-h'), function (x) { return /dietary/i.test(x.textContent); });
      if (h) { h.textContent = 'Dietary needs and notes'; var p = h.nextElementSibling; p.innerHTML = FX.dietOr(id, true) + '. ' + p.innerHTML; }
      var al = document.createElement('section'); al.className = 'fx-c-al';
      al.innerHTML = '<h3 class="fn-h">Allergens by platter</h3>' + FX.algList(id) + '<p class="fx-lab">' + FX.LABEL + '</p>';
      var nx = h ? h.nextElementSibling : null; if (nx) nx.parentNode.insertBefore(al, nx.nextSibling); else sh.insertBefore(al, sh.firstChild);
    }
    // Home: the Notes row leads with the counts
    var nrow = Array.prototype.find.call(document.querySelectorAll('#fn-hm .fn-hu-facts dt'), function (x) { return x.textContent === 'Notes'; });
    if (nrow && !nrow.dataset.fx) { nrow.dataset.fx = '1'; nrow.textContent = 'Dietary'; var dd = nrow.nextElementSibling; dd.innerHTML = FX.dietOr('smith', true) + '. ' + dd.innerHTML; }
    // the booking form: tap a need to add it, then its number; nothing empty is shown
    var ta = document.getElementById('fe-notes');
    if (ta && !document.querySelector('.fx-chips')) {
      var sec = ta.closest('section'), d = FX.DIET.jones || {}, g = document.createElement('div');
      g.innerHTML = '<span class="label">Dietary needs</span>' + FX.NEEDS.filter(function (n) { return d[n[0]]; }).map(function (n) {
        return '<div class="fx-step"><span>' + FX.esc(n[1].charAt(0).toUpperCase() + n[1].slice(1)) + '</span><span class="fx-sb"><button type="button" aria-label="One less">−</button><b>' + d[n[0]] + '</b><button type="button" aria-label="One more">+</button></span></div>';
      }).join('') + '<div class="fx-chips">' + FX.NEEDS.filter(function (n) { return !d[n[0]]; }).map(function (n) {
        return '<button type="button">+ ' + FX.esc(n[1].charAt(0).toUpperCase() + n[1].slice(1)) + '</button>';
      }).join('') + '</div>';
      sec.insertBefore(g, sec.firstChild);
    }
    // the run sheet: the counts lead the notes; allergens by platter at the foot, after the kitchen comment
    ['jones', 'club'].forEach(function (id) {
      var a = FX.paper(id); if (!a || a.querySelector('.fx-p')) return;
      var n = a.querySelector('.fn-paper-notes .fn-paper-text'); n.innerHTML = '<b>Dietary needs:</b> ' + FX.dietOr(id, true) + '. ' + n.innerHTML;
      var s = document.createElement('section'); s.className = 'fn-paper-notes fx-p';
      s.innerHTML = '<h2>Allergens by platter</h2>' + FX.algList(id) + '<p class="fx-lab">' + FX.LABEL + '</p>';
      var foot = a.querySelector('.fn-paper-foot'); foot.parentNode.insertBefore(s, foot);
    });
  };
})();
