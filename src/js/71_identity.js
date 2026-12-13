/* 7b · Original geometric observer emblems. Legacy avatar values stay valid in saves. */
(function () {
  'use strict';
  var entries = [
    {id:'orbit', legacy:'🕵️‍♂️', label:'Τροχιά', geometry:'<circle cx="50" cy="50" r="24"/><ellipse cx="50" cy="50" rx="12" ry="34" transform="rotate(40 50 50)"/><path d="M16 50H84M50 16V84" opacity=".4"/><circle cx="50" cy="50" r="4" fill="currentColor"/><circle cx="74" cy="50" r="2.5" fill="currentColor"/>'},
    {id:'intersection', legacy:'🕵️‍♀️', label:'Τομή', geometry:'<circle cx="37" cy="50" r="23"/><circle cx="63" cy="50" r="23"/><path d="M50 18V82M20 50H80" opacity=".4"/><path d="M50 31L65 50 50 69 35 50Z" fill="currentColor" fill-opacity=".12"/><circle cx="50" cy="50" r="3" fill="currentColor"/>'},
    {id:'constellation', legacy:'🦉', label:'Αστερισμός', geometry:'<path d="M50 19L77 36 70 70 32 77 19 43Z M50 19L32 77 77 36 19 43 70 70Z"/><g fill="currentColor"><circle cx="50" cy="19" r="3"/><circle cx="77" cy="36" r="3"/><circle cx="70" cy="70" r="3"/><circle cx="32" cy="77" r="3"/><circle cx="19" cy="43" r="3"/></g>'},
    {id:'lattice', legacy:'📜', label:'Πλέγμα', geometry:'<path d="M50 16L84 50 50 84 16 50Z M50 29L71 50 50 71 29 50Z M50 16V84M16 50H84"/><path d="M26 26H74V74H26Z" opacity=".55"/><circle cx="50" cy="50" r="3.5" fill="currentColor"/>'}
  ];
  function resolve(value) { return entries.find(function(e){return e.id===value||e.legacy===value;})||entries[0]; }
  function svgString(value) {
    var e=resolve(value);
    return '<svg xmlns="http://www.w3.org/2000/svg" class="observer-sigil" viewBox="0 0 100 100" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.15"><circle cx="50" cy="50" r="45" opacity=".36" stroke-dasharray="1 4"/><path d="M50 3V10M50 90V97M3 50H10M90 50H97" opacity=".6"/><path d="M50 7L93 50 50 93 7 50Z" opacity=".28"/>'+e.geometry+'</svg>';
  }
  function svgNode(value) { return document.importNode(new DOMParser().parseFromString(svgString(value),'image/svg+xml').documentElement,true); }
  function refresh() {
    var profile=State.variables.codex && State.variables.codex.profile;
    if(!profile)return;
    document.querySelectorAll('#ui-bar [data-observer-emblem]').forEach(function(node){
      var e=resolve(profile.avatar);
      if(node.getAttribute('data-current-emblem')===e.id)return;
      node.textContent=''; node.appendChild(svgNode(e.id)); node.setAttribute('data-current-emblem',e.id); node.setAttribute('aria-label','Έμβλημα: '+e.label);
    });
  }
  setup.ObserverIdentity={resolve:resolve,svgString:svgString};
  Macro.add('observeremblem',{handler:function(){var value=this.args[0];var current=value==='current';var profile=State.variables.codex.profile;var e=resolve(current?profile.avatar:value);var span=document.createElement('span');span.className='observer-emblem';span.appendChild(svgNode(e.id));if(current){span.setAttribute('data-observer-emblem','');span.setAttribute('data-current-emblem',e.id);span.setAttribute('role','img');span.setAttribute('aria-label','Έμβλημα: '+e.label);}else{span.setAttribute('aria-hidden','true');}this.output.appendChild(span);}});
  jQuery(document).on('change','#passages .identity-options input[type=radio]',function(){setTimeout(refresh,0);});
  jQuery(document).on(':passagedisplay',refresh);
}());
