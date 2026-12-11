import assert from 'node:assert/strict';
import {createCompanionProgress} from '../companion-progress.js';
import {createNaturalPauses,createNaturalPose} from '../natural-pauses.js';
import {createAmbientSound} from '../ambient-sound.js';
import * as T from '../three.module.js';
let time=new Date(2026,11,11,12).getTime();const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};let discoveries=0;
const progress=createCompanionProgress(storage,{now:()=>time,onMemory:()=>discoveries++}),context={moving:true,running:false,season:'spring',period:'day',place:'meadow',weather:'clear'};
assert.equal(progress.reply(),1);assert.equal(progress.reply(),0,'Click spam earns no extra bond or mood');
const originalMood=progress.snapshot().mood;for(let i=0;i<100;i++)progress.reply();assert.equal(progress.snapshot().mood,originalMood);
for(let i=0;i<610;i++){time+=200;progress.update(.2,context);}
assert(progress.snapshot().memories.some(m=>m.id==='walk'));
progress.visit('lantern');progress.visit('lantern');assert.equal(discoveries,2,'Repeated lantern interactions do not duplicate memories');
progress.photo('https://example.test/not-an-allowed-thumbnail');assert(!progress.snapshot().memories.find(m=>m.id==='photo').photo);
progress.photo('data:image/jpeg;base64,AAAA');assert.equal(progress.snapshot().memories.find(m=>m.id==='photo').photo,'data:image/jpeg;base64,AAAA');
progress.photo('data:image/jpeg;base64,BBBB');assert.equal(progress.snapshot().memories.find(m=>m.id==='photo').photo,'data:image/jpeg;base64,AAAA','First photo memory is preserved');
for(let i=0;i<100;i++){time+=61000;progress.reply();}assert.equal(progress.snapshot().earned,12,'Daily cap enforced');assert.equal(progress.snapshot().bond,12);
const earned=progress.snapshot().bond;time+=30*86400000;const restored=createCompanionProgress(storage,{now:()=>time});assert.equal(restored.snapshot().bond,earned,'Absence never reduces bond');assert.equal(restored.snapshot().earned,0);
for(let day=0;day<4;day++){time+=86400000;for(let i=0;i<12;i++){time+=61000;restored.reply();}}
assert(restored.snapshot().storyUnlocked&&restored.snapshot().waveUnlocked&&restored.snapshot().quietUnlocked);
const energy=restored.snapshot().energy;for(let i=0;i<400;i++)restored.update(.2,{...context,running:true});assert(restored.snapshot().energy<energy);
for(let i=0;i<400;i++)restored.update(.2,{...context,moving:false,resting:true,quiet:true});assert(restored.snapshot().energy>energy-5);assert(restored.snapshot().memories.some(m=>m.id==='rest'));assert(restored.snapshot().memories.some(m=>m.id==='quiet'));
const pauses=createNaturalPauses({random:()=>0});assert.equal(pauses.update(0),null);let pause=pauses.update(29);assert.equal(pause.kind,'flowers');assert.equal(pauses.update(30,{eligible:false}),null,'Manual control cancels the pause');assert.equal(pauses.update(31),null);pause=pauses.update(60,{place:'lake'});assert.equal(pause.kind,'view');
const model=new T.Group(),head=new T.Bone(),arm=new T.Bone(),hand=new T.Bone();head.name='mixamorigHead';arm.name='mixamorigRightForeArm';hand.name='mixamorigRightHand';model.add(head,arm);arm.add(hand);
const pose=createNaturalPose(model);for(let i=0;i<300;i++){pose.reset();const original=[head,arm,hand].map(b=>b.quaternion.clone());pose.update({kind:['flowers','view','sleeve'][i%3],progress:(i%100)/100});pose.reset();for(let j=0;j<3;j++)assert([head,arm,hand][j].quaternion.equals(original[j]),'Natural pose restores every frame');}
const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}}),node=()=>({gain:param(),frequency:param(),connect(){},disconnect(){}});let sounds=0,contexts=0;
const ctx={sampleRate:100,currentTime:0,state:'suspended',destination:{},createGain:node,createBiquadFilter:node,createBuffer:()=>({getChannelData:()=>new Float32Array(200)}),createBufferSource:()=>({...node(),start(){sounds++;},stop(){}}),async resume(){this.state='running';},async suspend(){this.state='suspended';}};
const ambient=createAmbientSound({contextFactory:()=>{contexts++;return ctx;}});ambient.update({moving:true});assert.equal(contexts,0,'No sound before enable');await ambient.setEnabled(true);assert.equal(sounds,2,'Only reusable wind/rain loops at startup');
ambient.update({moving:true});const first=sounds;ambient.update({moving:true});assert.equal(sounds,first,'Footstep cadence prevents frame-rate spam');ctx.currentTime+=1;ambient.update({moving:true,weather:'rain',rain:1});assert.equal(sounds,first+1);
await ambient.setPaused(true);ctx.currentTime+=2;ambient.update({moving:true});assert.equal(sounds,first+1,'Background is silent');await ambient.setPaused(false);await ambient.setEnabled(false);ambient.update({moving:true});assert.equal(sounds,first+1);await ambient.setEnabled(true);assert.equal(contexts,1,'Reuses shared context');ambient.dispose();
console.log('Daily-capped bond, no absence penalty, unlocks, memories, natural interruption and ambient audio lifecycle passed.');
