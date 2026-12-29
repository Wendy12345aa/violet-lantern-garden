import {BOND_STAGES} from './companion-progress.js?rev=habits';
const chapters=[
 ['没写完的路牌','你第一次来时，花径口那块木牌还空着。\n\n我蹲在那里描了半天，只写下一个「往」字。你从身后问我，往哪儿呢？\n\n我把沾了墨的手藏进袖子，指了指那盏紫灯。其实我也刚搬来。'],
 ['镜片里的小字','你问我为什么总戴着这片蓝玻璃。我把它取下来，搁在那张旧地图上。\n\n蓝光一照，纸背竟浮出一条细细的线，从亭子绕到湖边。线的尽头，画着一扇窗。\n\n「明天带一支笔吧。」我说，「万一又迷路，咱们自己画。」'],
 ['沉在湖里的窗','我们绕着湖走了两圈，什么屋子也没找到。天色暗下来，水中央忽然亮起一扇金色的窗。\n\n你一回头就笑了。原来是听风居的倒影。\n\n那张地图是外婆留给我的。我一直以为，她要我去很远的地方。'],
 ['灯芯里的一封信','给紫灯换灯芯的时候，一小卷纸从铜座里滚了出来。外婆的字很小，我借着镜片才读清楚。\n\n「一个人走过的路容易忘。有人陪你走第二遍，记得替我添在图上。」\n\n我摊开地图。你画的小桥歪得厉害，我却一笔也舍不得改。'],
 ['往我们家','今天我又把那块木牌翻了出来。「往」字旁边，正好还够写三个字。\n\n你扶着木牌，我一笔一画写下「我们家」。收笔时风一吹，落了一朵小花，粘在还没干的墨里。\n\n就让它留在那儿吧。以后你走到这里，一眼就能认出回家的路。']
];
const key='violet-letters-v1';
export const stamp=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function together(start,day){
 const n=Math.round((Date.parse(day)-Date.parse(start))/86400000);
 const years=+day.slice(0,4)-+start.slice(0,4);
 const anniversary=years>0&&(start.slice(5)===day.slice(5)||start.endsWith('02-29')&&day.endsWith('02-28')&&new Date(Date.parse(day)+86400000).getUTCDate()===1);
 const days=n+1;
 const title=anniversary?'相识 '+years+' 周年':[7,30,100,200,300].includes(days)?'同行 '+days+' 天':'';
 return {days,title};
}
export async function writeLetter(endpoint,message,context,request=fetch){
 const res=await request(new URL('/chat',endpoint),{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
  signal:AbortSignal.timeout(30000),body:JSON.stringify({message:message.slice(0,200),history:[],context})});
 if(!res.ok)throw Error();
 const {reply}=await res.json();
 if(typeof reply!=='string'||!reply.trim()||reply.length>160)throw Error();
 return reply.trim();
}
export function bindBonds(storage,progress,keeps,endpoint,context){
 const $=id=>document.getElementById(id);
 const today=()=>stamp(new Date());
 const diary=$('bond-stories'),mail=$('mail-list'),send=$('mail-send'),note=$('mail-note'),date=$('first-day');
 let data={},busy=false,failed=false,rendered='';
 try{data=JSON.parse(storage?.getItem(key))||{};}catch{}
 if(!Array.isArray(data.cards))data.cards=[];
 if(!Array.isArray(data.letters))data.letters=[];
 const earliest=progress.snapshot().memories.map(m=>m.at).filter(Number.isFinite);
 if(!/^\d{4}-\d\d-\d\d$/.test(data.start)||!Number.isFinite(Date.parse(data.start))){
  data.start=stamp(new Date(Math.min(Date.now(),...earliest)));data.estimated=true;
 }
 function save(){try{storage.setItem(key,JSON.stringify(data));}catch{failed=true;}}
 save();
 function add(parent,tag,text){
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
 }
 function celebrate(){
  const day=today(),{title}=together(data.start,day);
  if(title&&!data.cards.some(c=>c.day===day)){
   data.cards.unshift({day,title});save();return title;
  }
 }
 function render(){
  celebrate();
  const day=today(),state=progress.snapshot(),{days,title}=together(data.start,day);
  date.max=day;if(document.activeElement!==date)date.value=data.start;
  $('bond-age').textContent=(title?'✧ '+title+' · ':'')+'相识第 '+days+' 天';
  $('date-note').textContent=data.estimated?'按最早回忆或今天估算，可修改':'初遇日';
  $('bond-road').textContent=state.stage+' · '+state.bond+(state.next?'　再积累 '+(state.next.at-state.bond)+' 点解锁「'+state.next.name+'」':'　全篇已解锁');
  const signature=state.stage+day+data.start+data.letters.length+'/'+data.cards.length;
  if(signature!==rendered){
   rendered=signature;diary.replaceChildren();mail.replaceChildren();
   BOND_STAGES.forEach(({at,name},i)=>{
    const [heading,story]=chapters[i];
    if(state.bond<at){add(diary,'small',name+' · '+heading+'　亲密 '+at+' 解锁');return;}
    const entry=add(diary,'details','');
    add(entry,'summary',name+' · '+heading);add(entry,'p',story);entry.open=state.stage===name;
   });
   for(const milestone of data.cards){
    const card=add(mail,'article','');
    add(card,'strong',milestone.day+' · '+milestone.title);
    add(card,'p',milestone.title.includes('周年')?'去年这一天的花已经压平了，颜色却留了下来。今年我特意空出一页，等你来挑一朵。':'今天我把两片花瓣夹在地图里，一片留给初见那天，一片留给今天。等你来，我们再添一段路。');
   }
   data.letters.forEach((letter,i)=>{
    const entry=add(mail,'details','');entry.open=i===0;
    add(entry,'summary',letter.day+' · '+(letter.title||letter.stage)+' · '+letter.kind);
    add(entry,'p',letter.body);add(entry,'small','—— 紫灯');
   });
  }
  send.disabled=busy||data.attempt===day;
  send.textContent=busy?'紫灯正在写信…':send.disabled?'今日已收信':'收一封 AI 私信';
  note.textContent=failed?'存储不可用，信件仅本次有效。':busy?'请稍候，离开手记也能收信。':data.letters[0]?.day===day&&data.letters[0].kind==='本地信笺'?'AI 暂不可用，今天收到的是本地信笺。':'每天一次，信件保存在此浏览器。';
 }
 date.onchange=()=>{
  if(date.value&&date.validity.valid&&date.value<=today()){if(data.start!==date.value)data.cards=data.cards.filter(c=>c.day!==today());data.start=date.value;data.estimated=false;save();}
  date.blur();render();
 };
 send.onclick=async()=>{
  const day=today();if(busy||data.attempt===day)return;
  busy=true;data.attempt=day;save();render();
  const {stage,memories}=progress.snapshot(),{days,title}=together(data.start,day);
  let kind='AI 来信',body;
  try{
   const ctx=context();
   const prompt='紫灯，给我写一封第一人称的私人短笺，约六十字，只写正文，不用署名。相识第'+days+'天，羁绊「'+stage+'」。'+(title?'今天是'+title+'。':'')+'写一个花海里的小细节和下次见面想一起做的事。';
   body=await writeLetter(endpoint,keeps.enrich(prompt,ctx),ctx);
  }catch{
   kind='本地信笺';
   const memory=memories.at(-1);
   body='今天是我们相识的第'+days+'天。'+(memory?'我翻到手记里的「'+memory.title+'」，又停了好一会儿。':'我在窗前晒书，书页间落了一粒花籽。')+'下次来，陪我去'+['亭下听风','院里赏花','湖边看晚霞','树下点灯','小桥上数星星'][days%5]+'吧。';
  }
  data.letters.unshift({day,title,stage,kind,body});busy=false;save();render();
 };
 return {render,celebrate};
}
