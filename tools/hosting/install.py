"""Seed only the reviewed static objects, with no GitHub credentials or site access."""
import hashlib
import json
import shutil
import tempfile
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

REPO = 'The-Late-Lab/TheLateLab-Website'
RELEASES = f'https://github.com/{REPO}/releases/download/'
ROOT = Path('/volume/site-assets')


def matches(file, sha):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest() == sha


def get(url, file, limit, sha):
    with urlopen(url, timeout=90) as src, file.open('wb') as output:
        while chunk := src.read(1024 * 256):
            if output.tell() + len(chunk) > limit:
                raise ValueError('Source larger than approved')
            output.write(chunk)
    if not matches(file, sha):
        raise ValueError('Source digest mismatch')


def seed(spec):
    ROOT.mkdir(exist_ok=True, parents=True)
    for source in spec:
        with tempfile.TemporaryDirectory(dir=ROOT.parent) as workspace:
            folder = Path(workspace)
            archive = folder / 'release.zip'
            for path, (size, sha) in source['files'].items():
                target = ROOT / sha / Path(path).name
                if target.is_file() and matches(target, sha):
                    print('Already verified', target.name)
                    continue
                if shutil.disk_usage(folder).free < size + 2_000_000_000:
                    raise OSError('Insufficient headroom')
                tmp = folder / 'object'
                if 'archive' in source:
                    if not archive.exists():
                        get(RELEASES + source['archive'], archive, 200_000_000, source['sha256'])
                    with ZipFile(archive) as z:
                        entry, = [m for m in z.infolist() if Path(m.filename).name == target.name and m.file_size == size]
                        with z.open(entry) as src, tmp.open('wb') as output:
                            shutil.copyfileobj(src, output)
                else:
                    url = (RELEASES + source['release'] + '/' + target.name if 'release' in source
                           else f"https://raw.githubusercontent.com/{REPO}/{source['commit']}/{path}")
                    get(url, tmp, size, sha)
                if tmp.stat().st_size != size or not matches(tmp, sha):
                    raise ValueError('File mismatch: ' + target.name)
                target.parent.mkdir(exist_ok=True)
                tmp.replace(target)
                print('Verified', size, target.name)
    print('Static files ready')


if __name__ == '__main__':
    seed(json.loads(Path('/manifest.json').read_text()))
