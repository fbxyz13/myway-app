"""Resize the supplied artwork without changing its colors or drawing."""
from pathlib import Path
from PIL import Image
source = Image.open('docs/branding/icona-originale.png').convert('RGBA')
art = source.crop(source.getbbox())
def save(path, size, fraction=0.9, background=(0, 0, 0, 0)):
    canvas = Image.new('RGBA', (size, size), background)
    icon = art.copy()
    icon.thumbnail((round(size*fraction), round(size*fraction)), Image.Resampling.LANCZOS)
    canvas.alpha_composite(icon, ((size-icon.width)//2, (size-icon.height)//2))
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    canvas.save(path)
for size in (192, 512):
    save(f'public/icons/icon-{size}.png',size)
save('public/icons/maskable-512.png',512,0.70,(255,255,255,255))
save('public/icons/apple-touch-icon.png',180,0.9,(255,255,255,255))
save('public/favicon.png',64)
for density, size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    for name in ('ic_launcher','ic_launcher_round'):
        save(f'android/app/src/main/res/mipmap-{density}/{name}.png',size)
    save(f'android/app/src/main/res/drawable-{density}/ic_myway_foreground.png',round(size*2.25),0.64)
