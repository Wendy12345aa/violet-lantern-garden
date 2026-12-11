// The only fields allowed to cross the Gemini proxy boundary. No free text or images.
export const CONTEXT_VERSION=3;
export const MEMORY_IDS=['walk','winter','sunset','moon','rest','lantern','photo','quiet'];
const choose=(value,values,fallback)=>values.includes(value)?value:fallback;
export function normalizeContext(input={}){
 const c=input&&typeof input==='object'&&!Array.isArray(input)?input:{};
 return {
  season:choose(c.season,['spring','summer','autumn','winter'],'spring'),
  period:choose(c.period,['dawn','day','sunset','night'],'day'),
  place:choose(c.place,['pavilion','lake','lantern'],'meadow'),
  relationship:choose(c.relationship,['stranger','familiar','close','trusted','companion'],'stranger'),
  mood:choose(c.mood,['quiet','happy','secure','tired'],'quiet'),
  energy:choose(c.energy,['low','steady','fresh'],'steady'),
  weather:choose(c.weather,['clear','breeze','mist','rain'],'clear'),
  memories:[...new Set(Array.isArray(c.memories)?c.memories.filter(id=>MEMORY_IDS.includes(id)):[])].slice(-2).sort(),
  favoriteSeason:choose(c.favoriteSeason,['spring','summer','autumn','winter'],'none'),
  favoritePlace:choose(c.favoritePlace,['pavilion','lake','lantern'],'none'),
  lastChoice:choose(c.lastChoice,['walk','rest','lake','quiet'],'none'),
  activity:choose(c.activity,['idle','walk','run','rest','quiet','pause','travel'],'idle')
 };
}
export const contextKey=input=>'v3|'+JSON.stringify(normalizeContext(input));
export function buildDialogueContext(scene,{progress={},preferences={},lastChoice='none',activity='idle',weather='clear'}={}){
 const bond=Number(progress.bond)||0,energy=Number.isFinite(Number(progress.energy))?Number(progress.energy):82;
 return normalizeContext({...scene,
  relationship:bond>=80?'companion':bond>=50?'trusted':bond>=25?'close':bond>=10?'familiar':'stranger',
  mood:energy<42?'tired':progress.mood>=80?'secure':progress.mood>=73?'happy':'quiet',
  energy:energy<42?'low':energy>=80?'fresh':'steady',weather,
  memories:(progress.memories||[]).slice(-2).map(m=>m.id),
  favoriteSeason:preferences.favoriteSeason,favoritePlace:preferences.favoritePlace,lastChoice,activity
 });
}
export function promptSummary(input){
 const c=normalizeContext(input),labels={walk:'曾一起散步两分钟',winter:'曾一起赏雪',sunset:'曾一起在湖边看晚霞',moon:'曾一起看湖面月光',rest:'曾一起在紫藤亭休息',lantern:'曾一起点灯',photo:'曾一起拍照（不知道照片内容）',quiet:'曾安静陪伴'};
 return {...c,relationship:{stranger:'初识',familiar:'熟悉',close:'亲近',trusted:'知己',companion:'相伴'}[c.relationship],mood:{quiet:'安静',happy:'愉快',secure:'安心',tired:'有些疲倦'}[c.mood],memories:c.memories.map(id=>labels[id])};
}
