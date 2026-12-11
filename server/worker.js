import {normalizeContext,contextKey,cleanLines} from '../companion-dialogue.js';
const PERSONA='你是紫灯，住在花海的温柔少女，含蓄、安静，喜欢花、灯火和陪伴。根据场景写4句不同的中文短台词，每句8至24字。自然、不卖萌、不说教、不自称AI，不描述不存在的事件。只返回JSON字符串数组。';
export async function handleRequest(request,env,{fetcher=fetch,cache=globalThis.caches?.default}={}){
 const origin=request.headers.get('Origin'),allowed=env.ALLOWED_ORIGIN||'https://wendy12345aa.github.io';
 const headers={'Access-Control-Allow-Origin':allowed,'Vary':'Origin','Content-Type':'application/json; charset=utf-8'};
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(origin!==allowed)return reply({error:'Forbidden'},403);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'}});
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(new URL(request.url).pathname!=='/dialogue')return reply({error:'Not found'},404);
 if(Number(request.headers.get('Content-Length')||0)>512)return reply({error:'Too large'},413);
 let context;try{const body=await request.text();if(body.length>512)return reply({error:'Too large'},413);context=normalizeContext(JSON.parse(body));}catch{return reply({error:'Invalid JSON'},400);}
 const key=new Request('https://dialogue-cache.internal/v1/'+contextKey(context));
 const hit=await cache?.match(key);if(hit)return reply(await hit.json());
 // A single Durable Object serializes and enforces a global daily budget across visitors.
 if(!env.BUDGET||!env.GEMINI_API_KEY)return reply({error:'Not configured'},503);
 const budget=env.BUDGET.get(env.BUDGET.idFromName('global'));
 const reserved=await budget.fetch('https://budget/reserve',{method:'POST'});
 if(!reserved.ok)return reply({error:'Daily budget reached'},429);
 try{
  const model=env.GEMINI_MODEL||'gemini-flash-latest';
  const response=await fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{
   method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
   body:JSON.stringify({systemInstruction:{parts:[{text:PERSONA}]},contents:[{parts:[{text:JSON.stringify(context)}]}],generationConfig:{temperature:.8,maxOutputTokens:256,responseMimeType:'application/json'}}),signal:AbortSignal.timeout(10000)
  });
  if(!response.ok)return reply({error:'Generation unavailable'},502);
  const data=await response.json(),raw=data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join('');
  const lines=cleanLines(JSON.parse(raw));if(!lines.length)return reply({error:'No lines'},502);
  const result={lines};await cache?.put(key,new Response(JSON.stringify(result),{headers:{'Content-Type':'application/json','Cache-Control':'public,max-age=2592000'}}));return reply(result);
 }catch{return reply({error:'Generation unavailable'},502);}
}
export default {fetch:handleRequest};
export class DialogueBudget{
 constructor(state,env){this.state=state;this.env=env;}
 async fetch(){return this.state.storage.transaction(async storage=>{
  const day=new Date().toISOString().slice(0,10),previous=await storage.get('budget'),b=previous?.day===day?previous:{day,count:0,last:0};
  const configured=Number(this.env.DAILY_LIMIT??8),limit=Number.isFinite(configured)?Math.max(0,Math.min(20,configured)):8;
  if(b.count>=limit||Date.now()-b.last<60000)return new Response('',{status:429});
  b.count++;b.last=Date.now();await storage.put('budget',b);return new Response('ok');
 });}
}
