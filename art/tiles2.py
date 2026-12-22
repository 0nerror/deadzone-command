"""16-bit style tiles: designed patterns, strong bevels, saturated hue-shifted palettes."""
import numpy as np, math
from tiles import *          # effects, icons, scorch, rubble, trash, BAYER, periodic_noise, paint
import tiles as _t

H = lambda *c: [tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) for h in c]
ASPH = H('#1c1e27', '#262934', '#30343f', '#3f4452', '#596073')
SWALK = H('#4c4846', '#69645e', '#878076', '#a69e92', '#c6beb0')
GRASS = H('#14300f', '#1f4a18', '#2c6322', '#3d7e2c', '#5d9e38')
DIRT = H('#3a2616', '#563a22', '#74522e', '#93703e', '#b08c52')
WOOD = H('#36200f', '#5a3416', '#7c4a22', '#9e642c', '#c0823c')
CREAM = H('#857c66', '#aca288', '#d2c8aa')
TEAL = H('#12383a', '#1a504e', '#266a66')
TILEF = H('#2a303e', '#3a4354', '#4e586e', '#68758e', '#8a97b0')
WTOP = H('#1c1a24', '#2a2834', '#3a3848', '#4e4c60', '#6a687e')
BRICK = H('#3a1214', '#62201c', '#8a3224', '#ae4a30', '#d06a44')
MORTAR = (40, 26, 30)
GLASS = H('#121c46', '#1e3678', '#3862b0', '#90c4f2')
BLOOD = H('#3a0610', '#6c0e16', '#9c161c', '#c62a24', '#ee5236')
_t.BRICK = BRICK; _t.CONC = SWALK

def grid_jitter(rng, cells=4, size=16):
    pts = []
    c = size//cells
    for gy in range(cells):
        for gx in range(cells):
            pts.append((gx*c+int(rng.integers(0, c)), gy*c+int(rng.integers(0, c))))
    return pts

def asphalt(seed, kind='plain'):
    rng = np.random.default_rng(seed)
    L = np.full((16, 16), 2)
    nz = periodic_noise(rng, 16, 2)
    L[nz < 0.3] = 1
    for x, y in grid_jitter(rng, 4):            # aggregate: light specks with dark under-shadow
        L[y, x] = 3; L[y, (x+1) % 16] = 3 if rng.random() < 0.5 else L[y, (x+1) % 16]; L[(y+1) % 16, x] = 1
    for x, y in grid_jitter(rng, 3):
        L[y, x] = 1
    if kind == 'crack':
        x, y = int(rng.integers(1, 5)), int(rng.integers(2, 6))
        for _ in range(14):
            if 0 <= x < 16 and 0 <= y < 16:
                L[y, x] = 0
                if y+1 < 16: L[y+1, x] = 3
            x += 1; y += int(rng.choice([0, 0, 1, -1]))
            y = max(0, min(15, y))
    img = paint(L, ASPH)
    if kind == 'oil':
        for y in range(16):
            for x in range(16):
                d = math.hypot((x-7.5)/1.3, y-8)
                if d < 4.5: img[y, x, :3] = ASPH[0] if d < 3.4 else ASPH[1]
                if 2.3 < d < 2.9 and (x+y) % 2 == 0: img[y, x, :3] = (70, 52, 96)
    if kind == 'manhole':
        for y in range(16):
            for x in range(16):
                d = math.hypot(x-7.5, y-7.5)
                if d < 6.2: img[y, x, :3] = ASPH[0]
                if d < 5.4:
                    lv = 2 if (x+y) % 4 else 1
                    if d < 5.4 and d > 4.6: lv = 3 if (x-7.5)+(y-7.5) < 0 else 1
                    img[y, x, :3] = H('#2e323c', '#454b58', '#5e6676', '#7c8596')[lv]
    return img

def sidewalk(seed, kind='plain'):
    rng = np.random.default_rng(seed)
    L = np.full((16, 16), 2)
    for sy in (0, 8):
        for sx in (0, 8):
            L[sy, sx:sx+8] = 3; L[sy:sy+8, sx] = 3
            L[sy+7, sx:sx+8] = 1; L[sy:sy+8, sx+7] = 1
            L[sy+7, sx+7] = 0
            for _ in range(2):
                x, y = sx+int(rng.integers(2, 6)), sy+int(rng.integers(2, 6)); L[y, x] = int(rng.choice([1, 3]))
    if kind == 'crack':
        x, y = 1, int(rng.integers(3, 12))
        while x < 15:
            L[y, x] = 0; x += 1; y = max(1, min(14, y+int(rng.choice([-1, 0, 0, 1]))))
    img = paint(L, SWALK)
    if kind == 'stain':
        for y in range(16):
            for x in range(16):
                if math.hypot(x-9.5, (y-5.5)*1.3) < 3.2: img[y, x, :3] = (np.array(img[y, x, :3])*0.72).astype(np.uint8)
    return img

def grass(seed, kind='plain'):
    rng = np.random.default_rng(seed)
    nz = periodic_noise(rng, 16, 2)
    L = np.full((16, 16), 2); L[nz < 0.38] = 1; L[nz > 0.78] = 3
    img = paint(L, GRASS)
    if kind == 'dirt':
        cx, cy = rng.uniform(5, 11, 2)
        for y in range(16):
            for x in range(16):
                d = math.hypot(x-cx, (y-cy)*1.25)
                if d < 4.8:
                    lv = 2 if d < 3.6 else 1
                    img[y, x, :3] = DIRT[lv]
        for _ in range(3):
            x, y = int(cx+rng.integers(-2, 3)), int(cy+rng.integers(-2, 2))
            img[y, x, :3] = DIRT[4]; img[min(15, y+1), x, :3] = DIRT[0]
    for x, y in grid_jitter(rng, 3):               # grass tufts
        y = max(1, min(14, y)); x = max(1, min(14, x))
        if kind == 'dirt' and tuple(img[y, x, :3]) in [tuple(c) for c in DIRT]: continue
        img[y, x-1, :3] = GRASS[3]; img[y, x+1, :3] = GRASS[3]; img[y-1, x, :3] = GRASS[4]; img[y+1, x, :3] = GRASS[0]
        img[y, x, :3] = GRASS[2]
    if kind == 'weeds':
        for x, y in grid_jitter(rng, 2):
            x = max(1, min(14, x)); y = max(1, min(14, y))
            img[y, x, :3] = (240, 210, 70); img[y-1, x, :3] = (255, 250, 210); img[y+1, x, :3] = GRASS[0]
    return img

def woodfloor(seed, dmg=False):
    rng = np.random.default_rng(seed)
    L = np.full((16, 16), 2)
    for row in range(4):
        y0 = row*4; off = (row*5+seed*3) % 16
        L[y0, :] = 3; L[y0+3, :] = 0
        gx = int(rng.integers(0, 12)); L[y0+1+int(rng.integers(0, 2)), gx:gx+3] = 1
        gx = (gx+7) % 13; L[y0+2, gx:gx+2] = 1
        L[y0:y0+3, off] = 0; L[y0:y0+3, (off+1) % 16] = 3
        L[y0+1, (off+2) % 16] = 4
    img = paint(L, WOOD)
    if dmg:
        y0 = int(rng.integers(0, 3))*4; x0 = int(rng.integers(2, 9))
        img[y0:y0+3, x0:x0+6, :3] = (20, 12, 10); img[y0, x0:x0+6, :3] = WOOD[0]
    return img

def checker(seed):
    rng = np.random.default_rng(seed)
    img = np.zeros((16, 16, 4), np.uint8)
    for y in range(16):
        for x in range(16):
            dark = ((x//8)+(y//8)) % 2
            rp = TEAL if dark else CREAM
            lv = 1
            if x % 8 == 0 or y % 8 == 0: lv = 2
            if x % 8 == 7 or y % 8 == 7: lv = 0
            img[y, x] = (*rp[lv], 255)
    for _ in range(3):
        x, y = int(rng.integers(1, 14)), int(rng.integers(1, 14)); img[y, x, :3] = (np.array(img[y, x, :3])*0.7).astype(np.uint8)
    return img

def tilefloor(seed):
    rng = np.random.default_rng(seed)
    L = np.full((16, 16), 2)
    for k in (0, 8):
        L[k, :] = 3; L[:, k] = 3
        L[(k+7), :] = 1; L[:, (k+7)] = 1
    L[7, 7] = L[15, 15] = L[7, 15] = L[15, 7] = 0
    for _ in range(3):
        x, y = int(rng.integers(1, 15)), int(rng.integers(1, 15)); L[y, x] = int(rng.choice([1, 4]))
    return paint(L, TILEF)

def wall_top(seed):
    rng = np.random.default_rng(seed)
    L = np.full((16, 16), 2)
    for r in range(4):
        y0 = r*4; off = 0 if r % 2 == 0 else 4
        L[y0, :] = 3; L[y0+3, :] = 1
        for x in range(16):
            if (x+off) % 8 == 7: L[y0:y0+4, x] = 0
            if (x+off) % 8 == 0: L[y0+1:y0+3, x] = 3
    for _ in range(4):
        x, y = int(rng.integers(0, 16)), int(rng.integers(0, 16))
        if L[y, x] == 2: L[y, x] = int(rng.choice([1, 4]))
    return paint(L, WTOP)

def wall_face(seed, window=False, broken=False):
    rng = np.random.default_rng(seed)
    img = np.zeros((8, 16, 4), np.uint8)
    for x in range(16):
        img[0, x] = (*WTOP[4], 255); img[1, x] = (*WTOP[1], 255)
    for ci, (y0, off) in enumerate(((2, 0), (5, 3))):
        for x in range(16):
            bi = (x+off)//6; bx = (x+off) % 6
            tone = 2 if (bi*5+ci*3+seed) % 4 else 1
            for dy in range(3):
                y = y0+dy
                if y > 7: continue
                if bx == 5 or dy == 2: c = MORTAR
                else: c = BRICK[min(4, tone+1)] if dy == 0 else BRICK[tone]
                if bx == 4 and dy == 1: c = BRICK[max(0, tone-1)]
                img[y, x] = (*c, 255)
    for x in range(16): img[7, x] = (*BRICK[0], 255)
    if window:
        for y in range(1, 7):
            for x in range(3, 13):
                if y in (1, 6) or x in (3, 12) or x == 7:
                    img[y, x] = (*WTOP[3 if y == 1 else 1], 255); continue
                g = 1
                d = (x-y) % 6
                if d in (0, 1): g = 2
                if d == 0 and y <= 3: g = 3
                if broken and ((x*7+y*5+seed) % 6 < 2):
                    img[y, x] = (10, 8, 14, 255); continue
                img[y, x] = (*GLASS[g], 255)
    return img

def blood(seed):
    rng = np.random.default_rng(seed)
    img = np.zeros((16, 16, 4), np.uint8)
    blobs = [(rng.uniform(6, 10), rng.uniform(6, 10), rng.uniform(2.8, 4.2))]
    for _ in range(int(rng.integers(3, 6))):
        a = rng.uniform(0, 6.28); d = rng.uniform(2.8, 5.8)
        blobs.append((8+math.cos(a)*d, 8+math.sin(a)*d, rng.uniform(0.7, 1.6)))
    for y in range(16):
        for x in range(16):
            v = max(b[2]-math.hypot(x+0.5-b[0], y+0.5-b[1]) for b in blobs)
            if v > 0:
                lv = 1 if v < 0.9 else 2
                img[y, x] = (*BLOOD[lv], 255)
    cx, cy = int(blobs[0][0]-1), int(blobs[0][1]-1)
    img[cy, cx, :3] = BLOOD[4]; img[cy, cx+1, :3] = BLOOD[3]; img[cy+1, cx, :3] = BLOOD[3]
    return img

HOSP = H('#5a6670', '#7a8894', '#9eacb6', '#c4d0d8', '#e8f0f4')
GRAVEL = H('#2e2a26', '#46403a', '#5e5850', '#7a7268', '#9a9286')
CONC = H('#3e4044', '#55585c', '#6c7074', '#868a8e', '#a4a8ac')
CARPET = H('#3a1420', '#561c2c', '#72283a', '#8e3a4c', '#b05062')
TIE = H('#2a1a10', '#46301e', '#5e422a')
RAIL = H('#3a3c44', '#7a7e88', '#b8bcc6')

def hosp(seed):
    rng = np.random.default_rng(seed)
    L = np.full((16, 16), 3)
    for k in (0, 8):
        L[k, :] = 4; L[:, k] = 4; L[k+7, :] = 1; L[:, k+7] = 1
    L[7, 7] = L[15, 15] = L[7, 15] = L[15, 7] = 0
    for _ in range(3):
        x, y = int(rng.integers(1, 15)), int(rng.integers(1, 15)); L[y, x] = 2
    return paint(L, HOSP)

def gravel(seed):
    rng = np.random.default_rng(seed)
    L = np.full((16, 16), 2); nz = periodic_noise(rng, 16, 4); L[nz < 0.35] = 1
    for x, y in grid_jitter(rng, 5, 15):
        L[y, x] = 3; L[min(15, y+1), x] = 0
        if rng.random() < 0.4: L[y, min(15, x+1)] = 4
    return paint(L, GRAVEL)

def rail(seed):
    img = gravel(seed)
    for x in range(1, 16, 5):
        for y in range(2, 14):
            img[y, x:x+3, :3] = TIE[1]; img[y, x, :3] = TIE[2]
        img[13, x:x+3, :3] = TIE[0]
    for y0 in (4, 10):
        img[y0, :, :3] = RAIL[2]; img[y0+1, :, :3] = RAIL[1]; img[y0+2, :, :3] = RAIL[0]
    return img

def concrete(seed):
    rng = np.random.default_rng(seed)
    L = np.full((16, 16), 2); nz = periodic_noise(rng, 16, 2); L[nz < 0.3] = 1; L[nz > 0.8] = 3
    L[15, :] = 0; L[:, 15] = 0; L[0, :] = 3; L[:, 0] = 3
    for x, y in grid_jitter(rng, 3):
        L[y, x] = 1
    img = paint(L, CONC)
    if seed % 3 == 0:
        for y in range(16):
            for x in range(16):
                if math.hypot(x-10, (y-6)*1.4) < 2.6: img[y, x, :3] = CONC[0]
    return img

def carpet(seed):
    L = np.full((16, 16), 2)
    for y in range(16):
        for x in range(16):
            if (x+y) % 8 == 0 or (x-y) % 8 == 0: L[y, x] = 3
            if (x % 8 == 4 and y % 8 == 4): L[y, x] = 4
    L[15, :] = 1
    return paint(L, CARPET)
