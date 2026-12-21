const KEY='violet-garden-memory-v1',SEASONS=['spring','summer','autumn','winter'],PLACES=['pavilion','lake','lantern','cottage','courtyard','swing','tea'];
const seasonNames={spring:'春天',summer:'夏天',autumn:'秋天',winter:'冬天'},placeNames={pavilion:'紫藤亭',lake:'月光湖',lantern:'灯笼树',cottage:'听风居',courtyard:'小庭院',swing:'花枝秋千',tea:'花间茶席'};
export function createGardenMemory(storage,{now=Date.now}={}){
 const empty=()=>({visits:0,lastVisit:0,seasons:{},places:{}});let data=empty();
 try{const old=JSON.parse(storage?.getItem(KEY));if(old&&typeof old==='object'){
  data.visits=Math.max(0,Math.min(100000,Number(old.visits)||0));data.lastVisit=Math.max(0,Number(old.lastVisit)||0);
  for(const [field,keys] of [['seasons',SEASONS],['places',PLACES]])for(const key of keys)data[field][key]=Math.max(0,Math.min(100000,Number(old[field]?.[key])||0));
 }}catch{}
 const save=()=>{try{storage?.setItem(KEY,JSON.stringify(data));}catch{}};
 if(!data.lastVisit||now()-data.lastVisit>300000){data.visits++;data.lastVisit=now();save();}
 const favorite=field=>Object.entries(data[field]).filter(([,v])=>v>=2).sort((a,b)=>b[1]-a[1])[0]?.[0];
 return {
  rememberSeason(value){if(SEASONS.includes(value)){data.seasons[value]=(data.seasons[value]||0)+1;save();}},
  rememberPlace(value){if(PLACES.includes(value)){data.places[value]=(data.places[value]||0)+1;save();}},
  greeting(){const p=favorite('places'),s=favorite('seasons');if(data.visits<2)return '你来了。陪我在花间走一会儿吧。';if(p)return `又见面了，还去${placeNames[p]}看看吗？`;if(s)return `你来了。我还记得你常选${seasonNames[s]}。`;return '又见面了。今天想往哪边走？';},
  lines(context){const result=[],p=favorite('places'),s=favorite('seasons');if(p)result.push(context.place===p?`又走到${placeNames[p]}了，你果然喜欢这里。`:`下次还去${placeNames[p]}吗？我们去过好几回了。`);if(s)result.push(context.season===s?`又是你常选的${seasonNames[s]}，这次多待一会儿吧。`:`我记得你常选${seasonNames[s]}，今天换个景色也好。`);return result;},
  summary(){return {visits:data.visits,favoriteSeason:favorite('seasons')||null,favoritePlace:favorite('places')||null};},
  clear(){data=empty();try{storage?.removeItem(KEY);}catch{}}
 };
}
