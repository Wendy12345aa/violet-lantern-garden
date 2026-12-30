import {workshopState} from './workshop.js';
export const palettes={
 spring:['#eab7d1','#caa7df','#eccee2','#f6e4ec','#bfa5e2','#dabeea'],
 summer:['#fff4cb','#f2cf64','#fff9eb','#eedc8a','#f5e7b2','#ffffff'],
 autumn:['#d8944d','#edbf65','#b9714d','#e4ae76','#f0d2a0','#dba56c'],
 winter:['#869bce','#a094cd','#758cb9','#ad9bd5','#8cadd1','#b2a4d7']
};
const names=['桃信','藤烟','绯云','梨雪','紫铃','春纱','烛月','向阳','栀露','流萤','麦香','白昼','柿灯','金穗','枫火','杏茶','桂糖','暮橙','霜蓝','夜堇','寒星','雪绡','冰湖','月雾'];
export const flora=Object.values(palettes).flat();
export const flowerName=color=>names[flora.indexOf(color)]||'旧日花';
const key='violet-bouquet-v1';
const valid=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
export function collection(storage){
 let old={};
 try{old=JSON.parse(storage?.getItem(key))||{};}catch{}
 const vase=Array.isArray(old.vase)?old.vase.filter(valid).slice(-7):[];
 const counts={},seen=new Set(vase);
 for(const c of flora){
  const n=old.counts?.[c];
  if(Number.isSafeInteger(n)&&n>0)counts[c]=n;
  if(counts[c]||Array.isArray(old.seen)&&old.seen.includes(c))seen.add(c);
 }
 if(valid(old.hand)){counts[old.hand]=1;seen.add(old.hand);}
 const plots=Array.from({length:3},(_,i)=>{
  const p=old.plots?.[i];
  return flora.includes(p?.color)&&Number.isFinite(p.start)?p:null;
 });
 const workshop=workshopState(old.workshop,flora);
 let saved=true;
 function save(){
  try{storage.setItem(key,JSON.stringify({workshop,plots,counts,vase,seen:[...seen]}));saved=true;}
  catch{saved=false;}
 }
 return {workshop,plots,save,vase,counts,seen,get saved(){return saved;},
  get total(){return Object.values(counts).reduce((a,b)=>a+b,0);},
  pick(c){
   if(!flora.includes(c))return false;
   const first=!seen.has(c);
   counts[c]=(counts[c]||0)+1;seen.add(c);save();return first;
  },
  give(c){
   if(!valid(c)||!counts[c])return false;
   if(!--counts[c])delete counts[c];
   vase.push(c);if(vase.length>7)vase.shift();save();return true;
  }
 };
}

export function drawBook(gifts,give){
 const el=id=>document.getElementById(id);
 const unlocked=flora.filter(c=>gifts.seen.has(c)).length;
 el('bag-summary').textContent='背包 · '+gifts.total+' 朵　 花卉图鉴 '+unlocked+' / 24';
 el('bag-list').replaceChildren();
 el('flower-pages').replaceChildren();
 el('bag-help').textContent=gifts.total?'点一朵花送给紫灯，图鉴会一直留着。':'到花海里点「采花」，花会自动收进背包。';
 function specimen(color,label,tag){
  const item=document.createElement(tag);
  const icon=document.createElement('i');
  icon.setAttribute('aria-hidden','true');
  if(color){
   icon.style.setProperty('--bloom',color);
   for(let i=0;i<7;i++){
    const petal=document.createElement('b');
    petal.style.transform='rotate('+i*360/7+'deg)';
    icon.append(petal);
   }
  }else icon.textContent='?';
  item.append(icon,document.createTextNode(label));return item;
 }
 for(const [color,count] of Object.entries(gifts.counts).reverse()){
  const button=specimen(color,flowerName(color)+' ×'+count,'button');
  button.type='button';button.setAttribute('aria-label','送给紫灯 · '+flowerName(color)+'，剩余 '+count+' 朵');
  button.onclick=()=>give(color);el('bag-list').append(button);
 }
 Object.values(palettes).forEach((colors,i)=>{
  const page=document.createElement('section'),title=document.createElement('strong');
  title.textContent=['春 · 初醒','夏 · 长日','秋 · 暖暮','冬 · 静雪'][i]+'　'+colors.filter(c=>gifts.seen.has(c)).length+'/6';
  page.append(title);
  for(const c of colors){
   const known=gifts.seen.has(c);
   page.append(specimen(known?c:null,known?flowerName(c):'未见','span'));
  }
  el('flower-pages').append(page);
 });
}
