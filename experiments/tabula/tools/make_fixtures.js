'use strict';
/* Παράγει fixtures/geometry.json από τη μηχανή. Τρέχει μόνο όταν αλλάξει σκόπιμα η γεωμετρία· το test_geometry.js συγκρίνει τη μηχανή με το αρχείο. */
const fs=require('fs'),path=require('path');
const M=require('../engine.js');
const r2=v=>Math.round(v*100)/100;
const pt=p=>({id:p.id,x:r2(p.x),y:r2(p.y)});
const rec=r=>({t:r.t,night:M.nightNo(r.t),jupiter:{x:r2(r.jupiter.x),y:r2(r.jupiter.y)},star:{x:r2(r.star.x),y:r2(r.star.y)},points:r.points.map(pt)});
const view=a=>M.view(a).map(p=>({t:p.t,jupiter:{x:r2(p.jupiter.x),y:r2(p.jupiter.y)},star:{x:r2(p.star.x),y:r2(p.star.y)},points:p.points.map(pt),offset:{x:r2(p.offset.x),y:r2(p.offset.y)}}));
const out={
 about:'Παράγεται από engine.js (tools/make_fixtures.js). Συντεταγμένες σε μονάδες ουρανού, y προς τα κάτω, κέντρο (0,0). Ο Astra μπορεί να τις χρησιμοποιεί για να ελέγχει τη ζωγραφική του· δεν τις επανυπολογίζει από δικό του μοντέλο.',
 sky:M.SKY,plateRadius:M.LIMITS.plateRadius,drift:M.DRIFT,sealedNight:M.nightNo(M.SEALED),
 nights:M.records().map(rec),sealed:Object.assign(rec(M.sealed()),{note:'ΜΗΝ τη στείλεις στη διεπαφή πριν από το action open'}),
 views:{scatter:view(null),star:view('star'),jupiter:view('jupiter')},
 patterns:{star:M.pattern('star'),jupiter:M.pattern('jupiter')}
};
fs.writeFileSync(path.join(__dirname,'..','fixtures','geometry.json'),JSON.stringify(out,null,1)+'\n');
console.log('geometry.json γράφτηκε');

/* ───── fixtures/session_example.json: σενάριο παιχνιδιού + αναμενόμενη περίληψη εκπαιδευτικού ───── */
const S=require('../session.js'),T=require('../teacher.js');
const L=M.jupiter(3);
const actions=[
 {type:'open_plates',at:0},
 {type:'declare',value:'unknown',at:12000},
 {type:'pin',anchor:'star',at:31000},
 {type:'help',at:48000},
 {type:'pin',anchor:'jupiter',at:62000},
 {type:'finish_a',at:74000},
 {type:'l1_open',which:'A',auto:true,at:74500},
 {type:'l1_open',which:'A',auto:false,at:80000},
 /* μαθητής που περιμένει ότι ο Δίας «μένει» σχεδόν εκεί που ήταν: τοποθετεί την πλάκα κοντά στον Δία της νύχτας 4 */
 {type:'place',x:r2(L.x+30),y:r2(L.y-20),at:90000},
 {type:'place',x:r2(L.x+90),y:r2(L.y-60),at:101000},
 {type:'seal',at:108000},
 {type:'open',at:115000},
 {type:'revise',x:r2(M.jupiter(M.SEALED).x),y:r2(M.jupiter(M.SEALED).y),at:131000},
 {type:'confirm',at:140000}
];
let st=S.initial();for(const a of actions){const r=S.reduce(st,a);if(!r.ok)throw new Error(a.type+' '+r.code);st=r.state}
fs.writeFileSync(path.join(__dirname,'..','fixtures','session_example.json'),JSON.stringify({
 about:'Σενάριο ενεργειών (με χρόνο at σε ms) και τα αναμενόμενα αποτελέσματα. Το test_hints_teacher.js το ξαναπαίζει και συγκρίνει.',
 actions,finalState:st,summary:T.summarize(st),lines:T.lines(st),evidence:S.evidence(st).map(c=>({id:c.id,title:c.title,logText:c.logText}))
},null,1)+'\n');
console.log('session_example.json γράφτηκε');
