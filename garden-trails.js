import {bevel,grain} from './craft.js';
import * as T from './three.module.js';
import {bridge,deckHeight,stream,trails} from './garden-plan.js?rev=home';

// Batch repeated stones, boards and shrubs. The garden stays fixed as meadow tiles recycle.
export function createTrails(scene,reflection){
 const root=new T.Group();root.name='溪畔花径';scene.add(root);
 let seed=872;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const batches=new Map(),dummy=new T.Object3D(),clock={value:0};
 const stone=new T.DodecahedronGeometry(1,1),leaf=new T.IcosahedronGeometry(1,0);
 const slab=new T.CylinderGeometry(.93,1,.085,10),box=bevel(),post=new T.CylinderGeometry(.055,.067,1,8);
 const cap=new T.SphereGeometry(1,10,7),pin=new T.CylinderGeometry(.018,.02,.008,8);
 const shrubColors=['#688b58','#8da568','#bb7142','#899fa2'];
 function add(key,geo,col,x,y,z,w,h,d,yaw=0,pitch=0,roll=0){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(pitch,yaw,roll,'YXZ');dummy.updateMatrix();
  if(!batches.has(key))batches.set(key,{geo,items:[]});
  batches.get(key).items.push([dummy.matrix.clone(),new T.Color(col)]);
 }
 function pebble(x,z,r,y=0){
  const palette=['#928992','#b4ac9e','#968f88','#b4a1a1','#7e8284'];
  add('stones',stone,palette[Math.floor(random()*5)],x,y,z,r,r*(.54+random()*.45),r*.77,random()*5,.1,random()*.4);
 }
 // Offset pairs leave narrow seams of grass between the paving stones.
 const laid=[];
 for(const path of trails){
  const curve=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,0,z)));
  const steps=Math.ceil(curve.getLength()/.59);
  for(let i=0;i<=steps;i++){
   const p=curve.getPointAt(i/steps),v=curve.getTangentAt(i/steps);
   if(Math.hypot(p.x+8,p.z+8)<2.76||Math.hypot(p.x,p.z-11)<2.74)continue;
   const yaw=Math.atan2(v.x,v.z);
   for(const side of [-1,1]){
    const offset=side*(.31+.045*random()),along=(random()-.5)*.12;
    const x=p.x+offset*v.z+along*v.x,z=p.z-offset*v.x+along*v.z;
    if(laid.some(q=>Math.hypot(x-q.x,z-q.z)<.45))continue;
    laid.push({x,z});
    const tint=['#d2beb0','#c0b1ad','#d8caba','#b7a9a6','#c9bec1'][Math.floor(random()*5)];
    add('slabs',slab,tint,x,-.019+random()*.014,z,.32+random()*.06,1,.28+.05*random(),yaw+random()*.52,.022*side);
    if(random()<.36)pebble(x+side*.52*v.z,z-side*.52*v.x,.045+.075*random());
   }
  }
 }
 // A continuous ribbon follows the banks into the lake. UV x measures downstream distance.
 const positions=[],uv=[],indices=[];
 for(let i=0;i<=144;i++){
  const x=-12+i*20/144,{z,width}=stream(x);
  const half=width*Math.min(1,Math.sqrt(i/5));
  for(const side of [-1,1]){
   positions.push(x,.029+.052*T.MathUtils.smoothstep(x,2,4.45),z+side*half);
   uv.push(x,(side+1)/2);
   if(i%2===0&&Math.abs(x-bridge.x)>1.15&&Math.hypot(x-9,z+side*half+7)>4.42){
    pebble(x,z+side*(half+.045),.14+random()*.16,.035);
    if(random()<.4)pebble(x-.13,z+side*(half+.27),.075+random()*.07);
   }
  }
  const k=i*2;if(i)indices.push(k-2,k-1,k,k,k-1,k+1);
 }
 const riverGeo=new T.BufferGeometry();
 riverGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 riverGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 riverGeo.setIndex(indices);riverGeo.computeVertexNormals();
 const riverMat=new T.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.45,color:'#ffffff'});
 riverMat.onBeforeCompile=shader=>{
  shader.uniforms.uStreamTime=clock;
  if(reflection){
   const {uReflection,uReflectionMatrix,uHasReflection}=reflection.uniforms;
   Object.assign(shader.uniforms,{uReflection,uReflectionMatrix,uHasReflection});
   shader.vertexShader='varying vec4 vMirror;uniform mat4 uReflectionMatrix;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvMirror=uReflectionMatrix*modelMatrix*vec4(transformed,1.);');
   shader.fragmentShader='varying vec4 vMirror;uniform sampler2D uReflection;uniform float uHasReflection;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 lookup=vMirror.xy/max(.001,vMirror.w)+vec2(wave*.06,.002*streak);
    vec2 border=min(lookup,1.-lookup);
    float mask=uHasReflection*smoothstep(0.,.05,min(border.x,border.y))*(1.-smoothstep(.56,.98,bank));
    vec3 reflectedBank=texture2D(uReflection,clamp(lookup,.001,.999)).rgb;
    outgoingLight=mix(outgoingLight,reflectedBank,mask*.38);
    #include <opaque_fragment>`);
  }
  shader.vertexShader='varying vec2 vCreek;varying vec2 vBank;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCreek=uv;vBank=position.xz;');
  shader.fragmentShader='varying vec2 vCreek;varying vec2 vBank;uniform float uStreamTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float radiusToLake=distance(vBank,vec2(9.,-7.));
   diffuseColor.a*=smoothstep(3.46,4.32,radiusToLake)*mix(.57,1.,smoothstep(.56,.97,abs(vCreek.y*2.-1.)));
   float flow=vCreek.x-uStreamTime*.42;
   float bank=abs(vCreek.y*2.-1.);
   float wave=sin(flow*5.+vCreek.y*12.)*.024+sin(flow*9.-vCreek.y*15.)*.012;
   float streak=sin(vCreek.y*46.+wave*23.+flow*2.1);
   float shimmer=smoothstep(.86,1.,streak)*smoothstep(.35,1.,sin(flow*4.+vCreek.y*32.));
   vec3 water=mix(vec3(.065,.206,.23),vec3(.29,.49,.44),smoothstep(.22,1.,bank+wave));
   water=mix(vec3(.24,.285,.275),water,smoothstep(3.6,6.35,radiusToLake));
   diffuseColor.rgb*=water+vec3(.46,.53,.55)*(shimmer*.35+smoothstep(.92,.98,bank+wave)*.55);
  `);
 };
 const river=new T.Mesh(riverGeo,riverMat);river.renderOrder=1;river.receiveShadow=true;root.add(river);reflection?.connect(river);
 // Low arched footbridge, with matching walking height and brass-capped posts.
 const {x:bx,z:bz,half}=bridge;
 const height=z=>deckHeight(bx,z)||.045;
 for(let i=0;i<17;i++){
  const z=bz+half*((i+.5)*2/17-1),pitch=Math.atan(.44*(z-bz)/(half*half));
  add('timber',box,['#ae704b','#ba8156','#ab714e'][i%3],bx,height(z)-.047,z,2.38,.095,.184,0,pitch);
  for(const side of [-1,1])add('pins',pin,'#684035',bx+side*.921,height(z)+.004,z,1,1,1,0,pitch);
  for(const side of [-1,1])add('timber',box,'#794339',bx+side*1.07,height(z)-.14,z,.16,.17,.202,0,pitch);
 }
 for(const side of [-1,1]){
  const x=bx+side*1.085;
  for(let i=0;i<=4;i++){
   const z=bz-half+i*.8,y=height(z);
   add('posts',post,'#754035',x,y+.245,z,1.38,.91,1.38);
   add('trim',box,'#daa456',x,y+.68,z,.164,.075,.164,.06);
   add('finial',cap,'#ffd381',x,y+.755,z,.083,.083,.083);
   add('trim',box,'#d89e52',x,y+.105,z,.165,.035,.165);
   add('trim',box,'#a6513b',x,y+.621,z,.19,.061,.19);
   if(i===4)continue;
   const delta=height(z+.8)-y;
   for(let j=1;j<=3;j++)add('timber',box,'#773a37',x,y+.42+delta*j/4,z+.2*j,.045,.292,.045);
   for(const rail of [.27,.56])add('timber',box,rail>.4?'#a45841':'#8e4939',x,y+delta/2+rail,z+.4,.103,.082,Math.hypot(.8,delta),0,-Math.atan2(delta,.8));
  }
 }
 // The spring emerges between rocks. Leave gaps around the bridge and each dock.
 for(let i=0;i<9;i++)pebble(-12+random()*.38,-4.8+i*.2,.28+random()*.38,.08);
 for(const [x,z,r] of [[-11.8,-3,.84],[-9.5,-2.75,.54],[-6.62,-2.65,.68],[-2.65,-2.95,.52],[1,-2.79,.68],[3.55,-5.36,.49],[3.52,-1.2,.5],[6.7,.18,.7],[1.89,2.85,.53],[-1.27,4.25,.62],[.76,7.24,.68],[-2.6,8.2,.51],[2.88,12.6,.85]]){
  for(let j=0;j<4;j++){
   const a=j*2.4,cx=x+Math.cos(a)*r*.54,cz=z+Math.sin(a)*r*.54,size=r*(.43+random()*.37);
   for(let k=0;k<12;k++){
    const angle=k*2.4,t=Math.sqrt(k/12);
    const px=cx+Math.sin(angle)*t*size*.86,pz=cz+Math.cos(angle)*t*size*.86,py=size*(.91-.68*t*t);
    add('shrubs',leaf,new T.Color().setScalar(.64+random()*.42+.2*(1-t)),px,py,pz,size*.53,size*.48,size*.59,angle);
    for(let l=0;l<3;l++){
     const a=angle+l*2.094;
     add('sprigs',leaf,'#ffffff',px+Math.cos(a)*size*.17,py+size*.39,pz+Math.sin(a)*size*.17,size*.23,size*.063,size*.105,-a,0,.45);
    }
    if(k%4===0)add('buds',leaf,k===0?'#fff0dd':'#f0afbf',px,py+size*.43,pz,.065,.05,.065,angle);
   }
  }
  pebble(x+r,z-.2,.19+random()*.16);
 }
 const timberMap=grain(),parts={};
 for(const [key,{geo,items}] of batches){
  const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.84,map:key==='timber'?timberMap:null}),items.length);
  items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
  mesh.name=key;mesh.castShadow=key!=='slabs';mesh.receiveShadow=true;root.add(mesh);parts[key]=mesh;
 }
 function setSeason(season){
  const i=['spring','summer','autumn','winter'].indexOf(season);
  parts.shrubs.material.color.set(shrubColors[i]);
  parts.sprigs.material.color.set(shrubColors[i]).multiplyScalar(1.28);
  parts.buds.visible=season!=='autumn';
  parts.buds.material.color.set(['#ffffff','#ffe899','#ffb652','#d7e9ff'][i]);
  parts.slabs.material.color.set(season==='winter'?'#dae3ff':'#ffffff');
 }
 return {setSeason,update(seconds){clock.value=seconds;}};
}
