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
