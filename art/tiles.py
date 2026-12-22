"""Ground tiles, wall textures, decals, effects and icons, authored pixel-by-pixel with rules."""
import numpy as np, math, random
from render import ramp, hex2rgb

def periodic_noise(rng, n=16, cells=4):
    g = rng.random((cells, cells))
    out = np.zeros((n, n))
    for y in range(n):
        for x in range(n):
            fx, fy = x/n*cells, y/n*cells
            x0, y0 = int(fx), int(fy); tx, ty = fx-x0, fy-y0
            tx = tx*tx*(3-2*tx); ty = ty*ty*(3-2*ty)
            a = g[y0 % cells, x0 % cells]; b = g[y0 % cells, (x0+1) % cells]
            c = g[(y0+1) % cells, x0 % cells]; d = g[(y0+1) % cells, (x0+1) % cells]
            out[y, x] = (a*(1-tx)+b*tx)*(1-ty)+(c*(1-tx)+d*tx)*ty
    return out

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])/16.0

def paint(levels, rp):
    h, w = levels.shape; img = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        for x in range(w):
            L = levels[y, x]
            if L < 0: continue
            img[y, x] = (*rp[int(L)], 255)
    return img

ASPH = ramp('#3a3b40', dark=0.6, light=1.25, hshift=0.02)
CONC = ramp('#6c6963', dark=0.62, light=1.28, hshift=0.02)
GRASS = ramp('#3e4d2b', dark=0.5, light=1.45)
DIRT = ramp('#5a4532', dark=0.55, light=1.35)
WOOD = ramp('#68462c', dark=0.5, light=1.35)
CREAM = ramp('#948c73', dark=0.6, light=1.25)
TEAL = ramp('#37494a', dark=0.6, light=1.35)
GREYT = ramp('#5a5e62', dark=0.62, light=1.3)
ROOF = ramp('#5d524b', dark=0.6, light=1.3)
BRICK = ramp('#6e4034', dark=0.5, light=1.32)
BLOOD = ramp('#7a1814', dark=0.4, light=1.35)
YEL = ramp('#a8902e', dark=0.6, light=1.2)

def asphalt(seed, kind='plain'):
    rng = np.random.default_rng(seed)
    nz = periodic_noise(rng, 16, 4)*0.6+periodic_noise(rng, 16, 8)*0.4
    L = np.full((16, 16), 2)
    L[nz < 0.36] = 1; L[nz > 0.66] = 3
    for _ in range(14):           # grain
        x, y = rng.integers(0, 16, 2); L[y, x] = max(1, min(3, L[y, x]+rng.choice([-1, 1])))
    for _ in range(3):            # pebbles: highlight with shadow below-right
        x, y = rng.integers(0, 15, 2); L[y, x] = 4; L[y+1, x+1] = 0 if L[y+1, x+1] < 3 else 1
    if kind == 'crack':
        x, y = rng.integers(2, 6), rng.integers(1, 4)
        for _ in range(16):
            if 0 <= x < 16 and 0 <= y < 16:
                L[y, x] = 0
                if y > 0 and L[y-1, x] > 0: L[y-1, x] = 3
            x += rng.choice([0, 1, 1]); y += rng.choice([0, 1])
            if rng.random() < 0.25 and 0 <= x < 15 and 0 <= y < 16: L[y, x+1] = 0
    img = paint(L, ASPH)
    if kind == 'oil':
        cx, cy = rng.uniform(5, 11, 2)
        for y in range(16):
            for x in range(16):
                d = math.hypot((x-cx)/1.2, y-cy)
                if d < 4.3 - (BAYER[y % 4, x % 4] > 0.6)*0.8:
                    img[y, x, :3] = (img[y, x, :3]*0.62).astype(np.uint8)
                    if abs(d-2.4) < 0.5 and (x+y) % 3 == 0: img[y, x, :3] = (52, 50, 66)
    if kind == 'paint':
        for x in range(2, 14):
            for y in (7, 8):
                if rng.random() < 0.72: img[y, x, :3] = YEL[2 if y == 7 else 1]
        for _ in range(6):
            x, y = rng.integers(2, 14), rng.integers(7, 9); img[y, x, :3] = ASPH[1]
    if kind == 'manhole':
        for y in range(16):
            for x in range(16):
                d = math.hypot(x-7.5, y-7.5)
                if d < 5.6:
                    lv = 1 if d > 4.8 else (2 if (x+y) % 3 else 1)
                    if d < 4.8 and (x-7.5)*-0.7+(y-7.5)*-0.7 > 2.5: lv = 3
                    img[y, x, :3] = GREYT[lv] if d < 4.8 else ASPH[0]
                    if d < 4.8 and abs(y-7.5) < 0.6: img[y, x, :3] = GREYT[0]
    return img

def sidewalk(seed, kind='plain'):
    rng = np.random.default_rng(seed)
    nz = periodic_noise(rng, 16, 4)
    L = np.full((16, 16), 2); L[nz < 0.33] = 1; L[nz > 0.7] = 3
    for _ in range(18):
        x, y = rng.integers(1, 15, 2); L[y, x] = rng.choice([1, 3])
    L[0, :] = 3; L[:, 0] = 3; L[15, :] = 0; L[:, 15] = 0
    L[0, 15] = 1; L[15, 0] = 1
    if kind == 'crack':
        x, y = 1, rng.integers(4, 12)
        while x < 15:
            L[y, x] = 0
            if L[y-1, x] != 0: L[y-1, x] = 1
            x += 1; y = int(np.clip(y+rng.choice([-1, 0, 0, 1]), 1, 14))
    img = paint(L, CONC)
    if kind == 'stain':
        for _ in range(4):
            x, y = rng.integers(2, 14, 2)
            img[y, x, :3] = CONC[0]; img[y, x+1, :3] = CONC[1]
    return img

def grass(seed, kind='plain'):
    rng = np.random.default_rng(seed)
    nz = periodic_noise(rng, 16, 4)
    L = np.full((16, 16), 1); L[nz > 0.45] = 2; L[nz < 0.25] = 0
    img = paint(L, GRASS)
    # dirt patch
    if kind == 'dirt':
        cx, cy = rng.uniform(4, 12, 2)
        for y in range(16):
            for x in range(16):
                d = math.hypot(x-cx, (y-cy)*1.3)
                if d < 5+BAYER[y % 4, x % 4]*1.3:
                    img[y, x, :3] = DIRT[2 if (x*3+y*5) % 7 else 1] if d < 4.2 else DIRT[1]
    # blades: short tufts with a bright tip
    for _ in range(9 if kind != 'dirt' else 4):
        x, y = rng.integers(0, 16), rng.integers(2, 16)
        img[y, x, :3] = GRASS[3]; img[(y-1) % 16, x, :3] = GRASS[4]
        img[y, (x+1) % 16, :3] = GRASS[2]
        if rng.random() < 0.5: img[(y-1) % 16, (x-1) % 16, :3] = GRASS[3]
    for _ in range(5):
        x, y = rng.integers(0, 16, 2); img[y, x, :3] = GRASS[0]
    if kind == 'weeds':
        for _ in range(3):
            x, y = rng.integers(1, 15, 2); img[y, x, :3] = (176, 160, 92); img[y+1, x, :3] = GRASS[2]
    return img

def woodfloor(seed, dmg=False):
    rng = np.random.default_rng(seed)
    L = np.full((16, 16), 2)
    for row in range(4):
        y0 = row*4
        off = (row*7+seed) % 16
        L[y0, :] = 3; L[y0+3, :] = 0
        for x in range(16):
            if rng.random() < 0.22: L[y0+1+rng.integers(0, 2), x] = 1
        L[y0:y0+3, off] = 0; L[y0, (off+1) % 16] = 3
        nx = (off+3) % 16; L[y0+1, nx] = 4
        tone = rng.integers(-1, 2)
        if tone:
            for x in range(16):
                for y in range(y0, y0+3):
                    if L[y, x] in (1, 2, 3): L[y, x] = int(np.clip(L[y, x]+tone*(1 if rng.random() < 0.5 else 0), 1, 3))
    img = paint(L, WOOD)
    if dmg:
        y0 = rng.integers(0, 3)*4; x0 = rng.integers(2, 9)
        img[y0+1:y0+3, x0:x0+6, :3] = (24, 16, 12)
        img[y0+1, x0:x0+6, :3] = (16, 10, 8)
    return img

def checker(seed):
    rng = np.random.default_rng(seed)
    img = np.zeros((16, 16, 4), np.uint8)
    nz = periodic_noise(rng, 16, 4)
    for y in range(16):
        for x in range(16):
            dark = ((x//8)+(y//8)) % 2
            rp = TEAL if dark else CREAM
            lv = 2
            if nz[y, x] < 0.3: lv = 1
            if x % 8 == 0 or y % 8 == 0: lv = min(lv+1, 3) if not dark else lv
            if x % 8 == 7 or y % 8 == 7: lv = max(lv-1, 0)
            img[y, x] = (*rp[lv], 255)
    for _ in range(4):
        x, y = rng.integers(0, 15, 2); img[y, x, :3] = (img[y, x, :3]*0.7).astype(np.uint8); img[y, x+1, :3] = (img[y, x+1, :3]*0.8).astype(np.uint8)
    return img

def tilefloor(seed):
    rng = np.random.default_rng(seed)
    L = np.full((16, 16), 2)
    nz = periodic_noise(rng, 16, 4)
    L[nz < 0.32] = 1; L[nz > 0.72] = 3
    for k in (0, 8):
        L[k, :] = 0; L[:, k] = 0
        L[(k+1) % 16, :] = np.maximum(L[(k+1) % 16, :], 3)
    for _ in range(6):
        x, y = rng.integers(1, 16, 2); L[y, x] = rng.choice([1, 3])
    return paint(L, GREYT)

def wall_top(seed):
    rng = np.random.default_rng(seed)
    nz = periodic_noise(rng, 16, 4)
    L = np.full((16, 16), 2); L[nz < 0.35] = 1; L[nz > 0.68] = 3
    for _ in range(26):
        x, y = rng.integers(0, 16, 2); L[y, x] = rng.choice([0, 1, 3, 4], p=[0.25, 0.3, 0.3, 0.15])
    return paint(L, ROOF)

def wall_face(seed, window=False, broken=False):
    rng = np.random.default_rng(seed)
    img = np.zeros((8, 16, 4), np.uint8)
    mortar = (46, 36, 33)
    for x in range(16):
        img[0, x] = (*ROOF[4], 255); img[1, x] = (*ROOF[1], 255)
    for course, (y0, off) in enumerate(((2, 0), (5, 3))):
        for x in range(16):
            bx = (x+off) % 6
            bi = (x+off)//6
            tone = int(np.clip(2+((bi*7+course*3+seed) % 3)-1, 1, 3))
            for dy in range(2):
                y = y0+dy
                if bx == 5: c = mortar
                else:
                    lv = tone+1 if dy == 0 else tone
                    if bx == 4 and dy == 1: lv = max(0, lv-1)
                    c = BRICK[min(lv, 4)]
                img[y, x] = (*c, 255)
        if y0+2 < 8:
            for x in range(16): img[y0+2, x] = (*mortar, 255)
    for x in range(16): img[7, x] = (*BRICK[0], 255)
    # grime and chips
    for _ in range(4):
        x, y = rng.integers(0, 16), rng.integers(2, 7)
        img[y, x, :3] = (img[y, x, :3]*0.75).astype(np.uint8)
    if window:
        for y in range(1, 7):
            for x in range(3, 13):
                frame = y in (1, 6) or x in (3, 12) or x == 7
                if frame: img[y, x] = (*ROOF[3 if y == 1 else 1], 255)
                else:
                    glass = [(28, 36, 52), (40, 54, 74), (62, 84, 110), (120, 150, 170)]
                    g = 1
                    if (x-y) % 7 == 0 or (x-y) % 7 == 1: g = 2
                    if (x-y) % 7 == 0 and y == 2: g = 3
                    if broken and ((x*5+y*3+seed) % 5 < 2): img[y, x] = (14, 12, 16, 255); continue
                    img[y, x] = (*glass[g], 255)
    return img

def blood(seed):
    rng = np.random.default_rng(seed)
    img = np.zeros((16, 16, 4), np.uint8)
    blobs = [(rng.uniform(5, 11), rng.uniform(5, 11), rng.uniform(2.6, 4.2))]
    for _ in range(rng.integers(3, 6)):
        a = rng.uniform(0, 6.28); d = rng.uniform(2.5, 5.5)
        blobs.append((8+math.cos(a)*d, 8+math.sin(a)*d, rng.uniform(0.6, 1.6)))
    for y in range(16):
        for x in range(16):
            v = max(b[2]-math.hypot(x+0.5-b[0], y+0.5-b[1]) for b in blobs)
            if v > 0:
                lv = 1 if v < 0.8 else 2
                if v > 2.2: lv = 1
                img[y, x] = (*BLOOD[lv], 235)
    # wet highlight on the main pool
    cx, cy = int(blobs[0][0]-1), int(blobs[0][1]-1)
    for dx, dy, lv in ((0, 0, 4), (1, 0, 3), (0, 1, 3)):
        if img[cy+dy, cx+dx, 3]: img[cy+dy, cx+dx, :3] = BLOOD[lv]
    return img

def scorch(seed):
    rng = np.random.default_rng(seed)
    img = np.zeros((16, 16, 4), np.uint8)
    for y in range(16):
        for x in range(16):
            d = math.hypot(x-7.5, y-7.5)/7.5+rng.uniform(-0.12, 0.12)
            if d < 1 and BAYER[y % 4, x % 4] < (1-d)*1.4:
                img[y, x] = (14, 11, 10, 190 if d < 0.6 else 140)
    return img

def rubble(seed):
    rng = np.random.default_rng(seed)
    img = np.zeros((16, 16, 4), np.uint8)
    for _ in range(9):
        x, y = rng.integers(1, 14, 2); w = rng.integers(1, 4); h = rng.integers(1, 3)
        rp = BRICK if rng.random() < 0.5 else CONC
        for yy in range(y, min(16, y+h)):
            for xx in range(x, min(16, x+w)):
                lv = 3 if yy == y else 2
                img[yy, xx] = (*rp[lv], 255)
        if y+h < 16:
            for xx in range(x, min(16, x+w)): img[y+h, xx] = (20, 16, 14, 150)
    return img

def trash(seed):
    rng = np.random.default_rng(seed)
    img = np.zeros((16, 16, 4), np.uint8)
    for _ in range(2):
        x, y = rng.integers(2, 11, 2)
        for yy in range(y, y+3):
            for xx in range(x, x+4):
                img[yy, xx] = (196, 188, 160, 255) if (xx+yy) % 5 else (150, 142, 120, 255)
        img[y+3, x:x+4] = (24, 20, 18, 110)
    x, y = rng.integers(2, 13, 2)
    img[y, x:x+3] = [(160, 40, 34, 255), (200, 70, 50, 255), (120, 28, 26, 255)]
    img[y+1, x:x+3] = (20, 16, 14, 110)
    return img

FIRE = [(60, 12, 8), (130, 28, 10), (200, 70, 14), (240, 140, 30), (252, 210, 90), (255, 248, 210)]
def fire_frame(f):
    rng = np.random.default_rng(100+f)
    W, H = 16, 22
    img = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        for x in range(W):
            ny = y/H
            cx = 8+math.sin(ny*7+f*1.6)*1.6*(1-ny)
            width = (2+6.2*ny**0.8)*(0.85+0.15*math.sin(f*2.1+x))
            d = abs(x+0.5-cx)/max(width, 0.1)
            heat = (1-d)*(0.35+ny*0.9)+rng.uniform(-0.12, 0.12)
            tongue = math.sin(x*1.3+f*2.4)*0.18
            heat += tongue*(1-ny)
            if heat > 0.15 and y > 1:
                lv = min(5, int(heat*5.2))
                if BAYER[y % 4, x % 4] > 0.85 and lv > 0: lv -= 1
                img[y, x] = (*FIRE[lv], 255)
    return img

def explosion_frame(f, n=7):
    S = 48
    img = np.zeros((S, S, 4), np.uint8)
    t = (f+0.6)/n
    rng = np.random.default_rng(300+f)
    smoke = ramp('#4a4644', dark=0.5, light=1.4)
    for y in range(S):
        for x in range(S):
            d = math.hypot(x+0.5-24, (y+0.5-24))/24
            ang = math.atan2(y-24, x-24)
            wob = 0.08*math.sin(ang*5+f)+0.05*math.sin(ang*11-f*2)
            R = min(1.0, 0.25+t*0.95)+wob
            if d > R: continue
            inner = d/R
            if t < 0.55:
                heat = (1-inner)*1.25-t*0.6+rng.uniform(-0.08, 0.08)
                lv = int(np.clip(heat*5.5, 0, 5))
                if BAYER[y % 4, x % 4] > 0.8 and lv > 0: lv -= 1
                img[y, x] = (*FIRE[lv], 255)
            else:
                k = (t-0.55)/0.45
                if BAYER[y % 4, x % 4] < k*1.05-0.1-(1-inner)*0.25: continue
                lv = 1 if inner > 0.8 else 2
                if (x-24)+(y-24) < -14*inner: lv = 3
                if inner < 0.32*(1-k): img[y, x] = (*FIRE[2 if inner < 0.15 else 1], 255); continue
                img[y, x] = (*smoke[lv], 230)
    return img

def muzzle():
    img = np.zeros((9, 9, 4), np.uint8)
    for y in range(9):
        for x in range(9):
            dx, dy = abs(x-4), abs(y-4)
            if dx+dy <= 2: img[y, x] = (*FIRE[5 if dx+dy == 0 else 4], 255)
            elif (dx == 0 or dy == 0) and dx+dy <= 4: img[y, x] = (*FIRE[3], 255)
            elif dx == dy and dx <= 2: img[y, x] = (*FIRE[2], 255)
    return img

def icon(rows, pal):
    h = len(rows); w = len(rows[0])
    img = np.zeros((h, w, 4), np.uint8)
    for y, r in enumerate(rows):
        assert len(r) == w, (r, w)
        for x, ch in enumerate(r):
            if ch != '.': img[y, x] = (*pal[ch], 255)
    return img

IP = {'o': (18, 14, 20), 'b': (86, 170, 230), 'B': (40, 92, 150), 'w': (236, 232, 214), 'r': (214, 58, 40), 'R': (130, 26, 20),
      'g': (134, 190, 100), 'G': (62, 110, 50), 'y': (240, 200, 70), 'Y': (170, 120, 30), 'k': (60, 58, 70)}
ICONS = {
    'shield_full': ["..oooooo..", ".obbbbbbo.", ".obwbbbbo.", ".obwbbbbo.", ".obbbbbbo.", ".obbbbbbo.", "..obbbbo..", "...obbo...", "....oo...."],
    'shield_half': ["..oooooo..", ".obbbkkko.", ".obwbkkko.", ".obwbkkko.", ".obbbkkko.", ".obbbkkko.", "..obbkko..", "...obko...", "....oo...."],
    'eye': ["..oooooo..", ".obbwwwbo.", "obwwoowwbo", "obwwoowwbo", ".obbwwwbo.", "..oooooo.."],
    'alert': ["..oooo..", ".orrrro.", ".orwwro.", ".orwwro.", ".orwwro.", ".orrwro.", ".orrrro.", ".orwwro.", ".orrrro.", "..oooo..", "...oo...", "....o..."],
    'question': [".oooooo.", "owwwwwwo", "owwoowwo", "oooowwwo", "..owwwo.", "..owwo..", "..oooo..", "..owwo..", "..oooo.."],
    'cross': ["..oooo..", "..orro..", "ooorrooo", "orrrrrro", "orrrrrro", "ooorrooo", "..orro..", "..oooo.."],
    'crossg': ["..oooo..", "..oggo..", "ooogggoo", "oggggggo", "oggggggo", "ooogggoo", "..oggo..", "..oooo.."],
}
