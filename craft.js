import * as T from './three.module.js';

// Unit shapes shared by the indoor and outdoor instance batches.
export function bevel(size=.055){
 const g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position,n=g.attributes.normal;
 const v=new T.Vector3(),base=new T.Vector3(),r=.5-size;
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);
  for(const k of ['x','y','z'])if(Math.abs(v[k])<.49)v[k]=Math.sign(v[k])*r;
  base.copy(v).clampScalar(-r,r);v.sub(base).normalize();
  n.setXYZ(i,v.x,v.y,v.z);base.addScaledVector(v,size);
  p.setXYZ(i,base.x,base.y,base.z);
 }
 return g;
}
export const turned=(profile,segments=24)=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);
export const vase=()=>turned([[0,0],[.57,0],[.58,.08],[.73,.13],[1,.39],[.96,.57],[.76,.68],[.41,.78],[.38,.93],[.5,.96],[.5,1],[.35,1],[.29,.94],[.29,.77],[0,.63]]);
export const teaBowl=()=>turned([[0,0],[.52,0],[.54,.11],[.48,.16],[.72,.28],[.91,.55],[1,.96],[.98,1],[.91,1],[.84,.61],[.65,.38],[0,.32]],20);
export const spindle=()=>turned([[0,0],[1,0],[1,.085],[.88,.13],[.82,.18],[.58,.24],[.65,.31],[.58,.39],[.46,.49],[.56,.62],[.81,.73],[.89,.79],[.75,.84],[1,.93],[1,1],[0,1]],16);

// Fine, repeating grain on timber. Color tint comes from each mesh or instance.
export function grain(){
 const n=128,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x*2*Math.PI/n,v=y*2*Math.PI/n;
  const line=v*13+1.7*Math.sin(u+.6*Math.sin(v*3))+Math.sin(2*u+v*5);
  const l=248+5*Math.sin(line)-20*Math.pow(.5+.5*Math.cos(line),6)-6*Math.sin(2*line+4*v);
  data.set([l,l,l,255],4*(y*n+x));
 }
 const tex=new T.DataTexture(data,n,n);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}

// Colored details sharing a small number of draw calls.
export function details(group){
 const batches=new Map(),dummy=new T.Object3D();
 const box=bevel(),bud=new T.SphereGeometry(1,9,6),hoop=new T.TorusGeometry(1,.05,5,24);
 function put(shape,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix();
  if(!batches.has(shape))batches.set(shape,[]);
  batches.get(shape).push([dummy.matrix.clone(),new T.Color(c)]);
 }
 function finish(){
  const m=new T.MeshStandardMaterial({roughness:.78});
  for(const [shape,items] of batches){
   const batch=new T.InstancedMesh(shape,m,items.length);
   items.forEach(([matrix,col],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,col);});
   batch.receiveShadow=true;group.add(batch);
  }
 }
 return {put,box,bud,hoop,finish};
}
