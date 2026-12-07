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
  await clickLink('Είσοδος στο Γραφείο Ερευνητή');
  check('Hub', (await pname()) === 'Hub');
  await shot('02_hub');
  await clickLink('Γαλιλαίος: Αυθεντία vs Παρατήρηση');
  check('Case1_Desk', (await pname()) === 'Case1_Desk');
  await page.locator('a.macro-link', { hasText: '✉️' }).click();
  check('Επιστολή ανοίγει dialog', /Cremonini/.test(await dialogText()));
  await closeDialog();
  await page.locator('a.macro-link', { hasText: '📖' }).click();
  check('Σημειωματάριο ανοίγει dialog', /Δορυφόρων/.test(await dialogText()));
  await closeDialog();
  await shot('03_desk');
  let v = await vars();
  check('c1LetterRead & c1NotesRead', v.c1LetterRead === true && v.c1NotesRead === true);

  await clickLink('Τραπέζι Πειραμάτων');
  check('Case1_Table', (await pname()) === 'Case1_Table');
  await page.locator('a.macro-link', { hasText: '⚙️' }).click();
  check('Ορρέι μπλοκαρισμένο πριν τη βαθμονόμηση', /Μπλοκαρισμένα/.test(await dialogText()));
  await closeDialog();
  await page.locator('a.macro-link', { hasText: '🔭' }).click();
  await closeDialog();
  check('c1Calibrated', (await vars()).c1Calibrated === true);
  await shot('04_table');

  await clickLink('Βιβλιοθήκη');
  check('Library_Shelves', (await pname()) === 'Library_Shelves');
  await page.locator('a.macro-link', { hasText: '📖' }).click();
  check('Σχεδιάγραμμα βιβλιοθήκης', /Αφελής Εμπειρισμός/.test(await dialogText()));
  await closeDialog();
  await shot('05_library');
  for (const lock of await page.locator('a.macro-link', { hasText: '🔒' }).all()) { await lock.click(); await closeDialog(); }

  await clickLink('Επιστροφή στο Τραπέζι');
  await clickLink('Γραφείο');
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
  check('artGalileo', v.artGalileo === true);
  await shot('07_calibrate');
  await clickLink('Μετάβαση στο Σήμερα');
  check('Case1_Modern', (await pname()) === 'Case1_Modern');
  await clickLink('Πριν το κοινοποιήσω');
  check('Case1_End', (await pname()) === 'Case1_End');
  await shot('08_end');
  v = await vars();
  check('c1Completed', v.c1Completed === true);
  await clickLink('Επιστροφή στο Κεντρικό Αρχείο');
  check('Hub δείχνει ολοκλήρωση', /Ολοκληρώθηκε/.test(await text()));
  await shot('09_hub_done');

  // Save/Load
  await page.evaluate(() => SugarCube.Save.slots.save(0));
  await page.evaluate(() => SugarCube.Engine.play('Start'));
  await page.evaluate(() => SugarCube.Save.slots.load(0));
  await page.waitForTimeout(300);
  check('Save/Load επαναφέρει Hub και artGalileo', (await pname()) === 'Hub' && (await vars()).artGalileo === true);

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
