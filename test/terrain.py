"""Run against the local game server. Inspect production chunk geometry in Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

probe = Path("test/terrain.mjs").read_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(service_workers='block')
    source = Path('view.js').read_text()
    page.route("**/view.js", lambda route: route.fulfill(content_type="text/javascript",body=source+probe))
    page.goto(os.getenv('RUSH_URL','http://localhost:3000'))
    page.evaluate("async()=>{window.probe=await import('./view.js')}")
    print("Forest shortcut sections checked",page.evaluate("probe.checkForestJoins()"),flush=True)
    failures=0
    for track in ['coast','canyon','vegas','pnw']:
        result=page.evaluate('id=>probe.checkTerrain(id==="coast"?Rush:Rush[id])',track)
        print(track,result,flush=True)
        assert result['count']>0
        failures+=result['bad']
    browser.close()
    assert failures==0,failures
