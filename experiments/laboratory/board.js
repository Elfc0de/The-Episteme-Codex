'use strict';
(()=>{
const $=id=>document.getElementById(id);
function extraTests(){
 const results=[];
 function check(id,test){
  try{results.push([id,Boolean(test())])}catch(e){results.push([id,false,e.message])}
 }
 const make=(id,rotation,lens=0,observer='Εγώ')=>Engine.record({target:'sky',rotation,lens,focus:62},observer,'scope',false,id);
 const a=make(1,91),b=make(2,89.7,0,'Β'),both=[0,1,2,3,4,5];
 check('Ανοχή',()=>Engine.evaluate(a,b,[both,both],'observer','fixed').ok);
 check('Ετικέτα',()=>Engine.evaluate(a,b,[both,both],'lens','fixed').code==='E_LABEL');
 check('Συνθήκες',()=>Engine.evaluate(a,make(3,120,1),[[],[]],'lens','fixed').code==='E_DIFF');
 check('Πέντε οικογένειες',()=>{
  let seen={};
  for(const [factor,relation,key] of [['observer','fixed','source'],['rotation','shift','g0'],['rotation','fixed','p0'],['lens','fixed','p0'],['lens','visibility','g0']]){
   const entry={factor,relation,pickKeys:[[key],[]],ok:true};
   const msg=Feedback.level1(entry,seen);
   if(!msg?.first||Feedback.level1({...entry,duplicate:true},seen))return false;
   seen=Feedback.markSeen(seen,msg.family);
   if(Feedback.level1(entry,seen).first)return false
  }
  return Object.keys(seen).length===5
 });
 check('Υπενθύμιση',()=>{
  const failure={type:'attempt',ok:false,plateIds:[1,2],factor:'observer',relation:'shift'};
  let hs=Hints.initial(),count=0;
  for(let i=0;i<8;i++){
   const next=Hints.step(hs,failure);hs=next.state;
   if(next.fire){if(i!==2)return false;count++}
  }
  return count===1
 });
 check('Βοήθεια',()=>Hints.helpFor({plates:[a,b],slotIds:[1,2],relations:[]}).kind==='H_NONE');
 check('Φίλτρα',()=>TeacherView.applyFilter([{type:'incomplete'},{type:'hint'}],'failed').length===1);
 return results
}
if(new URLSearchParams(location.search).get('selftest')==='1'){
 document.body.replaceChildren();document.body.className="testing";
 const output=document.createElement('main');document.body.append(output);
 output.textContent='Αυτοέλεγχος μηχανής…';
 setTimeout(()=>{
  output.textContent='Αυτοέλεγχος μηχανής';
  for(const [id,ok,error] of Engine.selftest().concat(extraTests())){
   const p=document.createElement('p');p.textContent=id+' · '+(ok?'πέρασε':'απέτυχε')+' '+(error||'');output.append(p)
  }
 },20);return
}
const {LABELS,marks,targets,OPTIONS}=Engine;
const {plate,current,describe}=Store;
const state=()=>Store.state;
const views=[...document.querySelectorAll('.view')],tabs=[...document.querySelectorAll('nav button')];
const sides=[...document.querySelectorAll('article')],letters=['Α','Β'];
let view=0,waiting=null,prior;
function el(tag,parent,text,cls){
 const node=document.createElement(tag);if(cls)node.className=cls;
 if(text!==undefined)node.textContent=text;parent.append(node);return node
}
function button(parent,text,action,cls){
 const b=el('button',parent,text,cls);b.onclick=action;return b
}
function press(b,on){b.setAttribute('aria-pressed',String(on))}
function popup(){
 menuId=null;prior=document.activeElement;$('panel').replaceChildren();$('shade').hidden=false;
 for(const n of [document.querySelector('header'),...views])n.setAttribute('aria-hidden','true');
 $('close').focus();return $('panel')
}
function close(){
 $('shade').hidden=true;
 for(const n of [document.querySelector('header'),...views])n.removeAttribute('aria-hidden');
 prior?.focus({preventScroll:true})
}
$('close').onclick=close;
$('shade').onclick=e=>{if(e.target===$('shade'))close()};
$('popup').onkeydown=e=>{
 if(e.key==='Escape')close();
 if(e.key!=='Tab')return;
 const all=$('popup').querySelectorAll('button,textarea'),first=all[0],last=all[all.length-1];
 if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
};
function badges(){
 $('new').textContent=state().unread||'';$('links').textContent=state().newLinks||'';
 $('complete').hidden=!EpistemeBoard.isComplete()
}
function show(index){
 view=index;waiting=null;
 views.forEach((v,i)=>{v.hidden=i!==index;press(tabs[i],i===index)});
 if(index===0)Instrument.sync();
 if(index===1){state().unread=0;table()}
 if(index===2){state().newLinks=0;board()}
 if(index===3)journal();
 Store.emit('view');badges()
}
tabs.forEach((b,i)=>b.onclick=()=>show(i));
function ring(canvas,p,picks,focus=-1){
 const g=canvas.getContext('2d'),size=canvas.width;g.setTransform(size/200,0,0,size/200,size/2,size/2);
 g.textAlign='center';g.font='bold 10px Georgia';
 for(const [i,pt] of p.points.entries()){
  if(!picks.includes(i)&&i!==focus)continue;
  const {x,y}=pt;
  g.beginPath();g.arc(x,y,5.4,0,Math.PI*2);g.strokeStyle=i===focus?'#fff':'#ffd786';g.lineWidth=1.1;g.stroke();
  g.fillStyle='#ffebae';g.fillText(i+1,x,y+(i%2?15:-8))
 }
}
function canvasFor(p,size){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 Instrument.viewport(canvas,p);canvas.style.filter='';return canvas
}
function thumbnail(p,picks){
 const c=canvasFor(p,176);ring(c,p,picks);return c.toDataURL('image/jpeg',.84)
}
Store.setThumb(thumbnail);
function picture(host,p,picks=[],large=false){
 const disc=el('div',host,undefined,'disc');
 const c=canvasFor(p,large?680:144);disc.append(c);
 c.setAttribute('aria-label',Store.label(p));
 c.style.filter='blur('+(Instrument.blur(p.focus??62)*(large?Math.max(240,disc.clientWidth):56)/300)+'px)';
 if(picks.length)ring(c,p,picks);
 return disc
}
function title(p){return 'Καταγραφή '+p.id+' · '+targets[p.target]}
function caption(host,p,prefix='',other=null){
 const box=el('span',host,undefined,'plate-data');
 const v=Store.conditions(p),ref=other&&Store.conditions(other);
 function row(keys,start=''){
  const line=el('span',box,start,'plate-line');
  keys.filter(k=>v[k]).forEach((k,i)=>{
   if(i)line.append(document.createTextNode(' · '));
   const changed=ref && v[k]!==ref[k];
   const value=el('span',line,undefined,changed?'varies':'');
   if(changed)el('span',value,'Διαφέρει: ','sr-condition');
   value.append(document.createTextNode(v[k]))
  })
 }
 row(['target'],prefix+'Καταγραφή '+p.id+' · ');
 if(p.imported||p.method==='near'||other&&(other.imported||other.method!==p.method))row(['origin','method']);
 if(p.method!=='near')row(['lens','rotation']);
 row(['observer','sharp']);
 return box
}
function place(id,i,method){
 waiting=null;Store.place(id,i,method);table();
 sides[i].querySelector('button')?.focus({preventScroll:true})
}
function menu(p){
 const panel=popup();el('h2',panel,title(p));el('p',panel,Store.label(p));
 const row=el('div',panel,undefined,'row');
 letters.forEach((letter,i)=>button(row,'Στο '+letter,()=>{close();place(p.id,i,'tap')}));

}
let menuId;
document.addEventListener('keydown',e=>{
 if($('shade').hidden||!menuId)return;
 const i=['a','b','α','β'].indexOf(e.key.toLowerCase());
 if(i>=0){e.preventDefault();close();place(menuId,i%2,'keyboard')}
});
function drawer(){
 const strip=$('strip'),scroll=strip.scrollLeft;strip.replaceChildren();
 $('drawer').classList.toggle('waiting',waiting!==null);
 for(const p of [...state().plates].reverse()){
  if($('filter').value&&p.target!==$('filter').value)continue;
  const b=button(strip,'',()=>{
   if(waiting!==null)place(p.id,waiting,'tap');
   else{menu(p);menuId=p.id}
  },'mini');
  b.onkeydown=e=>{
   const i=['a','b','α','β'].indexOf(e.key.toLowerCase());
   if(i>=0){e.preventDefault();place(p.id,i%2,'keyboard')}
  };
  const i=state().slots.findIndex(s=>s.plateId===p.id);
  const uses=current().filter(r=>r.plateIds.includes(p.id)).length;
  const where=i<0?'':letters[i]+' · ';
  picture(b,p);
  const note=caption(b,p,where);
  if(uses)el('span',note,uses+' σχέσ'+(uses===1?'η':'εις'),'sub');
  b.setAttribute('aria-label',where+Store.label(p)+(uses?' · '+uses+' σχέσεις':''));
  if(p.method==='scope')compass(b,p);
  if(i>=0)b.classList.add('placed')
 }
 strip.scrollLeft=scroll
}
function compass(host,p){
 const c=el('span',host,'','compass');c.style.transform='rotate('+p.rotation+'deg)';
 c.setAttribute('aria-hidden','true')
}
$('filter').onchange=drawer;
function changed(){
 Store.clear();Store.emit('selection');feedback()
}
function updatePicks(i,hover=-1){
 const slot=state().slots[i],p=plate(slot.plateId),layer=sides[i].querySelector('.marks');
 if(!layer)return;
 const g=layer.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,layer.width,layer.height);
 ring(layer,p,slot.picks,hover);
 sides[i].querySelectorAll('.numbers button').forEach((b,k)=>press(b,slot.picks.includes(k)))
}
function renderSide(i){
 const host=sides[i],slot=state().slots[i],p=plate(slot.plateId),overlay=state().overlay;
 host.replaceChildren();host.classList.toggle('inactive',overlay.active!==i);
 if(!p){
  button(host,letters[i]+' · Διάλεξε καταγραφή',()=>{
   waiting=waiting===i?null:i;drawer();$('strip').querySelector('button')?.focus()
  },'blank');return
 }
 const head=el('div',host,undefined,'caption');
 const text=caption(head,p,letters[i]+': ',plate(state().slots[1-i].plateId));
 if(OPTIONS.showFocus&&p.focus!=null)el('span',text,'Εστίαση '+p.focus,'sub');
 if(p.method==='scope')compass(head,p);
 const uses=current().filter(r=>r.plateIds.includes(p.id)).length;
 const info=button(head,'ⓘ',()=>el('p',popup(),Store.label(p)+(uses?' · '+uses+' σχέσεις':'')));info.setAttribute('aria-label',letters[i]+': '+Store.label(p));
 const disc=picture(host,p,[],true);
 if(overlay.on&&overlay.active===i){
  const other=plate(state().slots[1-i].plateId),c=canvasFor(other,680);
  c.className='transparent';c.style.opacity=overlay.mix/100;c.style.filter='blur('+Instrument.blur(other.focus??62)*disc.clientWidth/300+'px)';
  c.setAttribute('aria-label',Store.label(other));disc.append(c)
 }
 if(!p.points.length){
  el('p',host,'Κανένα σημείο στην εικόνα.','noPoints');return
 }
 if(!p.sharp){
  disc.onclick=()=>{state().feedback=Engine.weakText([p]);feedback()};return
 }
 const layer=el('canvas',disc,undefined,'marks');layer.width=layer.height=680;layer.setAttribute('aria-hidden','true');
 const ids=p.points.map((_,j)=>j);
 function select(next){slot.picks=next;changed();updatePicks(i)}
 function toggle(j){select(slot.picks.includes(j)?slot.picks.filter(k=>k!==j):slot.picks.concat(j))}
 disc.onclick=e=>{
  const b=disc.getBoundingClientRect(),scale=b.width/200;
  let best=22,index=-1;
  p.points.forEach((pt,j)=>{
   const d=Math.hypot(e.clientX-b.left-(100+pt.x)*scale,e.clientY-b.top-(100+pt.y)*scale);
   if(d<=best){best=d;index=j}
  });
  if(index!==-1)toggle(index)
 };
 const tools=el('div',host,undefined,'picktools');
 button(tools,'Όλα',()=>select(ids.slice()));button(tools,'Καθαρισμός',()=>select([]));
 button(tools,'Αντιστροφή',()=>select(ids.filter(j=>!slot.picks.includes(j))));
 const nums=el('div',host,undefined,'numbers');
 p.points.forEach((pt,j)=>{
  const b=button(nums,j+1,()=>toggle(j));
  b.setAttribute('aria-label','Θέση '+(j+1)+' στην καταγραφή '+p.id+' · οριζόντια '+Math.round(pt.x)+', κατακόρυφα '+Math.round(-pt.y));
  b.onfocus=()=>updatePicks(i,j);b.onblur=()=>updatePicks(i)
 });
 updatePicks(i)
}
function addMeaning(host,entry,live=false){
 const message=Feedback.level1(entry,state().seen);
 if(!message)return;
 const box=el('section',host,undefined,'explanation');
 const toggle=button(box,'Σημασία και όρια',()=>{
  const opening=body.hidden;
  if(live)state().meaningOpen=opening;
  if(opening)Store.opened(message.family);
  else if(live)Store.emit('collapse');
  display(opening)
 });
 const body=el('div',box,undefined,'bounds');
 for(const [name,value] of [['Δείχνει',message.shows],['Όριο',message.limit]]){
  const line=el('p',body);
  el('strong',line,name+' · ');el('span',line,value)
 }
 function display(open){
  toggle.setAttribute('aria-expanded',String(open));body.hidden=!open
 }
 display(live&&state().meaningOpen)
}
function support(){
 const s=state(),area=$('meaning');
 const entry=s.relations.find(r=>r.id===s.meaning&&!r.withdrawn);
 if(area.dataset.current!==(entry?.id||'')){
  area.replaceChildren();area.dataset.current=entry?.id||'';
  if(entry)addMeaning(area,entry,true)
 }
 const message=s.help||s.hint;
 $('reminder').hidden=!message;
 $('hintText').textContent=message?.text||''
}
$('ask').onclick=()=>{Store.requestHelp();support()};
$('dismiss').onclick=()=>{
 const s=state();
 s.help=null;s.hint=null;
 Store.emit('dismiss');support();$('ask').focus({preventScroll:true})
};
for(const [id,f] of Object.entries(TeacherView.FILTERS)){
 if(f.player||Store.teacher)$('logFilter').add(new Option(f.label,id))
}
$('logFilter').onchange=journal;

function feedback(){
 support();
 const s=state();
 $('feedback').textContent=(s.feedback||'').replace(/Φύλλο (\d+)/g,'Καταγραφή $1');
 if(window.parent!==window&&EpistemeBoard.isComplete())$('feedback').textContent+=($('feedback').textContent?' · ':'')+'Οι απαραίτητες συσχετίσεις ολοκληρώθηκαν. Συνέχισε από το «Στο Τραπέζι Πειραμάτων» πάνω από το Εργαστήριο (βγες πρώτα από πλήρη οθόνη, αν χρειάζεται).';
 $('summary').dataset.small=s.slots.map((slot,i)=>letters[i]+': '+(plate(slot.plateId)?.sharp?slot.picks.length:'—')).join('\n');
 $('summary').textContent=s.slots.map((slot,i)=>letters[i]+': '+(!plate(slot.plateId)?.sharp?'—':slot.picks.length+(slot.picks.length===1?' σημείο':' σημεία'))).join(' · ');
 for(const [id,word] of [['factor','ετικέτα'],['relation','σφραγίδα'],['glassTable','επιλογή'],['drawer','πλάκα']])
  $(id).classList.toggle('missing',!!s.missing?.includes(word));
 sides.forEach((side,i)=>{
  const head=side.querySelector('.caption');if(!head)return;
  const p=plate(s.slots[i].plateId);
  const mark=['E_DIFF','E_LABEL','E_FIELD','E_METHOD','E_ROLL'].includes(s.code)||s.code==='E_SHARP'&&!p.sharp;
  head.classList.toggle('diff',mark);
  head.dataset.diff=mark?(['E_LABEL','E_DIFF'].includes(s.code)?Engine.differences(...s.slots.map(v=>plate(v.plateId)),s.factor).map(k=>LABELS.cond[k]).join(' · '):'◇'):''
 })
}
function table(){
 const s=state(),o=s.overlay;
 const pair=s.slots.map(slot=>plate(slot.plateId)),compare=$('comparison');
 compare.replaceChildren();
 $('middle').classList.toggle('paired',pair.every(Boolean));
 $('middle').classList.toggle('overlay-active',o.on);
 if(pair.every(Boolean))pair.forEach((p,i)=>caption(compare,p,letters[i]+': ',pair[1-i]));
 drawer();$('glassTable').classList.toggle('stacked',o.on);
 $('super').disabled=!s.slots.every(v=>v.plateId);press($('super'),o.on);
 $('mix').hidden=!o.on;$('mix').value=o.mix;
 ['a','b'].forEach((id,i)=>{press($(id),o.active===i);renderSide(i)});
 for(const group of ['factor','relation'])for(const input of $(group).querySelectorAll('input'))input.checked=input.value===s[group];
 feedback()
}
for(const group of ['factor','relation']){
 for(const [key,name] of Object.entries(LABELS[group])){
  const label=el('label',$(group)),radio=el('input',label);radio.type='radio';radio.name=group;radio.value=key;
  radio.onchange=()=>{state()[group]=key;changed()};
  const span=el('span',label,name);span.dataset.short=group==='factor'?LABELS.short[key]:key==='visibility'?'Μόνο στο ένα':name
 }
}
$('bind').onclick=()=>{
 Store.bind();feedback();badges();if(state().code==="OK")requestAnimationFrame(drawer);
 const el=$('bind');const ok=state().code==='OK';
 if(el.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  el.animate([{transform:'translateY(0)'},{transform:ok?'scale(.96)':'translateY(4px)'},{transform:'none'}],{duration:ok?380:190})
};
function refresh(){waiting=null;Store.clear();Store.emit("selection");table()}
$('swap').onclick=()=>{state().slots.reverse();refresh()};
$('clean').onclick=()=>{const s=state();s.slots.forEach(v=>v.picks=[]);s.factor=s.relation=null;refresh()};
$('empty').onclick=()=>{const s=state();s.slots.forEach(v=>v.plateId=null);s.overlay.on=false;s.overlay.active=0;$('clean').click()};
$('super').onclick=()=>{const o=state().overlay;o.on=!o.on;table();Store.emit('overlay')};
$('mix').oninput=e=>{state().overlay.mix=Number(e.target.value);document.querySelector('.transparent').style.opacity=state().overlay.mix/100;Store.emit('mix')};
['a','b'].forEach((id,i)=>$(id).onclick=()=>{state().overlay.active=i;table();Store.emit('active')});
function restoreAttempt(r){Store.load(r);show(1);tabs[1].focus()}
function preview(parent,r){
 const row=el('div',parent,undefined,'pair');
 r.plateIds.forEach((id,i)=>{
  const cell=el('div',row);picture(cell,plate(id),r.picks[i]);caption(cell,plate(id))
 })
}
function openThread(r){
 const item=describe(r),panel=popup();el('h2',panel,item.title);preview(panel,r);
 el('p',panel,item.sentence);addMeaning(panel,r);
 const row=el('div',panel,undefined,'row');
 button(row,'Φόρτωσε στο τραπέζι',()=>{close();restoreAttempt(r)});
 button(row,'Ξέδεσε',()=>{close();Store.withdraw(r);board();badges();tabs[2].focus()})
}
function mapThreads(host,zone){
 const ids=[...new Set(zone.flatMap(r=>r.plateIds))];
 const chart=el('div',host,undefined,'chart');
 const width=Math.max(720,ids.length*220),height=190;
 chart.style.setProperty('--chart',width+'px');chart.style.setProperty('--columns',ids.length);
 const track=el('div',chart,undefined,'track');
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+width+' '+height);svg.setAttribute('aria-hidden','true');track.append(svg);
 const at=id=>(ids.indexOf(id)+.5)*width/ids.length;
 ids.forEach(id=>{
  const node=el('div',track,undefined,'node');;
  picture(node,plate(id));caption(node,plate(id))
 });
 const parallels=new Map();
 for(const r of zone){
  const [a,b]=r.plateIds.map(at).sort((x,y)=>x-y);
  const key=a+','+b,depth=parallels.get(key)||0;parallels.set(key,depth+1);
  const top=25+(depth%5)*16;
  const path=document.createElementNS(ns,'path');
  path.setAttribute('d','M'+a+' 130 Q'+((a+b)/2)+' '+(top*2-130)+' '+b+' 130');
  path.setAttribute('class',state().highlight===r.id?'raised':'');
  path.onclick=()=>openThread(r);svg.append(path)
 }
}
function board(){
 const host=$('threads'),folder=$('folder');host.replaceChildren();folder.replaceChildren();
 const rows=current(),groups=new Map();
 if(!rows.length)el('p',host,'Καμία τεκμηριωμένη σχέση ακόμη.');
 const simple=rows.length>100||new Set(rows.flatMap(r=>r.plateIds)).size>60;
 for(const [key,target] of Object.entries(targets)){
  const zone=rows.filter(r=>plate(r.plateIds[0]).target===key);if(!zone.length)continue;
  el('h2',host,target);
  if(!simple&&new Set(zone.flatMap(r=>r.plateIds)).size*220<host.clientWidth-40&&host.clientWidth>=760)mapThreads(host,zone);
  const list=el('div',host,undefined,'weave');
  for(const r of zone){
   const item=describe(r);
   const b=button(list,'',()=>openThread(r),'thread');
   if(state().highlight===r.id)b.classList.add('highlight');
   const node=i=>{
    const span=el('span',b);if(!simple)picture(span,plate(r.plateIds[i]),r.picks[i]);
    caption(span,plate(r.plateIds[i]))
   };
   node(0);
   const thread=el('span',b,undefined,'cord');
   el('span',thread,LABELS.factor[r.factor],'tag');el('span',thread,LABELS.relation[r.relation],'wax');
   el('span',thread,item.pointCount+(item.pointCount===1?' σημείο':' σημεία'));node(1);
   const group=OPTIONS.groupFolder?target+' · '+LABELS.factor[r.factor]:'Δηλώσεις';
   if(!groups.has(group))groups.set(group,[]);
   groups.get(group).push(r)
  }
 }
 for(const [name,group] of groups){
  const fold=el('details',folder);el('summary',fold,name+' ('+group.length+')');
  fold.ontoggle=()=>{
   if(!fold.open||fold.children.length>1)return;
   for(const r of group){const entry=el('section',fold);preview(entry,r);el('p',entry,describe(r).sentence);addMeaning(entry,r)}
  }
 }
}
function journal(){
 const host=$('log');host.replaceChildren();
 const events=TeacherView.applyFilter(state().events,$('logFilter').value||'all').filter(e=>Store.teacher||!['l1_open','hint','help_request'].includes(e.type));
 if(!events.length)el('p',host,'Καμία καταχώριση ακόμη.');
 const names={l1_open:'Σημασία και όρια',hint:'Υπενθύμιση',help_request:'Αίτημα βοήθειας',capture:'Καταγραφή',place:'Τοποθέτηση',load:'Επαναφορά',withdraw:'Απόσυρση',relation_added:'Νέο νήμα',lens_change:'Αλλαγή φακού',target_switch:'Αλλαγή στόχου',incomplete:'Ημιτελής διατύπωση'};
 for(const e of [...events].reverse()){
  const row=el('section',host);el('small',row,'№ '+e.n+' · '+Math.floor(e.t/1000)+' δευτ.');
  if(e.type==='attempt'){
   const status=e.duplicate?'ήδη στον πίνακα':e.ok?'στον πίνακα':'δεν τεκμηριώθηκε';
   el('h3',row,'Προσπάθεια · '+status);
   el('p',row,e.plateIds.map((id,i)=>'Καταγραφή '+id+(e.picks[i].length?' ['+e.picks[i].map(j=>j+1).join(', ')+']':'')).join(' / ')+' · '+LABELS.factor[e.factor]+' · '+LABELS.relation[e.relation]);
   el('p',row,e.text);addMeaning(row,e);button(row,'Δοκίμασε ξανά',()=>restoreAttempt(e));continue
  }
  let text=e.text||e.id||'';
  if(e.type==='capture')text=Store.label(plate(e.id))+(Store.teacher?' · Εστίαση '+e.focus:'');
  if(e.type==='place')text='Καταγραφή '+e.plateId+' · '+letters[e.slot];
  if(e.type==='lens_change')text=marks[e.from]+' → '+marks[e.to];
  if(e.type==='target_switch')text=targets[e.from]+' → '+targets[e.to];
  el('p',row,names[e.type]+' · '+text)
 }
 if(!Store.teacher)return;
 const box=$('teacher');box.replaceChildren();
 for(const line of TeacherView.lines(EpistemeBoard.exportSummary()))el('p',box,line);
 button(box,'Εξαγωγή JSON',()=>{
  const area=el('textarea',popup());area.readOnly=true;area.value=EpistemeBoard.exportLog();area.select()
 })
}
$('reset').onclick=()=>{
 const panel=popup();el('p',panel,'Να ξεκινήσει νέο εργαστήριο χωρίς τις προηγούμενες καταγραφές;');
 button(panel,'Νέο εργαστήριο',()=>{close();Store.reset();$('filter').value='';$('note').textContent='Οι καταγραφές του Testimonium βρίσκονται στο συρτάρι.';show(0)})
};
EpistemeBoard.onChange(type=>{
 if(type==='restore'){$('meaning').replaceChildren();$('meaning').dataset.current='';$('logFilter').value='all';show(view)}
 if(type==='capture'||type==='withdraw')badges()
});
let resize;
window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{if(view===1)table();else if(view===0)Instrument.sync()},80)});
show(0);
})();