import assert from 'node:assert/strict';
import {BENCH_OBSTACLE,LAKE_OBSTACLE,keepOutsideGarden,gardenSegmentClear,planGardenRoute} from '../navigation.js';
import {seatPosition} from '../seat-transition.js';
const dock=[-7.99,0,-6.45],seat=[-7.99,0,-7.85];
for(let i=0;i<=1000;i++){
 const amount=i/1000,p=seatPosition(amount,dock,seat);
 assert(Number.isFinite(p.x)&&Number.isFinite(p.z));
 if(amount<=.5)assert.deepEqual(p,{x:dock[0],y:0,z:dock[2]},'Straightening happens clear of the bench');
 const reverse=seatPosition(1-(1000-i)/1000,dock,seat);assert(Math.hypot(p.x-reverse.x,p.z-reverse.z)<1e-12);
}
assert.deepEqual(seatPosition(1,dock,seat),{x:seat[0],y:0,z:seat[2]});
const points=[{x:dock[0],z:dock[2]},{x:-8,z:-7.85},{x:0,z:0},{x:9,z:-7},{x:9,z:-1.9}];
for(let i=0;i<40;i++)points.push({x:Math.sin(i*3.7)*18,z:Math.cos(i*1.7)*18});
let routes=0;
for(const a of points)for(const b of points){
 let current=keepOutsideGarden({...a}),route=planGardenRoute(a,b);assert(route.length);
 for(const next of route){assert(gardenSegmentClear(current,next),'Route must avoid bench and lake');for(let i=0;i<=16;i++){
  const t=i/16,x=current.x+(next.x-current.x)*t,z=current.z+(next.z-current.z)*t;
  for(const c of [BENCH_OBSTACLE,LAKE_OBSTACLE])assert(Math.hypot(x-c.x,z-c.z)>=c.radius-1e-5);
 }current=next;}
 const end=keepOutsideGarden({...b},a);assert(Math.hypot(current.x-end.x,current.z-end.z)<.02);routes++;
}
console.log(`Bench approach/exit and ${routes} garden routes passed.`);

// The path from spawn must cross the creek on the bridge, in both directions.
for(const [a,b] of [[points[2],points[0]],[points[0],points[2]]]){
 let from=a,crossed=false;
 for(const to of planGardenRoute(a,b)){
  if((from.z+4)*(to.z+4)<0){
   const x=from.x+(-4-from.z)/(to.z-from.z)*(to.x-from.x);
   assert(Math.abs(x+4.6)<.56,'Pavilion route must use the walkable bridge deck');
   crossed=true;
  }
  from=to;
 }
 assert(crossed);
}
assert(!gardenSegmentClear({x:0,z:0},{x:0,z:-7}));
