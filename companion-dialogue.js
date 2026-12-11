// No credentials belong in this module or its config. The endpoint is a public proxy URL.
export const CACHE_VERSION='violet-lines-v1';
const TTL=30*86400000, COOLDOWN=30*60000, DAILY_LIMIT=4;
export const normalizeContext=c=>({
 season:['spring','summer','autumn','winter'].includes(c.season)?c.season:'spring',
 period:['dawn','day','sunset','night'].includes(c.period)?c.period:'day',
 place:['pavilion','lake','lantern'].includes(c.place)?c.place:'meadow'
});
export const contextKey=c=>Object.values(normalizeContext(c)).join(':');
export function cleanLines(lines){return Array.isArray(lines)?[...new Set(lines.filter(x=>typeof x==='string').map(x=>x.trim()).filter(x=>x.length>=4&&x.length<=48&&!/[<>\r\n]/.test(x)))].slice(0,4):[];}
export function fallbackLines(context){const c=normalizeContext(context);return [
 c.place==='pavilion'?'坐一会儿吧，听紫藤花间的风。':c.place==='lake'?'湖面很静，连月光都舍不得惊动它。':c.place==='lantern'?'点一盏灯，陪你多走一段路。':'不必赶路，花会陪我们慢慢走。',
 {spring:'春风把花香送来了，你闻到了吗？',summer:'花开得热闹，我们找一片树荫吧。',autumn:'落花也有归处，留在这里就很好。',winter:'雪落得很轻，别让指尖冻着了。'}[c.season],
 {dawn:'天刚亮，露水还留在花瓣上。',day:'今天的风很轻，正好陪你散步。',sunset:'晚霞还没散，再陪我看一会儿吧。',night:'夜深了，有这盏紫灯陪着你。'}[c.period]
 ];}
export function createDialogue({storage,fetcher=globalThis.fetch,now=Date.now,random=Math.random,endpoint='',show=()=>{}}={}){
 let state={cache:{},day:'',calls:0,lastCall:0},pending=false,speaking=false,lastManualAt=-Infinity,lastLine='',nextAt=now()+45000,enabled=true;
 try{const s=JSON.parse(storage?.getItem(CACHE_VERSION));if(s&&s.cache&&typeof s.cache==='object')state={...state,...s};}catch{}
 const save=()=>{try{storage?.setItem(CACHE_VERSION,JSON.stringify(state));}catch{}};
 const day=()=>new Date(now()).toISOString().slice(0,10);
 async function lines(context){
  const c=normalizeContext(context),key=contextKey(c),cached=state.cache[key];
  if(cached&&now()-cached.at<TTL){const good=cleanLines(cached.lines);if(good.length)return good;}
  if(state.day!==day()){state.day=day();state.calls=0;}
  if(!endpoint||pending||state.calls>=DAILY_LIMIT||state.lastCall&&now()-state.lastCall<COOLDOWN)return fallbackLines(c);
  // Reserve before awaiting so failures/reloads do not retry and spend repeatedly.
  pending=true;state.calls++;state.lastCall=now();save();
  try{
   const response=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(c),signal:AbortSignal.timeout(28000),credentials:'omit'});
   if(!response.ok)throw Error('Unavailable');const good=cleanLines((await response.json()).lines);if(!good.length)throw Error('Empty');
   state.cache[key]={at:now(),lines:good};save();return good;
  }catch{return fallbackLines(c);}finally{pending=false;}
 }
 async function speak(context,{manual=true,visible=true,ready=true}={}){
   if(!visible||!ready||pending||speaking||!manual&&!enabled||manual&&now()-lastManualAt<1500)return false;
   if(manual)lastManualAt=now();speaking=true;
   nextAt=now()+180000+random()*180000;
   try{
   const options=await lines(context),pool=options.filter(x=>x!==lastLine),line=(pool.length?pool:options)[Math.floor(random()*(pool.length||options.length))];
   if((manual||enabled)&&visible&&line){lastLine=line;show(line);return true;}
   return false;
   }finally{speaking=false;}
 }
 return {
  setEnabled(on){enabled=on;nextAt=now()+180000+random()*180000;},
  speak,
  async tick(context,{visible=true,ready=true}={}){
   if(now()<nextAt)return;
   return speak(context,{manual:false,visible,ready});
  },
  lines
 };
}
