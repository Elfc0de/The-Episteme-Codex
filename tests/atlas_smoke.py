"""Increment 5 smoke tests. python tests/atlas_smoke.py (requires Python Playwright, Chromium)."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH', '/usr/bin/chromium'), args=['--no-sandbox','--disable-dev-shm-usage'])
    for mode,w,h in [('desktop',1280,800),('mobile',390,844)]:
        ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=mode=='mobile',is_mobile=mode=='mobile',reduced_motion='reduce')
        page=ctx.new_page(); errors=[]; page.on('pageerror',lambda e: errors.append(str(e)))
        page.route('https://**/*',lambda route: route.abort())
        page.goto((root/'index.html').as_uri());page.wait_for_selector('#passages .passage')
        def passage(): return page.evaluate('SugarCube.State.passage')
        def case(): return page.evaluate('SugarCube.State.variables.codex.cases.case1')
        def count(): return page.evaluate("SugarCube.State.variables.codex.activityLog.filter(e=>e.id==='a_c1_atlas_reveal').length")
        def click(text): page.locator('#passages').get_by_role('button',name=text,exact=True).click()
        page.locator('#passages button',has_text='Κατάλαβα').click();page.locator('#passages a',has_text='Γαλιλαίος: Αυθεντία').click()
        page.wait_for_selector('.atlas-range'); assert passage()=='Case1_Atlas'
        page.locator('.atlas-range').focus();page.keyboard.press('End');assert case()['atlas']['angle']==360
        click('Δίας');assert case()['atlas']['selected']=='Δίας'
        click('Εξέτασε την καταγραφή');assert case()['atlas']['stage']==1
        click('Τοποθέτησε τον αναλυτικό φακό');assert count()==1 and not case()['evidence']
        assert page.locator('.atlas-table tbody tr').count()==6
        page.locator('.atlas-data summary').click();assert page.locator('.atlas-table').is_visible()
        page.wait_for_timeout(350);page.reload();page.wait_for_selector('.atlas-question');assert count()==1 and case()['atlas']['inspected']
        page.evaluate('SugarCube.Save.slots.save(2)');click('Επιστροφή στον Άτλαντα');assert case()['atlas']['stage']==0
        page.evaluate('SugarCube.Save.slots.load(2)');page.wait_for_selector('.atlas-question');assert case()['atlas']['stage']==1 and count()==1
        click('Εξέτασε το σημειωματάριο');page.wait_for_selector('.dc-seg');assert passage()=='Case1_Notebook' and 'ev_c1_notes' in case()['evidence']
        page.locator('#passages a',has_text='Γραφείο (Πάδοβα)').click();assert passage()=='Case1_Desk'
        page.locator('#passages a',has_text='Άτλας').click();page.wait_for_selector('.atlas-question');assert count()==1
        click('Στο Γραφείο');assert passage()=='Case1_Desk'
        page.locator('#passages a',has_text='Hub').click();page.locator('#passages a',has_text='Γαλιλαίος: Αυθεντία').click();assert passage()=='Case1_Desk'
        assert not errors,errors
        print(mode, 'PASS: entry, rotation, selection, reveal, six points, table, reload, save/load, notebook, revisit, hub, no JS errors')
        ctx.close()
    browser.close()
