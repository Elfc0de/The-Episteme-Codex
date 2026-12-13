'use strict';
/* DEV-08 · Level 1 — σημασία και όρια μιας τεκμηριωμένης σχέσης.
   Καθαρή συνάρτηση: δεν αγγίζει DOM, αποθήκευση ή ρολόι. Τρέχει σε browser και σε Node.
   Είσοδος: factor, relation, κλειδιά σημείων της επιλογής (π.χ. ['g0','g1','p0']).
   Έξοδος: κατηγορία (εσωτερική, για καταγραφή/ερευνητή), οικογένεια μηνύματος και κείμενο παίκτη.
   Κανόνες κειμένου (ελέγχονται από tests/test_level1.js): δηλώσεις και όχι ερωτήσεις· καμία λέξη
   που αποκαλύπτει τη φύση των σημείων· κανένα όνομα πύλης ή φύλλου· δεν δείχνει επόμενο πείραμα. */
const Feedback=(()=>{
const FAMILIES={
 OBS_SAME:{
  teacher:'Παρατηρητής → ίδια θέση',
  shows:'Με αλλαγή μόνο του παρατηρητή, η θέση των επιλεγμένων σημείων έμεινε ίδια.',
  limit:'Αφορά αυτούς τους δύο παρατηρητές και τις ίδιες ρυθμίσεις του οργάνου. Δεν δείχνει από τι εξαρτάται η θέση.'},
 LENS_VIS:{
  teacher:'Φακός → ορατότητα',
  shows:'Με αλλαγή μόνο του φακού, τα επιλεγμένα σημεία φάνηκαν στο ένα φύλλο και όχι στο άλλο.',
  limit:'Η εμφάνισή τους εξαρτάται από τον φακό. Η σύγκριση δεν δείχνει ποια από τις δύο εικόνες είναι πιστή.'},
 LENS_SAME:{
  teacher:'Φακός → ίδια θέση',
  shows:'Με αλλαγή μόνο του φακού, η θέση των επιλεγμένων σημείων έμεινε ίδια.',
  limit:'Αφορά αυτούς τους δύο φακούς. Η συμφωνία τους δεν αποκλείει κάτι που είναι κοινό και στους δύο.'},
 ROT_SHIFT:{
  teacher:'Δακτύλιος → άλλη θέση',
  shows:'Με αλλαγή μόνο του εξωτερικού δακτυλίου, η θέση των επιλεγμένων σημείων άλλαξε.',
  limit:'Η θέση τους εξαρτάται από τον δακτύλιο. Αφορά μόνο αυτά τα σημεία· για τα υπόλοιπα η σύγκριση δεν λέει τίποτα.'},
 ROT_SAME:{
  teacher:'Δακτύλιος → ίδια θέση',
  shows:'Με αλλαγή μόνο του εξωτερικού δακτυλίου, η θέση των επιλεγμένων σημείων έμεινε ίδια.',
  limit:'Αφορά αυτές τις δύο θέσεις του δακτυλίου. Δεν δείχνει από τι εξαρτάται η θέση.'}
};
const ROUTE={'observer|fixed':'OBS_SAME','lens|visibility':'LENS_VIS','lens|fixed':'LENS_SAME','rotation|shift':'ROT_SHIFT','rotation|fixed':'ROT_SAME'};
/* Οι 13 κατηγορίες που παράγει ο validator (απαρίθμηση 540.594 αξιολογήσεων, 672 έγκυρες δηλώσεις). */
const CATEGORIES=['OBS_SAME:ghosts+moons','OBS_SAME:moons','OBS_SAME:ghosts','OBS_SAME:lantern','OBS_SAME:ghosts+lantern',
 'LENS_VIS:ghosts+moons','LENS_VIS:moons','LENS_VIS:ghosts','LENS_SAME:moons','LENS_SAME:lantern',
 'ROT_SHIFT:ghosts','ROT_SAME:moons','ROT_SAME:lantern'];
const CLASS_TEACHER={moons:'δορυφόροι',ghosts:'είδωλα',lantern:'φανός'};
const classOf=k=>k==='source'?'lantern':k[0]==='g'?'ghosts':'moons';
function pointClasses(keys){return [...new Set([...keys].map(classOf))].sort().join('+')}
/* classify: null όταν ο συνδυασμός δεν είναι γνωστός· τότε η διεπαφή δεν δείχνει Level 1 (ποτέ κείμενο που δεν ελέγχθηκε). */
function classify(factor,relation,keys){
 const family=ROUTE[factor+'|'+relation];if(!family)return null;
 const classes=pointClasses(keys),category=family+':'+classes;
 return CATEGORIES.includes(category)?{category,family,classes}:null
}
const flatKeys=r=>[...new Set((r.pickKeys||[]).flat())];
/* level1: r = εγγραφή σχέσης ή προσπάθειας με factor, relation, pickKeys· seen = {οικογένεια:true}.
   first=true → το πλήρες κείμενο εμφανίζεται αυτόματα· αλλιώς μένει διαθέσιμο με το κουμπί «Σημασία και όρια». */
function level1(r,seen={}){
 if(r.ok===false||r.duplicate)return null; /* μόνο νέες τεκμηριωμένες σχέσεις */
 const c=classify(r.factor,r.relation,flatKeys(r));if(!c)return null;
 const f=FAMILIES[c.family];
 return {category:c.category,family:c.family,shows:f.shows,limit:f.limit,text:f.shows+' '+f.limit,first:!seen[c.family]}
}
const markSeen=(seen,family)=>({...seen,[family]:true});
function teacherLabel(category){
 const [family,classes]=category.split(':');
 return FAMILIES[family].teacher+' · '+classes.split('+').map(c=>CLASS_TEACHER[c]).join(' + ')
}
const api={FAMILIES,CATEGORIES,classify,level1,markSeen,teacherLabel,pointClasses};
if(typeof module!=='undefined')module.exports=api;
return api
})();
