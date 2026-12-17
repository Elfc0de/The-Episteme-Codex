/* DEV-10 · The visual layer reads MindKit. All decisions stay in 58/59. */
setup.MindSpace = (function () {
  'use strict';
  const K=setup.MindKit, h=setup.UI.h, svg=setup.UI.svg;
  const labels=['Το όργανο','Η προέλευση','Η σχέση'];
  const roman=['Ι','ΙΙ','ΙΙΙ'];
  const marks={supports:'◆',checked:'◇',open:'○',unsim:'▫'};
  const attr=(element,fields)=>{Object.keys(fields).forEach(k=>element.setAttribute(k,fields[k]));return element};
  const attach=(parent,child)=>{parent.appendChild(child);return child};
  function shape(parent,tag,fields,word){
    const node=attach(parent,svg(tag,fields));
    if(word)node.textContent=word;
    return node
  }
  function focus(node,scroll){
    if(!node||!node.isConnected)return;
    node.focus({preventScroll:true});
    if(scroll)node.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  function prism(host){
    const g=shape(host,'g',{transform:'translate(200 200)',stroke:'#e4c58a',fill:'none'});
    [31,40,47].forEach((r,i)=>shape(g,'circle',{r:r,opacity:i===0 ? .8:.38,'stroke-width':.8,'stroke-dasharray':i===2?'2 5':'none'}));
    shape(g,'path',{d:'M0 -25L23 0 0 25 -23 0Z M0 -25L9 0 0 25 -9 0Z M-23 0H23',fill:'#e4c58a','fill-opacity':.11});
    shape(g,'circle',{r:3.6,fill:'#fff1cd',class:'ec10-light'})
  }
  function pt(a,r){
    const t=a*Math.PI/180;
    return [200+Math.cos(t)*r,200+Math.sin(t)*r]
  }
  function track(start,end,r){
    return 'M'+pt(start,r).join(' ')+' A'+r+' '+r+' 0 0 1 '+pt(end,r).join(' ')
  }
  function mount(root){
    // Both SugarCube passage content and the archive dialog are built detached.
    requestAnimationFrame(function(){
      if(!root.isConnected)return;
      const shell=root.closest('.ec-mind-shell,.mind-codex');
      const synthesis=shell&&shell.querySelector('.ec-synthesis');
      if(!synthesis||synthesis.contains(root))return;
      const note=synthesis.querySelector('.ec-syn-note');
      synthesis.insertBefore(root,note||null);
      const visual=synthesis.querySelector('.ec-syn-visual');
      if(!visual)return;
      const jump=attach(visual,h('button','ec10-jump'));
      jump.type='button';
      attach(jump,h('span','ec10-prefix','Ι · ΓΑΛΙΛΑΙΟΣ'));
      attach(jump,h('span',null,'Χάρτης αβεβαιότητας'));
      attach(jump,attr(h('span','ec10-arrow','↓'),{'aria-hidden':'true'}));
      jump.onclick=function(){
        root.open=true;
        focus(root.querySelector('summary'),false);
        root.scrollIntoView({block:'start',inline:'nearest'})
      }
    })
  }
  function map(body,openId){
    const sections=Array.from(body.querySelectorAll('.mk-group'));
    const layout=h('div','ec10-layout');
    body.insertBefore(layout,sections[0]||null);
    const left=attach(layout,h('div','ec10-atlas'));
    const list=attach(layout,h('div','ec10-register'));
    const wheel=attach(left,attr(h('div','ec10-wheel'),{role:'group','aria-label':'Γαλιλαίος · Χάρτης αβεβαιότητας'}));
    const art=shape(wheel,'svg',{viewBox:'0 0 400 400',class:'ec10-figure','aria-hidden':'true',focusable:'false'});
    const caption=attach(left,h('div','ec10-caption'));
    const coordinates={},buttons={},states={},names={},symbols={};
    const rayLayer=shape(art,'g',{fill:'none'});
    const guide=shape(art,'g',{stroke:'#c2ac7a',fill:'none','stroke-width':.8});
    [105,144,177].forEach(r=>shape(guide,'circle',{cx:200,cy:200,r:r,opacity:.23,'stroke-dasharray':r===177?'1 5':'none'}));
    for(let i=0;i<72;i++){
      const a=i*5;
      shape(guide,'path',{d:'M'+pt(a,178).join(' ')+'L'+pt(a,i%6?181:187).join(' '),opacity:i%6 ? .38:.85})
    }
    const selected=K.SLOT[openId];
    const visible=K.SLOTS.filter(s=>K.slotState(s).state!=='hidden');
    const groups=K.ROUND_IDS.concat('U').filter(g=>visible.some(s=>s.group===g));
    sections.forEach((section,i)=>{
      const group=groups[i],outer=group==='U';
      const entries=visible.filter(s=>s.group===group);
      const rows=section.querySelectorAll('.mk-slot');
      attach(outer?body:list,section);
      section.dataset.group=group;
      if(outer)return;
      const sector=[[-123,-57],[-28,74],[106,209]][i];
      const a=(sector[0]+sector[1])/2;
      const lit=selected&&selected.group===group;
      const color=lit?'#ffdda0':'#b49a63';
      shape(guide,'path',{d:track(sector[0]-11,sector[1]+11,169),stroke:color,'stroke-width':lit?2.1:1.2});
      const p=pt(a,78);
      shape(art,'text',{x:p[0],y:p[1]+5,'text-anchor':'middle',fill:color,'font-size':16},roman[i]);
      const title=section.querySelector('.mk-group-title');
      title.insertBefore(h('span','ec10-index',roman[i]+' · '),title.firstChild);
      entries.forEach((s,j)=>{
        const row=rows[j];if(!row)return;
        const pos=pt(sector[0]+j*(sector[1]-sector[0])/Math.max(1,entries.length-1),144);
        const state=K.slotState(s).state;
        coordinates[s.id]=pos;states[s.id]=state;
        names[s.id]=row.querySelector('.mk-slot-name').textContent;
        const label=names[s.id]+' · '+K.STATE_LABEL[state];
        const node=attach(wheel,attr(h('button','ec10-point ec10-'+state),{type:'button','aria-label':label,'aria-expanded':String(openId===s.id),'aria-pressed':String(openId===s.id),title:label}));
        node.dataset.key=s.id;node.style.left=pos[0]/4+'%';node.style.top=pos[1]/4+'%';
        attach(node,attr(h('span',null,marks[state]),{'aria-hidden':'true'}));
        symbols[s.id]=node;buttons[s.id]=row;
        const peek=()=>{caption.textContent=label;row.classList.add('ec10-peek');node.classList.add('ec10-peek')};
        const clear=()=>{caption.textContent=summary();row.classList.remove('ec10-peek');node.classList.remove('ec10-peek')};
        [row,node].forEach(e=>{
          e.addEventListener('mouseenter',peek);e.addEventListener('mouseleave',clear);
          e.addEventListener('focus',peek);e.addEventListener('blur',clear)
        });
        node.onclick=function(){row.click()};
        if(state==='supports'||state==='checked'){
          shape(rayLayer,'path',{d:'M200 200L'+pos.join(' '),stroke:state==='supports'?'#e4c58a':'#9abdb6',opacity:state==='supports' ? .65:.28,'stroke-dasharray':state==='supports'?'none':'2 4'})
        }
      })
    });
    function summary(){return names[openId]?names[openId]+' · '+K.STATE_LABEL[states[openId]]:'Ι · Γαλιλαίος · Παρατήρηση και μέσο'}
    caption.textContent=summary();
    // Only the relationships in the selected tap-card are drawn.
    if(coordinates[openId]){
      const here=coordinates[openId];
      K.ownedPairs(openId).forEach(pair=>{
        const other=pair.a===openId?pair.b:pair.a, there=coordinates[other];
        if(!there)return;
        symbols[other].classList.add('ec10-related');
        buttons[other].classList.add('ec10-related');
        shape(rayLayer,'path',{class:'ec10-link',pathLength:1,d:'M'+here.join(' ')+'Q200 200 '+there.join(' '),stroke:'#f3d9a2','stroke-width':1.8})
      })
    }
    prism(art)
  }
  function debate(root){
    const current=setup.Disputatio.currentRound(), m=K.peek();
    if(setup.Disputatio.readOnly())return;
    const steps=h('ol','ec10-rounds');
    K.ROUND_IDS.forEach((r,i)=>{
      const chosen=current===r, past=m.rounds[r].step==='closed';
      const step=attach(steps,h('li',chosen?'ec10-now':past?'ec10-past':''));
      if(chosen)step.setAttribute('aria-current','step');
      const jewel=shape(step,'svg',{viewBox:'0 0 50 50','aria-hidden':'true',fill:'none',stroke:'currentColor'});
      shape(jewel,'circle',{cx:25,cy:25,r:22,'stroke-dasharray':'1 4'});
      shape(jewel,'path',{d:'M25 5L45 25 25 45 5 25Z M25 5L33 25 25 45 17 25Z M5 25H45',fill:'currentColor','fill-opacity':chosen ? .2:.04});
      if(chosen||past)shape(jewel,'circle',{cx:25,cy:25,r:3,fill:'currentColor'});
      attach(step,h('span',null,roman[i]+' · '+labels[i]));
    });
    root.insertBefore(steps,root.firstElementChild.nextSibling)
  }
  return {mount:mount,map:map,debate:debate,focus:focus}
}());