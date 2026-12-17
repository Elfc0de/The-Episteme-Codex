'use strict';
(()=>{
const $=id=>document.getElementById(id), M=Motus,F=Feedback,U=F.UI,D=F.DECLARATION;
const query=new URLSearchParams(location.search),teacher=query.get('teacher')==='1';
const text=(id,v)=>$(id).textContent=v,show=(id,v)=>$(id).hidden=!v;
function el(tag,parent,content,attrs={}){
 const e=document.createElement(tag);if(content!=null)e.textContent=content;
 for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
 parent.append(e);return e
}
if(query.get('selftest')==='1'){
 const out=el('main',document.body);
 el('h1',out,U.station);
 for(const t of M.selftest().sort((a,b)=>parseInt(a.name.slice(1))-parseInt(b.name.slice(1))))el('p',out,(t.ok?'✓ ':'✕ ')+t.name+' '+t.detail,{'data-ok':t.ok});
 return
}
const station=Station.create(),state=station.state,sky=$('sky'),field=$('field'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const KEY='episteme8f_motus_v1', radius=M.LIMITS.plateRadius;
const sv=(tag,parent,attrs={})=>{
 const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
 parent.append(e);return e
};
const group=(parent,transform='',attrs={})=>sv('g',parent,{transform,...attrs});
const path=(parent,d,stroke,width=1,fill='none',opacity=1)=>sv('path',parent,{d,stroke,'stroke-width':width,fill,opacity});
const circle=(parent,cx,cy,r,fill,stroke='none',width=1,opacity=1)=>sv('circle',parent,{cx,cy,r,fill,stroke,'stroke-width':width,opacity});
const use=(parent,id,x,y,attrs={})=>sv('use',parent,{href:'#'+id,x,y,...attrs});
const translate=p=>'translate('+p.x+' '+p.y+')';
const rim='url(#rim)',gold='#ffda91';
// All light is painted behind the observations. The envelope is tangent
// to the actual band, independent of the order of the four readings.
function illuminate(band,x,y,r){
 const halo=group(band,translate({x,y}));
 circle(halo,0,0,r*1.5,'url(#corona)');
 const strands=group(halo);
 const polar=(d,a)=>[d*Math.cos(a),d*Math.sin(a)].join(' ');
 for(let i=0;i<4;i++){
  const fan=group(strands,'rotate('+(90*i-30)+')');
  let lines='';
  for(let n=0;n<21;n++){
   const a=n*Math.PI/42,b=.14+.46*Math.sin(2*a);
   const length=r/Math.cos(b);
   lines+='M'+polar(length,a-b)+'L'+polar(length,a+b)
  }
  const flecks=path(fan,lines,gold,.65,'none',.7);
  flecks.setAttribute('stroke-dasharray','.35 1.8 .65 3.2');flecks.setAttribute('stroke-linecap','round');
 }
 const edge=circle(halo,0,0,r,'none','#fff1be',1.45);
 if(!reduce.matches&&edge.animate){
  const half=Math.PI*r;
  edge.animate([{strokeDasharray:'0 '+half},{strokeDasharray:half+' 0'}],{duration:380,easing:'ease-out'});
  strands.animate([{opacity:0},{opacity:1,offset:.46},{opacity:0}],{duration:1170,fill:'forwards'})
 }
}
// The atmospheric layer is independent of the model. The same seed gives
// a stable long exposure on resize. Only a few grains shift in brightness.
function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function atmosphere(){
 const canvas=$('dust'),light=$('scintilla'),stage=$('stage');
 if(!canvas.getContext)return {draw(){},quiet(){}};
 const ctx=canvas.getContext('2d'),fx=light.getContext('2d');
 if(!ctx||!fx)return {draw(){},quiet(){}};
 let hubs=[],last='',frame=0,previous=-100,phaseB=false;
 const W=1672,H=720,pi=Math.PI;
 function flare(c,x,y,rx,ry,power,colour='255,159,61'){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  for(const [t,a] of [[0,1],[.12,.64],[.36,.27],[.65,.08],[1,0]])g.addColorStop(t,'rgba('+colour+','+(a*power)+')');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function grain(c,x,y,r,a,tint='#ffb04e'){
  c.fillStyle=tint;c.globalAlpha=Math.min(1,Math.max(0,a));
  c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();c.globalAlpha=1
 }
 function gleam(c,x,y,p){
  flare(c,x,y,56*p,56*p,.32);
  flare(c,x,y,16*p,16*p,.87);
  flare(c,x,y,37*p,1.35*p,.83,'255,214,124');
  flare(c,x,y,1.65*p,31*p,.72);
  grain(c,x,y,2.4*p,.97,'#ffecb4')
 }
 const threads=createThreads({ctx,fx,flare,grain,seed});
 const motion=()=>!reduce.matches||query.get('motion')==='on';
 let quietUntil=-2000,clock=0;
 function animate(now){
  if(document.hidden)return;
  const dt=now-previous;
  if(dt>=1000/30||!motion()){
   if(previous>=0)clock+=Math.min(dt,100);
   previous=now;
   const level=drag?0:Math.min(1,Math.max(0,(now-quietUntil)/1000));
   threads.paint(motion()?clock/1000:0,motion() ? .21+.79*level*level*(3-2*level):1)
  }
  if(motion())frame=requestAnimationFrame(animate)
 }
 function start(){
  cancelAnimationFrame(frame);previous=-100;
  if(!last||document.hidden)return;
  if(motion())frame=requestAnimationFrame(animate);else threads.paint(0,1)
 }
 function quiet(ms){quietUntil=Math.max(quietUntil,performance.now()+ms)}
 function draw(){
  const {width:w,height:h}=stage.getBoundingClientRect();
  if(!w||!h)return;
  phaseB=$('station').dataset.phase==='B';
  const density=Math.min(2,window.devicePixelRatio||1);
  const key=[w,h,density,phaseB].join('/');
  if(key===last)return;
  last=key;
  for(const c of [ctx,fx]){
   c.canvas.width=Math.round(w*density);c.canvas.height=Math.round(h*density);
   c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
   c.globalCompositeOperation='lighter'
  }
  const rng=seed(19403),spread=()=>rng()+rng()+rng()-1.5;
  hubs=[];
  const compact=w/h<1.84;
  const span=field.getBoundingClientRect().width/w*W;
  const middle=phaseB?W*.5:W*.47;
  // Do not seed any decorative spark in the working region.
  function clear(x,y){
   if(phaseB)return Math.abs(x-middle)<span*.5+9;
   const dx=(x-middle)*800/span,dy=(y/H-.48)*h*800/(w*span/W)+104;
   return (Math.pow((dx-36)/340,2)+Math.pow((dy-96)/169,2)<1)||(dy>46&&dy<233&&dx>-200&&dx<312)
  }
  threads.prepare(w,h,compact,span,phaseB,compact?655:625);
  flare(ctx,0,222,339,316,.42);
  flare(ctx,4,222,155,152,.72);
  flare(ctx,6,222,63,59,.96);
  flare(ctx,6,222,25,25,.86,'255,209,111');
  flare(ctx,1470,402,564,255,.16,'66,159,136');
  flare(ctx,770,310,539,301,.10,'53,137,123');
  // Mist and out-of-focus light on the far plane.
  for(let i=0;i<165;i++){
   const x=rng()*W,y=rng()*H;
   if(clear(x,y))continue;
   flare(ctx,x,y,rng()*132+16,rng()*74+12,rng()*.042,i%4?'212,132,52':'81,152,138')
  }
  for(let i=0;i<46;i++){
   const x=rng()*W,y=60+rng()*545,r=3+rng()*16;
   if(clear(x,y))continue;
   const haze=.03+rng()*.13,opacity=rng()*.062;
   if(threads.visible(x,y,r*2)){flare(ctx,x,y,r*2,r*2,haze);grain(ctx,x,y,r*.54,opacity)}
  }
  // Diffuse, broken reflection on the lower plane.
  const floor=compact?655:625;
  flare(ctx,826,floor,1045,103,.13);
  for(let i=0;i<350;i++){
   const x=rng()*W,y=floor+spread()*49;
   if(!clear(x,y))flare(ctx,x,y,10+rng()*157,1+rng()*22,rng()*.042)
  }
  for(let i=0;i<3700;i++){
   const x=rng()*W,y=floor+spread()*45;
   if(!clear(x,y))grain(ctx,x,y,.23+rng()**4*1.2,.03+rng()**5*.42)
  }
  // Advance the original seeded sequence without drawing any of the old
  // filaments. This keeps every random sample of the floor exactly intact.
  function skipV4(x,y){
   if(clear(x,y))return;
   rng();rng();rng();
   if(rng()<.13){rng();rng()}
   rng();
   if(rng()<.66){spread();spread();rng()}
  }
  const L=compact?90:196,R=compact?1585:1428;
  const A=[L,385],B=[compact?269:382,174],C=[compact?1380:1270,132],
    D=[R,367],E=[compact?1455:1248,488],G=[compact?287:364,floor-22];
  function arc(p,a,b,q){
   const length=Math.hypot(a[0]-p[0],a[1]-p[1])+Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(q[0]-b[0],q[1]-b[1]);
   for(let t=0;t<1;t+=(.85+rng()*3.2)/length){
    const u=1-t,at=i=>u*u*u*p[i]+3*u*u*t*a[i]+3*u*t*t*b[i]+t*t*t*q[i];
    skipV4(at(0)+spread()*.73,at(1)+spread()*.73)
   }
  }
  arc(A,[L+2,247],[B[0]-78,216],B);
  arc(B,[B[0]+22,2],[773,53],[880,103],.73);
  arc([874,39],[1022,18],[C[0]-34,35],C,.47);
  arc([921,160],[1074,138],[C[0]-102,77],C,.64);
  arc(C,[C[0]+80,179],[R+46,252],D,.94);
  arc(A,[L+140,235],[B[0]-145,216],B,.72);
  arc(B,[B[0]-119,324],[G[0]-109,513],G,1.04);
  arc(A,[L+118,438],[G[0]-161,554],G,.67);
  arc([0,223],[27,234],[L-42,349],A,.64);
  arc(C,[C[0]+87,279],[E[0]-94,362],E,.66);
  arc(D,[R-15,398],[E[0]+98,431],E);
  arc(E,[E[0]+112,617],[1113,floor-10],[1084,floor],.66);
  arc(D,[R-179,562],[894,floor+49],[663,floor+30],.75);
  arc(G,[514,floor+28],[669,floor+29],[807,floor+26],.56);
  if(!phaseB){
   for(const r of [36,73,109,155,279,357]){
    for(let i=0;i<r*3;i++){
     const a=i/(r*3)*pi*2,x=844+Math.cos(a)*r,y=floor+Math.sin(a)*r*.107;
     if(!clear(x,y)&&rng()>.14)grain(ctx,x+spread()*.6,y+spread()*.59,.37+rng()*.53,(.18+.61*Math.pow(Math.cos(a),8))*rng()+.09)
    }
   }
   flare(ctx,844,floor,243,57,.23);flare(ctx,844,floor,87,1.8,.85);
   flare(ctx,844,floor,1.65,76,.58);gleam(ctx,844,floor,.82);
   hubs.push([844,floor,1.12])
  }
  start()
 }
 window.addEventListener('resize',draw);
 document.addEventListener('visibilitychange',start);
 reduce.addEventListener?.('change',start);
 return {draw,quiet}
}
const aura=atmosphere();
const sheets=[];
let focusNight=null;
function selectNight(i){
 focusNight=focusNight===i?null:i;
 sky.dataset.focused=focusNight!==null;
 sheets.forEach(({button,g,sheet},k)=>{
  const selected=k===focusNight,muted=focusNight!==null&&!selected;
  button.setAttribute('aria-pressed',selected);
  g.style.opacity=muted?'.19':'1';
  sheet.dataset.selected=selected
 });
 if(displayed)paint(displayed)
}
for(const [i,t] of M.NIGHTS.entries()){
 const name=U.plateLabel(t);
 const button=el('button',$('nights'),name,{'aria-pressed':'false','data-night':M.nightNo(t)});
 button.onclick=()=>selectNight(i);
 const sheet=group($('glass'),'',{class:'sheet','data-index':i});
 // Only the glass is oblique. The reading coordinates stay in the model plane.
 const corners=[[-184,-53],[376,-53],[293,232],[-309,232]];
 const face='M'+corners.map(v=>v.join(' ')).join('L')+'Z';
 const refraction=path(sheet,face,'#ffb24c',3,'none',.26);
 refraction.setAttribute('filter','url(#softEdge)');
 const edge=path(sheet,face,rim,1.22,'url(#glaze)',.64);
 edge.setAttribute('class','edge');
 const glint=path(sheet,'M-309 232L-184 -53H376L293 232H-309',gold,1.15,'none',.16);
 const seam=path(sheet,'M-309 232L-184 -53 376 -53 293 232Z','#ffedb9',1.8,'url(#veil)',0);
 const rnd=seed(903+i);
 // Fine inclusions gather only against the bevel, never in the data field.
 let frost='';
 for(let k=0;k<480;k++){
  const n=k%4,p=corners[n],q=corners[(n+1)%4],t=rnd(),inset=rnd()**3*.066;
  const x=(p[0]+(q[0]-p[0])*t)*(1-inset);
  const y=(p[1]+(q[1]-p[1])*t)*(1-inset)+inset*95;
  frost+='M'+x.toFixed(1)+' '+y.toFixed(1)+'l.34 -.19'
 }
 const dust=path(sheet,frost,'#ffcf78',.72,'none',.47);
 dust.setAttribute('stroke-linecap','round');
 for(const [x,y] of corners){
  circle(sheet,x,y,17,'url(#corner)','none',1,.74);
  circle(sheet,x,y,1.42,'#fff0bd')
 }
 const g=group($('readings'),'',{class:'plate',role:'img','aria-label':name,'data-night':M.nightNo(t)});
 const nodes={};
 for(const k of ['star','jupiter']){
  const node=group(g,'',{class:'node '+k,'data-anchor':k});
  use(node,k==='star'?'starNode':'planet',0,0);
  const target=circle(node,0,0,24,'transparent');target.setAttribute('pointer-events','all');
  nodes[k]={node,target}
 }
 const points=Array.from({length:4},()=>use(g,'light',0,0,{class:'point'}));
 sheets.push({button,sheet,glint,seam,g,points,nodes})
}
function move(el,x,y){el.setAttribute('transform',translate({x,y}))}
let displayed,slide=0,ringTimer=0,anchor,settling=false;
function paint(view){
 const displayedBefore=settling?displayed:null;
 displayed=view;

 view.forEach((v,i)=>{
  const {sheet,glint,seam,points,nodes}=sheets[i];
  const dx=v.offset.x,dy=v.offset.y;
  // Edge refraction responds to motion, with no autonomous animation.
  const prev=displayedBefore?.[i].offset;
  const speed=prev?Math.min(1,Math.hypot(dx-prev.x,dy-prev.y)/2):0;
  glint.setAttribute('opacity',.16+speed*.43);
  seam.setAttribute('opacity',speed*.42);
  move(sheet,dx,dy);
  // Overlaid sheets read as a single pane. Keep the rear reflections faint.
  const overlap=Math.hypot(dx-view[0].offset.x,dy-view[0].offset.y);
  const normal=i===0?1:.13+Math.min(1,overlap/43)*(.35+speed*.23);
  sheet.setAttribute('opacity',focusNight===null?normal:(focusNight===i?1:.13));
  for(const key of ['star','jupiter']){
   const p=v[key],first=view[focusNight??0][key];
   move(nodes[key].node,p.x,p.y);
   // Coalescing identical pins leaves all four sets of light marks visible.
   nodes[key].node.style.opacity=i!==(focusNight??0)&&Math.hypot(p.x-first.x,p.y-first.y)<.05?'0':'1'
  }
  v.points.forEach((p,j)=>{points[j].setAttribute('x',p.x);points[j].setAttribute('y',p.y)})
 })
}
function hitSize(){
 const size=Math.max(22,22*M.SKY.w/Math.max(1,field.getBoundingClientRect().width));
 for(const s of sheets)for(const {target} of Object.values(s.nodes))target.setAttribute('r',size)
}
function align(to,animate){
 cancelAnimationFrame(slide);clearTimeout(ringTimer);
 $('march').replaceChildren();$('band').replaceChildren();
 const goal=M.view(to),from=displayed,begin=performance.now();
 if(animate)aura.quiet((reduce.matches?0:700)+(to==='jupiter'?1200:0));
 anchor=to;settling=!!(animate&&from&&!reduce.matches);
 function settle(){
  settling=false;paint(goal);syncFinish();
  if(to==='star'){
   const d=goal.map((p,i)=>(i?'L':'M')+p.jupiter.x+' '+p.jupiter.y).join('');
   path($('march'),d,gold,1.35);
  }
  if(to==='jupiter'&&animate){
   const {x,y}=goal[0].jupiter,r=M.pattern(to).bandRadius;
   const band=$('band');
   aura.quiet(1200);
   illuminate(band,x,y,r);
   for(const p of goal)for(const q of p.points)circle(band,q.x,q.y,8,'url(#ice)','none',1,.4);
   if(!reduce.matches&&band.animate)band.animate([{opacity:0},{opacity:1,offset:.21},{opacity:.86,offset:.7},{opacity:0}],1200);
   ringTimer=setTimeout(()=>band.replaceChildren(),1200)
  }
  if(animate&&!state().A.done)announce(to==='star'?'Οι πλάκες στερεώθηκαν στο άστρο.':to==='jupiter'?'Οι πλάκες στερεώθηκαν στον Δία.':U.pins.free)
 }
 if(!settling){settle();return}
 function frame(now){
  const u=Math.min(1,Math.max(0,(now-begin)/700));
  if(u===1||reduce.matches){settle();return}
  paint(goal.map((v,i)=>{
   const t=Math.max(0,(u-i*.035)/(1-i*.035)),f=t*t*(3-2*t);
   const lerp=(a,b)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});
   const a=from[i];
   return {offset:lerp(a.offset,v.offset),star:lerp(a.star,v.star),jupiter:lerp(a.jupiter,v.jupiter),points:v.points.map((p,j)=>lerp(a.points[j],p))}
  }));
  slide=requestAnimationFrame(frame)
 }
 slide=requestAnimationFrame(frame)
}

const pred=$('prediction'),liveDisk=group(pred,'',{class:'disk'});
circle(liveDisk,0,0,radius,'url(#crystal)',gold,1.65);
circle(liveDisk,0,0,radius-4,'none',rim,.72,.76);
path(liveDisk,'M-7 0H7M0 -7V7',gold,1);
const ghost=circle(pred,0,0,radius,'none','#fff6cb',2.2);
ghost.setAttribute('stroke-dasharray','7 6');ghost.setAttribute('class','sealed-position');
const current=b=>b.revised||b.plate;
const canMove=()=>state().A.done&&!state().B.done&&(!state().B.sealed||state().B.opened);
let drag=null;
function disk(pos){
 liveDisk.style.display=pos?'':'none';
 if(pos)move(liveDisk,pos.x,pos.y)
}
function prediction(b,opening){
 disk(current(b));ghost.style.display=b.opened?'':'none';
 if(b.opened)move(ghost,b.sealed.x,b.sealed.y);
 const reveal=$('reveal');reveal.replaceChildren();

 if(!b.opened)return;
 const obs=M.sealed(),result=b.reviseResult||b.result;
 const g=group(reveal,'',{class:'sealed-night','data-night':M.nightNo(obs.t),role:'img','aria-label':U.plateLabel(obs.t)+' · '+insideWords(result)});
 use(g,'planet',obs.jupiter.x,obs.jupiter.y,{class:'jupiter'});
 obs.points.forEach((p,i)=>{
  const inside=result.inside[i];
  circle(g,p.x,p.y,6,'#031312');
  const c=circle(g,p.x,p.y,4.7,inside?'#fff5cf':'none','#fff5cf',1.8);
  c.setAttribute('class','point');c.setAttribute('data-inside',inside)
 });
 if(opening&&!reduce.matches&&g.animate){
  g.animate([{opacity:0},{opacity:0,offset:.26},{opacity:1}],690);
  const face=group(reveal);
  path(face,'M-250 30L-132 -176H324L242 30Z',rim,.75,'url(#crystal)');
  face.style.transformOrigin='0 -223px';
  const motion=face.animate([{transform:'scaleY(.02)'},{transform:'scaleY(1)',opacity:1,offset:.67},{transform:'scaleY(1)',opacity:0}],700);
  motion.onfinish=()=>face.remove()
 }
}
function insideWords(r){return r.inside.map(v=>v?'μέσα':'έξω').join(', ')}
function announce(s){text('live',s)}
function coordinates(e){
 const r=field.getBoundingClientRect();
 return {x:((e.clientX-r.left)/r.width-.5)*M.SKY.w,y:((e.clientY-r.top)/r.height-.5)*M.SKY.h}
}
function setPlace(p){
 if(canMove())act(state().B.opened?'revise':'place',p)
}
function nudge(dx,dy,fast){
 if(!canMove())return;
 const p=current(state().B)||{x:0,y:0},k=fast?40:10;
 setPlace({x:p.x+dx*k,y:p.y+dy*k})
}
const dirs={ArrowUp:[0,-1,'↑','Πάνω'],ArrowLeft:[-1,0,'←','Αριστερά'],ArrowDown:[0,1,'↓','Κάτω'],ArrowRight:[1,0,'→','Δεξιά']};
for(const [key,[x,y,icon,name]] of Object.entries(dirs)){
 const b=el('button',$('arrows'),icon,{'aria-label':name,'data-direction':key});
 b.onclick=e=>nudge(x,y,e.shiftKey)
}
document.addEventListener('keydown',e=>{
 if(canMove()&&Object.hasOwn(dirs,e.key)&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
  e.preventDefault();const [x,y]=dirs[e.key];nudge(x,y,e.shiftKey)
 }
});
sky.onclick=e=>{
 if(state().A.done||!state().A.expect)return;
 const node=e.target.closest('[data-anchor]');if(node)act('pin',{anchor:node.dataset.anchor})
};
$('dock').onkeydown=e=>{
 if((e.key==='Enter'||e.key===' ')&&canMove()&&!state().B.plate){
  e.preventDefault();setPlace({x:0,y:0});sky.focus({preventScroll:true})
 }
};
$('dock').onclick=e=>{if(e.detail===0&&canMove()&&!state().B.plate)setPlace({x:0,y:0})};
for(const area of [sky,$('dock')]){
 area.onpointerdown=e=>{
  if(!canMove()||drag||e.button!==0||area!==sky&&state().B.plate)return;
  const start=coordinates(e),p=current(state().B);
  const grab=p&&Math.hypot(start.x-p.x,start.y-p.y)<=radius;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:grab?start.x-p.x:0,dy:grab?start.y-p.y:0};
  area.setPointerCapture(e.pointerId)
 };
 function preview(e){
  const p=coordinates(e);
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;
  if(drag.moved){p.x-=drag.dx;p.y-=drag.dy}
  return p
 }
 area.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const p=preview(e);
  if(drag.moved){disk({x:Math.min(M.SKY.w/2,Math.max(-M.SKY.w/2,p.x)),y:Math.min(M.SKY.h/2,Math.max(-M.SKY.h/2,p.y))})}
 };
 area.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  const p=preview(e),r=field.getBoundingClientRect(),dockTap=area!==sky&&!drag.moved;
  drag=null;aura.quiet(0);
  if(dockTap&&!state().B.plate)setPlace({x:0,y:0});
  else if(area===sky||(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom))setPlace(p);
  else disk(current(state().B));
  armIdle()
 };
 area.onlostpointercapture=area.onpointercancel=e=>{
  if(drag?.id===e.pointerId){drag=null;aura.quiet(0);disk(current(state().B));armIdle()}
 }
}
const buttons={},pins={};
document.querySelector('h1').textContent=U.station;
for(const [id,value] of Object.entries({intro:U.aPrompt,question:D.prompt,help:U.help,finishA:U.finishA,seal:U.seal,open:U.open,confirm:U.confirm}))text(id,value);
for(const {id,label} of D.options){
 const b=buttons[id]=el('button',$('declare'),label,{'data-value':id});
 b.onclick=()=>act('declare',{value:id})
}
for(const [k,label] of Object.entries(U.pins)){
 const b=pins[k]=el('button',$('pins'),null,{'data-pin':k});
 if(k!=='free'){
  const icon=sv('svg',b,{viewBox:'-21 -21 42 42','aria-hidden':'true'});
  use(icon,k==='star'?'starNode':'planet',0,0)
 }
 el('span',b,label);
 b.onclick=()=>act('pin',{anchor:k==='free'?null:k})
}
$('badge').querySelector('strong').textContent=U.plateLabel(M.SEALED);
for(const id of ['dock','arrows'])$(id).setAttribute('aria-label',U.plateName);
$('help').onclick=()=>act('help');
$('dismiss').onclick=()=>{show('hint',false);$('help').focus()};
$('finishA').onclick=()=>act('finish_a');
for(const k of ['seal','open','confirm'])$(k).onclick=()=>act(k);
function syncFinish(){
 const a=state().A;
 $('finishA').disabled=settling||!a.seen.star||!a.seen.jupiter
}
const expanded={A:false,B:false};
function note(which){
 const info=state()[which].l1;
 if(!info)return;
 const section=el('article',$('notes'),null,{class:'note','data-which':which});
 const toggle=el('button',section,U.l1Title+' · '+(which==='A'?'Α':'Β'),{'aria-controls':'lines'+which,'aria-expanded':expanded[which]});
 const box=el('div',section,null,{class:'lines',id:'lines'+which});
 box.hidden=!expanded[which];
 const first=which==='A'?info.expectLine:[info.classLine,info.offsetLine,info.rateLine].filter(Boolean).join(' ');
 el('p',box,first);
 for(const [label,value] of [[U.l1Shows,info.shows||info.around],[U.l1Limit,info.limit]]){
  const p=el('p',box);el('b',p,label);el('span',p,value)
 }
 toggle.onclick=()=>{
  const open=expanded[which]=!expanded[which];box.hidden=!open;
  toggle.setAttribute('aria-expanded',open);
  if(open)station.dispatch({type:'l1_open',which,auto:false})
 }
}
function notes(){
 $('notes').replaceChildren();note('B');note('A')
}
function render(type,s){
 const {A:a,B:b}=s;
 const restore=type==='restore';
 if(restore){
  if(focusNight!==null)selectNight(focusNight);
  drag=null;expanded.A=expanded.B=false;show('hint',false);
  show('station',true);hitSize()
 }
 $('station').dataset.phase=a.done?'B':'A';
 $('station').dataset.sealed=!!b.sealed;
 $('station').dataset.open=b.opened;
 if(restore||type==='finish_a')aura.draw();
 if(type==='open')aura.quiet(700);
 show('phaseA',!a.done);show('phaseB',a.done);show('help',!b.done);
 sky.dataset.pin=!!a.expect&&!a.done;
 sky.dataset.move=canMove();
 if(canMove()){
  sky.tabIndex=0;sky.setAttribute('role','group');sky.setAttribute('aria-label',U.plateName)
 }else{for(const key of ['tabindex','aria-label','role'])sky.removeAttribute(key)}
 $('declare').classList.toggle('locked',!!a.order.length);
 for(const [k,btn] of Object.entries(buttons)){
  btn.disabled=!!a.order.length;btn.setAttribute('aria-pressed',a.expect===k)
 }
 for(const [k,btn] of Object.entries(pins)){
  btn.disabled=!a.expect;btn.setAttribute('aria-pressed',(a.anchor||'free')===k);
  btn.dataset.seen=!!a.seen[k]
 }
 const goal=a.done?'star':a.anchor;
 if(restore||goal!==anchor||type==='pin')align(goal,!restore);
 syncFinish();
 $('badge').querySelector('small').textContent=b.opened?U.plateName:U.sealedBadge;
 text('promptB',b.done?b.l1.classLine:b.opened?U.reviseHint:b.sealed?U.plateName:U.bPrompt);
 text('revision',b.reviseResult?F.reviseLine(b.reviseResult):'');
 show('tuner',canMove());$('dock').dataset.ready=!b.plate;
 $('dock').setAttribute('aria-disabled',!!b.plate);$('dock').tabIndex=b.plate?-1:0;
 show('seal',!b.sealed);$('seal').disabled=!b.plate;
 show('open',b.sealed&&!b.opened);show('confirm',b.opened&&!b.done);
 if(!drag)prediction(b,type==='open');
 if(restore||type==='finish_a'||type==='open')notes();
 if(type==='confirm')cards()
}
// Read-only views after confirmation. Only the existing projection changes.
const review=el('div',$('station'),null,{class:'plate-review',role:'group','aria-label':'Επανεξέταση πλακών'});
$('stage').closest('.loom').before(review);review.hidden=true;
const projections=[['result','Πρόβλεψη'],[null,'Χωριστές πλάκες'],['star','Στο άστρο'],['jupiter','Στον Δία']];
const viewButtons=projections.map(([key,label],i)=>{
 const btn=el('button',review,label,{type:'button','aria-pressed':String(i===0)});
 btn.onclick=()=>{
  if(!state().B.done)return;
  const result=key==='result';
  $('station').dataset.phase=result?'B':'A';
  for(const id of ['prediction','reveal'])$(id).style.display=result?'':'none';
  viewButtons.forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
  align(result?'star':key,true);aura.draw();announce(label);
 };
 return btn
});
function cards(){
 if(!state().B.done)return;
 review.hidden=false;
 for(const c of station.evidence()){
  const entry=el('details',$('notes'),null,{class:'card'});
  el('summary',entry,c.title);el('p',entry,c.logText);el('p',entry,'Tabula Motus · επινοημένο όργανο και καταγραφές τεσσάρων νυχτών.')
 }
}
function act(type,data={}){
 const r=station.dispatch({type,...data});if(!r.ok)return;
 if(type!=='idle')show('hint',false);
 if(r.hint){
  $('hint').querySelector('span').textContent=r.hint.text;show('hint',true);
  announce(r.hint.text)
 }
 if(type==='declare')announce(F.EXPECT[data.value].label);
 if(type==='finish_a'||type==='open'){
  const which=type==='finish_a'?'A':'B';
  expanded.A=which==='A';expanded.B=which==='B';
  station.dispatch({type:'l1_open',which,auto:true});notes();
  announce((which==='B'?insideWords(r.result)+'. ':'')+r.l1.text);
  if(which==='A')sky.focus({preventScroll:true});else $('confirm').focus({preventScroll:true});
  const overflow=$('notes').getBoundingClientRect().top-window.innerHeight+106;
  if(overflow>0)window.scrollBy({top:Math.min(overflow,Math.max(0,sky.getBoundingClientRect().top)),behavior:reduce.matches?'instant':'smooth'})
 }
 if(type==='place'||type==='revise'){
  announce(U.plateName+(r.result?' · '+insideWords(r.result)+' · '+r.line:''))
 }
 if(type==='seal'){$('open').focus({preventScroll:true});announce('Η πρόβλεψη σφραγίστηκε.')}
 if(type==='confirm'){
  announce(station.evidence()[1].logText);$('notes').querySelector('button').focus({preventScroll:true})
 }
 armIdle()
}
let timer;
function armIdle(){
 clearTimeout(timer);
 if(!document.hidden&&!state().B.done)timer=setTimeout(()=>{
  if(!drag&&$('hint').hidden)act('idle',{ms:Hints.CONFIG.idleMs})
 },Hints.CONFIG.idleMs)
}
function teacherView(s){
 const out=$('teacher').querySelector('div');out.replaceChildren();
 for(const line of TeacherView.lines(s))el('p',out,line)
}
if(teacher){
 show('teacher',true);
 $('export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(TeacherView.exportSummary(state()),null,2)],{type:'application/json'}));
  a.download='Tabula_Motus.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
}else $('teacher').remove();
// Report intrinsic content height, including notes, never the iframe viewport.
if(window.parent!==window&&typeof ResizeObserver==='function'){
 document.documentElement.classList.add('ep-embedded');
 let pending=0;
 function measure(){
  cancelAnimationFrame(pending);
  pending=requestAnimationFrame(()=>{
   const height=$('station').getBoundingClientRect().height;
   if(height>0)parent.postMessage({channel:'episteme-8f',kind:'tabula',type:'layout',height},'*')
  })
 }
 new ResizeObserver(measure).observe($('station'));
 document.addEventListener('fullscreenchange',measure);
 window.addEventListener('resize',measure);
}
const bridge=createBridge({station,parent:window.parent,self:window,location});
station.onChange((type,s)=>{
 if(!bridge)try{localStorage.setItem(KEY,JSON.stringify(station.snapshot()))}catch{}
 if(teacher)teacherView(s);
 if(!['l1_open','idle','help','open_plates'].includes(type))render(type,s);
 if(type==='restore'){
  if(!s.events.some(e=>e.type==='plates_open'))station.dispatch({type:'open_plates'});
  cards();armIdle()
 }
});
for(const event of ['pointerdown','keydown','visibilitychange'])document.addEventListener(event,armIdle);
window.addEventListener('resize',hitSize);
if(!bridge){
 let save=null;
 try{
  if(query.get('reset')==='1')localStorage.removeItem(KEY);
  else save=JSON.parse(localStorage.getItem(KEY))
 }catch{}
 station.connect(save)
}
})();