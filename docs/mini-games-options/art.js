// Tiny cut-paper food drawings for the standalone playtest.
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
