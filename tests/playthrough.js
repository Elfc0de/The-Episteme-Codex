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
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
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

  check('Start φορτώνει', (await pname()) === 'Start');
  await shot('01_start');
  await page.locator('#passages input[type=text]').first().fill('Δοκιμή <b>x</b>');
  await page.locator('#passages button', { hasText: 'Κατάλαβα' }).click(); await page.waitForTimeout(200);
  check('Ψευδώνυμο και δήλωση διαφάνειας αποθηκεύονται', (await vars()).codex.profile.alias === 'Δοκιμή <b>x</b>' && (await vars()).codex.profile.transparencyAccepted === true);
  check('Hub', (await pname()) === 'Hub');
  await shot('02_hub');
  await clickLink('Γαλιλαίος: Αυθεντία vs Παρατήρηση');
  check('Case1_Desk', (await pname()) === 'Case1_Desk');
  check('Τα pins είναι κουμπιά με όνομα (aria-label)', (await page.locator('.pin button[aria-label]').count()) === 2 && (await page.locator('.pin button').first().getAttribute('aria-label')) === 'Επιστολή C. Cremonini' && (await page.locator('.pin a').count()) === 0);
  await page.locator('.pin button', { hasText: '✉️' }).focus();
  await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  check('Επιστολή ανοίγει dialog (με πληκτρολόγιο)', /Cremonini/.test(await dialogText()));
  await closeDialog();
  await page.locator('.pin button', { hasText: '📖' }).click();
  check('Σημειωματάριο ανοίγει dialog', /Δορυφόρων/.test(await dialogText()));
  await closeDialog();
  await shot('03_desk');
  let v = await vars();
  check('Τεκμήρια επιστολής και σημειωματαρίου', ['ev_c1_letter', 'ev_c1_notes'].every(id => v.codex.cases.case1.evidence.includes(id)));

  check('Το Γραφείο δείχνει την κατάσταση του σημειώματος', /Σημείωμα: υπόθεση: εκκρεμεί/.test(await text()));
  await clickLink('Τραπέζι Πειραμάτων');
  check('Case1_Table', (await pname()) === 'Case1_Table');
  await page.locator('.pin button', { hasText: '⚙️' }).click();
  check('Ορρέι μπλοκαρισμένο πριν τη βαθμονόμηση', /Μπλοκαρισμένα/.test(await dialogText()));
  await closeDialog();
  await page.locator('.pin button', { hasText: '🔭' }).click();
  check('Η δοκιμή τηλεσκοπίου μπλοκάρεται χωρίς πρόβλεψη', /Πρώτα η πρόβλεψη|Πριν δοκιμάσεις/.test(await dialogText()) && !(await vars()).codex.cases.case1.evidence.includes('ev_c1_terrestrial'));
  await closeDialog();

  // Ερευνητικό Σημείωμα: υπόθεση -> πρόβλεψη
  await clickLink('Ερευνητικό Σημείωμα');
  check('Case1_Hypothesis', (await pname()) === 'Case1_Hypothesis');
  check('Φόρμα υπόθεσης χωρίς πρόβλεψη ακόμη', (await page.locator('.cx-workbench label.cx-option').count()) === 3 && /Τι είναι τα φωτεινά σημεία/.test(await text()) && !/Κλείδωσε την πρόβλεψη/.test(await text()));
  await page.locator('.cx-submit').click(); await page.waitForTimeout(150);
  check('Υπόθεση χωρίς επιλογή δίνει μήνυμα σφάλματος', (await page.locator('.cx-error').count()) === 1 && !(await vars()).codex.cases.case1.journal.hypotheses.length);
  await page.locator('label.cx-option', { hasText: 'τεχνουργήματα του οργάνου (φακός' }).click();
  await page.locator('input[name="reason"]').fill('Ο Cremonini έχει δίκιο ότι ο φακός παραμορφώνει <i>κάτι</i>');
  await page.locator('.cx-submit').click(); await page.waitForTimeout(250);
  let j = (await vars()).codex.cases.case1.journal;
  check('Υπόθεση καταγράφεται (έκδοση 1, με αιτιολόγηση)', j.hypotheses.length === 1 && j.hypotheses[0].choice === 'artifact' && j.hypotheses[0].rev === 1 && /παραμορφώνει/.test(j.hypotheses[0].reason));
  check('Μήνυμα επιβεβαίωσης και φόρμα πρόβλεψης', /Η υπόθεσή σου καταγράφηκε/.test(await text()) && /Κλείδωσε την πρόβλεψη/.test(await text()));
  await page.locator('.cx-submit', { hasText: 'Κλείδωσε' }).click(); await page.waitForTimeout(150);
  check('Πρόβλεψη χωρίς επιλογή δεν καταγράφεται', !(await vars()).codex.cases.case1.journal.predictions.length);
  await page.locator('label.cx-option', { hasText: 'Ο βοηθός θα βρει από κοντά την ίδια λεπτομέρεια' }).click();
  await page.locator('.cx-submit', { hasText: 'Κλείδωσε' }).click(); await page.waitForTimeout(250);
  j = (await vars()).codex.cases.case1.journal;
  check('Πρόβλεψη κλειδώνει πριν τη δοκιμή', j.predictions.length === 1 && j.predictions[0].choice === 'match' && /κλειδωμένη/.test(await text()) && (await page.locator('.cx-workbench input[name="p"]').count()) === 0);
  await shot('04a_notes_prediction');

  // Δοκιμή τηλεσκοπίου (πλέον επιτρέπεται)
  await clickLink('Τραπέζι Πειραμάτων');
  await page.locator('.pin button', { hasText: '🔭' }).click();
  check('Δοκιμή τηλεσκοπίου επιτρέπεται μετά την πρόβλεψη', /Επίγεια Επαλήθευση/.test(await dialogText()));
  await closeDialog();
  v = await vars();
  check('Τεκμήριο επίγειας δοκιμής και παρατήρηση στο Journal', v.codex.cases.case1.evidence.includes('ev_c1_terrestrial') && v.codex.cases.case1.journal.observations.length === 1);
  await shot('04_table');

  // Σύγκριση και αναθεώρηση
  await clickLink('Ερευνητικό Σημείωμα');
  const notesTxt = await text();
  check('Σύγκριση πρόβλεψης-παρατήρησης (ουδέτερη διατύπωση)', /Η πρόβλεψή σου συμφώνησε με την παρατήρηση/.test(notesTxt) && /αφορά έναν επίγειο στόχο/.test(notesTxt) && /δεν υπάρχει «σωστή» επιλογή/.test(notesTxt));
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
  check('Σχεδιάγραμμα βιβλιοθήκης', /Αφελής Εμπειρισμός/.test(await dialogText()));
  await closeDialog();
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

  // Καμία διπλοκαταγραφή σε επανεμφάνιση passage
  await page.evaluate(() => SugarCube.Engine.play('Case1_Desk')); await page.waitForTimeout(150);
  const before = (await vars()).codex.activityLog.length;
  for (let i = 0; i < 3; i++) { await page.evaluate(() => SugarCube.Engine.show()); await page.waitForTimeout(100); }
  await page.locator('.pin button', { hasText: '✉️' }).click(); await closeDialog();
  const logNow = (await vars()).codex.activityLog;
  check('Καμία διπλοκαταγραφή (Engine.show, ξανά άνοιγμα τεκμηρίου)', logNow.length === before && new Set(logNow.map(e => e.id)).size === logNow.length);
  check('Τα τεκμήρια έχουν μοναδικά ids', new Set((await vars()).codex.cases.case1.evidence).size === (await vars()).codex.cases.case1.evidence.length);

  // Sidebar: τα τέσσερα panels
  await page.evaluate(() => SugarCube.Engine.play('Hub')); await page.waitForTimeout(150);
  const openSidebar = async () => { if (await page.locator('#ui-bar.stowed').count()) { await page.locator('#ui-bar-toggle').click(); await page.waitForTimeout(300); } };
  const openPanel = async label => { await openSidebar(); await page.locator('#ui-bar button', { hasText: label }).click(); await page.waitForTimeout(250); };
  await openSidebar(); await shot('09b_sidebar');
  await openPanel('Ημερολόγιο');
  let t = await dialogText();
  check('Panel Ημερολόγιο (άδειο, με οδηγία)', /Υποθέσεις/.test(t) && /Προβλέψεις/.test(t) && /Παρατηρήσεις/.test(t) && /Συμπεράσματα/.test(t) && /Δεν υπάρχει ακόμη καταγραφή/.test(t));
  await closeDialog();
  await openPanel('Τεκμήρια');
  t = await dialogText();
  await shot('10_panel_evidence');
  check('Panel Τεκμήρια: 3 τεκμήρια με προέλευση, συνθήκες, όρια', /Επιστολή/.test(t) && /Σημειωματάριο/.test(t) && /επίγειο/.test(t) && (t.match(/Όρια:/g) || []).length === 3 && (t.match(/Προέλευση:/g) || []).length === 3);
  await closeDialog();
  await openPanel('Εργαλεία');
  t = await dialogText();
  check('Panel Εργαλεία: ξεκλειδωμένο εργαλείο και κλειδωμένοι φάκελοι', /Τηλεσκόπιο Παρατήρησης/.test(t) && /Ερώτηση-κλειδί/.test(t) && (t.match(/🔒/g) || []).length === 3);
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
  check('Χωρίς σφάλματα JS στο console', errors.length === 0, errors.join(' | '));
  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(JSON.stringify({ mode, total: results.length, failed: failed.length, results: results.map(r => (r.ok ? 'OK   ' : 'FAIL ') + r.name + (r.ok ? '' : ' :: ' + (r.extra || ''))) }, null, 1));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
