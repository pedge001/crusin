"""Optional smoke test. Start npm start and install Playwright for Python with WebKit."""
import os
from playwright.sync_api import sync_playwright

cases = {
    "normal": "",
    "blocked audio": """window.AudioContext = class {
        constructor() { throw new DOMException('Audio blocked', 'NotAllowedError') }
    }""",
    "failed resolve": "WebGL2RenderingContext.prototype.blitFramebuffer = () => {}",
    "blank GPU": """for (const name of ['drawArrays','drawElements',
        'drawElementsInstanced','drawArraysInstanced'])
        WebGL2RenderingContext.prototype[name] = () => {}""",
}

with sync_playwright() as playwright:
    browser = playwright.webkit.launch(executable_path=os.getenv("WEBKIT_PATH"))
    for case, script in cases.items():
        page = browser.new_page(viewport={"width": 800, "height": 480})
        errors, warnings = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: warnings.append(m.text) if m.type == "warning" else None)
        page.add_init_script(script)
        page.goto(os.getenv("RUSH_URL","http://localhost:3000"))
        for selector in ["#start", "#coast", "#ride0"]:
            page.locator(selector).click(timeout=8000)
        page.keyboard.down("ArrowUp")
        page.wait_for_function('parseInt(document.querySelector("#speed").innerText)>5')
        # Check the scene itself, separate from weather and HUD overlays.
        assert page.evaluate("""() => {
            const canvas=document.querySelector('canvas')
            const ctx=canvas.getContext('2d')
            if(ctx) return true
            const gl=canvas.getContext('webgl2')
            return gl && !gl.isContextLost()
        }""")
        if case == "failed resolve":
            assert any("direct 3D" in m for m in warnings), warnings
            assert not any("Switching to Canvas" in m for m in warnings), warnings
        if case == "blank GPU":
            assert page.evaluate("!!document.querySelector('canvas').getContext('2d')")
        assert not errors, errors
        print(case, "passed")
        page.close()
    browser.close()
