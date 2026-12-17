"""DEV-10.3 · Scriptorium: έλεγχος σε πραγματικό browser (Chromium/Chrome + Python Playwright).
Εκτέλεση από τη ρίζα του repository:  CHROME_PATH=/usr/bin/google-chrome python3 tests/scriptorium_smoke.py [φάκελος_screenshots]"""
import os, sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
shots = Path(sys.argv[1]) if len(sys.argv) > 1 else None
if shots: shots.mkdir(parents=True, exist_ok=True)
SC = "SugarCube"
SETUP_GATE = """() => { const S=SugarCube, C=S.setup.Codex;
  ['ev_c1_concord','ev_c1_letter','ev_c1_notes','ev_c1_terrestrial','ev_c1_lantern','ev_c1_jupiter_roll','ev_c1_nights','ev_c1_rotation','ev_c1_frame','ev_c1_predict'].forEach(id=>C.addEvidence(id));
  C.logActivity('case1','a_c1_pin_l_stick','Σημείωση','x'); C.logActivity('case1','a_c1_pin_l_illusion','Σημείωση','y');
  const e=S.setup.EightE.state(); e.testimonium={ground:true,lantern:true,records:[]}; e.complete=true; return S.setup.Discovery.ready(); }"""
def run(pw, w, h):
    browser_args = ['--no-sandbox', '--disable-dev-shm-usage']
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH', '/usr/bin/google-chrome'), args=browser_args)
    page = b.new_page(viewport={'width': w, 'height': h}, reduced_motion='reduce')
    page.route('https://**/*', lambda r: r.abort())
    errors = []; page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((root / 'index.html').as_uri()); page.wait_for_selector('#passages .passage')
    try: page.locator('#passages button', has_text='Κατάλαβα').click(timeout=2000)
    except Exception: pass
    page.wait_for_timeout(900)
    # 1) χωρίς τεκμήρια: τέσσερις κάρτες, όλες κλειστές, κανένα μπλοκ «Στον Χάρτη σου»
    page.evaluate("() => { SugarCube.setup.Codex.addEvidence('ev_c1_concord'); SugarCube.Engine.play('Case1_Scriptorium'); }")
    page.wait_for_function("SugarCube.State.passage==='Case1_Scriptorium'"); page.wait_for_timeout(700)
    page.wait_for_selector('.sc-unit')
    assert page.locator('.sc-unit').count() == 4
    assert page.locator('.sc-body:visible').count() == 0
    assert page.locator('.sc-head[aria-expanded="true"]').count() == 0
    # ανοίγει μία ενότητα τη φορά
    page.locator('.sc-head').nth(0).click(); assert page.locator('.sc-body:visible').count() == 1
    assert page.locator('.sc-unit').nth(0).locator('details.sc-sec').count() == 8
    page.locator('.sc-head').nth(1).click(); assert page.locator('.sc-body:visible').count() == 1
    assert page.locator('.sc-unit').nth(1).locator('.sc-body').is_visible() and not page.locator('.sc-unit').nth(0).locator('.sc-body').is_visible()
    assert page.locator('.sc-map').count() == 0, 'χωρίς τεκμήρια δεν υπάρχει «Στον Χάρτη σου»'
    # η ενότητα 4 περιέχει το Folio III και το μήνυμα «διαθέσιμο μετά την ολοκλήρωση»
    page.locator('.sc-head').nth(3).click()
    assert page.locator('#sc-primary-u4').inner_text().strip().startswith('Το ιστορικό επίμετρο'), page.locator('#sc-primary-u4').inner_text()
    acts = page.evaluate("SugarCube.State.variables.codex.activityLog.filter(a=>a.id.indexOf('a_c1_lib_')===0).map(a=>a.id)")
    assert acts == ['a_c1_lib_u1', 'a_c1_lib_u2', 'a_c1_lib_u4'], acts
    # 2) με τεκμήρια και πύλη: εμφανίζονται μπλοκ, ο Χάρτης ανοίγει από το Library
    assert page.evaluate(SETUP_GATE) is True
    page.evaluate("SugarCube.Engine.play('Case1_Scriptorium')"); page.wait_for_selector('.sc-unit')
    n_new = page.evaluate("SugarCube.setup.Scriptorium.newCount()")
    assert page.evaluate("SugarCube.setup.Codex.counts().library") == n_new
    page.locator('.sc-head').nth(0).click(); assert page.locator('.sc-unit').nth(0).locator('.sc-map').count() == 1
    page.locator('.sc-head').nth(3).click(); u4 = page.locator('.sc-unit').nth(3).locator('.sc-map').inner_text()
    assert 'σώματα που περιφέρονται γύρω του' in u4 and 'Δεν επιλέγει όμως' in u4
    # 3) Βιβλιοθήκη -> Χάρτης (Codex panel) -> Βιβλιοθήκη, στην ίδια παράγραφο
    page.locator('.sc-unit').nth(0).locator('.sc-head').click()
    ev_before = page.evaluate("SugarCube.setup.Codex.counts().evidence")
    page.locator('.sc-unit').nth(0).locator('.sc-open-map').click()
    page.wait_for_selector('#ui-dialog-body .mk-map')
    page.locator('#ui-dialog-body .ep-begin').click()
    page.locator('#ui-dialog-body .sc-maplink').first.wait_for()
    label = page.locator('#ui-dialog-body .mk-line', has_text='Γενικότερη αρχή').first.locator('span').inner_text().strip()
    page.locator('#ui-dialog-body .sc-maplink').first.click()
    page.wait_for_selector('.sc-hit')
    assert page.evaluate("SugarCube.State.passage") == 'Case1_Scriptorium'
    key = page.locator('.sc-hit').get_attribute('data-key')
    assert key == page.evaluate('l=>SugarCube.setup.Scriptorium.PRINCIPLE[l][1]', label), (key, label)
    assert page.locator('.sc-hit').evaluate("e=>e.open") is True
    assert page.locator('.sc-head[aria-expanded="true"]').count() == 1
    if shots: page.screenshot(path=str(shots / f'sc_target_{w}.png'))
    # 4) από τον Χάρτη εκτός Library: μετάβαση, στόχος, επιστροφή
    page.evaluate("SugarCube.Engine.play('Case1_Table')"); page.wait_for_selector('#passages .passage')
    page.evaluate("SugarCube.setup.Codex.openPanel('mind')"); page.wait_for_selector('#ui-dialog-body .mk-map')
    page.locator('#ui-dialog-body .mk-slot').first.click()
    link = page.locator('#ui-dialog-body .sc-maplink'); assert link.count() >= 1
    link.first.click(); page.wait_for_selector('.sc-unit')
    assert page.evaluate("SugarCube.State.passage") == 'Case1_Scriptorium'
    page.locator('.sc-return').click(); page.wait_for_function("SugarCube.State.passage==='Case1_Table'")
    # 5) μέσα στη συζήτηση δεν εμφανίζονται σύνδεσμοι (δεν φεύγει ο παίκτης στη μέση του γύρου)
    page.evaluate("SugarCube.Engine.play('Case1_Debate')"); page.wait_for_selector('#passages .passage')
    page.evaluate("SugarCube.setup.Codex.openPanel('mind')"); page.wait_for_selector('#ui-dialog-body .mk-map')
    assert page.locator('#ui-dialog-body .sc-maplink').count() == 0
    # 6) τίποτα δεν άλλαξε στα τεκμήρια/πύλη από την ανάγνωση
    assert page.evaluate("SugarCube.setup.Codex.counts().evidence") == ev_before, 'η ανάγνωση δεν προσθέτει τεκμήρια'
    assert page.evaluate("SugarCube.setup.Discovery.ready()") is True
    # 7) οπτικοί έλεγχοι
    if shots:
        page.evaluate("SugarCube.Dialog.close(); SugarCube.Engine.play('Case1_Scriptorium')"); page.wait_for_selector('.sc-unit')
        page.screenshot(path=str(shots / f'sc_closed_{w}.png'), full_page=True)
        page.locator('.sc-head').nth(1).click(); page.locator('.sc-unit').nth(1).locator('details.sc-sec').nth(1).locator('summary').click()
        page.screenshot(path=str(shots / f'sc_open_{w}.png'), full_page=True)
    assert not errors, errors
    print(w, h, 'PASS scriptorium: 4 ενότητες, μία ανοιχτή, μπλοκ υπό όρους, Χάρτης↔Βιβλιοθήκη, χωρίς σφάλματα JS')
    b.close()
with sync_playwright() as pw:
    for w, h in [(1280, 900), (390, 844)]:
        run(pw, w, h)
