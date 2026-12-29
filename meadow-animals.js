import {planGardenRoute,keepOutsideGarden,gardenSegmentClear} from './navigation.js?rev=plots';
import {deckHeight} from './garden-plan.js?rev=home';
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
  let clock=phase,attention=0,route=[],replan=0,returning=false,activity='',reaction=0,stride=0;
  const home={x:x+1.08*Math.sin(phase*.36),z:z+.48*Math.cos(phase*.36)};
  root.position.set(home.x,0,home.z);
  root.rotation.y=Math.atan2(1.08*Math.cos(phase*.36),-.48*Math.sin(phase*.36));
  const bowl=new T.Group();root.add(bowl);
  part(bowl,'#548d8b',0,.08,.43,.178,.087,.151);
  if(cat){
   part(bowl,'#f0ba79',-.02,.155,.43,.097,.034,.049);
   part(bowl,'#df9459',.089,.154,.43,.047,.083,.041,cone).rotation.z=Math.PI/2;
   part(bowl,ink,-.073,.182,.436,.009,.006,.009);
   for(const sign of [-1,1])part(bowl,'#ffddaa',sign*.021,.186,.43,.006,.005,.032);
  }else{
   for(let i=0;i<9;i++){
    const a=i*2.4;
    const leaf=part(bowl,i%2?'#b7cf65':'#688f47',.073*Math.cos(a),.17,.43+.072*Math.sin(a),.033,.093,.019);
    leaf.rotation.set(.92*Math.sin(a),0,-.92*Math.cos(a));
   }
  }
  bowl.visible=false;
  const friend={root,follow:false,react(type){activity=type;reaction=2.3;},update(dt,p,elapsed=dt){
   reaction=Math.max(0,reaction-elapsed);
   const eating=reaction>0&&activity==='feed',happy=reaction>0&&!eating;
   bowl.visible=eating;
   const pos=root.position,near=Math.hypot(p.x-pos.x,p.z-pos.z)<2.4;
   let pace=0;
   if(dt&&(friend.follow||returning)){
    const target=friend.follow?keepOutsideGarden({x:p.x,z:p.z},pos):home;
    returning=true;replan-=dt;
    const direct=gardenSegmentClear(pos,target);
    if(direct)route=[];
    else if(replan<=0||!route.length){route=planGardenRoute(pos,target);replan=.55;}
    const goal=direct?target:route[0]||pos;
    const dx=goal.x-pos.x,dz=goal.z-pos.z,d=Math.hypot(dx,dz);
    const gap=friend.follow&&direct?.95:0;
    if(!direct&&d<.025)route.shift();
    if(!friend.follow&&direct&&d<.025){returning=false;clock=phase;}
    if(d>.01&&dt>0){
     const yaw=Math.atan2(dx,dz);
     root.rotation.y+=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y))*Math.min(1,dt*8);
     const speed=eating?0:Math.min(2.45,Math.max(0,d-gap)*3+.22);
     const step=Math.min(Math.max(0,d-gap),dt*speed);
     pos.x+=dx/d*step;pos.z+=dz/d*step;
     pos.y=deckHeight(pos.x,pos.z);pace=Math.min(1,step/dt*1.6);
    }
    clock+=dt*(.3+pace*1.6);
   }else if(dt){
    clock+=dt*(1-attention);
    const a=clock*.36;
    pos.set(x+1.08*Math.sin(a),0,z+.48*Math.cos(a));
    root.rotation.y=Math.atan2(1.08*Math.cos(a),-.48*Math.sin(a));
    pace=1-attention;
   }
   attention=T.MathUtils.damp(attention,near&&!eating?1:0,5,dt);
   stride=T.MathUtils.damp(stride,pace,9,dt);
   const u=clock*(cat?8:6);
   const look=Math.atan2(p.x-root.position.x,p.z-root.position.z)-root.rotation.y;
   head.rotation.y=attention*T.MathUtils.clamp(Math.atan2(Math.sin(look),Math.cos(look)),-1,1);
   const react=Math.min(1,reaction*4,(2.3-reaction)*5);
   head.rotation.x=.16*Math.sin(clock*1.4)-attention*.38+react*(eating?.95+.12*Math.sin(reaction*13):-.21);
   head.rotation.z=happy?react*.24*Math.sin(reaction*5):0;
   head.position.y=.47-(eating?.15*react:0);
   const hop=cat?0:.15*Math.max(0,Math.sin(u))*stride;
   body.position.y=hop+.009*Math.sin(u*2);tail.rotation.z=.51*Math.sin(clock*2);
   feet.forEach(({foot,s,j})=>{
    const step=(cat?s*j:j)*Math.sin(u)*stride;
    foot.position.y=.102+hop+Math.max(0,step)*.043;
    foot.position.z=j*.191+.059*step;
   });
   ears.forEach((pair,i)=>pair.forEach(e=>e.rotation.z=(i?1:-1)*(.28+.09*Math.sin(clock*3+i)-attention*.14)));
  }};return friend;
 }
 return [make(false,1.8,.53,cream,0),make(true,-13,5.36,'#e69550',3),make(false,4.6,.4,'#bea89f',6)];
}
