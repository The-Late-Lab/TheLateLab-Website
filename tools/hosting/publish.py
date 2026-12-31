"""Route reviewed payloads in the assembled Pages artifact only."""
import hashlib
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen

from budget import report

ROOT = Path(__file__).resolve().parent
ORIGIN = 'https://thelatelab.com'
HOST = 'https://games.thelatelab.com/site-assets/'
FILM = 'tell-a-story/media/index.html'
REVIEW = 'arcade-lab/review/'
DEV = 'betas/arcadelab_dev/'


def objects():
    spec = json.loads((ROOT / 'objects.json').read_text())
    return {p: meta for source in spec for p, meta in source['files'].items()}


def location(path, digest):
    return HOST + digest + '/' + Path(path).name


def probe(item):
    url, length = item
    mime = {'.mp4': 'video/mp4', '.wasm': 'application/wasm'}.get(
        Path(url).suffix, 'application/octet-stream')
    for delay in (0, 2, 5):
        time.sleep(delay)
        try:
            request = Request(url, headers={'Origin': ORIGIN, 'Range': 'bytes=0-0'})
            with urlopen(request, timeout=12) as response:
                headers = response.headers
                if (response.status == 206 and response.url == url
                        and headers.get('Content-Range') == f'bytes 0-0/{length}'
                        and headers.get('Access-Control-Allow-Origin') == ORIGIN
                        and headers.get_content_type() == mime
                        and not headers.get('Content-Encoding')
                        and len(response.read(2)) == 1):
                    return
                raise ValueError('Incorrect response metadata')
        except (OSError, ValueError) as exc:
            error = str(exc)
    raise RuntimeError(f'External payload check failed for {url}: {error}')


def edit(site, path, before, after, count=1):
    file = site / path
    content = file.read_text(encoding='utf-8')
    if content.count(before) != count:
        raise ValueError(f'Unexpected {path} reference count for {before!r}')
    file.write_text(content.replace(before, after), encoding='utf-8', newline='\n')


def rewrite(site, key, url):
    name = Path(key).name
    if key.startswith('arcade-lab/') and name.endswith('.mp4'):
        for page in ('media', 'preview'):
            edit(site, f'arcade-lab/{page}/index.html', '/' + key, url, 2)
    elif key.startswith('tell-a-story/'):
        if name.startswith('landscape'):
            edit(site, FILM, 'href="film/' + name + '" download=', f'href="{url}?download=landscape" download=')
        edit(site, FILM, 'film/' + name, url, 2 if name.startswith('landscape') else 1)
    elif key.startswith('learn/'):
        edit(site, 'learn/index.html', 'src="' + name + '"', 'src="' + url + '"')
    elif key == REVIEW + 'android.bin':
        edit(site, REVIEW + 'downloads.js', 'fetch("./" + id + ".bin",',
             f'fetch(id === "android" ? "{url}" : "./" + id + ".bin",')
        edit(site, REVIEW + 'index.html', '"downloads.js"', '"downloads.js?v=objects1"')
    elif key.startswith('betas/thelastreading.com/'):
        ext = name.split('.')[-1]
        page = key.split('/Build/')[0] + '/index.html'
        edit(site, page, f"url('{ext}')",
             f'"{url}" + (readingRetryKey ? "?retry=" + encodeURIComponent(readingRetryKey) : "")')
    elif key.startswith('betas/arithmancer/'):
        edit(site, 'betas/arithmancer/index.html', key.removeprefix('betas/arithmancer/'), url)
    elif key.startswith(('betas/stealthmate/', 'betas/stealthmate_paper/', DEV)):
        page = '/'.join(key.split('/')[:2]) + '/index.html'
        edit(site, page, f'buildUrl + "/{name}"', f'"{url}"')
    else:
        raise ValueError('Unsupported object: ' + key)


def route_bundles(site, bundles):
    # Precede the existing QA patcher and game cache. No Release/phone/NI requests change.
    source = (ROOT / 'bundles.js').read_text().replace('/*OBJECTS*/{}', json.dumps(bundles))
    before = '<script src="./qa-bundles.js?'
    edit(site, DEV + 'index.html', before, '<script>\n' + source + '</script>\n' + before)


def plan(site, manifest):
    routes = {}
    for key, (size, digest) in manifest.items():
        file = site / key
        if (not re.fullmatch(r'[A-Za-z0-9_./-]+', key) or '..' in key
                or not file.resolve().is_relative_to(site) or file.is_symlink()
                or not re.fullmatch('[a-f0-9]{64}', digest)):
            raise ValueError('Unexpected payload path or hash')
        if file.is_file() and file.stat().st_size == size:
            with file.open('rb') as src:
                if hashlib.file_digest(src, 'sha256').hexdigest() == digest:
                    routes[key] = location(key, digest)
                    continue
        print('::warning::Changed or superseded object, preserving any local replacement: ' + key)
    return routes


def bookmarks(site, routes):
    # Only direct browser navigation gets the custom 404 page on GitHub Pages.
    links = {hashlib.sha256(('/' + key).encode()).hexdigest(): url.split('/')[-2]
             for key, url in routes.items() if key.endswith('.mp4')}
    if links:
        template = (ROOT / 'missing.html').read_text(encoding='utf-8')
        page = template.replace('/*BOOKMARKS*/{}', json.dumps(links, sort_keys=True))
        with (site / '404.html').open('x', encoding='utf-8', newline='\n') as output:
            output.write(page)


def publish(site, manifest, verify=True):
    site = site.resolve()
    if (site.name != '_site' or not (site / 'index.html').is_file()
            or (site / '.git').exists() or any(p.is_symlink() for p in site.rglob('*'))):
        raise ValueError('Expected assembled, symlink-free _site')
    routes = plan(site, manifest)
    if verify:
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(probe, [(url, manifest[key][0]) for key, url in routes.items()]))
    bundles = {}
    for key, url in routes.items():
        if key.startswith(DEV) and key.endswith('.bundle'):
            bundles['/' + key] = url
        else:
            rewrite(site, key, url)
    if bundles:
        route_bundles(site, bundles)
    if any(k.startswith('tell-a-story/') for k in routes):
        edit(site, FILM, '"../story.js"', '"../story.js?v=objects1"')
        edit(site, 'tell-a-story/story.js', "q('#download-film').href = path;",
             "q('#download-film').href = path.startsWith('" + HOST + "') ? path + '?download=' + format : path;")
    bookmarks(site, routes)
    for key in routes:
        (site / key).unlink()
    moved = sum(manifest[k][0] for k in routes)
    print(f'{len(routes)} verified routes, {moved:,} bytes offloaded')
    return routes


if __name__ == '__main__':
    publish(Path('_site'), objects())
    report(Path('_site'))
