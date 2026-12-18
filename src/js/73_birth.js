/* 7e · Birth of Knowledge. Astra prototype adapted with Greek captions, 18s Canvas sequence.
   Isolated sandbox; visual only. Parent sends only play/still. SVG fallback stays available. */
setup.Birth=(function(){
'use strict';
// Both the sandbox and the synthesis use the original Birth canvas renderer.
function birthScene(canvas,projection){
const ctx=canvas.getContext("2d"),tau=2*Math.PI;
if(!ctx)throw new Error("Canvas unavailable");
let seed=41627;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,t)=>a+(b-a)*t;
const vertices=[[0,-1.17,0],[.83,0,0],[0,1.17,0],[-.83,0,0],[.09,-.04,.64]],faces=[[0,1,4],[1,2,4],[2,3,4],[3,0,4]];
const centroid=f=>[0,1,2].map(k=>f.reduce((s,n)=>s+vertices[n][k],0)/3);
const dust=Array.from({length:1500},()=>[random(),random(),random(),random()]);
const stars=Array.from({length:460},(_,i)=>{const f=faces[i%4],a=random(),b=random()*(1-a);
 const target=[0,1,2].map(k=>vertices[f[0]][k]*a+vertices[f[1]][k]*b+vertices[f[2]][k]*(1-a-b));
 if(i%3===0){const u=random();target.forEach((v,k)=>target[k]=mix(vertices[f[0]][k],vertices[f[1]][k],u))}
 return {target,start:[(random()-.5)*3.65,(random()-.5)*2.65,(random()-.5)*2.8],k:random(),s:random(),phase:random()*tau}});
let w,h,cx,cy,scale,t=0;
const bg=document.createElement("canvas");
function resize(box=canvas.getBoundingClientRect()){w=box.width;h=box.height;const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);
 if(projection){cx=w*.5;cy=h*.5;scale=Math.min(w,h)*.228}else{
 cx=w*(w<=700?.50:.674);cy=h*(w<=700?.52:.486);scale=w<=700?Math.min(w*.265,h*.177):Math.min(w*.157,h*.259);
 }
 bg.width=Math.round(w);bg.height=Math.round(h);const b=bg.getContext("2d");
 for(const [x,y,z,q] of dust){const px=x*w,py=y*h;b.fillStyle='rgba(179,204,217,'+(.03+q*.27)+')';b.fillRect(px,py,z*1.35+.3,z*1.35+.3)}
 }

function glow(x,y,r,c,a){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+c+','+a+')');g.addColorStop(.24,'rgba('+c+','+a*.36+')');g.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)}
function line(a,b,color,width=1){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function draw(){ctx.clearRect(0,0,w,h);ctx.drawImage(bg,0,0,w,h);const yaw=.36+.57*ease(t/18),pitch=-.19+.26*ease(t/18),sn=Math.sin(yaw),cs=Math.cos(yaw);
 function projectOrbit([x,y,z]){const xx=x*cs+z*sn,zz=z*cs-x*sn,yy=y*Math.cos(pitch)-zz*Math.sin(pitch),depth=y*Math.sin(pitch)+zz*Math.cos(pitch),p=4.8/(4.8-depth);return {x:cx+scale*p*xx,y:cy+scale*p*yy,z:depth,p}}
 // Settle face-on so both diagonals bisect one another in the final frame.
 const settle=1-ease(t/15.5),turn=-.4*settle,tilt=.14*settle;
 function project([x,y,z]){
   const u=x*Math.cos(turn)+z*Math.sin(turn),v=z*Math.cos(turn)-x*Math.sin(turn);
   const depth=y*Math.sin(tilt)+v*Math.cos(tilt),p=4.8/(4.8-depth);
   return {x:cx+scale*p*u,y:cy+scale*p*(y*Math.cos(tilt)-v*Math.sin(tilt)),z:depth,p}
 }
 const warm="245,195,114",cool="122,217,231",white="255,239,201",ink=(c,a)=>'rgba('+c+','+a+')';
 glow(cx,cy,scale*2.35,"57,107,133",.16);glow(cx-scale*.29,cy+scale*.12,scale*1.25,"160,121,67",.08);
 // Project each inclined orbit so its near and far arcs have different weights.
 for(let ring=0;ring<5;ring++){const radius=[1.54,1.59,1.89,1.43,1.97][ring],incl=[.17,.17,.50,.92,.16][ring],tilt=[-.28,-.28,.17,-.87,-.28][ring];
 function orbit(a,r=radius){const x=r*Math.cos(a),y=r*Math.sin(a)*incl,z=r*Math.sin(a)*.58;
 return projectOrbit([x*Math.cos(tilt)-y*Math.sin(tilt),x*Math.sin(tilt)+y*Math.cos(tilt),z])}
 let prev=orbit(0);for(let n=1;n<=160;n++){const a=tau*n/160,pt=orbit(a);if(ring!==4||n%3===0)line(prev,pt,ink(ring<2?warm:cool,(ring===0?.26:.12)*(.68+.32*Math.sin(a))),.7);
 if(ring===0&&n%2===0)line(pt,orbit(a,radius+(n%10===0?.044:.017)),ink(warm,.38),.8);prev=pt}
 const bead=orbit(.72+ring*1.65+t*.024);glow(bead.x,bead.y,7,ring<2?warm:cool,.3);ctx.fillStyle=ink(ring<2?warm:cool,.8);ctx.fillRect(bead.x-1,bead.y-1,2,2)}
 const sheets=faces.map((f,i)=>{const c=centroid(f),amount=ease((t-7.7-i*.46)/4.85),v=f.map(n=>vertices[n].map((x,k)=>c[k]*(1+(1-amount)*.88)+(x-c[k])*(.78+.22*amount)));
 return {pts:v.map(project),i,opacity:ease((t-7.25-i*.45)/2.25),depth:project(c).z}}).sort((a,b)=>a.depth-b.depth);
 for(const {pts,i,opacity} of sheets){if(!opacity)continue;const [a,b,c]=pts,col=i===2||i===3?warm:cool;
 ctx.save();ctx.globalAlpha=opacity;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();
 const grad=ctx.createLinearGradient(a.x,a.y,b.x,b.y);grad.addColorStop(0,ink(col,.33));grad.addColorStop(.46,ink(col,.035));grad.addColorStop(.83,ink(col,.13));grad.addColorStop(1,ink(white,.38));ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle=ink(col,.73);ctx.lineWidth=1.05;ctx.stroke();ctx.clip();
 for(let j=1;j<40;j++){const u=j/40;line({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)},{x:mix(a.x,c.x,u),y:mix(a.y,c.y,u)},ink(col,j%5===0?.17:.047),.65)}
 for(let j=1;j<15;j++){const u=j/15;line({x:mix(b.x,a.x,u),y:mix(b.y,a.y,u)},{x:mix(b.x,c.x,u),y:mix(b.y,c.y,u)},ink(col,.09),.65)}ctx.restore()}
 const positions=stars.map(o=>{const u=ease((t-1.6-o.k*2.2)/(9.3+o.s*1.7));return project(o.start.map((v,k)=>mix(v+Math.sin(t*.23+o.phase+k)*.10,o.target[k],u)))});
 const links=ease((t-2)/4)*(1-.69*ease((t-9)/6));
 if(links>0){for(let i=0;i<130;i++){const a=positions[i];for(let j=i+1;j<130;j++){const b=positions[j],dist=Math.hypot(a.x-b.x,a.y-b.y)/scale;if(dist<.43&&Math.abs(a.z-b.z)<.55)line(a,b,ink(i%3?cool:warm,(1-dist/.43)*.45*links),.72)}}}
 positions.forEach((a,i)=>{const o=stars[i],col=o.s>.55?warm:cool,r=(.36+1.05*o.s*o.s)*a.p;
 if(o.s>.91)glow(a.x,a.y,r*7,col,.25);
 ctx.fillStyle=ink(col,.26+o.s*.65);ctx.beginPath();ctx.arc(a.x,a.y,r,0,tau);ctx.fill()});
 const end=ease((t-12.5)/3.3);if(end){for(const v of vertices){const a=project(v);glow(a.x,a.y,scale*.13,warm,.45*end);glow(a.x,a.y,4,white,end)}
 const a=project(vertices[4]),pulse=Math.exp(-Math.pow((t-15.35)/.94,2));glow(a.x,a.y,scale*(.24+pulse*.5),warm,.19+ .36*pulse)}
}
return {resize,paint(seconds){t=seconds;draw()}};
}
var source="<!doctype html>\n<html lang=\"el\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"theme-color\" content=\"#070d14\">\n<title>Birth of Knowledge · The Episteme Codex<\/title>\n<style>\n*{box-sizing:border-box} :root{color-scheme:dark;--gold:#ddbd80;--ink:#eeece5;--dim:#a1afbb;--mono:Consolas,\"Courier New\",monospace}\nbody{margin:0;color:var(--ink);background:#070d14;font:14px Arial,sans-serif}\nmain{position:relative;isolation:isolate;min-height:460px;height:100vh;height:100svh;overflow:hidden;background:radial-gradient(ellipse at 68% 47%,#122331,#080e16 52%,#06090e 85%)}\ncanvas{position:absolute;inset:0;width:100%;height:100%;z-index:-1}\nheader,footer,.scene,.phase{position:absolute;left:5.2%;right:5.2%}\nheader{top:0;height:85px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #aebac526}\n.brand{display:flex;align-items:center;gap:14px;font:12px Georgia,serif;letter-spacing:.23em;text-transform:uppercase}\n.brand svg{width:34px;height:39px;color:var(--gold)}\n.motion,button{color:inherit;background:transparent;border:0;cursor:pointer;font:11px var(--mono);letter-spacing:.06em}\nbutton{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:40px;padding:4px 10px}\nbutton:focus-visible{outline:2px solid var(--gold);outline-offset:3px}button:hover{color:#ffe0a6}\n.switch{width:25px;height:14px;border:1px solid #78838b;border-radius:20px;position:relative}.switch:after{content:\"\";position:absolute;top:3px;left:3px;width:6px;height:6px;background:#a0abb3;border-radius:50%}[aria-pressed=true] .switch:after{left:14px;background:var(--gold)}\n.scene{top:28%;pointer-events:none;right:auto}\n.eyebrow,.phasehead,.time{font:10px var(--mono);letter-spacing:.18em;text-transform:uppercase}\n.eyebrow{display:flex;gap:11px;align-items:center;color:var(--gold)}.eyebrow:before{content:\"\";height:1px;width:32px;background:var(--gold)}\nh1{font:normal clamp(42px,6.65vw,100px)/.98 Georgia,\"Times New Roman\",serif;letter-spacing:-.065em;margin:24px 0}\nh1 em{font-weight:normal;color:#e3c698}\n.phase{bottom:110px;right:auto}.phasehead{color:var(--gold)}.phasehead span{color:#8796a2;margin-left:10px}\n.phase p{font:italic 19px/1.5 Georgia,serif;color:#ccced0;margin:10px 0 0}\nfooter{bottom:23px}.rail{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}\n.track{height:2px;background:#adb9c02b}.track i{display:block;width:100%;height:100%;background:var(--gold);transform-origin:left;transform:scaleX(0)}\n.transport{display:flex;align-items:center;justify-content:space-between;margin-top:12px}.time{color:#a5b0ba;letter-spacing:.1em}.time b{font-weight:normal;color:#eee7db}.actions{display:flex;align-items:center;gap:16px}.actions button:last-child{border:1px solid #b6bdc040;border-radius:3px;padding-inline:16px}.actions svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.5}\n@media(max-width:700px){main{min-height:650px}header{height:66px}.brand{font-size:10px;gap:7px}.brand svg{width:25px}.motion{font-size:10px;letter-spacing:0;padding:4px}.scene{top:14%}h1{font-size:clamp(32px,8vw,56px);margin:14px 0}h1 br{display:none}h1 em:before{content:\" \"}.phase{bottom:114px}.phase p{font-size:16px}.actions{gap:4px}.time{font-size:9px}footer{bottom:18px}}\n@media(max-height:620px) and (min-width:701px){main{min-height:460px}header{height:60px}.scene{top:23%}h1{font-size:57px}.phase{bottom:86px}.phase p{font-size:16px}footer{bottom:6px}}\n<\/style>\n<\/head>\n<body><main>\n<canvas id=\"sky\" role=\"img\" aria-label=\"An orbital study in cyan and gold. Particles connect and four triangular facets meet in a luminous diamond.\"><\/canvas>\n<header><div class=\"brand\"><svg viewBox=\"0 0 36 42\" fill=\"none\" stroke=\"currentColor\" aria-hidden=\"true\"><path d=\"M18 2 34 31 18 40 2 31Z M18 2v38M2 31l16-10 16 10M8 20l10 5 10-5\"/><\/svg>The Episteme Codex<\/div><button id=\"motion\" class=\"motion\" aria-pressed=\"false\"><span class=\"switch\"><\/span>Μειωμένη κίνηση<\/button><\/header>\n<section class=\"scene\"><div class=\"eyebrow\">SEQUENCE 01 · ΓΕΝΝΗΣΗ ΤΗΣ ΓΝΩΣΗΣ<\/div><h1>Birth of<br><em>Knowledge<\/em><\/h1><\/section>\n<section class=\"phase\" aria-live=\"polite\" aria-atomic=\"true\"><div class=\"phasehead\" id=\"phase\"><\/div><p id=\"verse\"><\/p><\/section>\n<footer><div class=\"rail\" aria-hidden=\"true\"><div class=\"track\"><i><\/i><\/div><div class=\"track\"><i><\/i><\/div><div class=\"track\"><i><\/i><\/div><div class=\"track\"><i><\/i><\/div><\/div><div class=\"transport\"><div class=\"time\"><b id=\"time\">00:00<\/b> / 00:18<\/div><div class=\"actions\"><button id=\"replay\"><svg viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M3 6a5.5 5.5 0 1 1-.2 4M3 2v4h4\"/><\/svg>Επανάληψη<\/button><button id=\"skip\">Παράλειψη<svg viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"m5 3 5 5-5 5m7-10v10\"/><\/svg><\/button><\/div><\/div><\/footer>\n<\/main><script>\n\"use strict\";\n"+birthScene.toString()+"\nconst $=id=>document.getElementById(id),scene=birthScene($(\"sky\"),false),clamp=x=>Math.max(0,Math.min(1,x));\nconst phases=[[\"Παρατήρηση\",\"Χίλια σημεία, το καθένα μόνο του.\"],[\"Συσχέτιση\",\"Ένα σημείο δίνει νόημα σε ένα άλλο.\"],[\"Σύνθεση\",\"Τέσσερα επίπεδα συγκλίνουν γύρω από μια ιδέα.\"],[\"Κατανόηση\",\"Το μοτίβο γίνεται ένας τρόπος να βλέπεις.\"]];\nconst cuts=[0,4.2,8.6,14.4,18],bars=[...document.querySelectorAll(\".track i\")];\nlet t=0,last=null,frame=0,phase=-1,reduced=matchMedia(\"(prefers-reduced-motion: reduce)\").matches,override=false;\nfunction resize(){scene.resize();draw()}\nfunction draw(){scene.paint(t);\n const index=t<cuts[1]?0:t<cuts[2]?1:t<cuts[3]?2:3;\n if(index!==phase){phase=index;$(\"phase\").innerHTML=\"0\"+(index+1)+\" <span>\"+phases[index][0]+\"<\/span>\";$(\"verse\").textContent=phases[index][1]}\n $(\"time\").textContent=\"00:\"+String(Math.floor(t)).padStart(2,\"0\");bars.forEach((b,i)=>b.style.transform=\"scaleX(\"+clamp((t-cuts[i])/(cuts[i+1]-cuts[i]))+\")\");\n $(\"skip\").disabled=t>=18;$(\"skip\").style.opacity=t>=18?.42:1}\nfunction tick(now){if(last!==null)t=Math.min(18,t+(now-last)/1000);last=now;draw();if(t<18)frame=requestAnimationFrame(tick)}\nfunction play(start){cancelAnimationFrame(frame);last=null;t=start;draw();if(!document.hidden&&t<18)frame=requestAnimationFrame(tick)}\nfunction showMode(){ $(\"motion\").setAttribute(\"aria-pressed\",String(reduced));play(reduced?18:0)}\n$(\"skip\").onclick=()=>play(18);$(\"replay\").onclick=()=>play(reduced?18:0);\n$(\"motion\").onclick=()=>{override=true;reduced=!reduced;showMode()};\nmatchMedia(\"(prefers-reduced-motion: reduce)\").addEventListener(\"change\",e=>{if(!override){reduced=e.matches;showMode()}});\ndocument.addEventListener(\"visibilitychange\",()=>{cancelAnimationFrame(frame);last=null;if(!document.hidden&&t<18)frame=requestAnimationFrame(tick)});\nwindow.addEventListener(\"resize\",resize);resize();play(18);\nwindow.addEventListener(\"message\",e=>{if(e.source!==parent||!e.data||e.data.type!==\"ec-birth-command\")return;if(e.data.play)play(reduced?18:0);else play(18)});\n$(\"motion\").setAttribute(\"aria-pressed\",String(reduced));parent.postMessage({type:\"ec-birth-ready\"},\"*\");\n<\/script><\/body><\/html>\n";
var instances=new WeakMap();
function attach(root,autoplay){
  if(typeof document==='undefined'||typeof window==='undefined'||!document.createElement)return;
  if(instances.has(root))return;
  var iframe=document.createElement('iframe');if(!('srcdoc' in iframe))return;
  iframe.className='ec-birth-frame';iframe.title='Γέννηση της γνώσης · κινηματογραφική οπτικοποίηση';iframe.setAttribute('sandbox','allow-scripts');
  var state={frame:iframe,ready:false,play:!!autoplay};instances.set(root,state);
  function send(){if(state.ready&&iframe.contentWindow)iframe.contentWindow.postMessage({type:'ec-birth-command',play:state.play},'*');}
  state.send=send;
  var timeout;
  function cleanup(){window.removeEventListener('message',onMessage);clearTimeout(timeout);}
  function onMessage(event){if(event.source!==iframe.contentWindow||!event.data||event.data.type!=='ec-birth-ready')return;cleanup();state.ready=true;iframe.classList.add('is-ready');root.classList.add('ec-birth-ready');send();}
  window.addEventListener('message',onMessage);
  timeout=setTimeout(function(){cleanup();if(!state.ready){iframe.remove();instances.delete(root);}},5000);
  iframe.srcdoc=source;root.appendChild(iframe);
}
function command(root,play){var state=instances.get(root);if(!state){attach(root,play);return;}state.play=play;state.send();}
return {attach:attach,command:command,projection:canvas=>birthScene(canvas,true)};
}());
