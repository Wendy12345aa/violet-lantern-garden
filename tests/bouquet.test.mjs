import assert from 'node:assert/strict';
import {Scene} from '../three.module.js';
import {createFlowerMeadow} from '../flower-meadow.js';
for(const mobile of [true,false]){
 const field=createFlowerMeadow(new Scene(),{mobile}),p={x:0,z:0};
 field.update(p,1);
 const first=field.pick(p);
 assert.match(first.color,/^#[0-9a-f]{6}$/);
 assert.notEqual(field.bloomNear(0,0)?.id,first.id);
 field.update({x:100,z:100},2);
 field.update(p,3);
 assert.notEqual(field.bloomNear(0,0)?.id,first.id);
 field.update(p,32);
 assert.equal(field.bloomNear(0,0)?.id,first.id);
 field.dispose();
}
console.log('Flower picking, tile recycling and regrowth passed.');
import {collection,flora,palettes} from '../herbarium.js';
assert.equal(new Set(flora).size,24);
let raw=JSON.stringify({hand:flora[0],vase:[flora[1]]});
const storage={getItem:()=>raw,setItem:(_,v)=>raw=v};
const bag=collection(storage);
assert.equal(bag.total,1);
assert.equal(bag.seen.size,2);
assert.equal(bag.pick(flora[0]),false);
assert.equal(bag.total,2);
assert.ok(bag.give(flora[0]));
assert.ok(bag.give(flora[0]));
assert.equal(bag.give(flora[0]),false);
assert.equal(collection(storage).seen.size,2);
assert.equal(collection(storage).total,0);
for(const c of flora){bag.pick(c);bag.give(c);}
assert.deepEqual(collection(storage).vase,flora.slice(-7));
assert.equal(collection(storage).seen.size,24);
const meadow=createFlowerMeadow(new Scene());
for(const season of Object.keys(palettes)){
 meadow.setSeason(season);
 meadow.update({x:0,z:0},100);
 assert.ok(palettes[season].includes(meadow.bloomNear(0,0).color));
}
meadow.dispose();
console.log('Backpack migration, duplicates, gifting, seasonal colors and persistence OK');
