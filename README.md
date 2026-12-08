# The Episteme Codex

Διαδραστική εκπαιδευτική περιπέτεια (Twine 2 / SugarCube 2) για την 3η Γραπτή Εργασία ΨΑΕ64.
Το παιχνίδι τρέχει ως στατική σελίδα (`index.html`) μέσω GitHub Pages.

## Δομή

| Διαδρομή | Τι είναι |
|---|---|
| `index.html` | Το έτοιμο παιχνίδι (παράγεται από το `src/`, δεν το επεξεργαζόμαστε με το χέρι) |
| `src/passages/*.tw` | Ένα αρχείο ανά passage του Twine (πηγή αλήθειας) |
| `src/story.css` | Stylesheet της ιστορίας |
| `src/js/*.js` | Script της ιστορίας, σε μέρη που ενώνονται με αλφαβητική σειρά: `00_core` (κατάλογος, state, API), `10_ui` (κοινά εργαλεία διεπαφής, σύρσιμο), `20_case1` (Ερευνητικό Σημείωμα), `30_tower` (καμπαναριό), `35_docs` (επιστολή με βουλοκέρι, σημειωματάριο, καρφιτσώματα), `40_night` (νυχτερινό εργαστήριο), `45_medici` (πίνακας Μεδίκειων άστρων), `90_misc` (προσβασιμότητα pins, κουμπιά sidebar, ένδειξη «νέο», αποθήκευση κατάστασης για Save/Load και ανανέωση σελίδας) |
| `src/passages.json` | Μεταδεδομένα passages (pid, θέση στον καμβά του Twine, tags) |
| `src/storydata.attrs` | Ρυθμίσεις ιστορίας (format, έκδοση, startnode) |
| `template/shell.html` | Το περίβλημα HTML του SugarCube (δεν αλλάζει) |
| `build.py` | Χτίζει το `index.html` από το `src/` |
| `extract.py` | Μονοδρομική εξαγωγή ενός δημοσιευμένου Twine HTML σε `src/` (χρειάστηκε μία φορά) |
| `tests/playthrough.js` | Αυτόματο τεστ (Playwright): παίζει τον Φάκελο Ι σε desktop και κινητό |
| `images/` | Εικόνες |

## Ροή εργασίας

1. Οι αλλαγές γίνονται στο `src/`.
2. `python build.py index.html` ξαναχτίζει το παιχνίδι (θέλει μόνο Python 3, χωρίς πακέτα).
3. `node tests/playthrough.js index.html desktop` (και `mobile`) τρέχει τα τεστ.
4. Commit και push → GitHub Pages.

**Προσοχή:** μην τρέχεις το `extract.py` πάνω σε ήδη επεξεργασμένο `src/`, γιατί το ξαναγράφει από το HTML που δίνεις.

Το `index.html` μπορεί ακόμα να ανοίξει στο Twine (Library → Import), αλλά από εδώ και πέρα
το `src/` είναι η πηγή αλήθειας. Αν αλλάξεις κάτι στο Twine, πρέπει να περαστεί και στο `src/`.

## Πυρήνας Codex (`setup.Codex`)

| Κλήση | Τι κάνει |
|---|---|
| `collect(evId)` | Προσθέτει τεκμήριο και καταγράφει την ενέργεια (μία φορά) |
| `hasEvidence(evId)` | Έλεγχος αν το τεκμήριο έχει συλλεχθεί |
| `grantTool(toolId)` / `hasTool(toolId)` | Παραχώρηση και έλεγχος εργαλείου |
| `logActivity(caseId, id, category, text, repeatable)` | Εγγραφή στο Activity Log (μία φορά ανά `id`, εκτός αν `repeatable`) |
| `did(id)` | Έλεγχος αν έχει καταγραφεί ένα ορόσημο |
| `recordEntry(caseId, type, text, id, extra)` | Καταγραφή στο Ημερολόγιο· ίδιο `id` = νέα έκδοση, οι παλιές μένουν· το `extra` προσθέτει πεδία (π.χ. `choice`, `reason`) |
| `latest(caseId, type, id)` | Τελευταία έκδοση μιας καταγραφής ή `null` |
| `openPanel('journal' \| 'evidence' \| 'tools' \| 'log')` | Ανοίγει το αντίστοιχο panel |

Νέα τεκμήρια και εργαλεία προστίθενται μόνο στο `catalog` του `src/js/00_core.js`.

## Κοινά εργαλεία διεπαφής και καμπαναριό

| Κλήση | Τι κάνει |
|---|---|
| `setup.UI.h(tag, cls, text)` | Δημιουργεί στοιχείο DOM με κείμενο ως text node (ασφαλές για κείμενο παίκτη) |
| `setup.UI.radioGroup`, `chosen`, `submitButton`, `error`, `svg` | Φόρμες και SVG χωρίς wiki markup |
| `setup.Tower.attempt(focus, reading, crack)` | Μία προσπάθεια στο καμπαναριό: γράφει παρατήρηση `o1` (νέα έκδοση) και, αν είναι έγκυρη, συλλέγει το `ev_c1_terrestrial` |
| `<<c1tower>>` | Σχεδιάζει τη δοκιμή (φακός, τροχός, φόρμα, σφραγισμένη καταγραφή) |

Οι παράμετροι της δοκιμής (σημείο εστίασης, ανοχή, σφραγισμένη καταγραφή, επιλογές) είναι στο `catalog.cases.case1.tower`.
