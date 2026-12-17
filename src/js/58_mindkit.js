/* 8g · MindKit (πρωτότυπο προς αξιολόγηση). Κοινή γνωστική γλώσσα του Disputatio και του Χάρτη αβεβαιότητας.
   · Δεν υπάρχει αυτόματη βαθμολόγηση, κλίμακα ευρύτητας ή «επίπεδο» ισχυρισμού. Ο Cremonini σχολιάζει το περιεχόμενο των επιλεγμένων τεκμηρίων.
   · Η κατάσταση «Στηρίζει τη θέση μου» δεν είναι η απλή επιλογή μιας κάρτας: απαιτεί (α) ο παίκτης να τη δηλώσει ως στήριξη σε ένα Disputatio
     και (β) το ίδιο το τεκμήριο να συγκλίνει προς τη θέση (σχέση `rel`, γραμμένη στα δεδομένα εδώ και ελεγμένη στα tests).
   · Κατάσταση: $codex.cases.case1.mind (lazy, v:1). Παλιά saves χωρίς mind διαβάζονται ως «Ελέγχθηκε / Ανεξέταστο», χωρίς κανένα «Στηρίζει».
   · Δεν αλλάζει καμία πύλη του παιχνιδιού (55_discovery.js, 56_eight_e.js, 57_eight_f.js παραμένουν ως έχουν). */
setup.MindKit = (function () {
  'use strict';
  var C = setup.Codex, h = setup.UI.h;
  var ROUND_IDS = ['O1', 'O2', 'O3'];
  var ROLE = { support: 'Στηρίζει τη θέση μου', limit: 'Δείχνει όριο ή πρόβλημα' };
  var STATE_LABEL = { supports: 'Στηρίζει τη θέση μου', checked: 'Ελέγχθηκε', open: 'Ανεξέταστο', unsim: 'Δεν προσομοιώθηκε' };
  var KIND_LABEL = { converge: 'Συγκλίνει με', diverge: 'Διαφέρει από', complement: 'Συμπληρώνει' };

  /* ───────── Δεδομένα: τεκμήρια ─────────
     rel: converge = δείχνει προς τη θέση του γύρου · depends = δείχνει εξάρτηση ή όριο ως προς τη θέση · context = πλαισιώνει το ερώτημα, δεν το απαντά.
     limit: αν ο κατάλογος (00_core.js) έχει δικό του `limits`, χρησιμοποιείται αυτό· εδώ υπάρχει μόνο για τα τεκμήρια του Testimonium, που δεν έχουν. */
  var CARDS = {
    ev_c1_terrestrial: { slot: 'day', round: 'O1', rel: 'converge',
      says: 'Σε φως ημέρας, η καταγραφή του οργάνου συμφωνεί με τη μαρτυρία του βοηθού, που είδε τον ίδιο στόχο από κοντά.',
      limit: 'Αφορά έναν επίγειο στόχο, σε φως ημέρας. Δεν λέει τι γίνεται τη νύχτα ούτε πάνω στον ίδιο τον ουρανό.',
      why: 'Ο Cremonini αμφισβητεί ότι το γυαλί αποδίδει πιστά ό,τι βλέπεις. Για να το ελέγξεις χρειάζεσαι ένα αντικείμενο που μπορεί να ελεγχθεί και με άλλον τρόπο: έναν επίγειο στόχο και έναν βοηθό που τον βλέπει από κοντά.',
      pr: ['Βαθμονόμηση', 'Ένα όργανο ελέγχεται συγκρίνοντάς το με κάτι που μπορούμε να ελέγξουμε και με άλλον τρόπο, πριν το χρησιμοποιήσουμε εκεί που δεν μπορούμε.'] },
    ev_c1_lantern: { slot: 'night', round: 'O1', rel: 'depends',
      says: 'Τη νύχτα, η καταγραφή του οργάνου και η μαρτυρία του βοηθού για τον φανό δεν συμφωνούν: στην καταγραφή του οργάνου υπάρχουν δύο επιπλέον αμυδρά, μαλακά σημεία.',
      gap: 'Η συμφωνία που βρήκες σε φως ημέρας δεν μεταφέρεται αυτόματα στη νύχτα. Εδώ ο ίδιος τρόπος ελέγχου δείχνει διαφορά ανάμεσα στο όργανο και στη μαρτυρία.',
      limit: 'Αφορά έναν φανό, τη νύχτα. Δείχνει ότι υπάρχει ασυμφωνία, όχι πώς προκύπτει ούτε αν το ίδιο συμβαίνει στον ουρανό.',
      why: 'Η συμφωνία σε μία συνθήκη δεν σημαίνει ότι ισχύει και σε όλες. Τα άστρα φαίνονται τη νύχτα, άρα ο έλεγχος έπρεπε να γίνει και τότε.',
      pr: ['Εξάρτηση από τις συνθήκες', 'Η αξιοπιστία ενός οργάνου ισχύει για τις συνθήκες στις οποίες ελέγχθηκε· αλλού χρειάζεται νέος έλεγχος.'] },
    ev_c1_inconclusive: { slot: 'unclear', round: 'O1', rel: 'context',
      says: 'Η σύγκριση με τη μαρτυρία του βοηθού δεν κατέληξε: η καταγραφή δεν ήταν αρκετά ευκρινής ή ο στόχος κινούνταν.',
      gap: 'Μια σύγκριση που δεν καταλήγει δεν στηρίζει ούτε αποδυναμώνει τη θέση σου. Δείχνει πόσο εύκολα ένας έλεγχος μένει ανοιχτός.',
      limit: 'Δεν δείχνει τίποτα για το αν το όργανο αποδίδει πιστά ή όχι.',
      why: 'Όχι κάθε έλεγχος καταλήγει. Όταν η καταγραφή δεν είναι ευκρινής ή ο στόχος κινείται, η σύγκριση δεν λέει κάτι σαφές, και αυτό είναι πληροφορία για τον ίδιο τον έλεγχο.',
      pr: ['Ασαφής έλεγχος', 'Ένας έλεγχος που δεν καταλήγει δεν μετρά ούτε υπέρ ούτε κατά· δείχνει τα όρια της σύγκρισης.'] },
    ev_c1_concord: { slot: 'concord', round: 'O2', rel: 'context',
      says: 'Στην υπέρθεση των δύο καταγραφών του Δία, τέσσερα σημεία συμπίπτουν και δύο όχι.',
      gap: 'Η διαφορά ανάμεσα στις δύο καταγραφές είναι η αφετηρία του ερωτήματος. Δεν εξηγεί από μόνη της γιατί υπάρχει.',
      why: 'Πριν ρωτήσεις από πού προέρχονται τα σημεία, χρειάζεται να δεις ακριβώς πού οι δύο καταγραφές συμφωνούν και πού όχι.',
      pr: ['Η ασυμφωνία ως αφετηρία', 'Δύο καταγραφές που διαφέρουν δεν δίνουν εξήγηση· θέτουν ένα ερώτημα που πρέπει να ελεγχθεί.'] },
    ev_c1_rotation: { slot: 'rotation', round: 'O2', rel: 'depends',
      says: 'Όταν περιστρέφεται ο σωλήνας, τα επιλεγμένα σημεία μετατοπίζονται στο πεδίο.',
      gap: 'Ό,τι μετατοπίζεται με την περιστροφή του σωλήνα εξαρτάται από τον προσανατολισμό του οργάνου. Για αυτά τα σημεία, το όργανο συμμετέχει σε ό,τι βλέπεις.',
      why: 'Αν ένα σημείο προέρχεται από το γυαλί, θα ακολουθεί τον σωλήνα όταν τον περιστρέψεις. Η περιστροφή ξεχωρίζει ό,τι εξαρτάται από τον προσανατολισμό του οργάνου.',
      pr: ['Εξάρτηση από το όργανο', 'Αν αλλάξουμε μια συνθήκη του οργάνου και κάτι αλλάζει μαζί της, αυτό εξαρτάται από το όργανο.'] },
    ev_c1_jupiter_roll: { slot: 'roll', round: 'O2', rel: 'converge',
      says: 'Σε δύο καταγραφές με διαφορετική περιστροφή του σωλήνα, τέσσερα σημεία διατηρούν τη θέση τους στο πεδίο του Δία.',
      why: 'Το συμπληρωματικό ερώτημα: ποια σημεία μένουν στη θέση τους όταν αλλάζει ο προσανατολισμός. Όσα μένουν δεν εξαρτώνται από αυτή τη μεταβολή.',
      pr: ['Αναλλοίωτο ως προς τη συνθήκη', 'Ό,τι παραμένει ίδιο όταν αλλάζουμε μια συνθήκη του οργάνου δεν εξαρτάται από αυτή τη συνθήκη.'] },
    ev_c1_lens: { slot: 'lens', round: 'O2', rel: 'depends',
      says: 'Όταν αλλάζει ο φακός, με ίδιο πεδίο, παρατηρητή και προσανατολισμό, αλλάζει η ορατότητα ορισμένων σημείων.',
      gap: 'Αυτό που φαίνεται εξαρτάται κατά κάποιο τρόπο από το όργανο. Ότι ένα σημείο εμφανίζεται ή χάνεται με τον φακό δεν λέει από μόνο του από πού προέρχεται.',
      why: 'Αν το γυαλί παίζει ρόλο στην εικόνα, ένας διαφορετικός φακός θα μεταβάλει αυτό που φαίνεται. Η δοκιμή ξεχωρίζει τι αλλάζει με το μέσο.',
      pr: ['Εναλλαγή μέσου', 'Αλλάζουμε το μέσο (εδώ τον φακό) και παρατηρούμε τι αλλάζει στην εικόνα.'] },
    ev_c1_observer: { slot: 'observer', round: 'O2', rel: 'context',
      says: 'Δύο παρατηρητές, με το ίδιο όργανο και στις ίδιες συνθήκες, καταγράφουν συμβατά αποτελέσματα.',
      gap: 'Η συμφωνία δύο ανθρώπων δείχνει ότι η εικόνα δεν είναι ιδιοσυγκρασία ενός παρατηρητή. Δεν απαντά αν φταίει το γυαλί, γιατί το ίδιο γυαλί υπάρχει και στους δύο.',
      why: 'Η εικόνα που βλέπεις μπορεί να εξαρτάται από σένα. Ένας δεύτερος παρατηρητής με το ίδιο όργανο ελέγχει τον παρατηρητή.',
      pr: ['Δεύτερος παρατηρητής', 'Η συμφωνία δύο παρατηρητών ελέγχει τον παρατηρητή· δεν ελέγχει το μέσο που χρησιμοποιούν και οι δύο.'] },
    ev_c1_nights: { slot: 'nights', round: 'O3', rel: 'context',
      says: 'Σε δύο διαδοχικές νύχτες, με το ίδιο όργανο και τον ίδιο προσανατολισμό, ορισμένα σημεία αλλάζουν θέση και ορισμένα παραμένουν σταθερά.',
      gap: 'Οι δύο νύχτες δείχνουν ότι κάτι αλλάζει. Δεν δείχνουν ποιο πλαίσιο εξηγεί την αλλαγή. Είναι το ερώτημα, όχι η απάντηση.',
      why: 'Πριν εξηγήσεις μια μεταβολή πρέπει να έχεις καταγράψει τι ακριβώς αλλάζει και τι μένει σταθερό, στο ίδιο πλαίσιο.',
      pr: ['Σταθερότητα και αλλαγή στον χρόνο', 'Συγκρίνουμε διαδοχικές καταγραφές στο ίδιο πλαίσιο για να δούμε τι αλλάζει και τι μένει.'] },
    ev_c1_frame: { slot: 'frame', round: 'O3', rel: 'converge',
      says: 'Στις τέσσερις νύχτες που καταγράφηκαν, τα τέσσερα σημεία κινούνται μαζί με τον Δία.',
      why: 'Η ίδια μεταβολή περιγράφεται διαφορετικά ως προς διαφορετικά σημεία αναφοράς. Η σύγκριση δείχνει πώς κινούνται τα σημεία ως προς το μακρινό άστρο και ως προς τον Δία.',
      pr: ['Πλαίσιο αναφοράς', 'Μια κίνηση περιγράφεται ως προς κάποιο σημείο αναφοράς· αλλάζοντας πλαίσιο αλλάζει και η περιγραφή.'] },
    ev_c1_predict: { slot: 'predict', round: 'O3', rel: 'converge',
      says: function () {
        var note = C.evidenceNote('ev_c1_predict');
        return 'Η θέση της ομάδας των σημείων για μια νύχτα που δεν είχες καταγράψει προβλέφθηκε και σφραγίστηκε πριν ανοιχτεί η καταγραφή· μετά συγκρίθηκε με αυτήν. Τη σφραγισμένη νύχτα τα σημεία βρίσκονταν γύρω από τον Δία, όπως και στις τέσσερις νύχτες που είχες καταγράψει.' + (note ? ' Για τη δική σου πλάκα: ' + note : '');
      },
      why: 'Μια εξήγηση που προσαρμόζεται σε ό,τι έχεις ήδη δει είναι εύκολη. Δοκιμάζεται όταν δεσμεύεται σε πρόβλεψη για κάτι που δεν έχεις δει.',
      pr: ['Πρόβλεψη πριν από τον έλεγχο', 'Μια θέση δοκιμάζεται όταν δεσμεύεται πριν δει τα δεδομένα που θα την ελέγξουν.'] },
    ev_c1_medici: { slot: 'model', round: 'O3', rel: 'context',
      says: 'Συνέκρινες δύο μηχανισμούς του παλαιού πίνακα με τις καταγραφές του σημειωματαρίου.',
      gap: 'Δείχνει συμβατότητα ενός μοντέλου με τις καταγραφές. Δεν δείχνει ότι άλλα μοντέλα δεν θα ταίριαζαν εξίσου.',
      why: 'Μια εξήγηση χρειάζεται να συγκριθεί με τις καταγραφές και με ανταγωνιστικές εξηγήσεις.',
      pr: ['Συμβατότητα μοντέλου', 'Ένα μοντέλο που ταιριάζει με τις καταγραφές είναι συμβατό με αυτές· δεν είναι το μοναδικό που θα μπορούσε να ταιριάζει.'] }
  };

  /* ───────── Δεδομένα: γύροι του Disputatio ───────── */
  var ROUNDS = {
    O1: { n: 1, title: 'Ένσταση 1 · Το όργανο',
      quote: 'Ξέρεις καλά ότι ένα ίσιο ραβδί φαίνεται σπασμένο στο νερό και οι γυάλινοι φακοί παραμορφώνουν το φως.',
      thesis: 'Το όργανο αποδίδει πιστά αυτό που παρατηρεί.',
      pool: ['ev_c1_terrestrial', 'ev_c1_lantern', 'ev_c1_inconclusive'],
      ask: 'Μια ερώτηση μένει ανοιχτή: ό,τι ελέγχθηκε, ελέγχθηκε σε επίγειους στόχους και με το ίδιο όργανο. Πώς θα ελεγχόταν το όργανο πάνω στον ίδιο τον ουρανό, ή με ένα άλλο είδος οργάνου;' },
    O2: { n: 2, title: 'Ένσταση 2 · Η προέλευση των σημείων',
      quote: 'Πώς μπορείς να μου εγγυηθείς ότι αυτά τα έξι «φωτάκια» γύρω από τον Δία δεν είναι οφθαλμαπάτες του γυαλιού, αφού κανείς δεν μπορεί να ανέβει στον ουρανό να τα αγγίξει;',
      thesis: 'Τουλάχιστον ορισμένα από τα σημεία γύρω από τον Δία δεν προέρχονται από το γυαλί.',
      pool: ['ev_c1_concord', 'ev_c1_rotation', 'ev_c1_jupiter_roll', 'ev_c1_lens', 'ev_c1_observer'],
      ask: 'Μια ερώτηση μένει ανοιχτή: όσοι παρατηρούν εδώ μοιράζονται το ίδιο όργανο, παρόμοια εμπειρία και παρόμοιες προσδοκίες. Πόσο ανεξάρτητοι είναι τελικά οι παρατηρητές μεταξύ τους;' },
    O3: { n: 3, title: 'Ένσταση 3 · Η σχέση που εξηγεί τη μεταβολή',
      quote: 'Ας δεχτώ ότι τα σημεία δεν είναι του γυαλιού. Γιατί να μην είναι σταθερά άστρα, και ο Δίας απλώς να τα προσπερνά;',
      thesis: 'Τα σημεία κινούνται μαζί με τον Δία και δεν είναι σταθερά άστρα που ο Δίας προσπερνά.',
      pool: ['ev_c1_nights', 'ev_c1_frame', 'ev_c1_predict', 'ev_c1_medici'],
      ask: 'Μια ερώτηση μένει ανοιχτή: ακόμη κι αν δεχτούμε ότι τα σημεία ακολουθούν τον Δία, ποιες άλλες εξηγήσεις θα έδιναν την ίδια θέση για την ομάδα των σημείων;' }
  };

  /* ───────── Δεδομένα: θέσεις του Χάρτη ───────── */
  var GROUPS = {
    O1: 'Το μέσο · αποδίδει πιστά το όργανο;',
    O2: 'Η προέλευση · από το γυαλί ή από τον ουρανό;',
    O3: 'Η σχέση · ποια εξήγηση ταιριάζει στη μεταβολή;',
    U: 'Δεν προσομοιώθηκε εδώ'
  };
  var SLOTS = [
    { id: 'day', ev: 'ev_c1_terrestrial', group: 'O1' },
    { id: 'night', ev: 'ev_c1_lantern', group: 'O1' },
    { id: 'unclear', ev: 'ev_c1_inconclusive', group: 'O1', optional: true },
    { id: 'concord', ev: 'ev_c1_concord', group: 'O2' },
    { id: 'rotation', ev: 'ev_c1_rotation', group: 'O2' },
    { id: 'roll', ev: 'ev_c1_jupiter_roll', group: 'O2' },
    { id: 'lens', ev: 'ev_c1_lens', group: 'O2' },
    { id: 'observer', ev: 'ev_c1_observer', group: 'O2' },
    { id: 'nights', ev: 'ev_c1_nights', group: 'O3' },
    { id: 'frame', ev: 'ev_c1_frame', group: 'O3' },
    { id: 'predict', ev: 'ev_c1_predict', group: 'O3' },
    { id: 'model', ev: 'ev_c1_medici', group: 'O3', optional: true },
    { id: 'g_sky', unsim: true, group: 'U', sub: 'Όργανο, ουρανός και ερμηνεία', title: 'Έλεγχος πάνω στον ίδιο τον ουρανό',
      why: 'Όλοι οι έλεγχοι αξιοπιστίας έγιναν σε επίγειους στόχους. Όταν το αντικείμενο δεν προσεγγίζεται, δεν υπάρχει άμεση μαρτυρία με την οποία να το συγκρίνεις.',
      pr: ['Μεταφορά ενός ελέγχου σε άλλο πεδίο', 'Ο έλεγχος σε ένα πεδίο δεν μεταφέρεται αυτόματα σε άλλο.'] },
    { id: 'g_other', unsim: true, group: 'U', sub: 'Όργανο, ουρανός και ερμηνεία', title: 'Άλλο είδος οργάνου',
      why: 'Όλες οι καταγραφές έγιναν με το ίδιο όργανο. Ένα διαφορετικό όργανο θα είχε διαφορετικά σφάλματα, και η συμφωνία τους θα έλεγχε το μέσο.',
      pr: ['Ανεξάρτητα όργανα', 'Δύο όργανα με διαφορετική κατασκευή δεν έχουν τα ίδια σφάλματα· η συμφωνία τους ελέγχει το μέσο.'] },
    { id: 'g_alt', unsim: true, group: 'U', sub: 'Όργανο, ουρανός και ερμηνεία', title: 'Άλλες εξηγήσεις που δίνουν την ίδια θέση',
      why: 'Στο παιχνίδι ελέγχθηκε μία σχέση. Άλλες εξηγήσεις θα μπορούσαν να δώσουν την ίδια θέση για την ομάδα των σημείων.',
      pr: ['Εναλλακτικές εξηγήσεις', 'Μια πρόβλεψη που ταιριάζει δεν αποκλείει άλλες εξηγήσεις που θα έδιναν την ίδια πρόβλεψη.'] },
    { id: 'g_exp', unsim: true, group: 'U', sub: 'Παράγοντες του παρατηρητή', title: 'Εμπειρία του παρατηρητή',
      why: 'Ο ίδιος παρατηρητής βλέπει διαφορετικά όταν έχει εμπειρία ή εκπαίδευση. Στο παιχνίδι οι παρατηρητές είναι ισοδύναμοι.',
      pr: ['Ο παρατηρητής ως παράγοντας', 'Αυτό που καταγράφει ένας παρατηρητής εξαρτάται και από την ικανότητα και την εκπαίδευσή του.'] },
    { id: 'g_expect', unsim: true, group: 'U', sub: 'Παράγοντες του παρατηρητή', title: 'Κοινές προσδοκίες των παρατηρητών',
      why: 'Δύο παρατηρητές που περιμένουν το ίδιο πράγμα μπορεί να βλέπουν το ίδιο πράγμα ακριβώς γι\' αυτόν τον λόγο.',
      pr: ['Παρατήρηση και προσδοκία', 'Η συμφωνία παρατηρητών με κοινές προσδοκίες είναι λιγότερο ανεξάρτητη από όσο φαίνεται.'] }
  ];
  var SLOT = {}; SLOTS.forEach(function (s) { SLOT[s.id] = s; });
  var BY_EV = {}; SLOTS.forEach(function (s) { if (s.ev) { BY_EV[s.ev] = s; } });

  /* Σχέσεις ανάμεσα σε δύο τεκμήρια του ίδιου γύρου. Ουδέτερο κείμενο: χρησιμοποιείται και στον Χάρτη και στον λόγο του Cremonini. */
  var PAIRS = [
    { a: 'day', b: 'night', kind: 'diverge', text: 'Το ίδιο όργανο συμφωνεί με τη μαρτυρία σε φως ημέρας και διαφωνεί τη νύχτα. Το ερώτημα γίνεται «υπό ποιες συνθήκες;» και όχι «ναι ή όχι;».' },
    { a: 'day', b: 'unclear', kind: 'complement', text: 'Η συμφωνία της ημέρας και οι καταγραφές που δεν κατέληξαν δείχνουν ότι ένας έλεγχος μπορεί να συμφωνεί σε ένα μέρος και να μένει ανοιχτός σε άλλο.' },
    { a: 'night', b: 'unclear', kind: 'complement', text: 'Και τα δύο δείχνουν όρια του ελέγχου: το πρώτο όριο των συνθηκών, το δεύτερο όριο της ίδιας της σύγκρισης.' },
    { a: 'concord', b: 'rotation', kind: 'complement', text: 'Η μία δείχνει ότι δύο καταγραφές διαφέρουν· η άλλη ότι ορισμένα σημεία ακολουθούν τον σωλήνα. Το δεύτερο θα μπορούσε να εξηγεί το πρώτο, αλλά τα δύο τεκμήρια δεν το δείχνουν από μόνα τους.' },
    { a: 'concord', b: 'roll', kind: 'converge', text: 'Ο αριθμός τέσσερα εμφανίζεται δύο φορές με διαφορετικό τρόπο: τέσσερα σημεία που συμπίπτουν ανάμεσα σε δύο καταγραφές, τέσσερα που κρατούν τη θέση τους με την περιστροφή. Τα τεκμήρια δεν λένε αν είναι τα ίδια σημεία.' },
    { a: 'rotation', b: 'roll', kind: 'complement', text: 'Η περιστροφή δείχνει ποια σημεία ακολουθούν τον σωλήνα· η σταθερότητα δείχνει ότι τέσσερα δεν τον ακολουθούν. Μαζί ξεχωρίζουν ό,τι εξαρτάται από τον προσανατολισμό από ό,τι όχι.' },
    { a: 'rotation', b: 'lens', kind: 'complement', text: 'Η περιστροφή και η αλλαγή φακού μεταβάλλουν δύο διαφορετικά πράγματα στο όργανο. Μαζί δείχνουν ότι η εικόνα εξαρτάται από περισσότερες από μία συνθήκες του οργάνου.' },
    { a: 'roll', b: 'lens', kind: 'diverge', text: 'Η περιστροφή και ο φακός είναι δύο διαφορετικές μεταβολές του οργάνου: ό,τι δεν αλλάζει με τη μία μπορεί να αλλάζει με την άλλη.' },
    { a: 'roll', b: 'observer', kind: 'complement', text: 'Η σταθερότητα με την περιστροφή απαντά στο αν κάτι εξαρτάται από τον σωλήνα· η συμφωνία δύο παρατηρητών στο αν εξαρτάται από τον άνθρωπο. Είναι διαφορετικά ερωτήματα.' },
    { a: 'lens', b: 'observer', kind: 'complement', text: 'Ο φακός είναι μεταβολή του οργάνου, ο δεύτερος παρατηρητής μεταβολή του ανθρώπου. Κανένας από τους δύο ελέγχους δεν χρησιμοποιεί άλλο είδος οργάνου.' },
    { a: 'nights', b: 'frame', kind: 'complement', text: 'Οι δύο νύχτες δείχνουν ότι κάτι αλλάζει· οι τέσσερις νύχτες στο πλαίσιο του Δία δείχνουν πώς μπορεί να περιγραφεί η αλλαγή.' },
    { a: 'nights', b: 'predict', kind: 'complement', text: 'Οι δύο νύχτες δείχνουν τη μεταβολή· η πρόβλεψη ελέγχει αν μια περιγραφή της μεταβολής ισχύει και για νύχτα που δεν είχες δει.' },
    { a: 'frame', b: 'predict', kind: 'converge', text: 'Το πλαίσιο περιγράφει τις νύχτες που είχες δει· η πρόβλεψη το δοκιμάζει σε μια νύχτα που δεν είχες δει. Έχουν κοινό όριο: κανένα από τα δύο δεν δείχνει τι είναι τα σημεία.' }
  ];

  /* ───────── Κατάσταση ───────── */
  function cs() { return State.variables.codex.cases.case1; }
  function newRound() { return { step: 'choose', initial: null, final: null, revised: false }; }
  function fresh() { return { v: 1, done: false, rounds: { O1: newRound(), O2: newRound(), O3: newRound() } }; }
  function raw() { var c = cs(); return c && c.mind && c.mind.v === 1 && c.mind.rounds ? c.mind : null; }
  function peek() { return raw() || fresh(); }
  function mind() { var c = cs(); if (!raw()) { c.mind = fresh(); } return c.mind; }
  function save() { if (setup.persist) { setup.persist.sync(); } }
  function done() { var m = raw(); return !!(m && m.done); }
  /* Παλιό save: η αντιπαράθεση είχε γίνει με την προηγούμενη μορφή (δεν υπάρχει καταχωρισμένο Disputatio). */
  function legacy() { return !done() && C.did('a_c1_debate_calibrate'); }
  function mapAvailable() { return !!(setup.Discovery && setup.Discovery.ready()) || C.did('a_c1_completed'); }

  function selectionOf(rd) { var s = rd && (rd.final || rd.initial); return s && Array.isArray(s.cards) ? s.cards : []; }
  /* evidence id -> ρόλος που δήλωσε ο παίκτης στο τελευταίο (τελικό) αποτέλεσμα του γύρου, μόνο για γύρους που έχουν απαντηθεί */
  function usage() {
    var m = peek(), u = {};
    ROUND_IDS.forEach(function (r) {
      var rd = m.rounds[r]; if (!rd || rd.step === 'choose') { return; }
      selectionOf(rd).forEach(function (x) { u[x.id] = x.role; });
    });
    return u;
  }

  /* ───────── Κείμενα τεκμηρίων ───────── */
  function title(slot) { return slot.ev ? C.catalog.evidence[slot.ev].title : slot.title; }
  function cardTitle(id) { return C.catalog.evidence[id].title; }
  function saysOf(id) { var c = CARDS[id]; return typeof c.says === 'function' ? c.says() : c.says; }
  function limitOf(id) { return C.catalog.evidence[id].limits || CARDS[id].limit || ''; }
  function playerNote(id) { var n = C.hasEvidence(id) ? C.evidenceNote(id) : ''; return n.length > 280 ? n.slice(0, 277) + '…' : n; }
  function roleLabel(r) { return ROLE[r] || ''; }

  /* Κατάσταση θέσης: {state, role, mismatch}. state: supports | checked | open | unsim | hidden */
  function slotState(slot) {
    if (slot.unsim) { return { state: 'unsim' }; }
    if (!C.hasEvidence(slot.ev)) { return { state: slot.optional ? 'hidden' : 'open' }; }
    var role = usage()[slot.ev] || null, card = CARDS[slot.ev];
    if (role === 'support' && card.rel === 'converge') { return { state: 'supports', role: role }; }
    return { state: 'checked', role: role, mismatch: role === 'support' };
  }
  function pairsOf(slotId) {
    return PAIRS.filter(function (p) { return p.a === slotId || p.b === slotId; });
  }
  /* Σχέσεις μεταξύ δύο τεκμηρίων που ο παίκτης έχει όντως. */
  function ownedPairs(slotId) {
    return pairsOf(slotId).filter(function (p) {
      var other = SLOT[p.a === slotId ? p.b : p.a];
      return C.hasEvidence(other.ev);
    });
  }

  /* ───────── Αλλαγές μιας αναθεώρησης (από τη διαφορά τεκμηρίων/ρόλων, όχι από «είδη») ───────── */
  function changeLines(a, b) {
    var out = [];
    if (!a || !b) { return out; }
    var ia = {}, ib = {};
    a.cards.forEach(function (x) { ia[x.id] = x.role; });
    b.cards.forEach(function (x) { ib[x.id] = x.role; });
    var added = b.cards.filter(function (x) { return !(x.id in ia); }), removed = a.cards.filter(function (x) { return !(x.id in ib); });
    if (added.length) { out.push('Πρόσθεσες: ' + added.map(function (x) { return '«' + cardTitle(x.id) + '»'; }).join(', ') + '.'); }
    if (removed.length) { out.push('Αφαίρεσες: ' + removed.map(function (x) { return '«' + cardTitle(x.id) + '»'; }).join(', ') + '.'); }
    b.cards.forEach(function (x) {
      if ((x.id in ia) && ia[x.id] !== x.role) { out.push('Άλλαξες τον ρόλο του «' + cardTitle(x.id) + '»: από «' + ROLE[ia[x.id]] + '» σε «' + ROLE[x.role] + '».'); }
    });
    if ((a.sentence || '') !== (b.sentence || '')) { out.push('Άλλαξες τη διατύπωσή σου.'); }
    return out;
  }

  /* ───────── DOM: βοηθητικά ───────── */
  function labeled(cls, label, text) { var p = h('p', cls); p.appendChild(h('strong', 'mk-k', label + ' ')); p.appendChild(h('span', null, text)); return p; }

  /* ───────── Δελτίο: τι παρουσιάστηκε σε κάθε ένσταση (χωρίς κρίση) ───────── */
  function bulletin() {
    var m = peek(), root = h('div', 'mk-bulletin');
    ROUND_IDS.forEach(function (r) {
      var rd = m.rounds[r], R = ROUNDS[r];
      if (!rd || rd.step === 'choose' || !rd.initial) { return; }
      var box = h('div', 'mk-bul-round');
      box.appendChild(h('strong', 'mk-bul-title', R.title));
      box.appendChild(labeled('mk-line', 'Θέση:', R.thesis));
      var sel = selectionOf(rd);
      if (sel.length) {
        var ul = h('ul', 'mk-bul-cards');
        sel.forEach(function (x) { ul.appendChild(h('li', null, '«' + cardTitle(x.id) + '» · ' + roleLabel(x.role))); });
        box.appendChild(ul);
      } else { box.appendChild(h('p', 'mk-line', 'Δεν επιλέχθηκε τεκμήριο.')); }
      var sentence = (rd.final || rd.initial).sentence;
      if (sentence) { box.appendChild(labeled('mk-line', 'Διατύπωσή σου:', '«' + sentence + '»')); }
      if (rd.revised) { changeLines(rd.initial, rd.final).forEach(function (t) { box.appendChild(h('p', 'mk-line mk-change', t)); }); }
      root.appendChild(box);
    });
    if (!root.children.length) { root.appendChild(h('p', 'mk-line', 'Δεν έχει παρουσιαστεί ακόμη τίποτα στην αντιπαράθεση.')); }
    return root;
  }

  /* ───────── Χάρτης αβεβαιότητας ───────── */
  var maps = [];
  function refresh() {
    maps = maps.filter(function (m) { return m.root.isConnected !== false; });
    maps.forEach(function (m) { m.draw(); });
  }

  /* Σύνδεσμος Χάρτη -> Βιβλιοθήκη (ενότητα και παράγραφος της αρχής). Δεν εμφανίζεται μέσα στη συζήτηση. */
  function libLink(parent, label) {
    var b = setup.Scriptorium && setup.Scriptorium.principleLink ? setup.Scriptorium.principleLink(label) : null;
    if (b) { parent.appendChild(b); }
  }

  function slotCard(slot, st, guided) {
    var box = h('div', 'mk-tap'), t = title(slot);
    box.appendChild(h('strong', 'mk-tap-title', t));
    if (slot.unsim) {
      box.appendChild(h('p', 'mk-line mk-unsim-note', 'Δεν προσομοιώθηκε εδώ. Δεν ελέγχθηκε και δεν αποκλείστηκε: απλώς δεν υπάρχει στο παιχνίδι.'));
      box.appendChild(labeled('mk-line', 'Γιατί θα χρειαζόταν:', slot.why));
      box.appendChild(labeled('mk-line', 'Ποια αρχή:', slot.pr[0] + '. ' + slot.pr[1]));
      libLink(box, slot.pr[0]);
      return box;
    }
    var card = CARDS[slot.ev];
    if (st.state === 'open') {
      box.appendChild(h('p', 'mk-line', 'Δεν το εξέτασες. Η διαδρομή σου δεν ακυρώνεται· ο χάρτης δείχνει απλώς τι δεν εξετάστηκε.'));
      box.appendChild(labeled('mk-line', 'Γιατί θα χρειαζόταν:', card.why));
      box.appendChild(labeled('mk-line', 'Ποια αρχή:', card.pr[0] + '. ' + card.pr[1]));
      libLink(box, card.pr[0]);
      return box;
    }
    var mine = playerNote(slot.ev);
    if (mine) { box.appendChild(labeled('mk-line', 'Η δική σου καταγραφή:', mine)); }
    if(!guided){
    box.appendChild(labeled('mk-line', 'Τι δείχνει:', saysOf(slot.ev)));
    box.appendChild(labeled('mk-line', 'Τι δεν δείχνει:', limitOf(slot.ev)));
    box.appendChild(labeled('mk-line', 'Γιατί χρειαζόταν:', card.why));
    box.appendChild(labeled('mk-line', 'Ποια αρχή:', card.pr[0] + '. ' + card.pr[1]));
    }else{box.appendChild(h('p','mk-line',card.pr[1]));}
    if(!guided){libLink(box, card.pr[0]);}
    if (st.state === 'supports') {
      box.appendChild(h('p', 'mk-line mk-use', 'Στη συζήτηση το δήλωσες ως στήριξη της θέσης σου, και το ίδιο το τεκμήριο συγκλίνει προς αυτή.'));
    } else if (st.role === 'limit') {
      box.appendChild(h('p', 'mk-line mk-use', 'Στη συζήτηση το χρησιμοποίησες ως όριο ή πρόβλημα.'));
    } else if (st.mismatch) {
      box.appendChild(h('p', 'mk-line mk-use', 'Στη συζήτηση το δήλωσες ως στήριξη. Δεν μετρά ως στήριξη της θέσης: ' + card.gap));
    } else {
      box.appendChild(h('p', 'mk-line mk-use', 'Το έχεις ελέγξει. Δεν έχει χρησιμοποιηθεί ακόμη ως στήριξη σε κάποια ένσταση.'));
    }
    ownedPairs(slot.id).forEach(function (p) {
      var other = SLOT[p.a === slot.id ? p.b : p.a];
      box.appendChild(labeled('mk-line mk-rel', KIND_LABEL[p.kind] + ' «' + title(other) + '»:', p.text));
    });
    return box;
  }

  function mapPanel(opts) {
    opts = opts || {};
    var root = h('details', 'mk-map'); root.open = !!opts.open;
    root.appendChild(h('summary', 'mk-map-sum', 'Χάρτης αβεβαιότητας'));
    var body = h('div', 'mk-map-body'); root.appendChild(body);
    var openId = null, guideIndex = -1;
    function guide(){
      var holder=h('section','ep-reading'), keys=['Μέσο','Προέλευση','Ερμηνεία'];
      body.appendChild(holder);
      function move(to){
        guideIndex=to;draw();
        var target=body.querySelector(to<0?'.ep-begin':'.ep-topic');
        if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}
      }
      function control(parent,label,to,cls){
        var b=h('button',cls||'',label);b.type='button';if(cls==='ep-begin')b.setAttribute('aria-expanded','false');b.onclick=function(){move(to);};parent.appendChild(b);
      }
      if(guideIndex<0){control(holder,'Καθοδηγούμενος αναστοχασμός',0,'ep-begin');return;}
      var key=ROUND_IDS[guideIndex],topic=h('h3','ep-topic',(guideIndex+1)+' / 3 · '+keys[guideIndex]);
      topic.tabIndex=-1;holder.appendChild(topic);
      var nav=h('div','ep-steps');
      if(guideIndex>0)control(nav,'← Προηγούμενη ενότητα',guideIndex-1);
      if(guideIndex<2)control(nav,'Επόμενη ενότητα →',guideIndex+1);
      control(nav,'Ελεύθερη εξερεύνηση',-1,'ep-leave');holder.appendChild(nav);
      holder.appendChild(labeled('mk-line','Τι αμφισβητήθηκε;',ROUNDS[key].thesis));
      var owned=SLOTS.filter(function(s){return s.group===key&&s.ev&&C.hasEvidence(s.ev);});
      if(!owned.length){holder.appendChild(h('p','mk-line','Δεν υπάρχει καταγραφή σου σε αυτή την ενότητα.'));return;}
      function select(s){
        var card=CARDS[s.ev],st=slotState(s);
        fields.replaceChildren();
        choices.forEach(function(b,i){b.setAttribute('aria-pressed',String(owned[i]===s));});
        fields.appendChild(h('span','mk-badge mk-s-'+st.state,STATE_LABEL[st.state]));
        fields.appendChild(labeled('mk-line','Τι έδειξε ο έλεγχος;',saysOf(s.ev)));
        fields.appendChild(labeled('mk-line','Γιατί χρειάστηκε;',card.why));
        fields.appendChild(labeled('mk-line','Τι παραμένει αβέβαιο;',limitOf(s.ev)));
        fields.appendChild(labeled('mk-line','Γενικότερη αρχή',card.pr[0]));
        libLink(fields, card.pr[0]);
        var fold=h('details','ep-deeper');fold.appendChild(h('summary',null,'Η καταγραφή μου και οι συσχετίσεις της'));
        fold.appendChild(slotCard(s,st,true));fields.appendChild(fold);
      }
      var strip=h('div','ep-choices'),fields=h('div','ep-fields');
      fields.setAttribute('aria-live','polite');holder.appendChild(strip);holder.appendChild(fields);
      var choices=owned.map(function(s){var b=h('button',null,title(s));b.type='button';b.onclick=function(){select(s);};strip.appendChild(b);return b;});
      select(owned[0]);
    }
    if (setup.MindSpace) { setup.MindSpace.mount(root); }
    function draw() {
      body.replaceChildren();
      body.appendChild(h('p', 'mk-map-intro', 'Χώρος μελέτης · Άνοιξε όποιο σημείο θέλεις. Δεν χρειάζεται να φωτίσεις όλους τους κόμβους.'));
      var legend = h('p', 'mk-legend');
      ['supports', 'checked', 'open', 'unsim'].forEach(function (k) { legend.appendChild(h('span', 'mk-badge mk-s-' + k, ({supports:'◆ ',checked:'◇ ',open:'○ ',unsim:'▫ '})[k]+STATE_LABEL[k])); });
      body.appendChild(legend);
      if(mapAvailable()){guide();if(guideIndex>=0)return;}
      ['O1', 'O2', 'O3', 'U'].forEach(function (g) {
        var slots = SLOTS.filter(function (s) { return s.group === g && slotState(s).state !== 'hidden'; });
        if (!slots.length) { return; }
        var sec = h('section', 'mk-group' + (g === 'U' ? ' mk-group-unsim' : ''));
        sec.appendChild(h('h3', 'mk-group-title', GROUPS[g]));
        var lastSub = null;
        slots.forEach(function (s) {
          if (s.sub && s.sub !== lastSub) { sec.appendChild(h('p', 'mk-sub', s.sub)); lastSub = s.sub; }
          var st = slotState(s), b = h('button', 'mk-slot mk-s-' + st.state);
          b.type = 'button'; b.setAttribute('aria-expanded', String(openId === s.id));
          b.appendChild(h('span', 'mk-slot-name', title(s)));
          b.appendChild(h('span', 'mk-badge mk-s-' + st.state, STATE_LABEL[st.state]));
          if (st.role === 'limit') { b.appendChild(h('span', 'mk-tag', 'ως όριο')); }
          b.setAttribute('data-slot', s.id);
          b.onclick = function () {
            openId = openId === s.id ? null : s.id;
            draw();
            if (setup.MindSpace) {
              var active = body.querySelector('[data-slot="' + s.id + '"]');
              setup.MindSpace.focus(active, true);
              if (openId && active) {
                var rect = active.getBoundingClientRect(), detail = active.nextElementSibling;
                if (detail && (rect.top < 0 || detail.getBoundingClientRect().bottom > window.innerHeight || active.closest('.ec10-register'))) {
                  active.scrollIntoView({block:'start',inline:'nearest'});
                }
              }
            }
          };
          sec.appendChild(b);
          if (openId === s.id) { sec.appendChild(slotCard(s, st)); }
        });
        body.appendChild(sec);
      });
      if (setup.MindSpace) { setup.MindSpace.map(body, openId); }
    }
    draw();
    maps.push({ root: root, draw: draw });
    return root;
  }

  Macro.add('c1mindmap', {
    handler: function () {
      if (!mapAvailable()) { return; }
      this.output.appendChild(mapPanel({ open: this.args[0] === 'open' }));
    }
  });
  Macro.add('c1bulletin', {
    handler: function () { this.output.appendChild(bulletin()); }
  });

  return {
    ROUND_IDS: ROUND_IDS, ROLE: ROLE, STATE_LABEL: STATE_LABEL, CARDS: CARDS, ROUNDS: ROUNDS, SLOTS: SLOTS, PAIRS: PAIRS, GROUPS: GROUPS, SLOT: SLOT, BY_EV: BY_EV,
    peek: peek, mind: mind, save: save, done: done, legacy: legacy, mapAvailable: mapAvailable, selectionOf: selectionOf, usage: usage,
    cardTitle: cardTitle, saysOf: saysOf, limitOf: limitOf, roleLabel: roleLabel, slotState: slotState, ownedPairs: ownedPairs, changeLines: changeLines,
    labeled: labeled, bulletin: bulletin, mapPanel: mapPanel, refresh: refresh, newRound: newRound
  };
}());
