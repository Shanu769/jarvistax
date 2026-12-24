import os, pathlib, urllib.parse, mimetypes
from playwright.sync_api import sync_playwright, expect
root=pathlib.Path('ui').resolve()
HOST='jarvistax.vercel.app'; base='https://'+HOST
google=[]; other=[]
def handle(route):
 req=route.request; u=urllib.parse.urlparse(req.url)
 if u.hostname=='www.googletagmanager.com':
  google.append(req.url)
  return route.fulfill(status=200,content_type='text/javascript',body='/* intercepted Google script: no network or actual analytics */')
 if u.hostname==HOST or u.hostname=='preview.example.test':
  p=u.path
  if p.startswith('/_vercel/'):
   other.append(req.url);return route.fulfill(status=200,content_type='text/javascript',body='/* intercepted Vercel analytics */')
  f=root/(p.lstrip('/') or 'index.html')
  if not f.is_file(): f=pathlib.Path(str(f)+'.html')
  if f.is_file() and root in f.parents:return route.fulfill(status=200,content_type=mimetypes.guess_type(f)[0] or 'text/plain',body=f.read_bytes())
  return route.fulfill(status=404,body='not found')
 other.append(req.url);return route.abort()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844},service_workers='block')
 c.route('**/*',handle);p=c.new_page();p.goto(base+'/')
 expect(p.locator('#google-analytics-preferences')).to_be_visible()
 assert google==[]
 p.locator('[data-analytics-opt=yes]').click();assert google==[]
 p.locator('[data-google-analytics-opt=yes]').click()
 p.wait_for_function("window.dataLayer?.some(x=>x[0]==='event'&&x[1]==='page_view')")
 assert len(google)==1
 cmd=p.evaluate("Array.from(window.dataLayer,x=>Array.from(x))")
 assert cmd[0][1]=='default' and cmd[0][2]['analytics_storage']=='denied'
 conf=next(x for x in cmd if x[0]=='config')[2];assert not conf['send_page_view'] and not conf['allow_google_signals']
 ev=next(x for x in cmd if x[0]=='event')[2];assert ev['page_location']==base+'/' and not ev['page_referrer']
 assert set(ev)=={'send_to','page_location','page_referrer','page_title'}
 p.locator('[data-google-analytics-opt=no]').click();assert p.evaluate("window['ga-disable-G-K34NX5JYTS']")
 p.reload();assert len(google)==1
 p.locator('[data-google-analytics-opt=yes]').click();p.wait_for_function("window.dataLayer?.some(x=>x[0]==='event')");n=len(google)
 for path in ['/contact','/resources/tax-estimators','/?email=synthetic','/resources/blogs?x=test','/resources/state-tax-filing#texas','/privacy']:
  p.goto(base+path);assert len(google)==n,path
 p.goto(base+'/services/individual',referer=base+'/contact');assert len(google)==n
 p.goto('https://preview.example.test/');assert len(google)==n
 assert p.locator('#google-analytics-preferences').is_hidden()
 p.set_viewport_size({'width':1440,'height':900});p.goto(base+'/privacy');assert len(google)==n
 expect(p.locator('a[href="https://policies.google.com/technologies/partner-sites"]')).to_be_visible()
 print('PASS real Chromium local artifact; separate opt-in; no Google request before consent; opted-in single intercepted script; sanitized explicit pageview; revoke+reload; excluded routes, query/hash, sensitive referrer, alternate preview host; privacy disclosure desktop/mobile. All external requests intercepted; no actual Google tracking or personal data.')
 b.close()
