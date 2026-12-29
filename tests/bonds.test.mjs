import assert from 'node:assert/strict';
import {bindBonds,together,stamp} from '../bonds.js';
assert.deepEqual(together('2026-12-28','2027-01-03'),{days:7,title:'同行 7 天'});
assert.equal(together('2024-02-29','2025-02-28').title,'相识 1 周年');
assert.equal(together('2025-03-09','2025-03-10').days,2);
const nodes={};
function element(tag){return {tag,children:[],append(n){this.children.push(n);},replaceChildren(){this.children=[];}};}
globalThis.document={getElementById:id=>nodes[id]??=element(id),createElement:element};
let saved,calls=0;
const store={getItem:()=>saved,setItem:(_,v)=>saved=v};
const then=new Date();then.setDate(then.getDate()-6);
const progress={snapshot:()=>({bond:25,stage:'亲近',memories:[{at:+then}]})};
const init=()=>bindBonds(store,progress,{enrich:s=>s},'https://example.test/dialogue',()=>({place:'lake'}));
globalThis.fetch=async(url,init)=>{
 calls++;assert.equal(url.pathname,'/chat');assert.deepEqual(JSON.parse(init.body).history,[]);
 return {ok:true,json:async()=>({reply:'窗边的花开了。'})};
};
init().render();
assert.equal(nodes['bond-stories'].children.filter(n=>n.tag==='details').length,3);
await Promise.all([nodes['mail-send'].onclick(),nodes['mail-send'].onclick()]);
init().render();await nodes['mail-send'].onclick();
assert.equal(calls,1);assert.equal(JSON.parse(saved).cards.length,1);
assert.equal(JSON.parse(saved).letters[0].kind,'AI 来信');
saved=JSON.stringify({start:stamp(then)});globalThis.fetch=async()=>({ok:false});
init().render();await nodes['mail-send'].onclick();
assert.equal(JSON.parse(saved).letters[0].kind,'本地信笺');
console.log('Bond chapters, dates, archives, one request and fallback OK');
