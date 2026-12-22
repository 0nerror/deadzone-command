import sys, math, json, numpy as np
from PIL import Image
sys.path.insert(0, '.')
from render import render, to_pixels, colorize, ramp, rotz
from bdefs import autocrop
import props2 as Q
def dir_R(k): return rotz(math.pi/2-k*math.pi/4)
pal_t = dict(bag=ramp('#a08a5a'), iron=ramp('#3a3c44', light=1.6), gun=ramp('#2e3036', light=1.9), ammo=ramp('#5a6a2e'), shield=ramp('#5a6a3a'))
pal_f = dict(plate=ramp('#5a5e66', light=1.5), tankr=ramp('#c03a20', light=1.3), iron=ramp('#3a3c44', light=1.6), gun=ramp('#2e3036', light=1.9), pilot=ramp('#ffa030', light=1.3), hose=ramp('#2a2a2a'))
pal_m = dict(mine=ramp('#4a5a2e'), minet=ramp('#7a7e88', light=1.5), led=ramp('#ff3020', light=1.4))
out = {}
for d in range(8):
    for name, fn, pal in (('turret', Q.turret, pal_t), ('flameturret', Q.flameturret, pal_f)):
        P = fn(); r = render(P, 72, 72, 36, 46, model_R=dir_R(d)); nm, lv, ol = to_pixels(r, [p.mat for p in P])
        out[f'{name}_{d}'] = autocrop(colorize(nm, lv, ol, pal), 36, 46)
P = Q.mine(); r = render(P, 40, 40, 20, 26); nm, lv, ol = to_pixels(r, [p.mat for p in P]); out['mine'] = autocrop(colorize(nm, lv, ol, pal_m), 20, 26)
tiles = [np.pad(im, ((2, 2), (2, 2), (0, 0))) for im, _, _ in out.values()]
Hm = max(t.shape[0] for t in tiles); row = np.concatenate([np.pad(t, ((Hm-t.shape[0], 0), (0, 0), (0, 0))) for t in tiles], 1)
a = row[..., 3:]/255.0; Image.fromarray((row[..., :3]*a+np.array([60, 60, 70])*(1-a)).astype(np.uint8)).resize((row.shape[1]*4, row.shape[0]*4), Image.NEAREST).save('work/defs.png')
old = np.array(Image.open('work/px_atlas4.png')); om = json.load(open('work/px_atlas4.json'))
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
Image.fromarray(sheet).save('work/px_atlas5.png', optimize=True); json.dump(meta, open('work/px_atlas5.json', 'w'), separators=(',', ':'))
print(sheet.shape, len(meta))
