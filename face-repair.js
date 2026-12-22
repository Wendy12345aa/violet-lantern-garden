import * as T from './three.module.js';

// Build a small front projection of the clean eye. Rasterize in bind space
// so UV seams, head turns and expressions share the same repair.
export function cleanEyeLookup(g){
 const {position:p,uv}=g.attributes,N=384,scale=N/.18;
 const data=new Float32Array(N*N*4);
 const index=g.index.array;
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2];
  if(p.getZ(a)<.04||p.getY(a)<1.25||p.getY(a)>1.68||p.getX(a)<-.08)continue;
  const ax=p.getX(a)*scale,ay=(p.getY(a)-1.36)*scale;
  const bx=p.getX(b)*scale,by=(p.getY(b)-1.36)*scale;
  const cx=p.getX(c)*scale,cy=(p.getY(c)-1.36)*scale;
  const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
  if(Math.abs(det)<1e-6)continue;
  const top=Math.min(N,Math.ceil(Math.max(ay,by,cy))),right=Math.min(N,Math.ceil(Math.max(ax,bx,cx)));
  for(let y=Math.max(0,Math.floor(Math.min(ay,by,cy)));y<top;y++){
   for(let x=Math.max(0,Math.floor(Math.min(ax,bx,cx)));x<right;x++){
    const dx=x+.5-ax,dy=y+.5-ay;
    const v=(dx*(cy-ay)-dy*(cx-ax))/det,w=((bx-ax)*dy-(by-ay)*dx)/det,u=1-v-w;
    if(Math.min(u,v,w)<-1e-5)continue;
    const z=p.getZ(a)*u+p.getZ(b)*v+p.getZ(c)*w,k=(y*N+x)*4;
    if(z<=data[k+2])continue;
    data[k]=uv.getX(a)*u+uv.getX(b)*v+uv.getX(c)*w;
    data[k+1]=uv.getY(a)*u+uv.getY(b)*v+uv.getY(c)*w;
    data[k+2]=z;data[k+3]=1;
   }
  }
 }
 // Relax the embossed rim against the curvature of the opposite cheek.
 const normal=g.attributes.normal;
 const smooth=T.MathUtils.smoothstep;
 for(let i=0;i<p.count;i++){
  const x=-p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(x<=0||x>.16||y<1.37||y>1.53||z<.10)continue;
  const r=Math.hypot((x-.081)*.95,y-1.452);
  const blend=(1-smooth(r,.068,.086))*smooth(z,.10,.135)*(1-smooth(y,1.506,1.532));
  if(!blend)continue;
  const k=(Math.floor((y-1.36)*scale)*N+Math.floor(x*scale))*4;
  if(!data[k+3])continue;
  const surface=Math.min(data[k+2],.185-1.85*x*x);
  p.setZ(i,T.MathUtils.lerp(z,surface,blend));
  const n=new T.Vector3().fromBufferAttribute(normal,i).lerp(new T.Vector3(-x*3.7,(y-1.49)*4,1).normalize(),blend).normalize();
  normal.setXYZ(i,n.x,n.y,n.z);
 }
 p.needsUpdate=normal.needsUpdate=true;
 const tex=new T.DataTexture(data,N,N,T.RGBAFormat,T.FloatType);
 tex.needsUpdate=true;
 return tex;
}
