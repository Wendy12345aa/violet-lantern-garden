import * as T from './three.module.js';

// Sculpted face surface and closed, tapered hair clumps for the scholar's head.
export function createHead(){
  const group=new T.Group();group.position.y=1.735;
  const make=(color,roughness=.7,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const hair=make('#1d1a22',.49),gold=make('#bd9655',.36,.58),lightGold=make('#ddbd7e',.45,.35);
  const skin=make('#f7d7c2',.86);skin.emissive=new T.Color('#d9b19b');skin.emissiveIntensity=.42;
  function mesh(g,m,parent=group,pos=[0,0,0]){const o=new T.Mesh(g,m);o.position.set(...pos);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  function ell(m,pos,size,p=group){const o=mesh(new T.SphereGeometry(1,32,24),m,p,pos);o.scale.set(...size);return o;}
  function spline(p){return new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v)),false,'centripetal');}
  function cord(points,r=.005,m=gold,p=group){return mesh(new T.TubeGeometry(spline(points),40,r,6,false),m,p);}
  const motions=[];
  // A flattened elliptical cross section gives each lock a front, back and rounded edges.
  function lock(points,width,depth,tint=0,parent=group){
    const c=spline(points),v=[],uv=[],idx=[],colors=[],rows=44,cols=12;
    for(let i=0;i<=rows;i++){
      const t=i/rows,q=c.getPoint(t),tan=c.getTangent(t);
      const side=new T.Vector3(1,0,0).addScaledVector(tan,-tan.x).normalize();
      const front=new T.Vector3().crossVectors(tan,side).normalize();
      const w=width*(.80+.48*Math.sin(Math.PI*t)**.72)*Math.pow(1-t,.48)+.0003;
      for(let j=0;j<=cols;j++){
        const a=j/cols*Math.PI*2,across=Math.cos(a),bulge=Math.sin(a),p=q.clone().addScaledVector(side,across*w).addScaledVector(front,bulge*depth*(w/width));
        v.push(p.x,p.y,p.z);uv.push(j/cols,t);
        const highlight=Math.pow(Math.max(0,Math.cos(a-1.24)),8)*(.032+.032*Math.sin(Math.PI*t));
        const groove=.007*Math.cos(across*26+t*3)*Math.max(0,bulge);
        const shade=.013+tint*.18+highlight*.19+groove*.12;
        colors.push(shade*1.05,shade*.94,shade*1.12);
        if(i<rows&&j<cols){const k=i*(cols+1)+j;idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);}
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();
    const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.03});
    return mesh(geo,m,parent);
  }
  function animatedLock(points,width,depth,phase,tint=0){
    const p=new T.Group(),anchor=new T.Vector3(...points[0]);p.position.copy(anchor);group.add(p);
    lock(points.map(v=>[v[0]-anchor.x,v[1]-anchor.y,v[2]-anchor.z]),width,depth,tint,p);motions.push({p,phase});
  }
  // Face: broader cheek plane, a shallow profile, small nose and a short tapered chin.
  const compress=y=>y<0?y*.74:y;
  const taper=y=>y<0?1+.24*y/.43:1;
  function faceZ(x,y){
    const yy=y<0?y/.74:y,ring=Math.sqrt(Math.max(0,1-(yy/.43)**2)),rx=.378*ring*taper(yy);
    const front=Math.sqrt(Math.max(0,1-(x/Math.max(.0001,rx))**2));
    const nose=.021*Math.exp(-((x/.034)**2)-((y+.047)/.054)**2);
    return .065+.275*ring*Math.pow(front,.52)+nose;
  }
  const v=[],uv=[],idx=[],rows=48,cols=80;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const theta=j/rows*Math.PI,a=i/cols*Math.PI*2,yy=.43*Math.cos(theta),y=compress(yy),x=.378*Math.sin(theta)*Math.sin(a)*taper(yy);
    const cosine=Math.cos(a);let z=.065+.275*Math.sin(theta)*Math.sign(cosine)*Math.pow(Math.abs(cosine),.52);
    if(cosine>0)z=faceZ(x,y);
    v.push(x,y,z);uv.push(i/cols,1-j/rows);if(j<rows&&i<cols){const k=j*(cols+1)+i;idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);}
  }
  const faceGeo=new T.BufferGeometry();faceGeo.setAttribute('position',new T.Float32BufferAttribute(v,3));faceGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));faceGeo.setIndex(idx);faceGeo.computeVertexNormals();
  const face=mesh(faceGeo,skin);face.receiveShadow=false;
  for(const s of [-1,1]){ell(skin,[s*.355,-.025,.045],[.044,.076,.046]);ell(make('#dbaea1'),[s*.38,-.027,.076],[.014,.042,.009]);}
  // Eyelids and irises are painted on the same curved surface as the face.
  function faceTexture(openness){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const c=canvas.getContext('2d');
    function eye(cx,sign){c.save();c.translate(cx,468);c.scale(1.08,1.16);c.rotate(sign*-.045);
      c.strokeStyle='#4a3437';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(-88,-112);c.quadraticCurveTo(-5,-137,91,-119);c.stroke();
      if(openness<.15){c.strokeStyle='#34272f';c.lineWidth=10;c.beginPath();c.moveTo(-105,4);c.bezierCurveTo(-40,41,48,41,106,0);c.stroke();for(let k=0;k<2;k++){c.beginPath();c.moveTo(sign*(86+k*8),14-k*6);c.lineTo(sign*(121+k*8),24-k*2);c.stroke();}c.restore();return;}
      c.save();c.scale(1,openness);
      const outline=()=>{c.beginPath();c.moveTo(-113,7);c.bezierCurveTo(-72,-70,49,-89,112,-27);c.bezierCurveTo(126,3,72,75,-2,74);c.bezierCurveTo(-65,71,-99,44,-113,7);};
      outline();c.fillStyle='#fff9ed';c.fill();c.save();outline();c.clip();
      const g=c.createLinearGradient(0,-83,0,88);g.addColorStop(0,'#2b3440');g.addColorStop(.43,'#3f6879');g.addColorStop(.8,'#65a9b7');g.addColorStop(1,'#badacf');
      c.fillStyle=g;c.beginPath();c.ellipse(8,4,67,86,0,0,7);c.fill();
      c.strokeStyle='#93c5c8';c.lineWidth=1.7;for(let k=0;k<25;k++){const a=k/25*Math.PI*2;c.beginPath();c.moveTo(8+Math.sin(a)*28,4+Math.cos(a)*42);c.lineTo(8+Math.sin(a)*60,4+Math.cos(a)*77);c.stroke();}
      c.fillStyle='#243541';c.beginPath();c.ellipse(8,-1,27,56,0,0,7);c.fill();
      c.fillStyle='#ffffff';c.beginPath();c.ellipse(-13,-36,16,22,-.4,0,7);c.fill();c.globalAlpha=.85;c.beginPath();c.arc(37,34,7,0,7);c.fill();c.globalAlpha=1;c.restore();
      c.strokeStyle='#30232b';c.lineWidth=12;c.beginPath();c.moveTo(-113,7);c.bezierCurveTo(-72,-70,49,-89,112,-27);c.stroke();
      c.lineWidth=3;c.strokeStyle='#936b70';c.beginPath();c.moveTo(-91,43);c.quadraticCurveTo(-2,99,91,34);c.stroke();
      for(let k=0;k<3;k++){c.strokeStyle='#30232b';c.lineWidth=7-k;c.beginPath();c.moveTo(sign*(92+k*4),-20+k*10);c.quadraticCurveTo(sign*(119+k*5),-35+k*9,sign*(128+k*4),-56+k*17);c.stroke();}
      c.restore();c.restore();
    }
    eye(285,-1);eye(739,1);
    for(const x of [210,814]){const g=c.createRadialGradient(x,641,0,x,641,110);g.addColorStop(0,'#db969044');g.addColorStop(1,'#db969000');c.fillStyle=g;c.fillRect(x-110,531,220,220);}
    c.strokeStyle='#b57f79';c.lineWidth=2.5;c.lineCap='round';c.beginPath();c.moveTo(510,614);c.quadraticCurveTo(505,628,516,628);c.stroke();
    c.strokeStyle='#a76c77';c.lineWidth=3.5;c.beginPath();c.moveTo(480,788);c.quadraticCurveTo(513,800,545,786);c.stroke();
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  const expressions=[faceTexture(1),faceTexture(.42),faceTexture(0)];
  const fv=[],fu=[],fi=[];for(let j=0;j<=44;j++)for(let i=0;i<=56;i++){
    const u=i/56,w=j/44,x=(u-.5)*.72,y=-.30+w*.62;fv.push(x,y,faceZ(x,y)+.0025);fu.push(u,w);
    if(j<44&&i<56){const k=j*57+i;fi.push(k,k+1,k+57,k+1,k+58,k+57);}
  }
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fv,3));fg.setAttribute('uv',new T.Float32BufferAttribute(fu,2));fg.setIndex(fi);fg.computeVertexNormals();
  const facePaint=new T.MeshBasicMaterial({map:expressions[0],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const paint=mesh(fg,facePaint);paint.castShadow=false;paint.receiveShadow=false;
  // Scalp follows the crown; the bun sits behind it rather than above a spherical cap.
  const cap=mesh(new T.SphereGeometry(1,64,40,0,Math.PI*2,0,Math.PI*.63),hair,group,[0,.12,-.035]);cap.scale.set(.423,.402,.326);
  const bun=ell(hair,[.015,.43,-.145],[.18,.16,.17]);bun.rotation.z=-.16;
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;cord([[Math.cos(a)*.145,.43,Math.sin(a)*.14-.145],[Math.cos(a+.3)*.13,.54,Math.sin(a+.3)*.11-.145],[Math.cos(a+.6)*.08,.56,Math.sin(a+.6)*.07-.145]],.002,make('#48404a'));}
  // Back hair is arranged in two overlapping layers with an uneven, curling silhouette.
  for(let i=0;i<13;i++){
    const a=(i/12-.5)*2.9,x=Math.sin(a)*.355,z=-.065-Math.cos(a)*.245;
    const length=1.30+.18*Math.cos(i*1.9),s=x<0?-1:1;
    animatedLock([[x*.85,.22,z*.9],[x*1.1,-.16,z-.035],[x*1.36+s*.035,-.61,z-.09],[x*1.55+s*.035,-1.01,z-.045],[x*1.48+s*.06,-length,z+.06],[x*1.66+s*.03,-length-.07,z+.12]],.105,.034,i*.65,(i%3)*.003);
  }
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.12,s=x<0?-1:1;
    animatedLock([[x*.8,.22,-.24],[x*1.3,-.22,-.35],[x*1.7,-.68,-.44],[x*2.1+s*.05,-1.05,-.37],[x*2.15+s*.10,-1.28,-.19]],.10,.032,i*.8+.3,.003);
  }
  // Asymmetric fringe, separate pointed ends, and fine wisps at the temples.
  const fringe=[
    [[-.035,.45,.08],[-.21,.33,.27],[-.34,.19,.32],[-.36,.08,.25]],
    [[.055,.46,.10],[-.09,.32,.34],[-.22,.20,.367],[-.27,.135,.34]],
    [[.12,.44,.12],[.04,.30,.365],[-.075,.20,.382],[-.14,.13,.37]],
    [[.20,.39,.15],[.15,.28,.35],[.08,.22,.377],[.015,.18,.38]],
    [[.275,.33,.12],[.275,.23,.30],[.25,.16,.337],[.18,.12,.35]],
    [[-.18,.35,.13],[-.32,.22,.25],[-.39,.08,.24],[-.38,-.07,.21]],
    [[.33,.28,.06],[.38,.10,.16],[.39,-.055,.14],[.365,-.15,.15]]
  ];
  fringe.forEach((p,i)=>lock(p,i===0?.080:.070,.017,i%2*.004));
  for(const s of [-1,1]){
    animatedLock([[s*.34,.27,.11],[s*.405,.04,.13],[s*.386,-.34,.145],[s*.44,-.68,.13],[s*.50,-.87,.21],[s*.46,-1.0,.25]],.060,.022,1+s);
    animatedLock([[s*.36,.12,.06],[s*.43,-.13,.08],[s*.46,-.47,.07],[s*.52,-.72,.15],[s*.56,-.78,.23]],.037,.014,2+s);
    lock([[s*.30,.19,.23],[s*.34,.045,.28],[s*.33,-.11,.29],[s*.35,-.25,.24]],.025,.012,.005);
  }
  // Small raised petal clusters, leaf-shaped pins and fine hanging chains.
  function flower(pos,r){const [x,y,z]=pos;for(let i=0;i<5;i++){const a=i/5*Math.PI*2;const p=ell(lightGold,[x+Math.sin(a)*r*.54,y+Math.cos(a)*r*.54,z],[r*.27,r*.42,r*.13]);p.rotation.z=-a;}ell(gold,[x,y,z+.01],[r*.19,r*.19,r*.17]);}
  flower([.28,.32,.25],.052);flower([.355,.22,.205],.035);flower([.32,.385,.18],.028);flower([-.25,.355,.23],.035);flower([-.32,.27,.23],.024);
  cord([[-.29,.35,.16],[-.12,.46,.22],[.1,.44,.24],[.29,.32,.26]],.006,gold);
  cord([[.2,.40,.17],[.36,.39,.18],[.405,.36,.17]],.007,gold);
  const jade=make('#5793a2',.28,.12);
  for(const s of [-1,1]){
    cord([[s*.355,.20,.18],[s*.39,.03,.20],[s*.40,-.18,.22],[s*.42,-.38,.21]],.003,gold);
    for(let k=0;k<4;k++)ell(lightGold,[s*(.386+k*.009),.025-k*.09,.215],[.012,.017,.012]);
    ell(jade,[s*.42,-.405,.215],[.017,.042,.014]);
  }
  // Lens follows the curved face; a short chain returns towards the ear.
  const lens=mesh(new T.TorusGeometry(.103,.0055,10,64),gold,group,[-.16,.027,.350]);lens.rotation.y=-.12;
  const glass=mesh(new T.CircleGeometry(.097,48),new T.MeshPhysicalMaterial({color:'#9fd2d6',transparent:true,opacity:.075,roughness:.12,metalness:.1,depthWrite:false}),group,[-.16,.027,.350]);glass.rotation.y=-.12;glass.castShadow=false;
  cord([[-.259,.023,.338],[-.30,.015,.303],[-.345,-.015,.225]],.004,gold);
  cord([[-.26,.01,.337],[-.30,-.15,.28],[-.31,-.31,.21],[-.35,-.40,.18]],.0028,gold);
  cord([[-.22,.08,.354],[-.198,.105,.356],[-.17,.116,.355]],.002,lightGold);
  let currentExpression=0;
  return {group,lens,update(t,moving){
    motions.forEach(({p,phase})=>{p.rotation.x=Math.sin(t*(moving?6.3:1.5)+phase)*(moving?.055:.012);p.rotation.z=Math.sin(t*1.6+phase)*(moving?.022:.007);});
    const cycle=t%5.3,blink=cycle>4.98&&cycle<5.17,closed=cycle>5.025&&cycle<5.12;
    const expression=closed?2:blink?1:0;if(expression!==currentExpression){facePaint.map=expressions[expression];currentExpression=expression;}
  }};
}
