'use strict';
// Design coordinates from thread_reference.json. These curves never enter Motus.
function createThreads({fx,ctx,flare,grain,seed}){
 const nodes=[[385,172],[195,384],[363,604],[1270,134],[1428,367],[1247,487]];
 // cx, cy, rx, ry, rotation, start, span (degrees)
 const arcs=[
  [742.6,641.8,438.1,597.4,157.1,11.5,103.9],
  [736.1,243.5,318,555,76.4,-95.9,26.7],
  [736.1,243.5,318,555,76.4,54,74.6],
  [859.4,406,199.1,561.2,79.7,-105,91.8],
  [859.4,406,199.1,561.2,79.7,47.2,63.7],
  [748.5,298.9,274.9,568.9,72.3,38,26.8],
  [748.5,298.9,274.9,568.9,72.3,86.1,89.2],
  [748.5,298.9,274.9,568.9,72.3,260.4,39.3],
  [248.7,254.1,135.4,368.5,126.9,-46.1,78.8],
  [974.8,180.1,210.7,497.7,117.9,-168.9,89.7],
  [802.4,373.3,228,705.3,79.4,112.1,44.6],
  [802.4,373.3,228,705.3,79.4,264,65.3],
  [871.6,431.1,137.4,432.1,108.9,215.1,80.2]
 ];
 const rad=Math.PI/180,clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const W=1672,H=720;
 let visible,scale,tracks=[],hubs=[],halo,star;
 function sprite(size,draw){
  const c=document.createElement('canvas');
  c.width=c.height=size;draw(c.getContext('2d'),size/2);return c
 }
 function prepare(w,h,compact,span,phaseB,floor){
  const random=seed(12091),stretch=compact?(1585-90)/(1428-196):1;
  scale=(w/W)/(h/H);
  const fit=compact?1:Math.min(scale,1.25);
  // Preserve the photographed upper curves. Fold the low left arcs into
  // the available height above the unchanged v4 reflection.
  function project(x,y){
   let X=836+(x-836)*stretch;
   // Ease the low-left and high-right intersections away from the glass.
   X-=62*smooth(1-Math.hypot(x-363,y-604)/131);
   X+=11*smooth(1-Math.hypot(x-1270,y-134)/76);
   if(compact){
    const small=clamp((span/W-.74)/.24);
    const shift=[-146,-37,-20,176,79,248];
    for(let i=0;i<6;i++)X+=shift[i]*small*smooth(1-Math.hypot(x-nodes[i][0],y-nodes[i][1])/231);
    y+=39*small*smooth(1-Math.hypot(x-363,y-604)/170);
    y-=91*small*smooth(1-Math.hypot(x-1270,y-134)/182);
   }
   const lowLeft=x<535;
   const hinge=lowLeft?433:493, end=lowLeft?604:665;
   const extra=Math.max(0,y-hinge);
   const ratio=(end-hinge)*fit/(end-hinge*fit);
   const k=Math.max(0,ratio-1)/(end-hinge);
   return [X,fit*(Math.min(y,hinge)+extra/(1+k*extra))]
  }
  hubs=nodes.map(([x,y])=>project(x,y));
  // Distance outside the union of every free and anchored sheet with
  // a 40-unit guard. Linear interpolation stays inside this swept hull.
  const offsets=[null,'star','jupiter'].flatMap(a=>Motus.view(a).map(v=>v.offset));
  const k=800/span;
  const minX=Math.min(...offsets.map(v=>v.x+.439*v.y));
  const maxX=Math.max(...offsets.map(v=>v.x+.291*v.y));
  const top=Math.min(...offsets.map(v=>v.y))-53,base=Math.max(...offsets.map(v=>v.y))+232;
  function room(x,y){
   if(phaseB)return Math.abs(x-W/2)-span/2-9;
   const u=(x-W*.47)*k,v=(y-H*.48)*k/scale+104;
   const d=Math.max(top-v,v-base,(-207+minX-u-.439*v)/1.093,(u+.291*v-360.6-maxX)/1.042);
   return (d-40)/k
  }
  visible=(x,y,r)=>room(x,y)>r+2;
  const floorRoom=(x,y)=>(Math.hypot((x-844)/365,(y-floor)/49)-1)*49;
  function projectArc([cx,cy,rx,ry,angle,start,sweep],index){
   const cs=Math.cos(angle*rad),sn=Math.sin(angle*rad),n=Math.ceil((sweep+10)*14);
   const raw=[],near=nodes.map(()=>({d:Infinity}));
   for(let i=0;i<=n;i++){
    const a=(start-5+(sweep+10)*i/n)*rad;
    const u=rx*Math.cos(a),v=ry*Math.sin(a),x=cx+u*cs-v*sn,y=cy+u*sn+v*cs;
    raw.push({x,y});
    nodes.forEach(([X,Y],j)=>{
     const d=Math.hypot(x-X,y-Y);
     if(d<near[j].d)near[j]={d,x,y,dx:X-x,dy:Y-y,i}
    })
   }
   // The fit has small residuals at the intersections. A smooth local
   // displacement preserves a continuous tangent on both sides.
   const links=near.filter(p=>p.d<28);
   let distance=0;
   const curve=raw.map(({x,y},i)=>{
    let X=x,Y=y;
    for(const a of links){
     const f=smooth(1-Math.hypot(x-a.x,y-a.y)/Math.max(36,a.d*1.7));
     X+=a.dx*f;Y+=a.dy*f
    }
    const [px,py]=project(X,Y);
    return {x:px,y:py,end:Math.min(i,n-i)/n}
   });
   const samples=[];
   for(let i=1;i<=n;i++){
    const a=curve[i-1],b=curve[i],len=Math.hypot(a.x-b.x,(a.y-b.y)*scale**-1);
    a.s=distance;
    while(samples.length<distance+len){
     const t=(samples.length-distance)/len,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
     const clearance=Math.min(room(x,y),floorRoom(x,y));
     const d=Math.min(...hubs.map(([u,v])=>Math.hypot(x-u,(y-v)/scale)));
     const nearNode=smooth(1-d/61);
     const fade=smooth((clearance-4)/8)*smooth(a.end/.036)*smooth((H-y)/30);
     const light=(.52+.087*Math.sin(samples.length*.019+index)+.29*nearNode)*fade;
     samples.push({x,y,fade,light,d})
    }
    distance+=len
   }
   curve[n].s=distance;
   const dots=[];
   for(let s=0;s<samples.length;){
    const t=random(),r=t<.21?1.77+random()*.57:.79+random()*.77;
    dots.push({s,r,p:.69+random()*.49});
    s+=5+random()**1.55*7.2
   }
   const packets=[];
   for(const hit of links){
    const origin=curve[hit.i].s;
    for(const sign of [-1,1]){
     const range=sign===1?distance-origin:origin;
     if(range<89)continue;
     const stride=Math.min(range,230);
     packets.push({origin,sign,range,stride,phase:stride*random(),speed:26+random()*30,len:45+random()*30})
    }
   }
   return {samples,dots,packets,speed:(index%2?-1:1)*(11+random()*8)}
  }
  tracks=arcs.map(projectArc);
  halo=sprite(32,(c,r)=>flare(c,r,r,r,r,.61));
  star=sprite(128,(c,r)=>{
   c.globalCompositeOperation='lighter';
   flare(c,r,r,52,52,.24);flare(c,r,r,18,18,.75);
   flare(c,r,r,43,1.9,.98,'255,224,151');flare(c,r,r,1.95,39,.94,'255,212,110');
   grain(c,r,r,2.5,1,'#fff2c0')
  });
  const sizes=[.95,1.04,.74,1.09,1,.77];
  hubs.forEach(([x,y],i)=>{
   const p=Math.max(0,Math.min(sizes[i],room(x,y)/44,Math.max(0,Math.abs(x-844)-365)/60+floorRoom(x,y)/37));
   hubs[i]=[x,y,p];
   if(p>0)ctx.drawImage(star,x-64*p,y-64*p*scale,128*p,128*p*scale)
  })
 }
 function paint(t,brightness){
  fx.clearRect(0,0,W,H);
  const boost=[0,0,0,0,0,0];
  for(const {samples,dots,packets,speed} of tracks){
   const length=samples.length;
   for(const dot of dots){
    const s=((dot.s+t*speed)%length+length)%length;
    const a=samples[s|0];if(!a.fade)continue;
    const b=samples[Math.min(length-1,1+(s|0))],f=s%1;
    const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
    const intensity=brightness*a.light*dot.p;
    grain(fx,x,y,dot.r,intensity,'#ffb455');
    if(dot.r>1.75){
     fx.globalAlpha=intensity*.48;fx.drawImage(halo,x-5,y-5*scale,10,10*scale);fx.globalAlpha=1
    }
   }
   for(const p of packets){
    const offset=(p.phase+t*p.speed)%p.stride;
    for(let head=offset;head<p.range+p.len;head+=p.stride){
     const first=samples[Math.round(p.origin+p.sign*head)];
     if(first&&first.d<13){
      for(let j=0;j<hubs.length;j++){
       const [x,y]=hubs[j];
       const d=Math.hypot(x-first.x,(y-first.y)/scale);
       boost[j]=Math.max(boost[j],smooth(1-d/(p.speed*.24)))
      }
     }
     for(let k=0;k<p.len;k+=1.75){
      if(head<k)break;
      const a=samples[Math.round(p.origin+p.sign*(head-k))];
      if(!a||!a.fade)continue;
      const power=brightness*a.fade*(1-k/p.len)**1.55;
      grain(fx,a.x,a.y,1.04,power*.48,'#ffce77');
      fx.globalAlpha=.24*power;fx.drawImage(halo,a.x-6,a.y-6*scale,12,12*scale);fx.globalAlpha=1
     }
    }
   }
   // Dense samples close the last few gaps where the dots meet.
   for(let i=0;i<length;i+=2){
    const a=samples[i];
    if(a.d<21&&a.fade)grain(fx,a.x,a.y,.79,brightness*.26*a.fade*smooth(1-a.d/29),'#ffbd68')
   }
  }
  hubs.forEach(([x,y,p],i)=>{
   if(!boost[i]||!p)return;
   fx.globalAlpha=.28*boost[i]*brightness;
   fx.drawImage(star,x-64*p,y-64*p*scale,128*p,128*p*scale);
   fx.globalAlpha=1
  })
 }
 return {prepare,paint,visible:(x,y,r)=>visible(x,y,r)}
}
