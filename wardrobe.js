const key='violet-wardrobe-v1';
const dyes=[
 ['紫藤', '#735196',[1,1,1,0]],
 ['桃霞', '#ce778d',[2.3,.58,.87,.96]],
 ['碧水', '#4f9d98',[.26,1.36,1.25,.96]],
 ['月白', '#c9d4e6',[1.67,1.91,2.32,.95]],
 ['丹枫', '#b54a35',[2.65,.43,.24,.97]],
 ['星夜', '#394486',[.42,.54,1.57,.98]]
];
const gems=['#4ebed4','#f397b0','#a175ef','#fff2cf'];
const lenses=['#28c6ef','#feb54e','#b49cff',null];
// dress, stone, lens, crown, tassels, earrings
const looks=[[0,0,0,true,true,false],[1,1,3,true,false,true],[2,3,0,false,true,false],[4,3,1,true,true,false],[3,2,2,true,false,true],[5,3,3,true,true,true]];
export function outfit(values){
 const [i,j,k,flower,fringe,drops]=values;
 return {dye:dyes[i][2],gem:gems[j],lensColor:lenses[k],flower,fringe,drops};
}
export function wardrobe(storage,apply,exit){
 const $=id=>document.getElementById(id);
 const fields=['dress','gem','lens','crown','fringe','drops'].map(id=>$('wear-'+id));
 const panel=$('wear-tools'),status=$('wear-status'),preset=$('wear-look');
 let stored=looks[0],draft;
 try{
  const v=JSON.parse(storage?.getItem(key));
  if(Array.isArray(v)&&v.length===6&&v.every((n,i)=>i<3?Number.isInteger(n)&&n>=0&&n<[6,4,4][i]:typeof n==='boolean'))stored=v;
 }catch{}
 const colors=$('wear-dress');
 dyes.forEach(([name],i)=>colors.add(new Option(name,i)));
 function paint(){
  fields.forEach((f,i)=>{if(i<3)f.selectedIndex=draft[i];else f.checked=draft[i];});
  colors.style.borderLeft='9px solid '+dyes[draft[0]][1];
  apply(outfit(draft));
 }
 fields.forEach((f,i)=>f.onchange=()=>{
  draft[i]=i<3?f.selectedIndex:f.checked;
  preset.value='custom';paint();
 });
 preset.onchange=()=>{if(preset.value!=='custom'){draft=[...looks[+preset.value]];paint();}};
 $('wear-cancel').onclick=exit;
 $('wear-save').onclick=()=>{
  try{storage.setItem(key,JSON.stringify(draft));stored=[...draft];exit();}
  catch{status.textContent='无法保存，请检查浏览器存储权限。';}
 };
 return {
  restore(){apply(outfit(stored));},
  open(bond){
   panel.hidden=false;draft=[...stored];status.textContent='';
   const locked=bond<25&&stored[0]!==5;
   preset.options[5].disabled=colors.options[5].disabled=locked;
   colors.options[5].textContent=locked?'星夜 · 亲密 25 解锁':'星夜';
   preset.options[5].textContent=locked?'星夜 · 亲密 25 解锁':'星夜流金';
   const index=looks.findIndex(v=>v.every((n,i)=>draft[i]===n));
   preset.value=index<0?'custom':String(index);paint();preset.focus();
  },
  close(){if(!panel.hidden){panel.hidden=true;apply(outfit(stored));}}
 };
}
