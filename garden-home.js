import {bevel,spindle,teaBowl,grain,details,turned} from './craft.js';
import * as T from './three.module.js';

// Local origin is the centre of the cottage. The front door faces south (+Z).
export function createHome(scene){
 const root=new T.Group();root.name='听风居';root.position.set(-12.6,0,0);scene.add(root);
 const wood='#783e35',cherry='#a34f3a',gold='#d7a15a',cream='#ffe6c0',tile='#424d69';
 const cube=bevel(),round=new T.CylinderGeometry(1,1,1,24),oval=new T.SphereGeometry(1,12,8),rock=new T.DodecahedronGeometry();
 const ring=new T.TorusGeometry(1,.065,6,32);
 const soft=new T.MeshStandardMaterial({roughness:.83}),oak=new T.MeshStandardMaterial({map:grain(),roughness:.76});
 const light=new T.MeshStandardMaterial({color:'#ffd593',emissive:'#ff9f43'});
 const leaves=soft.clone(),blooms=soft.clone(),yard=soft.clone();
 const batches=new Map(),dummy=new T.Object3D(),vertical=new T.Vector3(0,1,0);
 function put(geo,color,x,y,z,w,h,d,material=soft,rotation=null){
  if(geo===cube&&material===soft&&(color===wood||color===cherry))material=oak;
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.quaternion.identity();
  if(rotation)dummy.quaternion.copy(rotation);dummy.updateMatrix();
  const key=geo.id+'-'+material.id;
  if(!batches.has(key))batches.set(key,{geo,material,items:[]});
  batches.get(key).items.push([dummy.matrix.clone(),new T.Color(color)]);
 }
 function beam(a,b,r,color=wood){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)),p=new T.Vector3(...a).addScaledVector(v,.5),len=v.length();
  put(round,color,p.x,p.y,p.z,r,len,r,soft,new T.Quaternion().setFromUnitVectors(vertical,v.normalize()));
 }
 const band=new T.TorusGeometry(1,.035,6,24).rotateX(Math.PI/2);
 function hanging(x,y,z){
  beam([x,y,z],[x,y+.5,z],.015);
  put(oval,'#ff986a',x,y,z,.205,.268,.205,light);
  for(const s of [-1,1])put(round,gold,x,y+s*.235,z,.117,.063,.117);
  for(let k=-3;k<=3;k++){
   const r=.207*Math.sqrt(1-(k*.06/.268)**2);
   put(band,cherry,x,y+k*.06,z,r,.16,r);
  }
  put(round,cherry,x,y-.39,z,.034,.27,.034);
  put(oval,gold,x,y-.32,z,.048,.047,.048);
 }
 // Plinth, plaster walls, and a narrow timber veranda.
 put(cube,'#ffffff',0,-.045,3.65,11.6,.078,10.5,yard);
 put(cube,'#83777b',0,.135,.43,6.44,.29,4.06);
 put(cube,cream,0,1.69,.25,6,2.84,3.25);
 for(const y of [.39,.72,2.76,3.07])put(cube,wood,0,y,.26,6.16,.115,3.4);
 for(let i=0;i<21;i++)put(cube,i%2?wood:cherry,i*.3-3,.31,2.14,.29,.08,.66);
 for(let i=0;i<2;i++)put(cube,'#bdaca1',0,.09+i*.074,2.8-i*.18,2.12,.19+i*.08,.4);
 for(const side of [-1,1]){
  for(const x of [.89,2.94]){
   put(cube,wood,x*side,1.68,2.08,.175,2.92,.19);
   for(const y of [.45,2.78,3.08])put(cube,gold,x*side,y,2.08,.207,.073,.215);
  }
  for(const z of [-1.35,-.32,.76,1.84])put(cube,wood,side*3,1.64,z,.115,2.82,.115);
  const x=side*1.9;
  put(round,'#fff8db',x,1.75,1.9,.79,.065,.79,light,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2));
  put(ring,wood,x,1.75,1.97,.824,.824,.824);
  for(let j=-2;j<=2;j++){
   const span=Math.sqrt(.79**2-(j*.26)**2)*2;
   put(cube,wood,x+j*.26,1.75,1.97,.034,span,.045);
   if(j!==0)put(cube,wood,x,1.75+j*.26,1.97,span,.035,.046);
  }
  put(cube,wood,side*.43,1.54,1.921,.843,2.35,.09);
  put(cube,'#ffe6a9',side*.43,1.92,1.98,.66,1.26,.04,light);
  for(let j=-1;j<=1;j++)put(cube,wood,side*.43+.16*j,1.92,2.01,.032,1.28,.04);
  for(let j=-2;j<=2;j++)put(cube,wood,side*.43,1.92+.22*j,2.01,.67,.032,.04);
  put(oval,gold,side*.12,1.19,2.05,.06,.06,.04);
  put(ring,gold,side*.12,1.126,2.08,.068,.072,.175);
  for(let j=0;j<3;j++)put(cube,cherry,side*.43,.55+j*.19,1.984,.65,.153,.045);
  for(const edge of [.89,2.94]){
   const X=edge*side;
   for(let k=0;k<3;k++)put(cube,k===1?gold:wood,X,2.82+k*.09,2.13,.33+k*.18,.09,.29+k*.12);
   put(round,'#7d6a66',X,.385,2.08,.17,.176,.17);
  }
  hanging(side*2.59,2.46,2.42);
 }
 // A hipped roof with lifted corners and raised tile seams.
 function roofPoint(u,v,side){
  return [u*(2.22+1.48*v),4.74-1.65*v-.34*Math.sin(Math.PI*v)+.55*v*u**6+.095*u**6,.34+side*2.49*v];
 }
 const vertices=[];
 for(const side of [-1,1]){
  for(let i=0;i<=36;i++){
   const u=i/18-1;
   for(let j=0;j<8;j++){
    const a=roofPoint(u,j/8,side),b=roofPoint(u,(j+1)/8,side);
    beam(a,b,i===0||i===36?.078:.052,i===0||i===36?gold:'#697793');
    if(i===36)continue;
    const c=roofPoint(u+1/18,j/8,side),d=roofPoint(u+1/18,(j+1)/8,side);
    vertices.push(...a,...b,...c,...b,...d,...c);
    if(j===7)beam(b,d,.092,wood);
   }
  }
  for(let j=0;j<8;j++){
   const a=roofPoint(side,j/8,1),b=roofPoint(side,(j+1)/8,1),c=roofPoint(side,j/8,-1),d=roofPoint(side,(j+1)/8,-1);
   vertices.push(...a,...b,...d,...a,...d,...c);
  }
  for(let j=0;j<9;j++){
   const a=j*.38;
   put(oval,gold,side*(2.31+.209*Math.sin(a)),4.834+.169*(1-Math.cos(a)),.34,.096-j*.005,.085-j*.004,.118);
  }
  for(const sideZ of [-1,1]){
   for(let k=0;k<=6;k++){
    const a=k*.41;
    put(oval,gold,side*(3.68+.145*Math.sin(a)),3.74+.15*(1-Math.cos(a)),.34+sideZ*2.49,.087-.006*k,.08-.006*k,.078);
   }
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
 const roof=new T.Mesh(geo,new T.MeshStandardMaterial({color:tile,side:T.DoubleSide}));
 roof.castShadow=true;roof.receiveShadow=true;root.add(roof);
 beam([-2.28,4.74,.34],[2.28,4.74,.34],.12,tile);
 beam([-2.36,4.858,.34],[2.36,4.858,.34],.039,gold);
 for(const side of [-1,1]){
  for(let j=0;j<=36;j++){
   const [x,y,z]=roofPoint(j/18-1,1,side);
   put(oval,tile,x,y+.04,z+side*.06,.091,.089,.123);
   put(oval,gold,x,y+.04,z+side*.17,.032,.032,.017);
  }
  for(const x of [.89,2.94]){
   for(const y of [.72,2.59])put(cube,gold,x*side,y,2.185,.101,.109,.026,soft,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/4));
  }
  for(const k of [-1,1]){
   for(const h of [-1,1]){
    put(cube,wood,1.9*side+k*.452,1.75+h*.347,1.979,.024,.306,.052);
    put(cube,wood,1.9*side+k*.36,1.75+h*.452,1.979,.192,.026,.052);
    put(cube,wood,.43*side+k*.25,1.92+h*.356,2.012,.025,.291,.047);
    put(cube,wood,.43*side+k*.205,1.92+h*.31,2.012,.106,.024,.047);
   }
  }
 }
 // Low courtyard boundary, flowering tree, scattered blossom clusters.
 for(const x of [-5.7,5.7]){
  for(let j=0;j<=6;j++){
   if(x>0&&j>=5)break;
   put(cube,wood,x,.32,j+.1,.105,.68,.105);
   put(oval,gold,x,.684,j+.1,.074,.072,.074);
   if(j<6&&!(x>0&&j===4))for(const y of [.21,.48])put(cube,cherry,x,y,j+.6,.072,.085,1.03);
  }
 }
 for(const x of [-4.62,4.63]){
  beam([x,0,1.62],[x+.23,1.64,1.58],.165);
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3;
   const reach=.38+.105*Math.sin(j*13);
   put(oval,wood,x+.48*reach*Math.cos(a),.067,1.62+.48*reach*Math.sin(a),reach*.78,.097,.086,soft,new T.Quaternion().setFromEuler(new T.Euler(0,-a,-.43,'YXZ')));
  }
  for(let j=0;j<8;j++){
   const a=j*2.4,X=x+.84*Math.cos(a),Y=2.45+.38*Math.cos(a*2),Z=1.62+.85*Math.sin(a);
   beam([x+.19,1.33,1.58],[X,Y,Z],.067);
   put(rock,'#dbe6ce',X,Y,Z,.54,.45,.54,leaves);
   for(let k=0;k<18;k++){
    const turn=k*2.4,dy=(k+.5)/9-1,r=.66*Math.sqrt(1-dy*dy);
    const px=X+r*Math.cos(turn),py=Y+.45*dy,pz=Z+r*Math.sin(turn);
    put(rock,k%3?'#e8f2dc':'#bfdaac',px,py,pz,.33,.221,.29,leaves);
    for(let l=0;l<3;l++){
     const a=turn+l*2.094;
     put(rock,l===1?'#ffe3ee':'#fffafa',px+.19*Math.cos(turn)+.11*Math.cos(a),py+.13*dy+.09*Math.sin(a),pz+.19*Math.sin(turn)+.09*Math.sin(a),.117,.117,.126,blooms);
    }
   }
  }
 }
 for(let j=0;j<46;j++){
  const x=Math.sin(j*2.4)*5.25,z=8.51+.3*Math.cos(j);
  if(Math.abs(x)<1.38)continue;
  put(rock,'#ffffff',x,.16,z,.37,.32,.4,leaves);
  put(oval,'#ffffff',x,.45,z,.11,.10,.11,blooms);
 }
 // A suspended bench follows the same pendulum as its passenger.
 const swing=new T.Group();root.add(swing);swing.position.set(-3.4,2.97,5);
 const rope=new T.MeshStandardMaterial({color:gold});
 function movable(parent,geo,m,x,y,z,w,h,d){
  const obj=new T.Mesh(geo,m);obj.scale.set(w,h,d);obj.position.set(x,y,z);obj.castShadow=true;parent.add(obj);return obj;
 }
 for(const sign of [-1,1]){
  const x=-3.4+sign*1.29;
  for(const k of [-1,1])beam([x,0,5+k*.73],[x,3.07,5],.085);
  for(const k of [-1,1]){
   put(round,'#766262',x,.087,5+k*.71,.143,.18,.143);
   put(round,gold,x,.19,5+k*.68,.101,.032,.101);
  }
  put(round,gold,x,2.98,5,.17,.095,.17);
  for(let j=0;j<9;j++)put(oval,'#ffffff',x+.14*Math.cos(j),2.95-j*.115,5+.14*Math.sin(j),.091,.09,.107,blooms);
  movable(swing,round,rope,sign*.96,-1.2,0,.022,2.39,.022);
 }
 beam([-4.96,3.02,5],[-1.84,3.02,5],.117,wood);
 const seat=details(swing);
 for(let i=-1;i<=1;i++)seat.put(seat.box,i===0?wood:cherry,0,-2.39,i*.218,2.06,.12,.211);
 for(const sign of [-1,1]){
  seat.put(seat.box,wood,sign*.77,-2.482,0,.128,.078,.63);
  for(const y of [-.135,-2.301])seat.put(seat.bud,gold,sign*.96,y,0,.052,.068,.052);
  for(let i=0;i<5;i++){
   const y=-.18-i*.125;
   seat.put(seat.bud,'#79965d',sign*.96+.048*Math.cos(i*3),y,.026,.046,.089,.023,0,0,i%2?.65:-.65);
   if(i%2===0)seat.put(seat.bud,'#e8a3bf',sign*.96,y,.066,.045,.04,.035);
  }
 }
 seat.finish();
 // Tea stool and side table keep the player's sightline clear.
 const base=spindle(),bowl=teaBowl();
 put(base,wood,2.5,0,5.42,.34,.57,.34);
 put(band,gold,2.5,.577,5.42,.409,.34,.409);
 put(round,'#78aaa3',2.5,.605,5.42,.41,.07,.41);
 const tx=3.79,tz=5.72;
 put(base,wood,tx,0,tz,.42,.69,.42);
 for(const y of [.07,.55])put(round,gold,tx,y,tz,.398,.024,.398);
 put(round,cherry,tx,.73,tz,.745,.125,.745);
 put(round,gold,tx,.79,tz,.735,.018,.735);
 put(round,'#935342',tx,.802,tz,.695,.02,.695);
 const pot=turned([[0,0],[.112,0],[.14,.019],[.21,.069],[.232,.154],[.207,.239],[.126,.303],[0,.304]]);
 put(pot,'#83bebe',tx+.12,.816,tz,1,1,1);
 for(const y of [.921,1.007])put(band,'#4b7875',tx+.12,y,tz,.227,.18,.227);
 put(round,'#527979',tx+.12,1.13,tz,.135,.044,.135);
 put(oval,gold,tx+.12,1.18,tz,.043,.045,.043);
 beam([tx-.02,.932,tz],[tx-.177,1.004,tz],.058,'#83bebe');
 beam([tx-.177,1.004,tz],[tx-.215,1.086,tz],.041,'#83bebe');
 beam([tx-.215,1.086,tz],[tx-.26,1.109,tz],.035,'#83bebe');
 put(ring,'#568c88',tx+.32,1,tz,.14,.129,.36);
 for(const sign of [-1,1]){
  put(round,'#466664',tx-.315,.822,tz+sign*.24,.146,.018,.146);
  put(bowl,'#fff1d9',tx-.315,.831,tz+sign*.24,.098,.12,.098);
  put(band,gold,tx-.315,.949,tz+sign*.24,.097,.087,.097);
  put(round,'#af6031',tx-.315,.937,tz+sign*.24,.079,.006,.079);
 }
 const porch=new T.PointLight('#ffbe77',0,6,2);porch.position.set(0,2.3,2.9);root.add(porch);
 const cup=new T.Group();root.add(cup);
 const porcelain=new T.MeshStandardMaterial({color:'#c8ece0'}),tea=new T.MeshStandardMaterial({color:'#bc6128'});
 movable(cup,bowl,porcelain,0,-.063,0,.094,.127,.094);
 movable(cup,round,tea,0,.064,0,.083,.004,.083);
 movable(cup,round,rope,0,.049,0,.096,.014,.096);
 const mist=new T.MeshBasicMaterial({color:'#fff6d8',transparent:true,opacity:.34,depthWrite:false});
 const steam=Array.from({length:7},()=>movable(root,oval,mist,0,0,0,1,1,1));
 const petals=Array.from({length:22},()=>movable(root,oval,blooms,0,0,0,.053,.013,.033));
 for(const {geo,material,items} of batches.values()){
  const mesh=new T.InstancedMesh(geo,material,items.length);
  items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
  mesh.castShadow=material!==light;mesh.receiveShadow=true;root.add(mesh);
 }
 let teaTime=0,litUntil=-1,swingPhase=0,angle=0,brightness=.22;
 function season(value){
  leaves.color.set({spring:'#70915d',summer:'#487f54',autumn:'#b56437',winter:'#79949a'}[value]);
  blooms.color.set({spring:'#f1abd1',summer:'#a8d18b',autumn:'#ffbd53',winter:'#edf6ff'}[value]);
  yard.color.set({spring:'#93a576',summer:'#769a65',autumn:'#ab9466',winter:'#c4d5e3'}[value]);
 }
 function update(time,dt,id,amount,period){
  if(id==='cottage')litUntil=time+42;
  brightness=T.MathUtils.damp(brightness,time<litUntil?1.7:period==='night'?1:period==='sunset'?.48:.12,3,dt);
  light.emissiveIntensity=brightness;porch.intensity=brightness*1.75;
  const riding=id==='swing'&&amount>.95;
  swingPhase=riding?swingPhase+dt:0;
  const desired=.202*Math.sin(swingPhase*1.94)*T.MathUtils.smoothstep(swingPhase,0,1.2);
  angle=T.MathUtils.damp(angle,desired,riding?13:10,dt);
  const a=angle;
  swing.rotation.x=a;
  teaTime=id==='tea'&&amount>.95?teaTime+dt:0;
  const lift=T.MathUtils.smoothstep(teaTime,1,2.65)*(1-T.MathUtils.smoothstep(teaTime,4,5.5));
  cup.visible=teaTime>0;
  cup.scale.setScalar(T.MathUtils.smoothstep(teaTime,0,.4));
  steam.forEach((o,i)=>{
   o.visible=id==='tea'&&amount>.94;o.castShadow=false;
   const f=(time*.63+i/steam.length)%1;
   o.position.set(tx-.315+.052*Math.sin(f*5+time),.95+.44*f,tz+.24);
   o.scale.setScalar(.037*Math.sin(f*Math.PI));
  });
  petals.forEach((o,i)=>{
   o.visible=id==='courtyard';o.castShadow=false;
   const f=(time*.25+i*.37)%1;
   o.position.set(1.94*Math.sin(i*6.9+f*2),3.8*(1-f),7.5+Math.sin(i*5.3+time*.62));o.rotation.set(i+time,2*f,time*1.65);
  });
  return {lift,cup,y:2.39*(1-Math.cos(a)),z:-2.39*Math.sin(a)};
 }
 return {season,update,settling:()=>Math.abs(angle)>.006};
}
