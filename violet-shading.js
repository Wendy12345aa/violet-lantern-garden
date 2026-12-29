// Extend the painted GLB after the cloth and facial expression hooks.
// Rest coordinates keep the grain anchored when the head or curls move.
export function shadeViolet(model){
 let skin;
 model.traverse(o=>{if(o.isSkinnedMesh&&!skin)skin=o;});
 if(!skin)return;
 const mat=skin.material,previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.normalScale.multiplyScalar(.47);
 mat.onBeforeCompile=(shader,renderer)=>{
  previous.call(mat,shader,renderer);
  shader.vertexShader='varying vec3 vSilkPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSilkPos=position;');
  shader.fragmentShader='varying vec3 vSilkPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  {
   vec3 p=vSilkPos;
   vec3 base=diffuseColor.rgb;
   vec3 n=normalize(nonPerturbedNormal);
   vec3 viewDir=normalize(vViewPosition);
   float facing=clamp(dot(n,viewDir),0.,1.);
   float backLocks=(1.-smoothstep(-.18,.015,p.z))*smoothstep(.38,.98,p.y);
   float crown=smoothstep(1.31,1.46,p.y);
   float eyeArea=(1.-smoothstep(.11,.167,abs(p.x)))*smoothstep(.08,.14,p.z)*(1.-smoothstep(1.465,1.52,p.y));
   float hair=max(backLocks,crown)*(1.-eyeArea)*(1.-smoothstep(.038,.116,max(max(base.r,base.g),base.b)));
   hair*=1.-smoothstep(.008,.046,base.b-base.r);

   // Soft ramps preserve the scene's changing hue and value.
   vec3 luma=vec3(.2126,.7152,.0722);
   float intensity=dot(outgoingLight,luma)/max(.016,dot(base,luma));
   float ramp=.25+.32*smoothstep(.24,.47,intensity)+.41*smoothstep(.64,.9,intensity)+.22*smoothstep(1.1,1.6,intensity);
   vec3 tint=clamp((outgoingLight+.034)/(base*intensity+.034),vec3(.63),vec3(1.38));
   outgoingLight=mix(outgoingLight,base*ramp*tint,.52);
   float lightLevel=smoothstep(.03,.85,intensity);
   float edge=1.-smoothstep(.07,.44,facing);
   outgoingLight=mix(outgoingLight,outgoingLight*vec3(.44,.36,.56)+vec3(.013,.006,.023)*(.35+lightLevel),edge*.8);

   // Curving comb lines, with distance filtering for the wide garden view.
   float strand=(p.x+.42*p.z+.006*sin(p.z*72.+p.x*37.+p.y*8.)+.018*sin(13.*p.y+7.*p.x)+.032*sin(6.*p.y-9.*p.z))*635.;
   float detail=1.-smoothstep(1.,3.1,fwidth(strand));
   float grain=(sin(strand)+.5*sin(strand*.63+1.2))*detail;
   float arc=n.y+.15*n.x+.029*grain+.052*sin(p.x*24.+p.y*9.)-.075*viewDir.x;
   float ribbon=1.-smoothstep(.02,.23,abs(arc-.36));
   float sheen=.22+.78*smoothstep(.02,.8,facing);
   vec3 glint=mix(vec3(.29,.22,.5),vec3(.64,.41,.39),lightLevel);
   outgoingLight+=hair*glint*(.024+.122*ribbon*sheen+.009*grain+.079*edge)*(.45+.55*lightLevel);
  }
  #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>key+'-violet-silk-1';
 mat.needsUpdate=true;
}
