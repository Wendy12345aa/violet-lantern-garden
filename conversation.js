import * as T from './three.module.js';
export function replyChoices(place){
 return [
  {id:'walk',label:place==='lake'?'去看看花':'一起走走',line:'好呀，我们慢慢走。'},
  place==='lantern'?{id:'lake',label:'去湖边吧',line:'走吧，我们去看看湖面。'}:
  {id:'rest',label:place==='pavilion'?'再坐一会儿':'坐一会儿',line:'好，歇一会儿，不着急。'}
 ];
}
// An additive layer, restored before the next mixer/rest update. Never moves or scales bones.
export function createConversationPose(model){
 const bones=new Map();model.traverse(o=>{if(o.isBone)bones.set(o.name.replace(/^mixamorig[:_]?/,''),o);});
 const head=bones.get('Head'),fore=bones.get('RightForeArm'),hand=bones.get('RightHand');
 const saved=new Map(),world=new T.Quaternion(),parent=new T.Quaternion(),turn=new T.Quaternion(),axis=new T.Vector3(0,1,0),headPoint=new T.Vector3();
 let start=-100,weight=0;
 function reset(){for(const [bone,q] of saved)bone.quaternion.copy(q);saved.clear();}
 function save(bone){if(bone&&!saved.has(bone))saved.set(bone,bone.quaternion.clone());}
 return {
  trigger(time){start=time;},reset,
  update(time,dt,camera,actorYaw,{moving=false,seated=false}={}){
   weight=T.MathUtils.damp(weight,time-start<5?1:0,6,dt);
   if(!head||weight<.001)return;
   model.updateWorldMatrix(true,true);head.getWorldPosition(headPoint);
   const bearing=Math.atan2(camera.position.x-headPoint.x,camera.position.z-headPoint.z),difference=Math.atan2(Math.sin(bearing-actorYaw),Math.cos(bearing-actorYaw));
   const yaw=T.MathUtils.clamp(difference,-.36,.36)*weight*(moving?.45:1);
   save(head);head.getWorldQuaternion(world);head.parent.getWorldQuaternion(parent);
   turn.setFromAxisAngle(axis,yaw);head.quaternion.copy(parent.invert().multiply(turn.multiply(world)));
   // One restrained nod and a small wrist/forearm gesture, on top of the active clip.
   const elapsed=Math.max(0,time-start),nod=elapsed<2.1?Math.sin(elapsed/2.1*Math.PI*2)*.045:0;
   head.rotateX(nod*weight);
   if(!moving&&!seated&&elapsed<3.3){const wave=Math.sin(elapsed/3.3*Math.PI)*weight;
    if(fore){save(fore);fore.rotateX(-.065*wave);}
    if(hand){save(hand);hand.rotateZ(.06*wave);}
   }
   model.updateWorldMatrix(true,true);
  }
 };
}
