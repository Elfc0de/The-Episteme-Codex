'use strict';
const Instrument=(()=>{
const {targets,marks,pointsFor,wrap,OPTIONS}=Engine;
let config=Store.state.config;
const change=Store.change;
const $=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tau=2*Math.PI;
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
let pen,seed;
function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function fill(x,y,w,h,c){pen.fillStyle=c;pen.fillRect(x,y,w,h)}
function oval(x,y,w,h,c,a=0){pen.beginPath();pen.ellipse(x,y,w,h,a,0,tau);pen.fillStyle=c;pen.fill()}
function line(points,c,width=0){
 pen.beginPath();pen.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)pen.lineTo(points[i],points[i+1]);
 if(width){pen.strokeStyle=c;pen.lineWidth=width;pen.stroke()}else{pen.closePath();pen.fillStyle=c;pen.fill()}
}
function grad(x,y,u,v,...colors){
 const g=pen.createLinearGradient(x,y,u,v);
 colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
}
function haze(x,y,r,c){const g=pen.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');oval(x,y,r,r,g)}
function arch(x,y,w,h,c){
 pen.beginPath();pen.arc(x,y+w/2,w/2,Math.PI,tau);pen.lineTo(x+w/2,y+h);pen.lineTo(x-w/2,y+h);pen.fillStyle=c;pen.fill()
}
function tower(p,dark){
 seed=772;
 fill(119,100,162,730,grad(119,0,281,0,'#856344','#e6c497','#ba8e61','#755439'));
 fill(281,100,25,730,'#67492f');
 for(let y=100;y<805;y+=8){
  for(let x=119;x<281;){
   const w=Math.min(281-x,10+rand()*21);fill(x,y,w-.7,7.3,'rgba(87,41,20,'+rand()*.28+')');x+=w
  }
  fill(119,y,162,.55,'#66472b88')
 }
 line([106,101,200,7,313,101],grad(110,0,312,0,'#704631','#ac6543','#523523','#382a20'));
 for(let i=0;i<44;i++)line([200,7,108+i*4.7,100],'#e8bc8655',.7);
 for(const y of [95,191,210,280,292]){
  fill(112,y,194,9,grad(0,y,0,y+9,'#f1d6a4','#a17d56','#4a3522'));fill(119,y+9,162,4,'#42331c55')
 }
 for(let i=0;i<4;i++){
  const x=148+i*35;
  arch(x,124,32,67,'#ddbc8b');arch(x,128,26,63,'#2a2119');arch(x,132,22,59,'#111812');
  fill(x-16,141,5,50,'#cda573');fill(x-17,140,8,4,'#f0d7a5')
 }
 pen.save();pen.translate(148,140);pen.rotate((p-.5)*.454);
 fill(-1,0,2,14,'#a78854');line([-12,31,-8,26,-6,16,0,10,6,16,8,26,12,31],grad(-12,0,12,0,'#48351c','#fbe197','#7d5829','#c9a464'));
 fill(-11,29,22,2,'#d5af67');oval(0,34,2.4,3,'#937143');pen.restore();
 line([218,132,213,124,219,117,214,109],'#30251b',2.2);
 fill(153,229,94,48,'#674e30');fill(157,233,86,40,'#e1c798');
 pen.font='bold 19px Georgia';pen.textAlign='center';pen.fillStyle='#37271c';pen.fillText('M·D·C·X',200,260);
 for(let i=0;i<2700;i++)fill(119+rand()*162,106+rand()*290,rand()*1.5,.65,'#25160e30');
 if(dark){fill(193,165,14,20,'#704f29');line([193,165,200,159,207,165],'#a68345')}
}
const RING_TEXT=['SIDEREVS NVNCIVS','PATAVII','ANNO MDCX','OBSERVATIO','MENSVRA','EXPERIENTIA','TESTIMONIVM','FIDES'].join(' · ')+' · '; // 100 γράμματα = 100 θέσεις
const T_RING=96,T_GEAR=14,RING_PITCH=512,MOD=2*RING_PITCH/T_RING,GEAR_PITCH=T_GEAR*MOD/2,DIST=RING_PITCH+GEAR_PITCH;
function brass(g,soft){
 const m=g.createConicGradient?g.createConicGradient(.2,0,0):g.createLinearGradient(-500,-500,500,500);
 (soft?['#7b5d33','#c9a468','#6a4d2a','#dcbd80','#7b5d33']:['#4c341e','#ba9155','#46321e','#e7c68c','#6c4a26','#342419','#f0d69a','#745333','#4c341e'])
  .forEach((c,i,a)=>m.addColorStop(i/(a.length-1),c));return m
}
function teeth(g,N,rp,add,ded,psi0){
 const P=tau/N,rt=rp+add,rr=rp-ded;g.beginPath();
 for(let j=0;j<N;j++){
  const t=psi0+j*P;
  [[rr,t-.31*P],[rt,t-.125*P],[rt,t+.125*P],[rr,t+.31*P]].forEach(([r,a],i)=>{const x=r*Math.cos(a),y=r*Math.sin(a);(j===0&&i===0)?g.moveTo(x,y):g.lineTo(x,y)})
 }
 g.closePath()
}
function annulus(g,r1,r2,style){g.beginPath();g.arc(0,0,r1,0,tau);g.arc(0,0,r2,0,tau,true);g.fillStyle=style;g.fill()}
function circle(g,r,stroke,w){g.beginPath();g.arc(0,0,r,0,tau);g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
function drawRing(){
 const g=$('ring').getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,1040,1040);g.translate(520,520);
 teeth(g,T_RING,RING_PITCH,MOD*.75,MOD,-Math.PI/2);g.fillStyle=brass(g);g.fill();g.strokeStyle='#1b120a';g.lineWidth=1.4;g.stroke();
 g.save();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(0,0,437,0,tau);g.fill();g.restore();   // άνοιγμα για το τζάμι
 annulus(g,504,437,brass(g));                                   // κύριο σώμα
 annulus(g,481,437,'#0d1714');                                  // αυλάκι με τα γράμματα
 circle(g,504,'#1b120a',2);circle(g,500,'#f0d69a66',1.2);circle(g,481.5,'#00000088',3);circle(g,479,'#f0d69a55',1);circle(g,438,'#f0d69a77',1.4);
 for(let i=0;i<100;i++){                                         // κλίμακα: 100 θέσεις, μακριά σημάδια ανά 5
  g.save();g.rotate(i*tau/100);const long=i%5===0;
  g.strokeStyle=long?'#1c1209':'#2a1b0e99';g.lineWidth=long?3.2:1.6;g.beginPath();g.moveTo(0,-498);g.lineTo(0,long?-483:-490);g.stroke();
  if(long){g.strokeStyle='#f0d69a55';g.lineWidth=1;g.beginPath();g.moveTo(2,-498);g.lineTo(2,-484);g.stroke()}
  g.restore()
 }
 g.font='600 27px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
 for(let i=0;i<100;i++){                                         // cryptex: ένα γράμμα ανά θέση
  const ch=RING_TEXT[i];if(ch===' ')continue;
  g.save();g.rotate(i*tau/100);g.translate(0,-459);
  g.fillStyle='#00000099';g.fillText(ch,1.2,1.8);g.fillStyle=ch==='·'?'#c9a46888':'#e1c48b';g.fillText(ch,0,0);g.restore()
 }
}
function drawHousing(){
 const g=$('lens').getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,1040,1040);g.translate(520,520);
 const sh=g.createRadialGradient(0,0,437,0,0,456);sh.addColorStop(0,'#000000d0');sh.addColorStop(1,'#00000000');    // σκιά του εσωτερικού χείλους πάνω στον δακτύλιο
 annulus(g,456,437,sh);
 annulus(g,437,421,brass(g));annulus(g,421,412,'#15150e');annulus(g,412,403,brass(g));annulus(g,403,394,'#020a09');
 circle(g,436,'#f0d69a88',1.4);circle(g,403.5,'#f0d69a66',1.2);circle(g,412,'#00000088',2);
 g.save();g.beginPath();g.arc(0,0,395,0,tau);g.clip();
 const edge=g.createRadialGradient(0,0,235,0,0,396);edge.addColorStop(0,'transparent');edge.addColorStop(.85,'#0b171640');edge.addColorStop(1,'#020909f5');
 g.beginPath();g.arc(0,0,396,0,tau);g.fillStyle=edge;g.fill();
 g.beginPath();g.ellipse(-135,-280,172,22,-.45,0,tau);g.fillStyle='#fff5cd16';g.fill();g.restore();
 g.beginPath();g.moveTo(-14,-519);g.lineTo(14,-519);g.lineTo(0,-481);g.closePath();                      // δείκτης
 g.fillStyle='#fff0ad';g.fill();g.strokeStyle='#2a1b0e';g.lineWidth=2;g.stroke()
}
function drawGear(id,dir){
 const c=$(id),g=c.getContext('2d'),P=tau/T_GEAR;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,340,340);g.scale(2,2);g.translate(85,85);
 teeth(g,T_GEAR,GEAR_PITCH,MOD*.75,MOD,dir-P/2);                // κενό απέναντι από τον δακτύλιο: σωστή εμπλοκή
 g.fillStyle=brass(g,true);g.fill();g.strokeStyle='#1b120a';g.lineWidth=1.2;g.stroke();
 annulus(g,GEAR_PITCH-MOD-4,GEAR_PITCH-MOD-6,'#2a1b0e88');
 g.save();g.globalCompositeOperation='destination-out';
 for(let i=0;i<5;i++){g.beginPath();g.arc(Math.cos(i*tau/5)*39,Math.sin(i*tau/5)*39,13.5,0,tau);g.fill()}g.restore();
 for(let i=0;i<5;i++){g.beginPath();g.arc(Math.cos(i*tau/5)*39,Math.sin(i*tau/5)*39,13.5,0,tau);g.strokeStyle='#1b120a';g.lineWidth=1.4;g.stroke()}
 circle(g,GEAR_PITCH-MOD-5,'#f0d69a66',.9);
 const hub=g.createRadialGradient(-3,-3,1,0,0,13);hub.addColorStop(0,'#f0d69a');hub.addColorStop(1,'#5a4025');
 g.beginPath();g.arc(0,0,13,0,tau);g.fillStyle=hub;g.fill();g.strokeStyle='#1b120a';g.lineWidth=1.4;g.stroke();
 g.beginPath();g.arc(0,0,4,0,tau);g.fillStyle='#1b120a';g.fill()
}
function drawMachine(){
 drawHousing();drawRing();
 drawGear('gearR',5*Math.PI/4);drawGear('gearL',7*Math.PI/4)    // κατευθύνσεις προς το κέντρο του δακτυλίου: 225° και 315°
}
let audio=null;
function ratchet(){
 if($('vibrate').getAttribute("aria-pressed")==="true"&&navigator.vibrate&&matchMedia('(pointer:coarse)').matches)navigator.vibrate(6);
 if($('sound').getAttribute('aria-pressed')!=='true')return;
 try{
  audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();
  const t=audio.currentTime,o=audio.createOscillator(),v=audio.createGain();
  o.type='square';o.frequency.setValueAtTime(2100,t);o.frequency.exponentialRampToValueAtTime(420,t+.03);
  v.gain.setValueAtTime(.03,t);v.gain.exponentialRampToValueAtTime(.0001,t+.05);o.connect(v);v.connect(audio.destination);o.start(t);o.stop(t+.055)
 }catch(e){}
}
function blur(f){return Math.min(12,Math.max(0,Math.abs(f-62)-2)*.5)}


function paintMetal(){
 drawMachine();
 const g=$('outer').getContext('2d');g.translate(650,650);
 annulus(g,644,527,brass(g));
 annulus(g,619,548,'#13251f');annulus(g,601,568,brass(g,true));
 for(const r of [639,629,615,606,565,554,536])circle(g,r,'#321f10',3);
 for(let i=0;i<180;i++){
  g.rotate(tau/180);g.fillStyle=i%5?'#52391c':'#f1d399';g.fillRect(-2,-635,4,i%5?13:21);
  g.fillStyle='#372411';g.fillRect(-1,-598,2,i%5?11:25);
  if(i%30===0){g.beginPath();g.arc(0,-582,11,0,tau);g.fill();g.fillStyle='#d9bb81';g.fillRect(-7,-583,14,2)}
 }
 g.fillStyle='#f9de95';g.beginPath();g.moveTo(-14,-640);g.lineTo(14,-640);g.lineTo(0,-603);g.fill()
}
function background(target){
 const c=surface(760,760);pen=c.getContext('2d');
 pen.translate(380,380);pen.scale(3.8,3.8);
 fill(-100,-100,200,200,grad(0,-100,0,100,'#030d12','#102323','#080f12'));
 seed=1812;
 for(let i=0;i<13000;i++)fill(rand()*200-100,rand()*200-100,.4,.4,'#dde4c70a');
 if(target==='tower'){
  pen.save();pen.translate(-200,-175);tower(0,true);pen.restore();
  fill(-100,-100,200,200,'#03141ed5')
 }else{
  haze(0,0,29,'#ddbc7444');
  oval(0,0,6.6,6.2,grad(-6,-4,6,6,'#fff6d2','#e1b980','#876349'));
  for(const y of [-3,-1,2,4])line([-4.8,y,0,y+.5,4.8,y],'#76503499',.7)
 }
 return c
}
const backdrops={tower:background('tower'),sky:background('sky')};
function viewport(c,s){
 pen=c.getContext('2d');const size=c.width;
 pen.setTransform(1,0,0,1,0,0);
 pen.drawImage(backdrops[s.target],0,0,size,size);
 pen.translate(size/2,size/2);pen.scale(size/200,size/200);
 if(s.lens===2)fill(-100,-100,200,200,'#101c1c92');
 const points=s.points||pointsFor(s);
 for(const p of points){
  const center=s.target==='tower'&&p.x===0&&p.y===0;
  haze(p.x,p.y,center?22:5.8,center?'#ffbf57bd':'#ffe6b587');
  oval(p.x,p.y,center?4.6:1.75,center?4.6:1.75,'#fff1c9')
 }
 c.style.filter='blur('+(s.method==='near'?0:blur(s.focus)*(c.clientWidth||300)/300)+'px)';
 c.setAttribute('role','img');c.setAttribute('aria-label',targets[s.target]+' · '+(s.method==='near'||Math.abs(s.focus-62)<=5?points.length+' φωτεινά σημεία':'Διάχυτο φως'))
}
function vista(){
 pen=$('vista').getContext('2d');seed=541;
 fill(0,0,600,200,grad(0,0,0,200,'#081620','#305052','#907755'));
 for(let i=0;i<72;i++)oval(rand()*600,rand()*115,.8,.8,'#d7e6d3aa');
 haze(119,59,25,'#ebe6ab55');oval(119,59,5,5,'#fff3c9');
 for(let i=0;i<2;i++)for(let x=0;x<600;x+=22){
  const y=114+rand()*36+i*30;
  fill(x,y,28,110,i?'#101914':'#27302a');line([x-3,y,x+12,y-17,x+29,y],'#17211b')
 }
 pen.save();pen.translate(364,12);pen.scale(.47,.47);tower(.5,true);pen.restore();
 fill(414,11,104,189,'#06111699');haze(458,94,15,'#ffd472ae');oval(458,94,3,3,'#fff1bb')
}
function sync(redraw=true){
 const {focus,rotation,lens,target}=config;
 $('focus').value=focus;$('rotation').value=rotation;
 $('degrees').textContent=Math.round(rotation)+'°';
 $('focus').setAttribute('aria-valuetext',Store.teacher?focus+' από 100':'Ρύθμιση εστίασης');
 $('rotation').setAttribute('aria-valuetext',Math.round(rotation)+' μοίρες');
 $('ring').style.transform='rotate('+focus*3.6+'deg)';
 $('outer').style.transform='rotate('+rotation+'deg)';
 for(const id of ['gearL','gearR'])$(id).style.transform='rotate('+(-focus*3.6*T_RING/T_GEAR)+'deg)';
 for(const id of Object.keys(targets))$(id).setAttribute('aria-pressed',String(target===id));
 [...$('case').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(lens===i)));
 if(redraw)viewport($('scene'),config);
 else $('scene').style.filter='blur('+(blur(focus)*$('scene').clientWidth/300)+'px)'
}
function adjust(key,v){
 const next=key==='rotation'?wrap(Math.round(v*100)/100):Math.max(0,Math.min(100,Math.round(v)));
 if((key==='focus'||OPTIONS.rotationClicks)&&Math.floor(config[key]/5)!==Math.floor(next/5))ratchet();
 change(key,next);sync();

}
let grip;
const machine=$('machine');
function polar(e){
 const b=machine.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
 return {a:Math.atan2(y,x),r:Math.hypot(x,y)/b.width}
}
machine.onpointerdown=e=>{
 const p=polar(e);
 if(grip||e.button!==0||p.r<.26||p.r>.51)return;
 const key=p.r>.395?'rotation':'focus';
 grip={key,a:p.a,id:e.pointerId,v:config[key]};machine.setPointerCapture(e.pointerId)
};
machine.onpointermove=e=>{
 if(grip?.id!==e.pointerId)return;
 const a=polar(e).a,d=a-grip.a;grip.a=a;
 grip.v+=Math.atan2(Math.sin(d),Math.cos(d))/tau*(grip.key==='rotation'?360:100);
 if(grip.key==='focus')grip.v=Math.max(0,Math.min(100,grip.v));
 adjust(grip.key,grip.v)
};
machine.onlostpointercapture=()=>grip=null;
for(const key of ['focus','rotation']){
 $(key).oninput=e=>adjust(key,Number(e.target.value));
 $(key).onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();adjust(key,config[key]*1+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(key==='rotation'?5:1))
 }
}
for(const [id,key,d] of [['less','focus',-1],['more','focus',1],['ccw','rotation',-5],['cw','rotation',5]])$(id).onclick=()=>adjust(key,config[key]+d);
for(const id of ['sound','vibrate'])$(id).onclick=()=>{$(id).setAttribute('aria-pressed',String($(id).getAttribute('aria-pressed')!=='true'));ratchet()};
function switchTo(key,value){
 if(config[key]===value)return;
 change(key,value);ratchet();sync();
 if(!reduced.matches&&$('glass').animate)$('glass').animate([{opacity:.12,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:380})
}
for(const id of Object.keys(targets))$(id).onclick=()=>switchTo('target',id);
marks.forEach((mark,i)=>{
 const b=document.createElement('button');b.textContent=mark;b.setAttribute('aria-label','Φακός '+(i+1));b.onclick=()=>switchTo('lens',i);$('case').append(b)
});

function take(observer){
 const s=Store.capture(observer);ratchet();
 $('note').textContent='Καταγραφή '+s.id+' · '+targets[s.target]+' · '+observer+(Store.state.slots.some(v=>v.plateId===s.id)?'':' · Στο συρτάρι')
}
$('take').onclick=()=>take('Εγώ');$('guest').onclick=()=>take('Δεύτερος παρατηρητής');
window.EpistemeBoard.onChange(type=>{if(type==='restore'){config=Store.state.config;sync()}});
paintMetal();vista();sync();
return {viewport,sync,blur,ratchet}
})();