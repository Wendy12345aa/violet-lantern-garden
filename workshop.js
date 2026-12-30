export const supplies=['花蜜','香草','藤条','玉石','香木'];
const sources=['茶席','庭院','紫藤亭','月光湖','灯笼树'];
const yields={tea:0,courtyard:1,pavilion:2,lake:3,lantern:4,swing:2,cottage:4};
export const recipes=[
 {name:'蜜露花茶',cost:[0],n:1,reply:'这杯茶的甜味来得好慢，像花瓣在舌尖一点点打开。'},
 {name:'晚风香囊',cost:[1],n:1,reply:'我想把它放在枕边，做梦也能闻到花香。'},
 {name:'四季花束',cost:[2],n:3,reply:'三朵都插进青瓷瓶吧，我给它们留了窗边的位置。'},
 {name:'玉兰发簪',cost:[3,4],n:1,reply:'替我看看，这支簪子戴在左边好看吗？'}
];
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function workshopState(old,flora){
 const state=old||{};
 const items=recipes.map((r,i)=>count(state.items?.[i]));
 const bouquets=Array.isArray(state.bouquets)?state.bouquets.filter(row=>Array.isArray(row)&&row.length===3&&row.every(c=>flora.includes(c))):[];
 items[2]=bouquets.length;
 return {materials:supplies.map((_,i)=>count(state.materials?.[i])),items,bouquets,
  total:count(state.total),picked:count(state.picked),pin:!!state.pin,wear:!!state.wear&&!!state.pin};
}
export function workshop(bag){
 const s=bag.workshop;
 function gather(place){
  const i=place==='flower'?s.picked++%supplies.length:yields[place];
  if(!Number.isInteger(i))return '';
  s.materials[i]++;bag.save();return supplies[i];
 }
 function plan(i,first){
  const r=recipes[i],flowers=[];
  const keys=Object.keys(bag.counts).sort((a,b)=>bag.counts[b]-bag.counts[a]);
  if(bag.counts[first])flowers.push(first);
  for(const color of keys){
   const left=bag.counts[color]-(flowers[0]===color?1:0);
   for(let k=0;k<left&&flowers.length<r.n;k++)flowers.push(color);
  }
  const missing=r.cost.filter(k=>!s.materials[k]);
  return {flowers,missing,can:s.total>=i&&flowers.length===r.n&&!missing.length};
 }
 function craft(i,first){
  const {flowers,can}=plan(i,first);if(!can)return false;
  for(const color of flowers)if(!--bag.counts[color])delete bag.counts[color];
  for(const k of recipes[i].cost)s.materials[k]--;
  if(i===2)s.bouquets.push(flowers);
  s.total++;s.items[i]++;bag.save();return true;
 }
 function present(i){
  if(!s.items[i])return false;
  s.items[i]--;
  if(i===2){bag.vase.push(...s.bouquets.shift());bag.vase.splice(0,Math.max(0,bag.vase.length-7));}
  if(i===3)s.pin=s.wear=true;
  bag.save();return true;
 }
 return {gather,plan,craft,present};
}
export function favorite(hobby,season,period){
 if(hobby==='试调花茶'||season==='winter')return 0;
 if(hobby==='画夜路图')return 3;
 if(hobby==='收集声音'||period==='night')return 1;
 return 2;
}
export function bindWorkshop(bag,flowerName,preference,changed,give,toggle){
 const $=id=>document.getElementById(id),s=bag.workshop,shop=workshop(bag);
 const flower=$('craft-flower'),recipe=$('craft-recipe'),status=$('craft-result');
 recipes.forEach(r=>recipe.add(new Option(r.name)));
 function render(message=''){
  const i=recipe.selectedIndex,r=recipes[i],old=flower.value;
  flower.replaceChildren(new Option('优先用库存多的花',''));
  for(const [c,n] of Object.entries(bag.counts))flower.add(new Option(flowerName(c)+' ×'+n,c));
  if(bag.counts[old])flower.value=old;
  const {can,flowers,missing}=shop.plan(i,flower.value);
  $('craft-level').textContent=['初学','入门','熟练','巧匠'][Math.min(3,s.total)]+' · 已制作 '+s.total+' 件';
  $('craft-stock').textContent=supplies.map((v,k)=>v+' '+s.materials[k]).join('　');
  $('craft-cost').textContent='用料 · '+[...flowers.map(flowerName),...Array(r.n-flowers.length).fill('缺花'),...r.cost.map(k=>supplies[k])].join('、');
  $('craft-help').textContent=s.total<i?'再制作 '+(i-s.total)+' 件解锁此配方':missing.length?'缺少 '+missing.map(k=>supplies[k]+'（'+sources[k]+'）').join('、')+'，也可以去采花。':flowers.length<r.n?'还需采 '+(r.n-flowers.length)+' 朵花。':'材料齐了，可以动手啦。';
  $('craft-make').disabled=!can;
  $('craft-favorite').textContent='紫灯此刻最喜欢「'+recipes[preference()].name+'」';
  const gifts=$('craft-items');gifts.replaceChildren();
  s.items.forEach((n,k)=>{
   if(!n)return;
   const b=document.createElement('button');b.type='button';b.textContent='送出 '+recipes[k].name+' ×'+n;
   b.onclick=()=>give(k);gifts.append(b);
  });
  $('craft-pin').hidden=!s.pin;$('craft-pin').textContent=s.wear?'摘下玉兰簪':'戴上玉兰簪';
  status.textContent=bag.saved?message:'存储不可用，改动仅本次有效。';
 }
 recipe.onchange=flower.onchange=()=>render();
 $('craft-pin').onclick=()=>{s.wear=!s.wear;toggle(s.wear);bag.save();render();};
 $('craft-make').onclick=()=>{
  const i=recipe.selectedIndex;
  if(!shop.craft(i,flower.value))return;
  changed(i);render('制成了「'+recipes[i].name+'」'+(s.total<4?'，新解锁「'+recipes[s.total].name+'」':'')+'。');
 };
 return {...shop,render};
}
