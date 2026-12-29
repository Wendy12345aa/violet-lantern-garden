import {stamp,writeLetter} from './bonds.js';
const key='violet-personality-v1';
export const interests=[
 ['花草拓印','做一本四季花笺',['courtyard','pavilion','cottage'],'有些花晒干会褪色。我想试试把花汁印在纸上，看看能留住几分春天。','第一张花笺的边缘有点歪。我反倒最喜欢那一角。'],
 ['收集声音','谱一首花海小曲',['swing','lake','lantern'],'秋千吱呀一声，湖水答一声。原来谱曲可以先不用琴。','我试着把水声和铃声哼在一起，最后一拍留给了风。'],
 ['试调花茶','写一页自己的茶谱',['courtyard','tea','pavilion'],'我总把茶泡得太浓。今天想少放一片花瓣，留一点清苦。','这回终于尝到了回甘。我在茶谱旁画了一颗小星星。'],
 ['画夜路图','给旧地图补上灯火',['lake','lantern','cottage'],'白天的地图上找不到灯光。我想画一张只有天黑才看得懂的。','最后一笔画的是家里的窗。那点暖黄，比路标好认多了。']
];
const reflections=[
 ['刚才捡到一片带露珠的叶子，叶脉像条小河。','书页要压得平，花瓣才不会卷起来。我得找本厚些的书。'],
 ['我试着数秋千的拍子，数到七就被鸟叫打乱了。','湖边的水声很轻，适合放在曲子快结束的地方。'],
 ['我想把花瓣分两次放，先闻香，再尝味道。','第一口茶有点涩。我想去藤荫里等它凉一凉。'],
 ['湖里那点光不知道是谁家的。我想给它画颗小星。','灯火在纸上晕开了，好像一颗小月亮。']
];
const sites={lake:'月光湖',pavilion:'紫藤亭',courtyard:'小庭院',swing:'花枝秋千',tea:'茶席',lantern:'灯笼树',cottage:'听风居'};
const keywords=[['lake',/湖|流星|晚霞|日落/],['tea',/茶/],['pavilion',/亭|听雨/],['swing',/秋千/],['lantern',/点灯|灯笼/],['cottage',/听风居|小屋/],['courtyard',/庭院|赏花|看花/]];
const times={any:'有空时',dawn:'清晨',day:'白天',sunset:'晚霞时',night:'夜里',rain:'下雨时',shower:'流星雨时'};
const names={spring:'春',summer:'夏',autumn:'秋',winter:'冬'};
const dateAfter=(d,n)=>{const next=new Date(d);next.setDate(next.getDate()+n);return stamp(next);};
export function personality(storage,now=()=>new Date()){
 let data={},busy=false,generation=0;
 try{data=JSON.parse(storage?.getItem(key))||{};}catch{}
 data.plans=Array.isArray(data.plans)?data.plans.filter(p=>p&&Object.hasOwn(sites,p.place)&&Object.hasOwn(times,p.when)&&typeof p.date==='string'):[];
 data.pages=Array.isArray(data.pages)?data.pages.filter(p=>p&&typeof p.day==='string'&&Array.isArray(p.events)&&p.events.every(e=>typeof e==='string')):[];
 if(!Number.isSafeInteger(data.step)||data.step<0)data.step=0;
 function save(){try{storage.setItem(key,JSON.stringify(data));}catch{}}
 function goal(){
  const index=Math.floor(data.step/3)%interests.length;
  const [hobby,title,path,idea,finish]=interests[index],part=data.step%3,place=path[part];
  return {hobby,title,path,part,place,idea:part?reflections[index][part-1]:idea,finish};
 }
 function note(ctx,text){
  const day=stamp(now());
  let page=data.pages.find(p=>p.day===day);
  if(page&&!text)return page;
  if(!page){
   const g=goal();
   page={day,season:ctx.season,events:[],idea:g.idea,title:g.title};
   data.pages.unshift(page);data.pages.length=Math.min(180,data.pages.length);
  }
  if(text&&!page.events.includes(text)){page.events.push(text);if(page.events.length>12)page.events.shift();}
  save();return page;
 }
 function due(p,ctx){
  return p.date<=stamp(now())&&(p.when==='any'||p.when===ctx.period||p.when==='rain'&&ctx.rain||p.when==='shower'&&ctx.shower);
 }
 function describe(p){return p.date+' · '+times[p.when]+'去'+sites[p.place];}
 function local(text,ctx){
  if(/取消约定|取消上次的约定|取消我们的约定/.test(text)){
   if(!data.plans.length)return '手记上还没有约定呢。';
   const p=data.plans.pop();save();return '好，去'+sites[p.place]+'的约定先划掉了。';
  }
  if(/有什么约定|约了什么|记得.{0,5}约定|约定是什么/.test(text))return data.plans.length?'我记着呢。'+data.plans.map(describe).join('，还有')+'。':'手记还空着。要约好明天一起喝茶吗？';
  if(/你.{0,4}(兴趣|爱好|最近在忙|想做什么|有什么目标)/.test(text))return '最近迷上了'+goal().hobby+'，想'+goal().title+'。'+goal().idea;
  if(/不去|不要|不想|别去|取消|不约|算了|不一起|不打算|不能/.test(text))return '';
  const place=keywords.find(([,re])=>re.test(text))?.[0];if(!place)return '';
  if(!/后天|明天|明早|明晚|今晚|下次|约定|约好|说好了|改天/.test(text)||!/约好|约定|说好|去|一起|陪我|我们|看|喝茶|赏花|听雨|荡秋千/.test(text))return '';
  const when=/流星/.test(text)?'shower':/雨/.test(text)?'rain':/晚霞|傍晚|日落/.test(text)?'sunset':/清晨|明早|早上/.test(text)?'dawn':/晚上|夜|今晚|明晚/.test(text)?'night':/白天|午后|下午/.test(text)?'day':'any';
  const date=dateAfter(now(),/后天/.test(text)?2:/明天|明早|明晚/.test(text)?1:0);
  if(data.plans.some(p=>p.place===place&&p.when===when&&p.date===date))return '已经记在手记里啦。';
  if(data.plans.length>=5)return '已经有五个约定啦，先去手记里看看吧。';
  const plan={place,when,date};data.plans.push(plan);note(ctx,'约好了'+describe(plan)+'。');
  return '说好啦，'+describe(plan)+'。我写在手记里了。';
 }
 function arrive(place,manual,ctx){
  if(!sites[place])return;
  const g=goal(),plan=manual&&data.plans.find(p=>p.place===place&&due(p,ctx));
  if(plan)data.plans.splice(data.plans.indexOf(plan),1);
  const advanced=place===g.place;
  if(advanced)data.step++;
  const ending=advanced&&g.part===2?g.finish:'';
  note(ctx,(plan?'我们赴约去了':manual?'我们一起去了':'我去了')+sites[place]+'。'+ending);
  return plan?'说好的'+sites[place]+'，我们真的一起来了。':ending;
 }
 function body(p){
  const extra=p.events.join('');
  return (p.ai||((names[p.season]||'花')+'日随记。'+p.idea))+(extra?'\n\n'+extra:'');
 }
 async function evening(endpoint,ctx,request){
  const d=now(),day=stamp(d);
  if(busy||data.auto===false||data.tried===day)return;
  const p=data.pages.find(p=>!p.attempt&&p.day===(d.getHours()>=21?day:dateAfter(d,-1)));
  if(!p)return;
  const version=generation;
  busy=true;data.tried=day;p.attempt=true;save();
  try{
   const message='写一则紫灯自己的睡前日记，第一人称约六十字，只写正文，不称呼读者。只据以下事实，不虚构同行。心愿：'+p.title+'。'+(p.events.length?p.events.slice(-4).join(''):p.idea);
   const line=await writeLetter(endpoint,message,{season:p.season,period:'night',place:'cottage'},request);
   if(generation===version){p.ai=line;save();}
  }catch{}finally{busy=false;}
 }
 return {goal,local,note,arrive,describe,body,evening,
  due:ctx=>data.plans.find(p=>due(p,ctx)),matches:due,
  get data(){return data;},
  cancel(i){data.plans.splice(i,1);save();},
  toggle(v){data.auto=v;generation++;save();},
  pause(){generation++;},
  clear(){generation++;data.plans=[];data.pages=[];data.step=0;save();}
 };
}
export function bindInnerBook(person,enabled,context,go){
 const $=id=>document.getElementById(id);
 const add=(parent,tag,text)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
 const jump=(parent,place)=>{const b=add(parent,'button','同行');b.onclick=()=>go(place);};
 function render(){
  $('inner-pages').dataset.count=String(person.data.pages.filter(p=>p.ai).length);
  const g=person.goal(),box=$('inner-plan'),pages=$('inner-pages');
  box.replaceChildren();pages.replaceChildren();
  $('night-writing').checked=person.data.auto!==false;
  if(!enabled()){add(box,'p','私藏记忆已关闭，暂停记录和提醒。');return;}
  add(box,'strong',g.hobby+' · '+g.title);
  add(box,'p',g.idea);
  add(box,'small',g.path.map((id,i)=>(i<g.part?'✓ ':i===g.part?'→ ':'')+sites[id]).join('　'));
  jump(box,g.place);
  add(box,'h4','说好的事');
  if(!person.data.plans.length)add(box,'p','试着在聊天里说「我们明晚一起去湖边」或「约好下次一起喝茶」。');
  person.data.plans.forEach((p,i)=>{
   const row=add(box,'div',person.describe(p));
   if(person.matches(p,context()))jump(row,p.place);
   add(row,'button','取消').onclick=()=>{person.cancel(i);render();};
  });
  for(const p of person.data.pages){
   const entry=add(pages,'details','');entry.open=p===person.data.pages[0];
   add(entry,'summary',p.day+' · '+(p.ai?'AI 日记':'本地手记'));
   add(entry,'p',person.body(p));
  }
 }
 $('night-writing').onchange=e=>person.toggle(e.target.checked);
 return render;
}
