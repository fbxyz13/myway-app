"""Generate original My Way brand assets. Requires Pillow (python3-pil)."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import math
ROOT=Path(__file__).resolve().parents[1]
out=ROOT/'docs/store';out.mkdir(parents=True,exist_ok=True)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def gradient(w,h):
 im=Image.new('RGB',(w,h));px=im.load()
 for y in range(h):
  for x in range(w):
   t=(x/w+y/h)/2;c1=(0,200,83);c2=(0,176,220)
   px[x,y]=tuple(round(a*(1-t)+b*t) for a,b in zip(c1,c2))
 return im
def symbol(size,transparent=False):
 bg=Image.new('RGBA',(size,size),(0,0,0,0) if transparent else (232,249,241,255))
 mask=Image.new('L',(size,size));d=ImageDraw.Draw(mask)
 # A continuous, ascending path: two connected arches and a terminal sun.
 points=[(.25,.64),(.25,.43),(.28,.36),(.34,.34),(.40,.37),(.44,.44),(.44,.63),(.44,.44),(.48,.34),(.54,.30),(.61,.32),(.66,.40),(.69,.61)]
 d.line([(int(x*size),int(y*size)) for x,y in points],fill=255,width=int(size*.072),joint='curve')
 r=.038*size;cx=.78*size;cy=.58*size;d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=255)
 bg.paste(gradient(size,size),(0,0),mask)
 return bg
icon=symbol(512);icon.convert('RGB').save(out/'icon-512.png');icon.resize((64,64)).save(ROOT/'public/favicon.png')
fg=symbol(432,True)
res=ROOT/'android/app/src/main/res'
for folder in ['mipmap-mdpi','mipmap-hdpi','mipmap-xhdpi','mipmap-xxhdpi','mipmap-xxxhdpi']:
 n={'mipmap-mdpi':48,'mipmap-hdpi':72,'mipmap-xhdpi':96,'mipmap-xxhdpi':144,'mipmap-xxxhdpi':192}[folder]
 for name in ['ic_launcher','ic_launcher_round']:
  icon.resize((n,n),Image.Resampling.LANCZOS).save(res/folder/(name+'.png'))
feature=Image.new('RGB',(1024,500),(232,249,241));d=ImageDraw.Draw(feature)
for r in range(300,0,-1):
 alpha=(1-r/300)*.11;c=tuple(int(a*(1-alpha)+b*alpha) for a,b in zip((232,249,241),(0,180,130)));d.ellipse((800-r,250-r,800+r,250+r),fill=c)
feature.paste(symbol(320).convert('RGB'),(655,85))
d=ImageDraw.Draw(feature);d.text((65,72),'my way',font=ImageFont.truetype(font,62),fill='#075b43');d.text((68,185),'Le tue persone.',font=ImageFont.truetype(font,40),fill='#008b58');d.text((68,245),'Il tuo mondo.',font=ImageFont.truetype(font,40),fill='#008f9e');d.text((70,380),'CONDIVIDI. CONNETTITI. SII TE STESSO.',font=ImageFont.truetype(font,15),fill='#4d7c6b');feature.save(out/'feature-1024x500.png')
