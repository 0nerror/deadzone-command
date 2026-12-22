"""High-detail ground and wall tiles. Each ground type is a seamless 64x64 texture sliced into 16 tiles
(chosen by tile position), so the 16px grid disappears. Rich hue-shifted ramps, light from the upper left."""
import numpy as np, math
from render import ramp

S = 64
def rng_(seed): return np.random.default_rng(seed)
def pnoise(rng, size=S, freq=4):
    """periodic value noise in 0..1"""
    g = rng.random((freq, freq))
    ys, xs = np.mgrid[0:size, 0:size]/size*freq
    x0 = np.floor(xs).astype(int); y0 = np.floor(ys).astype(int); fx = xs-x0; fy = ys-y0
    fx = fx*fx*(3-2*fx); fy = fy*fy*(3-2*fy)
    a = g[y0 % freq, x0 % freq]; b = g[y0 % freq, (x0+1) % freq]; c = g[(y0+1) % freq, x0 % freq]; d = g[(y0+1) % freq, (x0+1) % freq]
    return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy
def fbm(rng, size=S, octaves=(4, 8, 16), w=(0.55, 0.3, 0.15)):
    return sum(wi*pnoise(rng, size, f) for f, wi in zip(octaves, w))
def jgrid(rng, cells, size=S):
    c = size/cells; return [(int(gx*c+rng.random()*c) % size, int(gy*c+rng.random()*c) % size) for gy in range(cells) for gx in range(cells)]
def paint(L, pal):
    L = np.clip(L, 0, len(pal)-1).astype(int); img = np.zeros(L.shape+(4,), np.uint8)
    for i, c in enumerate(pal): img[L == i] = (*c, 255)
    return img
def setw(L, x, y, v, size=S): L[y % size, x % size] = v

def P(base, n=7, dark=0.42, light=1.38, hs=0.07): return ramp(base, n=n, dark=dark, light=light, hshift=hs)

GRASS = P('#4a8a34'); DIRT = P('#8a643a'); FLOW = [(250, 244, 220), (250, 210, 70), (230, 120, 160)]
ASPH = P('#4a4c56', dark=0.5, light=1.45); PAINT = [(232, 200, 74), (196, 168, 60)]
WALK = P('#a49a8c', dark=0.55, light=1.25, hs=0.04)
WOOD = P('#9a5e30', dark=0.38, light=1.4)
CHK_A = P('#e0d6bc', dark=0.62, light=1.12, hs=0.03); CHK_B = P('#2e7a72', dark=0.5, light=1.35)
HOSP = P('#b8c6cc', dark=0.62, light=1.2, hs=0.03)
TILEF = P('#6a7690', dark=0.55, light=1.35)
CARPET = P('#8e2a3a', dark=0.45, light=1.4); GOLD = P('#c8a040')
CONC = P('#8a8c8e', dark=0.55, light=1.3, hs=0.03)
GRAVEL = P('#857a6c', dark=0.45, light=1.35)
TIE = P('#5e4028'); RAIL = P('#8a8e98', dark=0.4, light=1.5)

def grass(seed):
    r = rng_(seed); n = fbm(r, octaves=(2, 4, 8), w=(0.5, 0.32, 0.18))
    L = np.full((S, S), 3); L[n < 0.44] = 2; L[n < 0.34] = 1; L[n > 0.6] = 4
    for x, y in jgrid(r, 11):                   # tufts: a little fan of blades with a dark root
        for dx, h in ((-1, 2), (0, 3), (1, 2)):
            for k in range(h): setw(L, x+dx, y-k, 5 if k == h-1 else 4)
        setw(L, x-1, y+1, 1); setw(L, x, y+1, 1); setw(L, x+1, y+1, 1)
    for x, y in jgrid(r, 7):
        setw(L, x, y, 6); setw(L, x, y+1, 2)
    img = paint(L, GRASS)
    for x, y in jgrid(r, 4):                    # a few tiny flowers
        if r.random() < 0.5: c = FLOW[int(r.integers(0, 3))]; img[y % S, x % S, :3] = c; img[(y+1) % S, x % S, :3] = GRASS[1]
    return img

def asphalt(seed):
    r = rng_(seed); n = fbm(r, octaves=(4, 8, 32), w=(0.4, 0.3, 0.3))
    L = np.full((S, S), 2); L[n < 0.4] = 1; L[n > 0.62] = 3
    for x, y in jgrid(r, 26):
        setw(L, x, y, 4 if r.random() < 0.6 else 5); setw(L, x, y+1, 1)
    for x, y in jgrid(r, 14): setw(L, x, y, 0)
    # a patched repair square
    px, py = int(r.integers(0, S)), int(r.integers(0, S))
    for y in range(py, py+12):
        for x in range(px, px+16):
            if L[y % S, x % S] < 4: L[y % S, x % S] = max(0, L[y % S, x % S]-1)
    return paint(L, ASPH)

def sidewalk(seed):
    r = rng_(seed); n = fbm(r, octaves=(8, 16, 32))
    L = np.full((S, S), 4); L[n < 0.42] = 3; L[n > 0.62] = 5
    for x, y in jgrid(r, 18): setw(L, x, y, 2 if r.random() < 0.5 else 6)
    for k in range(0, S, 16):                   # slab joints with bevel (light top-left, shadow bottom-right)
        L[k, :] = 6; L[:, k] = 6; L[(k+15) % S, :] = 1; L[:, (k+15) % S] = 1
    for k in range(0, S, 16):
        for j in range(0, S, 16): L[(k+15) % S, (j+15) % S] = 0
    return paint(L, WALK)

def wood(seed):
    r = rng_(seed); L = np.zeros((S, S), int)
    for row in range(S//4):
        y0 = row*4; tone = int(r.integers(2, 5))
        seams = sorted(set([int(r.integers(0, S))]+[int(r.integers(0, S)) for _ in range(1)]))
        for y in range(y0, y0+4):
            for x in range(S): L[y, x] = tone
        L[y0, :] = np.minimum(L[y0, :]+1, 6)             # lit top edge
        L[y0+3, :] = 0                                    # gap
        for gx in range(0, S, 1):                         # grain streaks
            if r.random() < 0.12: L[y0+1+int(r.random() < 0.5), gx] = tone-1
        for sx in seams:
            for y in range(y0, y0+3): L[y, sx % S] = 0; L[y, (sx+1) % S] = min(6, tone+2)
            L[y0+1, (sx+3) % S] = 6; L[y0+1, (sx-3) % S] = 6       # nail heads
        if r.random() < 0.15:
            kx = int(r.integers(0, S)); L[y0+1, kx] = 1; L[y0+2, kx] = 1; L[y0+1, (kx+1) % S] = 1
    return paint(L, WOOD)

def checker(seed):
    r = rng_(seed); img = np.zeros((S, S, 4), np.uint8)
    for y in range(S):
        for x in range(S):
            dark = ((x//8)+(y//8)) % 2; pal = CHK_B if dark else CHK_A
            lx, ly = x % 8, y % 8
            lv = 3 + (1 if lx+ly < 5 else 0) - (1 if lx+ly > 10 else 0)
            if lx == 0 or ly == 0: lv = 5
            if lx == 7 or ly == 7: lv = 1
            if (lx-ly) == 2 and 1 < lx < 6: lv = 6 if not dark else 5     # glossy streak
            img[y, x] = (*pal[min(6, lv)], 255)
    for x, y in jgrid(r, 6):
        img[y, x, :3] = (np.array(img[y, x, :3])*0.8).astype(np.uint8)
    return img

def tiles8(seed, pal):
    r = rng_(seed); n = fbm(r, octaves=(4, 8, 16))
    L = np.full((S, S), 4); L[n < 0.4] = 3; L[n > 0.64] = 5
    for y in range(S):
        for x in range(S):
            lx, ly = x % 8, y % 8
            if lx+ly < 3: L[y, x] = max(L[y, x], 5)
            if lx == 0 or ly == 0: L[y, x] = 6
            if lx == 7 or ly == 7: L[y, x] = 1
    for x, y in jgrid(r, 5): setw(L, x, y, 2)
    return paint(L, pal)

def carpet(seed):
    r = rng_(seed); n = fbm(r, octaves=(16, 32, 64), w=(0.4, 0.35, 0.25))
    L = np.full((S, S), 3); L[n < 0.45] = 2; L[n > 0.6] = 4
    img = paint(L, CARPET)
    for y in range(S):
        for x in range(S):
            lx, ly = x % 16-7.5, y % 16-7.5
            d = abs(lx)+abs(ly)
            if 5.5 < d < 6.6: img[y, x, :3] = GOLD[3]
            if d < 1.6: img[y, x, :3] = GOLD[4 if lx+ly < 0 else 2]
            if 3.2 < d < 3.9: img[y, x, :3] = CARPET[5]
    return img

def concrete(seed, joints=32):
    r = rng_(seed); n = fbm(r)
    L = np.full((S, S), 3); L[n < 0.4] = 2; L[n < 0.3] = 1; L[n > 0.62] = 4
    for x, y in jgrid(r, 20): setw(L, x, y, 5 if r.random() < 0.5 else 1)
    for k in range(0, S, joints): L[k, :] = 1; L[(k+1) % S, :] = 4; L[:, k] = 1; L[:, (k+1) % S] = 4
    img = paint(L, CONC)
    for _ in range(2):                           # oil/water stains
        cx, cy, rr = r.uniform(0, S), r.uniform(0, S), r.uniform(4, 8)
        for y in range(S):
            for x in range(S):
                dx = min(abs(x-cx), S-abs(x-cx)); dy = min(abs(y-cy), S-abs(y-cy))
                if math.hypot(dx, dy*1.3) < rr: img[y, x, :3] = (np.array(img[y, x, :3])*0.86).astype(np.uint8)
    return img

def gravel(seed):
    r = rng_(seed); n = fbm(r, octaves=(4, 8, 16))
    L = np.full((S, S), 2); L[n < 0.42] = 1; L[n > 0.62] = 3
    for x, y in jgrid(r, 16):                    # pebbles: lit top-left, shadow bottom-right
        sz = 3 if r.random() < 0.4 else 2
        for dy in range(sz):
            for dx in range(sz): setw(L, x+dx, y+dy, 4 if dx+dy == 0 else 3)
        setw(L, x+sz-1, y+sz, 0); setw(L, x+sz, y+sz-1, 0)
        if r.random() < 0.4: setw(L, x, y, 5)
    return paint(L, GRAVEL)

def railtile(seed):
    img = gravel(seed)
    for x0 in range(0, S, 6):                    # sleepers
        for y in range(1, 15):
            for y_ in range(y, S, 16):
                for k in range(4):
                    c = TIE[3] if k == 0 else TIE[2] if k < 3 else TIE[1]
                    img[y_, (x0+k) % S, :3] = c
        for y_ in range(14, S, 16):
            for k in range(4): img[y_, (x0+k) % S, :3] = TIE[0]
    for y0 in range(0, S, 16):
        for ry in (4, 10):
            img[y0+ry, :, :3] = RAIL[6]; img[y0+ry+1, :, :3] = RAIL[3]; img[y0+ry+2, :, :3] = RAIL[1]; img[y0+ry+3, :, :3] = (30, 26, 24)
    return img

# ---------- overlays (transparent, drawn on top of the base) ----------
def ov_dirt(seed):
    r = rng_(seed); img = np.zeros((16, 16, 4), np.uint8); cx, cy = r.uniform(6, 10, 2)
    for y in range(16):
        for x in range(16):
            d = math.hypot(x-cx, (y-cy)*1.2)+r.random()*1.2
            if d < 6.2: img[y, x] = (*DIRT[3 if d < 4 else 2], 255)
            if 6.2 <= d < 6.9 and (x+y) % 2: img[y, x] = (*DIRT[1], 255)
    for _ in range(4):
        x, y = int(r.integers(3, 13)), int(r.integers(3, 13)); img[y, x] = (*DIRT[5], 255); img[min(15, y+1), x] = (*DIRT[1], 255)
    return img
def ov_weeds(seed):
    r = rng_(seed); img = np.zeros((16, 16, 4), np.uint8)
    for _ in range(6):
        x, y = int(r.integers(1, 15)), int(r.integers(3, 15))
        for k in range(int(r.integers(2, 5))): img[y-k, x] = (*GRASS[5 if k > 1 else 4], 255)
        img[y-3, x] = (*FLOW[int(r.integers(0, 3))], 255)
    return img
def ov_crack(seed, pal=ASPH):
    r = rng_(seed); img = np.zeros((16, 16, 4), np.uint8); x, y = 0, int(r.integers(3, 13))
    while x < 16:
        img[y, x] = (*pal[0], 255)
        if y+1 < 16 and img[y+1, x, 3] == 0: img[y+1, x] = (*pal[4], 255)
        if r.random() < 0.25 and y > 1:
            bx, by = x, y
            for _ in range(3): by -= 1; bx += 1; 0 <= bx < 16 and img.__setitem__((by, bx), (*pal[0], 255))
        x += 1; y = max(1, min(14, y+int(r.choice([-1, 0, 0, 1]))))
    return img
def ov_oil(seed):
    img = np.zeros((16, 16, 4), np.uint8)
    for y in range(16):
        for x in range(16):
            d = math.hypot((x-7.5)/1.25, y-8)
            if d < 5.2: img[y, x] = (*ASPH[0], 255)
            if 3.0 < d < 3.7 and (x+y) % 3 == 0: img[y, x] = (90, 70, 130, 255)
            if 1.2 < d < 1.8 and (x-y) % 3 == 0: img[y, x] = (60, 110, 120, 255)
    return img
def ov_manhole(seed):
    img = np.zeros((16, 16, 4), np.uint8); M = P('#5a5e68', dark=0.4, light=1.5)
    for y in range(16):
        for x in range(16):
            d = math.hypot(x-7.5, y-7.5)
            if d < 6.4: img[y, x] = (*M[0], 255)
            if d < 5.6:
                lv = 3 if (x//2+y//2) % 2 else 2
                if d > 4.8: lv = 5 if (x-7.5)+(y-7.5) < 0 else 1
                img[y, x] = (*M[lv], 255)
    return img
def ov_stain(seed):
    img = np.zeros((16, 16, 4), np.uint8)
    for y in range(16):
        for x in range(16):
            if math.hypot(x-9.5, (y-6.5)*1.3) < 4.0: img[y, x] = (40, 34, 30, 70)
    return img
def ov_lane(seed):   # faded painted road marking
    img = np.zeros((16, 16, 4), np.uint8)
    for x in range(2, 14):
        for y in (7, 8):
            if (x*3+y) % 7 != 0: img[y, x] = (*PAINT[0 if y == 7 else 1], 230)
    return img
def ov_dmg(seed):
    r = rng_(seed); img = np.zeros((16, 16, 4), np.uint8); y0 = int(r.integers(0, 3))*4; x0 = int(r.integers(2, 8))
    for y in range(y0, y0+4):
        for x in range(x0, x0+7): img[y, x] = (18, 10, 8, 255)
    for x in range(x0, x0+7): img[y0, x] = (*WOOD[0], 255)
    for x in (x0, x0+6): img[y0+2, x] = (*WOOD[5], 255)
    return img

# ---------- walls ----------
CAP = P('#6a6a7a', dark=0.4, light=1.5, hs=0.05)
BRICK = P('#a4482e', dark=0.4, light=1.35)
MORTAR = (56, 40, 40)
PLASTER = P('#c8bca4', dark=0.5, light=1.18, hs=0.03)
BASEB = P('#6a4a30')
GLASS = P('#3a6ab0', dark=0.3, light=1.8)

def wall_top(seed):
    """the wall seen from above: a stone coping with a lit top-left edge"""
    r = rng_(seed); n = fbm(r, 16, octaves=(4, 8), w=(0.6, 0.4))
    L = np.full((16, 16), 3); L[n < 0.42] = 2; L[n > 0.62] = 4
    for x, y in jgrid(r, 5, 16): setw(L, x, y, 1 if r.random() < 0.5 else 5, 16)
    for k in range(0, 16, 8): L[k, :] = np.where(L[k, :] < 6, 5, 6)       # block joints
    for k in (7, 15): L[k, :] = 1
    L[:, 7] = np.minimum(L[:, 7], 2)
    return paint(L, CAP)

def wall_face(seed, interior=False, window=False, broken=False):
    """8px tall front face. Exterior = shaded brick, interior = plaster with a baseboard."""
    r = rng_(seed); img = np.zeros((8, 16, 4), np.uint8)
    for x in range(16):                                   # the lip of the coping
        img[0, x] = (*CAP[5], 255); img[1, x] = (*CAP[2], 255)
    if interior:
        for y in range(2, 8):
            for x in range(16):
                lv = 4 if y < 4 else 3 if y < 6 else 2
                if r.random() < 0.08: lv -= 1
                img[y, x] = (*PLASTER[lv], 255)
        for x in range(16): img[6, x] = (*BASEB[4], 255); img[7, x] = (*BASEB[1], 255)
    else:
        for ci, (y0, off) in enumerate(((2, 0), (5, 4))):
            for x in range(16):
                bi = (x+off)//8; bx = (x+off) % 8
                tone = 3 + (1 if (bi*7+ci*3+seed) % 5 == 0 else 0) - (1 if (bi*3+ci+seed) % 4 == 0 else 0)
                for dy in range(3):
                    y = y0+dy
                    if y > 7: continue
                    if bx == 7 or dy == 2: c = MORTAR
                    elif dy == 0: c = BRICK[min(6, tone+2)] if bx < 6 else BRICK[tone+1]
                    else: c = BRICK[tone] if bx < 6 else BRICK[tone-1]
                    img[y, x] = (*c, 255)
        for x in range(16): img[7, x] = (*BRICK[0], 255)
    if window:
        for y in range(1, 7):
            for x in range(3, 13):
                if y in (1, 6) or x in (3, 12):
                    img[y, x] = (*CAP[5 if y == 1 else 1], 255); continue
                if x in (7, 8): img[y, x] = (*CAP[3], 255); continue
                d = (x-y) % 7
                g = 3 if d in (0, 1) else 2 if d == 2 else 1
                if d == 0 and y <= 3: g = 6
                if broken and ((x*7+y*5+seed) % 6 < 2): img[y, x] = (10, 8, 14, 255); continue
                img[y, x] = (*GLASS[g], 255)
    return img


def wall_face16(seed, interior=False, window=False, broken=False):
    """full-height 16px front face: coping lip, then brick (outside) or plaster with chair rail and baseboard (inside)."""
    r = rng_(seed); img = np.zeros((16, 16, 4), np.uint8)
    for x in range(16): img[0, x] = (*CAP[5], 255); img[1, x] = (*CAP[2], 255)
    if interior:
        for y in range(2, 16):
            for x in range(16):
                lv = 4 if y < 6 else 3 if y < 10 else 2
                if r.random() < 0.07: lv -= 1
                img[y, x] = (*PLASTER[max(0, lv)], 255)
        for x in range(16):
            img[2, x] = (*PLASTER[1], 255)                         # shadow under the coping
            img[8, x] = (*BASEB[5], 255); img[9, x] = (*BASEB[2], 255)   # chair rail
            img[13, x] = (*BASEB[5], 255); img[14, x] = (*BASEB[3], 255); img[15, x] = (*BASEB[0], 255)
        for y in range(10, 13):
            for x in range(16): img[y, x] = (*PLASTER[2 if (x+seed) % 8 else 1], 255)   # wainscot panels
    else:
        for ci, y0 in enumerate(range(2, 16, 3)):
            off = 0 if ci % 2 == 0 else 4
            for x in range(16):
                bi = (x+off)//8; bx = (x+off) % 8
                tone = 3 + (1 if (bi*7+ci*3+seed) % 5 == 0 else 0) - (1 if (bi*3+ci+seed) % 4 == 0 else 0)
                tone -= 1 if ci >= 3 else 0                             # darker toward the ground
                for dy in range(3):
                    y = y0+dy
                    if y > 15: continue
                    if bx == 7 or dy == 2: c = MORTAR
                    elif dy == 0: c = BRICK[min(6, tone+2)] if bx < 6 else BRICK[tone+1]
                    else: c = BRICK[max(0, tone)] if bx < 6 else BRICK[max(0, tone-1)]
                    img[y, x] = (*c, 255)
        for x in range(16):
            img[2, x] = tuple(int(v*0.75) for v in img[2, x, :3])+(255,)
            img[15, x] = (*BRICK[0], 255)
            if r.random() < 0.25: img[14, x] = (60, 70, 40, 255)          # grime and moss at the base
    if window:
        for y in range(3, 12):
            for x in range(3, 13):
                if y in (3, 11) or x in (3, 12):
                    img[y, x] = (*CAP[5 if y == 3 else 1], 255); continue
                if x in (7, 8) or y == 7: img[y, x] = (*CAP[3], 255); continue
                d = (x-y) % 7
                g = 3 if d in (0, 1) else 2 if d == 2 else 1
                if d == 0 and y <= 6: g = 6
                if broken and ((x*7+y*5+seed) % 6 < 2): img[y, x] = (10, 8, 14, 255); continue
                img[y, x] = (*GLASS[g], 255)
        for x in range(2, 14): img[12, x] = (*CAP[4], 255)                 # sill
    return img

def slice64(img, prefix):
    out = {}
    for ty in range(4):
        for tx in range(4): out[f'{prefix}_{tx+ty*4}'] = img[ty*16:ty*16+16, tx*16:tx*16+16].copy()
    return out

def all_tiles():
    T = {}
    T.update(slice64(grass(11), 'G_grass')); T.update(slice64(asphalt(12), 'G_asph')); T.update(slice64(sidewalk(13), 'G_walk'))
    T.update(slice64(wood(14), 'G_wood')); T.update(slice64(checker(15), 'G_check')); T.update(slice64(tiles8(16, TILEF), 'G_tilef'))
    T.update(slice64(tiles8(17, HOSP), 'G_hosp')); T.update(slice64(carpet(18), 'G_carpet')); T.update(slice64(concrete(19), 'G_conc'))
    T.update(slice64(concrete(20, 64), 'G_cfloor')); T.update(slice64(gravel(21), 'G_gravel')); T.update(slice64(railtile(22), 'G_rail'))
    for i in range(2): T[f'O_dirt{i}'] = ov_dirt(30+i); T[f'O_crack{i}'] = ov_crack(32+i); T[f'O_wcrack{i}'] = ov_crack(34+i, WALK)
    T['O_weeds'] = ov_weeds(36); T['O_oil'] = ov_oil(37); T['O_manhole'] = ov_manhole(38); T['O_stain'] = ov_stain(39); T['O_lane'] = ov_lane(40); T['O_dmg'] = ov_dmg(41)
    for i in range(3):
        T[f'W_top{i}'] = wall_top(50+i); T[f'W_face{i}'] = wall_face(53+i); T[f'W_facein{i}'] = wall_face(56+i, interior=True)
    T['W_win0'] = wall_face(60, window=True); T['W_win1'] = wall_face(61, window=True, broken=True)
    T['W_winin0'] = wall_face(62, interior=True, window=True); T['W_winin1'] = wall_face(63, interior=True, window=True, broken=True)
    for i in range(3): T[f'W_F{i}'] = wall_face16(70+i); T[f'W_FI{i}'] = wall_face16(73+i, interior=True)
    T['W_FW0'] = wall_face16(76, window=True); T['W_FW1'] = wall_face16(77, window=True, broken=True)
    T['W_FWI0'] = wall_face16(78, interior=True, window=True); T['W_FWI1'] = wall_face16(79, interior=True, window=True, broken=True)
    return T

if __name__ == '__main__':
    from PIL import Image
    tex = [grass(11), asphalt(12), sidewalk(13), wood(14), checker(15), tiles8(16, TILEF), tiles8(17, HOSP), carpet(18), concrete(19), gravel(21), railtile(22)]
    sheet = np.concatenate([np.pad(t, ((2, 2), (2, 2), (0, 0))) for t in tex], 1)
    walls = np.zeros((20, 16*8+16, 4), np.uint8)
    T = all_tiles(); x = 0
    for k in ('W_top0', 'W_face0', 'W_facein0', 'W_win0', 'W_win1', 'W_winin0'):
        im = T[k]; walls[:im.shape[0], x:x+16] = im; x += 18
    big = Image.fromarray(sheet[..., :3]).resize((sheet.shape[1]*3, sheet.shape[0]*3), Image.NEAREST)
    big.save('work/tiles3_sheet.png')
    Image.fromarray(walls[..., :3]).resize((walls.shape[1]*6, walls.shape[0]*6), Image.NEAREST).save('work/tiles3_walls.png')
    print(len(T))
