"""Read-only HTTP verification of a prepared or published static release."""
import argparse
import hashlib
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen

from publish import DEV, FILM, ORIGIN, REVIEW, location, objects, probe


def verify(item):
    path, (length, digest) = item
    url = location(path, digest)
    probe((url, length))
    if path.startswith('tell-a-story/'):
        orientation = path.rsplit('/', 1)[-1].split('-')[0]
        with urlopen(Request(url + '?download=' + orientation, method='HEAD'), timeout=15) as response:
            name = f'attachment; filename=Tell-a-Story-{orientation}.mp4'
            if response.headers.get('Content-Disposition') != name:
                raise ValueError('Incorrect download header for ' + path)
    return url


def check_bytes(item):
    path, (length, digest) = item
    with urlopen(location(path, digest), timeout=90) as src:
        if src.status != 200 or hashlib.file_digest(src, 'sha256').hexdigest() != digest:
            raise ValueError('Payload mismatch for ' + path)
    return length


def check_entries(files):
    refs = {}
    for path, (_, digest) in files.items():
        if path.startswith(REVIEW):
            pages = [REVIEW + 'downloads.js?v=objects1']
        elif path.startswith('arcade-lab/'):
            pages = ['arcade-lab/media/', 'arcade-lab/preview/']
        elif path.startswith('tell-a-story/'):
            pages = [FILM.removesuffix('index.html')]
        elif path.startswith('learn/'):
            pages = ['learn/']
        elif path.startswith('betas/thelastreading.com/'):
            pages = [path.split('/Build/')[0] + '/']
        elif path.startswith(DEV):
            pages = [DEV]
        else:
            pages = ['/'.join(path.split('/')[:2]) + '/']
        for page in pages:
            refs.setdefault(page, []).append(location(path, digest))

    def fetch(page):
        with urlopen(ORIGIN + '/' + page, timeout=25) as src:
            text = src.read().decode('utf-8')
        for url in refs[page]:
            if url not in text:
                raise ValueError(page + ' does not refer to ' + url)

    with ThreadPoolExecutor(4) as pool:
        list(pool.map(fetch, refs))
    print(f'Published references verified across {len(refs)} routes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--full', action='store_true', help='Read and hash all bytes, including game downloads')
    parser.add_argument('--pages', action='store_true', help='Check current production references after publication')
    args = parser.parse_args()
    files = objects()
    with ThreadPoolExecutor(3) as workers:
        results = list(workers.map(verify, files.items()))
        print(f'{len(results)} objects passed range, MIME and CORS checks')
        if args.full:
            print(f'{sum(workers.map(check_bytes, files.items())):,} bytes matched SHA-256')
    if args.pages:
        check_entries(files)
