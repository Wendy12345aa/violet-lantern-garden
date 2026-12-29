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
 const base=new T.Vector3(),axis=new T.Vector3(0,1,0);
 const shade=new T.Mesh(new T.PlaneGeometry(2.2,2.2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{strength:{value:.3}},
  vertexShader:'varying vec2 groundUV;void main(){groundUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 groundUV;uniform float strength;void main(){vec2 r=(groundUV-.5)*vec2(2.,2.8);gl_FragColor=vec4(.095,.056,.126,strength*(1.-smoothstep(.14,.92,length(r))));}'
 }));
 shade.rotation.x=-Math.PI/2;shade.renderOrder=2;scene.add(shade);
 let profile=periods.day,night=false;
 sun.shadow.normalBias=.018;
 sun.shadow.bias=-.00015;
 Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-15,top:15});
 sun.shadow.camera.updateProjectionMatrix();
 function select(period){
  profile=periods[period];
  night=period==='night';
  base.fromArray(profile.from).normalize();direction.copy(base);
  sun.color.set(profile.sun);
  ambient.color.set(profile.sky);ambient.groundColor.set(profile.bounce);
  faceFill.color.set(night?'#e2dfff':period==='day'?'#fff5e7':'#ffe5dc');
  scene.fog.near=profile.near;scene.fog.far=profile.far;
  flowers.setLightDirection(direction);
 }
 function update(camera,position,weather,time=0,height=0){
  direction.copy(base).applyAxisAngle(axis,.13*Math.sin(time*.013));
  direction.y+=.026*Math.sin(time*.023);direction.normalize();flowers.setLightDirection(direction);
  shade.position.copy(position);shade.position.y=height+.024;
  shade.material.uniforms.strength.value=(night?.36:.27)*(1.-weather.fog*.21);
  const passing=.5+.32*Math.sin(time*.198+position.x*.087)+.18*Math.cos(time*.31-position.z*.156);
  const cloud=Math.min(1,.78*weather.rain+.55*weather.fog+(night?.03:.18)*passing);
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
