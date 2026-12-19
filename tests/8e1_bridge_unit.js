/* Protocol regression: local-file serialization vs HTTP, actual bridge scripts in isolated VM.
   Not a real file:// browser test. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
for(const loc of [{protocol:'file:',origin:'file://',event:'null',target:'*'},{protocol:'file:',origin:'null',event:'file://',target:'*'},{protocol:'https:',origin:'https://example.test',event:'https://example.test',target:'https://example.test'}]){
 let listener,connected=0,sent=[];const parent={postMessage:(payload,target)=>sent.push({payload,target})};
 const c={location:loc,parent,window:{},addEventListener:(type,fn)=>listener=fn,console:{warn:()=>{}},active:{shot:{number:1}},EpistemeTestimonium:{connect:(saved,fn)=>{connected++;fn({records:[{shot:{number:1},witness:{},claim:'uncertain'}],lantern:true},'declare')},preview:()=>{throw Error('preview failure')}}};
 vm.runInNewContext(fs.readFileSync('experiments/testimonium/bridge.js','utf8'),c);
 const data={channel:'episteme-8e',type:'init',kind:'testimonium'};
 listener({source:{},origin:loc.event,data});listener({source:parent,origin:'https://other.test',data});assert.equal(connected,0);
 listener({source:parent,origin:loc.event,data});assert.equal(connected,1);assert.equal(sent[0].target,loc.target);assert.equal(sent[0].payload.snapshot.lantern,true);
 let root,play=[],nextId,handler,init;
 function h(tag,cls,text){return {tag,cls,text,hidden:false,isConnected:true,appendChild(){},setAttribute(){},addEventListener(t,fn){this[t]=fn},contentWindow:{postMessage:(p,o)=>init={p,o}}};}
 const case1={evidence:[]};let state={codex:{cases:{case1}}};
 const setup={Codex:{logActivity(){},collect(){},recordEntry(){},applyFresh(){}},UI:{h},Discovery:{refresh(){}}};
 const host={setup,State:{variables:state},location:loc,document:{fullscreenElement:null},Engine:{play:p=>play.push(p)},Macro:{add(){}},window:{addEventListener:(t,fn)=>handler=fn},URLSearchParams,setTimeout};
 // Keep actual frame reference to test source validation and parent init.
 let frame,button;setup.UI.h=(...args)=>{let e=h(...args);if(args[0]==='iframe')frame=e;if(args[0]==='button'&&args[2]==='Στο εργαστήριο παρατήρησης')button=e;return e};
 vm.runInNewContext(fs.readFileSync('src/js/56_eight_e.js','utf8'),host);
 root=setup.EightE.mount('testimonium');frame.load();assert.equal(init.o,loc.target);assert.equal(button.hidden,true);
 const snapshot={records:[{shot:{number:1,feature:'lantern'},witness:{outcome:'disagreement'},claim:'uncertain'}],ground:true,lantern:true};
 handler({source:frame.contentWindow,origin:loc.event,data:{channel:'episteme-8e',kind:'testimonium',type:'declare',snapshot}});assert.equal(button.hidden,false);
 handler({source:frame.contentWindow,origin:loc.event,data:{channel:'episteme-8e',kind:'testimonium',type:'finish',snapshot}});assert.equal(play[0],'Case1_Night');
 console.log('PASS',loc.protocol,loc.origin,loc.event);
}
for(const loc of [{protocol:'file:',origin:'file://',event:'null',target:'*'},{protocol:'https:',origin:'https://example.test',event:'https://example.test',target:'https://example.test'}]){
 let listener,connected=0,sent=[];const parent={postMessage:(payload,target)=>sent.push({payload,target})};
 const c={location:loc,parent,window:{},addEventListener:(type,fn)=>listener=fn,EpistemeBoard:{onChange(){},connect(){connected++},snapshot:()=>({relations:[]}),evidence:()=>[],flags:()=>[],isComplete:()=>false}};
 vm.runInNewContext(fs.readFileSync('experiments/laboratory/bridge.js','utf8'),c);
 const data={channel:'episteme-8e',type:'init',kind:'laboratory',imports:[]};
 listener({source:{},origin:loc.event,data});listener({source:parent,origin:'https://other.test',data});assert.equal(connected,0);
 listener({source:parent,origin:loc.event,data});assert.equal(connected,1);assert.equal(sent[0].target,loc.target);assert.equal(sent[0].payload.type,'snapshot');console.log('PASS laboratory',loc.protocol);
}
// DEV-11.4: existing completion gate announces navigation without changing passage.
{
 let handler,frame,button,scrolls=0,played=[],rect={top:-120,bottom:-76};
 const case1={evidence:[]};
 const h=(tag,cls,label)=>{
  const classes=new Set();const e={tag,cls,label,hidden:false,isConnected:true,appendChild(){},insertBefore(){},setAttribute(){},addEventListener(){},classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k),contains:k=>classes.has(k)},getBoundingClientRect:()=>rect,scrollIntoView:()=>scrolls++,contentWindow:{postMessage(){}}};
  if(tag==='iframe')frame=e;if(tag==='button'&&label==='Στο Τραπέζι Πειραμάτων')button=e;return e;
 };
 const C={logActivity(){},collect(id){if(!case1.evidence.includes(id))case1.evidence.push(id)},hasEvidence:id=>case1.evidence.includes(id),applyFresh(){}};
 const host={setup:{Codex:C,UI:{h},Discovery:{refresh(){}}},State:{variables:{codex:{cases:{case1}}}},location:{protocol:'https:',origin:'https://example.test',search:''},document:{fullscreenElement:null},Engine:{play:p=>played.push(p)},Macro:{add(){}},window:{innerHeight:720,addEventListener:(t,fn)=>handler=fn},URLSearchParams,setTimeout};
 vm.runInNewContext(fs.readFileSync('src/js/56_eight_e.js','utf8'),host);
 host.setup.EightE.mount('laboratory');assert(button.hidden);assert(!button.classList.contains('ep114-next-ready'));
 const message=(complete,event,source=frame.contentWindow)=>handler({source,origin:'https://example.test',data:{channel:'episteme-8e',kind:'laboratory',type:'snapshot',event,complete,flags:[],snapshot:{relations:complete?[{gate:'P1',ok:true,order:1,text:'P1'},{gate:'P3',ok:true,order:2,text:'P3'}]:[],events:[],serial:0}}});
 message(true,'attempt',{});assert(button.hidden);assert.equal(scrolls,0);
 message(true,'attempt');assert(!button.hidden);assert(button.classList.contains('ep114-next-ready'));assert.equal(scrolls,1);assert.deepEqual(played,[]);
 message(true,'attempt');assert.equal(scrolls,1);
 message(false,'withdraw');assert(button.hidden);assert(!button.classList.contains('ep114-next-ready'));
 rect={top:100,bottom:144};message(true,'attempt');assert.equal(scrolls,1);
 message(false,'withdraw');rect={top:-100,bottom:-56};message(true,'restore');assert.equal(scrolls,1);assert(button.classList.contains('ep114-next-ready'));
 message(false,'withdraw');host.document.fullscreenElement=frame;message(true,'attempt');assert.equal(scrolls,1);
 host.document.fullscreenElement=null;case1.evidence.push('ev_c1_nights');message(true,'attempt');assert(!button.classList.contains('ep114-next-ready'));assert(!button.hidden);
 button.onclick();assert.deepEqual(played,['Case1_Table']);
 console.log('PASS DEV-11.4 completion cue: fresh unlock, no early show, visible/offscreen, restore, withdrawal, fullscreen, no automatic transition');
}
