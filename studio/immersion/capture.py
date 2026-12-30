"""Run from studio after npm run build. Capture the architecture before batching."""
import os, subprocess, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    page_file=Path(d)/'capture.html'
    subprocess.run(['node','immersion/capture.mjs',str(page_file)],check=True)
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    t=b.new_page()
    t.on('pageerror',lambda e:print(e,flush=True))
    t.goto(page_file.as_uri())
    t.wait_for_function('window.layout !== undefined',timeout=60000)
    Path(sys.argv[1]).write_text(t.evaluate('window.layout'))
    b.close()
