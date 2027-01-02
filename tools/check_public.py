"""Offline navigation and public course checks. No production secrets or beta downloads."""
from html.parser import HTMLParser
import argparse
from pathlib import Path
from urllib.parse import urlsplit,unquote
import re
import json
from pypdf import PdfReader

ROOT=Path(__file__).resolve().parents[1]
ROUTES=['','the-last-reading','arithmancer','sumdoku','stealthmate','play/stealthmate','learn']


class Page(HTMLParser):
    def __init__(self,file):
        super().__init__()
        self.refs=[]
        self.ids=set()
        self.feed(file.read_text(encoding='utf-8-sig'))

    def handle_starttag(self,tag,attrs):
        links=dict(attrs)
        if 'id' in links:
            self.ids.add(links['id'])
        self.refs.extend(links[a] for a in ('href','src','poster') if links.get(a))


def require(ok,msg):
    if not ok:
        raise ValueError(msg)


def verify():
    checked=0
    for route in ROUTES:
        source=ROOT/route/'index.html'
        page=Page(source)
        for href in page.refs:
            parsed=urlsplit(href)
            if parsed.scheme or parsed.netloc or not parsed.path:
                continue
            path=unquote(parsed.path)
            dest=(ROOT/path.lstrip('/') if path.startswith('/') else source.parent/path).resolve()
            if dest.is_dir():
                dest=dest/'index.html'
            require(dest.is_relative_to(ROOT) and dest.is_file() and dest.stat().st_size>0,
                    f'{route or "/"} broken resource {path}')
            checked+=1
    require(any(u.startswith('https://itch.io/embed-upload/') for u in Page(ROOT/'play/stealthmate/index.html').refs),
            'Missing embedded game')
    home=Page(ROOT/'index.html').refs
    for route in ROUTES[1:5]:
        require('/'+route+'/' in home,'Missing game '+route)
    for filename in ('index.html','sitemap.xml'):
        require(not re.search(r'/(betas|tell-a-story|dev)/',(ROOT/filename).read_text(),re.I),'Private link in '+filename)
    folder=ROOT/'learn'
    slides=PdfReader(folder/'curso-eafit-2027-1.pdf').pages
    js=(folder/'curso.js').read_text(encoding='utf-8-sig')
    texts=json.loads(re.search(r'const texts\s*=\s*(\[.*?\]);',js,re.S)[1])
    require(len(slides)==len(texts)==10 and all(s.strip() for s in texts),'PDF / transcript count mismatch')
    for i in range(1,len(slides)+1):
        require((folder/f'slides/{i}.png').read_bytes().startswith(b'\x89PNG\r\n\x1a\n'),f'Slide {i} invalid')
    vtt=(folder/'proyectos.vtt').read_text(encoding='utf-8-sig')
    require(vtt.startswith('WEBVTT') and '-->' in vtt,'Check reel captions')
    print(f'{len(ROUTES)} routes, {checked} local references, {len(slides)} accessible course slides')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--root',type=Path,default=ROOT)
    ROOT=cli.parse_args().root.resolve()
    verify()
