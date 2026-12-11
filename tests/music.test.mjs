import assert from 'node:assert/strict';
import {composeSeason,createSeasonMusic,SEASON_SCORES} from '../season-music.js';
for(const season of Object.keys(SEASON_SCORES)){
 const score=composeSeason(season),next=composeSeason(season,1);
 assert(score.duration>110&&score.duration<160,'Fresh variation every two to three minutes');
 assert.notDeepEqual(score.events,next.events,'Variations change the composition');
 assert.deepEqual(score,composeSeason(season),'Original score is deterministic');
 assert(score.events.length<230);
 for(const note of score.events){assert(note.at>=0&&note.at<score.duration);assert(note.midi>=33&&note.midi<=88);assert(note.duration>0&&note.volume>0&&note.volume<.1);}
}
let factoryCalls=0,callback,scheduled=0,cleared=0;
const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}});
const node=()=>({gain:param(),frequency:param(),delayTime:param(),threshold:param(),ratio:param(),connect(){},disconnect(){}});
const context={currentTime:0,state:'suspended',destination:{},createGain:node,createDynamicsCompressor:node,createDelay:node,createBiquadFilter:node,createOscillator:()=>({...node(),start(){scheduled++;},stop(){}}),async resume(){this.state='running';},async suspend(){this.state='suspended';},async close(){this.state='closed';}};
const music=createSeasonMusic({contextFactory:()=>{factoryCalls++;return context;},setTimer:fn=>{callback=fn;return 1;},clearTimer:()=>cleared++});
music.setSeason('winter');assert.equal(factoryCalls,0,'No audio context or sound until user enables music');
assert.equal(await music.setEnabled(true),true);assert.equal(factoryCalls,1);assert(scheduled>0);
await music.setPaused(true);const paused=scheduled;context.currentTime+=10;callback();assert.equal(scheduled,paused,'Background tab schedules no sound');
await music.setPaused(false);assert(scheduled>paused);
music.setSeason('autumn');context.currentTime+=1;callback();
music.setVolume(100);music.setVolume(NaN);
const beforeStop=scheduled;await music.setEnabled(false);context.currentTime+=20;callback();assert.equal(scheduled,beforeStop,'Off stops scheduler');assert.equal(cleared,1);
await music.setEnabled(true);assert.equal(factoryCalls,1,'One reusable audio context');
context.currentTime+=200;callback();context.currentTime+=1;callback();assert(scheduled>beforeStop,'Long playback moves to next score');
music.dispose();assert.equal(context.state,'closed');
const unsupported=createSeasonMusic({contextFactory:()=>{throw Error('Unavailable');}});assert.equal(await unsupported.setEnabled(true),false);
// Autoplay can leave resume() pending indefinitely. The startup attempt must not block
// a later trusted click from retrying the same audio context.
const blockedContext={...context,state:'suspended',resume:()=>new Promise(()=>{})};
const blocked=createSeasonMusic({contextFactory:()=>blockedContext,setTimer:()=>1,clearTimer:()=>{}});
assert.equal(await blocked.setEnabled(true,{attempt:true}),false);
blockedContext.resume=async()=>{blockedContext.state='running';};
assert.equal(await blocked.setEnabled(true),true);blocked.dispose();
console.log('Four seasonal scores, variations, opt-in playback, pause/resume and cleanup passed.');
