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
