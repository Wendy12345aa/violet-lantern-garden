export function bindBook(dialog){
 const get=id=>document.getElementById(id);
 const pages=[...dialog.querySelectorAll('.leaf')];
 const narrow=matchMedia('(max-width:760px)');
 const step=()=>narrow.matches?1:2;
 let current=0,start;
 const tabs=['日常','私藏','回忆','相处','背包','花谱','羁绊','来信','心事','日记'].map((name,i)=>{
  const button=document.createElement('button');
  button.textContent=name;
  button.onclick=()=>turn(i);
  get('book-marks').append(button);return button;
 });
 const reset=[];
 for(const [id,size] of [['life-log',4],['keepsake-list',3],['memory-list',3]]){
  const list=get(id),nav=document.createElement('div');
  nav.className='older';
  nav.innerHTML='<button>上一组</button><span></span><button>下一组</button>';
  list.after(nav);
  const [back,count,next]=nav.children;
  let group=0;
  function slice(n){
   const rows=[...list.children],last=Math.max(0,Math.ceil(rows.length/size)-1);
   group=Math.max(0,Math.min(last,n));
   rows.forEach((row,i)=>row.hidden=Math.floor(i/size)!==group);
   nav.hidden=!last;back.disabled=!group;next.disabled=group===last;
   count.textContent=(group+1)+' / '+(last+1);
  }
  back.onclick=()=>slice(group-1);next.onclick=()=>slice(group+1);
  new MutationObserver(()=>slice(group)).observe(list,{childList:true});
  reset.push(()=>slice(0));
 }
 function turn(index,animate=true){
  const n=step(),old=current-current%n;
  current=Math.min(pages.length-1,Math.max(0,index));
  const first=current-current%n;
  pages.forEach((page,i)=>{
   page.hidden=i<first||i>=first+n;
   tabs[i].setAttribute('aria-current',page.hidden?'false':'page');
   if(!page.hidden){
    page.querySelector('.leaf-body').scrollTop=0;
    page.getAnimations().forEach(a=>a.cancel());
    if(animate&&old!==first&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
     const forward=first>old;
     if(n===1||i===first+(forward?1:0)){
      page.style.transformOrigin=forward?'left center':'right center';
      page.animate([{transform:'rotateY('+(forward?-58:58)+'deg)',filter:'brightness(.86)'},{transform:'rotateY(0)',filter:'brightness(1)'}],{duration:320,easing:'ease-out'});
     }
    }
   }
  });
  get('page-back').disabled=first===0;
  get('page-next').disabled=first+n>=pages.length;
  get('folio').textContent=(n===1?first+1:(first+1)+' — '+(first+2))+' / '+pages.length;
 }
 function move(dir){turn(current-current%step()+dir*step());}
 get('page-back').onclick=()=>move(-1);get('page-next').onclick=()=>move(1);
 narrow.addEventListener('change',()=>turn(current,false));
 dialog.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}
 });
 const spread=get('spread');
 spread.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
 spread.addEventListener('touchend',e=>{
  if(!start)return;
  const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
  start=null;
  if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))move(dx<0?1:-1);
 },{passive:true});
 return {open(id){reset.forEach(fn=>fn());turn(pages.findIndex(p=>p.dataset.leaf===id),false);}};
}
