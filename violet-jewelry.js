import * as T from './three.module.js';

// Positions are in Violet Blossom's original mesh bind space.
export function addVioletJewelry(model){
 let skin;
 model.traverse(o=>{if(o.isSkinnedMesh&&!skin)skin=o;});
 if(!skin)return;
 const index=skin.skeleton.bones.findIndex(b=>/Head$/.test(b.name));
 if(index<0)return;
 // Tint only the light skin texels, before scene lighting and tone mapping.
 const mat=skin.material,previous=mat.onBeforeCompile;
 mat.onBeforeCompile=shader=>{
  previous.call(mat,shader);
  shader.vertexShader='varying vec3 vPortrait;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPortrait=position;');
  shader.fragmentShader='varying vec3 vPortrait;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 face=vec3(abs(vPortrait.x),vPortrait.y,vPortrait.z);
   float skinMask=smoothstep(.075,.14,face.z)*smoothstep(1.345,1.39,face.y)*(1.-smoothstep(1.54,1.62,face.y))*(1.-smoothstep(.135,.19,face.x));
   skinMask*=smoothstep(.16,.48,diffuseColor.r)*smoothstep(-.09,.03,diffuseColor.r-diffuseColor.b);
   skinMask*=smoothstep(.033,.052,length((face.xy-vec2(.077,1.449))*vec2(1.,1.22)));
   float blush=1.-smoothstep(.0,.053,length((face.xy-vec2(.097,1.404))*vec2(1.,1.7)));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.99,.77,.64)-blush*vec3(.0,.13,.055),skinMask);
  `);
 };
 const root=new T.Group();
 root.name='Violet filigree';
 root.applyMatrix4(skin.skeleton.boneInverses[index].clone().multiply(skin.bindMatrix));
 skin.skeleton.bones[index].add(root);
 const gold=new T.MeshStandardMaterial({color:0xf0b65c,metalness:.48,roughness:.31,emissive:0x573110});
 const pale=new T.MeshStandardMaterial({color:0xffda88,metalness:.27,roughness:.38,emissive:0x613708});
 const jade=new T.MeshStandardMaterial({color:0x4ebed4,roughness:.19,emissive:0x074258});
 const amethyst=new T.MeshStandardMaterial({color:0xab77de,roughness:.24,emissive:0x371452});
 const sphere=new T.SphereGeometry(1,10,7);
 function place(parent,geo,mat,x,y,z){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
 }
 function bead(parent,mat,x,y,z,a,b=a,c=a){
  const m=place(parent,sphere,mat,x,y,z);m.scale.set(a,b,c);return m;
 }
 function wire(points,r,mat=gold,parent=root){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  return place(parent,new T.TubeGeometry(path,12,r,5,false),mat,0,0,0);
 }
 const lens=new T.Group();root.add(lens);lens.position.set(-.081,1.461,.222);lens.rotation.y=-.22;
 place(lens,new T.TorusGeometry(.059,.004,8,44),gold,0,0,0);
 place(lens,new T.TorusGeometry(.053,.0014,6,40),pale,0,0,.001);
 const glass=new T.MeshBasicMaterial({color:0x28c6ef,transparent:true,opacity:.39,depthWrite:false,side:T.DoubleSide});
 place(lens,new T.CircleGeometry(.054,44),glass,0,0,.001);
 const glint=new T.MeshBasicMaterial({color:0xdcfcff});
 wire([[-.042,.018,.003],[-.031,.033,.003],[-.013,.042,.003]],.0026,glint,lens);
 bead(lens,glint,.031,-.022,.004,.004);
 wire([[-.14,1.46,.209],[-.177,1.47,.17],[-.2,1.49,.093]],.0035);
 wire([[-.135,1.44,.21],[-.151,1.385,.2],[-.15,1.348,.19]],.0018);
 bead(root,amethyst,-.15,1.34,.19,.009,.018,.009);
 function flower(x,y,z,r,angle){
  const cluster=new T.Group();root.add(cluster);cluster.position.set(x,y,z);cluster.rotation.set(-.38,angle,.32);
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5;
   bead(cluster,i%2?gold:pale,r*.59*Math.cos(a),r*.59*Math.sin(a),0,r*.57,r*.32,r*.19).rotation.z=a;
  }
  bead(cluster,jade,0,0,r*.23,r*.29);
 }
 wire([[-.176,1.713,.059],[-.093,1.765,.139],[.01,1.783,.108],[.136,1.748,.12],[.211,1.68,.087]],.004);
 flower(.151,1.742,.121,.043,.58);flower(.196,1.704,.113,.031,.72);
 flower(.103,1.764,.132,.023,.35);flower(-.154,1.735,.082,.027,-.62);
 for(let i=0;i<2;i++){
  const x=.218+i*.033,y=1.526-i*.064,z=.104-i*.032;
  wire([[.185,1.71,.107],[x,1.662,z],[x,y,z]],.0023);
  for(let k=0;k<4;k++)bead(root,k%2?amethyst:pale,x,1.65-k*.034,z,.0075);
  bead(root,gold,x,y,z,.012,.015,.012);
  bead(root,i?jade:amethyst,x,y-.028,z,.012,.023,.012);
 }
}
