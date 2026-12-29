import assert from 'node:assert/strict';
import {capture,parseSave,replace,vault,newCode} from '../save-data.js';
const data=new Map(),store={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k)};
const p='violet-companion-progress-v1';
store.setItem(p,JSON.stringify({bond:12,memories:[]}));
store.setItem('other','private');
const a=capture(store);
assert(!a.data.other);
store.setItem('violet-letters-v1',JSON.stringify({letters:[]}));
replace(store,a);assert.equal(data.size,2);
assert.throws(()=>parseSave(JSON.stringify({...a,data:{...a.data,other:'bad'}})));
if(process.argv.includes('--remote')){
 const request=globalThis.fetch;
 globalThis.fetch=(url,opts)=>request(url,{...opts,headers:{...opts.headers,Origin:'https://wendy12345aa.github.io'}});
 const code=newCode(),client=await vault(code),second=await vault(code);
 a.data['violet-letters-v1']=JSON.stringify({letters:[{day:'2026-12-25',body:'花'.repeat(66000)}]});
 const {version}=await client('PUT','0',a);
 try{
  const remote=await second('GET');
  assert(remote.version===version&&JSON.stringify(a)===JSON.stringify(remote.save));
  await assert.rejects(()=>second('PUT','0',a),/另一台/);
 }finally{await client('DELETE',version);}
 console.log('Encrypted multi-chunk round trip, stale write protection and removal OK');
}
console.log('Save validation and restore OK');
