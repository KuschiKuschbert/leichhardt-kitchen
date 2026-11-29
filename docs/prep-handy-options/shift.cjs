// Synthetic Pans shift for the design walkthroughs. Uses the click tests' in-memory kitchen.
const L = require('../../tests/lib');
const jobs = ['Blanch broccolini','Portion salmon','Strain vegetable stock','Prep risotto rice','Slice field mushrooms','Wash spinach','Chop parsley','Roast garlic','Grate parmesan','Pick sage leaves','Whisk herb butter','Trim beans','Weigh couscous','Slice zucchini'];
const finished = ['Roast beetroot','Mix dressing','Chill lemon curd','Shred cabbage','Cook barley','Dice carrots','Toast almonds','Trim asparagus','Poach pears','Roast squash','Chop chives','Pick oregano'];
const offers = ['Roast sweet potato','Portion vegetable stock','Cook pumpkin soup','Wash salad leaves','Toast sourdough crumbs','Prepare herb butter for service','Chop herbs for dressing','Heat tomato passata','Pick thyme for stock','Dice spring onions','Portion roast vegetables','Whisk lemon and mustard dressing','Prepare roasted onion gravy','Cook brown rice','Whip cream','Strain pan sauces','Chop flat leaf parsley','Trim peas for risotto','Cut lemon wedges','Roast field mushrooms','Blanch green beans','Weigh shaved parmesan','Mix fresh coleslaw','Peel garlic cloves','Mix sourdough crumb','Portion chilled soup for the pass'];
const dow = new Date(L.NOW).getDay();
const day = delta => L.ymd(new Date(L.NOW+delta*86400000));
const key = (...p) => ['kitchens',L.PIN,...p].join('/');
const item = k => key('days',day(0),'items',k);
function fixture(){
  const extra = {};
  const cfg = L.seed()[key('config','main')];
  cfg.kitSecs = [{id:'pans', name:'Pans'},{id:'larder',name:'Larder'}];
  extra[key('config','main')] = cfg;
  jobs.concat(finished).forEach((text,i) => {
    const index = i-jobs.length;
    extra[item('fixture'+i)] = {text, qty:i%2?'1 tub':'2 tubs',station:'Pans', addedAt:L.NOW-4800000+i,addedBy:'Bo', addedById:'bo', done:index>=0,deleted:false, ...(index<0?{}:{doneBy:'Ann',doneById:'ann',doneAt:L.NOW-(index+1)*60000})};
  });
  offers.forEach((text,i) => {
    extra[key('learned',text.toLowerCase().replace(/ /g,'-'))] = {text,uses:32-i,typed:32-i,dow:i<12?{[dow]:4}:{},secs:{pans:{name:'Pans',n:10}},...(i%3?{}:{qtys:{tub:{q:'2 tubs',n:5}}})};
  });
  if (process.env.CLOSING_SOON) [-6,-4,-2].forEach(n => {
    const t=L.NOW+n*86400000;
    extra[key('days',day(n),'items','sweet-potato')]= {text:offers[0],station:'Pans',qty:'2 tubs',addedAt:t,addedBy:'Bo',addedById:'bo',done:true,deleted:false,doneAt:t+3600000,doneBy:'Bo',doneById:'bo'};
  });
  [ ['Soup for service',-2], ['Onion soup',0] ].forEach(([name,off],i) => {
    const src=day(off), tickAt=L.NOW+off*86400000-600000,id='tub'+i;
    extra[key('expiryBatches',src+'~'+id+'~'+tickAt)]={sourceDay:src,sourceId:id,tickAt,name,section:'Pans',category:'Soups',storage:'fridge',made:src,useBy:'',bestBefore:'',checkOn:'',recheckOn:'',qualityOn:'',planDay:'',planId:'',wasteDay:'',recheckNext:'',moreBefore:{},outcome:'',open:true,v:1,at:tickAt,by:'ann',lastOp:'tick'};
  });
  return extra;
}
module.exports = { L, fixture, jobs, finished, offers, item };
