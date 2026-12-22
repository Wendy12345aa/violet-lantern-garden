import {bevel,vase,grain,spindle} from './craft.js';
import * as T from './three.module.js';

// Leave a skirt's clearance from furnishings along the three walls.
export function roomBounds(p){
 p.x=T.MathUtils.clamp(p.x,-2.6,2.6);
 p.z=T.MathUtils.clamp(p.z,-1.42,2.18);
 return p;
}
export function createRoom(){
 const scene=new T.Scene();
 scene.background=new T.Color('#382433');
 const wood='#673339',red='#984635',gold='#daa75f',paper='#ffe0b0',ink='#393049';
 const woodMap=grain(),cube=bevel(.032),ball=new T.SphereGeometry(1,16,12),mats=new Map();
 function piece(group,geo,c,x,y,z,a,b,d){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.85,map:[wood,red,'#b6714b','#b97954','#c4845a'].includes(c)?woodMap:null}));
  const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);m.scale.set(a,b,d);group.add(m);return m;
 }
 const box=(g,...a)=>piece(g,cube,...a);
 const bead=(g,...a)=>piece(g,ball,...a);
 const hoop=new T.TorusGeometry(1,.032,8,64);
 const walls=[];
 function wall(angle,width,depth){
  const g=new T.Group();scene.add(g);g.rotation.y=angle;
  g.position.set(-Math.sin(angle)*depth,0,-Math.cos(angle)*depth);
  walls.push(g);
  box(g,paper,0,2.27,0,width,4.54,.12);
  box(g,wood,0,.43,.08,width,.86,.12);
  for(const h of [.14,.84,3.6,4.35])box(g,red,0,h,.16,width,.11,.12);
  for(const x of [-1,1])box(g,wood,x*(width/2-.11),2.2,.14,.21,4.4,.22);
  return g;
 }
 const rear=wall(0,8,3.2),door=wall(Math.PI,8,3.2);
 for(const side of [-1,1]){
  const g=wall(side*Math.PI/2,6.4,4);
  for(let i=-2;i<=2;i++){
   box(g,wood,i*1.08,2.16,.1,1.05,2.48,.12);
   box(g,'#ffeac5',i*1.08,2.16,.18,.93,2.31,.065);
   for(const h of [1.32,2.96])box(g,red,i*1.08,h,.23,1,.046,.04);
   box(g,red,i*1.08,2.16,.23,.04,2.32,.04);
  }
  box(door,wood,side*.7,1.55,.19,1.37,3.1,.18);
  box(door,'#d6895a',side*.7,1.97,.3,1.16,1.92,.06);
  for(let i=1;i<=5;i++)box(door,wood,side*i*.22,1.97,.36,.045,2,.06);
  bead(door,gold,side*.18,1.16,.4,.08,.08,.06);
 }
 for(let i=0;i<24;i++)box(scene,['#b6714b','#b97954','#c4845a'][i%3],0,-.064,(i-11.5)*6.4/24,8,.12,.265);
 for(const [i,c] of [wood,gold,'#7d4054','#dfa975','#893f55'].entries())
  box(scene,c,0,.002+i*.003,.15,4.8-i*.135,.006,3.48-i*.135);
 for(const r of [.72,.77]){
  const trim=piece(scene,hoop,gold,0,.022,.15,r,r,.26);trim.rotation.x=Math.PI/2;
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  bead(scene,'#c67868',Math.sin(a)*.38,.023,.15+Math.cos(a)*.38,.108,.005,.25).rotation.y=a;
 }
 // Circular landscape panel with layered mountain silhouettes and a moon.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d'),sky=ctx.createLinearGradient(0,0,0,512);
 sky.addColorStop(0,'#635882');sky.addColorStop(.7,'#f2b392');sky.addColorStop(1,'#ffdeb8');
 ctx.fillStyle=sky;ctx.fillRect(0,0,512,512);ctx.fillStyle='#fff1be';ctx.beginPath();ctx.arc(321,158,57,0,7);ctx.fill();
 for(let k=0;k<4;k++){
  ctx.fillStyle=['#ba8590','#946d87','#675470','#423852'][k];ctx.beginPath();ctx.moveTo(0,512);
  for(let x=0;x<=512;x++)ctx.lineTo(x,264+k*58+45*Math.sin(x*.017+2*k)+9*Math.sin(x*.06)+3*Math.sin(x*.19));
  ctx.lineTo(512,512);ctx.fill();
 }
 const painting=new T.CanvasTexture(canvas);painting.colorSpace=T.SRGBColorSpace;
 const disk=new T.Mesh(new T.CircleGeometry(1.24,64),new T.MeshBasicMaterial({map:painting}));
 rear.add(disk);disk.position.set(0,2.22,.2);
 for(const r of [1.26,1.34])piece(rear,hoop,r>1.3?wood:gold,0,2.22,.23,r,r,1);
 const rib=new T.TorusGeometry(1,.031,6,28).rotateX(Math.PI/2);
 function lantern(g,x,y,z){
  box(g,gold,x,y+.64,z,.025,.92,.025);
  const lamp=bead(g,'#ffaf5f',x,y,z,.24,.365,.24);lamp.material.emissive.set('#ff6924');
  for(const sign of [-1,1])box(g,wood,x,y+sign*.32,z,.26,.075,.26);
  for(let i=-4;i<=4;i++){
   const r=.243*Math.sqrt(1-(i*.072/.365)**2);
   piece(g,rib,red,x,y+.072*i,z,r,.18,r);
  }
  bead(g,gold,x,y-.415,z,.046,.061,.046);
  for(let i=-2;i<=2;i++)box(g,red,x+i*.014,y-.57,z,.011,.24-.014*Math.abs(i),.026);
 }
 for(const side of [-1,1]){
  const vessel=vase();
  lantern(rear,side*1.69,2.72,.72);
  const x=side*2.78;
  for(const h of [.18,.86,1.54,2.22,2.9])box(rear,wood,x,h,.46,1.53,.085,.73);
  for(const dx of [-.71,.71])box(rear,red,x+dx,1.5,.46,.09,2.96,.73);
  for(let row=0;row<4;row++){
   const y=.24+row*.68;
   for(let i=0;i<5;i++){
    const h=.34+.044*((i*7+row)%6),bx=x-.52+i*.13;
    box(rear,[ink,red,'#476263',wood][(row+i)%4],bx,y+h/2,.5,.119,h,.47);
    for(const t of [.09,.93])box(rear,gold,bx,y+t*h,.739,.106,.014,.01);
    box(rear,paper,bx,y+h*.7,.74,.065,.15,.012);
   }
   if((row+side+1)%2){
    piece(rear,vessel,'#6eaba1',x+.34,y-.019,.52,.179,.47,.179);
    piece(rear,rib,gold,x+.34,y+.434,.52,.088,.25,.088);
   }else for(let i=0;i<3;i++){
    box(rear,ink,x+.34,y+.045+i*.095,.5,.48,.089,.46);
    box(rear,paper,x+.34,y+.045+i*.095,.51,.469,.066,.46);
   }
  }
 }
 box(rear,red,0,.74,.72,3.4,.14,.84);
 const leg=spindle();
 for(const x of [-1.44,1.44])for(const z of [.46,.985])piece(rear,leg,wood,x,0,z,.12,.69,.12);
 box(rear,wood,0,.605,.999,3.04,.146,.085);
 box(rear,gold,0,.653,1.045,2.82,.018,.012);
 for(const x of [-1,0,1])box(rear,gold,x,.581,1.046,.07,.07,.012).rotation.z=.785;
 for(let i=0;i<3;i++)box(rear,i===1?paper:ink,.93,.85+i*.08,.74,.68,.074,.49).rotation.y=i*.13;
 piece(rear,vase(),'#328580',-1.08,.81,.72,.204,.51,.204);
 for(const [y,r] of [[.85,.128],[1.006,.207],[1.312,.105]])piece(rear,rib,gold,-1.08,y,.72,r,.24,r);
 // An open stitched folio on the writing desk.
 for(const side of [-1,1]){
  const leaf=new T.Group();leaf.position.set(0,.851,.83);leaf.rotation.z=side*.11;rear.add(leaf);
  box(leaf,ink,.192*side,-.024,0,.39,.026,.48);
  box(leaf,paper,.19*side,0,0,.371,.045,.462);
  for(let j=0;j<6;j++)box(leaf,wood,side*(.065+j*.047),.024,-.032+.015*(j%3),.008,.003,.31-.02*(j%4));
 }
 // Reuse seven stems so changing the arrangement creates no new geometry.
 const stems=[0,-1,1,-2,2,-3,3].map(i=>{
  const stem=new T.Group();rear.add(stem);stem.position.set(-1.08,1.26,.72);
  stem.rotation.z=i*.233;
  const h=[.72,.56,.64,.68,.51,.5,.64][Math.abs(i)*2-(i<0?1:0)];
  box(stem,'#567448',0,h/2,0,.016,h,.016);
  bead(stem,'#75965a',.049,h*.55,0,.087,.026,.035).rotation.z=.55;
  const petals=[];
  for(let j=0;j<7;j++){
   const a=j*2*Math.PI/7;
   const petal=bead(stem,paper,Math.cos(a)*.072,h+Math.sin(a)*.072,.025,.062,.037,.026);
   petal.rotation.z=a;petals.push(petal);
  }
  bead(stem,gold,0,h,.055,.043,.043,.031);
  return {stem,petals};
 });
 function arrange(colors){
  stems.forEach(({stem,petals},i)=>{
   const color=colors[colors.length-1-i];
   stem.visible=!!color;
   if(!color)return;
   if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.8}));
   for(const petal of petals)petal.material=mats.get(color);
  });
 }
 arrange([]);
 scene.add(new T.HemisphereLight('#fff0de','#d3a8b9',1.78));
 const sun=new T.DirectionalLight('#ffedd7',1.65);sun.position.set(3,6,4);scene.add(sun);
 const glow=new T.PointLight('#ff984a',5.8,6);glow.position.set(0,2.6,-1.76);scene.add(glow);
 for(const s of [-1,1])for(let i=0;i<34;i++)
  box(scene,i%2?gold:'#e7bb89',s*2.445,.006,-1.445+i*.096,.094,.009,.043);
 // Batch repeated furniture by wall, keeping cutaway visibility independent.
 for(const parent of [scene,...walls]){
  const sets=new Map();
  for(const m of parent.children){
   if(!m.isMesh)continue;
   const key=m.geometry.id+':'+m.material.id;
   if(!sets.has(key))sets.set(key,[]);
   sets.get(key).push(m);
  }
  for(const group of sets.values()){
   if(group.length<2)continue;
   const batch=new T.InstancedMesh(group[0].geometry,group[0].material,group.length);
   group.forEach((m,i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix);parent.remove(m);});
   parent.add(batch);
  }
 }
 const shadow=bead(scene,'#412332',0,.035,0,.58,.009,.41);
 shadow.material.transparent=true;shadow.material.opacity=.38;
 return {scene,arrange,update(camera,actor,period){
  shadow.position.x=actor.x;shadow.position.z=actor.z;
  sun.intensity=period==='night' ? .64 : 1.65;
  for(const g of walls)g.visible=camera.position.dot(g.position)<g.position.lengthSq()-.2;
 }};
}
