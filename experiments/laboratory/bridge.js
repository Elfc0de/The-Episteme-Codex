(()=>{
 if(parent===window)return;
 const localFile=location.protocol==='file:';
 const origin=localFile||location.origin==='null'?'*':location.origin;
 const allowedOrigin=value=>localFile?(value==='null'||value==='file://'):location.origin==='null'||value===location.origin;
 let connected=false,signature='';
 function send(payload){parent.postMessage({channel:'episteme-8e',kind:'laboratory',...payload},origin)}
 function publish(type){
  if(!connected)return;
  if(type==='focus'||type==='rotation'){send({type:'config',config:{...Store.state.config}});return;}
  const snapshot=EpistemeBoard.snapshot();
  const sig=JSON.stringify(snapshot.relations);
  let evidence=null;
  if(signature!==sig){signature=sig;evidence=EpistemeBoard.evidence()}
  send({type:'snapshot',event:type,snapshot,evidence,flags:EpistemeBoard.flags(),complete:EpistemeBoard.isComplete()});
 }
 addEventListener('message',e=>{
  if(e.source!==parent||e.data?.channel!=='episteme-8e'||e.data.type!=='init'||e.data.kind!=='laboratory'||!allowedOrigin(e.origin))return;
  connected=false;signature='';EpistemeBoard.connect(e.data.saved,e.data.imports||[]);connected=true;publish('restore');
 });
 EpistemeBoard.onChange(publish);
})();
