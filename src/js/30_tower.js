/* === Φάκελος Ι: Testimonium (Increment 8d) ===
   Ροή: ρύθμιση εστίασης (ρυθμιστικό ή τροχός) → καταγραφή του παίκτη (κλειδώνει) → ανοίγει η σφραγισμένη
   καταγραφή του βοηθού → σύγκριση. Έγκυρη προσπάθεια = καθαρή εικόνα ΚΑΙ συμφωνία των καταγραφών.
   Κάθε προσπάθεια γίνεται νέα έκδοση της παρατήρησης o1 στο Journal· το τεκμήριο συλλέγεται μόνο από έγκυρη προσπάθεια.
   Η ημερήσια επίγεια δοκιμή δεν κοστίζει νύχτα και επιτρέπεται να επαναληφθεί μέχρι να πετύχει. */
setup.Tower = (function () {
  'use strict';
  var C = setup.Codex, UI = setup.UI, h = UI.h, svg = UI.svg;
  var CASE = 'case1';
  var T = C.catalog.cases.case1.tower;
  // Legacy attempt API remains only for 8c.2 regression tests and old stored attempts.

  function towerState() {
    var c = State.variables.codex.cases[CASE];
    if (!c.tower) { c.tower = { attempts: [] }; }
    return c.tower;
  }
  function find(list, id) {
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }

  /* ---------- Οπτική λογική ---------- */
  function dist(f) { return Math.abs(f - T.sweetSpot); }
  function isSharp(f) { return dist(f) <= T.sharpTolerance; }
  function blurPx(f) { return Math.min(12, Math.max(0, dist(f) - 2) * 0.5); }
  function focusWord(f) { var d = dist(f); return d <= T.sharpTolerance ? 'καθαρή' : (d <= 15 ? 'σχεδόν καθαρή' : 'θολή'); }
  function altFor(f) {
    var d = dist(f);
    if (d <= T.sharpTolerance) { return 'Εικόνα καθαρή: διακρίνεται το καμπαναριό με τέσσερα τόξα στην κορυφή, μια πλακέτα με επιγραφή «M·D·C·X» και, πάνω από το τρίτο τόξο, μια ρωγμή.'; }
    if (d <= 15) { return 'Εικόνα σχεδόν καθαρή: διακρίνεται η πλακέτα και τα τόξα, αλλά η επιγραφή και οι ρωγμές δεν διαβάζονται με ασφάλεια.'; }
    return 'Εικόνα θολή: διακρίνεται μόνο το περίγραμμα του καμπαναριού· δεν διαβάζεται επιγραφή.';
  }

  /* ---------- Προσπάθεια (λογική, χωρίς DOM) ---------- */
  function sealedPhrase() {
    return find(T.readings, T.sealed.reading).phrase + ' και ' + find(T.cracks, T.sealed.crack).phrase;
  }
  function entryText(a) {
    var mine = find(T.readings, a.reading).phrase + ' και ' + find(T.cracks, a.crack).phrase;
    if (a.valid) { return 'Επίγεια δοκιμή (καμπαναριό): με καθαρή εικόνα κατέγραψες ' + mine + '. Η σφραγισμένη καταγραφή του βοηθού, από κοντά, ήταν ίδια.'; }
    if (!a.sharp) { return 'Επίγεια δοκιμή (καμπαναριό): η εικόνα ήταν θολή και η καταγραφή δεν θεωρήθηκε έγκυρη. Κατέγραψες ' + mine + '.'; }
    return 'Επίγεια δοκιμή (καμπαναριό): με καθαρή εικόνα η καταγραφή σου (' + mine + ') διέφερε από τη σφραγισμένη καταγραφή του βοηθού.';
  }
  function attempt(focus, reading, crack) {
    if (!find(T.readings, reading) || !find(T.cracks, crack)) { return null; }
    var t = towerState();
    var sharp = isSharp(focus);
    var match = reading === T.sealed.reading && crack === T.sealed.crack;
    var a = { n: t.attempts.length + 1, focus: focus, sharp: sharp, reading: reading, crack: crack, match: match, valid: sharp && match };
    t.attempts.push(a);
    C.recordEntry(CASE, 'observations', entryText(a), C.catalog.cases.case1.observation.id, { focus: focus, valid: a.valid });
    if (a.valid) {
      C.collect('ev_c1_terrestrial');
    } else {
      C.logActivity(CASE, 'a_c1_tower_try', 'Εργαστήριο',
        'Δοκίμασες το τηλεσκόπιο στο καμπαναριό· η καταγραφή δεν ήταν έγκυρη (' + (a.sharp ? 'διέφερε από του βοηθού' : 'η εικόνα ήταν θολή') + ').', true);
    }
    return a;
  }

  /* ---------- Σκηνή: το καμπαναριό (SVG) ---------- */
  function sceneMarkup() {
    var courses = '', arches = '', i;
    for (i = 0; i < 10; i++) { courses += '<line x1="125" x2="275" y1="' + (118 + i * 28) + '" y2="' + (118 + i * 28) + '"/>'; }
    for (i = 0; i < 4; i++) {
      var x0 = 137 + i * 35;
      arches += '<path d="M' + x0 + ',190 V141 A11,11 0 0 1 ' + (x0 + 22) + ',141 V190 Z"/>';
    }
    return '<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">' +
      '<defs>' +
      '<linearGradient id="twSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb4c4"/><stop offset="1" stop-color="#eadfc4"/></linearGradient>' +
      '<linearGradient id="twStone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a98d68"/><stop offset=".5" stop-color="#c8ac82"/><stop offset="1" stop-color="#9a7f5c"/></linearGradient>' +
      '</defs>' +
      '<rect width="400" height="400" fill="url(#twSky)"/>' +
      '<polygon points="0,372 40,340 90,356 130,330 130,400 0,400" fill="#6b5a4a"/>' +
      '<polygon points="270,340 320,326 360,350 400,334 400,400 270,400" fill="#6b5a4a"/>' +
      '<rect x="125" y="98" width="150" height="302" fill="url(#twStone)" stroke="#5a4630" stroke-width="2"/>' +
      '<g stroke="#7d6446" stroke-width="1" opacity=".55">' + courses + '</g>' +
      '<polygon points="113,101 200,22 287,101" fill="#7a4a3a" stroke="#4a2c22" stroke-width="2"/>' +
      '<g fill="#2e251c">' + arches + '</g>' +
      '<polyline points="218,132 213,124 219,117 214,109" fill="none" stroke="#2b211a" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<rect x="156" y="232" width="88" height="42" fill="#dccba4" stroke="#5a4630" stroke-width="2"/>' +
      '<text x="200" y="260" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="700" font-size="19" fill="#2b211a">M·D·C·X</text>' +
      '</svg>';
  }

  /* ---------- Τροχός εστίασης (γρανάζι) ---------- */
  function buildWheel(onTurn) {
    var el=svg('svg',{viewBox:'0 0 210 130','class':'tw-wheel tm-focus-wheel','aria-hidden':'true',focusable:'false'}), uid='tmDial'+(++serial), defs=svg('defs',{});
    function gradient(id,colors){var g=svg('linearGradient',{id:uid+id,x1:'0',y1:'0',x2:'.8',y2:'1'});colors.forEach(function(c,i){g.appendChild(svg('stop',{offset:String(i/(colors.length-1)),'stop-color':c}));});defs.appendChild(g);}
    gradient('brass',['#493b2d','#ba9e69','#715c3a','#d1b782','#45392a']);gradient('wood',['#30281e','#66513a','#2e271e']);el.appendChild(defs);
    el.appendChild(svg('rect',{x:17,y:22,width:176,height:86,rx:9,fill:'url(#'+uid+'wood)',stroke:'#877456','stroke-width':1.4}));
    for(var i=0;i<5;i++)el.appendChild(svg('path',{d:'M24 '+(31+i*15)+' Q100 '+(24+i*15)+' 185 '+(35+i*15),fill:'none',stroke:'#c2a277','stroke-width':.8,opacity:.22}));
    el.appendChild(svg('circle',{cx:103,cy:65,r:59,fill:'#221e19',stroke:'#796747','stroke-width':2}));
    var dial=svg('g',{});dial.appendChild(svg('circle',{cx:103,cy:65,r:55,fill:'url(#'+uid+'brass)',stroke:'#33291d','stroke-width':1.6}));
    for(var i=0;i<48;i++){var a=i*Math.PI/24;dial.appendChild(svg('line',{x1:103+50*Math.cos(a),y1:65+50*Math.sin(a),x2:103+54*Math.cos(a),y2:65+54*Math.sin(a),stroke:i%2?'#4a3d2c':'#d6bc84','stroke-width':1.7}));}
    dial.appendChild(svg('circle',{cx:103,cy:65,r:44,fill:'#77623f',stroke:'#d6bb84','stroke-width':1.8}));dial.appendChild(svg('circle',{cx:103,cy:65,r:39,fill:'#2b2c25',stroke:'#403629','stroke-width':1.4}));
    for(var i=0;i<6;i++)dial.appendChild(svg('rect',{x:98,y:28,width:10,height:27,rx:3,fill:'url(#'+uid+'brass)',transform:'rotate('+(i*60)+' 103 65)'}));
    dial.appendChild(svg('circle',{cx:103,cy:65,r:12,fill:'url(#'+uid+'brass)',stroke:'#2d281f','stroke-width':2}));dial.appendChild(svg('circle',{cx:103,cy:20,r:3,fill:'#f7dfaa'}));el.appendChild(dial);
    el.appendChild(svg('path',{d:'M99 2H107L103 10Z',fill:'#e5d0a6'}));var hit=svg('circle',{cx:103,cy:65,r:56,'class':'tw-gear-ref'});el.appendChild(hit);
    UI.dragRotate(hit,function(d){onTurn(d/3.6);});return {el:el,rotate:function(deg){dial.setAttribute('transform','rotate('+deg.toFixed(1)+' 103 65)');}};
  }

  /* 8d.1 · Testimonium. Each capture is an immutable observation of a specific feature. */
  var FEATURES = [
    {id:'leaves', target:'tree', label:'Φύλλα', moving:true, crop:'110 45 180 130', x:50,y:19},
    {id:'fork', target:'tree', label:'Διχάλα του κορμού', moving:false, crop:'130 160 150 140', x:50,y:59},
    {id:'cloth', target:'flag', label:'Ύφασμα', moving:true, crop:'90 85 245 170', x:72,y:39},
    {id:'emblem', target:'flag', label:'Έμβλημα', moving:false, crop:'125 107 110 110', x:43,y:38},
    {id:'bell', target:'tower', label:'Καμπάνα', moving:true, crop:'133 123 34 76', x:37,y:39},
    {id:'inscription', target:'tower', label:'Επιγραφή', moving:false, crop:'145 222 110 65', x:50,y:63},
    {id:'crack', target:'tower', label:'Ρωγμή', moving:false, crop:'198 99 40 48', x:54,y:30},
    {id:'lantern', target:'lantern', label:'Φωτεινά σημεία', moving:false, crop:'108 77 184 184', x:50,y:44}
  ];
  var TARGETS = [{id:'tree',label:'Δέντρο',x:19,y:52},{id:'flag',label:'Σημαία',x:48,y:38},{id:'tower',label:'Καμπαναριό',x:79,y:33}];
  var CLAIMS = [
    {id:'accurate',label:'Το όργανο αποδίδει σωστά αυτό που βλέπω.'},
    {id:'distorted',label:'Το όργανο παραμορφώνει αυτό που βλέπω.'},
    {id:'uncertain',label:'Δεν μπορώ να πω.'}
  ];
  function state8d(){
    var t=towerState();
    if(!Array.isArray(t.attempts))t.attempts=[];
    if(!Array.isArray(t.records))t.records=[];
    if(!Array.isArray(t.comparisons))t.comparisons=[];
    if(!t.mode)t.mode='day';
    if(t.focus==null)t.focus=20;
    return t;
  }
  function setMode(mode){
    if(mode!=='day'&&mode!=='night')return false;
    if(mode==='night'&&!C.hasEvidence('ev_c1_terrestrial'))return false;
    var t=state8d();t.mode=mode;t.target=null;t.feature=null;t.activeRecord=null;return true;
  }
  function normalizePhase(phase){return Number.isFinite(phase)?Math.max(0,Math.min(1,phase)):0;}
  function capture(id,focus,phase){
    var t=state8d(), f=find(FEATURES,id);
    if(!f||!Number.isFinite(focus)||(f.target==='lantern')!==(t.mode==='night'))return null;
    if(t.mode==='night'&&!C.hasEvidence('ev_c1_terrestrial'))return null;
    focus=Math.max(0,Math.min(100,Math.round(focus)));
    var r={id:'r'+(t.records.length+1),feature:id,mode:t.mode,focus:focus,sharp:isSharp(focus),phase:normalizePhase(phase)};
    t.records.push(r);t.activeRecord=r.id;
    C.logActivity(CASE,'a_c1_testimonium_capture','Εργαστήριο','Κατέγραψες: '+f.label+'.',true);
    return r;
  }
  function compare(id, observedPhase){
    var t=state8d(), r=find(t.records,id);if(!r)return null;
    var old=find(t.comparisons,id);if(old)return old;
    var f=find(FEATURES,r.feature);
    // The independent witness samples a different instant, not a forced opposite image.
    var helperPhase=f.moving?(observedPhase==null?r.phase:normalizePhase(observedPhase)):0;
    var c={id:r.id,feature:r.feature,helperPhase:helperPhase,
      outcome:!r.sharp?'blurred':f.moving?'inconclusive':r.mode==='night'?'disagreement':'agreement',claim:null};
    t.comparisons.push(c);
    C.logActivity(CASE,'a_c1_testimonium_compare','Εργαστήριο','Άνοιξες τη μαρτυρία του βοηθού για: '+f.label+'.',true);
    return c;
  }
  function comparisonEvidence(c){return c.outcome==='agreement'?'ev_c1_terrestrial':c.outcome==='disagreement'?'ev_c1_lantern':'ev_c1_inconclusive';}
  function recordText(r){return 'Καταγραφή '+r.id.slice(1)+' · '+find(FEATURES,r.feature).label+' · '+(r.mode==='night'?'Νύχτα':'Φως ημέρας')+' · Εστίαση '+r.focus+'/100 · Μαρτυρία '+r.id.slice(1);}
  function evidenceView(evId){
    if(['ev_c1_terrestrial','ev_c1_lantern','ev_c1_inconclusive'].indexOf(evId)<0)return null;
    var t=state8d(), list=t.comparisons.filter(function(c){return c.claim&&comparisonEvidence(c)===evId;});
    if(!list.length)return null;
    var root=h('div','tm-archive-records');
    list.slice().reverse().forEach(function(c,i){
      var r=find(t.records,c.id), claim=find(CLAIMS,c.claim); if(!r||!claim)return;
      var item=h('details','tm-archive-pair');item.open=i===0;item.appendChild(h('summary',null,recordText(r)));
      var grid=h('div','tm-archive-grid');
      [[false,r.phase,'Παρατηρητής'],[true,c.helperPhase,'Βοηθός']].forEach(function(v){var pane=h('div','tm-archive-pane');pane.appendChild(h('p',null,v[2]));pane.appendChild(snapshot(r,v[0],v[1]));grid.appendChild(pane);});
      item.appendChild(grid);item.appendChild(h('p','cx-row','Δήλωσες: '+claim.label));root.appendChild(item);
    });return root;
  }
  function declare(id,claim){
    var t=state8d(), c=find(t.comparisons,id), option=find(CLAIMS,claim);
    if(!c||!option)return false;
    if(c.claim===claim)return true;
    var r=find(t.records,id), f=find(FEATURES,c.feature);
    c.claim=claim;
    var note=recordText(r);
    C.recordEntry(CASE,'conclusions','Δήλωσες: '+option.label+' · '+note,'testimonium_'+id,{choice:claim});
    // Progress is based on the actual comparison, not the player's chosen interpretation.
    if(c.outcome==='agreement'){
      C.recordEntry(CASE,'observations',note,C.catalog.cases.case1.observation.id,{focus:r.focus,valid:true});
      C.collect('ev_c1_terrestrial',note);
    }else if(c.outcome==='disagreement'){
      C.recordEntry(CASE,'observations',note,'o_lantern',{focus:r.focus});
      C.collect('ev_c1_lantern',note);
    }else{
      C.collect('ev_c1_inconclusive',note);
    }
    C.logActivity(CASE,'a_c1_testimonium_claim','Εργαστήριο','Διατύπωσες εκτίμηση για '+f.label+'.',true);
    return true;
  }
  var serial=0;
  function unique(markup){var prefix='tmv'+(++serial)+'_';return markup.replace(/id="([a-zA-Z][\w-]*)"/g,'id="'+prefix+'$1"').replace(/url\(#([a-zA-Z][\w-]*)\)/g,'url(#'+prefix+'$1)');}
  function seedRandom(seed){return function(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
  function skyDefs(night){return '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+(night?'#101b25':'#708b94')+'"/><stop offset=".7" stop-color="'+(night?'#31423f':'#c6c0a3')+'"/><stop offset="1" stop-color="'+(night?'#515343':'#e0cba6')+'"/></linearGradient><linearGradient id="stone"><stop stop-color="'+(night?'#282d29':'#746653')+'"/><stop offset=".28" stop-color="'+(night?'#414238':'#ba9f7b')+'"/><stop offset=".75" stop-color="'+(night?'#333932':'#a48b6b')+'"/><stop offset="1" stop-color="'+(night?'#202a27':'#655747')+'"/></linearGradient><linearGradient id="roof" x2=".8" y2="1"><stop stop-color="'+(night?'#393333':'#a36b51')+'"/><stop offset="1" stop-color="'+(night?'#1f2726':'#543d34')+'"/></linearGradient><linearGradient id="trunk"><stop stop-color="#343c2e"/><stop offset=".43" stop-color="#9b8261"/><stop offset="1" stop-color="#473c2e"/></linearGradient><linearGradient id="cloth"><stop stop-color="#563e32"/><stop offset=".24" stop-color="#925846"/><stop offset=".5" stop-color="#763d35"/><stop offset=".72" stop-color="#a56a4c"/><stop offset="1" stop-color="#54332f"/></linearGradient><radialGradient id="light"><stop stop-color="#fff5c9" stop-opacity=".9"/><stop offset=".32" stop-color="#ecc77c" stop-opacity=".42"/><stop offset="1" stop-color="#c89042" stop-opacity="0"/></radialGradient></defs>';}
  function hills(w,h,night){return '<path d="M0 '+(h*.58)+' Q'+(w*.14)+' '+(h*.32)+' '+(w*.33)+' '+(h*.57)+' T'+(w*.67)+' '+(h*.46)+' T'+w+' '+(h*.6)+' V'+h+'H0Z" fill="'+(night?'#343e38':'#9b9f8b')+'"/><path d="M0 '+(h*.68)+' Q'+(w*.22)+' '+(h*.49)+' '+(w*.48)+' '+(h*.69)+' T'+w+' '+(h*.59)+' V'+h+'H0Z" fill="'+(night?'#293833':'#798773')+'"/>';}
  function city(w,h,night,seed,unlit){var rnd=seedRandom(seed), out='';for(var row=0;row<3;row++){var base=h*(.66+row*.12), x=-10;while(x<w){var bw=17+rnd()*40+row*7,bh=12+rnd()*32+row*12, roofH=6+rnd()*11, y=base-bh;var fill=(night?['#303a35','#3c4037','#283531','#45453b']:['#8b8571','#b09b7e','#a18e76','#9b7862'])[Math.floor(rnd()*4)];out+='<path d="M'+x+' '+base+' V'+y+' H'+(x+bw)+' V'+base+'Z" fill="'+fill+'" stroke="'+(night?'#202c29':'#796e5e')+'" stroke-width=".45"/><path d="M'+(x-2)+' '+(y+1)+' L'+(x+bw*.48)+' '+(y-roofH)+' L'+(x+bw+2)+' '+(y+1)+'Z" fill="'+(night?'#302e2b':'#795547')+'"/>';for(var j=0;j<Math.floor(bw/11);j++){var wx=x+4+j*11,wy=y+8,lit=rnd()>.88;out+='<path d="M'+wx+' '+(wy+7)+' V'+wy+' q2.5 -4 5 0 v7Z" fill="'+(night&&lit&&!unlit?'#b18d52':night?'#1a2625':'#5a5347')+'"/>';}if(row>0)out+='<path d="M'+(x+2)+' '+(base-4)+'h'+(bw-4)+'" stroke="'+(night?'#4a4b3b':'#c0a58a')+'" opacity=".35"/>';x+=bw+3;}}return out;}
  function towerArt(night,phase){var out='<path d="M119 100H281V400H119Z" fill="url(#stone)" stroke="#514a3c" stroke-width="2"/><path d="M119 100L108 103L201 20L292 103L281 100Z" fill="url(#roof)" stroke="#453a31" stroke-width="2"/>';var rnd=seedRandom(72);for(var y=106;y<400;y+=13){out+='<path d="M121 '+y+'H279" stroke="'+(night?'#151e1c':'#594b3d')+'" opacity=".34" stroke-width=".8"/>';for(var x=125+(y%2)*14;x<275;x+=25+rnd()*11){out+='<path d="M'+x+' '+y+'v13" stroke="#443d32" stroke-width=".6" opacity=".24"/>';}}for(var i=1;i<12;i++){var yy=22+i*6.5, dx=(yy-20)*1.05;out+='<path d="M'+(201-dx)+' '+yy+'H'+(201+dx)+'" stroke="#4b352d" stroke-width="1" opacity=".55"/>';}
    out+='<path d="M115 101H285V108H115ZM115 193H285V200H115ZM119 219H281V223H119Z" fill="'+(night?'#45483b':'#b8a282')+'" stroke="#675b49" stroke-width="1"/>';for(var i=0;i<4;i++){var x=130+i*36;out+='<path d="M'+x+' 188V144Q'+(x+12)+' 117 '+(x+24)+' 144V188Z" fill="'+(night?'#101817':'#352c24')+'" stroke="'+(night?'#555346':'#c0a789')+'" stroke-width="3"/><path d="M'+(x+4)+' 184V145Q'+(x+12)+' 128 '+(x+20)+' 145V184Z" fill="'+(night?'#151d1b':'#282522')+'"/>';}
    out+='<g transform="rotate('+(-13+26*phase)+' 148 140)"><path d="M148 139V151 Q138 157 137 171 L159 171 Q158 157 148 151" fill="'+(night?'#423b2b':'#b79a5c')+'" stroke="#352e21" stroke-width="1.6"/><path d="M139 167H157" stroke="#e1c797" stroke-width="1.5" opacity="'+(night?'.12':'.65')+'"/><circle cx="148" cy="174" r="3" fill="#9c8153"/></g><path d="M218 132L213 124 219 117 214 109" fill="none" stroke="'+(night?'#161c18':'#32281f')+'" stroke-width="2.2" stroke-linejoin="round"/><rect x="153" y="229" width="94" height="48" rx="1" fill="'+(night?'#5c5948':'#7e6a51')+'"/><rect x="157" y="233" width="86" height="40" fill="'+(night?'#6e6854':'#d0bb92')+'" stroke="#5d4e3a"/><text x="200" y="260" text-anchor="middle" font-family="Georgia, serif" font-size="19" font-weight="bold" fill="'+(night?'#38382c':'#463629')+'">M·D·C·X</text><path d="M119 282H281M119 286H281" stroke="#c9b18b" opacity=".35"/>';
    return out;}
  function treeArt(phase){var out='<path d="M0 315 Q120 284 400 319V400H0Z" fill="#596d56"/><path d="M164 400L181 249 127 163 151 140 198 207 239 122 260 138 218 244 235 400Z" fill="url(#trunk)" stroke="#413c2e" stroke-width="2.5"/><path d="M199 397Q196 314 199 237L153 164M202 244L243 148M180 394Q193 300 185 265M218 380L211 245" fill="none" stroke="#c0a783" stroke-width="2.4" opacity=".57"/>';var rnd=seedRandom(189);for(var i=0;i<220;i++){var ang=rnd()*Math.PI*2, radius=Math.sqrt(rnd()), x=200+radius*Math.cos(ang)*139,y=109+radius*Math.sin(ang)*77, dx=phase*(i%4-1.5)*7;out+='<ellipse cx="'+(x+dx).toFixed(1)+'" cy="'+(y+(phase*((i%5)-2)*3)).toFixed(1)+'" rx="'+(4+rnd()*9).toFixed(1)+'" ry="'+(2+rnd()*5).toFixed(1)+'" transform="rotate('+(-18+40*phase)+' '+x.toFixed(1)+' '+y.toFixed(1)+')" fill="'+['#2f4539','#52674a','#77865c','#9a9c6a','#40583f'][i%5]+'" opacity="'+(.65+rnd()*.35).toFixed(2)+'"/>';}return out;}
  function flagArt(phase){var cloth='M115 96 Q'+(229-24*phase)+' '+(92-19*phase)+' '+(333-7*phase)+' '+(99+31*phase)+' L'+(333-36*phase)+' '+(207+12*phase)+' Q'+(231-21*phase)+' '+(202-24*phase)+' 115 205Z';return '<path d="M105 65V390" stroke="#4b3d2c" stroke-width="13"/><path d="M102 65V390" stroke="#af9467" stroke-width="3"/><circle cx="105" cy="58" r="9" fill="#b39a69" stroke="#5e4d32"/><path d="'+cloth+'" fill="url(#cloth)" stroke="#4f392e" stroke-width="2.4"/><path d="M119 107H222V195H119Z" fill="#80483b" opacity=".83"/><path d="M170 117L185 145 213 151 192 172 196 190 170 178 144 190 148 172 127 151 155 145Z" fill="#d9bd87" stroke="#6e5737" stroke-width="2"/><path d="M118 103Q172 97 221 103M118 199Q172 193 221 199" stroke="#c39c68" stroke-width="1.4" stroke-dasharray="3 3" fill="none"/><path d="'+('M222 '+(101+4*phase)+'Q268 111 '+(331-6*phase)+' '+(103+30*phase)+'M222 151Q'+(275-13*phase)+' '+(140-4*phase)+' '+(332-18*phase)+' '+(156+18*phase)+'M222 199Q'+(266-10*phase)+' '+(184-14*phase)+' '+(332-35*phase)+' '+(205+13*phase))+'" fill="none" stroke="#d5a77b" opacity=".32" stroke-width="2"/>';}
  var artCache={};
  function art(target,phase,helper){var key=target+':'+phase+':'+(helper?'1':'0');if(artCache[key])return artCache[key];var night=target==='lantern',body=target==='tree'?treeArt(phase):target==='flag'?flagArt(phase):towerArt(night,phase),points='';if(night){if(!helper)C.catalog.cases.case1.night.points.filter(function(p){return p.kind==='ghost';}).forEach(function(p){var rad=p.phi*Math.PI/180,x=200+p.r*Math.sin(rad),y=175-p.r*Math.cos(rad);points+='<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="10" fill="url(#light)" opacity=".56"/><circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="3.5" fill="#ebdbb3"/>';});body+='<circle cx="200" cy="175" r="28" fill="url(#light)"/><rect x="193" y="165" width="14" height="20" rx="2" fill="#79603d" stroke="#b08b53"/><path d="M193 165L200 159 207 165Z" fill="#987646"/><circle cx="200" cy="175" r="5" fill="#fff1bd"/>'+points;}
    return artCache[key]='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" aria-hidden="true">'+skyDefs(night)+'<rect width="400" height="400" fill="url(#sky)"/>'+hills(400,400,night)+city(400,400,night,18,true)+body+'</svg>';}
  function snapshot(r,helper,phase){var f=find(FEATURES,r.feature),div=h('div','tm-snapshot'+(f.id==='lantern'?' tm-night-sheet':''));div.innerHTML=unique(art(f.target,phase,helper)).replace('viewBox="0 0 400 400"','viewBox="'+f.crop+'"');var dims=f.crop.split(' ').map(Number);div.firstElementChild.style.aspectRatio=dims[2]+'/'+dims[3];div.firstElementChild.style.width='auto';div.firstElementChild.style.maxWidth='100%';div.firstElementChild.style.filter=(f.id==='lantern'?'':'sepia(.52) saturate(.63) contrast(.96) ')+(helper?'blur(0px)':'blur('+Math.min(12,blurPx(r.focus)*.8).toFixed(1)+'px)');div.setAttribute('role','img');var desc={leaves:phase>=.5?'Φύλλα προς τα δεξιά':'Φύλλα προς τα αριστερά',fork:'Δύο κύριοι κλάδοι που χωρίζονται από τον κορμό',cloth:phase>=.5?'Ελεύθερο άκρο λυγισμένο προς τα κάτω':'Ύφασμα απλωμένο',emblem:'Χρυσό πεντάκτινο αστέρι σε κόκκινο ύφασμα',bell:phase>=.5?'Καμπάνα κεκλιμένη δεξιά':'Καμπάνα κεκλιμένη αριστερά',inscription:'Επιγραφή M·D·C·X',crack:'Τεθλασμένη γραμμή πάνω από το τόξο',lantern:helper?'Ένα φωτεινό σημείο':'Τρία φωτεινά σημεία'};div.setAttribute('aria-label',helper||r.sharp?desc[f.id]:'Η λεπτομέρεια δεν διακρίνεται');return div;}
  function panorama(night,phase){var bg='<rect width="800" height="240" fill="url(#sky)"/>'+hills(800,240,night)+city(800,240,night,182);var dim=night?' style="filter:brightness(.34) saturate(.55)"':'',trees='<g transform="translate(66 53) scale(.43)"'+dim+'>'+treeArt(phase)+'</g>',flag='<g transform="translate(301 35) scale(.35)"'+dim+'>'+flagArt(phase)+'</g>',tower='<g transform="translate(552 6) scale(.39)">'+towerArt(night,phase)+(night?'<circle cx="200" cy="175" r="39" fill="url(#light)"/><circle cx="200" cy="175" r="7" fill="#fff0c1"/>':'')+'</g>';return unique('<svg viewBox="0 0 800 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+skyDefs(night)+bg+trees+flag+tower+'<path d="M0 230Q170 210 310 225T800 227V240H0Z" fill="#283b32"/><path d="M0 0H800V8H0ZM0 0H9V240H0ZM791 0H800V240H791Z" fill="#3a3328" opacity=".9"/><path d="M0 232H800V240H0Z" fill="#4d4434"/></svg>');}
  function button(cls,text,fn){var b=h('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;}
  function render(){
    var t=state8d(),root=h('section','cx-workbench tm-wrap');
    root.appendChild(h('p','pr-kicker','TESTIMONIUM · ΠΑΔΟΒΑ'));
    root.appendChild(h('p','cx-mystery','Ο βοηθός μπορεί να παρατηρήσει από κοντά ό,τι εσύ εξετάζεις από το παράθυρο. Πώς θα ελέγξεις αν το τηλεσκόπιο αποδίδει αυτό που βρίσκεται εκεί;'));
    var modes=h('div','tm-modes'), reply=h('div','tm-interlude'), landscape=h('div','tm-landscape'),stage=h('div','tw-stage tm-stage'), lens=h('div','tw-lens tm-lens'),scene=h('div','tw-scene'), hotspots=h('div','tm-hotspots'), control=h('div','tw-controls'),status=h('p','tw-status'),selection=h('p','tm-selection'),notebook=h('div','tm-notebook'),actions=h('div','tm-actions');
    root.appendChild(reply);root.appendChild(modes);var workspace=h('div','tm-workspace'),observe=h('div','tm-observe');observe.appendChild(landscape);observe.appendChild(stage);observe.appendChild(selection);observe.appendChild(actions);workspace.appendChild(observe);workspace.appendChild(notebook);root.appendChild(workspace);
    lens.appendChild(scene);lens.appendChild(h('div','tw-vignette'));lens.appendChild(hotspots);stage.appendChild(lens);stage.appendChild(control);
    scene.setAttribute('role','img');
    var phase=0,phaseIndex=0,poses=[0,.25,.5,.75,1,.75,.5,.25],reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,input=document.createElement('input');input.type='range';input.min='0';input.max='100';input.step='1';input.id='tm-focus';
    var wheel=buildWheel(function(dv){setFocus(t.focus+dv);});control.appendChild(wheel.el);
    var label=h('label','tw-range','Εστίαση · τροχός ή ρυθμιστικό');label.setAttribute('for','tm-focus');control.appendChild(label);control.appendChild(input);control.appendChild(status);
    function setFocus(v){t.focus=Math.max(0,Math.min(100,Math.round(v)));input.value=String(t.focus);scene.style.filter='blur('+blurPx(t.focus).toFixed(1)+'px)';wheel.rotate(t.focus*3.6);status.textContent='Ευκρίνεια: '+focusWord(t.focus);status.className='tm-visually-hidden';input.setAttribute('aria-valuetext',focusWord(t.focus));}
    input.addEventListener('input',function(){setFocus(Number(input.value));});
    function drawScene(){scene.setAttribute('aria-label',t.target?(t.target==='lantern'?'Νυχτερινό οπτικό πεδίο':(find(TARGETS,t.target)||{}).label||'Οπτικό πεδίο'):'Οπτικό πεδίο χωρίς επιλεγμένο στόχο');scene.innerHTML=t.target?unique(art(t.target,phase,false)):'<svg viewBox="0 0 400 400" aria-hidden="true"><rect width="400" height="400" fill="#172420"/><circle cx="200" cy="200" r="90" fill="none" stroke="#6e806e" stroke-dasharray="3 9"/><path d="M200 84V316M84 200H316" stroke="#6e806e" opacity=".5"/></svg>';}
    function chooseTarget(id){t.target=id;t.feature=null;t.activeRecord=null;drawAll();var b=landscape.querySelector('[aria-pressed="true"]');if(b)b.focus();}
    function spot(parent,f,fn,selected){var b=button('tm-spot'+(selected?' tm-selected':''),f.label,fn);b.style.left=f.x+'%';b.style.top=f.y+'%';b.setAttribute('aria-pressed',String(selected));b.setAttribute('aria-label',f.label);if(parent===hotspots){b.classList.add('tm-feature-spot');}else{b.setAttribute('title',f.label);}parent.appendChild(b);}
    function drawModes(){
      reply.replaceChildren();modes.replaceChildren();
      if(C.hasEvidence('ev_c1_terrestrial')&&!C.hasEvidence('ev_c1_lantern')&&t.mode==='day'){
        reply.appendChild(h('span','pr-kicker','CREMONINI'));
        reply.appendChild(h('p',null,'Ένας επίγειος στόχος δεν είναι ο ουρανός, Ερευνητή.'));
      }
      ['day','night'].forEach(function(m){if(m==='night'&&!C.hasEvidence('ev_c1_terrestrial'))return;var b=button('pr-btn',m==='day'?'Ημέρα':'Νύχτα',function(){if(t.mode!==m&&setMode(m)){drawAll();if(!reduce&&landscape.animate){landscape.animate([{opacity:.15},{opacity:1}],{duration:720,easing:'ease-out'});lens.animate([{opacity:.15},{opacity:1}],{duration:720,easing:'ease-out'});}var selected=modes.querySelector('[aria-pressed="true"]');if(selected)selected.focus();}});b.setAttribute('aria-pressed',String(t.mode===m));modes.appendChild(b);});
    }
    function drawLandscape(){landscape.innerHTML=panorama(t.mode==='night',phase);var options=t.mode==='day'?TARGETS:[{id:'lantern',label:'Φανός',x:79,y:31}];options.forEach(function(f){spot(landscape,f,function(){chooseTarget(f.id);},t.target===f.id);});}
    function drawHotspots(){hotspots.replaceChildren();FEATURES.filter(function(f){return f.target===t.target;}).forEach(function(f){spot(hotspots,f,function(){t.feature=f.id;var same=t.records.filter(function(r){return r.feature===f.id;});t.activeRecord=same.length?same[same.length-1].id:null;drawHotspots();drawNotebook();var b=hotspots.querySelector('[aria-pressed="true"]');if(b)b.focus();},t.feature===f.id);});}
    var recordBtn=button('cx-submit','Κατέγραψε',function(){if(capture(t.feature,t.focus,phase)){drawNotebook();if(reduce)advancePose();}});actions.appendChild(recordBtn);
    var verifyBtn=button('pr-btn','Επαλήθευσε',function(){if(compare(t.activeRecord,phase)){drawNotebook();}});actions.appendChild(verifyBtn);
    function drawNotebook(){
      var f=find(FEATURES,t.feature),r=find(t.records,t.activeRecord),c=r?find(t.comparisons,r.id):null;
      selection.textContent=f?'Επιλεγμένη λεπτομέρεια':'Οπτικό πεδίο';
      recordBtn.disabled=!f;verifyBtn.disabled=!r||!!c;
      notebook.replaceChildren();
      notebook.appendChild(h('h3','cx-sub','Σημειωματάριο παρατηρήσεων'));
      if(!f){notebook.appendChild(h('p','cx-muted','Οι καταγραφές σου θα εμφανιστούν εδώ.'));return;}
      var grid=h('div','tm-book-grid'),left=h('section','tm-book-page'),right=h('section','tm-book-page');grid.appendChild(left);grid.appendChild(right);notebook.appendChild(grid);
      left.appendChild(h('h4',null,'Παρατηρητής'));right.appendChild(h('h4',null,'Βοηθός · από κοντά'));
      var same=t.records.filter(function(a){return a.feature===f.id;});
      if(!same.length)left.appendChild(h('p','cx-muted','Δεν υπάρχει ακόμη καταγραφή.'));
      function captureRow(parent,a){var row=h('div','tm-capture'+(r&&r.id===a.id?' tm-current':''));var b=button('tm-record-link','Καταγραφή '+a.id.slice(1),function(){t.activeRecord=a.id;drawNotebook();var current=notebook.querySelector('.tm-record-link[aria-pressed="true"]');if(current)current.focus();});b.setAttribute('aria-pressed',String(!!r&&r.id===a.id));row.appendChild(b);row.appendChild(snapshot(a,false,a.phase));parent.appendChild(row);}
      if(r)captureRow(left,r);
      var other=same.filter(function(a){return !r||a.id!==r.id;});
      if(other.length){var older=h('details','tm-older');older.appendChild(h('summary',null,'Άλλες στιγμές ('+other.length+')'));other.slice().reverse().forEach(function(a){captureRow(older,a);});left.appendChild(older);}
      if(!c){right.appendChild(h('div','tm-seal','◇'));right.appendChild(h('p','cx-muted','Σφραγισμένη μαρτυρία'));right.appendChild(h('p','cx-muted',r?'Διαθέσιμη μετά την επαλήθευση της επιλεγμένης καταγραφής.':'Περιμένει τη δική σου καταγραφή.'));}
      else{
        var witness=h('div','tm-capture tm-witness');witness.appendChild(h('div','tm-witness-label','Μαρτυρία '+r.id.slice(1)));witness.appendChild(snapshot(r,true,c.helperPhase));right.appendChild(witness);right.appendChild(h('p','cx-muted','Ανεξάρτητη παρατήρηση από κοντά'));
        var overlay=h('details','tm-overlay');overlay.appendChild(h('summary',null,'Υπέρθεση αποτυπώσεων'));var ov=h('div','tm-overlay-field'),back=snapshot(r,true,c.helperPhase),front=snapshot(r,false,r.phase);ov.appendChild(back);ov.appendChild(front);front.classList.add('tm-overlay-front');front.style.opacity='.5';overlay.appendChild(ov);overlay.appendChild(h('p','tm-overlay-caption','Βοηθός ↔ Παρατηρητής'));var fade=document.createElement('input');fade.type='range';fade.min='0';fade.max='100';fade.value='50';fade.setAttribute('aria-label','Διαφάνεια αποτύπωσης Παρατηρητή');fade.addEventListener('input',function(){front.style.opacity=String(Number(fade.value)/100);});overlay.appendChild(fade);notebook.appendChild(overlay);
        var conclusion=h('div','tm-conclusion');
        conclusion.appendChild(h('h4',null,'Ποιο συμπέρασμα υποστηρίζεις;'));
        CLAIMS.forEach(function(claim){var b=button('tm-claim',claim.label,function(){declare(c.id,claim.id);drawModes();drawNotebook();var selected=notebook.querySelector('.tm-claim[aria-pressed="true"]');if(selected)selected.focus();if(setup.Discovery)setup.Discovery.refresh();});b.setAttribute('aria-pressed',String(c.claim===claim.id));conclusion.appendChild(b);});
        if(c.claim){conclusion.appendChild(h('p','cx-muted','Η εκτίμησή σου καταγράφηκε. Μπορείς να την αναθεωρήσεις ή να κάνεις νέα παρατήρηση.'));var evid=c.outcome==='agreement'?'ev_c1_terrestrial':c.outcome==='disagreement'?'ev_c1_lantern':'ev_c1_inconclusive';if(C.hasEvidence(evid))conclusion.appendChild(C.evidenceButton(evid));}
        if(c.outcome==='disagreement'&&c.claim)conclusion.appendChild(button('pr-btn','Επιστροφή στο Τραπέζι Πειραμάτων',function(){Engine.play('Case1_Table');}));
        notebook.appendChild(conclusion);
      }
    }
    function drawAll(){drawModes();drawLandscape();drawScene();drawHotspots();setFocus(t.focus);drawNotebook();}
    if(t.mode==='night'&&!C.hasEvidence('ev_c1_terrestrial'))setMode('day');
    drawAll();
    // Each saved drawing preserves its sampled pose. Reduced-motion mode advances only on a capture.
    function advancePose(){phaseIndex=(phaseIndex+1)%poses.length;phase=poses[phaseIndex];if(t.mode==='day'){var old=landscape.firstElementChild;if(old&&old.tagName.toLowerCase()==='svg'){var holder=document.createElement('div');holder.innerHTML=panorama(false,phase);landscape.replaceChild(holder.firstElementChild,old);}if(t.target&&FEATURES.some(function(f){return f.target===t.target&&f.moving;}))drawScene();}}
    if(!reduce&&typeof setInterval==='function'){var timer=setInterval(function(){if(!root.isConnected){clearInterval(timer);return;}advancePose();},550);}
    return root;
  }

  function ensureRecorded() {
    if (C.hasEvidence('ev_c1_terrestrial')) return true;
    var modern=state8d().comparisons.find(function(x){return x.outcome==='agreement'&&x.claim;});
    if(modern){C.collect('ev_c1_terrestrial',recordText(find(state8d().records,modern.id)));return C.hasEvidence('ev_c1_terrestrial');}
    var a = towerState().attempts.find(function(x){return x.valid && isSharp(x.focus) && x.reading===T.sealed.reading && x.crack===T.sealed.crack;});
    if (!a) return false;
    if (!C.latest(CASE,'observations',C.catalog.cases.case1.observation.id)) C.recordEntry(CASE,'observations',entryText(a),C.catalog.cases.case1.observation.id,{focus:a.focus,valid:true});
    C.collect('ev_c1_terrestrial'); return C.hasEvidence('ev_c1_terrestrial');
  }
  return {
    render: render, evidenceView:evidenceView, attempt: attempt, capture:capture, compare:compare, declare:declare, setMode:setMode, state8d:state8d, isSharp: isSharp, sweetSpot: T.sweetSpot, ensureRecorded:ensureRecorded,
    reset: function () {}
  };
}());

/* <<c1tower>>: σχεδιάζει τη δοκιμή στο καμπαναριό. */
Macro.add('c1tower', {
  handler: function () {
    this.output.appendChild(setup.Tower.render());
  }
});
