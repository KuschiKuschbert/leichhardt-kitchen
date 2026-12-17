// The signed-in cook competes for the kitchen. Food nicknames are for rematch codes only.
import { food, svgArt, goldenEgg, fillings, galleyChef } from './art.js?v=1';
import { passPanic } from './pass-panic.js?v=1';
import { burgerDrop } from './burger.js?v=1';
import { fridgeRaid, raidCount } from './raid.js?v=1';
import { gameDate, course, pointsText, ladderMarkup, followBoard, submitResult } from './ladder.js?v=1';

const games = {
  E: { title: 'Pass Panic', kind: 'Kitchen rush', pose: 'flip', rule: 'Prep the food, then tap a ticket to plate.' },
  B: { title: 'Burger Drop', kind: 'Timing', pose: 'burger', rule: 'Hit the stripe as the layers speed up.' },
  C: { title: 'Fridge Raid', kind: 'Strategy', pose: 'ready-to-cook', rule: 'Tap matching foods that share an edge.' }
};
const crew = [['Sunny',1],['Pickle',3],['Buttons',2],['Cheddar',4],['Roma',0],['Crumbs',8],['Zest',7],['Sprout',10]];
function dayText(date) {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return date%100 + ' ' + months[Math.floor(date/100)%100-1];
}
function gameRef(id, mode = 'solo', level = 0, date = gameDate()) {
  return {id, mode, level, date};
}
function category(ref) {
  return ref.id === 'E' ? (ref.mode === 'pair' ? 'Pairs' : 'Solo') :
    ref.id === 'C' ? 'Order ' + (ref.level+1) : 'Ten layers';
}
function playerName(player, ref) {
  return (ref.mode==='pair' ? 'Team ' : '') + crew[player][0];
}
function award(score) {
  if (score===100000) return 'Golden egg';
  if (score>=75000) return 'Gold';
  if (score>=50000) return 'Silver';
  if (score>=25000) return 'Bronze';
  return 'In training';
}
function nextAward(score) {
  const next = [25000,50000,75000,100000].find(n=>n>score);
  return next ? pointsText(next-score) + ' to ' + award(next) : 'All four medals earned';
}
function kitchenPoster(id) {
  let art;
  if (id === 'E') {
    art = '<div class="mini-chef">'+galleyChef()+'</div>' + food(0) + food(1);
  } else if (id === 'B') {
    const stack = ['base','patty','cheese','lettuce','tomato','bun'].map((type,i)=>
      '<g transform="translate(' + [0,-2,2,-2,3,0][i] + ' ' + [98,81,69,55,41,0][i]+')">'+fillings[type]+'</g>').join('');
    art = '<div class="mini-burger">'+svgArt(stack,'-6 -3 152 136')+'</div>';
  } else {
    art = '<div class="mini-fridge">'+[0,0,6,7,10,6,7,2,2].map(i=>'<span>'+food(i)+'</span>').join('')+'</div>';
  }
  return '<div class="poster-art art-'+id+'" aria-hidden="true"><i>✦</i>'+art+'<i>✦</i></div>';
}
function person(alias) {
  return '<button id="player" aria-label="Challenge nickname. Now '+crew[alias][0]+'">'+food(crew[alias][1])+crew[alias][0]+' <span>⌄</span></button>';
}
function targetText(score) {
  return (score===100000?'Match ':'Beat ')+pointsText(score);
}
// A short replay code carries only the date, course, preset alias and target.
// The last character catches a mistyped code. Friendly targets are unverified
// and never added to the recipient's score.
const matchAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const dayZero = Date.UTC(2025,0,1);
function matchCheck(code) {
  let sum = 7;
  // Five-bit checksum. Detect substitutions and adjacent swaps in a nine-character code.
  for (const c of code) {
    sum ^= matchAlphabet.indexOf(c);
    sum = (sum<<1) ^ (sum&16 ? 0x25 : 0);
  }
  return matchAlphabet[sum];
}
function encodeMatch(ref,player,score) {
  const utc = Date.UTC(Math.floor(ref.date/10000),Math.floor(ref.date/100)%100-1,ref.date%100);
  const days = (utc-dayZero)/86400000;
  const course = ref.id==='C' ? ref.level+3 : ref.id==='B' ? 2 : ref.mode==='pair' ? 1 : 0;
  let n = ((days*32+course)*8+player)*100001+score;
  let code = '';
  for (let i=0;i<8;i++) {
    code = matchAlphabet[n%32]+code;
    n = Math.floor(n/32);
  }
  return (code+matchCheck(code)).match(/.{3}/g).join('-');
}
function decodeMatch(input) {
  const token = input.toUpperCase().replace(/[\s-]/g,'');
  if (token.length!==9 || [...token].some(c=>!matchAlphabet.includes(c)) || matchCheck(token.slice(0,8))!==token[8]) return null;
  let n = 0;
  for (const c of token.slice(0,8)) n = n*32+matchAlphabet.indexOf(c);
  const score = n%100001;
  n = Math.floor(n/100001);
  const player = n%8, course = Math.floor(n/8)%32;
  const date = Number(new Date(dayZero+Math.floor(n/256)*86400000).toISOString().slice(0,10).replaceAll('-',''));
  if (course>=raidCount+3 || date>gameDate()) return null;
  const ref = gameRef(course<2?'E':course===2?'B':'C', course===1?'pair':'solo',Math.max(0,course-3),date);
  return {ref,player,score};
}
function gameBar(label, exit = 'Exit game') {
  return '<header class="top"><button id="back">← ' + exit + '</button><span class="stamp">' + label + '</span></header>';
}
function generator(seed) {
  let state = seed;
  return n => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor(state / 4294967296 * n);
  };
}

export function mount(shadow, session, close, account, share) {
  const root = document.createElement('main');
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('./games.css?v=2', import.meta.url).href;
  const byId = id => shadow.getElementById(id);
  const mascot = pose => '<img alt="" src="art/mascot/' + pose + '-still.png">';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bests = new Map();
  const savedAlias = account();
  let alias = crew[savedAlias] ? savedAlias : 0, ownAlias = alias, orderIndex = 0, soundOn = false, audioBus, guest = false;
  let cleanUp = () => {}, disposed = false;
  // Count a press once, including the second finger in Pairs and keyboard activation.
  function press(e) {
    if (guest || disposed || e.button !== 0 || (e.type === 'click' && e.detail !== 0)) return;
    if (e.target.closest('button:enabled, summary, select:enabled')) account('games');
  }
  root.addEventListener('pointerdown', press, true);
  root.addEventListener('click', press, true);
  function chooseAlias(choice) {
    alias = choice;
    if (!guest) { ownAlias = choice; account('alias', choice); }
  }
  function key(ref) { return ref.date + '/' + course(ref) + (guest ? '/guest/' + alias : ''); }
  function high(ref) { return bests.get(key(ref)) ?? null; }
  function remember(ref) {
    const id = key(ref);
    return score => {
      if (Number.isInteger(score) && score >= 0 && score <= 100000 && score > (bests.get(id) ?? -1)) bests.set(id,score);
    };
  }
  function record(ref, score) {
    if (!guest && !disposed) {
      account('rounds');
      share();
    }
    const previous = high(ref);
    const eligible = ref.date === gameDate();
    const improved = eligible && (previous === null || previous < score);
    const update = remember(ref);
    if (improved) update(score);
    return {previous, eligible, improved, receipt:submitResult(session,ref,score,guest,update)};
  }
  function show(html) {
    if (disposed || !session.valid()) return;
    cleanUp();
    cleanUp = () => {};
    root.innerHTML = html;
    shadow.host.scrollTop = 0;
    const heading = root.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
  }
  function backToMenu() {
    guest = false;
    alias = ownAlias;
    arcadeMenu();
  }
  function exitGame() { backToMenu(); }
  function celebrate(el, value) {
    if (reduced.matches) return;
    const rect = el.getBoundingClientRect();
    const badge = document.createElement('span');
    badge.className = 'burst';
    badge.setAttribute('aria-hidden','true');
    badge.textContent = '+' + value;
    badge.style.left = rect.left + rect.width/2 + 'px';
    badge.style.top = rect.top + rect.height/2 + shadow.host.scrollTop + 'px';
    root.append(badge);
    if (value >= 16) {
      for (let i=0; i<8; i++) {
        const spark = document.createElement('i');
        const angle = Math.PI*i/4;
        spark.style.setProperty('--dx', Math.round(30*Math.cos(angle)) + 'px');
        spark.style.setProperty('--dy', Math.round(28*Math.sin(angle)) + 'px');
        badge.append(spark);
      }
    }
    badge.addEventListener('animationend', e => { if (e.target === badge) badge.remove(); });
  }
  // Short, optional kitchen chimes. Unlock only after the player enables sound.
  function arcadeSound(kind) {
    if (!soundOn || !audioBus || document.hidden) return;
    const tones = {tap:[430],good:[550,740],perfect:[660,880,1320],bad:[247,165],win:[523,659,784,1047],combo:[740,988,1175]};
    (tones[kind] || tones.tap).forEach((hz,i)=>{
      const at = audioBus.currentTime + i*.065;
      const tone = audioBus.createOscillator(), gain = audioBus.createGain();
      tone.frequency.value = hz;
      tone.type = kind==='bad' ? 'triangle' : 'sine';
      gain.gain.setValueAtTime(0,at);
      gain.gain.linearRampToValueAtTime(.055,at+.006);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.15);
      tone.connect(gain).connect(audioBus.destination);
      tone.start(at);
      tone.stop(at+.16);
    });
  }
  function wireSound() {
    const btn = byId('sound');
    if (!btn) return;
    function paintSound() {
      btn.setAttribute('aria-pressed',String(soundOn));
      btn.setAttribute('aria-label',soundOn ? 'Mute game sounds' : 'Turn on game sounds');
      btn.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-5v16l-5-5H3z"/>' +
        (soundOn ? '<path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>' : '<path d="M16 9l6 6m-6 0 6-6"/>') + '</svg>';
    }
    paintSound();
    btn.onclick = async () => {
      try {
        if (!audioBus) audioBus = new (window.AudioContext || window.webkitAudioContext)();
        if (!soundOn) await audioBus.resume();
        soundOn = !soundOn;
        paintSound();
        if (soundOn) arcadeSound('good');
      } catch {
        soundOn = false;
        btn.textContent = 'Muted';
        btn.disabled = true;
      }
    };
  }
  function startRun(ref, rival = null) {
    playArcade(ref.id,ref,rival);
  }
  function playArcade(id, ref = gameRef(id), rival = null) {
    const g = games[id], player = alias;
    if (id==='C') orderIndex = ref.level;
    const personal = high(ref);
    const seed = (Math.imul(ref.date, 2654435761) ^ Math.imul(ref.level+1, 1597334677) ^ id.charCodeAt(0)) >>> 0;
    const run = {...ref,seed,rng:generator(seed),best:personal ?? 0,sound:arcadeSound,format:pointsText, byId, reduced, celebrate};
    const group = id==='E' ? category(ref) : playerName(player,ref);
    const label = guest ? 'Guest round' : rival ? targetText(rival.score) : dayText(ref.date) + ' · ' + group;
    show('<header class="top game-top"><button id="back">← Exit game</button><span class="stamp">'+label+'</span><button id="sound"></button></header>' +
      '<section class="sheet paper"><div class="head"><div><span class="eyebrow">' + g.kind + '</span><h1>' + g.title + '</h1></div>' + mascot(g.pose) + '</div>' +
      '<p>' + g.rule + '</p><div class="score"><span id="turn"></span><strong id="points">0 pts</strong>' +
      '<span class="count">' + (personal === null ? 'Good luck' : 'Best '+pointsText(personal)) + '</span></div>' +
      '<div id="board"></div><p role="status" id="reply"></p><div id="action"></div></section>');
    byId('back').onclick = exitGame;
    wireSound();
    const board = byId('board');
    const engine = {E:passPanic, B:burgerDrop, C:fridgeRaid}[id];
    function end(result) {
      if (!board.isConnected || byId('go')) return;
      const btn = document.createElement('button');
      btn.className = 'primary';
      btn.id = 'go';
      btn.textContent = 'See results';
      // Only Fridge Raid allows Undo on the final move. Its result is provisional until confirmed.
      const final = id==='C' ? null : record(ref,result.score);
      // The last burger lands on pointerdown. Its release can click a new button under the finger.
      let pressedHere = false;
      btn.onpointerdown = () => { pressedHere = true; };
      btn.onclick = event => {
        if (!btn.isConnected || (id === 'B' && event.detail && !pressedHere)) return;
        const saved = final || record(ref,result.score);
        showReceipt(ref,player,result,saved,rival);
      };
      byId('action').append(btn);
      btn.focus({preventScroll:true});
      btn.scrollIntoView({block:'nearest'});
    }
    cleanUp = engine(board, end, run) || (()=>{});
  }

  function menuTag(ref, fallback) {
    const score = high(ref);
    return score===null ? fallback : 'Best '+pointsText(score);
  }
  function arcadeMenu() {
    if (!session.valid()) return;
    const full = session.name(session.id);
    const first = full.trim().split(/\s+/)[0] || 'Chef';
    const ref = gameRef('C','solo',orderIndex);
    const art = (id,tag,pitch,buttons) => '<article class="arcade-card paper">'+ kitchenPoster(id)+
      '<div><span class="eyebrow">'+tag+'</span><h2>'+games[id].title+'</h2><p>'+pitch+'</p><div class="plays">'+buttons+'</div></div></article>';
    const playButton = (id,label) => '<button class="primary" data-game="'+id+'" aria-label="Play '+games[id].title+(id==='B'?'':' '+label)+'">'+label+' <span>▶</span></button>';
    show('<header class="top arcade-top"><button id="back">← Home</button>'+person(alias)+'<button id="sound"></button></header>' +
      '<section class="arcade"><div class="mast"><h1 class="'+(first.length > 7 ? 'long-name' : '')+'">'+session.esc(first)+'’s secret menu</h1><span>'+dayText(ref.date)+' · Daily games</span></div>' +
      '<div class="arcade-list">'+
      art('E', 'Kitchen rush · 90s','Solo or two on one phone.',playButton('E','Solo')+'<button class="second" id="pairs">Pairs</button>') +
      art('B','Timing · '+menuTag(gameRef('B'),'10 layers'),'Hit all four hot layers.',playButton('B','Play')) +
      art('C','Strategy · '+menuTag(ref,'18 orders'),'Fill the order in seven moves.',playButton('C','Order '+(orderIndex+1))+'<button class="second" id="levels">Pick order</button>')+
      '</div><div class="menu-tools"><button id="scores">'+trophyIcon()+' Kitchen ladder</button><button id="match">Enter challenge</button></div>'+
      '<button class="try score-guide" id="medals">How to earn medals · 100,000 max</button>'+
      '<p class="fine share-note">Your best scores appear as <strong>'+session.esc(full)+'</strong> on the kitchen ladder. New rounds at midnight.</p></section>');
    wireSound();
    byId('back').onclick = close;
    root.querySelectorAll('[data-game]').forEach(btn=>btn.onclick=()=>{
      const id = btn.dataset.game;
      startRun(gameRef(id,'solo',id==='C' ? orderIndex : 0));
    });
    byId('pairs').onclick = () => startRun(gameRef('E','pair'));
    byId('levels').onclick = pickOrder;
    byId('medals').onclick = medalGuide;
    byId('scores').onclick = () => ladderPage(gameRef('E'));
    byId('match').onclick = () => challengePage();
    byId('player').onclick = () => pickPlayer(backToMenu);
    share();
    // Keep the date and daily bests current while the menu stays open.
    const clock = window.LK_TIME;
    function nextDay() {
      if (session.valid() && !disposed && ref.date !== gameDate()) arcadeMenu();
    }
    const timer = setTimeout(nextDay, Math.max(100, clock.at(clock.day(),1440)-clock.now()+20));
    window.addEventListener('lk-clock', nextDay);
    document.addEventListener('visibilitychange', nextDay);
    cleanUp = () => {
      clearTimeout(timer);
      window.removeEventListener('lk-clock', nextDay);
      document.removeEventListener('visibilitychange', nextDay);
    };
  }
  function trophyIcon() {
    return svgArt('<path d="M15 11H5V18Q5 30 21 30M45 11H55V18Q55 30 39 30M30 31V49M15 53H45" stroke="currentColor" stroke-width="5"/><path fill="#ffd466" d="M14 6H46V15Q45 35 30 37Q15 35 14 15Z"/><path fill="#fff5be" d="M30 11L33 17L40 18L35 23L36 29L30 26L24 29L25 23L20 18L27 17Z" stroke-width="2"/>');
  }

  function panel(title, body, back = backToMenu, backText = 'Menu') {
    show(gameBar('The secret menu',backText) + '<section class="sheet paper page"><h1>'+title+'</h1>'+body+'</section>');
    byId('back').onclick = back;
  }
  function pickPlayer(done, ref = null, excluded = -1, selected = alias) {
    panel(ref?.mode==='pair'?'Team nickname':'Challenge nickname',
      '<p>Pick a nickname for challenges. The kitchen ladder uses your sign-in.</p><div class="names">'+
      crew.map(([name,icon],i)=>i===excluded ? '' : '<button class="second" data-player="'+i+'" aria-pressed="'+(selected===i)+'">'+
        food(icon)+'<span>'+(ref?.mode==='pair'?'Team ':'')+name+'</span></button>').join('')+'</div>' +
      '<p class="fine">Guest turns stay off the ladder.</p>', () => done(), 'Back');
    root.querySelectorAll('[data-player]').forEach(btn=>btn.onclick=()=>{
      const choice = Number(btn.dataset.player);
      if (excluded===-1) chooseAlias(choice);
      arcadeSound('tap');
      done(choice);
    });
  }
  function medalGuide() {
    const daily = gameRef('C','solo',orderIndex);
    const marks = [gameRef('E'),gameRef('E','pair'),gameRef('B'),daily].map(ref=>{
      const value = high(ref);
      return '<div><span>'+games[ref.id].title+(ref.id==='B' ? '' : ' · '+category(ref))+'</span><b>'+
        (value===null ? 'Play' : award(value)+' · '+pointsText(value))+'</b></div>';
    }).join('');
    panel('Chase the golden egg',
      '<p>Each round is worth up to 100,000. Your best score counts once per challenge.</p>'+
      '<div class="thresholds">'+[25000,50000,75000,100000].map(n=>
        '<div><b>'+pointsText(n)+'</b>'+award(n)+'</div>').join('')+'</div>'+
      '<h2>'+crew[alias][0]+' this session</h2><div class="itemised">'+marks+'</div>'+
      '<div class="score-rules"><p><b>Pass Panic</b> Serve a special for 1,800 extra. Flip on gold for 900 on delivery. Serve three dishes in a chain to speed up the board and sink.</p>'+
      '<p><b>Burger Drop</b> Get up to 7,200 per drop for accuracy. Each hit after the first in a streak adds 2,000. Hit a hot layer on its first pass for 2,500.</p>'+
      '<p><b>Fridge Raid</b> Fill the order for gold. Clear big groups and chain groups of three or more. Every order has a perfect solution.</p></div>'+
      '<button class="primary" id="ladder">Kitchen ladder</button>');
    byId('ladder').onclick = () => ladderPage(gameRef('E'));
  }
  function pickOrder() {
    const tiers = ['Starter','Main','Feast'];
    panel('Choose an order','<p>Seven moves. More foods to collect as you go. Pick any order to start.</p>'+
      tiers.map((tier,t)=>'<div class="order-tier"><h2>'+tier+' <small>· '+(2+t)+' foods</small></h2><div>'+
      Array.from({length:6},(_,i)=>{
        const level = i+t*6, score = high(gameRef('C','solo',level));
        return '<button class="second" data-order="'+level+'"><b>'+(level+1)+'</b><span>' +
          (score===null ? 'Play' : pointsText(score))+'</span></button>';
      }).join('')+'</div></div>').join(''));
    root.querySelectorAll('[data-order]').forEach(btn=>btn.onclick=()=>{
      orderIndex = Number(btn.dataset.order);
      startRun(gameRef('C','solo',orderIndex));
    });
  }
  function ladderPage(ref) {
    const refs = [gameRef('E'),gameRef('E','pair'),gameRef('B'),gameRef('C','solo',orderIndex)];
    const tab = ref.id==='C'?3:ref.id==='B'?2:ref.mode==='pair'?1:0;
    panel('Kitchen ladder',
      '<div class="rank-tabs">'+['Rush solo','Rush pairs','Burger','Fridge'].map((name,i)=>
        '<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+name+'</button>').join('')+'</div>'+
      '<h2>'+games[ref.id].title+' · '+category(ref)+'</h2>'+
      (tab===3 ? '<label class="level-select">Compare order <select id="number">'+
        Array.from({length:raidCount},(_,i)=>'<option '+(i===ref.level?'selected':'')+'>'+(i+1)+'</option>').join('')+
        '</select></label>' : '') + ladderMarkup() +
      '<button class="primary" id="start">Play '+games[ref.id].title+(tab===1?' in pairs':'')+'</button>'+
      '<p class="fine">'+(tab===1?'Pairs play under the signed-in cook’s name.':'Only your best score counts. New rounds at midnight.')+'</p>');
    cleanUp = followBoard(root,session,ref,remember(ref),()=>ladderPage({...ref,date:gameDate()}));
    root.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>ladderPage(refs[Number(btn.dataset.tab)]));
    if (tab===3) byId('number').onchange = e=>{
      orderIndex = Number(e.target.value)-1;
      ladderPage(gameRef('C','solo',orderIndex));
    };
    byId('start').onclick = () => startRun(gameRef(ref.id, ref.mode, ref.level));
  }
  function showReceipt(ref,player,result,saved,rival) {
    const {score,summary,breakdown,tip} = result;
    const {previous, eligible, improved} = saved;
    const target = rival?.score ?? previous;
    const title = rival ? (score>target?'You beat the challenge!':score===target?'It’s a tie!':'Challenge complete') :
      score===100000?'Perfect round!' : improved && previous!==null?'New session best!':'Round complete';
    const vs = rival ? playerName(rival.player,ref)+' · '+pointsText(target) : 'Session best · '+pointsText(target);
    const delta = target===null ? '' : '<div class="compare">'+vs+' <b>'+(score===target?'Tie':(score>target?'+':'−')+pointsText(Math.abs(score-target)))+'</b></div>';
    const tags = games[ref.id].title+' · '+category(ref);
    show(gameBar(dayText(ref.date)+' · '+playerName(player,ref)) +
      '<section class="sheet paper receipt"><span class="eyebrow">'+tags+'</span><h1>'+title+'</h1>'+
      '<div class="prize">'+(score===100000?goldenEgg:trophyIcon())+'<div><div class="total">'+pointsText(score)+'</div><b>'+award(score)+'</b></div></div>'+
      '<div class="medal-track"><i style="width:'+score/1000+'%"></i></div><p class="threshold">'+nextAward(score)+'</p>'+
      '<p class="recap">'+summary+'</p>'+delta+
      '<div class="itemised">'+breakdown.map(([label,value])=>'<div><span>'+label+'</span><b>'+pointsText(value)+'</b></div>').join('')+'</div>'+
      (score<100000 ? '<p class="advice">'+tip+'</p>' : '')+
      '<p role="status" id="post-state"></p><button id="retry-post" class="second" hidden>Try again</button>'+
      '<div class="retry"><button class="primary" id="again">Play again</button>'+
      (ref.id==='C' ? '<button class="second" id="next-order">'+(ref.level+1===raidCount?'Order 1':'Next order')+' →</button>':'')+'</div>'+
      '<div class="retry"><button class="second" id="duel">Challenge a mate</button><button class="second" id="versus">Guest turn</button></div>'+
      (eligible && !guest ? '<details id="team-fold"><summary>Kitchen ladder · '+category(ref)+'</summary>'+ladderMarkup()+'</details>' : '')+
      '<button id="choose" class="try">Choose another game</button></section>');
    const detach = saved.receipt(root);
    const unfollow = byId('team-fold') ? followBoard(root, session, ref, remember(ref)) : null;
    cleanUp = () => { detach(); if (unfollow) unfollow(); };
    byId('back').onclick = exitGame;
    byId('choose').onclick = backToMenu;
    byId('again').onclick = () => playArcade(ref.id,ref,rival);
    if (byId('next-order')) byId('next-order').onclick = () => {
      orderIndex = (ref.level+1)%raidCount;
      playArcade('C',gameRef('C','solo',orderIndex));
    };
    const returnHere = () => showReceipt(ref,player,result,saved,rival);
    byId('duel').onclick = () => sendChallenge(ref,player,score,returnHere);
    byId('versus').onclick = () => passPhone(ref,player,score,returnHere);
    if (!reduced.matches) root.querySelector('.prize svg').animate([
      {transform:'scale(.45) rotate(-18deg)'},{transform:'scale(1.12) rotate(6deg)'},{transform:'none'}
    ],{duration:420,easing:'ease-out'});
  }
  function passPhone(ref,player,score,back) {
    panel('Guest turn','<p>Stay with your phone. You’re still signed in to the Kitchen Book.</p>'+
      '<p>Can your mate '+(score===100000?'match ':'beat ')+playerName(player,ref)+' on the same round?</p><div class="goal">'+pointsText(score)+' pts</div><div class="names">'+
      crew.map(([name,icon],i)=>i===player ? '' : '<button class="second" data-rival="'+i+'">'+food(icon)+'<span>'+playerName(i,ref)+'</span></button>').join('')+
      '</div><p class="fine">Guest rounds stay off the kitchen ladder.</p>',back,'Results');
    root.querySelectorAll('[data-rival]').forEach(btn=>btn.onclick=()=>{
      guest = true;
      chooseAlias(Number(btn.dataset.rival));
      playArcade(ref.id,ref,{score,player});
    });
  }
  function sendChallenge(ref,player,score,back) {
    const code = encodeMatch(ref,player,score);
    panel('Challenge a mate',
      '<p>'+games[ref.id].title+' · '+category(ref)+' · '+dayText(ref.date)+'</p>'+
      '<div class="goal">'+targetText(score)+' pts</div><p>Open the secret menu on another phone. Tap <b>Enter challenge</b> and type this code.</p>'+
      '<div class="match-code">'+code+'</div><button id="copy" class="primary">Copy challenge</button>'+
      '<p role="status" id="copy-status"></p><p class="fine">Same round and scoring. Only your game name and target travel with the code.</p>',back,'Results');

    const text = playerName(player,ref)+' scored '+pointsText(score)+' in '+games[ref.id].title+' ('+category(ref)+'). Can you '+(score===100000?'match':'beat')+' it? '+code;
    const message = byId('copy-status');
    byId('copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        message.textContent = 'Copied. Paste it into your team chat.';
      } catch { message.textContent = 'Copy is unavailable. Hold the code above to copy it.'; }
    };
  }
  function challengePage(error = '') {
    panel('Enter challenge',
      '<p>Paste your mate’s message or type the code to try the same round.</p><form id="redeem">'+
      '<label for="code">Challenge code</label><input id="code" maxlength="15" placeholder="ABC-DEF-GHJ" required autocomplete="off" autocapitalize="characters" spellcheck="false">'+
      '<p role="status" id="error">'+error+'</p><button class="primary">Check challenge</button></form>');
    byId('code').onpaste = e => {
      const tail = e.clipboardData?.getData('text/plain').trim().match(/(?:^|\s)([A-Z2-9]{3}-[A-Z2-9]{3}-[A-Z2-9]{3})$/i);
      if (!tail) return;
      e.preventDefault();
      e.currentTarget.value = tail[1].toUpperCase();
    };
    byId('redeem').onsubmit = e=>{
      e.preventDefault();
      openMatch(byId('code').value);
    };
  }
  function openMatch(code, choice = alias) {
    const match = decodeMatch(code);
    if (!match) return challengePage('Check the nine characters and try again.');
    const {ref,score,player} = match;
    const selected = choice===player ? (choice+1)%crew.length : choice;
    panel(score===100000 ? 'Can you match it?' : 'Can you beat it?',
      '<p>'+games[ref.id].title+' · '+category(ref)+' · '+dayText(ref.date)+'</p>'+
      '<div class="goal">'+playerName(player,ref)+' · '+pointsText(score)+'</div>'+
      '<p>Friendly target only. '+(ref.date!==gameDate()?'This older round won’t change today’s scores.':'You’ll play the same round.')+'</p>'+
      '<button class="primary" id="accept">Play as '+playerName(selected,ref)+'</button>'+
      '<button class="second" id="switch">Change '+(ref.mode==='pair'?'team':'player')+'</button>');
    byId('accept').onclick = () => {
      chooseAlias(selected);
      startRun(ref,{score,player});
    };
    byId('switch').onclick = () => pickPlayer((next=selected)=>openMatch(code,next),ref,player,selected);
  }

  function dispose() {
    disposed = true;
    cleanUp();
    share();
    bests.clear();
    if (audioBus) audioBus.close().catch(() => {});
    shadow.replaceChildren();
  }
  style.onload = () => {
    if (!disposed && session.valid()) {
      account('visits');
      backToMenu();
    }
  };
  const back = document.createElement('button');
  back.textContent = 'Back to Home';
  back.style.cssText = 'min-height:48px;padding:8px 16px;font:inherit';
  back.onclick = close;
  const note = document.createElement('p');
  note.setAttribute('role','status');
  note.textContent = 'Opening the secret menu…';
  root.append(back,note);
  style.onerror = () => { note.textContent = 'Could not load the games. Check the connection.'; };
  shadow.replaceChildren(style,root);
  return dispose;
}
