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

function galleyStation(index) {
  const prep = index === 0 || index === 3;
  const surface = prep ? `
    <rect width="112" height="78" fill="#8A6747" stroke="none"/>
    <rect x="1" y="1" width="110" height="71" rx="6" fill="#E4A561"/>
    <path stroke="#AC703E" stroke-width="1.6" d="M1 23H111M1 51H111"/>
    <path stroke="#FFDF98" stroke-width="2" d="M6 6H24M98 30H108M7 57H16"/>
    <rect x="8" y="10" width="87" height="59" rx="9" fill="#B77941"/>
    <rect x="8" y="6" width="87" height="58" rx="9" fill="#FFDB91"/>
    <path stroke="#CE9252" stroke-width="1.7" d="M17 13H32M13 40H24M69 58H84M73 16H83M46 54L51 58M51 52L58 58"/>
    <ellipse cx="16" cy="16" rx="3" ry="4" fill="#B87C48" stroke-width="1.7"/>
    <g transform="rotate(14 93 43)">
      <path fill="#DEE7E8" d="M95 43H81V21Q82 9 95 6Z"/>
      <path stroke="#FFF" stroke-width="2.5" d="M85 36V24L86 19"/>
      <rect x="87" y="43" width="9" height="25" rx="3" fill="#435058"/>
      <path stroke="#FFD9AA" d="M91 50H92M91 61H92"/>
    </g>` : `
    <rect width="112" height="78" fill="#43454D" stroke="none"/>
    <rect x="1" y="1" width="110" height="71" rx="6" fill="#94A6AA"/>
    <path fill="#D9E6E1" stroke="none" d="M4 12V5H108V10H7V65H4Z"/>
    <rect x="9" y="8" width="91" height="55" rx="10" fill="#37343B"/>
    <g fill="#EBE6D6" stroke-width="2.4">
      <circle cx="16" cy="65" r="5"/><circle cx="31" cy="65" r="5"/>
      <path d="M16 65L18 62M31 65V62"/>
    </g>
    <path d="M81 66H85M91 66H95" stroke="#FFC354"/>`;
  const dishes = [
    `<ellipse cx="49" cy="51" rx="28" ry="9" fill="#BD7448" opacity=".5" stroke="none"/>
      <path fill="#F75339" d="M44 17C11 5 12 56 44 57C75 56 77 5 44 17Z"/>
      <path fill="#CE3925" stroke="none" d="M22 39Q39 60 65 35Q59 54 44 55Q28 55 22 39"/>
      <path fill="#75BC51" d="M42 15L39 6L45 5L48 14L60 10L57 17L64 21L50 23L45 31L38 23L25 23L32 16L29 11Z"/>
      <path stroke="#FFD1A3" stroke-width="4" d="M27 36Q27 31 30 30"/>
      <g transform="rotate(28 66 44)">
        <ellipse cx="67" cy="44" rx="14" ry="17" fill="#FF7360"/>
        <ellipse cx="67" cy="44" rx="9" ry="12" fill="#EB402B" stroke="#FFAB86" stroke-width="2"/>
        <path stroke="#FFE89C" stroke-width="2.7" d="M62 41L63 42M68 36V38M71 48L73 49M65 50L64 52"/>
      </g>`,
    `<ellipse cx="50" cy="39" rx="36" ry="31" fill="#F0743D"/>
      <path fill="#455059" d="M71 29L97 10Q103 5 107 12Q109 17 104 21L79 40Z"/>
      <path stroke="#F9F3DD" d="M99 16L101 15"/>
      <ellipse cx="49" cy="35" rx="34" ry="30" fill="#64666D"/>
      <ellipse cx="49" cy="35" rx="30" ry="26" fill="#33353A"/>
      <path fill="#FFFBEA" d="M23 35Q25 26 33 25C40 9 57 11 62 21C80 28 74 46 63 48Q55 60 42 55Q31 57 29 49Q20 44 23 35Z"/>
      <circle cx="49" cy="35" r="13" fill="#FFAF26"/>
      <path stroke="#FFF6BC" stroke-width="4" d="M43 33Q44 29 48 29"/>
      <path stroke="#427943" stroke-width="2.5" d="M33 32L35 29M57 49L59 51M63 25L66 24M35 43L38 45"/>
      <path stroke="#FFEA96" stroke-width="2" d="M10 30L6 25M13 18L15 14M88 39L93 36M87 48L93 50"/>`,
    `<rect x="13" y="13" width="83" height="45" rx="7" fill="#E56B39"/>
      <path stroke="#FFBD51" stroke-width="4" d="M18 45L35 22M42 51L61 18M71 47L84 22"/>
      <path stroke="#35323A" stroke-width="6" d="M18 15V57M30 13V59M42 13V59M54 13V59M66 13V59M78 13V59M90 14V57"/>
      <g transform="rotate(-12 56 36)">
        <path fill="#FFE6B9" d="M46 34H64Q62 49 69 58Q66 65 54 64Q43 64 41 59Q48 49 46 34Z"/>
        <path fill="#D68B49" d="M26 35C29 -2 81 -2 84 35Q85 44 70 41Q50 38 39 41Q24 44 26 35Z"/>
        <path stroke="#FFCD86" stroke-width="4" d="M35 26Q38 18 46 16"/>
        <path stroke="#98512C" d="M64 15L54 29M73 22L66 32M59 47L61 56"/>
      </g>
      <path d="M17 27C29 21 11 16 21 8M89 40C105 33 86 24 97 17" stroke="#FFF8EE" stroke-width="3.5"/>`,
    `<ellipse cx="49" cy="54" rx="30" ry="8" fill="#BD7448" opacity=".5" stroke="none"/>
      <path fill="#FFD84E" d="M20 34L48 10Q67 12 74 25V51L20 59Z"/>
      <path fill="#FFAC26" d="M20 34L74 25V51L20 59Z"/>
      <g fill="#FFE884" stroke-width="2.6">
        <ellipse cx="35" cy="45" rx="5" ry="6"/><circle cx="52" cy="37" r="3.5"/>
        <circle cx="63" cy="44" r="5"/>
      </g>
      <path stroke="#A55920" stroke-width="3.5" d="M46 22L51 21M57 17H58"/>
      <path stroke="#FFF0A3" d="M32 29L45 18"/>
      <path fill="#FFCB3D" d="M70 57L79 52L82 60L71 63ZM15 45L11 40L16 37Z"/>`
  ];
  return `<svg aria-hidden="true" viewBox="0 0 112 78" fill="none" stroke="#272322" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${surface}${dishes[index]}</svg>`;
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
