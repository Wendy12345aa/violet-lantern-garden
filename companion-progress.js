const rewardPlaces=['pavilion','lake','lantern','cottage','courtyard','swing','tea'];
const storedRewards=new Set(['handmade','reply','walk',...rewardPlaces.map(id=>'place:'+id)]);
const KEY='violet-companion-progress-v1',CAP=12;
export const BOND_STAGES=[{at:0,name:'初识'},{at:10,name:'熟悉'},{at:25,name:'亲近'},{at:50,name:'知己'},{at:80,name:'相伴'}];
export const MEMORY_DEFINITIONS={
 walk:{title:'花间同行',text:'第一次一起走过两分钟的花路。'},winter:{title:'初雪相伴',text:'一起在冬日花海停留了一分钟。'},
 sunset:{title:'湖边晚霞',text:'一起看过落在湖面上的晚霞。'},moon:{title:'月光入水',text:'一起在夜里的湖边停步。'},
 rest:{title:'紫藤小憩',text:'一起在紫藤亭坐了一会儿。'},lantern:{title:'为你点灯',text:'一起点亮了灯笼树。'},
 photo:{title:'留住这一刻',text:'保存了第一张花海照片。'},quiet:{title:'不用说话',text:'安静地陪伴，也是一起度过的时间。'}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),number=(v,def=0)=>Number.isFinite(Number(v))?Number(v):def;
function dayOf(time){const d=new Date(time);return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;}
export function createCompanionProgress(storage,{now=Date.now,onMemory=()=>{},onReward=()=>{},onUnlock=()=>{}}={}){
 let data={bond:0,mood:72,energy:82,day:dayOf(now()),earned:0,memories:[],rewards:{}},walk=0,snow=0,rest=0,shore=0,shorePeriod='',quiet=0,saveAt=0;
 try{const old=JSON.parse(storage?.getItem(KEY));if(old){data.bond=clamp(number(old.bond),0,100);data.mood=clamp(number(old.mood,72),0,100);data.energy=clamp(number(old.energy,82),25,100);data.day=typeof old.day==='string'?old.day:data.day;data.earned=clamp(number(old.earned),0,CAP);data.memories=Array.isArray(old.memories)?old.memories.filter(m=>MEMORY_DEFINITIONS[m.id]&&Number.isFinite(m.at)).slice(0,8).map(m=>({id:m.id,at:m.at,...(typeof m.photo==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.photo)&&m.photo.length<100000?{photo:m.photo}:{})})):[];for(const [key,value] of Object.entries(old.rewards||{}))if(storedRewards.has(key)&&Number.isFinite(value))data.rewards[key]=value;}}catch{}
 let joy=0;
 const save=()=>{try{storage?.setItem(KEY,JSON.stringify(data));}catch{}};
 function newDay(){if(data.day!==dayOf(now())){data.day=dayOf(now());data.earned=0;}}
 function reward(key,points,cooldown=0){newDay();if(data.rewards[key]!=null&&now()-data.rewards[key]<cooldown)return 0;data.rewards[key]=now();const before=data.bond,gained=Math.min(points,CAP-data.earned,100-data.bond);data.bond+=gained;data.earned+=gained;save();if(gained>0)onReward({reason:key,points:gained,bond:data.bond});for(const stage of BOND_STAGES)if(before<stage.at&&data.bond>=stage.at)onUnlock({...stage});return gained;}
 function collect(id,photo){if(!MEMORY_DEFINITIONS[id])return false;const existing=data.memories.find(m=>m.id===id);if(existing){if(photo&&!existing.photo){existing.photo=photo;save();}return false;}const entry={id,at:now(),...(photo?{photo}:{})};data.memories.push(entry);reward('memory:'+id,2);save();onMemory({...entry,...MEMORY_DEFINITIONS[id]});return true;}
 return {
  receiveHandmade(favorite){
   joy=favorite?150:65;
   data.mood=clamp(data.mood+(favorite?12:5),0,100);
   reward('handmade',favorite?3:1,600000);save();
  },
  receiveFlower(){
   joy=100;
   data.mood=Math.max(86,data.mood);
   save();
  },
  update(dt,c){dt=clamp(number(dt),0,.25);if(!dt)return;newDay();
   data.energy=clamp(data.energy+dt*(c.resting?.4:c.moving?(c.running?-.13:-.022):.065),25,100);
   joy=Math.max(0,joy-dt);
   const target=joy>0?89:c.quiet||c.resting?(c.activity==='tea'?90:84):
    c.activity==='swing'?92:c.activity==='lake'?81:c.indoors?82:data.energy<45?66:c.weather==='rain'?62:c.weather==='mist'?67:c.moving?78:72;
   data.mood+= (target-data.mood)*(1-Math.exp(-dt/25));
   if(c.moving){walk+=dt;saveAt+=dt;if(walk>=120)collect('walk');if(saveAt>=90){reward('walk',1,80000);saveAt=0;}}
   snow=c.season==='winter'?snow+dt:0;if(snow>=60)collect('winter');
   rest=c.resting?rest+dt:0;if(rest>=6)collect('rest');
   const lake=c.place==='lake'&&['sunset','night'].includes(c.period);if(shorePeriod!==c.period)shore=0;shorePeriod=c.period;shore=lake?shore+dt:0;if(shore>=5)collect(c.period==='night'?'moon':'sunset');
   quiet=c.quiet?quiet+dt:0;if(quiet>=30)collect('quiet');
   this._elapsed=(this._elapsed||0)+dt;if(this._elapsed>=30){this._elapsed=0;save();}
  },
  reply(){if(data.rewards.reply!=null&&now()-data.rewards.reply<60000)return 0;data.mood=clamp(data.mood+2,0,100);return reward('reply',1,60000);},
  visit(place){if(!rewardPlaces.includes(place))return 0;if(place==='lantern')collect('lantern');return reward('place:'+place,2,1200000);},
  photo(thumbnail){return collect('photo',typeof thumbnail==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(thumbnail)&&thumbnail.length<100000?thumbnail:undefined);},
  snapshot(){newDay();const stage=[...BOND_STAGES].reverse().find(s=>data.bond>=s.at),next=BOND_STAGES.find(s=>s.at>data.bond);return {bond:data.bond,mood:Math.round(data.mood),energy:Math.round(data.energy),stage:stage.name,next:next?{...next}:null,earned:data.earned,dailyCap:CAP,quietUnlocked:data.bond>=10,storyUnlocked:data.bond>=25,waveUnlocked:data.bond>=50,memories:data.memories.map(m=>({...m,...MEMORY_DEFINITIONS[m.id]})),activity:{walking:Math.min(walk,120),winter:Math.min(snow,60),resting:Math.min(rest,6),shore:Math.min(shore,5),quiet:Math.min(quiet,30)},delighted:joy>0,moodName:data.energy<45?'有些疲倦':joy>0?'满心欢喜':data.mood>=80?'安心':data.mood>=73?'愉快':'安静'};},
  lines(){const s=this.snapshot();return [s.bond>=25?'老朋友，今天也想和你多待一会儿。':s.bond>=10?'和你一起走路，已经越来越习惯了。':'我们还可以慢慢认识。',s.energy<42?'我想在亭子里歇一会儿，再陪你走。':s.moodName==='安心'?'这样安安静静待在一起，我很安心。':'今天还想往哪边走？'];},
  save
 };
}
