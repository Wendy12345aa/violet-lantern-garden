const key='violet-life-log-v1';
const periods={dawn:'清晨',day:'白昼',sunset:'晚霞',night:'夜晚'};
const actions={craft:'一起做了一件手作',handmade:'收到了你亲手做的礼物',adopt:'迎来新的小伙伴',feed:'给小伙伴添了食物',stroke:'轻轻摸了摸小伙伴',harvest:'和你一起收下花圃里盛开的花',
 morning:'起床推开窗，去院里看晨露',garden:'给窗边的花换了水',reading:'泡了一杯茶，在窗下读书',
 evening:'沿湖边散步看晚霞',lamps:'点起窗灯，等你回来',sleep:'收好书卷，熄灯休息',present:'送给你一朵当季花',
gift:'把你送的花插进青瓷瓶',room:'走进听风居',
 walk:'沿着花径散步',flowers:'停下来欣赏花丛',sleeve:'整理了衣袖',view:'停下来眺望远山',
 pavilion:'在紫藤亭坐下歇脚',lake:'在月光湖边看水波',lantern:'点亮了树上的灯笼',
 cottage:'点亮了听风居的窗灯',tea:'在小院捧起一杯热茶',swing:'坐上花枝秋千',courtyard:'在庭院里赏花'
};
const preference={
 dawn:['courtyard','lake','pavilion'],day:['swing','tea','courtyard'],
 sunset:['lake','tea','lantern'],night:['lantern','cottage','lake']
};

// A wish becomes a diary entry only after Violet actually arrives.
const habits={
 reading:['tea','读了几页书，正好去院子里喝口茶。',24],
 sleep:['pavilion','夜深了，想在藤荫里闭目歇一会儿。',38],
 rest:['pavilion','走得有点累了，想在藤荫下歇歇脚。',26],
 rain:['pavilion','亭檐下听雨，像有人在轻轻敲鼓。',21],
 gift:['cottage','我把窗灯点亮了，正好照着你送的花。',10],
 warm:['tea','手指有点凉，捧一杯热茶刚刚好。',18],
 dawn:['courtyard','趁露珠还在，来看看今早开的花。',10],
 play:['swing','今天想荡高一点，看看屋顶那边。',17],
 tea:['tea','给你留了一杯，陪我坐坐吧。',16],
 sunset:['lake','晚霞落到水里了，再看一会儿吧。',13],
 dusk:['lantern','天黑了，先给回家的路点盏灯。',10],
 home:['cottage','窗灯亮了，今晚就慢慢走回去吧。',12],
 calm:['lake','想安静一会儿，看看水纹散开。',14]
};
export function wishes({energy,weather,period,season,mood,delighted,routine}){
 if(weather==='rain')return ['rain'];
 if(energy<45)return ['rest','tea'];
 const plans=[];
 if(delighted)plans.push('gift');
 if(season==='winter')plans.push('warm');
 if(mood<70)plans.push('calm');
 if(['reading','sleep'].includes(routine))plans.push(routine);
 if(period==='day')plans.push(mood>=76?'play':'tea');
 else if(period==='night')plans.push('dusk','home');
 else plans.push(period);
 return plans;
}
export function thought(id){return Object.hasOwn(habits,id)?habits[id][1]:'';}

// Prefer nearby activities without confining Violet to the nearest landmark.
export function chooseActivity(places,actor,state,recent=[],random=Math.random){
 const {period,weather,energy,mood,season}=state;
 const tired=energy<45,rain=weather==='rain';
 if(rain&&!tired)return places.find(p=>p.id==='pavilion')||places.find(p=>p.id==='cottage')||places[0];
 const pool=places.filter(p=>p.id!==recent[0]&&
  (!(rain||tired)||['pavilion','cottage','tea'].includes(p.id))&&
  (!tired||p.seat));
 const options=pool.length?pool:places;
 const weights=options.map(p=>{
  const distance=Math.hypot(actor.x-p.dock[0],actor.z-p.dock[2]);
  const rank=preference[period].indexOf(p.id);
  let score=rank<0?1:5-rank;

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
 const recent=entries.filter(e=>e.source==='自主'&&e.id!=='gift'&&Object.hasOwn(actions,e.id)&&!['walk','flowers','sleeve','view'].includes(e.id)).slice(0,3).map(e=>e.id);
 function record(id,period,source='自主',habit,at=now()){
  if(!Object.hasOwn(actions,id))return;

  if(entries[0]?.id===id&&entries[0].source===source&&at-entries[0].at<60000)return;
  entries.unshift({id,at,period,source,habit});entries.length=Math.min(40,entries.length);revision++;
  try{storage?.setItem(key,JSON.stringify(entries));}catch{}
 }
 function arrive(id,period,source,habit){
  record(id,period,source,habit);
  if(source==='自主'){recent.unshift(id);recent.length=Math.min(recent.length,3);}
 }
 function next(dt,places,actor,state){
  remaining-=dt;
  if(remaining>0)return null;
  remaining=32+random()*20;
  if(state.personal&&state.weather!=='rain'&&state.energy>=45&&state.personal!==recent[0]&&random()<.46){
   const destination=places.find(p=>p.id===state.personal);
   if(destination)return destination;
  }
  for(const habit of wishes(state)){
   const plan=habits[habit];
   if(!plan||entries.some(e=>e.habit===habit&&now()-e.at<600000))continue;
   const place=places.find(p=>p.id===plan[0]);
   if(place&&(place.id!==recent[0]||habit==='rain'))return {...place,habit,stay:plan[2]};
  }
  if(state.weather==='rain'&&state.energy>=45&&recent[0]==='pavilion'){
   const shelter=places.find(p=>p.id==='cottage');
   if(shelter)return shelter;
  }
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
   text.textContent=actions[e.id]+(thought(e.habit)?'。「'+thought(e.habit)+'」':'');
   const note=document.createElement('small');
   note.textContent=periods[e.period]+' · '+e.source;
   row.append(time,text,note);list.append(row);
  }
 }
 return {next,record,arrive,render,restart(){remaining=10+random()*6;}};
}
