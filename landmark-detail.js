import * as T from './three.module.js';
import {details,turned} from './craft.js';

const brass='#d8a661',walnut='#693d37',cedar='#98533e';
export function pavilionTrim(pavilion){
 const {put,box,bud,finish}=details(pavilion);
 const foot=turned([[0,0],[.166,0],[.166,.053],[.135,.066],[.125,.12],[.14,.136],[.115,.158],[0,.158]],12);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,x=Math.cos(a)*2.05,z=Math.sin(a)*2.05;
  put(foot,'#817780',x,.126,z,1,1,1);
  for(let j=0;j<3;j++)put(box,j===1?brass:walnut,x,2.33+j*.09,z,.21+j*.14,.093,.22+j*.095,0,-a+Math.PI/2);
  put(bud,brass,x,.29,z,.092,.037,.092);
 }
 // The three seat boards meet the existing sitting plane at y=.77.
 for(let i=-1;i<=1;i++)put(box,i===0?cedar:walnut,0,.71,.15+i*.219,2.1,.12,.214);
 for(const x of [-.85,.85]){
  put(box,walnut,x,.39,.15,.137,.55,.499);
  put(box,cedar,x,.19,.15,.207,.117,.61);
  put(box,brass,x,.254,.15,.148,.028,.51);
  put(box,cedar,x,.604,.15,.256,.103,.594);
 }
 put(box,walnut,0,.55,.15,1.72,.125,.117);
 for(let i=-4;i<=4;i++)put(box,brass,i*.171,.55,.214,.056,.056,.015,0,0,Math.PI/4);
 finish();
}
export function lakeside(lake){
 const border=details(lake),pool=new T.Group();lake.add(pool);
 const {put,bud,finish}=details(pool);
 const stone=new T.DodecahedronGeometry(1,1),pad=new T.CylinderGeometry(1,.98,1,22,1,false,.13,Math.PI*2-.26);
 for(let i=0;i<51;i++){
  const a=i*2*Math.PI/51+.018*Math.sin(i*4);
  if(a>2.51&&a<2.96)continue;
  const r=4.41+.09*Math.sin(i*1.6),x=r*Math.cos(a),z=r*Math.sin(a);
  border.put(stone,['#8e858b','#aaa09e','#6c747b','#a4a1a5'][i%4],x,.071,z,.16+.04*Math.sin(i),.115+.067*Math.cos(i*4),.235+.095*Math.sin(i*8),.16,-a,.24*Math.sin(i));
  if(i%4!==1||Math.abs(a-1.57)<.4)continue;
  for(let j=0;j<8;j++){
   const theta=j*2.4,h=.24+.085*(j%5);
   put(bud,j%2?'#748f54':'#517856',x*.968+.097*Math.sin(theta),.06+h*.38,z*.968+.083*Math.cos(theta),.023,h*.59,.011,.13,theta,.44);
  }
 }
 for(const [x,z] of [[-1.59,3.01],[2.52,2.42],[3.11,-1.04],[-2.59,-1.68]]){
  for(let j=0;j<6;j++){
   const a=j*2.39,r=.14+.036*(j%4);
   put(pad,j%2?'#628e70':'#497b67',x+.24*Math.sqrt(j)*Math.cos(a),.073+.001*j,z+.24*Math.sqrt(j)*Math.sin(a),r,.02,r*.92,0,a);
  }
  for(let k=0;k<14;k++){
   const a=k*2.399,r=k<8?.093:.053;
   put(bud,k<8?'#ffc8d5':'#fff1df',x+r*Math.sin(a),k<8?.161:.196,z+r*Math.cos(a),.052,.027,k<8?.123:.087,-(k<8?.45:.93),a);
  }
  put(bud,'#edb653',x,.227,z,.049,.038,.049);
 }
 border.finish();finish();return pool;
}
export function treeTrim(tree,anchors){
 const {put,bud,box,hoop,finish}=details(tree);
 for(let i=0;i<8;i++){
  const [x,h,z]=anchors[i],y=h-.79-(i%3)*.13;
  for(const t of [-1,1])put(hoop,brass,x,y+t*.139,z,t>0?.118:.116,.107,.115,Math.PI/2);
  put(bud,'#973f32',x,y-.226,z,.033,.037,.033);
  for(let j=-2;j<=2;j++)put(box,'#bb5136',x+j*.012,y-.322,z,.009,.134-.009*Math.abs(j),.012,0,0,j*.075);
  const a=i*2.4;
  const reach=.52+.29*Math.sin(i*5);
  put(bud,'#634439',reach*.47*Math.cos(a),.082,reach*.47*Math.sin(a),reach*.74,.099,.098,0,-a,-.33);
  for(let j=0;j<16;j++){
   const theta=a+j*.051,r=2.49+.14*Math.sin(17*theta);
   put(bud,j%3?'#839858':'#65774a',r*Math.cos(theta),.017,r*Math.sin(theta),.176,.048,.089,0,-theta,.08);
  }
  for(let j=0;j<6;j++){
   const r=.53+.25*Math.sin(7*j+a)+.063*j,theta=a+.45*Math.sin(2*j);
   put(bud,j%2?'#698653':'#82935c',r*Math.cos(theta),.035,r*Math.sin(theta),.136,.044,.067,0,-theta-j,.16);
  }
 }
 finish();
}
