"""Offline environment, transparent export and input tests."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
import os

with sync_playwright() as pw, TemporaryDirectory() as tmp:
    out=Path(os.getenv('CAPTURES',tmp))
    out.mkdir(exist_ok=True)
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=b.new_page(viewport=dict(width=880,height=590),reduced_motion='reduce',offline=True)
    page.set_default_timeout(160000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto(Path('release/zh/showroom.html').resolve().as_uri())
    page.locator('#status').wait_for(state='hidden')
    def shot(label):
        page.evaluate("new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))")
        assert not errors,errors
        return page.screenshot(path=str(out/(label+'.png')))
    day=shot('day')
    page.click('#climateOpen')
    page.click('[data-minute="1290"]')
    assert page.inner_text('#clock')=='21:30'
    page.select_option('#weather','rain')
    page.select_option('#season','autumn')
    page.select_option('#backdrop','clear')
    page.fill('#wind','78')
    assert page.inner_text('#speed')=='78%'
    shot('panel')
    with page.expect_download() as result:
        page.click('#png')
    png=out/'transparent.png'
    result.value.save_as(png)
    assert png.read_bytes()[:8]==b'\x89PNG\r\n\x1a\n'
    page.keyboard.press('Escape')
    assert page.locator('#climate').is_hidden()
    page.click('#climateOpen')
    page.select_option('#backdrop','auto')
    page.click('#dismiss')
    assert shot('night')!=day
    page.set_viewport_size(dict(width=390,height=750))
    page.click('#climateOpen')
    page.click('[data-minute="420"]')
    page.select_option('#weather','mist')
    page.locator('#hour').focus()
    page.keyboard.press('ArrowRight')
    assert page.inner_text('#clock')=='07:01'
    assert page.locator('#climate').bounding_box()['width']<390
    shot('phone')
    page.click('#dismiss')
    page.click('#mode')
    assert page.locator('#pad').is_visible()
    shot('mist')
    b.close()
    print('PASS: offline lighting presets, weather, seasons, wind, transparent PNG and keyboard')
