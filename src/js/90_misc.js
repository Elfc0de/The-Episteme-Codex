/* Προσβασιμότητα: κάθε pin παίρνει το όνομά του από την ετικέτα του. */
jQuery(document).on(':passagedisplay', function () {
  jQuery('#passages .pin').each(function () {
    var label = jQuery(this).find('.pin-label').text();
    jQuery(this).find('button').attr('aria-label', label);
  });
});
