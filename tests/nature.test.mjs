import assert from 'node:assert/strict';
import * as T from '../three.module.js';
import {nature,skyEvents} from '../nature.js';
const check=skyEvents();
assert(!check(0,'day','clear').rainbow);
check(1,'day','rain');
assert(check(2,'day','clear').rainbow);
assert(!check(98,'day','clear').rainbow);
assert(!check(99,'night','rain').shower);
assert(!check(100,'night','mist').shower);
assert(check(101,'night','clear').shower);
assert(!check(135,'night','clear').shower);
assert(check(206,'night','breeze').shower);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),actor=new T.Vector3();
const garden=nature(scene,true);
assert.equal(garden.friends.length,3);
for(const [season,label] of Object.entries({spring:'樱吹雪',summer:'蒲公英飞絮',autumn:'枫叶雨',winter:'初雪'})){
 assert.equal(garden.update(.05,camera,actor,season,'day',{current:'clear'},.23),label);
 scene.updateMatrixWorld();
 scene.traverse(m=>assert(m.matrixWorld.elements.every(Number.isFinite)));
}
console.log('Rain transitions, meteor cycles, animals and seasonal scenes passed');
