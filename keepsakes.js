import {flora,flowerName} from './herbarium.js';

const key='violet-keepsakes-v1';
const seasons={spring:'春日',summer:'夏日',autumn:'秋日',winter:'冬日'};
const times={day:'白天',night:'夜晚',sunset:'晚霞时分',dawn:'清晨'};
const sites={lake:'月光湖',lantern:'灯笼树',cottage:'听风居',tea:'花间茶席',courtyard:'小庭院',swing:'花枝秋千',pavilion:'紫藤亭',meadow:'花海'};
const interests={
 flower:flora.map(flowerName),season:['春天','夏天','秋天','冬天'],
 place:Object.values(sites),view:['下雨天','雨天','晴天','雨声','雾天','雪天','晚霞','清晨','夜晚','萤火虫','蝴蝶']
};
const titles={name:'称呼',flower:'偏爱的花',season:'喜欢的季节',place:'喜欢的地方',view:'喜欢的景色'};
const moments={gift:'一花一信',photo:'留住光影',sunset:'水中晚霞',moon:'湖畔月色',rain:'檐下听雨',tea:'围坐品茶',light:'为你点灯',swing:'风里的秋千'};
const valid=(k,v)=>typeof v==='string'&&(k==='name'?/^[\p{L}·]{1,10}$/u.test(v):Object.hasOwn(interests,k)&&interests[k].includes(v));
export function keepsakes(storage,now=Date.now){
 const facts={},cards=[];
 let enabled=true,persistent=true,lastRecall=-Infinity;
 try{
  const old=JSON.parse(storage?.getItem(key)||'{}');
  enabled=old.enabled!==false;
  for(const [k,v] of Object.entries(old.facts||{}))if(valid(k,v))facts[k]=v;
  for(const c of old.cards||[])if(c&&Object.hasOwn(moments,c.id)&&typeof c.line==='string'&&c.line.length<80&&Number.isFinite(c.at)&&Number.isFinite(new Date(c.at).getTime())&&cards.length<16)cards.push(c);
 }catch{}
 function save(){
  try{storage.setItem(key,JSON.stringify({enabled,facts,cards}));persistent=true;}
  catch{persistent=false;}
 }
 function record(id,ctx,color){
  if(!enabled)return;
  const {season,period,place}=ctx;
  const where=sites[place]||'花海',flower=flowerName(color);
  const line={
   gift:'你在'+where+'送了我一朵'+flower+'，我把它插进了青瓷瓶。',
   photo:'我们在'+where+'留过一张照片。',
   sunset:'我们在月光湖边，一起看晚霞落进水里。',
   moon:'那晚，我们一起在月光湖边看月色。',
   rain:'我们在紫藤亭里躲雨，听雨点落在檐上。',
   tea:'我们在花间茶席坐下来，一起喝茶。',
   light:'我们一起点亮了灯笼树。',swing:'我们一起去过花枝秋千。'
  }[id];
  const token=[id,season,id==='gift'?flower:id==='photo'?place:''].join('/');
  if(!Object.hasOwn(moments,id)||cards.some(c=>c.token===token))return;
  cards.unshift({token,id,line,season,period,place,at:now()});cards.length=Math.min(cards.length,16);save();
 }
 function relevant(message,ctx){
  return cards.find(c=>message.includes(sites[c.place])||message.includes('花')&&c.id==='gift'||message.includes('照片')&&c.id==='photo')||
   cards.find(c=>c.place===ctx.place&&c.season===ctx.season)||cards[0];
 }
 function local(message,ctx){
  if(!enabled)return '';
  const text=message.trim().replace(/[。！!]+$/u,'');
  const name=text.match(/^(?:以后)?(?:请)?(?:叫我|喊我|称呼我)([\p{L}·]{1,10})$/u);
  if(name&&valid('name',name[1])&&!/[吗呢吧呀]$/.test(name[1])){
   facts.name=name[1];save();return '好呀，'+facts.name+'。以后就这样叫你。';
  }
  const like=text.match(/^(?:请记住[，,：:]?)?我(?:最|很)?喜欢(.+)$/u);
  if(like)for(const [k,items] of Object.entries(interests))if(items.includes(like[1])){
   facts[k]=like[1];save();return '原来你喜欢'+like[1]+'，我记下了。';
  }
  if(/^(?:你还记得)?我(?:最)?喜欢(?:什么|哪种花|哪个季节|哪里)(?:吗)?[？?]?$/.test(text)){
   const kind=text.includes('花')?'flower':text.includes('季节')?'season':text.includes('哪里')?'place':null;
   const likes=Object.entries(facts).filter(([k])=>k!=='name'&&(!kind||k===kind)).map(([,v])=>v);
   return likes.length?'我记得，你喜欢'+likes.join('、')+'。':'这件事我还不知道，愿意告诉我吗？';
  }
  if(/^(你还记得我叫什么吗|我叫什么)[？?]?$/.test(text))return facts.name?'当然，'+facts.name+'。':'你想让我怎么称呼你呢？';
  if(/^(你)?还记得(我们|我|什么|我们的回忆)?吗[？?]?$/.test(text)){
   const card=relevant(text,ctx);
   const liked=Object.entries(facts).find(([k])=>k!=='name');
   return (facts.name?facts.name+'，':'')+(card?.line||(liked?'我记得你喜欢'+liked[1]+'。':facts.name?'我记得你让我这样叫你。':'陪我走一段，留点新的回忆吧。'));
  }
  return '';
 }
 function enrich(message,ctx){
  if(!enabled)return message;
  const parts=[];
  if(facts.name)parts.push('称呼对方为'+facts.name);
  const liked=Object.entries(facts).filter(([k])=>k!=='name').map(([,v])=>v);
  if(liked.length)parts.push('对方喜欢'+liked.join('、'));
  const card=relevant(message,ctx);
  if(card)parts.push('紫灯的回忆：'+card.line);
  let result=message;
  for(const part of parts){
   const extra='\n【'+part+'】';
   if(result.length+extra.length<=200)result+=extra;
  }
  return result;
 }
 function render(onForget){
  const el=id=>document.getElementById(id),list=el('keepsake-list');
  list.replaceChildren();
  el('remember-on').checked=enabled;
  el('keepsake-title').textContent=cards.length+' 段回忆';
  el('keepsake-state').textContent=!persistent?'无法保存，当前改动仅本次有效。':enabled?'':'记忆已暂停，不再新增或引用。';
  function row(label,line,remove){
   const li=document.createElement('li'),title=document.createElement('strong'),note=document.createElement('span'),btn=document.createElement('button');
   title.textContent=label;note.textContent=line;btn.textContent='忘记';btn.type='button';
   btn.setAttribute('aria-label','忘记'+label+line);
   btn.onclick=()=>{remove();save();onForget();render(onForget);};
   li.append(title,btn,note);list.append(li);
  }
  for(const [k,v] of Object.entries(facts))row(titles[k],v,()=>delete facts[k]);
  for(const c of cards)row(moments[c.id]+' · '+new Date(c.at).toLocaleDateString('zh-CN')+' · '+seasons[c.season]+times[c.period],c.line,()=>cards.splice(cards.indexOf(c),1));
 }
 function revisit(place){
  if(!enabled||now()-lastRecall<180000)return '';
  const past=cards.find(c=>c.place===place&&now()-c.at>=300000);
  if(!past)return '';
  lastRecall=now();
  return (facts.name?facts.name+'，':'')+'还记得吗？'+past.line;
 }
 return {record,render,local,enrich,revisit,get enabled(){return enabled;},get persistent(){return persistent;},
  toggle(on){enabled=on;save();},
  greeting(){return enabled&&facts.name?facts.name+'，你来了。今天想去哪儿走走？':'';},
  clear(){cards.length=0;for(const k of Object.keys(facts))delete facts[k];save();}
 };
}
