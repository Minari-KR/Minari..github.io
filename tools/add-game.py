"""Copy a Unity WebGL build into site/games/<slug>/ for the game site.

Usage: python -I tools/add-game.py <build folder> <slug>
- renames Build/<name>.* to Build/<slug>.* (app.js prefetch expects that name) and fixes index.html,
- adds the full-window style and ../../volume.js (default volume 40%) before </head>.
The build must be uncompressed or Gzip + Decompression Fallback (.unityweb) — GitHub Pages cannot send compression headers.
"""
import pathlib, re, shutil, sys

src, slug = pathlib.Path(sys.argv[1]), sys.argv[2]
assert re.fullmatch(r'[a-z0-9-]+', slug), 'slug: lowercase letters, digits and - only'  # it becomes a folder we rmtree
dst = pathlib.Path(__file__).resolve().parent.parent / 'site' / 'games' / slug
html = (src / 'index.html').read_text(encoding='utf-8')
name = re.search(r'Build/([\w.-]+)\.loader\.js', html) or re.search(r'buildUrl \+ "/([\w.-]+)\.loader\.js"', html)
assert name, 'loader.js name not found in index.html'
name = name.group(1)
files = list((src / 'Build').iterdir())
# .unityweb = gzip with Unity's decompression fallback (unpacked in JS, works on Pages); plain .gz/.br need server headers
assert not any(f.suffix in ('.gz', '.br') for f in files), 'use compression Disabled, or Gzip with Decompression Fallback'
assert all(f.stat().st_size < 95_000_000 for f in files), 'a file is over 95 MB (GitHub limit 100 MB)'

if dst.exists():
    shutil.rmtree(dst)
shutil.copytree(src, dst, ignore=shutil.ignore_patterns('*.meta'))
for f in (dst / 'Build').iterdir():
    if f.name.startswith(name + '.'):
        f.rename(f.with_name(slug + f.name[len(name):]))
html = html.replace(f'/{name}.', f'/{slug}.')
STYLE = '''  <style id="site-fit">
      html, body { margin: 0; height: 100%; background: #111; overflow: hidden; }
      #unity-container, #unity-container.unity-desktop { position: fixed; inset: 0; transform: none; width: 100%; height: 100%; }
      #unity-fullscreen-container { width: 100% !important; height: 100% !important; }
      #unity-canvas { width: 100% !important; height: 100% !important; display: block; background: #111; }
      #unity-footer, #unity-warning:empty { display: none; }
    </style>
    <script src="../../volume.js"></script>
  </head>'''
if 'unity-fullscreen-container' not in html:
    # custom template that sizes its own canvas (e.g. nia-run keeps 9:16): forcing 100% x 100% pushed its UI off screen
    STYLE = '    <script src="../../volume.js"></script>\n  </head>'
if 'id="site-fit"' not in html and 'volume.js' not in html:
    html = html.replace('</head>', STYLE, 1)
(dst / 'index.html').write_text(html, encoding='utf-8')
print(dst, sum(f.stat().st_size for f in dst.rglob('*') if f.is_file()) // 1_000_000, 'MB')
