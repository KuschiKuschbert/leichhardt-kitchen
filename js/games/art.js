// Tiny cut-paper food drawings.
const foodNames = ['Tomato', 'Egg', 'Mushroom', 'Pea pod', 'Cheese', 'Aubergine', 'Carrot', 'Lemon', 'Doughnut', 'Prawn', 'Broccoli', 'Blueberries'];
const drawings = [
  '<path fill="#F05A3E" d="M30 17C-2 5 1 56 30 55C59 56 62 5 30 17Z"/><path fill="#60AD59" d="M32 15L46 9L42 17L51 21L36 22L30 30L25 22L10 23L18 16L14 10L27 15L27 6L32 5Z"/><path stroke="#FFCC96" d="M13 34Q13 28 17 27"/>',
  '<path fill="#FFFDF4" d="M4 33Q8 24 13 22C16 3 36 2 43 14C64 21 57 43 49 44Q46 55 34 53Q25 58 15 51Q1 48 4 33Z"/><circle cx="31" cy="31" r="13" fill="#FFB321"/><path stroke="#FFF1A2" d="M24 30Q25 25 30 25"/>',
  '<path fill="#FFE6B9" d="M21 31L39 31Q38 39 44 49C41 56 19 56 16 49Q23 37 21 31Z"/><path fill="#C98042" d="M4 31C7 0 52-4 56 30Q56 39 42 37Q26 34 14 37Q4 39 4 31Z"/><path stroke="#FFD295" d="M13 23Q16 16 22 15"/><path stroke="#85502A" d="M34 41L36 48"/>',
  '<path fill="#72B965" d="M6 49Q2 33 24 21L43 12L46 6L49 14L56 12L52 21Q54 44 22 51L6 55Z"/><path d="M9 49Q35 42 49 18" fill="none"/><g fill="#B8E57C"><circle cx="19" cy="39" r="8"/><circle cx="31" cy="31" r="8"/><circle cx="42" cy="22" r="7"/></g>',
  '<path fill="#FFD458" d="M6 28L33 10Q49 14 54 22V45L7 51Z"/><path fill="#F5A22C" d="M6 28L54 22V45L7 51Z"/><g stroke-width="2" fill="#FFE883"><circle cx="23" cy="37" r="4"/><circle cx="41" cy="31" r="3"/><circle cx="45" cy="41" r="2"/></g><path d="M30 19L34 18"/>',
  '<path fill="#9D76C4" d="M41 12C55 14 57 45 25 54Q9 57 5 43Q2 27 22 26Q32 26 33 16Z"/><path fill="#76B55B" d="M32 15L24 9L39 10L45 4L49 7L44 13L55 20L45 20L45 29L37 21L26 23Z"/><path stroke="#E5CDFF" d="M12 39Q13 34 20 33"/>',
  '<path fill="#79B35B" d="M37 22Q28 3 37 4L42 15Q48-1 53 6L47 16Q60 11 57 20L43 26Z"/><path fill="#FF9244" d="M6 54Q6 44 24 18C34 5 57 25 42 35Q15 55 6 54Z"/><path stroke="#AE4B21" d="M17 29L23 34M33 34L36 39M11 41L15 44"/><path stroke="#FFD293" d="M28 22Q31 18 35 20"/>',
  '<path fill="#6DBF5D" d="M38 18Q25 14 25 4Q42 4 45 16Z"/><path fill="#FFE15D" d="M6 46Q2 44 7 38Q7 15 36 13Q44 5 47 14Q61 23 50 41Q39 55 18 51Q9 58 6 46Z"/><path stroke="#FFFBE1" stroke-width="5" d="M15 33Q17 25 29 21"/><path stroke="#DCA21E" d="M39 38L39 39M32 42L33 42M42 32L43 32"/>',
  '<path fill="#D98541" fill-rule="evenodd" d="M4 29A26 23 0 1 0 56 29A26 23 0 1 0 4 29M23 27A7 6 0 1 0 37 27A7 6 0 1 0 23 27"/><path fill="#FFA9C4" fill-rule="evenodd" d="M4 30C1 1 56-7 56 29Q54 40 47 35Q41 47 34 42Q27 53 21 40Q10 43 11 34Q5 37 4 30ZM22 26A8 6 0 1 0 38 26A8 6 0 1 0 22 26"/><path stroke="white" d="M13 26L16 21M31 36L35 37M43 17L39 14"/><path stroke="#595996" d="M22 14L26 15M46 26L49 29"/>',
  '<path fill="#FF825D" d="M19 35L4 30L9 40L5 48L22 43Z"/><path fill="#FFB588" d="M18 36Q39 34 25 23Q8 26 6 15Q20 0 42 12Q63 23 46 44Q28 60 16 44Z"/><path d="M26 22L32 9M33 28L50 23M30 35L40 47"/><circle cx="16" cy="15" r="2" fill="#272322"/>',
  '<path fill="#B6DE7E" d="M23 52L25 39L12 26L43 23L35 39L37 53Q30 57 23 52Z"/><path fill="#48A65A" d="M12 35C0 32 3 13 17 15C19 0 40 2 42 15C57 10 61 34 48 35Q42 41 34 35Q21 43 12 35Z"/><path stroke="#A0DB79" d="M24 15Q26 10 32 12M11 26L13 23M40 22L43 23"/>',
  '<path fill="#7EB457" d="M35 24Q24 8 49 4Q52 20 35 24Z"/><g fill="#7A91E3"><circle cx="20" cy="24" r="14"/><circle cx="42" cy="32" r="13"/><circle cx="22" cy="43" r="12"/></g><path d="M16 17L20 22L25 16M36 30L41 35L45 28M17 38L21 42L25 37"/><path stroke="#DEEFFF" d="M10 24L11 21M35 25L38 23M15 46L16 48"/>'
];
function svgArt(content, box = '0 0 60 60') {
  return '<svg aria-hidden="true" viewBox="' + box + '" fill="none" stroke="#272322" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' + content + '</svg>';
}
function food(i) { return svgArt(drawings[i]); }
const goldenEgg = svgArt('<path fill="#FFC644" d="M30 4C47 4 65 56 30 56S13 4 30 4Z"/><path fill="#FFF7DB" d="M30 15L34 26L46 26L37 33L40 44L30 37L20 44L23 33L14 26L26 26Z"/>');
const fillings = {
  base: '<path fill="#E6A04A" d="M4 6H136Q135 25 119 25H21Q5 25 4 6Z"/>',
  patty: '<rect x="3" y="5" width="134" height="21" rx="10" fill="#8A482E"/><path stroke="#512C1D" d="M18 18L25 11M43 18L50 11M68 18L75 11M93 18L100 11M118 18L125 11"/>',
  cheese: '<path fill="#FFD351" d="M3 6H137V17H106L92 26L75 17H45L31 25L17 17H3Z"/>',
  tomato: '<rect x="5" y="6" width="130" height="17" rx="8" fill="#F26042"/><path stroke="#FFB370" d="M17 11H51"/>',
  lettuce: '<path fill="#92CD57" d="M4 14Q7 1 22 8Q33 0 50 9Q60 0 74 8Q89 0 103 9Q123 1 136 11Q137 29 116 21Q107 30 91 21Q74 30 62 21Q46 30 31 21Q7 31 4 14Z"/>',
  onion: '<rect x="4" y="7" width="132" height="15" rx="7" fill="#D6A2D7"/><path stroke="#FFE0EC" d="M12 13H50M70 13H88M108 13H120"/>',
  bacon: '<path fill="#B95A44" d="M4 9Q29-1 50 8T94 8T136 8V23Q111 14 94 23T50 23T4 23Z"/><path stroke="#FFC6A6" d="M10 15Q29 8 50 16T94 16T131 15"/>',
  bun: '<path fill="#F2AE4E" d="M4 39C4-7 136-7 136 39Q136 45 128 45H11Q4 45 4 39Z"/><path stroke="#FFF1BC" d="M29 25L33 22M54 16L58 15M76 26L80 28M100 19L105 22M116 30L119 31M48 32L52 31M78 13L80 14"/>'
};
function layer(type) { return svgArt(fillings[type], type === 'bun' ? '0 0 140 48' : '0 0 140 30'); }

// Cut-paper kitchen for the Pass Panic.
function galleyFloor() {
  let tiles = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 10; col++) {
      const mint = (row + col) % 2 ? '#93CEC0' : '#B3DFCA';
      tiles += `<g transform="translate(${col*34} ${row*31})">
        <rect x="1" y="1" width="32" height="29" rx="2" fill="${mint}"/>
        <path d="M3 25V4Q3 3 5 3H29" fill="none" stroke="#F6FFE5" opacity=".42" stroke-width="2"/>
      </g>`;
    }
  }
  return `<svg aria-hidden="true" viewBox="0 0 340 244" preserveAspectRatio="none">
    <path fill="#71A99E" d="M0 0H340V244H0Z"/>
    ${tiles}
    <path fill="#FFFACF" opacity=".25" d="M92 0H158L235 119H167ZM166 0H190L267 119H242Z"/>
    <g fill="#164343" opacity=".23">
      <rect x="8" y="12" width="116" height="111" rx="9"/>
      <rect x="8" y="132" width="116" height="111" rx="9"/>
      <rect x="217" y="12" width="116" height="111" rx="9"/>
      <rect x="217" y="132" width="116" height="111" rx="9"/>
    </g>
    <path fill="#327971" opacity=".35" d="M0 0H340V9H0ZM0 238H340V244H0Z"/>
    <g fill="none" stroke="#E9FFF0" stroke-width="2" stroke-linecap="round">
      <path d="M144 90L153 81M153 87L155 85M187 191L195 183M194 189L197 186"/>
    </g>
    <g stroke="#334B45" stroke-width="2" stroke-linejoin="round">
      <path fill="#779F91" d="M138 0H202L198 11H142Z"/>
      <path fill="#FFDF9E" d="M135 -3H205V6H135Z"/>
      <path fill="#B07045" d="M135 237H205V245H135Z"/>
      <path fill="#FFDF9E" d="M135 237L141 231H199L205 237Z"/>
      <path d="M145 234H161M166 234H169" stroke="#D39D6C"/>
    </g>
  </svg>`;
}

// Same portion on a ticket, in hand or on a bench.
const galleySlices = {
  0: `<g fill="#F64D32">
      <circle cx="21" cy="21" r="16"/>
      <circle cx="17" cy="39" r="14"/>
      <circle cx="39" cy="34" r="18"/>
    </g>
    <path stroke="#FFA879" stroke-width="3.5" d="M10 20Q12 10 22 10M9 39Q10 32 16 31"/>
    <circle cx="39" cy="34" r="12" stroke="#FF9968" fill="#D72B26"/>
    <path stroke="#FF9968" stroke-width="4" d="M39 22V34L29 40M39 34L49 40"/>
    <path stroke="#FFE39A" d="M32 31L34 32M46 30L44 32M39 40V42M18 16V19M13 43L15 41"/>`,
  2: mushroomHalves(false),
  4: `<path fill="#FFAC2E" d="M4 35L37 27L56 46L20 55Z"/>
    <path fill="#FFCC39" d="M5 27L39 18L56 36L21 46Z"/>
    <path fill="#FFDF52" d="M4 17L37 6L56 26L21 36Z"/>
    <path stroke="#FFF6AE" d="M12 18L30 12"/>
    <g fill="#F99D23" stroke="#A55920" stroke-width="2">
      <ellipse cx="24" cy="23" rx="4.5" ry="3"/>
      <ellipse cx="38" cy="16" rx="3" ry="2"/>
      <ellipse cx="42" cy="24" rx="3" ry="2.5"/>
    </g>`
};
const friedMushroom = mushroomHalves(true);
function mushroomHalves(fried) {
  return `<g transform="rotate(-27 18 24)">
      <path fill="${fried ? '#87442B' : '#C77F3D'}" d="M11 31C-3 33 1 8 17 8S40 33 25 31L27 43H9Z"/>
      <path fill="${fried ? '#E99240' : '#FFE7BC'}" stroke="none" d="M7 27Q6 14 17 14Q28 14 28 27L21 25L22 39H14L15 25Z"/>
      <path stroke="#85502A" d="M8 27L13 24M27 27L23 24"/>
      ${fried ? '<path stroke="#873C22" d="M13 17L10 23M21 17L18 23"/>' : ''}
    </g>
    <g transform="rotate(24 39 35)">
      <path fill="${fried ? '#87442B' : '#C77F3D'}" d="M32 40C15 47 17 16 38 16S62 47 46 40L48 54H29Z"/>
      <path fill="${fried ? '#FFB651' : '#FFF0CC'}" stroke="none" d="M26 36Q25 22 38 22Q51 22 51 36L43 33L44 50H33L35 33Z"/>
      <path stroke="#85502A" d="M26 36L33 33M51 36L45 33M39 42V46"/>
      ${fried ? '<path stroke="#873C22" d="M33 25L30 31M41 25L38 31M48 27L45 33"/>' : ''}
    </g>`;
}
function galleyFoodArt({id, cut, ready}) {
  if (id === 2 && ready) return friedMushroom;
  return cut ? galleySlices[id] : drawings[id];
}

function galleyStation(index, item, burnt = false) {
  const steel = `
    <rect width="112" height="78" fill="#43454D" stroke="none"/>
    <rect x="1" y="1" width="110" height="71" rx="6" fill="#94A6AA"/>
    <path fill="#D9E6E1" stroke="none" d="M4 12V5H108V10H7V65H4Z"/>`;
  const knife = index === 0 ? `
      <g class="prep-knife" transform="rotate(14 93 43)">
        <path fill="#DEE7E8" d="M95 43H79V25Q80 9 95 6Z"/>
        <path stroke="#FFF" stroke-width="2.5" d="M83 36V24L86 17"/>
        <rect x="86" y="43" width="10" height="25" rx="3" fill="#435058"/>
        <path stroke="#FFD9AA" d="M91 50H92M91 61H92"/>
      </g>` : '';
  const stations = [
    `<rect width="112" height="78" fill="#8A6747" stroke="none"/>
      <rect x="1" y="1" width="110" height="71" rx="6" fill="#E4A561"/>
      <path stroke="#AC703E" stroke-width="1.6" d="M1 23H111M1 51H111"/>
      <path stroke="#FFDF98" stroke-width="2" d="M6 6H24M98 30H108M7 57H16"/>
      <rect x="8" y="10" width="87" height="59" rx="9" fill="#B77941"/>
      <rect x="8" y="6" width="87" height="58" rx="9" fill="#FFDB91"/>
      <path stroke="#CE9252" stroke-width="1.7" d="M25 13H41M13 40H24M69 58H79M63 16H75M46 54L51 58M51 52L58 58M34 28L46 40M42 27L51 36M41 42L57 26"/>
      <ellipse cx="16" cy="16" rx="3" ry="4" fill="#B87C48" stroke-width="1.7"/>`,
    `${steel}
      <rect x="9" y="8" width="91" height="55" rx="10" fill="#37343B"/>
      <circle cx="16" cy="65" r="5" fill="#EBE6D6"/>
      <path d="M16 65L18 62"/>
      <path d="M81 66H85M91 66H95" stroke="#FFC354"/>
      <ellipse cx="50" cy="39" rx="36" ry="31" fill="${item || burnt ? '#FF7832' : '#565565'}"/>
      <path fill="#455059" d="M71 29L97 10Q103 5 107 12Q109 17 104 21L79 40Z"/>
      <path stroke="#F9F3DD" d="M99 16L101 15"/>
      <ellipse cx="49" cy="35" rx="34" ry="30" fill="#64666D"/>
      <ellipse cx="49" cy="35" rx="30" ry="26" fill="#33353A"/>
      <path d="M27 34Q30 22 42 19M52 54L58 52" stroke="#535762"/>`,
    `${steel}
      <rect x="9" y="12" width="94" height="53" rx="10" fill="#32698C"/>
      <path fill="#53BCF0" d="M10 32Q20 27 31 32T53 32T75 32T102 32V54Q102 64 92 64H20Q10 64 10 54Z"/>
      <g transform="rotate(-24 40 38)">
        <ellipse cx="35" cy="33" rx="22" ry="19" fill="#E3E9EB"/>
        <ellipse cx="44" cy="40" rx="23" ry="19" fill="#FFF9E8"/>
        <ellipse cx="44" cy="40" rx="15" ry="12" stroke="#90AAB9" stroke-width="2.5"/>
      </g>
      <path fill="#D4E0E4" d="M87 15Q87 4 76 4Q65 4 65 16V24H73V15Q73 11 76 11Q79 11 79 15Z"/>
      <path d="M63 24H75M93 10V15M90 9H96"/>
      <path d="M69 28V43" stroke="#A0F5FF" stroke-width="5"/>
      <path fill="#63C9EF" stroke="#306181" stroke-width="2" d="M11 50Q19 55 30 51T53 51T76 51T101 50V55Q101 63 92 63H20Q11 63 11 55Z"/>
      <g fill="#F5FFFF" stroke="#32698C" stroke-width="2">
        <path d="M49 54Q45 45 56 46C53 33 71 33 70 43C80 40 84 55 73 55Z"/>
        <circle cx="84" cy="31" r="5"/><circle cx="90" cy="43" r="3"/>
        <circle cx="19" cy="40" r="5"/><circle cx="29" cy="50" r="4"/>
      </g>
      <path stroke="#DAFFFF" stroke-width="2.5" d="M18 57H30M83 57H91M38 56H40"/>`,
    `${steel}
      <rect x="10" y="12" width="92" height="54" rx="7" fill="#677780"/>
      <rect x="10" y="8" width="92" height="54" rx="7" fill="#FFFDF1"/>
      <rect x="18" y="15" width="76" height="40" rx="4" fill="#B8CFD6" stroke="#4D626E" stroke-width="2"/>
      <path fill="#D9E9EB" stroke="none" d="M20 48L50 17H63L28 53H20ZM54 53L88 17H92V26L67 53Z"/>
      <path stroke="#F9FFFF" stroke-width="2.5" d="M24 24V21H32M79 49H87V44"/>
      <path stroke="#51626C" stroke-width="3" d="M14 27V43M98 27V43"/>`
  ];
  let topping = '';
  if (index === 1 && burnt) {
    topping = `
      <path fill="#241A17" stroke="#B16A43" d="M26 43L31 32L43 27L47 32L61 28L72 39L65 50L54 49L43 54L30 50Z"/>
      <path stroke="#FF8351" d="M32 43L35 40M44 48L49 46M55 37L57 35M62 43H65"/>
      <path fill="#ACABB5" d="M42 35C54 23 31 33 34 18C20 12 33 0 45 7C49 0 66 0 65 11C83 13 74 30 62 25Q50 22 50 33Z"/>
      <path d="M34 12L38 11M57 9L60 11" stroke="#E1E4EE"/>`;
  } else if (item) {
    const x = [45,49,0,56][index];
    topping = `
      <ellipse cx="${x}" cy="52" rx="23" ry="7" fill="#462E22" opacity=".26" stroke="none"/>
      <g transform="translate(${x} 35) scale(${index === 0 && item.cut ? 1.04 : .9}) translate(-30 -30)">
        <g class="portion">${galleyFoodArt(item)}</g>
      </g>`;
  }
  return `<svg aria-hidden="true" viewBox="0 0 112 78" fill="none" stroke="#272322" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${stations[index]}${topping}${knife}</svg>`;
}

function galleyChef() {
  return `<svg aria-hidden="true" viewBox="0 0 60 65" fill="none" stroke="#272322" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="30" cy="59" rx="21" ry="5" fill="#193A36" opacity=".33" stroke="none"/>
    <path fill="#3C3741" d="M20 52H28V60Q17 65 14 59Q14 56 20 55ZM40 52H32V60Q43 65 46 59Q46 56 40 55Z"/>
    <path fill="#BE6540" d="M15 39Q4 41 8 49Q11 55 18 48M45 39Q56 41 52 49Q49 55 42 48"/>
    <path fill="#FFF8E8" d="M16 48L8 42Q17 30 30 33Q43 30 52 42L44 48L39 45H20Z"/>
    <path fill="#F45839" d="M17 54L22 36H38L43 54Q30 59 17 54Z"/>
    <path stroke="#FFE1AA" stroke-width="2" d="M25 49H35"/>
    <path fill="#C7764A" d="M12 22H48V29C57 26 57 39 47 37C42 47 18 47 13 37C3 39 3 26 12 29Z"/>
    <path fill="#553733" d="M12 31Q9 26 12 18H47Q52 24 48 31L44 27L42 23Q32 28 27 22Q19 28 17 24Z"/>
    <path stroke="#272322" stroke-width="4" d="M22 31V33M38 31V33"/>
    <path d="M27 37Q30 40 33 37" stroke-width="2"/>
    <path stroke="#F69C76" stroke-width="3" d="M16 35H18M42 35H44"/>
    <path fill="#FFFCF3" d="M12 23V19C-1 17 5 1 18 6C23 0 36 0 42 6C55 1 61 17 48 19V23Q30 20 12 23Z"/>
    <path fill="#DBE6E6" stroke="none" d="M13.5 18Q30 15 46.5 18V21Q30 19 13.5 21Z"/>
    <path stroke="#A2ADB2" stroke-width="2" d="M19 9L21 14M41 9L39 14M30 14V9"/>
  </svg>`;
}

export { foodNames, svgArt, food, goldenEgg, fillings, layer, galleyFloor, galleyChef, galleyFoodArt, galleyStation };
