import {pavilionTrim,lakeside,treeTrim} from './landmark-detail.js';
import {homeStops} from './home-plan.js';
import * as T from './three.module.js';
import {attachLakeReflection} from './lake-reflection.js?rev=silk';
export const GARDEN_PLACES=[
 {id:'pavilion',name:'紫藤亭',verb:'坐下休息',x:-8,z:-8,radius:3.1,dock:[-7.99,0,-6.45],seat:[-7.99,0,-7.85],facing:0},
 {id:'lake',name:'月光湖',verb:'驻足赏景',x:9,z:-7,radius:4.6,dock:[9,0,-1.9],facing:Math.PI},
 {id:'lantern',name:'灯笼树',verb:'点亮灯笼',x:0,z:11,radius:3,dock:[0,0,14],facing:Math.PI},
 ...homeStops
];
export function createGardenPlaces(scene){
 const root=new T.Group();root.name='garden-landmarks';scene.add(root);
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.85,...extra}),wood=mat('#807078'),trim=mat('#b89a68'),stone=mat('#aaa6b1'),roof=mat('#584267'),bloom=mat('#b299d7'),leaf=mat('#687e69'),lanternMat=mat('#d6b47c',{emissive:'#f7bc61',emissiveIntensity:.25});
 // Locally drawn, repeating timber grain: no remote image or paid generation.
 const timberCanvas=document.createElement('canvas');timberCanvas.width=128;timberCanvas.height=512;const timber=timberCanvas.getContext('2d');timber.fillStyle='#77625c';timber.fillRect(0,0,128,512);
 for(let i=0;i<110;i++){timber.beginPath();timber.strokeStyle=i%3===0?'#443b373f':'#b39a7c32';timber.lineWidth=.4+(i%4)*.3;for(let y=0;y<=512;y+=12){const x=i*1.19+Math.sin(y*.016+i*.7)*2.2; y?timber.lineTo(x,y):timber.moveTo(x,y);}timber.stroke();}
 const timberTexture=new T.CanvasTexture(timberCanvas);timberTexture.colorSpace=T.SRGBColorSpace;timberTexture.wrapS=timberTexture.wrapT=T.RepeatWrapping;timberTexture.repeat.set(2,3);wood.map=timberTexture;wood.bumpMap=timberTexture;wood.bumpScale=.022;wood.roughness=.78;
 function mesh(parent,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 const cyl=(parent,r,h,m,x,y,z,r2=r,n=10)=>mesh(parent,new T.CylinderGeometry(r2,r,h,n),m,x,y,z);
 function sphere(parent,m,x,y,z,sx,sy=sx,sz=sx){const o=mesh(parent,new T.SphereGeometry(1,10,8),m,x,y,z);o.scale.set(sx,sy,sz);return o;}
 function branch(parent,a,b,r,m){const A=new T.Vector3(...a),B=new T.Vector3(...b),o=cyl(parent,r,A.distanceTo(B),m,...A.clone().add(B).multiplyScalar(.5).toArray(),r*.65);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return o;}
 function label(parent,text,y){const c=document.createElement('canvas');c.width=384;c.height=80;const ctx=c.getContext('2d');ctx.font='26px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=5;ctx.strokeStyle='#1e2238';ctx.strokeText(text,192,40);ctx.fillStyle='#eee5d4';ctx.fillText(text,192,40);const tex=new T.CanvasTexture(c),sprite=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,transparent:true}));sprite.position.y=y;sprite.scale.set(2.5,.52,1);parent.add(sprite);}
 const groups=new Map();for(const p of GARDEN_PLACES){const g=new T.Group();g.name=p.id;g.position.set(p.x,0,p.z);root.add(g);groups.set(p.id,g);}
 const posts=[];
 function fadePosts(eye,actor,dt){
  const dx=eye.x-actor.x,dz=eye.z-actor.z,len=dx*dx+dz*dz;
  for(const post of posts){
   const x=post.position.x+pavilion.position.x-actor.x,z=post.position.z+pavilion.position.z-actor.z;
   const u=(x*dx+z*dz)/Math.max(.001,len);
   const gap=Math.hypot(x-u*dx,z-u*dz);
   const alpha=u>0&&u<1&&1+(eye.y-1)*u<3 ? .08+.92*T.MathUtils.smoothstep(gap,.35,.7) : 1;
   post.material.opacity=T.MathUtils.damp(post.material.opacity,alpha,14,dt);
  }
 }
 const pavilion=groups.get('pavilion');cyl(pavilion,2.75,.16,stone,0,.05,0,2.75,6);
 for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*2.05,z=Math.sin(a)*2.05;const post=cyl(pavilion,.065,2.65,wood.clone(),x,1.4,z);post.material.transparent=true;posts.push(post);sphere(pavilion,trim,x,2.75,z,.13);}
 const roofPositions=[],roofColors=[],roofPalette=['#5e5369','#685b72','#74627c','#584e65'].map(c=>new T.Color(c));
 function roofPoint(t,a){const local=((a+Math.PI/6)%(Math.PI/3)+Math.PI/3)%(Math.PI/3)-Math.PI/6,r=t*3.15*Math.cos(Math.PI/6)/Math.cos(local),y=3.82-1.68*t+.96*t*t+.10*Math.pow(Math.abs(Math.sin(a*3)),8)*t*t;return [Math.cos(a)*r,y,Math.sin(a)*r];}
 // Continuous courses share edges so the sky cannot shine through the roof.
 for(let row=0;row<20;row++)for(let col=0;col<72;col++){const t0=row/20,t1=(row+1)/20,a0=col/72*Math.PI*2,a1=(col+1)/72*Math.PI*2,c=roofPalette[(row+col*3)%roofPalette.length],q=[roofPoint(t0,a0),roofPoint(t1,a0),roofPoint(t1,a1),roofPoint(t0,a1)];for(const tri of [[0,1,2],[0,2,3]])for(const k of tri){roofPositions.push(...q[k]);roofColors.push(c.r,c.g,c.b);}}
 const roofGeometry=new T.BufferGeometry();roofGeometry.setAttribute('position',new T.Float32BufferAttribute(roofPositions,3));roofGeometry.setAttribute('color',new T.Float32BufferAttribute(roofColors,3));roofGeometry.computeVertexNormals();mesh(pavilion,roofGeometry,mat('#ffffff',{vertexColors:true,side:T.DoubleSide,roughness:.93}));
 cyl(pavilion,2.68,.10,wood,0,2.81,0,2.68,6);
 for(let i=0;i<6;i++){const a=i*Math.PI/3,b=(i+1)*Math.PI/3;branch(pavilion,[Math.cos(a)*2.05,2.64,Math.sin(a)*2.05],[Math.cos(b)*2.05,2.64,Math.sin(b)*2.05],.10,wood);const points=[0,.22,.48,.72,1].map(t=>new T.Vector3(...roofPoint(t,a+Math.PI/6)).add(new T.Vector3(0,.035,0)));mesh(pavilion,new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.024,5,false),trim);for(const y of [.18,2.53])cyl(pavilion,.10,.09,trim,Math.cos(a)*2.05,y,Math.sin(a)*2.05);branch(pavilion,[Math.cos(a)*2.05,2.25,Math.sin(a)*2.05],[Math.cos(a)*2.5,2.78,Math.sin(a)*2.5],.055,wood);}
 sphere(pavilion,trim,0,3.88,0,.12,.20,.12);
 // An open front and low bench leave room for the long skirt.
 pavilionTrim(pavilion);
 const floral=new T.InstancedMesh(new T.SphereGeometry(1,6,4),bloom,48*8*5),floralDummy=new T.Object3D();let petalId=0;
 for(let i=0;i<48;i++){const a=i*2.399,r=2.22+(i%3)*.10,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.42+(i%5)*.10;branch(pavilion,[x,2.73,z],[x,2.73-h,z],.006,wood);for(let k=0;k<8;k++){const y=2.7-k*h/8,rad=.06*(1-k/10),turn=k*2.4;for(let petal=0;petal<5;petal++){const angle=petal*Math.PI*2/5+turn;floralDummy.position.set(x+Math.cos(angle)*rad,y+Math.sin(angle)*.012,z+Math.sin(angle)*rad);floralDummy.rotation.set(.4,angle,angle*.3);floralDummy.scale.set(.035*(1-k/12),.06*(1-k/12),.018);floralDummy.updateMatrix();floral.setMatrixAt(petalId,floralDummy.matrix);floral.setColorAt(petalId,new T.Color(k%3===0?'#d5bde9':k%3===1?'#ab8ac9':'#c5a4de'));petalId++;}}}
 floral.castShadow=true;pavilion.add(floral);
 label(pavilion,'紫 藤 亭',4.45);
 const lake=groups.get('lake');cyl(lake,4.55,.08,mat('#9eaaa4'),0,.005,0,4.55,64);
 const waterUniforms={uRain:{value:0},uBreeze:{value:1},uSun:{value:new T.Vector3()},uTime:{value:0},uNight:{value:0},uWinter:{value:0},uDeep:{value:new T.Color('#344f48')},uShallow:{value:new T.Color('#778675')},uSky:{value:new T.Color('#b8c5c4')},uReflection:{value:null},uReflectionMatrix:{value:new T.Matrix4()},uHasReflection:{value:0}};
 const waterMaterial=new T.ShaderMaterial({uniforms:waterUniforms,transparent:true,vertexShader:`uniform mat4 uReflectionMatrix;varying vec4 vReflection;varying vec2 vUv;varying vec3 vWaterWorld;void main(){vUv=uv;vec4 world=modelMatrix*vec4(position,1.);vWaterWorld=world.xyz;vReflection=uReflectionMatrix*world;gl_Position=projectionMatrix*viewMatrix*world;}`,fragmentShader:`
 uniform float uRain,uBreeze;uniform vec3 uSun;uniform sampler2D uReflection;uniform float uHasReflection;varying vec4 vReflection;uniform float uTime;uniform float uNight;uniform float uWinter;uniform vec3 uDeep;uniform vec3 uShallow;uniform vec3 uSky;varying vec2 vUv;varying vec3 vWaterWorld;
 void main(){
   vec2 p=vUv-.5;float radius=length(p);
   float a=sin(vWaterWorld.x*3.6+vWaterWorld.z*1.3-uTime*.42);
   float b=sin(vWaterWorld.x*1.7-vWaterWorld.z*4.1+uTime*.31);
   float wave=a*.55+b*.45;
   vec2 cell=vWaterWorld.xz*1.82;
   vec2 seed=fract(sin(vec2(dot(floor(cell),vec2(17.1,59.4)),dot(floor(cell),vec2(33.6,8.3))))*15731.);
   vec2 offset=fract(cell)-.5-(seed-.5)*.36;
   float age=fract(uTime*1.34+seed.x);
   float d=length(offset);
   float ring=uRain*(1.-age)*sin((d-age*.29)*103.)*exp(-abs(d-age*.29)*46.);
   vec2 slope=vec2(a,b)*(.46+.42*uBreeze)+ring*offset*8.;
   slope+=.23*vec2(sin(cell.x*7.+uTime),cos(cell.y*8.-uTime));
   float bank=smoothstep(.29,.50,radius);
   vec3 color=mix(uDeep,uShallow,bank*.78);
   vec3 n=normalize(vec3(-.018*cos(vWaterWorld.x*3.6-uTime*.42),1.,-.014*cos(vWaterWorld.z*4.1+uTime*.31)));
   n=normalize(n+vec3(slope.x,0.,slope.y)*.026);vec3 view=normalize(cameraPosition-vWaterWorld);float fresnel=pow(1.-clamp(dot(n,view),0.,1.),3.);
   color=mix(color,uSky,clamp(.06+fresnel*.32,0.,.40));
   color*=.88+wave*.018;
   float glint=pow(max(a*b,0.),18.);color+=uSky*glint*(.012+uNight*.025);
   color=mix(color,mix(uShallow,uSky,.4),uWinter*.48);
   vec2 reflectionUV=vReflection.xy/max(vReflection.w,.0001)+slope*.0028*(1.-uWinter*.77);
   float inView=step(0.,reflectionUV.x)*step(reflectionUV.x,1.)*step(0.,reflectionUV.y)*step(reflectionUV.y,1.);
   vec3 reflected=texture2D(uReflection,clamp(reflectionUV,.001,.999)).rgb;
   // Keep the bright sky from bleaching the water near the horizon.
   float skylight=smoothstep(.18,.78,dot(reflected,vec3(.21,.72,.07)));
   reflected*=mix(vec3(1.),vec3(.39,.63,.62),skylight*(1.-uNight));
   color=mix(color,reflected,(.34+fresnel*.38)*(1.-uWinter*.65)*uHasReflection*inView);
   float shine=pow(max(0.,dot(reflect(-view,n),normalize(uSun))),210.);
   color+=uSky*(shine*(1.-uRain)*.83+abs(ring)*.21+smoothstep(.464,.50,radius)*.08);
   gl_FragColor=vec4(color,.985);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`});
 const water=mesh(lake,new T.CircleGeometry(4.35,64),waterMaterial,0,.07,0);water.rotation.x=-Math.PI/2;water.castShadow=false;
 const reflection=attachLakeReflection(water,waterUniforms,{mobile:matchMedia('(max-width:650px)').matches});
 const lilies=lakeside(lake);
 label(lake,'月 光 湖',1.8);
 const tree=groups.get('lantern');
 const roots=mat('#928672');
 roots.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 gardenWorld=(vec4(-vViewPosition,1.)*viewMatrix).xyz;
   vec2 localRoot=gardenWorld.xz+cameraPosition.xz-vec2(0.,11.);
   float shade=smoothstep(.0,2.68,length(localRoot));
   diffuseColor.rgb*=mix(vec3(.35,.31,.4),vec3(1.),shade);
  `);
 };
 const earth=cyl(tree,2.7,.059,roots,0,-.003,0,2.7,64);
 const soil=earth.geometry.attributes.position;
 for(let i=0;i<soil.count;i++){
  const x=soil.getX(i),z=soil.getZ(i),a=Math.atan2(z,x);
  const f=.954+.044*Math.sin(5*a)+.032*Math.sin(11*a);
  soil.setXYZ(i,x*f,soil.getY(i),z*f);
 }
 soil.needsUpdate=true;
 const bark=wood.clone();bark.color.set('#725b48');bark.roughness=1;bark.bumpScale=.045;
 function curvedBranch(points,r){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),geo=new T.TubeGeometry(curve,14,r,7,false),pos=geo.attributes.position;for(let i=0;i<=14;i++){const center=curve.getPointAt(i/14),factor=1-i/14*.72;for(let k=0;k<=7;k++){const v=new T.Vector3().fromBufferAttribute(pos,i*8+k).sub(center).multiplyScalar(factor).add(center);pos.setXYZ(i*8+k,v.x,v.y,v.z);}}pos.needsUpdate=true;geo.computeVertexNormals();return mesh(tree,geo,bark);}
 // The two main forks, exposed roots and tiered crown share the lamp anchors.
 const trunk=[[0,-.04,0],[-.16,.6,.06],[.09,1.19,-.07],[-.23,1.88,0],[.05,2.64,-.06],[.27,3.44,-.12]];
 curvedBranch(trunk,.295);
 for(let i=0;i<9;i++){
  const a=i*2.4,r=.72+.27*Math.sin(i*4.1);
  curvedBranch([[-.1,.45,.04],[.28*Math.cos(a),.175,.28*Math.sin(a)],[r*.79*Math.cos(a+.19),.077,r*.79*Math.sin(a+.19)],[r*Math.cos(a),.004,r*Math.sin(a)]],.104);
 }
 const anchors=[],crown=[];
 for(let i=0;i<9;i++){
  const a=i*2.399,r=i===8?.38:1.24+.48*Math.cos(2*a)+.21*Math.sin(i*3.5);
  const x=Math.cos(a)*r,z=Math.sin(a)*r,h=i===8?3.74:2.56+(i%4)*.199;
  const elbow=[x*.62,h-.22,z*.61];
  anchors.push([x,h,z]);
  curvedBranch([trunk[i===8?4:3],[x*.29-.075,h-.38,z*.35],elbow,[x,h,z]],i===8?.092:.114);
  for(let j=-1;j<=1;j++){
   const A=a+j*1.36,X=x+Math.cos(A)*.47,Z=z+Math.sin(A)*.47,Y=h+.28+.1*Math.cos(j*3+i);
   curvedBranch([elbow,[x,h,z],[X,Y,Z]],.04);
   crown.push([X,Y+.11,Z]);
  }
 }
 const cluster=new T.IcosahedronGeometry(1,1),cp=cluster.attributes.position;
 for(let j=0;j<cp.count;j++){
  const x=cp.getX(j),y=cp.getY(j),z=cp.getZ(j),s=1+.14*Math.sin(x*17+y*7+z*13);
  cp.setXYZ(j,x*s,y*s,z*s);
 }
 cluster.computeVertexNormals();
 const canopy=new T.InstancedMesh(cluster,leaf,crown.length*6);
 const tuft=new T.Object3D();
 crown.forEach(([x,y,z],i)=>{
  for(let j=0;j<6;j++){
   const k=i*6+j,a=k*2.4,r=j?.315:0;
   tuft.position.set(x+r*Math.cos(a),y+(j===0?.155:.059*Math.sin(k)),z+r*Math.sin(a));
   tuft.rotation.set(.18*Math.cos(k),a,.14*Math.sin(k));
   tuft.scale.set(.324+.054*Math.sin(k),.192+.039*Math.cos(k),.275);tuft.updateMatrix();
   canopy.setMatrixAt(k,tuft.matrix);
   canopy.setColorAt(k,new T.Color().setScalar(j?.68+.22*Math.sin(k):1.14));
  }
 });
 canopy.castShadow=canopy.receiveShadow=true;tree.add(canopy);
 const leafGeo=new T.BufferGeometry();leafGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.047,.076,0,0,.106,.027,0,.106,.027,.047,.076,0,0,.197,-.01,0,0,0,0,.106,.027,-.047,.076,0,0,.106,.027,0,.197,-.01,-.047,.076,0],3));leafGeo.computeVertexNormals();leaf.side=T.DoubleSide;
 const up=new T.Vector3(0,1,0),dir=new T.Vector3();
 const foliage=new T.InstancedMesh(leafGeo,leaf,2160),leafDummy=new T.Object3D();for(let i=0;i<2160;i++){const k=i%(crown.length*6),a=i*2.399,f=(i*.61803)%1;
  canopy.getMatrixAt(k,tuft.matrix);
  const v=Math.sin(i*4.73)*.9,r=Math.sqrt(1-v*v);
  leafDummy.position.set(Math.cos(a)*r*.97,v*.97,Math.sin(a)*r*.97).applyMatrix4(tuft.matrix);
  dir.set(Math.cos(a)*r,v+.24,Math.sin(a)*r).transformDirection(tuft.matrix);
  leafDummy.quaternion.setFromUnitVectors(up,dir);leafDummy.rotateY(i*1.732);
  leafDummy.scale.setScalar(.76+f*.53);leafDummy.updateMatrix();foliage.setMatrixAt(i,leafDummy.matrix);foliage.setColorAt(i,new T.Color().setScalar(.96+f*.51+v*.27));}foliage.castShadow=true;foliage.receiveShadow=true;tree.add(foliage);
 treeTrim(tree,anchors);
 const lanterns=[];for(let i=0;i<8;i++){const [x,h,z]=anchors[i],y=h-.79-(i%3)*.13;
  branch(tree,[x,h+.008,z],[x,y+.18,z],.012,trim);
  sphere(tree,trim,x,h,z,.032,.035,.032);
  cyl(tree,.025,.055,trim,x,y+.21,z,.018,8);
  const profile=[new T.Vector2(.055,-.18),new T.Vector2(.11,-.145),new T.Vector2(.15,-.07),new T.Vector2(.155,.04),new T.Vector2(.12,.135),new T.Vector2(.06,.18)],l=mesh(tree,new T.LatheGeometry(profile,20),lanternMat,x,y,z);cyl(tree,.075,.025,trim,x,y+.19,z,.075,12);cyl(tree,.07,.025,trim,x,y-.19,z,.07,12);for(let k=0;k<8;k++){const A=k*Math.PI/4,points=profile.map(p=>new T.Vector3(x+Math.cos(A)*(p.x+.003),y+p.y,z+Math.sin(A)*(p.x+.003)));mesh(tree,new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.004,4,false),trim);}cyl(tree,.018,.15,trim,x,y-.29,z,.012,6);lanterns.push(l);}
 // A single radial texture softens the paper lanterns without additional lights.
 const halo=document.createElement('canvas');halo.width=halo.height=64;
 const pen=halo.getContext('2d'),fade=pen.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#ffd688');fade.addColorStop(.34,'#ffad5845');fade.addColorStop(1,'#ffac5400');
 pen.fillStyle=fade;pen.fillRect(0,0,64,64);
 const haloMap=new T.CanvasTexture(halo);haloMap.colorSpace=T.SRGBColorSpace;
 const haloMat=new T.SpriteMaterial({map:haloMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0});
 for(const lamp of lanterns){
  const sprite=new T.Sprite(haloMat);sprite.scale.set(1.24,1.36,1);lamp.add(sprite);
 }
 const treeLight=new T.PointLight('#f5c78c',0,8,2);treeLight.position.set(0,2,0);tree.add(treeLight);label(tree,'灯 笼 树',4.9);
 let night=false,season='spring',lanternUntil=-1;
 function environment(on,nextSeason,period='day'){night=on;season=nextSeason;lilies.visible=season!=="winter";leaf.color.set({spring:'#8d9e7c',summer:'#527b62',autumn:'#b1834b',winter:'#b5c5d5'}[season]);canopy.visible=season!=="winter";foliage.count=season==='winter'?0:2160;bloom.color.set(season==='winter'?'#9eacd0':season==='autumn'?'#c0a579':'#b299d7');waterUniforms.uNight.value=on?1:0;waterUniforms.uWinter.value=season==='winter'?1:0;
   const colors=on?['#142725','#3a4e48','#596875']:period==='dawn'?['#46564f','#7d877a','#c5b8bf']:period==='sunset'?['#4d5145','#8a8771','#c9ac94']:['#344f48','#778675','#b8c5c4'];
   for(const [i,key] of ['uDeep','uShallow','uSky'].entries())waterUniforms[key].value.set(colors[i]);
 }
 function update(seconds,weather,sun){
  reflection.advance();
  waterUniforms.uRain.value=weather?.rain||0;
  waterUniforms.uBreeze.value=weather?.wind||1;
  if(sun)waterUniforms.uSun.value.subVectors(sun.position,sun.target.position).normalize();
  waterUniforms.uTime.value=seconds;const glow=night||seconds<lanternUntil;lanternMat.emissiveIntensity=glow?1.15+.12*Math.sin(seconds*1.8):.22;const pulse=.96+.04*Math.sin(seconds*1.8);
  haloMat.opacity=glow?.82*pulse:0;haloMat.visible=glow;
  treeLight.intensity=glow?4.2*pulse:0;}
 return {reflection,fadePosts,places:GARDEN_PLACES,environment,update,lightLanterns(seconds){lanternUntil=seconds+18;},root};
}
