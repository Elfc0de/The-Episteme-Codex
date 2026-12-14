/* 8f · Tabula Motus: έλεγχοι ενσωμάτωσης σε επίπεδο μονάδων (πραγματικά modules του παιχνιδιού + DOM double, χωρίς browser).
   Εκτέλεση από τη ρίζα του repository:  node tests/eightf_unit.js
   Καλύπτει: κατάλογο τεκμηρίων (ταύτιση με τον σταθμό), πύλη της Αντιπαράθεσης, Νήμα, στρατηγικές του Νοητικού Codex, παλιά saves,
   αποδοχή/απόρριψη μηνυμάτων του σταθμού, αδυναμία πλασματικών τεκμηρίων, απουσία του παλιού μηχανισμού από την ενεργή διαδρομή. */
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const ROOT = path.join(__dirname, '..');
class El { constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.handlers = {}; this.dataset = {}; this.hidden = false; this.open = false; this.textContent = ''; this.classes = new Set(); this.style = { setProperty: (k, v) => this.style[k] = v }; this.classList = { add: (k) => this.classes.add(k), remove: (k) => this.classes.delete(k), toggle: (k, on) => on ? this.classes.add(k) : this.classes.delete(k), contains: (k) => this.classes.has(k) }; this.isConnected = false; } set className(v) { this.classes = new Set(v.split(/\s+/).filter(Boolean)); } get className() { return [...this.classes].join(' '); } setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') this.className = v; } getAttribute(k) { return this.attrs[k]; } appendChild(e) { this.children.push(e); e.parentElement = this; return e; } replaceChildren(...e) { this.children = []; e.forEach(x => this.appendChild(x)); } addEventListener(k, f) { this.handlers[k] = f; } querySelectorAll() { return []; } click() { if (!this.disabled) { if (this.onclick) this.onclick(); else if (this.handlers.click) this.handlers.click(); } } }
const h = (tag, cls, t) => { let e = new El(tag); if (cls) e.className = cls; if (t !== undefined) e.textContent = t; return e; };
const svg = (tag, a) => { let e = new El(tag); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
const fullText = e => String(e.textContent || '') + ' ' + (e.children || []).map(fullText).join(' ');
const macros = {}, windowHandlers = {}, persisted = [];
const ctx = {
  Config: { history: {} }, setup: { UI: { h, svg }, persist: { sync() { persisted.push(1); } } }, State: { variables: {} }, Engine: { play() {} },
  Macro: { add(name, def) { macros[name] = def; } }, window: { addEventListener(k, f) { windowHandlers[k] = f; } }, location: { protocol: 'http:', origin: 'http://x', search: '' }, URLSearchParams,
  document: { querySelectorAll: () => [], createElement: t => new El(t), createTextNode: t => h('text', null, t), getElementById: () => null, body: null }, Dialog: { setup() {}, body() { return h('div'); }, open() {} },
  jQuery: () => ({ on() {} }), setTimeout: () => 0, clearTimeout() {}, cxRefreshCounts() {}
};
ctx.jQuery.fn = {}; ctx.jQuery = Object.assign((x) => ({ on() {} }), {});
vm.createContext(ctx);
for (const f of ['00_core.js', '20_case1.js', '30_tower.js', '40_night.js', '51_instruments.js', '55_discovery.js', '56_eight_e.js', '57_eight_f.js', '72_motion.js'])
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8'), ctx, { filename: f });
const { Codex: C, Discovery: D, EightE: E8, EightF: F8, Case1: Case1, Motion: Motion } = ctx.setup;
const Feedback = require(path.join(ROOT, 'experiments/tabula/feedback.js'));
let n = 0; const results = [];
function check(v, label) { assert.ok(v, label); n++; }
function eq(a, b, label) { assert.equal(JSON.stringify(a), JSON.stringify(b), label); n++; } // JSON: τα arrays του vm έχουν άλλο realm
function reset() { ctx.State.variables.codex = C.newState(); persisted.length = 0; }
const state = () => ctx.State.variables.codex, c1 = () => state().cases.case1;
function ev(id) { C.addEvidence(id); }
/* Προαπαιτούμενα του εργαστηρίου όπως τα ορίζει ο κώδικας: επιστολή+σύγκρουση, επίγεια/νυχτερινή δοκιμή, εργαστήριο ολοκληρωμένο, σύγκριση νυχτών. */
function prelab() {
  reset(); ['ev_c1_concord', 'ev_c1_letter', 'ev_c1_notes', 'ev_c1_terrestrial', 'ev_c1_lantern', 'ev_c1_rotation', 'ev_c1_nights'].forEach(ev);
  C.logActivity('case1', 'a_c1_pin_l_stick', 'Σημείωση', 'x'); C.logActivity('case1', 'a_c1_pin_l_illusion', 'Σημείωση', 'y');
  const e = E8.state(); e.testimonium = { ground: true, lantern: true, records: [] }; e.complete = true;
}
function snap(over) {
  const s = JSON.parse(JSON.stringify(require(path.join(ROOT, 'experiments/tabula/session.js')).initial()));
  return Object.assign(s, over || {});
}
/* snapshot όπου η φάση Α (και προαιρετικά η Β) είναι ολοκληρωμένη, με τις κάρτες του πραγματικού σταθμού */
function realSnapshot(upToB) {
  const Session = require(path.join(ROOT, 'experiments/tabula/session.js'));
  const acts = [{ type: 'open_plates' }, { type: 'declare', value: 'follow' }, { type: 'pin', anchor: 'star' }, { type: 'pin', anchor: 'jupiter' }, { type: 'finish_a' }];
  if (upToB) acts.push({ type: 'place', x: 10, y: -5 }, { type: 'seal' }, { type: 'open' }, { type: 'confirm' });
  let s = Session.initial(), t = 1000;
  for (const a of acts) { const r = Session.reduce(s, { at: t += 700, ...a }); assert.ok(r.ok, a.type + ':' + r.code); s = r.state; }
  return { snapshot: Session.snapshot(s), evidence: Session.evidence(s), complete: Session.derive(s).complete };
}
function send(event, partial) { return F8.update({ channel: 'episteme-8f', kind: 'tabula', type: 'snapshot', event, ...partial }); }

/* U1 · Κατάλογος: τα κείμενα ταυτίζονται με τον σταθμό (ένα σημείο αλήθειας: experiments/tabula/feedback.js) */
for (const id of ['ev_c1_frame', 'ev_c1_predict']) {
  const cat = C.catalog.evidence[id], st = Feedback.CARDS[id];
  check(cat && st, id);
  for (const k of ['id', 'caseId', 'type', 'title', 'question', 'status', 'origin', 'conditions', 'limits', 'logCategory']) eq(cat[k], st[k], id + '.' + k);
  check(cat.status === 'partial', id + ' status');
  check(!Feedback.FORBIDDEN.test([cat.title, cat.question, cat.origin, cat.conditions, cat.limits, cat.logText].join(' ')), id + ' forbidden words');
}
results.push('U1 κατάλογος = σταθμός');

/* U2 · Πύλη της Αντιπαράθεσης: όλοι οι συνδυασμοί των τεκμηρίων μοντέλου/πρόβλεψης */
prelab(); check(D.labOpen() && D.modelOpen() && E8.labDone(), 'prelab fixture'); eq(D.missing(), ['model', 'predict']); check(!D.ready());
const combos = [[[], ['model', 'predict']], [['ev_c1_frame'], ['predict']], [['ev_c1_predict'], ['model']], [['ev_c1_frame', 'ev_c1_predict'], []], [['ev_c1_medici'], []], [['ev_c1_medici', 'ev_c1_frame'], []], [['ev_c1_medici', 'ev_c1_predict'], []]];
for (const [ids, want] of combos) { prelab(); ids.forEach(ev); eq(D.missing(), want, ids.join('+') || 'κανένα'); check(D.ready() === (want.length === 0), 'ready ' + ids.join('+')); }
// κάθε άλλη προϋπόθεση παραμένει αναγκαία (οι παλιοί όροι δεν χαλάρωσαν)
for (const [label, mut, missingKey] of [
  ['χωρίς επίγεια δοκιμή', () => { E8.state().testimonium.ground = false; }, 'terrestrial'],
  ['χωρίς νυχτερινό φανό', () => { E8.state().testimonium.lantern = false; }, 'terrestrial'],
  ['χωρίς εργαστήριο', () => { E8.state().complete = false; }, 'origin'],
  ['χωρίς σύγκριση νυχτών', () => { c1().evidence = c1().evidence.filter(x => x !== 'ev_c1_nights'); }, 'change']]) {
  prelab(); ev('ev_c1_frame'); ev('ev_c1_predict'); mut(); check(D.missing().includes(missingKey), label + ' → ' + missingKey); check(!D.ready(), label);
}
// Η πρόβλεψη δεν εξαρτάται από το περιεχόμενό της: κάθε αποθηκευμένη κάρτα αρκεί (η πύλη βλέπει μόνο τεκμήρια)
prelab(); ev('ev_c1_frame'); ev('ev_c1_predict'); check(D.ready());
// Μετά την ολοκλήρωση η υπόθεση μένει έτοιμη (a_c1_completed) ανεξάρτητα από τα τεκμήρια
prelab(); C.logActivity('case1', 'a_c1_completed', 'Έρευνα', 'z'); check(D.ready());
results.push('U2 πύλη Αντιπαράθεσης (7 συνδυασμοί + 4 αναγκαίοι όροι)');

/* U3 · Μήνυμα εκκρεμότητας του hearing και κουμπί Αντιπαράθεσης */
function hearingOf() { const root = h('div'); D.makeHearing; const r = D.makeHearing(); return r; }
prelab(); ev('ev_c1_frame'); let hr = hearingOf(); check(hr.hidden, 'Α μόνο: καμία ένδειξη εκκρεμότητας ή Αντιπαράθεσης');
prelab(); ev('ev_c1_frame'); ev('ev_c1_predict'); hr = hearingOf(); check(!hr.hidden && fullText(hr).includes('Αντιπαράθεση με τον Cremonini'), 'έτοιμο: κουμπί Αντιπαράθεσης');
prelab(); ev('ev_c1_frame'); ev('ev_c1_predict'); c1().evidence = c1().evidence.filter(x => x !== 'ev_c1_terrestrial'); E8.state().testimonium.ground = false; hr = hearingOf(); check(!hr.hidden && fullText(hr).includes('Η επίγεια δοκιμή δεν έχει ακόμη δώσει'), 'έτοιμο το μοντέλο, λείπει η επίγεια');
results.push('U3 hearing');

/* U4 · Νήμα (O3) και στρατηγικές (Νοητικός Codex) */
prelab(); let q = D.questions().find(x => x.id === 'O3'); check(q && q.state === 'open'); eq(q.evidence, ['ev_c1_nights']);
ev('ev_c1_frame'); q = D.questions().find(x => x.id === 'O3'); check(q.state === 'partial'); eq(q.evidence, ['ev_c1_nights', 'ev_c1_frame']);
ev('ev_c1_predict'); q = D.questions().find(x => x.id === 'O3'); check(q.state === 'partial'); eq(q.evidence, ['ev_c1_nights', 'ev_c1_frame', 'ev_c1_predict']);
check(D.questions().filter(x => x.id === 'O3').length === 1, 'ένα μόνο O3');
const names = () => D.strategies().map(s => s[0]);
prelab(); check(!names().includes('Αλλάζω σημείο αναφοράς') && !names().includes('Προβλέπω πριν ελέγξω') && !names().includes('Συνδέω'), 'χωρίς τεκμήρια: καμία στρατηγική του σταθμού');
ev('ev_c1_frame'); check(names().includes('Αλλάζω σημείο αναφοράς') && !names().includes('Προβλέπω πριν ελέγξω'));
ev('ev_c1_predict'); check(names().includes('Προβλέπω πριν ελέγξω') && !names().includes('Συνδέω'));
prelab(); ev('ev_c1_medici'); check(names().includes('Συνδέω') && !names().includes('Αλλάζω σημείο αναφοράς'), 'παλιό save: διατηρείται η στρατηγική «Συνδέω»');
// Κανόνας πληροφορίας: τα νέα κείμενα δεν λένε «σωστό/λάθος», δεν αναφέρουν σώματα και δεν δίνουν λύση
prelab(); ev('ev_c1_frame'); ev('ev_c1_predict');
const strategyText = D.strategies().map(s => s.join(' ')).join(' '); check(!Feedback.FORBIDDEN.test(strategyText), 'στρατηγικές: απαγορευμένες λέξεις'); check(!/ηλιοκεντρ|Κοπέρνικ|δορυφόρ|τροχι/i.test(strategyText), 'στρατηγικές: καμία λύση');
// Το panel του Νοητικού Codex εμφανίζει τις στρατηγικές χωρίς σφάλμα
const syn = Motion.synthesis(); check(fullText(syn).includes('Αλλάζω σημείο αναφοράς') && fullText(syn).includes('Προβλέπω πριν ελέγξω'), 'Νοητικός Codex');
results.push('U4 Νήμα O3 και στρατηγικές');

/* U5 · Παλιά saves (8e.2): ο παλιός πίνακας αναγνωρίζεται, καμία κάρτα 8f δεν δημιουργείται */
prelab(); ev('ev_c1_medici'); c1().medici = { locked: true, pos: { 1: -62 }, tests: [{ mech: 'B', night: 2, hits: 4 }, { mech: 'A', night: 4, hits: 0 }], recorded: 2 };
check(D.ready() && F8.done() && F8.legacy() && F8.modelDone(), 'παλιό save: έτοιμο'); check(!C.hasEvidence('ev_c1_frame') && !C.hasEvidence('ev_c1_predict'), 'καμία πλασματική κάρτα');
check(F8.saved() === null, 'δεν υπάρχει κατάσταση σταθμού'); check(C.catalog.evidence.ev_c1_medici && C.catalog.evidence.ev_c1_medici.title.includes('Μεδίκειων'), 'ο παλιός κατάλογος παραμένει για εμφάνιση');
const before = JSON.stringify(state()); D.refresh && D.reconcile(); D.ready(); eq(JSON.stringify(state()), before, 'ready()/reconcile() δεν αλλάζουν παλιό save');
// Παλιό save χωρίς eightE.motus ή και χωρίς eightE καθόλου: τίποτα δεν σπάει
reset(); delete c1().eightE; check(E8.state().motus === null, 'νέο eightE με motus:null'); check(F8.saved() === null);
check(!('medici' in C.newState().cases.case1), 'νέα παιχνίδια χωρίς κατάσταση παλιού πίνακα');
results.push('U5 παλιά saves');

/* U6 · Μηνύματα του σταθμού: αποδοχή, απόρριψη, idempotent συλλογή, καμία πλασματική κάρτα */
prelab(); const A = realSnapshot(false), AB = realSnapshot(true);
check(A.evidence.length === 1 && A.evidence[0].id === 'ev_c1_frame', 'σταθμός: μόνο κάρτα Α μετά το «Δέσε»'); check(AB.evidence.length === 2);
check(send('restore', { snapshot: snap(), evidence: [] }) === true, 'νέο session γίνεται δεκτό'); check(!C.hasEvidence('ev_c1_frame') && F8.saved() && F8.saved().A.done === false, 'κανένα τεκμήριο από κενό session');
// πλαστές κάρτες: φάση που δεν έχει ολοκληρωθεί, άγνωστα id, κάρτα Β χωρίς Α
const fakeFrame = { ...Feedback.CARDS.ev_c1_frame, logText: 'x', notes: 'y' }, fakePred = { ...Feedback.CARDS.ev_c1_predict, logText: 'x', notes: 'y' };
send('restore', { snapshot: snap(), evidence: [fakeFrame, fakePred, { id: 'ev_c1_medici', logText: 'x' }, { id: 'ev_c1_rotation', logText: 'x' }, null, 5] });
check(!C.hasEvidence('ev_c1_frame') && !C.hasEvidence('ev_c1_predict') && !C.hasEvidence('ev_c1_medici'), 'πλαστές κάρτες απορρίπτονται');
const onlyB = snap(); onlyB.B.done = true; send('confirm', { snapshot: onlyB, evidence: [fakePred] }); check(!C.hasEvidence('ev_c1_predict'), 'κάρτα Β χωρίς ολοκληρωμένη Α');
// μη έγκυρα snapshots
for (const bad of [null, {}, { v: 2, A: {}, B: {}, events: [] }, { v: 1, A: {}, B: {} }, { v: 1, A: 1, B: {}, events: [] }, 'x']) check(send('restore', { snapshot: bad, evidence: [fakeFrame] }) === false, 'μη έγκυρο snapshot');
check(!C.hasEvidence('ev_c1_frame'), 'μη έγκυρα snapshots δεν δίνουν τεκμήριο');
// πραγματική ροή: Α → τεκμήριο, Β → τεκμήριο· διπλή αποστολή δεν διπλασιάζει τίποτα
const log0 = state().activityLog.length;
check(send('finish_a', { snapshot: A.snapshot, evidence: A.evidence }) === true); check(C.hasEvidence('ev_c1_frame') && !C.hasEvidence('ev_c1_predict'));
const log1 = state().activityLog.length; check(log1 === log0 + 1, 'ένα μόνο στοιχείο ιστορικού για την Α');
send('restore', { snapshot: A.snapshot, evidence: A.evidence }); send('restore', { snapshot: A.snapshot, evidence: A.evidence }); check(state().activityLog.length === log1, 'η αποκατάσταση δεν γράφει ξανά');
check(c1().journal.observations.filter(o => o.id === 'o_8f_frame').length === 1, 'μία εγγραφή σημειωματαρίου για την Α');
const logTextA = state().activityLog.find(e => e.id === 'got_ev_c1_frame').text; check(logTextA === A.evidence[0].logText, 'το ιστορικό παίρνει το δυναμικό κείμενο του σταθμού'); check(logTextA.includes('Πριν στερεώσεις είχες δηλώσει ότι τα σημεία θα ακολουθούσαν τον Δία'), 'δήλωση του παίκτη παρατίθεται αυτούσια');
check(C.evidenceNote('ev_c1_frame') === A.evidence[0].notes, 'σημείωση τεκμηρίου από τον σταθμό');
check(send('seal', { snapshot: realSnapshot(true).snapshot, evidence: A.evidence }) === true); // seal event με ανοιχτό snapshot ισχύει (μόνο για τον έλεγχο καταγραφής)
check(state().activityLog.some(e => e.id === 'a_c1_tabula_seal'), 'η σφράγιση καταγράφεται μία φορά'); send('seal', { snapshot: AB.snapshot, evidence: A.evidence }); check(state().activityLog.filter(e => e.id === 'a_c1_tabula_seal').length === 1);
send('confirm', { snapshot: AB.snapshot, evidence: AB.evidence }); check(C.hasEvidence('ev_c1_predict') && F8.done() && D.missing().filter(x => x === 'model' || x === 'predict').length === 0, 'Β → τεκμήριο');
check(c1().eightE.motus.B.done === true, 'η κατάσταση του σταθμού αποθηκεύεται στο eightE.motus');
check(persisted.length > 0, 'κάθε αποδεκτό μήνυμα ζητά αποθήκευση (setup.persist)');
results.push('U6 μηνύματα σταθμού');

/* U7 · Ο παλιός μηχανισμός λείπει από την ενεργή διαδρομή (πηγαίος κώδικας και χτισμένο παιχνίδι) */
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const medici = read('src/passages/Case1_Medici.tw');
check(medici.includes('<<c1station8f>>') && !medici.includes('<<c1medici>>') && !medici.includes('Μεδίκειων'), 'passage: νέος σταθμός, όχι παλιός');
check(medici.includes('<<c1temporal>>') && medici.includes('hasEvidence("ev_c1_nights")'), 'η σύγκριση νυχτών προηγείται όπως πριν');
check(medici.startsWith('<<if setup.Discovery.labOpen() and setup.EightE.labDone()>>'), 'ίδια προϋπόθεση ορατότητας');
check(read('src/passages/Case1_Table.tw').includes('setup.EightF.done()') && read('src/passages/Case1_Table.tw').includes('Tabula Motus') && !read('src/passages/Case1_Table.tw').includes('ev_c1_medici'), 'Τραπέζι');
check(!fs.existsSync(path.join(ROOT, 'src/js/45_medici.js')) && fs.existsSync(path.join(ROOT, 'legacy/8e2_medici/45_medici.js')), 'παλιά μονάδα αρχειοθετημένη εκτός build');
let activeJs = ''; for (const f of fs.readdirSync(path.join(ROOT, 'src/js'))) activeJs += read('src/js/' + f) + '\n';
check(!/setup\.Medici|c1medici|catalog\.cases\.case1\.medici/.test(activeJs), 'καμία αναφορά στο setup.Medici/<<c1medici>>');
const built = read('index.html'); check(!built.includes('c1medici') && built.includes('c1station8f') && !built.includes('Πίνακας Μεδίκειων άστρων</span>'), 'χτισμένο index.html');
check(read('index.html') === read('The Episteme Codex.html'), 'τα δύο HTML ταυτίζονται');
eq(Object.keys(macros).filter(k => /station8|medici/.test(k)).sort(), ['c1station8e', 'c1station8f'], 'macros σταθμών');
results.push('U7 παλιός μηχανισμός εκτός ενεργής διαδρομής');

/* U8 · Συνάφεια σταθμού: το iframe δείχνει σε αρχείο που υπάρχει και τα αρχεία αναφοράς έχουν τα αποτυπώματα του Astra */
const crypto = require('node:crypto');
const sums = read('experiments/tabula/SHA256SUMS.txt').trim().split('\n').map(l => l.trim().split(/\s+/));
check(sums.length >= 9); for (const [hash, file] of sums) check(crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'experiments/tabula', file))).digest('hex') === hash, 'SHA-256 ' + file);
check(read('src/js/57_eight_f.js').includes("experiments/tabula/index.html"), 'διαδρομή iframe');
check(['index.html', 'scene.js', 'scene.css', 'threads.js', 'bridge.js', 'station.js'].every(f => fs.existsSync(path.join(ROOT, 'experiments/tabula', f))), 'αρχεία σταθμού');
results.push('U8 αρχεία σταθμού και SHA-256');

console.log(results.join('\n'));
console.log('PASS: ' + n + ' έλεγχοι ενσωμάτωσης 8f (πραγματικά modules + DOM double, όχι browser)');
