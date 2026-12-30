"""Exercise camera switching, picking and recovery on the offline model."""
import os,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    out=Path(os.getenv('CAPTURES',tmp))
    out.mkdir(exist_ok=True)
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=b.new_page(viewport={'width':760,'height':540},reduced_motion='reduce',offline=True,has_touch=True)
    page.set_default_timeout(180000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto(Path('release/zh/showroom.html').resolve().as_uri())
    page.locator('#status').wait_for(state='hidden')
    def shot(label):
        page.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
        assert not errors,errors
        return page.screenshot(path=str(out/(label+'.png')))
    page.click('#projection')
    assert page.inner_text('#projection')=='透视图'
    page.click('[data-face=plan]')
    start=shot('plan')
    page.mouse.click(430,270)
    assert page.locator('#focus').is_visible()
    page.keyboard.press('f')
    assert shot('focus')!=start
    page.keyboard.press('h')
    assert page.inner_text('#restore')=='恢复 1'
    page.click('#restore')
    assert page.locator('#inspection').is_hidden()
    page.click('[data-view=plan]')
    page.mouse.dblclick(430,270)
    assert page.locator('#hide').is_visible()
    page.keyboard.press('Escape')
    assert page.locator('#inspection').is_hidden()
    # Return to site scale before looking for empty space outside the roof.
    page.click('[data-view=plan]')
    page.mouse.dblclick(155,77)
    assert page.locator('#inspection').is_hidden()
    page.click('[data-view=front]')
    front=shot('front')
    assert front!=start
    page.click('#climateOpen')
    with page.expect_download() as event:
        page.click('#png')
    event.value.save_as(out/'front-alpha.png')
    page.click('#dismiss')
    page.set_viewport_size({'width':390,'height':750})
    page.tap('[data-view=plan]')
    page.touchscreen.tap(235,375)
    assert page.locator('#inspection').is_visible()
    shot('touch')
    page.keyboard.press('6')
    assert page.locator('nav button').nth(5).get_attribute('aria-pressed')=='true'
    page.tap('#mode')
    assert page.inner_text('#projection')=='正交图'
    assert not errors,errors
    print('PASS: projection, cube, picking, zoom, hide/restore, export, touch and walk')
    b.close()
