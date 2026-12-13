// Αυτοματοποιημένο playthrough του Φακέλου Ι. Χρήση: node playthrough.js <index.html> <viewport: desktop|mobile> [screenshotDir]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const file = path.resolve(process.argv[2]);
const mode = process.argv[3] || 'desktop';
const shotDir = process.argv[4];
const viewport = mode === 'mobile' ? { width: 390, height: 844 } : { width: 1280, height: 800 };
const results = [];
const check = (name, ok, extra) => { results.push({ name, ok: !!ok, extra }); };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport, hasTouch: mode === 'mobile', isMobile: mode === 'mobile' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route(/fonts\.googleapis|fonts\.gstatic|youtube/, r => r.abort());
  await page.goto('file://' + file);
  await page.waitForSelector('#passages .passage', { timeout: 15000 });
  const pname = () => page.evaluate(() => SugarCube.State.passage);
  const vars = () => page.evaluate(() => JSON.parse(JSON.stringify(SugarCube.State.variables)));
  const text = () => page.locator('#passages').evaluate(e => e.textContent);
  const shot = async n => { if (shotDir) { fs.mkdirSync(shotDir, { recursive: true }); await page.screenshot({ path: path.join(shotDir, `${mode}_${n}.png`) }); } };
  const clickLink = async (txt) => { await page.locator('#passages a', { hasText: txt }).first().click(); await page.waitForTimeout(150); };
  const closeDialog = async () => { await page.locator('#ui-dialog-close').click(); await page.waitForTimeout(200); };
  const dialogText = () => page.locator('#ui-dialog-body').evaluate(e => e.textContent);
  const openSidebar = async () => { if (await page.locator('#ui-bar.stowed').count()) { await page.locator('#ui-bar-toggle').click(); await page.waitForTimeout(300); } };
  const openPanel = async label => { await openSidebar(); await page.locator('#ui-bar button', { hasText: label }).click(); await page.waitForTimeout(250); };
  let t;

  check('Start φορτώνει', (await pname()) === 'Start');
  await shot('01_start');
  await page.locator('#passages input[type=text]').first().fill('Δοκιμή <b>x</b>');
  await page.locator('#passages button', { hasText: 'Κατάλαβα' }).click(); await page.waitForTimeout(200);
  check('Ψευδώνυμο και δήλωση διαφάνειας αποθηκεύονται', (await vars()).codex.profile.alias === 'Δοκιμή <b>x</b>' && (await vars()).codex.profile.transparencyAccepted === true);
  check('Hub', (await pname()) === 'Hub');
  await shot('02_hub');
  await clickLink('Γαλιλαίος: Αυθεντία vs Παρατήρηση');
  check('Νέα είσοδος: Case1_Atlas', (await pname()) === 'Case1_Atlas');
  await page.locator('.atlas-range').focus();
  await page.keyboard.press('End');
  check('Περιστροφή με πληκτρολόγιο', (await vars()).codex.cases.case1.atlas.angle === 360);
  await page.locator('.atlas-choices button', { hasText: 'Δίας' }).click();
  await page.locator('.atlas-primary', { hasText: 'Εξέτασε την καταγραφή' }).click();
  await page.locator('.atlas-primary', { hasText: 'Τοποθέτησε τον αναλυτικό φακό' }).click();
  check('Έξι σημεία και μία καταγραφή, χωρίς νέο τεκμήριο', (await vars()).codex.activityLog.filter(e => e.id === 'a_c1_atlas_reveal').length === 1 && (await vars()).codex.cases.case1.evidence.length === 0 && await page.locator('.atlas-table tbody tr').count() === 6);
  await page.locator('.atlas-quiet').click(); await page.waitForTimeout(150);
  check('Case1_Desk', (await pname()) === 'Case1_Desk');
  check('Τα pins είναι κουμπιά με όνομα (aria-label)', (await page.locator('.pin button[aria-label]').count()) === 2 && (await page.locator('.pin button').first().getAttribute('aria-label')) === 'Επιστολή C. Cremonini' && (await page.locator('.pin a').count()) === 0);
  // ===== Επιστολή με βουλοκέρι, σημειωματάριο, καρφιτσώματα, toast (Increment 3c) =====
  const stowBar = async () => { if (!(await page.locator('#ui-bar.stowed').count())) { await page.locator('#ui-bar-toggle').click(); await page.waitForTimeout(300); } };
  const pinnedIds = async () => (await vars()).codex.cases.case1.journal.notes.map(n => n.id);
  const logIds = async () => (await vars()).codex.activityLog.map(e => e.id);
  const twistSeal = async (toDeg, steps) => {
    await page.locator('.dc-seal-hit').scrollIntoViewIfNeeded();
    const b = await page.locator('.dc-seal-hit').boundingBox();
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width / 2 * 0.6;
    await page.mouse.move(cx + r, cy); await page.mouse.down();
    for (let i = 1; i <= steps; i++) { const a = (toDeg * i / steps) * Math.PI / 180; await page.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    await page.mouse.up(); await page.waitForTimeout(100);
  };
  await stowBar();
  await shot('03_desk');
  await page.evaluate(() => SugarCube.Save.slots.save(3));

  // (α) Σπάσιμο με κουμπί, πληκτρολόγιο, καρφιτσώματα και όριο
  await page.locator('.pin button', { hasText: '✉️' }).focus();
  await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  check('Η επιστολή ανοίγει ως passage (πληκτρολόγιο) και είναι σφραγισμένη', (await pname()) === 'Case1_Letter' && (await page.locator('.dc-seal-hit').count()) === 1 && (await page.locator('.dc-seg').count()) === 0);
  check('Σφραγισμένη επιστολή: ούτε το κείμενο ούτε το τεκμήριο', !/οφθαλμαπάτες/.test(await text()) && !(await vars()).codex.cases.case1.evidence.includes('ev_c1_letter') && !(await logIds()).includes('a_c1_letter_open'));
  check('Η σφραγίδα έχει περιγραφή και εναλλακτικό κουμπί', /Σφραγισμένη επιστολή/.test(await page.locator('.dc-letter-art').getAttribute('aria-label')) && (await page.locator('.dc-go', { hasText: 'Σπάσε το βουλοκέρι' }).count()) === 1);
  await shot('03a_letter_sealed');
  await page.locator('.dc-go', { hasText: 'Σπάσε το βουλοκέρι' }).click(); await page.waitForTimeout(100);
  check('Σπάσιμο με κουμπί: τεκμήριο, μία εγγραφή καταγραφής και εικόνα σπασμένου κεριού', (await vars()).codex.cases.case1.evidence.includes('ev_c1_letter') && (await logIds()).filter(i => i === 'a_c1_letter_open').length === 1 && (await page.locator('.dc-letter-art.dc-broken').count()) === 1);
  check('Το toast ανακοινώνει το νέο τεκμήριο και τα Τεκμήρια δείχνουν «νέο»', /Νέο τεκμήριο/.test(await page.locator('#cx-toast').textContent()) && (await page.locator('#cx-toast').getAttribute('role')) === 'status' && (await page.locator('[data-cx-panel="evidence"].cx-fresh').count()) === 1 && /νέο/.test(await page.locator('[data-cx-panel="evidence"]').textContent()));
  await shot('03b_letter_breaking');
  await page.waitForTimeout(1100);
  check('Η επιστολή ανοίγει: 3 φράσεις με καρφίτσωμα, πρόκληση και ανταμοιβή', (await page.locator('.dc-seg').count()) === 3 && (await page.locator('.dc-pin').count()) === 3 && /Πρόκληση από τον Cremonini/.test(await text()) && /Ανταμοιβή/.test(await text()) && /οφθαλμαπάτες/.test(await text()));
  const pinBtn = i => page.locator('.dc-pin').nth(i);
  check('Τα κουμπιά καρφιτσώματος έχουν όνομα και κατάσταση', /Καρφίτσωμα στο Ημερολόγιο/.test(await pinBtn(0).getAttribute('aria-label')) && (await pinBtn(0).getAttribute('aria-pressed')) === 'false' && /Καρφιτσωμένες σημειώσεις: 0 από 5/.test(await text()));
  await pinBtn(0).click();
  check('Καρφίτσωμα: κατάσταση, επισήμανση, Journal, toast και «νέο» στο Ημερολόγιο', (await pinBtn(0).getAttribute('aria-pressed')) === 'true' && /Καρφιτσώθηκε/.test(await pinBtn(0).textContent()) && (await page.locator('.dc-seg.is-pinned').count()) === 1 && JSON.stringify(await pinnedIds()) === '["l_stick"]' && /1 από 5/.test(await page.locator('#cx-toast').textContent()) && (await page.locator('[data-cx-panel="journal"].cx-fresh').count()) === 1);
  await pinBtn(0).click();
  check('Ξεκαρφίτσωμα: η σημείωση φεύγει από το Ημερολόγιο', (await pinBtn(0).getAttribute('aria-pressed')) === 'false' && (await pinnedIds()).length === 0 && (await page.locator('.dc-seg.is-pinned').count()) === 0);
  for (const i of [0, 1, 2]) { await pinBtn(i).click(); }
  check('Τρεις φράσεις της επιστολής καρφιτσωμένες, μία εγγραφή καταγραφής για καθεμία', (await pinnedIds()).length === 3 && (await logIds()).filter(i => /^a_c1_pin_l_/.test(i)).length === 3);
  await shot('03c_letter_open');
  await page.locator('.dc-go', { hasText: 'Σημειωματάριο' }).click(); await page.waitForTimeout(350);
  check('Σημειωματάριο: ανοίγει, δίνει τεκμήριο και ο τίτλος δεν προδίδει ότι είναι δορυφόροι', (await pname()) === 'Case1_Notebook' && (await vars()).codex.cases.case1.evidence.includes('ev_c1_notes') && (await page.locator('.dc-seg').count()) === 4 && !/Δορυφόρων|δορυφόρων/.test(await text()) && /3 από 5/.test(await text()));
  check('Σημειωματάριο: οι υπάρχουσες σημειώσεις εμφανίζονται ως καρφιτσωμένες', (await page.locator('.dc-seg.is-pinned').count()) === 0 && (await pinnedIds()).length === 3);
  await pinBtn(0).click(); await pinBtn(1).click();
  check('Όριο 5: οι πέντε θέσεις γεμίζουν', (await pinnedIds()).length === 5 && /5 από 5/.test(await text()));
  await pinBtn(2).click({ force: true });   // το aria-disabled δεν μπλοκάρει το κλικ· εμφανίζει το μήνυμα
  check('Όριο 5: η έκτη δεν μπαίνει, εμφανίζεται μήνυμα και τα κουμπιά σημαίνονται aria-disabled', (await pinnedIds()).length === 5 && /χωράει 5 σημειώσεις/.test(await page.locator('.dc-msg').first().textContent()) && (await pinBtn(2).getAttribute('aria-disabled')) === 'true' && (await pinBtn(2).getAttribute('aria-pressed')) === 'false' && (await pinBtn(0).getAttribute('aria-disabled')) === 'false');
  await shot('03d_notebook_full');
  check('Καμία διπλή εγγραφή σε Activity Log για το ίδιο καρφίτσωμα', new Set((await logIds()).filter(i => /^a_c1_pin_/.test(i))).size === (await logIds()).filter(i => /^a_c1_pin_/.test(i)).length);
  await openPanel('Ημερολόγιο');
  t = await dialogText();
  check('Panel Ημερολόγιο: ενότητα καρφιτσωμένων σημειώσεων με πηγή, και σβήνει το «νέο»', /Καρφιτσωμένες σημειώσεις/.test(t) && /Επί επτά συνεχόμενες νύχτες/.test(t) && /\(Επιστολή Cremonini\)/.test(t) && (await page.locator('[data-cx-panel="journal"].cx-fresh').count()) === 0);
  await closeDialog();

  // (β) Επαναφορά πριν το άνοιγμα της επιστολής: δοκιμή με σύρσιμο της σφραγίδας
  await page.evaluate(() => { SugarCube.Save.slots.load(3); SugarCube.Engine.show(); }); await page.waitForTimeout(450);
  check('Επαναφορά: Γραφείο, η επιστολή ξανά σφραγισμένη, χωρίς σημειώσεις', (await pname()) === 'Case1_Desk' && !(await logIds()).includes('a_c1_letter_open') && (await pinnedIds()).length === 0 && !(await vars()).codex.cases.case1.evidence.includes('ev_c1_letter'));
  await stowBar();
  await page.locator('.pin button', { hasText: '✉️' }).click(); await page.waitForTimeout(300);
  await twistSeal(30, 6);
  check('Μικρή στροφή: το κερί δεν σπάει και η σφραγίδα επιστρέφει', !(await logIds()).includes('a_c1_letter_open') && (await page.locator('.dc-letter-art.dc-broken').count()) === 0 && /^rotate\(0(\.0)? /.test((await page.locator('.dc-seal-body').getAttribute('transform')) || 'rotate(0 '));
  await twistSeal(110, 14);
  check('Στροφή με σύρσιμο: το κερί σπάει (τεκμήριο και εγγραφή)', (await vars()).codex.cases.case1.evidence.includes('ev_c1_letter') && (await logIds()).filter(i => i === 'a_c1_letter_open').length === 1 && (await page.locator('.dc-letter-art.dc-broken').count()) === 1);
  await page.waitForTimeout(1100);
  check('Μετά το σύρσιμο η επιστολή ανοίγει και ο τίτλος παίρνει εστίαση', (await page.locator('.dc-seg').count()) === 3 && (await page.evaluate(() => document.activeElement && document.activeElement.tagName)) === 'H3');
  await pinBtn(1).click();     // l_illusion
  await page.locator('.dc-go', { hasText: 'Σημειωματάριο' }).click(); await page.waitForTimeout(300);
  await pinBtn(2).click();     // n_unknown
  check('Δύο σημειώσεις καρφιτσωμένες για την υπόθεση', JSON.stringify(await pinnedIds()) === '["l_illusion","n_unknown"]');
  await page.locator('.dc-go', { hasText: 'Πίσω στο Γραφείο' }).click(); await page.waitForTimeout(300);
  check('Επιστροφή στο Γραφείο από το έγγραφο', (await pname()) === 'Case1_Desk');
  let v = await vars();
  check('Τεκμήρια επιστολής και σημειωματαρίου', ['ev_c1_letter', 'ev_c1_notes'].every(id => v.codex.cases.case1.evidence.includes(id)));

  check('Το Γραφείο δείχνει την κατάσταση του σημειώματος', /Σημείωμα: υπόθεση: εκκρεμεί/.test(await text()));
  await clickLink('Τραπέζι Πειραμάτων');
  check('Case1_Table', (await pname()) === 'Case1_Table');
  check('Το Τραπέζι δεν έχει πλέον ορρέι', (await page.locator('.pin button', { hasText: '⚙️' }).count()) === 0 && !/Ορρέι/.test(await text()));
  await page.locator('.pin button', { hasText: '🔭' }).click();
  check('Η δοκιμή τηλεσκοπίου μπλοκάρεται χωρίς πρόβλεψη', /Πρώτα η πρόβλεψη|Πριν δοκιμάσεις/.test(await dialogText()) && !(await vars()).codex.cases.case1.evidence.includes('ev_c1_terrestrial'));
  await closeDialog();
  await page.locator('.pin button', { hasText: '🌙' }).click();
  check('Η νύχτα μπλοκάρεται πριν από τη δοκιμή του οργάνου', /Πριν στρέψεις το τηλεσκόπιο/.test(await dialogText()) && (await pname()) === 'Case1_Table');
  await closeDialog();

  // Ερευνητικό Σημείωμα: υπόθεση -> πρόβλεψη
  await clickLink('Ερευνητικό Σημείωμα');
  check('Case1_Hypothesis', (await pname()) === 'Case1_Hypothesis');
  check('Φόρμα υπόθεσης: 3 υποθέσεις και επιλογή στήριξης από τις δύο καρφιτσωμένες σημειώσεις', (await page.locator('.cx-workbench input[name="h"]').count()) === 3 && (await page.locator('.cx-workbench input[name="note"]').count()) === 3 && (await page.locator('.cx-workbench input[name="note"]:checked').getAttribute('value')) === 'none' && /Τι είναι τα φωτεινά σημεία/.test(await text()) && !/Κλείδωσε την πρόβλεψη/.test(await text()));
  await page.locator('.cx-submit').click(); await page.waitForTimeout(150);
  check('Υπόθεση χωρίς επιλογή δίνει μήνυμα σφάλματος', (await page.locator('.cx-error').count()) === 1 && !(await vars()).codex.cases.case1.journal.hypotheses.length);
  await page.locator('label.cx-option', { hasText: 'τεχνουργήματα του οργάνου (φακός' }).click();
  await page.locator('label.cx-option', { hasText: 'οφθαλμαπάτες του γυαλιού' }).click();
  await page.locator('input[name="reason"]').fill('Ο Cremonini έχει δίκιο ότι ο φακός παραμορφώνει <i>κάτι</i>');
  await page.locator('.cx-submit').click(); await page.waitForTimeout(250);
  let j = (await vars()).codex.cases.case1.journal;
  check('Υπόθεση καταγράφεται (έκδοση 1, με αιτιολόγηση)', j.hypotheses.length === 1 && j.hypotheses[0].choice === 'artifact' && j.hypotheses[0].rev === 1 && /παραμορφώνει/.test(j.hypotheses[0].reason));
  check('Η υπόθεση στηρίζεται στη σημείωση που διάλεξε ο παίκτης (και το Ημερολόγιο το δείχνει)', j.hypotheses[0].noteId === 'l_illusion' && /οφθαλμαπάτες/.test(j.hypotheses[0].noteText));
  check('Μήνυμα επιβεβαίωσης και φόρμα πρόβλεψης', /Η υπόθεσή σου καταγράφηκε/.test(await text()) && /Κλείδωσε την πρόβλεψη/.test(await text()));
  await page.locator('.cx-submit', { hasText: 'Κλείδωσε' }).click(); await page.waitForTimeout(150);
  check('Πρόβλεψη χωρίς επιλογή δεν καταγράφεται', !(await vars()).codex.cases.case1.journal.predictions.length);
  await page.locator('label.cx-option', { hasText: 'Ο βοηθός θα βρει από κοντά την ίδια λεπτομέρεια' }).click();
  await page.locator('.cx-submit', { hasText: 'Κλείδωσε' }).click(); await page.waitForTimeout(250);
  j = (await vars()).codex.cases.case1.journal;
  check('Πρόβλεψη κλειδώνει πριν τη δοκιμή', j.predictions.length === 1 && j.predictions[0].choice === 'match' && /κλειδωμένη/.test(await text()) && (await page.locator('.cx-workbench input[name="p"]').count()) === 0);
  await shot('04a_notes_prediction');

  // Δοκιμή στο καμπαναριό (Increment 3a)
  await clickLink('Τραπέζι Πειραμάτων');
  await page.locator('.pin button', { hasText: '🔭' }).click(); await page.waitForTimeout(250);
  check('Case1_Tower ανοίγει μετά την πρόβλεψη', (await pname()) === 'Case1_Tower');
  check('Καμπαναριό: φακός, ρυθμιστικό, τροχός και κλειστή σφραγισμένη καταγραφή', (await page.locator('.tw-lens').count()) === 1 && (await page.locator('#tw-focus').count()) === 1 && (await page.locator('.tw-wheel').count()) === 1 && /κλειστή/.test(await text()));
  check('Το ρυθμιστικό έχει ετικέτα και κείμενο τιμής', (await page.locator('label[for="tw-focus"]').count()) === 1 && /θολή/.test((await page.locator('#tw-focus').getAttribute('aria-valuetext')) || ''));
  check('Η σφραγισμένη καταγραφή δεν υπάρχει στο DOM πριν την καταγραφή', !/Βοηθός \(από κοντά\)/.test(await text()));
  const blurOf = () => page.locator('.tw-scene').evaluate(e => parseFloat((e.style.filter.match(/blur\(([\d.]+)px/) || [0, '0'])[1]));
  check('Αρχικά η εικόνα είναι θολή', (await blurOf()) >= 6);
  await shot('04_tower_blurry');
  // τροχός: σύρσιμο 90° δεξιόστροφα = +25 μονάδες
  await page.locator('.tw-gear-ref').scrollIntoViewIfNeeded();
  const ref = await page.locator('.tw-gear-ref').boundingBox();
  const cx = ref.x + ref.width / 2, cy = ref.y + ref.height / 2, rad = ref.width / 2 * 0.8;
  await page.mouse.move(cx + rad, cy); await page.mouse.down();
  for (let i = 1; i <= 9; i++) { const a = (i * 10) * Math.PI / 180; await page.mouse.move(cx + rad * Math.cos(a), cy + rad * Math.sin(a)); }
  await page.mouse.up();
  const afterDrag = Number(await page.locator('#tw-focus').inputValue());
  check('Ο τροχός (σύρσιμο) αλλάζει την εστίαση (~+25)', afterDrag >= 43 && afterDrag <= 47, afterDrag);
  // υποβολή χωρίς επιλογές
  await page.locator('.tw-form .cx-submit').click(); await page.waitForTimeout(150);
  check('Καταγραφή χωρίς επιλογές δίνει μήνυμα', (await page.locator('.tw-form .cx-error').count()) === 1 && !(await vars()).codex.cases.case1.journal.observations.length);
  // 1η προσπάθεια: θολή εικόνα
  await page.locator('.tw-form label.cx-option', { hasText: 'Δεν διακρίνω την επιγραφή' }).click();
  await page.locator('.tw-form label.cx-option', { hasText: 'Δεν διακρίνω ρωγμή' }).click();
  await page.locator('.tw-form .cx-submit').click(); await page.waitForTimeout(300);
  v = await vars();
  check('Θολή εικόνα: άνοιξε η σφραγισμένη καταγραφή, αλλά η δοκιμή δεν μετράει', /Βοηθός \(από κοντά\)/.test(await text()) && /δεν ήταν αρκετά καθαρή/.test(await text()) && !v.codex.cases.case1.evidence.includes('ev_c1_terrestrial') && v.codex.cases.case1.journal.observations.length === 1 && v.codex.cases.case1.journal.observations[0].valid === false);
  check('Ο πίνακας σύγκρισης έχει κεφαλίδες και ✔/✖ με κείμενο', (await page.locator('.tw-table th[scope="col"]').count()) === 4 && /✖ διαφέρουν/.test(await text()));
  check('Η αποτυχημένη προσπάθεια καταγράφεται στο Activity Log', v.codex.activityLog.some(e => e.id === 'a_c1_tower_try'));
  await shot('04_tower_fail_blur');
  await page.locator('.tw-result .cx-submit', { hasText: 'Νέα καταγραφή' }).click(); await page.waitForTimeout(250);
  check('Νέα καταγραφή: η φόρμα επανέρχεται και η εστίαση διατηρείται', (await page.locator('.tw-form').count()) === 1 && Number(await page.locator('#tw-focus').inputValue()) === afterDrag);
  // ρυθμιστικό με πληκτρολόγιο προς το σημείο καθαρής εικόνας
  await page.locator('#tw-focus').fill('62');
  check('Εστίαση 62: καθαρή εικόνα, ενημερωμένο κείμενο τιμής', (await blurOf()) <= 1.5 && /καθαρή/.test(await page.locator('.tw-status').textContent()) && /καθαρή εικόνα/.test(await page.locator('#tw-focus').getAttribute('aria-valuetext')));
  await page.locator('#tw-focus').focus();
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft');
  check('Το ρυθμιστικό λειτουργεί με πληκτρολόγιο', Number(await page.locator('#tw-focus').inputValue()) === 62);
  await shot('04_tower_sharp');
  // 2η προσπάθεια: καθαρή εικόνα αλλά λάθος επιγραφή
  await page.locator('.tw-form label.cx-option', { hasText: 'M·D·C·IX' }).click();
  await page.locator('.tw-form label.cx-option', { hasText: 'Στο τρίτο τόξο' }).click();
  await page.locator('.tw-form .cx-submit').click(); await page.waitForTimeout(300);
  v = await vars();
  check('Καθαρή εικόνα με λάθος επιγραφή: δεν μετράει και δεν δίνει τεκμήριο', /διαφέρει από του βοηθού/.test(await text()) && !v.codex.cases.case1.evidence.includes('ev_c1_terrestrial') && v.codex.cases.case1.journal.observations.length === 2);
  await page.locator('.tw-result .cx-submit', { hasText: 'Νέα καταγραφή' }).click(); await page.waitForTimeout(250);
  // 3η προσπάθεια: έγκυρη
  await page.locator('.tw-form label.cx-option', { hasText: 'M·D·C·X»' }).first().click();
  await page.locator('.tw-form label.cx-option', { hasText: 'Στο τρίτο τόξο' }).click();
  await page.locator('.tw-form .cx-submit').click(); await page.waitForTimeout(300);
  v = await vars();
  const obs = v.codex.cases.case1.journal.observations;
  check('Έγκυρη προσπάθεια: τεκμήριο, 3 εκδόσεις παρατήρησης και καθαρή σύγκριση', v.codex.cases.case1.evidence.includes('ev_c1_terrestrial') && obs.length === 3 && obs[2].rev === 3 && obs[2].valid === true && (await page.locator('.tw-table td', { hasText: '✔ ίδιες' }).count()) === 2 && /αποθηκεύτηκε ως τεκμήριο/.test(await text()));
  check('Το αποτέλεσμα λέει τι δείχνει και τι όχι', /Δεν δοκιμάζει το όργανο σε φωτεινό ουράνιο στόχο/.test(await text()));
  await shot('04_tower_success');
  const sealedLogs = v.codex.activityLog.filter(e => e.id === 'got_ev_c1_terrestrial').length;
  check('Το τεκμήριο καταγράφεται μία φορά', sealedLogs === 1);
  await clickLink('Τραπέζι Πειραμάτων');
  check('Το Τραπέζι δείχνει ολοκληρωμένη δοκιμή', /Ολοκληρώθηκε/.test(await text()));
  await page.locator('.pin button', { hasText: '🔭' }).click(); await page.waitForTimeout(250);
  check('Επανεπίσκεψη στο καμπαναριό: περίληψη, όχι νέα δοκιμή', (await pname()) === 'Case1_Tower' && /έχει ολοκληρωθεί/.test(await text()) && (await page.locator('.tw-form').count()) === 0);
  await clickLink('Τραπέζι Πειραμάτων');
  await shot('04_table');

  // Σύγκριση και αναθεώρηση
  await clickLink('Ερευνητικό Σημείωμα');
  const notesTxt = await text();
  check('Σύγκριση πρόβλεψης-παρατήρησης (ουδέτερη διατύπωση)', /Η πρόβλεψή σου συμφώνησε με την παρατήρηση/.test(notesTxt) && /αφορά έναν επίγειο στόχο/.test(notesTxt) && /δεν υπάρχει «σωστή» επιλογή/.test(notesTxt));
  check('Μετά τη δοκιμή, η υπόθεση δείχνει τη σημείωση στήριξης', /Στηρίζεται στη σημείωση/.test(notesTxt));
  check('Η σύγκριση καταγράφεται στο Activity Log', (await vars()).codex.activityLog.some(e => e.id === 'a_c1_compared'));
  await shot('04b_notes_revision');
  await page.locator('label.cx-option', { hasText: 'Μερικά σημεία είναι πραγματικά' }).click();
  await page.locator('.cx-submit').click(); await page.waitForTimeout(250);
  j = (await vars()).codex.cases.case1.journal;
  check('Αναθεώρηση υπόθεσης (έκδοση 2) με διατήρηση της έκδοσης 1', j.hypotheses.length === 2 && j.hypotheses[1].rev === 2 && j.hypotheses[1].choice === 'mixed' && j.hypotheses[0].choice === 'artifact');
  check('Αναθεώρηση μετά την παρατήρηση καταγράφεται ως τέτοια', (await vars()).codex.activityLog.some(e => e.id === 'a_c1_h_rev' && /μετά την παρατήρηση/.test(e.text)));
  await page.locator('.cx-submit').click(); await page.waitForTimeout(250);
  check('Διατήρηση υπόθεσης μετά την παρατήρηση καταγράφεται χωρίς νέα έκδοση', (await vars()).codex.cases.case1.journal.hypotheses.length === 2 && (await vars()).codex.activityLog.some(e => e.id === 'a_c1_h_kept'));

  await clickLink('Βιβλιοθήκη');
  check('Library_Shelves', (await pname()) === 'Library_Shelves');
  await page.locator('.pin button', { hasText: '📖' }).click();
  check('Τρεις διαδρομές βιβλιοθήκης', (await pname()) === 'Case1_Library' && (await page.locator('.bib-path').count()) === 3);
  await clickLink('Χειρίσου το όργανο');
  check('Διαδραστικό πρίσμα βιβλιοθήκης', (await pname()) === 'Case1_Prism' && (await page.locator('.pr-art').count()) === 1);
  await clickLink('Βιβλιοθήκη');
  await clickLink('Βιβλιοθήκη');
  await shot('05_library');
  for (const lock of await page.locator('.pin button', { hasText: '🔒' }).all()) { await lock.click(); await closeDialog(); }

  await clickLink('Επιστροφή στο Γραφείο');
  check('Επιστροφή από τη Βιβλιοθήκη στο Γραφείο', (await pname()) === 'Case1_Desk');
  await clickLink('Αντιπαράθεση με τον Cremonini');
  check('Case1_Debate', (await pname()) === 'Case1_Debate');
  const debateTxt = await text();
  check('Ακρόαση: υπάρχει επιχείρημα βαθμονόμησης ή τεκμηρίου', /Βαθμονόμησα|τεκμήρι/.test(debateTxt));
  await shot('06_debate');
  await clickLink('Κοίτα απλώς μέσα από τον φακό');
  check('Case1_Naive', (await pname()) === 'Case1_Naive');
  await clickLink('Αναθεώρηση');
  check('5b: μετά το καμπαναριό δεν υπάρχει τελικό επιχείρημα', (await page.locator('#passages a', {hasText:'Βαθμονόμησα ήδη'}).count()) === 0);

  // Καμία διπλοκαταγραφή σε επανεμφάνιση passage
  await page.evaluate(() => SugarCube.Engine.play('Case1_Desk')); await page.waitForTimeout(150);
  const before = (await vars()).codex.activityLog.length;
  for (let i = 0; i < 3; i++) { await page.evaluate(() => SugarCube.Engine.show()); await page.waitForTimeout(100); }
  await page.locator('.pin button', { hasText: '✉️' }).click(); await page.waitForTimeout(300);
  check('Ο επανέλεγχος της ανοιγμένης επιστολής δείχνει το κείμενο, όχι σφραγίδα', (await pname()) === 'Case1_Letter' && (await page.locator('.dc-seal-hit').count()) === 0 && (await page.locator('.dc-seg').count()) === 3);
  await page.evaluate(() => SugarCube.Engine.play('Case1_Desk')); await page.waitForTimeout(150);
  const logNow = (await vars()).codex.activityLog;
  check('Καμία διπλοκαταγραφή (Engine.show, ξανά άνοιγμα τεκμηρίου)', logNow.length === before && new Set(logNow.filter(e => !e.rev).map(e => e.id)).size === logNow.filter(e => !e.rev).length);
  check('Τα τεκμήρια έχουν μοναδικά ids', new Set((await vars()).codex.cases.case1.evidence).size === (await vars()).codex.cases.case1.evidence.length);

  // Sidebar: τα τέσσερα panels
  await page.evaluate(() => SugarCube.Engine.play('Hub')); await page.waitForTimeout(150);
  await openSidebar(); await shot('09b_sidebar');
  await openPanel('Ημερολόγιο');
  t = await dialogText();
  check('Panel Ημερολόγιο (άδειο, με οδηγία)', /Υποθέσεις/.test(t) && /Προβλέψεις/.test(t) && /Παρατηρήσεις/.test(t) && /Συμπεράσματα/.test(t) && /Δεν υπάρχει ακόμη καταγραφή/.test(t));
  await closeDialog();
  await openPanel('Τεκμήρια');
  t = await dialogText();
  await shot('10_panel_evidence');
  check('Panel Τεκμήρια: 3 τεκμήρια με προέλευση, συνθήκες, όρια', /Επιστολή/.test(t) && /Σημειωματάριο/.test(t) && /επίγειο/.test(t) && (t.match(/Όρια:/g) || []).length === 3 && (t.match(/Προέλευση:/g) || []).length === 3);
  await closeDialog();
  await openPanel('Εργαλεία');
  t = await dialogText();
  check('5b: το εργαλείο δεν απονέμεται πριν από την ακρόαση', !(await vars()).codex.tools.includes('tool_galileo_calibration'));
  await closeDialog();
  await openPanel('Καταγραφή');
  t = await dialogText();
  await shot('11_panel_log');
  const logVars = (await vars()).codex.activityLog;
  check('Panel Καταγραφή: μία γραμμή ανά ενέργεια, με κουμπί αντιγραφής', (await page.locator('#ui-dialog-body .cx-log li').count()) === logVars.length && /Διάβασες την επιστολή/.test(t) && (await page.locator('#ui-dialog-body .cx-copy').count()) === 1);
  await closeDialog();
  check('Το ψευδώνυμο εμφανίζεται ως κείμενο (όχι ως HTML)', (await page.locator('#ui-bar .sb-name').evaluate(e => e.textContent)) === 'Δοκιμή <b>x</b>' && (await page.locator('#ui-bar .sb-name b').count()) === 0);

  // Journal: υπόθεση (τελευταία έκδοση + ιστορικό), πρόβλεψη, παρατήρηση
  await openPanel('Ημερολόγιο');
  t = await dialogText();
  check('Journal: τελευταία έκδοση, ιστορικό αναθεωρήσεων, πρόβλεψη και παρατήρηση', /Μερικά σημεία είναι πραγματικά/.test(t) && /Προηγούμενες εκδοχές \(1\)/.test(t) && /Έκδοση 1: Τα φωτεινά σημεία είναι τεχνουργήματα/.test(t) && /Ο βοηθός θα βρει από κοντά/.test(t) && /M·D·C·X/.test(t));
  await closeDialog();
  await openPanel('Καταγραφή');
  t = await dialogText();
  check('Activity Log: «κατέγραψες πρόβλεψη πριν από τη δοκιμή»', /Κατέγραψες πρόβλεψη πριν από τη δοκιμή του τηλεσκοπίου/.test(t) && /Αναθεώρησες την υπόθεσή σου μετά την παρατήρηση/.test(t));
  await closeDialog();

  // Εναλλακτικές διαδρομές
  for (const target of ['Case1_Authority', 'Case1_Mod_Naive', 'Case1_Mod_Cynic']) {
    await page.evaluate(t => SugarCube.Engine.play(t), target);
    await page.waitForTimeout(150);
    check('Passage ' + target + ' φορτώνει', (await pname()) === target && (await text()).length > 50);
  }
  // Σάρωση: κανένα ορατό score/Αξιοπιστία/Βαθμίδα
  await page.evaluate(() => SugarCube.Engine.play('Hub')); await page.waitForTimeout(150);
  const ui = await page.locator('#ui-bar').evaluate(e => e.textContent);
  const finalVars = await vars();
  check('Δεν υπάρχει $score στο state', !('score' in finalVars), Object.keys(finalVars).join(','));
  check('Δεν εμφανίζεται Αξιοπιστία/Βαθμίδα στη sidebar', !/Αξιοπιστία|Βαθμίδα/.test(ui));
  // Πολιτική ιστορικού: χωρίς Back/Forward/Undo
  check('Δεν υπάρχουν κουμπιά Back/Forward', (await page.locator('#history-backward, #history-forward').count()) === 0);
  await page.evaluate(() => SugarCube.Engine.play('Case1_Desk')); await page.waitForTimeout(150);
  await page.evaluate(() => SugarCube.Engine.play('Case1_Table')); await page.waitForTimeout(150);
  check('Το ιστορικό κρατά μόνο την τρέχουσα στιγμή', (await page.evaluate(() => SugarCube.State.size)) === 1);
  await page.evaluate(() => { try { SugarCube.Engine.backward(); } catch (e) {} }); await page.waitForTimeout(150);
  check('Το Engine.backward() δεν γυρίζει πίσω', (await pname()) === 'Case1_Table');
  check('Saves και Restart παραμένουν', (await page.locator('#menu-item-saves').count()) === 1 && (await page.locator('#menu-item-restart').count()) === 1);

  // ===== Νυχτερινό εργαστήριο (Increment 3b) =====
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const pill = (id, txt) => page.locator('fieldset.nt-seg', { has: page.locator('legend', { hasText: 'Σημείο ' + id }) }).locator('label.nt-pill', { hasText: txt }).click();
  const card = txt => page.locator('.nt-card', { hasText: txt });
  const selectAndPlace = async txt => {
    await card(txt).locator('.nt-pick').click();
    await page.locator('.cx-workbench > .cx-submit', { hasText: 'Τοποθέτηση στη Νύχτα' }).click();
    await page.waitForTimeout(250);
  };
  const dragBetween = async (fromLoc, toLoc) => {
    await fromLoc.scrollIntoViewIfNeeded();
    const a = await fromLoc.boundingBox(); const b = await toLoc.boundingBox();
    const vh = page.viewportSize().height;
    if (!a || !b || b.y < 0 || b.y + b.height > vh) { return false; }
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    return true;
  };
  const nightState = async () => (await vars()).codex.cases.case1.night;
  const c1 = async () => (await vars()).codex.cases.case1;

  await page.evaluate(() => SugarCube.Engine.play('Case1_Table')); await page.waitForTimeout(200);
  // Στο κινητό η πλαϊνή μπάρα, όταν είναι ανοιχτή, καλύπτει την οθόνη: την κλείνουμε όπως θα έκανε ο παίκτης.
  if (!(await page.locator('#ui-bar.stowed').count())) { await page.locator('#ui-bar-toggle').click(); await page.waitForTimeout(300); }
  check('Τραπέζι: ένδειξη νυχτών', /Νύχτες: 3 από 3/.test(await text()));
  // --- Πίνακας Μεδίκειων άστρων: κλειδωμένος μέχρι να γίνει μία νυχτερινή παρατήρηση (Increment 4a) ---
  const mediciPin = page.locator('.pin button[aria-label^="Πίνακας Μεδίκειων"]');
  check('Τραπέζι: pin του πίνακα με όνομα και δήλωση σχεδιαστικής μυθοπλασίας, και το 🌙 στα κεριά', (await mediciPin.count()) === 1 && /σχεδιαστική μυθοπλασία/.test(await mediciPin.getAttribute('aria-label')) && (await page.locator('.pin button[aria-label^="Νυχτερινές"]').count()) === 1);
  await mediciPin.click(); await page.waitForTimeout(250);
  check('Πίνακας: χωρίς νυχτερινή παρατήρηση δεν ανοίγει (διάλογος, μένει στο Τραπέζι)', (await pname()) === 'Case1_Table' && /Ο πίνακας ρυθμίζεται με σημεία που έχεις δει/.test(await dialogText()));
  await closeDialog();
  check('Πίνακας: δεν υπάρχει τεκμήριο ούτε ρύθμιση πριν την παρατήρηση', !(await vars()).codex.cases.case1.evidence.includes('ev_c1_medici') && !(await vars()).codex.cases.case1.medici.locked);
  await page.locator('.pin button', { hasText: '🌙' }).click(); await page.waitForTimeout(250);
  check('Case1_Night ανοίγει μετά τη δοκιμή του οργάνου', (await pname()) === 'Case1_Night');
  check('Κεντρική οθόνη: 3 νύχτες, 4 κάρτες, καμία χρησιμοποιημένη', /Νύχτες που απομένουν: 3 από 3/.test(await text()) && (await page.locator('.nt-card').count()) === 4 && (await page.locator('.nt-slot').count()) === 3 && (await nightState()).used.length === 0);
  check('Οι κάρτες έχουν λαβή και κουμπί επιλογής με όνομα', (await page.locator('.nt-grip[aria-label]').count()) === 4 && (await page.locator('.nt-pick').count()) === 4);
  check('Χωρίς οριζόντια υπερχείλιση (κεντρική οθόνη)', await noOverflow());
  await shot('12_night_hub');
  // Επιλογή με πληκτρολόγιο
  await card('Περιστροφή').locator('.nt-pick').focus(); await page.keyboard.press('Enter');
  check('Επιλογή κάρτας: aria-pressed και κουμπί τοποθέτησης', (await card('Περιστροφή').locator('.nt-pick').getAttribute('aria-pressed')) === 'true' && (await page.locator('.cx-workbench > .cx-submit', { hasText: 'Τοποθέτηση στη Νύχτα 1' }).count()) === 1);
  // Σύρσιμο κάρτας σε ελεύθερη νύχτα (αν χωρά στην οθόνη), αλλιώς επιλογή + κουμπί
  await dragBetween(card('Περιστροφή').locator('.nt-grip'), page.locator('.nt-slot[data-drop]'));
  const dropped = (await nightState()).used.length === 1;
  check('Σύρσιμο κάρτας σε ελεύθερη νύχτα την τοποθετεί', dropped);
  if (!dropped) { await page.locator('.cx-workbench > .cx-submit', { hasText: 'Τοποθέτηση στη Νύχτα 1' }).click(); await page.waitForTimeout(250); }
  let ns = await nightState();
  check('Η δραστηριότητα τοποθετείται στη Νύχτα 1', JSON.stringify(ns.used) === '["rotation"]' && (await c1()).night.sessions.rotation && (await vars()).codex.activityLog.some(e => e.id === 'a_c1_night_rotation'));
  check('Ανοίγει η περιστροφή: καντράν και πεδίο', (await page.locator('.nt-dial').count()) === 1 && (await page.locator('.nt-field').count()) === 1 && /Στιγμιότυπα: ☐ 0°/.test(await text()));
  check('Το πεδίο έχει εναλλακτική περιγραφή και πίνακα δεδομένων', /Οπτικό πεδίο/.test(await page.locator('.nt-field').getAttribute('aria-label')) && (await page.locator('.nt-data').count()) === 0);
  // Στιγμιότυπο στις 0°
  await page.locator('.cx-workbench .cx-submit', { hasText: 'Καταγραφή στιγμιοτύπου στις 0°' }).click();
  check('Στιγμιότυπο 0°: καταγράφεται και κλειδώνει το κουμπί', /✔ 0°/.test(await text()) && await page.locator('.cx-workbench .cx-submit', { hasText: 'Στιγμιότυπο 0° καταγράφηκε' }).isDisabled());
  // Στροφή καντράν με σύρσιμο (0° → 90°): αρχίζει από την κορυφή και κινείται δεξιόστροφα
  await page.locator('.nt-dial').scrollIntoViewIfNeeded();
  const dbox = await page.locator('.nt-dial .tw-gear-ref').boundingBox();
  const dcx = dbox.x + dbox.width / 2, dcy = dbox.y + dbox.height / 2, drad = dbox.width / 2 * 0.7;
  await page.mouse.move(dcx, dcy - drad); await page.mouse.down();
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; await page.mouse.move(dcx + drad * Math.sin(a), dcy - drad * Math.cos(a)); }
  await page.mouse.up(); await page.waitForTimeout(200);
  check('Το καντράν με σύρσιμο κουμπώνει στις 90°', (await page.locator('.nt-theta input[value="90"]').isChecked()) && /Καταγραφή στιγμιοτύπου στις 90°/.test(await text()));
  await page.locator('.cx-workbench .cx-submit', { hasText: 'Καταγραφή στιγμιοτύπου στις 90°' }).click();
  // 180° με επιλογή (εναλλακτική χωρίς σύρσιμο)
  await page.locator('.nt-theta label', { hasText: '180°' }).click();
  check('Επιλογή 180° (χωρίς σύρσιμο): κουμπί καταγραφής διαθέσιμο', await page.locator('.cx-workbench .cx-submit', { hasText: 'Καταγραφή στιγμιοτύπου στις 180°' }).isEnabled());
  await shot('12_night_rotation_dial');
  await page.locator('.cx-workbench .cx-submit', { hasText: 'Καταγραφή στιγμιοτύπου στις 180°' }).click(); await page.waitForTimeout(250);
  check('Μετά τα 3 στιγμιότυπα: συγκριτικό πεδίο, πίνακας και φόρμα ταξινόμησης', (await page.locator('.nt-classify').count()) === 1 && (await page.locator('.nt-data table tbody tr').count()) === 6 && (await page.locator('.nt-trail').count()) === 2);
  check('Δεν έχει δοθεί ακόμη τεκμήριο (πριν την ταξινόμηση)', !(await c1()).evidence.includes('ev_c1_rotation'));
  await page.locator('.nt-classify .cx-submit').click();
  check('Ταξινόμηση χωρίς επιλογές: μήνυμα σφάλματος, χωρίς τεκμήριο', (await page.locator('.nt-classify .cx-error').count()) === 1 && !(await c1()).evidence.includes('ev_c1_rotation'));
  for (const id of ['1', '2', '4', '5']) { await pill(id, 'Έμεινε στη θέση του'); }
  await pill('3', 'Έμεινε στη θέση του');   // λάθος επίτηδες
  await pill('6', 'Δεν είμαι σίγουρος');
  await shot('12_night_rotation_classify');
  await page.locator('.nt-classify .cx-submit').click(); await page.waitForTimeout(250);
  let cc = await c1();
  check('Ταξινόμηση: τεκμήριο περιστροφής με συγκεκριμένο αποτέλεσμα', cc.evidence.includes('ev_c1_rotation') && /3 και 6 άλλαξαν θέση μαζί με τον σωλήνα/.test(cc.notes.ev_c1_rotation) && /1, 2, 4 και 5 έμειναν στη θέση τους/.test(cc.notes.ev_c1_rotation));
  check('Ανατροφοδότηση: ✔ για σωστά, ✖ για λάθος, «Δεν ήσουν σίγουρος»', /Σημείο 1: ✔/.test(await text()) && /Σημείο 3: ✖/.test(await text()) && /Σημείο 6: Δεν ήσουν σίγουρος/.test(await text()));
  check('Το αποτέλεσμα δείχνει τα όρια του τεκμηρίου', /Τι δείχνει και τι όχι/.test(await text()));
  const obsR = cc.journal.observations.filter(o => o.id === 'o_rotation');
  check('Journal: παρατήρηση περιστροφής με την ταξινόμηση του παίκτη', obsR.length === 1 && /Η ταξινόμησή σου: .*ακολουθούν τον σωλήνα: —/.test(obsR[0].text) === true || /Η ταξινόμησή σου/.test(obsR[0].text));
  check('Activity Log: ένα τεκμήριο περιστροφής, καμία διπλοκαταγραφή', (await vars()).codex.activityLog.filter(e => e.id === 'got_ev_c1_rotation').length === 1);
  check('Χωρίς οριζόντια υπερχείλιση (περιστροφή)', await noOverflow());
  await shot('12_night_rotation_done');
  // Πίσω στο hub
  await page.locator('.cx-workbench > .cx-submit', { hasText: 'Πίσω στις νύχτες' }).click(); await page.waitForTimeout(250);
  check('Hub: 2 νύχτες απομένουν, η Νύχτα 1 έχει τη δραστηριότητα', /Νύχτες που απομένουν: 2 από 3/.test(await text()) && /Νύχτα 1: 🧭/.test(await page.locator('.nt-slot').first().textContent()) && (await card('Περιστροφή').locator('.nt-grip').count()) === 0);
  // Επαναλαμβανόμενο άνοιγμα δεν ξοδεύει νύχτα
  await card('Περιστροφή').locator('.cx-submit').click(); await page.waitForTimeout(200);
  await page.locator('.cx-workbench > .cx-submit', { hasText: 'Πίσω στις νύχτες' }).click(); await page.waitForTimeout(200);
  check('Το επανάνοιγμα ολοκληρωμένης δραστηριότητας δεν ξοδεύει νύχτα', (await nightState()).used.length === 1);

  // --- Δεύτερη νύχτα ---
  await selectAndPlace('Δεύτερη νύχτα');
  check('Δεύτερη νύχτα: τοποθετείται στη Νύχτα 2 και ανοίγει', JSON.stringify((await nightState()).used) === '["rotation","nights"]' && (await page.locator('.nt-classify').count()) === 1);
  check('Δύο νύχτες: ίχνη μόνο για τα σημεία που κινούνται', (await page.locator('.nt-trail').count()) === 4);
  await page.locator('.nt-classify .cx-submit').click();
  for (const id of ['1', '2', '4', '5']) { await pill(id, 'Άλλαξε θέση'); }
  for (const id of ['3', '6']) { await pill(id, 'Έμεινε στην ίδια θέση'); }
  await shot('12_night_nights');
  await page.locator('.nt-classify .cx-submit').click(); await page.waitForTimeout(250);
  cc = await c1();
  check('Δεύτερη νύχτα: τεκμήριο και παρατήρηση στο Journal', cc.evidence.includes('ev_c1_nights') && /1, 2, 4 και 5 άλλαξαν θέση/.test(cc.notes.ev_c1_nights) && cc.journal.observations.some(o => o.id === 'o_nights') && !/✖/.test(await text()));
  await page.locator('.cx-workbench > .cx-submit', { hasText: 'Πίσω στις νύχτες' }).click(); await page.waitForTimeout(250);

  // --- Ισχυρότερος φακός (τελευταία νύχτα) ---
  await selectAndPlace('Ισχυρότερος φακός');
  check('Φακός: τοποθετείται στη Νύχτα 3, επιλογή φακού πριν το πεδίο', JSON.stringify((await nightState()).used) === '["rotation","nights","lens"]' && (await page.locator('.nt-lens-tok').count()) === 3 && (await page.locator('.nt-field').count()) === 0);
  await page.locator('.nt-lens-tok', { hasText: '×30' }).locator('.nt-pick').click();
  check('Επιλογή φακού ×30: κουμπί τοποθέτησης στον σωλήνα', (await page.locator('.cx-workbench .cx-submit', { hasText: 'Τοποθέτηση του φακού ×30' }).count()) === 1);
  await dragBetween(page.locator('.nt-lens-tok', { hasText: '×8' }).locator('.nt-grip'), page.locator('.nt-tube-slot'));
  const putByDrag = !!(await c1()).night.sessions.lens.lens;
  check('Σύρσιμο φακού στον σωλήνα τον τοποθετεί (×8)', putByDrag && (await c1()).night.sessions.lens.lens === 'x8');
  if (!putByDrag) { await page.locator('.cx-workbench .cx-submit', { hasText: 'Τοποθέτηση του φακού ×30' }).click(); await page.waitForTimeout(250); }
  const lensId = (await c1()).night.sessions.lens.lens;
  check('Ο φακός τοποθετήθηκε και δεν αλλάζει', ['x8', 'x30'].includes(lensId) && (await page.locator('.nt-lens-tok').count()) === 0);
  if (lensId === 'x8') {
    check('Με φακό ×8 τα σημεία δεν διαφέρουν στην εμφάνιση (οι φάντασμα δεν γίνονται δίσκοι)', (await page.locator('.nt-star').count()) === 6);
  }
  await page.locator('.nt-classify .cx-submit').click();
  const lensExpect = lensId === 'x8' ? { ghost: 'Παραμένει σημειακό' } : { ghost: 'Γίνεται διάχυτος δίσκος' };
  for (const id of ['1', '2', '4', '5']) { await pill(id, 'Παραμένει σημειακό'); }
  for (const id of ['3', '6']) { await pill(id, lensExpect.ghost); }
  await shot('12_night_lens');
  await page.locator('.nt-classify .cx-submit').click(); await page.waitForTimeout(250);
  cc = await c1();
  check('Φακός: τεκμήριο με αποτέλεσμα ανάλογο του φακού και όριο', cc.evidence.includes('ev_c1_lens') && (lensId === 'x8' ? /κανένα σημείο δεν διέφερε/.test(cc.notes.ev_c1_lens) : /διάχυτοι δίσκοι/.test(cc.notes.ev_c1_lens)) && cc.journal.observations.some(o => o.id === 'o_lens'));

  // --- Εξάντληση νυχτών ---
  await page.locator('.cx-workbench > .cx-submit', { hasText: 'Πίσω στις νύχτες' }).click(); await page.waitForTimeout(250);
  check('Οι νύχτες τελείωσαν: 0 από 3, η κάρτα του παρατηρητή κλειδωμένη, καμία λαβή', /Νύχτες που απομένουν: 0 από 3/.test(await text()) && (await page.locator('.nt-grip').count()) === 0 && (await card('Δεύτερος παρατηρητής').locator('.nt-pick').count()) === 0 && /Δεν έχεις άλλες διαθέσιμες νύχτες/.test(await card('Δεύτερος παρατηρητής').textContent()));
  check('Ο δεύτερος παρατηρητής δεν έχει συμβεί', !(await c1()).evidence.includes('ev_c1_observer') && !(await nightState()).used.includes('observer'));
  check('place() δεν ξοδεύει νύχτα όταν δεν απομένει καμία', (await page.evaluate(() => SugarCube.setup.Night.place('observer'))) === false && (await nightState()).used.length === 3);
  await shot('12_night_exhausted');
  // Συμπληρωματική νύχτα (θα δίνεται από την ακρόαση): μία φορά
  check('Συμπληρωματική νύχτα: δίνεται μία φορά', (await page.evaluate(() => SugarCube.setup.Night.grantSupplementary())) === true && (await page.evaluate(() => SugarCube.setup.Night.grantSupplementary())) === false);
  await page.evaluate(() => SugarCube.Engine.show()); await page.waitForTimeout(250);
  check('Συμπληρωματική νύχτα: 1 από 4 και η Νύχτα 4 είναι ελεύθερη', /Νύχτες που απομένουν: 1 από 4/.test(await text()) && (await page.locator('.nt-slot').count()) === 4 && (await card('Δεύτερος παρατηρητής').locator('.nt-pick').count()) === 1);

  // --- Δεύτερος παρατηρητής (σφραγισμένη καταγραφή) ---
  await selectAndPlace('Δεύτερος παρατηρητής');
  check('Παρατηρητής: φόρμα πρόβλεψης, σφραγίδα κλειστή, χωρίς πεδίο', (await page.locator('.tw-sealed-closed').count()) === 1 && (await page.locator('.nt-field').count()) === 0 && /κλειστή/.test(await text()));
  await page.locator('form.cx-form .cx-submit').click();
  check('Χωρίς πρόβλεψη η σφραγίδα δεν ανοίγει', (await page.locator('form.cx-form .cx-error').count()) === 1 && !(await c1()).evidence.includes('ev_c1_observer') && !(await c1()).night.sessions.observer.prediction);
  await page.locator('form.cx-form label.cx-option', { hasText: 'Και τα έξι σημεία' }).click();
  await page.locator('form.cx-form .cx-submit').click(); await page.waitForTimeout(250);
  cc = await c1();
  check('Σφραγίδα ανοίγει: τεκμήριο, 2 σημεία δεν καταγράφηκαν, η πρόβλεψη διατηρείται', cc.evidence.includes('ev_c1_observer') && /Δεν κατέγραψε τα 3 και 6/.test(cc.notes.ev_c1_observer) && (await page.locator('.nt-table td', { hasText: 'δεν καταγράφηκε' }).count()) === 2 && (await page.locator('.nt-phantom').count()) === 2 && /Η πρόβλεψή σου: «Και τα έξι σημεία»/.test(await text()));
  check('Το όριο του παρατηρητή λέει ότι δεν αποδεικνύει από μόνο του τεχνούργημα', /δεν αποδεικνύει/.test(await text()) || /Τι δείχνει και τι όχι/.test(await text()));
  check('Journal: παρατήρηση παρατηρητή με πρόβλεψη και αποτέλεσμα', (await c1()).journal.observations.some(o => o.id === 'o_observer' && /Και τα έξι σημεία/.test(o.text) && /Δεν κατέγραψε/.test(o.text)));
  await shot('12_night_observer');
  check('Χωρίς οριζόντια υπερχείλιση (παρατηρητής)', await noOverflow());

  // --- Κατάσταση, καταγραφή, αποθήκευση ---
  await page.evaluate(() => SugarCube.Engine.play('Case1_Table')); await page.waitForTimeout(200);
  check('Τραπέζι: ένδειξη 0 από 4 και ολοκληρωμένο pin', /Νύχτες: 0 από 4/.test(await text()) && (await page.locator('.pin.done button', { hasText: '🌙' }).count()) === 1);
  await page.locator('.pin button', { hasText: '🌙' }).click(); await page.waitForTimeout(250);
  check('Επιστροφή στη νύχτα ανοίγει το hub (δεν μένει ανοιχτή δραστηριότητα)', (await pname()) === 'Case1_Night' && (await page.locator('.nt-card').count()) === 4 && (await page.locator('.nt-field').count()) === 0);
  await page.evaluate(() => SugarCube.Save.slots.save(1));
  await page.evaluate(() => SugarCube.Engine.play('Start'));
  await page.evaluate(() => SugarCube.Save.slots.load(1)); await page.waitForTimeout(300);
  ns = await nightState();
  check('Save/Load: οι νύχτες και οι συνεδρίες διατηρούνται', ns.used.length === 4 && ns.supplementary === 1 && ns.sessions.rotation.done && ns.sessions.observer.done && ns.sessions.rotation.snaps.length === 3);
  const logV = (await vars()).codex.activityLog;
  check('Activity Log: 4 νύχτες + 4 τεκμήρια + 1 συμπληρωματική, μοναδικά ids', ['rotation', 'nights', 'lens', 'observer'].every(id => logV.filter(e => e.id === 'a_c1_night_' + id).length === 1 && logV.filter(e => e.id === 'got_ev_c1_' + id).length === 1) && logV.filter(e => e.id === 'a_c1_night_extra').length === 1);
  await page.evaluate(() => SugarCube.Engine.play('Case1_Desk')); await page.waitForTimeout(200);
  check('Γραφείο: κατάσταση με τις νύχτες που απομένουν', /νύχτες που απομένουν: 0/.test(await text()));
  // Panels
  await page.evaluate(() => SugarCube.Engine.play('Hub')); await page.waitForTimeout(150);
  await openPanel('Τεκμήρια');
  t = await dialogText();
  check('Panel Τεκμήρια: 7 τεκμήρια με όρια και σύντομα αποτελέσματα', (t.match(/Όρια:/g) || []).length === 7 && (t.match(/Αποτέλεσμα:/g) || []).length === 4 && /μαζί με τον σωλήνα/.test(t));
  await shot('12_panel_evidence_night');
  await closeDialog();
  await openPanel('Ημερολόγιο');
  t = await dialogText();
  check('Journal: οι παρατηρήσεις της νύχτας εμφανίζονται', /Περιστροφή σωλήνα/.test(t) && /Δεύτερος παρατηρητής/.test(t) && /Σύγκριση δύο νυχτών/.test(t));
  await closeDialog();
  check('Δεν υπάρχει $score ούτε πόντοι στο εργαστήριο', !('score' in (await vars())));


  // ===== Πίνακας Μεδίκειων άστρων (Increment 4a) =====
  await page.evaluate(() => SugarCube.Engine.play('Case1_Table')); await page.waitForTimeout(200);
  await stowBar();
  check('Τραπέζι: το pin του πίνακα δεν είναι ακόμη ολοκληρωμένο', (await page.locator('.pin.done button[aria-label^="Πίνακας Μεδίκειων"]').count()) === 0);
  await page.locator('.pin button[aria-label^="Πίνακας Μεδίκειων"]').click(); await page.waitForTimeout(300);
  check('Πίνακας ανοίγει μετά από νυχτερινή παρατήρηση: 4 δείκτες, 4 ολισθητές, δεν είναι κλειδωμένος', (await pname()) === 'Case1_Medici' && (await page.locator('.md-marker').count()) === 4 && (await page.locator('.md-row input[type=range]').count()) === 4 && !(await c1()).medici.locked && /Βήμα 1/.test(await text()));
  check('Δήλωση σχεδιαστικής μυθοπλασίας και μη τεκμηριωμένου ιστορικού οργάνου', /Σχεδιαστική μυθοπλασία/.test(await text()) && /δεν είναι τεκμηριωμένο ιστορικό όργανο/.test(await text()) && /μυθοπλαστική προσομοίωση/.test(await text()));
  check('Ο πίνακας έχει περιγραφή, ολισθητές με όνομα και πίνακα δεδομένων', /τέσσερις δείκτες/.test(await page.locator('.md-board').getAttribute('aria-label')) && (await page.locator('.md-row label').count()) === 4 && (await page.locator('details.nt-data').count()) === 1);
  check('Ο πίνακας δεν ξοδεύει νύχτα και ξεκινά με 0 από 4', (await nightState()).used.length === 4 && /Ταιριάζουν 0 από 4/.test(await page.locator('.md-status').textContent()));
  await shot('13_medici_setup');
  const svgPt = async x => { await page.locator('.md-board').scrollIntoViewIfNeeded(); return page.evaluate(x => { const sv = document.querySelector('.md-board'); const p = sv.createSVGPoint(); p.x = x; p.y = 12; const q = p.matrixTransform(sv.getScreenCTM()); return { x: q.x, y: q.y }; }, x); };
  const mpos = async () => (await c1()).medici.pos;
  const dragMarker = async (id, toX) => {
    const cur = (await mpos())[id]; const a = await svgPt(cur), b = await svgPt(toX);
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(a.x + (b.x - a.x) * i / 8, a.y); }
    await page.mouse.up(); await page.waitForTimeout(60);
  };
  // Κλείδωμα πριν ταιριάξουν: μήνυμα, δεν κλειδώνει
  check('Το κλείδωμα είναι aria-disabled όσο δεν ταιριάζουν', (await page.locator('.md-lock .cx-submit').getAttribute('aria-disabled')) === 'true');
  await page.locator('.md-lock .cx-submit').click({ force: true });
  check('Κλείδωμα πριν ταιριάξουν: μήνυμα σφάλματος, δεν κλειδώνει, δεν υπάρχει εγγραφή', (await page.locator('.md-lock .cx-error').count()) === 1 && !(await c1()).medici.locked && !(await logIds()).includes('a_c1_medici_set'));
  // Σύρσιμο ενός δείκτη
  await dragMarker('1', -60);
  check('Σύρσιμο δείκτη: η θέση αλλάζει, ο ολισθητής ακολουθεί και ο δείκτης ταιριάζει (✔)', (await mpos())['1'] === -60 && (await page.locator('#md-in-1').inputValue()) === '-60' && /Ταιριάζουν 1 από 4/.test(await page.locator('.md-status').textContent()) && (await page.locator('.md-marker.md-ok').count()) === 1);
  // Πληκτρολόγιο στον ολισθητή
  await page.locator('#md-in-2').focus();
  for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowRight'); }
  check('Ολισθητής με πληκτρολόγιο: τα βελάκια αλλάζουν τη θέση και το aria-valuetext', (await mpos())['2'] === 3 && /Δ 3/.test(await page.locator('#md-in-2').getAttribute('aria-valuetext')));
  await dragMarker('2', -30);
  for (const [id, v] of [['4', 13], ['5', 29]]) { await page.locator('#md-in-' + id).fill(String(v)); await page.waitForTimeout(40); }
  check('Και οι τέσσερις δείκτες ταιριάζουν: μήνυμα και ενεργό κλείδωμα', /Και οι τέσσερις δείκτες ταιριάζουν/.test(await page.locator('.md-status').textContent()) && (await page.locator('.md-lock .cx-submit').getAttribute('aria-disabled')) === 'false' && (await page.locator('.md-marker.md-ok').count()) === 4);
  await shot('13_medici_matched');
  check('Χωρίς οριζόντια υπερχείλιση (πίνακας, βήμα 1)', await noOverflow());
  await page.locator('.md-lock .cx-submit').click(); await page.waitForTimeout(500);
  let md = (await c1()).medici;
  check('Κλείδωμα: οι δείκτες κουμπώνουν στη ρύθμιση της νύχτας 1, μία εγγραφή καταγραφής', md.locked && JSON.stringify(md.pos) === '{"1":-62,"2":-28,"4":12,"5":30}' && (await logIds()).filter(i => i === 'a_c1_medici_set').length === 1 && /Βήμα 2/.test(await text()) && (await page.locator('.md-row').count()) === 0);
  await page.waitForTimeout(900);
  await shot('13_medici_locked');
  check('Ο μοχλός χωρίς επιλογή δίνει μήνυμα και δεν προβλέπει', (await (async () => { await page.locator('.md-controls .cx-submit').click(); return page.locator('.md-controls .cx-error').count(); })()) === 1 && (await page.locator('.md-pred').count()) === 0);
  check('Βήμα 2: δύο μηχανισμοί, τρεις νύχτες, το σημειωματάριο φαίνεται κλειστό και δεν υπάρχει ακόμη σύγκριση', (await page.locator('input[name="md_mech"]').count()) === 2 && (await page.locator('input[name="md_night"]').count()) === 3 && /κλειστό/.test(await page.locator('.md-board').evaluate(e => e.textContent)) && (await page.locator('.md-ink-dot').count()) === 0);
  const mdBoard = () => page.locator('.md-board').evaluate(e => e.getAttribute('aria-label'));
  const pickMech = async m => { await page.locator('.cx-option', { hasText: 'Κάμα ' + m }).click(); };
  const pickNight = async n => { await page.locator('.nt-pill', { hasText: 'Νύχτα ' + n }).click(); };
  const crank = async () => { await page.locator('.md-controls .cx-submit').click(); await page.waitForTimeout(150); };
  const compare = async () => { await page.locator('.md-readout .cx-submit').click(); await page.waitForTimeout(400); };
  // Κάμα Α, νύχτα 4
  await pickMech('Α'); await pickNight(4); await crank();
  const predA = await page.locator('.md-pred').textContent();
  check('Κάμα Α, νύχτα 4: πρόβλεψη πριν ανοίξει το σημειωματάριο (χωρίς καταγραφή)', /δείκτης 1: Α 77/.test(predA) && /δείκτης 4: Α 3/.test(predA) && /δείκτης 5: Δ 15/.test(predA) && (await page.locator('.md-ink-dot').count()) === 0 && (await page.locator('.md-tablebox table').count()) === 0 && (await c1()).medici.tests.length === 0);
  await page.waitForTimeout(900);
  await shot('13_medici_predA');
  await compare();
  check('Κάμα Α, νύχτα 4: 0 από 4, πίνακας σύγκρισης με ✖ και τέσσερις τελείες καταγραφής', /0 από 4 δείκτες εντός ανοχής/.test(await page.locator('.md-result').textContent()) && (await page.locator('.md-tablebox tbody tr').count()) === 4 && (await page.locator('.md-tablebox td', { hasText: '✖' }).count()) === 4 && (await page.locator('.md-ink-dot').count()) === 4 && (await page.locator('.md-marker.md-miss').count()) === 4);
  md = (await c1()).medici;
  check('Σύγκριση Α4: καταγράφεται μία φορά (state και Activity Log)', md.tests.length === 1 && md.tests[0].mech === 'A' && md.tests[0].night === 4 && md.tests[0].hits === 0 && (await logIds()).filter(i => i === 'a_c1_medici_A_4').length === 1);
  check('Δεν προσφέρεται ακόμη καταγραφή στο Journal (δοκιμάστηκε μόνο ο ένας μηχανισμός)', (await page.locator('.md-summary .cx-submit').count()) === 0 && /Δοκίμασε και τους δύο μηχανισμούς/.test(await page.locator('.md-summary').textContent()));
  await shot('13_medici_compareA');
  // Κάμα Β, νύχτα 4
  await pickMech('Β'); 
  check('Η αλλαγή μηχανισμού επαναφέρει τον πίνακα στη νύχτα 1 και κρύβει τη σύγκριση', (await page.locator('.md-pred').count()) === 0 && (await page.locator('.md-tablebox table').count()) === 0 && (await page.locator('.md-ink-dot').count()) === 0);
  await crank();
  const predB = await page.locator('.md-pred').textContent();
  check('Κάμα Β, νύχτα 4: πρόβλεψη', /δείκτης 1: Δ 39/.test(predB) && /δείκτης 2: Δ 47/.test(predB) && /δείκτης 4: Α 20/.test(predB) && /δείκτης 5: Δ 4/.test(predB));
  await compare();
  check('Κάμα Β, νύχτα 4: 4 από 4 και ✔', /4 από 4 δείκτες εντός ανοχής/.test(await page.locator('.md-result').textContent()) && (await page.locator('.md-tablebox td', { hasText: '✔' }).count()) === 4 && (await page.locator('.md-marker.md-ok').count()) === 4);
  await shot('13_medici_compareB');
  // Επανάληψη της ίδιας σύγκρισης: δεν διπλογράφεται
  await crank(); await compare();
  md = (await c1()).medici;
  check('Επανάληψη της ίδιας σύγκρισης δεν δημιουργεί διπλή εγγραφή', md.tests.length === 2 && (await logIds()).filter(i => i === 'a_c1_medici_B_4').length === 1);
  check('Μετά και από τους δύο μηχανισμούς προσφέρεται η καταγραφή στο Journal και δεν υπάρχει τεκμήριο ακόμη', (await page.locator('.md-summary .cx-submit', { hasText: 'Κατάγραψε' }).count()) === 1 && !(await c1()).evidence.includes('ev_c1_medici'));
  check('Χωρίς οριζόντια υπερχείλιση (πίνακας, βήμα 2)', await noOverflow());
  await page.locator('.md-summary .cx-submit').click(); await page.waitForTimeout(400);
  cc = await c1();
  check('Journal: τεκμήριο ev_c1_medici με αποτέλεσμα, παρατήρηση o_medici και εγγραφές', cc.evidence.includes('ev_c1_medici') && /Κάμα Α.*νύχτα 4, 0 από 4/.test(cc.notes.ev_c1_medici) && /Κάμα Β.*νύχτα 4, 4 από 4/.test(cc.notes.ev_c1_medici) && cc.journal.observations.filter(o => o.id === 'o_medici').length === 1 && /σχεδιαστική μυθοπλασία/.test(cc.journal.observations.find(o => o.id === 'o_medici').text) && (await logIds()).filter(i => i === 'got_ev_c1_medici').length === 1);
  check('Τα όρια του τεκμηρίου εμφανίζονται και λένε ότι δεν αποδεικνύει ηλιοκεντρισμό ή τι είναι τα σημεία', /Τι δείχνει και τι όχι/.test(await text()) && /δεν αποδεικνύει ηλιοκεντρισμό/i.test(await text()) && /Δεν λέει τι είναι τα σημεία/.test(await text()));
  const mediciConds = await page.evaluate(() => SugarCube.setup.Codex.catalog.evidence.ev_c1_medici.conditions);
  check('Τεκμήριο: η μηχανική κίνηση δεν λογίζεται τεκμήριο (συνθήκες)', /δεν είναι τεκμήριο/.test(mediciConds));
  check('Ο μοχλός γυρίζει τα γρανάζια (στυλ περιστροφής)', /rotate\(/.test(await page.locator('.md-gear').first().evaluate(e => e.style.transform)));
  await shot('13_medici_recorded');
  // Επιπλέον νύχτες, ενημέρωση παρατήρησης (αναθεώρηση)
  await pickMech('Β'); await pickNight(6); await crank(); await compare();
  await pickMech('Α'); await pickNight(2); await crank(); await compare();
  md = (await c1()).medici;
  check('Επιπλέον συγκρίσεις: Β6 = 4 από 4, Α2 = 0 από 4', md.tests.some(t => t.mech === 'B' && t.night === 6 && t.hits === 4) && md.tests.some(t => t.mech === 'A' && t.night === 2 && t.hits === 0) && md.tests.length === 4);
  check('Προσφέρεται ενημέρωση της παρατήρησης (όχι νέο τεκμήριο)', (await page.locator('.md-summary .cx-submit', { hasText: 'Ενημέρωσε' }).count()) === 1);
  await page.locator('.md-summary .cx-submit', { hasText: 'Ενημέρωσε' }).click(); await page.waitForTimeout(400);
  cc = await c1();
  check('Ενημέρωση: νέα έκδοση (rev 2) της παρατήρησης, το τεκμήριο μένει ένα', cc.journal.observations.filter(o => o.id === 'o_medici').length === 2 && cc.journal.observations.filter(o => o.id === 'o_medici')[1].rev === 2 && /νύχτα 2, 0 από 4/.test(cc.journal.observations.filter(o => o.id === 'o_medici')[1].text) && cc.evidence.filter(e => e === 'ev_c1_medici').length === 1 && (await page.locator('.md-summary .cx-submit').count()) === 0);
  // Save/Load και επιστροφή
  await page.evaluate(() => SugarCube.Save.slots.save(2));
  await page.evaluate(() => SugarCube.Engine.play('Start'));
  await page.evaluate(() => SugarCube.Save.slots.load(2)); await page.waitForTimeout(300);
  await page.evaluate(() => SugarCube.Engine.show()); await page.waitForTimeout(300);
  await stowBar();
  md = (await c1()).medici;
  check('Save/Load: ο πίνακας μένει κλειδωμένος με τις δοκιμές του και δείχνει το Βήμα 2', md.locked && md.tests.length === 4 && (await pname()) === 'Case1_Medici' && /Βήμα 2/.test(await text()) && (await page.locator('.md-summary li').count()) === 4);
  await page.evaluate(() => SugarCube.Engine.play('Case1_Table')); await page.waitForTimeout(250);
  check('Τραπέζι: το pin του πίνακα είναι ολοκληρωμένο', (await page.locator('.pin.done button[aria-label^="Πίνακας Μεδίκειων"]').count()) === 1);
  await page.locator('.pin button[aria-label^="Πίνακας Μεδίκειων"]').click(); await page.waitForTimeout(300);
  check('Επιστροφή στον πίνακα: ξεκινά από το Βήμα 2 με κλειστό σημειωματάριο', (await pname()) === 'Case1_Medici' && /Βήμα 2/.test(await text()) && (await page.locator('.md-pred').count()) === 0 && (await page.locator('.md-ink-dot').count()) === 0);
  // --- Επιμονή αλλαγών μέσα στο passage (ανανέωση σελίδας και Save χωρίς πλοήγηση) ---
  await page.evaluate(() => SugarCube.Engine.play('Case1_Notebook')); await page.waitForTimeout(500);
  const pinsBefore = (await pinnedIds()).length;
  await page.locator('.dc-pin[aria-pressed="false"]').first().click(); await page.waitForTimeout(600);
  check('Καρφίτσωμα μέσα στο passage αλλάζει το state', (await pinnedIds()).length === pinsBefore + 1);
  await page.reload(); await page.waitForSelector('#passages .passage'); await page.waitForTimeout(500);
  check('Ανανέωση σελίδας: ο παίκτης μένει στο passage και το καρφίτσωμα διατηρείται', (await pname()) === 'Case1_Notebook' && (await pinnedIds()).length === pinsBefore + 1);
  await stowBar();
  await page.locator('.dc-pin[aria-pressed="false"]').first().click();
  await page.evaluate(() => SugarCube.Save.slots.save(2));
  await page.evaluate(() => SugarCube.Engine.play('Start')); await page.waitForTimeout(200);
  await page.evaluate(() => { SugarCube.Save.slots.load(2); SugarCube.Engine.show(); }); await page.waitForTimeout(400);
  check('Save αμέσως μετά από ενέργεια μέσα στο passage διατηρεί την ενέργεια', (await pname()) === 'Case1_Notebook' && (await pinnedIds()).length === pinsBefore + 2);
  check('Το state του Medici επιβιώνει της ανανέωσης', (await c1()).medici.locked && (await c1()).medici.tests.length === 4 && (await c1()).evidence.includes('ev_c1_medici'));
  // Panels
  await page.evaluate(() => SugarCube.Engine.play('Hub')); await page.waitForTimeout(150);
  await openPanel('Τεκμήρια');
  t = await dialogText();
  check('Panel Τεκμήρια: 8 τεκμήρια με όρια, ο πίνακας με τύπο «Μοντέλο» και αποτέλεσμα', (t.match(/Όρια:/g) || []).length === 8 && /Πίνακας Μεδίκειων άστρων: δύο μηχανισμοί/.test(t) && /Μοντέλο/.test(t) && /νύχτα 4, 4 από 4/.test(t));
  await closeDialog();
  await openPanel('Ημερολόγιο');
  t = await dialogText();
  check('Journal: η παρατήρηση του πίνακα εμφανίζεται', /Πίνακας Μεδίκειων άστρων \(σχεδιαστική μυθοπλασία\)/.test(t));
  await closeDialog();
  check('Δεν υπάρχει $score ούτε πόντοι στον πίνακα', !('score' in (await vars())));

  await page.evaluate(() => SugarCube.Engine.play('Case1_Debate')); await page.waitForTimeout(150);
  await clickLink('Βαθμονόμησα ήδη');
  check('Case1_Calibrate', (await pname()) === 'Case1_Calibrate');
  v = await vars();
  check('Εργαλείο tool_galileo_calibration', v.codex.tools.includes('tool_galileo_calibration'));
  await shot('07_calibrate');
  await clickLink('Μετάβαση στο Σήμερα');
  check('Case1_Modern', (await pname()) === 'Case1_Modern');
  await clickLink('Πριν το κοινοποιήσω');
  check('Case1_End', (await pname()) === 'Case1_End');
  await shot('08_end');
  v = await vars();
  check('Ολοκλήρωση φακέλου καταγράφεται', v.codex.activityLog.some(e => e.id === 'a_c1_completed'));
  await clickLink('Επιστροφή στο Κεντρικό Αρχείο');
  check('Hub δείχνει ολοκλήρωση', /Ολοκληρώθηκε/.test(await text()));
  await shot('09_hub_done');

  // Save/Load
  await page.evaluate(() => SugarCube.Save.slots.save(0));
  await page.evaluate(() => SugarCube.Engine.play('Start'));
  await page.evaluate(() => SugarCube.Save.slots.load(0));
  await page.waitForTimeout(300);
  check('Save/Load επαναφέρει Hub, εργαλείο και καταγραφή', (await pname()) === 'Hub' && (await vars()).codex.tools.includes('tool_galileo_calibration') && (await vars()).codex.activityLog.length >= 8);

  check('Χωρίς σφάλματα JS στο console', errors.length === 0, errors.join(' | '));
  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(JSON.stringify({ mode, total: results.length, failed: failed.length, results: results.map(r => (r.ok ? 'OK   ' : 'FAIL ') + r.name + (r.ok ? '' : ' :: ' + (r.extra || ''))) }, null, 1));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); console.error('Αποτυχίες μέχρι το σφάλμα:', JSON.stringify(results.filter(r => !r.ok).map(r => r.name + ' :: ' + (r.extra || '')), null, 1)); process.exit(2); });
