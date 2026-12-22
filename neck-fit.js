import * as T from './three.module.js';

// The original neck joint points backwards. Convert a small downward fit
// in bind space into the parent's axes before adjusting animation tracks.
export function fitNeck(model,clips){
 let mesh;
 model.traverse(o=>{if(o.isSkinnedMesh&&!mesh)mesh=o;});
 if(!mesh)return;
 const {bones,boneInverses}=mesh.skeleton;
 const neck=bones.findIndex(b=>/Neck$/.test(b.name));
 const head=bones.findIndex(b=>/Head$/.test(b.name));
 if(neck<0||head<0||bones[head].parent!==bones[neck])return;
 const local=boneInverses[neck].clone().multiply(mesh.bindMatrix);
 const offset=new T.Vector3(0,-.018,-.009).applyMatrix3(new T.Matrix3().setFromMatrix4(local));
 for(const clip of clips)for(const track of clip.tracks){
  if(!/Head\.position$/.test(track.name))continue;
  for(let i=0;i<track.values.length;i+=3){
   track.values[i]+=offset.x;track.values[i+1]+=offset.y;track.values[i+2]+=offset.z;
  }
 }
 // Rounded insert overlaps both the high collar and the underside of the jaw.
 const geo=new T.SphereGeometry(1,24,16);
 geo.scale(.041,.058,.045);
 geo.translate(0,1.353,.042);
 geo.applyMatrix4(local);
 const throat=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xc18a7e,roughness:.94}));
 throat.name='VioletThroat';
 bones[neck].add(throat);
}
