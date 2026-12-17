/* Increment 6b: optional, independent illustration. No state, reward or evidence. */
setup.Illustratio=(function(){
 'use strict'; var h=setup.UI.h, svg=setup.UI.svg;
 function add(p,t,a,v){var e=svg(t,a||{});if(v!=null)e.textContent=v;p.appendChild(e);return e;}
 function render(){var root=h('section','prism-work bib-illustration'),head=h('div','pr-head');root.appendChild(head);head.appendChild(h('p','pr-kicker','ILLUSTRATIO · I'));head.appendChild(h('h2','pr-title','Η φλόγα και το γυαλί'));head.appendChild(h('p','pr-sub','Τοποθέτησε ένα χρωματισμένο γυαλί ανάμεσα στη φλόγα και στην εικόνα της.'));
 var art=add(root,'svg',{viewBox:'0 0 340 190',class:'bib-flame',role:'img','aria-label':'Μία φλόγα και η εικόνα της μέσα από διαφανές γυαλί'});
 add(art,'rect',{x:3,y:3,width:334,height:184,rx:7,fill:'#121511',stroke:'#8f754b'});add(art,'path',{d:'M91 56L249 56 M91 102L249 102',stroke:'#a78c5d','stroke-dasharray':'4 5',opacity:'.6'});
 function flame(x){add(art,'rect',{x:x-10,y:107,width:20,height:46,rx:2,fill:'#c8b99a'});add(art,'path',{d:'M'+x+' 109v-12',stroke:'#756343','stroke-width':2});var a=add(art,'path',{d:'M'+x+' 30C'+(x-3)+' 55 '+(x-30)+' 73 '+(x-13)+' 93Q'+x+' 108 '+(x+13)+' 93C'+(x+24)+' 75 '+(x+6)+' 51 '+x+' 30Z',fill:'#e7b653'});var b=add(art,'path',{d:'M'+x+' 65Q'+(x-13)+' 94 '+x+' 98Q'+(x+13)+' 94 '+x+' 65Z',fill:'#fff0c8'});return [a,b];}
 flame(65);var image=flame(275);var glass=add(art,'ellipse',{cx:170,cy:78,rx:12,ry:54,fill:'#c1b18a','fill-opacity':'.25',stroke:'#c9ae76','stroke-width':2});
 [[65,'Πηγή'],[170,'Μέσο'],[275,'Εικόνα']].forEach(function(t){add(art,'text',{x:t[0],y:173,fill:'#d5c19a','font-size':11,'text-anchor':'middle'},t[1]);});
 var button=h('button','pr-btn pr-primary','Τοποθέτησε κόκκινο γυαλί'),out=h('p','pr-status','Το διαφανές γυαλί αφήνει την εικόνα θερμή και φωτεινή.');button.type='button';button.setAttribute('aria-pressed','false');out.setAttribute('role','status');root.appendChild(button);root.appendChild(out);var active=false;button.addEventListener('click',function(){active=!active;button.setAttribute('aria-pressed',String(active));button.textContent=active?'Αφαίρεσε το κόκκινο γυαλί':'Τοποθέτησε κόκκινο γυαλί';glass.setAttribute('fill',active?'#ba5032':'#c1b18a');glass.setAttribute('fill-opacity',active?'.6':'.25');image[0].setAttribute('fill',active?'#ba4c29':'#e7b653');image[1].setAttribute('fill',active?'#d57b4e':'#fff0c8');out.textContent=active?'Η εικόνα έγινε πιο κόκκινη και σκοτεινή. Η πηγή παρέμεινε ίδια.':'Το διαφανές γυαλί αφήνει την εικόνα θερμή και φωτεινή.';art.setAttribute('aria-label',active?'Η ίδια φλόγα και η πιο κόκκινη, σκοτεινή εικόνα της μέσα από κόκκινο γυαλί':'Μία φλόγα και η εικόνα της μέσα από διαφανές γυαλί');});
 var note=h('div','pr-detail','Η αλλαγή της εικόνας δεν αποδεικνύει αλλαγή της πηγής. Έλεγξε πρώτα το μέσο.');root.appendChild(note);root.appendChild(h('p','pr-note','Το φίλτρο δείχνει σχηματικά την αλλαγή, χωρίς να μετρά την έντασή της.'));return root;}
 return {render:render};
}());
Macro.add('c1illustratio',{handler:function(){this.output.appendChild(setup.Illustratio.render());}});
/* Counts reflect actual findings even when an action does not navigate. */
function cxRefreshCounts(){var s=State.variables.codex;if(!s)return;var counts=setup.Codex.counts();document.querySelectorAll('[data-cx-count]').forEach(function(e){e.textContent=String(counts[e.getAttribute('data-cx-count')]);});document.querySelectorAll('[data-tm-library-badge]').forEach(function(e){e.textContent=counts.library?' · '+counts.library+' ΝΕΟ':'';e.hidden=!counts.library;});}
jQuery(document).on(':passagedisplay',cxRefreshCounts);
jQuery(document).on('click change input pointerup keyup','#passages',function(){setTimeout(cxRefreshCounts,0);});
