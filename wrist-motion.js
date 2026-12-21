import {roundChin} from './chin.js';
// Keep elbow/wrist in the relaxed idle bend while locomotion swings the upper arm.
// The hand is blended across all three joints, so both lower joints must stay coherent.
// Bone lengths/positions and gesture clips stay intact.
export function stabilizeWristClips(clips){
 const idle=clips.find(c=>c.name==='IdleBreathing'),neutral=new Map(idle?.tracks.filter(t=>/Left(?:Hand|ForeArm)\.quaternion$/.test(t.name)).map(t=>[t.name,t.values.slice(0,4)])||[]);
 return clips.map(source=>{
  const clip=source.clone();if(!['Walking','Running'].includes(clip.name))return clip;
  for(const track of clip.tracks){const q=neutral.get(track.name);if(q)for(let i=0;i<track.values.length;i+=4)for(let k=0;k<4;k++)track.values[i+k]=q[k];}
  return clip;
 });
}

// Same bind-space palm region as the Violet Blossom texture bake.
// Distal vertices were following the sleeve tip instead of the wrist.
export function bindLeftFingers(model){
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const {position:p,skinIndex:j,skinWeight:w}=mesh.geometry.attributes;
  const hand=mesh.skeleton.bones.findIndex(b=>/LeftHand$/.test(b.name));
  if(hand<0)return;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(x<=.405||y<=.72||y>=.91||z<=-.04)continue;
   const blend=Math.min(1,(x-.405)/.025,(.91-y)/.04,(z+.04)/.025);
   let slot=0;
   for(let k=0;k<4;k++){
    if(j.array[4*i+k]===hand){slot=k;break;}
    if(w.array[4*i+k]<w.array[4*i+slot])slot=k;
   }
   const index=4*i+slot,old=w.array[index];
   for(let k=0;k<4;k++)w.array[4*i+k]*=1-blend;
   j.array[index]=hand;w.array[index]=old*(1-blend)+blend;
  }
  j.needsUpdate=w.needsUpdate=true;
 });
}

// Violet Blossom bind coordinates. Keep cheeks and chin rigid with the skull,
// fading into the neck and side locks outside the facial surface.
export function stabilizeFace(model){
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const {position:p,skinIndex:j,skinWeight:w}=mesh.geometry.attributes;
  const head=mesh.skeleton.bones.findIndex(b=>/Head$/.test(b.name));
  if(head<0)return;
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),z=p.getZ(i);
   // The chin apex sits below the head blend. Move matching seam copies together.
   const chin=Math.max(0,1-(p.getX(i)/.086)**2-((y-1.338)/.057)**2-((z-.148)/.043)**2);
   if(chin>0&&!mesh.geometry.userData.chinAdjusted)p.setXYZ(i,0,1.344,z+.022*chin);
   // Keep the entire head silhouette together, including fringe and ornaments.
   // Blend down the back locks over a longer distance than the chin.
   const front=Math.max(0,Math.min(1,(z+.12)/.22));
   const edge=Math.max(Math.min(1,chin*1.1),Math.min(1,(y-(1.305+.03*front))/(.075-.04*front)));
   if(edge<=0)continue;
   const blend=edge*edge*(3-2*edge);
   let slot=4*i;
   for(let k=4*i;k<4*i+4;k++){
    if(j.array[k]===head){slot=k;break;}
    if(w.array[k]<w.array[slot])slot=k;
   }
   for(let k=4*i;k<4*i+4;k++)w.array[k]*=1-blend;
   j.array[slot]=head;w.array[slot]+=blend;
  }
  roundChin(mesh.geometry);
  mesh.geometry.userData.chinAdjusted=true;
  p.needsUpdate=j.needsUpdate=w.needsUpdate=true;
 });
}
