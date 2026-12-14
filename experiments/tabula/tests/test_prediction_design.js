'use strict';
/* Ελέγχει ότι η σφραγισμένη νύχτα ΔΕΝ περνιέται τυχαία ούτε με τυφλή στρατηγική, και ότι ένας παίκτης που εκτιμά τη μετατόπιση του Δία περνά συχνά.
   Το «καλός παίκτης» είναι υπόθεση [Υ]: κανονικό σφάλμα σ στη θέση της πλάκας γύρω από τη σωστή θέση. ΔΕΝ είναι μέτρηση ανθρώπων. */
const {Motus:M,check,done,rng,gauss}=require('./lib.js');
console.log('test_prediction_design');
const r=rng(20261213),N=20000,hw=M.SKY.w/2,hh=M.SKY.h/2;
const share=(f)=>{let k=0;for(let i=0;i<N;i++)if(f()===4)k++;return k/N};
const T=M.jupiter(M.SEALED);
const rate={};
rate.random=share(()=>M.compare({x:(r()*2-1)*hw,y:(r()*2-1)*hh}).count);
[15,30,45].forEach(sg=>rate['good'+sg]=share(()=>M.compare({x:T.x+gauss(r)*sg,y:T.y+gauss(r)*sg}).count));
/* ακριβές εμβαδόν του χώρου όπου η πλάκα κλείνει και τα τέσσερα (πλέγμα 2 μονάδων) */
let ok=0,tot=0;for(let x=-hw;x<hw;x+=2)for(let y=-hh;y<hh;y+=2){tot++;if(M.compare({x,y}).count===4)ok++}
const area=ok/tot;
console.log('  random '+(rate.random*100).toFixed(1)+'% · εμβαδόν περιοχής επιτυχίας '+(area*100).toFixed(1)+'% · καλός σ=15: '+(rate.good15*100).toFixed(0)+'% σ=30: '+(rate.good30*100).toFixed(0)+'% σ=45: '+(rate.good45*100).toFixed(0)+'%');
check('P1 τυχαία τοποθέτηση σε όλο το πεδίο περνά ≤ 8%',rate.random<=.08,(rate.random*100).toFixed(1)+'%');
check('P2 το εμβαδόν της περιοχής επιτυχίας είναι 4–8% του πεδίου',area>=.04&&area<=.08,(area*100).toFixed(1)+'%');
check('P3 κανένας από τους γνωστούς Δίες (νύχτες 1–4) δεν περιέχει ούτε ένα σημείο',M.NIGHTS.every(t=>M.compare(M.jupiter(t)).count===0));
const worst=M.blindStrategies();
check('P4 καμία από τις '+worst.length+' ντετερμινιστικές τυφλές τοποθετήσεις δεν περνά',worst.every(b=>b.margin>0),'ελάχιστο περιθώριο '+Math.min(...worst.map(b=>b.margin)).toFixed(0));
check('P5 ο «καλός παίκτης» σ=15 περνά ≥ 95%',rate.good15>=.95,(rate.good15*100).toFixed(0)+'%');
check('P6 ο «καλός παίκτης» σ=30 περνά 75–95% (ούτε πολύ εύκολο ούτε πολύ δύσκολο)',rate.good30>=.75&&rate.good30<=.95,(rate.good30*100).toFixed(0)+'%');
check('P7 ο «καλός παίκτης» σ=45 περνά ≥ 60%',rate.good45>=.6,(rate.good45*100).toFixed(0)+'%');
/* ευαισθησία στη νύχτα: ±0,5 ημέρες, κανένας στάσιμος ή τυφλός δεν περνά */
const savedSealed=M.SEALED;
const probe=t=>{const rec=M.record(t),Jt=M.jupiter(t);return {stay:M.compare(M.jupiter(3),rec).count,stay1:M.compare(M.jupiter(0),rec).count,ideal:M.compare(Jt,rec).count,blind:Math.min(...M.blindStrategies().map(b=>Math.max(...rec.points.map(p=>Math.hypot(p.x-b.center.x,p.y-b.center.y)))-M.LIMITS.plateRadius))}};
[12.5,13,13.5].forEach(t=>{const p=probe(t);check('P8 νύχτα '+(t+1)+': στάσιμες θέσεις 0/4, ιδανική 4/4, τυφλές > 0',p.stay===0&&p.stay1===0&&p.ideal===4&&p.blind>0,JSON.stringify(p))});
/* φρουρός σχεδιασμού: με μετατόπιση 21 ανά νύχτα η κοινή μετατόπιση (63) δεν ξεπερνά αρκετά τη μέγιστη ακτίνα της ομάδας (62) */
const {variant}=require('./lib.js');
const low=variant('drift21',s=>s.replace('perNight:28','perNight:21'));
const lowS3=low.selftest().find(x=>x.name.startsWith('S3'));
check('P9 με μετατόπιση 21 ανά νύχτα ο έλεγχος S3 αποτυγχάνει (γι\' αυτό το κατώτατο όριο είναι 28)',lowS3&&!lowS3.ok,lowS3&&lowS3.detail);
done();
