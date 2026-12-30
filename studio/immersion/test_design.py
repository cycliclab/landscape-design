"""Round-trip actual edits through saved slots and JSON in the offline viewer."""
import json, os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    out=Path(os.getenv('CAPTURES',tmp))
    out.mkdir(exist_ok=True)
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport=dict(width=1000,height=650),offline=True,reduced_motion='reduce')
    p.set_default_timeout(160000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.goto(Path('release/zh/showroom.html').resolve().as_uri())
    p.locator('#status').wait_for(state='hidden')
    def click(*ids):
        p.evaluate('ids=>ids.forEach(id=>document.getElementById(id).click())',list(ids))
    def shot(name):
        p.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')
        p.screenshot(path=str(out/(name+'.png')))
        print(name,p.inner_text('#pick24'),p.inner_text('#notice24'),errors,flush=True)
        assert not errors
    click('projection')
    p.click('[data-view=plan]')
    p.click('#designOpen')
    p.mouse.click(600,325)
    shot('selected')
    assert p.locator('#surface24').is_visible()
    p.select_option('#finish24','brushed')
    p.fill('#color24','#a65734')
    click('paint24','save24')
    shot('copper')
    click('original')
    shot('original')
    click('original','undo','redo','reset24','load24','roof')
    p.mouse.click(594,377)
    shot('table')
    assert p.locator('#move24').is_visible()
    p.click('[data-shift="0"]')
    assert '-5' in p.inner_text('#offset24')
    p.select_option('#kind24','Anigozanthos')
    click('add24')
    p.mouse.click(402,512)
    shot('added')
    assert '已种植' in p.inner_text('#notice24')
    with p.expect_download() as dl:click('export24')
    path=out/'design.json'
    dl.value.save_as(path)
    data=json.loads(path.read_text())
    assert len(data['surfaces'])==1 and data['offsets']=={'coffee':[-.05,0]}
    assert data['plants']['new-1']['kind']=='Anigozanthos'
    p.mouse.click(402,512)
    assert p.locator('#remove24').is_visible()
    p.select_option('#kind24','Correa')
    click('swap24','undo','reset24')
    p.set_input_files('#file24',str(path))
    p.wait_for_function("document.querySelector('#notice24').textContent==='已载入方案'")
    shot('imported')
    p.mouse.click(402,512)
    click('remove24')
    p.select_option('#slot','B')
    click('save24')
    saved=p.evaluate("JSON.parse(localStorage.getItem('red-hill/24/B'))")
    assert not saved['plants'] and saved['surfaces']==data['surfaces']
    p.set_viewport_size(dict(width=390,height=780))
    shot('mobile')
    assert p.locator('#designer').bounding_box()['width']<390
    b.close()
    print('PASS: finishes, group movement, planting, compare, history, local save, export/import')
