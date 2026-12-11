// Original scores and additive instruments, written for this garden. No samples or API calls.
export const SEASON_SCORES={
 spring:{root:62,tempo:66,scale:[0,2,4,5,7,9,11],chords:[0,5,3,4],melody:[2,4,5,4,2,1,0,2,4,5,7,5,4,2,1,0],tone:'harp'},
 summer:{root:60,tempo:60,scale:[0,2,4,5,7,9,11],chords:[0,3,5,4],melody:[4,2,1,0,2,4,5,4,2,1,2,4,2,0,1,0],tone:'flute'},
 autumn:{root:57,tempo:56,scale:[0,2,3,5,7,8,10],chords:[0,5,2,6],melody:[2,4,3,2,0,1,2,4,5,4,2,1,0,2,1,0],tone:'felt'},
 winter:{root:64,tempo:52,scale:[0,2,3,5,7,8,10],chords:[0,5,3,6],melody:[4,7,5,4,2,0,2,4,7,5,4,2,1,2,0,0],tone:'bell'}
};
const pickSeason=s=>Object.hasOwn(SEASON_SCORES,s)?s:'spring';
function midi(score,degree,octave=0){const i=((degree%7)+7)%7;return score.root+score.scale[i]+12*(Math.floor(degree/7)+octave);}
export function composeSeason(season,variation=0,bars=32){
 const score=SEASON_SCORES[pickSeason(season)],beat=60/score.tempo,events=[],add=(at,degree,duration,kind,volume,octave=0)=>events.push({at:at*beat,midi:midi(score,degree,octave),duration:duration*beat,kind,volume});
 const v=((variation%4)+4)%4;
 for(let bar=0;bar<bars;bar++){
  const at=bar*4,chord=score.chords[(Math.floor(bar/2)+v)%4];
  if(bar%2===0)for(const degree of [chord,chord+2,chord+4])add(at,degree,7.4,'pad',.017,-1);
  add(at,chord,3.4,'bass',.027,-2);
  // A quiet three-note broken chord under the melody, with breathing room in winter.
  if(season!=='winter'||bar%2===0)for(const [offset,degree] of [[0,chord],[1.5,chord+4],[2.5,chord+2]])add(at+offset,degree,2.1,'harp',.025,-1);
  if(bar%4!==3){
   const phrase=(bar*2+v*4)%score.melody.length;
   for(let i=0;i<(season==='winter'?1:2);i++){
    const index=(phrase+(v===2?1-i:i)+score.melody.length)%score.melody.length;
    add(at+.5+i*1.75,score.melody[index],season==='winter'?3:1.7,score.tone,.055);
   }
  }
 }
 return {duration:bars*4*beat,events:events.sort((a,b)=>a.at-b.at)};
}
export function createSeasonMusic({contextFactory=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),setTimer=setInterval,clearTimer=clearInterval,onChange=()=>{}}={}){
 let context,master,compressor,delay,echo,enabled=false,paused=false,season='spring',volume=.35,timer=null,events=[],index=0,start=0,duration=0,variation=0;
 const active=new Set();
 function setup(){
  if(context)return;
  context=contextFactory();master=context.createGain();master.gain.value=0;
  compressor=context.createDynamicsCompressor();compressor.threshold.value=-18;compressor.ratio.value=3;
  master.connect(compressor);compressor.connect(context.destination);
  delay=context.createDelay(2);delay.delayTime.value=.37;echo=context.createGain();echo.gain.value=.13;
  master.connect(delay);delay.connect(echo);echo.connect(compressor); // one soft echo, no feedback loop
 }
 function clearVoices(){for(const voice of active)try{voice.stop();}catch{}active.clear();}
 function scheduleNote(note,time){
  const envelope=context.createGain(),filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=note.kind==='bell'?4800:note.kind==='harp'?2600:1700;
  envelope.connect(filter);filter.connect(master);
  const attack=note.kind==='pad'?.8:note.kind==='flute'?.18:.025,end=time+note.duration;
  envelope.gain.setValueAtTime(.0001,time);envelope.gain.exponentialRampToValueAtTime(note.volume,time+attack);
  envelope.gain.exponentialRampToValueAtTime(.0001,end);
  const partials=note.kind==='bell'?[[1,1],[2.01,.16],[3,.035]]:note.kind==='harp'?[[1,1],[2,.23],[3,.07]]:note.kind==='felt'?[[1,1],[2,.15]]:[[1,1],[2,.05]];
  let remaining=partials.length;
  for(const [multiple,gain] of partials){
   const oscillator=context.createOscillator(),level=context.createGain();oscillator.type='sine';oscillator.frequency.value=440*2**((note.midi-69)/12)*multiple;level.gain.value=gain;
   oscillator.connect(level);level.connect(envelope);active.add(oscillator);
   oscillator.onended=()=>{active.delete(oscillator);oscillator.disconnect();level.disconnect();if(--remaining===0){envelope.disconnect();filter.disconnect();}};
   oscillator.start(time);oscillator.stop(end+.02);
  }
 }
 function pump(){
  if(!enabled||paused||!context||context.state!=='running')return;
  const horizon=context.currentTime+.6;
  while(index<events.length&&start+events[index].at<horizon){const note=events[index++];if(start+note.at>=context.currentTime-.03)scheduleNote(note,Math.max(context.currentTime+.01,start+note.at));}
  if(context.currentTime>=start+duration){variation++;newScore(context.currentTime+.12);}
 }
 function newScore(at){const score=composeSeason(season,variation);events=score.events;duration=score.duration;index=0;start=at;}
 function gainTo(value,seconds=.6){if(!master)return;const t=context.currentTime;master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(value,t,seconds/3);}
 async function setEnabled(on,{attempt=false}={}){
  if(!on){enabled=false;gainTo(0);if(timer!==null){clearTimer(timer);timer=null;}onChange(false);return false;}
  try{setup();const resumed=context.resume();if(attempt){void resumed.catch(()=>{});await Promise.resolve();}else await resumed;if(context.state!=='running')throw Error('Audio unavailable');enabled=true;paused=false;clearVoices();newScore(context.currentTime+.15);gainTo(volume,1.2);if(timer===null)timer=setTimer(pump,200);pump();onChange(true);return true;}
  catch{enabled=false;onChange(false);return false;}
 }
 return {
  getContext(){setup();return context;},
  setEnabled,
  setSeason(value){const next=pickSeason(value);if(next===season)return;season=next;variation=0;if(enabled&&context){const t=context.currentTime;master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(0,t+.35);master.gain.setValueAtTime(0,t+.65);master.gain.linearRampToValueAtTime(volume,t+1.8);newScore(t+.7);}},
  setVolume(value){const n=Number(value);if(!Number.isFinite(n))return;volume=Math.max(0,Math.min(.65,n));if(enabled&&!paused)gainTo(volume,.3);},
  async setPaused(on){paused=on;if(!context||!enabled)return;if(on){gainTo(0,.1);await context.suspend();}else{await context.resume();clearVoices();newScore(context.currentTime+.15);gainTo(volume,1);pump();}},
  dispose(){enabled=false;if(timer!==null)clearTimer(timer);timer=null;clearVoices();void context?.close();}
 };
}
