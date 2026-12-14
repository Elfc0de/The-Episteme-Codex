'use strict';
/* DEV-09 · Tabula Motus · μηχανή αναφοράς (χωρίς DOM).
   Καθαρή γεωμετρία και κριτήρια: δεν κρατά κατάσταση παίκτη (βλ. session.js).
   Σήμανση: [Κ] ίδιο με τον κώδικα του παιχνιδιού · [Ε] ελέγχθηκε με προσομοίωση · [Υ] προσωρινή τιμή που εκκρεμεί. */
const Motus=(()=>{
/* [Κ] Το ίδιο μοντέλο κίνησης με το νυχτερινό εργαστήριο (src/js/00_core.js night.moons, 40_night.js pos()):
   x = a·sin(2πt/P + asin(x0/a)), πάνω σε άξονα με κλίση TILT. Οι κωδικοί σωμάτων είναι ΕΣΩΤΕΡΙΚΟΙ (δεν φτάνουν στον παίκτη). */
const MODEL={cal:{a:95,x0:-62,P:16.69},gan:{a:54,x0:-28,P:7.15},io:{a:21,x0:12,P:1.77},eur:{a:34,x0:30,P:3.55}};
const BODIES=['cal','gan','io','eur'];
const TILT_DEG=8;
/* Ουρανός: παράθυρο 800×520 μονάδων, κέντρο (0,0), y προς τα κάτω. */
const SKY={w:800,h:520};
const NIGHTS=[0,1,2,3];            /* ανοικτές καταγραφές: ημέρες από τη νύχτα 1 [Κ] */
const SEALED=13;                   /* σφραγισμένη καταγραφή, ημέρα 13 από τη νύχτα 1 [Ε, Παράρτημα Α.4] */
const nightNo=t=>t+1;              /* αριθμός νύχτας που βλέπει ο παίκτης: ημέρα 0 = «νύχτα 1», άρα η σφραγισμένη είναι η «νύχτα 14» */
const DRIFT={perNight:28,angleDeg:35}; /* μετατόπιση του Δία ως προς τα σταθερά άστρα· ≥28 εγκρίθηκε από τον Lefteris. Κατεύθυνση: πάνω-δεξιά [Υ] */
const J0={x:-100,y:130};           /* [Ε] επιλέχθηκε ώστε καμία τυφλή τοποθέτηση (κέντρο πεδίου, γωνίες, μέσα άκρων, κέντρο των γνωστών νυχτών) να μην περνά */
const STAR={x:250,y:150};          /* μακρινό σταθερό άστρο [Υ] */
const SCATTER=[{x:0,y:0},{x:36,y:-22},{x:-28,y:34},{x:18,y:46}]; /* αρχική μη ευθυγράμμιση των τεσσάρων πλακών [Υ] */
const LIMITS={
 minDrift:28,        /* εγκεκριμένο κατώτατο όριο, μονάδες ανά νύχτα */
 marchRatio:1.25,    /* η μετατόπιση του Δία σε 3 νύχτες πρέπει να ξεπερνά τη μέγιστη ακτίνα της ομάδας κατά ≥25% [Υ] */
 plateRadius:120,    /* ακτίνα της πλάκας πρόβλεψης [Ε: Παράρτημα Α.4]. Η τιμή 120 δοκιμάστηκε· 100 και 130 δεν έχουν δοκιμαστεί με το t=13 */
 minSeparation:20,   /* ελάχιστη απόσταση σημείων στη σφραγισμένη νύχτα, για να μην επικαλύπτονται */
 windowMargin:30,  /* ελάχιστο περιθώριο των σημείων από το άκρο του παραθύρου */
 minNovelty:100,     /* η διάταξη της σφραγισμένης νύχτας να μην μοιάζει με καμία ανοικτή */
 band:'maxRadius'
};
const rad=Math.PI/180;
const phase=b=>Math.asin(MODEL[b].x0/MODEL[b].a);
const along=(b,t)=>MODEL[b].a*Math.sin(2*Math.PI*t/MODEL[b].P+phase(b));
const axis={x:Math.cos(TILT_DEG*rad),y:Math.sin(TILT_DEG*rad)};
const v={x:DRIFT.perNight*Math.cos(DRIFT.angleDeg*rad),y:-DRIFT.perNight*Math.sin(DRIFT.angleDeg*rad)};
const jupiter=t=>({x:J0.x+v.x*t,y:J0.y+v.y*t});
const add=(p,q)=>({x:p.x+q.x,y:p.y+q.y});
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
/* Το «πλάτος» κάθε σώματος στη νύχτα t, ως προς τον Δία. */
const rel=(b,t)=>along(b,t);
/* Καταγραφή νύχτας. Τα σημεία ταξινομούνται από αριστερά προς δεξιά και παίρνουν id ΑΝΑ ΚΑΤΑΓΡΑΦΗ (p1…p4).
   ΚΑΝΟΝΑΣ R-ID: τα id δεν αντιστοιχούν σε σώμα· ο παίκτης δεν πρέπει ποτέ να δει γραμμή που ενώνει «το ίδιο σημείο» ανάμεσα σε νύχτες
   (η ταυτότητα δεν προκύπτει από τα δεδομένα [Ε, Παράρτημα Α.1]). Το πεδίο `body` υπάρχει μόνο όταν ζητηθεί ρητά (internal:true). */
function record(t,opt){
 const J=jupiter(t);
 const pts=BODIES.map(b=>({body:b,rel:rel(b,t)})).sort((p,q)=>p.rel-q.rel).map((p,i)=>{
  const o={id:'p'+(i+1),x:J.x+p.rel*axis.x,y:J.y+p.rel*axis.y,rel:p.rel};
  if(opt&&opt.internal)o.body=p.body;return o;
 });
 return {t,jupiter:J,star:{...STAR},points:pts};
}
const records=()=>NIGHTS.map(t=>record(t));
const sealed=()=>record(SEALED);
const bandRadius=()=>Math.max(...NIGHTS.flatMap(t=>BODIES.map(b=>Math.abs(rel(b,t)))));
const commonShift=()=>dist(jupiter(NIGHTS[NIGHTS.length-1]),jupiter(NIGHTS[0]));
/* Μετατόπιση κάθε πλάκας για τη στερέωση: null = αρχική διασπορά, 'star' = κανένα, 'jupiter' = ο Δίας της νύχτας 1. */
function offsets(anchor){
 if(anchor==='star')return NIGHTS.map(()=>({x:0,y:0}));
 if(anchor==='jupiter')return NIGHTS.map(t=>({x:J0.x-jupiter(t).x,y:J0.y-jupiter(t).y}));
 return SCATTER.map(o=>({...o}));
}
/* Όψη των τεσσάρων πλακών για μια στερέωση. */
function view(anchor){
 const off=offsets(anchor);
 return records().map((r,i)=>({t:r.t,offset:off[i],star:add(r.star,off[i]),jupiter:add(r.jupiter,off[i]),points:r.points.map(p=>({id:p.id,x:p.x+off[i].x,y:p.y+off[i].y}))}));
}
/* Τι φαίνεται σε κάθε στερέωση. Δεν είναι βαθμολογία: περιγράφει το φαινόμενο που αποκαλύπτεται. */
function pattern(anchor){
 const br=bandRadius(),cs=commonShift();
 if(anchor==='star')return {kind:'march',commonShift:cs,bandRadius:br,ratio:cs/br,holds:cs>=LIMITS.marchRatio*br};
 if(anchor==='jupiter'){
  const V=view('jupiter');const maxR=Math.max(...V.flatMap(p=>p.points.map(q=>dist(q,p.jupiter))));
  const starTravel=dist(V[0].star,V[V.length-1].star);
  return {kind:'band',bandRadius:br,measuredMax:maxR,starTravel,holds:maxR<=br+1e-9};
 }
 return {kind:'scatter',holds:false};
}
/* Λέξεις κατεύθυνσης για την ανατροφοδότηση (dx, dy από το κέντρο της πλάκας προς την ομάδα· y προς τα κάτω). */
function directionWords(dx,dy,r){
 const R=r||LIMITS.plateRadius,amt=d=>{const a=Math.abs(d)/R;return a<.5?'λίγο':a<1.2?'αρκετά':'πολύ'};
 const parts=[];
 if(Math.abs(dx)>=.15*R)parts.push(amt(dx)+(dx>0?' πιο δεξιά':' πιο αριστερά'));
 if(Math.abs(dy)>=.15*R)parts.push(amt(dy)+(dy>0?' πιο κάτω':' πιο πάνω'));
 return parts.length?parts.join(' και ')+' από το κέντρο της πλάκας':'σχεδόν στο κέντρο της πλάκας';
}
/* Ρυθμός που υπονοεί η θέση της πλάκας: πόσο μακριά από τον Δία της νύχτας 4, ανά νύχτα που μεσολαβεί, σε σχέση με τις τέσσερις καταγραφές. */
const RATE={still:.25,slow:.75,fast:1.25,dirOffDeg:25};
function rateClass(ratio){return ratio<RATE.still?'still':ratio<RATE.slow?'slow':ratio<=RATE.fast?'same':'fast'}
/* Σύγκριση της πλάκας (κέντρο c) με τη σφραγισμένη καταγραφή. ΔΕΝ είναι βαθμός: ταξινομεί σε enclosed / partial / outside. */
function compare(c,rec){
 const s=rec||sealed(),r=LIMITS.plateRadius;
 const inside=s.points.map(p=>dist(p,c)<=r);
 const count=inside.filter(Boolean).length;
 const g={x:s.points.reduce((a,p)=>a+p.x,0)/4,y:s.points.reduce((a,p)=>a+p.y,0)/4};
 const last=jupiter(NIGHTS[NIGHTS.length-1]);
 const d={x:g.x-c.x,y:g.y-c.y};
 const gap=SEALED-NIGHTS[NIGHTS.length-1];
 const implied=dist(c,last)/gap,ratio=implied/DRIFT.perNight;
 /* γωνία ανάμεσα στη μετατόπιση που υπονοεί η πλάκα και στη μετατόπιση των τεσσάρων νυχτών (null αν η πλάκα είναι πάνω στον Δία της νύχτας 4) */
 let angleDiff=null;
 if(implied>1e-6){
  const dot=((c.x-last.x)*v.x+(c.y-last.y)*v.y)/(dist(c,last)*DRIFT.perNight);
  angleDiff=Math.acos(Math.max(-1,Math.min(1,dot)))/rad;
 }
 const rc=rateClass(ratio);
 return {inside,count,cls:count===4?'enclosed':count>0?'partial':'outside',
  groupCenter:g,jupiter:s.jupiter,offset:d,distance:Math.hypot(d.x,d.y),words:directionWords(d.x,d.y,r),
  impliedPerNight:implied,rateRatio:ratio,rate:rc,angleDiffDeg:angleDiff,dirOff:angleDiff!==null&&rc!=='still'&&angleDiff>RATE.dirOffDeg};
}
/* Ντετερμινιστικές «τυφλές» τοποθετήσεις: δεν χρησιμοποιούν τη μετατόπιση του Δία. margin = πόσο πέρα από την ακτίνα της πλάκας
   βρίσκεται το πιο μακρινό σημείο της σφραγισμένης νύχτας (>0 σημαίνει ότι η τοποθέτηση ΔΕΝ περνά). */
function blindStrategies(){
 const r=LIMITS.plateRadius,S=sealed().points,hw=SKY.w/2,hh=SKY.h/2;
 const recs=records(),pool=recs.flatMap(q=>[q.jupiter,...q.points]);
 const mean=a=>({x:a.reduce((s,p)=>s+p.x,0)/a.length,y:a.reduce((s,p)=>s+p.y,0)/a.length});
 const xs=pool.map(p=>p.x),ys=pool.map(p=>p.y);
 const C={centre:{x:0,y:0},centroidKnown:mean(pool),bboxKnown:{x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2},
  jupiterNight1:jupiter(0),jupiterNight4:jupiter(3),jupiterMean:mean(NIGHTS.map(jupiter)),
  halfRate:{x:jupiter(3).x+.5*(SEALED-3)*v.x,y:jupiter(3).y+.5*(SEALED-3)*v.y},
  cornerTR:{x:hw-90,y:-(hh-90)},cornerTL:{x:-(hw-90),y:-(hh-90)},cornerBR:{x:hw-90,y:hh-90},cornerBL:{x:-(hw-90),y:hh-90},
  midTop:{x:0,y:-(hh-100)},midBottom:{x:0,y:hh-100},midLeft:{x:-(hw-100),y:0},midRight:{x:hw-100,y:0}};
 return Object.entries(C).map(([name,c])=>({name,center:c,margin:Math.max(...S.map(p=>dist(p,c)))-r}));
}
/* Έλεγχοι σχεδιασμού (τρέχουν και στον browser με ?selftest=1). */
function selftest(){
 const R=[],ok=(n,c,d)=>R.push({name:n,ok:!!c,detail:d||''});
 const tab={0:[-62,-28,12,30],1:[-31,18,-18,10],2:[4,51,21,-34],3:[39,47,-20,4]};
 ok('S1 θέσεις των τεσσάρων νυχτών = όσες δίνει το εργαστήριο του παιχνιδιού [Ε]',NIGHTS.every(t=>{const row=BODIES.map(b=>Math.round(rel(b,t)));return JSON.stringify(row)===JSON.stringify(tab[t]);}));
 ok('S2 μετατόπιση ≥ εγκεκριμένο όριο',DRIFT.perNight>=LIMITS.minDrift,DRIFT.perNight);
 ok('S3 κοινή μετατόπιση ≥ marchRatio × ακτίνα ομάδας',commonShift()>=LIMITS.marchRatio*bandRadius(),commonShift().toFixed(1)+' vs '+(LIMITS.marchRatio*bandRadius()).toFixed(1));
 const all=[...NIGHTS,SEALED].map(t=>record(t)),inWin=p=>Math.abs(p.x)<=SKY.w/2-LIMITS.windowMargin&&Math.abs(p.y)<=SKY.h/2-LIMITS.windowMargin;
 ok('S4 όλα εντός παραθύρου ουρανού με περιθώριο',all.every(r=>inWin(r.jupiter)&&inWin(r.star)&&r.points.every(inWin)));
 const sv=view('jupiter').concat(view('star'));
 ok('S5 άστρο εντός παραθύρου και στις δύο στερεώσεις',sv.every(p=>inWin(p.star)));
 const sp=sealed().points,minSep=Math.min(...sp.flatMap((p,i)=>sp.slice(i+1).map(q=>dist(p,q))));
 ok('S6 σφραγισμένη νύχτα: τα σημεία δεν επικαλύπτονται',minSep>=LIMITS.minSeparation,minSep.toFixed(1));
 const sr=sealed().points.map(p=>p.rel).sort((a,b)=>a-b);
 const nov=Math.min(...NIGHTS.map(t=>{const k=record(t).points.map(p=>p.rel).sort((a,b)=>a-b);return k.reduce((a,x,i)=>a+Math.abs(x-sr[i]),0);}));
 ok('S7 σφραγισμένη νύχτα: καινούργια διάταξη',nov>=LIMITS.minNovelty,nov.toFixed(1));
 const stay=NIGHTS.map(t=>compare(jupiter(t)).count);
 ok('S8 πλάκα στη θέση οποιασδήποτε γνωστής νύχτας δεν περιέχει κανένα σημείο',stay.every(c=>c===0),stay.join(','));
 ok('S9 τα id δεν προδίδουν σώμα (R-ID)',records().every(r=>r.points.every(p=>!('body' in p))));
 const S11=blindStrategies(),worst=Math.min(...S11.map(b=>b.margin));
 ok('S11 καμία τυφλή τοποθέτηση δεν περνά (περιθώριο ≥ 20 μονάδες πέρα από την ακτίνα)',worst>=20,S11.map(b=>b.name+':'+b.margin.toFixed(0)).join(' '));
 const ideal=compare(jupiter(SEALED));ok('S10 πλάκα στη θέση του Δία περιέχει και τα 4',ideal.cls==='enclosed',ideal.count);
 return R;
}
return {MODEL,BODIES,TILT_DEG,SKY,NIGHTS,SEALED,nightNo,DRIFT,J0,STAR,SCATTER,LIMITS,RATE,rel,jupiter,record,records,sealed,bandRadius,commonShift,offsets,view,pattern,directionWords,rateClass,compare,blindStrategies,selftest}
})();
if(typeof module!=='undefined')module.exports=Motus;
