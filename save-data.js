const settings={
 'violet-meadow-season':['spring','summer','autumn','winter'],
 'violet-meadow-period':['auto','dawn','day','sunset','night'],
 'violet-weather':['auto','clear','breeze','mist','rain'],
 'violet-quick-fold':['0','1']
};
for(const suffix of ['dialogue-enabled','hud-collapsed','meadow-night'])settings['violet-'+suffix]=['true','false'];
const progress='violet-companion-progress-v1';
const keys=[progress,'violet-pets-v1','violet-personality-v1','violet-bouquet-v1','violet-garden-memory-v1','violet-keepsakes-v1','violet-letters-v1','violet-life-log-v1','violet-rhythm-v1','violet-wardrobe-v1','violet.furnish.v1',...Object.keys(settings)];
function check(ok){if(!ok)throw Error('文件格式或存档内容无效，未导入');}
export function parseSave(raw){
 check(typeof raw==='string'&&raw.length<=6000000);
 const save=JSON.parse(raw);
 check(save?.format==='violet-garden/1'&&Number.isFinite(Date.parse(save.at))&&typeof save.data?.[progress]==='string');
 for(const [k,v] of Object.entries(save.data)){
  check(keys.includes(k)&&typeof v==='string');
  if(settings[k]){check(settings[k].includes(v));continue;}
  const d=JSON.parse(v);
  check(d&&typeof d==='object');
  if(k==='violet-life-log-v1'||k==='violet-wardrobe-v1'){check(Array.isArray(d));continue;}
  check(!Array.isArray(d));
  if(k===progress){
   check(Number.isFinite(d.bond)&&d.bond>=0&&d.bond<=100&&Array.isArray(d.memories));
   for(const m of d.memories)check(m&&Number.isFinite(m.at)&&Math.abs(m.at)<8.64e15&&(!m.photo||/^data:image\/(jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(m.photo)));
  }
  if(k==='violet-keepsakes-v1'&&d.cards)check(Array.isArray(d.cards)&&d.cards.every(card=>card&&typeof card.line==='string'));
  if(k==='violet-letters-v1')for(const list of [d.letters,d.cards])check(list===undefined||Array.isArray(list)&&list.every(item=>item&&typeof item.day==='string'));
  if(k==='violet.furnish.v1')for(const item of Object.values(d))check(item&&[0,1,2,3].includes(item.kind)&&[0,1,2].includes(item.tone));
 }
 return save;
}
export function capture(storage){
 const data={};
 for(const k of keys){const v=storage.getItem(k);if(v!==null)data[k]=v;}
 return parseSave(JSON.stringify({format:'violet-garden/1',at:new Date().toISOString(),data}));
}
export function replace(storage,save){
 const old=capture(storage);
 function write(data){
  for(const k of keys)storage.removeItem(k);
  for(const [k,v] of Object.entries(data))storage.setItem(k,v);
 }
 const next=parseSave(JSON.stringify(save));
 try{write(next.data);}catch(err){write(old.data);throw err;}
}
export function describe(save){
 const p=JSON.parse(save.data[progress]);
 return new Date(save.at).toLocaleString()+' · 亲密 '+p.bond+' · 回忆 '+p.memories.length;
}
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
export const newCode=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export async function vault(code){
 if(!/^[a-f0-9]{64}$/.test(code))throw Error('请粘贴完整的 64 位配对码');
 const bytes=Uint8Array.from(code.match(/../g),pair=>parseInt(pair,16));
 const id=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
 const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);
 return async(method,rev,save)=>{
  const headers={Authorization:'Bearer '+id};
  if(rev)headers['If-Match']=rev;
  let body;
  if(save){
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(save)));
   body=new Blob([iv,data],{type:'application/octet-stream'});
   if(body.size>4000000)throw Error('存档超过云端限制，请导出文件');
  }
  const res=await fetch('https://violet-garden-saves.soonmingpoo.workers.dev/save',{method,headers,body,cache:'no-store',signal:AbortSignal.timeout(22000)});
  if(res.status===409)throw Error('另一台设备已更新，暂停上传。请先查看云端版本。');
  if(!res.ok)throw Error(res.status===404?'配对码不匹配或存档已过期':'同步服务暂时不可用');
  const version=res.headers.get('X-Revision');
  if(!version)throw Error('未取得存档版本');
  if(method!=='GET')return {version};
  const raw=new Uint8Array(await res.arrayBuffer());
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},key,raw.slice(12));
  return {version,save:parseSave(new TextDecoder().decode(plain))};
 };
}
