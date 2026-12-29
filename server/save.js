const origin='https://wendy12345aa.github.io',limit=4000000;
export default {async fetch(req,env){
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, If-Match, Content-Type','Access-Control-Allow-Methods':'GET, PUT, DELETE, OPTIONS','Access-Control-Expose-Headers':'X-Revision','Cache-Control':'no-store'};
 if(new URL(req.url).pathname!=='/save'||req.headers.get('Origin')!==origin)return new Response(null,{status:403});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 const id=req.headers.get('Authorization');
 if(!/^Bearer [0-9a-f]{64}$/.test(id))return new Response(null,{status:401,headers});
 if(req.method==='PUT'&&!(Number(req.headers.get('Content-Length'))>28&&Number(req.headers.get('Content-Length'))<=limit))return new Response(null,{status:413,headers});
 const obj=env.VAULT.get(env.VAULT.idFromName(id));
 const result=await obj.fetch(req);
 headers['X-Revision']=result.headers.get('X-Revision')||'0';
 return new Response(result.body,{status:result.status,headers});
}};
export class SaveVault{
 constructor(ctx){this.store=ctx.storage;}
 async fetch(req){
  const body=req.method==='PUT'?new Uint8Array(await req.arrayBuffer()):null;
  if(body&&(body.length>limit||body.length<29))return new Response(null,{status:413});
  const s=this.store;
  return s.transaction(async tx=>{
   const meta=await tx.get('meta');
   const rev=meta?.rev||'0';
   const response=(status,data=null,v=rev)=>new Response(data,{status,headers:{'X-Revision':v}});
   if(req.method==='GET'){
    if(!meta)return response(404);
    const pieces=await tx.list({prefix:'piece:'});
    return response(200,new Blob([...pieces.values()]));
   }
   if(req.headers.get('If-Match')!==rev)return response(409);
   if(!body&&req.method!=='DELETE')return response(405);
   for(let i=0;i<(meta?.count||0);i++)await tx.delete('piece:'+String(i).padStart(3,'0'));
   if(!body){await tx.delete('meta');await tx.deleteAlarm();return response(204,null,'0');}
   const next=crypto.randomUUID();
   let count=0;
   for(let i=0;i<body.length;i+=96000)await tx.put('piece:'+String(count++).padStart(3,'0'),body.slice(i,i+96000));
   await tx.put('meta',{rev:next,count});await tx.setAlarm(Date.now()+180*86400000);
   return response(204,null,next);
  });
 }
 async alarm(){await this.store.deleteAll();}
}
