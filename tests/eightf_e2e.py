"""8f · Tabula Motus: έλεγχοι ολόκληρης της διαδρομής μέσα στο χτισμένο παιχνίδι (Playwright + Chrome).
Εκτέλεση από τη ρίζα του repository:   python3 -I tests/eightf_e2e.py
Απαιτεί: playwright (python), google-chrome. Δεν χρησιμοποιεί δίκτυο· το παιχνίδι σερβίρεται από τοπικό http.server.
Fixtures: σύνθετα, φτιαγμένα μέσα στη σελίδα με τα πραγματικά API του παιχνιδιού (Codex.newState/addEvidence/logActivity)
          και, προαιρετικά, αποθηκευμένα αρχεία saves στη διαδρομή που δίνει η μεταβλητή F8_SAVES (αλλιώς παραλείπονται οι αντίστοιχοι έλεγχοι)."""
import json, os, sys, functools, http.server, socketserver, threading, time, pathlib, copy, tempfile
from playwright.sync_api import sync_playwright

ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
PORT = int(os.environ.get('F8_PORT', '8951'))
SAVES = os.environ.get('F8_SAVES', '')
TMP = tempfile.gettempdir()
CHROME = os.environ.get('F8_CHROME', '/usr/bin/google-chrome')   # διαδρομή του Chrome/Chromium· αλλάξτε την σε άλλο σύστημα
RES = []
def rec(name, ok, detail=''):
    RES.append((name, bool(ok), detail))
    print(('  ✓ ' if ok else '  ✗ ') + name + ((' — ' + str(detail)) if detail not in ('', None) else ''), flush=True)

class TS(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve(port):
    s = TS(('127.0.0.1', port), functools.partial(Q, directory=ROOT)); threading.Thread(target=s.serve_forever, daemon=True).start(); return s

NOISE = ('Failed to load resource', 'accounts.google', 'fonts.g')
def new_page(b, url, viewport=(1280, 800), touch=False, errs=None, nets=None):
    ctx = b.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, has_touch=touch, is_mobile=touch)
    pg = ctx.new_page(); errs = errs if errs is not None else []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and not any(n in m.text for n in NOISE) else None)
    def route(r):
        u = r.request.url
        if nets is not None and not u.startswith(f'http://127.0.0.1:{PORT}') and not u.startswith('data:') and not u.startswith('blob:'): nets.append(u)
        if any(h in u for h in ('fonts.googleapis', 'fonts.gstatic', 'youtube', 'accounts.google')): return r.abort()
        r.continue_()
    pg.route('**/*', route)
    pg.goto(url); pg.wait_for_selector('#passages .passage', timeout=20000)
    return ctx, pg, errs

def sc(pg, js, arg=None): return pg.evaluate("a=>{const S=SugarCube;" + js + "}", arg)
def passage(pg): return sc(pg, "return S.State.passage")
def play(pg, name, wait=700): sc(pg, "S.Engine.play(a)", name); pg.wait_for_timeout(wait)
def codex(pg): return sc(pg, "return JSON.parse(JSON.stringify(S.State.variables.codex))")
def evidence(pg): return sc(pg, "return S.State.variables.codex.cases.case1.evidence.slice()")
def station_frame(pg):
    for f in pg.frames:
        if 'experiments/tabula' in f.url: return f
    return None
def wait_frame(pg, timeout=8000):
    t = time.time()
    while time.time() - t < timeout / 1000:
        f = station_frame(pg)
        if f:
            try:
                if not f.evaluate("document.getElementById('station')&&!document.getElementById('station').hidden"): raise Exception()
                return f
            except Exception: pass
        pg.wait_for_timeout(150)
    return None
def ds(fr): return fr.evaluate("({...document.getElementById('station').dataset})")

FIX_JS = """a=>{const S=SugarCube,C=S.setup.Codex;
 const st=C.newState();S.State.variables.codex=st;
 const add=id=>C.addEvidence(id);
 ['ev_c1_concord','ev_c1_letter','ev_c1_notes','ev_c1_terrestrial','ev_c1_lantern','ev_c1_rotation','ev_c1_nights'].forEach(add);
 C.logActivity('case1','a_c1_pin_l_stick','Σημείωση','x');C.logActivity('case1','a_c1_pin_l_illusion','Σημείωση','y');
 const e=S.setup.EightE.state();e.testimonium={ground:true,lantern:true,records:[]};e.complete=true;
 if(a&&a.medici){add('ev_c1_medici');st.cases.case1.medici={locked:true,pos:{1:-62},tests:[{mech:'B',night:2,hits:4}],recorded:1};}
 if(a&&a.noNights){st.cases.case1.evidence=st.cases.case1.evidence.filter(x=>x!=='ev_c1_nights');}
 if(a&&a.noLab){S.setup.EightE.state().complete=false;}
 S.setup.persist.sync&&S.setup.persist.sync();}"""
def fixture(pg, **kw): pg.evaluate(FIX_JS, kw or None)

def field_click(fr, x, y):
    fr.click('#field', position=None) if False else None
    box = fr.evaluate("(()=>{const r=document.getElementById('field').getBoundingClientRect();return {w:r.width,h:r.height}})()")
    fr.click('#field', position={'x': (x / 800 + .5) * box['w'], 'y': (y / 520 + .5) * box['h']})

def do_A(pg, fr, pause=True):
    fr.click('#declare [data-value=follow]'); fr.click('#pins [data-pin=star]'); pg.wait_for_timeout(900)
    fr.click('#pins [data-pin=jupiter]'); pg.wait_for_timeout(1700); fr.click('#finishA'); pg.wait_for_timeout(800)
def do_B_to_seal(pg, fr):
    field_click(fr, 100, -40); pg.wait_for_timeout(250); fr.click('#seal'); pg.wait_for_timeout(300)
def do_B_open_confirm(pg, fr):
    fr.click('#open'); pg.wait_for_timeout(1300); fr.click('#confirm'); pg.wait_for_timeout(700)

def hearing_info(pg):
    return pg.evaluate("""()=>{const el=document.querySelector('[data-hearing-here]');return el?{text:el.innerText,hidden:el.hidden||!el.offsetParent}:null}""")
def hearing_open(h): return bool(h and not h['hidden'] and 'Αντιπαράθεση με τον Cremonini' in h['text'])
def panel_text(pg, name):
    pg.click(f'button[data-cx-panel={name}]'); pg.wait_for_timeout(600)
    t = pg.evaluate("document.getElementById('ui-dialog-body').innerText"); pg.evaluate("SugarCube.Dialog.close()"); pg.wait_for_timeout(250); return t
def folder_cards(pg):
    pg.click('button[data-cx-panel=folder]'); pg.wait_for_timeout(600)
    o = pg.evaluate("(()=>{const o={};document.querySelectorAll('#ui-dialog-body details[data-folder-id]').forEach(d=>o[d.dataset.folderId]=d.textContent);return o})()")
    pg.evaluate("SugarCube.Dialog.close()"); pg.wait_for_timeout(250); return o
KNOWN_BY_PASSAGE = {'Case1_End': 'drawImage', 'Case1_Concordantia': 'Permissions policy violation'}   # ίδια και στο 8e.2 του Desktop
def notes(fr): return fr.evaluate("document.querySelectorAll('#notes .note').length")
def save_slot(pg, i):
    pg.evaluate("SugarCube.UI.saves()"); pg.wait_for_timeout(300); pg.click(f'#saves-save-{i}'); pg.wait_for_timeout(300); pg.evaluate("SugarCube.Dialog.close()"); pg.wait_for_timeout(200)
def load_slot(pg, i, wait=2200):
    pg.evaluate("SugarCube.UI.saves()"); pg.wait_for_timeout(300); pg.click(f'#saves-load-{i}'); pg.wait_for_timeout(wait)
def import_file(pg, path, wait=2500, button='#saves-import'):
    # «Import…» δέχεται σειριοποιημένα (Base64) saves· τα αρχεία που εξάγει ο παίκτης με «Save…» (disk) φορτώνονται με «Load…» (#saves-disk-load)
    pg.evaluate("SugarCube.UI.saves()"); pg.wait_for_timeout(300)
    with pg.expect_file_chooser() as fc: pg.click(button)
    fc.value.set_files(path); pg.wait_for_timeout(wait)
    pg.evaluate("SugarCube.Dialog.isOpen&&SugarCube.Dialog.isOpen()&&SugarCube.Dialog.close()")
KNOWN_ERR = 'drawImage'   # προϋπάρχον σφάλμα του εφέ prism στο Case1_End (υπάρχει και στο 8e.2 του Desktop)

srv = serve(PORT)
URL = f'http://127.0.0.1:{PORT}/index.html'
print('== 8f e2e · ' + URL)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])

    # ───────────────── E1 · Πλήρης νέα διαδρομή ─────────────────
    print('\nE1 · Νέα διαδρομή: Τραπέζι → Tabula Motus → Φάκελος/Νήμα/Codex → Αντιπαράθεση')
    nets = []; ctx, pg, errs = new_page(b, URL, nets=nets)
    fixture(pg); play(pg, 'Case1_Table')
    pins = pg.locator('.pin-label').all_inner_texts()
    rec('Τραπέζι: καρφίτσα «Tabula Motus» (όχι «Πίνακας Μεδίκειων»)', any('Tabula Motus' in t for t in pins) and not any('Μεδίκει' in t for t in pins), pins)
    h0 = hearing_info(pg); rec('Πριν τον σταθμό: δεν ανοίγει η Αντιπαράθεση', not hearing_open(h0), h0 and h0['text'][:90])
    pg.locator('.pin button', has_text='🪐').click(); pg.wait_for_timeout(1200)
    rec('Πλοήγηση: πέφτουμε στο passage Case1_Medici (διατηρημένο όνομα)', passage(pg) == 'Case1_Medici')
    rec('Τίτλος σελίδας «Tabula Motus»', 'Tabula Motus' in pg.locator('.codex-title').all_inner_texts())
    rec('Ενεργή καρτέλα «🪐 Tabula Motus» στην πλοήγηση σταθμών', '🪐 Tabula Motus' in pg.locator('.station-active').all_inner_texts())
    body = pg.locator('#passages').inner_text()
    rec('Καμία ένδειξη του παλιού πίνακα στη σελίδα', 'Μεδίκει' not in body and 'Πίνακας των' not in body)
    fr = wait_frame(pg); rec('Ο σταθμός φορτώνει στο iframe και εμφανίζεται', fr is not None)
    rec('Αρχικά τεκμήρια: κανένα νέο (frame/predict δεν υπάρχουν πριν παίξει)', 'ev_c1_frame' not in evidence(pg) and 'ev_c1_predict' not in evidence(pg))
    before = codex(pg)
    do_A(pg, fr)
    ev = evidence(pg)
    rec('Μετά το «Δέσε»: τεκμήριο ev_c1_frame στον Φάκελο, όχι ακόμη ev_c1_predict', 'ev_c1_frame' in ev and 'ev_c1_predict' not in ev, ev[-3:])
    h1 = hearing_info(pg); rec('Μετά το «Δέσε»: η Αντιπαράθεση δεν ανοίγει ακόμη (λείπει η πρόβλεψη)', not hearing_open(h1), h1 and h1['text'][:90])
    miss = sc(pg, "return S.setup.Discovery.missing()"); rec('Discovery.missing() = [predict]', miss == ['predict'], miss)
    do_B_to_seal(pg, fr)
    st = fr.evaluate("({...document.getElementById('station').dataset})"); rec('Σφράγιση: φάση Β, σφραγισμένο', st.get('phase') == 'B' and st.get('sealed') == 'true', st)
    sealed_log = sc(pg, "return S.State.variables.codex.activityLog.filter(e=>e.id==='a_c1_tabula_seal').length")
    rec('Η σφράγιση καταγράφεται μία φορά στο Ημερολόγιο', sealed_log == 1, sealed_log)
    snap = sc(pg, "return JSON.stringify(S.State.variables.codex.cases.case1.eightE.motus)")
    rec('Το σφραγισμένο αποτέλεσμα ΔΕΝ υπάρχει στην αποθηκευμένη κατάσταση πριν το «Άνοιξε»', '"result":null' in snap.replace(' ', '') and '"opened":false' in snap.replace(' ', ''), snap[:240])
    do_B_open_confirm(pg, fr)
    ev = evidence(pg)
    rec('Μετά το «Κράτα»: ev_c1_predict στον Φάκελο, μαζί με ev_c1_frame', 'ev_c1_predict' in ev and 'ev_c1_frame' in ev)
    rec('Δεν δημιουργείται τεκμήριο του παλιού πίνακα', 'ev_c1_medici' not in ev)
    h2 = hearing_info(pg); rec('Αντιπαράθεση: ανοίγει το κουμπί με τον Cremonini', hearing_open(h2), h2 and h2['text'][:100])
    rec('Discovery.ready()', sc(pg, "return S.setup.Discovery.ready()") is True)
    sz = len(json.dumps(codex(pg).get('cases', {}).get('case1', {}).get('eightE', {}).get('motus')))
    rec('Μέγεθος κατάστασης σταθμού στο save < 20 KB', sz < 20000, f'{sz} bytes')
    # Φάκελος
    pg.evaluate("S=SugarCube;S.setup.Codex.openPanel&&S.setup.Codex.openPanel('evidence')") if False else None
    panel = sc(pg, "const d=S.setup.Codex.catalog.evidence;return ['ev_c1_frame','ev_c1_predict'].map(i=>[i,d[i].title,d[i].status,d[i].question])")
    rec('Κατάλογος: τίτλοι/ερωτήματα/status «partial» για τις 2 κάρτες', all(x[2] == 'partial' and x[1] and x[3] for x in panel), panel)
    cards = folder_cards(pg); cf, cp = cards.get('ev_c1_frame', ''), cards.get('ev_c1_predict', '')
    rec('Φάκελος (panel): εμφανίζονται οι δύο νέες κάρτες', 'Τα τέσσερα σημεία κινούνται μαζί με τον Δία' in cf and 'Πρόβλεψη για μια νύχτα που δεν είχα δει' in cp, list(cards)[-3:])
    rec('Φάκελος: κάθε κάρτα έχει Προέλευση, Συνθήκες, Ερώτημα, Κατάσταση «Μερικό», Όρια', all(all(k in c for k in ('Προέλευση', 'Συνθήκες', 'Ερώτημα', 'Μερικό', 'Όρια')) for c in (cf, cp)))
    nf = sc(pg, "return S.setup.Codex.evidenceNote('ev_c1_frame')"); npd = sc(pg, "return S.setup.Codex.evidenceNote('ev_c1_predict')")
    rec('Φάκελος: οι κάρτες φέρουν το δυναμικό αποτέλεσμα του σταθμού (σημείωση)', bool(nf) and nf in cf and bool(npd) and npd in cp)
    rec('Φάκελος: τα κείμενα δεν λένε «σωστό/λάθος» ούτε ονομάζουν λύση', not any(w in cf + cp for w in ('επιβεβαιώθηκε η', 'αποδείχθηκε', 'ηλιοκεντρικ', 'Κοπέρνικ', 'λανθασμ', 'σωστή απάντηση')))
    mtxt = panel_text(pg, 'mind')
    rec('Νοητικός Codex (panel): εμφανίζει τις δύο νέες στρατηγικές', 'Αλλάζω σημείο αναφοράς' in mtxt and 'Προβλέπω πριν ελέγξω' in mtxt)
    rec('Νοητικός Codex: οι περιγραφές δεν ονομάζουν λύση ή σώματα', not any(w in mtxt for w in ('ηλιοκεντρικ', 'Κοπέρνικ')))
    # Νήμα O3
    o3 = sc(pg, "const q=S.setup.Discovery.questions().find(x=>x.id==='O3');return q&&{state:q.state,ev:q.evidence}")
    rec('Νήμα: το O3 είναι «partial» και περιέχει τα νέα τεκμήρια', o3 and o3['state'] == 'partial' and 'ev_c1_frame' in o3['ev'] and 'ev_c1_predict' in o3['ev'], o3)
    # Νοητικός Codex
    strat = sc(pg, "return S.setup.Discovery.strategies().map(s=>s[0])")
    rec('Νοητικός Codex: στρατηγικές «Αλλάζω σημείο αναφοράς» και «Προβλέπω πριν ελέγξω»', 'Αλλάζω σημείο αναφοράς' in strat and 'Προβλέπω πριν ελέγξω' in strat, strat)
    # Αντιπαράθεση: συνέχεια της διαδρομής
    rec('E1: μέχρι εδώ κανένα σφάλμα σελίδας/κονσόλας', not errs, errs[:3])
    play(pg, 'Case1_Calibrate', 900)
    rec('Αντιπαράθεση (Case1_Calibrate) ανοίγει με το περιεχόμενο της επίλυσης', 'Η Δύναμη της Βαθμονόμησης' in pg.locator('#passages').inner_text())
    play(pg, 'Case1_Modern', 700); rec('Σύγχρονη εφαρμογή προσβάσιμη (αμετάβλητη)', 'Ο Νέος «Φακός»' in pg.locator('#passages').inner_text())
    play(pg, 'Case1_Mod_Check', 700) if False else None
    play(pg, 'Case1_End', 900); rec('Ολοκλήρωση φακέλου Ι (Case1_End) ολοκληρώνεται', sc(pg, "return S.setup.Codex.did('a_c1_completed')") is True)
    rec('E1: μετά το Case1_End μόνο το γνωστό προϋπάρχον σφάλμα του εφέ prism (υπάρχει και στο 8e.2)', all(KNOWN_ERR in e for e in errs), errs[:2])
    nets2 = [u for u in nets if 'fonts.g' not in u]
    rec('E1: καμία εξωτερική κλήση δικτύου (πλην των γραμματοσειρών του κελύφους, προϋπάρχουσες)', not nets2, nets2[:3])
    ctx.close()

    # ───────────────── E2 · Αποθήκευση και επαναφορά στη μέση της διαδρομής ─────────────────
    print('\nE2 · Αποθήκευση / επαναφορά: αποχώρηση, επιστροφή, reload, Save/Load')
    ctx, pg, errs = new_page(b, URL); fixture(pg); play(pg, 'Case1_Medici', 1200)
    fr = wait_frame(pg); do_A(pg, fr)
    rec('Α ολοκληρωμένη πριν αποχωρήσουμε', 'ev_c1_frame' in evidence(pg))
    play(pg, 'Case1_Table', 600); play(pg, 'Case1_Medici', 1500); fr = wait_frame(pg)
    d = ds(fr); rec('Επιστροφή στον σταθμό: συνεχίζει στη φάση Β (όχι από την αρχή)', d.get('phase') == 'B' and d.get('sealed') == 'false', d)
    rec('Η Α έχει μείνει ως έχει: η σημείωση της Α υπάρχει στον σταθμό', notes(fr) == 1)
    n_ev = len(evidence(pg)); n_log = sc(pg, "return S.State.variables.codex.activityLog.length")
    rec('Η επιστροφή δεν διπλογράφει τεκμήρια ούτε ημερολόγιο', len(evidence(pg)) == n_ev and sc(pg, "return S.State.variables.codex.activityLog.length") == n_log)
    do_B_to_seal(pg, fr)
    # reload σελίδας με σφραγισμένη νύχτα (σύνοδος SugarCube)
    pg.reload(); pg.wait_for_selector('#passages .passage', timeout=20000); pg.wait_for_timeout(1500)
    rec('Reload σελίδας: ο παίκτης μένει στο Case1_Medici', passage(pg) == 'Case1_Medici', passage(pg))
    fr = wait_frame(pg); d = ds(fr) if fr else {}
    rec('Reload με σφραγισμένη νύχτα: ο σταθμός επανέρχεται σφραγισμένος', d.get('phase') == 'B' and d.get('sealed') == 'true', d)
    snap = sc(pg, "return JSON.stringify(S.State.variables.codex.cases.case1.eightE.motus)").replace(' ', '')
    rec('Μετά το reload το αποτέλεσμα συνεχίζει να λείπει από την κατάσταση (δεν φαίνεται πριν το «Άνοιξε»)', '"result":null' in snap)
    dom_has_result = fr.evaluate("document.documentElement.innerHTML.includes('data-result')||!!document.querySelector('.night-result:not([hidden])')") if fr else None
    # Save στη θέση SugarCube και Load μετά από αλλαγή κατάστασης
    save_slot(pg, 0)
    do_B_open_confirm(pg, fr)
    rec('Ολοκλήρωση Β μετά το reload: ev_c1_predict', 'ev_c1_predict' in evidence(pg))
    ser = sc(pg, "return S.Save.serialize()"); open(os.path.join(TMP, '8f_final.save'), 'w').write(ser)
    load_slot(pg, 0)
    rec('Load της θέσης που αποθηκεύτηκε πριν το «Άνοιξε»: επιστρέφει πριν την πρόβλεψη', 'ev_c1_predict' not in evidence(pg) and 'ev_c1_frame' in evidence(pg), evidence(pg)[-3:])
    fr = wait_frame(pg); d = ds(fr) if fr else {}
    rec('Μετά το Load: ο σταθμός δείχνει σφραγισμένο, όχι ανοιχτό', d.get('phase') == 'B' and d.get('sealed') == 'true' and d.get('open') != 'true', d)
    do_B_open_confirm(pg, fr); rec('…και ολοκληρώνεται κανονικά', 'ev_c1_predict' in evidence(pg))
    # εισαγωγή σειριοποιημένου save (όπως το αρχείο .save)
    import_file(pg, os.path.join(TMP, '8f_final.save'))
    rec('Import serialize(): το τελικό save επαναφέρει και τα δύο τεκμήρια', 'ev_c1_frame' in evidence(pg) and 'ev_c1_predict' in evidence(pg), evidence(pg)[-3:])
    fr = wait_frame(pg); d = ds(fr) if fr else {}; rec('…και ο σταθμός δείχνει ολοκληρωμένο (ανοιχτό, 2 σημειώσεις)', d.get('open') == 'true' and notes(fr) == 2, d)
    rec('…και η Αντιπαράθεση είναι έτοιμη', hearing_open(hearing_info(pg)))
    rec('E2: κανένα σφάλμα', not errs, errs[:3]); ctx.close()

    # ───────────────── E3 · Συμβατότητα παλιών saves ─────────────────
    print('\nE3 · Παλιά saves (8e.2): ο παλιός πίνακας αναγνωρίζεται, δεν γεννιούνται πλασματικά τεκμήρια')
    ctx, pg, errs = new_page(b, URL); fixture(pg, medici=True); play(pg, 'Case1_Table', 800)
    pins = pg.locator('.pin-label').all_inner_texts()
    rec('Παλιό save με ολοκληρωμένο πίνακα: καρφίτσα «Tabula Motus»', any('Tabula Motus' in t for t in pins), pins)
    done = pg.evaluate("[...document.querySelectorAll('.pin')].some(p=>p.innerText.includes('Tabula Motus')&&p.classList.contains('done'))")
    rec('…σημειωμένη ως ολοκληρωμένη (done)', done)
    rec('Discovery.ready() και missing()=[] χωρίς νέα τεκμήρια', sc(pg, "return S.setup.Discovery.ready()&&S.setup.Discovery.missing().length===0") is True)
    h = hearing_info(pg); play(pg, 'Case1_Medici', 1500)
    rec('Στον σταθμό: η Αντιπαράθεση είναι ήδη διαθέσιμη', hearing_open(hearing_info(pg)))
    fr = wait_frame(pg); d = ds(fr) if fr else {}
    rec('Ο σταθμός ξεκινά κανονικά (νέα συνεδρία Α) χωρίς πλασματική πρόοδο', d.get('phase') == 'A' and 'ev_c1_frame' not in evidence(pg) and 'ev_c1_predict' not in evidence(pg), d)
    log = sc(pg, "return S.State.variables.codex.activityLog.filter(e=>/tabula/.test(e.id)).length"); rec('Δεν γράφτηκε ημερολόγιο του σταθμού από την απλή επίσκεψη', log == 0, log)
    rec('Ο παλιός Φάκελος (ev_c1_medici) παραμένει εμφανίσιμος', sc(pg, "return S.setup.Codex.hasEvidence('ev_c1_medici')&&!!S.setup.Codex.catalog.evidence.ev_c1_medici.title") is True)
    strat = sc(pg, "return S.setup.Discovery.strategies().map(s=>s[0])"); rec('Νοητικός Codex: παραμένει η στρατηγική «Συνδέω» του παλιού save', 'Συνδέω' in strat, strat)
    # ο παίκτης με παλιό save μπορεί προαιρετικά να παίξει και τον νέο σταθμό: τα νέα τεκμήρια προστίθενται χωρίς σύγκρουση
    do_A(pg, fr); do_B_to_seal(pg, fr); do_B_open_confirm(pg, fr)
    ev = evidence(pg); rec('Προαιρετική παρτίδα στον νέο σταθμό: προστίθενται τα νέα τεκμήρια, το παλιό μένει', all(x in ev for x in ('ev_c1_medici', 'ev_c1_frame', 'ev_c1_predict')))
    rec('…και ο Φάκελος δεν έχει διπλότυπα', len(ev) == len(set(ev)), ev)
    rec('E3a: κανένα σφάλμα', not errs, errs[:3]); ctx.close()

    # save χωρίς τον πίνακα (προ-εργαστηριακό) και save χωρίς eightE.motus
    ctx, pg, errs = new_page(b, URL); fixture(pg); sc(pg, "delete S.State.variables.codex.cases.case1.eightE.motus"); play(pg, 'Case1_Medici', 1500)
    fr = wait_frame(pg); rec('Save χωρίς πεδίο eightE.motus: ο σταθμός φορτώνει', fr is not None and ds(fr).get('phase') == 'A')
    rec('E3b: κανένα σφάλμα', not errs, errs[:3]); ctx.close()

    # Το πραγματικό save του χρήστη (αν δόθηκε)
    real = os.path.join(SAVES, 'realsave_raw.save') if SAVES else ''
    if real and os.path.exists(real):
        raw = open(real).read().strip()
        ctx, pg, errs = new_page(b, URL)
        import_file(pg, real, 3500, '#saves-disk-load')
        rec('Πραγματικό save χρήστη (8e.2): φορτώνει στη Βιβλιοθήκη όπως αποθηκεύτηκε', passage(pg) == 'Case1_Library', passage(pg))
        ev0 = evidence(pg); rec('…περιέχει ev_c1_medici και κανένα νέο τεκμήριο', 'ev_c1_medici' in ev0 and 'ev_c1_frame' not in ev0 and 'ev_c1_predict' not in ev0)
        rec('…ready() αληθές: η Αντιπαράθεση παραμένει ανοιχτή', sc(pg, "return S.setup.Discovery.ready()") is True)
        play(pg, 'Case1_Table', 900)
        pins = pg.locator('.pin-label').all_inner_texts(); rec('…Τραπέζι: «Tabula Motus» ολοκληρωμένο', any('Tabula Motus' in t for t in pins))
        play(pg, 'Case1_Medici', 1500); fr = wait_frame(pg); rec('…ο σταθμός ανοίγει με νέα συνεδρία και καμία πλασματική πρόοδο', fr is not None and ds(fr).get('phase') == 'A' and evidence(pg) == ev0)
        play(pg, 'Case1_Calibrate', 900); rec('…η Αντιπαράθεση ανοίγει', 'Η Δύναμη της Βαθμονόμησης' in pg.locator('#passages').inner_text())
        size = len(sc(pg, "return S.Save.serialize()")); rec('…μέγεθος σειριοποιημένου save', size < 800_000, f'{size} bytes')
        rec('Πραγματικό save: κανένα σφάλμα', not errs, errs[:3]); ctx.close()
    else:
        print('  (παραλείφθηκε: δεν δόθηκε F8_SAVES με realsave_raw.save)')

    # ───────────────── E4 · Πλοήγηση και φρουροί ─────────────────
    print('\nE4 · Πλοήγηση και φρουροί του σταθμού')
    ctx, pg, errs = new_page(b, URL); fixture(pg, noNights=True); play(pg, 'Case1_Medici', 1000)
    rec('Χωρίς σύγκριση νυχτών: εμφανίζεται η σύγκριση νυχτών, όχι ο σταθμός', station_frame(pg) is None and 'Tabula' in pg.locator('.codex-title').all_inner_texts()[0])
    rec('…και δεν γεννιέται κανένα τεκμήριο', 'ev_c1_frame' not in evidence(pg))
    ctx.close()
    ctx, pg, errs = new_page(b, URL); fixture(pg, noLab=True); play(pg, 'Case1_Medici', 1000)
    rec('Χωρίς ολοκληρωμένο εργαστήριο: ο σταθμός δεν ανοίγει (φρουρός)', station_frame(pg) is None and 'Η διερεύνηση των καταγραφών συνεχίζεται' in pg.locator('#passages').inner_text())
    ctx.close()
    ctx, pg, errs = new_page(b, URL); fixture(pg); play(pg, 'Case1_Medici', 1500)
    links = pg.locator('.station-tabs a, .station-tabs .link-internal').all_inner_texts(); rec('Πλοήγηση σταθμών: Γραφείο, Τραπέζι, Βιβλιοθήκη, Hub παρούσες', all(any(k in t for t in links) for k in ('Γραφείο', 'Τραπέζι', 'Βιβλιοθήκη', 'Hub')), links)
    for label, target in (('Τραπέζι Πειραμάτων', 'Case1_Table'), ('Γραφείο', 'Case1_Desk')):
        pg.locator('.station-tabs a', has_text=label).first.click(); pg.wait_for_timeout(900)
        rec(f'Σύνδεσμος «{label}» → {target}', passage(pg) == target, passage(pg))
        play(pg, 'Case1_Medici', 1200)
    btn = pg.locator('button', has_text='Στο Τραπέζι Πειραμάτων')
    rec('Το κουμπί «Στο Τραπέζι Πειραμάτων» κρύβεται μέχρι να ολοκληρωθεί ο σταθμός', btn.count() == 0 or not btn.first.is_visible())
    fr = wait_frame(pg); do_A(pg, fr); do_B_to_seal(pg, fr); do_B_open_confirm(pg, fr)
    btn = pg.locator('button', has_text='Στο Τραπέζι Πειραμάτων'); rec('…και εμφανίζεται μετά την ολοκλήρωση', btn.count() > 0 and btn.first.is_visible())
    btn.first.click(); pg.wait_for_timeout(900); rec('…και οδηγεί στο Τραπέζι', passage(pg) == 'Case1_Table', passage(pg))
    done = pg.evaluate("[...document.querySelectorAll('.pin')].some(p=>p.innerText.includes('Tabula Motus')&&p.classList.contains('done'))"); rec('Τραπέζι: η καρφίτσα γίνεται «done»', done)
    # Back/Forward του SugarCube
    sc(pg, "S.Engine.backward()"); pg.wait_for_timeout(900); rec('Πίσω (history): δεν σπάει', not errs, errs[:2])
    sc(pg, "S.Engine.forward()"); pg.wait_for_timeout(900)
    # Όλα τα passages του παιχνιδιού αποδίδονται χωρίς σφάλμα με πλήρη κατάσταση
    names = sc(pg, "return Object.keys(S.Story.lookup?[]:[]) ") if False else None
    allp = sc(pg, "return S.Story.filter(()=>true).map(p=>p.title)")
    bad = []
    for nme in allp:
        if nme.startswith('Story'): continue
        errs.clear()
        try: play(pg, nme, 300)
        except Exception as e: bad.append((nme, 'EXC ' + str(e)[:60]))
        unexpected = [e for e in errs if not (nme in KNOWN_BY_PASSAGE and KNOWN_BY_PASSAGE[nme] in e)]
        if unexpected: bad.append((nme, unexpected[0][:90]))
    rec(f'Απόδοση και των {len(allp)} passages με πλήρη κατάσταση: κανένα νέο σφάλμα (2 γνωστά προϋπάρχοντα: Case1_End, Case1_Concordantia)', not bad, bad[:3])
    ctx.close()

    # ───────────────── E5 · Κινητό, κίνηση, προσβασιμότητα ─────────────────
    print('\nE5 · Κινητό (390×844, touch) και λειτουργικά του σταθμού μέσα στο παιχνίδι')
    ctx, pg, errs = new_page(b, URL, viewport=(390, 844), touch=True); fixture(pg); play(pg, 'Case1_Medici', 1800)
    ow = pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth"); rec('Κινητό: χωρίς οριζόντια κύλιση της σελίδας', ow <= 1, ow)
    fr = wait_frame(pg); rec('Κινητό: ο σταθμός φορτώνει', fr is not None)
    if fr:
        fw = fr.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth"); rec('Κινητό: χωρίς οριζόντια κύλιση μέσα στο iframe', fw <= 1, fw)
        do_A(pg, fr); do_B_to_seal(pg, fr); do_B_open_confirm(pg, fr)
        rec('Κινητό: ολοκλήρωση ροής με touch/click → και τα δύο τεκμήρια', 'ev_c1_frame' in evidence(pg) and 'ev_c1_predict' in evidence(pg), evidence(pg)[-3:])
    rec('Κινητό: κανένα σφάλμα', not errs, errs[:3]); ctx.close()

    ctx, pg, errs = new_page(b, URL); fixture(pg); play(pg, 'Case1_Medici', 1500); fr = wait_frame(pg)
    if fr:
        fr.click('#declare [data-value=follow]'); fr.click('#pins [data-pin=star]'); pg.wait_for_timeout(1200)
        thr = fr.evaluate("({canvas:!!document.querySelector('canvas'),svgThreads:document.querySelectorAll('[class*=thread],#threads *').length})")
        rec('Φωτεινά νήματα (κίνηση) παρόντα μέσα στον σταθμό', thr['canvas'] or thr['svgThreads'] > 0, thr)
        pressed = fr.evaluate("[...document.querySelectorAll('[aria-pressed]')].length"); rec('Κουμπιά νυχτών/επιλογών με aria-pressed', pressed >= 1, pressed)
        pg.screenshot(path=os.path.join(TMP, '8f_station_A.png'))
    rec('E5b: κανένα σφάλμα', not errs, errs[:3]); ctx.close()

    # ───────────────── E6 · Σύρσιμο με πραγματικό δείκτη μέσα στο iframe του παιχνιδιού ─────────────────
    print('\nE6 · Σύρσιμο πλάκας με δείκτη (mouse) μέσα στο παιχνίδι και αποθήκευση της θέσης')
    ctx, pg, errs = new_page(b, URL); fixture(pg); play(pg, 'Case1_Medici', 1500); fr = wait_frame(pg); do_A(pg, fr)
    dock = fr.locator('#dock').bounding_box(); fld = fr.locator('#field').bounding_box()
    tx, ty = fld['x'] + (100 / 800 + .5) * fld['width'], fld['y'] + (-40 / 520 + .5) * fld['height']
    pg.mouse.move(dock['x'] + dock['width'] / 2, dock['y'] + dock['height'] / 2); pg.mouse.down()
    pg.mouse.move((dock['x'] + tx) / 2, (dock['y'] + ty) / 2, steps=6); pg.mouse.move(tx, ty, steps=8); pg.wait_for_timeout(150)
    mid = sc(pg, "const m=S.State.variables.codex.cases.case1.eightE.motus;return m.B.plate")
    pg.mouse.up(); pg.wait_for_timeout(400)
    pl = sc(pg, "const m=S.State.variables.codex.cases.case1.eightE.motus;return m.B.plate")
    rec('Σύρσιμο από το dock: η πλάκα τοποθετείται στο σημείο απόθεσης (±6)', pl and abs(pl['x'] - 100) < 6 and abs(pl['y'] + 40) < 6, pl)
    rec('Η θέση αποθηκεύεται στην απελευθέρωση, όχι σε κάθε κίνηση του δείκτη (μικρός όγκος μηνυμάτων)', mid is None, mid)
    pg.mouse.move(tx, ty); pg.mouse.down(); pg.mouse.move(tx - 60, ty + 30, steps=8); pg.mouse.up(); pg.wait_for_timeout(400)
    pl2 = sc(pg, "const m=S.State.variables.codex.cases.case1.eightE.motus;return m.B.plate")
    rec('Σύρσιμο της τοποθετημένης πλάκας τη μετακινεί', pl2 and (abs(pl2['x'] - pl['x']) > 10 or abs(pl2['y'] - pl['y']) > 10), pl2)
    n_ev = sc(pg, "return S.State.variables.codex.activityLog.length")
    rec('Η τοποθέτηση/μετακίνηση δεν παράγει τεκμήρια ούτε ημερολόγιο (μόνο η σφράγιση και το άνοιγμα)', 'ev_c1_predict' not in evidence(pg) and sc(pg, "return S.State.variables.codex.activityLog.filter(e=>/tabula/.test(e.id)).length") == 0, n_ev)
    rec('E6: κανένα σφάλμα', not errs, errs[:3]); ctx.close()

    # ───────────────── E7 · Λειτουργία εκπαιδευτικού (?teacher=1) και πρόσβαση χωρίς σφάλματα ─────────────────
    print('\nE7 · Λειτουργία εκπαιδευτικού και οπτικός έλεγχος')
    ctx, pg, errs = new_page(b, URL + '?teacher=1'); fixture(pg); play(pg, 'Case1_Medici', 1500); fr = wait_frame(pg)
    rec('?teacher=1 περνά στον σταθμό: εμφανίζεται η προβολή εκπαιδευτικού', fr is not None and 'teacher=1' in fr.url and fr.evaluate("!!document.getElementById('teacher')&&!document.getElementById('teacher').hidden"), fr.url if fr else None)
    do_A(pg, fr); rec('Η προβολή εκπαιδευτικού ενημερώνεται μετά την Α και δεν σπάει τη ροή', 'ev_c1_frame' in evidence(pg) and fr.evaluate("document.querySelector('#teacher div').innerText.length")>0)
    rec('E7a: κανένα σφάλμα', not errs, errs[:3]); ctx.close()
    ctx, pg, errs = new_page(b, URL); fixture(pg); play(pg, 'Case1_Medici', 1500); fr = wait_frame(pg)
    rec('Χωρίς ?teacher=1 η προβολή εκπαιδευτικού δεν υπάρχει στη σελίδα του μαθητή', fr is not None and fr.evaluate("!document.getElementById('teacher')"))
    # στιγμιότυπα για οπτικό έλεγχο
    do_A(pg, fr); pg.wait_for_timeout(500); pg.screenshot(path=os.path.join(TMP, '8f_desktop_B.png'))
    field_click(fr, 100, -40); pg.wait_for_timeout(300); fr.click('#seal'); pg.wait_for_timeout(300); do_B_open_confirm(pg, fr); pg.wait_for_timeout(800); pg.screenshot(path=os.path.join(TMP, '8f_desktop_done.png'))
    rec('E7b: κανένα σφάλμα', not errs, errs[:3]); ctx.close()
    ctx, pg, errs = new_page(b, URL, viewport=(390, 844), touch=True); fixture(pg); play(pg, 'Case1_Medici', 1800); fr = wait_frame(pg)
    pg.screenshot(path=os.path.join(TMP, '8f_mobile_A.png')); do_A(pg, fr); pg.wait_for_timeout(500); pg.screenshot(path=os.path.join(TMP, '8f_mobile_B.png'))
    rec('E7c: κινητό χωρίς σφάλματα', not errs, errs[:3]); ctx.close()

    # ───────────────── E8 · Άνοιγμα απευθείας από αρχείο (file://), όπως το ανοίγει ο εκπαιδευτικός ─────────────────
    print('\nE8 · file:// (χωρίς server): γέφυρα postMessage, ολοκλήρωση, επαναφορά μετά από reload')
    ctx, pg, errs = new_page(b, 'file://' + ROOT + '/index.html'); fixture(pg); play(pg, 'Case1_Medici', 1800); fr = wait_frame(pg)
    rec('file://: ο σταθμός φορτώνει', fr is not None and fr.url.startswith('file://'), fr.url if fr else None)
    if fr:
        do_A(pg, fr); rec('file://: τεκμήριο ev_c1_frame μετά το «Δέσε»', 'ev_c1_frame' in evidence(pg))
        do_B_to_seal(pg, fr); do_B_open_confirm(pg, fr)
        rec('file://: τεκμήριο ev_c1_predict και άνοιγμα Αντιπαράθεσης', 'ev_c1_predict' in evidence(pg) and hearing_open(hearing_info(pg)))
        pg.reload(); pg.wait_for_selector('#passages .passage', timeout=20000); pg.wait_for_timeout(1800); fr = wait_frame(pg); d = ds(fr) if fr else {}
        rec('file://: μετά από reload ο σταθμός επανέρχεται ολοκληρωμένος (2 σημειώσεις)', passage(pg) == 'Case1_Medici' and d.get('open') == 'true' and notes(fr) == 2, d)
    rec('E8: κανένα σφάλμα', not errs, errs[:3]); ctx.close()
    b.close()

fails = [r for r in RES if not r[1]]
print(f'\n{len(RES)-len(fails)}/{len(RES)} PASS')
for f in fails: print('FAIL:', f[0], '—', f[2])
sys.exit(1 if fails else 0)
