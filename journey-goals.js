export function currentJourneyGoal(state,scene={}){
 const completed=new Set(state.memories.map(m=>m.id)),a=state.activity||{};
 const reward=()=>{const points=Math.max(0,Math.min(2,state.dailyCap-state.earned,100-state.bond));return '回忆 +1'+(points?' · 亲密度 +'+points:'');};
 const memory=(id,title,detail,action,cta)=>({id,title,detail,action,cta,reward:reward()});
 if(!completed.has('rest'))return memory('rest','一起在紫藤亭坐一会儿',`坐稳后停留 ${Math.floor(a.resting||0)} / 6 秒`,'pavilion','去亭子');
 if(!completed.has('photo'))return memory('photo','留下一张花海合照','调整取景，再点「保存照片」','photo','去拍照');
 if(!completed.has('lantern'))return memory('lantern','一起点亮灯笼树','到树下，一起把灯点亮。','lantern','去点灯');
 if(scene.season==='winter'&&!completed.has('winter'))return memory('winter','一起看看这场雪',`在冬日花海停留 ${Math.floor(a.winter||0)} / 60 秒`,'walk','一起走走');
 if(scene.period==='sunset'&&!completed.has('sunset'))return memory('sunset','去湖边等一会儿晚霞',`湖边停留 ${Math.floor(a.shore||0)} / 5 秒`,'lake','去湖边');
 if(scene.period==='night'&&!completed.has('moon'))return memory('moon','一起看湖面的月光',`湖边停留 ${Math.floor(a.shore||0)} / 5 秒`,'lake','去湖边');
 if(!completed.has('walk'))return memory('walk','沿着花海散步两分钟',`同行 ${Math.floor(a.walking||0)} / 120 秒`,'walk','一起走走');
 if(state.quietUnlocked&&!completed.has('quiet'))return memory('quiet','不用说话，也陪一会儿',`安静陪伴 ${Math.floor(a.quiet||0)} / 30 秒`,'quiet','安静待会儿');
 if(state.next)return {id:'bond',title:`慢慢走到「${state.next.name}」`,detail:state.earned>=state.dailyCap?'今天的亲密成长已满，回忆仍能继续收藏。':`还差 ${state.next.at-state.bond} 点亲密度；散步、回应和赏景都会留下积累。`,action:'journal',cta:'看看手记',reward:state.next.at===25?'解锁花间短笺':state.next.at===50?'解锁见面招呼':state.next.at===80?'解锁新的短笺与称呼':'解锁安静陪伴'};
 return {id:'together',title:'继续写我们的日常',detail:'不用赶进度，今天想去哪儿都可以。',action:'walk',cta:'一起走走',reward:'一路相伴'};
}
export function createRewardFeedback({onShow=()=>{},setTimer=setTimeout,clearTimer=clearTimeout}={}){
 let points=0,memories=[],unlocks=[],timer=null;
 function flush(){timer=null;const title=memories.length?'回忆达成 · '+memories.join('、'):unlocks.length?'关系更进一步':'同行成长';const detail=[points>0?'亲密度 +'+points:'',...unlocks].filter(Boolean).join(' · ');points=0;memories=[];unlocks=[];onShow({title,detail});}
 function schedule(){if(timer!==null)clearTimer(timer);timer=setTimer(flush,120);}
 return {reward(event){points+=event.points;schedule();},memory(entry){memories.push(entry.title);schedule();},unlock(stage){const label={熟悉:'解锁安静陪伴',亲近:'解锁花间短笺',知己:'解锁见面招呼',相伴:'解锁新的短笺与称呼'}[stage.name]||'';unlocks.push('「'+stage.name+'」'+(label?' · '+label:''));schedule();}};
}

export function invitationText(goal){return ({rest:'去亭子里坐坐，好吗？',photo:'想和你留一张合照。',lantern:'一起去点亮那盏灯吧。',winter:'陪我看看这场雪？',sunset:'去湖边等一会儿晚霞？',moon:'陪我去看看湖面的月光？',walk:'沿着花路，再走一会儿？',quiet:'不用说话，也陪我一会儿。',bond:'今天想和你慢慢走。',together:'今天想走哪一条花路？'})[goal.id]||goal.title;}
