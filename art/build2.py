"""Full anime sprite build: soldiers, civilians, weapon overlays, zombies, bosses, deaths.
Map tiles, props and effects are carried over from the existing atlas."""
import sys, math, json, re, time, numpy as np
from multiprocessing import Pool
from PIL import Image
sys.path.insert(0, '.')
from render import render, to_pixels, colorize, ramp, rotz, rotx, roty, Scale
import models, anime
from bdefs import ZPALS, zmatmap, autocrop

def dir_R(k): return rotz(math.pi/2-k*math.pi/4)
SC = anime.SCALE
COMMON = dict(metal=ramp('#4a4e5e', light=1.8), glove=ramp('#2e2a26'), belt=ramp('#3a2e22'), boots=ramp('#2e2622'), strap=ramp('#2a2620'),
              pack=ramp('#5e5434'), packroll=ramp('#7a6e48'), radio=ramp('#2e3036', light=1.8), pad=ramp('#34342e'), lens=ramp('#60c8f0', light=1.5),
              eye=[(20, 12, 24)]*5, eyew=[(248, 248, 244)]*5, mouth=[(120, 40, 46)]*5, cheek=[(244, 150, 140)]*5, teeth=[(230, 220, 190)]*5)
def look(skin, uni, vest, pants, helm, hair, scarf, iris, **kw):
    d = dict(COMMON, skin=ramp(skin), uniform=ramp(uni), vest=ramp(vest), vestp=ramp(vest, light=1.5), pants=ramp(pants), helmet=ramp(helm),
             hair=ramp(hair, light=1.4), scarf=ramp(scarf, light=1.3), iris=ramp(iris, light=1.5))
    d['brow'] = [d['hair'][0]]*5
    d.update(kw); return d
LOOKS = [  # (head, hairstyle, palette)
    ('helmet', 'spiky', look('#f4c09a', '#6a7a3a', '#4a5230', '#4e5e30', '#5a6a34', '#c86a2a', '#d8322a', '#3a8ae0')),
    ('helmet', 'spiky', look('#a8683e', '#6a7488', '#2e3448', '#4a5266', '#3a4258', '#2a3050', '#e8e8e0', '#e0a030', pack=ramp('#3a3e4a'), packroll=ramp('#5a5e6a'))),
    ('helmet', 'pony', look('#f8d0aa', '#b89a5a', '#7a6034', '#9a7e48', '#9a7e46', '#e8c050', '#2aa8a0', '#3ab060', pack=ramp('#7a6a40'))),
    ('helmet', 'spiky', look('#c88a5a', '#3a5aa0', '#1e2a48', '#2a3a68', '#1e2640', '#a02a3a', '#e8c030', '#9a5ad0', pack=ramp('#262e44'), packroll=ramp('#3a4460'))),
    ('cap', 'spiky', look('#84522e', '#a8402e', '#4a5a30', '#3a5288', '#5e5a3a', '#c8c8d4', '#e87a20', '#d04030')),
    ('none', 'spiky', look('#f4c49a', '#3a7ab0', '#d8d0b8', '#34508a', '#000000', '#6a3a1a', '#3a6ae0', '#7a4a2a', pack=ramp('#3a3a44'))),
    ('none', 'long', look('#a8683e', '#9a2a5a', '#2a2a34', '#5a4630', '#000000', '#e0b040', '#f0f0e8', '#3a8ae0', pack=ramp('#2a2a34'))),
]
WPAL = dict(wmetal=ramp('#4a4e5c', light=1.8), wwood=ramp('#7a4a28'), wscope=ramp('#22242a', light=2.0), wtube=ramp('#56682e'),
            wtank=ramp('#b03020'), wtip=ramp('#ffa030', light=1.2), wstring=ramp('#c8c0a8'))
WMATS = set(WPAL)
ZX = dict(bone=ramp('#e8e0c8'), zeyeh=[(255, 255, 230)]*5)
def zmat2(name, pm, n):
    m = zmatmap(name, pm, n)
    if m == 'skin' and name == 'shirt' and math.sin(pm[2]*3.4) > 0.3: return 'bone'
    return m
SIZE = (64, 72, 32, 62)

def soldier_prims(f, li, gear='hands'):
    head, style, _ = LOOKS[li]
    P = anime.soldier(f, head, style, li < 5, gear)
    if head != 'none' and style == 'pony':
        hx, hy = anime.HEAD; z = anime.FACE[2]+0.4
        P.append(Prim_cone('hair', (hx, hy+3.4, z+1.0), (hx+0.6, hy+6.0, z-5.0), 1.5, 0.2))
    return P
from render import Prim
def Prim_cone(m, a, b, ra, rb): return Prim('cone', m, a, b, ra, rb)

def job_soldier(args):
    f, d, li, prefix, gear = args
    P = soldier_prims(f, li, gear)
    R = dir_R(d); warp = anime.ChibiScale(21.6, *anime.HEAD, model_R=R, hz=anime.FACE[2]+0.4)
    W, H, ax, ay = SIZE
    r = render(P, W, H, ax, ay, model_R=R, warp=warp)
    nm, lv, ol = to_pixels(r, [p.mat for p in P])
    anime.apply_face(nm, lv, r, d, 'human')
    return (f"{prefix}{li}_{d}_{f}", colorize(nm, lv, ol, LOOKS[li][2]), ax, ay)

def job_weapon(args):
    shape, d, f = args
    P = soldier_prims(f, 0) + models.weapon_prims(shape)
    R = dir_R(d); warp = anime.ChibiScale(21.6, *anime.HEAD, model_R=R, hz=anime.FACE[2]+0.4)
    W, H, ax, ay = SIZE
    r = render(P, W, H, ax, ay, model_R=R, warp=warp)
    nm, lv, ol = to_pixels(r, [p.mat for p in P], outline=False)
    img = np.zeros((H, W, 4), np.uint8); keep = np.zeros((H, W), bool)
    for j in range(H):
        for i in range(W):
            if nm[j, i] in WMATS and lv[j, i] >= 0:
                rp = WPAL[nm[j, i]]; img[j, i] = (*rp[min(lv[j, i], 4)], 255); keep[j, i] = True
    dep = r['depth']
    for j in range(H):
        for i in range(W):
            if keep[j, i]: continue
            for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                a2, b2 = j+dj, i+di
                if 0 <= a2 < H and 0 <= b2 < W and keep[a2, b2] and (lv[j, i] < 0 or dep[j, i] > dep[a2, b2]+0.8):
                    img[j, i] = (18, 12, 24, 255); break
    return (f"w_{shape}_{d}_{f}", img, ax, ay)

FALL = (18, 38, 58, 76, 90)
def job_sdeath(args):
    li, o, fi = args
    a = math.pi/2 if o == 0 else -math.pi/2
    ar = math.radians(FALL[fi]); R = rotz(a)@rotx(-ar); T = np.array([0, 0, 3.3*SC*math.sin(ar)])
    P = soldier_prims(15, li, 'none')
    warp = anime.ChibiScale(21.6, *anime.HEAD, model_R=R, hz=anime.FACE[2]+0.4)
    r = render(P, 96, 64, 48, 50, model_R=R, model_T=T, warp=warp)
    nm, lv, ol = to_pixels(r, [p.mat for p in P])
    return (f"die{li}_{o}_{fi}", colorize(nm, lv, ol, LOOKS[li][2]), 48, 50)

# zombies: kind -> (model fn or None for anime.zombie, size, uniform scale (None = chibi), death depth, boss)
ZK = {'walker': (None, (64, 72, 32, 62), None, 3.2), 'runner': (None, (64, 72, 32, 62), None, 3.2), 'spitter': (None, (64, 72, 32, 62), None, 3.2),
      'bloater': (None, (64, 72, 32, 62), None, 7.0), 'screamer': (None, (68, 74, 34, 64), None, 3.0), 'riot': (None, (64, 74, 32, 64), None, 3.4),
      'hunter': (None, (68, 72, 34, 62), None, 3.0), 'brute': (models.brute, (76, 80, 38, 68), 1.0, 4.6), 'crawler': (models.crawler, (64, 52, 32, 38), 1.0, 0.0),
      'matriarch': (models.matriarch, (136, 136, 68, 112), 1.0, 10.5), 'juggernaut': (models.juggernaut, (120, 120, 60, 100), 1.5, 7.0),
      'patientzero': ('pz', (92, 104, 46, 88), 1.45, 4.6)}
BOSS = ('matriarch', 'juggernaut', 'patientzero')
def zprims(kind, f):
    fn = ZK[kind][0]
    if fn is None: return anime.zombie(f, kind), []
    of, ph, _, _ = anime.zframe(f)
    big = kind in ('brute', 'matriarch', 'juggernaut', 'patientzero')
    if big and f in (10, 11, 12): of = {10: 6, 11: 7, 12: 5}[f]
    elif f in (10, 11, 12): of = {10: 0, 11: 5, 12: 0}[f]
    if fn == 'pz':
        if ph is not None:
            old = models.walk; models.walk = lambda _f: (math.sin(ph), abs(math.cos(ph))*0.6)
            try: P, _ = models.zombie(1, 'pz')
            finally: models.walk = old
        else: P, _ = models.zombie(of, 'pz')
        anime.FACE[:] = list(models.FACE); return P, []
    if ph is not None:
        old = models.walk; models.walk = lambda _f: (math.sin(ph), abs(math.cos(ph))*0.6)
        try: P, st = fn(1)
        finally: models.walk = old
    else: P, st = fn(of)
    return P, st

def zwarp(kind, R):
    sc = ZK[kind][2]
    if sc is None: return anime.ChibiScale(21.1, *anime.HEAD, head=1.45, model_R=R, hz=anime.FACE[2])
    return Scale(sc*SC)

def zpal(kind):
    p = dict(ZPALS[kind]); p.update(ZX)
    p.setdefault('hair', ramp('#2a2018')); p.setdefault('shirt', ramp('#5a5a4a')); p.setdefault('_default', ramp('#6a6a5a'))
    return p

def job_zombie(args):
    kind, d, f = args
    P, st = zprims(kind, f)
    _, _, tilt, sway = anime.zframe(f)
    R = dir_R(d)@rotx(-tilt)@roty(sway)
    W, H, ax, ay = ZK[kind][1]
    r = render(P, W, H, ax, ay, model_R=R, warp=zwarp(kind, R))
    nm, lv, ol = to_pixels(r, [p.mat for p in P], stamps=st, matmap=zmat2)
    if ZK[kind][2] is None or kind == 'patientzero': anime.apply_face(nm, lv, r, d, 'zombie')
    return (f"z{kind}_{d}_{f}", colorize(nm, lv, ol, zpal(kind)), ax, ay)

def job_zdeath(args):
    kind, o, fi = args
    a = math.pi/2 if o == 0 else -math.pi/2
    deg = (12, 30, 50, 72, 90)[fi] if kind in BOSS else FALL[fi]
    ar = math.radians(deg)*(0.25 if kind == 'crawler' else 1)
    R = rotz(a)@rotx(ar)
    sc = (ZK[kind][2] or 1)*SC
    T = np.array([0, 0, ZK[kind][3]*math.sin(ar)*sc])
    P, st = zprims(kind, 13 if kind not in BOSS else 0)
    W, H, ax, ay = ZK[kind][1]
    r = render(P, W*2, int(H*1.3), W, int(H*0.95), model_R=R, model_T=T, warp=zwarp(kind, R))
    nm, lv, ol = to_pixels(r, [p.mat for p in P], stamps=st, matmap=zmat2)
    return (f"zdie_{kind}_{o}_{fi}", colorize(nm, lv, ol, zpal(kind)), W, int(H*0.95))

def _run(j): return j[0](j[1])

if __name__ == '__main__':
    t0 = time.time()
    jobs = []
    for li in range(7):
        for d in range(8):
            for f in range(anime.NFRAMES): jobs.append((job_soldier, (f, d, li, 's', 'hands')))
    for li in (5, 6):
        for d in range(8):
            for f in list(range(10))+[15]: jobs.append((job_soldier, (f, d, li, 'c', 'none')))
    for shape in ('rifle', 'pistol', 'smg', 'shotgun', 'sniper', 'lmg', 'crossbow', 'launcher', 'flamer'):
        for d in range(8):
            for f in range(anime.NFRAMES): jobs.append((job_weapon, (shape, d, f)))
    for li in range(7):
        for o in (0, 1):
            for fi in range(5): jobs.append((job_sdeath, (li, o, fi)))
    for kind in ZK:
        for d in range(8):
            for f in range(anime.ZFRAMES): jobs.append((job_zombie, (kind, d, f)))
        for o in (0, 1):
            for fi in range(5): jobs.append((job_zdeath, (kind, o, fi)))
    only = sys.argv[1] if len(sys.argv) > 1 else None
    if only: jobs = [j for j in jobs if only in str(j[1])]
    print('jobs', len(jobs), flush=True)
    def run(j): return j[0](j[1])
    out = []
    with Pool(4) as pool:
        for i, res in enumerate(pool.imap_unordered(_run, jobs, chunksize=4)):
            out.append(res)
            if i % 200 == 0: print(i, round(time.time()-t0), flush=True)
    # carry over non-character entries from the existing atlas
    old = np.array(Image.open('work/px_atlas.png')); om = json.load(open('work/px_atlas.json'))
    drop = re.compile(r'^([sc]\d_\d_\d+|die\d_\d_\d+|z[a-z]+_\d_\d+|zdie_[a-z]+_\d_\d+|w_[a-z]+_\d_\d+|bust\d)$')
    atlas = {}
    for k, (x, y, w, h, ax, ay) in om.items():
        if drop.match(k): continue
        atlas[k] = (old[y:y+h, x:x+w], ax, ay)
    for name, img, ax, ay in out:
        img, ax, ay = autocrop(img, ax, ay); atlas[name] = (img, ax, ay)
    items = sorted(atlas.items(), key=lambda kv: (-kv[1][0].shape[0], kv[0]))
    W = 2048; x = y = rowh = 0; meta = {}
    for name, (img, ax, ay) in items:
        h, w = img.shape[:2]
        if x+w > W: x = 0; y += rowh+1; rowh = 0
        meta[name] = [x, y, w, h, int(ax), int(ay)]; x += w+1; rowh = max(rowh, h)
    H = y+rowh
    sheet = np.zeros((H, W, 4), np.uint8)
    for name, (img, ax, ay) in atlas.items():
        m = meta[name]; sheet[m[1]:m[1]+m[3], m[0]:m[0]+m[2]] = img
    Image.fromarray(sheet).save('work/px_atlas2.png', optimize=True)
    json.dump(meta, open('work/px_atlas2.json', 'w'), separators=(',', ':'))
    import os
    print('atlas', W, H, len(meta), os.path.getsize('work/px_atlas2.png'), round(time.time()-t0, 1), flush=True)

