import * as T from './three.module.js';
import {createHead} from './head.js';

// All surfaces are real geometry; painted details are generated locally at load time.
export function createCharacter() {
  const root=new T.Group(), body=new T.Group();root.add(body);
  const material=(color,roughness=.75,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const ink=material('#171620',.43), hairLight=material('#292632',.5), hairGlint=material('#514454',.6);
  const gold=material('#c7a252',.38,.65), paleGold=material('#ecd196',.45,.3), skin=material('#ffdfcf',.9);
  const plum=material('#43304f'), lilac=material('#aa8bba'), lining=material('#e2c9d9');
  function add(g,m,p=body,pos=[0,0,0]){const o=new T.Mesh(g,m);o.position.set(...pos);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
  function ell(m,pos,size,p=body){const o=add(new T.SphereGeometry(1,32,24),m,p,pos);o.scale.set(...size);return o;}
  function curve(points){return new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));}
  function line(points,r=.008,m=gold,p=body){return add(new T.TubeGeometry(curve(points),32,r,6,false),m,p);}
  function ribbon(points,width,m,p=body,twist=0){
    const c=curve(points), verts=[],uv=[],idx=[];
    for(let i=0;i<=32;i++){const t=i/32,q=c.getPoint(t),tangent=c.getTangent(t);
      const side=new T.Vector3(1,0,twist).addScaledVector(tangent,-tangent.x).normalize();
      const w=width*(.52+.65*Math.sin(Math.PI*t))*(1-Math.pow(t,7))+.001;
      for(let j=0;j<=4;j++){const s=j/2-1,v=q.clone().addScaledVector(side,s*w);v.z+=Math.sin(j/4*Math.PI)*w*.32;verts.push(v.x,v.y,v.z);uv.push(j/4,1-t);}
      if(i<32)for(let j=0;j<4;j++){const a=i*5+j;idx.push(a,a+1,a+5,a+1,a+6,a+5);}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const mm=m.clone();mm.side=T.DoubleSide;return add(g,mm,p);
  }
  function texture(draw,size=1024){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;}
  const brocade=texture((c,n)=>{
    c.fillStyle='#574064';c.fillRect(0,0,n,n);
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){const x=(i+.5+(j%2)*.5)*128,y=(j+.5)*128;c.strokeStyle='#aa815988';c.lineWidth=1.6;
      c.beginPath();c.moveTo(x,y-44);c.bezierCurveTo(x+48,y-24,x+43,y+28,x,y+47);c.bezierCurveTo(x-43,y+28,x-48,y-24,x,y-44);c.stroke();
      for(let k=0;k<5;k++){c.save();c.translate(x,y);c.rotate(k*Math.PI*2/5);c.beginPath();c.ellipse(0,-12,5,13,0,0,Math.PI*2);c.stroke();c.restore();}c.fillStyle='#c4a15c';c.beginPath();c.arc(x,y,3,0,7);c.fill();}
    for(let y of [30,64,n-64,n-30]){c.strokeStyle='#dcbb78';c.lineWidth=5;c.beginPath();c.moveTo(0,y);c.lineTo(n,y);c.stroke();}
  });
  const robeMat=new T.MeshStandardMaterial({map:brocade,color:'#d7b9e5',roughness:.86,side:T.DoubleSide});
  function garment(radius,height,y,m,phase=0,open=0){
    const v=[],uv=[],idx=[],rows=28,cols=96;
    for(let j=0;j<=rows;j++){const t=j/rows;
      for(let i=0;i<=cols;i++){const a=open+(Math.PI*2-open*2)*i/cols,r=(.225+(radius-.225)*Math.pow(t,.82))*(1+.035*Math.cos(a*12+phase)*t);
        v.push(Math.sin(a)*r,y-height*t+.028*Math.cos(a*6+phase)*t*t,Math.cos(a)*r*.8);uv.push(i/cols,1-t);
        if(j<rows&&i<cols){const k=j*(cols+1)+i;idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);}}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return add(g,m);
  }
  // Shoes, pale underskirt, pleated skirt and the split outer embroidered robe.
  ell(ink,[-.19,.09,.12],[.12,.08,.21]);ell(ink,[.19,.09,.12],[.12,.08,.21]);
  garment(.60,1.06,1.17,lining,0);garment(.64,.98,1.16,lilac,.8);
  garment(.69,1.02,1.2,robeMat,0,.34);
  for(let k=0;k<12;k++){const a=k*Math.PI/6;line([[Math.sin(a)*.23,1.14,Math.cos(a)*.185],[Math.sin(a)*.40,.73,Math.cos(a)*.32],[Math.sin(a)*.61,.22,Math.cos(a)*.49]],.005,paleGold);}
  for(const s of [-1,1]){
    ribbon([[s*.07,1.25,.24],[s*.17,.97,.32],[s*.23,.57,.43],[s*.30,.17,.54]],.12,robeMat);
    line([[s*.11,1.25,.27],[s*.22,.94,.33],[s*.30,.57,.45],[s*.39,.18,.54]],.012,gold);
    line([[s*.18,.20,.55],[s*.31,.16,.55],[s*.45,.19,.46],[s*.60,.20,.31]],.009,paleGold);
  }
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const y=.35+j*.23,a=s*(.72+j*.12);
    const onCloth=(aa,yy)=>{const t=(1.2-yy)/1.02,r=(.225+(.69-.225)*Math.pow(t,.82))*(1+.035*Math.cos(aa*12)*t)+.013;return [Math.sin(aa)*r,yy,Math.cos(aa)*r*.8+.006];};
    const pts=[];for(let k=0;k<=28;k++){const b=k/28*Math.PI*2;pts.push(onCloth(a+Math.sin(b)*.085,y+Math.cos(b)*.06));}line(pts,.004,paleGold);
    line([onCloth(a,y-.04),onCloth(a-.035,y),onCloth(a,y+.04),onCloth(a+.035,y),onCloth(a,y-.04)],.0035,gold);
  }
  // Crossed collars, sash, clasp and hanging gold cords.
  ribbon([[-.22,1.35,.08],[-.12,1.23,.24],[.08,1.05,.27],[.14,1,.28]],.057,lining);
  ribbon([[.21,1.35,.1],[.1,1.22,.26],[-.1,1.07,.29],[-.16,1,.28]],.065,plum);
  line([[.2,1.34,.14],[.09,1.21,.28],[-.12,1.06,.31]],.012,gold);
  const belt=add(new T.CylinderGeometry(.255,.275,.12,48),plum,body,[0,1.03,0]);
  for(const y of [.98,1.08]){const o=add(new T.TorusGeometry(.265,.009,8,48),gold,body,[0,y,0]);o.rotation.x=Math.PI/2;o.scale.y=.83;}
  ell(gold,[0,1.035,.28],[.08,.065,.024]);ell(material('#54a4b4',.3),[0,1.035,.305],[.036,.04,.012]);
  for(const s of [-1,1]){line([[s*.03,1.01,.3],[s*.13,.8,.39],[s*.08,.55,.5]],.009,gold);ell(gold,[s*.08,.52,.5],[.025,.065,.025]);}
  const head=createHead();body.add(head.group);
  const neckMaterial=material('#f1cfba',.88);neckMaterial.emissive=new T.Color('#bb9382');neckMaterial.emissiveIntensity=.3;
  add(new T.CylinderGeometry(.075,.088,.135,24),neckMaterial,body,[0,1.365,.035]);
  // Wide drooping sleeves with brocade faces and inner silk cuffs.
  const arms=[];
  for(const s of [-1,1]){const arm=new T.Group();arm.position.set(s*.24,1.25,0);body.add(arm);arms.push(arm);
    const sleeve=add(new T.CylinderGeometry(.095,.25,.61,40,10,true),robeMat,arm,[s*.20,-.19,.02]);sleeve.rotation.z=s*.70;sleeve.scale.z=.72;
    const cuff=add(new T.TorusGeometry(.247,.013,8,48),gold,arm,[s*.397,-.423,.02]);cuff.rotation.order='ZXY';cuff.rotation.z=s*.70;cuff.rotation.x=Math.PI/2;cuff.scale.y=.72;
    ribbon([[s*.13,-.12,.15],[s*.30,-.35,.22],[s*.34,-.65,.21],[s*.22,-.76,.14]],.14,lilac,arm);
    line([[s*.25,-.3,.25],[s*.45,-.47,.19],[s*.36,-.70,.20],[s*.22,-.76,.15]],.009,gold,arm);
    ell(skin,[s*.40,-.22,.20],[.065,.09,.06],arm);
  }
  const pen=new T.Group();pen.position.set(-.40,-.14,.21);pen.rotation.z=-.23;arms[0].add(pen);
  line([[0,-.16,0],[0,.22,0],[.01,.55,0]],.009,gold,pen);
  ribbon([[0,.13,0],[-.035,.33,0],[-.035,.53,0],[0,.68,0]],.07,material('#e7f3e9'),pen);
  for(let i=0;i<9;i++){let y=.19+i*.045;line([[0,y,.007],[-.052*Math.sin((y-.12)/.56*Math.PI),y+.05,.01]],.002,material('#9abbb5'),pen);}
  return {root,body,lens:head.lens,arms,update(t,moving){
    head.update(t,moving);
    arms[0].rotation.x=moving?Math.sin(t*8)*.14:Math.sin(t*1.8)*.025;arms[1].rotation.x=-arms[0].rotation.x;
  }};
}
