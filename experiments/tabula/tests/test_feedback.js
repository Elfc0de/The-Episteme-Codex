'use strict';
const {Motus:M,Feedback:F,Session:S,check,done,play}=require('./lib.js');
console.log('test_feedback');
const T=F.allTexts();
check('F1 κανένα κείμενο δεν περιέχει απαγορευμένες λέξεις (σωστό/λάθος/βαθμός/όνομα σώματος…)',T.every(t=>!F.FORBIDDEN.test(t)),T.filter(t=>F.FORBIDDEN.test(t)).join(' | '));
const qs=T.filter(t=>/;\s*$/.test(t));/* στα ελληνικά το ερωτηματικό είναι το «;» */
check('F2 ερωτήσεις υπάρχουν μόνο στη δήλωση, στην εκφώνηση της Β και στη φράση-κλειδί των καρτών (το Level 1 έχει μόνο δηλώσεις)',qs.length>=3&&qs.every(t=>t===F.DECLARATION.prompt||Object.values(F.CARDS).some(c=>c.question===t)||t===F.UI.bPrompt),qs.length+' ερωτήσεις');
check('F2b τα κείμενα Level 1 (A, B, όρια) δεν περιέχουν ερωτήσεις',[F.level1A('follow').text,F.level1B(M.compare({x:0,y:0})).text].every(t=>!/[;?]/.test(t.replace(/\u00b7/g,''))));
/* ανεξάρτητη επαλήθευση του Level 1 της Β: υπολογίζει μόνο από τον τύπο της κίνησης και τη γεωμετρία, χωρίς M.compare() */
const own=(b,t)=>M.MODEL[b].a*Math.sin(2*Math.PI*t/M.MODEL[b].P+Math.asin(M.MODEL[b].x0/M.MODEL[b].a));
const th=8*Math.PI/180,ph=35*Math.PI/180,d=28;
const jup=t=>({x:-100+d*Math.cos(ph)*t,y:130-d*Math.sin(ph)*t});
const pts=t=>M.BODIES.map(b=>({x:jup(t).x+own(b,t)*Math.cos(th),y:jup(t).y+own(b,t)*Math.sin(th)}));
const S13=pts(13),L3=jup(3);
const word={1:'ένα',2:'δύο',3:'τρία'};
let n=0,bad=[];
for(let x=-400;x<=400;x+=25)for(let y=-260;y<=260;y+=20){
 n++;
 const c={x,y};
 const inside=S13.filter(p=>Math.hypot(p.x-x,p.y-y)<=120).length;
 const l1=F.level1B(M.compare(c));
 const txt=l1.text;
 const wantClass=inside===4?'Η πλάκα σου έκλεινε και τα τέσσερα σημεία.':inside===0?'Η πλάκα σου δεν έκλεινε κανένα από τα τέσσερα σημεία.':'Η πλάκα σου έκλεινε '+word[inside]+' από τα τέσσερα σημεία.';
 if(!txt.startsWith(wantClass))bad.push('class@'+x+','+y);
 const ratio=Math.hypot(x-L3.x,y-L3.y)/10/d;
 const wantRate=ratio<.25?'έμεινε σχεδόν':ratio<.75?'πιο αργά':ratio<=1.25?'με τον ίδιο ρυθμό':'πιο γρήγορα';
 if(!txt.includes(wantRate))bad.push('rate@'+x+','+y+' '+ratio.toFixed(2));
 const g={x:S13.reduce((a,p)=>a+p.x,0)/4,y:S13.reduce((a,p)=>a+p.y,0)/4};
 if(inside<4){
  if(g.x-x>=.15*120&&!txt.includes('δεξιά'))bad.push('dirR@'+x+','+y);
  if(x-g.x>=.15*120&&!txt.includes('αριστερά'))bad.push('dirL@'+x+','+y);
  if(g.y-y>=.15*120&&!txt.includes('κάτω'))bad.push('dirD@'+x+','+y);
  if(y-g.y>=.15*120&&!txt.includes('πάνω'))bad.push('dirU@'+x+','+y);
 }else if(txt.includes('Η ομάδα βρισκόταν'))bad.push('offsetWhenEnclosed@'+x+','+y);
}
check('F3 Level 1 της Β είναι αληθές σε '+n+' θέσεις πλάκας (κλάση, ρυθμός, κατεύθυνση, ανεξάρτητος υπολογισμός)',bad.length===0,bad.slice(0,4).join(' '));
check('F4 κάθε Level 1 της Β περιέχει «όριο» και τη φράση ότι τα σημεία ήταν γύρω από τον Δία',(()=>{for(const c of [{x:0,y:0},M.jupiter(13),M.jupiter(3)]){const t=F.level1B(M.compare(c)).text;if(!t.includes(F.B.limit)||!t.includes(F.B.around))return false}return true})());
/* Level 1 της Α */
const L={};['still','follow','unknown'].forEach(e=>L[e]=F.level1A(e));
check('F5 Level 1 της Α παραθέτει τη δήλωση ως έχει και δεν την κρίνει',L.still.text.includes('Είχες δηλώσει ότι τα σημεία θα έμεναν στις ίδιες θέσεις')&&L.follow.text.includes('θα ακολουθούσαν τον Δία')&&L.unknown.text.includes('δεν ήξερες')&&Object.values(L).every(x=>!/λάθος|σωστ/.test(x.text)));
check('F6 Level 1 της Α περιέχει «όριο» (δεν ταυτοποιεί σημεία, δεν λέει τι είναι)',Object.values(L).every(x=>x.text.includes('Δεν δείχνει ποιο σημείο μιας νύχτας είναι ποιο')));
check('F7 άγνωστη δήλωση → εξαίρεση (δεν επιστρέφεται σιωπηλά κάτι)',(()=>{try{F.level1A('x');return false}catch(e){return true}})());
/* κάρτες */
const cardOk=c=>c&&['id','caseId','type','title','origin','conditions','limits','logCategory','logText','question','status'].every(k=>typeof c[k]==='string'&&c[k].length>3);
const fin=play([{type:'declare',value:'still',at:1},{type:'pin',anchor:'star',at:2},{type:'pin',anchor:'jupiter',at:3},{type:'finish_a',at:4},{type:'place',x:0,y:0,at:5},{type:'seal',at:6},{type:'open',at:7},{type:'confirm',at:8}]).state;
check('F8 οι δύο κάρτες έχουν όλα τα πεδία του καταλόγου 00_core.js και origin που δηλώνει τη μυθοπλασία',cardOk(F.card('A',fin))&&cardOk(F.card('B',fin))&&/μυθοπλαστική/.test(F.card('A',fin).origin));
check('F9 η κάρτα Β ανακοινώνει το αποτέλεσμα στο logText χωρίς κρίση και με τον αριθμό νύχτας '+M.nightNo(M.SEALED),F.card('B',fin).logText.includes('νύχτα '+M.nightNo(M.SEALED))&&!/λάθος|σωστ|απέτυχ|επιτυχ/.test(F.card('B',fin).logText));
check('F10 οι κάρτες δεν δημιουργούνται πριν ολοκληρωθεί η αντίστοιχη φάση',F.card('A',S.initial())===null&&F.card('B',S.initial())===null);
check('F11 τα κείμενα δεν αναφέρουν «Μεδίκεια», «Γαλιλαίο», «φεγγάρια/δορυφόρους» (η ονομασία γίνεται στη Βιβλιοθήκη, μετά την ανακάλυψη)',T.concat(Object.values(F.CARDS).map(c=>c.logCategory)).every(t=>!/Μεδίκει|Γαλιλα|φεγγάρ|δορυφόρ|ΙΟ|Ιώ\b/.test(t)));
/* v2: η κάρτα Α δεν υποθέτει σειρά στερέωσης (ο παίκτης μπορεί να πατήσει πρώτα τον Δία) */
check('F12 η κάρτα Α (logText και conditions) δεν περιέχει λέξεις σειράς και είναι ίδια για κάθε σειρά στερέωσης',(()=>{
 const mk=order=>play([{type:'declare',value:'follow',at:1},...order.map((a,i)=>({type:'pin',anchor:a,at:2+i})),{type:'finish_a',at:9}]).state;
 const orders=[['star','jupiter'],['jupiter','star'],['jupiter','star','jupiter'],['star','jupiter','star']];
 const cards=orders.map(o=>F.card('A',mk(o)));
 if(cards.some(c=>!c))return false;
 const same=cards.every(c=>c.logText===cards[0].logText&&c.conditions===cards[0].conditions);
 const noOrder=cards.every(c=>!/πρώτα|και μετά|έπειτα|ύστερα|αρχικά|τελικά/.test(c.logText+' '+c.conditions));
 return same&&noOrder
})());
done();
