// The service day ends at the existing 04:00 PIN boundary. The guide holds navigation only.
// Jobs, entries, attribution, drafts and confirmed saves belong to their respective books.
(function () {
  'use strict';
  var P = window.LK_PREP,
    T = window.LK_TIME;
  // Prep last: the cooks write tomorrow's list once the rest is done (head chef, 1 Dec 2026)
  var keys = ['pack', 'clean', 'waste', 'orders', 'prep'];
  // one name per step on the tabs, the heading and Next (the council's mix, head chef 1 Dec 2026)
  var names = ['Pack down', 'Cleaning', 'Wastage', 'Orders', 'Prep'];
  var paths = ['cleaning', 'prep', 'waste', 'orders'];
  var context,
    scope = '',
    actor = '',
    step = 0,
    active = false,
    released = false,
    trip = '',
    previous = '';
  var loadCleaning,
    reviews,
    clean,
    problem = '',
    pending = false,
    picker = false,
    saving = false;
  var savedTrip = null,
    pendingHash = '',
    checkTimer,
    checkAgain = false;
  var generation = 0,
    reading = null,
    readingFull = false,
    mountedGuide = false,
    timer,
    tripTimer,
    tripAt = 0,
    syncTimer,
    checkedAt = 0,
    markError = null;
  /* Motion that says what happened (head chef, 1 Dec 2026, docs/night-close.md): the step last drawn, so only a real
     step change slides the work in; and each tab's last state per day and section, so only a step that becomes Done
     draws its tick, never one that was already Done when the page opened. */
  var drawnStep = -1,
    seenWords = {},
    doneAt = {},
    nextTimer;
  /* A step finished here moves on by itself (owner, 8 Dec 2026: "as soon as all items are ticked in one tab it moves
     automatically to the next"): once its tick has drawn, to the next step not done, in order, then any earlier one left
     open. Only the step the cook is on, only when it turns Done on this screen (never on opening), never mid-entry or on a
     book visit. All five done: it stays, and Finish is there. */
  function autoNext(from) {
    clearTimeout(nextTimer);
    var epoch = generation;
    nextTimer = setTimeout(function () {
      if (!guide() || trip || step !== from || !same(epoch) || busy() || saving || count() === 5) return;
      var order = [1, 2, 3, 4].map(function (n) { return (from + n) % 5; }),
        to = order.filter(function (k) { return !done(k); })[0];
      if (to === undefined) return;
      step = to;
      save(scope + '|' + actor + '|stepk', keys[step]);
      picker = false;
      repaint();
    }, 700);
  }
  function esc(x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function button(key, label, extra) {
    return (
      '<button type="button" class="btn" data-night-action="' +
      key +
      '" ' +
      (extra || '') +
      '>' +
      esc(label) +
      '</button>'
    );
  }
  function read(key) {
    try {
      return sessionStorage.getItem('lk.close.' + key) || '';
    } catch (_) {
      return '';
    }
  }
  function save(key, value) {
    try {
      sessionStorage.setItem('lk.close.' + key, value);
    } catch (_) {}
  }
  function busy() {
    return (
      P.nightBusy() ||
      [window.LK_FE, window.LK_MG, window.LK_SUP, window.LK_CLEANING, window.LK_DELIVERY, window.LK_ORDER_NAMES].some(function (m) {
        return (
          m &&
          P.formAsks('Night close', function () {
            return ['unsaved', 'dirty', 'busy'].some(function (key) {
              return typeof m[key] === 'function' && m[key]();
            });
          })
        );
      }) ||
      (document.activeElement &&
        document.activeElement.matches('textarea,input:not([type=button]),[contenteditable=true]'))
    );
  }
  function derive() {
    var c = P && P.nightContext && P.nightContext();
    if (!c) return null;
    var ms = T.now();
    c.day = T.day(ms - 4 * 3600000);
    c.calendar = T.day(ms);
    var d = c.time.split(':').map(Number),
      minutes = d[0] * 60 + d[1];
    c.boundary = T.at(c.day, 1680);
    c.end = c.time ? T.at(c.day, minutes + (minutes < 240 ? 1440 : 0)) : 0;
    c.due = !!c.end && ms >= c.end;
    if (!c.section) c.section = read(c.venue + '|' + c.day + '|' + c.person + '|section');
    if (
      !c.sections.some(function (sec) {
        return sec.id === c.section;
      })
    )
      c.section = '';
    return c;
  }
  function same(epoch) {
    var c = derive();
    return (
      generation === epoch &&
      c &&
      context &&
      c.day === context.day &&
      c.calendar === context.calendar &&
      c.person === context.person &&
      c.section === context.section &&
      c.venue === context.venue
    );
  }
  function updateContext() {
    var c = derive(),
      next = c ? [c.venue, c.day, c.section, c.shared ? 'station' : c.person].join('|') : '';
    if (next !== scope || (c ? c.person : '') !== actor) {
      if (P.nightCloseOff()) {
        if (active) save(scope, '');
        if (trip) P.nightBooks.leave(true);
        P.nightBooks.watch(false);
      }
      clearTimeout(checkTimer);
      checkAgain = false;
      generation++;
      reading = null;
      saving = false;
      reviews = clean = null;
      checkedAt = 0;
      markError = null;
      problem = '';
      picker = false;
      trip = '';
      clearTimeout(tripTimer);
      savedTrip = null;
      scope = next;
      actor = c ? c.person : '';
      // kept by name, so an update that changes the order (Prep last, 1 Dec 2026) reopens the same step
      step = Math.max(0, keys.indexOf(read(scope + '|' + actor + '|stepk')));
      active = !!c && read(scope) === 'active';
      released = !!c && read(scope) === 'finished';
      previous = '';
      pending = false;
      if (released) setTimeout(changed, 0);
    }
    if (c && context && c.calendar !== context.calendar) {
      generation++;
      reading = null;
      reviews = clean = null;
      checkedAt = 0;
      markError = null;
      saving = false;
    }
    context = c;
    clearTimeout(timer);
    if (c) {
      var nextCheck = c.calendar === c.day ? T.at(c.day, 1440) : c.boundary;
      if (c.end && !c.due) nextCheck = Math.min(nextCheck, c.end);
      timer = setTimeout(sync, Math.max(1, nextCheck - T.now() + 10));
    }
    holdSync();
  }
  /* An open close on a station screen holds it: no idle lock until Finish, the close going off or midnight, when the
     close's day takes no more work (head chef, 1 Dec 2026; the lock side and the 10-minute gap are nightHold() in
     js/prep.js). Only restricted() holds: the screen shows the guide and its four book visits and nothing else. */
  function holdSync() {
    // no context yet (opening, a reload) says nothing: only a known end clears it, and the lock side asks restricted()
    if (!P.nightHold || (!context && !P.nightCloseOff())) return;
    var until = restricted() && context ? T.at(context.day, 1440) : 0;
    if (until && T.now() >= until) until = 0;
    P.nightHold(until);
  }
  function guide() {
    return location.hash === '#/night-close';
  }
  function go() {
    if (!guide()) location.replace('#/night-close');
    else repaint();
  }
  function start() {
    if (!context) return;
    previous = location.hash || '#/';
    save('open-day', context.day);
    active = true;
    released = false;
    pending = false;
    save(scope, 'active');
    holdSync();
    go();
  }
  function menuLabel() {
    if (!context || guide() || trip || pending) return '';
    if (released) return 'View section close';
    return active ? 'Resume pack down' : 'Night close';
  }
  function cue() {
    var el = document.querySelector('#night-cue');
    var invited = context && context.due && !active && !released && !read(scope + '|later');
    // Your section today is a question, not an entry: the close starts once it is answered, with no band behind it
    // (1 Dec 2026: it said "when this entry is finished" to a cook with no entry)
    if (!context || guide() || trip || (!pending && !invited) || (pending && P.nightAsking && P.nightAsking())) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('aside');
      el.id = 'night-cue';
      el.className = 'nc-cue';
      var main = document.querySelector('#main') || document.querySelector('#app');
      if (main) main.prepend(el);
    }
    var html = pending
      ? 'Pack down is ready when this entry is finished. ' + button('hold', 'Keep draft and start')
      : button('start', 'Start pack down') + (context.shared ? '' : button('later', 'Still serving'));
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  function guard(route) {
    var back = previous;
    updateContext();
    if (!context) {
      if (route === 'night-close' && P.nightCloseOff()) {
        var cleaning = window.LK_CLEANING;
        var held =
          cleaning &&
          P.formAsks('Cleaning', function () {
            return cleaning.dirty();
          });
        location.replace(held ? '#/cleaning' : back && back !== '#/night-close' ? back : '#/');
        return true;
      }
      return false;
    }
    if (route === 'night-close' && read('open-day') && read('open-day') !== context.day) {
      save('open-day', '');
      location.replace('#/');
      return true;
    }
    if (trip && route !== trip) {
      trip = '';
      clearTimeout(tripTimer);
      P.nightBooks.leave();
      reviews = clean = null;
    }
    if (context.shared && !released && !active && context.due && route !== 'night-close') {
      if (busy() && (!pending || pendingHash === location.hash)) {
        pending = true;
        pendingHash = location.hash;
        return false;
      }
      start();
      return true;
    }
    if (active && context.shared && route !== 'night-close' && route !== trip) {
      go();
      return true;
    }
    return false;
  }
  function sync() {
    var prior = generation,
      wasStation = restricted() || !!trip;
    if (guard(location.hash.slice(2).split('/')[0])) return;
    if ((guide() || wasStation) && generation !== prior) {
      window.dispatchEvent(new Event('lk-night-render'));
      return;
    }
    cue();
  }
  // Current-book listeners already receive accepted changes. Recheck only a released
  // station or an open guide, on those changes and when a cook wakes the book.
  var changedBooks = new Set();
  function changed(book) {
    if (!context || !context.section || !loadCleaning || !((released && context.shared) || (active && guide())))
      return;
    if (typeof book === 'string') changedBooks.add(book);
    else if (book !== null) changedBooks.add('all');
    clearTimeout(checkTimer);
    checkTimer = setTimeout(function () {
      if (reading) {
        if (!checkAgain) {
          checkAgain = true;
          reading.finally(function () {
            checkAgain = false;
            changed(null);
          });
        }
        return;
      }
      var epoch = generation;
      var affected = Array.from(changedBooks);
      changedBooks.clear();
      refresh(!reviews || !clean || affected.includes('all') ? null : affected).then(function (ok) {
        if (!same(epoch) || !released || !context.shared) return;
        if (!ok || context.calendar !== context.day) return;
        var reopenedJob =
          clean &&
          ['pack', 'clean'].some(function (k) {
            // a list of only jobs recorded each time has no total, but a record of it can still hold the step (15 Dec 2026)
            return (clean[k].total > 0 || clean[k].events) && !clean[k].checked;
          });
        var reopenedList =
          reviews &&
          keys.slice(2).some(function (k) {
            return reviews[k] && reviews[k].revision && !reviews[k].reviewed;
          });
        if (reopenedJob || reopenedList) {
          released = false;
          save(scope, '');
          sync();
        }
      });
    }, 250);
  }
  function soon() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(sync, 0);
  }
  function restricted() {
    return !!(context && context.shared && active);
  }
  function tripBar() {
    return trip ? '<aside class="nc-return">' + button('return', 'Back to Night close') + '</aside>' : '';
  }
  function returnTrip() {
    if (P.unsent()) {
      P.toast('Waiting for your entry to be sent.');
      return;
    }
    trip = '';
    savedTrip = null;
    clearTimeout(tripTimer);
    P.nightBooks.leave();
    reviews = clean = null;
    go();
  }
  function armTrip() {
    clearTimeout(tripTimer);
    if (!trip) return;
    tripAt = T.now();
    tripTimer = setTimeout(function () {
      // an open Prep or Wastage sheet with nothing typed is not busy: it stays open line after line (8 Dec 2026), so left alone it
      // comes back like any other visit (returnReady() closes it)
      if (trip && T.now() - tripAt >= 120000 && (!busy() || ((trip === 'prep' || trip === 'waste' || trip === 'orders') && !P.unsent() && P.nightBooks.returnReady(trip)))) returnTrip();
    }, 120010);
  }
  function openBook(book, add) {
    if (!paths.includes(book) || !context || !context.section) return;
    var epoch = generation;
    savedTrip = null;
    trip = book;
    picker = false;
    armTrip();
    if (add)
      P.nightBooks
        .open(book, context.day, context.section)
        .then(function (message) {
          if (same(epoch) && message) {
            trip = '';
            problem = message;
            go();
          }
        })
        .catch(function () {
          if (same(epoch)) {
            trip = '';
            problem = 'Could not open this entry. Check the connection and retry.';
            go();
          }
        });
    else location.hash = '#/' + book;
  }
  function refresh(affected) {
    if (reading) {
      if (affected || readingFull) return reading;
      var waitingEpoch = generation;
      return reading.then(function () {
        return same(waitingEpoch) && refresh();
      });
    }
    readingFull = !affected;
    var epoch = generation,
      c = context;
    if (!c || !c.section || !loadCleaning) return Promise.resolve(false);
    problem = '';
    // One bounded read of the three lists, their review marks and Cleaning on entry or explicit recheck.
    reading = Promise.all([
      P.nightReviews.load(c.day, c.section, affected),
      affected
        ? clean
        : loadCleaning().then(function () {
            return window.LK_CLEANING.readCloseProgress(c.day, c.section);
          })
    ])
      .then(function (results) {
        if (!same(epoch)) return false;
        if (!affected) { checkedAt = T.now(); markError = null; }
        reviews = affected ? Object.assign({}, reviews, results[0]) : results[0];
        clean = results[1];
        if (!affected && guide() && !read(scope + '|' + actor + '|stepk') && !busy()) {
          var first = keys.findIndex(function (_, i) {
            return !done(i);
          });
          if (first >= 0 && first !== step) {
            step = first;
            repaint();
          }
          save(scope + '|' + actor + '|stepk', keys[step]);
        }
        return true;
      })
      .catch(function () {
        if (same(epoch)) {
          reviews = clean = null;
          problem = 'Could not confirm the books. Check the connection and try again.';
        }
        return false;
      })
      .finally(function () {
        if (same(epoch)) {
          reading = null;
          paintFacts();
        }
      });
    return reading;
  }
  function done(i) {
    return i < 2
      ? !!(clean && clean[keys[i]] && clean[keys[i]].checked)
      : !!(reviews && reviews[keys[i]] && reviews[keys[i]].reviewed);
  }
  function count() {
    return keys.filter(function (_, i) {
      return done(i);
    }).length;
  }
  /* What holds a step, in words short enough for a tab (the council's mix, 1 Dec 2026): a refused save, not sent, unable
     to complete, a second check, the jobs left, or a reason (a missing link, the day ended, a failed read). The full reason
     shows on the page itself; the tab never carries a long sentence. */
  function holds(i) {
    if (i < 2) {
      var st = clean && clean[keys[i]];
      if (!st) return reading ? 'Checking' : problem ? 'Could not check' : 'Open';
      if (st.checked) return st.total || st.events ? 'Done' : 'Nothing due';
      var label = st.label || '', m = /^(\d+) of (\d+) done$/.exec(label);
      if (m) return Number(m[2]) - Number(m[1]) + ' left';
      if (label === 'Awaiting second check') return 'Second check';
      if (/^(Not sent|Not recorded|Refused, try again|Unable to complete)$/.test(label)) return label;
      if (/section link/.test(label)) return 'Needs a link';
      if (/ended|closed/i.test(label)) return 'Day ended';
      if (/^Checking/.test(label)) return 'Checking';
      if (/^Choose/.test(label)) return 'Choose a section';
      if (/unavailable/i.test(label)) return 'Unavailable';
      if (/Record each/.test(label)) return 'Record each';
      if (/schedule/i.test(label)) return 'No schedule';
      return 'Could not check';
    }
    if (done(i)) return 'Done';
    var book = reviews && reviews[keys[i]];
    if (!book) return reading ? 'Checking' : problem ? 'Could not check' : 'Open';
    if (book.error) return 'Could not check';
    if (!book.revision) return keys[i] === 'prep' ? 'Not started' : 'Open';
    return book.lines.length ? book.lines.length + ' to check' : 'Not reviewed';
  }
  function holdClass(word) {
    return /^(Refused|Unable|Could not|Day ended)/.test(word) ? 'is-bad' : /^(Not sent|Not recorded|Second check|Needs a link)/.test(word) ? 'is-warn' : '';
  }
  // a review step: its entries, one mark that says what it means, and the add button that opens this section's book
  var addWords = { waste: 'Log wastage', prep: 'Add tomorrow’s prep', orders: 'Add order request' };
  function reviewHTML(k) {
    var i = keys.indexOf(k), book = reviews && reviews[k];
    if (!book) {
      // the books not read yet, or the read failed: the form still opens, so its button stays (3 Dec 2026)
      var open = P.nightBooks.canAdd && P.nightBooks.canAdd(k, context.day, context.section);
      return '<p class="hint">' + esc(reading ? 'Checking the books…' : 'Could not check this book. Tap Check again.') + '</p>' +
        (open ? '<div class="nc-actions">' + button('add', addWords[k]) + '</div>' : '');
    }
    var empty = !book.lines.length, html = '<p class="hint">' + esc(book.message || (empty ? (k === 'prep' ? 'Nothing on tomorrow’s list for this section yet.' : 'Nothing logged tonight for this section.') : k === 'prep' ? 'Tomorrow’s list for this section' : 'Tonight’s entries for this section')) + '</p>';
    if (!empty) html += '<ul class="nc-lines">' + book.lines.map(function (x) { return '<li>' + esc(x.text) + (x.qty ? ' · ' + esc(x.qty) : '') + '</li>'; }).join('') + '</ul>';
    var mark = done(i) ? '<p class="nc-done"><svg class="nc-tick" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path pathLength="100" d="M3 8.5l3.2 3.1L13 4.6"/></svg>Done</p>' : book.canReview && book.revision ? button('review', empty ? 'Checked, nothing to add' : 'Checked these', saving ? 'disabled' : '') : '';
    var add = book.canAdd ? button('add', addWords[k]) : '';
    return html + (mark || add ? '<div class="nc-actions">' + mark + ' ' + add + '</div>' : '') +
      (markError && markError.key === k ? '<p class="p-err" role="alert">' + esc(markError.text) + '</p>' : '');
  }
  // Changes text in place and a block only when what it says changed, so a button is never rebuilt under a finger.
  function put(el, html) {
    if (el && el.__html !== html) { el.innerHTML = html; el.__html = html; }
  }
  function paintFacts() {
    var box = document.querySelector('#night-guide');
    if (!box || !context) return;
    var n = count(),
      status = box.querySelector('[data-night-status]');
    if (!status) return;
    status.textContent = problem || (reading ? 'Checking the books…' : n + ' of 5 done');
    box.querySelectorAll('[data-night-step]').forEach(function (b, i) {
      var word = holds(i), small = b.querySelector('small'), seen = context.day + '|' + context.section + '|' + i;
      b.setAttribute('aria-current', step === i ? 'step' : 'false');
      // a Done step wears a green underline on its own tab, so the green is under the step it means (the council,
      // 1 Dec 2026: a bar filling from the left sat under Pack down when Orders was the step done)
      b.classList.toggle('is-done', word === 'Done');
      // a tick drawn beside Done, and drawn in only when this step has just become Done here (the words carry the state)
      // (a redraw within the tick's 0.6 s keeps it drawing: a review draws the page twice as its read lands)
      if (word === 'Done' && seenWords[seen] !== undefined && seenWords[seen] !== 'Done') {
        doneAt[seen] = performance.now();
        if (i === step) autoNext(i);
      }
      if (word !== 'Done') delete doneAt[seen];
      var fresh = doneAt[seen] !== undefined && performance.now() - doneAt[seen] < 600;
      if (small.__word !== word) {
        small.innerHTML = word === 'Done' ? '<svg class="nc-tick" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path pathLength="100" d="M3 8.5l3.2 3.1L13 4.6"/></svg>Done' : esc(word);
        small.__word = word;
      }
      seenWords[seen] = word;
      small.className = holdClass(word) + (fresh ? ' is-new' : '');
      b.setAttribute('aria-label', names[i] + ', ' + word);
    });
    var when = box.querySelector('[data-night-when]');
    if (when) when.textContent = reading ? 'Checking the books…' : checkedAt ? 'Checked ' + T.clock(checkedAt) : '';
    // with all five done, Finish stays put while the books are read again (off until the read lands)
    put(box.querySelector('[data-night-finish]'), n === 5 ? button('finish', 'Finish section close', reading || saving ? 'disabled' : '') : '<p class="hint">Finish shows when all five steps are done.</p>');
    if (step >= 2) put(box.querySelector('[data-night-book]'), reviewHTML(keys[step]));
  }
  /* The council's mix (head chef, 1 Dec 2026, docs/night-close-look-options/brief.md): the five steps with what holds each
     one, the step's work first, then Next, Finish, when the books were checked and Open a book. Below 1100 px the steps
     sit on top; from 1100 px (a section screen) they are a column on the right with Finish and the links under them. */
  function repaint() {
    var root = document.getElementById('night-guide');
    if (!root || !context) return;
    if (!context.section) {
      root.innerHTML =
        '<h1>Choose your section</h1>' +
        context.sections
          .map(function (x) {
            return button('section', x.name, 'data-section="' + esc(x.id) + '"');
          })
          .join(' ');
      return;
    }
    if (step >= 2 && window.LK_CLEANING) window.LK_CLEANING.unmount();
    var sec = context.sections.find(function (x) {
      return x.id === context.section;
    });
    root.innerHTML =
      '<div class="nc-head"><div><small>' +
      esc(
        new Intl.DateTimeFormat('en-AU', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          timeZone: 'Australia/Brisbane'
        }).format(T.at(context.day, 720))
      ) +
      ' · ' +
      esc(sec.name) +
      '</small><h1 id="rtitle" tabindex="-1">Night close</h1></div><span role="status" data-night-status></span></div>' +
      '<nav class="nc-tabs" aria-label="Close steps">' +
      names
        .map(function (name, i) {
          return '<button type="button" data-night-step="' + i + '"><span>' + esc(name) + '</span><small></small></button>';
        })
        .join('') +
      '</nav>' +
      '<section class="nc-work" aria-labelledby="nc-step-' + step + '"><h2 class="nc-step" id="nc-step-' + step + '">' + esc(names[step]) + '</h2><div data-night-book></div></section>' +
      (step < 4 ? '<nav class="nc-tools nc-next" aria-label="Next step">' + button('next', 'Next · ' + names[step + 1]) + '</nav>' : '') +
      '<div class="nc-finish" data-night-finish></div>' +
      '<div class="cln-readline nc-read"><span class="hint" data-night-when></span>' + button('refresh', 'Check again') + '</div>' +
      '<div class="nc-tools nc-more">' +
      button('books', picker ? 'Close books' : 'Open a book') +
      (context.shared ? '' : ' ' + button('exit', 'Back to service')) +
      (picker
        ? '<div class="nc-books">' +
          paths
            .map(function (x, i) {
              return button('book', ['Cleaning', 'Prep', 'Wastage', 'Orders'][i], 'data-book="' + x + '"');
            })
            .join(' ') +
          '</div>'
        : '') +
      '</div>';
    paintFacts();
    var work = root.querySelector('.nc-work');
    if (work && drawnStep !== -1 && drawnStep !== step) {
      work.classList.add('nc-in');
      // a step opened from Next, low on a phone: its heading comes up into view, no further
      var head = work.querySelector('.nc-step');
      if (head && head.getBoundingClientRect().top < 0) head.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    drawnStep = step;
    var inner = root.querySelector('[data-night-book]'),
      epoch = generation,
      k = step;
    if (k < 2)
      loadCleaning()
        .then(function () {
          if (inner.isConnected && same(epoch))
            window.LK_CLEANING.mountClose(inner, {
              day: context.day,
              sectionId: context.section,
              step: keys[k],
              compact: true,
              onProgress: function (p) {
                if (inner.isConnected && same(epoch)) {
                  clean = p;
                  paintFacts();
                }
              }
            });
        })
        .catch(function () {
          if (inner.isConnected) inner.textContent = 'Could not open Cleaning. Tap Check again.';
        });
  }
  function mount(route, loader) {
    var entering = !mountedGuide && route === 'night-close';
    mountedGuide = route === 'night-close';
    if (entering) drawnStep = -1;   // the guide opened again: its first step is drawn still, not slid in
    loadCleaning = loader;
    P.nightBooks.watch(!!context && context.shared && (active || released || route === 'night-close'));
    if (route === 'night-close' && context) {
      save('open-day', context.day);
      if (!active) {
        active = true;
        released = false;
        save(scope, 'active');
      }
      trip = '';
      repaint();
      if (entering || (!reviews && !reading)) refresh();
    } else if (
      route === 'night-close' &&
      P.kitchenAccess() &&
      P.state.configFull &&
      P.state.configState === 'ok'
    ) {
      var root = document.getElementById('night-guide');
      if (root)
        root.innerHTML =
          '<p>Night close needs a configured kitchen section, released Cleaning and Add and Tick access.</p><a href="#/">Back to Home</a>';
    }
    cue();
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-night-action],[data-night-step]');
    if (!el) return;
    updateContext();
    if (!context) return;
    var a = el.dataset.nightAction;
    if (a === 'start' || a === 'hold') {
      if (a === 'start' && (guide() || trip || pending)) return;
      if (P.unsent()) {
        P.toast('Waiting for your entry to be sent.');
        return;
      }
      start();
      return;
    }
    if (a === 'later') {
      save(scope + '|later', '1');
      cue();
      return;
    }
    if (a === 'lock') {
      P.nightLock();
      return;
    }
    if (a === 'return') {
      returnTrip();
      return;
    }
    if (!guide()) return;
    if (a === 'section') {
      if (
        !context.sections.some(function (x) {
          return x.id === el.dataset.section;
        })
      )
        return;
      save(context.venue + '|' + context.day + '|' + actor + '|section', el.dataset.section);
      updateContext();
      mount('night-close', loadCleaning);
      return;
    }
    if (a === 'exit' && !context.shared) {
      location.hash = previous && previous !== '#/night-close' ? previous : '#/';
      return;
    }
    if (a === 'book') {
      openBook(el.dataset.book, false);
      return;
    }
    if (a === 'add') {
      openBook(keys[step], true);
      return;
    }
    var epoch = generation;
    if (a === 'review') {
      var rk = keys[step];
      if (saving || !reviews || !reviews[rk]) return;
      saving = true;
      markError = null;
      paintFacts();
      P.nightReviews
        .mark(context.day, context.section, rk, reviews[rk].revision)
        .then(function () {
          if (same(epoch)) return refresh();
        })
        .catch(function () {
          if (same(epoch)) markError = { key: rk, text: 'Not saved. Tap Check again, look at the entries, then mark it again.' };
        })
        .finally(function () {
          if (same(epoch)) {
            saving = false;
            paintFacts();
          }
        });
      return;
    }
    if (a === 'finish') {
      refresh().then(function (ok) {
        if (ok && same(epoch) && count() === 5) {
          released = true;
          active = false;
          save(scope, 'finished');
          holdSync();
          var closed = context.sections.find(function (x) {
            return x.id === context.section;
          });
          location.hash = '#/';
          // the finish says what it did, by name, once the books were read again and all five held (docs/action-feedback.md)
          P.toast((closed ? closed.name + ': night' : 'Night') + ' close finished. All five steps done.');
        }
      });
      return;
    }
    if (a === 'books') picker = !picker;
    else if (a === 'refresh') {
      refresh();
      repaint();
      return;
    } else {
      var idx = a === 'next' ? step + 1 : a === 'prev' ? step - 1 : Number(el.dataset.nightStep);
      if (!Number.isInteger(idx) || idx < 0 || idx > 4) return;
      step = idx;
      save(scope + '|' + actor + '|stepk', keys[step]);
      picker = false;
    }
    repaint();
  });
  ['pointerdown', 'keydown', 'input', 'wheel'].forEach(function (name) {
    document.addEventListener(
      name,
      function (e) {
        if (e.isTrusted && trip) armTrip();
      },
      { passive: true }
    );
  });
  ['lk-cfg', 'lk-access', 'lk-who', 'lk-me', 'lk-clock', 'lk-feat', 'lk-sent', 'focus', 'pageshow'].forEach(
    function (name) {
      window.addEventListener(name, soon);
    }
  );
  window.addEventListener('focus', changed);
  document.addEventListener('visibilitychange', function () {
    soon();
    if (!document.hidden) changed();
  });
  ['click', 'focusout'].forEach(function (name) {
    document.addEventListener(name, function () {
      if (pending) soon();
    });
  });
  function afterAcceptedSave() {
    if (!savedTrip || !same(savedTrip.epoch) || P.unsent()) return;
    // Prep and Wastage stay open for the next line, any section (owner, 8 Dec 2026): Close, or two idle minutes, comes back.
    // Orders too (30 Dec 2026): Low and Out are said on the line once it is added
    if ((savedTrip.book === 'prep' || savedTrip.book === 'waste' || savedTrip.book === 'orders') && trip === savedTrip.book) {
      savedTrip = null;
      armTrip();
      return;
    }
    if (!P.nightBooks.returnReady(savedTrip.book)) return;
    if (pending && !trip) {
      savedTrip = null;
      start();
    } else if (savedTrip.book === trip) returnTrip();
  }
  window.addEventListener('lk:night-book-saved', function (e) {
    if (
      !context ||
      !same(generation) ||
      !(trip === e.detail.book || (pending && location.hash === '#/' + e.detail.book))
    )
      return;
    savedTrip = { book: e.detail.book, epoch: generation };
    setTimeout(afterAcceptedSave, 0);
  });
  window.addEventListener('lk-sent', function () {
    if (savedTrip) setTimeout(afterAcceptedSave, 0);
  });
  // the Prep, Wastage or Orders sheet closed with nothing typed: back to the close (js/prep.js wSheetDone())
  window.addEventListener('lk:night-book-done', function (e) {
    if (context && trip && trip === e.detail.book) returnTrip();
  });
  // openBook: a trip to another book from inside a step (Change this job, 2 Dec 2026), with Back to Night close
  window.LK_NIGHT = { guard: guard, menuLabel: menuLabel, restricted: restricted, mount: mount, tripBar: tripBar, changed: changed, openBook: function (book) { openBook(book, false); } };
})();
