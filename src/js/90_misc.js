/* Προσβασιμότητα: κάθε pin παίρνει το όνομά του από την ετικέτα του. */
jQuery(document).on(':passagedisplay', function () {
  jQuery('#passages .pin').each(function () {
    var label = jQuery(this).find('.pin-label').text();
    jQuery(this).find('button').attr('aria-label', label);
  });
});

/* Τα κουμπιά της sidebar (data-cx-panel) ανοίγουν τα panels· η ένδειξη «νέο» ξαναμπαίνει μετά από κάθε εμφάνιση passage. */
jQuery(document).on('click', '[data-cx-panel]', function () {
  setup.Codex.openPanel(this.getAttribute('data-cx-panel'));
});
jQuery(document).on(':passagedisplay', function () {
  setup.Codex.applyFresh();
  setTimeout(setup.Codex.applyFresh, 0);
});

/* Επιμονή κατάστασης μέσα στο passage.
   Το SugarCube αποθηκεύει (Save, session) το στιγμιότυπο που δημιουργήθηκε κατά την πλοήγηση. Οι αλλαγές που κάνουν οι χειριστές
   γεγονότων μέσα στο passage (καρφίτσωμα, νύχτες, δείκτες του πίνακα) δεν περιλαμβάνονται, άρα χάνονταν σε Save ή ανανέωση της σελίδας.
   Εδώ η τρέχουσα στιγμή δείχνει στις ενεργές μεταβλητές και η session ενημερώνεται μετά από κάθε ενέργεια του παίκτη.
   (Το ιστορικό έχει μία μόνο στιγμή και δεν υπάρχει Back/Undo, άρα δεν χάνεται κάτι από τον διαμοιρασμό του αντικειμένου.) */
setup.persist = (function () {
  'use strict';
  var timer = null, last = 0;
  function sync() {
    timer = null;
    last = Date.now();
    try {
      var cur = State.history[State.activeIndex];
      if (cur) { cur.variables = State.variables; }
      /* Το ιστορικό έχει μία στιγμή (Config.history.maxStates = 1), άρα η «delta» μορφή της session είναι η ίδια η στιγμή. */
      if (State.history.length === 1 && SugarCube.session && typeof SugarCube.session.set === 'function') {
        var m = State.marshalForSave(), saved = { index: m.index, delta: [m.history[0]] };
        if (m.expired) { saved.expired = m.expired; }
        SugarCube.session.set('state', saved);
      }
    } catch (e) { /* η επιμονή είναι βοηθητική: δεν πρέπει να σπάσει το παιχνίδι */ }
  }
  function soon() {
    if (timer !== null) { return; }
    var wait = Math.max(0, 250 - (Date.now() - last));
    timer = setTimeout(sync, wait);
  }
  /* Και ο ίδιος ο μηχανισμός αποθήκευσης παίρνει τις τρέχουσες μεταβλητές, ακόμη κι αν η ενέργεια έγινε μόλις τώρα. */
  Config.saves.onSave = function (save) {
    try {
      var i = save.state.index;
      if (save.state.history && save.state.history[i]) { save.state.history[i].variables = JSON.parse(JSON.stringify(State.variables)); }
    } catch (e) { /* αγνοείται */ }
  };
  jQuery(document).on(':passagedisplay', sync);
  jQuery(document).on('click change input pointerup keyup', '#passages', soon);
  return { sync: sync };
}());
