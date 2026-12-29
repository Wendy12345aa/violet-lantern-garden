import * as T from './three.module.js';

// Walk short arcs beside the paths. Feet use alternating pairs during the stride.
export function animals(scene){
 const sphere=new T.SphereGeometry(1,12,9),cone=new T.ConeGeometry(1,1,8),mats=new Map();
 function part(g,c,x,y,z,w,h,d,shape=sphere){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c}));
  const m=new T.Mesh(shape,mats.get(c));m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m);return m;
 }
 const cream='#fff2dc',pink='#efaaa3',ink='#332033';
 function make(cat,x,z,color,phase){
  const root=new T.Group(),body=new T.Group(),head=new T.Group();
  scene.add(root);root.add(body);body.add(head);head.position.set(0,.47,.24);
  root.name=cat?'杏仁 · 橘猫':'绒球 · 小兔';
  part(body,color,0,.29,0,.207,.206,.34);
  part(body,cream,0,.275,.21,.17,.17,.14);
  part(head,color,0,0,0,.236,.212,.208);
  const feet=[],ears=[];
  for(const s of [-1,1]){
   const ear=part(head,color,s*.125,.211,0,.086,cat?.21:.226,.064,cat?cone:sphere);
   const inner=part(head,pink,s*.125,.211,.032,.049,cat?.136:.177,.043,cat?cone:sphere);
   ears.push([ear,inner]);
   part(head,ink,s*.106,.009,.182,.026,.034,.023);
   part(head,'#ffffff',s*.106-.006,.021,.203,.008,.008,.006);
   part(head,cream,s*.045,-.057,.182,.073,.06,.047);
   for(const j of [-1,1]){
    const foot=part(root,cream,s*.112,.102,j*.191,.073,.112,.104);
    feet.push({foot,s,j});
   }
  }
  part(head,pink,0,-.029,.232,.024,.016,.013);
  const tail=new T.Group();tail.position.set(0,.3,-.269);body.add(tail);
  if(cat){
   for(let i=0;i<9;i++)part(tail,i>6?cream:i%3===2?'#a45936':color,0,i*.056,-.11*Math.sin(i*.36),.047,.072,.05);
   for(let i=-1;i<=1;i++)part(head,'#a45936',i*.061,.135,.135,.019,.059,.018).rotation.x=-.68;
  }else part(tail,cream,0,.053,-.07,.11,.11,.11);
  let clock=phase,attention=0;
  return {root,update(dt,p){
   const near=Math.hypot(p.x-root.position.x,p.z-root.position.z)<2.4;
   attention=T.MathUtils.damp(attention,near?1:0,5,dt);
   clock+=dt*(1-attention);
   const a=clock*.36,u=clock*(cat?8:6);
   root.position.set(x+1.08*Math.sin(a),0,z+.48*Math.cos(a));
   root.rotation.y=Math.atan2(1.08*Math.cos(a),-.48*Math.sin(a));
   const look=Math.atan2(p.x-root.position.x,p.z-root.position.z)-root.rotation.y;
   head.rotation.y=attention*T.MathUtils.clamp(Math.atan2(Math.sin(look),Math.cos(look)),-1,1);
   head.rotation.x=.16*Math.sin(clock*1.4)-attention*.38;
   const hop=cat?0:.15*Math.max(0,Math.sin(u))*(1-attention);
   body.position.y=hop+.009*Math.sin(u*2);tail.rotation.z=.51*Math.sin(clock*2);
   feet.forEach(({foot,s,j})=>{
    const step=(cat?s*j:j)*Math.sin(u)*(1-attention);
    foot.position.y=.102+hop+Math.max(0,step)*.043;
    foot.position.z=j*.191+.059*step;
   });
   ears.forEach((pair,i)=>pair.forEach(e=>e.rotation.z=(i?1:-1)*(.28+.09*Math.sin(clock*3+i)-attention*.14)));
  }};
 }
 return [make(false,1.8,.53,cream,0),make(true,-13,5.36,'#e69550',3),make(false,4.6,.4,'#bea89f',6)];
}
