import * as T from './three.module.js';
export const WEATHER_MODES=['auto','clear','breeze','mist','rain'];
export function chooseWeather(season,cycle){const choices={spring:['breeze','clear','rain','mist'],summer:['clear','breeze','rain','clear'],autumn:['breeze','mist','clear','breeze'],winter:['mist','clear','breeze','clear']};const list=choices[season]||choices.spring;return list[((cycle%list.length)+list.length)%list.length];}
export function createGardenWeather(scene,{mobile=false,onChange=()=>{}}={}){
 const count=mobile?140:320,positions=new Float32Array(count*6),base=[];
 for(let i=0;i<count;i++)base.push([Math.sin(i*127.1)*11,Math.cos(i*311.7)*11,(i*.618)%1,4.4+(i%7)*.3]);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));
 const material=new T.LineBasicMaterial({color:'#bbc6d5',transparent:true,opacity:0,depthWrite:false});
 const rain=new T.LineSegments(geometry,material);rain.frustumCulled=false;rain.visible=false;scene.add(rain);
 let mode='auto',season='spring',night=false,current='',cycle=0,nextChange=240,baseNear=scene.fog?.near||30,baseFar=scene.fog?.far||84,fog=0,rainAmount=0,wind=1;
 function resolve(){const next=mode==='auto'?chooseWeather(season,cycle):mode;if(current!==next){current=next;onChange(current);}}
 resolve();
 return {
  setMode(value){if(!WEATHER_MODES.includes(value))return false;mode=value;resolve();return true;},
  environment(nextSeason,isNight){season=nextSeason;night=isNight;baseNear=scene.fog.near;baseFar=scene.fog.far;resolve();},
  update(center,time,dt){
   if(mode==='auto'&&time>=nextChange){cycle++;nextChange=time+240;resolve();}
   fog=T.MathUtils.damp(fog,current==='mist'?1:current==='rain'?.25:0,1,dt);
   rainAmount=T.MathUtils.damp(rainAmount,current==='rain'?1:0,1.6,dt);
   wind=T.MathUtils.damp(wind,current==='breeze'?2.3:current==='rain'?1.4:.75,1.2,dt);
   if(scene.fog){scene.fog.near=baseNear*(1-fog*.65);scene.fog.far=baseFar*(1-fog*.52);}
   material.opacity=rainAmount*(night?.22:.34);rain.visible=rainAmount>.01;
   if(rain.visible){rain.position.set(center.x,0,center.z);for(let i=0;i<count;i++){
    const [x,z,phase,speed]=base[i],y=8-((time*speed+phase*8)%8),p=i*6;
    positions[p]=x+Math.sin(time*.3+i)*.25;positions[p+1]=y;positions[p+2]=z;
    positions[p+3]=positions[p]-.045;positions[p+4]=y+.23;positions[p+5]=z+.012;
   }geometry.attributes.position.needsUpdate=true;}
  },
  state:()=>({mode,current,wind,rain:rainAmount,fog,particleCount:count}),
  dispose(){scene.remove(rain);geometry.dispose();material.dispose();if(scene.fog){scene.fog.near=baseNear;scene.fog.far=baseFar;}}
 };
}
