import {cleanEyeLookup} from './face-repair.js';
import * as T from './three.module.js';

// Positions are in Violet Blossom's original mesh bind space.
export function addVioletJewelry(model){
 let skin;
 model.traverse(o=>{if(o.isSkinnedMesh&&!skin)skin=o;});
 if(!skin)return;
 const index=skin.skeleton.bones.findIndex(b=>/Head$/.test(b.name));
 if(index<0)return;
 // Tint only the light skin texels, before scene lighting and tone mapping.
 const cleanEye=cleanEyeLookup(skin.geometry);
 const silk={value:new T.Vector4()};
 const expression={value:new T.Vector4()};
 const mat=skin.material,previous=mat.onBeforeCompile;
 mat.onBeforeCompile=shader=>{
  previous.call(mat,shader);
  shader.vertexShader='varying vec3 vPortrait;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPortrait=position;');
  shader.uniforms.silkTint=silk;
  shader.uniforms.cleanEye={value:cleanEye};
  shader.uniforms.violetExpression=expression;
  shader.fragmentShader='uniform vec4 silkTint; uniform sampler2D cleanEye; uniform vec4 violetExpression; varying vec3 vPortrait;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 face=vec3(abs(vPortrait.x),vPortrait.y,vPortrait.z);
   // Restrict dye to cool purple fabric below the neckline in bind space.
   vec3 dyeBase=diffuseColor.rgb;
   float violetMask=smoothstep(.004,.032,dyeBase.b-dyeBase.g)*smoothstep(.001,.023,dyeBase.r-dyeBase.g);
   violetMask*=(1.-smoothstep(1.25,1.34,face.y))*smoothstep(.013,.065,dyeBase.b);
   float silkLight=dot(dyeBase,vec3(.23,.65,.12));
   diffuseColor.rgb=mix(dyeBase,silkTint.rgb*silkLight,clamp(violetMask*silkTint.a,0.,1.));
   float repair=0.;
   if(vPortrait.x<0. && face.z>.092 && face.x<.17 && face.y>1.36 && face.y<1.54){
    vec2 delta=face.xy-vec2(.081,1.452);
    float cover=1.-smoothstep(.071,.081,length(delta*vec2(.95,1.)));
    vec4 patchUV=texture2D(cleanEye,(face.xy-vec2(0.,1.36))/.18);
    float fringe=1.486+.024*smoothstep(.055,.12,face.x)+.014*(1.-smoothstep(.025,.065,face.x));
    float hairline=smoothstep(fringe-.004,fringe+.003,face.y);
    vec3 strand=vec3(.032,.014,.019)*(.85+.15*sin(face.x*480.+face.y*180.));
    float rim=hairline*(1.-smoothstep(.082,.092,length(delta)))*(1.-smoothstep(1.521,1.539,face.y))*smoothstep(.018,.041,face.x);
    diffuseColor.rgb=mix(diffuseColor.rgb,strand,rim);
    repair=cover*patchUV.a*(1.-hairline);
    diffuseColor.rgb=mix(diffuseColor.rgb,textureLod(map,patchUV.xy,0.).rgb,repair);
   }
   float skinMask=smoothstep(.075,.14,face.z)*smoothstep(1.345,1.39,face.y)*(1.-smoothstep(1.54,1.62,face.y))*(1.-smoothstep(.135,.19,face.x));
   skinMask*=smoothstep(.16,.48,diffuseColor.r)*smoothstep(-.09,.03,diffuseColor.r-diffuseColor.b);
   skinMask*=smoothstep(.033,.052,length((face.xy-vec2(.077,1.449))*vec2(1.,1.22)));
   float blush=1.-smoothstep(.0,.053,length((face.xy-vec2(.097,1.404))*vec2(1.,1.7)));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.99,.77,.64)-blush*vec3(.0,.13,.055),skinMask);
   // Coordinates in the original face texture projection, in millimetres.
   if(face.z>.105 && face.y>1.335 && face.y<1.51 && face.x<.14){
    vec2 eye=(face.xy-vec2(.079,1.45))*1000.;
    float blink=violetExpression.x, smile=violetExpression.y;
    vec3 skinTone=vec3(.95,.57,.49);
    float lid=38.-blink*36.+smile*4.-.009*eye.x*eye.x;
    float oval=1.-smoothstep(.92,1.04,length(eye/vec2(43.,36.)));
    float cover=oval*max(smoothstep(-2.,2.,eye.y-lid),smoothstep(-2.,2.,lid-38.*(1.-blink)-eye.y))*smoothstep(.0,.2,blink);
    float lash=(1.-smoothstep(1.,3.4,abs(eye.y-lid)))*oval*smoothstep(.05,.35,blink);
    diffuseColor.rgb=mix(diffuseColor.rgb,skinTone,cover);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.066,.026,.03),lash);
    // Erase the low painted line before drawing the higher, curved mouth.
    vec2 oldLip=(face.xy-vec2(0.,1.37))*1000.;
    float erase=1.-smoothstep(.71,1.,length(oldLip/vec2(32.,13.)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.64,.535),erase);
    vec2 mouth=(face.xy-vec2(0.,1.386))*1000.;
    float u=mouth.x/(13.+3.*smile);
    float opening=violetExpression.z*max(0.,1.-u*u);
    float curve=(1.7+2.8*smile)*u*u-1.-opening;
    float ink=(1.-smoothstep(.68,1.08,u))*
       (1.-smoothstep(.5+opening*1.35,2.55+opening*1.55,abs(mouth.y-curve)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.088,.079),ink*.85);
   }
  `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(mix(normal,nonPerturbedNormal,repair));
   metalnessFactor*=1.-repair;
   roughnessFactor=mix(roughnessFactor,.83,repair);`);
 };
 const root=new T.Group();
 root.name='Violet filigree';
 root.applyMatrix4(skin.skeleton.boneInverses[index].clone().multiply(skin.bindMatrix));
 skin.skeleton.bones[index].add(root);
 // Recessed opaque backing follows the head bone through turns.
 const backing=new T.Mesh(new T.SphereGeometry(1,20,14),new T.MeshStandardMaterial({color:0xe6a58f}));
 backing.position.set(0,1.463,.065);backing.scale.set(.118,.082,.062);root.add(backing);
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
 const lensStart=root.children.length;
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
 const glasses=root.children.slice(lensStart),crownStart=root.children.length;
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
 const crown=root.children.slice(crownStart),tasselStart=root.children.length;
 for(let i=0;i<2;i++){
  const x=.218+i*.033,y=1.526-i*.064,z=.104-i*.032;
  wire([[.185,1.71,.107],[x,1.662,z],[x,y,z]],.0023);
  for(let k=0;k<4;k++)bead(root,k%2?amethyst:pale,x,1.65-k*.034,z,.0075);
  bead(root,gold,x,y,z,.012,.015,.012);
  bead(root,i?jade:amethyst,x,y-.028,z,.012,.023,.012);
 }
 const tassels=root.children.slice(tasselStart);
 const earrings=new T.Group();earrings.name='Violet earrings';root.add(earrings);earrings.visible=false;
 for(const side of [-1,1]){
  const x=side*.183;
  wire([[x,1.422,.123],[x*1.03,1.39,.139],[x*1.035,1.339,.142]],.002,gold,earrings);
  bead(earrings,pale,x*1.03,1.38,.14,.007);
  bead(earrings,jade,x*1.035,1.326,.142,.012,.022,.012);
 }
 const pin=new T.Group();pin.name='Crafted magnolia';root.add(pin);pin.visible=false;
 pin.position.set(-.208,1.685,.132);pin.rotation.set(-.22,-.42,.39);
 wire([[-.096,.052,0],[0,0,0],[.083,-.04,0]],.004,gold,pin);
 const porcelain=new T.MeshStandardMaterial({color:'#ffede0',roughness:.34});
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  bead(pin,porcelain,.029*Math.cos(a),.029*Math.sin(a),.01,.032,.014,.012).rotation.z=a;
 }
 bead(pin,gold,0,0,.021,.015);
 wire([[0,0,0],[-.02,-.044,.011],[-.036,-.083,.018]],.002,pale,pin);
 bead(pin,jade,-.036,-.093,.018,.012,.023,.012);
 let nextBlink=2.7,look=-100,voice=-100,duration=0;
 const ease=T.MathUtils.smoothstep;
 return {
  wearPin(show){pin.visible=show;},
  dress({dye,gem,flower,fringe,lensColor,drops}){
   silk.value.fromArray(dye);
   jade.color.set(gem);jade.emissive.copy(jade.color).multiplyScalar(.18);
   glass.color.set(lensColor||'#28c6ef');
   for(const m of glasses)m.visible=!!lensColor;
   for(const m of crown)m.visible=flower;
   for(const m of tassels)m.visible=fringe;
   earrings.visible=drops;
  },
  notice(time){look=time;},
  speak(time,line){voice=time;duration=T.MathUtils.clamp(line.length*.14,1.2,4.2);},
  update(time){
   if(time>nextBlink+.24)nextBlink=time+2.6+Math.random()*3.8;
   const b=time-nextBlink,a=time-look,v=time-voice;
   const smile=Math.max(ease(a,.48,.95)*(1-ease(a,2.3,3.2)),.64*ease(v,.35,.85)*(1-ease(v,duration,duration+.7)));
   const talk=ease(v,0,.14)*(1-ease(v,duration-.24,duration))*(.48+.32*Math.sin(22*v)+.19*Math.sin(13*v));
   expression.value.set(ease(b,0,.085)*(1-ease(b,.105,.24)),smile,talk,ease(v,0,.15)*(1-ease(v,duration-.2,duration)));
  }
 };
}
