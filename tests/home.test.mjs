import assert from 'node:assert/strict';
import {GARDEN_PLACES} from '../garden-places.js';
import {planGardenRoute,gardenSegmentClear} from '../navigation.js';
import {createCompanionProgress} from '../companion-progress.js';
import {homeStops} from '../home-plan.js';

for(const a of [...GARDEN_PLACES,{dock:[0,0,0]}])for(const b of GARDEN_PLACES){
 let p={x:a.dock[0],z:a.dock[2]};
 const dest={x:b.dock[0],z:b.dock[2]};
 for(const v of planGardenRoute(p,dest)){
  assert(gardenSegmentClear(p,v),b.name);
  p=v;
 }
 assert(Math.hypot(p.x-dest.x,p.z-dest.z)<.01,b.name);
}
let time=Date.now(),data;
const storage={getItem:()=>data,setItem:(_,v)=>{data=v;}};
for(const place of homeStops){
 const progress=()=>createCompanionProgress(storage,{now:()=>time});
 assert.equal(progress().visit(place.id),2);
 assert.equal(progress().visit(place.id),0);
}
time+=1200001;
assert.equal(createCompanionProgress(storage,{now:()=>time}).visit('tea'),2);
console.log('All garden destinations reachable and home rewards persist across reloads.');
