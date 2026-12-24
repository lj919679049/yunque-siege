"""Build a reproducible source archive and verify an independent extraction.

Run from anywhere with Python 3.9+. Requires Node.js on PATH.
The archive includes every runtime file but omits duplicate builds, videos,
personal saves, dependency caches and all scratch material.
"""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
NAME = '云阙战歌-迷你军团攻城大战.html'
version = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
archive = DIST / f'云阙战歌-完整项目-v{version}.zip'
top = 'yunque-siege'
folders = {
    'src': {'.js', '.css', '.html'},
    'assets/art': {'.webp'},
    'assets/units': {'.webp'},
    'assets/fonts': {'.woff2'},
    'assets/sound': {'.mp3'},
    'masters/fonts': {'.ttf'},
    'tools': {'.js', '.mjs', '.html', '.py'},
    'tools/vendor/three': {'.js'},
    'tests': {'.mjs'},
    'screenshots': {'.jpg'},
    'licenses': {'.txt'}
}

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def gather():
    selected = [ROOT / k for k in ('.gitignore', 'README.md', 'index.html', 'package.json')]
    for key, formats in folders.items():
        items = [p for p in (ROOT / key).iterdir()
                 if p.is_file() and p.suffix in formats and not p.name.startswith('.')]
        if not items:
            raise RuntimeError(f'Empty input directory: {key}')
        selected.extend(items)
    for p in selected:
        if not p.is_file() or p.is_symlink() or not p.resolve().is_relative_to(ROOT):
            raise RuntimeError(f'Unexpected package path: {p}')
    return sorted(set(selected), key=lambda path: path.relative_to(ROOT).as_posix())

def store(z, name, body):
    item = ZipInfo(top + '/' + name, date_time=(2026, 12, 23, 0, 0, 0))
    item.create_system = 3
    item.external_attr = 0o100644 << 16
    z.writestr(item, body, compress_type=ZIP_DEFLATED, compresslevel=6)

def main():
    DIST.mkdir(exist_ok=True)
    subprocess.run(['node', 'tools/build.mjs'], cwd=ROOT, check=True)
    paths = gather()
    with tempfile.TemporaryDirectory(dir=DIST, prefix='release-') as temp:
        tmp = Path(temp)
        bundle = tmp / archive.name
        hashes = {}
        with ZipFile(bundle, 'w') as z:
            for p in paths:
                name = p.relative_to(ROOT).as_posix()
                body = p.read_bytes()
                hashes[name] = hashlib.sha256(body).hexdigest()
                store(z, name, body)
            lines = ''.join(h + '  ' + k + '\n' for k, h in hashes.items())
            store(z, 'SHA256SUMS.txt', lines.encode('utf-8'))
        with ZipFile(bundle) as z:
            bad = z.testzip()
            if bad is not None:
                raise RuntimeError('Bad ZIP member: ' + bad)
            z.extractall(tmp)
        extracted = tmp / top
        for k, h in hashes.items():
            if digest(extracted / k) != h:
                raise RuntimeError('Corrupt file: ' + k)
        subprocess.run(['node', 'tools/build.mjs'], cwd=extracted, check=True)
        if digest(extracted / 'dist' / NAME) != digest(DIST / NAME):
            raise RuntimeError('Standalone build mismatch')
        if digest(extracted / 'index.html') != digest(ROOT / 'index.html'):
            raise RuntimeError('Development build mismatch')
        subprocess.run(['node', 'tests/game.mjs'], cwd=extracted, check=True)
        bundle.replace(archive)
    print('Verified', len(hashes), 'files plus manifest, ZIP and identical offline builds.')
    print(archive.name, round(archive.stat().st_size / 1048576, 2), 'MiB')
    print('SHA-256', digest(archive))

if __name__ == '__main__':
    main()
