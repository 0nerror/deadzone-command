import sys, math, json, numpy as np, time
from PIL import Image
sys.path.insert(0, '.')
from render import *
import models, props, tiles2 as tiles
from faces import apply_face, BUST

def autocrop(img, ax, ay):
    a = img[:, :, 3]
    ys, xs = np.where(a > 0)
    if not len(xs): return img[:1, :1], 0, 0
    x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    return img[y0:y1, x0:x1], ax-x0, ay-y0

def dir_R(k):
    FACE_DIR[0] = k
    return rotz(math.pi/2-k*math.pi/4)

def render_buffers(fn, args, R, T=np.zeros(3), size=(40, 44, 20, 38), matmap=None, scale=None):
    P, st = fn(*args)
    W, H, ax, ay = size
    warp = None
    if fn is models.soldier: warp = Chibi(21.6, *models.HEAD_XY)
    elif fn is models.zombie and args[1] != 'pz': warp = Chibi(21.1, *models.HEAD_XY, head=1.32)
    if scale: warp = Scale(scale)
    r = render(P, W, H, ax, ay, model_R=R, model_T=T, warp=warp)
    nm, lv, ol = to_pixels(r, [p.mat for p in P], stamps=st, matmap=matmap)
    if np.allclose(T, 0) and (fn is models.soldier or (fn is models.zombie)):
        apply_face(nm, lv, r, FACE_DIR[0], 'zombie' if fn is models.zombie else 'human')
    return nm, lv, ol, ax, ay
FACE_DIR = [2]

FACEC = dict(eyew=[(244, 240, 228)]*5, brow=[(52, 34, 26)]*5, mouth=[(112, 40, 42)]*5, lip=[(200, 104, 92)]*5, iris=[(70, 110, 170)]*5, cheek=[(236, 140, 120)]*5)
COMMON = dict(metal=ramp('#4a4e5e', light=1.8), stock=ramp('#6a4228'), glove=ramp('#3a3028'), belt=ramp('#4a3420'),
              boots=ramp('#3a2a22'), eye=[(14, 8, 16)]*5, strap=ramp('#2e2418'), pack=ramp('#6a5a34'), packroll=ramp('#8a7a4a'))
LOOKS = [
    dict(skin=ramp('#f0b080'), uniform=ramp('#7a8a3c'), vest=ramp('#5a4a2a'), pants=ramp('#4e6a30'), helmet=ramp('#5e7a34')),
    dict(skin=ramp('#a06040'), uniform=ramp('#6a7488'), vest=ramp('#2e3448'), pants=ramp('#4a5266'), helmet=ramp('#3a4258'), pack=ramp('#3a3e4a'), packroll=ramp('#5a5e6a')),
    dict(skin=ramp('#f4c49a'), uniform=ramp('#c8a464'), vest=ramp('#8a6a3a'), pants=ramp('#b08a50'), helmet=ramp('#a8884c'), pack=ramp('#8a7448')),
    dict(skin=ramp('#c08050'), uniform=ramp('#3a5aa0'), vest=ramp('#1e2a48'), pants=ramp('#2a3a68'), helmet=ramp('#1e2640'), pack=ramp('#262e44'), packroll=ramp('#3a4460')),
    dict(skin=ramp('#7a4a2a'), uniform=ramp('#b03a2a'), vest=ramp('#4a5a30'), pants=ramp('#3a5288'), helmet=ramp('#6a6040')),
    dict(skin=ramp('#f4c49a'), uniform=ramp('#3a7ab0'), vest=ramp('#d8d0b8'), pants=ramp('#34508a'), hair=ramp('#4a2a18'), pack=ramp('#3a3a44')),
    dict(skin=ramp('#a06040'), uniform=ramp('#9a2a5a'), vest=ramp('#2a2a34'), pants=ramp('#5a4630'), hair=ramp('#e0b040'), pack=ramp('#2a2a34')),
]
for L in LOOKS:
    for k, v in COMMON.items(): L.setdefault(k, v)
    for k, v in FACEC.items(): L.setdefault(k, v)
LOOK_HEAD = ['helmet', 'helmet', 'helmet', 'helmet', 'cap', 'hair', 'long']

ZBASE = dict(teeth=[(224, 214, 180)]*5, shoe=ramp('#3a2a22'), zeye=[(255, 240, 160)]*5, mouth=[(90, 10, 20)]*5, blood=ramp('#b02020'), strap=ramp('#3a2818'))
ZPALS = {
    'walker': dict(skin=ramp('#8cbc48'), shirt=ramp('#8a5a9a'), pants=ramp('#3a5aa0'), hair=ramp('#3a2a18')),
    'runner': dict(skin=ramp('#b8c890'), shirt=ramp('#5a5a6a'), pants=ramp('#3a3a44'), hood=ramp('#c03a2a')),
    'spitter': dict(skin=ramp('#9ad040'), shirt=ramp('#4a8aa0'), pants=ramp('#6a4a2a'), sac=ramp('#c8f040', light=1.25)),
    'bloater': dict(skin=ramp('#b8b860'), shirt=ramp('#b07a4a'), pants=ramp('#5a5a40'), belly=ramp('#c8c070'), pus=ramp('#f0e080')),
    'brute': dict(skin=ramp('#6a9a48'), pants=ramp('#4a3a6a'), strap=ramp('#3a2818')),
    'crawler': dict(skin=ramp('#9aa86a'), shirt=ramp('#6a6a3a'), pants=ramp('#4a3a2a'), hair=ramp('#2a2018')),
    'screamer': dict(skin=ramp('#b8c0d0'), shirt=ramp('#e0dcd0'), pants=ramp('#b8b4a8'), hair=ramp('#141018'), shoe=ramp('#d8d4c8')),
    'riot': dict(skin=ramp('#7ca052'), shirt=ramp('#2a3450'), pants=ramp('#22283a'), vest=ramp('#1a1e28'), helmet=ramp('#20242e', light=1.7), visor=ramp('#4a6a8a', light=1.6)),
    'hunter': dict(skin=ramp('#7a8a5a'), shirt=ramp('#3a3a40'), pants=ramp('#2a2a30'), hood=ramp('#222228'), claw=ramp('#d8d0b8'), zeye=[(255, 60, 40)]*5),
    'matriarch': dict(skin=ramp('#a8a070'), belly=ramp('#c0a878'), pus=ramp('#f0d870'), sac=ramp('#d0f048', light=1.3), zeye=[(255, 70, 50)]*5),
    'juggernaut': dict(skin=ramp('#6a8a48'), pants=ramp('#2a2a34'), strap=ramp('#2a2018'), metal=ramp('#5a6070', light=1.7), chain=ramp('#8a8e98', light=1.5)),
    'patientzero': dict(skin=ramp('#b8a0c8'), shirt=ramp('#e8e4dc'), pants=ramp('#4a4a54'), claw=ramp('#e8e0c0'), zeye=[(120, 255, 90)]*5, hair=ramp('#2a2030')),
}
for v in ZPALS.values():
    for k, c in ZBASE.items(): v.setdefault(k, c)

def zmatmap(name, pm, n):
    if name == 'shirt':
        h = math.sin(pm[0]*1.7+pm[2]*2.3)*math.cos(pm[1]*2.9-pm[2]*1.1)+math.sin(pm[0]*3.1-pm[1]*1.3)*0.5
        if h > 0.95: return 'skin'
        if h < -1.0: return 'blood'
    if name == 'belly':
        h = math.sin(pm[0]*3.7+pm[2]*1.9)*math.sin(pm[1]*4.1+pm[2]*2.7)
        if h > 0.7: return 'pus'
    if name == 'skin':
        h = math.sin(pm[0]*2.3+pm[1]*1.7)*math.sin(pm[2]*2.9-pm[0]*1.1)
        if h > 0.93: return 'blood'
    if name == 'pants':
        h = math.sin(pm[0]*2.1+pm[2]*3.3)*math.cos(pm[1]*1.9+pm[2]*0.7)
        if h > 0.92: return 'skin'
    return name

atlas = {}       # name -> image (np) and anchor
def add(name, img, ax=0, ay=0, crop=True):
    if crop: img, ax, ay = autocrop(img, ax, ay)
    atlas[name] = (img, ax, ay)

