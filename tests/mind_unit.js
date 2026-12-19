/* 8g · Disputatio και Χάρτης αβεβαιότητας: έλεγχοι σε επίπεδο μονάδων (πραγματικά modules του παιχνιδιού + DOM double, χωρίς browser).
   Εκτέλεση από τη ρίζα του repository:  node tests/mind_unit.js
   Καλύπτει: ακεραιότητα δεδομένων, απουσία υπολογισμού ευρύτητας/βαθμίδας, διαδρομές P1/P2/P3, ροή του Disputatio (1–3 τεκμήρια, ρόλοι,
   προαιρετική πρόταση, μία αναθεώρηση), «Στηρίζει τη θέση μου» ≠ απλή επιλογή, Χάρτης (τέσσερις καταστάσεις, μη προσομοιωμένοι παράγοντες),
   παλιά saves, ασφάλεια κειμένου, και ότι οι πύλες/σταθμοί δεν άλλαξαν σε σχέση με το 8f (αν υπάρχει το ../codex8f). */
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), crypto = require('node:crypto');
const ROOT = path.join(__dirname, '..');
class El { constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.handlers = {}; this.dataset = {}; this.hidden = false; this.open = false; this.textContent = ''; this.classes = new Set(); this.style = { setProperty: (k, v) => this.style[k] = v }; this.classList = { add: (k) => this.classes.add(k), remove: (k) => this.classes.delete(k), toggle: (k, on) => on ? this.classes.add(k) : this.classes.delete(k), contains: (k) => this.classes.has(k) }; this.isConnected = true; } set className(v) { this.classes = new Set(v.split(/\s+/).filter(Boolean)); } get className() { return [...this.classes].join(' '); } setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') this.className = v; } getAttribute(k) { return this.attrs[k]; } appendChild(e) { this.children.push(e); e.parentElement = this; return e; } replaceChildren(...e) { this.children = []; e.forEach(x => this.appendChild(x)); } addEventListener(k, f) { this.handlers[k] = f; } querySelectorAll() { return []; } click() { if (!this.disabled) { if (this.onclick) this.onclick(); else if (this.handlers.click) this.handlers.click(); } } }
const h = (tag, cls, t) => { let e = new El(tag); if (cls) e.className = cls; if (t !== undefined) e.textContent = t; return e; };
const svg = (tag, a) => { let e = new El(tag); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
const fullText = e => String(e.textContent || '') + ' ' + (e.children || []).map(fullText).join(' ');
const walk = (e, f) => { f(e); (e.children || []).forEach(c => walk(c, f)); };
const findAll = (e, f) => { const o = []; walk(e, x => { if (f(x)) o.push(x); }); return o; };
const macros = {}, persisted = [], played = [], dialogBody = h('div');
const ctx = {
  Config: { history: {} }, setup: { UI: { h, svg }, persist: { sync() { persisted.push(1); } } }, State: { variables: {} }, Engine: { play(p) { played.push(p); } },
  Macro: { add(name, def) { macros[name] = def; } }, window: { addEventListener() {} }, location: { protocol: 'http:', origin: 'http://x', search: '' }, URLSearchParams,
  document: { querySelectorAll: () => [], createElement: t => new El(t), createTextNode: t => h('text', null, t), getElementById: () => null, body: null },
  Dialog: { setup() { dialogBody.children = []; }, body() { return dialogBody; }, open() {} },
  jQuery: () => ({ on() {} }), setTimeout: () => 0, clearTimeout() {}, cxRefreshCounts() {}
};
ctx.jQuery = Object.assign(() => ({ on() {} }), {});
vm.createContext(ctx);
const FILES = ['00_core.js', '20_case1.js', '30_tower.js', '40_night.js', '51_instruments.js', '55_discovery.js', '56_eight_e.js', '57_eight_f.js', '58_mindkit.js', '59_disputatio.js', '72_motion.js'];
for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8'), ctx, { filename: f });
const { Codex: C, Discovery: D, EightE: E8, MindKit: K, Disputatio: P } = ctx.setup;
let n = 0; const results = [];
const check = (v, label) => { assert.ok(v, label); n++; };
const eq = (a, b, label) => { assert.equal(JSON.stringify(a), JSON.stringify(b), label); n++; };
const state = () => ctx.State.variables.codex, c1 = () => state().cases.case1;
const ev = id => C.addEvidence(id);
function reset() { ctx.State.variables.codex = C.newState(); persisted.length = 0; played.length = 0; }
/* Αποθήκευση που περνά την πύλη (Discovery.ready()), όπως ορίζει ο υπάρχων κώδικας: επιστολή+σύγκρουση, εργαστήριο ανοιχτό και ολοκληρωμένο,
   επίγεια και νυχτερινή δοκιμή, σύγκριση νυχτών, μοντέλο και πρόβλεψη. Το `o` ρυθμίζει ποια τεκμήρια υπάρχουν. */
function scenario(o) {
  o = Object.assign({ rotation: true, lens: false, observer: false, inconclusive: false, medici: false, frame: true, predict: true }, o || {});
  reset();
  ['ev_c1_concord', 'ev_c1_letter', 'ev_c1_notes', 'ev_c1_terrestrial', 'ev_c1_lantern', 'ev_c1_jupiter_roll', 'ev_c1_nights'].forEach(ev);
  if (o.rotation) ev('ev_c1_rotation'); if (o.lens) ev('ev_c1_lens'); if (o.observer) ev('ev_c1_observer'); if (o.inconclusive) ev('ev_c1_inconclusive');
  if (o.frame) ev('ev_c1_frame'); if (o.predict) ev('ev_c1_predict'); if (o.medici) ev('ev_c1_medici');
  C.logActivity('case1', 'a_c1_pin_l_stick', 'Σημείωση', 'x'); C.logActivity('case1', 'a_c1_pin_l_illusion', 'Σημείωση', 'y');
  const e = E8.state(); e.testimonium = { ground: true, lantern: true, records: [] }; e.complete = true;
  check(D.ready(), 'η πύλη ανοίγει στο σενάριο ' + JSON.stringify(o));
}
const J = (r, cards, s) => P.present(r, cards.map(([id, role]) => ({ id: 'ev_c1_' + id, role })), s);
const T = 'ev_c1_terrestrial', L = 'ev_c1_lantern';
function runAll(then) { // μια πλήρης διαδρομή από τις τρεις ενστάσεις
  for (const r of K.ROUND_IDS) { const first = P.available(r)[0]; check(P.present(r, [{ id: first, role: 'support' }], ''), 'present ' + r); check(P.keep(r), 'keep ' + r); }
  check(P.finish(), 'finish'); if (then) then();
}

/* ───── M1 · Ακεραιότητα δεδομένων ───── */
const cat = C.catalog.evidence, ids = Object.keys(K.CARDS);
check(ids.length === 12, '12 κάρτες');
const poolIds = K.ROUND_IDS.flatMap(r => K.ROUNDS[r].pool);
eq([...poolIds].sort(), [...ids].sort(), 'οι πισίνες των γύρων = οι κάρτες (χωρίς επικάλυψη)');
check(new Set(poolIds).size === poolIds.length, 'καμία κάρτα σε δύο γύρους');
for (const id of ids) {
  const c = K.CARDS[id];
  check(cat[id], id + ' στον κατάλογο'); check(K.BY_EV[id] && K.BY_EV[id].id === c.slot, id + ' ↔ θέση'); check(K.ROUNDS[c.round].pool.includes(id), id + ' στον γύρο του');
  check(['converge', 'depends', 'context'].includes(c.rel), id + ' rel'); check(c.why && c.pr && c.pr.length === 2 && c.pr[0] && c.pr[1], id + ' γιατί/αρχή');
  check(typeof c.says === 'function' || c.says, id + ' says'); if (c.rel !== 'converge') check(c.gap, id + ' gap');
  check((cat[id].limits || c.limit), id + ' όριο');
}
const slotIds = K.SLOTS.map(s => s.id); check(new Set(slotIds).size === slotIds.length, 'μοναδικές θέσεις');
for (const p of K.PAIRS) { const a = K.SLOT[p.a], b = K.SLOT[p.b]; check(a && b && a.ev && b.ev, 'ζεύγος ' + p.a + '-' + p.b); check(K.CARDS[a.ev].round === K.CARDS[b.ev].round, 'ζεύγος ίδιου γύρου'); check(['converge', 'diverge', 'complement'].includes(p.kind) && p.text, 'ζεύγος κείμενο'); }
for (const s of K.SLOTS.filter(s => s.unsim)) check(s.title && s.why && s.pr && s.pr.length === 2, s.id + ' μη προσομοιωμένη');
check(K.SLOTS.filter(s => s.unsim && s.sub === 'Παράγοντες του παρατηρητή').length === 2, 'δύο μη προσομοιωμένοι παράγοντες του παρατηρητή, ξεχωριστά');
check(['O1', 'O2', 'O3'].every(r => K.ROUNDS[r].ask && K.ROUNDS[r].quote && K.ROUNDS[r].thesis), 'γύροι πλήρεις');
check(K.ROUNDS.O1.quote.includes('ίσιο ραβδί') && K.ROUNDS.O2.quote.includes('οφθαλμαπάτες'), 'Ο1/Ο2 = ήδη υπάρχουσες φράσεις της επιστολής');
const letter = cat.ev_c1_letter; check(letter, 'επιστολή'); // οι φράσεις υπάρχουν στο 00_core.js
const coreSrc = fs.readFileSync(path.join(ROOT, 'src/js/00_core.js'), 'utf8');
check(coreSrc.includes('ένα ίσιο ραβδί φαίνεται σπασμένο στο νερό') && coreSrc.includes('οφθαλμαπάτες του γυαλιού'), 'οι ενστάσεις Ο1/Ο2 υπάρχουν στην επιστολή του παιχνιδιού');
results.push('M1 δεδομένα');

/* ───── M2 · Λεξιλόγιο και απουσία αυτόματης αξιολόγησης ───── */
const mk = fs.readFileSync(path.join(ROOT, 'src/js/58_mindkit.js'), 'utf8'), dp = fs.readFileSync(path.join(ROOT, 'src/js/59_disputatio.js'), 'utf8');
const FORBIDDEN = /σωστ|λάθος|νίκη|νικ[ήη]|αποτυχ|επιτυχ|βαθμολ|σκορ|μπράβο|αποδεικν|απόδειξ|αποδείχ|ηττ/i;
const authored = [];
for (const id of ids) { const c = K.CARDS[id]; scenario({ lens: true, observer: true, inconclusive: true, medici: true }); authored.push(K.saysOf(id), c.gap || '', c.limit || '', c.why, ...c.pr); }
for (const r of K.ROUND_IDS) authored.push(K.ROUNDS[r].title, K.ROUNDS[r].quote, K.ROUNDS[r].thesis, K.ROUNDS[r].ask);
for (const s of K.SLOTS.filter(s => s.unsim)) authored.push(s.title, s.why, ...s.pr);
for (const p of K.PAIRS) authored.push(p.text);
const leadSrc = dp.match(/var LEAD = \{[\s\S]*?\n  \};/)[0]; authored.push(leadSrc);
for (const f of ['Case1_Debate.tw', 'Case1_Calibrate.tw']) authored.push(fs.readFileSync(path.join(ROOT, 'src/passages', f), 'utf8'));
authored.push(...Object.values(K.ROLE), ...Object.values(K.STATE_LABEL));
for (const t of authored) check(!FORBIDDEN.test(t), 'απαγορευμένη λέξη: ' + (t.match(FORBIDDEN) || [''])[0] + ' · ' + t.slice(0, 60));
for (const src of [mk, dp]) {
  check(!/\b(reach|ladder|breadth|overfit|underfit)\b|ευρύτητ|βαθμίδ|distinctKinds|kinds\.length/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'κανένας υπολογισμός ευρύτητας/βαθμίδας στον κώδικα');
  check(!/innerHTML|insertAdjacentHTML|document\.write|eval\(/.test(src), 'κείμενα μόνο ως textContent');
}
results.push('M2 λεξιλόγιο, χωρίς αυτόματη αξιολόγηση');

/* ───── M3 · Διαδρομές: κάθε έγκυρη διαδρομή μπορεί να ολοκληρωθεί ───── */
const paths = {
  'P1 (περιστροφή)': { rotation: true, lens: false }, 'P2 (φακός)': { rotation: false, lens: true }, 'P1+P2': { rotation: true, lens: true },
  'με παρατηρητή': { observer: true }, 'με ασαφή μαρτυρία': { inconclusive: true }, 'παλιό medici μόνο': { frame: false, predict: false, medici: true }
};
for (const [name, o] of Object.entries(paths)) {
  scenario(o);
  for (const r of K.ROUND_IDS) check(P.available(r).length >= 1, name + ' ' + r + ' έχει τεκμήριο');
  check(K.mapAvailable(), name + ' Χάρτης διαθέσιμος');
  runAll(() => { check(K.done(), name + ' done'); check(C.did('a_c1_debate_calibrate'), name + ' a_c1_debate_calibrate'); });
}
scenario({ rotation: true, lens: true, observer: true, inconclusive: true });
eq(P.available('O1'), [T, L, 'ev_c1_inconclusive'], 'Ο1 πισίνα'); eq(P.available('O2'), ['ev_c1_concord', 'ev_c1_rotation', 'ev_c1_jupiter_roll', 'ev_c1_lens', 'ev_c1_observer'], 'Ο2 πισίνα'); eq(P.available('O3'), ['ev_c1_nights', 'ev_c1_frame', 'ev_c1_predict'], 'Ο3 πισίνα');
results.push('M3 διαδρομές');

/* ───── M4 · Ροή του Disputatio ───── */
scenario(); const bad = [[], [['terrestrial', 'support'], ['lantern', 'support'], ['rotation', 'limit'], ['nights', 'limit']], [['terrestrial', 'maybe']], [['terrestrial', 'support'], ['terrestrial', 'limit']]];
check(P.currentRound() === 'O1', 'ξεκινά από την Ο1');
for (const b of bad) check(J('O1', b) === false, 'άκυρη υποβολή ' + JSON.stringify(b));
check(J('O1', [['rotation', 'support']]) === false, 'τεκμήριο άλλου γύρου');
check(J('O1', [['lens', 'support']]) === false, 'τεκμήριο που δεν υπάρχει');
check(J('O2', [['rotation', 'support']]) === false, 'γύρος εκτός σειράς');
check(P.keep('O1') === false && P.beginRevision('O1') === false && P.revise('O1', [], '') === false, 'μεταβάσεις εκτός σειράς');
check(P.finish() === false, 'finish πριν κλείσουν οι γύροι');
check(c1().mind === undefined, 'άκυρες υποβολές δεν δημιουργούν κατάσταση');
persisted.length = 0;
check(J('O1', [['terrestrial', 'support'], ['lantern', 'limit']], '  Δοκίμασα   το όργανο\n σε επίγειο στόχο. ' + 'ω'.repeat(300)), 'έγκυρη υποβολή');
check(persisted.length >= 1, 'αποθήκευση μετά την υποβολή');
let rd = K.peek().rounds.O1; check(rd.step === 'replied', 'step replied'); check(rd.initial.sentence.length === 200 && rd.initial.sentence.startsWith('Δοκίμασα το όργανο σε επίγειο στόχο.'), 'πρόταση: κενά κανονικοποιημένα, ≤200');
check(J('O1', [['terrestrial', 'support']]) === false, 'δεύτερη υποβολή στον ίδιο γύρο όχι');
check(P.beginRevision('O1') && K.peek().rounds.O1.step === 'revising', 'αναθεώρηση ανοίγει');
check(P.revise('O1', [{ id: T, role: 'support' }, { id: L, role: 'support' }, { id: 'ev_c1_inconclusive', role: 'limit' }], rd.initial.sentence) === false, 'τεκμήριο που δεν υπάρχει στο save δεν περνά');
check(P.revise('O1', [{ id: T, role: 'support' }, { id: L, role: 'support' }], rd.initial.sentence), 'αναθεώρηση');
rd = K.peek().rounds.O1; check(rd.step === 'closed' && rd.revised === true && rd.final.cards.length === 2, 'κλειστός μετά την αναθεώρηση');
check(P.beginRevision('O1') === false && P.revise('O1', [{ id: T, role: 'support' }], '') === false, 'δεύτερη αναθεώρηση δεν επιτρέπεται');
eq(K.changeLines(rd.initial, rd.final), ['Άλλαξες τον ρόλο του «Νυχτερινός φανός: καταγραφή και μαρτυρία»: από «Δείχνει όριο ή πρόβλημα» σε «Στηρίζει τη θέση μου».'], 'γραμμές αλλαγής: μόνο διαφορά τεκμηρίων/ρόλων');
check(C.did('a_c1_disp_O1'), 'καταγραφή ενέργειας');
check(P.currentRound() === 'O2', 'επόμενος γύρος');
check(J('O2', [['jupiter_roll', 'support']], ''), 'Ο2'); check(P.keep('O2') && K.peek().rounds.O2.revised === false, 'διατήρηση θέσης');
check(P.finish() === false, 'finish ακόμη όχι (λείπει η Ο3)');
check(J('O3', [['frame', 'support'], ['predict', 'support'], ['nights', 'limit']]), 'Ο3'); check(P.keep('O3'), 'Ο3 κλείνει');
check(P.finish() && K.done() && C.did('a_c1_debate_calibrate'), 'finish');
check(P.finish() === false, 'δεύτερο finish όχι'); check(J('O1', [['terrestrial', 'support']]) === false, 'μετά το done δεν υποβάλλεται τίποτα');
check(JSON.parse(JSON.stringify(c1().mind)).v === 1, 'η κατάσταση είναι serializable (save/load)');
// αναθεώρηση χωρίς καμία αλλαγή
scenario(); J('O1', [['terrestrial', 'support']], ''); P.beginRevision('O1'); P.revise('O1', [{ id: T, role: 'support' }], '');
check(fullText(P.revisedReply('O1')).includes('Δεν άλλαξες τίποτα'), 'αναθεώρηση χωρίς αλλαγή: ειλικρινής γραμμή');
// ένσταση χωρίς καμία διαθέσιμη κάρτα: δεν μπλοκάρει
scenario(); c1().evidence = c1().evidence.filter(x => !['ev_c1_nights', 'ev_c1_frame', 'ev_c1_predict', 'ev_c1_medici'].includes(x)); // save όπου λείπουν τα τεκμήρια της Ο3
J('O1', [['terrestrial', 'support']], ''); P.keep('O1'); J('O2', [['jupiter_roll', 'support']], ''); P.keep('O2');
check(P.available('O3').length === 0 && P.skip('O3') && P.allClosed() && P.finish(), 'skip αδειάζει αδιέξοδο');
results.push('M4 ροή Disputatio');

/* ───── M5 · «Στηρίζει τη θέση μου» ≠ απλή επιλογή ───── */
const st = id => K.slotState(K.BY_EV[id]);
scenario({ lens: true });
eq(st(T).state, 'checked', 'έχω το τεκμήριο, δεν το έχω χρησιμοποιήσει: «Ελέγχθηκε»');
J('O1', [['terrestrial', 'support'], ['lantern', 'support']], '');
eq([st(T).state, st(L).state], ['supports', 'checked'], 'όμοια επιλογή «στήριξης»: συγκλίνον τεκμήριο στηρίζει, εξαρτώμενο όχι');
check(st(L).mismatch === true, 'το «στήριξη» για εξαρτώμενο τεκμήριο σημειώνεται ως ασυμφωνία');
scenario({ lens: true }); J('O1', [['terrestrial', 'limit']], '');
eq(st(T).state, 'checked', 'συγκλίνον τεκμήριο δηλωμένο ως όριο: δεν γίνεται «Στηρίζει»'); eq(st(T).role, 'limit', 'ρόλος όριο');
scenario({ lens: true }); P.available('O1'); check(st(T).state === 'checked', 'επιλογή που δεν υποβλήθηκε δεν μετρά');
// όλα τα τεκμήρια δηλωμένα ως στήριξη: στηρίζουν μόνο όσα έχουν rel converge
scenario({ lens: true, observer: true }); J('O2', [['rotation', 'support'], ['jupiter_roll', 'support'], ['lens', 'support']], '');
// (ο γύρος Ο1 δεν έχει γίνει, άρα ο Ο2 δεν υποβάλλεται: πρώτα Ο1)
check(K.peek().rounds.O2.step === 'choose', 'η Ο2 δεν ανοίγει πριν την Ο1');
J('O1', [['terrestrial', 'support']], ''); P.keep('O1');
check(J('O2', [['concord', 'support'], ['rotation', 'support'], ['jupiter_roll', 'support']], ''), 'Ο2 υποβλήθηκε');
eq(['concord', 'rotation', 'roll'].map(s => K.slotState(K.SLOT[s]).state), ['checked', 'checked', 'supports'], 'Ο2: μόνο το συγκλίνον (σταθερές θέσεις) στηρίζει');
check(Object.values(K.CARDS).filter(c => c.rel === 'converge').length === 4, 'συγκλίνουσες κάρτες: ημέρα, σταθερές θέσεις, πλαίσιο, πρόβλεψη');
// η κατάσταση προκύπτει από το ΤΕΛΙΚΟ αποτέλεσμα του γύρου
scenario(); J('O1', [['terrestrial', 'support']], ''); eq(st(T).state, 'supports', 'πριν την αναθεώρηση');
P.beginRevision('O1'); eq(st(T).state, 'supports', 'κατά την αναθεώρηση μένει το αρχικό'); P.revise('O1', [{ id: T, role: 'limit' }], '');
eq(st(T).state, 'checked', 'μετά την αναθεώρηση ισχύει το τελικό');
results.push('M5 στήριξη ≠ επιλογή');

/* ───── M6 · Χάρτης ───── */
scenario({ rotation: true, lens: false });
const states = Object.fromEntries(K.SLOTS.map(s => [s.id, K.slotState(s).state]));
eq([states.lens, states.observer], ['open', 'open'], 'ανεξέταστα: φακός, δεύτερος παρατηρητής');
eq([states.unclear, states.model], ['hidden', 'hidden'], 'προαιρετικά κρυφά αν δεν υπάρχουν');
for (const g of ['g_sky', 'g_other', 'g_alt', 'g_exp', 'g_expect']) eq(states[g], 'unsim', g + ' δεν προσομοιώθηκε');
check(K.SLOTS.filter(s => states[s.id] !== 'hidden').length >= 14, 'τουλάχιστον 14 ορατές θέσεις');
{
  const map = K.mapPanel({ open: true }); const txt = fullText(map);
  for (const s of K.STATE_LABEL ? Object.values(K.STATE_LABEL) : []) check(txt.includes(s), 'υπόμνημα: ' + s);
  check(txt.includes('Δεν προσομοιώθηκε εδώ') && txt.includes('Παράγοντες του παρατηρητή') && txt.includes('Εμπειρία του παρατηρητή') && txt.includes('Κοινές προσδοκίες των παρατηρητών'), 'μη προσομοιωμένοι παράγοντες ξεχωριστά');
  const slotBtn = text => findAll(map, e => e.tagName === 'BUTTON' && fullText(e).includes(text))[0];
  slotBtn('Επίγειος στόχος').click();
  const t1 = fullText(map); check(t1.includes('Γιατί χρειαζόταν') && t1.includes('Ποια αρχή') && t1.includes('Βαθμονόμηση') && t1.includes('Τι δεν δείχνει'), 'tap-card: γιατί χρειαζόταν + αρχή + όριο');
  slotBtn('Έλεγχος πάνω στον ίδιο τον ουρανό').click();
  const t2 = fullText(map); check(t2.includes('Δεν ελέγχθηκε και δεν αποκλείστηκε') && t2.includes('Γιατί θα χρειαζόταν'), 'tap-card μη προσομοιωμένου');
  slotBtn('Μεταβολή ορατότητας με αλλαγή φακού').click();
  const t3 = fullText(map); check(t3.includes('Δεν το εξέτασες') && t3.includes('δεν ακυρώνεται') && t3.includes('Εναλλαγή μέσου'), 'tap-card ανεξέταστου: δεν ακυρώνει τη διαδρομή');
  const btns = findAll(map, e => e.tagName === 'BUTTON'); check(btns.every(b => b.attrs['aria-expanded'] !== undefined), 'aria-expanded σε κάθε θέση');
}
// ο Χάρτης ενημερώνεται μετά από κάθε υποβολή
{
  scenario(); const map = K.mapPanel({ open: true }); const before = fullText(map);
  J('O1', [['terrestrial', 'support']], ''); const after = fullText(map);
  check(before !== after && after.includes('Στηρίζει τη θέση μου'), 'ο Χάρτης ανανεώνεται (K.refresh)');
}
// παλιό save χωρίς mind: ποτέ «Στηρίζει»
scenario(); check(Object.values(K.SLOTS).every(s => K.slotState(s).state !== 'supports'), 'save χωρίς mind: καμία κατάσταση «Στηρίζει»');
// πριν την πύλη ο Χάρτης δεν υπάρχει (κανόνας πληροφόρησης)
reset(); check(K.mapAvailable() === false, 'Χάρτης κρυφός πριν την πύλη'); { const out = h('div'); macros.c1mindmap.handler.call({ args: [], output: out }); check(out.children.length === 0, 'το macro δεν εμφανίζει τίποτα πριν την πύλη'); }
scenario(); { const out = h('div'); macros.c1mindmap.handler.call({ args: ['open'], output: out }); check(out.children.length === 1 && out.children[0].open === true, 'το macro εμφανίζει τον Χάρτη μετά την πύλη'); }
// Νοητικός Codex (dialog): ο Χάρτης μπαίνει μόνο μετά την πύλη
reset(); C.openPanel('mind'); check(!fullText(dialogBody).includes('Χάρτης αβεβαιότητας'), 'panel Νοητικού Codex χωρίς Χάρτη πριν την πύλη');
scenario(); C.openPanel('mind'); check(fullText(dialogBody).includes('Χάρτης αβεβαιότητας'), 'panel Νοητικού Codex με Χάρτη μετά την πύλη');
results.push('M6 Χάρτης');

/* ───── M7 · Λόγος του Cremonini: περιεχόμενο, όχι βαθμολογία ───── */
scenario({ lens: true });
J('O1', [['terrestrial', 'support'], ['lantern', 'support']], 'Το όργανο συμφωνεί στο φως της ημέρας.');
let reply = fullText(P.firstReply('O1'));
for (const t of [K.cardTitle(T), K.saysOf(T), K.limitOf(T), K.cardTitle(L), K.saysOf(L), K.limitOf(L), K.CARDS[L].gap, K.ROUNDS.O1.ask, 'Διατύπωσες', 'Σημειώνω μια απόκλιση']) check(reply.includes(t), 'λόγος περιέχει: ' + t.slice(0, 50));
check(reply.includes('το δέχομαι ως τέτοιο') && reply.includes('Εγώ το διαβάζω διαφορετικά'), 'διαφορετική ανάγνωση για συγκλίνον και για εξαρτώμενο τεκμήριο');
P.keep('O1');
J('O2', [['jupiter_roll', 'support']], ''); const one = fullText(P.firstReply('O2')); check(!one.includes('Σημειώνω μια'), 'ένα τεκμήριο: καμία σύγκλιση/απόκλιση');
P.keep('O2');
J('O3', [['frame', 'support'], ['predict', 'support']], ''); const two = fullText(P.firstReply('O3')); check(two.includes('Σημειώνω μια σύγκλιση') && two.includes(K.PAIRS.find(p => p.a === 'frame' && p.b === 'predict').text), 'δύο τεκμήρια: σύγκλιση με το κοινό όριο');
// ο λόγος δεν εξαρτάται από τον αριθμό ή τα «είδη» των τεκμηρίων: ίδιο τεκμήριο → ίδιο μπλοκ, όσα κι αν είναι τα άλλα
{
  scenario({ lens: true, observer: true }); J('O1', [['terrestrial', 'support']], ''); const a = fullText(P.cardBlock({ id: T, role: 'support' }));
  scenario({ lens: true, observer: true }); J('O1', [['terrestrial', 'support'], ['lantern', 'limit'], ['inconclusive', 'limit']].slice(0, 2), ''); const b = fullText(P.cardBlock({ id: T, role: 'support' }));
  check(a === b, 'το σχόλιο για ένα τεκμήριο δεν αλλάζει με το πόσα άλλα επιλέχθηκαν');
  for (const r of K.ROUND_IDS) check(!/επίπεδο|βαθμ|ευρύτ|U\b/.test(K.ROUNDS[r].ask), 'η κλειστή ερώτηση δεν είναι βαθμός');
}
// η πρόταση του παίκτη εμφανίζεται μόνο ως κείμενο (textContent)
scenario(); J('O1', [['terrestrial', 'support']], '<img src=x onerror=alert(1)> «απειλή»');
{ const r = P.firstReply('O1'); const nodes = findAll(r, e => String(e.textContent).includes('<img src=x onerror=alert(1)>')); check(nodes.length === 1 && nodes[0].tagName === 'SPAN' && nodes[0].children.length === 0, 'πρόταση ως textContent σε span, όχι ως HTML'); check(findAll(r, e => e.tagName === 'IMG').length === 0, 'δεν δημιουργείται εικόνα'); }
// η πρόταση είναι προαιρετική
scenario(); check(J('O1', [['terrestrial', 'support']], ''), 'χωρίς πρόταση'); check(!fullText(P.firstReply('O1')).includes('Διατύπωσες'), 'χωρίς πρόταση δεν εμφανίζεται γραμμή «Διατύπωσες»');
// πρόβλεψη: ο λόγος αναφέρει τη δική του σύγκριση όταν υπάρχει σημείωση
scenario(); c1().notes = { ev_c1_predict: 'Η πλάκα σου έκλεινε δύο από τα τέσσερα σημεία.' }; check(K.saysOf('ev_c1_predict').includes('δύο από τα τέσσερα σημεία') && K.saysOf('ev_c1_predict').includes('γύρω από τον Δία'), 'κάρτα πρόβλεψης: δική σου σύγκριση + γενικό εύρημα');
// Δελτίο
scenario(); J('O1', [['terrestrial', 'support'], ['lantern', 'limit']], 'η πρόταση μου'); P.beginRevision('O1'); P.revise('O1', [{ id: T, role: 'support' }], 'η πρόταση μου');
{ const b = fullText(K.bulletin()); check(b.includes(K.ROUNDS.O1.thesis) && b.includes('Πρόσθεσες') === false && b.includes('Αφαίρεσες') && b.includes('η πρόταση μου'), 'Δελτίο: θέση, πρόταση, αλλαγές αναθεώρησης'); }
results.push('M7 λόγος Cremonini');

/* ───── M8 · UI φόρμας (όρια 1–3, ρόλοι, προαιρετική πρόταση) ───── */
scenario({ lens: true, observer: true });
{
  let sent = null; const form = P.makeForm('O2', null, 'Υποβολή', (cards, sentence) => { sent = { cards, sentence }; });
  const cbs = findAll(form, e => e.tagName === 'INPUT' && e.type === 'checkbox'), submit = findAll(form, e => e.tagName === 'BUTTON')[0];
  check(cbs.length === 5, 'Ο2: πέντε διαθέσιμες κάρτες'); check(submit.disabled === true, 'υποβολή απενεργοποιημένη χωρίς επιλογή');
  const counter = findAll(form, e => e.classList.contains('mk-selection-count'))[0];
  check(counter.textContent === 'Επιλεγμένα τεκμήρια: 0/3', 'DEV-11.4 μετρητής αρχικά');
  const rolesOf = cb => findAll(cb.parentElement.parentElement, e => e.tagName === 'FIELDSET')[0];
  check(cbs.every(cb => rolesOf(cb).hidden === true), 'οι ρόλοι κρυφοί μέχρι την επιλογή');
  const pick = (i, role) => { cbs[i].checked = true; cbs[i].onchange(); if (role) { const rb = findAll(rolesOf(cbs[i]), e => e.tagName === 'INPUT' && e.value === role)[0]; rb.checked = true; rb.onchange(); } };
  pick(0); check(submit.disabled === true, 'χωρίς ρόλο δεν υποβάλλεται'); check(rolesOf(cbs[0]).hidden === false, 'οι ρόλοι εμφανίζονται μετά την επιλογή');
  pick(1, 'limit'); pick(2, 'support'); check(submit.disabled === true, 'ο ρόλος του πρώτου λείπει ακόμη');
  const r0 = findAll(rolesOf(cbs[0]), e => e.tagName === 'INPUT' && e.value === 'support')[0]; r0.checked = true; r0.onchange(); check(submit.disabled === false, 'τρία τεκμήρια με ρόλους: επιτρέπεται');
  check(cbs[3].disabled === true && cbs[4].disabled === true, 'τέταρτο τεκμήριο αποκλείεται (μέγιστο 3)');
  check(counter.textContent.includes('3/3') && counter.textContent.includes('Αφαίρεσε ένα τεκμήριο'), 'DEV-11.4 όριο και οδηγία');
  cbs[2].checked = false; cbs[2].onchange(); check(cbs[3].disabled === false, 'αποεπιλογή ξεκλειδώνει τα υπόλοιπα');
  check(counter.textContent === 'Επιλεγμένα τεκμήρια: 2/3', 'DEV-11.4 μετρητής μετά την αποεπιλογή');
  submit.click(); check(sent && sent.cards.length === 2 && sent.sentence === '', 'υποβολή με προαιρετική κενή πρόταση');
  eq(sent.cards.map(x => x.role), ['support', 'limit'], 'ρόλοι όπως δηλώθηκαν');
  const ta = findAll(form, e => e.tagName === 'TEXTAREA')[0]; check(ta.maxLength === 200, 'όριο 200 χαρακτήρων στο πεδίο');
}
// ολόκληρο το UI του macro: ροή μέσα από τα κουμπιά
scenario();
{
  const out = h('div'); macros.c1disputatio.handler.call({ args: [], output: out }); const root = out.children[0];
  check(fullText(root).includes('Ένσταση 1') && fullText(root).includes(K.ROUNDS.O1.quote) && fullText(root).includes(K.ROUNDS.O1.thesis), 'εμφανίζεται η Ο1 με θέση');
  check(!fullText(root).includes('Ένσταση 2 ·'), 'η Ο2 δεν φαίνεται πριν την Ο1');
  const cb = findAll(root, e => e.tagName === 'INPUT' && e.type === 'checkbox')[0]; cb.checked = true; cb.onchange();
  const rb = findAll(root, e => e.tagName === 'INPUT' && e.type === 'radio' && e.value === 'support')[0]; rb.checked = true; rb.onchange();
  findAll(root, e => e.tagName === 'BUTTON' && fullText(e).includes('Παρουσίασε στον Cremonini'))[0].click();
  check(fullText(root).includes('CESARE CREMONINI') && fullText(root).includes(K.ROUNDS.O1.ask), 'εμφανίζεται η απάντηση');
  findAll(root, e => e.tagName === 'BUTTON' && fullText(e).includes('Αναθεωρώ'))[0].click();
  check(fullText(root).includes('Αναθεώρηση (μία φορά)'), 'ανοίγει η αναθεώρηση');
  findAll(root, e => e.tagName === 'BUTTON' && fullText(e).includes('Παρουσίασε την αναθεωρημένη θέση'))[0].click();
  check(fullText(root).includes('Ένσταση 2') && P.currentRound() === 'O2', 'μετά την αναθεώρηση ανοίγει η Ο2');
  check(!findAll(root, e => e.tagName === 'BUTTON' && fullText(e).includes('Αναθεωρώ')).length, 'δεν υπάρχει δεύτερη αναθεώρηση για την Ο1');
}
results.push('M8 φόρμα και UI');

/* ───── M9 · Παλιά saves ───── */
scenario(); C.logActivity('case1', 'a_c1_debate_calibrate', 'Αντιπαράθεση', 'παλιά μορφή');
check(K.legacy() && !K.done(), 'παλιό save με ολοκληρωμένη αντιπαράθεση: legacy');
{ const out = h('div'); macros.c1disputatio.handler.call({ args: [], output: out }); const t = fullText(out); check(t.includes('προηγούμενη μορφή') && t.includes('Συνέχεια στη Σύγχρονη Υπόθεση'), 'legacy: ειδοποίηση και συνέχεια προς το Case1_Modern'); check(findAll(out, e => e.tagName === 'INPUT').length > 0, 'legacy: μπορεί και να τη διεξαγάγει'); findAll(out, e => e.tagName === 'BUTTON' && fullText(e).includes('Συνέχεια στη Σύγχρονη'))[0].click(); check(played.at(-1) === 'Case1_Modern', 'Συνέχεια → Case1_Modern'); }
check(Object.values(K.SLOTS).every(s => K.slotState(s).state !== 'supports'), 'legacy: καμία ψευδής «στήριξη»');
scenario(); C.logActivity('case1', 'a_c1_completed', 'Υπόθεση', 'ολοκληρώθηκε');
check(P.readOnly() && J('O1', [['terrestrial', 'support']]) === false, 'ολοκληρωμένο save χωρίς mind: μόνο ανάγνωση');
{ const out = h('div'); macros.c1disputatio.handler.call({ args: [], output: out }); check(fullText(out).includes('έχει ολοκληρωθεί') && findAll(out, e => e.tagName === 'INPUT').length === 0, 'ολοκληρωμένο: χωρίς φόρμα'); }
check(K.mapAvailable(), 'ολοκληρωμένο: ο Χάρτης διαθέσιμος');
// save με mind στη μέση μιας ένστασης: επαναφορά από τον JSON της κατάστασης
scenario(); J('O1', [['terrestrial', 'support']], 'α'); const dump = JSON.stringify(c1().mind); c1().mind = JSON.parse(dump);
check(P.currentRound() === 'O1' && K.peek().rounds.O1.step === 'replied', 'φόρτωση save μέσα σε ένσταση: συνεχίζει από την απάντηση');
// κατεστραμμένη κατάσταση δεν σπάει
scenario(); c1().mind = { v: 99, junk: true }; check(K.peek().rounds.O1.step === 'choose' && P.currentRound() === 'O1', 'άγνωστη έκδοση mind: αγνοείται με ασφάλεια');
results.push('M9 παλιά saves');

/* ───── M10 · Πύλες και σταθμοί: αμετάβλητα σε σχέση με το 8f ───── */
const f8 = path.join(ROOT, '..', 'codex8f');
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
if (fs.existsSync(f8)) {
  const same = ['src/js/55_discovery.js', 'src/js/56_eight_e.js', 'src/js/57_eight_f.js', 'src/js/60_prism.js', 'src/js/72_motion.js', 'src/js/51_instruments.js', 'src/js/20_case1.js', 'src/passages/Case1_Naive.tw', 'src/passages/Case1_Authority.tw', 'src/passages/Case1_Modern.tw', 'src/passages/Case1_End.tw'];
  const listAll = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? listAll(path.join(d, e.name)).map(x => path.join(e.name, x)) : [e.name]);
  for (const f of listAll(path.join(ROOT, 'experiments')).map(x => 'experiments/' + x).concat(same)) check(sha(path.join(ROOT, f)) === sha(path.join(f8, f)), f + ' αμετάβλητο ως προς το 8f');
  results.push('M10 αμετάβλητα αρχεία (' + same.length + ' + experiments/*)');
} else { results.push('M10 παραλείφθηκε (δεν υπάρχει ../codex8f)'); }
// το 00_core.js άλλαξε ΜΟΝΟ στη γραμμή panelMind
if (fs.existsSync(f8)) {
  const a = fs.readFileSync(path.join(ROOT, 'src/js/00_core.js'), 'utf8').split('\n'), b = fs.readFileSync(path.join(f8, 'src/js/00_core.js'), 'utf8').split('\n');
  check(a.length === b.length && a.filter((l, i) => l !== b[i]).length === 1 && a.find((l, i) => l !== b[i]).includes('function panelMind'), '00_core.js: μία μόνο γραμμή αλλάζει (panelMind)');
}

console.log('PASS:', n, 'έλεγχοι ·', results.join(' · '));
