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
