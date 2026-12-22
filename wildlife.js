import * as T from './three.module.js';
import {stream} from './garden-plan.js?rev=home';

const {sin,cos,PI}=Math;
const smooth=T.MathUtils.smoothstep;
const wrap=(x,span)=>T.MathUtils.euclideanModulo(x+span/2,span)-span/2;

// Wing vertices are measured from the shoulder, so each side folds at the body.
function wingGeometry(bird){
 const vertices=[],colors=[];
 function patch(points,tint,y=0){
  const color=new T.Color(tint);
  for(let i=1;i<points.length-1;i++)for(const [x,z] of [points[0],points[i],points[i+1]]){
   vertices.push(x,y,z);colors.push(color.r,color.g,color.b);
  }
 }
 if(bird){
  patch([[0,-.08],[.16,-.14],[.42,-.04],[.27,.012],[.32,.04],[.17,.06],[0,.072]],'#423850');
  for(let j=0;j<4;j++){
   const x=.23+.037*j;
   patch([[x,-.059],[x+.036,-.053],[x+.073,.047-.012*j],[x+.02,.019]],j%2?'#54455c':'#615468',.001);
  }
  patch([[0,-.07],[.16,-.13],[.25,-.078],[.13,-.033],[0,.04]],'#a79bb2',.002);
 }else{
  const front=[[0,0],[.07,-.098],[.13,-.113],[.155,-.087],[.137,-.033],[.094,.009]];
  const rear=[[0,0],[.092,-.007],[.124,.054],[.101,.092],[.067,.077],[.047,.109],[.036,.064]];
  for(const points of [front,rear]){
   patch(points,'#684365');
   for(const side of [-1,1])patch(points.map(([x,z])=>[x*.88,z*.87]),'#fffdf9',side*.001);
  }
  for(let j=0;j<4;j++){
   const x=.053+.023*j,z=-.071+.006*j;
   for(const side of [-1,1])patch([[.007,0],[x,z],[x+.005,z]],'#a06478',side*.0016);
  }
  patch([[.082,-.058],[.1,-.074],[.114,-.06],[.1,-.045]],'#fff9dc',.002);
  patch([[0,-.064],[.012,-.036],[.005,.08],[0,.085]],'#513444',.003);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return geo;
}

export function createWildlife(scene,flowers,mobile=false){
 const group=new T.Group();group.name='花间生灵';scene.add(group);
 const dummy=new T.Object3D();
 function batch(geometry,n,material){
  const mesh=new T.InstancedMesh(geometry,material,n);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(mesh);return mesh;
 }
 function place(mesh,i,x,y,z,yaw,roll,sx,sy=sx,sz=sx,pitch=0){
  dummy.position.set(x,y,z);dummy.rotation.set(pitch,yaw,roll,'YXZ');
  dummy.scale.set(sx,sy,sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
 }
 const wings=bird=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:bird});
 const butterflies=mobile?10:19,birdCount=mobile?3:5;
 const butterfly=batch(wingGeometry(false),2*butterflies,wings(false));
 const birds=batch(wingGeometry(true),2*birdCount,wings(true));
 const bodies=batch(new T.SphereGeometry(1,8,5),birdCount,new T.MeshBasicMaterial({color:'#45394b'}));
 const palettes=[0xffbf57,0x85ddff,0xff94b9,0xffedac,0xc2a0ff];
 const resting=Array.from({length:butterflies},(_,i)=>{
  const hue=new T.Color(palettes[i%palettes.length]);
  butterfly.setColorAt(2*i,hue);butterfly.setColorAt(2*i+1,hue);
  return {x:Infinity,z:Infinity,y:0,alarm:0};
 });
 let ripple=null;
 function stir(pos,t){
  ripple={x:pos.x,z:pos.z,t};
  for(const perch of resting){
   if(perch.id===pos.id)perch.depart=t;
   if(Math.hypot(perch.x-pos.x,perch.z-pos.z)<3)perch.alarm=1;
  }
 }
 function flutter(t,dt,power,actor){
  butterfly.visible=power>.015;if(!butterfly.visible)return;
  for(let i=0;i<butterflies;i++){
   const anchor=resting[i],seed=i*2.4,r=2.4+(i%6)*1.14;
   if(anchor.depart!=null&&t-anchor.depart>1.2){anchor.x=Infinity;anchor.depart=null;}
   if(Math.hypot(anchor.x-actor.x,anchor.z-actor.z)>13){
    const pos=flowers.bloomNear(actor.x+r*cos(seed),actor.z+r*sin(seed));
    if(!pos){place(butterfly,2*i,0,-5,0,0,0,0);place(butterfly,2*i+1,0,-5,0,0,0,0);continue;}
    Object.assign(anchor,pos);anchor.born=t;
   }
   const distance=Math.hypot(actor.x-anchor.x,actor.z-anchor.z);
   anchor.alarm=T.MathUtils.damp(anchor.alarm,1-smooth(distance,.55,2),4,dt);
   const phase=t*(.74+.035*(i%5))+seed,flight=Math.max(anchor.depart!=null?1:0,anchor.alarm,smooth(sin(phase*.82),-.86,-.05));
   const x=anchor.x+flight*(.85*cos(phase)+.21*sin(2.6*phase));
   const z=anchor.z+flight*.66*sin(phase*1.4);
   const y=anchor.y+.075+flight*(.62+.19*cos(phase*2.3)+.065*sin(phase*6)+anchor.alarm*.52);
   const scale=(anchor.depart==null?1:1-smooth(t-anchor.depart,.7,1.2))*(.84+.19*sin(seed))*power*(1-smooth(distance,10,13))*smooth(t-anchor.born,0,.65);
   const flap=.69+.54*sin(26*t+seed)*(.33+.67*flight);
   for(let k=0;k<2;k++){
    const side=k?1:-1;
    place(butterfly,i*2+k,x,y,z,phase+PI/2,side*flap,side*scale,scale,scale,-.28+.23*sin(phase));
   }
  }
 }
 const skyCenter=new T.Vector3();
 function flock(t,power,p,dt){
  skyCenter.lerp(p,1-Math.exp(-dt*.28));
  const phase=t*.105+.98,scale=power*(.72+.2*cos(phase));
  birds.visible=bodies.visible=scale>.015;if(!birds.visible)return;
  for(let i=0;i<birdCount;i++){
   const a=phase-i*.061,r=16+(i%2?1:-1)*Math.ceil(i/2)*1.15;
   const x=skyCenter.x+r*cos(a),z=skyCenter.z-r*sin(a),y=5.05+.55*sin(a*3)+i*.16;
   const flap=.12+.68*sin(12*t+i*2)*smooth(sin(2*t+i*.46),-.34,.45);
   place(bodies,i,x,y,z,a,0,.059*scale,.05*scale,.20*scale);
   for(let k=0;k<2;k++){
    const side=k?1:-1;
    place(birds,i*2+k,x,y,z,a,side*flap+.18,side*scale,scale,scale);
   }
  }
 }
 // Warm pinpoints with independently pulsing halos, drawn in one pass.
 const n=mobile?48:96,glints=new T.BufferGeometry(),coords=new T.BufferAttribute(new Float32Array(n*3),3);
 glints.setAttribute('position',coords);
 glints.setAttribute('pulse',new T.BufferAttribute(new Float32Array(n),1));
 const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float pulse;varying float shine;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
    shine=pulse*smoothstep(.85,2.,-p.z);gl_PointSize=clamp(164./max(1.,-p.z),6.,42.);}`,
  fragmentShader:`varying float shine;
   void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q);
    gl_FragColor=vec4(1.,.91,.38,shine*(1.25*exp(-r*200.)+.38*exp(-r*22.)));}`});
 const fireflies=new T.Points(glints,glow);fireflies.frustumCulled=false;group.add(fireflies);
 function blink(t,power,p){
  fireflies.visible=power>.01;if(!fireflies.visible)return;
  for(let i=0;i<n;i++){
   const a=t*(.44+.055*(i%7))+i*2.4;
   const dx=wrap(i*6.118-p.x+sin(a)*.63,17),dz=wrap(i*9.673-p.z+cos(a*.8)*.47,17);
   if(ripple&&i<8&&t-ripple.t<4){
    const age=t-ripple.t,amount=smooth(age,0,.85)*(1-smooth(age,2.4,4));
    const radius=.34+age*.28;
    coords.setXYZ(i,T.MathUtils.lerp(p.x+dx,ripple.x+radius*sin(a+age),amount),
     .9+.42*sin(a)+amount*age*.25,T.MathUtils.lerp(p.z+dz,ripple.z+radius*cos(a+age),amount));
   }else coords.setXYZ(i,p.x+dx,.92+.54*sin(a*.65)+.08*cos(3*a),p.z+dz);
   glints.attributes.pulse.setX(i,power*(1-smooth(Math.hypot(dx,dz),6.3,8.45))*(.17+.83*smooth(sin(3.7*a),-.43,.96)));
  }
  coords.needsUpdate=glints.attributes.pulse.needsUpdate=true;
 }
 const fishCount=mobile?8:14;
 const fish=batch(new T.SphereGeometry(1,10,6),fishCount,new T.MeshBasicMaterial());
 const fork=new T.BufferGeometry();
 fork.setAttribute('position',new T.Float32BufferAttribute([0,0,.55,-1,0,-.58,0,.12,-.19,1,0,-.58],3));
 fork.setIndex([0,2,1,0,3,2,1,2,0,2,3,0]);
 const tails=batch(fork,fishCount,fish.material);
 for(let i=0;i<fishCount;i++){
  const tint=new T.Color([0xfdb051,0xe55b32,0x345062,0xffedd2][i%4]);
  fish.setColorAt(i,tint);tails.setColorAt(i,tint);
 }
 function swim(t,p){
  fish.visible=tails.visible=Math.abs(p.z+4)<22&&Math.abs(p.x+2)<31;
  if(!fish.visible)return;
  for(let i=0;i<fishCount;i++){
   const a=t*(.23+.016*(i%4))+i*2.4;
   const x=-8.7+(i%4)*3.91+2.14*sin(a);
   const {z:mid,width}=stream(x),z=mid+width*.47*cos(a);
   const yaw=Math.atan2(2.14*cos(a),(stream(x+.01).z-mid)*214*cos(a)-width*.47*sin(a));
   const wag=.33*sin(t*9+i),size=.88+.17*cos(i);
   const y=.002+.047*smooth(x,2,4.45);
   place(fish,i,x,y,z,yaw+.1*wag,0,.063*size,.017,.185*size);
   place(tails,i,x-.195*size*sin(yaw+wag*.3),y,z-.195*size*cos(yaw+wag*.3),yaw+wag,0,.077*size,.012,.124*size);
  }
 }
 let sun=0,lights=0,flockPower=0,fishLight=1,fishTime=0,lastSeason;
 return {stir,update(t,dt,actor,season,period,weather){
  if(lastSeason!==season){for(const perch of resting)perch.x=Infinity;lastSeason=season;}
  const winter=season==='winter',night=period==='night',dusk=period==='sunset';
  const clear=1-.99*weather.rain;
  sun=T.MathUtils.damp(sun,winter||night?0:clear*(dusk?.7:1),3,dt);
  lights=T.MathUtils.damp(lights,winter?0:clear*(night?1:dusk?.6:0),2,dt);
  flockPower=T.MathUtils.damp(flockPower,night?0:clear,2,dt);
  fishLight=T.MathUtils.damp(fishLight,night?.18:dusk?.75:1,3,dt);
  fish.material.color.setScalar(fishLight);
  flutter(t,dt,sun,actor);flock(t,flockPower,actor,dt);blink(t,lights,actor);fishTime+=dt*(winter?.55:1);swim(fishTime,actor);
  for(const obj of [butterfly,birds,bodies,fish,tails])if(obj.visible)obj.instanceMatrix.needsUpdate=true;
 }};
}
