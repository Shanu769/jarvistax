from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import mimetypes, tempfile, os
root=Path('ui').resolve()
origin='https://jarvistax.vercel.app'
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
  for width in [390,1440]:
    c=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True)
    requests=[]
    def intercept(route):
      u=urlparse(route.request.url)
      if route.request.method!='GET' or u.netloc!='jarvistax.vercel.app' or u.path.startswith('/api/'):
        requests.append((route.request.method,u.netloc,u.path));route.abort();return
      f=root/(u.path.lstrip('/') or 'index.html')
      if not f.is_file(): f=f.with_suffix('.html')
      if f.is_file():
        mime='application/javascript' if f.suffix in ('.js','.mjs') else (mimetypes.guess_type(f)[0] or 'application/octet-stream')
        route.fulfill(path=str(f),content_type=mime)
      else:route.fulfill(status=404,body='Not found')
    c.route('**/*',intercept)
    page=c.new_page()
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'/resources/tax-estimators',wait_until='domcontentloaded')
    page.locator('select[name=state]').select_option('TX')
    page.get_by_role('button',name='Continue to your numbers').click()
    page.locator('input[name=wages]').fill('80000')
    page.locator('input[name=federalPaid]').fill('10000')
    page.locator('textarea[name=notes]').fill('SYNTHETIC LOCAL NOTE')
    page.get_by_role('button',name='See my 2026 estimate').click()
    assert page.locator('#estimate-result').is_visible()
    assert not page.locator('#estimate-contact').count()
    with page.expect_download() as d: page.locator('#estimate-pdf').click()
    pdf=Path(d.value.path()).read_bytes()
    assert pdf.startswith(b'%PDF') and b'SYNTHETIC LOCAL NOTE' in pdf and b'80000' in pdf
    with page.expect_download() as d: page.locator('#estimate-csv').click()
    assert b'Federal' in Path(d.value.path()).read_bytes()
    assert page.locator('#estimate-result').get_by_role('link',name='Book a consultation').get_attribute('href')=='https://cal.com/jarvistax/30min'
    page.get_by_role('button',name='Edit numbers').click()
    page.locator('input[name=wages]').fill('90000')
    page.get_by_role('button',name='See my 2026 estimate').click()
    with page.expect_download() as d:page.locator('#estimate-pdf').click()
    assert b'90000' in Path(d.value.path()).read_bytes()
    assert not requests,requests
    assert not errors,errors
    print(width,'local PDF/CSV, edited values, booking preserved; no outbound requests')
    c.close()
  browser.close()
