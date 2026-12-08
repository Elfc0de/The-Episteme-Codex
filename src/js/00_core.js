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
    ['notes', 'Καρφιτσωμένες σημειώσεις', 'Δεν έχεις καρφιτσώσει ακόμη φράσεις από τα έγγραφα του Γραφείου.'],
    ['hypotheses', 'Υποθέσεις'],
    ['predictions', 'Προβλέψεις'],
    ['observations', 'Παρατηρήσεις'],
    ['conclusions', 'Συμπεράσματα']
  ];

  var catalog = deepFreeze({
    cases: {
      case1: {
        id: 'case1', title: 'Φάκελος I: Γαλιλαίος (Πάδοβα, 1610)',
        mystery: 'Δίπλα στον Δία φαίνονται μικρά φωτεινά σημεία που αλλάζουν θέση από νύχτα σε νύχτα. Είναι πραγματικά σώματα ή αποτέλεσμα του οργάνου;',
        hypotheses: [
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
                { text: 'Προς τον Ερευνητή της Πάδοβας: αρνούμαι να συμμετάσχω σε θεάματα με μεταλλικούς σωλήνες. ' },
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
                { pin: 'n_six', text: 'Επί επτά συνεχόμενες νύχτες, το σημειωματάριο καταγράφει έξι μικρά φωτεινά σημεία κοντά στον Δία, σχεδιασμένα σαν μικρά αστέρια γύρω του, χωρίς να βρίσκονται όλα στην ίδια ευθεία.' },
                { text: ' ' },
                { pin: 'n_move', text: 'Μερικά φαίνεται να αλλάζουν θέση από νύχτα σε νύχτα· για άλλα η καταγραφή δεν είναι σαφής.' },
                { text: ' ' },
                { pin: 'n_unknown', text: 'Το σημειωματάριο δεν λέει ποια είναι ποια.' }
              ] },
              { kind: 'p', segs: [
                { pin: 'n_aristotle', text: 'Μια τέτοια κίνηση γύρω από τον Δία δύσκολα χωρά στην αριστοτελική εικόνα, όπου όλα περιστρέφονται γύρω από τη Γη.' }
              ] },
              { kind: 'aside', label: 'Σημείωση ερευνητή', text: 'Αν απλώς πω στον Cremonini «κοίτα με τα μάτια σου», θα με παγιδεύσει. Πρέπει να πάω στο Τραπέζι Πειραμάτων για να δοκιμάσω την αξιοπιστία του τηλεσκοπίου.' }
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
            { id: '3', kind: 'ghost', r: 38, phi: -35 },
            { id: '4', kind: 'moon', body: 'io' },
            { id: '5', kind: 'moon', body: 'eur' },
            { id: '6', kind: 'ghost', r: 58, phi: 145 }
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
        },
        /* Πίνακας των Μεδίκειων άστρων (Increment 4a). Σχεδιαστική μυθοπλασία: ένα επινοημένο όργανο με τέσσερις δείκτες που
           ανασυνθέτει καταγραφές του σημειωματαρίου (μυθοπλαστική προσομοίωση), όχι τεκμηριωμένο ιστορικό όργανο.
           points: τα σημεία του νυχτερινού εργαστηρίου που αλλάζουν θέση από νύχτα σε νύχτα (ίδια ονόματα και ίδιο μοντέλο κίνησης).
           tol: ανοχή ταύτισης (μονάδες). drift: μετατόπιση ανά νύχτα του μηχανισμού Α (προς την ανατολή, αρνητικό x).
           nights: οι νύχτες του σημειωματαρίου που μπορεί να συγκρίνει ο παίκτης (η νύχτα 1 είναι η νύχτα ρύθμισης).
           jitter: μικρά σφάλματα σχεδίασης των καταγραφών ανά νύχτα και δείκτη (σταθερά, μικρότερα από την ανοχή). */
        medici: {
          tol: 5, drift: -5, points: ['1', '2', '4', '5'], nights: [2, 4, 6],
          jitter: { 1: [2, -2, 1, -1], 2: [-1, 2, -2, 1], 4: [2, 1, -1, -2], 6: [-2, 1, 2, -1] },
          mechs: [
            { id: 'A', title: 'Κάμα Α · Σταθερό υπόβαθρο', text: 'Οι δείκτες κρατούν τις μεταξύ τους αποστάσεις και μετατοπίζονται όλοι μαζί κατά 5 μονάδες προς την ανατολή κάθε νύχτα, σαν να ήταν σταθερά αστέρια στο βάθος και ο Δίας να κινείται μπροστά τους.' },
            { id: 'B', title: 'Κάμα Β · Κίνηση γύρω από τον Δία', text: 'Κάθε δείκτης κινείται πέρα-δώθε στη γραμμή του Δία, με δικό του εύρος και δικό του ρυθμό.' }
          ]
        }
      }
    },
    evidence: {
      ev_c1_letter: {
        id: 'ev_c1_letter', caseId: 'case1', type: 'Έγγραφο',
        title: 'Επιστολή του Cesare Cremonini',
        origin: 'Επινοημένη επιστολή (μυθοπλαστική προσομοίωση) που αποδίδει την ένσταση των φυσικών φιλοσόφων της εποχής.',
        conditions: 'Γράφεται πριν από οποιαδήποτε κοινή δοκιμή του οργάνου.',
        limits: 'Εκφράζει μια ένσταση για το όργανο· δεν περιέχει παρατηρήσεις για τον Δία.',
        logCategory: 'Έρευνα', logText: 'Διάβασες την επιστολή του Cremonini.'
      },
      ev_c1_notes: {
        id: 'ev_c1_notes', caseId: 'case1', type: 'Καταγραφή',
        title: 'Σημειωματάριο παρατηρήσεων του Γαλιλαίου',
        origin: 'Αναπαράσταση σημειώσεων με βάση τις παρατηρήσεις του Ιανουαρίου 1610 (μυθοπλαστική προσομοίωση).',
        conditions: 'Επτά διαδοχικές νύχτες, με το ίδιο όργανο και τον ίδιο παρατηρητή.',
        limits: 'Μία μόνο πηγή παρατήρησης, χωρίς ανεξάρτητο έλεγχο· περιέχει και την ερμηνεία του παρατηρητή.',
        logCategory: 'Έρευνα', logText: 'Διάβασες το σημειωματάριο παρατηρήσεων του Γαλιλαίου.'
      },
      ev_c1_terrestrial: {
        id: 'ev_c1_terrestrial', caseId: 'case1', type: 'Δοκιμή',
        title: 'Δοκιμή του τηλεσκοπίου σε επίγειο στόχο',
        origin: 'Επινοημένη δοκιμή στο καμπαναριό της Πάδοβας (μυθοπλαστική προσομοίωση).',
        conditions: 'Επίγειος στόχος, φως ημέρας. Η καταγραφή σου έγινε με καθαρή εικόνα και πριν ανοίξει η σφραγισμένη καταγραφή ενός βοηθού που εξέτασε το ίδιο αντικείμενο από κοντά· οι δύο καταγραφές συμφώνησαν.',
        limits: 'Δείχνει ότι, με σωστή εστίαση, το όργανο αποδίδει σε επίγειο στόχο λεπτομέρειες που επιβεβαιώνονται από κοντά. Δεν δοκιμάζει το όργανο σε φωτεινό ουράνιο στόχο, όπου μπορεί να εμφανιστούν άλλα σφάλματα, και δεν αποδεικνύει ότι τα σημεία γύρω από τον Δία είναι ουράνια σώματα.',
        logCategory: 'Εργαστήριο', logText: 'Δοκίμασες το τηλεσκόπιο σε επίγειο στόχο (καμπαναριό)· η καταγραφή σου συμφώνησε με του βοηθού.'
      },
      ev_c1_rotation: {
        id: 'ev_c1_rotation', caseId: 'case1', type: 'Δοκιμή',
        title: 'Σύγκριση προσανατολισμών του σωλήνα (0°, 90°, 180°)',
        origin: 'Επινοημένες παρατηρήσεις μιας νύχτας (μυθοπλαστική προσομοίωση, όχι ιστορικά δεδομένα).',
        conditions: 'Ίδια νύχτα, ίδιο όργανο, τρεις προσανατολισμοί του σωλήνα. Οι καταγραφές σχεδιάστηκαν στο ίδιο πλαίσιο αναφοράς (βορράς πάνω, ανατολή αριστερά).',
        limits: 'Η περιστροφή ανιχνεύει μόνο σφάλματα που ακολουθούν τον σωλήνα. Δεν δείχνει τι είναι τα σημεία που έμειναν στη θέση τους (σώματα κοντά στον Δία, μακρινά αστέρια ή κάτι άλλο) και δεν ελέγχει άλλο όργανο.',
        logCategory: 'Εργαστήριο', logText: 'Στρέψες τον σωλήνα σε τρεις προσανατολισμούς και σύγκρινες τις καταγραφές.'
      },
      ev_c1_nights: {
        id: 'ev_c1_nights', caseId: 'case1', type: 'Δοκιμή',
        title: 'Σύγκριση δύο διαδοχικών νυχτών',
        origin: 'Επινοημένες παρατηρήσεις δύο νυχτών (μυθοπλαστική προσομοίωση, όχι ιστορικά δεδομένα).',
        conditions: 'Δύο νύχτες, ίδιο όργανο και ίδιος προσανατολισμός του σωλήνα (0°).',
        limits: 'Σημεία που μένουν ακίνητα μπορεί να είναι τεχνουργήματα του οργάνου, αλλά και μακρινά αστέρια. Δύο νύχτες δεν αρκούν για να δείξουν ότι τα κινούμενα σημεία συνοδεύουν τον Δία. Η σύγκριση δεν ελέγχει άλλο όργανο.',
        logCategory: 'Εργαστήριο', logText: 'Σύγκρινες τις καταγραφές δύο διαδοχικών νυχτών με τον ίδιο προσανατολισμό.'
      },
      ev_c1_lens: {
        id: 'ev_c1_lens', caseId: 'case1', type: 'Δοκιμή',
        title: 'Δοκιμή με ισχυρότερο φακό ματιού',
        origin: 'Επινοημένη δοκιμή (μυθοπλαστική προσομοίωση).',
        conditions: 'Μία νύχτα, ίδιο όργανο, προσανατολισμός 0°, ένας φακός ματιού της επιλογής σου.',
        limits: 'Δείχνει διαφορά εμφάνισης, όχι προέλευσης. Ένα διάχυτο σημείο μπορεί να είναι τεχνούργημα του οργάνου, αλλά και αμυδρό ή εκτεταμένο αντικείμενο. Η μεγαλύτερη μεγέθυνση μεγεθύνει και τα σφάλματα του οργάνου.',
        logCategory: 'Εργαστήριο', logText: 'Δοκίμασες έναν ισχυρότερο φακό ματιού και κατέγραψες πώς εμφανίζονται τα σημεία.'
      },
      ev_c1_observer: {
        id: 'ev_c1_observer', caseId: 'case1', type: 'Καταγραφή',
        title: 'Καταγραφή δεύτερου παρατηρητή με άλλο τηλεσκόπιο',
        origin: 'Επινοημένη καταγραφή (μυθοπλαστική προσομοίωση).',
        conditions: 'Ίδια νύχτα, διαφορετικό όργανο και ανεξάρτητος παρατηρητής. Η καταγραφή του έμεινε σφραγισμένη μέχρι να δηλώσεις τι περιμένεις.',
        limits: 'Ένα άλλο όργανο μπορεί να μην εμφανίζει ένα αμυδρό αντικείμενο, άρα η απουσία ενός σημείου δεν αποδεικνύει από μόνη της ότι είναι τεχνούργημα. Η ένδειξη ισχυροποιείται όταν συμφωνεί με άλλες δοκιμές.',
        logCategory: 'Εργαστήριο', logText: 'Συνέκρινες τη δική σου καταγραφή με του δεύτερου παρατηρητή (άλλο τηλεσκόπιο).'
      },
      ev_c1_medici: {
        id: 'ev_c1_medici', caseId: 'case1', type: 'Μοντέλο',
        title: 'Πίνακας Μεδίκειων άστρων: δύο μηχανισμοί απέναντι στο σημειωματάριο',
        origin: 'Επινοημένο όργανο (σχεδιαστική μυθοπλασία, όχι τεκμηριωμένο ιστορικό όργανο) και επινοημένες καταγραφές (μυθοπλαστική προσομοίωση).',
        conditions: 'Ρύθμιση των τεσσάρων δεικτών από την καταγραφή της νύχτας 1· πρόβλεψη δύο μηχανισμών για άλλες νύχτες και σύγκριση με το σημειωματάριο, με ανοχή ±5 μονάδων. Η μηχανική κίνηση του οργάνου δεν είναι τεκμήριο· τεκμήριο είναι η σύγκριση προβλέψεων και καταγραφών.',
        limits: 'Δείχνει μοτίβο και συμβατότητα ενός μοντέλου με τις καταγραφές, όχι απόδειξη. Άλλα μοντέλα μπορεί να ταιριάζουν εξίσου και ο πίνακας δεν ελέγχει περισσότερα από δύο. Δεν λέει τι είναι τα σημεία και δεν αποδεικνύει ηλιοκεντρισμό.',
        logCategory: 'Εργαστήριο', logText: 'Συνέκρινες δύο μηχανισμούς του πίνακα με τις καταγραφές του σημειωματαρίου.'
      }
    },
    tools: {
      tool_galileo_calibration: {
        id: 'tool_galileo_calibration', caseId: 'case1', icon: '🔭',
        name: 'Τηλεσκόπιο Παρατήρησης',
        title: 'Κανόνας Βαθμονόμησης (Γαλιλαίος, 1610)',
        when: 'Όταν κάποιος επικαλείται είτε τυφλή αυθεντία (τίτλους, ονόματα) είτε «γυμνές» παρατηρήσεις χωρίς έλεγχο της μεθόδου.',
        question: '«Έχει δοκιμαστεί η μέθοδος ή το όργανο σε ανεξάρτητα επαληθεύσιμες συνθήκες;»'
      }
    }
  });

  /* ---------- State ---------- */
  function newCase() {
    return { evidence: [], journal: { notes: [], hypotheses: [], predictions: [], observations: [], conclusions: [] }, tower: { attempts: [] }, night: { used: [], sessions: {}, supplementary: 0 }, medici: { locked: false, pos: null, tests: [], recorded: 0 }, notes: {} };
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
    list.push(evId);
    return true;
  }
  /* Προσθήκη τεκμηρίου + καταγραφή ενέργειας (ασφαλές σε επαναλαμβανόμενη κλήση). */
  /* Το προαιρετικό note (κείμενο) κρατά το συγκεκριμένο αποτέλεσμα της δοκιμής του παίκτη· εμφανίζεται στο panel Τεκμήρια. */
  function collect(evId, note) {
    var def = evidenceDef(evId);
    var added = addEvidence(evId);
    if (added) {
      if (note) {
        var c = cs(def.caseId);
        if (!c.notes) { c.notes = {}; }
        c.notes[evId] = String(note);
      }
      logActivity(def.caseId, 'got_' + evId, def.logCategory, def.logText);
      notify('Νέο τεκμήριο: ' + def.title, 'evidence');
    }
    return added;
  }
  function evidenceNote(evId) {
    var c = cs(evidenceDef(evId).caseId);
    return (c.notes && c.notes[evId]) || '';
  }

  /* ---------- Ειδοποιήσεις (toast) και ένδειξη «νέο» στα κουμπιά της sidebar ----------
     Το toast είναι περιοχή aria-live που δεν παίρνει εστίαση· ό,τι λέει υπάρχει και στα panels. Η ένδειξη «νέο» δεν αποθηκεύεται (UI μόνο). */
  var fresh = {};
  var toastTimer = null;
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function applyFresh() {
    var btns = document.querySelectorAll('[data-cx-panel]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i], on = !!fresh[b.getAttribute('data-cx-panel')];
      b.classList.toggle('cx-fresh', on);
      var tag = b.querySelector('.cx-new');
      if (on && !tag) { tag = document.createElement('span'); tag.className = 'cx-new'; tag.textContent = ' · νέο'; b.appendChild(tag); }
      if (!on && tag) { b.removeChild(tag); }
    }
  }
  function notify(text, panel) {
    if (panel) { fresh[panel] = true; applyFresh(); }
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
    notify('Καρφιτσώθηκε στο Ημερολόγιο (' + pinned().length + ' από ' + pinLimit() + ').', 'journal');
    return 'pinned';
  }
  function unpinNote(noteId) {
    if (!isPinned(noteId)) { return false; }
    var j = cs('case1').journal;
    j.notes = j.notes.filter(function (e) { return e.id !== noteId; });
    notify('Η σημείωση αφαιρέθηκε από το Ημερολόγιο (' + pinned().length + ' από ' + pinLimit() + ').', null);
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
    return { evidence: ev, tools: s.tools.length, log: s.activityLog.length };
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
    var root = h('div', 'cx-panel');
    root.appendChild(h('p', 'cx-muted', 'Εδώ κρατάς τις υποθέσεις, τις προβλέψεις, τις παρατηρήσεις και τα συμπεράσματά σου. Όταν αλλάζεις γνώμη, η παλιά εκδοχή παραμένει ορατή.'));
    var j = cs(st().activeCase).journal;
    JOURNAL_SECTIONS.forEach(function (sec) {
      var entries = j[sec[0]] || [];
      root.appendChild(h('h4', 'cx-sub', sec[1]));
      if (!entries.length) { root.appendChild(emptyNote(sec[2] || 'Δεν υπάρχει ακόμη καταγραφή.')); return; }
      var ids = [];
      entries.forEach(function (e) { if (ids.indexOf(e.id) === -1) { ids.push(e.id); } });
      ids.forEach(function (id) {
        var versions = entries.filter(function (e) { return e.id === id; });
        var last = versions[versions.length - 1];
        var card = h('div', 'cx-card');
        card.appendChild(h('div', null, last.text));
        if (last.reason) { card.appendChild(h('div', 'cx-muted', 'Αιτιολόγηση: ' + last.reason)); }
        if (last.noteText) { card.appendChild(h('div', 'cx-muted', 'Στηρίζεται στη σημείωση: ' + last.noteText)); }
        if (versions.length > 1) {
          var d = h('details');
          d.appendChild(h('summary', null, 'Προηγούμενες εκδοχές (' + (versions.length - 1) + ')'));
          versions.slice(0, -1).forEach(function (v) { d.appendChild(h('p', 'cx-old', 'Έκδοση ' + v.rev + ': ' + v.text + (v.reason ? ' (Αιτιολόγηση: ' + v.reason + ')' : '') + (v.noteText ? ' (Σημείωση: ' + v.noteText + ')' : ''))); });
          card.appendChild(d);
        }
        root.appendChild(card);
      });
    });
    return root;
  }

  function panelEvidence() {
    var root = h('div', 'cx-panel');
    root.appendChild(h('p', 'cx-muted', 'Κάθε τεκμήριο έχει προέλευση, συνθήκες και όρια. Ένα τεκμήριο δεν είναι «σωστό» ή «λάθος» από μόνο του· αποκτά σημασία σε σχέση με έναν συγκεκριμένο ισχυρισμό.'));
    var any = false;
    Object.keys(catalog.evidence).forEach(function (evId) {
      if (!hasEvidence(evId)) { return; }
      any = true;
      var def = catalog.evidence[evId];
      var card = h('div', 'cx-card');
      var head = h('div', 'cx-card-head');
      head.appendChild(h('strong', null, def.title));
      head.appendChild(h('span', 'cx-tag', def.type));
      card.appendChild(head);
      var rows = [['Προέλευση', def.origin], ['Συνθήκες', def.conditions]];
      if (evidenceNote(evId)) { rows.push(['Αποτέλεσμα', evidenceNote(evId)]); }
      rows.push(['Όρια', def.limits]);
      rows.forEach(function (row) {
        var p = h('p', 'cx-row');
        p.appendChild(h('span', 'cx-label', row[0] + ': '));
        p.appendChild(document.createTextNode(row[1]));
        card.appendChild(p);
      });
      root.appendChild(card);
    });
    if (!any) { root.appendChild(emptyNote('Δεν έχεις συλλέξει ακόμη τεκμήρια. Εξέτασε τα αντικείμενα του Γραφείου και του Εργαστηρίου.')); }
    return root;
  }

  function panelTools() {
    var root = h('div', 'cx-panel');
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
    var root = h('div', 'cx-panel');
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

  var PANELS = {
    journal: ['Ερευνητικό Ημερολόγιο', panelJournal],
    evidence: ['Τεκμήρια', panelEvidence],
    tools: ['Εργαλεία', panelTools],
    log: ['Καταγραφή Ενεργειών', panelLog]
  };
  function openPanel(name) {
    var p = PANELS[name];
    if (!p) { throw new Error('Άγνωστο panel: ' + name); }
    clearFresh(name);
    openDialog(p[0], p[1]());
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
    openPanel: openPanel
  };
}());

/* <<codexName>>: εμφανίζει το ψευδώνυμο ως απλό κείμενο (χωρίς HTML και χωρίς wiki markup). */
Macro.add('codexName', {
  handler: function () {
    this.output.appendChild(document.createTextNode(setup.Codex.displayName()));
  }
});
