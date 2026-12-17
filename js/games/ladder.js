// Only one visible course at a time. Receipt folds do not read until opened.
const clock = window.LK_TIME;
export const gameDate = () => Number(clock.day().replaceAll('-', ''));
export const pointsText = new Intl.NumberFormat('en-AU').format;
export function course(ref) {
  if (ref.id === 'C') return 'fridge' + (ref.level + 1);
  if (ref.id === 'B') return 'burger';
  return ref.mode === 'pair' ? 'pairs' : 'rush';
}

export function ladderMarkup() {
  return '<div class="live-board"><p id="live-state" role="status">Connecting…</p>' +
    '<button class="second" id="retry-read" hidden>Try again</button>' +
    '<div id="standings"></div></div>';
}

// The kitchen total belongs to the menu. Stop its listener before showing a
// game, the ladder or a guest turn. Never carry a day or a cached answer over.
export function followKitchen(row, session, share, nextDay) {
  const title = row.querySelector('h2'), counts = row.querySelectorAll('[data-stat]');
  const shownDay = clock.day();
  let timer, off, generation = 0;
  function stop() {
    generation++;
    clearTimeout(timer);
    if (off) off();
    off = null;
  }
  function start() {
    stop();
    if (document.hidden || !row.isConnected || !session.valid()) return;
    const day = clock.day(), ticket = generation;
    if (day !== shownDay) return nextDay();
    let waiting = false;
    const current = () => ticket === generation && row.isConnected && session.valid() && day === clock.day();
    timer = setTimeout(start, Math.max(100, clock.at(day,1440)-clock.now()+20));
    function paint(status, totals) {
      title.textContent = 'Kitchen today · '+status;
      counts.forEach(el => { el.textContent = totals ? pointsText(totals[el.dataset.stat]) : '…'; });
    }
    if (!navigator.onLine) return paint('Offline');
    paint('Connecting…');
    function failed() { if (current()) paint('Unavailable'); }
    try {
      off = session.watchTally(day, totals => {
        if (!current()) return;
        if (!totals) return paint('Offline or waiting');
        const visits = pointsText(totals.visits)+(totals.visits === 1 ? ' visit' : ' visits');
        paint(waiting ? 'Taps unconfirmed' : visits, totals);
      }, failed);
    } catch { return failed(); }
    share().then(sent => {
      if (!sent && current()) {
        waiting = true;
        title.textContent = 'Kitchen today · Taps unconfirmed';
      }
    });
  }
  const events = ['online', 'offline', 'lk-clock'];
  events.forEach(name => window.addEventListener(name, start));
  document.addEventListener('visibilitychange', start);
  start();
  return () => {
    stop();
    events.forEach(name => window.removeEventListener(name, start));
    document.removeEventListener('visibilitychange', start);
  };
}

// The source of names is the same active kitchen roster that grants access.
// No copies of names, scores or session details go to browser storage.
function ranks(node, scores, session, pairs) {
  const rows = Object.entries(scores).map(([id, score]) => ({
    name: session.name(id), mine: id === session.id, score
  })).filter(row => row.name && Number.isInteger(row.score) && row.score >= 0 && row.score <= 100000);
  rows.sort((a,b) => b.score - a.score || a.name.localeCompare(b.name, 'en-AU'));
  if (!rows.length) {
    node.innerHTML = '<p class="no-score">No scores yet. Set the first one!</p>';
    return;
  }
  const list = document.createElement('ol');
  list.className = 'ladder';
  let rank = 0;
  rows.forEach(({name,mine,score},i) => {
    if (!i || rows[i-1].score !== score) rank = i+1;
    const row = document.createElement('li');
    if (mine) row.className = 'you';
    const number = document.createElement('b'), player = document.createElement('span');
    const points = document.createElement('b');
    number.textContent = '#' + rank;
    if (rank === 1) number.className = 'leader';
    player.textContent = (pairs ? 'Team ' : '') + name + (mine ? ' · You' : '');
    points.textContent = pointsText(score);
    row.append(number, player, points);
    list.append(row);
  });
  node.replaceChildren(list);
}

export function followBoard(root, session, ref, updateBest, nextDay) {
  const state = root.querySelector('#live-state');
  const slot = root.querySelector('#standings');
  const retry = root.querySelector('#retry-read');
  const fold = root.querySelector('#team-fold');
  let off, epoch = 0, confirmed = null, timer;
  function stop() {
    epoch++;
    if (off) off();
    off = null;
    clearTimeout(timer);
    confirmed = null;
    slot.replaceChildren();
  }
  function repaint() {
    if (confirmed && session.valid()) ranks(slot, confirmed, session, ref.mode === 'pair');
  }
  function start() {
    stop();
    if (!state.isConnected || !session.valid()) return;
    if (ref.date !== gameDate()) {
      if (!fold) nextDay();
      else state.textContent = 'Yesterday’s round. Open today’s ladder from the menu.';
      return;
    }
    const day = clock.day();
    timer = setTimeout(start, Math.max(100, clock.at(day,1440)-clock.now()+20));
    if (document.hidden || (fold && !fold.open)) return;
    const ticket = epoch;
    function current() {
      return ticket === epoch && state.isConnected && session.valid() && day === clock.day();
    }
    function status(text, again = false) {
      retry.hidden = !again;
      state.textContent = text;
      state.classList.toggle('live', !!confirmed);
    }
    function failed() {
      if (!current()) return;
      confirmed = null;
      slot.replaceChildren();
      status('Could not load the kitchen ladder.', true);
    }
    if (!navigator.onLine) return status('Offline. Check your connection.', true);
    status('Connecting…');
    try {
      off = session.watch(day, course(ref), scores => {
        if (!current()) return;
        confirmed = scores;
        if (!scores) {
          slot.replaceChildren();
          return status('Offline or waiting for the kitchen.', true);
        }
        updateBest(scores[session.id]);
        status('Live · Today’s bests · Ties share a place');
        repaint();
      }, failed);
    } catch { failed(); }
  }
  const events = ['online','offline','lk-clock'];
  events.forEach(name => window.addEventListener(name,start));
  window.addEventListener('lk-cfg',repaint);
  document.addEventListener('visibilitychange',start);
  if (fold) fold.ontoggle = start;
  retry.onclick = start;
  start();
  return () => {
    stop();
    events.forEach(name => window.removeEventListener(name,start));
    window.removeEventListener('lk-cfg',repaint);
    document.removeEventListener('visibilitychange',start);
    if (fold) fold.ontoggle = null;
  };
}

// Open the same receipt again after showing a challenge without posting twice.
export function submitResult(session, ref, score, guest, updateBest) {
  const day = clock.day();
  let message, failure = false, sending = false, render;
  function set(text, failed = false) {
    message = text;
    failure = failed;
    if (render) render();
  }
  async function submit() {
    if (sending || !session.valid()) return;
    if (guest) return set('Guest round · Off the kitchen ladder.');
    if (ref.date !== gameDate() || day !== clock.day()) return set('Past round · Off today’s ladder.');
    sending = true;
    set('Sending your score…');
    try {
      if (!navigator.onLine) throw new Error();
      const best = await session.post(day,course(ref),score);
      if (!session.valid()) return;
      updateBest(best);
      set('✓ Kitchen ladder · Best ' + pointsText(best));
    } catch {
      if (session.valid()) set(day === clock.day() ? 'Not sent. Check your connection.' : 'Past round · Off today’s ladder.', day === clock.day());
    } finally { sending = false; }
  }
  submit();
  return root => {
    const line = root.querySelector('#post-state'), retry = root.querySelector('#retry-post');
    render = () => {
      line.textContent = message;
      line.className = failure ? 'failed' : message?.startsWith('✓') ? 'posted' : '';
      retry.hidden = !failure;
    };
    retry.onclick = submit;
    render();
    return () => { render = null; };
  };
}
