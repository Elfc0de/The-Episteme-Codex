'use strict';
/* DEV-09 · Bridge προς το παιχνίδι (SugarCube). Ίδιο μοτίβο με το bridge.js του εργαστηρίου 8e: postMessage, έλεγχος πηγής και προέλευσης,
   καμία πρόσβαση στο DOM του γονέα. Κανάλι 'episteme-8f', kind 'tabula'.
   Γονέας → σταθμός:  {channel,type:'init',kind:'tabula',saved}           (saved = cases.case1.eightE.motus ή null)
   Σταθμός → γονέας:  {channel,kind:'tabula',type:'snapshot',event,snapshot,evidence,complete,completeA,completeB}
   Το `evidence` είναι λίστα καρτών (μόνο όσες έχουν ολοκληρωθεί)· ο γονέας κάνει C.collect μόνο για όσες λείπουν. */
function createBridge(env){
 const {station,parent,self,location}=env;
 if(!parent||parent===self)return null;
 const localFile=location.protocol==='file:';
 const origin=localFile||location.origin==='null'?'*':location.origin;
 const allowedOrigin=value=>localFile?(value==='null'||value==='file://'):location.origin==='null'||value===location.origin;
 let connected=false;
 const send=payload=>parent.postMessage({channel:'episteme-8f',kind:'tabula',...payload},origin);
 function publish(type){
  if(!connected)return;
  const d=station.derive();
  send({type:'snapshot',event:type,snapshot:station.snapshot(),evidence:station.evidence(),complete:d.complete,completeA:d.completeA,completeB:d.completeB});
 }
 function onMessage(e){
  if(e.source!==parent||!e.data||e.data.channel!=='episteme-8f'||e.data.type!=='init'||e.data.kind!=='tabula'||!allowedOrigin(e.origin))return;
  connected=false;station.connect(e.data.saved==null?null:e.data.saved);connected=true;publish('restore');
 }
 self.addEventListener('message',onMessage);
 const off=station.onChange(publish);
 return {publish,onMessage,close(){self.removeEventListener('message',onMessage);off()}};
}
if(typeof module!=='undefined')module.exports={createBridge};
