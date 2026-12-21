import * as T from './three.module.js';
// A restrained seated pose for the low pavilion bench, layered after idle.
// No mesh scaling, new weights or stretched bone translations.
export function createRestPose(model,{seatOrigin}={}){
 let mesh;model.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});if(!mesh)return ()=>{};
 model.updateWorldMatrix(true,true);const bones=mesh.skeleton.bones,map=new Map(bones.map(b=>[b.name.replace(/^mixamorig[:_]?/,''),b]));
 if(!map.has('Hips'))return ()=>{};
 const skinIndex=mesh.geometry.attributes.skinIndex,skinWeight=mesh.geometry.attributes.skinWeight,position=mesh.geometry.attributes.position,originalJ=skinIndex.array.slice(),originalW=skinWeight.array.slice(),hipId=bones.indexOf(map.get('Hips')),cloth=[];let seatedWeights=false;
 const contactMask=new Float32Array(position.count),waistMask=new Float32Array(position.count);for(let v=0;v<position.count;v++){let mass=0,waist=0;for(let k=0;k<4;k++){const name=bones[originalJ[v*4+k]].name;if(/Skirt|Sleeve|Hips/.test(name))mass+=originalW[v*4+k];if(/Skirt|Hips/.test(name))waist+=originalW[v*4+k];}contactMask[v]=position.getY(v)<1.15&&mass>.6?1:0;waistMask[v]=waist>.65?T.MathUtils.smoothstep(position.getY(v),.90,1.04):0;}
 mesh.geometry.setAttribute('aSeatCloth',new T.BufferAttribute(contactMask,1));
 mesh.geometry.setAttribute('aSeatWaist',new T.BufferAttribute(waistMask,1));
 const contact={amount:{value:0},seat:{value:new T.Vector3()},inverse:{value:new T.Matrix4()}};
 const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];for(const material of materials){const prior=material.onBeforeCompile;material.onBeforeCompile=shader=>{prior?.(shader);shader.uniforms.uSeatContact=contact.amount;shader.uniforms.uSeatOrigin=contact.seat;shader.uniforms.uSeatInverseModel=contact.inverse;shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float aSeatCloth;attribute float aSeatWaist;uniform float uSeatContact;uniform vec3 uSeatOrigin;uniform mat4 uSeatInverseModel;').replace('#include <project_vertex>',`
  #ifdef USE_SKINNING
  if(uSeatContact>0.&&aSeatWaist>0.){
    vec4 waistPosition=bindMatrixInverse*getBoneMatrix(${hipId.toFixed(1)})*bindMatrix*vec4(position,1.);
    transformed=mix(transformed,waistPosition.xyz,uSeatContact*aSeatWaist);
  }
  #endif
  if(uSeatContact>0.&&aSeatCloth>.5){
    vec4 seatWorld=modelMatrix*vec4(transformed,1.);vec3 rel=seatWorld.xyz-uSeatOrigin;
    if(abs(rel.x)<1.055&&abs(rel.z)<.335&&rel.y>-.135&&rel.y<.014){
      seatWorld.y=mix(seatWorld.y,uSeatOrigin.y+.014,uSeatContact);
      transformed=(uSeatInverseModel*seatWorld).xyz;
    }
    if(seatWorld.y<uSeatOrigin.y-.628){seatWorld.y=mix(seatWorld.y,uSeatOrigin.y-.628,uSeatContact);transformed=(uSeatInverseModel*seatWorld).xyz;}
  }
  #include <project_vertex>`);};material.customProgramCacheKey=()=> 'violet-seated-cloth-contact-v1';material.needsUpdate=true;}
 for(let v=0;v<position.count;v++){const y=position.getY(v);if(y<.12||y>.42)continue;let hips=0;for(let k=0;k<4;k++)if(originalJ[v*4+k]===hipId)hips+=originalW[v*4+k];if(hips<.8)continue;const x=position.getX(v),z=position.getZ(v),panel=Math.abs(x)>Math.abs(z)?x>0?'Left':'Right':z>0?'Front':'Back',bone=map.get('Skirt'+panel+'Tip');if(bone)cloth.push([v,bones.indexOf(bone)]);}
 function setClothWeights(on){if(on===seatedWeights)return;seatedWeights=on;for(const [v,j] of cloth)for(let k=0;k<4;k++){skinIndex.array[v*4+k]=on?(k===0?j:0):originalJ[v*4+k];skinWeight.array[v*4+k]=on?(k===0?1:0):originalW[v*4+k];}skinIndex.needsUpdate=true;skinWeight.needsUpdate=true;}
 const wp=b=>b.getWorldPosition(new T.Vector3()),wq=b=>b.getWorldQuaternion(new T.Quaternion());
 function worldQ(b,q,a){const local=wq(b.parent).invert().multiply(q);b.quaternion.slerp(local,a);model.updateWorldMatrix(true,true);}
 function aim(b,child,dir,a){const current=wp(child).sub(wp(b)).normalize(),delta=new T.Quaternion().setFromUnitVectors(current,dir.normalize());worldQ(b,delta.multiply(wq(b)),a);}
 let saved=null;
 function reset(){if(!saved)return;for(let i=0;i<bones.length;i++){bones[i].position.copy(saved[i].p);bones[i].quaternion.copy(saved[i].q);}saved=null;model.updateWorldMatrix(true,true);}
 const apply=(amount,teaPose=null)=>{reset();setClothWeights(amount>=.001);contact.amount.value=T.MathUtils.smoothstep(amount,.5,.98);if(amount<.001)return;saved=bones.map(b=>({p:b.position.clone(),q:b.quaternion.clone()}));const hips=map.get('Hips');hips.position.y-=.40*amount;model.updateWorldMatrix(true,true);const origin=model.parent?.getWorldPosition(new T.Vector3())||new T.Vector3();if(seatOrigin)contact.seat.value.copy(seatOrigin);else contact.seat.value.set(origin.x-.01,origin.y+.64,origin.z);contact.inverse.value.copy(mesh.matrixWorld).invert();const orient=model.getWorldQuaternion(new T.Quaternion());
  const forward=new T.Vector3(0,0,1).applyQuaternion(orient),floorY=model.parent?.getWorldPosition(new T.Vector3()).y||0;
  for(const side of ['Left','Right']){const thigh=map.get(side+'UpLeg'),shin=map.get(side+'Leg'),foot=map.get(side+'Foot');if(thigh&&shin&&foot){
   const flatFoot=wq(foot),H=wp(thigh),K0=wp(shin),F0=wp(foot),a=H.distanceTo(K0),b=K0.distanceTo(F0),target=H.clone().addScaledVector(forward,.49);target.y=floorY+.158;
   const delta=target.clone().sub(H),d=T.MathUtils.clamp(delta.length(),Math.abs(a-b)+1e-5,a+b-1e-5),dir=delta.normalize(),along=(a*a-b*b+d*d)/(2*d),height=Math.sqrt(Math.max(0,a*a-along*along)),bend=forward.clone().addScaledVector(dir,-forward.dot(dir)).normalize(),K=H.clone().addScaledVector(dir,along).addScaledVector(bend,height);
   aim(thigh,shin,K.clone().sub(H),amount);aim(shin,foot,target.clone().sub(wp(shin)),amount);worldQ(foot,flatFoot,amount);
  }}
  for(const [side,sign] of [['Left',1],['Right',-1]]){const arm=map.get(side+'Arm'),fore=map.get(side+'ForeArm'),hand=map.get(side+'Hand');if(arm&&fore&&hand){aim(arm,fore,new T.Vector3(sign*.35,-.65,.65).applyQuaternion(orient),amount);aim(fore,hand,new T.Vector3(-sign*.55,-.25+(teaPose?.lift||0)*1.05,.75-(teaPose?.lift||0)*.38).applyQuaternion(orient),amount);}}
  if(teaPose?.cup.visible&&map.has('LeftHand')&&map.has('RightHand')){
   const grip=wp(map.get('LeftHand')).lerp(wp(map.get('RightHand')),.5);
   grip.add(new T.Vector3(0,.042,.09).applyQuaternion(orient));
   teaPose.cup.position.copy(teaPose.cup.parent.worldToLocal(grip));
  }
  // Lift the long hem forward rather than letting it descend through the floor.
  for(const [name,b] of map)if(name.startsWith('Skirt')){const root=name.endsWith('Root'),mid=name.endsWith('Mid'),front=name.includes('Front'),back=name.includes('Back'),left=name.includes('Left');let stage=front?(root?-70:mid?70:0):back?(root?12:mid?-12:0):(root?(left?25:-25):mid?(left?-25:25):0);const axis=new T.Vector3(front||back?1:0,0,front||back?0:1).applyQuaternion(orient),q=new T.Quaternion().setFromAxisAngle(axis,stage*Math.PI/180).multiply(wq(b));worldQ(b,q,amount);}
 };apply.reset=reset;return apply;
}
