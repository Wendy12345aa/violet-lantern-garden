import assert from 'node:assert/strict';
import {steering,nearbyPlace} from '../exploration.js';
import {GARDEN_PLACES} from '../garden-places.js';
const up=steering(0,-1,Math.PI/2);
assert.ok(Math.abs(up.x+1)<1e-6&&Math.abs(up.z)<1e-6);
for(const [x,z,n] of [[.4,0,.4],[1,1,1],[0,0,0]]){
 const v=steering(x,z,.8);
 assert.ok(Math.abs(Math.hypot(v.x,v.z)-n)<1e-6);
}
for(const p of GARDEN_PLACES)assert.equal(nearbyPlace(GARDEN_PLACES,{x:p.dock[0],z:p.dock[2]}),p);
assert.equal(nearbyPlace(GARDEN_PLACES,{x:0,z:0}),null);
const spot=[GARDEN_PLACES[0]], [x,,z]=spot[0].dock;
assert.equal(nearbyPlace(spot,{x,z:z+1.1}),spot[0]);
assert.equal(nearbyPlace(spot,{x,z:z+1.2}),null);
console.log('Exploration OK');
