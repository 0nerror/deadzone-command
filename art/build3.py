import sys, math, json, numpy as np
from PIL import Image
sys.path.insert(0, '.')
from render import render, to_pixels, colorize, ramp, rotz
from bdefs import autocrop
import props2 as Q
WOOD = dict(wood=ramp('#8a5a30'), woodd=ramp('#4e3018'))
BOOKS = dict(bookr=ramp('#a83228'), bookb=ramp('#2e4e8a'), bookg=ramp('#3a7034'), booky=ramp('#c8a03a'))
GOODS = dict(gred=ramp('#d03a2a'), gyel=ramp('#e8c040'), gblu=ramp('#3a7ad0'), ggrn=ramp('#4aa04a'), gwht=ramp('#e0dcd0'), gora=ramp('#e07a2a'))
METAL = dict(metal=ramp('#7a8090', light=1.5), iron=ramp('#3a3c44', light=1.6), chrome=ramp('#a0a6b0', light=1.4))
P = {
 'bookshelf': (Q.bookshelf, dict(WOOD, **BOOKS), Q.book_matmap, True),
 'shelf': (Q.shelf, dict(METAL, **GOODS), Q.goods_matmap, True),
 'pew': (Q.pew, WOOD, None, True),
 'altar': (Q.altar, dict(stone=ramp('#a8a49a'), cloth=ramp('#ece8dc'), runner=ramp('#a82a2a'), candle=ramp('#f0e8c8'), flame=ramp('#ffc040', light=1.2), gold=ramp('#d8a830', light=1.4)), None, False),
 'lockers': (Q.lockers, dict(locker=ramp('#4a6aa0'), lockerd=ramp('#24345a'), chrome=ramp('#c0c4cc')), Q.locker_matmap, True),
 'schooldesk': (Q.schooldesk, dict(METAL, wood=ramp('#c89a5a'), seat=ramp('#3a6aa0'), paper=ramp('#e8e4d8')), None, False),
 'counter': (Q.counter, dict(METAL, panel=ramp('#7a5034'), top=ramp('#c8c0b0'), paper=ramp('#e8e4d8')), None, True),
 'bars': (Q.bars, METAL, None, True),
 'tank': (Q.tank, dict(METAL, tank=ramp('#9aa4a8', light=1.4), tankd=ramp('#5a6468'), rust=ramp('#8a4a24')), Q.tank_matmap, False),
 'machine': (Q.machine, dict(METAL, mach=ramp('#5a7a5a'), machd=ramp('#3a4a3a'), belt=ramp('#2a2a2e'), can=ramp('#c8c8cc', light=1.4), warn=ramp('#f0b030', light=1.2)), None, True),
 'vending': (Q.vending, dict(GOODS, vend=ramp('#c83a2a'), vglass=ramp('#2a3a5a', light=1.6), vbtn=ramp('#e8e4d8'), warn=ramp('#40e0f0', light=1.2), machd=ramp('#2a2a2e')), Q.vend_matmap, False),
 'planter': (Q.planter, dict(stone=ramp('#b0a898'), soil=ramp('#4a3424'), leaf=ramp('#3a7a32')), None, False),
 'table': (Q.table, dict(METAL, top=ramp('#c89a5a'), seat=ramp('#8a5a30'), paper=ramp('#e8e4d8')), None, False),
 'cart': (Q.cart, dict(METAL, **GOODS, wire=ramp('#a0a6b0', light=1.3), wired=ramp('#3a3c44'), tire=ramp('#26262a')), Q.cart_matmap, False),
 'slide': (Q.slide, dict(METAL, plast=ramp('#e8c030'), plastb=ramp('#d83a2a', light=1.3)), None, False),
}
out = {}
for name, (fn, pal, mm, dual) in P.items():
    for suf, R in ((('_h', np.eye(3)), ('_v', rotz(math.pi/2))) if dual else (('', np.eye(3)),)):
        prims = fn(); r = render(prims, 72, 72, 36, 46, model_R=R)
        nm, lv, ol = to_pixels(r, [p.mat for p in prims], matmap=mm)
        img, ax, ay = autocrop(colorize(nm, lv, ol, pal), 36, 46)
        out[name+suf] = (img, ax, ay)
# preview
tiles = [np.pad(img, ((2, 2), (2, 2), (0, 0))) for img, _, _ in out.values()]
Hm = max(t.shape[0] for t in tiles); row = np.concatenate([np.pad(t, ((Hm-t.shape[0], 0), (0, 0), (0, 0))) for t in tiles], 1)
a = row[..., 3:]/255.0; rgb = (row[..., :3]*a+np.array([60, 60, 70])*(1-a)).astype(np.uint8)
Image.fromarray(rgb).resize((rgb.shape[1]*4, rgb.shape[0]*4), Image.NEAREST).save('work/props2.png')
# merge into the atlas
old = np.array(Image.open('work/px_atlas2.png')); om = json.load(open('work/px_atlas2.json'))
atlas = {k: (old[y:y+h, x:x+w], ax, ay) for k, (x, y, w, h, ax, ay) in om.items()}
atlas.update(out)
items = sorted(atlas.items(), key=lambda kv: (-kv[1][0].shape[0], kv[0]))
W = 2048; x = y = rowh = 0; meta = {}
for name, (img, ax, ay) in items:
    h, w = img.shape[:2]
    if x+w > W: x = 0; y += rowh+1; rowh = 0
    meta[name] = [x, y, w, h, int(ax), int(ay)]; x += w+1; rowh = max(rowh, h)
sheet = np.zeros((y+rowh, W, 4), np.uint8)
for name, (img, ax, ay) in atlas.items():
    m = meta[name]; sheet[m[1]:m[1]+m[3], m[0]:m[0]+m[2]] = img
Image.fromarray(sheet).save('work/px_atlas3.png', optimize=True); json.dump(meta, open('work/px_atlas3.json', 'w'), separators=(',', ':'))
print(len(out), sheet.shape)
