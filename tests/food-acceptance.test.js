const assert = require('node:assert/strict');

(async () => {
  const { matchFoodCategory } = await import('../scripts/food-acceptance.mjs');
  // One qualified input per product row, in printed order on the chart.
  const examples = [
    ['Raw beef steaks', 'Fresh beef steaks'],
    ['Raw pork chop', 'Fresh pork chops'],
    ['Raw lamb chops', 'Fresh lamb chops'],
    ['Raw beef roast', 'Fresh primals and roasts'],
    ['Raw beef mince', 'Fresh minced meat and burgers'],
    ['Whole raw turkey', 'Fresh whole chicken or turkey'],
    ['Raw chicken breasts', 'Fresh chicken or turkey pieces'],
    ['Fresh barramundi', 'Fresh lean fish'],
    ['Fresh salmon', 'Fresh fatty fish'],
    ['Freshly cooked fish', 'Cooked fish (seafood row)'],
    ['Raw prawns', 'Fresh shellfish'],
    ['Cooked prawns', 'Cooked shellfish'],
    ['Fresh oysters', 'Oysters'],
    ['Leftover cooked vegetables', 'Leftover cooked meat or vegetable dishes'],
    ['Gravy powder', 'Powdered gravy and steak sauces'],
    ['Gravy from stock', 'Stock-based gravy and steak sauces'],
    ['Leftover cooked fish', 'Leftover cooked poultry and fish'],
    ['Pumpkin soup', 'Soups'],
    ['House-made tomato pasta sauce', 'Vegetable-based pasta sauces'],
    ['House-made cream sauce', 'Cream-based sauces'],
    ['Cooked pasta', 'Cooked rice and pasta'],
    ['Deli meats', 'Deli meats and processed smallgoods'],
    ['Coleslaw', 'Prepared coleslaw, potato or pasta salad'],
    ['Garden salad', 'Prepared side or garden salads'],
    ['Raw eggs in shell', 'Fresh eggs in shell'],
    ['Fresh cracked eggs', 'Fresh eggs out of shell'],
    ['Hard boiled eggs', 'Hard-cooked eggs'],
    ['Soft boiled eggs', 'Soft or semi-cooked eggs'],
    ['Pasteurised liquid eggs', 'Pasteurised eggs'],
    ['Full cream milk', 'Milk'],
    ['Sealed cottage cheese', 'Cottage cheese (package use-by)'],
    ['Cottage cheese opened', 'Opened cottage cheese'],
    ['Sealed sour cream', 'Yoghurt or sour cream (package use-by)'],
    ['Opened yogurt', 'Opened yoghurt or sour cream'],
    ['Cheese soft', 'Soft cheese'],
    ['Cheese semi-soft', 'Semi-soft cheese'],
    ['Cheddar', 'Firm cheese (cheddar)'],
    ['Parmesan cheese', 'Hard cheese (Parmesan)'],
    ['Cheese processed', 'Processed cheese'],
    ['Sealed butter', 'Unopened butter'],
    ['Butter opened', 'Opened butter'],
    ['Housemade dessert', 'House-made desserts'],
    ['Pre-made single-serve dessert', 'Pre-made portioned or single-serve desserts'],
    ['Commercial mayonnaise', 'Commercial mayonnaise, sauces and condiments'],
    ['Whole carrots', 'Whole fruit or vegetables'],
    ['Diced carrots', 'Cut or processed fruit and vegetables'],
    ['Mesclun', 'Mesclun, rocket or spinach'],
    ['Cos lettuce', 'Iceberg or cos lettuce'],
    ['Frozen peas', 'Frozen fruit and vegetables']
  ];
  assert.equal(new Set(examples.map(([, category]) => category)).size, 49);
  for (const [example, category] of examples) {
    const expected = { status: 'matched', categories: [category] };
    assert.deepEqual(matchFoodCategory(example), expected, example);
    assert.deepEqual(matchFoodCategory(category), expected, category);
  }
  for (const name of ['Soup of the day', 'LEEK & POTATO SOUP', '   potato   and leek soup  ', 'Make pumpkin soup']) {
    assert.deepEqual(matchFoodCategory(name), { status: 'matched', categories: ['Soups'] }, name);
  }
  for (const [name, category] of [
    ['Prep coleslaw', 'Prepared coleslaw, potato or pasta salad'],
    ['Prepare garden salad', 'Prepared side or garden salads'],
    ['Gravy & Steak sauces – Stock', 'Stock-based gravy and steak sauces'],
    ['Pasta Sauces (vegetable based)', 'Vegetable-based pasta sauces']
  ]) {
    assert.deepEqual(matchFoodCategory(name), { status: 'matched', categories: [category] }, name);
  }
  const ambiguous = [
    ['gravy', ['Powdered gravy and steak sauces', 'Stock-based gravy and steak sauces']],
    ['Make gravy', ['Powdered gravy and steak sauces', 'Stock-based gravy and steak sauces']],
    ['salad', ['Prepared coleslaw, potato or pasta salad', 'Prepared side or garden salads']],
    ['butter', ['Unopened butter', 'Opened butter']],
    ['sour cream', ['Yoghurt or sour cream (package use-by)', 'Opened yoghurt or sour cream']],
    ['cottage cheese', ['Cottage cheese (package use-by)', 'Opened cottage cheese']],
    ['cooked fish', ['Cooked fish (seafood row)', 'Leftover cooked poultry and fish']],
    ['boiled eggs', ['Hard-cooked eggs', 'Soft or semi-cooked eggs']],
    ['pasta sauce', ['Vegetable-based pasta sauces', 'Cream-based sauces', 'Commercial mayonnaise, sauces and condiments']],
    ['rice', ['Cooked rice and pasta']]
  ];
  for (const [name, categories] of ambiguous) {
    assert.deepEqual(matchFoodCategory(name), { status: 'review', categories }, name);
  }
  for (const name of [null, undefined, false, {}, ['Soup'], '', '   ', 'Dinner rolls', 'Soup bowls',
    'Clean soup pot', 'Check dates on cooked rice', 'No pumpkin soup', 'Never use opened butter',
    'Soup and gravy', 'Pumpkin soup / garden salad', 'Cooked rice with chicken', 'Stock and powdered gravy',
    'Salmon pasta sauce', 'Commercial cream-based pasta sauce', 'Dried soup mix', 'Make soup from a packet',
    'Defrost cooked rice', 'Frozen cooked fish', 'Coconut milk', 'Clean butter knives', 'Gravy?',
    'Prep raw chicken pieces', 'Make gravy powder', 'Make prep garden salad', 'Make pumpkin soup and garden salad',
    'Make no pumpkin soup', 'Prep soup bowls', 'Reheat pumpkin soup', 'Cooked rice\nclean benches',
    'Pumpkin\nsoup', 'toString', '__proto__']) {
    assert.deepEqual(matchFoodCategory(name), { status: 'unmatched', categories: [] }, String(name));
  }
  const first = matchFoodCategory('gravy');
  first.categories.pop();
  assert.equal(matchFoodCategory('gravy').categories.length, 2, 'results cannot change future matches');
  console.log('Food acceptance: all 49 product rows, ambiguous and unrecognised prep names checked.');
})().catch(error => { console.error(error); process.exit(1); });
