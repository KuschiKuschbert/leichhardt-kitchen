// Food Acceptance Chart v2.0, 06.05.2024, page 1. Each entry is one product row:
// [category, whole names identifying this row, whole names needing a kitchen decision].
// A category identifies the food only. Storage, dates and package instructions are separate.
const rows = [
  ['Fresh beef steaks', ['raw beef steak', 'raw beef steaks', 'fresh beef steak'], ['beef steaks', 'beef steak', 'steak', 'steaks']],
  ['Fresh pork chops', ['raw pork chops', 'raw pork chop', 'fresh pork chop'], ['pork chop', 'pork chops']],
  ['Fresh lamb chops', ['raw lamb chops', 'raw lamb chop', 'fresh lamb chop'], ['lamb chop', 'lamb chops']],
  ['Fresh primals and roasts', ['fresh primal', 'raw beef roast', 'raw pork roast', 'raw lamb roast'], ['roast', 'roasts']],
  ['Fresh minced meat and burgers', ['raw mince', 'raw beef mince', 'fresh beef mince', 'raw burger patties'], ['mince', 'burgers', 'burger patties']],
  ['Fresh whole chicken or turkey', ['whole raw chicken', 'raw whole chicken', 'fresh whole chicken', 'whole raw turkey', 'raw whole turkey', 'fresh whole turkey'], ['chicken', 'turkey', 'whole chicken', 'whole turkey']],
  ['Fresh chicken or turkey pieces', ['raw chicken pieces', 'fresh chicken pieces', 'raw chicken breast', 'raw chicken breasts', 'raw turkey pieces', 'fresh turkey pieces'], ['chicken', 'turkey', 'chicken pieces', 'chicken breast', 'chicken breasts', 'turkey pieces']],
  ['Fresh lean fish', ['raw lean fish', 'fresh snapper', 'raw snapper', 'fresh barramundi', 'raw barramundi', 'lean fish (e.g. snapper, barramundi)'], ['fish', 'fish fillets', 'snapper', 'barramundi']],
  ['Fresh fatty fish', ['raw fatty fish', 'fresh salmon', 'raw salmon', 'raw salmon fillets', 'fatty fish (e.g. salmon)'], ['fish', 'fish fillets', 'salmon']],
  ['Cooked fish (seafood row)', ['freshly cooked fish'], ['fish', 'fish fillets', 'cooked fish', 'salmon', 'snapper', 'barramundi', 'cooked salmon']],
  ['Fresh shellfish', ['raw shellfish', 'raw prawns', 'fresh prawns', 'raw lobster', 'raw crab', 'raw mussels', 'raw octopus', 'raw squid'], ['shellfish', 'prawns', 'squid', 'mussels']],
  ['Cooked shellfish', ['cooked prawns', 'cooked lobster', 'cooked crab', 'cooked mussels', 'cooked octopus', 'cooked squid'], ['shellfish', 'prawns', 'squid', 'mussels', 'cooked oysters']],
  ['Oysters', ['fresh oysters', 'raw oysters'], ['cooked oysters']],
  ['Leftover cooked meat or vegetable dishes', ['leftover cooked meat', 'leftover cooked vegetables', 'cooked meat or vegetable dishes'], ['roast', 'roasts']],
  ['Powdered gravy and steak sauces', ['powdered gravy', 'gravy powder', 'powdered steak sauce', 'gravy & steak sauces - powdered'], ['gravy', 'steak sauce', 'sauce', 'sauces']],
  ['Stock-based gravy and steak sauces', ['stock based gravy', 'gravy made from stock', 'gravy from stock', 'stock based steak sauce', 'gravy & steak sauces - stock'], ['gravy', 'steak sauce', 'sauce', 'sauces']],
  ['Leftover cooked poultry and fish', ['leftover cooked chicken', 'leftover cooked turkey', 'leftover cooked poultry', 'leftover cooked fish'], ['cooked fish', 'cooked salmon', 'chicken', 'turkey', 'salmon', 'snapper', 'barramundi', 'fish', 'fish fillets', 'chicken breast', 'chicken breasts', 'whole chicken', 'whole turkey', 'chicken pieces', 'turkey pieces']],
  ['Soups', ['soup', 'soup of the day', 'pumpkin soup', 'tomato soup', 'vegetable soup', 'chicken soup', 'chicken noodle soup', 'chicken and corn soup', 'mushroom soup', 'pea and ham soup', 'potato and leek soup', 'leek and potato soup', 'cauliflower soup', 'minestrone soup']],
  ['Vegetable-based pasta sauces', ['vegetable based pasta sauce', 'pasta sauces (vegetable based)', 'vegetable pasta sauce', 'house made tomato pasta sauce'], ['pasta sauce', 'pasta sauces', 'sauce', 'sauces']],
  ['Cream-based sauces', ['cream based sauce', 'cream based sauces (carbonara)', 'house made carbonara sauce', 'house made cream sauce'], ['pasta sauce', 'pasta sauces', 'sauce', 'sauces', 'carbonara']],
  ['Cooked rice and pasta', ['cooked rice', 'cook rice', 'cooked pasta', 'cook pasta', 'cooked white rice', 'cooked brown rice', 'cooked penne', 'cooked spaghetti'], ['rice', 'pasta']],
  ['Deli meats and processed smallgoods', ['deli meat', 'deli meats', 'processed smallgoods', 'hotdogs', 'hot dogs', 'hot dog sausages']],
  ['Prepared coleslaw, potato or pasta salad', ['coleslaw', 'prepared coleslaw', 'potato salad', 'pasta salad', 'prepared potato salad', 'prepared pasta salad'], ['salad', 'salads', 'prepared salad', 'prepared salads']],
  ['Prepared side or garden salads', ['garden salad', 'garden salads', 'prepared garden salad', 'side salad', 'side salads'], ['salad', 'salads', 'prepared salad', 'prepared salads']],
  ['Fresh eggs in shell', ['fresh in shell eggs', 'fresh shell eggs', 'raw eggs in shell'], ['eggs', 'fresh eggs']],
  ['Fresh eggs out of shell', ['fresh out of shell eggs', 'raw eggs out of shell', 'fresh cracked eggs'], ['eggs', 'fresh eggs']],
  ['Hard-cooked eggs', ['hard boiled eggs', 'hard boiled egg'], ['eggs', 'boiled eggs', 'cooked eggs']],
  ['Soft or semi-cooked eggs', ['soft cooked eggs', 'semi cooked eggs', 'soft boiled eggs', 'soft boiled egg'], ['eggs', 'boiled eggs', 'cooked eggs']],
  ['Pasteurised eggs', ['pasteurised liquid eggs', 'pasteurized eggs', 'eggs pasteurised'], ['eggs']],
  ['Milk', ['dairy milk', 'full cream milk', 'skim milk']],
  ['Cottage cheese (package use-by)', ['unopened cottage cheese', 'sealed cottage cheese'], ['cottage cheese', 'cheese']],
  ['Opened cottage cheese', ['cottage cheese opened'], ['cottage cheese', 'cheese']],
  ['Yoghurt or sour cream (package use-by)', ['unopened yoghurt', 'unopened yogurt', 'unopened sour cream', 'sealed yoghurt', 'sealed yogurt', 'sealed sour cream'], ['yoghurt', 'yogurt', 'sour cream']],
  ['Opened yoghurt or sour cream', ['opened yoghurt', 'opened yogurt', 'opened sour cream', 'yoghurt opened', 'yogurt opened', 'sour cream opened'], ['yoghurt', 'yogurt', 'sour cream']],
  ['Soft cheese', ['cheese soft'], ['cheese']],
  ['Semi-soft cheese', ['cheese semi soft'], ['cheese']],
  ['Firm cheese (cheddar)', ['firm cheese', 'cheddar', 'cheddar cheese', 'cheese-firm (cheddar)'], ['cheese']],
  ['Hard cheese (Parmesan)', ['hard cheese', 'parmesan', 'parmesan cheese', 'cheese-hard (parmesan)'], ['cheese']],
  ['Processed cheese', ['cheese processed'], ['cheese']],
  ['Unopened butter', ['butter unopened', 'sealed butter'], ['butter']],
  ['Opened butter', ['butter opened'], ['butter']],
  ['House-made desserts', ['house made dessert', 'housemade desserts', 'housemade dessert', 'desserts (house made)'], ['dessert', 'desserts']],
  ['Pre-made portioned or single-serve desserts', ['pre made portioned dessert', 'pre made single serve dessert', 'pre made single serve desserts', 'pre-made desserts-portioned/single serve'], ['dessert', 'desserts']],
  ['Commercial mayonnaise, sauces and condiments', ['commercial mayonnaise', 'commercial mayo', 'commercial sauce', 'commercial sauces', 'commercial condiment', 'commercial condiments'], ['mayonnaise', 'mayo', 'condiments', 'pasta sauce', 'pasta sauces', 'steak sauce', 'sauce', 'sauces']],
  ['Whole fruit or vegetables', ['whole fruit', 'whole vegetables', 'whole apples', 'whole carrots', 'whole potatoes'], ['fruit', 'vegetables']],
  ['Cut or processed fruit and vegetables', ['cut fruit', 'cut vegetables', 'processed fruit', 'processed vegetables', 'diced tomatoes', 'chopped onions', 'sliced onions', 'diced onions', 'cut carrots', 'diced carrots'], ['fruit', 'vegetables']],
  ['Mesclun, rocket or spinach', ['mesclun', 'mesclun lettuce', 'rocket', 'fresh rocket', 'fresh spinach', 'baby spinach', 'lettuce mesclun, rocket, spinach'], ['lettuce', 'spinach']],
  ['Iceberg or cos lettuce', ['iceberg lettuce', 'cos lettuce', 'iceberg', 'cos', 'lettuce. iceberg, cos'], ['lettuce']],
  ['Frozen fruit and vegetables', ['frozen fruit', 'frozen vegetables', 'frozen peas', 'frozen spinach'], ['fruit', 'vegetables', 'spinach']]
];

function normalise(text) {
  return text.toLowerCase().replace(/[-\u2010-\u2014]/g, ' ').replace(/&/g, ' and ').replace(/[^\S\r\n]+/g, ' ').trim();
}

// These categories name a finished dish that the line can ask someone to make.
// In "prep raw chicken", the operation on the chicken is unknown.
const dishes = new Set([
  'Soups', 'Prepared coleslaw, potato or pasta salad', 'Prepared side or garden salads',
  'Vegetable-based pasta sauces', 'Cream-based sauces', 'House-made desserts'
]);
const matches = new Map();
const reviews = new Map();
for (const [category, names, uncertain = []] of rows) {
  for (const name of [category, ...names]) {
    const key = normalise(name);
    if (matches.has(key) && matches.get(key) !== category) throw new Error('Two food categories match ' + key);
    matches.set(key, category);
  }
  for (const name of uncertain) {
    const key = normalise(name);
    if (!reviews.has(key)) reviews.set(key, []);
    reviews.get(key).push(category);
  }
}

export function matchFoodCategory(text) {
  const line = typeof text === 'string' ? normalise(text) : '';
  const name = line.replace(/^(?:make|prep|prepare) /, '');
  const choices = reviews.get(name);
  if (choices) return { status: 'review', categories: [...choices] };
  const category = matches.get(name);
  if (category && (line === name || dishes.has(category))) return { status: 'matched', categories: [category] };
  return { status: 'unmatched', categories: [] };
}
