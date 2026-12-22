import {meadowScale} from './garden-plan.js?rev=home';
import * as T from './three.module.js';

export const TILE_SIZE=12;
export function fieldHash(x,z,salt=0){let n=(Math.imul(x,374761393)^Math.imul(z,668265263)^salt)>>>0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}

function flowerGeometry(){
  const positions=[],colors=[],petals=[];
  const green=new T.Color('#496a47'),leaf=new T.Color('#70864c'),white=new T.Color('#fff8ff'),gold=new T.Color('#d9ad53');
  function tri(a,b,c,color,petal=0){for(const p of [a,b,c]){positions.push(...p);colors.push(color.r,color.g,color.b);petals.push(petal);}}
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3,b=(i+1)*Math.PI*2/3,p=[Math.cos(a)*.008,0,Math.sin(a)*.008],q=[Math.cos(b)*.008,0,Math.sin(b)*.008],r=[Math.cos(a)*.005,.5,Math.sin(a)*.005],s=[Math.cos(b)*.005,.5,Math.sin(b)*.005];tri(p,q,r,green);tri(r,q,s,green);}
  for(const [y,sign] of [[.16,1],[.29,-1]]){const a=[0,y,0],b=[sign*.09,y+.035,.028],c=[sign*.15,y+.11,0],d=[sign*.07,y+.07,-.028];tri(a,b,c,leaf);tri(a,c,d,leaf);}
  // Tapered grass fans share the flower instance and wind animation.
  for(let i=0;i<8;i++){
    const a=i*2.4,x=Math.cos(a),z=Math.sin(a),r=.06+.042*(i%4);
    const base=[x*r,-.018,z*r],mid=[x*(r+.039),.078+.018*(i%3),z*(r+.039)];
    const left=[mid[0]+z*.022,mid[1],mid[2]-x*.022],right=[mid[0]-z*.022,mid[1],mid[2]+x*.022];
    const tip=[x*(r+.105),.14+.028*(i%4),z*(r+.105)];
    tri(base,left,right,green);tri(right,left,tip,leaf);
  }
  for(let i=0;i<7;i++){
    const angle=i*Math.PI*2/7+.042*Math.sin(4*i),shape=[[.025,-.018],[.075,-.047],[.141,-.037],[.154,-.013],[.148,0],[.154,.013],[.141,.037],[.075,.047],[.025,.018]],center=[Math.cos(angle)*.083,.517,Math.sin(angle)*.083];
    const ring=shape.map(([r,w])=>[Math.cos(angle)*r-Math.sin(angle)*w,.50+(.054+.019*Math.sin(angle*3.))*(r/.16)**2+Math.abs(w)*.33,Math.sin(angle)*r+Math.cos(angle)*w]);
    for(let k=0;k<ring.length;k++)tri(center,ring[k],ring[(k+1)%ring.length],white,1);
  }
  for(let i=0;i<10;i++){const a=i*Math.PI/5,b=(i+1)*Math.PI/5;tri([0,.543,0],[Math.cos(a)*.027,.514,Math.sin(a)*.027],[Math.cos(b)*.027,.514,Math.sin(b)*.027],gold);}
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setAttribute('aPetal',new T.Float32BufferAttribute(petals,1));geometry.computeVertexNormals();
  // Warm petal throats, pearl edges and soft shading around each root.
  const {position,color,normal}=geometry.attributes;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
    if(petals[i]){
      const r=Math.hypot(x,z)/.16;
      color.setXYZ(i,.78+.32*r,.42+.62*r,.48+.59*r);
      normal.setXYZ(i,x*2.4,-1,z*2.4);
    }else if(y<.45){
      const light=.69+Math.min(1,y*5)*.71;
      color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light);
    }
  }
  geometry.normalizeNormals();return geometry;
}

export function createFlowerMeadow(scene,{mobile=false}={}){
  const lightDirection={value:new T.Vector3(-.65,1.3,-.72).normalize()},sunStrength={value:1};
  // Share slow bands of light between the flowers and the grass below.
  const cloudShader=`
    uniform float uSunStrength;
    vec3 fieldLight(vec2 xz,float seconds){
      vec2 p=xz*.41+vec2(seconds*.043,seconds*.017);
      float cloud=sin(p.x+.63*sin(p.y*1.72))+sin(p.y*1.19+.58*sin(p.x*1.37));
      return mix(vec3(1.),mix(vec3(.66,.75,.89),vec3(1.13,1.06,.98),smoothstep(-1.55,1.12,cloud)),uSunStrength);
    }`;
  const seasons={
    spring:{palette:['#eab7d1','#caa7df','#eccee2','#f6e4ec','#bfa5e2','#dabeea'],ground:'#70866a',top:'#a5b4d8',horizon:'#eed7dd',low:'#d1bdd9',growth:1},
    summer:{palette:['#fff4cb','#f2cf64','#fff9eb','#eedc8a','#f5e7b2','#ffffff'],ground:'#4d784d',top:'#79afd6',horizon:'#d2e8dc',low:'#b4cdb4',growth:1.15},
    autumn:{palette:['#d8944d','#edbf65','#b9714d','#e4ae76','#f0d2a0','#dba56c'],ground:'#8a7454',top:'#a7a4ba',horizon:'#eed3ad',low:'#c7b092',growth:.82},
    winter:{palette:['#869bce','#a094cd','#758cb9','#ad9bd5','#8cadd1','#b2a4d7'],ground:'#c4d2e2',top:'#8c9fbf',horizon:'#d8e0ec',low:'#c1cfdf',growth:.44}
  };
  let season='spring',isNight=false,timeOfDay='day';const growth={value:1},farA={value:new T.Color()},farB={value:new T.Color()};
  const radius=mobile?2:3,count=mobile?112:256,tileCount=(radius*2+1)**2,time={value:0},petXZ={value:new T.Vector2()},wind={value:1},palette=['#baa5e0','#a58ad1','#d3a5ce','#edc4d4','#f3e9df','#dbc7ef'].map(c=>new T.Color(c));
  const geometry=flowerGeometry(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.uSunStrength=sunStrength;shader.uniforms.uMeadowTime=time;shader.uniforms.uWind=wind;shader.uniforms.uPetXZ=petXZ;shader.uniforms.uGrowth=growth;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      ${cloudShader}
      uniform float uMeadowTime;uniform float uWind;uniform float uGrowth;uniform vec2 uPetXZ;attribute float aPicked;attribute vec3 aBloomColor;attribute float aPetal;varying vec3 vBloomColor;varying float vPetal;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vBloomColor=aBloomColor;vPetal=aPetal;
      vec2 rootXZ=modelMatrix[3].xz+instanceMatrix[3].xz;
      vColor.rgb*=fieldLight(rootXZ,uMeadowTime);
      float bend=pow(clamp(position.y/.54,0.,1.),2.);
      float breeze=sin(uMeadowTime*1.25+rootXZ.x*.58+rootXZ.y*.29)*.037+sin(uMeadowTime*.7+rootXZ.y*.87)*.018;
      float crest=smoothstep(.1,1.,sin(dot(rootXZ,vec2(.73,.38))-uMeadowTime*1.7+.6*sin(rootXZ.y*.7)));
      vec2 away=rootXZ-uPetXZ;
      float clearance=1.-smoothstep(.18,1.14,length(away));
      vec2 sway=vec2(1.,.42)*(breeze+.089*crest)*min(uWind,1.85);
      sway+=away/max(.12,length(away))*clearance*.31;
      // Each stem has a random yaw. Project the world wind into its own axes.
      transformed.xz+=bend*vec2(dot(sway,normalize(instanceMatrix[0].xz)),dot(sway,normalize(instanceMatrix[2].xz)));
      transformed.y*=uGrowth*(1.-.68*clearance-.06*crest)*smoothstep(26.,30.,uMeadowTime-aPicked);
      float placeClear=max(1.-smoothstep(2.8,3.2,distance(rootXZ,vec2(-8.,-8.))),1.-smoothstep(4.35,4.7,distance(rootXZ,vec2(9.,-7.))));
      placeClear=max(placeClear,1.-smoothstep(2.6,3.,distance(rootXZ,vec2(0.,11.))));transformed.y*=1.-placeClear*.995;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*uSunStrength*mix(.24,.065,vPetal);').replace('#include <common>','#include <common>\nuniform float uSunStrength;varying vec3 vBloomColor;varying float vPetal;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),vBloomColor,vPetal);');
  };
  material.customProgramCacheKey=()=> 'flower-meadow-wind-v3';
  const picked=new Map();
  const pool=[],tiles=new Map(),dummy=new T.Object3D(),columns=Math.ceil(Math.sqrt(count));let currentX=Infinity,currentZ=Infinity,generation=0;
  for(let n=0;n<tileCount;n++){
    const geo=geometry.clone(),bloom=new T.InstancedBufferAttribute(new Float32Array(count*3),3);geo.setAttribute('aBloomColor',bloom);geo.setAttribute('aPicked',new T.InstancedBufferAttribute(new Float32Array(count),1));
    const mesh=new T.InstancedMesh(geo,material,count);mesh.receiveShadow=true;mesh.castShadow=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.boundingSphere=new T.Sphere(new T.Vector3(6,.6,6),10);scene.add(mesh);pool.push({mesh,bloom,key:null});
  }
  function assign(tile,x,z){
    tile.key=x+','+z;tile.mesh.name='flower-tile:'+tile.key;tile.mesh.position.set(x*TILE_SIZE,0,z*TILE_SIZE);
    for(let i=0;i<count;i++){
      const ix=x*columns+i%columns,iz=z*columns+Math.floor(i/columns),r=fieldHash(ix,iz,7),wave=Math.sin(ix*.47+Math.cos(iz*.35)*2)+Math.sin(iz*.68+ix*.24),
        s=.89+fieldHash(ix,iz,13)*.65+.21*wave;
      dummy.position.set(((i%columns)+.10+fieldHash(ix,iz,29)*.8)/columns*TILE_SIZE,-.012,((Math.floor(i/columns))+.10+fieldHash(ix,iz,47)*.8)/columns*TILE_SIZE);
      dummy.rotation.set((r-.5)*.14,fieldHash(ix,iz,53)*Math.PI*2,(fieldHash(ix,iz,67)-.5)*.14);const growthFactor=meadowScale(x*TILE_SIZE+dummy.position.x,z*TILE_SIZE+dummy.position.z);
      dummy.scale.set(.58+.62*s,s,.58+.62*s).multiplyScalar(Math.max(.001,growthFactor));dummy.updateMatrix();tile.mesh.setMatrixAt(i,dummy.matrix);
      const color=palette[Math.floor(fieldHash(Math.floor((ix+wave+r*2)/4),Math.floor((iz+wave+r*2)/4),97)*palette.length)];tile.bloom.setXYZ(i,color.r,color.g,color.b);
    }
    const stamps=tile.mesh.geometry.attributes.aPicked;
    for(let i=0;i<count;i++)stamps.setX(i,picked.get(tile.key+':'+i)??-60);
    stamps.needsUpdate=true;
    tile.mesh.instanceMatrix.needsUpdate=true;tile.bloom.needsUpdate=true;generation++;
  }
  const groundMaterial=new T.MeshStandardMaterial({color:'#667e65',roughness:1});
  groundMaterial.onBeforeCompile=shader=>{
    shader.uniforms.uMeadowTime=time;shader.uniforms.uSunStrength=sunStrength;shader.uniforms.uPetXZ=petXZ;
    shader.uniforms.uFarA=farA;shader.uniforms.uFarB=farB;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMeadowPosition;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvMeadowPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      ${cloudShader}
      uniform float uMeadowTime;uniform vec2 uPetXZ;
      varying vec3 vMeadowPosition;uniform vec3 uFarA;uniform vec3 uFarB;
      float meadowHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float turf(vec2 p){
        vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(meadowHash(b),meadowHash(b+vec2(1.,0.)),f.x),
                   mix(meadowHash(b+vec2(0.,1.)),meadowHash(b+1.),f.x),f.y);
      }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 field=vMeadowPosition.xz*2.4,cell=floor(field),point=fract(field)-vec2(.15+.7*meadowHash(cell),.15+.7*meadowHash(cell+17.));
      float d=length(point),aa=max(fwidth(d),.002),bloom=1.-smoothstep(.17-aa,.17+aa,d);
      float distant=smoothstep(19.,34.,distance(cameraPosition.xz,vMeadowPosition.xz));
      vec3 petal=mix(uFarA,uFarB,meadowHash(cell+4.));
      vec2 lawn=vMeadowPosition.xz;
      float sunfleck=turf(lawn*.31)+.38*turf(lawn*1.55);
      float grain=(turf(lawn*8.)-.5)*(1.-distant);
      diffuseColor.rgb*=mix(vec3(.49,.66,.76),vec3(1.29,1.12,.89),smoothstep(.22,1.16,sunfleck))+.14*grain;
      bloom=mix(bloom,.09,smoothstep(.12,.55,fwidth(field.x)+fwidth(field.y)));
      diffuseColor.rgb=mix(diffuseColor.rgb,petal,bloom*distant*.9);
      diffuseColor.rgb*=fieldLight(lawn,uMeadowTime);
      vec2 feet=(lawn-uPetXZ)*vec2(1.,1.25);
      diffuseColor.rgb*=1.-.42*exp(-dot(feet,feet)*3.6);`);
  };
  const ground=new T.Mesh(new T.PlaneGeometry(320,320),groundMaterial);ground.rotation.x=-Math.PI/2;ground.position.y=-.025;ground.receiveShadow=true;scene.add(ground);
  const skyMaterial=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new T.Color('#969fc4')},horizon:{value:new T.Color('#eed5d1')},low:{value:new T.Color('#c8b4ce')}},vertexShader:'varying vec3 vSky;void main(){vSky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 uLightDir;uniform float uSunStrength;uniform vec3 top;uniform vec3 horizon;uniform vec3 low;varying vec3 vSky;void main(){vec3 d=normalize(vSky);vec3 color=mix(horizon,top,smoothstep(0.,.46,d.y));color=mix(low,color,smoothstep(-.25,.03,d.y));float sun=max(dot(d,uLightDir),0.);color+=vec3(.12,.075,.035)*pow(sun,20.)+vec3(.3,.2,.09)*pow(sun,900.);gl_FragColor=vec4(color,1.);#include <tonemapping_fragment>
      #include <colorspace_fragment>}`});
  // Shader includes need to start on their own preprocessor line.
  skyMaterial.fragmentShader=skyMaterial.fragmentShader.replace(';#include',';\n#include');
  // Fog is mixed in output color space by Three.js. Match it after the sky's
  // tone/color transforms, otherwise equal hex colors still form a hard seam.
  skyMaterial.uniforms.uHorizonOutput={value:new T.Color('#d4c2d4').convertLinearToSRGB()};
  skyMaterial.fragmentShader=skyMaterial.fragmentShader.replace('uniform vec3 top;','uniform vec3 uHorizonOutput;uniform vec3 top;').replace('#include <colorspace_fragment>}','#include <colorspace_fragment>\n gl_FragColor.rgb=mix(uHorizonOutput,gl_FragColor.rgb,smoothstep(.015,.26,d.y));\n}');
  skyMaterial.fragmentShader=skyMaterial.fragmentShader.replace('color+=vec3(.12,.075,.035)*pow(sun,20.)+vec3(.3,.2,.09)*pow(sun,900.);','color+=uSunStrength*vec3(.22,.135,.065)*pow(sun,16.);');
  skyMaterial.uniforms.uLightDir=lightDirection;skyMaterial.uniforms.uSunStrength=sunStrength;
  skyMaterial.uniforms.uNight={value:0};
  skyMaterial.fragmentShader=skyMaterial.fragmentShader.replace('uniform vec3 top;',`uniform float uNight;
    float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    uniform vec3 top;`).replace('gl_FragColor=vec4(color,1.);',`
    vec2 skyUV=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);
    vec2 cells=skyUV*vec2(720.,360.),cell=floor(cells),offset=fract(cells)-vec2(skyHash(cell+7.),skyHash(cell+19.));
    float star=(1.-smoothstep(.015,.09,length(offset)))*step(.994,skyHash(cell))*smoothstep(.02,.35,d.y);
    float moonDot=dot(d,normalize(vec3(-.28,.20,-.94)));
    float moon=smoothstep(.99905,.99924,moonDot),halo=pow(max(moonDot,0.),120.);
    vec3 nightColor=color+vec3(.64,.74,1.)*star*1.7+vec3(.055,.072,.13)*halo+vec3(.78,.83,1.)*moon;
    color=mix(color,nightColor,uNight);gl_FragColor=vec4(color,1.);`);
  skyMaterial.uniforms.uSkyTime=time;
  skyMaterial.uniforms.uCloudTint={value:new T.Color()};
  skyMaterial.fragmentShader=skyMaterial.fragmentShader.replace('uniform float uNight;',`
    uniform float uNight,uSkyTime;
    uniform vec3 uCloudTint;
    float puffHash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float puff(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(puffHash(i),puffHash(i+vec2(1,0)),f.x),
                 mix(puffHash(i+vec2(0,1)),puffHash(i+1.),f.x),f.y);
    }
  `).replace('color=mix(color,nightColor,uNight);',`
    color=mix(color,nightColor,uNight);
    if(d.y>.012){
      vec2 uv=d.xz/(d.y+.09)*1.35+vec2(uSkyTime*.009,0.);
      float veil=.53*puff(uv)+.27*puff(uv*2.13+3.)+.14*puff(uv*4.37)+.06*puff(uv*9.1);
      float cloud=smoothstep(.43,.69,veil)*smoothstep(.012,.12,d.y);
      float rim=smoothstep(.43,.56,veil)*(1.-smoothstep(.56,.68,veil));
      vec3 lit=uCloudTint*(.57+.42*veil+rim*.48);
      color=mix(color,lit,cloud*mix(.78,.42,uNight));
      // Continuous direction-space waves avoid seams when orbiting the camera.
      // A diffused sun edged by clouds and a fan of soft light shafts.
      vec2 delta=d.xz-uLightDir.xz;
      float lateral=dot(delta,vec2(-uLightDir.z,uLightDir.x));
      float rayAngle=atan(lateral,max(.035,uLightDir.y-d.y));
      float beams=.5+.28*sin(17.*rayAngle+uSkyTime*.061)+.22*sin(29.*rayAngle-.08*uSkyTime);
      float hazeLight=pow(sun,10.)*smoothstep(.01,.2,uLightDir.y-d.y);
      color+=uSunStrength*vec3(1.,.69,.38)*(
        (.44*pow(sun,76.)+2.6*smoothstep(.9987,.9993,sun))*(1.-.76*cloud)
        +.22*beams*hazeLight+.15*rim*pow(sun,8.));
      float phase=uSkyTime*.046;
      float wave=.145+.032*sin(5.*d.x+2.*d.z+phase)+.022*sin(9.*d.z-3.*d.x-phase*.7);
      float h=d.y-wave;
      float ribbon=exp(-abs(h)*17.)+.42*exp(-abs(h-.062)*33.);
      float folds=puff(d.xz*vec2(18.,13.)+vec2(phase,0.));
      float tint=.5+.5*sin(5.*d.x-4.*d.z+phase);
      vec3 aurora=mix(vec3(.126,.047,.24),vec3(.023,.165,.205),tint);
      color+=uNight*aurora*ribbon*(.34+.66*folds)*(1.-moon);
      vec2 dust=skyUV*vec2(1100.,550.);
      vec2 tile=floor(dust);
      float seed=skyHash(tile);
      float speck=1.-smoothstep(.012,.16,length(fract(dust)-vec2(skyHash(tile+4.),skyHash(tile+17.))));
      color+=uNight*vec3(.68,.72,1.)*speck*step(.97,seed)*(.52+.36*sin(uSkyTime*1.3+seed*1800.))*(.25+ribbon);
      color+=(1.-uNight)*mix(vec3(.13,.045,.11),vec3(.06,.08,.17),tint)*ribbon*(.25+rim);
      color+=uNight*vec3(.085,.06,.14)*pow(max(moonDot,0.),38.);
    }
  `).replace('smoothstep(.015,.26,d.y)','smoothstep(.01,.17,d.y)');
  // Distant panorama in display space, fading to the exact meadow fog.
  skyMaterial.fragmentShader=skyMaterial.fragmentShader.replace('smoothstep(.01,.17,d.y));',`smoothstep(.01,.17,d.y));
    if(d.y>0. && d.y<.18){
      vec2 bearing=normalize(d.xz);
      float ridge=.055+.069*abs(puff(bearing*5.2)*2.-1.)+.028*puff(bearing*17.)+.009*puff(bearing*64.)+.003*puff(bearing*180.);
      float slope=puff(bearing*27.+vec2(d.y*36.,d.y*15.));
      float crag=puff(bearing*112.+vec2(d.y*80.,-d.y*48.));
      float snow=smoothstep(.082,.09,d.y+.034*(slope-.5)+.017*(crag-.5));
      vec3 rock=mix(vec3(.38,.414,.555),vec3(.13,.16,.28),uNight);
      vec3 ice=mix(vec3(.98,.94,.985),vec3(.43,.5,.69),uNight);
      vec3 mountain=mix(rock,ice,snow)*(.69+.36*slope+.09*crag);
      float farMask=1.-smoothstep(ridge-.0015,ridge+.0015,d.y);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uHorizonOutput,mountain,.76),farMask*smoothstep(.005,.085,d.y));
      float foothill=.034+.045*puff(bearing*8.+5.)+.008*puff(bearing*51.);
      float haze=(1.-smoothstep(foothill-.003,foothill+.003,d.y))*smoothstep(.003,.05,d.y);
      vec3 slopeTint=mix(vec3(.34,.47,.51),vec3(.09,.12,.23),uNight);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uHorizonOutput,slopeTint,.48),haze);
      float hill=.014+.046*puff(bearing*6.+17.)+.009*puff(bearing*32.);
      float treeX=skyUV.x*870.+.32*sin(skyUV.x*6.2831853*157.);
      float treeH=.003+.012*skyHash(vec2(floor(treeX),3.));
      float tip=hill+treeH*(1.-abs(fract(treeX)-.5)*1.65);
      float grove=skyUV.x*624.+.43;
      tip=max(tip,hill+.009*puff(bearing*38.)+(.003+.009*skyHash(vec2(floor(grove),7.)))*(1.-abs(fract(grove)-.5)*1.8));
      vec3 pine=mix(vec3(.19,.31,.33),vec3(.035,.064,.125),uNight);
      float woods=(1.-smoothstep(tip-.001,tip+.001,d.y))*smoothstep(.0,.068,d.y);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uHorizonOutput,pine,.64),woods);
    }`);
  const sky=new T.Mesh(new T.SphereGeometry(180,32,16),skyMaterial);sky.renderOrder=-10;scene.add(sky);
  const motesCount=mobile?100:260,motesGeometry=new T.BufferGeometry(),motesPositions=new Float32Array(motesCount*3),motesBase=[];
  for(let i=0;i<motesCount;i++){const p=[(fieldHash(i,3)-.5)*70,fieldHash(i,7)*3.5,(fieldHash(i,11)-.5)*70];motesBase.push(p);motesPositions.set(p,i*3);}motesGeometry.setAttribute('position',new T.BufferAttribute(motesPositions,3));
  const motesMaterial=new T.PointsMaterial({color:'#fff1cb',size:.035,transparent:true,opacity:.5,depthWrite:false});const motes=new T.Points(motesGeometry,motesMaterial);scene.add(motes);
  motesMaterial.blending=T.AdditiveBlending;
  motesMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat glow=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));diffuseColor.a*=glow;');};
  function setNight(on){
    isNight=on;const cfg=seasons[season];
    skyMaterial.uniforms.uHorizonOutput.value.copy(scene.fog?.color||new T.Color('#d4c2d4')).convertLinearToSRGB();
    skyMaterial.uniforms.uNight.value=on?1:0;
    skyMaterial.uniforms.uCloudTint.value.set(on?'#756b99':timeOfDay==='sunset'?'#ffdfbb':timeOfDay==='dawn'?'#ffd7de':'#fffaf4');
    const periodSky=timeOfDay==='dawn'?{top:'#949fc9',horizon:'#f1c5c5',low:'#c8b5d5'}:timeOfDay==='sunset'?{top:'#777398',horizon:'#f0ad83',low:'#b58caa'}:cfg;
    for(const [key,night] of [['top','#050b21'],['horizon','#1d2445'],['low','#121a30']])skyMaterial.uniforms[key].value.set(on?night:periodSky[key]);
    groundMaterial.color.set(cfg.ground);if(on)groundMaterial.color.multiplyScalar(season==='winter'?.7:.65);
    material.emissive.set(on?'#15132a':'#000000');material.emissiveIntensity=on?.18:0;
    const snow=season==='winter';motesMaterial.color.set(snow?'#f2f7ff':on?'#dfefad':season==='autumn'?'#e6b969':'#fff1cb');motesMaterial.size=snow?.065:on?.085:.035;motesMaterial.opacity=snow?.8:on?.28:.5;
  }
  function setSeason(next){
    if(!Object.hasOwn(seasons,next))return false;season=next;const cfg=seasons[season];
    cfg.palette.forEach((c,i)=>palette[i].set(c));growth.value=cfg.growth;
    farA.value.set(cfg.palette[0]);farB.value.set(cfg.palette[2]);
    material.color.set(season==='winter'?'#dae4ee':season==='autumn'?'#e0c5a0':'#ffffff');
    for(const tile of tiles.values()){const [x,z]=tile.key.split(',').map(Number);assign(tile,x,z);}
    setNight(isNight);return true;
  }
  function setTimeOfDay(value){if(!['dawn','day','sunset','night'].includes(value))return false;timeOfDay=value;setNight(value==='night');return true;}
  // Look up nearby flower heads only when a butterfly needs a new perch.
  function bloomNear(x,z){
    let best=12,found=null;
    for(const {mesh,key,bloom} of tiles.values()){
      const ox=mesh.position.x,oz=mesh.position.z;
      if(x<ox-3.5||x>ox+TILE_SIZE+3.5||z<oz-3.5||z>oz+TILE_SIZE+3.5)continue;
      const m=mesh.instanceMatrix.array;
      for(let k=0;k<m.length;k+=16){
        const px=ox+m[k+12],pz=oz+m[k+14],d=(px-x)**2+(pz-z)**2;
        if(d>=best||m[k+5]<.88||Math.hypot(px+8,pz+8)<3.3||Math.hypot(px-9,pz+7)<4.8||Math.hypot(px,pz-11)<3.2)continue;
        const index=k/16,stamp=mesh.geometry.attributes.aPicked;
        if(time.value-stamp.getX(index)<30)continue;
        best=d;found={index,stamp,id:key+':'+index,d,color:'#'+new T.Color().fromBufferAttribute(bloom,index).getHexString(),x:px+m[k+4]*.53,y:m[k+5]*.53*growth.value,z:pz+m[k+6]*.53};
      }
    }
    return found;
  }
  function pick(player){
    const flower=bloomNear(player.x,player.z);
    if(!flower||flower.d>(mobile?2:1.6)**2)return null;
    picked.set(flower.id,time.value);
    flower.stamp.setX(flower.index,time.value);
    flower.stamp.needsUpdate=true;
    return flower;
  }
  function update(player,seconds,viewCenter=player){
    for(const [id,at] of picked)if(seconds-at>=30)picked.delete(id);
    time.value=seconds;petXZ.value.set(player.x,player.z);const x=Math.floor(viewCenter.x/TILE_SIZE),z=Math.floor(viewCenter.z/TILE_SIZE);
    if(x!==currentX||z!==currentZ){
      const desired=new Set();for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++)desired.add((x+dx)+','+(z+dz));
      const free=pool.filter(tile=>!desired.has(tile.key));for(const key of tiles.keys())if(!desired.has(key))tiles.delete(key);
      for(const key of desired)if(!tiles.has(key)){const [ix,iz]=key.split(',').map(Number),tile=free.pop();assign(tile,ix,iz);tiles.set(key,tile);}
      currentX=x;currentZ=z;ground.position.x=x*TILE_SIZE;ground.position.z=z*TILE_SIZE;motes.position.set(x*TILE_SIZE,0,z*TILE_SIZE);
    }
    sky.position.set(viewCenter.x,0,viewCenter.z);
    for(let i=0;i<motesCount;i++){const p=motesBase[i],snow=season==='winter';motesPositions[i*3]=p[0]*(snow?.45:1)+Math.sin(seconds*.18+i)*.55;motesPositions[i*3+1]=snow?4.8-((p[1]+seconds*.21)%4.6):.2+(p[1]+seconds*.035)%3.5;motesPositions[i*3+2]=p[2]*(snow?.45:1)+Math.cos(seconds*.12+i)*.4;}motesGeometry.attributes.position.needsUpdate=true;
  }
  update(new T.Vector3(),0);
  setSeason('spring');
  return {update,pick,bloomNear,setNight,setSeason,setTimeOfDay,setLightDirection(v){lightDirection.value.copy(v);},setSunStrength(v){sunStrength.value=v;},setWind(value){wind.value=T.MathUtils.clamp(value,.2,3);},stats:()=>({season,timeOfDay,night:isNight,tileCount:tiles.size,flowerCount:tileCount*count,tileX:currentX,tileZ:currentZ,generation,keys:[...tiles.keys()].sort()}),dispose(){for(const tile of pool){scene.remove(tile.mesh);tile.mesh.geometry.dispose();}geometry.dispose();material.dispose();for(const o of [ground,sky,motes]){scene.remove(o);o.geometry.dispose();o.material.dispose();}}};
}
