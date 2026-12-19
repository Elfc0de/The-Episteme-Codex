/* === Πολιτική ιστορικού ===
   Ο παίκτης δεν μπορεί να γυρίσει πίσω (Back/Forward/Undo): μετά τη δήλωση πρόβλεψης και την
   παρατήρηση δεν αλλάζει η αρχική δέσμευση. Το ιστορικό κρατά μόνο την τρέχουσα στιγμή.
   Τα Saves και το Restart μένουν διαθέσιμα. */
Config.history.maxStates = 1;
Config.history.controls = false;

/* === The Episteme Codex: πυρήνας ===
   setup.Codex.catalog  : αμετάβλητος κατάλογος (τεκμήρια, εργαλεία) — δεν αποθηκεύεται στα Saves.
   State.variables.codex: μεταβλητό state του παίκτη ($codex) — αποθηκεύεται με Save/Load.
   Κανόνες:
   - Κάθε τεκμήριο, εργαλείο και ορόσημο έχει σταθερό id και καταγράφεται μία φορά (ασφαλές σε επανεμφάνιση passage).
   - Δεν υπάρχει βαθμός ή κρυφό προφίλ: το Activity Log δείχνει μόνο πραγματικές ενέργειες.
   - Τα ορόσημα της έρευνας ΕΙΝΑΙ οι εγγραφές του Activity Log (did(id)), όχι ξεχωριστά flags. */
setup.Codex = (function () {
  'use strict';

  function deepFreeze(o) {
    Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === 'object') { deepFreeze(o[k]); } });
    return Object.freeze(o);
  }

  var JOURNAL_SECTIONS = [
    ['notes', 'Σημεία σύγκρουσης & σημειώσεις', 'Δεν έχεις καρφιτσώσει ακόμη φράσεις από τα έγγραφα του Γραφείου.'],
    ['hypotheses', 'Προσωπικές εκτιμήσεις'],
    ['predictions', 'Προβλέψεις'],
    ['observations', 'Παρατηρήσεις'],
    ['conclusions', 'Συμπεράσματα']
  ];

  var catalog = deepFreeze({
    cases: {
      case1: {
        id: 'case1', title: 'Φάκελος I: Γαλιλαίος (Πάδοβα, 1610)',
        mystery: 'Γιατί διαφέρουν οι καταγραφές κοντά στον Δία; Τι μπορείς να ελέγξεις;',
        hypotheses: [
          { id: 'open', text: 'Δική μου υπόθεση' },
          { id: 'celestial', text: 'Τα φωτεινά σημεία είναι πραγματικά σώματα κοντά στον Δία.' },
          { id: 'artifact', text: 'Τα φωτεινά σημεία είναι τεχνουργήματα του οργάνου (φακός, ανακλάσεις).' },
          { id: 'mixed', text: 'Μερικά σημεία είναι πραγματικά και μερικά είναι τεχνουργήματα του οργάνου.' }
        ],
        predictions: [
          { id: 'match', text: 'Ο βοηθός θα βρει από κοντά την ίδια λεπτομέρεια που θα δω στο τηλεσκόπιο.' },
          { id: 'differ', text: 'Το τηλεσκόπιο θα δείξει λεπτομέρειες που ο βοηθός δεν θα βρει από κοντά.' },
          { id: 'unsure', text: 'Δεν έχω βάση για πρόβλεψη· θα δω τι θα συμβεί.' }
        ],
        observation: { id: 'o1' },
        /* Τα έγγραφα του Γραφείου (μυθοπλαστική προσομοίωση). Κάθε segment με pin μπορεί να καρφιτσωθεί στο Ημερολόγιο.
           Το κείμενο δεν λέει ποια σημεία είναι «πραγματικά» και ποια όχι. */
        pinLimit: 5,
        documents: {
          letter: {
            title: 'Επιστολή του Cesare Cremonini (Πάδοβα, 1610)',
            source: 'Επιστολή Cremonini',
            blocks: [
              { kind: 'p', segs: [
                { text: 'Προς τον Παρατηρητή της Πάδοβας: δεν αμφισβητώ ότι οι παρατηρητές είδαν κάτι. Αμφισβητώ ότι γνωρίζουμε ακόμη τι είδαν. ' },
                { pin: 'l_stick', text: 'Ξέρεις καλά ότι ένα ίσιο ραβδί φαίνεται σπασμένο στο νερό και οι γυάλινοι φακοί παραμορφώνουν το φως.' }
              ] },
              { kind: 'p', segs: [
                { pin: 'l_illusion', text: 'Πώς μπορείς να μου εγγυηθείς ότι αυτά τα έξι «φωτάκια» γύρω από τον Δία δεν είναι οφθαλμαπάτες του γυαλιού, αφού κανείς δεν μπορεί να ανέβει στον ουρανό να τα αγγίξει;' },
                { text: ' ' },
                { pin: 'l_stay', text: 'Μέχρι να μου αποδείξεις ότι το ίδιο το όργανο είναι αξιόπιστο, μένω στο αριστοτελικό σύστημα.' }
              ] },
              { kind: 'sign', text: 'Cesare Cremonini, Καθηγητής Φυσικής Φιλοσοφίας' }
            ]
          },
          notebook: {
            title: 'Σημειωματάριο παρατηρήσεων (Ιανουάριος 1610)',
            source: 'Σημειωματάριο',
            blocks: [
              { kind: 'p', segs: [
                { pin: 'n_six', text: 'Στην πρώτη καταγραφή σημειώνονται μικρά φωτεινά σημεία κοντά στον Δία, σχεδιασμένα όπως εμφανίζονται μέσα από το τηλεσκόπιο.' },
                { text: ' ' },
                { pin: 'n_move', text: 'Η καταγραφή δίνει τη θέση κάθε σημείου σε σχέση με τον δίσκο του Δία.' },
                { text: ' ' },
                { pin: 'n_unknown', text: 'Η φύση των σημείων παραμένει άγνωστη.' }
              ] },
              { kind: 'aside', label: 'Σημείωση αρχείου', text: 'Τα σχέδια αποτυπώνουν όσα καταγράφηκαν· δεν προσδιορίζουν τη φύση των σημείων.' }
            ]
          }
        },
        /* Δοκιμή στο καμπαναριό (Increment 3a): η ευκρίνεια είναι μέγιστη στο sweetSpot του ρυθμιστικού (0–100). */
        tower: {
          sweetSpot: 62, sharpTolerance: 5,
          sealed: { reading: 'mdcx', crack: 'arch3' },
          readings: [
            { id: 'mdcx', text: '«M·D·C·X»', phrase: 'επιγραφή «M·D·C·X»' },
            { id: 'mdcix', text: '«M·D·C·IX»', phrase: 'επιγραφή «M·D·C·IX»' },
            { id: 'mdlx', text: '«M·D·L·X»', phrase: 'επιγραφή «M·D·L·X»' },
            { id: 'none', text: 'Δεν διακρίνω την επιγραφή', phrase: 'ότι δεν διακρίνεις επιγραφή' }
          ],
          cracks: [
            { id: 'arch2', text: 'Στο δεύτερο τόξο', phrase: 'ρωγμή στο δεύτερο τόξο' },
            { id: 'arch3', text: 'Στο τρίτο τόξο', phrase: 'ρωγμή στο τρίτο τόξο' },
            { id: 'arch4', text: 'Στο τέταρτο τόξο', phrase: 'ρωγμή στο τέταρτο τόξο' },
            { id: 'none', text: 'Δεν διακρίνω ρωγμή', phrase: 'ότι δεν διακρίνεις ρωγμή' }
          ]
        },
        /* Νυχτερινό εργαστήριο (Increment 3b). Επινοημένο μοντέλο (μυθοπλαστική προσομοίωση), όχι ιστορικά δεδομένα:
           6 σημεία γύρω από τον Δία· 4 είναι «δορυφόροι» (κινούνται με απλή τροχιά) και 2 «φαντάσματα» που ακολουθούν τον σωλήνα
           (θέση σταθερή στο πλαίσιο του οργάνου: ακτίνα r, γωνία phi δεξιόστροφα από την κορυφή). Μονάδες: ~ακτίνες του Δία × 3,6. */
        night: {
          limit: 3, tilt: 8,
          moons: {
            cal: { a: 95, x0: -62, period: 16.69 },
            gan: { a: 54, x0: -28, period: 7.15 },
            io: { a: 21, x0: 12, period: 1.77 },
            eur: { a: 34, x0: 30, period: 3.55 }
          },
          points: [
            { id: '1', kind: 'moon', body: 'cal' },
            { id: '2', kind: 'moon', body: 'gan' },
            { id: '3', kind: 'ghost', r: 50, phi: -35 },
            { id: '4', kind: 'moon', body: 'io' },
            { id: '5', kind: 'moon', body: 'eur' },
            { id: '6', kind: 'ghost', r: 82, phi: 45 }
          ],
          activities: [
            { id: 'rotation', icon: '🧭', title: 'Περιστροφή του σωλήνα', evidence: 'ev_c1_rotation',
              blurb: 'Κοίτα το ίδιο πεδίο με τον σωλήνα στις 0°, 90° και 180° και σύγκρινε τις καταγραφές στο ίδιο πλαίσιο αναφοράς.' },
            { id: 'nights', icon: '🌙', title: 'Δεύτερη νύχτα, ίδιος προσανατολισμός', evidence: 'ev_c1_nights',
              blurb: 'Κατάγραψε το πεδίο την επόμενη νύχτα, με τον σωλήνα όπως πριν, και δες τι άλλαξε σε σχέση με τον Δία.' },
            { id: 'lens', icon: '🔍', title: 'Ισχυρότερος φακός ματιού', evidence: 'ev_c1_lens',
              blurb: 'Τοποθέτησε στον σωλήνα φακό μεγαλύτερης μεγέθυνσης και κοίτα πώς εμφανίζεται κάθε σημείο.' },
            { id: 'observer', icon: '👥', title: 'Δεύτερος παρατηρητής', evidence: 'ev_c1_observer',
              blurb: 'Ένας ανεξάρτητος παρατηρητής κοιτά το ίδιο πεδίο με άλλο τηλεσκόπιο. Η καταγραφή του μένει σφραγισμένη μέχρι να δηλώσεις τι περιμένεις.' }
          ],
          lenses: [
            { id: 'x8', mag: 8, text: '×8' },
            { id: 'x20', mag: 20, text: '×20' },
            { id: 'x30', mag: 30, text: '×30' }
          ],
          observerPredictions: [
            { id: 'six', text: 'Και τα έξι σημεία.' },
            { id: 'four', text: 'Τέσσερα σημεία.' },
            { id: 'fewer', text: 'Λιγότερα από τέσσερα σημεία.' },
            { id: 'unsure', text: 'Δεν έχω βάση για πρόβλεψη.' }
          ]
        }
      }
    },
    evidence: {
      ev_c1_concord: {id:'ev_c1_concord',caseId:'case1',type:'Σύγκριση',title:'Οι δύο καταγραφές του Δία',origin:'Επινοημένες καταγραφές του φυσικού φιλοσόφου (Α) και του Γαλιλαίου (Β).',conditions:'Ίδιο πλαίσιο αναφοράς. Τέσσερα σημεία συμπίπτουν· δύο όχι.',limits:'Η ασυμφωνία δεν εξηγεί την αιτία της ούτε αποδεικνύει ποια καταγραφή είναι πληρέστερη.',logCategory:'Έρευνα',logText:'Ευθυγράμμισες τις δύο καταγραφές και εντόπισες την ασυμφωνία.'},
      ev_c1_letter: {
        id: 'ev_c1_letter', caseId: 'case1', type: 'Έγγραφο',
        title: 'Επιστολή του Cesare Cremonini',
        origin: 'Επινοημένη επιστολή που αποδίδει την ένσταση των φυσικών φιλοσόφων της εποχής.',
        conditions: 'Γράφεται πριν από οποιαδήποτε κοινή δοκιμή του οργάνου.',
        limits: 'Θέτει δύο ζητήματα: την αξιοπιστία του οργάνου και τη δυνατότητα ελέγχου μιας παρατήρησης χωρίς άμεση πρόσβαση στο αντικείμενο. Δεν αποτελεί καταγραφή του ουρανού.',
        logCategory: 'Έρευνα', logText: 'Διάβασες την επιστολή του Cremonini.'
      },
      ev_c1_notes: {
        id: 'ev_c1_notes', caseId: 'case1', type: 'Καταγραφή',
        title: 'Σημειωματάριο παρατηρήσεων του Γαλιλαίου',
        origin: 'Ανασύνθεση σημειώσεων με βάση τις παρατηρήσεις του Ιανουαρίου 1610.',
        conditions: 'Αρχική καταγραφή του πεδίου του Δία με ένα τηλεσκόπιο.',
        limits: 'Μία μόνο πηγή παρατήρησης, χωρίς ανεξάρτητο έλεγχο· δεν καθορίζει τη φύση των σημείων.',
        logCategory: 'Έρευνα', logText: 'Διάβασες το σημειωματάριο παρατηρήσεων του Γαλιλαίου.'
      },
      ev_c1_terrestrial: {
        id:'ev_c1_terrestrial', caseId:'case1', type:'Δοκιμή',
        title:'Επίγειος στόχος: καταγραφή και μαρτυρία',
        origin:'Η επίγεια δοκιμή σου στην Πάδοβα.',
        conditions:'Φως ημέρας. Η καταγραφή του Παρατηρητή προηγήθηκε της αποκάλυψης της ανεξάρτητης μαρτυρίας.',
        limits:'', logCategory:'Εργαστήριο', logText:'Αποθήκευσες καταγραφή και μαρτυρία για επίγειο στόχο.'
      },
      ev_c1_inconclusive: {
        id:'ev_c1_inconclusive', caseId:'case1', type:'Δοκιμή',
        title:'Καταγραφές με τη μαρτυρία του βοηθού',
        origin:'Παρατηρητής και βοηθός.',
        conditions:'Η καταγραφή προηγήθηκε της αποκάλυψης της μαρτυρίας.',
        limits:'', logCategory:'Εργαστήριο', logText:'Αποθήκευσες δύο καταγραφές.'
      },
      ev_c1_lantern: {
        id:'ev_c1_lantern', caseId:'case1', type:'Δοκιμή',
        title:'Νυχτερινός φανός: καταγραφή και μαρτυρία',
        origin:'Η νυχτερινή δοκιμή σου στην Πάδοβα.',
        conditions:'Νύχτα. Η καταγραφή προηγήθηκε της αποκάλυψης της μαρτυρίας.',
        limits:'', logCategory:'Εργαστήριο', logText:'Αποθήκευσες τη νυχτερινή καταγραφή και τη μαρτυρία του βοηθού.'
      },
      ev_c1_rotation: {
        id:'ev_c1_rotation',caseId:'case1',type:'Συσχέτιση',title:'Μετατόπιση σημείων με περιστροφή του σωλήνα',
        origin:'Οι συγκρίσεις σου στο εργαστήριο.',conditions:'Ίδιο πεδίο, φακός και παρατηρητής· επαρκής ευκρίνεια και διαφορετικός προσανατολισμός.',
        limits:'Η συσχέτιση αφορά τα επιλεγμένα σημεία, όχι όλα τα ουράνια σώματα.',logCategory:'Εργαστήριο',logText:'Τεκμηρίωσες μετατόπιση σημείων με περιστροφή του σωλήνα.'
      },
      ev_c1_jupiter_roll: {
        id:'ev_c1_jupiter_roll',caseId:'case1',type:'Συσχέτιση',title:'Σταθερές θέσεις στο πεδίο του Δία',
        origin:'Οι συγκρίσεις σου στο εργαστήριο.',conditions:'Ίδιο πεδίο του Δία, φακός και παρατηρητής· δύο επαρκώς ευκρινείς καταγραφές με διαφορετική περιστροφή.',
        limits:'Η ανεξαρτησία από αυτή τη μεταβολή δεν αποδεικνύει από μόνη της τη φύση ή την τροχιά των σημείων.',logCategory:'Εργαστήριο',logText:'Τεκμηρίωσες ότι τέσσερα σημεία διατηρούν τη θέση τους με την περιστροφή.'
      },
      ev_c1_nights: {
        id: 'ev_c1_nights', caseId: 'case1', type: 'Δοκιμή',
        title: 'Σύγκριση δύο διαδοχικών νυχτών',
        origin: 'Επινοημένες καταγραφές δύο νυχτών.',
        conditions: 'Δύο νύχτες, ίδιο όργανο και ίδιος προσανατολισμός του σωλήνα (0°).',
        limits: 'Δύο καταγραφές δείχνουν τι άλλαξε και τι παρέμεινε σταθερό στο ίδιο πλαίσιο αναφοράς. Δεν αρκούν για να καθορίσουμε την προέλευση των σημείων ή μια γενική εξήγηση της μεταβολής.',
        logCategory: 'Εργαστήριο', logText: 'Σύγκρινες τις καταγραφές δύο διαδοχικών νυχτών με τον ίδιο προσανατολισμό.'
      },
      ev_c1_lens: {
        id:'ev_c1_lens',caseId:'case1',type:'Συσχέτιση',title:'Μεταβολή ορατότητας με αλλαγή φακού',
        origin:'Οι συγκρίσεις σου στο εργαστήριο.',conditions:'Ίδιο πεδίο, παρατηρητής και προσανατολισμός· διαφορετικός φακός.',
        limits:'Η μεταβολή ορατότητας δεν αποδεικνύει από μόνη της την προέλευση. Ένα αμυδρό αντικείμενο μπορεί επίσης να μη διακρίνεται.',logCategory:'Εργαστήριο',logText:'Τεκμηρίωσες τη σχέση ορατότητας σημείων με αλλαγή φακού.'
      },
      ev_c1_observer: {
        id:'ev_c1_observer',caseId:'case1',type:'Συσχέτιση',title:'Σύγκριση δύο παρατηρητών',
        origin:'Οι συγκρίσεις σου στο εργαστήριο.',conditions:'Το ίδιο όργανο και οι ίδιες συνθήκες· διαφορετικός παρατηρητής.',
        limits:'Η συμφωνία δύο παρατηρητών που χρησιμοποιούν το ίδιο μέσο δεν αποκλείει κοινό σφάλμα του μέσου.',logCategory:'Εργαστήριο',logText:'Τεκμηρίωσες σύγκριση με δεύτερο παρατηρητή.'
      },
      ev_c1_medici: {
        id: 'ev_c1_medici', caseId: 'case1', type: 'Μοντέλο',
        title: 'Πίνακας Μεδίκειων άστρων: δύο μηχανισμοί απέναντι στο σημειωματάριο',
        origin: 'Επινοημένο όργανο και καταγραφές της έρευνας.',
        conditions: 'Ρύθμιση των τεσσάρων δεικτών από την καταγραφή της νύχτας 1· πρόβλεψη δύο μηχανισμών για άλλες νύχτες και σύγκριση με το σημειωματάριο, με ανοχή ±5 μονάδων. Η μηχανική κίνηση του οργάνου δεν είναι τεκμήριο· τεκμήριο είναι η σύγκριση προβλέψεων και καταγραφών.',
        limits: 'Δείχνει μοτίβο και συμβατότητα ενός μοντέλου με τις καταγραφές, όχι απόδειξη. Άλλα μοντέλα μπορεί να ταιριάζουν εξίσου και ο πίνακας δεν ελέγχει περισσότερα από δύο. Δεν λέει τι είναι τα σημεία και δεν αποδεικνύει ηλιοκεντρισμό.',
        logCategory: 'Εργαστήριο', logText: 'Συνέκρινες δύο μηχανισμούς του πίνακα με τις καταγραφές του σημειωματαρίου.'
      },
      /* 8f · Tabula Motus. Τα δύο τεκμήρια προκύπτουν από τον σταθμό (experiments/tabula/feedback.js, CARDS) και ο γονέας τα συλλέγει μόνο όταν ο σταθμός
         τα δηλώνει ολοκληρωμένα. Τα κείμενα ταυτίζονται με τον σταθμό (το ελέγχει το tests/eightf_unit.js). Το ev_c1_medici παραμένει μόνο για παλιά saves. */
      ev_c1_frame: {
        id: 'ev_c1_frame', caseId: 'case1', type: 'Σύγκριση πλαισίων',
        title: 'Τα τέσσερα σημεία κινούνται μαζί με τον Δία',
        question: 'Ποια σχέση μπορεί να εξηγεί τις μεταβολές που παρατήρησα;',
        status: 'partial',
        origin: 'Επινοημένες καταγραφές τεσσάρων νυχτών και επινοημένο όργανο (μυθοπλαστική προσομοίωση, όχι ιστορικά δεδομένα).',
        conditions: 'Τέσσερις διαφανείς πλάκες, μία για κάθε νύχτα, στερεωμένες πάνω στο μακρινό άστρο και πάνω στον Δία.',
        limits: 'Αφορά τις τέσσερις νύχτες που καταγράφηκαν και τον τρόπο που κινούνται τα σημεία ως προς τον Δία. Δεν δείχνει ποιο σημείο μιας νύχτας είναι ποιο σημείο της επόμενης, ούτε τι είναι τα σημεία.',
        logCategory: 'Εργαστήριο', logText: 'Στερέωσες τις τέσσερις πλάκες και πάνω στο μακρινό άστρο και πάνω στον Δία.'
      },
      ev_c1_predict: {
        id: 'ev_c1_predict', caseId: 'case1', type: 'Πρόβλεψη',
        title: 'Πρόβλεψη για μια νύχτα που δεν είχα δει',
        question: 'Αν αυτή η σχέση ισχύει, τι προβλέπει για μια νύχτα που δεν έχω δει;',
        status: 'partial',
        origin: 'Επινοημένες καταγραφές τεσσάρων νυχτών και επινοημένο όργανο (μυθοπλαστική προσομοίωση, όχι ιστορικά δεδομένα).',
        conditions: 'Μία κυκλική πλάκα πρόβλεψης, τοποθετημένη και σφραγισμένη πριν ανοιχτεί η καταγραφή της νύχτας 14· σύγκριση με το άνοιγμα της σφραγισμένης νύχτας.',
        limits: 'Η σύγκριση αφορά μία νύχτα και τη θέση της ομάδας ως σύνολο. Δεν ελέγχει πώς είναι διατεταγμένα τα σημεία μέσα στην ομάδα και δεν αποδεικνύει την εξήγηση· μία πρόβλεψη που ταιριάζει δεν αποκλείει άλλες εξηγήσεις που θα έδιναν την ίδια θέση.',
        logCategory: 'Εργαστήριο', logText: 'Σφράγισες μια πρόβλεψη για μια νύχτα που δεν είχες καταγράψει.'
      }
    },
    tools: {
      tool_galileo_calibration: {
        id: 'tool_galileo_calibration', caseId: 'case1', icon: '🔭',
        name: 'Πρίσμα Ι · Έλεγχος του μέσου',
        title: 'Το Πρίσμα της Παρατήρησης (Γαλιλαίος)',
        when: 'Όταν κάποιος επικαλείται είτε τυφλή αυθεντία (τίτλους, ονόματα) είτε «γυμνές» παρατηρήσεις χωρίς έλεγχο της μεθόδου.',
        question: '«Έχει δοκιμαστεί η μέθοδος ή το όργανο σε ανεξάρτητα επαληθεύσιμες συνθήκες;»'
      }
    }
  });

  /* ---------- State ---------- */
  function newCase() {
    return { evidence: [], journal: { notes: [], hypotheses: [], predictions: [], observations: [], conclusions: [] }, tower: { attempts: [] }, night: { used: [], sessions: {}, supplementary: 0 }, notes: {} };
  }
  function newState() {
    return {
      v: 1,
      profile: { alias: '', avatar: '🕵️‍♂️', transparencyAccepted: false },
      activeCase: 'case1',
      nav: { returnTo: 'Case1_Desk' },
      tools: [],
      cases: { case1: newCase() },
      activityLog: [],
      seq: 0
    };
  }
  function st() { return State.variables.codex; }
  function cs(caseId) {
    var s = st();
    if (!s.cases[caseId]) { s.cases[caseId] = newCase(); }
    return s.cases[caseId];
  }

  /* ---------- Activity Log ---------- */
  function did(id) {
    return st().activityLog.some(function (e) { return e.id === id; });
  }
  /* repeatable=false: καταγράφεται μία φορά ανά id. repeatable=true: κάθε φορά, με αριθμό έκδοσης (rev). */
  function logActivity(caseId, id, category, text, repeatable) {
    var s = st();
    if (!repeatable && did(id)) { return false; }
    var rev = s.activityLog.filter(function (e) { return e.id === id; }).length + 1;
    s.seq += 1;
    var entry = { n: s.seq, id: id, caseId: caseId, category: category, text: text };
    if (repeatable) { entry.rev = rev; }
    s.activityLog.push(entry);
    if (setup.AudioDirector) { try { setup.AudioDirector.milestone(id); } catch (e) {} }
    return true;
  }

  /* ---------- Evidence ---------- */
  function evidenceDef(evId) {
    var def = catalog.evidence[evId];
    if (!def) { throw new Error('Άγνωστο τεκμήριο: ' + evId); }
    return def;
  }
  function hasEvidence(evId) {
    return cs(evidenceDef(evId).caseId).evidence.indexOf(evId) !== -1;
  }
  function addEvidence(evId) {
    var def = evidenceDef(evId);
    var list = cs(def.caseId).evidence;
    if (list.indexOf(evId) !== -1) { return false; }
    var ui = st().evidenceUI || (st().evidenceUI = {});
    if (!(evId in ui)) ui[evId] = !did('got_' + evId);
    list.push(evId);
    return true;
  }
  /* Προσθήκη τεκμηρίου + καταγραφή ενέργειας (ασφαλές σε επαναλαμβανόμενη κλήση). */
  /* Το προαιρετικό note (κείμενο) κρατά το συγκεκριμένο αποτέλεσμα της δοκιμής του παίκτη· εμφανίζεται στο panel Τεκμήρια. */
  function collect(evId, note, logText) {
    var def = evidenceDef(evId);
    var added = addEvidence(evId);
    if (added) {
      if (note) {
        var c = cs(def.caseId);
        if (!c.notes) { c.notes = {}; }
        c.notes[evId] = String(note);
      }
      logActivity(def.caseId, 'got_' + evId, def.logCategory, logText ? String(logText) : def.logText);
      notify('Νέο τεκμήριο: ' + def.title);
      applyFresh();
    }
    return added;
  }
  function evidenceNote(evId) {
    var c = cs(evidenceDef(evId).caseId);
    return (c.notes && c.notes[evId]) || '';
  }

  /* ---------- Ειδοποιήσεις (toast) και ένδειξη «νέο» στα κουμπιά της sidebar ----------
     Το toast είναι περιοχή aria-live που δεν παίρνει εστίαση· ό,τι λέει υπάρχει και στα panels. Οι ενδείξεις των καρτών αποθηκεύονται χωριστά ανά έρευνα. */
  var fresh = {};
  var toastTimer = null;
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function unreadEvidence() {
    var s = st(), ui = s && s.evidenceUI;
    return ui && Object.keys(ui).some(function(id){return ui[id] && catalog.evidence[id] && hasEvidence(id);});
  }
  function applyFresh() {
    var btns = document.querySelectorAll('[data-cx-panel]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i], panel = b.getAttribute('data-cx-panel'), on = !!fresh[panel] || (panel==='folder' && !!unreadEvidence());
      b.classList.toggle('cx-fresh', on);
      var tag = b.querySelector('.cx-new');
      if (on && !tag) { tag = document.createElement('span'); tag.className = 'cx-new'; tag.textContent = ' · νέο'; b.appendChild(tag); }
      if (!on && tag) { b.removeChild(tag); }
    }
  }
  function notify(text, panel) {
    if (panel) { if(['journal','evidence','log'].indexOf(panel)!==-1)panel='folder';if(panel==='tools')panel='mind';fresh[panel] = true; applyFresh(); }
    if (typeof document === 'undefined' || !document.body) { return; }
    var t = document.getElementById('cx-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'cx-toast'; t.className = 'cx-toast';
      t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = text;
    /* μικρή καθυστέρηση ώστε να ανακοινωθεί και όταν το κείμενο αλλάζει γρήγορα */
    setTimeout(function () { t.classList.add('show'); }, 20);
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, reducedMotion() ? 6000 : 4500);
  }
  function clearFresh(panel) { delete fresh[panel]; applyFresh(); }

  /* ---------- Καρφιτσωμένες σημειώσεις ---------- */
  var pinIndex = {};
  Object.keys(catalog.cases.case1.documents).forEach(function (docId) {
    var d = catalog.cases.case1.documents[docId];
    d.blocks.forEach(function (b) {
      (b.segs || []).forEach(function (seg) {
        if (seg.pin) { pinIndex[seg.pin] = { id: seg.pin, docId: docId, source: d.source, text: seg.text }; }
      });
    });
  });
  function pinLimit(caseId) { return catalog.cases[caseId || 'case1'].pinLimit; }
  function pinned(caseId) {
    var j = cs(caseId || 'case1').journal;
    return (j.notes || []).map(function (e) { return pinIndex[e.id]; }).filter(Boolean);
  }
  function isPinned(noteId) { return pinned().some(function (p) { return p.id === noteId; }); }
  function noteLine(p) { return '«' + p.text + '» (' + p.source + ')'; }
  /* Επιστρέφει 'pinned', 'already' ή 'full'. */
  function pinNote(noteId) {
    var p = pinIndex[noteId];
    if (!p) { throw new Error('Άγνωστη σημείωση: ' + noteId); }
    if (isPinned(noteId)) { return 'already'; }
    if (pinned().length >= pinLimit()) { return 'full'; }
    var j = cs('case1').journal;
    if (!j.notes) { j.notes = []; }
    recordEntry('case1', 'notes', noteLine(p), noteId);
    logActivity('case1', 'a_c1_pin_' + noteId, 'Σημείωση', 'Καρφίτσωσες στο Ημερολόγιο μια φράση από: ' + p.source + '.');
    notify('Καρφιτσώθηκε στον Φάκελο (' + pinned().length + ' από ' + pinLimit() + ').', 'journal');
    return 'pinned';
  }
  function unpinNote(noteId) {
    if (!isPinned(noteId)) { return false; }
    var j = cs('case1').journal;
    j.notes = j.notes.filter(function (e) { return e.id !== noteId; });
    notify('Η σημείωση αφαιρέθηκε από τον Φάκελο (' + pinned().length + ' από ' + pinLimit() + ').', null);
    return true;
  }

  /* ---------- Tools ---------- */
  function toolDef(toolId) {
    var def = catalog.tools[toolId];
    if (!def) { throw new Error('Άγνωστο εργαλείο: ' + toolId); }
    return def;
  }
  function hasTool(toolId) { return st().tools.indexOf(toolId) !== -1; }
  function grantTool(toolId) {
    var def = toolDef(toolId);
    if (hasTool(toolId)) { return false; }
    st().tools.push(toolId);
    logActivity(def.caseId, 'got_' + toolId, 'Εργαλείο', 'Απέκτησες το εργαλείο «' + def.name + '».');
    return true;
  }

  /* ---------- Journal ---------- */
  /* Κάθε αναθεώρηση ίδιου id προστίθεται ως νέα έκδοση· οι παλιές διατηρούνται.
     Το extra (π.χ. {choice, reason}) αντιγράφεται στην εγγραφή. */
  function recordEntry(caseId, type, text, id, extra) {
    var j = cs(caseId).journal;
    if (!j[type]) { throw new Error('Άγνωστος τύπος καταγραφής: ' + type); }
    var s = st();
    var rev = j[type].filter(function (e) { return e.id === id; }).length + 1;
    s.seq += 1;
    var entry = { n: s.seq, id: id, rev: rev, text: text };
    if (extra) { Object.keys(extra).forEach(function (k) { entry[k] = extra[k]; }); }
    j[type].push(entry);
    return rev;
  }
  /* Τελευταία έκδοση μιας καταγραφής ή null. */
  function latest(caseId, type, id) {
    var list = cs(caseId).journal[type] || [];
    var versions = list.filter(function (e) { return e.id === id; });
    return versions.length ? versions[versions.length - 1] : null;
  }

  /* ---------- Προφίλ ---------- */
  function displayName() {
    var a = String(st().profile.alias || '').trim();
    return a || 'Ερευνητής';
  }
  function acceptTransparency() { st().profile.transparencyAccepted = true; }

  function counts() {
    var s = st();
    var ev = 0;
    Object.keys(s.cases).forEach(function (k) { ev += s.cases[k].evidence.length; });
    return { evidence: ev, tools: s.tools.length, log: s.activityLog.length, library:(setup.Scriptorium&&setup.Scriptorium.newCount?setup.Scriptorium.newCount():0) };
  }

  /* ---------- Κείμενο καταγραφής (για αντιγραφή/ανατροφοδότηση) ---------- */
  function logAsText() {
    var s = st();
    var lines = ['The Episteme Codex — Καταγραφή ενεργειών'];
    if (String(s.profile.alias || '').trim()) { lines.push('Ψευδώνυμο: ' + displayName()); }
    s.activityLog.forEach(function (e, i) {
      lines.push((i + 1) + '. [' + e.category + '] ' + e.text + (e.rev && e.rev > 1 ? ' (έκδοση ' + e.rev + ')' : ''));
    });
    return lines.join('\n');
  }

  /* ---------- Panels (dialogs) ---------- */
  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text != null) { e.textContent = text; }
    return e;
  }
  function openDialog(title, node) {
    Dialog.setup(title, 'codex-dialog');
    Dialog.body().appendChild(node);
    Dialog.open();
  }
  function emptyNote(text) { return h('p', 'cx-muted', text); }

  function panelJournal() {
    var root = h('div', 'cx-panel ec-archive-panel ec-journal-panel');
    root.appendChild(h('p', 'cx-muted', 'Οι καταγραφές και οι εκτιμήσεις σου, με τις προηγούμενες εκδοχές τους.'));
    var j = cs(st().activeCase).journal;
    JOURNAL_SECTIONS.forEach(function (sec) {
      var entries = j[sec[0]] || [];
      var section=h('details','ec-folder-section'); section.dataset.folderSection=sec[0]; section.appendChild(h('summary',null,sec[1]+' ('+entries.length+')'));root.appendChild(section);
      if (!entries.length) { section.appendChild(emptyNote(sec[2] || 'Δεν υπάρχει ακόμη καταγραφή.')); return; }
      var ids = [];
      entries.forEach(function (e) { if (ids.indexOf(e.id) === -1) { ids.push(e.id); } });
      ids.forEach(function (id) {
        var versions = entries.filter(function (e) { return e.id === id; });
        var last = versions[versions.length - 1];
        var card = h('div', 'cx-card'); card.dataset.folderId=id;
        card.appendChild(h('div', null, last.text));
        if (last.reason) { card.appendChild(h('div', 'cx-muted', 'Αιτιολόγηση: ' + last.reason)); }
        if (last.noteText) { card.appendChild(h('div', 'cx-muted', 'Στηρίζεται στη σημείωση: ' + last.noteText)); }
        if (versions.length > 1) {
          var d = h('details');
          d.appendChild(h('summary', null, 'Προηγούμενες εκδοχές (' + (versions.length - 1) + ')'));
          versions.slice(0, -1).forEach(function (v) { d.appendChild(h('p', 'cx-old', 'Έκδοση ' + v.rev + ': ' + v.text + (v.reason ? ' (Αιτιολόγηση: ' + v.reason + ')' : '') + (v.noteText ? ' (Σημείωση: ' + v.noteText + ')' : ''))); });
          card.appendChild(d);
        }
        section.appendChild(card);
      });
    });
    return root;
  }

  function panelEvidence() {
    var root = h('div', 'cx-panel ec-archive-panel ec-evidence-panel');
    var any = false;
    Object.keys(catalog.evidence).forEach(function (evId) {
      if (!hasEvidence(evId)) { return; }
      any = true;
      var def = catalog.evidence[evId];
      var card = h('details', 'cx-card ec-folder-evidence'); card.dataset.folderId=evId;
      var head = h('summary', 'cx-card-head');
      head.appendChild(h('strong', null, def.title));
      head.appendChild(h('span', 'cx-tag', def.type));
      card.appendChild(head);
      var ui=st().evidenceUI;
      if(ui && ui[evId]){
        var badge=h('span','ec-unread-label','Νέο');
        card.classList.add('ec-unread');
        head.appendChild(badge);
        // Native details toggle covers keyboard, pointer and direct links.
        card.addEventListener('toggle',function(){
          if(!card.open || !card.isConnected || ui!==st().evidenceUI || !ui[evId])return;
          ui[evId]=false;
          card.classList.remove('ec-unread');
          badge.remove();
          applyFresh();
          if(setup.persist)setup.persist.sync();
        });
      }
      var rows = [['Προέλευση', (evId==='ev_c1_frame'||evId==='ev_c1_predict') ? 'Tabula Motus · επινοημένο όργανο και καταγραφές τεσσάρων νυχτών.' : def.origin], ['Συνθήκες', def.conditions]];
      if (def.question) { rows.push(['Ερώτημα',def.question]); }
      if (def.status) { rows.push(['Κατάσταση',({open:'Ανοιχτό',partial:'Μερικό',closed:'Απαντημένο ως προς το συγκεκριμένο ερώτημα'})[def.status]||def.status]); }
      var visual = setup.EightE ? setup.EightE.visual(evId) : null; if(!visual && setup.Tower && setup.Tower.evidenceView)visual=setup.Tower.evidenceView(evId);
      if (!visual && evidenceNote(evId)) { rows.push([['ev_c1_terrestrial','ev_c1_inconclusive','ev_c1_lantern'].indexOf(evId)>=0?'Καταγραφή':'Αποτέλεσμα', evidenceNote(evId)]); }
      if (def.limits) { rows.push(['Όρια', def.limits]); }
      rows.forEach(function (row) {
        var p = h('p', 'cx-row');
        p.appendChild(h('span', 'cx-label', row[0] + ': '));
        p.appendChild(document.createTextNode(row[1]));
        card.appendChild(p);
      });
      if (visual) { card.appendChild(visual); }
      if (evId==='ev_c1_terrestrial' && hasEvidence('ev_c1_lantern')) {
        var link = h('p','cx-row','Σχετική μεταγενέστερη καταγραφή: ');
        link.appendChild(evidenceButton('ev_c1_lantern')); card.appendChild(link);
      }
      root.appendChild(card);
    });
    var relations=setup.EightE&&setup.EightE.relationPanel();if(relations){root.appendChild(relations);any=true;}
    if (!any) { root.appendChild(emptyNote('Δεν υπάρχουν ακόμη τεκμήρια στον Φάκελο.')); }
    return root;
  }

  function panelTools() {
    var root = h('div', 'cx-panel ec-archive-panel ec-tools-panel');
    root.appendChild(h('p', 'cx-muted', 'Τα εργαλεία είναι ερωτήματα και τρόποι ελέγχου που κερδίζεις από την έρευνά σου. Δεν αποτελούν τεκμήρια.'));
    var any = false;
    Object.keys(catalog.tools).forEach(function (toolId) {
      if (!hasTool(toolId)) { return; }
      any = true;
      var def = catalog.tools[toolId];
      var card = h('div', 'cx-card');
      card.appendChild(h('strong', null, def.icon + ' ' + def.name));
      card.appendChild(h('div', 'cx-muted', def.title));
      var p1 = h('p', 'cx-row'); p1.appendChild(h('span', 'cx-label', 'Πότε το χρησιμοποιείς: ')); p1.appendChild(document.createTextNode(def.when)); card.appendChild(p1);
      var p2 = h('p', 'cx-row'); p2.appendChild(h('span', 'cx-label', 'Ερώτηση-κλειδί: ')); p2.appendChild(h('em', null, def.question)); card.appendChild(p2);
      root.appendChild(card);
    });
    if (!any) { root.appendChild(emptyNote('Δεν έχεις αποκτήσει ακόμη εργαλείο.')); }
    [2, 3, 4].forEach(function (n) { root.appendChild(h('p', 'cx-locked', '🔒 Φάκελος ' + n + ': δεν έχει ανοίξει ακόμη')); });
    return root;
  }

  function copyText(text, btn) {
    function done(ok) { btn.textContent = ok ? '✔ Αντιγράφηκε' : 'Η αντιγραφή απέτυχε'; }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    } else { fallback(); }
  }

  function panelLog() {
    var root = h('div', 'cx-panel ec-archive-panel ec-log-panel');
    root.appendChild(h('p', 'cx-muted', 'Η καταγραφή δείχνει τι έκανες στην έρευνά σου. Δεν υπάρχει βαθμός, ζωές ή προφίλ.'));
    var log = st().activityLog;
    if (!log.length) {
      root.appendChild(emptyNote('Δεν έχεις κάνει ακόμη κάποια ενέργεια.'));
      return root;
    }
    var ol = h('ol', 'cx-log');
    log.forEach(function (e) {
      var li = h('li');
      li.appendChild(h('span', 'cx-cat', e.category));
      li.appendChild(document.createTextNode(' ' + e.text + (e.rev && e.rev > 1 ? ' (έκδοση ' + e.rev + ')' : '')));
      ol.appendChild(li);
    });
    root.appendChild(ol);
    var btn = h('button', 'cx-copy', 'Αντιγραφή καταγραφής');
    btn.type = 'button';
    btn.addEventListener('click', function () { copyText(logAsText(), btn); });
    root.appendChild(btn);
    return root;
  }

  function panelFolder(initial, focusId) {
    var root=h('section','ec-folder');
    root.appendChild(h('p','cognitive-kicker','ARCHIVUM · ΦΑΚΕΛΟΣ ΥΠΟΘΕΣΗΣ'));
    root.appendChild(h('p','cx-muted','Εδώ συγκεντρώνεις τις καταγραφές και τα τεκμήρια που θα χρησιμοποιήσεις για να απαντήσεις στις ενστάσεις. Άνοιξε μια κάρτα για να δεις τι έδειξε ο έλεγχος και τα όριά του.'));
    var entries=[['journal','Σημειώσεις & εκτιμήσεις',panelJournal],['evidence','Τεκμήρια & όρια',panelEvidence],['log','Ιστορικό ενεργειών',panelLog]];
    entries.forEach(function(e){var section=h('details','ec-folder-section ec-folder-main');section.dataset.folderTab=e[0];section.appendChild(h('summary',null,e[1]));section.appendChild(e[2]());section.open=e[0]===(initial||'evidence');root.appendChild(section);});
    if(focusId){var card=Array.from(root.querySelectorAll('[data-folder-id]')).find(function(x){return x.dataset.folderId===focusId;});if(card){card.classList.add('ec-folder-focus');if(card.tagName==='DETAILS')card.open=true;var p=card.parentElement;while(p&&p!==root){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement;}card.tabIndex=-1;setTimeout(function(){if(card.isConnected){card.scrollIntoView({block:'nearest'});card.focus({preventScroll:true});}},80);}}
    clearFresh('folder');return root;
  }
  function panelMind(){var root=h('section','ec-mind-shell');if(setup.Constellation&&setup.Constellation.allowed())root.appendChild(setup.Constellation.entry(true));root.appendChild(setup.Motion.synthesis());if(setup.MindKit&&setup.MindKit.mapAvailable())root.appendChild(setup.MindKit.mapPanel({open:true}));if(hasTool('tool_galileo_calibration')){var d=h('details','ec-earned-tools');d.appendChild(h('summary',null,'Κατακτημένο εργαλείο'));d.appendChild(panelTools());root.appendChild(d);}return root;}
  var PANELS = {
    mind: ['Νοητικός Codex', panelMind],
    folder: ['Φάκελος Υπόθεσης', function(){return panelFolder('evidence');}],
    journal: ['Φάκελος Υπόθεσης', function(){return panelFolder('journal');}],
    evidence: ['Φάκελος Υπόθεσης', function(){return panelFolder('evidence');}],
    tools: ['Νοητικός Codex', panelMind],
    log: ['Φάκελος Υπόθεσης', function(){return panelFolder('log');}]
  };
  function evidenceButton(id) {
    var b=h('button','cx-submit ec-evidence-open','Άνοιξε τον Φάκελο');b.type='button';b.onclick=function(){openPanel('folder',id);};return b;
  }
  function openPanel(name, focusId) {
    var p = PANELS[name];
    if (!p) { throw new Error('Άγνωστο panel: ' + name); }
    clearFresh(name);if(['journal','evidence','log'].indexOf(name)!==-1)clearFresh('folder');if(name==='tools')clearFresh('mind');
    openDialog(p[0], focusId&&['folder','journal','evidence'].indexOf(name)!==-1?panelFolder(name==='journal'?'journal':'evidence',focusId):p[1]());
  }

  return {
    catalog: catalog,
    newState: newState,
    did: did, logActivity: logActivity,
    hasEvidence: hasEvidence, addEvidence: addEvidence, collect: collect, evidenceNote: evidenceNote,
    hasTool: hasTool, grantTool: grantTool,
    recordEntry: recordEntry, latest: latest,
    notify: notify, applyFresh: applyFresh, clearFresh: clearFresh,
    pinNote: pinNote, unpinNote: unpinNote, isPinned: isPinned, pinned: pinned, pinLimit: pinLimit, noteLine: noteLine,
    displayName: displayName, acceptTransparency: acceptTransparency,
    counts: counts, logAsText: logAsText,
    openPanel: openPanel, evidenceButton:evidenceButton
  };
}());

/* <<codexName>>: εμφανίζει το ψευδώνυμο ως απλό κείμενο (χωρίς HTML και χωρίς wiki markup). */
Macro.add('codexName', {
  handler: function () {
    this.output.appendChild(document.createTextNode(setup.Codex.displayName()));
  }
});
