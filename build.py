#!/usr/bin/env python3
"""Join the files in src/ into index.html. Needs only Python 3: python3 build.py"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'


def read(path):
    return path.read_text(encoding='utf-8')


# The site's own head already has a title and viewport, so drop the game's.
game = read(SRC / 'head.html')
for tag in (r'<title>.*?</title>\n', r'<meta name="claude:search"[^>]*>\n', r'<meta name="viewport"[^>]*>\n'):
    game = re.sub(tag, '', game, count=1)

# Scripts share one scope and load in file-name order.
script = '\n'.join(read(p) for p in sorted(SRC.glob('[0-9]*.js')))
page = read(SRC / 'site-head.html') + '\n' + game + '<script>\n' + script + '\n</script>\n\n</body></html>\n'
(ROOT / 'index.html').write_text(page, encoding='utf-8', newline='\n')
print('index.html', len(page.encode('utf-8')), 'bytes')
