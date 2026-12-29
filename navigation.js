import {banks} from './garden-plan.js?rev=home';
import {homeBounds} from './home-plan.js';
const barriers=[...banks,...homeBounds,{left:-17.02,right:-13.88,back:7.43,front:8.81}];
// Walkable shoreline includes a small character clearance beyond the stones.
export const LAKE_OBSTACLE={x:9,z:-7,radius:4.88};
export const BENCH_OBSTACLE={x:-8,z:-7.85,radius:1.2};
const clone=p=>({x:p.x,y:0,z:p.z}),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function outside(point,fallback={x:0,z:0},c=LAKE_OBSTACLE){const dx=point.x-c.x,dz=point.z-c.z,d=Math.hypot(dx,dz);if(d>=c.radius)return point;let x=dx,z=dz;if(d<1e-7){x=fallback.x-c.x;z=fallback.z-c.z;if(Math.hypot(x,z)<1e-7)z=1;}const n=Math.hypot(x,z);point.x=c.x+x/n*(c.radius+.005);point.z=c.z+z/n*(c.radius+.005);return point;}
function clear(a,b,c=LAKE_OBSTACLE){const dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz,t=n?Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.z-a.z)*dz)/n)):0;return Math.hypot(a.x+dx*t-c.x,a.z+dz*t-c.z)>=c.radius-1e-6;}
// Clip the walking segment against each bank, leaving the bridge open.
function missesBank(a,b,bank){
 let lo=0,hi=1;
 for(const [axis,min,max] of [['x',bank.left,bank.right],['z',bank.back,bank.front]]){
  const delta=b[axis]-a[axis];
  if(Math.abs(delta)<1e-10){if(a[axis]<min||a[axis]>max)return true;continue;}
  const t0=(min-a[axis])/delta,t1=(max-a[axis])/delta;
  lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
 }
 return lo>hi;
}
function plan(start,end,obstacles,shores=[]){
 const project=shores.length?keepOutsideGarden:keepOutsideLake;
 const segment=(a,b)=>obstacles.every(c=>clear(a,b,c))&&shores.every(r=>missesBank(a,b,r));const a=project(clone(start)),b=project(clone(end),start);if(segment(a,b))return [b];
 const count=48,nodes=[a,b];for(const c of obstacles){const r=c.radius/Math.cos(Math.PI/count)+.025;for(let i=0;i<count;i++){const angle=i*Math.PI*2/count;nodes.push({x:c.x+Math.cos(angle)*r,y:0,z:c.z+Math.sin(angle)*r});}}
 for(const r of shores){
  for(const x of [r.left-.11,r.right+.11])for(const z of [r.back-.11,r.front+.11])nodes.push({x,y:0,z});
  if(!banks.includes(r))continue;
  // Extra waypoints where the creek meets the lake's circular shore.
  for(const z of [r.back-.11,r.front+.11]){
   const x=LAKE_OBSTACLE.x-Math.sqrt(LAKE_OBSTACLE.radius**2-(z-LAKE_OBSTACLE.z)**2)-.12;
   if(x>r.left&&x<r.right)nodes.push({x,y:0,z});
  }
 }
 const best=Array(nodes.length).fill(Infinity),previous=Array(nodes.length).fill(-1),used=new Uint8Array(nodes.length);best[0]=0;
 for(let k=0;k<nodes.length;k++){let u=-1;for(let i=0;i<nodes.length;i++)if(!used[i]&&(u<0||best[i]<best[u]))u=i;if(u<0||!Number.isFinite(best[u])||u===1)break;used[u]=1;for(let v=0;v<nodes.length;v++){if(used[v]||v===u||!segment(nodes[u],nodes[v]))continue;const cost=best[u]+distance(nodes[u],nodes[v]);if(cost<best[v]){best[v]=cost;previous[v]=u;}}}
 if(!Number.isFinite(best[1]))return [a];const route=[];for(let at=1;at>0;at=previous[at]){if(at<0)return [a];route.unshift(nodes[at]);}return route;
}

export const keepOutsideLake=(p,f)=>outside(p,f);
export const lakeSegmentClear=(a,b)=>clear(a,b);
export const planLakeRoute=(a,b)=>plan(a,b,[LAKE_OBSTACLE]);
export function keepOutsideGarden(p,f){
 outside(p,f);outside(p,f,BENCH_OBSTACLE);
 for(const r of barriers){
  if(p.x<r.left||p.x>r.right||p.z<r.back||p.z>r.front)continue;
  const choices=[{x:r.left-.01,z:p.z},{x:r.right+.01,z:p.z},{x:p.x,z:r.back-.01},{x:p.x,z:r.front+.01}];
  const edge=choices.filter(v=>clear(v,v)).sort((a,b)=>distance(a,p)-distance(b,p))[0];
  p.x=edge.x;p.z=edge.z;
 }
 return p;
}
export const gardenSegmentClear=(a,b)=>[LAKE_OBSTACLE,BENCH_OBSTACLE].every(c=>clear(a,b,c))&&barriers.every(r=>missesBank(a,b,r));
export const planGardenRoute=(a,b)=>plan(a,b,[LAKE_OBSTACLE,BENCH_OBSTACLE],barriers);
