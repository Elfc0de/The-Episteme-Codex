/* No browser required: exercise the actual Codex, Case1 and Discovery modules. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const sandbox={Config:{history:{}},setup:{UI:{}},State:{variables:{}},Macro:{add(){}},document:{},jQuery:()=>({on(){}})};
vm.createContext(sandbox);
for (const f of ['00_core.js','20_case1.js','55_discovery.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/js',f),'utf8'),sandbox,{filename:f});
const C=sandbox.setup.Codex,D=sandbox.setup.Discovery;
let n=0;
function reset(){ sandbox.State.variables.codex=C.newState(); }
function add(id){C.addEvidence(id);}
function log(id){C.logActivity('case1',id,'Test','Test');}
function stage(id,target){const before=JSON.stringify(sandbox.State.variables.codex);const c=D.current();assert.equal(c.id,id);assert.equal(c.target,target);assert.equal(JSON.stringify(sandbox.State.variables.codex),before);n++;}
function ready(want){assert.equal(D.ready(),want);n++;}
function docs(){add('ev_c1_notes');add('ev_c1_letter');}
function predict(){C.recordEntry('case1','predictions','Test','p1',{choice:'match'});}
reset(); stage('atlas','Case1_Atlas');ready(false);log('a_c1_atlas_reveal');stage('notes','Case1_Notebook');add('ev_c1_notes');stage('letter','Case1_Letter');add('ev_c1_letter');stage('prediction','Case1_Hypothesis');predict();stage('tower','Case1_Tower');add('ev_c1_terrestrial');stage('night','Case1_Night');ready(false);
for(const night of ['ev_c1_rotation','ev_c1_nights','ev_c1_lens','ev_c1_observer']){
 reset();docs();predict();add('ev_c1_terrestrial');add(night);stage('medici','Case1_Medici');ready(false);add('ev_c1_medici');stage('library','Library_Shelves');ready(true);log('a_c1_prism_complete');stage('hearing','Case1_Debate');ready(true);
}
reset();add('ev_c1_letter');stage('notes','Case1_Notebook');add('ev_c1_notes');stage('prediction','Case1_Hypothesis');log('a_c1_prism_complete');stage('prediction','Case1_Hypothesis');predict();add('ev_c1_terrestrial');add('ev_c1_rotation');add('ev_c1_medici');stage('hearing','Case1_Debate');ready(true);log('a_c1_completed');stage('complete','Hub');
reset();docs();add('ev_c1_terrestrial');stage('night','Case1_Night');ready(false); // legacy save without p1
reset();log('a_c1_completed');stage('complete','Hub');ready(true); // completed saves retained
console.log('PASS:',n,'state/route checks; actual modules, no browser.');
