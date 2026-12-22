const key='violet-life-log-v1';
const periods={dawn:'清晨',day:'白昼',sunset:'晚霞',night:'夜晚'};
const actions={room:'走进听风居',
 walk:'沿着花径散步',flowers:'停下来欣赏花丛',sleeve:'整理了衣袖',view:'停下来眺望远山',
 pavilion:'在紫藤亭坐下歇脚',lake:'在月光湖边看水波',lantern:'点亮了树上的灯笼',
 cottage:'点亮了听风居的窗灯',tea:'在小院捧起一杯热茶',swing:'坐上花枝秋千',courtyard:'在庭院里赏花'
};
const preference={
 dawn:['courtyard','lake','pavilion'],day:['swing','tea','courtyard'],
 sunset:['lake','tea','lantern'],night:['lantern','cottage','lake']
};

// Prefer nearby activities without confining Violet to the nearest landmark.
export function chooseActivity(places,actor,state,recent=[],random=Math.random){
 const {period,weather,energy,mood,season}=state;
 const tired=energy<45,rain=weather==='rain';
 const pool=places.filter(p=>p.id!==recent[0]&&
  (!(rain||tired)||['pavilion','cottage','tea'].includes(p.id))&&
  (!tired||p.seat));
 const options=pool.length?pool:places;
 const weights=options.map(p=>{
  const distance=Math.hypot(actor.x-p.dock[0],actor.z-p.dock[2]);
  const rank=preference[period].indexOf(p.id);
  let score=rank<0?1:5-rank;
  if(rain&&p.id==='pavilion')score+=12;
  if(mood>=75&&p.id==='swing')score+=3;
  if(mood<70&&p.id==='tea')score+=4;
  if(season==='spring'&&p.id==='courtyard')score+=2;
  if(season==='winter'&&p.id==='tea')score+=5;
  return score*(recent.includes(p.id)?.22:1)/(1+distance*.19);
 });
 let ticket=random()*weights.reduce((sum,n)=>sum+n,0);
 return options.find((_,i)=>(ticket-=weights[i])<=0)||options.at(-1);
}

export function createDailyLife(storage,{random=Math.random,now=Date.now}={}){
 let entries=[],remaining=12+random()*6,revision=0;
 try{
  const saved=JSON.parse(storage?.getItem(key));
  if(Array.isArray(saved))entries=saved.filter(e=>e&&Object.hasOwn(actions,e.id)&&Object.hasOwn(periods,e.period)&&Number.isFinite(new Date(e.at).getTime())).slice(0,40);
 }catch{}
 const recent=entries.filter(e=>e.source==='自主'&&Object.hasOwn(actions,e.id)&&!['walk','flowers','sleeve','view'].includes(e.id)).slice(0,3).map(e=>e.id);
 function record(id,period,source='自主'){
  if(!Object.hasOwn(actions,id))return;
  const at=now();
  if(entries[0]?.id===id&&entries[0].source===source&&at-entries[0].at<60000)return;
  entries.unshift({id,at,period,source});entries.length=Math.min(40,entries.length);revision++;
  try{storage?.setItem(key,JSON.stringify(entries));}catch{}
 }
 function arrive(id,period,source){
  record(id,period,source);
  if(source==='自主'){recent.unshift(id);recent.length=Math.min(recent.length,3);}
 }
 function next(dt,places,actor,state){
  remaining-=dt;
  if(remaining>0)return null;
  remaining=32+random()*20;
  return chooseActivity(places,actor,state,recent,random);
 }
 let rendered=-1;
 function render(status){
  const current=document.getElementById('life-now');
  if(status!==current.textContent)current.textContent=status;
  if(rendered===revision)return;
  rendered=revision;
  const list=document.getElementById('life-log');
  list.replaceChildren();
  document.getElementById('life-empty').hidden=entries.length>0;
  for(const e of entries){
   const row=document.createElement('li'),time=document.createElement('time'),text=document.createElement('span');
   const date=new Date(e.at);
   time.dateTime=date.toISOString();
   time.textContent=date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
   text.textContent=actions[e.id];
   const note=document.createElement('small');
   note.textContent=periods[e.period]+' · '+e.source;
   row.append(time,text,note);list.append(row);
  }
 }
 return {next,record,arrive,render,restart(){remaining=10+random()*6;}};
}
