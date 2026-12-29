import {capture,parseSave,replace,describe,vault,newCode} from './save-data.js?rev=inner';
const $=id=>document.getElementById(id);
const linkKey='violet-sync-device';
function history(entry){
 return new Promise((ok,fail)=>{
  const open=indexedDB.open('violet-garden-history',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('saves',{autoIncrement:true});
  open.onerror=()=>fail(open.error);
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('saves','readwrite'),s=tx.objectStore('saves');
   if(entry)s.add(entry);
   const all=s.getAll(),keys=s.getAllKeys();
   keys.onsuccess=()=>{
    let automatic=0,manual=0;
    for(let i=all.result.length-1;i>=0;i--){
     const n=all.result[i].before?++manual:++automatic;
     if(n>(all.result[i].before?3:5))s.delete(keys.result[i]);
    }
   };
   tx.oncomplete=()=>{db.close();ok(all.result.reverse());};
   tx.onabort=()=>{db.close();fail(tx.error);};
  };
 });
}
export function mountSaves(storage,flush,enter,leave,freeze){
 const panel=$('save-panel'),msg=$('save-note'),code=$('save-code'),slot=$('save-slots');
 let busy=false,link=null,paused=false,records=[],restoring=false;
 try{link=JSON.parse(storage.getItem(linkKey));}catch{}
 function current(){flush();return capture(storage);}
 function say(text){msg.textContent=text;}
 function state(){
  $('save-link').textContent=link?(paused?'同步暂停':'已连接 · '+new Date(link.at).toLocaleString()):'仅本机';
  $('save-open').textContent=paused?'存档 · 请核对版本':'存档与同步';
  for(const id of ['push','pull','show','disconnect','delete'])$('save-'+id).hidden=!link;
  for(const id of ['create','join'])$('save-'+id).hidden=!!link;
  code.readOnly=!!link;
 }
 function pair(value){
  if(value)storage.setItem(linkKey,JSON.stringify(value));else storage.removeItem(linkKey);
  link=value;paused=false;code.value='';code.type='password';state();
 }
 async function run(action){
  if(busy||restoring)return;
  busy=true;panel.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{await action();}catch(e){say(e.message||'操作失败，请先导出本机存档。');}
  finally{busy=false;panel.querySelectorAll('button').forEach(b=>b.disabled=false);state();}
 }
 async function list(){
  records=await history();slot.replaceChildren();
  for(const {before,save} of records)slot.add(new Option((before?'恢复前 · ':'自动 · ')+describe(save)));
  if(!records.length)slot.add(new Option('尚无备份'));
 }
 async function restore(save,connection=null){
  const local=current();
  if(!confirm('当前：'+describe(local)+'\n载入：'+describe(save)+'\n将备份并替换本机进度，随后刷新。'+(link&&!connection?'本次恢复会断开云同步。':'')+'继续吗？'))return;
  await history({save:local,before:true});
  replace(storage,save);
  try{pair(connection);}catch(err){replace(storage,local);throw err;}
  restoring=true;freeze();location.reload();
 }
 async function push(create=false,manual=false){
  const token=create?newCode():link.code;
  const request=await vault(token);
  let rev=create?'0':link.version;
  try{
   if(paused&&manual){
    const remote=await request('GET');
    if(!confirm('云端：'+describe(remote.save)+'\n本机：'+describe(current())+'\n将备份云端版本到本机，再用本机覆盖云端。继续吗？'))return;
    await history({save:remote.save,before:true});rev=remote.version;
   }
   const result=await request('PUT',rev,current());
   pair({code:token,version:result.version,at:Date.now()});
   if(create){code.type='text';code.value=token;code.select();}
   say(create?'已创建。请妥善保存配对码，另一台设备粘贴后连接。':'本机进度已上传。');
  }catch(err){if(!create)paused=true;throw err;}
 }
 function action(id,fn){$('save-'+id).onclick=()=>run(fn);}
 $('save-open').onclick=()=>{
  enter();panel.showModal();state();
  if(!paused)say('本机备份与导出文件包含私人信件，请妥善保管。');
  run(list);
 };
 panel.onclose=()=>{code.value='';code.type='password';leave();};
 panel.oncancel=e=>{if(busy)e.preventDefault();};
 $('save-close').onclick=()=>panel.close();
 action('export',()=>{
  const save=current(),a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(save)],{type:'application/json'}));
  a.download='violet-'+save.at.replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  say('已请求下载 · '+describe(save));
 });
 $('save-import').onclick=()=>$('save-file').click();
 $('save-file').onchange=e=>run(async()=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  if(file.size>6000000)throw Error('文件过大');
  await restore(parseSave(await file.text()));
 });
 action('restore',()=>{const r=records[slot.selectedIndex];if(r)return restore(r.save);});
 action('create',()=>push(true));
 action('push',()=>push(false,true));
 async function pull(){
  const token=link?.code||code.value.trim().toLowerCase();
  const request=await vault(token),{save,version}=await request('GET');
  await restore(save,{code:token,version,at:Date.now()});
 }
 action('pull',pull);action('join',pull);
 action('show',()=>{code.type=code.value?'password':'text';code.value=code.value?'':link.code;code.select();});
 action('disconnect',()=>{if(confirm('断开本机同步？云端保留，请先记下配对码。')){pair(null);say('已断开');}});
 action('delete',async()=>{
  if(!confirm('永久删除云端存档？其他设备也将失去此云端版本。本机游戏进度保留。'))return;
  await (await vault(link.code))('DELETE',link.version);pair(null);say('已删除云端存档');
 });
 function backup(){
  if(!storage||restoring||busy)return;
  try{history({save:current(),before:false}).catch(()=>say('自动备份不可用，请手动导出。'));}catch{say('自动备份失败，请检查存储空间。');}
 }
 async function checkRemote(){
  if(!link||paused||busy||restoring||document.hidden)return;
  const previous=link;
  try{
   const remote=await (await vault(link.code))('GET');
   if(link===previous&&!busy&&remote.version!==link.version){
    paused=true;say('发现另一台设备的进度：'+describe(remote.save)+'。请载入云端，或选择上传本机。');state();
   }
  }catch{if(link===previous)say('暂时无法核对云端，请检查网络或配对码。');}
 }
 state();setTimeout(backup,5000);setTimeout(checkRemote,1500);
 document.addEventListener('visibilitychange',checkRemote);
 setInterval(()=>{if(!document.hidden)backup();},600000);
 setInterval(()=>{if(link&&!paused&&!document.hidden&&!panel.open)run(()=>push());},120000);
 window.addEventListener('storage',e=>{if(e.key===linkKey&&link){paused=true;state();say('同步设置在另一标签页发生变化，请刷新页面。');}});
}
