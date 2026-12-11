import * as T from './three.module.js';
export function createNaturalPauses({random=Math.random}={}){
 let next=28+random()*16,active=null,serial=0;
 const cancel=time=>{active=null;next=time+24+random()*20;};
 return {cancel,update(time,{eligible=true,energy=80,place='meadow'}={}){
  if(!eligible){cancel(time);return null;}
  if(active&&time>=active.until){active=null;next=time+26+random()*22;}
  if(!active&&time>=next){const kind=energy<45||place==='lake'?'view':['flowers','view','sleeve'][serial++%3],duration=energy<45?9:5+random()*3;active={kind,start:time,until:time+duration};}
  return active?{...active,progress:(time-active.start)/(active.until-active.start)}:null;
 }};
}
export function createNaturalPose(model){
 const bones=new Map();model.traverse(o=>{if(o.isBone)bones.set(o.name.replace(/^mixamorig[:_]?/,''),o);});const saved=new Map();
 const reset=()=>{for(const [b,q] of saved)b.quaternion.copy(q);saved.clear();};
 function rotate(name,axis,angle){const b=bones.get(name);if(!b)return;if(!saved.has(b))saved.set(b,b.quaternion.clone());b.rotateOnAxis(axis,angle);}
 const x=new T.Vector3(1,0,0),y=new T.Vector3(0,1,0),z=new T.Vector3(0,0,1);
 return {reset,update(pause){if(!pause)return;const amount=Math.sin(Math.PI*T.MathUtils.clamp(pause.progress,0,1));
  if(pause.kind==='flowers')rotate('Head',x,.16*amount);
  if(pause.kind==='view')rotate('Head',y,Math.sin(pause.progress*Math.PI*2)*.19*amount);
  if(pause.kind==='sleeve'){rotate('RightForeArm',x,-.13*amount);rotate('RightHand',z,.08*amount);rotate('Head',x,.07*amount);}
  model.updateWorldMatrix(true,true);
 }};
}
