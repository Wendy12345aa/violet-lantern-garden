export function photoFilename(season,date=new Date()){return `violet-${season}-${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}${String(date.getDate()).padStart(2,'0')}-${String(date.getHours()).padStart(2,'0')}${String(date.getMinutes()).padStart(2,'0')}${String(date.getSeconds()).padStart(2,'0')}.png`;}
// Call captureFrame synchronously after renderer.render so the WebGL buffer is still valid.
export function createPhotoCapture(canvas,compose=x=>x){let pending=null;
 return {
  request(){if(pending)return Promise.reject(Error('Already saving'));return new Promise((resolve,reject)=>pending={resolve,reject});},
  captureFrame(){if(!pending)return;const job=pending;pending=null;try{compose(canvas).toBlob(blob=>blob?job.resolve(blob):job.reject(Error('Empty image')),'image/png');}catch(error){job.reject(error);}},
  cancel(){if(pending){pending.reject(Error('Cancelled'));pending=null;}}
 };
}
