import assert from 'node:assert/strict';
import {schedule,rhythm} from '../rhythm.js';
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
const rows=[],log={record:(...row)=>rows.push(row)};
let d=new Date(2026,11,25,21);
const load=()=>rhythm(storage,log,()=>d);
for(const [h,p] of [[4,'night'],[5,'dawn'],[8,'day'],[17,'sunset'],[19,'night']])
 assert.equal(schedule(new Date(2026,11,25,h)).period,p);
const r=load();r.resume();r.gift();
assert(!r.complete('other'));
assert(r.complete(r.wish().place));assert(!load().complete(r.wish().place));
d=new Date(2026,11,26,9);
const next=load();next.resume();
assert(!next.wish().done);assert(next.greeting('紫铃').includes('紫铃'));
assert.deepEqual(rows.map(row=>row[0]),['sleep','morning','garden']);
load().resume();assert.equal(rows.length,3);
console.log('Local time, overnight diary, flower memory and daily reward passed.');
