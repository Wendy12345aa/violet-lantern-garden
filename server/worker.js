import {normalizeContext,contextKey,cleanLines} from '../companion-dialogue.js';
const PERSONA='你是紫灯，住在花海的温柔少女，含蓄、安静，喜欢花、灯火和陪伴。根据场景写8句不同的中文短台词，每句8至24字。自然、不卖萌、不说教、不自称AI，不描述不存在的事件。只返回JSON字符串数组。';
export async function handleRequest(request,env,{fetcher=fetch,cache=globalThis.caches?.default}={}){
 if(request.method==='GET'&&new URL(request.url).pathname==='/health')return Response.json({ok:true});
 const origin=request.headers.get('Origin'),allowed=env.ALLOWED_ORIGIN||'https://wendy12345aa.github.io';
 const headers={'Access-Control-Allow-Origin':allowed,'Vary':'Origin','Content-Type':'application/json; charset=utf-8'};
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(origin!==allowed)return reply({error:'Forbidden'},403);
 // Read-only credential/model check: no generation, no upstream response bodies exposed.
 if(request.method==='GET'&&new URL(request.url).pathname==='/status'){
  if(!env.GEMINI_API_KEY)return reply({configured:false},503);
  try{const r=await fetcher('https://generativelanguage.googleapis.com/v1beta/models',{headers:{'x-goog-api-key':env.GEMINI_API_KEY},signal:AbortSignal.timeout(10000)});
   if(!r.ok)return reply({configured:true,googleStatus:r.status},502);
   const data=await r.json();return reply({configured:true,googleStatus:r.status,models:(data.models||[]).filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>m.name).filter(n=>/flash/.test(n)).slice(0,20)});
  }catch{return reply({configured:true,error:'Google connection timed out'},502);}
 }
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'}});
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(new URL(request.url).pathname!=='/dialogue')return reply({error:'Not found'},404);
 if(Number(request.headers.get('Content-Length')||0)>512)return reply({error:'Too large'},413);
 let context;try{const body=await request.text();if(body.length>512)return reply({error:'Too large'},413);context=normalizeContext(JSON.parse(body));}catch{return reply({error:'Invalid JSON'},400);}
 const key=new Request(new URL('/__dialogue_cache/v2/'+contextKey(context),request.url));
 const hit=await cache?.match(key);if(hit){const response=reply(await hit.json());response.headers.set('X-Dialogue-Cache','HIT');return response;}
 // A single Durable Object serializes and enforces a global daily budget across visitors.
 if(!env.BUDGET||!env.GEMINI_API_KEY)return reply({error:'Not configured'},503);
 const budget=env.BUDGET.get(env.BUDGET.idFromName('global'));
 const reserved=await budget.fetch('https://budget/reserve',{method:'POST'});
 if(!reserved.ok){const detail=await reserved.json().catch(()=>({error:'Daily budget reached'}));const response=reply(detail,429);if(detail.retryAfter)response.headers.set('Retry-After',String(detail.retryAfter));return response;}
 try{
  const model=env.GEMINI_MODEL||'gemini-3.5-flash-lite';
  const response=await fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{
   method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
   body:JSON.stringify({systemInstruction:{parts:[{text:PERSONA}]},contents:[{parts:[{text:JSON.stringify(context)}]}],generationConfig:{temperature:.8,maxOutputTokens:512,responseMimeType:'application/json',...(model==='gemini-2.5-flash-lite'?{thinkingConfig:{thinkingBudget:0}}:{})}}),signal:AbortSignal.timeout(25000)
  });
  if(!response.ok)return reply({error:'Generation unavailable',upstreamStatus:response.status},502);
  const data=await response.json(),raw=data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join('');
  if(!raw)return reply({error:'No text generated'},502);
  let parsed;try{parsed=JSON.parse(raw);}catch{return reply({error:'Incomplete output'},502);}
  const lines=cleanLines(parsed);if(!lines.length)return reply({error:'No lines'},502);
  const result={lines};await cache?.put(key,new Response(JSON.stringify(result),{headers:{'Content-Type':'application/json','Cache-Control':'public,max-age=2592000'}}));const output=reply(result);output.headers.set('X-Dialogue-Cache','MISS');return output;
 }catch(error){return reply({error:error?.name==='TimeoutError'?'Generation timed out':'Generation unavailable'},502);}
}
export default {fetch:handleRequest};
export class DialogueBudget{
 constructor(state,env){this.state=state;this.env=env;}
 async fetch(){return this.state.storage.transaction(async storage=>{
  const day=new Date().toISOString().slice(0,10),previous=await storage.get('budget'),b=previous?.day===day?previous:{day,count:0,last:0};
  const configured=Number(this.env.DAILY_LIMIT??20),limit=Number.isFinite(configured)?Math.max(0,Math.min(20,configured)):20;
  if(b.count>=limit)return Response.json({error:limit===0?'disabled':'daily_limit'},{status:429});
  if(Date.now()-b.last<60000)return Response.json({error:'cooldown',retryAfter:Math.ceil((60000-(Date.now()-b.last))/1000)},{status:429});
  b.count++;b.last=Date.now();await storage.put('budget',b);return new Response('ok');
 });}
}
