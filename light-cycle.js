import * as T from './three.module.js';

// The sky and the shadow camera share the same world-space light direction.
const periods={
 dawn:   {from:[ .60,.39,-.80],sun:'#ffcca5',power:2.45,sky:'#ffdfeb',bounce:'#a88984',fill:1.7,near:14,far:65},
 day:    {from:[-.65,1.3,-.72],sun:'#fff0ce',power:2.55,sky:'#e5edff',bounce:'#928572',fill:1.95,near:22,far:79},
 sunset: {from:[-.53,.158,-.85],sun:'#ffb478',power:2.55,sky:'#f7d5e5',bounce:'#ad786b',fill:1.55,near:16,far:70},
 night:  {from:[-.28,.2,-.94],sun:'#bbcaff',power:1.22,sky:'#acbaf4',bounce:'#69577d',fill:1.04,near:13,far:60}
};

export function createLightCycle(sun,ambient,faceFill,scene,flowers){
 const direction=new T.Vector3(),towardCamera=new T.Vector3();
 let profile=periods.day,night=false;
 sun.shadow.normalBias=.018;
 sun.shadow.bias=-.00015;
 Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-15,top:15});
 sun.shadow.camera.updateProjectionMatrix();
 function select(period){
  profile=periods[period];
  night=period==='night';
  direction.fromArray(profile.from).normalize();
  sun.color.set(profile.sun);
  ambient.color.set(profile.sky);ambient.groundColor.set(profile.bounce);
  faceFill.color.set(night?'#e2dfff':period==='day'?'#fff5e7':'#ffe5dc');
  scene.fog.near=profile.near;scene.fog.far=profile.far;
  flowers.setLightDirection(direction);
 }
 function update(camera,position,weather){
  const cloud=Math.min(1,.78*weather.rain+.55*weather.fog);
  sun.intensity=profile.power*(1-.69*cloud);
  sun.shadow.intensity=(night?.54:.8)*(1-.6*cloud);
  ambient.intensity=profile.fill+.22*cloud;
  sun.target.position.copy(position);sun.target.position.y+=.8;
  sun.position.copy(sun.target.position).addScaledVector(direction,26);
  // Soft reflected light stays on the visible side when the player orbits.
  towardCamera.subVectors(camera.position,position).setY(0).normalize();
  faceFill.target.position.copy(position);faceFill.target.position.y+=1.3;
  faceFill.position.copy(faceFill.target.position).addScaledVector(towardCamera,5);
  faceFill.position.y+=1.8;
  faceFill.intensity=(night?.74:.85)+.15*cloud;
  flowers.setSunStrength((night?0:1)*(1-cloud));
 }
 return {select,update};
}
