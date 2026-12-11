// Walkable shoreline includes a small character clearance beyond the stones.
export const LAKE_OBSTACLE={x:9,z:-7,radius:4.88};
export const BENCH_OBSTACLE={x:-8,z:-7.85,radius:1.2};
const clone=p=>({x:p.x,y:0,z:p.z}),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function outside(point,fallback={x:0,z:0},c=LAKE_OBSTACLE){const dx=point.x-c.x,dz=point.z-c.z,d=Math.hypot(dx,dz);if(d>=c.radius)return point;let x=dx,z=dz;if(d<1e-7){x=fallback.x-c.x;z=fallback.z-c.z;if(Math.hypot(x,z)<1e-7)z=1;}const n=Math.hypot(x,z);point.x=c.x+x/n*(c.radius+.005);point.z=c.z+z/n*(c.radius+.005);return point;}
function clear(a,b,c=LAKE_OBSTACLE){const dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz,t=n?Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.z-a.z)*dz)/n)):0;return Math.hypot(a.x+dx*t-c.x,a.z+dz*t-c.z)>=c.radius-1e-6;}
function plan(start,end,obstacles){const project=(p,fallback)=>{for(const c of obstacles)outside(p,fallback,c);return p;},segment=(a,b)=>obstacles.every(c=>clear(a,b,c));const a=project(clone(start)),b=project(clone(end),start);if(segment(a,b))return [b];
 const count=48,nodes=[a,b];for(const c of obstacles){const r=c.radius/Math.cos(Math.PI/count)+.025;for(let i=0;i<count;i++){const angle=i*Math.PI*2/count;nodes.push({x:c.x+Math.cos(angle)*r,y:0,z:c.z+Math.sin(angle)*r});}}
 const best=Array(nodes.length).fill(Infinity),previous=Array(nodes.length).fill(-1),used=new Uint8Array(nodes.length);best[0]=0;
 for(let k=0;k<nodes.length;k++){let u=-1;for(let i=0;i<nodes.length;i++)if(!used[i]&&(u<0||best[i]<best[u]))u=i;if(u<0||!Number.isFinite(best[u])||u===1)break;used[u]=1;for(let v=0;v<nodes.length;v++){if(used[v]||v===u||!segment(nodes[u],nodes[v]))continue;const cost=best[u]+distance(nodes[u],nodes[v]);if(cost<best[v]){best[v]=cost;previous[v]=u;}}}
 if(!Number.isFinite(best[1]))return [a];const route=[];for(let at=1;at>0;at=previous[at]){if(at<0)return [a];route.unshift(nodes[at]);}return route;
}

export const keepOutsideLake=(p,f)=>outside(p,f);
export const lakeSegmentClear=(a,b)=>clear(a,b);
export const planLakeRoute=(a,b)=>plan(a,b,[LAKE_OBSTACLE]);
export function keepOutsideGarden(p,f){outside(p,f);return outside(p,f,BENCH_OBSTACLE);}
export const gardenSegmentClear=(a,b)=>[LAKE_OBSTACLE,BENCH_OBSTACLE].every(c=>clear(a,b,c));
export const planGardenRoute=(a,b)=>plan(a,b,[LAKE_OBSTACLE,BENCH_OBSTACLE]);
