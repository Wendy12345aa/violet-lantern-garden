// Local synthesis only. Wind/rain loops and short, filtered footfalls share the music context.
export function createAmbientSound({contextFactory=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),onChange=()=>{}}={}){
 let context,master,windGain,rainGain,windBuffer,rainBuffer,loops=[],enabled=false,paused=false,volume=.3,lastStep=-10,lastMix=-10;
 function noise(brown=false){const buffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate),data=buffer.getChannelData(0);let seed=1307,last=0;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const white=seed/2147483648-1;last=(last+.02*white)/1.02;data[i]=brown?last*3.5:white*.25;}return buffer;}
 function setup(){if(context)return;context=contextFactory();master=context.createGain();master.gain.value=0;master.connect(context.destination);windGain=context.createGain();windGain.gain.value=0;windGain.connect(master);rainGain=context.createGain();rainGain.gain.value=0;rainGain.connect(master);windBuffer=noise(true);rainBuffer=noise();}
 function loop(buffer,cutoff,output){const source=context.createBufferSource(),filter=context.createBiquadFilter();source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=cutoff;source.connect(filter);filter.connect(output);source.start();loops.push({source,filter});}
 function stopLoops(){for(const {source,filter} of loops){try{source.stop();}catch{}source.disconnect();filter.disconnect();}loops=[];}
 async function setEnabled(on,{attempt=false}={}){
  if(!on){enabled=false;if(master)master.gain.setTargetAtTime(0,context.currentTime,.08);stopLoops();onChange(false);return false;}
  try{setup();const resume=context.resume();if(attempt){void resume.catch(()=>{});await Promise.resolve();}else await resume;if(context.state!=='running')throw Error('Blocked');
   enabled=true;paused=false;if(!loops.length){loop(windBuffer,450,windGain);loop(rainBuffer,2600,rainGain);}master.gain.setTargetAtTime(volume,context.currentTime,.35);onChange(true);return true;
  }catch{enabled=false;onChange(false);return false;}
 }
 return {setEnabled,
  update({moving=false,running=false,weather='clear',rain=0,wind=1,season='spring'}={}){
   if(!enabled||paused||context?.state!=='running')return;const time=context.currentTime;
   if(time-lastMix>.35){lastMix=time;windGain.gain.setTargetAtTime(.12+Math.min(3,wind)*.07,time,.8);rainGain.gain.setTargetAtTime(weather==='rain'?Math.max(.05,rain)*.7:0,time,.8);}
   if(!moving||time-lastStep<(running?.34:.72))return;lastStep=time;
   const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();source.buffer=rainBuffer;filter.type='lowpass';filter.frequency.value=season==='winter'?900:420;source.connect(filter);filter.connect(gain);gain.connect(master);
   gain.gain.setValueAtTime(.001,time);gain.gain.exponentialRampToValueAtTime(running?.28:.19,time+.008);gain.gain.exponentialRampToValueAtTime(.0001,time+.13);source.start(time);source.stop(time+.15);
   source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  },
  setVolume(value){const n=Number(value);if(!Number.isFinite(n))return;volume=Math.max(0,Math.min(.65,n));if(enabled&&!paused)master.gain.setTargetAtTime(volume,context.currentTime,.1);},
  async setPaused(on){paused=on;if(!context||!enabled)return;if(on){master.gain.setTargetAtTime(0,context.currentTime,.03);await context.suspend();}else{await context.resume();master.gain.setTargetAtTime(volume,context.currentTime,.2);lastStep=context.currentTime;}},
  dispose(){enabled=false;stopLoops();master?.disconnect();windGain?.disconnect();rainGain?.disconnect();}
 };
}
