"""Browser integration suite. Normal mode uses an actual same-origin HTTP server.
Fixture mode is limited: injects local CSS/JS into a document, skipping CSP and navigation.
"""
import argparse
import functools
import re
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PAGES = ['index.html', 'foundations.html', 'practice.html', 'request.html', 'balance.html', 'failure.html', 'builder.html', 'privacy.html', 'drill.html']
parser = argparse.ArgumentParser()
parser.add_argument('--browser', choices=['chromium', 'firefox', 'webkit'], default='chromium')
parser.add_argument('--fixture', action='store_true')
parser.add_argument('--executable')
parser.add_argument('--axe', action='store_true')
args = parser.parse_args()
assert not (args.fixture and args.axe), 'Use normal HTTP mode for accessibility gate.'
server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(SimpleHTTPRequestHandler, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
origin = f'http://127.0.0.1:{server.server_port}'

def interact(page, filename):
    if filename == 'index.html':
        assert page.locator('#served').inner_text() == '2,400'
        page.locator('[data-predict=some]').click()
        assert page.locator('#lost').inner_text() == '400'
    elif filename == 'foundations.html':
        assert page.locator('.chapter').count() == 3
    elif filename == 'practice.html':
        assert page.locator('#peakOut').inner_text() == '7,639'
        assert page.locator('#serversOut').inner_text() == '9'
        page.locator('[data-preset=url]').click()
        assert page.locator('#serversOut').inner_text() == '5'
        page.locator('#users').fill('')
        assert 'Daily active users' in page.locator('#calcError').inner_text()
    elif filename == 'balance.html':
        page.locator('[data-predict=some]').click()
        assert page.locator('#lost').inner_text() == '400'
    elif filename == 'request.html':
        assert page.locator('#result').inner_text() == '326 ms'
        page.locator('#hit').check()
        assert page.locator('#result').inner_text() == '145 ms'
    elif filename == 'failure.html':
        assert page.locator('#totalGoodput').inner_text() == '4,200'
        page.locator('#breaker').check()
        assert page.locator('#totalGoodput').inner_text() == '10,200'
        page.locator('#breaker').uncheck()
        page.locator('#dropExpired').check()
        assert page.locator('#totalGoodput').inner_text() == '20,200'
        page.locator('#outage').uncheck()
        assert page.locator('#totalGoodput').inner_text() == '24,000'
    elif filename == 'drill.html':
        assert page.locator('#skillMap li').count() == 4
        page.locator('#mainAnswer input').fill('800')
        page.locator('#mainAnswer input').press('Enter')
        assert 'Smaller question' in page.locator('#feedback').inner_text()
        page.locator('#thread input').fill('2')
        page.locator('#thread input').press('Enter')
        page.locator('#mainAnswer input').fill('400')
        page.locator('#mainAnswer input').press('Enter')
        assert page.locator('#feedback').inner_text().startswith('Right.')
        assert '2,000 served, 400 lost' in page.locator('.flow-canvas').get_attribute('aria-label')
        page.locator('#next').click()
        assert 'health checks' in page.locator('#qPrompt').inner_text()
        assert page.locator('#storageNote').is_hidden()
    elif filename == 'builder.html':
        assert page.locator('#lost').inner_text() == '400'
        page.locator('#componentSelect').select_option('app0')
        page.locator('#capacity').fill('0')
        page.locator('#capacity').press('Tab')
        assert page.locator('#capacity').input_value() == '0'
        assert page.locator('#served').inner_text() == '1,000'
        page.locator('#add').click()
        assert 'disconnected' in page.locator('#verdict').inner_text()

with sync_playwright() as pw:
    launch = {'headless': True}
    if args.executable:
        launch['executable_path'] = args.executable
    browser = getattr(pw, args.browser).launch(**launch)
    for width in [375, 820, 1440]:
        for theme in ['light', 'dark']:
            for filename in PAGES:
                page = browser.new_page(viewport={'width':width,'height':900}, color_scheme=theme)
                errors, external = [], []
                page.on('pageerror', lambda err: errors.append(str(err)))
                page.on('request', lambda req: external.append(req.url) if req.url.startswith('http') and not req.url.startswith(origin+'/') else None)
                if args.fixture:
                    markup = (ROOT/filename).read_text()
                    scripts = re.findall(r'<script[^>]*src="([^"]+)"[^>]*></script>', markup)
                    markup = re.sub(r'<script[^>]*src="[^"]+"[^>]*></script>|<link rel="stylesheet"[^>]*>|<meta http-equiv="Content-Security-Policy"[^>]*>', '', markup)
                    page.set_content(markup)
                    page.add_style_tag(content=(ROOT/'style.css').read_text())
                    for script in scripts:
                        page.add_script_tag(content=(ROOT/script.split("?")[0]).read_text())
                else:
                    response = page.goto(origin+'/'+filename)
                    assert response.ok
                assert page.locator('html').get_attribute('data-theme') == theme
                interact(page, filename)
                assert not errors, (filename, errors)
                if not args.fixture:
                    page.evaluate('document.fonts.ready')
                    assert page.evaluate("document.fonts.check('16px Geist') && document.fonts.check('40px \"Instrument Serif\"')"), (filename, 'fonts did not load')
                assert not external, (filename, external)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (filename,width,theme)
                if args.axe:
                    # Inject via Playwright; this test dependency is never served by the product.
                    page.evaluate((ROOT/'node_modules/axe-core/axe.min.js').read_text())
                    violations = page.evaluate("async () => (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id, nodes:v.nodes.map(n=>n.target)}))")
                    assert not violations, (filename,width,theme,violations)
                print(args.browser, 'fixture' if args.fixture else 'http', width, theme, filename, 'PASS', flush=True)
                page.close()
    browser.close()
server.shutdown()
