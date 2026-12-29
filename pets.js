const key='violet-pets-v1';
const kinds=['白兔','橘猫','灰兔'],names=['绒球','杏仁','栗子'];
const clamp=n=>Math.min(100,Math.max(0,Number(n)||0));
export function pets(storage,now=Date.now){
 let old={},saved=true;
 try{old=JSON.parse(storage?.getItem(key))||{};}catch{}
 const list=names.map((name,i)=>{
  const v=old.list?.[i];
  return v&&typeof v.name==='string'?{name:v.name.slice(0,12),bond:clamp(v.bond),full:clamp(v.full),at:Number(v.at)||now(),last:Number(v.last)||0}:null;
 });
 let active=Number.isInteger(old.active)&&list[old.active]?old.active:-1;
 function save(){
  try{storage.setItem(key,JSON.stringify({list,active}));saved=true;}catch{saved=false;}
 }
 function level(i){
  const p=list[i];
  return p?clamp(p.full-Math.floor(Math.max(0,now()-p.at)/360000)):0;
 }
 function namePet(i,value){
  const name=value.trim();
  if(!name||name.length>12||/[\u0000-\u001f<>]/.test(name))throw Error('请输入 1 至 12 个字符的名字');
  if(!list[i]){
   list[i]={name,bond:5,full:58,at:now(),last:0};
   active=i;
  }else list[i].name=name;
  save();
 }
 function care(i,feed){
  const p=list[i];if(!p)return false;
  if(feed){
   if(level(i)>85)return false;
   p.full=clamp(level(i)+35);p.at=now();
  }
  if(feed||now()-p.last>=60000||!p.last){
   p.bond=clamp(p.bond+(feed?3:2));p.last=now();
  }
  save();return true;
 }
 return {list,namePet,level,care,get saved(){return saved;},get active(){return active;},
  follow(i){if(i===-1||list[i]){active=i;save();}}};
}

export function companionPanel(storage,friends,focus,log){
 const $=id=>document.getElementById(id),roster=pets(storage);
 const panel=$('pet-tools'),pick=$('pet-choice'),name=$('pet-name'),note=$('pet-note');
 let i=0,nextCare=0;
 function sync(){
  friends.forEach((f,j)=>{
   const p=roster.list[j];
   f.follow=roster.active===j;
   f.root.name=(p?.name||names[j])+' · '+kinds[j];
   pick.options[j].textContent=kinds[j]+(p?' · '+p.name:'')+(f.follow?' ♡':'');
  });
 }
 function render(message=''){
  sync();
  const p=roster.list[i],bond=p?.bond||0;
  $('pet-adopt').textContent=p?'改名':'收养并同行';
  $('pet-actions').hidden=!p;
  $('pet-follow').textContent=roster.active===i?'自由活动':'一起散步';
  $('pet-feed').textContent=i===1?'喂小鱼':'喂青草';
  $('pet-stats').textContent=p?(bond>=70?'形影不离':bond>=30?'亲昵':'相识')+'　好感 '+bond+'　饱食 '+roster.level(i)+' / 100':'取个名字，让它陪紫灯散步吧。';
  note.textContent=roster.saved?message:'存储不可用，改动仅本次有效。';
 }
 function select(){
  i=pick.selectedIndex;name.value=roster.list[i]?.name||names[i];focus(friends[i].root);render();
 }
 pick.onchange=select;
 $('pet-adopt').onclick=()=>{
  const fresh=!roster.list[i];
  try{roster.namePet(i,name.value);}catch(e){note.textContent=e.message;return;}
  if(fresh){log('adopt',kinds[i],false);friends[i].react('stroke');}
  render(fresh?'以后就叫你'+roster.list[i].name+'啦。':'名字改好啦。');
 };
 $('pet-follow').onclick=()=>{
  roster.follow(roster.active===i?-1:i);
  render(roster.active===i?'出发吧，跟紧我哦。':'去玩吧，想你时再来找你。');
 };
 function care(j,feed,auto){
  if(!roster.care(j,feed)){render('小肚子已经吃饱啦。');return;}
  friends[j].react(feed?'feed':'stroke');
  log(feed?'feed':'stroke',kinds[j],auto);
  if(!auto)render(feed?'低头吃得好认真。':j===1?'歪着脑袋，想让你再摸摸。':'小耳朵轻轻动了一下。');
 }
 $('pet-feed').onclick=()=>care(i,true,false);
 $('pet-stroke').onclick=()=>care(i,false,false);
 sync();
 return {
  open(){panel.hidden=false;pick.selectedIndex=Math.max(0,roster.active);select();pick.focus();},
  auto(dt,actor){
   const nearby=friends.map((f,i)=>i).filter(i=>roster.list[i]&&friends[i].root.position.distanceTo(actor)<=1.8);
   if(!nearby.length)return '';
   const j=nearby.sort((a,b)=>roster.level(a)-roster.level(b))[0];
   nextCare+=dt;if(nextCare<40)return '';
   nextCare=-75;
   const feed=roster.level(j)<=65;
   care(j,feed,true);
   return roster.list[j].name+(feed?'，先吃一点，等会儿再走。':'，过来，让我摸摸你。');
  }
 };
}
