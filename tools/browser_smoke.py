"""Test public routes and the course using an offline browser. All requests are intercepted."""
import argparse
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright
from check_public import ROOT,require

ORIGIN='https://thelatelab.com'


def handle(route):
    u=urlsplit(route.request.url)
    if u.netloc=='itch.io' and u.path.startswith('/embed-upload/'):
        return route.fulfill(status=200,content_type='text/html',body='<main>Offline embed fixture</main>')
    if u.netloc!='thelatelab.com':
        return route.abort()
    file=(ROOT/unquote(u.path).lstrip('/')).resolve()
    if file.is_dir():
        file=file/'index.html'
    if file.is_relative_to(ROOT) and file.is_file():
        return route.fulfill(path=file)
    route.fulfill(status=404,body='missing')


def check(browser,width,height,out):
    context=browser.new_context(viewport=dict(width=width,height=height),service_workers='block',reduced_motion='reduce')
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('response',lambda r: errors.append(r.url) if r.status>=400 and r.url.startswith(ORIGIN) else None)
    context.route('**/*',handle)
    page.set_default_timeout(6000)

    def fit(name):
        page.evaluate('document.fonts.ready')
        require(page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),f'Overflow on {name} at {width}')
        if out:
            page.screenshot(path=out/f'{name}-{width}x{height}.png',animations='disabled')

    page.goto(ORIGIN+'/')
    fit('home')
    for slug in ['sumdoku','arithmancer','the-last-reading','stealthmate']:
        link=page.locator(f'a.game[href="/{slug}/"]').first
        require(link.is_visible(),f'No card {slug}')
        link.click()
        page.wait_for_url(ORIGIN+'/'+slug+'/')
        fit(slug)
        if slug!='stealthmate':
            page.goto(ORIGIN+'/')
    page.locator('a[href="/play/stealthmate/"]').first.click()
    page.wait_for_url(ORIGIN+'/play/stealthmate/')
    page.frame_locator('iframe').get_by_text('Offline embed fixture').wait_for()
    fit('embed')
    page.goto(ORIGIN+'/learn/')
    fit('course')
    page.locator('a.primary[data-page="1"]').first.click()
    page.locator('#viewer[open]').wait_for()
    for i in range(1,11):
        page.wait_for_function("n=>{const s=document.getElementById('slide');return s.src.endsWith('/'+n+'.png') && s.complete && s.naturalWidth>0}",arg=i)
        if i in (1,10):
            fit(f'slide{i}')
        if i!=10:
            page.keyboard.press('ArrowRight')
    page.locator('#textView').click()
    require(page.locator('#transcript').is_visible() and page.locator('#transcript').inner_text().strip(),
            'Missing accessible transcript')
    page.keyboard.press('Escape')
    page.locator('#viewer').wait_for(state='hidden')
    context.close()
    require(not errors,str(errors[:4]))
    print(width,height,'4 cards, game shell and all 10 slides passed')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--edge',action='store_true')
    parser.add_argument('--root',type=Path,default=ROOT)
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    ROOT=args.root.resolve()
    if args.out:
        args.out.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        engine=pw.chromium.launch(channel='msedge' if args.edge else None)
        for dimensions in [(390,844),(1366,768)]:
            check(engine,*dimensions,args.out)
        engine.close()
