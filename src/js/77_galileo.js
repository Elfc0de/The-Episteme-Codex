/* DEV-11.2 · Birth of Knowledge over the live synthesis. Detached copies remain inert. */
setup.GalileoProjection=(function(){
 'use strict';
 const C=setup.Codex,h=setup.UI.h,svg=setup.UI.svg;
 const live=new Map(),progress=()=>State.variables.codex.cases.case1;
 const seen=()=>progress().galileoProjectionSeen===true;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 function mount(root){
   if(!root||!root.isConnected||live.has(root)||!C.did('a_c1_completed'))return;
   const art=root.querySelector('.ec-syn-art'),node=art.querySelector('.ec-syn-node[data-lens="0"]');
   const core=art.querySelector('.ec-syn-core'),halo=node.querySelector('.ec-node-halo');
   const ref=core.querySelector('circle'),vb=art.viewBox.baseVal;
   const pt=e=>['cx','cy'].map(k=>Number(e.getAttribute(k)));
   const [x,y]=pt(ref),[tx,ty]=pt(halo);
   const frame=h('div','ep111-frame');
   art.before(frame);frame.appendChild(art);
   const center=h('button','ep111-center'),action=h('button','ep111-action');
   center.type=action.type='button';
   center.style.left=(x-vb.x)*100/vb.width+'%';center.style.top=(y-vb.y)*100/vb.height+'%';
   frame.appendChild(center);frame.after(action);
   const reduce=matchMedia('(prefers-reduced-motion: reduce)');
   let raf=0,layer=null,canvas=null,running=false,disposed=false;
   const label='Επανάληψη της οπτικοποίησης';
   function idle(){
     root.classList.toggle('ep111-docked',seen());
     root.classList.toggle('ep111-ready',!seen());
     action.textContent=seen()?label:'Επίλεξε το κέντρο της Σύνθεσης.';
     center.setAttribute('aria-label',seen()?label:'Σύνθεση · Αποκάλυψη του Πρίσματος του Γαλιλαίου');
     center.disabled=false
   }
   function clear(){
     running=false;cancelAnimationFrame(raf);raf=0;
     if(canvas){canvas.remove();canvas=null}
     if(layer){layer.remove();layer=null}
     root.classList.remove('ep111-projecting');
   }
   function settle(){
     clear();
     if(!root.isConnected||disposed)return;
     if(!seen()){progress().galileoProjectionSeen=true;setup.persist.sync()}
     live.forEach(instance=>instance.refresh());
   }
   function start(){
     if(disposed||!root.isConnected||!C.did('a_c1_completed'))return;
     if(running||reduce.matches){settle();return}
     canvas=h('canvas','ep112-birth');
     canvas.setAttribute('aria-hidden','true');
     if(!canvas.getContext('2d')){settle();return}
     frame.appendChild(canvas);
     const scene=setup.Birth.projection(canvas);
     layer=svg('g',{'aria-hidden':'true','pointer-events':'none',class:'ep111-layer'});
     art.appendChild(layer);
     function group(parent,attrs){const g=svg('g',attrs);parent.appendChild(g);return g}
     const flare=group(layer,{transform:'translate('+tx+' '+ty+')',fill:'none',stroke:'#ffda82'});
     for(let i=0;i<16;i++){
       flare.appendChild(svg('path',{d:'M0 -15V-'+(i%4?34:49),transform:'rotate('+i*22.5+')','stroke-width':i%4?1:1.75}))
     }
     flare.appendChild(svg('circle',{r:24,fill:'#ffe0a2','fill-opacity':'.38'}));
     running=true;
     root.classList.remove('ep111-ready','ep111-docked');
     root.classList.add('ep111-projecting');
     action.textContent='Παράλειψη κίνησης';
     if(document.activeElement===center)action.focus({preventScroll:true});
     center.disabled=true;
     const begin=performance.now(),duration=18000;
     let width,height,formed=false,last=begin,elapsed=0;
     function draw(now){
       if(!running)return;
       if(disposed||!root.isConnected){clear();return}
       // Pause the sequence when the page is hidden.
       if(!document.hidden)elapsed+=Math.min(250,now-last);
       last=now;
       const t=elapsed-duration;
       if(reduce.matches||t>=2100){settle();return}
       const fly=ease(t/1260),touch=clamp((t-1200)/900);
       const rect=art.getBoundingClientRect();
       if(rect.width>0&&rect.height>0){
         const resized=width!==rect.width||height!==rect.height;
         if(resized){
           width=rect.width;height=rect.height;
           scene.resize(rect);
         }
         if(resized||t<0||!formed){
           scene.paint(Math.min(duration,elapsed)/1000);
           if(t>=0)formed=true;
         }
       }
       const dx=(x+(tx-x)*fly-vb.x)/vb.width-.5,dy=(y+(ty-y)*fly-vb.y)/vb.height-.5;
       canvas.style.transform='translate('+100*dx+'%,'+100*dy+'%) scale('+(1-.82*fly)+')';
       canvas.style.opacity=ease(elapsed/480)*(1-ease((touch-.46)/.54));
       const rise=Math.sin(Math.PI*touch);
       flare.style.opacity=rise*.96;
       flare.setAttribute('transform','translate('+tx+' '+ty+') scale('+(.56+touch*.76)+')');
       raf=requestAnimationFrame(draw)
     }
     draw(begin)
   }
   function preference(){if(running&&reduce.matches)settle()}
   center.onclick=action.onclick=start;
   if(reduce.addEventListener)reduce.addEventListener('change',preference);
   live.set(root,{
     refresh(){if(!running)idle()},
     stop(){clear();idle()},
     dispose(){
       disposed=true;clear();
       if(reduce.removeEventListener)reduce.removeEventListener('change',preference);
       center.onclick=action.onclick=null;
       live.delete(root)
     }
   });
   idle();
 }
 function remove(dialogOnly){
   live.forEach((instance,root)=>{
     if(!dialogOnly||!root.isConnected||root.closest('.ec-mind-shell'))instance.dispose()
   })
 }
 jQuery(document).on(':passageinit',()=>remove(false))
 .on(':passagedisplay',()=>mount(document.querySelector('#passages .mind-codex .ec-synthesis')))
 .on(':dialogopened',()=>{
   live.forEach(instance=>instance.stop());
   mount(document.querySelector('#ui-dialog-body .ec-mind-shell .ec-synthesis'))
 }).on(':dialogclosing',()=>remove(true));
 return {mount}
}());
