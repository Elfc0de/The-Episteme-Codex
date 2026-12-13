'use strict';
/* DEV-08 · Προβολή εκπαιδευτικού και φίλτρα ημερολογίου. Καθαρές συναρτήσεις πάνω στο log συμβάντων.
   Δεν χαρακτηρίζει την ελεύθερη διερεύνηση ως αποτυχία ή «επισκευή»: οι αλλαγές φακού μετριούνται ουδέτερα. */
const TeacherView=(()=>{
const F=typeof Feedback!=='undefined'?Feedback:require('./feedback.js');
const E=typeof Engine!=='undefined'?Engine:require('./engine.js');
const FAILURE_LABELS={
 E_DIFF:'Σύγκριση με περισσότερες από μία διαφορές',
 E_LABEL:'Δήλωση άλλου παράγοντα από αυτόν που διέφερε',
 E_NODIFF:'Φύλλα με ίδιες συνθήκες',E_SAME:'Το ίδιο φύλλο και στις δύο θέσεις',
 E_FIELD:'Φύλλα από διαφορετικό πεδίο ή νύχτα',E_METHOD:'Σύγκριση διαφορετικών μεθόδων παρατήρησης',
 E_SHARP:'Φύλλο με ανεπαρκή ευκρίνεια',E_ROLL:'Πολύ κοντινές θέσεις δακτυλίου',
 E_CORRESP:'Επιλογή χωρίς τις αντίστοιχες θέσεις και στα δύο φύλλα',
 E_REL:'Σφραγίδα που δεν περιγράφει όλη την επιλογή',E_NOPOINTS:'Δεν προσδιορίστηκαν σημεία'};
const INCOMPLETE_LABELS={missing:'Ημιτελής δήλωση',empty:'Φύλλα χωρίς σημεία'};
/* Φίλτρα ημερολογίου. Οι τέσσερις πρώτες είναι ορατές και στον παίκτη· οι υπόλοιπες μόνο με ?teacher=1. */
const FILTERS={
 all:{label:'Όλα',player:true,test:()=>true},
 relations:{label:'Τεκμηριωμένες σχέσεις',player:true,test:e=>(e.type==='attempt'&&e.ok&&!e.duplicate)||e.type==='withdraw'},
 failed:{label:'Προσπάθειες που δεν τεκμηριώθηκαν',player:true,test:e=>(e.type==='attempt'&&!e.ok)||e.type==='incomplete'},
 captures:{label:'Καταγραφές και ρυθμίσεις',player:true,test:e=>['capture','place','lens_change','target_switch','load'].includes(e.type)},
 help:{label:'Υποστήριξη',player:false,test:e=>['hint','help_request','l1_open'].includes(e.type)}
};
const applyFilter=(events,id)=>events.filter(FILTERS[id].test);
/* Στα παλιά logs ο E_DIFF καλύπτει δύο περιπτώσεις· με τα φύλλα διαχωρίζεται ξανά (μία διαφορά ≠ δηλωμένος παράγοντας → E_LABEL). */
function failureCode(e,plates){
 if(e.code!=='E_DIFF'||!plates)return e.code;
 const [a,b]=e.plateIds.map(id=>plates.find(p=>p.id===id));
 if(!a||!b)return e.code;
 const d=E.differences(a,b,e.factor);
 return d.length===1&&d[0]!==e.factor?'E_LABEL':'E_DIFF'
}
const flat=e=>[...new Set((e.pickKeys||[]).flat())];
function summarize(events,opts={}){
 const {plates,gapMs=120000,minStreak=3}=opts;
 const attempts=events.filter(e=>e.type==='attempt');
 const docs=attempts.filter(e=>e.ok&&!e.duplicate);
 const failures={};
 for(const e of attempts.filter(e=>!e.ok)){const c=failureCode(e,plates);failures[c]=(failures[c]||0)+1}
 const incomplete={missing:0,empty:0};
 for(const e of events.filter(e=>e.type==='incomplete'))incomplete[e.reason==='empty'?'empty':'missing']++;
 const lensChanges=events.filter(e=>e.type==='lens_change');
 const followed=events.reduce((n,e,i)=>n+(e.type==='lens_change'&&events[i+1]?.type==='capture'?1:0),0);
 const families={},categories={};
 for(const e of docs){const c=F.classify(e.factor,e.relation,flat(e));if(c){families[c.family]=(families[c.family]||0)+1;categories[c.category]=(categories[c.category]||0)+1}}
 const streaks=[];let run=null;
 const close=()=>{if(run&&run.list.length>=minStreak)streaks.push({plateIds:run.pair.split('/').map(Number),attempts:run.list.length,fromN:run.list[0].n,toN:run.list.at(-1).n,minutes:Math.round((run.list.at(-1).t-run.list[0].t)/6000)/10,labelCombos:new Set(run.list.map(x=>x.factor+'/'+x.relation)).size});run=null};
 for(const e of attempts){
  if(e.ok){close();continue}
  const pair=[...e.plateIds].sort((a,b)=>a-b).join('/');
  if(run&&run.pair===pair)run.list.push(e);else{close();run={pair,list:[e]}}
 }
 close();
 const effort=[];let since=[];
 for(const e of attempts){since.push(e);if(e.ok&&!e.duplicate){effort.push({n:e.n,minutes:Math.round(e.t/6000)/10,attempts:since.length,failed:since.filter(x=>!x.ok).length});since=[]}}
 let active=0;for(let i=1;i<events.length;i++)active+=Math.min(events[i].t-events[i-1].t,gapMs);
 const sorted=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 return {
  captures:events.filter(e=>e.type==='capture').length,
  attempts:attempts.length,documented:docs.length,duplicates:attempts.filter(e=>e.ok&&e.duplicate).length,
  firstDocumentationMs:docs.length?docs[0].t:null,
  failures:sorted(failures).map(([code,count])=>({code,label:FAILURE_LABELS[code]||code,count})),
  incomplete:{...incomplete,labels:INCOMPLETE_LABELS},
  lens:{changes:lensChanges.length,followedByCapture:followed},
  families:sorted(families).map(([family,count])=>({family,label:F.FAMILIES[family].teacher,count})),
  categories:sorted(categories).map(([category,count])=>({category,label:F.teacherLabel(category),count})),
  streaks,effort,
  support:{hints:events.filter(e=>e.type==='hint').length,helpRequests:events.filter(e=>e.type==='help_request').length,l1Opens:events.filter(e=>e.type==='l1_open').length},
  activeMs:active,totalMs:events.length?events.at(-1).t-events[0].t:0
 }
}
/* Γραμμές του κουτιού εκπαιδευτικού (απλά ελληνικά, χωρίς εσωτερικούς κωδικούς). */
function lines(s){
 const min=ms=>(Math.round(ms/6000)/10).toLocaleString('el-GR')+' λ';
 const out=[
  'Καταγραφές '+s.captures+' · Προσπάθειες '+s.attempts+' · Τεκμηριωμένες σχέσεις '+s.documented+(s.firstDocumentationMs!=null?' · Πρώτη τεκμηρίωση στα '+min(s.firstDocumentationMs):''),
  'Αλλαγές φακού '+s.lens.changes+' (σε '+s.lens.followedByCapture+' ακολούθησε καταγραφή)'
 ];
 if(s.failures.length)out.push('Προσπάθειες που δεν τεκμηριώθηκαν: '+s.failures.map(f=>f.label+' × '+f.count).join(' · '));
 if(s.incomplete.missing||s.incomplete.empty)out.push('Ημιτελείς δηλώσεις '+s.incomplete.missing+' · Φύλλα χωρίς σημεία '+s.incomplete.empty);
 for(const k of s.streaks)out.push('Επανάληψη στο ίδιο ζεύγος φύλλων: '+k.attempts+' προσπάθειες σε '+min(k.minutes*60000)+(k.labelCombos>1?' με '+k.labelCombos+' διαφορετικές δηλώσεις':''));
 if(s.support.hints||s.support.helpRequests)out.push('Υποστήριξη: υπενθυμίσεις '+s.support.hints+' · αιτήματα βοήθειας '+s.support.helpRequests);
 return out
}
const api={FAILURE_LABELS,INCOMPLETE_LABELS,FILTERS,applyFilter,failureCode,summarize,lines};
if(typeof module!=='undefined')module.exports=api;
return api
})();
