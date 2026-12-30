"""Report the actual post-assembly tree, including release downloads."""
import os
from collections import Counter
from pathlib import Path

WARN = 700_000_000
STOP = 900_000_000


def measure(site):
    folders = Counter()
    count, blocks = 0, 0
    for path in site.rglob('*'):
        blocks += 512
        if path.is_file():
            size = path.stat().st_size
            count += 1
            blocks += (size + 511) // 512 * 512
            parts = path.relative_to(site).parts
            depth = 2 if parts[0] in ('play', 'betas') else 1
            group = '/'.join(parts[:depth]) if len(parts) > depth else '(root)'
            folders[group] += size
    # Reserve another MiB for tar root, long names, end markers and record padding.
    return folders, count, blocks + 1_048_576


def report(site):
    folders, count, estimate = measure(site)
    lines = ['## GitHub Pages size', '',
             f'{count} files, {sum(folders.values()):,} bytes. Budget estimate including tar allowance {estimate:,} bytes.',
             '', '| Route | Bytes |', '|---|---:|']
    lines.extend(f'| {path} | {size:,} |' for path, size in folders.most_common())
    summary = os.getenv('GITHUB_STEP_SUMMARY')
    text = '\n'.join(lines) + '\n'
    print(text)
    if summary:
        with Path(summary).open('a', encoding='utf-8') as out:
            out.write(text)
    if estimate >= WARN:
        print('::warning::Pages estimate exceeds the 700 MB warning level.')
    if estimate > STOP:
        raise SystemExit('Pages estimate over 900 MB. Move heavy objects before uploading.')
    return estimate
