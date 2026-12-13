"""Increment 6b browser smoke test; requires Chromium and Python Playwright."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(1280,800),(390,844)]:
        page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
        page.route('https://**/*',lambda route:route.abort())
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((root/'index.html').as_uri());page.wait_for_selector('#passages .passage')
        page.locator('#passages button',has_text='Κατάλαβα').click()
        page.evaluate("SugarCube.Engine.play('Library_Shelves')")
        page.locator('.pin button',has_text='📖').click()
        assert page.locator('.bib-path').count()==3
        def link(t): page.locator('#passages a',has_text=t).first.click()
        def count(): return page.evaluate('SugarCube.State.variables.codex.activityLog.length')
        before=count();link('Δες το παράδειγμα');page.get_by_role('button',name='Τοποθέτησε κόκκινο γυαλί').click();assert 'παρέμεινε ίδια' in page.locator('.pr-status').inner_text();assert count()==before
        link('Αναγνωστήριο');assert page.locator('.bib-book').count()==3;assert count()==before
        link('Πρίσμα');assert page.locator('.pr-target').count()==2;assert not page.locator('.pr-tasks').is_visible()
        page.get_by_role('button',name='Κατάγραψε πρώτη εικόνα').click();assert 'Βήμα 2' in page.locator('.pr-step').inner_text()
        for selector,val in [('#pr-focus','40'),('#pr-tint','50')]: page.locator(selector).evaluate('(el,val)=>{el.value=val;el.dispatchEvent(new Event("input",{bubbles:true}));}',val)
        page.get_by_role('button',name='Κατάγραψε δεύτερη εικόνα').click();assert page.locator('.pr-tasks').is_visible()
        for i,v in enumerate(['1','2','3']):page.locator('#pr-task-'+str(i)).select_option(v)
        page.get_by_role('button',name='Σύνδεσε τα ευρήματα').click();assert page.locator('.pr-reward').is_visible();assert page.evaluate("SugarCube.setup.Codex.hasTool('tool_galileo_calibration')")
        page.wait_for_timeout(300);assert page.locator('[data-cx-count="tools"]').inner_text()=='1';assert not errors,errors
        print(w,h,'PASS library paths, mission, prism, sidebar counts, no JS errors')
        page.close()
    browser.close()
