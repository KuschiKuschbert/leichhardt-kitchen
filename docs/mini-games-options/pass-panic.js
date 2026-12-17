// A one-minute shift. Taps queue jobs for one runner. The stations keep working in parallel.
function passPanic(board, end) {
  const dishes = [
    ['Sunnyside', 0, 1], ['Mushroom melt', 2, 3], ['Cheesy eggs', 1, 3],
    ['Grill plate', 0, 2], ['Big brekkie', 0, 1, 2], ['Double melt', 0, 2, 3],
    ['Omelette', 1, 2, 3], ['Garden eggs', 0, 1, 3]
  ];
  const recipes = [[0,2,4,7,6,3,5,1],[1,3,5,6,7,2,4,0]];
  const stations = [
    {food:0, verb:'Chop', duration:1650},
    {food:1, verb:'Fry', duration:2850, hot:true},
    {food:2, verb:'Grill', duration:3150, hot:true},
    {food:4, verb:'Slice', duration:1450}
  ];
  const queue = [];
  const tickets = [];
  const shift = 60000;
  let phase = 'waiting', clock = 0, origin, frame;
  let served = 0, streak = 0, score = 0, missed = 0, burnt = 0;
  let lastRefresh = -Infinity;
  let trip, x = 50, y = 50;
  const sheet = board.closest('.sheet');
  sheet.classList.add('rush');
  sheet.querySelector('.head img').remove();
  const count = sheet.querySelector('.count');
  count.className = 'shift-best';
  sheet.querySelector('.head').append(count);
  const pause = document.createElement('button');
  pause.id = 'pause';
  pause.textContent = 'Pause';
  pause.disabled = true;
  sheet.querySelector('.score').append(pause);
  const reply = byId('reply');
  const say = text => { reply.textContent = text; };
  const seconds = ms => Math.max(0, Math.ceil(ms/1000));
  function word(el, value) {
    if (el.textContent !== value) el.textContent = value;
  }
  board.innerHTML = '<div class="orders"></div><div class="galley">' + galleyFloor() +
    '<div class="runner">' + galleyChef() + '</div></div>';
  const galley = board.querySelector('.galley');
  const runner = board.querySelector('.runner');
  // Pointer tracking allows two thumbs to work different stations together.
  function control(parent, css, html, tap) {
    const btn = document.createElement('button');
    btn.className = css;
    btn.innerHTML = html;
    let finger, lastTouch = -Infinity;
    btn.onpointerdown = e => {
      if (e.pointerType === 'touch') finger = e.pointerId;
    };
    btn.onpointercancel = () => { finger = undefined; };
    btn.onpointerup = e => {
      if (e.pointerId !== finger) return;
      finger = undefined;
      lastTouch = performance.now();
      if (btn.contains(document.elementFromPoint(e.clientX,e.clientY))) tap();
    };
    btn.onclick = e => {
      // Some touch browsers also send a mouse click. Keep keyboard activation independent.
      if (e.detail === 0 || performance.now()-lastTouch > 450) tap();
    };
    parent.append(btn);
    return btn;
  }
  function newTicket(side, first) {
    const el = first ? control(board.querySelector('.orders'), 'bill', '', () => serve(side)) : tickets[side].el;
    const index = first ? 0 : (tickets[side].index+1) % dishes.length;
    let dish = recipes[side][index];
    if (dish === tickets[1-side]?.dish) dish = (dish+2) % dishes.length;
    const [name,...needs] = dishes[dish];
    const duration = first ? 24000 + side*5000 : clock < 30000 ? 19500 : 14500;
    const order = {el, dish, name, needs, index, deadline:clock+duration};
    tickets[side] = order;
    el.innerHTML = '<span class="bill-name">' + name + '</span><span class="needs">' +
      needs.map(i => '<span>' + food(stations[i].food) + '</span>').join('') +
      '</span><span class="deliver"></span>';
    order.icons = [...el.querySelector('.needs').children];
    order.label = el.querySelector('.deliver');
  }
  function refresh() {
    const stopped = phase === 'finished' || phase === 'paused';
    word(byId('turn'), seconds(shift-clock) + 's left');
    word(byId('points'), score + ' pts');
    for (const s of stations) {
      const left = seconds(s.due-clock);
      const foodName = foodNames[s.food];
      const labels = {
        idle:s.verb, queued:'On the way', working:left+'s', ready:s.hot ? 'Plate · '+left+'s' : 'Plate',
        carrying:'Plating', plated:'✓ Plated', burnt:'Burnt · Redo'
      };
      const state = labels[s.mode];
      s.btn.disabled = stopped;
      if (s.btn.dataset.mode !== s.mode) s.btn.dataset.mode = s.mode;
      if (state !== s.lastLabel) {
        word(s.label, state);
        s.btn.setAttribute('aria-label', foodName + ', ' + state);
        s.lastLabel = state;
      }
      if (s.mode === 'working' || (s.mode === 'ready' && s.hot)) {
        const fraction = (s.due-clock)/(s.mode === 'working' ? s.duration : s.hold);
        s.bar.style.width = Math.round(100*Math.max(0, Math.min(1, fraction))) + '%';
      }
    }
    for (const t of tickets) {
      const ready = t.needs.every(i=>stations[i].mode === 'plated');
      t.el.disabled = stopped;
      t.el.classList.toggle('can-serve',ready);
      const time = seconds(t.deadline-clock);
      t.el.classList.toggle('urgent',time <= 5);
      t.needs.forEach((i,j) => t.icons[j].classList.toggle('checked',stations[i].mode === 'plated'));
      const status = (ready ? 'Serve · ' : 'Due in ') + time + 's';
      word(t.label, status);
      const list = t.needs.map(i=>foodNames[stations[i].food]+(stations[i].mode==='plated'?' plated':' needed')).join(', ');
      const desc = t.name + ', ' + list + ', ' + status;
      if (t.description !== desc) {
        t.el.setAttribute('aria-label',desc);
        t.description = desc;
      }
    }
  }
  function serve(side) {
    const t = tickets[side];
    if (phase === 'running') advance();
    if (phase === 'paused' || phase === 'finished' || tickets[side] !== t) return;
    const missing = t.needs.filter(i => stations[i].mode !== 'plated');
    if (missing.length) {
      say('Still needed · ' + missing.map(i => foodNames[stations[i].food].toLowerCase()).join(', '));
      return;
    }
    t.needs.forEach(i => { stations[i].mode = 'idle'; });
    served++;
    streak++;
    const points = t.needs.length*50 + Math.min(streak-1,4)*25;
    score += points;
    say(t.name + ' served! +' + points + (streak>1 ? ' · Streak ' + streak : ''));
    celebrate(t.el,points);
    newTicket(side,false);
    refresh();
  }
  function walk(at) {
    if (trip || !queue.length) return;
    const i = queue.shift();
    const tx = i%2 ? 56 : 44, ty = i<2 ? 26 : 74;
    trip = {i, x, y, tx, ty, start:at, end:at+230+Math.hypot(tx-x,ty-y)*7};
  }
  function arrive(at) {
    const s = stations[trip.i];
    x = trip.tx;
    y = trip.ty;
    if (s.mode === 'carrying') {
      s.mode = 'plated';
      const ready = tickets.find(t => t.needs.every(i=>stations[i].mode === 'plated'));
      say(ready ? 'Tap ' + ready.name + ' to serve!' : foodNames[s.food] + ' plated.');
    } else {
      s.mode = 'working';
      s.due = at+s.duration;
    }
    trip = null;
    walk(at);
  }
  function advance(force = true) {
    clock = Math.min(shift, performance.now()-origin);
    while (trip && clock >= trip.end) {
      arrive(trip.end);
      force = true;
    }
    if (!reduced.matches) {
      const t = trip ? (clock-trip.start)/(trip.end-trip.start) : 0;
      runner.style.left = (trip ? x+(trip.tx-x)*t : x) + '%';
      runner.style.top = (trip ? y+(trip.ty-y)*t : y) + '%';
      runner.style.transform = 'rotate(' + (trip ? 6*Math.sin(4*Math.PI*t) : 0) + 'deg)';
    }
    if (!force && clock < shift && clock-lastRefresh < 80) return;
    lastRefresh = clock;
    for (const s of stations) {
      const name = foodNames[s.food];
      if (s.mode === 'working' && s.due <= clock) {
        s.mode = 'ready';
        s.hold = clock < 30000 ? 6500 : 5000;
        s.due += s.hold;
        say(name + ' ready. Tap Plate' + (s.hot ? ' before it burns!' : '.'));
      }
      if (s.mode === 'ready' && s.hot && s.due <= clock) {
        s.mode = 'burnt';
        burnt++;
        streak = 0;
        say(name + ' burnt. Tap Redo.');
      }
    }
    tickets.forEach((t,i) => {
      if (t.deadline <= clock && clock < shift) {
        missed++;
        streak = 0;
        newTicket(i,false);
        say('Ticket missed. New order in!');
      }
    });
    if (clock >= shift) {
      phase = 'finished';
      cancelAnimationFrame(frame);
      pause.disabled = true;
      pause.textContent = 'Closed';
      say('Time! ' + served + ' served · ' + missed + ' missed · ' + burnt + ' burnt');
      end(score, served + ' served · ' + missed + ' missed · ' + burnt + ' burnt');
    }
    refresh();
  }
  function tick() {
    if (phase !== 'running') return;
    advance(false);
    if (phase === 'running') frame = requestAnimationFrame(tick);
  }
  function start() {
    origin = performance.now()-clock;
    phase = 'running';
    pause.disabled = false;
    pause.textContent = 'Pause';
    sheet.classList.remove('paused');
    tick();
  }
  function work(i) {
    if (phase === 'waiting') start();
    else if (phase === 'running') advance();
    if (phase !== 'running') return;
    const s = stations[i];
    const name = foodNames[s.food];
    if (s.mode === 'plated') return say(name + ' plated. Serve a matching ticket.');
    if (s.mode === 'working') return say('Still prepping. Try another station.');
    if (s.mode === 'queued' || s.mode === 'carrying') return say('Chef is on the way.');
    if (s.mode === 'ready') {
      s.mode = 'carrying';
      say('Plating ' + name.toLowerCase() + '.');
    } else {
      s.mode = 'queued';
      say(name + ' started. Prep the rest.');
    }
    queue.push(i);
    walk(clock);
    refresh();
  }
  function hold() {
    if (phase !== 'running') return;
    advance();
    if (phase !== 'running') return;
    phase = 'paused';
    cancelAnimationFrame(frame);
    pause.textContent = 'Resume';
    sheet.classList.add('paused');
    say('Shift paused. All timers stopped.');
    refresh();
  }
  function hide() { if (document.hidden) hold(); }
  pause.onclick = () => {
    if (phase === 'running') hold();
    else if (phase === 'paused') {
      say('Back to the pass!');
      start();
    }
  };
  stations.forEach((s,i) => {
    s.mode = 'idle';
    s.due = 0;
    s.btn = control(galley,'station',galleyStation(i) + '<span></span><i></i>',()=>work(i));
    s.label = s.btn.querySelector('span');
    s.bar = s.btn.querySelector('i');
  });
  newTicket(0,true);
  newTicket(1,true);
  refresh();
  say('Tap a station to start the 60s shift.');
  byId('action').innerHTML = '<p class="note together">Playing together? Take two stations each.</p>';
  document.addEventListener('visibilitychange',hide);
  return () => {
    phase = 'closed';
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange',hide);
  };
}
