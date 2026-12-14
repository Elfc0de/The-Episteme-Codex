'use strict';
const {Motus:M,check,done,readJson}=require('./lib.js');
console.log('test_geometry');
const R=M.selftest();R.forEach(r=>check(r.name,r.ok,r.detail));
/* ανεξάρτητος υπολογισμός από τον τύπο του εργαστηρίου, χωρίς την M.rel() */
const own=(a,x0,P,t)=>a*Math.sin(2*Math.PI*t/P+Math.asin(x0/a));
const fixt=readJson('geometry.json');
const dev=Math.max(...fixt.nights.flatMap((n,i)=>M.BODIES.map(b=>Math.abs(own(M.MODEL[b].a,M.MODEL[b].x0,M.MODEL[b].P,n.t)-M.rel(b,n.t)))));
check('G1 η μηχανή συμφωνεί με τον τύπο του εργαστηρίου (ανεξάρτητος επανυπολογισμός)',dev<1e-9,dev.toExponential(1));
const rec=M.records();
const same=(a,b)=>Math.abs(a-b)<0.01;
check('G2 οι καταγραφές της μηχανής ταυτίζονται με το fixture geometry.json',rec.every((r,i)=>r.points.every((p,j)=>same(p.x,fixt.nights[i].points[j].x)&&same(p.y,fixt.nights[i].points[j].y))&&same(r.jupiter.x,fixt.nights[i].jupiter.x)));
check('G3 η σφραγισμένη καταγραφή ταυτίζεται με το fixture',(()=>{const s=M.sealed();return s.points.every((p,j)=>same(p.x,fixt.sealed.points[j].x)&&same(p.y,fixt.sealed.points[j].y))&&fixt.sealed.t===M.SEALED})());
['star','jupiter'].forEach(a=>{
 const v=M.view(a),f=fixt.views[a];
 check('G4 όψη «'+a+'» ταυτίζεται με το fixture',v.every((p,i)=>same(p.jupiter.x,f[i].jupiter.x)&&same(p.star.x,f[i].star.x)&&p.points.every((q,j)=>same(q.x,f[i].points[j].x)&&same(q.y,f[i].points[j].y))));
});
/* στη στερέωση στον Δία, η απόσταση κάθε σημείου από τον Δία ισούται με |θέση| του σώματος στη νύχτα (το σχέδιο «μπάντα») */
const vj=M.view('jupiter');
check('G5 στερέωση στον Δία: όλοι οι Δίες συμπίπτουν',vj.every(p=>Math.hypot(p.jupiter.x-vj[0].jupiter.x,p.jupiter.y-vj[0].jupiter.y)<1e-9));
const maxR=Math.max(...vj.flatMap(p=>p.points.map(q=>Math.hypot(q.x-p.jupiter.x,q.y-p.jupiter.y))));
check('G6 στερέωση στον Δία: κανένα σημείο πέρα από τη μέγιστη ακτίνα της ομάδας',maxR<=M.bandRadius()+1e-9,maxR.toFixed(2)+' ≤ '+M.bandRadius().toFixed(2));
const vs=M.view('star');
check('G7 στερέωση στο άστρο: το άστρο δεν μετακινείται και ο Δίας προχωρά ομοιόμορφα',vs.every(p=>p.star.x===vs[0].star.x&&p.star.y===vs[0].star.y)&&vs.slice(1).every((p,i)=>Math.abs(Math.hypot(p.jupiter.x-vs[i].jupiter.x,p.jupiter.y-vs[i].jupiter.y)-M.DRIFT.perNight)<1e-9));
/* R-ID: τα id είναι κατάταξη κατά x ανά καταγραφή, δεν ακολουθούν σώμα */
const withBody=M.NIGHTS.map(t=>M.record(t,{internal:true}).points.map(p=>p.body));
const mapsDiffer=withBody.some((b,i)=>withBody.some((c,j)=>i<j&&b.join()!==c.join()));
check('G8 τα id σημείων αλλάζουν σώμα από νύχτα σε νύχτα (άρα δεν προδίδουν ταυτότητα)',mapsDiffer);
check('G9 τα σημεία κάθε καταγραφής είναι ταξινομημένα κατά x και έχουν id p1…p4',rec.every(r=>r.points.every((p,i)=>p.id==='p'+(i+1)&&(i===0||r.points[i-1].x<=p.x))));
/* η διάταξη μέσα στην ομάδα δεν καθορίζεται από τα δεδομένα: ανάλυση 8f_Prevalidation_Notes.md */
check('G10 οι σημαντικές σταθερές έχουν τις εγκεκριμένες τιμές',M.DRIFT.perNight>=28&&M.SEALED===13&&M.LIMITS.plateRadius===120&&M.nightNo(M.SEALED)===14);
done();
