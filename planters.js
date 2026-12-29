import * as T from './three.module.js';
import {cultivate,growth} from './cultivation.js';
import {flora,palettes,flowerName} from './herbarium.js?rev=plots';
const $=id=>document.getElementById(id);
export function planters(scene,bag,refresh,log){
 const bed=new T.Group();scene.add(bed);bed.position.set(-15.45,0,8.12);
 const ball=new T.SphereGeometry(1,14,10),pot=new T.CylinderGeometry(1,.78,1,20);
 function piece(g,shape,c,x,y,z,a,b,d){
  const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({color:c}));
  mesh.position.set(x,y,z);mesh.scale.set(a,b,d);g.add(mesh);return mesh;
 }
 const pots=bag.plots.map((_,i)=>{
  const g=new T.Group();bed.add(g);g.position.x=(i-1)*.83;
  piece(g,pot,'#417779',0,.18,0,.337,.36,.337);
  piece(g,pot,'#dfb875',0,.32,0,.35,.047,.35);
  const soil=piece(g,ball,'#624136',0,.36,0,.306,.04,.306);
  const plant=new T.Group();g.add(plant);plant.position.y=.39;
  piece(plant,pot,'#587841',0,.31,0,.018,.62,.018);
  for(let j=0;j<4;j++){
   const sign=j%2?1:-1;
   piece(plant,ball,j<2?'#547a49':'#85ac57',.11*sign,.15+j*.078,0,.15,.049,.075).rotation.z=sign*.6;
  }
  const bloom=new T.Group();plant.add(bloom);bloom.position.y=.62;bloom.rotation.x=.68;
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4;
   piece(bloom,ball,'white',.117*Math.cos(a),.027,.117*Math.sin(a),.133,.069,.068).rotation.y=-a;
  }
  piece(bloom,ball,'#fac558',0,.096,0,.093,.066,.093);
  return (plot,state)=>{
   const {stage,helped}=state;
   soil.material.color.set(helped||plot?.water?'#362428':'#644336');
   plant.visible=!!stage;plant.scale.setScalar([0,.27,.62,.9,1][stage]);
   bloom.visible=stage>=3;bloom.scale.setScalar(stage===3?.42:1);
   if(plot)bloom.children.slice(0,8).forEach(m=>m.material.color.set(plot.color));
  };
 });
 const farm=cultivate(bag,flora),panel=$('plot-tools'),seeds=$('seed-color'),action=$('plant-action'),select=$('plant-slot');
 let slot=0;
 function update(){
  let ripe=0;
  bag.plots.forEach((p,i)=>{
   const state=growth(p);pots[i](p,state);
   if(state.stage===4)ripe++;
   select.options[i].textContent=['壹','贰','叁'][i]+' · '+['空盆','幼芽','长叶','花苞','盛开'][state.stage];
  });
  $('plot-open').textContent=ripe?'花圃 · 可收 '+ripe:'庭院花圃';
  if(panel.hidden)return;
  const p=bag.plots[slot],{stage,remaining,canWater,helped}=growth(p);
  seeds.hidden=!!p;
  action.disabled=!!p&&!canWater&&stage!==4;
  action.textContent=!p?'播种':stage===4?'摘入背包':canWater?'浇水':'已浇水';
  $('plot-note').textContent=!bag.saved?'存储不可用，仅本次有效':!p?'当季花种 · 30 分钟开花，浇水后最快 15 分钟':
   flowerName(p.color)+(helped?' · 紫灯帮忙浇过水':'')+(remaining?' · 还需 '+Math.ceil(remaining/60000)+' 分钟':' · 可以采摘了');
 }
 select.onchange=()=>{slot=select.selectedIndex;update();};
 action.onclick=()=>{
  const p=bag.plots[slot];
  if(!p)farm.sow(slot,seeds.value);
  else if(growth(p).stage===4){
   const color=farm.harvest(slot);
   if(color){refresh();log('harvest');$('plot-result').textContent='「'+flowerName(color)+'」已收入背包';}
  }else farm.water(slot);
  update();
 };
 update();setInterval(update,5000);
 return {
  open(season){
   seeds.replaceChildren(...palettes[season].map(c=>new Option(flowerName(c),c)));
   $('plot-result').textContent='';panel.hidden=false;update();select.focus();
  },
  frame(camera){
   const x=bed.position.x+(slot-1)*.83;
   camera.position.set(x,1.84,10.5);
   camera.lookAt(x,.36,8.12);
  }
 };
}
