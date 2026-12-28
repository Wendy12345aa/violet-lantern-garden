import * as T from './three.module.js';
const $=id=>document.getElementById(id);
const spots=[['庭院 · 左窗',-14.85,3.43],['庭院 · 右窗',-10.4,3.43],['屋内 · 左窗',-3.36,1.25],['屋内 · 右窗',3.36,1.25]];
const key='violet.furnish.v1';
const sphere=new T.SphereGeometry(1,16,12),tube=new T.CylinderGeometry(1,.78,1,20),materials=new Map();
function furnish(kind,tone){
 const group=new T.Group(),gold='#dfaf62',wood='#623a36',accent=['#bd83d2','#ea8170','#62aba3'][tone];
 function part(shape,color,x,y,z,w,h,d){
  const id=color+(kind===1&&color===accent?'lit':'');
  if(!materials.has(id))materials.set(id,new T.MeshStandardMaterial({color,roughness:.65,emissive:id.endsWith('lit')?color:0,emissiveIntensity:.56}));
  const p=new T.Mesh(shape,materials.get(id));p.position.set(x,y,z);p.scale.set(w,h,d);group.add(p);return p;
 }
 const ring=(y,r,h,c)=>part(tube,c,0,y,0,r,h,r);
 if(!kind)return group;
 ring(.055,.32,.11,wood);ring(.12,.29,.025,gold);
 if(kind===1){
  ring(.45,.072,.66,wood);ring(.78,.32,.09,wood);
  part(sphere,accent,0,1.12,0,.29,.36,.29);
  for(const y of [.85,1.39])ring(y,.215,.042,gold);
  ring(1.48,.31,.096,wood).rotation.x=Math.PI;
  ring(1.59,.068,.14,gold);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   part(tube,wood,.267*Math.sin(a),1.12,.267*Math.cos(a),.014,.64,.014);
  }
 }else{
  ring(.34,.33,.42,accent);ring(.55,.35,.045,gold);ring(.58,.3,.025,wood);
  for(let i=0;i<7;i++){
   const a=i*2.4,x=.24*Math.sin(a),z=.24*Math.cos(a),h=.34+(i%3)*.14;
   part(tube,'#457053',x,.58+h/2,z,.016,h,.016);
   part(sphere,'#64865b',x,.69,z,.092,.22,.055).rotation.z=-x*4;
   if(kind===2){
    for(let k=0;k<5;k++)part(sphere,i%2?accent:'#ffe8ce',x+.082*Math.cos(k*1.257),.58+h,z+.082*Math.sin(k*1.257),.074,.065,.074);
    part(sphere,gold,x,.63+h,z,.055,.048,.055);
   }else{
    for(let k=0;k<3;k++)part(sphere,k===1?'#537b54':'#86a467',x,.56+h+k*.14,z,.074,.22,.046).rotation.z=Math.sin(i+k);
   }
  }
 }
 return group;
}
export function studio(scene,canvas){
 let saved={},draft,index=0;
 try{saved=JSON.parse(localStorage.getItem(key))||{};}catch{}
 const anchors=spots.map(([,x,z])=>{const a=new T.Group();a.position.set(x,0,z);return a;});
 const marker=new T.Mesh(new T.RingGeometry(.49,.53,48),new T.MeshBasicMaterial({color:'#ffe39d',side:T.DoubleSide}));
 marker.rotation.x=-Math.PI/2;marker.position.y=.046;
 function paint(i,data){
  const a=anchors[i];a.clear();
  const item=data[i]||{};
  a.add(furnish(+item.kind||0,+item.tone||0));
 }
 function attach(parent,indoor){
  anchors.forEach((a,i)=>{if((i>=2)===indoor&&!a.parent){parent.add(a);paint(i,saved);}});
 }
 attach(scene,false);
 const location=$('decor-place'),kind=$('decor-kind'),tone=$('decor-tone');
 function select(){
  index=+location.value;anchors[index].add(marker);
  kind.value=draft[index]?.kind||0;tone.value=draft[index]?.tone||0;tone.disabled=kind.value==='0';
 }
 location.onchange=select;
 kind.onchange=tone.onchange=()=>{
  draft[index]={kind:+kind.value,tone:+tone.value};paint(index,draft);select();
 };
 const grid=$('studio-grid'),filter=$('studio-filter');
 function preview(){canvas.style.filter=filter.value;grid.hidden=!$('grid-toggle').checked;}
 filter.onchange=$('grid-toggle').onchange=preview;
 return {
  attach,
  begin(indoor,edit){
   if(!edit){preview();return;}
   draft={...saved};location.replaceChildren();
   spots.forEach(([name],i)=>{if((i>=2)===indoor)location.add(new Option(name,i));});
   $('decor-status').textContent='';select();
  },
  save(){
   try{localStorage.setItem(key,JSON.stringify(draft));saved=draft;return true;}
   catch{$('decor-status').textContent='无法写入本地存档';return false;}
  },
  close(){
   marker.removeFromParent();
   if(draft)anchors.forEach((a,i)=>{if(a.parent)paint(i,saved);});
   draft=null;grid.hidden=true;canvas.style.filter='';
  },
  frame(camera){
   if(draft){
    const {x,z}=anchors[index].position;
    const d=Math.max(3.65,2.35/camera.aspect);
    camera.position.set(x+(index%2 ? -1 : 1)*(index>=2 ? .55 : 1.95),1.1+d*.43,z+d);
    camera.lookAt(x,innerHeight<640?.35:.54,z);
   }else{
    camera.translateX(+$('shift-x').value);camera.translateY(+$('shift-y').value);
   }
  },
  compose(source){
   if(filter.value==='none')return source;
   const out=document.createElement('canvas');out.width=source.width;out.height=source.height;
   const ctx=out.getContext('2d');ctx.filter=filter.value;ctx.drawImage(source,0,0);return out;
  }
 };
}
