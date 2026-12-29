import * as T from './three.module.js';
import {animals} from './meadow-animals.js?rev=pets';
const tau=Math.PI*2;
const seasons={
 spring:['樱吹雪',0xffb7c9,.068,.043,.54],
 summer:['蒲公英飞絮',0xfff3cb,.026,.026,.21],
 autumn:['枫叶雨',0xe57939,.096,.056,.68],
 winter:['初雪',0xe1f6ff,.036,.032,.45]
};
export function skyEvents(){
 let wet=false,until=0,clearSince=null;
 return (time,period,current)=>{
  const rain=current==='rain',night=period==='night',clear=!rain&&current!=='mist';
  if(wet&&!rain&&!night)until=time+95;
  if(rain||night)until=0;
  wet=rain;
  if(!night||!clear)clearSince=null;
  else clearSince??=time;
  return {rainbow:clear&&time<until,shower:clearSince!==null&&(time-clearSince)%105<32};
 };
}
export function nature(scene,mobile){
 const friends=animals(scene),events=skyEvents();
 const sky=new T.Group();scene.add(sky);
 // Radius in world units at a fixed depth. Smooth spectral bands fade into the horizon.
 const arch=new T.Mesh(new T.PlaneGeometry(64,32),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{strength:{value:0}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float strength;
   void main(){
    vec2 p=vec2((v.x-.5)*64.,v.y*32.+14.);
    float r=length(p)-27.;
    vec3 c=.59+.41*cos(vec3(.0,-2.09,-4.18)+2.56-r*1.86);
    float a=(1.-smoothstep(.8,1.8,abs(r)))*smoothstep(0.,.23,v.y);
    gl_FragColor=vec4(c,a*strength);
   }`
 }));
 arch.position.set(0,16,-52);sky.add(arch);
 const streakGeo=new T.PlaneGeometry(1,1);
 const meteors=Array.from({length:mobile?7:12},(_,i)=>{
  const m=new T.Mesh(streakGeo,new T.ShaderMaterial({
   uniforms:{fade:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;uniform float fade;void main(){
    float y=abs(v.y-.5),x=v.x;
    float a=exp(-y*44.)*pow(1.-x,2.)+exp(-y*11.-x*5.)*.38+exp(-length(vec2(x*9.,y))*9.);
    gl_FragColor=vec4(.79,.87,1.,a*fade);
   }`
  }));
  m.rotation.z=.52+.075*(i%3);m.scale.set(6+i%5,.85,1);sky.add(m);return m;
 });
 const count=mobile?52:128,leaf=new T.Shape();
 leaf.moveTo(0,-1);leaf.bezierCurveTo(-1.5,-.18,-.72,.85,0,1);leaf.bezierCurveTo(.72,.85,1.5,-.18,0,-1);
 const maple=new T.Shape();
 for(let i=0;i<14;i++){
  const r=i%2?.5:1;maple[i?'lineTo':'moveTo'](Math.sin(i*tau/14)*r,Math.cos(i*tau/14)*r);
 }
 const shapes=[new T.ShapeGeometry(leaf),new T.SphereGeometry(1,6,4),new T.ShapeGeometry(maple)];
 const drift=new T.InstancedMesh(shapes[0],new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false}),count);
 drift.frustumCulled=false;scene.add(drift);
 const dummy=new T.Object3D();
 let time=0,arc=0,show=0,power=0,last='',previous=0;
 return {friends,update(dt,camera,actor,season,period,weather,angle){
  time+=dt;
  friends.forEach(f=>f.update(dt,actor));
  const {rainbow,shower}=events(time,period,weather.current);
  if((rainbow||shower)&&!previous)sky.rotation.y=angle;
  previous=rainbow||shower;
  sky.position.copy(camera.position);
  arc=T.MathUtils.damp(arc,rainbow?.55:0,1.2,dt);
  show=T.MathUtils.damp(show,shower?1:0,2,dt);
  arch.visible=arc>.003;arch.material.uniforms.strength.value=arc;
  meteors.forEach((m,i)=>{
   const u=(time+i*1.67)/(4+i%4),cycle=Math.floor(u),f=(u-cycle)*3.6;
   m.visible=show>.01&&f<1;
   if(!m.visible)return;
   m.position.set(27*Math.sin(i*74+cycle*23)+8-16*f,10+(i*7+cycle*3)%10-11*f,-48);
   m.material.uniforms.fade.value=show*Math.sin(f*Math.PI);
  });
  const [name,color,w,h,speed]=seasons[season];
  if(last!==season){
   last=season;drift.geometry=shapes[season==='spring'?0:season==='autumn'?2:1];drift.material.color.setHex(color);
  }
  const burst=time%80<33&&weather.current!=='rain';
  power=T.MathUtils.damp(power,burst?.9:0,1.4,dt);
  drift.visible=power>.015;drift.material.opacity=power;
  if(drift.visible){
   const wrap=n=>n-18*Math.floor((n+9)/18);
   for(let i=0;i<count;i++){
    const phase=i*13.91+time;
    const y=7-((i*3.13+time*speed)%7);
    dummy.position.set(actor.x+wrap(i*7.13+time*.34+Math.sin(phase)*.32-actor.x),y,actor.z+wrap(i*13.37+Math.sin(phase*.58)*.49-actor.z));
    dummy.rotation.set(phase*.86,i+time*.74,phase*.42);
    const k=Math.min(1,y*3,(7-y)*2);
    dummy.scale.set(w*k,h*k,h*k);dummy.updateMatrix();drift.setMatrixAt(i,dummy.matrix);
   }
   drift.instanceMatrix.needsUpdate=true;
  }
  return rainbow?'雨后彩虹':shower?'流星雨':burst?name:'';
 },get yaw(){return sky.rotation.y;}};
}
