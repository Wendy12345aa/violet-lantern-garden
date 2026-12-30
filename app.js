import {bindWorkshop,favorite,recipes} from './workshop.js';
import {bindBook} from './journal-book.js?rev=inner';
import {personality,bindInnerBook} from './violet-life.js';
import {mountSaves} from './save-panel.js?rev=pets';
import {bindBonds} from './bonds.js';
import {keepsakes} from './keepsakes.js?rev=inner';
import {rhythm,schedule} from './rhythm.js';
import {collection,flowerName,drawBook,palettes} from './herbarium.js?rev=crafting';
import {planters} from './planters.js';
import {createRoom,roomBounds} from './cottage-room.js?rev=blooms';
let room=null,inside=false,outdoorView;
import {fitNeck} from './neck-fit.js';
import {attachSilk} from './silk-motion.js';
let silkMotion;
import {shadeViolet} from './violet-shading.js?rev=silk';
import {steering,nearbyPlace,touchControls} from './exploration.js?rev=close';
import {createDailyLife,thought,wishes} from './daily-life.js?rev=crafting';
import {createHome} from './garden-home.js?rev=close';
import {nature} from './nature.js?rev=pets';
import {companionPanel} from './pets.js';
import {createWildlife} from './wildlife.js?rev=blooms';
import {createTrails} from './garden-trails.js?rev=silk';
import {deckHeight} from './garden-plan.js?rev=home';
import {createLightCycle} from './light-cycle.js?rev=silk';
import {mountChat} from './garden-chat.js?rev=keeps';
import {wardrobe} from './wardrobe.js';
import {addVioletJewelry} from './violet-jewelry.js?rev=crafting';
import * as T from './three.module.js';
import {buildDialogueContext} from './dialogue-context.js';
import {currentJourneyGoal,createRewardFeedback,invitationText} from './journey-goals.js';
import {createCompanionProgress} from './companion-progress.js?rev=crafting';
import {createNaturalPauses,createNaturalPose} from './natural-pauses.js';
import {createAmbientSound} from './ambient-sound.js';
import {createGardenMemory} from './garden-memory.js?rev=home';
import {localSceneLines} from './local-dialogue.js';
import {createGardenWeather} from './garden-weather.js';
import {createPhotoCapture,photoFilename} from './photo-mode.js?rev=studio';
import {studio} from './studio.js';
import {stabilizeWristClips,bindLeftFingers,stabilizeFace} from './wrist-motion.js?rev=roundjaw';
import {createCharacter} from './character.js';
import {GLTFLoader} from './GLTFLoader.js';
import {createFlowerMeadow} from './flower-meadow.js?rev=book';
import {createGardenPlaces,GARDEN_PLACES} from './garden-places.js?rev=silk';
import {createRestPose} from './rest-pose.js?rev=home';
import {keepOutsideLake,keepOutsideGarden,planGardenRoute} from './navigation.js?rev=plots';
import {seatPosition} from './seat-transition.js';
import {createSeasonMusic} from './season-music.js?rev=shared-context';
import {createConversationPose,replyChoices} from './conversation.js?rev=soft-turn';
import {createDialogue} from './companion-dialogue.js?rev=relationship-context';
import {DIALOGUE_ENDPOINT} from './dialogue-config.js?rev=gemini-connected';
const $=id=>document.getElementById(id);let renderer,photoMode=false;
const flowerButton=$('pick-flower'),bagButton=$('bag-open');
let bagStorage;
try{bagStorage=localStorage;}catch{}
const gifts=collection(bagStorage);
function displayGifts(){
 $('bag-count').textContent=gifts.total?String(gifts.total):'';
 $('vase-note').textContent=(gifts.vase.length?'青瓷瓶里有 '+gifts.vase.map(flowerName).join('、')+'。只保留最近七朵。':'送给紫灯的花会插在听风居书桌上。')+
  (gifts.saved?'':' 存储不可用，当前改动仅本次游玩有效。');
 drawBook(gifts,giveFlower);
}
displayGifts();
function giveFlower(color){
 if(!rigReady||selectedModel!=='rigged'||visit||seatingActive||chat.open||photoMode){
  $('bag-help').textContent='等紫灯忙完，再把花送给她吧。';return;
 }
 if(!gifts.give(color))return;
 $('journal').close();
 showControls(false);
  room?.arrange(gifts.vase);
  keeps.record('gift',sceneContext(),color);
  if(keeps.enabled)inner.note(innerContext(),'收到了一朵'+flowerName(color)+'。');routine.gift();progress.receiveFlower();dailyLife.record('gift',period,'手动');
  companionState=progress.snapshot();
  const thanks=['这朵送给我呀？我把它插在书桌上了。','正好，给瓶里的花添个伴。','今晚读书，抬眼就能看见你送的花了。'];
  showSpeech(thanks[gifts.vase.length===1?0:1+Math.floor(Math.random()*2)],{offerReplies:false});
 displayGifts();
}
let nextPick=0;
flowerButton.onclick=()=>{
 if(flowerButton.hidden||inside||t<nextPick)return;
 const bloom=flowers.pick(pet.position);
 if(!bloom){showSpeech('这里够不到花，再往花丛里走几步吧。',{offerReplies:false,pause:false});return;}
 nextPick=t+.55;
 const first=gifts.pick(bloom.color),supply=craft.gather('flower');
 wildlife.stir(bloom,t);
 flowerButton.style.setProperty('--petal',bloom.color);
 displayGifts();
 showSpeech((first?'花笺里添了一朵':'又采到一朵')+flowerName(bloom.color)+'，还收到了'+supply+'。',{offerReplies:false});
};
bagButton.onclick=()=>openBook('bag');
const controlsPanel=$('meadow-controls'),controlsToggle=$('controls-toggle');
let musicEnabled=false,musicBusy=false,musicWanted=true;
const music=createSeasonMusic({onChange:on=>{musicEnabled=on;$('music-toggle').setAttribute('aria-pressed',String(on));$('music-toggle').textContent=on?'背景音乐':musicWanted?'音乐待播放':'背景音乐';}});
async function startMusic(attempt=false){if(musicBusy||musicEnabled||!musicWanted||document.hidden)return;musicBusy=true;try{await music.setEnabled(true,{attempt});}finally{musicBusy=false;}}
$('music-toggle').onclick=async()=>{if(musicBusy)return;musicBusy=true;$('music-toggle').disabled=true;try{musicWanted=!musicEnabled;await music.setEnabled(musicWanted);}finally{musicBusy=false;$('music-toggle').disabled=false;}};
let ambientWanted=true,ambientEnabled=false,ambientBusy=false;
const ambientSound=createAmbientSound({contextFactory:()=>music.getContext(),onChange:on=>{ambientEnabled=on;$('ambient-toggle').setAttribute('aria-pressed',String(on));$('ambient-toggle').textContent=on?'环境声音':ambientWanted?'环境音待播放':'环境声音';}});
async function startAmbient(attempt=false){if(ambientBusy||ambientEnabled||!ambientWanted||document.hidden)return;ambientBusy=true;try{await ambientSound.setEnabled(true,{attempt});}finally{ambientBusy=false;}}
$('ambient-toggle').onclick=async()=>{if(ambientBusy)return;ambientBusy=true;try{ambientWanted=!ambientEnabled;await ambientSound.setEnabled(ambientWanted);}finally{ambientBusy=false;}};
$('ambient-volume').oninput=()=>ambientSound.setVolume($('ambient-volume').value);
document.addEventListener('visibilitychange',()=>{void ambientSound.setPaused(document.hidden).catch(()=>{});});
window.addEventListener('pagehide',()=>{void ambientSound.setPaused(true).catch(()=>{});});
window.addEventListener('pageshow',()=>{if(!document.hidden)void ambientSound.setPaused(false).catch(()=>{});});
function unlockMusic(event){if(!event.isTrusted||event.target.closest?.('#music-toggle,#ambient-toggle'))return;void startMusic();void startAmbient();}
document.addEventListener('pointerup',unlockMusic,{capture:true});
document.addEventListener('keydown',event=>{if(!event.repeat&&!['Shift','Control','Alt','Meta'].includes(event.key))unlockMusic(event);},{capture:true});
$('music-volume').oninput=()=>music.setVolume($('music-volume').value);
document.addEventListener('visibilitychange',()=>{void music.setPaused(document.hidden).catch(()=>{});});
window.addEventListener('pagehide',()=>{void music.setPaused(true).catch(()=>{});});
window.addEventListener('pageshow',()=>{if(!document.hidden)void music.setPaused(false).catch(()=>{});});
function showControls(open){controlsPanel.hidden=!open;document.body.classList.toggle('controls-open',open);controlsToggle.setAttribute('aria-expanded',String(open));controlsToggle.textContent=open?'合上':'菜单';}
controlsToggle.onclick=()=>showControls(controlsPanel.hidden);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!controlsPanel.hidden){showControls(false);controlsToggle.focus();}});

try{renderer=new T.WebGLRenderer({antialias:true});}catch(e){$('error').textContent='此浏览器未能开启 WebGL，请开启硬件加速后重试。';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.prepend(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#cdbed4');scene.fog=new T.Fog('#d4c2d4',30,84);const camera=new T.PerspectiveCamera(42,1,.1,240);const ambient=new T.HemisphereLight('#e6e6ff','#596a4d',2.1);scene.add(ambient);const sun=new T.DirectionalLight('#ffe7ce',2.3);sun.position.set(-12,18,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0002;Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:60});scene.add(sun,sun.target);
const mat=(color,metalness=0)=>new T.MeshStandardMaterial({color,roughness:.72,metalness});const purple=mat('#604184'),dark=mat('#211e2b'),gold=mat('#ceac61',.55),skin=mat('#f3d7c3'),lavender=mat('#a58bc1');
function mesh(geo,m,parent,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}function ball(parent,m,x,y,z,sx,sy,sz){const o=mesh(new T.SphereGeometry(1,24,16),m,parent,x,y,z);o.scale.set(sx,sy,sz);return o;}
const flowers=createFlowerMeadow(scene,{mobile:matchMedia('(max-width:650px)').matches});
const garden=createGardenPlaces(scene);
const home=createHome(scene),seatOrigin=new T.Vector3(-8,.77,-7.85);
let activeSeat=GARDEN_PLACES[0];
const landscape=createTrails(scene,garden.reflection);
const outdoors=nature(scene,matchMedia('(max-width:650px)').matches);
let viewSubject=null,animalIndex=0,naturalEvent='';
const wildlife=createWildlife(scene,flowers,matchMedia('(max-width:650px)').matches);
const weather=createGardenWeather(scene,{mobile:matchMedia('(max-width:650px)').matches,onChange:()=>{}});
let visit=null,autoTour=false,tourIndex=0,restAmount=0,applyRestPose=null,seatingActive=false,pendingVisit=null,pendingMove=null;
let dialogueStorage;try{dialogueStorage=localStorage;}catch{}
const memory=createGardenMemory(dialogueStorage);
const keeps=keepsakes(dialogueStorage);
const inner=personality(dialogueStorage);
const innerContext=()=>({season,period,rain:weather.state().current==='rain',shower:naturalEvent==='流星雨'});
const renderInner=bindInnerBook(inner,()=>keeps.enabled,innerContext,id=>{
 $('journal').close();showControls(false);cancelVisit();requestVisit(id);
});
function diaryClock(){
 if(!keeps.enabled||replacingSave||document.hidden||!rigReady)return;
 inner.note(innerContext());
 void inner.evening(DIALOGUE_ENDPOINT,innerContext()).then(()=>{
  if($('journal').open&&$('inner-pages').dataset.count!==String(inner.data.pages.filter(p=>p.ai).length))renderInner();
 });
}
function refreshKeeps(){keeps.render(()=>chat.forget());}
$('remember-on').onchange=e=>{keeps.toggle(e.target.checked);inner.pause();renderInner();chat.forget();refreshKeeps();};
$('forget-all').onclick=()=>{
 if(!confirm('清除紫灯私藏里的称呼、喜好、专属回忆、约定、兴趣进度和日记？背包、花瓶和同行进度会保留。'))return;
 keeps.clear();inner.clear();renderInner();chat.forget();refreshKeeps();
};
const dailyLife=createDailyLife(dialogueStorage);
const routine=rhythm(dialogueStorage,dailyLife);
routine.resume();
$('life-wish').onclick=()=>{
 const w=routine.wish();if(w.done)return;
 $('journal').close();showControls(false);cancelVisit();requestVisit(w.place);
};
let lastPlayerChoice='none',currentActivity='idle';
let previousInvitation=null,acceptedInvitation=null;
let currentGoal=null;
const rewardQueue=[];
function showRewardNotice(notice){
 rewardQueue.push({...notice,remaining:5});
}
// Count only visible seconds. Speech can interrupt a reward in either order.
function updateRewardNotice(dt){
 const toast=$('reward-toast');
 if(!rewardQueue.length)return;
 if(document.hidden||photoMode||$('journal').open||!$('companion-speech').hidden||!$('chat-panel').hidden||!$('meadow-controls').hidden){
  toast.hidden=true;
  return;
 }
 const notice=rewardQueue[0];
 if(toast.hidden){
  $('reward-title').textContent=notice.title.startsWith('回忆达成 · ')?'记下了这次同行 · '+notice.title.slice(7):notice.title==='同行成长'?'又多了一点默契':notice.title;
  $('reward-detail').textContent=notice.detail||'留在手记里，随时可以翻看。';
  toast.hidden=false;
 }
 notice.remaining-=dt;
 if(notice.remaining<=0){toast.hidden=true;rewardQueue.shift();}
}
const feedback=createRewardFeedback({onShow:showRewardNotice});
let welcomeAt=Infinity,memoryListKey='',nextProgressRefresh=0;
const progress=createCompanionProgress(dialogueStorage,{onReward:event=>feedback.reward(event),onUnlock:stage=>{feedback.unlock(stage);$('journal-open').textContent='同行手记 · 新故事';},onMemory:entry=>{feedback.memory(entry);$('journal-open').textContent='同行手记 · 新回忆';$('memory-notice').textContent='新回忆：'+entry.title;}});
let replacingSave=false;
window.addEventListener('pagehide',()=>{if(!replacingSave)progress.save();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!replacingSave)progress.save();});
let companionState=progress.snapshot();
function renderJournal(state=progress.snapshot()){
 dailyLife.render(lifeStatus());
 const wish=routine.wish();
 $('life-wish').textContent=wish.done?'今日心愿已完成 · 花已放入背包':'今日心愿 · '+wish.title+' ↗';
 $('life-wish').disabled=!!wish.done;
 const feelings=inside?'在屋里歇一歇':visit?.life?(visit.stage==='travel'?'想去':'在')+visit.place.name:
  visit?'在陪你游园':roam?'沿着花径慢慢走':'等你一起出发';
 $('life-feeling').textContent=(realtime?'实时 '+new Date().toTimeString().slice(0,5)+' · ':'')+state.moodName+' · '+feelings;
 $('bond-stage').textContent=state.stage;$('bond-value').textContent=state.bond;$('bond-bar').value=state.bond;
 $('mood-value').textContent=`心情 ${state.mood} · ${state.moodName}　体力 ${state.energy}`;
 $('daily-growth').textContent=`今日亲密成长 ${state.earned} / ${state.dailyCap} · 离线不扣分`;
 $('next-bond').textContent=state.next?`再一起积累 ${state.next.at-state.bond} 点，就到「${state.next.name}」。`:'一路相伴，继续收集我们的回忆吧。';
 $('quiet-mode').hidden=!state.quietUnlocked;$('companion-letter').hidden=!state.storyUnlocked;
 $('letter-text').textContent=state.bond>=80?'起初我只是在花间等风，后来，开始记得与你一起走过的路。以后也慢慢走吧，我的老朋友。':state.bond>=50?'如今看见花动一下，就会想到我们一起停下的那些时候。你不必每一天都来，有空回来，我会很高兴。':'我们已经走过一些路，也停下过一些时刻。我想把这些小事写下来，等以后再一起翻看。';
 $('memory-count').textContent=state.memories.length+' / 8';$('memory-empty').hidden=state.memories.length>0;
 const key=state.memories.map(m=>m.id+':'+(m.photo?.length||0)).join('|');if(key!==memoryListKey){memoryListKey=key;$('memory-list').replaceChildren();for(const entry of state.memories){
  const item=document.createElement('li');if(entry.photo){const img=document.createElement('img');img.src=entry.photo;img.alt=entry.title;item.append(img);}
  const text=document.createElement('div'),title=document.createElement('strong'),caption=document.createElement('p'),date=document.createElement('time');title.textContent=entry.title;caption.textContent=entry.text;date.dateTime=new Date(entry.at).toISOString();date.textContent=new Date(entry.at).toLocaleDateString();text.append(title,caption,date);item.append(text);$('memory-list').append(item);
 }}
}
const bonds=bindBonds(dialogueStorage,progress,keeps,DIALOGUE_ENDPOINT,sceneContext);
let anniversaryWaiting=false;
function checkAnniversary(){
 if(bonds.celebrate()){
  anniversaryWaiting=true;
  $('journal-open').textContent='同行手记 · 纪念笺';
  $('journal-quick').textContent='纪念笺';
 }
}
checkAnniversary();
function preferredGift(){return favorite(keeps.enabled?inner.goal().hobby:'',season,period);}
const craft=bindWorkshop(gifts,flowerName,preferredGift,i=>{
 displayGifts();dailyLife.record('craft',period,'手动');
 if(keeps.enabled)inner.note(innerContext(),'我们做了'+recipes[i].name+'。');
},i=>{
 if(!rigReady||selectedModel!=='rigged'||seatingActive||visit||chat.open||photoMode){
  $('craft-result').textContent='等紫灯忙完再送吧，礼物还放在背包里。';return;
 }
 if(!craft.present(i))return;
 const loved=preferredGift()===i;
 progress.receiveHandmade(loved);
 dailyLife.record('handmade',period,'手动');
 if(keeps.enabled)inner.note(innerContext(),'收到亲手做的'+recipes[i].name+(loved?'，正是我最喜欢的。':'。'));
 if(i===2){room?.arrange(gifts.vase);routine.gift();}
 if(i===3)expressions?.wearPin(true);
 $('journal').close();showControls(false);displayGifts();
 expressions?.notice(t);
 showSpeech((loved?'你记得我喜欢这个呀！':'')+recipes[i].reply,{offerReplies:false});
},show=>expressions?.wearPin(show));
$('craft-open').onclick=()=>{showControls(false);$('workshop').open=true;openBook('bag');};
const book=bindBook($('journal'));
const usualJournal=$('journal-quick').textContent==='纪念笺'?'手记':$('journal-quick').textContent;
function openBook(section=anniversaryWaiting?'mail':'life'){
 if(section==='mail'&&anniversaryWaiting){anniversaryWaiting=false;$('journal-quick').textContent=usualJournal;}
 refreshKeeps();craft.render();bonds.render();if(keeps.enabled)inner.note(innerContext());renderInner();renderJournal();$('journal-open').textContent='同行手记';
 $('journal').showModal();keys.clear();book.open(section);
}
$('journal-open').onclick=()=>openBook();
$('journal-close').onclick=()=>$('journal').close();
function setCompanionCollapsed(collapsed,{persist=true}={}){
 $('companion-hud').hidden=collapsed;$('hud-expand').hidden=!collapsed;$('hud-expand').setAttribute('aria-expanded',String(!collapsed));
 if(persist)try{localStorage.setItem('violet-hud-collapsed',String(collapsed));}catch{}
}
$('hud-collapse').onclick=()=>{setCompanionCollapsed(true);$('hud-expand').focus();};
$('goal-title').onclick=()=>{const open=$('invitation-detail').hidden;$('invitation-detail').hidden=!open;$('goal-title').setAttribute('aria-expanded',String(open));};
$('invitation-later').onclick=()=>{setCompanionCollapsed(true);$('hud-expand').focus();};
$('hud-expand').onclick=()=>{setCompanionCollapsed(false);$('hud-collapse').focus();};
try{setCompanionCollapsed(localStorage.getItem('violet-hud-collapsed')==='true',{persist:false});}catch{}
$('journal-quick').onclick=()=>openBook();

function renderJourneyHUD(state){
 $('hud-stage').textContent=state.stage;$('hud-bond').textContent='亲密 '+state.bond+' / '+(state.next?.at||100);$('hud-bond').title=state.next?'当前亲密度 '+state.bond+'，达到 '+state.next.at+' 解锁「'+state.next.name+'」':'当前亲密度 '+state.bond+'，已达最高关系阶段';$('hud-bond-bar').max=state.next?.at||100;$('hud-bond-bar').value=state.bond;
 currentGoal=currentJourneyGoal(state,sceneContext());if(previousInvitation!==currentGoal.id){previousInvitation=currentGoal.id;acceptedInvitation=null;$('invitation-detail').hidden=true;$('goal-title').setAttribute('aria-expanded','false');}$('goal-title').textContent=invitationText(currentGoal);$('goal-detail').textContent=currentGoal.detail;$('goal-detail').hidden=acceptedInvitation!==currentGoal.id;$('goal-reward').textContent=currentGoal.reward;$('goal-start').textContent=currentGoal.action==='journal'?'翻翻手记':currentGoal.action==='photo'?'好，拍一张':currentGoal.action==='quiet'?'好，陪你一会儿':'好，一起去';
}
$('goal-start').onclick=()=>{
 if(!rigReady)return;acceptedInvitation=currentGoal?.id;$('goal-detail').hidden=false;$('invitation-detail').hidden=false;$('goal-title').setAttribute('aria-expanded','true');const action=currentGoal?.action;if(action==='photo'){setPhotoMode(true);return;}if(action==='journal'){openBook('memories');return;}if(action==='quiet'){startQuiet();return;}
 if(action==='walk'){cancelVisit();naturalPauses.cancel(t);quietUntil=0;gesture=null;roam=true;toggle('roam',true);runMode=false;toggle('run',false);nextRoam=0;keys.clear();showSpeech('好，我们沿着花海走走。',{offerReplies:false,pause:false});return;}
 cancelVisit();requestVisit(action||'pavilion');
};
$('quiet-mode').onclick=()=>{startQuiet();$('journal').close();};
function startQuiet(){lastPlayerChoice='quiet';if(!progress.snapshot().quietUnlocked)return;quietUntil=t+90;naturalPauses.cancel(t);speechPauseUntil=0;keys.clear();roam=false;toggle('roam',false);gesture=null;if(visit?.stage==='interact'&&visit.place.seat)visit.until=t+90;else cancelVisit();showSpeech('好，我们安静待一会儿。',{offerReplies:false,pause:false});}
const naturalPauses=createNaturalPauses();let naturalPause=null,naturalPose=null;

$('memory-reset').onclick=()=>{memory.clear();$('memory-note').textContent='记忆已清除';showSpeech('好，我们从今天重新认识。',{offerReplies:false});};
let expressions,speechTimer,speechHead=null,conversationPose=null,speechPauseUntil=0,quietUntil=0;
const speechPoint=new T.Vector3(),shortcutBar=document.querySelector('.garden-quick');
function positionSpeech(){
 const bubble=$('companion-speech');
 if(bubble.hidden||!bubble.offsetWidth){shortcutBar.classList.remove('yielding');return;}
 if(speechHead){speechHead.getWorldPosition(speechPoint);speechPoint.y+=.57;}else speechPoint.copy(pet.position).add(new T.Vector3(0,2.65,0));
 speechPoint.project(camera);const x=(speechPoint.x*.5+.5)*innerWidth,y=(-speechPoint.y*.5+.5)*innerHeight;
 bubble.style.visibility=speechPoint.z< -1||speechPoint.z>1||x<0||x>innerWidth||y<0||y>innerHeight?'hidden':'visible';
 const width=bubble.offsetWidth,height=bubble.offsetHeight,half=width/2+12;
 const left=T.MathUtils.clamp(x,half,innerWidth-half),bottom=Math.max(height+16,y);
 // Visibility keeps the toolbar measurable while it yields to the speech bubble.
 const bar=shortcutBar.getBoundingClientRect();
 const overlap=bottom-height<bar.bottom+10&&bottom>bar.top-10&&left+width/2>bar.left-10&&left-width/2<bar.right+10;
 const focused=shortcutBar.matches(':focus-within');
 shortcutBar.classList.toggle('yielding',overlap&&bubble.style.visibility==='visible'&&!focused);
 bubble.style.left=left+'px';
 bubble.style.top=(overlap&&focused?bar.bottom+height+12:bottom)+'px';
 bubble.style.setProperty('--tail-offset',T.MathUtils.clamp(x-left,-width/2+18,width/2-18)+'px');
}
function showSpeech(line,{offerReplies=true,pause=true}={}){
 if(document.hidden||photoMode||selectedModel!=='rigged')return;
 const bubble=$('companion-speech');$('speech-text').textContent=line;bubble.hidden=false;$('reward-toast').hidden=true;
 const replies=$('speech-replies');replies.replaceChildren();
 if(offerReplies)for(const choice of replyChoices(sceneContext().place).map((choice,i)=>i===0&&progress.snapshot().quietUnlocked&&companionState.moodName==='安静'?{id:'quiet',label:'安静待会儿',line:'好，我们安静待一会儿。'}:choice)){
  const button=document.createElement('button');button.type='button';button.textContent=choice.label;button.dataset.reply=choice.id;button.onclick=()=>respondToSpeech(choice);replies.append(button);
 }
 expressions?.speak(t,line);replies.hidden=!offerReplies;conversationPose?.trigger(t);
 if(pause&&roam&&!visit)speechPauseUntil=t+3.2;
 positionSpeech();clearTimeout(speechTimer);speechTimer=setTimeout(()=>bubble.hidden=true,offerReplies?14000:6500);
}
function respondToSpeech(choice){
 lastPlayerChoice=choice.id;
 progress.reply();naturalPauses.cancel(t);if(choice.id==='quiet'){startQuiet();return;}quietUntil=0;
 showSpeech(choice.line,{offerReplies:false,pause:false});speechPauseUntil=0;keys.clear();
 if(choice.id==='walk'){
  cancelVisit();gesture=null;roam=true;toggle('roam',true);runMode=false;toggle('run',false);nextRoam=0;
 }else if(choice.id==='rest'&&visit?.stage==='interact'&&visit.place.seat)visit.until=t+15;
 else{cancelVisit();requestVisit(choice.id==='lake'?'lake':'pavilion');}
}
const dialogue=createDialogue({storage:dialogueStorage,endpoint:DIALOGUE_ENDPOINT,extraLines:context=>[...localSceneLines({...context,weather:weather.state().current}),...memory.lines(context),...progress.lines()],show:line=>showSpeech(line)});
let dialogueEnabled=true;try{dialogueEnabled=dialogueStorage?.getItem('violet-dialogue-enabled')!=='false';}catch{}
let manualSpeechPending=false;
function sceneContext(){return {season,period,place:inside?'cottage':visit?.stage==='interact'?visit.place.id:GARDEN_PLACES.find(p=>Math.hypot(pet.position.x-p.x,pet.position.z-p.z)<p.radius+1)?.id||'meadow'};}
function dialogueContext(){return buildDialogueContext(sceneContext(),{progress:companionState,preferences:memory.summary(),weather:weather.state().current,lastChoice:lastPlayerChoice,activity:currentActivity});}
$('speak').onclick=async()=>{
 quietUntil=0;naturalPauses.cancel(t);
 if(manualSpeechPending||!rigReady||selectedModel!=='rigged')return;
 manualSpeechPending=true;$('speak').disabled=true;$('speak').textContent='稍等…';
 try{await dialogue.speak(dialogueContext(),{visible:!document.hidden});}
 finally{manualSpeechPending=false;$('speak').textContent='说句话';$('speak').disabled=!rigReady||selectedModel!=='rigged';}
};
$('dialogue-toggle').setAttribute('aria-pressed',String(dialogueEnabled));dialogue.setEnabled(dialogueEnabled);
$('dialogue-toggle').onclick=()=>{dialogueEnabled=!dialogueEnabled;dialogue.setEnabled(dialogueEnabled);$('dialogue-toggle').setAttribute('aria-pressed',String(dialogueEnabled));if(!dialogueEnabled)$('companion-speech').hidden=true;try{dialogueStorage?.setItem('violet-dialogue-enabled',String(dialogueEnabled));}catch{}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)$('companion-speech').hidden=true;});
const walkPlane=new T.Plane(new T.Vector3(0,1,0),0),groundHit=new T.Vector3();
const character=createCharacter(),pet=new T.Group(),body=new T.Group(),importedModel=new T.Group(),riggedModel=new T.Group();pet.add(body);body.add(character.root,importedModel,riggedModel);scene.add(pet);
let selectedModel='rigged',modelReady=false,modelFailed=false,rigReady=false,rigFailed=false,mixer=null,skeletonHelper=null,activeAction=null,gesture=null,runMode=false,runSpeed=1.27,locomotionSpeed=.32;
const actions=new Map(),motionNames={IdleBreathing:'待机呼吸',Nod:'点头打招呼',Wave:'轻挥手',Bow:'鞠躬',HappyJump:'开心小跳'},motionButtons=[...document.querySelectorAll('[data-motion]')];
function setAction(name,restart=false){const next=actions.get(name);if(!next||activeAction===next&&!restart)return;const previous=activeAction;if(previous&&previous!==next)previous.fadeOut(.18);next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);const looping=['Walking','Running','IdleBreathing'].includes(name);next.setLoop(looping?T.LoopRepeat:T.LoopOnce,looping?Infinity:1);next.clampWhenFinished=!looping;next.fadeIn(previous&&previous!==next ? .18 : 0).play();activeAction=next;}
function playGesture(name){naturalPauses.cancel(t);quietUntil=0;speechPauseUntil=0;cancelVisit();if(selectedModel!=='rigged'||!rigReady)return;roam=false;toggle('roam',false);keys.clear();target.copy(pet.position).setY(0);ring.visible=false;gesture=name==='IdleBreathing'?null:name;setAction(name,true);}
for(const button of motionButtons)button.onclick=()=>playGesture(button.dataset.motion);
character.root.visible=false;
function selectModel(){
 $('wear-open').disabled=!expressions?.dress||$('model').value!=='rigged';
 if(inside)crossDoor(false);
  selectedModel=$('model').value;character.root.visible=selectedModel==='prototype';importedModel.visible=selectedModel==='meshy';riggedModel.visible=selectedModel==='rigged';
  $('model-info').textContent=selectedModel==='prototype'?'紫灯 · 风格化程序原型':selectedModel==='rigged'?(rigFailed?'骨骼模型加载失败':rigReady?'紫金彩色贴图 · 5 种互动动作 · 步行 / 跑步':'正在加载骨骼模型…'):(modelFailed?'白模加载失败':modelReady?'原始白模 · 无骨骼和动画':'正在加载 Meshy 白模…');
  $('roam').textContent=selectedModel==='meshy'?'自由移动':selectedModel==='rigged'?'自主生活':'自由漫游';$('bones').hidden=selectedModel!=='rigged';$('run').disabled=selectedModel!=='rigged'||!rigReady;if(selectedModel!=='rigged'){runMode=false;$('run').setAttribute('aria-pressed','false');}if(skeletonHelper)skeletonHelper.visible=selectedModel==='rigged'&&$('bones').getAttribute('aria-pressed')==='true';
  for(const button of motionButtons)button.disabled=selectedModel!=='rigged'||!rigReady;
  if(selectedModel!=='rigged'&&mixer){mixer.stopAllAction();activeAction=null;gesture=null;}
}
$('model').onchange=selectModel;selectModel();
$('bones').onclick=()=>{const on=$('bones').getAttribute('aria-pressed')!=='true';$('bones').setAttribute('aria-pressed',String(on));if(skeletonHelper)skeletonHelper.visible=on&&selectedModel==='rigged';};
const arrival=$('arrival'),arrivalBar=$('arrival-progress'),arrivalText=$('arrival-note');
function modelProgress(event){
 if(!event.total)return;
 const percent=Math.min(100,Math.floor(event.loaded/event.total*100));
 arrivalBar.value=percent;
 arrivalText.textContent=percent===100?'紫灯正在整理裙摆…':'正在迎接紫灯 · '+percent+'%';
}
function finishArrival(){
 clearTimeout(arrivalTimeout);
 arrivalBar.value=100;
 arrivalText.textContent=rigFailed?'暂时由小紫灯陪你游园':'花开了，欢迎回来';
 if(rigFailed){$('model').value='prototype';selectModel();}
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  arrival.classList.add('depart');
  setTimeout(()=>arrival.remove(),650);
 }));
}
new GLTFLoader().load('./violet-blossom-textured-eyefix.glb',gltf=>{
  const model=gltf.scene;model.traverse(o=>{if(o.isMesh){const materials=Array.isArray(o.material)?o.material:[o.material];for(const material of materials){material.color.set('#ffffff');}o.castShadow=true;o.receiveShadow=false;}});
  const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3()),scale=2.3/size.y;
  model.scale.setScalar(scale);model.position.set(-mid.x*scale,-box.min.y*scale,-mid.z*scale);riggedModel.add(model);model.traverse(o=>{if(o.isBone&&/Head$/.test(o.name))speechHead=o;});naturalPose=createNaturalPose(model);conversationPose=createConversationPose(model);applyRestPose=createRestPose(model,{seatOrigin});
  bindLeftFingers(model);stabilizeFace(model);expressions=addVioletJewelry(model);closet.restore();expressions?.wearPin(gifts.workshop.wear);shadeViolet(model);silkMotion=attachSilk(model);runSpeed=gltf.asset.extras?.running_speed_world||1.27;mixer=new T.AnimationMixer(model);const clips=stabilizeWristClips(gltf.animations);fitNeck(model,clips);for(const clip of clips){for(const track of clip.tracks){if(/Hips\.position$/.test(track.name)){const parsed=T.PropertyBinding.parseTrackName(track.name),bone=model.getObjectByName(parsed.nodeName);if(bone)for(let i=0;i<track.values.length;i+=3){track.values[i]=bone.position.x;track.values[i+2]=bone.position.z;}}}actions.set(clip.name,mixer.clipAction(clip));}
  mixer.addEventListener('finished',event=>{if(event.action===activeAction)gesture=null;});
  skeletonHelper=new T.SkeletonHelper(model);skeletonHelper.material.depthTest=false;skeletonHelper.material.transparent=true;skeletonHelper.material.opacity=.9;skeletonHelper.renderOrder=20;scene.add(skeletonHelper);rigReady=true;setTimeout(diaryClock,3000);welcomeAt=t+2;selectModel();const entryPlace=GARDEN_PLACES.find(p=>p.id===new URLSearchParams(location.search).get('place'));if(entryPlace){pet.position.set(...entryPlace.dock);pet.rotation.y=entryPlace.facing;target.copy(pet.position);center.copy(pet.position).add(new T.Vector3(0,1.15,0));viewAnchor.copy(center);}
 finishArrival();
},modelProgress,error=>{console.error('Rigged GLB load failed',error);rigFailed=true;finishArrival();});
new GLTFLoader().load('./violet-blossom.glb',gltf=>{
  const model=gltf.scene;
  model.traverse(o=>{if(o.isMesh){if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals();o.material=new T.MeshStandardMaterial({color:'#b9b1bf',roughness:.82,metalness:0});o.castShadow=true;o.receiveShadow=false;}});
  const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3()),scale=2.3/size.y;
  model.scale.setScalar(scale);model.position.set(-mid.x*scale,-box.min.y*scale,-mid.z*scale);importedModel.add(model);modelReady=true;selectModel();
},undefined,error=>{console.error('GLB load failed',error);modelFailed=true;selectModel();});
const faceFill=new T.DirectionalLight(0xffeee2,.65);faceFill.position.set(-2,2.5,6);scene.add(faceFill,faceFill.target);
const lighting=createLightCycle(sun,ambient,faceFill,scene,flowers);
let realtime=false,night=false,season='spring',period='day';
const seasonFog={spring:'#d4c2d4',summer:'#c5decc',autumn:'#d7bea1',winter:'#cbd8e7'};
function applyEnvironment(){
 night=period==='night';document.documentElement.dataset.theme=night?'night':'day';document.documentElement.dataset.period=period;
 $('night').value=realtime?'auto':period;
 if($('quick-night'))$('quick-night').value=$('night').value;
 const fog=night?'#151f37':period==='dawn'?'#dac5d4':period==='sunset'?'#d2ad9f':seasonFog[season];
 scene.fog.color.set(fog);scene.background.set(fog);lighting.select(period);
 renderer.toneMappingExposure=night?1.05:.95;
 home.season(season);landscape.setSeason(season);flowers.setTimeOfDay(period);garden.environment(night,season,period);weather.environment(season,night);
}
function chooseSeason(value){if(!flowers.setSeason(value))return;season=value;music.setSeason(value);$('season').value=value;document.documentElement.dataset.season=value;applyEnvironment();try{localStorage.setItem('violet-meadow-season',value);}catch{}}
function choosePeriod(value){realtime=value==='auto';
 period=realtime?schedule(new Date()).period:['dawn','day','sunset','night'].includes(value)?value:'day';applyEnvironment();try{localStorage.setItem('violet-meadow-period',value);}catch{}}
$('season').onchange=()=>{memory.rememberSeason($('season').value);chooseSeason($('season').value);};$('night').onchange=()=>choosePeriod($('night').value);
const environmentQuery=new URLSearchParams(location.search);let savedSeason=environmentQuery.get('season'),savedPeriod=environmentQuery.get('period');
try{savedSeason??=localStorage.getItem('violet-meadow-season');savedPeriod??=environmentQuery.has('night')?(environmentQuery.get('night')==='1'?'night':'day'):localStorage.getItem('violet-meadow-period')||(localStorage.getItem('violet-meadow-night')==='true'?'night':'auto');}catch{}
chooseSeason(savedSeason||'spring');choosePeriod(savedPeriod||'auto');
function syncClock(){
 diaryClock();
 checkAnniversary();
 if(realtime&&!photoMode){
  const current=schedule(new Date()).period;
  if(period!==current){period=current;applyEnvironment();}
 }
}
setInterval(()=>{if(!document.hidden){syncClock();routine.mark();}},30000);
document.addEventListener('visibilitychange',()=>{
 if(replacingSave)return;
 if(document.hidden){routine.mark();return;}
 syncClock();
 if(routine.resume()>=1800000&&rigReady)welcomeAt=t+1;
});
$('weather').onchange=()=>{weather.setMode($('weather').value);try{localStorage.setItem('violet-weather',$('weather').value);}catch{}};
try{const savedWeather=localStorage.getItem('violet-weather');if(weather.setMode(savedWeather))$('weather').value=savedWeather;}catch{}


// Keep the menu controls as the single source of scene and movement changes.
const chat=mountChat(DIALOGUE_ENDPOINT,dialogueContext,()=>{
 keys.clear();$('companion-speech').hidden=true;naturalPauses.cancel(t);
 conversationPose?.trigger(t);expressions?.notice(t);
},()=>{
 conversationPose?.trigger(t);expressions?.notice(t);
 if(!visit&&!gesture)speechPauseUntil=t+3.2;
},line=>{
 conversationPose?.trigger(t);expressions?.speak(t,line);
 if(!visit&&!gesture)speechPauseUntil=t+3.2;
},{
 get persistent(){return keeps.persistent;},
 local(message,ctx){return (keeps.enabled&&inner.local(message,ctx))||keeps.local(message,ctx);},
 enrich(message,ctx){
  if(!keeps.enabled)return message;
  const g=inner.goal(),plan=inner.data.plans[0];
  const hint='【我正在'+g.hobby+'，想'+g.title+(plan?'。约定：'+inner.describe(plan):'')+'。只在相关时提及】';
  return keeps.enrich(message.length+hint.length<=200?message+hint:message,ctx);
 }
});
$('chat-memory').onclick=()=>{$('chat-close').click();openBook('keeps');};
const quickItems=$('quick-items'),quickFold=$('quick-fold');
for(const [id,label] of [['season','季节'],['night','时段'],['weather','天气']]){
 const source=$(id),wrap=document.createElement('label'),select=source.cloneNode(true);
 select.id='quick-'+id;select.className='';select.value=source.value;
 select.setAttribute('aria-label','快捷'+label);
 if(id==='weather')select.querySelector('[value="auto"]').textContent='自动';
 wrap.title=label;wrap.append(select);quickItems.append(wrap);
 select.onchange=()=>{source.value=select.value;source.dispatchEvent(new Event('change',{bubbles:true}));};
 source.addEventListener('change',()=>{select.value=source.value;});
}
for(const [id,label] of [['run','跑步'],['roam','生活']]){
 const source=$(id),button=document.createElement('button');
 if(id==='roam')button.title='自主生活 · 自动散步和互动';
 button.id='quick-'+id;button.type='button';button.textContent=label;
 const sync=()=>{button.disabled=source.disabled;button.setAttribute('aria-pressed',source.getAttribute('aria-pressed')||'false');};
 new MutationObserver(sync).observe(source,{attributes:true,attributeFilter:['disabled','aria-pressed']});
 button.onclick=()=>source.click();sync();quickItems.append(button);
}
function foldQuick(folded){
 quickItems.hidden=folded;quickFold.textContent=folded?'快捷':'›';
 quickFold.setAttribute('aria-expanded',String(!folded));
 quickFold.title=folded?'展开快捷操作':'收起快捷操作';quickFold.setAttribute('aria-label',quickFold.title);
}
try{foldQuick(localStorage.getItem('violet-quick-fold')==='1');}catch{foldQuick(false);}
quickFold.onclick=()=>{foldQuick(!quickItems.hidden);try{localStorage.setItem('violet-quick-fold',quickItems.hidden?'1':'0');}catch{}};

const ring=mesh(new T.TorusGeometry(.27,.018,8,40),new T.MeshBasicMaterial({color:'#e4c480'}),scene,0,.035,0);ring.rotation.x=Math.PI/2;ring.visible=false;
const fullDistance=()=>innerWidth<650?4.8:6.3;
let route=[];let target=new T.Vector3(),angle=.23,elevation=.18,distance=fullDistance(),follow=true,roam=true,portrait=false,nextRoam=0,jumpStart=-10;const keys=new Set(),clock=new T.Clock();let t=0,atmosphereTime=0;const center=new T.Vector3(0,1.15,0),viewAnchor=new T.Vector3(0,1.15,0),ray=new T.Raycaster(),pointer=new T.Vector2();
function moveTo(v,manual=false){if(manual){naturalPauses.cancel(t);quietUntil=0;speechPauseUntil=0;cancelVisit();}gesture=null;if(seatingActive){pendingMove=v.clone();return;}target.copy(v);const displacement=target.clone().sub(pet.position).setY(0);if(!visit&&displacement.length()>24)target.copy(pet.position).add(displacement.setLength(24));target.y=0;if(inside){roomBounds(target);route=[];}else{keepOutsideGarden(target,pet.position);route=planGardenRoute(pet.position,target);}ring.position.set(target.x,.055+deckHeight(target.x,target.z),target.z);ring.visible=true;}
function toggle(id,on){$(id).setAttribute('aria-pressed',String(on));}function jump(){if(selectedModel==='rigged'){playGesture('HappyJump');return;}if(t-jumpStart>.85)jumpStart=t;}
$('run').onclick=()=>{if(!rigReady||selectedModel!=='rigged')return;runMode=!runMode;toggle('run',runMode);if(runMode){gesture=null;portrait=false;toggle('portrait',false);follow=true;toggle('follow',true);nextRoam=0;}};
$('roam').onclick=()=>{gesture=null;roam=!roam;toggle('roam',roam);nextRoam=0;if(!roam)target.copy(pet.position).setY(0);};$('follow').onclick=()=>{follow=!follow;toggle('follow',follow);viewAnchor.copy(pet.position).setY(1.15);};toggle('follow',true);$('reset').onclick=()=>{if(inside)crossDoor(false);naturalPauses.cancel(t);quietUntil=0;speechPauseUntil=0;$('companion-speech').hidden=true;seatingActive=false;restAmount=0;pendingVisit=null;pendingMove=null;applyRestPose?.(0);keys.clear();runMode=false;toggle('run',false);locomotionSpeed=.32;roam=false;portrait=false;toggle('roam',false);toggle('portrait',false);gesture=null;pet.position.set(0,0,0);pet.rotation.y=0;target.set(0,0,0);center.set(0,1.15,0);viewAnchor.copy(center);ring.visible=false;follow=true;toggle('follow',true);angle=.23;elevation=.18;distance=fullDistance();};
$('portrait').onclick=()=>{portrait=!portrait;toggle('portrait',portrait);if(portrait){cancelVisit();roam=false;toggle('roam',false);target.copy(pet.position).setY(0);angle=pet.rotation.y+.08;elevation=.10;distance=innerWidth<650?2.8:3.8;}else{distance=fullDistance();elevation=.18;}};

let finishedPlace=null;
function crossDoor(enter){
 if(inside===enter)return;
 if(enter){
  room??=createRoom();atelier.attach(room.scene,true);room.arrange(gifts.vase);
  outdoorView={angle,elevation,distance,follow,portrait};
  angle=0;elevation=.24;distance=innerWidth<610?5.7:5.3;follow=true;portrait=false;
  dailyLife.record('room',period,'手动');
 }else{
  ({angle,elevation,distance,follow,portrait}=outdoorView);
 }
 inside=enter;$('pet-open').hidden=enter;
 finishedPlace=enter?null:GARDEN_PLACES.find(p=>p.id==='cottage');
 const destination=inside?room.scene:scene;
 destination.add(pet,ring);
 keys.clear();input.clear();drive=0;gesture=null;naturalPauses.cancel(t);naturalPause=null;
 speechPauseUntil=0;$('companion-speech').hidden=true;ring.visible=false;
 pet.position.set(...(inside?[0,0,.45]:GARDEN_PLACES.find(p=>p.id==='cottage').dock));
 pet.rotation.y=0;target.copy(pet.position);route=[];
 center.copy(pet.position).add(new T.Vector3(0,1.15,0));viewAnchor.copy(center);
 toggle('follow',follow);toggle('portrait',portrait);
 if(enter){roam=false;runMode=false;toggle('roam',false);toggle('run',false);cancelVisit();}
}
function lifeStatus(){
 if(inside)return '听风居 · 屋内';
 if(visit?.enter)return '手动 · 前往听风居';
 if(visit)return (visit.life?'自主生活':autoTour?'自动游园':'手动')+' · '+(visit.stage==='travel'?'前往'+visit.place.name:visit.place.name+' · '+visit.place.verb);
 if(seatingActive)return '正在起身';
 if(!roam||selectedModel!=='rigged')return '自主生活已暂停';
 return '自主生活 · '+(naturalPause?({flowers:'赏花',view:'看风景',sleeve:'整理衣袖'}[naturalPause.kind]):'花间漫步');
}
function cancelVisit(){dailyLife.restart();autoTour=false;visit=null;route=[];pendingVisit=null;pendingMove=null;target.copy(pet.position);if(seatingActive)target.set(...activeSeat.dock);$('auto-tour').setAttribute('aria-pressed','false');}
function requestVisit(id){
 if(inside&&id==='room')return;
 if(inside)crossDoor(false);
 naturalPauses.cancel(t);quietUntil=0;speechPauseUntil=0;
 if(!rigReady||selectedModel!=='rigged')return;const place=GARDEN_PLACES.find(p=>p.id===(id==='room'?'cottage':id));if(!place)return;
 roam=false;toggle('roam',false);
 if(seatingActive){visit=null;pendingVisit=id;pendingMove=null;return;}gesture=null;keys.clear();runMode=true;toggle('run',true);follow=true;toggle('follow',true);portrait=false;toggle('portrait',false);distance=fullDistance();
 visit={place,enter:id==='room',stage:'travel',until:Infinity};moveTo(new T.Vector3(...place.dock));$('place-hint').textContent='前往'+place.name+' · '+(id==='room'?'进屋':place.verb);
}
function interact(place){
 if(!rigReady||selectedModel!=='rigged')return;
 const life=visit?.life===true;
 if(pet.position.distanceTo(new T.Vector3(...place.dock))>.12){
  if(life)moveTo(new T.Vector3(...place.dock));else requestVisit(place.id);
  return;
 }
 if(visit?.enter){crossDoor(true);return;}
 if(!life){memory.rememberPlace(place.id);progress.visit(place.id);}
 if(place.seat){pet.position.x=place.dock[0];pet.position.z=place.dock[2];}target.copy(pet.position);route=[];
 if(!life){roam=false;toggle('roam',false);runMode=false;toggle('run',false);}
 finishedPlace=GARDEN_PLACES.find(p=>p.id===place.id);
 if(place.habit&&!wishes(lifeContext()).includes(place.habit))place=finishedPlace;
 visit={place,life,stage:'interact',source:life?'自主':autoTour?'游园':'手动',until:t+(life&&place.stay|| (place.seat?12:7))};
 const recall=!life&&!autoTour&&dialogueEnabled&&!chat.open&&t>=quietUntil?keeps.revisit(place.id):'';
 const line=recall||thought(place.habit)||place.line;
 if(line&&dialogueEnabled&&t>=quietUntil&&!chat.open&&(!life||$('companion-speech').hidden))showSpeech(line,{offerReplies:false,pause:false});
 gesture=['lantern','courtyard'].includes(place.id)?'Wave':['lake','cottage'].includes(place.id)?'Nod':null;setAction(gesture||'IdleBreathing',true);
 if(place.id==='lantern')garden.lightLanterns(t);$('place-hint').textContent=place.name+' · '+place.verb;
}
for(const button of document.querySelectorAll('[data-place]'))button.onclick=()=>{showControls(false);cancelVisit();requestVisit(button.dataset.place);};
$('auto-tour').onclick=()=>{if(autoTour){cancelVisit();target.copy(pet.position);return;}if(!rigReady||selectedModel!=='rigged')return;autoTour=true;$('auto-tour').setAttribute('aria-pressed','true');requestVisit(GARDEN_PLACES[tourIndex++%GARDEN_PLACES.length].id);};
$('interact').onclick=()=>{if(inside){crossDoor(false);return;}if(visit?.stage==='interact'){roam=false;toggle('roam',false);gesture=null;cancelVisit();return;}const nearby=nearbyPlace(GARDEN_PLACES,pet.position);if(nearby){cancelVisit();naturalPauses.cancel(t);speechPauseUntil=0;keys.clear();input.clear();drive=0;if(nearby.id==='cottage')requestVisit('room');else interact(nearby);}};
toggle('roam',true);
for(const id of ['roam','run','reset','model'])$(id).addEventListener(id==='model'?'change':'click',()=>cancelVisit());
function updateVisit(dt,moving){
 const pavilion=GARDEN_PLACES[0],platformDistance=Math.hypot(pet.position.x-pavilion.x,pet.position.z-pavilion.z);if(selectedModel!=='prototype')body.position.y=.13*(1-T.MathUtils.smoothstep(platformDistance,2.55,2.85));
 body.position.y+=deckHeight(pet.position.x,pet.position.z);
 if(!chat.open&&!photoMode&&visit?.stage==='travel'&&!moving&&t>=speechPauseUntil&&Math.hypot(pet.position.x-visit.place.dock[0],pet.position.z-visit.place.dock[2])<.15)interact(visit.place);
 if(visit?.stage==='interact'){
  const desired=visit.place.facing;if(!chat.open||visit.place.seat)pet.rotation.y+=Math.atan2(Math.sin(desired-pet.rotation.y),Math.cos(desired-pet.rotation.y))*Math.min(1,dt*4);
  if(chat.open)visit.until+=dt;
  if(!chat.open&&!photoMode&&t>visit.until){visit=null;gesture=null;if(autoTour)requestVisit(GARDEN_PLACES[tourIndex++%GARDEN_PLACES.length].id);}
 }
 const sitting=visit?.stage==='interact'&&visit.place.seat&&Math.abs(Math.atan2(Math.sin(visit.place.facing-pet.rotation.y),Math.cos(visit.place.facing-pet.rotation.y)))<.1;
 if(sitting){seatingActive=true;activeSeat=visit.place;}
 const interaction=visit?.stage==='interact'?visit.place.id:null;
 const offset=home.update(t,dt,interaction,restAmount,period);
 const settling=seatingActive&&activeSeat.id==='swing'&&home.settling();
 restAmount=T.MathUtils.damp(restAmount,sitting||settling?1:0,4,dt);
 if(seatingActive){
  pet.position.copy(seatPosition(restAmount,activeSeat.dock,activeSeat.seat));pet.rotation.y=activeSeat.facing;
  if(activeSeat.id==='swing'){pet.position.z+=offset.z;body.position.y+=offset.y;}
  seatOrigin.set(activeSeat.seat[0],.64+body.position.y,activeSeat.seat[2]+(activeSeat.id==='swing'?offset.z:0));
  if(!sitting&&restAmount<.001){
   restAmount=0;seatingActive=false;pet.position.set(...activeSeat.dock);target.copy(pet.position);
   const nextPlace=pendingVisit,nextMove=pendingMove;pendingVisit=null;pendingMove=null;
   if(nextPlace)requestVisit(nextPlace);else if(nextMove)moveTo(nextMove);
  }
 }
 if(applyRestPose)applyRestPose(restAmount,offset);
 if(visit?.stage==='interact'&&!visit.logged&&(!visit.place.seat||restAmount>.98)){
  dailyLife.arrive(visit.place.id,period,visit.source,visit.place.habit);
  if(keeps.enabled){
   const thought=inner.arrive(visit.place.id,visit.source==='手动',innerContext());
   if(thought&&dialogueEnabled)showSpeech(thought,{offerReplies:false});
  }
  if(visit.source==='手动'){
   const place=visit.place.id;
   const found=craft.gather(place);
   if(found)$('bag-help').textContent='上次互动采得：'+found+' ×1';
   if(routine.complete(place)){
    const colors=palettes[season],color=colors[Math.floor(Math.random()*colors.length)];
    gifts.pick(color);displayGifts();dailyLife.record('present',period,'同行');
    showSpeech('谢谢你陪我。送你一朵「'+flowerName(color)+'」，我放进背包啦。',{offerReplies:false});
   }
   const id=place==='lake'?(period==='night'?'moon':period==='sunset'?'sunset':null):
    place==='pavilion'&&weather.state().current==='rain'?'rain':({tea:'tea',swing:'swing',lantern:'light'})[place];
   if(id)keeps.record(id,{season,period,place});
  }
  visit.logged=true;
 }
 const nearby=inside?null:nearbyPlace(GARDEN_PLACES,pet.position),active=visit?.stage==='interact';
 flowerButton.hidden=!rigReady||selectedModel!=='rigged'||!!visit||seatingActive||chat.open||photoMode||$('journal').open||!controlsPanel.hidden||inside;
 bagButton.hidden=!rigReady||selectedModel!=='rigged'||chat.open||photoMode||!controlsPanel.hidden;
 const prompt=$('interact'),label=$('interact-label');
 const available=rigReady&&selectedModel==='rigged'&&(inside||active||!!nearby);
 prompt.disabled=!available;
 // Wait for the player to leave before offering the same action again.
 if(finishedPlace&&!seatingActive&&!visit&&Math.hypot(pet.position.x-finishedPlace.dock[0],pet.position.z-finishedPlace.dock[2])>1.45)finishedPlace=null;
 prompt.hidden=!available||!!visit||seatingActive||(!inside&&!!nearby&&nearby===finishedPlace)||chat.open||photoMode||$('journal').open||!controlsPanel.hidden;
 if(available){
  const verb=inside?'返回庭院':active?'结束互动':nearby.id==='cottage'?'进入听风居':nearby.verb;
  if(label.textContent!==verb)label.textContent=verb;
 }
 if(!visit)$('place-hint').textContent=inside?'听风居':nearby?nearby.name:'紫藤亭 · 月光湖 · 灯笼树';
 landscape.update(t);garden.update(t,weather.state(),sun);
 $('speak').disabled=manualSpeechPending||!rigReady||selectedModel!=='rigged';$('goal-start').disabled=!rigReady||selectedModel!=='rigged';
 if(!document.hidden&&!$('journal').open&&!chat.open&&!photoMode&&rigReady&&t>=welcomeAt){welcomeAt=Infinity;const bond=progress.snapshot();if(dialogueEnabled)showSpeech(routine.greeting(gifts.vase.length?flowerName(gifts.vase.at(-1)):'',realtime)||keeps.greeting()||(bond.bond>=25?'老朋友，你来了。今天也一起走走吧。':bond.bond>=10?'你来了，和我一起走路越来越习惯了吧。':memory.greeting()));if((bond.waveUnlocked||realtime)&&!visit&&!seatingActive&&!gesture&&roam){gesture='Wave';setAction('Wave',true);speechPauseUntil=t+3.4;}}
 void dialogue.tick(dialogueContext(),{visible:$('companion-speech').hidden&&!document.hidden&&!photoMode&&!chat.open&&!visit?.place.line&&!visit?.place.habit&&t>=quietUntil,ready:rigReady&&selectedModel==='rigged'});
}

const beds=planters(scene,gifts,displayGifts,id=>dailyLife.record(id,period,'手动'));
$('plot-open').onclick=()=>{setPhotoMode(true,false,true);beds.open(season);};
$('plot-exit').onclick=()=>setPhotoMode(false);
const closet=wardrobe(bagStorage,look=>expressions?.dress(look),()=>setPhotoMode(false));
let detail=false;
$('wear-open').onclick=()=>{
 setPhotoMode(true,false,false,true);angle=pet.rotation.y;elevation=.1;
 detail=false;$('wear-detail').textContent='看配饰';closet.open(progress.snapshot().bond);
};
$('wear-detail').onclick=()=>{detail=!detail;$('wear-detail').textContent=detail?'看全身':'看配饰';};
const fittingTarget=new T.Vector3();
function fitOutfit(){
 const reserved=Math.min(.53,($('wear-tools').offsetHeight+32)/innerHeight);
 const height=detail?.95:2.68;
 const d=height/(2*Math.tan(camera.fov*Math.PI/360)*(1-reserved));
 fittingTarget.copy(pet.position);fittingTarget.y+=detail?1.86:1.14;
 camera.position.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation)).multiplyScalar(d).add(fittingTarget);
 camera.lookAt(fittingTarget);
 camera.translateY(-d*Math.tan(camera.fov*Math.PI/360)*reserved);
}
const pets=companionPanel(dialogueStorage,outdoors.friends,subject=>{
 viewSubject=subject;angle=subject.rotation.y+.28;elevation=.19;distance=2.85;
},(action,kind,auto)=>{
 dailyLife.record(action,period,auto?'自主':'手动');
 if(keeps.enabled)inner.note(innerContext(),(auto?'我':'我们')+({adopt:'收养了',feed:'喂了',stroke:'摸了摸'})[action]+kind+'。');
});
$('pet-open').onclick=()=>{setPhotoMode(true,false,false,true);pets.open();};
$('pet-exit').onclick=()=>setPhotoMode(false);
const atelier=studio(scene,renderer.domElement);
const photoCapture=createPhotoCapture(renderer.domElement,atelier.compose);
let originalView;
function restoreView(){
 viewSubject=null;
 camera.zoom=1;camera.updateProjectionMatrix();
 [angle,elevation,distance]=originalView;
 $('photo-zoom').value=distance;
 $('shift-x').value=$('shift-y').value=0;
}
function setPhotoMode(on,edit=false,planting=false,fitting=false){
 if(!on){closet.close();$('pet-tools').hidden=true;}
 $('plot-tools').hidden=!planting;
 photoMode=on;document.body.classList.toggle('photo-mode',on);keys.clear();
 $('photo-tools').hidden=!on||edit||planting||fitting;$('decor-tools').hidden=!on||!edit;
 if(on){
  originalView=[angle,elevation,distance];
  $('find-animal').hidden=$('find-sky').hidden=inside;showControls(false);$('companion-speech').hidden=true;
  $('photo-status').textContent='';restoreView();if(planting||fitting)return;atelier.begin(inside,edit);
  $(edit?'decor-place':'photo-exit').focus();
 }else{restoreView();atelier.close();$('controls-toggle')?.focus();}
}
mountSaves(dialogueStorage,()=>progress.save(),()=>setPhotoMode(true,false,true),()=>setPhotoMode(false),()=>{inner.pause();replacingSave=true;});
$('recenter').onclick=()=>{restoreView();$('photo-status').textContent='';};
$('find-animal').onclick=()=>{
 const subject=outdoors.friends[animalIndex++%outdoors.friends.length].root;
 camera.zoom=1;camera.updateProjectionMatrix();
 viewSubject=subject;angle=subject.rotation.y+.24;elevation=.19;distance=3.1;
 $('shift-x').value=$('shift-y').value=0;
 $('photo-status').textContent=subject.name;
};
$('find-sky').onclick=()=>{
 viewSubject='sky';elevation=.08;distance=6;
 $('shift-x').value=$('shift-y').value=0;
 if(['雨后彩虹','流星雨'].includes(naturalEvent))angle=outdoors.yaw;
 $('photo-status').textContent=naturalEvent||'晴夜等流星，雨停看彩虹';
};
const photoTarget=new T.Vector3();
function frameSubject(){
 if(viewSubject==='sky'){
  camera.position.copy(pet.position);camera.position.y+=2.25;
  const lift=.28-elevation;
  const zoom=T.MathUtils.clamp(6/distance,.67,2);
  if(zoom!==camera.zoom){camera.zoom=zoom;camera.updateProjectionMatrix();}
  photoTarget.set(-Math.sin(angle),lift,-Math.cos(angle)).add(camera.position);
  camera.lookAt(photoTarget);
 }else{
  photoTarget.copy(viewSubject.position);photoTarget.y+=$('pet-tools').hidden?.36:.02;
  camera.position.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation)).multiplyScalar(distance).add(photoTarget);
  camera.lookAt(photoTarget);
 }
}
$('decor-open').onclick=()=>setPhotoMode(true,true);
$('decor-save').onclick=()=>{if(atelier.save())setPhotoMode(false);};
$('decor-cancel').onclick=()=>setPhotoMode(false);
$('photo-open').onclick=()=>setPhotoMode(true);$('photo-exit').onclick=()=>setPhotoMode(false);
$('photo-zoom').oninput=()=>distance=Number($('photo-zoom').value);
$('photo-save').onclick=async()=>{
 $('photo-save').disabled=true;$('photo-status').textContent='';
 try{const shot=sceneContext(),blob=await photoCapture.request(),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=photoFilename(season);link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);$('photo-status').textContent='照片已保存';let thumbnail;try{const bitmap=await createImageBitmap(blob),thumb=document.createElement('canvas');thumb.width=220;thumb.height=Math.round(220*bitmap.height/bitmap.width);thumb.getContext('2d').drawImage(bitmap,0,0,thumb.width,thumb.height);bitmap.close();thumbnail=thumb.toDataURL('image/jpeg',.7);}catch{}progress.photo(thumbnail);if(keeps.enabled)inner.note(innerContext(),'我们留了一张照片。');keeps.record('photo',shot);}
 catch{$('photo-status').textContent='保存失败，请重试';}finally{$('photo-save').disabled=false;}
};
document.addEventListener('keydown',event=>{if(photoMode&&!$('save-panel').open&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();setPhotoMode(false);}});
const canvas=renderer.domElement;
let drive=0,runPull=0;
const heading=new T.Vector3();
const promptAnchor=new T.Vector3();
function positionPrompt(){
 const button=$('interact');
 if(button.hidden)return;
 const p=promptAnchor.copy(pet.position);
 p.y+=1.18-restAmount*.35;
 const range=p.distanceTo(camera.position);
 p.project(camera);
 const x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2;
 if(p.z< -1||p.z>1||x<0||x>innerWidth){
  button.style.visibility='hidden';return;
 }
 button.style.visibility='visible';
 const w=button.offsetWidth,h=button.offsetHeight;
 const gap=T.MathUtils.clamp(.26*innerHeight*camera.projectionMatrix.elements[5]/range,54,145);
 const left=x+gap+w>innerWidth-10&&x-gap-w>=10;
 const px=T.MathUtils.clamp(left?x-gap-w:x+gap,10,innerWidth-w-10);
 let py=y-h/2;
 for(const id of ['companion-speech','reward-toast','companion-hud']){
  const el=$(id);
  if(!el||el.hidden||!el.offsetWidth||el.style.visibility==='hidden')continue;
  const r=el.getBoundingClientRect();
  if(px<r.right+6&&px+w>r.left-6&&py<r.bottom+8&&py+h>r.top-8)
   py=id==='companion-hud'?r.top-h-10:r.bottom+10;
 }
 button.style.left=Math.round(px)+'px';
 button.style.top=Math.round(T.MathUtils.clamp(py,64,Math.max(64,innerHeight-h-79)))+'px';
 button.classList.toggle('on-left',left);
}
const input=touchControls(canvas,$('walk-stick'),(dx,dy)=>{
 angle-=dx*.007;elevation=T.MathUtils.clamp(elevation+dy*.004,.08,1.2);
},change=>{distance=T.MathUtils.clamp(distance+change,2.8,18);},e=>{
 if(photoMode)return;
 drive=0;
 const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);if(ray.ray.intersectPlane(walkPlane,groundHit)){roam=false;toggle('roam',false);moveTo(groundHit,true); }
},()=>chat.open||$('journal').open);
canvas.onwheel=e=>{if(chat.open)return;if(innerHeight<700&&!e.ctrlKey)return;e.preventDefault();distance=T.MathUtils.clamp(distance+e.deltaY*.007,2.8,18);};
window.onkeydown=e=>{if(chat.open||photoMode||$('journal').open)return;if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.target.closest('select,input,textarea')||e.target.closest('button')&&[' ','Enter'].includes(e.key))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.key.toLowerCase()==='f'&&!e.repeat){if(controlsPanel.hidden&&(!visit||visit.stage==='interact')&&(!seatingActive||visit))$('interact').click();return;}keys.add(e.key.toLowerCase());if(e.key===' '&&!e.repeat)jump();};window.onkeyup=e=>keys.delete(e.key.toLowerCase());window.onblur=()=>{keys.clear();drive=0;};
let viewTop=0,viewHeight=innerHeight,cameraFraming=1;
function resize(){const narrow=innerWidth<650,wide=innerWidth>=1100,height=Math.max(360,innerHeight);viewTop=wide?0:narrow?118:70;const bottom=62;viewHeight=Math.max(100,height-viewTop-bottom);cameraFraming=Math.max(1,height/viewHeight*.88);camera.aspect=innerWidth/height;camera.setViewOffset(innerWidth,height,0,height/2-(viewTop+viewHeight/2),innerWidth,height);camera.updateProjectionMatrix();renderer.setSize(innerWidth,height);renderer.setViewport(0,0,innerWidth,height);}window.onresize=resize;resize();
// Compose the conversation separately so orbit, zoom and follow settings survive closing.
let closeness=0;
const chatTarget=new T.Vector3(),chatEye=new T.Vector3();
const readingLight=new T.DirectionalLight(0xffdfc2,0);
scene.add(readingLight,readingLight.target);
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function frameChat(dt,active){
 if(!closeness&&!active)return;
 closeness=reduceMotion.matches?Number(active):T.MathUtils.clamp(closeness+(active?1:-1)*dt/1.05,0,1);
 const blend=T.MathUtils.smoothstep(closeness,0,1);
 const h=Math.max(innerHeight,360),stack=innerWidth<=640&&innerHeight>480;
 const yaw=angle+restAmount*Math.atan2(Math.sin(pet.rotation.y-angle),Math.cos(pet.rotation.y-angle));
 const range=stack?3.65:2.55;
 chatTarget.copy(pet.position);chatTarget.y+=1.64-restAmount*.28;
 chatEye.set(Math.sin(yaw)*range,.21,Math.cos(yaw)*range).add(chatTarget);
 camera.position.lerp(chatEye,blend);
 chatTarget.lerpVectors(center,chatTarget,blend);
 camera.lookAt(chatTarget);
 const side=stack?0:Math.min(innerWidth*.255,204);
 const top=h/2-(viewTop+viewHeight/2);
 camera.setViewOffset(innerWidth,h,side*blend,T.MathUtils.lerp(top,stack?h*.226:0,blend),innerWidth,h);
 readingLight.position.copy(camera.position);readingLight.position.y+=1.2;
 readingLight.target.position.copy(chatTarget);readingLight.intensity=.46*blend;
}
let lastPause=null,walkRecorded=false,nextInvitation=10,offeredWish=false;
function lifeContext(){return {...companionState,personal:keeps.enabled?inner.goal().place:null,season,period,routine:realtime?schedule(new Date()).event:null,weather:weather.state().current};}
let nextThought=65,lastIdea='',lastPromise;
function invite(){
 const promise=keeps.enabled&&inner.due(innerContext());
 const wish=routine.wish(),rain=weather.state().current==='rain',tired=companionState.energy<45;
 const ask=!promise&&!offeredWish&&!wish.done&&!rain&&!tired;
 const id=promise?promise.place:rain||tired?'pavilion':ask?wish.place:realtime?schedule(new Date()).place:
  ({dawn:'courtyard',day:'tea',sunset:'lake',night:'lantern'})[period];
 const line=promise?'还记得我们的约定吗？'+inner.describe(promise).split(' · ')[1]+'，现在出发吗？':rain?'一起去亭子里听听雨，好吗？':tired?'走得有点累了，陪我坐一会儿？':
  ask?'今天想和你'+wish.title+'，好吗？':({
   courtyard:'陪我去院里看看新开的花吧？',tea:'茶还热着，要不要一起喝一杯？',
   lake:'一起去湖边看晚霞，好吗？',lantern:'陪我去点亮树上的灯笼吧？',
   swing:'想去荡秋千，你陪我去吗？',pavilion:'夜深了，去亭里坐坐好吗？'
  })[id];
 if(promise)lastPromise=promise;
 if(ask)offeredWish=true;
 nextInvitation=t+180+Math.random()*60;
 showSpeech(line,{offerReplies:false});speechPauseUntil=t+11;
 const replies=$('speech-replies');replies.hidden=false;
 for(const accept of [true,false]){
  const button=document.createElement('button');button.type='button';button.textContent=accept?'一起去':'待会儿';
  button.onclick=()=>{
   speechPauseUntil=0;
   if(accept){cancelVisit();requestVisit(id);}
   else quietUntil=t+15;
   showSpeech(accept?'好呀，我们出发。':'好，等你有空再去。',{offerReplies:false,pause:false});
  };
  replies.append(button);
 }
 clearTimeout(speechTimer);speechTimer=setTimeout(()=>$('companion-speech').hidden=true,11000);
}
function updateLife(dt,chatting){
 if(inside){if(roam)crossDoor(false);return;}
 const free=roam&&!$('journal').open&&!visit&&!autoTour&&!seatingActive&&!gesture&&!chatting&&!photoMode&&!document.hidden&&t>=speechPauseUntil&&t>=quietUntil;
 if(!free||selectedModel==='rigged'&&!rigReady){walkRecorded=false;return;}
 if(naturalPause){
  if(lastPause!==naturalPause.start){dailyLife.record(naturalPause.kind,period);lastPause=naturalPause.start;}
  return;
 }
 if(selectedModel==='rigged'&&!runMode&&!keys.has('shift')&&welcomeAt===Infinity){
  if(controlsPanel.hidden&&$('companion-speech').hidden&&!drive&&!keys.size){
   const care=pets.auto(dt,pet.position);
   if(care){
    speechPauseUntil=t+2.8;gesture='Nod';setAction('Nod',true);
    if(dialogueEnabled)showSpeech(care,{offerReplies:false});
    return;
   }
  }
  const waiting=keeps.enabled&&inner.data.plans.length?inner.due(innerContext()):null;
  if(dialogueEnabled&&(t>=nextInvitation||waiting&&waiting!==lastPromise)&&controlsPanel.hidden&&$('companion-speech').hidden&&!keys.size&&!drive){
   invite();return;
  }
  if(dialogueEnabled&&t>=nextInvitation&&t<23)return;
  if(keeps.enabled&&dialogueEnabled&&t>=nextThought&&controlsPanel.hidden&&$('companion-speech').hidden&&!keys.size&&!drive){
   nextThought=t+155+Math.random()*70;
   const g=inner.goal();
   if(lastIdea!==g.idea){lastIdea=g.idea;showSpeech(g.idea,{offerReplies:false});return;}
  }
  const place=dailyLife.next(dt,GARDEN_PLACES,pet.position,lifeContext());
  if(place){
   naturalPauses.cancel(t);
   visit={place,life:true,stage:'travel',until:Infinity};
   moveTo(new T.Vector3(...place.dock));
   return;
  }
 }
 if(t>nextRoam||Math.hypot(target.x-pet.position.x,target.z-pet.position.z)<.15){
  const a=pet.rotation.y+(Math.random()-.5)*2.5,r=3+Math.random()*3;
  moveTo(pet.position.clone().add(new T.Vector3(Math.sin(a)*r,0,Math.cos(a)*r)));
  nextRoam=t+24;
  if(!walkRecorded&&selectedModel==='rigged'&&!runMode){dailyLife.record('walk',period);walkRecorded=true;}
 }
}
function tick(){if(replacingSave)return;requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.05);atmosphereTime+=dt;if(!photoMode)t+=dt;const motionDt=photoMode?0:dt;const chatting=chat.open&&!photoMode;
const blocked=chatting||photoMode||$('journal').open||document.hidden;
if(blocked){keys.clear();input.clear();drive=0;}
const {stick}=input;
const axis=steering(Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))+stick.x,
 Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'))+stick.z,angle);
const strength=Math.hypot(axis.x,axis.z);
if(strength){
 if(!drive||visit||roam||gesture){
  if(portrait){portrait=false;toggle('portrait',false);distance=fullDistance();}
  naturalPauses.cancel(t);quietUntil=0;speechPauseUntil=0;cancelVisit();gesture=null;
  roam=false;toggle('roam',false);ring.visible=false;
 }
 heading.set(axis.x,0,axis.z).normalize();
}
if(!strength&&(roam||visit||gesture))drive=0;
const wasDriving=drive>0;
drive=T.MathUtils.damp(drive,strength,strength?12:20,dt);
if(!strength&&drive<.025)drive=0;
if(wasDriving&&!drive&&!visit&&!roam&&!seatingActive)target.copy(pet.position);
if(!photoMode)naturalPause=naturalPauses.update(t,{eligible:!chatting&&!document.hidden&&roam&&rigReady&&!visit&&!gesture&&!runMode&&!keys.has('shift')&&!$('journal').open&&t>=speechPauseUntil&&t>=quietUntil,energy:companionState.energy,place:sceneContext().place});updateLife(motionDt,chatting);
while(route.length&&Math.hypot(route[0].x-pet.position.x,route[0].z-pet.position.z)<.08)route.shift();
const waypoint=route.length?new T.Vector3(route[0].x,0,route[0].z):target;
const delta=drive?heading.clone():waypoint.clone().sub(pet.position).setY(0),moving=!chatting&&!photoMode&&!naturalPause&&!seatingActive&&t>=speechPauseUntil&&(selectedModel!=='rigged'||rigReady)&&delta.length()>.07,isRunning=selectedModel==='rigged'&&rigReady&&(runMode||keys.has('shift'));locomotionSpeed=T.MathUtils.damp(locomotionSpeed,isRunning?runSpeed:roam&&!drive?(companionState.energy<45?.28:companionState.delighted?.39:period==='night'?.30:.32):.32,9,dt);if(moving){const step=Math.min(delta.length(),dt*(drive||1)*(selectedModel==='rigged'?locomotionSpeed:1.6));pet.position.add(delta.normalize().multiplyScalar(step));(inside?roomBounds:keepOutsideGarden)(pet.position);if(drive)target.copy(pet.position);const desired=Math.atan2(delta.x,delta.z);pet.rotation.y+=Math.atan2(Math.sin(desired-pet.rotation.y),Math.cos(desired-pet.rotation.y))*(1-Math.exp(-dt*13));}else ring.visible=false;
currentActivity=t<quietUntil?'quiet':moving?(visit?.stage==='travel'?'travel':isRunning?'run':'walk'):seatingActive?'rest':naturalPause?'pause':'idle';
if(seatingActive)keepOutsideLake(pet.position);else (inside?roomBounds:keepOutsideGarden)(pet.position);
const jumping=selectedModel==='rigged'?gesture==='HappyJump':t-jumpStart<.85;pet.position.y=selectedModel!=='rigged'&&jumping?Math.sin((t-jumpStart)/.85*Math.PI)*.85:0;body.position.y=selectedModel==='prototype'?(moving?Math.abs(Math.sin(t*9))*.055:Math.sin(t*2)*.018):0;body.rotation.z=selectedModel==='prototype'&&moving?Math.sin(t*9)*.035:0;if(selectedModel==='prototype')character.update(t,moving);
conversationPose?.reset();naturalPose?.reset();
if(mixer&&selectedModel==='rigged'){applyRestPose?.reset?.();setAction(seatingActive?'IdleBreathing':moving?(isRunning?'Running':'Walking'):gesture||'IdleBreathing');mixer.update(motionDt);}updateVisit(motionDt,moving);
if(!photoMode&&(chatting||t<speechPauseUntil)&&!seatingActive&&!(visit?.stage==='interact'&&visit.place.seat)){const desired=Math.atan2(camera.position.x-pet.position.x,camera.position.z-pet.position.z);pet.rotation.y+=Math.atan2(Math.sin(desired-pet.rotation.y),Math.cos(desired-pet.rotation.y))*Math.min(1,dt*2.8);}
if(selectedModel==='rigged')naturalPose?.update(naturalPause);
expressions?.update(t);
if(selectedModel==='rigged')silkMotion?.(motionDt,pet.rotation.y,moving?(isRunning?1:.39):0,inside?.08:weather.state().wind,restAmount);
if(selectedModel==='rigged')conversationPose?.update(t,motionDt,camera,pet.rotation.y,{moving,seated:seatingActive});
if(!document.hidden&&!photoMode&&rigReady&&selectedModel==='rigged')progress.update(dt,{indoors:inside,activity:visit?.stage==='interact'?visit.place.id:null,moving,running:isRunning,resting:seatingActive&&restAmount>.8,quiet:t<quietUntil,weather:weather.state().current,...sceneContext()});
if(t>=nextProgressRefresh){companionState=progress.snapshot();nextProgressRefresh=t+.5;renderJourneyHUD(companionState);if($('journal').open)renderJournal(companionState);}
for(const button of motionButtons)button.setAttribute('aria-pressed',String(selectedModel==='rigged'&&rigReady&&!moving&&(gesture===button.dataset.motion||!gesture&&button.dataset.motion==='IdleBreathing')));
const waiting=selectedModel==='rigged'?!rigReady:selectedModel==='meshy'?!modelReady:false;const failed=selectedModel==='rigged'?rigFailed:modelFailed;
$('status').textContent=waiting?(failed?'加载失败':'模型加载中'):visit?.life?lifeStatus():gesture&&selectedModel==='rigged'?motionNames[gesture]:jumping?'跳跃中':moving?(selectedModel==='meshy'?'正在移动':isRunning?'正在跑步':'正在散步'):portrait?'近距离查看':t<quietUntil?'安静陪伴':naturalPause?({flowers:'停下看花',view:'望望远方',sleeve:'整理衣袖'}[naturalPause.kind]):roam?'看看花海的风景':selectedModel==='rigged'?'待机呼吸':'庭院休息中';
const desiredCenter=follow||portrait?pet.position.clone().add(new T.Vector3(0,portrait?1.65:1.15,0)):viewAnchor;
if(follow&&!portrait&&drive&&!blocked)desiredCenter.addScaledVector(heading,drive*.32);
center.lerp(desiredCenter,1-Math.exp(-dt*(drive?7:4)));
runPull=T.MathUtils.damp(runPull,moving&&isRunning&&follow&&!portrait&&!reduceMotion.matches ? .10 : 0,3,dt);
const cameraDistance=inside?Math.min(7,distance*cameraFraming):distance*cameraFraming*(1+runPull);camera.position.set(center.x+Math.sin(angle)*Math.cos(elevation)*cameraDistance,center.y+Math.sin(elevation)*cameraDistance,center.z+Math.cos(angle)*Math.cos(elevation)*cameraDistance);camera.lookAt(center);frameChat(dt,chatting);if(photoMode){if(viewSubject)frameSubject();if(!$('wear-tools').hidden)fitOutfit();else if($('plot-tools').hidden)atelier.frame(camera);else beds.frame(camera);$('photo-zoom').value=distance;}garden.fadePosts(camera.position,pet.position,dt);camera.updateMatrixWorld();positionSpeech();updateRewardNotice(dt);positionPrompt();if(!inside){weather.update(pet.position,atmosphereTime,dt);flowers.setWind(weather.state().wind);}ambientSound.update({moving:!document.hidden&&!photoMode&&moving,running:isRunning,season,...weather.state(),weather:weather.state().current});if(!inside){flowers.update(pet.position,t,center);wildlife.update(t,motionDt,pet.position,season,period,weather.state());
 if(!$('pet-tools').hidden)outdoors.friends.find(f=>f.root===viewSubject)?.update(0,pet.position,dt);
 const eventName=outdoors.update(photoMode&&viewSubject!=='sky'?0:dt,camera,pet.position,season,period,weather.state(),angle);
 if(eventName!==naturalEvent){
  if(viewSubject==='sky')$('photo-status').textContent=eventName||'晴夜等流星，雨停看彩虹';
  naturalEvent=eventName;
  $('find-sky').textContent=eventName||'望天空';
  $('photo-open').textContent=eventName?'拍照 · '+eventName:'拍照观景';
 }
 lighting.update(camera,pet.position,weather.state(),t,deckHeight(pet.position.x,pet.position.z));}else room.update(camera,pet.position,period);renderer.render(inside?room.scene:scene,camera);photoCapture.captureFrame();}
void startMusic(true);void startAmbient(true);
tick();
