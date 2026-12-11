import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../three.module.js';
import {GLTFLoader} from '../GLTFLoader.js';
import {createRestPose} from '../rest-pose.js';
import {createConversationPose,replyChoices} from '../conversation.js';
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
