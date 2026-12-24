export function mountChat(endpoint,getContext,onOpen,onNotice,onReply,keeps){
 const el=id=>document.getElementById('chat-'+id);
 const panel=el('panel'),toggle=el('toggle'),input=el('input'),send=el('send'),log=el('log'),status=el('status');
 const history=[],ideas=el('ideas');
 const openings=[
  ['今天读了什么？','你在想什么？','镜片里藏着什么？','你最喜欢哪种花？','你也会做梦吗？'],
  ['陪我坐坐吧','想听你讲故事','一起去看湖吧','给我挑朵花吧','陪我走一段吧'],
  ['猜猜我的心情','给风取个名字？','花会说悄悄话吗？','想听个秘密吗？','如果你会飞呢？']
 ];
 function suggest(lines=[]){
  const options=new Set(lines);
  for(const pool of openings){
   if(options.size>=3)break;
   const choices=pool.filter(v=>!options.has(v)&&!ideas.textContent.includes(v));
   if(choices.length)options.add(choices[Math.floor(Math.random()*choices.length)]);
  }
  ideas.replaceChildren();
  for(const line of options){
   const button=document.createElement('button');button.type='button';button.textContent=line;
   button.onclick=()=>{input.value=line;syncIdeas();input.focus({preventScroll:true});};
   ideas.append(button);
  }
  syncIdeas();
 }
 function syncIdeas(){ideas.hidden=!!pending||!!input.value.trim();log.scrollTop=log.scrollHeight;}
 input.addEventListener('input',()=>{if(ideas.hidden!==!!input.value.trim())syncIdeas();});
 let pending=null,until=0,timer,composing=false;
 function bubble(text,mine=false){
  const p=document.createElement('p');p.className=mine?'outgoing':'incoming';p.textContent=text;
  log.append(p);if(log.children.length>60)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;
  return p;
 }
 function open(value){
  panel.hidden=!value;toggle.setAttribute('aria-expanded',String(value));
  document.body.classList.toggle('chat-open',value);
  if(value){onOpen();if(!history.length)suggest();if(!log.childElementCount)bubble(keeps.greeting()||'我在呢。点「记忆」看看我会记住什么吧。');log.scrollTop=log.scrollHeight;input.focus({preventScroll:true});}
  else toggle.focus({preventScroll:true});
 }
 toggle.onclick=()=>open(panel.hidden);el('close').onclick=()=>open(false);
 panel.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'&&!e.isComposing)open(false);};
 input.oncompositionstart=()=>composing=true;input.oncompositionend=()=>composing=false;
 function update(){
  clearTimeout(timer);const wait=Math.ceil((until-Date.now())/1000);
  send.disabled=!!pending||wait>0;send.textContent=pending?'…':wait>0?wait+'秒':'发送';
  if(wait>0)timer=setTimeout(update,500);
 }
 el('clear').onclick=()=>{
  pending?.abort();pending=null;input.readOnly=false;history.length=0;log.replaceChildren();input.value='';status.textContent='';suggest();update();input.focus();
 };
 el('form').onsubmit=async e=>{
  e.preventDefault();const message=input.value.trim();
  if(!message||pending||composing)return;
  const context=getContext();
  const remembered=keeps.local(message,context);
  if(remembered){
   onNotice?.();bubble(message,true);input.value='';bubble(remembered);onReply?.(remembered);
   status.textContent=keeps.persistent?'':'暂时无法保存到本机。';
   suggest();return;
  }
  if(Date.now()<until)return;
  const controller=new AbortController();pending=controller;until=Date.now()+8000;
  onNotice?.();const mine=bubble(message,true);input.value='';input.readOnly=true;syncIdeas();status.textContent='紫灯正在回信…';update();
  const timeout=setTimeout(()=>controller.abort(),28000);
  try{
   const response=await fetch(new URL('/chat',endpoint),{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,cache:'no-store',
    body:JSON.stringify({message:keeps.enrich(message,context),history,context})});
   const data=await response.json();if(pending!==controller)return;
   if(response.status===429){
    if(data.retryAfter)until=Date.now()+data.retryAfter*1000;
    status.textContent=data.retryAfter?'请稍等片刻再发。':data.error==='disabled'?'聊天暂时关闭。':'今天的聊天额度已用完。';
    throw Error();
   }
   if(!response.ok||typeof data.reply!=='string'||!data.reply.trim())throw Error();
   history.push({user:message,reply:data.reply});if(history.length>3)history.shift();
   bubble(data.reply);suggest(data.suggestions);if(!panel.hidden)onReply?.(data.reply);status.textContent='';
  }catch{
   if(pending!==controller)return;
   mine.remove();input.value=message;
   if(status.textContent==='紫灯正在回信…')status.textContent='暂时没收到回复，消息已放回输入框。';
  }finally{
   clearTimeout(timeout);if(pending===controller){pending=null;input.readOnly=false;syncIdeas();update();}
  }
 };
 return {forget(){history.length=0;pending?.abort();pending=null;input.readOnly=false;status.textContent='';suggest();update();},get open(){return !panel.hidden;}};
}
