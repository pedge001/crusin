"""Boot the PWA, stop its local origin, then launch every track. Requires Playwright for Python."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

release = "v" + json.loads(Path("package.json").read_text())["version"]
controls = """() => {
  const buttons = [...document.querySelectorAll('#touch button')];
  const rect = document.querySelector('#touch').getBoundingClientRect();
  return buttons.length === 6 && innerHeight-rect.bottom >= 0 &&
    innerHeight-rect.bottom < 42 && buttons.every(el=>{
      const r=el.getBoundingClientRect();
      return r.top>innerHeight*.55 && r.height>=44 && r.width>=44 &&
        document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===el;
    });
}"""
with sync_playwright() as pw:
    for engine in ("chromium", "webkit"):
        browser = getattr(pw, engine).launch(executable_path=os.getenv(engine.upper()+"_PATH"))
        ctx = browser.new_context(viewport={"width":320,"height":460},is_mobile=True,has_touch=True)
        p = ctx.new_page()
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        origin = ThreadingHTTPServer(("127.0.0.1",0), Handler)
        Thread(target=origin.serve_forever,daemon=True).start()
        p.goto(f"http://127.0.0.1:{origin.server_port}/?graphics=lite")
        p.wait_for_function("document.querySelector('#availability').innerText.toLowerCase().includes('offline ready')")
        p.wait_for_function("!!navigator.serviceWorker.controller")
        origin.shutdown()
        origin.server_close()
        if engine=="chromium":
            ctx.set_offline(True)
        p.reload()
        assert p.evaluate("!!navigator.serviceWorker.controller")
        if engine=="chromium":
            p.wait_for_function("document.querySelector('#availability').innerText.toLowerCase().includes('local')")
        for i,course in enumerate(("pnw","vegas","coast","canyon")):
            badge = p.locator("#release")
            assert badge.inner_text() == release
            assert badge.evaluate("el=>{const r=el.getBoundingClientRect();return r.left>=0 && r.left<30 && r.top>=0 && r.top<30;}")
            p.locator("#start").tap()
            assert p.locator(".course").count()==4
            assert p.locator("#pnw").evaluate("el=>el.getBoundingClientRect().bottom<=innerHeight")
            if not i:
                if engine=="chromium":
                    session=ctx.new_cdp_session(p)
                    for n in range(13):
                        session.send("Input.dispatchTouchEvent",{"type":"touchStart" if n==0 else "touchMove",
                                     "touchPoints":[{"x":160,"y":370-n*20}]})
                        p.wait_for_timeout(18)
                    session.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
                else:
                    p.locator("section").evaluate("el=>el.scrollTo(0,el.scrollHeight)")
                p.wait_for_function("document.querySelector('section').scrollTop>0")
            p.locator("#"+course).tap()
            assert p.locator(".ride").count()==5
            p.wait_for_function("Array.from(document.querySelectorAll('.ride img')).every(img=>img.naturalWidth>0)")
            p.locator("#ride"+str([3,4,0,1][i])).tap()
            p.wait_for_function('parseInt(document.querySelector("#speed").innerText)>5')
            assert badge.inner_text() == release
            assert badge.evaluate("el=>el.getBoundingClientRect().left>innerWidth/2")
            for w,h in [(375,548),(740,315),(390,760),(320,460)]:
                p.set_viewport_size({"width":w,"height":h})
                p.wait_for_function(controls,timeout=4000)
            p.locator("#pause").tap()
            p.locator("#back").tap()
            print(engine, course, "offline and bottom controls passed",flush=True)
        assert not errors,errors
        browser.close()
