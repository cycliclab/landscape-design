"""Record the release views and test quality changes on an offline canvas."""
from pathlib import Path
import os,tempfile
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    out=Path(os.getenv('CAPTURES',tmp))
    out.mkdir(exist_ok=True)
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport=dict(width=1024,height=720),offline=True,reduced_motion='reduce')
    p.set_default_timeout(180000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.goto(Path('release/zh/showroom.html').resolve().as_uri())
    p.locator('#status').wait_for(state='hidden')
    def shot(name,actions='',quality=None):
        dims=p.evaluate("""async ([code,q])=>{
          const click=s=>document.querySelector(s).click()
          if(q){
            const sel=document.getElementById('quality')
            sel.value=q
            sel.dispatchEvent(new Event('input',{bubbles:true}))
          }
          for(const s of code.split('|').filter(Boolean))click(s)
          await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
          const c=document.querySelector('canvas')
          return [c.width,c.height]
        }""",[actions,quality])
        p.screenshot(path=str(out/(name+'.png')))
        print(name,quality,dims,errors,flush=True)
        assert not errors
        return dims
    shot('01-overview')
    shot('02-front','[data-view=front]','standard')
    shot('03-back','[data-view=back]')
    shot('04-plan','#projection|[data-view=plan]')
    shot('05-distance','[data-view=iso]|'+'[data-view=minus]|'*20)
    shot('06-section','#engineOpen|#below25')
    shot('07-explode','#reset25|#explode25')
    shot('08-night','#end25|[data-view=iso]|[data-minute="1290"]')
    shot('09-pool','[data-minute="720"]|#mode','eco')
    for i,name in enumerate(['10-fire','11-pavilion','12-garden','13-dining','14-kitchen','15-lounge'],2):
        shot(name,f'nav button:nth-child({i})')
    p.set_viewport_size(dict(width=390,height=780))
    assert shot('16-high','#mode|#climateOpen','high')==[682,1365]
    assert shot('17-ultra','#dismiss','ultra')==[780,1560]
    assert shot('18-mobile','','auto')==[390,780]
    assert p.locator('#motion').is_disabled()
    b.close()
    print('PASS: offline views, automatic and manual budgets')
