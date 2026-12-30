"""Check the actual bilingual showroom and the transition to walk controls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial

root = Path('deploy').resolve()
with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root))) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/'
    b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page = b.new_page(viewport={'width':800,'height':580}, reduced_motion='reduce', has_touch=True)
    page.set_default_timeout(120000)
    errors, models = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('response', lambda r: models.append(r.status) if r.url.endswith('.glb') else None)
    for slug in ['mosman','bondi']:
        page.goto(base+'showroom.html?project='+slug)
        assert page.locator('#status').inner_text() == 'Coming soon'
    assert not models
    page.goto(base+'zh/showroom.html?project=red-hill')
    page.locator('#status').wait_for(state='hidden')
    assert models == [200]*5
    assert page.locator('#survey').is_visible()
    assert page.locator("#legacy").count()==0
    def shot(label):
        page.wait_for_timeout(650)
        return page.screenshot(path=str(Path(os.environ['CAPTURES'])/(label+'.png')) if 'CAPTURES' in os.environ else None)
    start = shot('fit')
    page.locator('#roof').click()
    assert shot('interior') != start
    page.locator('#roof').click()
    page.mouse.move(390,280)
    page.mouse.down()
    page.mouse.move(510,240)
    page.mouse.up()
    assert shot('rotate') != start
    page.locator('[data-view=iso]').click()
    page.mouse.move(390,280)
    page.mouse.wheel(0,-300)
    assert shot('zoom') != start
    page.set_viewport_size({'width':390,'height':760})
    page.locator('[data-view=iso]').tap()
    shot('mobile')
    page.locator('#mode').tap()
    assert page.locator('nav button').count()==7 and page.locator('#pad').is_visible()
    page.locator('#mode').tap()
    assert page.locator('#survey').is_visible() and len(models)==5
    assert not errors, errors
    print('PASS: restricted gardens, shared assets, orbit, zoom and mobile switching')
    b.close()
    server.shutdown()
