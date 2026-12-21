# Icônes Windows (exe, zone de notification, Microsoft Store) à partir de build/icon.svg
# (à relancer seulement si l'icône change ; nécessite rsvg-convert + Pillow)
import os, io, glob, re, subprocess
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(H, 'build')
SVG = open(os.path.join(B, 'icon.svg'), encoding='utf-8').read()
def render(size):
    png = subprocess.run(['rsvg-convert', '-w', str(size), '-h', str(size)], input=SVG.encode(), capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(png)).convert('RGBA')
big = render(1024); big.save(os.path.join(B, 'icon.png'))
render(256).save(os.path.join(B, 'icon.ico'), sizes=[(s, s) for s in (16, 20, 24, 32, 40, 48, 64, 96, 128, 256)])
# Tuiles du Microsoft Store : icône centrée sur fond transparent (les tailles des fichiers existants sont gardées)
for f in glob.glob(os.path.join(B, 'appx', '*.png')):
    w, h = Image.open(f).size; n = os.path.basename(f)
    k = 1.0 if ('targetsize' in n or 'StoreLogo' in n) else .7
    s = max(8, round(min(w, h) * k)); ic = render(s)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); im.paste(ic, ((w - s) // 2, (h - s) // 2), ic); im.save(f)
print('icônes Windows ok')
