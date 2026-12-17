import { foodNames, food, svgArt, galleyChef, galleyFloor, galleyFoodArt, galleyStation } from './art.js?v=1';

// Pass Panic. Food belongs to exactly one place, from the pantry to a particular ticket.
export function passPanic(board, end, run) {
  const { byId, celebrate, reduced } = run;
  const dishes = [
    ['Sunnyside', 0, 1], ['Tomato melt', 0, 4], ['Cheesy eggs', 1, 4],
    ['Mushroom melt', 2, 4], ['Grill plate', 0, 2], ['Big brekkie', 0, 1, 2],
    ['Omelette', 1, 2, 4], ['Garden eggs', 0, 1, 4], ['Veggie melt', 0, 2, 4],
    ['Egg & mushies', 1, 2], ['The lot', 0, 1, 2, 4]
  ];
  const waves = [
    {name:'Opening', menu:[0,1,2], patience:32000, flip:5200},
    {name:'Lunch rush', menu:[3,4,7,9], patience:28500, flip:4300},
    {name:'Last call', menu:[5,8,6,7,10], patience:24500, flip:3500}
  ];
  const pantry = [0,1,2,4];
  const steps = {0:'Chop', 1:'Fry', 2:'Chop+fry', 4:'Slice'};
  const shift = 90000;
  const tickets = [], stations = [];
  const targets = [4,6,8];
  let phase = 'waiting', clock = 0, origin, frame, wave = 0, orderIndex = 0;
  const cap = 100000, chainTime = 11000, specialBonus = 1800, flipTime = 1200;
  const totals = {Dishes:0, Speed:0, Specials:0, 'Perfect flips':0, Combo:0};
  let served = 0, streak = 0, longest = 0, score = 0, missed = 0, burnt = 0;
  let chainUntil = 0, clean = 3, dirty = 0, washing = 0, washDue = 0, washDuration = 0;
  let hand = null, bench = null;
  const pan = {item:null, state:'empty'}, block = {item:null, state:'empty'};
  const sheet = board.closest('.sheet');
  sheet.classList.add('rush');
  const best = sheet.querySelector('.count');
  const header = sheet.querySelector('.head');
  header.querySelector('img')?.remove();
  header.append(best);
  best.className = 'shift-best';
  const progress = document.createElement('span');
  progress.id = 'progress';
  header.insertBefore(progress,best);
  const pause = document.createElement('button');
  pause.id = 'pause';
  pause.textContent = 'Pause';
  pause.disabled = true;
  sheet.querySelector('.score').append(pause);
  const reply = byId('reply');
  const say = text => { reply.textContent = text; };
  const seconds = ms => Math.max(0, Math.ceil(ms/1000));
  const stars = () => targets.filter(n=>served>=n).length;
  function word(el, text) { if (el.textContent !== text) el.textContent = text; }
  function name(item) {
    const foodName = foodNames[item.id].toLowerCase();
    if (item.ready && item.id === 2) return 'Fried ' + foodName;
    if (item.cut) return (item.id === 4 ? 'Sliced ' : 'Chopped ') + foodName;
    return (item.ready ? 'Ready ' : 'Raw ') + foodName;
  }
  function artKey(item) {
    if (!item) return 'empty';
    if (item.id === 2 && item.ready) return '2-fried';
    return item.id + (item.cut ? '-cut' : '-whole');
  }
  function guide() {
    if (!hand) return 'Pick food from the pantry below.';
    if (hand.ready) return 'Tap a matching ticket to plate it.';
    if (hand.cut || hand.id === 1) return 'Cook it in the pan.';
    return hand.id === 4 ? 'Slice it on the board.' : 'Chop it on the board.';
  }
  board.innerHTML = '<div class="orders"></div><div class="galley">' + galleyFloor() +
    '<div class="runner">' + galleyChef() + '<b></b></div></div>' +
    '<div class="inventory"><span id="holding"></span><span id="plates"></span></div><div class="pantry"></div>';
  const galley = board.querySelector('.galley');
  const runner = board.querySelector('.runner');
  const lead = sheet.querySelector('p');
  lead.className = 'heat';
  lead.innerHTML = '<strong></strong><i><b></b></i><span></span>';
  const meter = lead.querySelector('b');
  const heat = lead.querySelector('strong'), offer = lead.querySelector('span');
  function showHeat() {
    const live = streak && phase !== 'finished';
    const veryHot = streak >= 3;
    word(heat,live ? (veryHot ? 'On fire · ' : 'Combo · ') + streak : 'Combo');
    word(offer,live ? seconds(chainUntil-clock) + 's for +' + run.format(comboValue()) : 'Serve 2 dishes within 11s');
    lead.classList.toggle('hot',live && veryHot);
    meter.style.width = live ? Math.ceil(100*(chainUntil-clock)/chainTime) + '%' : '0%';
  }
  const helper = byId('action');
  const legend = '<div class="play-guide"><b>Kitchen guide</b>' +
    '<p>Pick food below. Tap the board to chop or the pan to fry. Tap Take, then a matching ticket. Tap the full ticket to serve.</p>' +
    '<p>Chop mushrooms before frying. Flip once, then take the food before it burns. Park or swap food on the bench. Tap the same pantry food to put it back.</p>' +
    '<p>Wash plates at the sink. Serve starred orders for +1,800. Flip on gold for +900 when served. Faster service earns bigger tips.</p>' +
    '<p>Serve again within 11 seconds to build a combo. At three dishes your board and sink speed up. A burn or missed order breaks the chain.</p>' +
    '<p>Earn stars at 4, 6 and 8 dishes. Tap Resume when ready.</p></div>';
  // Taps give immediate feedback. Travel to a station adds to its preparation time.
  let trip, x = 50, y = 50;
  function walk(tx,ty) {
    const duration = 115 + Math.hypot(tx-x,ty-y)*6;
    trip = {x, y, tx, ty, start:clock, duration};
    return duration;
  }
  function move() {
    if (!trip) return;
    const t = Math.min(1,(clock-trip.start)/trip.duration);
    x = trip.x + (trip.tx-trip.x)*t;
    y = trip.y + (trip.ty-trip.y)*t;
    if (!reduced.matches) {
      runner.style.left = x + '%';
      runner.style.top = y + '%';
      runner.style.transform = 'rotate(' + (6*Math.sin(4*Math.PI*t)) + 'deg)';
    }
    if (t === 1) trip = null;
  }
  // Keep separate touches for team play. A browser may send a mouse click after a tap.
  function control(parent, css, html, fn, ticket = () => null) {
    const btn = document.createElement('button');
    btn.className = css;
    btn.innerHTML = html;
    function tap(original = ticket()) {
      if (phase === 'running') advance();
      if (original !== ticket()) return;
      if (phase !== 'waiting' && phase !== 'running') return;
      run.sound('tap');
      fn();
      paint();
    }
    let finger, pressed, lastTouch = -Infinity;
    btn.onpointerdown = e => {
      pressed = ticket();
      if (e.pointerType === 'touch') finger = e.pointerId;
    };
    btn.onpointercancel = () => { finger = undefined; };
    btn.onpointerup = e => {
      if (e.pointerId !== finger) return;
      finger = undefined;
      lastTouch = performance.now();
      if (btn.contains(board.getRootNode().elementFromPoint(e.clientX,e.clientY))) tap(pressed);
    };
    btn.onclick = e => {
      if (e.detail === 0) tap();
      else if (performance.now()-lastTouch > 450) tap(pressed);
    };
    parent.append(btn);
    return btn;
  }
  function newTicket(side, first = false) {
    const el = first ? control(board.querySelector('.orders'), 'bill', '', () => plate(side), () => tickets[side]) : tickets[side].el;
    const menu = waves[wave].menu.filter(id=>id!==tickets[1-side]?.dish && id!==tickets[side]?.dish);
    // The opening tickets teach the board and pan. The shift seed chooses the later menu.
    const dish = first ? side : menu[run.rng(menu.length)];
    const [title,...needs] = dishes[dish];
    const special = orderIndex++ % 2 === 0 && !tickets[1-side]?.special;
    const duration = waves[wave].patience + (first && side ? 5500 : 0) - (special ? 5500 : 0);
    const deadline = clock + duration;
    const ticket = {el,title,dish,needs,special,duration,deadline,perfect:0,printed:first ? -Infinity : clock,plated:new Set()};
    tickets[side] = ticket;
    el.classList.toggle('special',special);
    el.classList.toggle('feast',needs.length===4);
    el.innerHTML = '<span class="bill-name">' + title + (special ? '<b>★ +1,800</b>' : '') + '</span><span class="needs">' +
      needs.map(i=>'<span>' + food(i) + '<small>' + steps[i] + '</small></span>').join('') +
      '</span><span class="deliver"></span><i class="bill-life"></i>';
    ticket.icons = [...el.querySelector('.needs').children];
    ticket.label = el.querySelector('.deliver');
    ticket.bar = el.querySelector('.bill-life');
  }
  function comboValue() { return Math.min(streak,4)*350; }
  function breakChain() { streak = chainUntil = 0; }
  function serve(t, side) {
    dirty++;
    served++;
    // Bonuses travel with the plated food. Parking, clearing and flipping alone earn nothing.
    const earnings = {
      Dishes:5600 + 1500*(t.needs.length-2) + (t.needs.includes(2) ? 500 : 0),
      Speed:Math.ceil(15*(t.deadline-clock)/t.duration)*100,
      Specials:t.special ? specialBonus : 0,
      'Perfect flips':t.perfect*900,
      Combo:comboValue()
    };
    let available = cap - score;
    for (const [category,value] of Object.entries(earnings)) {
      const award = Math.min(available,value);
      totals[category] += award;
      available -= award;
    }
    const points = cap - available - score;
    score += points;
    streak++;
    longest = Math.max(longest,streak);
    chainUntil = clock + chainTime;
    const headline = t.special ? 'Special!' : streak >= 3 ? 'On fire!' : 'Served!';
    say(score===cap ? 'Top score! Keep serving for stars.' : headline + ' +' + run.format(points));
    if (points) celebrate(t.el,points);
    run.sound(t.special ? 'perfect' : streak>1 ? 'combo' : 'good');
    newTicket(side);
  }
  function plate(side) {
    const t = tickets[side];
    // A second tap as the paper changes still belongs to the old ticket.
    if (clock-t.printed < 250) return;
    if (t.plated.size === t.needs.length) return serve(t,side);
    if (!hand) return say('Bring prepared food to this ticket.');
    if (!hand.ready) return say(guide());
    if (!t.needs.includes(hand.id) || t.plated.has(hand.id)) return say('Not needed here. Try the bench.');
    if (!t.plated.size && !clean) return say('No plates. Tap the sink to wash.');
    if (!t.plated.size) clean--;
    t.plated.add(hand.id);
    if (hand.perfect) t.perfect++;
    const icon = t.icons[t.needs.indexOf(hand.id)];
    icon.innerHTML = svgArt(galleyFoodArt(hand)) + '<small>Plated</small>';
    icon.classList.add('checked');
    hand = null;
    walk(side ? 56 : 44,15);
    say(t.plated.size === t.needs.length ? 'Tap again to serve ' + t.title + '!' : 'Plated. Bring the next ingredient.');
  }
  function pick(id) {
    if (phase === 'waiting') start();
    if (hand && hand.id !== id) return say('Hands full. Use the bench or put it back.');
    walk(id < 2 ? 44 : 56,84);
    if (hand) {
      hand = null;
      return say('Hands free. Pick another ingredient.');
    }
    hand = {id};
    say(guide());
  }
  function begin(station, state, duration) {
    station.state = state;
    station.due = clock + duration;
    station.duration = duration;
  }
  function take(station) {
    if (hand) return say('Hands full. Park or swap on the bench.');
    hand = station.item;
    station.item = null;
    station.state = 'empty';
    walk(station===block ? 44 : 56,25);
    say(guide());
  }
  function chop() {
    if (block.state === 'take') return take(block);
    if (block.item) return say('Board busy. Use another station.');
    if (!hand || hand.ready || hand.cut || hand.id === 1) return say('Board takes tomatoes, cheese or mushrooms.');
    block.item = hand;
    hand = null;
    begin(block,'cutting',(streak>=3 ? 850 : 1350) + walk(44,25));
    say('Chopping. You can start the pan.');
  }
  function perfectWindow() {
    return pan.state==='flip' && clock < pan.due-pan.duration+flipTime;
  }
  function fry() {
    if (pan.state === 'burnt') {
      pan.item = null;
      pan.state = 'empty';
      walk(56,25);
      return say('Pan cleared. Ready to fry.');
    }
    if (pan.state === 'flip') {
      pan.item.perfect = perfectWindow();
      begin(pan,'second',1450);
      walk(56,25);
      run.sound(pan.item.perfect ? 'perfect' : 'good');
      return say(pan.item.perfect ? 'Perfect! +900 when served.' : 'Flipped! Take it when ready.');
    }
    if (pan.state === 'take') return take(pan);
    if (pan.item) return say('Wait for Flip or Take.');
    if (!hand || hand.ready || !(hand.id === 1 || hand.cut)) return say('Fry eggs or chopped mushrooms.');
    pan.item = hand;
    hand = null;
    begin(pan,'first',2000 + walk(56,25));
    say('Frying. Watch for Flip.');
  }
  function park() {
    if (!hand && !bench) return say('Leave an ingredient here for later.');
    [hand,bench] = [bench,hand];
    walk(56,75);
    say(hand ? guide() : 'Food parked. Hands free.');
  }
  function wash() {
    if (washing) return say('Still washing. Keep cooking.');
    if (!dirty) return say('No dirty plates yet.');
    washing = dirty;
    dirty = 0;
    washDuration = (streak>=3 ? 1700 : 2700) + walk(44,75);
    washDue = clock + washDuration;
    say('Washing ' + washing + (washing===1 ? ' plate.' : ' plates.'));
  }
  function processFood() {
    if (streak && chainUntil<=clock) breakChain();
    if (block.state === 'cutting' && clock >= block.due) {
      block.state = 'take';
      block.item.cut = true;
      block.item.ready = block.item.id !== 2;
      say(name(block.item) + '. Tap Take.');
    }
    if (washing && clock >= washDue) {
      clean += washing;
      washing = 0;
      say('Clean plates ready.');
    }
    while (pan.item && pan.state !== 'burnt' && clock >= pan.due) {
      if (pan.state === 'first' || pan.state === 'second') {
        const flip = pan.state === 'first';
        pan.state = flip ? 'flip' : 'take';
        pan.duration = flip ? waves[wave].flip : 5000;
        pan.due += pan.duration;
        pan.item.ready = !flip;
        if (pan.due > clock) {
          say(flip ? 'Tap Flip. Gold earns +900 on service.' : 'Take the food off the heat!');
          run.sound('good');
        }
      } else {
        pan.state = 'burnt';
        burnt++;
        breakChain();
        run.sound('bad');
        say('Burnt! Tap the pan to clear it.');
      }
    }
  }
  function drawStation(i, item, mode, label, fraction = 0) {
    const btn = stations[i];
    const art = mode === 'burnt' ? 'burnt' : artKey(item);
    if (art !== btn.dataset.art) {
      btn.dataset.art = art;
      btn.innerHTML = galleyStation(i,item,mode==='burnt') + '<span></span><i></i>';
    }
    if (btn.dataset.mode !== mode) btn.dataset.mode = mode;
    word(btn.querySelector('span'), label);
    const description = ['Board','Pan','Sink','Bench'][i] + ', ' +
      (item && mode!=='burnt' ? name(item) + ', ' : '') + label;
    if (btn.getAttribute('aria-label') !== description) btn.setAttribute('aria-label', description);
    btn.querySelector('i').style.width = Math.round(100*Math.min(1,Math.max(0,fraction))) + '%';
  }
  function paint() {
    const stopped = phase === 'finished' || phase === 'paused';
    for (const btn of board.querySelectorAll('button')) if (btn.disabled !== stopped) btn.disabled = stopped;
    word(header.querySelector('.eyebrow'), waves[wave].name + ' · ' + (wave+1) + '/3');
    const level = stars();
    word(progress, level === 3 ? '★★★ · ' + served + ' served' : served + '/' + targets[level] + ' served ' + '★'.repeat(level+1));
    word(byId('turn'), seconds(shift-clock) + 's left');
    word(byId('points'), run.format(score) + ' pts');
    sheet.classList.toggle('last-ten',clock >= shift-10000 && phase==='running');
    word(byId('plates'),clean + (clean===1 ? ' plate' : ' plates'));
    word(byId('holding'),hand ? name(hand) : 'Hands free');
    if (phase!=='finished') showHeat();
    const itemArt = runner.querySelector('b');
    if (itemArt.dataset.food !== artKey(hand)) {
      itemArt.dataset.food = artKey(hand);
      itemArt.innerHTML = hand ? svgArt(galleyFoodArt(hand)) : '';
    }
    for (const btn of board.querySelectorAll('.supply')) {
      const held = hand?.id === Number(btn.dataset.food);
      btn.setAttribute('aria-pressed',String(held));
      word(btn.querySelector('span'),held ? 'Put back' : foodNames[btn.dataset.food]);
    }
    drawStation(0,block.item,block.state,block.state === 'empty' ? 'Board' :
      block.state === 'cutting' ? 'Cut · '+seconds(block.due-clock)+'s' : 'Take', block.state === 'cutting' ? (block.due-clock)/block.duration : 0);
    const panTime = seconds(pan.due-clock) + 's';
    const panLabel = {empty:'Pan', burnt:'Clear burnt', first:'Fry · '+panTime, second:'Fry · '+panTime, flip:'Flip · '+panTime, take:'Take · '+panTime};
    const gold = perfectWindow();
    stations[1].classList.toggle('gold',gold);
    drawStation(1,pan.item,pan.state,gold ? 'Flip ★' : panLabel[pan.state],pan.item && pan.state!=='burnt' ? (pan.due-clock)/pan.duration : 0);
    drawStation(2,null,washing ? 'washing' : dirty ? 'dirty' : 'empty',
      washing ? 'Wash · '+seconds(washDue-clock)+'s' : dirty ? 'Wash '+dirty : 'Sink',washing ? (washDue-clock)/washDuration : 0);
    drawStation(3,bench,bench ? 'stored' : 'empty',bench ? (hand ? 'Swap' : 'Pick up') : (hand ? 'Put down' : 'Bench'));
    for (const t of tickets) {
      const full = t.plated.size===t.needs.length;
      const left = seconds(t.deadline-clock);
      const status = (full ? 'Serve' : 'Plate '+t.plated.size+'/'+t.needs.length) + ' · ' + left + 's';
      word(t.label,status);
      t.bar.style.width = Math.max(0,Math.ceil(100*(t.deadline-clock)/t.duration)) + '%';
      t.el.classList.toggle('urgent',left<=6);
      t.el.classList.toggle('can-serve',full);
      const description = t.title + (t.special ? ', special plus 1800, ' : ', ') + t.needs.map(id=>foodNames[id] + ' ' + (t.plated.has(id)?'plated':steps[id])).join(', ') + ', ' + status;
      if (t.el.getAttribute('aria-label') !== description) t.el.setAttribute('aria-label',description);
    }
  }
  let lastPaint = -Infinity;
  function advance(force = true) {
    clock = Math.min(shift,performance.now()-origin);
    move();
    if (!force && clock<shift && clock-lastPaint<70) return;
    lastPaint = clock;
    const nextWave = Math.min(2,Math.floor(clock/30000));
    if (wave!==nextWave) {
      wave = nextWave;
      run.sound('combo');
      say(waves[wave].name + '! Watch the pan.');
    }
    processFood();
    tickets.forEach((t,i)=>{
      if (clock >= t.deadline && clock<shift) {
        if (t.plated.size) dirty++;
        missed++;
        breakChain();
        run.sound('bad');
        newTicket(i);
        say('Ticket missed. New order in!');
      }
    });
    if (clock>=shift) {
      phase = 'finished';
      cancelAnimationFrame(frame);
      pause.disabled = true;
      pause.textContent = 'Closed';
      const rating = stars() ? '★'.repeat(stars()) : 'No stars';
      say('Time! ' + rating + ' · ' + served + ' served');
      lead.className = 'close-report';
      word(lead,'Best combo ' + longest + ' · ' + missed + ' missed · ' + burnt + ' burnt');
      run.sound('win');
      paint();
      end({
        score,
        summary:served + ' served · Best combo ' + longest + ' · ' + missed + ' missed · ' + burnt + ' burnt',
        breakdown:Object.entries(totals),
        tip:burnt ? 'Flip on gold, then take food off the heat as soon as it is ready.' :
          missed ? 'Work on the shortest ticket first. Park spare food on the bench.' :
          longest<3 ? 'Prep both orders together. Serve within 11 seconds to build a combo.' :
          'Serve starred orders fast for an extra 1,800 points plus a bigger tip.'
      });
      return;
    }
    paint();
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
    helper.replaceChildren();
    paint();
    tick();
  }
  function hold() {
    if (phase!=='running') return;
    advance();
    if (phase!=='running') return;
    phase = 'paused';
    cancelAnimationFrame(frame);
    pause.textContent = 'Resume';
    sheet.classList.add('paused');
    say('All timers paused.');
    helper.innerHTML = legend;
    paint();
  }
  function hide() { if (document.hidden) hold(); }
  pause.onclick = () => {
    if (phase==='running') hold();
    else if (phase==='paused') {
      say(guide());
      start();
    }
  };
  [chop,fry,wash,park].forEach(fn=>stations.push(control(galley,'station','',fn)));
  pantry.forEach(id=>{
    const btn = control(board.querySelector('.pantry'),'supply',food(id)+'<span></span>',()=>pick(id));
    btn.dataset.food = id;
    btn.setAttribute('aria-label',foodNames[id] + ', pick up or put back');
  });
  newTicket(0,true);
  newTicket(1,true);
  paint();
  say('Pick a pantry item to start the 90s shift.');
  helper.innerHTML = '<p class="note together">' + (run.mode==='pair' ?
    'Share one chef. One preps and plates, one flips and washes.' :
    'Prep each item, then tap its ticket to plate. Tap again to serve.') + '</p>';
  document.addEventListener('visibilitychange',hide);
  return () => {
    phase = 'closed';
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange',hide);
  };
}
