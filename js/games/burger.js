import { layer } from './art.js?v=1';

// A single seeded course. Every layer crosses the middle of its target on the first pass.
export function burgerDrop(board, end, run) {
  const sheet = board.closest('.sheet');
  const find = name => sheet.querySelector(name);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const types = ['patty','cheese','lettuce','tomato','bacon','patty','cheese','onion','lettuce','bun'];
  const course = types.map((type, index) => ({
    type,
    hot: [2,5,7,9].includes(index),
    side: run.rng(2) ? 1 : -1,
    centre: index ? run.rng(13) - 6 : 0,
    sway: index < 3 ? 0 : (index < 7 ? 5 : 8) * (run.rng(2) ? 1 : -1),
    radius: index < 3 ? 11 : index < 7 ? 9 : 7,
    crossing: 1380 - index * 74 + run.rng(61)
  }));
  const full = 7200, centreRadius = 1.8, settle = 340;
  let i = 0, streak = 0, longest = 0, centres = 0, hits = 0;
  let accuracy = 0, links = 0, hot = 0;
  let state = 'ready', frame, previous, elapsed, active, offset, first, lit;
  const points = () => accuracy + links + hot;
  sheet.classList.add('bd');
  board.innerHTML =
    '<div class="bd-cue"><span></span><strong></strong></div>' +
    '<div class="bd-grill" aria-hidden="true">' +
      '<div class="bd-track"></div><div class="bd-zone"></div><div class="bd-lights">' + '<i></i>'.repeat(25) + '</div>' +
      '<div class="bd-plate"></div><div class="bd-stack"></div>' +
    '</div><div class="bd-run" aria-label="Layers">' + '<span></span>'.repeat(10) + '</div>';
  const grill = find('.bd-grill'), zone = find('.bd-zone'), lights = find('.bd-lights');
  const stack = find('.bd-stack'), marks = find('.bd-run').children;
  const cue = find('.bd-cue span'), chain = find('.bd-cue strong');
  const action = find('#action'), reply = find('#reply'), rule = find('.head + p');
  action.innerHTML = '<button id="go" class="primary">Start stacking</button><button id="pause" class="second" disabled>Pause</button>';
  const go = find('#go'), pause = find('#pause');
  function add(name, parent) {
    const el = document.createElement('div');
    el.className = 'bd-piece';
    el.innerHTML = layer(name);
    parent.append(el);
    return el;
  }
  add('base', stack);
  function instructions() {
    rule.textContent = motion.matches ? 'Drop when the white light hits the stripe. Aim for the centre.' :
      'Drop when the arrow hits the stripe. Aim for the centre.';
    board.classList.toggle('bd-still', motion.matches);
  }
  function announce() {
    const stage = i < 3 ? '1 / 3 · Warm-up' : i < 7 ? '2 / 3 · Rush' : '3 / 3 · Precision';
    find('.eyebrow').textContent = i === 10 ? 'Stack complete' : stage;
    find('#turn').textContent = i === 10 ? hits + '/10 hits' : 'Layer ' + (i+1) + '/10';
    find('#points').textContent = run.format(points()) + ' pts';
    chain.textContent = streak ? streak + ' in a row' : centres + ' perfect';
    chain.classList.toggle('bd-combo', streak >= 2);
  }
  function prepare() {
    const step = course[i];
    active = add(step.type, grill);
    active.classList.add('bd-air');
    // Give the falling piece time to clear the runway before the next layer appears.
    if (i && !motion.matches) active.animate([{opacity:0},{opacity:1}],{duration:90,delay:150,fill:'backwards'});
    elapsed = -settle;
    first = true;
    zone.style.width = step.radius * 2 + '%';
    marks[i].classList.add('bd-next');
    paint();
  }
  function hint() {
    const step = course[i];
    board.classList.toggle('bd-hot', step.hot && first);
    cue.textContent = step.hot ? (first ? 'Hot · First pass +2,500' : 'Bonus gone · Keep aiming') :
      step.sway ? 'Moving stripe' : 'Steady stripe';
  }
  function paint() {
    const step = course[i];
    // Both displays score the same last painted position. Reduced motion uses fixed lamps.
    const pass = Math.max(0, elapsed) / step.crossing;
    const x = (1 - 2 * Math.abs(pass % 2 - 1)) * 30 * step.side;
    const aim = step.centre + step.sway * Math.sin(Math.PI * pass);
    offset = x - aim;
    if (first !== (pass < 1) || elapsed === -settle) {
      first = pass < 1;
      hint();
    }
    if (motion.matches) {
      active.style.left = '50%';
      zone.style.left = '50%';
      const lamp = lights.children[Math.round(offset / (2 * centreRadius)) + 12];
      if (lamp !== lit) {
        lit?.classList.remove('bd-lit');
        lamp.classList.add('bd-lit');
        lit = lamp;
      }
    } else {
      active.style.left = 50 + x + '%';
      zone.style.left = 50 + aim + '%';
    }
    zone.classList.toggle('bd-centre', Math.abs(offset) <= centreRadius);
    zone.classList.toggle('bd-hit', Math.abs(offset) <= step.radius);
  }
  function tick(t) {
    if (state !== 'playing') return;
    // Even the fastest centre window lasts over 30 ms. A stalled frame cannot skip it.
    elapsed += Math.max(0, Math.min(t - previous, 25));
    previous = t;
    paint();
    frame = requestAnimationFrame(tick);
  }
  function start() {
    previous = performance.now();
    state = 'playing';
    go.textContent = 'Drop ' + course[i].type;
    pause.disabled = false;
    pause.textContent = 'Pause';
    go.focus({preventScroll:true});
    frame = requestAnimationFrame(tick);
  }
  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      cancelAnimationFrame(frame);
      board.classList.add('bd-paused');
      go.disabled = true;
      pause.textContent = 'Resume';
      reply.textContent = 'Paused. Your stack is safe.';
      pause.focus({preventScroll:true});
    } else if (state === 'paused' && !document.hidden) {
      board.classList.remove('bd-paused');
      go.disabled = false;
      reply.textContent = 'Aim for the centre.';
      start();
    }
  }
  function hide() {
    if (document.hidden && state === 'playing') togglePause();
  }
  function land(hit, perfect) {
    const from = active.getBoundingClientRect();
    stack.append(active);
    active.classList.remove('bd-air');
    active.style.left = 50 + offset * .34 + '%';
    active.style.bottom = 'calc(' + (i+1) + ' * var(--bd-rise))';
    if (motion.matches) return;
    const to = active.getBoundingClientRect();
    active.animate([
      {transform:'translate(' + (from.left-to.left) + 'px,' + (from.top-to.top) + 'px)', easing:'cubic-bezier(.42,0,.85,.54)'},
      {transform:'translateY(0) scale(1.08,.74)', offset:.69},
      {transform:'translateY(-5px) scale(.97,1.06)', offset:.84},
      {transform:'none'}
    ], {duration:settle});
    stack.animate([{transform:'none'},{transform:'translateY(3px)'},{transform:'none'}], {duration:110,delay:settle*.69});
    if (!hit) return;
    for (let n=0; n<(perfect ? 12 : 6); n++) {
      const crumb = document.createElement('i');
      const sign = n%2 ? 1 : -1;
      crumb.className = 'bd-crumb';
      crumb.style.left = sign > 0 ? '94%' : '6%';
      active.append(crumb);
      const arc = 9 + (n%6)*5;
      const scatter = crumb.animate([
        {transform:'translate(0,0)'},
        {transform:'translate(' + 12*sign + 'px,-' + arc + 'px) rotate(110deg)',offset:.46},
        {transform:'translate(' + (44-arc/2)*sign + 'px,8px) rotate(240deg)',opacity:0}
      ], {duration:380,delay:settle*.69});
      scatter.onfinish = () => crumb.remove();
    }
  }
  function drop() {
    if (state !== 'playing' || elapsed < 0) return;
    const step = course[i];
    const distance = Math.abs(offset), hit = distance <= step.radius, perfect = distance <= centreRadius;
    const precise = Math.max(0, full - Math.round(270 * Math.max(0, distance - centreRadius)));
    const link = hit && streak ? 2000 : 0;
    const bonus = hit && step.hot && first ? 2500 : 0;
    accuracy += precise;
    links += link;
    hot += bonus;
    streak = hit ? streak + 1 : 0;
    longest = Math.max(longest, streak);
    if (hit) hits++;
    if (perfect) centres++;
    const grade = perfect ? 'Perfect!' : hit ? 'On target!' : offset < 0 ? 'Too far left.' : 'Too far right.';
    reply.textContent = grade + (bonus ? ' Hot!' : '') + ' +' + run.format(precise + link + bonus);
    marks[i].className = hit ? 'bd-on' : 'bd-off';
    marks[i].textContent = perfect ? '★' : hit ? '✓' : '×';
    land(hit, perfect);
    i++;
    announce();
    if (streak >= 2 && !motion.matches) {
      chain.animate([{transform:'scale(1)'},{transform:'scale(1.1)'},{transform:'scale(1)'}], {duration:280});
    }
    run.sound(perfect ? 'perfect' : !hit ? 'bad' : link ? 'combo' : 'good');
    if (i < course.length) {
      previous = performance.now();
      prepare();
      go.textContent = 'Drop ' + course[i].type;
      return;
    }
    state = 'done';
    cancelAnimationFrame(frame);
    board.classList.remove('bd-hot');
    board.classList.add('bd-finished');
    rule.textContent = 'All ten layers stacked. Check your score below.';
    cue.textContent = centres + ' perfect';
    chain.textContent = 'Best run ' + longest;
    action.replaceChildren();
    end({
      score:points(),
      summary:centres + ' perfect · Best run ' + longest + ' · ' + hot/2500 + '/4 hot',
      breakdown:[['Accuracy', accuracy],['Streaks', links],['Hot layers', hot]],
      tip:hot < 10000 ? 'Hit the stripe on the first pass of each hot layer for 2,500 extra.' :
        longest < 10 ? 'Each hit in a row after the first adds 2,000.' :
        centres < 10 ? 'Aim for the centre line to get 7,200 for accuracy.' : 'Ten perfect drops and all four hot bonuses!'
    });
  }
  // Take the position on contact, without adding finger lift or keyboard repeat delay.
  go.onpointerdown = e => {
    if (state === 'playing' && e.isPrimary && e.button === 0) drop();
  };
  go.onclick = e => {
    if (state === 'ready') {
      run.sound('tap');
      reply.textContent = 'Keep hitting the stripe for a streak.';
      start();
    } else if (e.detail === 0) drop();
  };
  pause.onclick = togglePause;
  document.addEventListener('visibilitychange', hide);
  motion.addEventListener('change', instructions);
  instructions();
  announce();
  for (const [n, step] of course.entries()) {
    if (step.hot) marks[n].textContent = ' + ';
    marks[n].title = 'Layer ' + (n+1) + (step.hot ? ', hot' : '');
  }
  prepare();
  reply.textContent = 'Hot layers (+) pay extra on pass one.';
  return () => {
    state = 'closed';
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', hide);
    motion.removeEventListener('change', instructions);
  };
}
