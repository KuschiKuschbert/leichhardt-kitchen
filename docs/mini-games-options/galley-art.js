// Cut-paper kitchen for the Pass Panic playtest.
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
