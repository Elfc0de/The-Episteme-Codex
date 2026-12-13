/* Increment 5 — Atlas Coelestis. Σχηματικός χάρτης, όχι προσομοίωση τροχιών.
   Χρησιμοποιεί το ίδιο πεδίο παρατήρησης με το setup.Night. Δεν απονέμει τεκμήριο. */
setup.Atlas = (function () {
  'use strict';
  var C = setup.Codex, UI = setup.UI, h = UI.h, svg = UI.svg;
  var planets = [
    ['Σελήνη',32,40,'#d8d2be',4], ['Ερμής',51,160,'#a4a39c',4],
    ['Αφροδίτη',70,225,'#d2b587',5], ['Ήλιος',89,290,'#e5b956',9],
    ['Άρης',108,130,'#b77a58',5], ['Δίας',127,15,'#d4b88d',8], ['Κρόνος',146,250,'#c1ad89',6]
  ];
  var N = C.catalog.cases.case1.night;
  function state() {
    var c = State.variables.codex.cases.case1;
    if (!c.atlas) { c.atlas = { angle: 0, selected: 'Γη', stage: 0, inspected: false }; }
    return c.atlas;
  }
  function started() {
    var c = State.variables.codex.cases.case1;
    return C.did('a_c1_atlas_reveal') || c.evidence.length > 0 || (c.atlas && c.atlas.departed);
  }
  function add(parent, tag, attrs, value) {
    var el = svg(tag, attrs || {}); if (value != null) { el.textContent = value; } parent.appendChild(el); return el;
  }
  function button(parent, label, cls, fn) {
    var b = h('button', cls || 'atlas-btn', label); b.type = 'button'; b.addEventListener('click', fn); parent.appendChild(b); return b;
  }
  function text(parent,x,y,value,attrs) {
    return add(parent,'text',Object.assign({x:x,y:y,'text-anchor':'middle',fill:'#dfcb9e','font-size':10},attrs || {}),value);
  }
  function circ(parent,x,y,r,attrs) { return add(parent,'circle',Object.assign({cx:x,cy:y,r:r},attrs || {})); }
  function line(parent,d,attrs) { return add(parent,'path',Object.assign({d:d,fill:'none',stroke:'#ad9360'},attrs || {})); }
  function clear(el) { while(el.firstChild) { el.removeChild(el.firstChild); } }
  function pt(r,a) { return [180+r*Math.cos(a*Math.PI/180),180+r*Math.sin(a*Math.PI/180)]; }
  function makeArt() {
    var art = svg('svg',{viewBox:'0 0 360 380',class:'atlas-art',role:'img','aria-label':'Σχηματικός αστρονομικός άτλας'});
    var defs=add(art,'defs');
    [['atlas-bg','#383023','#11130f'],['atlas-earth','#87a89d','#273b40'],['atlas-jupiter','#e7d2a9','#57432c'],['atlas-lens','#1b2529','#050909']].forEach(function(g){
      var grad=add(defs,'radialGradient',{id:g[0]}); add(grad,'stop',{offset:'0%','stop-color':g[1]}); add(grad,'stop',{offset:'100%','stop-color':g[2]});
    });
    add(art,'rect',{x:4,y:4,width:352,height:372,rx:8,fill:'url(#atlas-bg)',stroke:'#6d5b3d'});
    add(art,'rect',{x:10,y:10,width:340,height:360,rx:5,fill:'none',stroke:'#9a8050','stroke-width':'.5'});
    for(var i=0;i<85;i++){circ(art,15+(i*137)%330,15+(i*97)%350,i%8===0?1.1:.45,{fill:'#c5ae7f',opacity:'.27'});}
    return art;
  }
  function world(art,s) {
    art.setAttribute('aria-label','Σχηματικό γεωκεντρικό διάγραμμα. Η Γη στο κέντρο, επτά ομόκεντροι δακτύλιοι.');
    circ(art,180,180,165,{fill:'none',stroke:'#a78d5a','stroke-width':1.5});
    circ(art,180,180,159,{fill:'none',stroke:'#796440','stroke-width':5});
    for(var a=0;a<360;a+=5){line(art,'M180 15V'+(a%30===0?25:20),{transform:'rotate('+a+' 180 180)',stroke:'#cfb17c','stroke-width':a%30===0?1.3:.5});}
    var rotor=add(art,'g',{transform:'rotate('+s.angle+' 180 180)'});
    line(rotor,'M25 180H335M180 25V335',{'stroke-width':'.6','stroke-dasharray':'3 5'});
    line(rotor,'M180 180L288 72L333 180L288 288ZM180 180L72 72L27 180L72 288Z',{opacity:'.4'});
    planets.forEach(function(p){
      var sel=s.selected===p[0], xy=pt(p[1],p[2]+s.angle);
      circ(art,180,180,p[1],{fill:'none',stroke:sel?'#e8ca8a':'#8f7952','stroke-width':sel?1.7:.6});
      if(sel){var end=pt(164,p[2]+s.angle);line(art,'M180 180L'+end.join(' '),{stroke:'#e8ca8a','stroke-dasharray':'3 4','stroke-width':1.5});}
      circ(art,xy[0],xy[1],p[4],{fill:p[3],stroke:'#e9d1a5','stroke-width':'.6'});
      if(sel){circ(art,xy[0],xy[1],p[4]+7,{fill:'none',stroke:'#e8ca8a','stroke-dasharray':'2 3'});}
      text(art,xy[0],xy[1]-14,p[0],{'font-size':9});
    });
    circ(art,180,180,18,{fill:'url(#atlas-earth)',stroke:s.selected==='Γη'?'#e8ca8a':'#b6c5ad','stroke-width':s.selected==='Γη'?2:1});
    line(art,'M162 180H198M180 162Q166 180 180 198Q194 180 180 162',{stroke:'#b2c1ac',opacity:'.65','stroke-width':'.7'});
    text(art,180,184,'Γη',{fill:'#f0e4c8'});
    text(art,180,362,'MUNDUS · PTOLEMAICUS',{'letter-spacing':3,'font-size':9});
  }
  function observation(art,s) {
    art.setAttribute('aria-label','Πεδίο παρατήρησης του Δία με έξι φωτεινά σημεία.');
    circ(art,180,180,151,{fill:'none',stroke:'#8a7249','stroke-width':7});
    circ(art,180,180,140,{fill:'url(#atlas-lens)',stroke:'#cfb47c','stroke-width':1.5});
    line(art,'M42 180H318M180 42V318',{'stroke-dasharray':'2 5',opacity:'.3'});
    [50,90,120].forEach(function(r){circ(art,180,180,r,{fill:'none',stroke:'#ab9367','stroke-width':'.5',opacity:'.3'});});
    circ(art,180,180,13,{fill:'url(#atlas-jupiter)',stroke:'#d1b68b'});
    [-6,0,6].forEach(function(y){var w=Math.sqrt(169-y*y);line(art,'M'+(180-w)+' '+(180+y)+'H'+(180+w),{stroke:'#8f6d4c',opacity:'.65','stroke-width':2});});
    N.points.forEach(function(p){
      var v=setup.Night.pos(p,0,0), x=180+v.x*1.65,y=180+v.y*1.65;
      circ(art,x,y,2.8,{fill:'#ede3cd'});
      if(s.inspected){circ(art,x,y,8,{fill:'none',stroke:'#c9ac72','stroke-dasharray':'2 2'});text(art,x+10,y-10,p.id,{'text-anchor':'start'});}
    });
    text(art,180,346,'IOVIS · ΚΑΤΑΓΡΑΦΗ Ι',{'letter-spacing':2});
    text(art,180,361,'Έξι φωτεινά σημεία',{'font-size':9,fill:'#b9aa89'});
  }
  function table(s) {
    var d=h('details','atlas-data');d.appendChild(h('summary',null,'Δεδομένα σε πίνακα'));
    var t=h('table','atlas-table'), head=h('thead'), tr=h('tr');
    (s.stage===0?['Ουράνιο σώμα','Διάταξη']:['Σημείο','Οριζόντια θέση','Κατακόρυφη θέση']).forEach(function(v){var th=h('th',null,v);th.scope='col';tr.appendChild(th);});head.appendChild(tr);t.appendChild(head);
    var body=h('tbody');
    var rows=s.stage===0?[['Γη','Κέντρο']].concat(planets.map(function(p,i){return [p[0],'Δακτύλιος '+(i+1)];})):N.points.map(function(p){var v=setup.Night.pos(p,0,0);return [p.id,(v.x<0?'Α ':'Δ ')+Math.abs(Math.round(v.x)),(v.y<0?'Β ':'Ν ')+Math.abs(Math.round(v.y))];});
    rows.forEach(function(r){var tr=h('tr'), th=h('th',null,r[0]);th.scope='row';tr.appendChild(th);r.slice(1).forEach(function(v){tr.appendChild(h('td',null,v));});body.appendChild(tr);});t.appendChild(body);d.appendChild(t);return d;
  }
  function render() {
    var s=state(), root=h('section','atlas'), stage=h('div','atlas-stage'), panel=h('div','atlas-controls'), visual=h('div','atlas-visual');
    root.appendChild(h('p','atlas-kicker','ARCHIVUM EPISTEME · PADOVA · MDCX'));
    root.appendChild(h('h1','atlas-title','Atlas Coelestis'));
    var subtitle=h('p','atlas-subtitle');root.appendChild(subtitle);root.appendChild(stage);stage.appendChild(visual);stage.appendChild(panel);
    var data=h('div');root.appendChild(data);
    root.appendChild(h('p','atlas-note','Σχηματική απεικόνιση του γεωκεντρικού κοσμοειδώλου, όχι ακριβές πτολεμαϊκό μοντέλο. Η περιστροφή αφορά τον χάρτη, όχι την κίνηση των πλανητών. Οι έξι θέσεις είναι μυθοπλαστική προσομοίωση του παιχνιδιού.'));
    function sync(){if(setup.persist){setup.persist.sync();}}
    function go(p){s.departed=true;sync();Engine.play(p);}
    function draw(){clear(visual);var art=makeArt();if(s.stage===0){world(art,s);}else{observation(art,s);}visual.appendChild(art);}
    function refresh(focus){
      draw(); clear(panel);clear(data);data.appendChild(table(s));
      subtitle.textContent=s.stage===0?'Ordo Mundi · Η τάξη του κόσμου':'Observatio Iovis · Παρατήρηση του Δία';
      var target;
      if(s.stage===0){
        panel.appendChild(h('p','atlas-copy','Πάδοβα, 1610. Στο γεωκεντρικό κοσμοείδωλο η Γη βρίσκεται στο κέντρο. Εξέτασε τον άτλαντα και τον Δία, κοντά στον οποίο υπάρχει μια ασυνήθιστη καταγραφή.'));
        var lab=h('label','atlas-label','Ουράνιος δίσκος');lab.htmlFor='atlas-angle';panel.appendChild(lab);
        var range=h('input','atlas-range');range.type='range';range.min='0';range.max='360';range.step='5';range.id='atlas-angle';range.value=s.angle;panel.appendChild(range);
        var out=h('output','atlas-angle',s.angle+'°');out.htmlFor='atlas-angle';panel.appendChild(out);
        range.addEventListener('input',function(){s.angle=Number(range.value);out.textContent=s.angle+'°';draw();});
        var choices=h('div','atlas-choices');panel.appendChild(choices);
        ['Γη'].concat(planets.map(function(p){return p[0];})).forEach(function(name){var b=button(choices,name,'atlas-btn',function(){s.selected=name;refresh(name);sync();});b.setAttribute('aria-pressed',String(s.selected===name));if(focus===name){target=b;}});
        var detail=h('div','atlas-detail');panel.appendChild(detail);detail.appendChild(h('h2','atlas-detail-title',s.selected));
        detail.appendChild(h('p','atlas-copy',s.selected==='Γη'?'Στο πτολεμαϊκό κοσμοείδωλο η ακίνητη Γη καταλαμβάνει το κέντρο.':s.selected==='Δίας'?'Στο αρχείο υπάρχει μια παράξενη καταγραφή από την περιοχή του Δία.':'Η θέση του ουράνιου σώματος στον αντίστοιχο δακτύλιο του σχηματικού χάρτη.'));
        if(s.selected==='Δίας'){button(detail,'Εξέτασε την καταγραφή','atlas-btn atlas-primary',function(){s.stage=1;refresh('stage');sync();});}
      }else{
        panel.appendChild(h('p','atlas-copy','Μικρά φωτεινά σημεία διακρίνονται γύρω από τον Δία. Πρόκειται για μια καταγραφή, όχι για νέα δοκιμή.'));
        if(!s.inspected){var inspect=button(panel,'Τοποθέτησε τον αναλυτικό φακό','atlas-btn atlas-primary',function(){s.inspected=true;C.logActivity('case1','a_c1_atlas_reveal','Γραφείο','Εξέτασες στον άτλαντα τη σχηματική καταγραφή έξι φωτεινών σημείων κοντά στον Δία.');refresh('stage');sync();});if(focus==='stage'){target=inspect;}}
        else{
          var det=h('div','atlas-detail');panel.appendChild(det);det.appendChild(h('h2','atlas-detail-title','Η πρώτη ανωμαλία'));
          det.appendChild(h('p','atlas-copy','Έξι φωτεινά σημεία εμφανίζονται κοντά στον Δία. Το διάγραμμα δεν εξηγεί από μόνο του την παρουσία τους.'));
          var q=h('p','atlas-question','Τι ακριβώς καταγράφει το τηλεσκόπιο;');q.setAttribute('tabindex','-1');det.appendChild(q);if(focus==='stage'){target=q;}
          button(det,'Εξέτασε το σημειωματάριο','atlas-btn atlas-primary',function(){go('Case1_Notebook');});
        }
        button(panel,'Επιστροφή στον Άτλαντα','atlas-btn',function(){s.stage=0;refresh('Δίας');sync();});
      }
      button(panel,'Στο Γραφείο','atlas-btn atlas-quiet',function(){go('Case1_Desk');});
      if(target){target.focus();}
    }
    refresh();return root;
  }
  return {render:render,started:started};
}());
Macro.add('c1atlas',{handler:function(){this.output.appendChild(setup.Atlas.render());}});
