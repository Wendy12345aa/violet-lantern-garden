// No credentials belong in this module or its config. The endpoint is a public proxy URL.
export const CACHE_VERSION='violet-lines-v2';
const TTL=30*86400000, COOLDOWN=10*60000, DAILY_LIMIT=8;
export const normalizeContext=c=>({
 season:['spring','summer','autumn','winter'].includes(c.season)?c.season:'spring',
 period:['dawn','day','sunset','night'].includes(c.period)?c.period:'day',
 place:['pavilion','lake','lantern'].includes(c.place)?c.place:'meadow'
});
export const contextKey=c=>Object.values(normalizeContext(c)).join(':');
export function cleanLines(lines){return Array.isArray(lines)?[...new Set(lines.filter(x=>typeof x==='string').map(x=>x.trim()).filter(x=>x.length>=4&&x.length<=48&&!/[<>\r\n]/.test(x)))].slice(0,8):[];}
export function fallbackLines(context){const c=normalizeContext(context);return [
 c.place==='pavilion'?'坐一会儿吧，听紫藤花间的风。':c.place==='lake'?'湖面很静，风轻轻掠过水面。':c.place==='lantern'?'点一盏灯，陪你多走一段路。':'不必赶路，花会陪我们慢慢走。',
 {spring:'春风把花香送来了，你闻到了吗？',summer:'花开得热闹，我们找一片树荫吧。',autumn:'落花也有归处，留在这里就很好。',winter:'雪落得很轻，别让指尖冻着了。'}[c.season],
 {dawn:'天刚亮，露水还留在花瓣上。',day:'今天的风很轻，正好陪你散步。',sunset:'晚霞还没散，再陪我看一会儿吧。',night:'夜深了，有这盏紫灯陪着你。'}[c.period],
 ...{
 spring:['你看，那一朵花好像刚醒来。','裙边沾了花瓣，先留着吧。','要是风慢一点，花香就能多停一会儿。','陪你走过的地方，都像春天。'],
 summer:['树荫里的风，倒是凉快一些。','花叶上落着光，像藏了小小的星星。','走累了就歇一会儿，我不着急。','今天的花海，似乎比昨天更热闹。'],
 autumn:['有一片叶子，跟着我们走了好远。','秋风里有一点甜甜的味道。','把这片落叶夹进书里，好不好？','慢慢走吧，别错过路边的颜色。'],
 winter:['脚步放轻一点，雪还很松。','灯还亮着，冬天也没有那么冷。','等雪停了，我们再去湖边。','你的衣角沾了雪，我替你拂掉。']
 }[c.season],
 ...{
 pavilion:['这里的紫藤垂得很低，小心碰到头。','有风穿过亭子，坐着也不闷。','你坐这边吧，我给你留个位置。'],
 lake:['水里的花影，和岸上一样好看。','别靠岸边太近，我就在这里陪你。','我们安静一会儿，听听水声。'],
 lantern:['这一盏灯，我想再挂高一点。','灯穗在风里晃，像在轻轻招手。','走远了也能看见灯，就不会迷路。'],
 meadow:['你喜欢哪一朵？指给我看看吧。','刚才那阵风，把我的头发吹乱了。','今天没有要赶的路，真好。']
 }[c.place]
 ];}
export function createDialogue({storage,fetcher=globalThis.fetch,now=Date.now,random=Math.random,endpoint='',extraLines=()=>[],show=()=>{}}={}){
 let state={cache:{},day:'',calls:0,lastCall:0},pending=false,speaking=false,lastManualAt=-Infinity,lastLine='',recent=[],nextAt=now()+45000,enabled=true;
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
   nextAt=now()+120000+random()*120000;
   try{
   const options=[...new Set([...(await lines(context)),...extraLines(context)].filter(x=>typeof x==='string'&&x.length>=4&&x.length<=48))],fresh=options.filter(x=>!recent.includes(x)),pool=fresh.length?fresh:options.filter(x=>x!==lastLine),line=(pool.length?pool:options)[Math.floor(random()*(pool.length||options.length))];
   if((manual||enabled)&&visible&&line){lastLine=line;recent.push(line);if(recent.length>6)recent.shift();show(line);return true;}
   return false;
   }finally{speaking=false;}
 }
 return {
  setEnabled(on){enabled=on;nextAt=now()+120000+random()*120000;},
  speak,
  async tick(context,{visible=true,ready=true}={}){
   if(now()<nextAt)return;
   return speak(context,{manual:false,visible,ready});
  },
  lines
 };
}
