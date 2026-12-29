import * as T from './three.module.js';

// Integrate two lightly damped springs in character space; keep tips above the ground.
export function springs(){
 const hair=new T.Vector2(),hem=new T.Vector2(),hv=new T.Vector2(),sv=new T.Vector2();
 let lastYaw,clock=0;
 function step(p,v,x,z,k,drag,h){
  v.x+=((x-p.x)*k-drag*v.x)*h;v.y+=((z-p.y)*k-drag*v.y)*h;
  p.addScaledVector(v,h);
 }
 function update(dt,yaw,speed,wind,seat){
  if(dt<=0)return;
  const change=yaw-(lastYaw??yaw);lastYaw=yaw;
  const turn=T.MathUtils.clamp(Math.atan2(Math.sin(change),Math.cos(change))/dt,-5,5);
  const h=Math.min(.05,dt)/6;
  for(let i=0;i<6;i++){
   clock+=h;
   const gust=wind*(.65+.26*Math.sin(clock*1.62)+.14*Math.sin(clock*3.7));
   const side=gust*Math.cos(yaw+.43),back=gust*Math.sin(yaw+.43);
   step(hair,hv,.027*side+.014*turn,-.078*speed+.013*back,79,10,h);
   step(hem,sv,.016*side+.009*turn,-.067*speed+.011*back,49,8,h);
  }
  const freedom=1-T.MathUtils.clamp(seat,0,1);
  return [hair.x*(.28+.72*freedom),hair.y*(.28+.72*freedom),hem.x*freedom,hem.y*freedom,clock];
 }
 return {update};
}
export function attachSilk(model){
 let mesh;model.traverse(m=>{if(m.isSkinnedMesh&&!mesh)mesh=m;});
 if(!mesh)return;
 const {skinIndex,skinWeight,position}=mesh.geometry.attributes;
 const masks=new Float32Array(position.count*2);
 const kind=mesh.skeleton.bones.map(b=>/Head$/.test(b.name)?1:/^Skirt/.test(b.name)?2:0);
 for(let i=0;i<position.count;i++){
  const y=position.getY(i),z=position.getZ(i);
  let hair=0,skirt=0;
  for(let j=0;j<4;j++){
   const k=kind[skinIndex.getComponent(i,j)],w=skinWeight.getComponent(i,j);
   if(k===1)hair+=w;
   if(k===2)skirt+=w;
  }
  masks[2*i]=hair*T.MathUtils.smoothstep(-z,.035,.157)*(1-T.MathUtils.smoothstep(y,.74,1.33));
  masks[2*i+1]=skirt*(1-T.MathUtils.smoothstep(y,.065,.81));
 }
 mesh.geometry.setAttribute('aDrape',new T.BufferAttribute(masks,2));
 const sway={value:new T.Vector4()},time={value:0},spring=springs();
 function hook(material){
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=(shader,renderer)=>{
   prior.call(material,shader,renderer);
   shader.uniforms.uDrape=sway;shader.uniforms.uDrapeTime=time;
   shader.vertexShader='attribute vec2 aDrape; uniform vec4 uDrape; uniform float uDrapeTime;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
    float ripple=sin(position.x*18.+position.z*9.-uDrapeTime*4.4+position.y*6.);
    float trailing=1.-smoothstep(-.16,.24,position.z);
    vec2 tailFlow=uDrape.xy*(1.+.15*ripple);
    vec2 hemFlow=vec2(uDrape.z,uDrape.w*(.19+.81*trailing));
    float lift=length(hemFlow);
    transformed.xz+=aDrape.x*tailFlow+aDrape.y*hemFlow*(1.+.19*ripple);
    transformed.y+=aDrape.x*length(tailFlow)*.18+aDrape.y*lift*(.32+.16*ripple);
   `);
  };
  material.customProgramCacheKey=()=>key+'-drape-1';material.needsUpdate=true;
 }
 hook(mesh.material);
 mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
 hook(mesh.customDepthMaterial);
 return (...args)=>{
  const s=spring.update(...args);if(!s)return;
  sway.value.fromArray(s);time.value=s[4];
 };
}
