/* The mix M, after round 2's scores (A first with every scorer): A's board, card, Home and form, with
   - C's quiet one line when no counts are entered (no empty box on every round);
   - C's allergens in the sheet the name already opens, below Next out (B's order), and one "Allergens: tap ..." line
     on each function's first round only;
   - A's front of house allergens kept inside their own round (the row grows, nothing runs into the next round);
   - B's boxed Dietary needs at the top of the run sheet, the allergens by platter after the totals (A).
   One name everywhere: "Dietary needs". "Ingredients not checked yet", so a ham is never read as an allergen. The
   card's notes show whole (the two-line cut is lifted for a function with dietary needs). */
(function () {
  window.FX_DRAW = function (view) {
    var FX = window.FX;
    FX.style(FX.BASE + '.fx-m-box .fn-svc-dt b{font-weight:800}.fx-m-q{margin:.35rem 0;font-size:.95rem;color:#e9e4da}.fx-m-q .fx-k{color:#e9e4da}' +
      '.fx-m-tap{margin:.2rem 0 .35rem;font-size:.9rem;color:#e9e4da}' +
      '@media(min-width:1100px){.fn-svc-row.fx-m-wide{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,42%);column-gap:24px}' +
      '.fn-svc-row.fx-m-wide > *{grid-column:1}.fn-svc-row.fx-m-wide > .fx-m-side{grid-column:2;grid-row:1 / span 8;align-self:start;padding:.3rem 0 .3rem .9rem;border-left:2px solid #5b5850}}' +
      '.fx-m-side .fx-k{color:#e9e4da}.fn-cnote.fx-m-whole{display:block;-webkit-line-clamp:unset;overflow:visible}' +
      '.fx-pbox{border:3px solid #000;padding:.5rem .75rem;margin:.6rem 0}.fx-pbox h2{margin:0 0 .2rem}');
    var seen = {};
    FX.rows().forEach(function (r) {
      if (r.dataset.fx) return; r.dataset.fx = '1';
      var id = FX.idOf(r), box = r.querySelector('.fn-svc-diet'), notes = box ? box.querySelector('.fn-svc-dt').innerHTML : '', words = FX.dietWords(id, true);
      var name = (r.querySelector('.fn-svc-name') || {}).textContent || '';
      var at = r.querySelector('.fn-next-sent');
      if (words || notes) {
        if (!box) { box = document.createElement('p'); box.className = 'fn-svc-diet'; r.insertBefore(box, at); }
        box.classList.add('fx-m-box');
        // counts blank but notes typed (every booking on update day): the notes stay whole, and say to read them
        box.innerHTML = '<span class="fn-svc-dl">Dietary needs</span><span class="fn-svc-dt">' + (words || '<span class="fx-ne">counts not entered, read the notes</span>') + (notes ? '. ' + notes : '') + '</span>';
      } else {
        var q = document.createElement('p'); q.className = 'fx-m-q'; q.innerHTML = '<span class="fx-k">Dietary needs</span><span class="fx-ne">not entered</span>';
        r.insertBefore(q, at);
      }
      if (!seen[id]) {
        seen[id] = true;
        if (FX.wide()) {
          var s = document.createElement('div'); s.className = 'fx-m-side';
          s.innerHTML = '<span class="fx-k">Allergens</span>' + FX.algList(id, '', true) + '<p class="fx-lab">' + FX.LABEL + '</p>';
          r.classList.add('fx-m-wide'); r.appendChild(s);
        } else {
          var t = document.createElement('p'); t.className = 'fx-m-tap'; t.textContent = 'Allergens: tap ' + name + '.';
          r.insertBefore(t, at);
        }
      }
    });
    // the trips waiting for Confirm out: the same Dietary needs line, counts first (26 Nov: the last trip showed none)
    Array.prototype.forEach.call(document.querySelectorAll('li.fn-svc-trip .fn-svc-diet'), function (b) {
      if (b.dataset.fx) return; b.dataset.fx = '1';
      var li = b.closest('li'), nm = (li.querySelector('.fn-svc-th b') || {}).textContent || '', id = /Jones/.test(nm) ? 'jones' : /Club/.test(nm) ? 'club' : '';
      var w = FX.dietWords(id, true), dt = b.querySelector('.fn-svc-dt'); b.querySelector('.fn-svc-dl').textContent = 'Dietary needs';
      dt.innerHTML = (w || '<span class="fx-ne">counts not entered, read the notes</span>') + '. ' + dt.innerHTML;
    });
    // the sheet: one heading, Dietary needs, counts first; the allergens below Next out, before Whole function
    var sh = FX.sheet();
    if (sh && !sh.querySelector('.fx-m-al')) {
      var id = FX.sheetId(), h = Array.prototype.find.call(sh.querySelectorAll('h3.fn-h'), function (x) { return /dietary/i.test(x.textContent); });
      if (h) { h.textContent = 'Dietary needs'; var p = h.nextElementSibling; p.innerHTML = FX.dietOr(id, true) + '. ' + p.innerHTML; }
      var al = document.createElement('section'); al.className = 'fx-m-al';
      al.innerHTML = '<h3 class="fn-h">Allergens by platter</h3>' + FX.algList(id, '', true) + '<p class="fx-lab">' + FX.LABEL + '</p>';
      var whole = Array.prototype.find.call(sh.querySelectorAll('h3, h2'), function (x) { return /Whole function/.test(x.textContent); });
      if (whole) whole.parentNode.insertBefore(al, whole); else sh.appendChild(al);
    }
    // #/fn: the card's line is Dietary needs, counts first, shown whole
    Array.prototype.forEach.call(document.querySelectorAll('.fn-card > a'), function (a) {
      if (a.dataset.fx) return; a.dataset.fx = '1';
      var id = (a.getAttribute('href') || '').split('/').pop(), n = a.querySelector('.fn-cnote'), words = FX.dietWords(id, true);
      var rest = n ? n.innerHTML.replace(/^<span class="fn-cnote-l">Notes<\/span>\s*/, '') : '';
      if (!n) { n = document.createElement('span'); n.className = 'fn-cnote'; a.appendChild(n); }
      n.classList.add('fx-m-whole');
      n.innerHTML = '<span class="fn-cnote-l">Dietary needs</span> ' + (words || '<span class="fx-ne">not entered</span>') + (rest ? '. ' + rest : '');
    });
    // Home: a Dietary needs row above Notes, the notes stay under Notes
    var dl = document.querySelector('#fn-hm .fn-hu-facts');
    if (dl && !dl.querySelector('.fx-m-row')) { var dv = document.createElement('div'); dv.className = 'fx-m-row'; dv.innerHTML = '<dt>Dietary needs</dt><dd>' + FX.dietOr('smith', true) + '</dd>'; dl.insertBefore(dv, dl.lastElementChild); }
    // the booking form: A's grid beside the notes; empty means not entered
    var ta = document.getElementById('fe-notes');
    if (ta && !document.querySelector('.fx-num')) {
      var sec = ta.closest('section'), g = document.createElement('div'), d = FX.DIET.jones || {};
      g.innerHTML = '<span class="label">Dietary needs: how many guests</span><div class="fx-num">' + FX.NEEDS.map(function (n) {
        return '<label>' + FX.esc(n[1].charAt(0).toUpperCase() + n[1].slice(1)) + '<input inputmode="numeric" value="' + (d[n[0]] || '') + '" aria-label="' + FX.esc(n[1]) + '"></label>';
      }).join('') + '</div><p class="hint">Leave a need empty when nobody asked. Empty shows as "not entered", never "none".</p>';
      sec.insertBefore(g, sec.firstChild);
    }
    // the run sheet: a boxed Dietary needs at the top, the allergens by platter after the totals
    ['jones', 'club'].forEach(function (id) {
      var a = FX.paper(id); if (!a || a.querySelector('.fx-pbox')) return;
      var n = a.querySelector('.fn-paper-notes .fn-paper-text'), box = document.createElement('section'); box.className = 'fx-pbox';
      box.innerHTML = '<h2>Dietary needs</h2><p class="fn-paper-text">' + FX.dietOr(id, true) + '. ' + n.innerHTML + '</p>';
      n.closest('section').style.display = 'none';
      var first = a.querySelector('section'); first.parentNode.insertBefore(box, first);
      var s = document.createElement('section'); s.className = 'fn-paper-notes';
      s.innerHTML = '<h2>Allergens by platter</h2>' + FX.algList(id, '', true) + '<p class="fx-lab">' + FX.LABEL + '</p>';
      var tot = a.querySelector('.fn-paper-totals'); tot.parentNode.insertBefore(s, tot.nextSibling);
    });
  };
})();
