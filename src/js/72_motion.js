/* 7c · Epistemic synthesis and cognitive motion. Visual state only; no rewards or research mutations. */
setup.Motion = (function () {
  'use strict';
  var C=setup.Codex,h=setup.UI.h,svg=setup.UI.svg;
  var lenses=[
    {name:'Γαλιλαίος',roman:'I',color:'#e4c58a',x:200,y:67,question:'Τι παρατηρώ και μέσω ποιου μέσου;',action:'Διακρίνω το φαινόμενο από το όργανο, την καταγραφή και την ερμηνεία μου.'},
    {name:'Hume',roman:'II',color:'#80c4d0',x:327,y:194,question:'Πώς θεμελιώνω την αιτιότητα;',action:'Ξεχωρίζω την επανάληψη ή τη συσχέτιση από την αιτιακή εξήγηση.'},
    {name:'Popper',roman:'III',color:'#e0a39d',x:200,y:321,question:'Τι θα μπορούσε να διαψεύσει την υπόθεσή μου;',action:'Αναζητώ έναν έλεγχο που θα μπορούσε να ανατρέψει την υπόθεση.'},
    {name:'Kuhn',roman:'IV',color:'#b8c99a',x:73,y:194,question:'Πώς επηρεάζει το θεωρητικό πλαίσιο όσα θεωρώ σημαντικά;',action:'Εξετάζω τις παραδοχές του παραδείγματος και τις ανωμαλίες που δεν εξηγεί.'},
    {name:'Weber',roman:'V',color:'#baa7e3',question:'Ποιο νόημα αποδίδουν οι άνθρωποι στις πράξεις τους;',action:'Εξετάζω το υποκειμενικό νόημα της κοινωνικής δράσης και το πλαίσιο της.',x:200,y:194}
  ];
  /* Weber remains a future extension, not a fifth playable case. It has a separate preview toggle. */
  function status(i){if(i!==0)return 'locked';return C.did('a_c1_completed')?'completed':'forming';}
  function statusText(s){return {completed:'Έρευνα ολοκληρωμένη',tool:'Εργαλείο αποκτήθηκε',preview:'Προεπισκόπηση',forming:'Υπό διαμόρφωση',locked:'Μελλοντικός φάκελος'}[s];}
  function initial(){return lenses.map(function(l,i){return i===0&&C.did('a_c1_completed');});}
  function connections(on){var links=[];for(var i=0;i<on.length;i++)for(var j=i+1;j<on.length;j++)if(on[i]&&on[j])links.push([i,j]);return links;}
  function add(p,t,a,v){var e=svg(t,a||{});if(v!=null)e.textContent=v;p.appendChild(e);return e;}
  function button(p,text,fn,cls){var b=h('button',cls||'motion-button',text);b.type='button';b.addEventListener('click',fn);p.appendChild(b);return b;}
  function set(e,attrs){Object.keys(attrs).forEach(function(k){e.setAttribute(k,attrs[k]);});}
  function point(cx,cy,r,a){return [cx+r*Math.cos(a),cy+r*Math.sin(a)];}
  function line(a,b){return 'M'+a[0]+' '+a[1]+'L'+b[0]+' '+b[1];}
  function frame(a,cx,cy,r){
    var rings=add(a,'g',{class:'ec-orbital-frame',fill:'none',stroke:'#9d8b63','stroke-width':'.65'});
    [0.26,.43,.65,.83,1].forEach(function(n,i){add(rings,'circle',{cx:cx,cy:cy,r:r*n,opacity:i===4?'.62':'.3','stroke-dasharray':i===4?'2 6':'none'});});
    for(var i=0;i<96;i++){var ang=i*Math.PI/48;add(rings,'path',{d:line(point(cx,cy,r+5,ang),point(cx,cy,r+(i%8===0?13:8),ang)),opacity:i%8===0?'.8':'.36'});}
    var orbit=add(a,'g',{class:'ec-motion-orbit',fill:'none',stroke:'#92b6ae','stroke-width':'.75'});orbit.style.transformOrigin=cx+'px '+cy+'px';
    [25,85,145].forEach(function(n){add(orbit,'ellipse',{cx:cx,cy:cy,rx:r*.34,ry:r*.94,transform:'rotate('+n+' '+cx+' '+cy+')',opacity:'.36'});});
    for(var k=0;k<36;k++){var t=k*2.399963,rr=r*(.25+((k*17)%30)/40),p=point(cx,cy,rr,t);add(a,'circle',{cx:p[0],cy:p[1],r:k%7===0?1.5:.6,fill:'#c8bf9c',opacity:'.24'});}
  }
  function synthesis(){
    var root=h('section','ec-synthesis'),on=initial();
    root.appendChild(h('p','cognitive-kicker','EPISTEMIC VISION · ΣΥΝΘΕΣΗ'));
    root.appendChild(h('p','ec-syn-intro','Ο Γαλιλαίος θέτει ένα ερευνητικό ερώτημα. Οι στρατηγικές σου καταγράφονται καθώς εξελίσσεται η έρευνα.'));
    var layout=h('div','ec-syn-layout'),visual=h('div','ec-syn-visual'),side=h('div','ec-syn-side');root.appendChild(layout);layout.appendChild(visual);layout.appendChild(side);
    var a=add(visual,'svg',{viewBox:'0 0 400 388',class:'ec-syn-art',role:'img','aria-label':'Διαδραστικός χάρτης πρισμάτων. Οι επιλεγμένες οπτικές συνδέονται με το κέντρο της σύνθεσης.'});frame(a,200,194,174);
    var coords=lenses.map(function(l,i){return i===4?[290,284]:[l.x,l.y];});
    var edges=[],nodes=[],buttons=[],rows=[];
    var net=add(a,'g',{class:'ec-syn-net',fill:'none'});
    for(var i=0;i<lenses.length;i++)for(var j=i+1;j<lenses.length;j++){edges.push({i:i,j:j,el:add(net,'path',{d:line(coords[i],coords[j]),class:'ec-syn-edge',stroke:'#d6c393','stroke-width':'.9','pathLength':'1'})});}
    lenses.forEach(function(l,i){var x=coords[i][0],y=coords[i][1],g=add(a,'g',{class:'ec-syn-node',style:'--lens:'+l.color,'data-lens':i});
      add(g,'path',{d:line([200,194],[x,y]),stroke:l.color,'stroke-width':'1.4',class:'ec-syn-ray',pathLength:'1'});
      add(g,'circle',{cx:x,cy:y,r:32,fill:'none',stroke:l.color,'stroke-dasharray':'2 4',class:'ec-node-halo'});
      var jewel=add(g,'g',{class:'ec-node-jewel'});jewel.style.transformOrigin=x+'px '+y+'px';
      add(jewel,'path',{d:'M'+x+' '+(y-23)+'l22 23 -22 23 -22 -23Z',fill:l.color,'fill-opacity':'.13',stroke:l.color});
      add(jewel,'path',{d:'M'+x+' '+(y-23)+'l9 23 -9 23 -9 -23Z M'+(x-22)+' '+y+'h44',fill:'none',stroke:l.color,'stroke-width':'.7'});
      add(jewel,'circle',{cx:x,cy:y,r:3.6,fill:l.color});
      add(g,'text',{x:x,y:y+39,'text-anchor':'middle',fill:l.color,'font-size':'10','letter-spacing':'1'},l.name);nodes.push(g);
    });
    var center=add(a,'g',{class:'ec-syn-core'});[25,37,48].forEach(function(r){add(center,'circle',{cx:200,cy:194,r:r,fill:'#cdb680','fill-opacity':'.035',stroke:'#cdb680','stroke-width':'.7'});});
    add(center,'path',{d:'M200 173L221 194 200 215 179 194Z M200 173V215M179 194H221',stroke:'#e9d8aa',fill:'#bfa56f','fill-opacity':'.1'});
    var light=add(center,'circle',{cx:200,cy:194,r:3,fill:'#fff1cd'});
    add(a,'text',{x:200,y:253,'text-anchor':'middle','font-size':'9','letter-spacing':'2',fill:'#dfc998'},'SYNTHESIS');
    var controls=h('div','ec-syn-controls');visual.appendChild(controls);
    var result=h('div','ec-syn-result');side.appendChild(result);result.appendChild(h('h3',null,'Σύνθεση'));
    var hint=h('p','ec-syn-summary');hint.setAttribute('role','status');result.appendChild(hint);
    lenses.forEach(function(l,i){var b=button(controls,l.name,function(){on[i]=!on[i];refresh();},'ec-syn-choice');b.style.setProperty('--lens',l.color);b.appendChild(h('small',null,statusText(status(i))));if(i!==0)b.disabled=true;buttons.push(b);
      var row=h('div','ec-syn-fragment');row.style.setProperty('--lens',l.color);row.appendChild(h('strong',null,l.name+' · '+l.question));if(status(i)==='completed')row.appendChild(h('p',null,l.action));rows.push(row);result.appendChild(row);});
    if(setup.Discovery){var ss=setup.Discovery.strategies();var sr=h('section','ec-strategy-list');sr.appendChild(h('h3',null,'Στρατηγικές που έχεις χρησιμοποιήσει'));if(!ss.length)sr.appendChild(h('p',null,'Οι στρατηγικές σου θα εμφανιστούν εδώ καθώς εξελίσσεται η έρευνα.'));ss.forEach(function(x){var card=h('article','ec-strategy-entry');card.appendChild(h('strong',null,x[0]));card.appendChild(h('p',null,x[1]));sr.appendChild(card);});side.appendChild(sr);}
    root.appendChild(h('p','ec-syn-note','Το ολοκληρωμένο πρίσμα αποκτάται μετά την εφαρμογή της μεθόδου σε νέο πλαίσιο. Οι υπόλοιποι κόμβοι αντιστοιχούν σε μελλοντικές υποθέσεις.'));
    function refresh(){var n=on.filter(Boolean).length;nodes.forEach(function(g,i){g.classList.toggle('is-lit',on[i]);buttons[i].setAttribute('aria-pressed',String(on[i]));rows[i].hidden=!on[i];});edges.forEach(function(e){e.el.classList.toggle('is-lit',on[e.i]&&on[e.j]);});light.setAttribute('r',3+n*1.35);center.classList.toggle('is-lit',n>0);hint.textContent=n===0?'Επίλεξε τον Γαλιλαίο για να δεις το ερώτημά του.':n===1?'Μία οπτική: ένα ερευνητικό ερώτημα.':'Πολλαπλές οπτικές: συνδύασε τα ερωτήματα, χωρίς να θεωρείς ότι οι απαντήσεις τους συμφωνούν αναγκαστικά.';}
    refresh();return root;
  }
  function revelation(kind,autoplay,geometryOnly){
    var root=h('section','ec-revelation'),tool=kind==='tool';
    root.appendChild(h('p','cognitive-kicker',tool?'PRISMA I · INSTRUMENTUM':'PRISMA I · OBSERVATIO'));
    var art=add(root,'svg',{viewBox:'0 0 440 300',class:'ec-reveal-art',role:'img','aria-label':'Γεωμετρική συναρμολόγηση ενός πρίσματος από τέσσερα επίπεδα'});frame(art,220,150,130);
    /* Cinematic light gathering: fixed geometry, animated visual layers only. */
    var dust=add(art,'g',{class:'ec-reveal-dust',fill:'#e4b970'});
    for(var k=0;k<64;k++){var a=k*2.399963,rr=42+(k*37)%140,pt=point(220,150,rr,a);var dot=add(dust,'circle',{cx:pt[0],cy:pt[1],r:k%9===0?1.8:.85,class:'ec-reveal-particle'});dot.style.setProperty('--px',(220-pt[0])*.65+'px');dot.style.setProperty('--py',(150-pt[1])*.65+'px');dot.style.setProperty('--pd',(k%12)*.11+'s');}
    var traces=add(art,'g',{class:'ec-reveal-traces',fill:'none',stroke:'#83c9dd','stroke-width':'.8'});
    [0,1,2,3,4,5].forEach(function(i){var p=point(220,150,122,i*Math.PI/3);add(traces,'path',{d:line(p,[220,150]),pathLength:'1'});});
    var box=add(art,'g',{class:'ec-reveal-shell',stroke:'#bca777',fill:'none','stroke-width':'1'});
    add(box,'path',{d:'M220 25L345 150 220 275 95 150Z M220 25V275M95 150H345','stroke-dasharray':'4 6'});
    add(box,'ellipse',{cx:220,cy:150,rx:160,ry:58,transform:'rotate(-28 220 150)',opacity:'.55'});
    add(box,'ellipse',{cx:220,cy:150,rx:160,ry:58,transform:'rotate(28 220 150)',opacity:'.55'});
    var faces=[['220,51 141,150 202,169','#d6ba82',-82,-66],['220,51 299,150 202,169','#86b4b5',88,-68],['299,150 220,249 202,169','#a3b58d',80,72],['220,249 141,150 202,169','#b69bc3',-84,74]];
    faces.forEach(function(f,i){var g=add(art,'g',{class:'ec-reveal-face'});g.style.setProperty('--dx',f[2]+'px');g.style.setProperty('--dy',f[3]+'px');g.style.setProperty('--delay',(5.8+i*.55)+'s');g.style.transformOrigin='220px 150px';add(g,'polygon',{points:f[0],fill:f[1],'fill-opacity':'.28',stroke:f[1],'stroke-width':'1.25'});add(g,'polygon',{points:f[0],fill:'none',stroke:'#f3ddb0','stroke-opacity':'.42','stroke-width':'.55',transform:'translate(2 2)'});});
    var beam=add(art,'g',{class:'ec-reveal-core',stroke:'#e5d3a6',fill:'none'});[15,31,53].forEach(function(r){add(beam,'circle',{cx:202,cy:169,r:r,'stroke-opacity':'.48','stroke-width':'.7'});});add(beam,'circle',{cx:202,cy:169,r:5,fill:'#fff1cd'});
    var gleam=add(art,'g',{class:'ec-reveal-gleam',fill:'none',stroke:'#fff1d6'});
    add(gleam,'path',{d:'M220 51L299 150 220 249 141 150Z M220 51L202 169 220 249 M141 150L202 169 299 150',pathLength:'1','stroke-width':'1.8'});
    add(gleam,'circle',{cx:202,cy:169,r:10,fill:'#fff1d6','fill-opacity':'.18','stroke-width':'.6'});
    if(geometryOnly)return art;
    var heading=h('h3','ec-reveal-title',tool?'Έλεγχος του μέσου':'Η τέχνη της παρατήρησης');root.appendChild(heading);root.appendChild(h('p','ec-reveal-text',tool?'Ένα εργαλείο σκέψης απέκτησε μορφή. Η έρευνά σου συνεχίζεται.':'Το να βλέπεις και το να γνωρίζεις δεν είναι το ίδιο πράγμα. Η έρευνα ολοκληρώθηκε.'));
    button(root,'Επανάληψη της οπτικοποίησης',function(){replay(root);},'motion-button ec-replay');
    button(root,'Παράλειψη κίνησης',function(){finish(root);},'motion-button ec-skip');
    if(autoplay)root.classList.add('is-forming');if(setup.Birth)setup.Birth.attach(root,autoplay);return root;
  }
  function finish(root){root.classList.remove('is-forming');if(setup.Birth)setup.Birth.command(root,false);}
  function replay(root){root.classList.remove('is-forming');void root.offsetWidth;root.classList.add('is-forming');if(setup.Birth)setup.Birth.command(root,true);}
  function revealIn(root){if(!root)return;replay(root);if(root.scrollIntoView)root.scrollIntoView({block:'nearest',behavior:'auto'});}
  return {synthesis:synthesis,revelation:revelation,replay:replay,finish:finish,revealIn:revealIn,status:status,initial:initial,connections:connections,lenses:lenses};
}());
Macro.add('epistemicsynthesis',{handler:function(){this.output.appendChild(setup.Motion.synthesis());}});
Macro.add('prismrevelation',{handler:function(){this.output.appendChild(setup.Motion.revelation(this.args[0],this.args[1]===true));}});
