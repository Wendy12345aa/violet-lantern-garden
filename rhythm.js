const key='violet-rhythm-v1';
const plans=[
 [5,'dawn','courtyard','去院子里看晨露','早呀，花瓣上还有露珠呢。','morning'],
 [8,'day','swing','去坐花枝秋千','早上好，今天也来花间走走吧。','garden'],
 [12,'day','tea','在小院喝茶','午后好，茶刚好不烫了。','reading'],
 [17,'sunset','lake','去湖边看晚霞','快看，湖面被染成了桃红色。','evening'],
 [19,'night','lantern','一起点灯','晚上好，我留了一盏灯给你。','lamps'],
 [22,'night','pavilion','在亭子里歇脚','夜深啦，陪我安静坐一会儿吧。','sleep']
];
export function schedule(date){
 const [,period,place,wish,hello,event]=plans.findLast(([h])=>date.getHours()>=h)||plans.at(-1);
 return {period,place,wish,hello,event};
}
function day(d){return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');}
export function rhythm(storage,log,now=()=>new Date()){
 let state={},away=0;
 try{state=JSON.parse(storage?.getItem(key))||{};}catch{}
 function save(){try{storage?.setItem(key,JSON.stringify(state));}catch{}}
 function mark(){state.last=+now();save();}
 function resume(){
  const d=now(),last=Number(state.last);
  away=last>0?Math.max(0,d-last):0;
  if(away>=1800000){
   const events=[];
   for(const offset of [1,0])for(const [hour,period,,,,event] of plans){
    const at=+new Date(d.getFullYear(),d.getMonth(),d.getDate()-offset,hour);
    if(at>last&&at<=+d)events.push([event,period,at]);
   }
   for(const [event,period,at] of events.slice(-3))log.record(event,period,'离线推演',null,at);
  }
  mark();return away;
 }
 function wish(){
  const d=now();
  if(state.day!==day(d)||!plans.some(p=>p[2]===state.place)){
   const index=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)%plans.length;
   state.day=day(d);state.place=plans[index][2];state.done=false;save();
  }
  const plan=plans.find(p=>p[2]===state.place);
  return {place:plan[2],title:plan[3].replace('看晨露','赏花').replace('看晚霞','看水波'),done:state.done};
 }
 return {resume,mark,wish,
  gift(){state.given=+now();save();},
  greeting(flower,realtime=true){
   const d=now(),y=new Date(d);y.setDate(y.getDate()-1);
   if(away>=86400000*3)return '好久不见，走过熟悉的花径时，我总会想起你。';
   if(flower&&day(new Date(state.given))===day(y))return '昨天你送的「'+flower+'」还在窗边，陪我回去看看吧。';
   return realtime&&away>=1800000?schedule(d).hello:'';
  },
  complete(place){
   const w=wish();if(w.done||place!==w.place)return false;
   state.done=true;save();return true;
  }
 };
}
