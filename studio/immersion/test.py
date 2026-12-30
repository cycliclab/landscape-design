"""Run from studio/ after npm run build:deploy with Python Playwright installed."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                 args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(reduced_motion='reduce', viewport={'width': 1280, 'height': 800})
    page.set_default_timeout(160000)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append(r.url))
    for lang in ['zh', '']:
        page.goto((Path('release') / lang / 'index.html').resolve().as_uri())
        link = page.locator('.rh-spatial')
        assert link.is_visible() and link.get_attribute('target') == '_blank'
        assert '<' not in link.inner_text() and link.inner_text().endswith('↗')
        for _ in range(2):
            page.locator('.steps button').last.click()
            assert not link.is_visible() and not link.get_attribute('href')
    assert not any('red-hill-3d' in u or '.glb' in u for u in requests)
    requests.clear()
    page.goto(Path(sys.argv[1] if len(sys.argv)>1 else 'release/zh/red-hill.html').resolve().as_uri())
    page.locator('#status').wait_for(state='hidden')
    page.wait_for_timeout(800)
    if os.getenv('PREVIEW'):
        page.screenshot(path=os.environ['PREVIEW'], quality=94)
    page.set_viewport_size({'width': 390, 'height': 796})
    def frame():
        page.evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))")
        return page.screenshot(clip=dict(x=0, y=130, width=390, height=380))

    views = set()
    for i in range(7):
        button = page.locator('nav button').nth(i)
        button.click()
        assert button.get_attribute('aria-pressed') == 'true'
        views.add(frame())
    assert len(views) == 7
    page.locator('#light').click()
    assert '黄昏' in page.locator('#light').inner_text()
    before = frame()
    page.mouse.move(100, 270)
    page.mouse.down()
    page.mouse.move(240, 270)
    page.mouse.up()
    assert frame() != before
    page.locator('#reset').click()
    assert frame() == before
    page.keyboard.down('w')
    page.wait_for_timeout(650)
    page.keyboard.up('w')
    assert frame() != before
    assert not any(u.startswith('http') for u in requests)
    assert not errors, errors
    print('PASS: project links, offline scene, viewpoints, light, drag, reset and movement')
    browser.close()
