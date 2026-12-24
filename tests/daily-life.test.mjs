import assert from 'node:assert/strict';
import {chooseActivity,createDailyLife} from '../daily-life.js';
import {GARDEN_PLACES as places} from '../garden-places.js';
const actor={x:0,z:0},state={period:'day',season:'spring',weather:'clear',energy:30,mood:80};
for(let i=0;i<10;i++){
 const pick=chooseActivity(places,actor,state,[],()=>i/10);
 assert.ok(pick.seat);
 assert.notEqual(chooseActivity(places,actor,state,[pick.id],()=>i/10).id,pick.id);
}
let data=null;
const storage={getItem:()=>data,setItem:(_,v)=>data=v};
const opts={random:()=>0,now:()=>1000};
const life=createDailyLife(storage,opts);
assert.equal(life.next(10,places,actor,state),null);
const first=life.next(3,places,actor,state);
assert.equal(data,null);
life.arrive(first.id,'day','自主');
assert.notEqual(createDailyLife(storage,opts).next(20,places,actor,state).id,first.id);
for(let i=0;i<50;i++)life.record(i%2?'walk':'flowers','day');
life.record('walk','day');
assert.equal(JSON.parse(data).length,40);
assert.equal(JSON.parse(data)[1].id,'flowers');
console.log('Daily life OK');

const fresh={...state,energy:90};
for(const [extra,habit] of [
 [{period:'dawn'},'dawn'],[{weather:'rain'},'rain'],[{period:'sunset'},'sunset'],
 [{period:'night'},'dusk'],[{season:'winter'},'warm'],[{delighted:true},'gift'],
 [{mood:64},'calm'],[{},'play']
]){
 const routine=createDailyLife(null,opts);
 const plan=routine.next(20,places,actor,{...fresh,...extra});
 assert.equal(plan.habit,habit);
 routine.arrive(plan.id,extra.period||'day','自主',habit);
 assert.notEqual(routine.next(60,places,actor,{...fresh,...extra}).habit,habit);
}
const {createCompanionProgress}=await import('../companion-progress.js');
const progress=createCompanionProgress(null);
progress.receiveFlower();
assert.equal(progress.snapshot().moodName,'满心欢喜');
assert.equal(progress.snapshot().bond,0);
for(let i=0;i<401;i++)progress.update(.25,{});
assert.equal(progress.snapshot().delighted,false);
console.log('Habits and gift mood OK');
