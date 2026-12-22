import {fitNeck} from '../neck-fit.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../three.module.js';
import {GLTFLoader} from '../GLTFLoader.js';
import {createRestPose} from '../rest-pose.js';
import {createConversationPose,replyChoices} from '../conversation.js';
import {stabilizeFace,stabilizeWristClips} from '../wrist-motion.js';
for(const place of ['meadow','pavilion','lake','lantern']){
 const choices=replyChoices(place);assert.equal(choices.length,2);assert.equal(choices[0].id,'walk');assert(['rest','lake'].includes(choices[1].id));
}
// Parse the production rig without browser texture decoding. Geometry/rig/clips are unchanged.
globalThis.self=globalThis;
const b=fs.readFileSync(new URL('../violet-blossom-textured-eyefix.glb',import.meta.url)),n=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+n)),bin=b.subarray(28+n);
g.materials=[{}];g.images=[];g.textures=[];g.samplers=[];for(const m of g.meshes)for(const p of m.primitives)p.material=0;
const raw=Buffer.from(JSON.stringify(g)),j=Buffer.alloc(Math.ceil(raw.length/4)*4,32);raw.copy(j);
const out=Buffer.alloc(28+j.length+bin.length);out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(j.length,12);out.writeUInt32LE(0x4e4f534a,16);j.copy(out,20);out.writeUInt32LE(bin.length,20+j.length);out.writeUInt32LE(0x004e4942,24+j.length);bin.copy(out,28+j.length);
const gltf=await new GLTFLoader().parseAsync(out.buffer.slice(out.byteOffset,out.byteOffset+out.length),''),model=gltf.scene;
const parent=new T.Group();parent.add(model);const bones=[];model.traverse(o=>{if(o.isBone)bones.push(o);});assert(bones.some(b=>/Head$/.test(b.name)));
const mixer=new T.AnimationMixer(model),rest=createRestPose(model),talk=createConversationPose(model),camera=new T.PerspectiveCamera();camera.position.set(2,3,6);
for(const [clip,seated] of [['IdleBreathing',false],['Walking',false],['IdleBreathing',true]]){
 mixer.stopAllAction();mixer.clipAction(gltf.animations.find(c=>c.name===clip)).play();talk.trigger(0);
 for(let frame=0;frame<180;frame++){
  talk.reset();rest.reset();mixer.update(1/30);rest(seated?1:0);
  const original=bones.map(b=>({p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
  talk.update(frame/30,1/30,camera,0,{moving:clip==='Walking',seated});
  for(let i=0;i<bones.length;i++){
   assert(bones[i].position.distanceTo(original[i].p)<1e-12,'Conversation must not stretch the rig');
   assert(bones[i].scale.distanceTo(original[i].s)<1e-12);
   assert(Math.abs(bones[i].quaternion.length()-1)<1e-5,'Finite normalized rotations');
  }
  talk.reset();for(let i=0;i<bones.length;i++)assert(bones[i].quaternion.toArray().every((v,k)=>Math.abs(v-original[i].q.toArray()[k])<1e-12),'Exact rollback before next animation frame');
 }
}
console.log('Conversation choices and 540 production-rig pose frames passed without bone translation or accumulation.');
talk.reset();rest(0);
const corrected=stabilizeWristClips(gltf.animations);let mesh;model.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});
const indices=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight,selected=[];
for(let i=0;i<mesh.geometry.attributes.position.count;i++){let mass=0;for(let k=0;k<4;k++)if(mesh.skeleton.bones[indices.array[i*4+k]].name.includes('LeftHand'))mass+=weights.array[i*4+k];if(mass>.5)selected.push(i);}
const hand=bones.find(b=>/LeftHand$/.test(b.name));assert(selected.length>50);
function measureVariation(clip){mixer.stopAllAction();mixer.clipAction(clip).play();const sizes=[];
 for(let frame=0;frame<=32;frame++){mixer.setTime(frame/32*clip.duration);model.updateWorldMatrix(true,true);mesh.skeleton.update();const inverse=hand.matrixWorld.clone().invert(),box=new T.Box3();for(const i of selected)box.expandByPoint(mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse));sizes.push(box.getSize(new T.Vector3()).toArray());}
 return Math.max(...[0,1,2].map(axis=>Math.max(...sizes.map(s=>s[axis]))-Math.min(...sizes.map(s=>s[axis]))));
}
const originalVariation=measureVariation(gltf.animations.find(c=>c.name==='Walking'));
for(const name of ['Walking','Running']){
 const clip=corrected.find(c=>c.name===name),variation=measureVariation(clip);assert(variation<1e-5,'Left hand shape must stay stable through locomotion');
 const arm=clip.tracks.find(t=>/LeftArm\.quaternion$/.test(t.name));assert(Math.max(...arm.values)-Math.min(...arm.values)>.1,'Upper arm still swings');
}
assert(originalVariation>.001,'Regression fixture reproduces the original wrist shape changes');
assert.deepEqual(corrected.find(c=>c.name==='Wave').tracks.map(t=>Array.from(t.values)),gltf.animations.find(c=>c.name==='Wave').tracks.map(t=>Array.from(t.values)),'Wave gesture is preserved');
console.log(`Left hand stability passed for ${selected.length} weighted vertices through walk/run cycles.`);
// Verify the visible throat stays inside the collar and beneath the jaw.
stabilizeFace(model);fitNeck(model,corrected);
const throat=model.getObjectByName('VioletThroat');
assert(throat);
const bind=mesh.bindMatrix.clone().invert().multiply(mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(throat.parent)].clone().invert());
for(const clip of corrected.filter(c=>['Walking','Running','Nod','IdleBreathing'].includes(c.name))){
 mixer.stopAllAction();mixer.clipAction(clip).play();
 for(let i=0;i<20;i++){
  mixer.setTime(clip.duration*i/20);model.updateWorldMatrix(true,true);mesh.skeleton.update();
  for(const v of [6714,7961]){
   const point=mesh.getVertexPosition(v,new T.Vector3()).applyMatrix4(mesh.matrixWorld);
   throat.worldToLocal(point);
   point.applyMatrix4(bind).sub(new T.Vector3(0,1.353,.042)).divide(new T.Vector3(.041,.058,.045));
   assert(point.length()<1,clip.name+' throat contact '+v+' '+point.length());
  }
 }
}
