/* DEV-11 · temporary view of the existing Codex. */
setup.Constellation=(function(){
 'use strict';
 const T=setup.ConstellationText,C=setup.Codex,h=setup.UI.h,svg=setup.UI.svg;
 const questions={P1:'Πώς προέκυψε η πληροφορία;',P2:'Υπάρχει ανεξάρτητη επιβεβαίωση;',P3:'Τι μπορώ να συμπεράνω;',P4:'Τι επηρεάζει την αντίληψή μου;'};
 const ids=Object.keys(T.nodes),principles=Object.keys(T.principles);
 const valid=k=>Object.prototype.hasOwnProperty.call(T.pairs,k)&&T.pairs[k][0]!=='—';
 const allowed=()=>C.did('a_c1_completed')||(C.did('a_c1_debate_calibrate')&&setup.Discovery.ready());
 const saved=()=>State.variables.codex.cases.case1.constellation;
 function visit(){
   if(!allowed())return null;
   const old=saved()||{},opened=[...new Set((Array.isArray(old.opened)?old.opened:[]).filter(valid))];
   const state={opened,shown:old.shown===true,closed:old.closed===true&&old.shown===true,
     focus:opened.includes(old.focus)||ids.includes(old.focus)||principles.includes(old.focus)?old.focus:''};
   const persist=()=>{
     State.variables.codex.cases.case1.constellation={...state,opened:state.opened.slice()};
     setup.persist.sync();
   };
   C.logActivity('case1','a_c1_modern','Σύγχρονη εφαρμογή','Άνοιξες τον Αστερισμό της Γνώσης.');
   function pair(key){
     if(!Object.prototype.hasOwnProperty.call(T.pairs,key))return;
     state.closed=false;
     if(valid(key)&&!state.opened.includes(key))state.opened.push(key);
     state.focus=valid(key)?key:'';
     persist();return key;
   }
   function pick(key){
     const isNode=ids.includes(key);
     if(!isNode&&!principles.includes(key))return;
     const other=state.closed?'':state.focus;
     if(isNode&&principles.includes(other))return pair(key+'-'+other);
     if(!isNode&&ids.includes(other))return pair(other+'-'+key);
     state.closed=false;state.focus=key;persist();return key;
   }
   function finish(){
     state.shown=state.closed=true;
     if(!C.did('a_c1_completed')){
       C.logActivity('case1','a_c1_modern_check','Σύγχρονη εφαρμογή','Έκλεισες τη σύνθεση του Αστερισμού της Γνώσης.');
       C.logActivity('case1','a_c1_completed','Codex','Ολοκλήρωσες τον Φάκελο Ι.');
       if(!C.hasTool('tool_galileo_calibration'))C.grantTool('tool_galileo_calibration');
       try{if(setup.AudioDirector)setup.AudioDirector.route(State.passage)}catch(e){}
     }
     persist();
   }
   function reopen(){state.closed=false;persist()}
   const complete=()=>ids.every(id=>state.opened.some(k=>k[0]===id));
   return {state,pick,pair,finish,reopen,complete,persist};
 }
 function append(p,e){p.appendChild(e);return e}
 function el(p,t,c,s){return append(p,h(t,c,s))}
 function shape(p,t,a){return append(p,svg(t,a))}
 function button(p,c,s,f){const b=el(p,'button',c,s);b.type='button';b.onclick=f;return b}
 const press=(b,v)=>b.setAttribute('aria-pressed',String(v));
 const gold='#f5d28f',ice='#9fddd9',milk='#fff2ca';
 function dot(p,cx,cy,r,fill,opacity=1){return shape(p,'circle',{cx,cy,r,fill,opacity})}
 function line(p,d,stroke=gold,opacity=1,width=1,dash='none'){
   return shape(p,'path',{d,stroke,opacity,fill:'none','stroke-width':width,'stroke-linecap':'round','stroke-dasharray':dash})
 }
 function ring(p,cx,cy,r,stroke,opacity,dash='none'){
   return shape(p,'circle',{cx,cy,r,stroke,opacity,fill:'none','stroke-dasharray':dash})
 }
 function diagram(host,id,lit){
   const a=shape(host,'svg',{viewBox:'0 0 144 66',class:'ec11-glyph','aria-hidden':'true',focusable:'false'});
   if(id==='A'){
     line(a,'M6 33H138',ice,lit ? .72:.29);
     for(let i=0;i<33;i++){
       let x=8+i*4,l=i%4?3:7;
       line(a,'M'+x+' '+(33-l)+'v'+2*l,ice,lit ? .52:.16);
     }
     if(lit){
       line(a,'M6 22V12H53M69 12H138V22M6 44V54H53M69 54H138V44',ice,.84);
       line(a,'M53 8V58M69 8V58',gold,.57,.8,'1 3');
     }
     shape(a,'rect',{x:58,y:23,width:6,height:20,rx:2,fill:gold});
     dot(a,61,33,13,gold,.12);dot(a,61,33,2,milk);
   }else if(id==='B'){
     for(let i=0;i<12;i++){
       const x=11+i*11,y=lit?12+(i%2)*6:26+Math.sin(i*1.83)*11;
       if(lit)line(a,'M'+x+' '+y+' Q'+x+' 39 72 55',ice,.7,1.35,'0.5 3.1');
       dot(a,x,y,5,ice,.13);dot(a,x,y,2.4,milk);
     }
     if(lit){dot(a,72,55,10,gold,.14);ring(a,72,55,7,gold,.76);dot(a,72,55,3.8,gold)}
   }else if(id==='C'){
     let cx=lit?40:72;
     for(let i=0;i<104;i++){
       let r=Math.sqrt(i)*2.8,t=i*2.39996;
       dot(a,cx+1.24*r*Math.cos(t),33+r*Math.sin(t),.8+(i%5)*.24,i%4?gold:milk,.38+(i%6)*.11);
     }
     if(lit){
       ring(a,112,33,22,ice,.88,'117 22');
       const t=shape(a,'text',{x:112,y:43,'text-anchor':'middle',fill:ice,'font-size':32});t.textContent='?';
     }
   }else{
     if(lit){
       shape(a,'ellipse',{cx:72,cy:33,rx:70,ry:30,fill:'none',stroke:ice,opacity:.65,'stroke-dasharray':'1 4'});
       for(let x of [15,129]){let t=shape(a,'text',{x,y:39,fill:ice,'text-anchor':'middle','font-size':18});t.textContent='?'}
     }
     for(let i=0;i<30;i++)dot(a,36+(i%10)*8,17+Math.floor(i/10)*8,2.5,gold,.94);
     for(let x of [67,77])shape(a,'rect',{x:x-2.7,y:45,width:5.4,height:5.4,transform:'rotate(45 '+x+' 48)',fill:ice});
   }
   return a
 }
 function emblem(host,i){
   const a=shape(host,'svg',{viewBox:'0 0 48 48','aria-hidden':'true'});
   ring(a,24,24,21,gold,.44,'1 3');
   if(i===0){ring(a,24,24,12,ice,.7);line(a,'M24 5V43M5 24H43');dot(a,24,24,3,gold)}
   if(i===1){[17,31].forEach(x=>{ring(a,x,24,11,x===17?ice:gold,.96);dot(a,x,24,2,gold)})}
   if(i===2){line(a,'M14 11H9V37H14M34 11H39V37H34');[17,24,31].forEach(x=>dot(a,x,24,1.7,ice))}
   if(i===3){line(a,'M7 24Q24 1 41 24Q24 47 7 24Z');ring(a,24,24,7,ice,.95);dot(a,24,24,2,ice)}
 }
 const short=['12″ / 48′','12 αναρτήσεις','40.000','Θέμα Α: 30 · Β: 2'];
 const initialData=['12 δευτερόλεπτα από 48 λεπτά','12 αναρτήσεις','40.000 κοινοποιήσεις','Θέμα Α: 30 εμφανίσεις · Θέμα Β: 2 εμφανίσεις (ενδεικτική ροή)'];
 const caption=['Απόσπασμα 12″ · Το υπόλοιπο υλικό παραμένει άγνωστο.','','','Λοιπές πληροφορίες: άγνωστες'];
 function scene(){
   const model=visit(),root=h('section','ec11');root.lang='el';
   if(!model)return root;
   const s=model.state;
   let current=s.focus;
   const top=el(root,'nav','ep111-top');
   button(top,'ep111-return','← Πίσω στον Νοητικό Codex',()=>Engine.play('Mind_Codex'));
   const header=el(root,'header','ec11-heading');
   el(header,'small','ec11-kicker','ΝΟΗΤΙΚΟΣ CODEX · ΓΑΛΙΛΑΙΟΣ');
   el(header,'h2',null,'Ο Αστερισμός της Γνώσης');
   const info=el(header,'div','ec11-info');
   el(info,'p',null,T.intro);
   const source=el(info,'small','ec11-source');
   const sourceLink=el(source,'a',null,'Πηγή: Reuters Institute, Digital News Report 2025 — Greece');
   sourceLink.href='https://reutersinstitute.politics.ox.ac.uk/digital-news-report/2025/greece';
   sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';
   const instruction=el(header,'p','ec11-hint',T.instruction);
   const main=el(root,'div','ec11-field');
   const disc=el(main,'div','ec11-disc');
   disc.setAttribute('role','group');disc.setAttribute('aria-label','Φαινόμενα');
   const original=setup.Motion.synthesis();
   const orbit=shape(disc,'svg',{viewBox:'0 0 400 388',class:'ec11-orbit','aria-hidden':'true'});
   for(const cls of ['.ec-orbital-frame','.ec-motion-orbit']){
     let layer=original.querySelector(cls).cloneNode(true);layer.removeAttribute('class');append(orbit,layer)
   }
   const fading=shape(orbit,'g',{class:'ec11-echo'});
   Array.from(original.querySelectorAll('.ec-syn-node')).slice(0,4).forEach(n=>append(fading,n.querySelector('.ec-node-jewel').cloneNode(true)));
   const prism=el(disc,'div','ec11-prism');
   prism.setAttribute('role','img');prism.setAttribute('aria-label','Πρίσμα του Γαλιλαίου');
   const crystal=shape(prism,'svg',{viewBox:'150 17 100 100','aria-hidden':'true'});
   [32,40,47].forEach((r,i)=>ring(crystal,200,67,r,i===1?ice:gold,.68-i*.14,i===0?'none':'1 3'));
   append(crystal,original.querySelector('.ec-node-jewel').cloneNode(true));
   const controls={},ports={};
   ids.forEach((id,i)=>{
     const lens=setup.Motion.lenses[i],btn=button(disc,'ec11-node ec11-'+id,null,()=>select(id));
     btn.style.left=lens.x/4+'%';btn.style.top=lens.y/3.88+'%';
     controls[id]=btn;
     ports[id]=el(btn,'span','ec11-port');
     el(btn,'span','ec11-name',T.nodes[id][0]);
     el(btn,'small','ec11-number',short[i]);
   });
   const rail=el(main,'div','ec11-rail');rail.setAttribute('role','group');rail.setAttribute('aria-label','Αρχές');
   el(rail,'span','ec11-kicker','ΑΡΧΕΣ');
   principles.forEach((id,i)=>{
     const btn=button(rail,'ec11-law',null,()=>select(id));
     controls[id]=btn;ports[id]=el(btn,'span','ec11-seal');emblem(ports[id],i);
     el(btn,'span',null,questions[id]);
   });
   const web=shape(main,'svg',{class:'ec11-web','aria-hidden':'true',focusable:'false'});
   const notice=el(root,'p','ec11-note','Οι αριθμοί των διαγραμμάτων είναι ενδεικτικοί.');
   const panel=el(root,'div','ec11-panel');
   panel.setAttribute('aria-live','polite');panel.setAttribute('aria-atomic','true');
   const history=el(root,'details','ec11-history');
   el(history,'summary',null,'Επανεξέταση συνδέσεων');
   const record=el(history,'div','ec11-list');
   const foot=el(root,'nav','ec11-actions');
   const synth=button(foot,'ec11-primary','Σύνθεση',()=>{
     if(s.closed){model.reopen();current=s.focus}
     else{model.finish();current='';history.open=false}
     paint(true);showPanel();
   });
   button(foot,'ec11-back','Επιστροφή στον Νοητικό Codex',()=>Engine.play('Mind_Codex'));
   const atlas=button(foot,'ec11-back','Αναθεωρημένος Άτλαντας',()=>Engine.play('Case1_Atlas'));
   const hub=button(foot,'ec11-back','Επιστροφή στο Κεντρικό Αρχείο',()=>Engine.play('Hub'));
   const survey=el(foot,'a','ep111-survey','Αξιολόγηση εμπειρίας · 5 λεπτά');
   survey.href='https://docs.google.com/forms/d/e/1FAIpQLScmkYAmChJRAM-GZIBXMMk9WKUkf-d7zWMHYTJR_3552fTcyA/viewform?usp=publish-editor';survey.target='_blank';survey.rel='noopener noreferrer';
   const motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
   let launch=-1,flight=0,follow=0,visible=true;
   function cancelFlight(){
     if(flight)cancelAnimationFrame(flight);flight=0;
   }
   function glow(group,curve,color){
     if(!curve.getTotalLength)return;
     const length=curve.getTotalLength();if(!length)return;
     const at=t=>curve.getPointAtLength(length*t);
     // A short, tapered string also communicates direction in the static view.
     const markers=[.28,.84].map(t=>{
       const p=at(t),q=at(t-.012),g=shape(group,'g',{class:'ep111-marker',transform:'translate('+p.x+' '+p.y+') rotate('+Math.atan2(p.y-q.y,p.x-q.x)*180/Math.PI+')'});
       dot(g,-10,0,1.05,color);dot(g,-5,0,1.65,color);
       line(g,'M-1 -3L3 0L-1 3',milk,1,1.6);return g
     });
     if(!motion||motion.matches||launch<0||!visible||document.hidden)return;
     const dots=Array.from({length:8},(_,i)=>dot(group,0,0,i===0?3.5:2.55-i*.22,i<2?milk:color,0));
     const aura=dot(group,0,0,8,color,0);
     function tick(now){
       flight=0;
       if(!root.isConnected||!visible||document.hidden||motion.matches)return;
       const elapsed=Math.max(0,now-launch);
       const first=elapsed<1500;
       const head=first?elapsed/1320:((elapsed-1500)%8500)/5900;
       const fade=first?1:.5;
       dots.concat(aura).forEach((e,i)=>{
         const halo=i===dots.length,t=head-(halo?0:i)*Math.min(.018,6/length);
         if(t<0||t>1||(!first&&i>=4)){e.setAttribute('opacity',0);return}
         const p=at(t);e.setAttribute('cx',p.x);e.setAttribute('cy',p.y);
         e.setAttribute('opacity',halo ? .18:fade*(1-i*.09));
       });
       flight=requestAnimationFrame(tick);
     }
     flight=requestAnimationFrame(tick);
   }
   function revealText(){
     if(!motion||motion.matches||!valid(current))return showPanel();
     const y=window.scrollY;
     follow=setTimeout(()=>{if(root.isConnected&&Math.abs(window.scrollY-y)<6)showPanel()},1440);
   }
   function showPanel(){
     if(!root.isConnected)return;
     const r=panel.getBoundingClientRect();
     if(r.bottom>window.innerHeight||r.top<0)panel.scrollIntoView({block:'nearest',behavior:'instant'})
   }
   function select(id){
     current=model.pick(id);history.open=false;
     paint(true);
     if(T.pairs[current])revealText();
   }
   function explain(){
     panel.replaceChildren();
     if(s.closed){el(panel,'p','ec11-axiom',T.end);return}
     if(!current){el(panel,'p','ec11-prompt','Φαινόμενο  ◇  Πρίσμα του Γαλιλαίου  ◇  Αρχή');return}
     const [a,p]=current.split('-'),key=ids.includes(a)?a:null,law=key?p:a;
     const node=T.nodes[key],pr=T.principles[law],pair=T.pairs[current];
     const lit=s.opened.some(k=>k[0]===key);
     if(node){
       const fig=el(panel,'div','ec11-example');
       diagram(fig,key,lit);
       el(fig,'strong',null,lit?node[2]:initialData[ids.indexOf(key)]);
       if(lit&&caption[ids.indexOf(key)])el(fig,'span',null,caption[ids.indexOf(key)]);
       if(key==='A')el(fig,'small',null,'Σχηματική απεικόνιση');
     }
     const copy=el(panel,'div','ec11-copy');
     el(copy,'h3',null,[node&&node[0],pr&&questions[law]].filter(Boolean).join(' · '));
     if(pr)el(copy,'small','ec11-term','Αρχή: '+pr[0]);
     if(!pair)el(copy,'p',null,(node||pr)[1]);
     else if(pair[0]==='—')el(copy,'p',null,pair[1]);
     else{
       ['Τι δείχνει','Τι μένει ανοιχτό'].forEach((t,i)=>{
         const item=el(copy,'p');el(item,'strong',null,t);el(item,'span',null,pair[i+1])
       });
     }
     if(pr){
       const more=el(copy,'details','ec11-more');el(more,'summary',null,pair?'Περισσότερα · Φάκελος Ι':'Υπενθύμιση από τον Φάκελο Ι');
       if(pair){
         if(valid(current)){
           el(more,'strong',null,node[3]);
           const terms=key==='C'?T.terms.slice(0,2):key==='D'?T.terms.slice(2):[];
           terms.forEach(([term,descr])=>{let par=el(more,'p');el(par,'strong',null,term);el(par,'span',null,descr)});
         }
         el(more,'p',null,node[1]);el(more,'p',null,pr[1])
       }
       el(more,'p',null,pr[2]);
       button(more,'ec11-back','Στη Βιβλιοθήκη →',()=>Engine.play('Case1_Scriptorium'));
     }
   }
   function threads(pulse){
     cancelFlight();
     if(!root.isConnected)return;
     const region=main.getBoundingClientRect();
     if(!region.width||!region.height)return;
     web.setAttribute('viewBox','0 0 '+region.width+' '+region.height);web.replaceChildren();
     function xy(e){let r=e.getBoundingClientRect();return [r.left-region.left+r.width/2,r.top-region.top+r.height/2]}
     const center=xy(prism);
     const paths=s.opened.filter(k=>k!==current||s.closed);
     if(!s.closed&&T.pairs[current])paths.push(current);
     paths.forEach(k=>{
       const [a,p]=k.split('-'),start=xy(ports[p]),end=xy(ports[a]);
       const strong=T.pairs[k][0]==='Κ',real=valid(k),active=current===k&&!s.closed;
       if(!real&&!pulse)return;
       const color=real?(strong?gold:ice):'#ddd7bf';
       const bend=(ids.indexOf(a)-1.5)*7,split=(principles.indexOf(p)-1.5)*6;
       let [x,y]=center,[sx,sy]=start,[ex,ey]=end;
       let dx=ex-x,dy=ey-y,L=Math.hypot(dx,dy)||1;
       const d='M'+sx+' '+sy+' C'+(sx*.7+x*.3)+' '+(sy+bend)+' '+(x+(sx-x)*.35)+' '+(y+bend+Math.sign(sy-y)*14)+' '+x+' '+y+' Q'+((x+ex)/2-dy*split/L)+' '+((y+ey)/2+dx*split/L)+' '+ex+' '+ey;
       const group=shape(web,'g',{class:!real?'ec11-faint':active?'ec11-hot':'ec11-trace',opacity:active?1:s.closed ? .77:.38});
       line(group,d,color,.24,strong ? .8:.55);
       const trace=line(group,d,color,.9,strong?2.1:1.55,strong?'0.2 5.3 0.6 7':'0.2 4.5');
       if(real&&active)glow(group,trace,color);
       if(real&&pulse&&s.closed){
         const grain=line(group,d,milk,1,3,'0.5 9');
         grain.setAttribute('class','ec11-grains');
         const head=line(group,d,milk,1,3.8,'0.01 0.99');head.setAttribute('pathLength','1');
         head.setAttribute('class','ec11-current');
       }
     })
   }
   function paint(pulse){
     root.classList.toggle('is-closed',s.closed);
     const ready=model.complete();
     root.classList.toggle('is-complete',s.closed&&ready);
     synth.classList.toggle('is-ready',!s.closed&&ready);
     synth.textContent=s.closed?'Επανεξέταση':'Σύνθεση';
     survey.hidden=!s.closed;
     atlas.hidden=hub.hidden=!C.did('a_c1_completed');
     instruction.hidden=notice.hidden=info.hidden=s.closed;
     const focus=s.closed?[]:current.split('-');
     for(const [id,b] of Object.entries(controls)){
       press(b,focus.includes(id));
       const lit=s.opened.some(key=>key.split('-').includes(id));
       b.classList.toggle('is-lit',lit);
       if(ids.includes(id)){
         ports[id].replaceChildren();diagram(ports[id],id,lit);
         b.querySelector('small').textContent=lit?['12″ / 48′','12 → 1','40.000 · ?','Θέμα Α: 30 · Β: 2 · ?'][ids.indexOf(id)]:short[ids.indexOf(id)];
       }
     }
     const flash=pulse&&valid(current)&&!s.closed;
     history.hidden=!s.opened.length||s.closed;record.replaceChildren();
     s.opened.forEach(k=>{
       let [a,p]=k.split('-');
       const link=button(record,'ec11-link',T.nodes[a][0]+' · '+questions[p],()=>{
         current=model.pair(k);history.open=false;paint(true);panel.tabIndex=-1;panel.focus({preventScroll:true});revealText()
       });
       press(link,current===k)
     });
     if(follow)clearTimeout(follow);
     launch=pulse&&!s.closed&&valid(current)&&motion&&!motion.matches?performance.now():-1;
     explain();threads(pulse);
     if(flash)panel.firstElementChild.classList.add('ec11-unfold');
   }
   paint(false);
   requestAnimationFrame(()=>{
     if(!root.isConnected)return;
     threads(false);
     if(typeof ResizeObserver==='undefined')return;
     const resize=new ResizeObserver(()=>threads(false));
     resize.observe(main);resize.observe(disc);resize.observe(rail);
     const refresh=()=>threads(false);
     const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
       const next=entries[0].isIntersecting;
       if(next!==visible){visible=next;refresh()}
     });
     if(observer)observer.observe(main);
     if(motion&&motion.addEventListener)motion.addEventListener('change',refresh);
     if(document.addEventListener)document.addEventListener('visibilitychange',refresh);
     jQuery(document).one(':passageinit',()=>{
       resize.disconnect();if(observer)observer.disconnect();
       if(motion&&motion.removeEventListener)motion.removeEventListener('change',refresh);
       if(document.removeEventListener)document.removeEventListener('visibilitychange',refresh);
       cancelFlight();if(follow)clearTimeout(follow)
     });
   });
   return root
 }
 let prior=null;
 function entry(modal){
   const b=h('button','ec11-entry','Σύγχρονη Εφαρμογή · Αστερισμός της Γνώσης');
   b.type='button';
   b.onclick=()=>{
     const mind=b.closest(modal?'.ec-mind-shell':'.mind-codex');
     prior=Array.from(mind.querySelectorAll('.ec-syn-choice'),e=>e.getAttribute('aria-pressed')==='true');
     if(modal)Dialog.close();
     Engine.play('Case1_Modern')
   };
   return b
 }
 function after(){
   const last=Array.from(document.querySelectorAll('#passages .passage')).pop();
   if(!last)return;
   if(State.passage==='Mind_Codex'&&prior){
     last.querySelectorAll('.ec-syn-choice').forEach((btn,i)=>{
       if(!btn.disabled&&typeof prior[i]==='boolean'&&prior[i]!== (btn.getAttribute('aria-pressed')==='true'))btn.click()
     });prior=null;
   }
   if(State.passage==='Case1_Scriptorium'&&saved()&&allowed()){
     const tabs=last.querySelector('.station-tabs');
     if(tabs&&!tabs.querySelector('.ec11-entry'))button(tabs,'ec11-entry','Επιστροφή στον Αστερισμό',()=>Engine.play('Case1_Modern'))
   }
 }
 jQuery(document).on(':passagedisplay',after);
 Macro.add('ep11scene',{handler:function(){this.output.appendChild(scene())}});
 Macro.add('ep11entry',{handler:function(){if(allowed())this.output.appendChild(entry())}});
 return {visit,allowed,scene,entry};
}());
