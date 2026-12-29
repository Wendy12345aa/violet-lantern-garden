import * as T from './three.module.js';
export function attachLakeReflection(water,uniforms,{mobile=false}={}){
 const target=new T.WebGLRenderTarget(mobile?320:768,mobile?320:768,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});target.texture.generateMipmaps=false;
 const mirrorCamera=new T.PerspectiveCamera(),textureMatrix=new T.Matrix4(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),normal=new T.Vector3(0,1,0),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),viewport=new T.Vector4();
 uniforms.uReflection={value:target.texture};uniforms.uReflectionMatrix={value:textureMatrix};uniforms.uHasReflection={value:0};let rendering=false,frame=0,stream=null,cycle=0,seen=-1;
 const center=new T.Vector3(),eye=new T.Vector3(),last=new T.Vector3(999,999,999);
 const rotation=new T.Quaternion();let zoom=0;

 water.onBeforeRender=(renderer,scene,camera)=>{
  if(rendering||!camera.isPerspectiveCamera||renderer.getRenderTarget()===target)return;
  if(seen===cycle)return;
  seen=cycle;
  water.getWorldPosition(center);camera.getWorldPosition(eye);
  const near=Math.min(eye.distanceTo(center),Math.hypot(eye.x-T.MathUtils.clamp(eye.x,-12,7),eye.z+4,eye.y));
  if(eye.y<center.y+.02||near>39){uniforms.uHasReflection.value=0;return;}
  const moved=last.distanceToSquared(eye)>.035||rotation.angleTo(camera.quaternion)>.033||zoom!==camera.zoom;
  const interval=near>16?8:mobile?4:near<8?2:3;
  frame++;
  if(uniforms.uHasReflection.value&&frame%interval&&(!moved||mobile&&frame%2))return;
  last.copy(eye);rotation.copy(camera.quaternion);zoom=camera.zoom;
  const direction=camera.getWorldDirection(new T.Vector3()),look=eye.clone().add(direction);eye.y=2*center.y-eye.y;look.y=2*center.y-look.y;
  mirrorCamera.copy(camera,false);mirrorCamera.position.copy(eye);mirrorCamera.up.copy(camera.up).reflect(normal);mirrorCamera.lookAt(look);mirrorCamera.updateMatrixWorld();mirrorCamera.matrixWorldInverse.copy(mirrorCamera.matrixWorld).invert();mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
  textureMatrix.copy(bias).multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);
  plane.setFromNormalAndCoplanarPoint(normal,center).applyMatrix4(mirrorCamera.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const e=mirrorCamera.projectionMatrix.elements;q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1-.003;e[14]=clip.w;mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();
  const priorTarget=renderer.getRenderTarget(),shadowAuto=renderer.shadowMap.autoUpdate,xr=renderer.xr.enabled,hidden=[],skyColors=[],flowerCounts=[];renderer.getViewport(viewport);rendering=true;water.visible=false;const visible=stream?.visible;if(stream)stream.visible=false;
  scene.traverse(o=>{if(o.isSprite&&o.visible){hidden.push(o);o.visible=false;}if(o.isInstancedMesh&&o.name.startsWith('flower-tile:')){flowerCounts.push([o,o.count]);o.count=Math.ceil(o.count/4);}const u=o.material?.uniforms?.uHorizonOutput;if(u){skyColors.push([u,u.value.clone()]);if(scene.fog)u.value.copy(scene.fog.color);}});
  try{renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);renderer.state.buffers.depth.setMask(true);renderer.clear();renderer.render(scene,mirrorCamera);uniforms.uHasReflection.value=1;}finally{renderer.setRenderTarget(priorTarget);renderer.setViewport(viewport);renderer.xr.enabled=xr;renderer.shadowMap.autoUpdate=shadowAuto;water.visible=true;if(stream)stream.visible=visible;for(const [o,count] of flowerCounts)o.count=count;for(const o of hidden)o.visible=true;for(const [u,c] of skyColors)u.value.copy(c);rendering=false;}
 };
 return {uniforms,advance(){cycle++;},connect(mesh){stream=mesh;stream.onBeforeRender=water.onBeforeRender;},dispose(){if(stream)stream.onBeforeRender=()=>{};target.dispose();water.onBeforeRender=()=>{};}};
}
