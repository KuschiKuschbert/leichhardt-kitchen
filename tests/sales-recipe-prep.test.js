/* Exercise the real dish and batch cards without production records. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

async function run() {
  const win = {
    LK_APP: { esc: value => String(value).replace(/[<>&"]/g, '') },
    LK_AMT: require('../js/amounts.js'),
    LK_SUP_CORE: require('../js/supplier-core.js'),
    LK_SUP_SALES_CORE: require('../js/supplier-sales-core.js')
  };
  for (const file of ['data','sales-recipe-prep']) {
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js', file + '.js'), 'utf8'), {window:win});
  }
  let draft;
  const planner = win.LK_SALES_RECIPE_PREP.create({
    getRecipes: () => win.LK_DATA.recipes,
    sections: () => [{id:'grill',name:'Grill'}],
    standards: async () => [{name:'Cowboy Butter',minimum:0.8,unit:'kg'}],
    addPrep: data => { draft = data; return ''; }
  });
  const weeks = [{report:{start:'2026-11-16',end:'2026-11-22',
    rows:[{name:'350 g Flank Steak',qty:15},{name:'Flank special',qty:4}]},days:[]}];
  const tomorrow = '2026-11-30';
  const html = () => planner.html(weeks,tomorrow);
  html();
  planner.change('product','350 g Flank Steak');
  assert.match(html(),/Cowboy Butter, 80 g/);
  planner.change('ingredient','1');
  await planner.act('include');
  planner.change('product','Flank special');
  planner.change('recipe','flank');
  planner.change('ingredient','1');
  await planner.act('include');
  await planner.change('section','grill');
  assert.match(html(),/Prep minimum: 800 g/);
  planner.change('ready','200');
  await planner.act('calculate');
  assert.match(html(),/Type tomorrow’s sales for 350 g Flank Steak\./);
  // plain words (chef first, 15 Dec 2026): no "expected", "Weekly average", "override" or "section standards"
  assert.doesNotMatch(html(),/[Ee]xpected|Weekly average|override|standard/);
  planner.change('count-0','10');
  planner.change('count-1','5');
  await planner.act('calculate');
  assert.match(html(),/Make 1000 g/);
  assert.match(html(),/1850 g/);
  assert.equal(draft,undefined);
  await planner.act('add');
  assert.deepEqual(JSON.parse(JSON.stringify(draft)),{sectionId:'grill',name:'Cowboy Butter',amount:1000,unit:'g',day:tomorrow});
  planner.change('count-0','0'); planner.change('count-1','0');
  await planner.act('calculate');
  assert.match(html(),/Make 600 g/);
  planner.change('ready','900');
  await planner.act('calculate');
  assert.match(html(),/Enough ready for tomorrow/);
  assert.doesNotMatch(html(),/Review in Prep/);

  // A changed portion must be confirmed again. Optional sauce never becomes observed demand.
  win.LK_DATA.recipes.find(r=>r.id==='flank').ingredients[1].q='60 g';
  await planner.act('calculate');
  assert.match(html(),/A recipe changed/);
  planner.reset(); html();
  planner.change('product','Flank special'); planner.change('recipe','rump-250');
  assert.doesNotMatch(html(),/Mushroom sauce, 80 ml/);
  assert.doesNotMatch(html(),/Prep minimum: 800 g/);
  console.log('PASS linked recipe quantities, two dishes, weekly allocation, par conversion, stock, zero, changed recipes and optional sauce');
}
run().catch(error => { console.error(error); process.exit(1); });
