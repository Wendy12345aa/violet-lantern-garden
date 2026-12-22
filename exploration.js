// Screen right and screen down, projected onto the garden floor.
export function steering(x,z,yaw){
 const scale=1/Math.max(1,Math.hypot(x,z));
 return {x:(x*Math.cos(yaw)+z*Math.sin(yaw))*scale,z:(z*Math.cos(yaw)-x*Math.sin(yaw))*scale};
}
export function nearbyPlace(places,point){
 let best=null,d=1.15;
 for(const p of places){
  const r=Math.hypot(point.x-p.dock[0],point.z-p.dock[2]);
  if(r<d){best=p;d=r;}
 }
 return best;
}
export function touchControls(canvas,pad,orbit,zoom,tap,blocked){
 const stick={x:0,z:0},contacts=new Map();
 let owner=null;
 function clear(){
  contacts.clear();owner=null;stick.x=stick.z=0;pad.hidden=true;
 }
 function gap(){
  const [a,b]=contacts.values();
  return Math.hypot(a.x-b.x,a.y-b.y);
 }
 canvas.onpointerdown=e=>{
  if(blocked()||e.button!==0)return;
  const x=e.clientX,y=e.clientY;
  const rect=canvas.getBoundingClientRect();
  const joystick=e.pointerType==='touch'&&owner===null&&!contacts.size&&x<rect.left+rect.width*.48&&!document.body.classList.contains('photo-mode');
  if(joystick)owner=e.pointerId;
  // A second finger before steering starts is a pinch, not a turn.
  if(owner!==null&&contacts.size===1&&pad.hidden)owner=null;
  if(contacts.size)for(const p of contacts.values())p.drag=true;
  contacts.set(e.pointerId,{x,y,sx:x,sy:y,drag:!!contacts.size});
  canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
  const p=contacts.get(e.pointerId);if(!p)return;
  if(blocked())return clear();
  const x=e.clientX,y=e.clientY,dx=x-p.sx,dy=y-p.sy,r=Math.hypot(dx,dy);
  const pinch=contacts.size===2&&owner===null;
  const before=pinch?gap():0;
  p.drag ||= r>6;
  if(e.pointerId===owner&&p.drag){
   const strength=Math.min(1,Math.max(0,(r-7)/37));
   stick.x=dx/Math.max(1,r)*strength;stick.z=dy/Math.max(1,r)*strength;
   pad.hidden=false;pad.style.left=p.sx+'px';pad.style.top=p.sy+'px';
   pad.firstElementChild.style.transform='translate('+stick.x*36+'px,'+stick.z*36+'px)';
  }else if(p.drag&&!pinch)orbit(x-p.x,y-p.y);
  p.x=x;p.y=y;
  if(pinch)zoom((before-gap())*.018);
 };
 function release(e){
  const p=contacts.get(e.pointerId);if(!p)return;
  contacts.delete(e.pointerId);
  if(owner===e.pointerId){owner=null;stick.x=stick.z=0;pad.hidden=true;}
  if(e.type==='pointerup'&&!p.drag&&!blocked())tap(e);
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',clear);
 return {stick,clear};
}
