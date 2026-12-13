/* Twine owns the save; the standalone experience stays isolated in its document. */
(()=>{
 if(parent===window)return;
 const localFile=location.protocol==='file:';
 const origin=localFile||location.origin==='null'?'*':location.origin;
 const allowedOrigin=value=>localFile?(value==='null'||value==='file://'):location.origin==='null'||value===location.origin;
 function send(payload){parent.postMessage({channel:'episteme-8e',kind:'testimonium',...payload},origin)}
 addEventListener('message',e=>{
  if(e.source!==parent||e.data?.channel!=='episteme-8e'||e.data.type!=='init'||e.data.kind!=='testimonium'||!allowedOrigin(e.origin))return;
  EpistemeTestimonium.connect(e.data.saved,(snapshot,type)=>{
   let preview=null;
   if(type==='declare'){
    const r=snapshot.records.find(r=>r.shot.number===active?.shot.number);
    if(r?.witness&&r.claim)try{preview={number:r.shot.number,mine:EpistemeTestimonium.preview(r.shot.number,false),witness:EpistemeTestimonium.preview(r.shot.number,true)};}catch(err){console.warn('Testimonium preview unavailable',err);}
   }
   send({type,snapshot,preview});
  });
 });
})();
