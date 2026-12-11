import assert from 'node:assert/strict';
import * as T from '../three.module.js';
import {createGardenMemory} from '../garden-memory.js';
import {localSceneLines,LOCAL_LINE_COUNT} from '../local-dialogue.js';
import {createGardenWeather,chooseWeather} from '../garden-weather.js';
import {createPhotoCapture,photoFilename} from '../photo-mode.js';
const db=new Map(),storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};let now=1000000;
const memory=createGardenMemory(storage,{now:()=>now});assert.equal(memory.summary().visits,1);
memory.rememberSeason('winter');memory.rememberSeason('winter');memory.rememberPlace('lake');memory.rememberPlace('lake');memory.rememberPlace('unknown');
assert.equal(createGardenMemory(storage,{now:()=>now}).summary().visits,1,'Reload does not invent another visit');
now+=400000;const returned=createGardenMemory(storage,{now:()=>now});assert.equal(returned.summary().visits,2);assert(returned.greeting().includes('月光湖'));assert(returned.lines({season:'winter',place:'lake'}).length===2);
returned.clear();assert.equal(db.size,0);assert.equal(returned.summary().favoritePlace,null);
assert(LOCAL_LINE_COUNT>=100);
for(const season of ['spring','summer','autumn','winter'])for(const period of ['dawn','day','sunset','night'])for(const place of ['meadow','pavilion','lake','lantern']){
 const lines=localSceneLines({season,period,place,weather:'rain'});assert(lines.length>=35);assert(lines.every(s=>s.length>=4&&s.length<=48));
}
for(const mobile of [false,true]){
 const scene=new T.Scene();scene.fog=new T.Fog('#cbd8e7',30,84);const weather=createGardenWeather(scene,{mobile}),count=scene.children.length;
 for(const season of ['spring','summer','autumn','winter'])for(const mode of ['auto','clear','breeze','mist','rain']){
  scene.fog.near=30;scene.fog.far=84;weather.environment(season,false);assert(weather.setMode(mode));
  for(let i=0;i<80;i++)weather.update(new T.Vector3(500,0,-500),i/10,.1);
  assert.equal(scene.children.length,count);assert(scene.fog.near>0&&scene.fog.far>scene.fog.near);
  for(const item of scene.children)assert([...item.geometry.attributes.position.array].every(Number.isFinite));
 }
 assert(!weather.setMode('invalid'));assert.notEqual(chooseWeather('spring',0),chooseWeather('spring',1));weather.dispose();assert.equal(scene.children.length,0);assert.equal(scene.fog.far,84);
}
let frames=0;const capture=createPhotoCapture({toBlob(fn,type){frames++;assert.equal(type,'image/png');fn(new Blob(['image'],{type}));}});
const pending=capture.request();assert.equal(frames,0);capture.captureFrame();assert.equal((await pending).type,'image/png');assert.equal(frames,1);capture.captureFrame();assert.equal(frames,1);
const cancelled=capture.request();capture.cancel();await assert.rejects(cancelled);assert(photoFilename('winter',new Date(2026,11,11,12,3,4)).endsWith('20261211-120304.png'));
console.log('Local memory, 100+ scene lines, seasonal weather and render-frame photo capture passed.');
