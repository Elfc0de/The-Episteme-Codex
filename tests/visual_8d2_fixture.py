from pathlib import Path
import os
import tempfile
out=Path(tempfile.mkdtemp(prefix='codex8d2_fixture_'))
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
css=(root/'src/story.css').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'],timeout=8000)
 page=b.new_page(viewport={'width':1366,'height':768},reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 page.set_content('<!doctype html><html lang="el"><head><style>'+css+'\nbody{background:#15201b!important;margin:0!important}#passages{max-width:1000px!important;margin:15px auto!important;padding:0 12px!important}.passage{display:block!important;opacity:1!important;}</style></head><body><main id="passages"><div class="passage" id="scene"></div></main></body></html>',wait_until='domcontentloaded',timeout=8000)
 page.add_script_tag(content="window.Config={history:{}};window.setup={};window.State={variables:{}};window.Macro={add(){}};window.jQuery=()=>({on(){}});window.Engine={play(p){window.lastPassage=p}};window.Dialog={setup(){let old=document.querySelector('#fixture-dialog');if(old)old.remove();let d=document.createElement('div');d.id='fixture-dialog';document.body.appendChild(d);},body(){return document.querySelector('#fixture-dialog');},open(){}};")
 for name in ['00_core.js','10_ui.js','30_tower.js','55_discovery.js']:
  page.add_script_tag(content=(root/'src/js'/name).read_text())
 page.evaluate("""() => {let C=setup.Codex;State.variables.codex=C.newState();C.addEvidence('ev_c1_concord');C.addEvidence('ev_c1_letter');C.pinNote('l_stick');C.pinNote('l_illusion');let r=document.querySelector('#scene');r.append(setup.Discovery.make('Case1_Tower'),setup.Tower.render());}""")
 assert page.locator('.ec-thread-fold').count()==1
 assert not page.locator('.ec-thread-fold').evaluate('(e)=>e.open')
 page.get_by_role('button',name='Σημαία',exact=True).click()
 page.get_by_role('button',name='Ύφασμα',exact=True).click()
 page.locator('#tm-focus').fill('62')
 page.get_by_role('button',name='Κατέγραψε',exact=True).click()
 page.get_by_role('button',name='Κατέγραψε',exact=True).click()
 page.get_by_role('button',name='Επαλήθευσε',exact=True).click()
 assert page.locator('.tm-review').count()==0
 assert page.locator('.tm-overlay').count()==1
 page.locator('.tm-overlay>summary').click()
 page.locator('.tm-overlay input').fill('80')
 assert page.locator('.tm-overlay-front').evaluate('(e)=>e.style.opacity')=='0.8'
 page.locator('.tm-claim').nth(2).click()
 assert page.evaluate("setup.Codex.hasEvidence('ev_c1_inconclusive')")
 assert not page.evaluate("setup.Codex.hasEvidence('ev_c1_terrestrial')")
 page.get_by_role('button',name='Έμβλημα',exact=True).click()
 page.get_by_role('button',name='Κατέγραψε',exact=True).click()
 page.get_by_role('button',name='Επαλήθευσε',exact=True).click()
 assert page.locator('.tm-review').count()==0
 page.evaluate('window.scrollTo(0,0)')
 page.screenshot(path=str(out/'day.png'),full_page=True)
 page.locator('.tm-claim').nth(0).click()
 assert page.evaluate("setup.Codex.hasEvidence('ev_c1_terrestrial')")
 page.get_by_role('button',name='Νύχτα',exact=True).click()
 page.get_by_role('button',name='Φανός',exact=True).click()
 page.get_by_role('button',name='Φωτεινά σημεία',exact=True).click()
 page.get_by_role('button',name='Κατέγραψε',exact=True).click()
 page.get_by_role('button',name='Επαλήθευσε',exact=True).click()
 assert page.locator('.tm-review').count()==0
 page.evaluate('window.scrollTo(0,0)')
 page.screenshot(path=str(out/'night.png'),full_page=True)
 page.locator('.tm-claim').nth(2).click()
 assert page.evaluate("setup.Codex.hasEvidence('ev_c1_lantern')")
 assert page.evaluate("!setup.Discovery.questions().some(q=>q.id==='lantern')")
 page.evaluate("setup.Codex.openPanel('folder','ev_c1_terrestrial')")
 assert page.locator('#fixture-dialog .tm-archive-grid').count()==3
 assert page.locator('#fixture-dialog .tm-archive-pane .tm-snapshot').count()==6
 assert 'Σχετική μεταγενέστερη καταγραφή' in page.locator('#fixture-dialog').inner_text()
 page.evaluate("document.querySelector('#fixture-dialog').remove()")
 page.get_by_role('button',name='Επιστροφή στο Τραπέζι Πειραμάτων',exact=True).click()
 assert page.evaluate('window.lastPassage')=='Case1_Table'
 page.set_viewport_size({'width':390,'height':844})
 page.evaluate('window.scrollTo(0,0)')
 page.screenshot(path=str(out/'mobile.png'),full_page=True)
 print('fixture width:',page.evaluate('({document:document.documentElement.scrollWidth, viewport:innerWidth})'))
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2')
 print('Browser errors:',errors)
 assert not errors
 print('PASS: isolated real Chromium DOM fixture, click/keyboard-compatible controls, moving record, day/night, evidence, overlay and 390px viewport. Not full SugarCube playthrough.')
 print('Screenshots:',out)
 b.close()
