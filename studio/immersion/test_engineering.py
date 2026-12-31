"""Check the offline engineering view and the design-to-quantity handoff."""
import json, os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    out=Path(os.getenv('CAPTURES',tmp))
    out.mkdir(exist_ok=True)
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport=dict(width=1360,height=850),offline=True,reduced_motion='reduce')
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
        print(name,p.inner_text('#select25'),errors,flush=True)
        assert not errors
    def quantities(name):
        with p.expect_download() as dl:
            click('csv25')
        path=out/(name+'.csv')
        dl.value.save_as(path)
        rows=[l.split(',') for l in path.read_text().splitlines()[1:]]
        records={r[2]:r for r in rows}
        assert len(records)==len(rows) and len(set(r[1] for r in rows))==9
        assert float(records['water'][11])==45
        return records
    click('engineOpen','explode25')
    shot('exploded')
    original=quantities('Red-Hill-V29')
    assert len(original)==1575
    assert original['panel-1072'][14]=='玻璃压条'
    assert original['panel-1294'][14]=='沙发底座'
    assert any(float(row[15] or 0)>50 for row in original.values())

    click('below25')
    shot('below')
    assert '≤' in p.inner_text('#depth25')
    click('reset25','only3')
    p.select_option('#axis25','z')
    shot('section')
    click('flip25','reset25')
    p.click('[data-view=plan]')
    shot('plan25')
    p.mouse.click(680,425)
    shot('picked25')
    assert p.is_enabled('#solo25')
    click('solo25')
    shot('solo25')
    click('reset25','designOpen')
    assert p.is_hidden('#engineering')
    plan={'schema':'red-hill/24','surfaces':{'panel-393':{'finish':'brushed','color':'#a65734'}},
          'offsets':{'coffee':[-.05,0]},'plants':{'new-1':{'kind':'Anigozanthos','x':-4.56,'z':10.62},'Correa-1':None,'Dianella-0':'Westringia'}}
    p.set_input_files('#file24',dict(name='plan.json',mimeType='application/json',buffer=json.dumps(plan).encode()))
    p.wait_for_function("document.querySelector('#notice24').textContent==='已载入方案'")
    click('engineOpen','only2')
    changed=quantities('imported')
    assert changed['panel-393'][4]=='#a65734' and 'Correa-1' not in changed
    assert changed['Dianella-0'][3]=='Westringia' and changed['new-1'][3]=='Anigozanthos'
    assert any(abs(float(changed[k][5])-float(original[k][5])+.05)<.0001 for k in original if k.startswith('panel-'))
    p.set_viewport_size(dict(width=390,height=780))
    shot('mobile25')
    click('fold25')
    assert p.is_hidden('#layer0')
    click('mode')
    assert p.is_hidden('#engineering') and p.is_hidden('#engineOpen')
    b.close()
    print('PASS engineering')
