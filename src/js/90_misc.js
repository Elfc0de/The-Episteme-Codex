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
