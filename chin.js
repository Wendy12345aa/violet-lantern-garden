import {BufferAttribute} from './three.module.js';

// Split only the triangle fan around the chin. Matching UV seam copies
// use the same profile, with interpolated skin weights along each spoke.
export function roundChin(g){
 if(!g.index||g.userData.roundChin)return;
 const attrs=g.attributes,{position:p,skinWeight:w,skinIndex:j}=attrs;
 const extra=Object.fromEntries(Object.keys(attrs).map(k=>[k,[]]));
 const indices=[],edges=new Map();
 function spoke(a,b,k){
  if(k===4)return b;
  const key=a+':'+b+':'+k;
  if(edges.has(key))return edges.get(key);
  const id=p.count+extra.position.length/3,t=k/4;
  edges.set(key,id);
  const weights=new Map();
  for(const [i,f] of [[a,1-t],[b,t]])for(let n=0;n<4;n++){
   const bone=j.getComponent(i,n);
   weights.set(bone,(weights.get(bone)||0)+w.getComponent(i,n)*f);
  }
  const top=[...weights].sort((x,y)=>y[1]-x[1]).slice(0,4);
  const total=top.reduce((v,x)=>v+x[1],0);
  for(let n=0;n<4;n++){
   extra.skinIndex.push(top[n]?.[0]??0);
   extra.skinWeight.push((top[n]?.[1]??0)/total);
  }
  for(const [name,attr] of Object.entries(attrs)){
   if(attr===j||attr===w)continue;
   for(let n=0;n<attr.itemSize;n++){
    let value=attr.getComponent(a,n)*(1-t)+attr.getComponent(b,n)*t;
    if(attr===p){
     const arc=4*t*(1-t);
     if(n===1)value-=arc*Math.min(.010,Math.abs(p.getX(b))*.105);
     if(n===2)value+=arc*.011;
    }
    extra[name].push(value);
   }
  }
  return id;
 }
 const src=g.index.array;
 for(let i=0;i<src.length;i+=3){
  const tri=[src[i],src[i+1],src[i+2]];
  const q=tri.findIndex(v=>Math.abs(p.getX(v))<.01&&Math.abs(p.getY(v)-1.344)<.001&&Math.abs(p.getZ(v)-.17)<.002);
  if(q<0){indices.push(...tri);continue;}
  const a=tri[q],b=tri[(q+1)%3],c=tri[(q+2)%3];
  let left=a,right=a;
  for(let k=1;k<=4;k++){
   const l=spoke(a,b,k),r=spoke(a,c,k);
   indices.push(left,l,r);
   if(k>1)indices.push(left,r,right);
   left=l;right=r;
  }
 }
 if(!edges.size)return;
 for(const [name,attr] of Object.entries(attrs)){
  const array=new attr.array.constructor(attr.array.length+extra[name].length);
  array.set(attr.array);array.set(extra[name],attr.array.length);
  g.setAttribute(name,new BufferAttribute(array,attr.itemSize,attr.normalized));
 }
 g.setIndex(indices);g.userData.roundChin=true;
}
