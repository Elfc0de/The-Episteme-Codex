'use strict';
const {Motus:M,Hints:H,Session:S,Teacher:T,Feedback:F,check,done,readJson,play}=require('./lib.js');
console.log('test_hints_teacher');
/* Level 3 */
const all=[...H.QUESTIONS.A,...H.QUESTIONS.B];
check('H1 το Level 3 έχει μόνο ερωτήσεις (τελειώνουν σε «;») και καμία απαγορευμένη λέξη',all.every(q=>/;$/.test(q)&&!F.FORBIDDEN.test(q)));
check('H2 το Level 3 δεν δίνει εντολή ούτε κατονομάζει σχέση ή λύση',all.every(q=>!/(πρέπει|κάνε|δοκίμασε|στερέωσε|τοποθέτησε|σημαίνει ότι|άρα)/i.test(q)));
let st=S.initial();
const h=[0,1,2,3,4].map(i=>H.help(st,i).text);
check('H3 οι ερωτήσεις έχουν σειρά και η τελευταία επαναλαμβάνεται',h[0]===H.QUESTIONS.A[0]&&h[2]===H.QUESTIONS.A[2]&&h[3]===h[2]&&h[4]===h[2]);
const mid=play([{type:'declare',value:'follow',at:1},{type:'pin',anchor:'star',at:2},{type:'pin',anchor:'jupiter',at:3},{type:'finish_a',at:4}]).state;
check('H4 μετά την Α το Level 3 δίνει ερωτήσεις της Β',H.help(mid).phase==='B'&&H.help(mid).text===H.QUESTIONS.B[0]);
const fin=play([{type:'place',x:0,y:0,at:5},{type:'seal',at:6},{type:'open',at:7},{type:'confirm',at:8}],mid).state;
check('H5 μετά το τέλος δεν υπάρχει Level 3',H.help(fin)===null);
check('H6 το «Ζητώ βοήθεια» δεν εμποδίζει ούτε επιβαρύνει την ολοκλήρωση (μόνο μετριέται)',S.derive(play([{type:'help',at:1},{type:'help',at:2},{type:'help',at:3},{type:'declare',value:'still',at:4},{type:'pin',anchor:'star',at:5},{type:'pin',anchor:'jupiter',at:6},{type:'finish_a',at:7},{type:'help',at:8},{type:'place',x:1,y:1,at:9},{type:'seal',at:10},{type:'open',at:11},{type:'confirm',at:12}]).state).complete);
/* Level 2 */
const r0=H.reminder(S.initial(),null,10000);
check('H7 καμία υπενθύμιση πριν από το όριο αδράνειας',r0.fire===null);
const r1=H.reminder(S.initial(),null,H.CONFIG.idleMs);
check('H8 υπενθύμιση στο όριο· περιγράφει τη διαδικασία, δεν λέει τι λείπει',r1.fire&&r1.fire.key==='A0'&&!/λείπει|πρέπει|έπρεπε|δοκίμασε/.test(r1.fire.text));
const r2=H.reminder(S.initial(),r1.state,H.CONFIG.idleMs*5);
check('H9 μία μόνο υπενθύμιση ανά στάδιο',r2.fire===null);
check('H10 νέο στάδιο → νέα υπενθύμιση',(()=>{const s1=S.reduce(S.initial(),{type:'declare',value:'still',at:1}).state;const r=H.reminder(s1,r1.state,H.CONFIG.idleMs);return r.fire&&r.fire.key==='A1'})());
check('H11 όλα τα στάδια έχουν κείμενο υπενθύμισης χωρίς απαγορευμένες λέξεις',Object.entries(H.REMINDER).every(([k,t])=>t.length>10&&!F.FORBIDDEN.test(t)));
check('H12 η υπενθύμιση μέσω του session καταγράφεται και δεν αλλάζει την πρόοδο',(()=>{const r=S.reduce(S.initial(),{type:'idle',ms:H.CONFIG.idleMs,at:5});return r.ok&&r.hint&&r.state.events.at(-1).type==='l2_reminder'&&S.derive(r.state).stage==='A0'})());
check('H13 idle κάτω από το όριο δεν αλλάζει την κατάσταση (ίδιο αντικείμενο)',(()=>{const s=S.initial();const r=S.reduce(s,{type:'idle',ms:100,at:5});return r.state===s&&r.hint===null})());
/* Προβολή εκπαιδευτικού */
const fx=readJson('session_example.json');
let rs=S.initial();for(const a of fx.actions)rs=S.reduce(rs,a).state;
check('T1 το σενάριο του fixture ξαναπαίζεται και δίνει την ίδια τελική κατάσταση',JSON.stringify(rs)===JSON.stringify(fx.finalState));
check('T2 η περίληψη ταυτίζεται με το fixture',JSON.stringify(T.summarize(rs))===JSON.stringify(fx.summary)&&JSON.stringify(T.lines(rs))===JSON.stringify(fx.lines));
const sm=T.summarize(rs);
check('T3 η περίληψη έχει τα πεδία που χρειάζεται το playtest (δήλωση, σειρά στερεώσεων, κλάση πρόβλεψης, ρυθμός, αναθεώρηση, βοήθεια, χρόνοι)',sm.A.expect==='unknown'&&sm.A.order.join()==='star,jupiter'&&sm.B.cls==='outside'&&sm.B.rate&&sm.B.revised===true&&sm.helps.A===1&&sm.l1Opens===1&&sm.l1Auto===1&&sm.minutes.total>0&&sm.actions===10);
check('T4 οι γραμμές του εκπαιδευτικού δεν περιέχουν κρίση ή όνομα σώματος',T.lines(rs).every(l=>!F.FORBIDDEN.test(l)));
check('T5 η εξαγωγή περιέχει σύνοψη και ακατέργαστο log, χωρίς άλλα στοιχεία',(()=>{const e=T.exportSummary(rs);return e.kind==='tabula-motus-summary'&&e.events.length===rs.events.length&&Object.keys(e).sort().join()==='events,kind,summary,version'})());
check('T6 η περίληψη ημιτελούς session δεν πετάει και δείχνει σωστή φάση',(()=>{const x=T.summarize(play([{type:'declare',value:'follow',at:1}]).state);return x.phase==='A'&&x.minutes.total===null&&x.B.cls===null})());
check('T7 ο εκπαιδευτικός βλέπει τον χρόνο ανά φάση σε λεπτά με ένα δεκαδικό',sm.minutes.A===1.2&&sm.minutes.B===1.1);
done();
