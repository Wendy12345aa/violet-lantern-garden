import assert from 'node:assert/strict';
import {springs} from '../silk-motion.js';
function run(fps){
 const s=springs();let v;
 for(let i=0;i<fps;i++)v=s.update(1/fps,0,1,0,0);
 assert(v[1]<-.06&&v[3]<-.05);
 const atSpeed=v;
 assert.equal(s.update(0,0,0,0,0),undefined);
 v=s.update(1/fps,0,0,0,0);
 assert(v[3]<-.035);
 for(let i=0;i<fps*2;i++)v=s.update(1/fps,0,0,0,0);
 assert(Math.abs(v[3])<.001);
 for(let i=0;i<fps;i++)v=s.update(1/fps,i/fps,1,2.3,1);
 assert(v[0]>0&&Math.abs(v[2])+Math.abs(v[3])===0);
 return atSpeed;
}
const a=run(30),b=run(60);
assert(a.every((v,i)=>Math.abs(v-b[i])<.002));
console.log('Run, stop, turn, seat and frame rate checks passed');
