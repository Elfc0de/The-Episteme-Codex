/* Increment 6d: local audio, independent of research state. No external streaming. */
setup.AudioDirector = (function () {
  'use strict';
  var key='episteme.audio.v1', defaults={enabled:false,music:35,ambient:28,sfx:50}, pref=Object.assign({},defaults), unlocked=false, hasPreference=false;
  try { var saved=JSON.parse(localStorage.getItem(key)||'null'); if(saved){hasPreference=typeof saved.enabled==='boolean';pref.enabled=saved.enabled===true;['music','ambient','sfx'].forEach(function(k){if(typeof saved[k]==='number'&&isFinite(saved[k]))pref[k]=Math.max(0,Math.min(100,saved[k]));});} } catch(e){}
  var layers={music:[],ambient:[]}, active={music:null,ambient:null}, missing={}, effects=[], timer=null, page='', lastSfx=0, quietPanel=false, blocked={};
  var musicFiles={discovery:'sb_Discovery.mp3',sanctuary:'sb_sanctuary.mp3',emergent:'sb_Emergent.mp3'};
  function scene(p){
    if(p==='Start'||p==='Case1_End'||p==='Mind_Codex'||p==='Case1_Atlas'||p==='Case1_Concordantia')return {music:'discovery',ambient:null};
    if(p==='Hub')return {music:'sanctuary',ambient:null};
    if(/^(Library_|Case1_(Library|Prism|Illustratio|Scriptorium))/.test(p))return {music:'discovery',ambient:null};
    if(/^Case1_(Tower|Night)/.test(p))return {music:'emergent',ambient:'wind'};
    if(/^Case1_(Table|Calibrate|Medici|Hypothesis)/.test(p))return {music:'emergent',ambient:'workshop'};
    if(p==='Case1_Modern'&&setup.Codex&&setup.Codex.did('a_c1_completed'))return {music:'discovery',ambient:null};
    if(/^Case1_(Modern|Mod_)/.test(p))return {music:null,ambient:null};
    if(/^Case1_(Debate|Authority|Naive)/.test(p))return {music:'emergent',ambient:'library'};
    return {music:'sanctuary',ambient:null};
  }
  function persist(){hasPreference=true;try{localStorage.setItem(key,JSON.stringify(pref));}catch(e){}}
  function refresh(){
    var controls=document.querySelectorAll ? document.querySelectorAll('[data-audio-toggle]') : []; Array.prototype.forEach.call(controls,function(on){on.textContent=!unlocked?'Έναρξη με ήχο':pref.enabled&&(blocked.music||missing[scene(page).music])?'Δοκίμασε ξανά τον ήχο':pref.enabled?'Σίγαση ήχου':'Ενεργοποίηση ήχου';on.setAttribute('aria-pressed',String(pref.enabled));});
    ['music','ambient','sfx'].forEach(function(k){var el=document.querySelector('[data-audio-volume="'+k+'"]');if(el)el.value=pref[k];var o=document.querySelector('[data-audio-value="'+k+'"]');if(o)o.textContent=pref[k]+'%';});
    var current=scene(page).music, label=!pref.enabled&&hasPreference?'Η σίγαση διατηρείται. Πάτησε για ενεργοποίηση.':!unlocked?'Η μουσική ξεκινά με την πρώτη αλληλεπίδραση.':!pref.enabled?'Ήχος απενεργοποιημένος.':current&&missing[current]?'Δεν φορτώθηκε: audio/music/'+musicFiles[current]+'. Έλεγξε το αρχείο και πάτησε ξανά.':blocked.music?'Ο browser δεν επέτρεψε τη μουσική. Πάτησε «Δοκίμασε ξανά τον ήχο».':quietPanel?'Ήσυχη μελέτη.':!current?'Αυτή η σκηνή δεν έχει μουσική.':pref.music===0?'Η ένταση της μουσικής είναι 0%.':active.music&&active.music.playing?'Αναπαραγωγή: '+({discovery:'Discovery',sanctuary:'Sanctuary',emergent:'Emergent'}[current]||current)+'.':'Φόρτωση μουσικής…';
    var statuses=document.querySelectorAll?document.querySelectorAll('[data-audio-status]'):[];Array.prototype.forEach.call(statuses,function(el){el.textContent=label;});
  }
  function release(x){try{x.el.pause();x.el.removeAttribute('src');x.el.load();}catch(e){}}
  function gain(k){return pref.enabled&&unlocked&&!quietPanel?pref[k]/100:0;}
  function tick(){
    var busy=false;
    ['music','ambient'].forEach(function(k){layers[k]=layers[k].filter(function(x){var target=x===active[k]?gain(k):0, delta=target-x.el.volume;
      x.el.volume=Math.max(0,Math.min(1,Math.abs(delta)<.012?target:x.el.volume+Math.sign(delta)*Math.min(.035,Math.abs(delta))));
      if(x!==active[k]&&x.el.volume===0){release(x);return false;}if(Math.abs(target-x.el.volume)>.001)busy=true;return true;});});
    if(!busy){clearInterval(timer);timer=null;}
  }
  function fade(){if(timer===null)timer=setInterval(tick,40);}
  function setLayer(k,id){
    if(active[k]&&active[k].id===id){fade();return;}
    active[k]=null;
    if(!id||!pref.enabled||!unlocked||(k==='music'&&missing[id])){fade();return;}
    var path=k==='music'?'audio/music/'+musicFiles[id]:'audio/ambient/'+id+'.wav';
    var el=new Audio(path), x={id:id,el:el,playing:false};el.loop=true;el.volume=0;el.preload='auto';active[k]=x;layers[k].push(x);
    function failed(error){if(active[k]!==x)return;active[k]=null;if(error&&error.name==='NotAllowedError'){blocked[k]=true;}else if(k==='music'){missing[id]=true;}fade();refresh();}
    el.addEventListener('playing',function(){if(active[k]===x){x.playing=true;delete blocked[k];refresh();}});
    el.addEventListener('error',failed,{once:true});
    try{var p=el.play();if(p&&p.then)p.then(function(){if(active[k]===x){x.playing=true;delete blocked[k];refresh();}},failed);}catch(e){failed();}fade();
  }
  function route(p){if(page!==(p||''))quietPanel=false;page=p||'';var s=scene(page);if(pref.enabled&&unlocked){setLayer('music',s.music);setLayer('ambient',s.ambient);}refresh();}
  function toggle(){var retry=!unlocked||!pref.enabled||blocked.music||missing[scene(page).music];pref.enabled=!!retry;unlocked=true;if(pref.enabled){missing={};blocked={};route(page||State.passage);}else{active.music=null;active.ambient=null;effects.forEach(release);effects=[];fade();}persist();refresh();}
  function volume(k,v){if(!Object.prototype.hasOwnProperty.call(defaults,k)||k==='enabled')return;pref[k]=Math.max(0,Math.min(100,Number(v)||0));persist();fade();refresh();}
  function sfx(id){if(!pref.enabled||!unlocked||quietPanel||!pref.sfx||['click','gear','paper','seal','reveal'].indexOf(id)<0)return;
    if(id==='click'&&Date.now()-lastSfx<120)return;lastSfx=Date.now();var el=new Audio('audio/sfx/'+id+'.wav'),x={el:el};el.volume=pref.sfx/100;effects.push(x);function done(){effects=effects.filter(function(e){return e!==x;});release(x);}el.addEventListener('ended',done,{once:true});el.addEventListener('error',done,{once:true});try{var p=el.play();if(p&&p.catch)p.catch(done);}catch(e){done();}}
  function milestone(id){if(id==='a_c1_letter_open')sfx('seal');else if(id==='a_c1_prism_complete'||id==='a_c1_atlas_reveal'||id==='a_c1_completed')sfx('reveal');else if(/^got_ev_c1_/.test(id)&&id!=='got_ev_c1_letter')sfx('paper');else if(/^a_c1_medici_/.test(id))sfx('gear');}
  function studyPanel(on){quietPanel=!!on;if(quietPanel){effects.forEach(release);effects=[];}fade();refresh();}
  jQuery(document).on('click','[data-cx-panel]',function(){var name=this.getAttribute('data-cx-panel');if(name==='journal'||name==='evidence')studyPanel(true);});
  jQuery(document).on(':dialogclosed',function(){studyPanel(false);});
  jQuery(document).on(':passagedisplay',function(){route(State.passage);});
  jQuery(document).on('click','[data-audio-toggle]',toggle);
  jQuery(document).on('input','[data-audio-volume]',function(){volume(this.getAttribute('data-audio-volume'),this.value);});
  // First intentional interaction unlocks audio on a new install. Respect an explicit mute.
  document.addEventListener('click',function(e){
    if(e.target&&e.target.closest&&e.target.closest('[data-audio-toggle]'))return; // handled by toggle, once
    if(!pref.enabled&&hasPreference)return;
    if(unlocked){if(blocked.music||blocked.ambient){blocked={};route(State.passage);}return;}
    pref.enabled=true;unlocked=true;route(State.passage);persist();
  },true);
  jQuery(document).on('click','#passages button, #passages a.link-internal',function(){if(this.closest('[data-audio-controls]')||this.hasAttribute('data-audio-toggle'))return;if(this.classList.contains('dc-go')&&this.textContent.indexOf('βουλοκέρι')>=0)return;sfx(this.closest('.prism-work,.atlas-work,.md-stage')?'gear':'click');});
  return {scene:scene,route:route,studyPanel:studyPanel,toggle:toggle,volume:volume,sfx:sfx,milestone:milestone};
}());
