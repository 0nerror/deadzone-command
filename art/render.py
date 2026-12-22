"""Tiny SDF raymarcher that renders 3D primitive models into shaded, outlined pixel art.
Oblique 3/4 projection: screen x = X, screen up = Y + K*Z. Light from the upper left."""
import numpy as np, math, colorsys

K = 0.75                       # vertical foreshortening of the oblique view
DIR = np.array([0.0, K, -1.0]); DIR /= np.linalg.norm(DIR)
LIGHT = np.array([-0.5, -0.3, 0.82]); LIGHT /= np.linalg.norm(LIGHT)

# ---------- colour ramps with hue shifting ----------
def hex2rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def ramp(base, n=5, dark=0.36, light=1.32, hshift=0.06):
    r, g, b = [c/255 for c in hex2rgb(base)]
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    out = []
    for k in range(n):
        t = k/(n-1)                      # 0 darkest .. 1 lightest
        vv = v*(dark + (light-dark)*t)
        # shadows drift toward blue/purple, highlights toward warm yellow
        target_dark, target_light = 0.72, 0.13
        def toward(hh, tgt, amt):
            d = ((tgt-hh+0.5) % 1)-0.5
            return (hh + d*amt) % 1
        hh = toward(h, target_dark, hshift*(1-t)*2) if t < 0.5 else toward(h, target_light, hshift*(t-0.5)*2)
        ss = min(1, max(0, s*(1.3 - 0.42*t)))
        if vv > 1: ss = max(0, ss-(vv-1)*0.8); vv = 1
        rr, gg, bb = colorsys.hsv_to_rgb(hh, ss, vv)
        out.append((int(rr*255), int(gg*255), int(bb*255)))
    return out

# ---------- SDF primitives (P is (N,3)) ----------
def sd_sphere(P, c, r): return np.linalg.norm(P-c, axis=1)-r
def sd_ellip(P, c, rad):
    q = (P-c)/rad; k0 = np.linalg.norm(q, axis=1); k1 = np.linalg.norm(q/rad, axis=1)
    return k0*(k0-1)/np.maximum(k1, 1e-6)
def sd_capsule(P, a, b, r):
    pa = P-a; ba = b-a; h = np.clip((pa@ba)/(ba@ba), 0, 1)
    return np.linalg.norm(pa-np.outer(h, ba), axis=1)-r
def sd_cone_capsule(P, a, b, ra, rb):
    pa = P-a; ba = b-a; h = np.clip((pa@ba)/(ba@ba), 0, 1)
    return np.linalg.norm(pa-np.outer(h, ba), axis=1)-(ra+(rb-ra)*h)
def sd_box(P, c, half, rr=0.0):
    q = np.abs(P-c)-(np.array(half)-rr)
    return np.linalg.norm(np.maximum(q, 0), axis=1)+np.minimum(np.max(q, axis=1), 0)-rr
def sd_cyl(P, c, r, hh, rr=0.0):
    q = P-c
    d = np.stack([np.linalg.norm(q[:, :2], axis=1)-r+rr, np.abs(q[:, 2])-hh+rr], 1)
    return np.minimum(np.max(d, 1), 0)+np.linalg.norm(np.maximum(d, 0), axis=1)-rr
def sd_cylx(P, c, r, hh):   # cylinder along X axis (wheels)
    q = P-c
    d = np.stack([np.linalg.norm(q[:, 1:], axis=1)-r, np.abs(q[:, 0])-hh], 1)
    return np.minimum(np.max(d, 1), 0)+np.linalg.norm(np.maximum(d, 0), axis=1)
def sd_torus(P, c, R, r):
    q = P-c; return np.sqrt((np.linalg.norm(q[:, :2], axis=1)-R)**2+q[:, 2]**2)-r

def rotz(a):
    c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])
def rotx(a):
    c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def roty(a):
    c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])

class Prim:
    def __init__(self, kind, mat, *args, clip=None, local=None, **kw):
        self.kind, self.mat, self.args, self.kw = kind, mat, args, kw
        self.clip = clip or []           # list of (normal, d): keep points with n.p >= d
        self.local = local               # optional (R, origin) local frame for rotated parts
    def sdf(self, P):
        if self.local is not None:
            R, o = self.local; P = (P-o)@R      # R columns = local axes
        f = {'sphere': sd_sphere, 'ellip': sd_ellip, 'capsule': sd_capsule, 'cone': sd_cone_capsule,
             'box': sd_box, 'cyl': sd_cyl, 'cylx': sd_cylx, 'torus': sd_torus}[self.kind]
        d = f(P, *[np.array(a, float) if isinstance(a, (list, tuple)) else a for a in self.args], **self.kw)
        for n, dd in self.clip:
            d = np.maximum(d, dd-P@np.array(n, float))
        return d

class Chibi:
    """Enlarges everything above a neck seam (the head) and compresses the body, SNES-style proportions."""
    def __init__(self, seam, hx=0.0, hy=0.0, head=1.42, body=0.84):
        self.seam, self.hx, self.hy, self.head, self.body = seam, hx, hy, head, body
    def inv(self, Pm):
        z = Pm[:, 2]; sr = self.seam*self.body
        Q = Pm.copy(); sc = np.full(len(Pm), self.body)
        lo = z <= sr; hi = ~lo
        Q[lo, 2] = z[lo]/self.body
        Q[hi, 0] = self.hx+(Pm[hi, 0]-self.hx)/self.head
        Q[hi, 1] = self.hy+(Pm[hi, 1]-self.hy)/self.head
        Q[hi, 2] = self.seam+(z[hi]-sr)/self.head
        sc[hi] = min(self.head, 1.0)*0.95
        return Q, sc
    def fwd(self, q):
        q = np.array(q, float)
        if q[2] <= self.seam: return np.array([q[0], q[1], q[2]*self.body])
        return np.array([self.hx+(q[0]-self.hx)*self.head, self.hy+(q[1]-self.hy)*self.head, self.seam*self.body+(q[2]-self.seam)*self.head])

class Scale:
    """Uniform scale about the origin (feet), for oversized bosses."""
    def __init__(self, s): self.s = s
    def inv(self, Pm): return Pm/self.s, np.full(len(Pm), self.s*0.95)
    def fwd(self, q): return np.array(q, float)*self.s

def scene_sdf(prims, P):
    ds = np.stack([p.sdf(P) for p in prims], 1)
    i = np.argmin(ds, 1)
    return ds[np.arange(len(P)), i], i

def render(prims, W, H, ax, ay, model_R=np.eye(3), model_T=np.zeros(3), steps=110, matfn=None, warp=None):
    """Returns dict with mat index (-1 empty), shade value 0..1, depth, model-space hit pos."""
    jj, ii = np.mgrid[0:H, 0:W]
    sx = ii.ravel()+0.5-ax; sy = ay-(jj.ravel()+0.5)
    O0 = np.stack([sx, sy, np.zeros_like(sx)], 1)
    O = O0 - 90*DIR
    Rinv = model_R.T
    def to_model(P): return (P-model_T)@Rinv.T
    def ev(P):
        Pm = to_model(P)
        if warp is None: return scene_sdf(prims, Pm), Pm
        Q, sc = warp.inv(Pm); d, i = scene_sdf(prims, Q); return (d*sc, i), Q
    t = np.zeros(len(O)); hit = np.zeros(len(O), bool); alive = np.ones(len(O), bool)
    for _ in range(steps):
        idx = np.where(alive)[0]
        if not len(idx): break
        P = O[idx]+t[idx, None]*DIR
        (d, _), _q = ev(P)
        below = P[:, 2] < -0.3
        alive[idx[below]] = False
        h = (d < 0.04) & ~below
        hit[idx[h]] = True; alive[idx[h]] = False
        mv = ~h & ~below
        t[idx[mv]] += np.maximum(d[mv]*0.9, 0.02)
        far = t > 200; alive &= ~far
    mat = -np.ones(len(O), int); shade = np.zeros(len(O)); Pm_all = np.zeros((len(O), 3)); N_all = np.zeros((len(O), 3))
    idx = np.where(hit)[0]
    if len(idx):
        P = O[idx]+t[idx, None]*DIR
        (_, mi), Pm = ev(P)
        e = 0.08; n = np.zeros((len(idx), 3))
        for a in range(3):
            dv = np.zeros(3); dv[a] = e
            n[:, a] = ev(P+dv)[0][0]-ev(P-dv)[0][0]
        n /= np.linalg.norm(n, axis=1)[:, None]+1e-9
        lam = n@LIGHT
        v = np.clip((lam+0.45)/1.45, 0, 1)
        mat[idx] = [prims[k].mat for k in mi] if False else mi
        shade[idx] = v; Pm_all[idx] = Pm; N_all[idx] = n
    return dict(mat=mat.reshape(H, W), shade=shade.reshape(H, W), depth=t.reshape(H, W),
                pm=Pm_all.reshape(H, W, 3), n=N_all.reshape(H, W, 3), W=W, H=H, ax=ax, ay=ay,
                prims=prims, model_R=model_R, model_T=model_T, warp=warp)

def project(Pw, ax, ay):
    """world point -> pixel (i, j) and ray depth"""
    sx = Pw[0]; sy = Pw[1]+K*Pw[2]
    i = sx+ax; j = ay-sy
    # depth along DIR from origin plane
    O0 = np.array([sx, sy, 0.0]); O = O0-90*DIR
    tt = (Pw-O)@DIR
    return i, j, tt

LEVELS = [0.24, 0.42, 0.60, 0.80]
def quantize(v, levels=LEVELS):
    return np.digitize(v, levels)

def to_pixels(r, matnames, stamps=(), levels=LEVELS, outline=True, inner=True, cleanup=True, rim=None, matmap=None):
    """Convert render buffers to (H,W) arrays of material name ids and shade level (0..4).
    matmap(name, pm, n) -> optional per-pixel material override function."""
    H, W = r['H'], r['W']
    m = r['mat'].copy()
    names = np.array([matnames[k] if k >= 0 else '' for k in m.ravel()], dtype=object).reshape(H, W)
    if matmap is not None:
        for j in range(H):
            for i in range(W):
                if names[j, i]:
                    names[j, i] = matmap(names[j, i], r['pm'][j, i], r['n'][j, i])
    v = r['shade']
    lv = np.digitize(v, [0.30, 0.62])+1
    lv[v > 0.9] = 4
    lv[names == ''] = -1
    # stamps: (name, model_point, level, maxdepthdiff)
    for nm, P, L in stamps:
        Pp = np.array(P, float) if r.get('warp') is None else r['warp'].fwd(P)
        Pw = r['model_R']@Pp+r['model_T']
        i, j, tt = project(Pw, r['ax'], r['ay'])
        i, j = int(math.floor(i)), int(math.floor(j))
        if 0 <= i < W and 0 <= j < H and names[j, i] != '' and abs(r['depth'][j, i]-tt) < 1.6:
            names[j, i] = nm; lv[j, i] = L
    if cleanup:
        lv2 = lv.copy()
        for j in range(1, H-1):
            for i in range(1, W-1):
                if lv[j, i] < 0: continue
                nb = [(lv[j+dj, i+di], names[j+dj, i+di]) for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                same = [l for l, n in nb if n == names[j, i] and l >= 0]
                if len(same) >= 3 and all(l != lv[j, i] for l in same):
                    lv2[j, i] = max(set(same), key=same.count)
        lv = lv2
    if inner:
        d = r['depth']
        lv3 = lv.copy()
        for j in range(H):
            for i in range(W):
                if lv[j, i] < 0: continue
                for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a, b = j+dj, i+di
                    if 0 <= a < H and 0 <= b < W and lv[a, b] >= 0 and d[j, i]-d[a, b] > 3.5 and names[a, b] != names[j, i]:
                        lv3[j, i] = 0
        lv = lv3
    out_line = np.zeros((H, W), bool)
    if outline:
        for j in range(H):
            for i in range(W):
                if lv[j, i] >= 0: continue
                for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a, b = j+dj, i+di
                    if 0 <= a < H and 0 <= b < W and lv[a, b] >= 0 and not out_line[a, b]:
                        out_line[j, i] = True; names[j, i] = names[a, b]; break
    return names, lv, out_line

def colorize(names, lv, out_line, pal, outline_col=None):
    """pal: name -> ramp list (5 colours) or single colour"""
    H, W = lv.shape
    img = np.zeros((H, W, 4), np.uint8)
    for j in range(H):
        for i in range(W):
            nm = names[j, i]
            if out_line[j, i]:
                rp = pal.get(nm, pal.get('_default'))
                c = rp[0] if isinstance(rp, list) else rp
                oc = outline_col or (18, 12, 24)
                img[j, i] = (*oc, 255)
            elif lv[j, i] >= 0:
                rp = pal.get(nm, pal.get('_default'))
                c = rp[min(lv[j, i], len(rp)-1)] if isinstance(rp, list) else rp
                img[j, i] = (*c, 255)
    return img
