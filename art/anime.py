"""Anime-style military sprites: bigger chibi proportions, detailed gear, spiky hair, big expressive eyes,
and a full animation set. Model space faces -Y (toward the viewer), units ~ art pixels before scaling."""
import math, numpy as np
from render import Prim, project, Chibi
import models

SCALE = 1.4

class ChibiScale(Chibi):
    """Chibi head/body warp, a head tilt toward the camera (in world space, so it works for every facing),
    then a uniform scale so sprites gain resolution for detail."""
    def __init__(self, seam, hx=0.0, hy=0.0, head=1.5, body=0.86, s=SCALE, model_R=np.eye(3), tilt=-0.5, hz=25.5):
        super().__init__(seam, hx, hy, head, body); self.s = s
        c, sn = math.cos(tilt), math.sin(tilt)
        Rt = np.array([[1, 0, 0], [0, c, -sn], [0, sn, c]])        # world rotation: face (-y) tips up toward +z
        self.M = model_R.T@Rt@model_R                               # same rotation expressed in model space
        self.c = super().fwd(np.array([hx, hy, hz]))               # head pivot in (unscaled) chibi space
        self.zs = seam*body
    def inv(self, Pm):
        Q = Pm/self.s
        hi = Q[:, 2] > self.zs
        Q[hi] = (Q[hi]-self.c)@self.M+self.c                       # undo the tilt (row-vector form: p@M == M.T@p)
        Q2, sc = super().inv(Q); return Q2, sc*self.s
    def fwd(self, q):
        p = super().fwd(q)
        if p[2] > self.zs: p = self.M@(p-self.c)+self.c
        return p*self.s

# ---------------------------------------------------------------- frame table
# 0-3 idle (breathing)  4-9 walk  10 aim  11 recoil  12-14 reload  15 hurt  16 crouch  17-19 melee
NFRAMES = 20
FACE = [0.0, -4.0, 25.0]
HEAD = [0.0, 0.0]

def pose(frame):
    """Returns a dict describing the body pose for a frame."""
    p = dict(z=0.0, swing=0.0, lean=0.0, hip=10.5, crouch=False, arm='ready', head_tilt=0.0, breath=0.0, scarf=0.0)
    if frame <= 3:
        p['breath'] = [0.0, 0.25, 0.45, 0.25][frame]; p['scarf'] = [0, 0.3, 0.6, 0.3][frame]
    elif frame <= 9:
        ph = (frame-4)/6*2*math.pi
        p['swing'] = math.sin(ph); p['z'] = abs(math.cos(ph))*0.7; p['scarf'] = 1.0+0.5*math.sin(ph*2)
    elif frame == 10: p['arm'] = 'aim'
    elif frame == 11: p['arm'] = 'recoil'; p['lean'] = 0.6
    elif frame in (12, 13, 14): p['arm'] = 'reload%d' % (frame-12)
    elif frame == 15: p['arm'] = 'hurt'; p['lean'] = 1.6; p['head_tilt'] = 1.0; p['scarf'] = 1.4
    elif frame == 16: p['arm'] = 'aim_low'; p['crouch'] = True; p['hip'] = 7.0
    else: p['arm'] = 'melee%d' % (frame-17); p['lean'] = [0.6, -1.4, -0.8][frame-17]; p['scarf'] = [0.6, 1.6, 1.2][frame-17]
    return p

def legs(P, swing, crouch, hip):
    for side in (-1, 1):
        s = swing*side
        if crouch:
            if side == -1:   # left knee down on the ground, shin back
                knee, foot = (side*2.2, -2.2, 1.8), (side*2.2, 3.0, 1.2)
            else:            # right foot planted forward, knee up
                knee, foot = (side*2.3, -3.6, 6.6), (side*2.3, -3.4, 1.4)
        else:
            fy = -s*3.6; lift = max(0.0, s)*1.5
            foot = (side*2.1, fy, 1.5+lift); knee = (side*2.2, fy*0.45-0.7, 6.0+lift*0.6)
        P.append(Prim('capsule', 'pants', (side*2.1, 0, hip), knee, 1.8))
        P.append(Prim('capsule', 'pants', knee, foot, 1.62))
        P.append(Prim('ellip', 'pad', (knee[0], knee[1]-0.9, knee[2]), (1.45, 1.0, 1.35)))          # knee pads
        P.append(Prim('ellip', 'boots', (foot[0], foot[1]-0.8, foot[2]-0.1), (1.85, 2.7, 1.45)))
        P.append(Prim('ellip', 'boots', (foot[0], foot[1]-0.1, foot[2]+1.2), (1.6, 1.6, 1.0)))
    # thigh holster on the right leg
    P.append(Prim('box', 'strap', (2.9, -0.6, hip-2.4), (0.7, 1.1, 1.6), 0.4))

def arms_and_weapon(p, z, shoulderZ):
    """Joint positions for both arms plus the weapon axis (stock, stock-front, muzzle, mag)."""
    a = p['arm']; L = p['lean']
    sR, sL = (4.4, L, shoulderZ), (-4.4, L, shoulderZ)
    if a == 'ready':
        stockA, stockB, muz, mag = (2.8, 0.2+L, 16.0+z), (2.65, -2.2+L, 15.8+z), (1.2, -13.0+L, 15.0+z), (1.95, -6.2+L, 13.9+z)
        hR, hL = (2.5, -3.6+L, 15.4+z), (1.4, -8.4+L, 15.4+z)
    elif a in ('aim', 'recoil'):
        k = 1.0 if a == 'recoil' else 0.0
        stockA, stockB = (2.6, 1.2+k, 19.4), (2.5, -1.4+k, 19.3)
        muz = (1.0, -13.4+k, 19.4+1.8*k); mag = (1.8, -6.2+k, 17.6+0.8*k)
        hR, hL = (2.5, -2.6+k, 18.6), (1.3, -7.8+k, 19.0+1.0*k)
    elif a == 'aim_low':
        zz = -3.2
        stockA, stockB = (2.6, 1.0, 19.0+zz), (2.5, -1.6, 18.9+zz)
        muz = (1.0, -13.4, 19.0+zz); mag = (1.8, -6.2, 17.2+zz)
        hR, hL = (2.5, -2.8, 18.2+zz), (1.3, -7.8, 18.6+zz)
    elif a.startswith('reload'):
        k = int(a[-1])
        # rifle canted, muzzle up and across; left hand goes to the vest pouch, then the mag well, then back
        stockA, stockB = (3.4, 0.6, 15.0), (2.8, -1.6, 15.6)
        muz = (-1.0, -10.0, 21.5); mag = (1.4, -5.0, 16.4)
        hR = (2.9, -2.6, 15.6)
        hL = [(-1.2, -3.4, 14.6), (1.0, -5.0, 15.8), (0.6, -6.8, 17.6)][k]
    elif a == 'hurt':
        stockA, stockB, muz, mag = (3.2, 1.8, 14.6), (3.0, -0.4, 14.4), (2.6, -10.6, 11.0), (2.4, -4.4, 12.8)
        hR, hL = (2.9, -1.4, 14.2), (-3.6, 0.8, 16.4)
    else:  # melee: butt-stroke / bayonet thrust
        k = int(a[-1])
        if k == 0:
            stockA, stockB, muz, mag = (3.4, 2.4, 19.0), (3.0, 0.2, 19.6), (0.6, -9.4, 24.0), (1.6, -3.6, 19.0)
            hR, hL = (3.1, 0.4, 19.0), (1.0, -5.2, 21.2)
        elif k == 1:
            stockA, stockB, muz, mag = (2.3, -2.4, 17.6), (2.2, -4.8, 17.5), (1.0, -16.0, 17.6), (1.7, -9.0, 16.0)
            hR, hL = (2.4, -5.2, 17.3), (1.3, -10.2, 17.5)
        else:
            stockA, stockB, muz, mag = (2.6, -1.2, 16.6), (2.4, -3.6, 16.4), (1.2, -14.4, 15.2), (1.8, -7.6, 14.6)
            hR, hL = (2.4, -4.2, 16.2), (1.4, -9.0, 15.8)
    eR = ((sR[0]+hR[0])/2+1.4, (sR[1]+hR[1])/2+0.6, (sR[2]+hR[2])/2-0.8)
    eL = ((sL[0]+hL[0])/2-0.9, (sL[1]+hL[1])/2+0.2, (sL[2]+hL[2])/2-0.6)
    return sR, sL, eR, eL, hR, hL, (stockA, stockB, muz, mag)

def hair(P, style, hc, z, helm):
    """Anime hair: a cap plus tapered spikes. Under helmets only the bangs and side locks show."""
    x0, y0, z0 = hc
    sp = lambda a, b, ra, rb: P.append(Prim('cone', 'hair', a, b, ra, rb))
    if not helm:
        P.append(Prim('sphere', 'hair', (x0, y0+0.55, z0+0.6), 4.25, clip=[((0, 0, 1), z0-0.9)]))
        P.append(Prim('sphere', 'hair', (x0, y0+1.0, z0-0.2), 4.05, clip=[((0, 1, 0), y0+0.4)]))
    if style in ('spiky', 'helm'):
        if not helm:
            for ang, el, ln in ((-140, 45, 3.6), (-100, 60, 3.8), (-60, 45, 3.6), (-170, 15, 3.2), (-10, 15, 3.2), (150, 20, 3.4), (110, 35, 3.8), (70, 35, 3.8), (30, 20, 3.4), (90, 70, 3.0)):
                a = math.radians(ang); e = math.radians(el)
                base = (x0+math.cos(a)*2.4*math.cos(e), y0+math.sin(a)*-2.4*math.cos(e)+0.8, z0+1.2+2.4*math.sin(e))
                tip = (x0+math.cos(a)*(2.4+ln)*math.cos(e), y0-math.sin(a)*(2.4+ln)*math.cos(e)+1.4, z0+1.2+(2.4+ln)*math.sin(e)+0.4)
                sp(base, tip, 1.45, 0.1)
        # bangs: spikes falling over the forehead
        for bx, tx in ((-2.4, -2.9), (-0.9, -1.2), (0.6, 0.9), (2.1, 2.7)):
            sp((x0+bx, y0-2.6, z0+2.8), (x0+tx, y0-4.0, z0+0.5), 1.15, 0.1)
        for sx in (-1, 1):   # side locks in front of the ears
            sp((x0+sx*3.7, y0-0.2, z0+1.0), (x0+sx*4.0, y0-0.4, z0-3.0), 0.8, 0.12)
    if style == 'long':
        P.append(Prim('ellip', 'hair', (x0, y0+1.9, z0-4.4), (4.1, 2.2, 4.8), clip=[((0, 1, 0), y0+0.2)]))
        for bx, tx in ((-2.6, -3.0), (-1.0, -1.6), (0.8, 0.4), (2.4, 2.8)):
            sp((x0+bx, y0-2.6, z0+2.8), (x0+tx, y0-4.0, z0+0.4), 1.2, 0.1)
        for sx in (-1, 1): sp((x0+sx*3.5, y0-1.0, z0+1.0), (x0+sx*4.0, y0-1.2, z0-6.2), 1.25, 0.3)
    if style == 'pony':
        for bx, tx in ((-2.4, -2.9), (-0.8, -1.4), (0.8, 0.6), (2.3, 2.8)):
            sp((x0+bx, y0-2.6, z0+2.8), (x0+tx, y0-4.0, z0+0.5), 1.15, 0.1)
        sp((x0, y0+3.6, z0+1.6), (x0+0.6, y0+6.2, z0-4.6), 1.5, 0.2)
        P.append(Prim('sphere', 'scarf', (x0, y0+3.7, z0+1.6), 0.7))

def soldier(frame, head='helmet', hairstyle='spiky', pack=True, gear='hands'):
    p = pose(frame); P = []
    hip = p['hip']; z = p['z']+(hip-10.5); L = p['lean']; b = p['breath']
    legs(P, p['swing'], p['crouch'], hip)
    # torso: uniform, plate carrier with pouches, belt
    P.append(Prim('ellip', 'pants', (0, 0, 10.9+z), (3.6, 2.4, 1.9)))
    P.append(Prim('ellip', 'belt', (0, -0.05, 12.2+z), (3.9, 2.7, 0.95)))
    for bx in (-2.6, 2.6): P.append(Prim('box', 'strap', (bx, -2.2, 11.9+z), (0.75, 0.55, 0.85), 0.3))      # belt pouches
    P.append(Prim('ellip', 'uniform', (0, L*0.5, 15.9+z+b*0.3), (4.1, 2.7, 4.8)))
    P.append(Prim('box', 'vest', (0, L*0.5-0.6, 16.4+z+b*0.4), (3.9, 2.6, 3.0), 1.1))
    for bx in (-2.2, 0.0, 2.2): P.append(Prim('box', 'vestp', (bx, L*0.5-3.15, 15.2+z+b*0.4), (0.85, 0.5, 1.1), 0.35))   # mag pouches
    P.append(Prim('box', 'radio', (-2.4, L*0.5-3.0, 18.3+z+b*0.4), (0.7, 0.5, 0.8), 0.25))
    shoulderZ = 19.0+z+b
    for sx in (-1, 1):
        P.append(Prim('sphere', 'uniform', (sx*4.3, L, shoulderZ), 1.9))
        P.append(Prim('ellip', 'pad', (sx*4.6, L, shoulderZ+0.5), (1.7, 1.9, 1.1)))                   # shoulder pads
    # scarf around the neck with a tail streaming behind
    nz = 20.0+z+b
    P.append(Prim('torus', 'scarf', (0, L*0.6, nz), 2.0, 0.95))
    sw = p['scarf']
    P.append(Prim('cone', 'scarf', (1.2, L*0.6+1.8, nz), (2.4+sw*0.8, L*0.6+3.6+sw*1.6, nz-4.5+sw*1.4), 0.9, 0.5))
    P.append(Prim('capsule', 'skin', (0, L*0.6, 19.5+z+b), (0, L*0.6-0.2, 23.0+z+b), 1.5))
    if pack:
        P.append(Prim('box', 'pack', (0, 3.3+L*0.5, 16.8+z+b*0.3), (3.0, 1.5, 3.4), 0.9))
        P.append(Prim('capsule', 'packroll', (-2.7, 3.2+L*0.5, 20.4+z), (2.7, 3.2+L*0.5, 20.4+z), 1.0))
        P.append(Prim('capsule', 'radio', (-2.2, 3.8+L*0.5, 19.0+z), (-2.6, 4.6+L*0.5, 27.5+z), 0.22))     # antenna
    sR, sL, eR, eL, hR, hL, wa = arms_and_weapon(p, z, shoulderZ)
    if gear == 'none':
        sw = p['swing']
        sR, sL = (4.4, L, shoulderZ), (-4.4, L, shoulderZ)
        eR, eL = (5.0, L-sw*1.4, shoulderZ-4.0), (-5.0, L+sw*1.4, shoulderZ-4.0)
        hR, hL = (4.9, L-sw*2.8, shoulderZ-7.4), (-4.9, L+sw*2.8, shoulderZ-7.4)
        if p['arm'] == 'hurt': hR, hL = (5.6, L+1.5, shoulderZ-2.0), (-5.6, L+1.5, shoulderZ-2.0)
    models.WEAP_AXIS[:] = [*wa, hR, hL]
    for a, c in ((sR, eR), (sL, eL)): P.append(Prim('capsule', 'uniform', a, c, 1.45))
    for a, c in ((eR, hR), (eL, hL)): P.append(Prim('capsule', 'uniform', a, c, 1.3))
    for e in (eR, eL): P.append(Prim('sphere', 'pad', e, 1.1))                                              # elbow pads
    P.append(Prim('sphere', 'glove', hR, 1.3)); P.append(Prim('sphere', 'glove', hL, 1.25))
    if gear == 'rifle':
        P += models.weapon_prims('rifle') if False else []
    # head
    zh = z+b+1.5
    tilt = p['head_tilt']
    hc = (0, -0.25+L*0.8+tilt*0.8, 24.0+zh+tilt*-0.3)
    HEAD[:] = [hc[0], hc[1]]
    P.append(Prim('sphere', 'skin', hc, 3.9))
    P.append(Prim('ellip', 'skin', (0, hc[1]-1.6, hc[2]-2.4), (2.6, 2.4, 1.9)))            # narrow anime jaw / chin
    for sx in (-1, 1): P.append(Prim('ellip', 'skin', (sx*3.85, hc[1]+0.2, hc[2]-0.6), (0.6, 0.9, 1.1)))   # ears
    helm = head == 'helmet'
    if helm:
        P.append(Prim('sphere', 'helmet', (0, hc[1]+1.1, hc[2]+0.9), 4.45, clip=[((0, 0, 1), hc[2]+0.8)]))
        P.append(Prim('ellip', 'helmet', (0, hc[1]+0.8, hc[2]+0.95), (4.75, 4.85, 0.55)))
        P.append(Prim('torus', 'strap', (0, hc[1]+1.0, hc[2]+1.7), 4.3, 0.32))              # band
        for sx in (-1.1, 1.1): P.append(Prim('sphere', 'lens', (sx, hc[1]-2.9, hc[2]+3.6), 0.8))  # goggles up on the helmet
        P.append(Prim('capsule', 'strap', (-0.3, hc[1]-3.2, hc[2]+3.6), (0.3, hc[1]-3.2, hc[2]+3.6), 0.3))
        hair(P, 'helm', hc, zh, True)
        P.append(Prim('sphere', 'hair', (0, hc[1]+0.5, hc[2]-0.2), 4.05, clip=[((0, 1, 0), hc[1]+0.9)]))
    elif head == 'cap':
        P.append(Prim('sphere', 'helmet', (0, hc[1]+0.4, hc[2]+0.6), 4.25, clip=[((0, 0, 1), hc[2]+0.6)]))
        P.append(Prim('ellip', 'helmet', (0, hc[1]-3.4, hc[2]+0.8), (3.0, 2.5, 0.45)))
        hair(P, 'helm', hc, zh, True)
        P.append(Prim('sphere', 'hair', (0, hc[1]+0.5, hc[2]-0.2), 4.05, clip=[((0, 1, 0), hc[1]+0.9)]))
        for ang in (130, 160, 200, 230):   # spikes sticking out the back under the cap
            a = math.radians(ang)
            P.append(Prim('cone', 'hair', (math.cos(a)*3.0, hc[1]-math.sin(a)*3.0+0.5, hc[2]), (math.cos(a)*5.6, hc[1]-math.sin(a)*5.6+1.5, hc[2]-1.0), 1.3, 0.1))
    else:
        hair(P, hairstyle, hc, zh, False)
    FACE[:] = [0.0, hc[1]-3.75, hc[2]-0.4]
    return P

# ---------------------------------------------------------------- anime face templates
# k lash, w white, H highlight, i iris, I pupil/dark iris, b brow, n nose, m mouth, c blush, s socket shade, z glow eye, Z glow core, t teeth
CODE = {'k': ('eye', 0), 'w': ('eyew', 0), 'H': ('eyew', 0), 'i': ('iris', 3), 'I': ('iris', 0), 'j': ('iris', 2), 'b': ('brow', 0), 'n': ('skin', 1),
        'm': ('mouth', 0), 'c': ('cheek', 0), 's': ('skin', 0), 'z': ('zeye', 0), 'Z': ('zeyeh', 0), 't': ('teeth', 0), 'r': ('blood', 1)}
A_FRONT = (["bbb.....bbb",
            "kkkk...kkkk",
            "wHik...kHiw",
            "wjIk...kjIw",
            ".kk.....kk.",
            ".....n.....",
            "c.........c",
            "....mmm...."], 2, 5)
A_QUART = (["bb....bbb.",
            "kkk..kkkk.",
            "Hik..wHik.",
            "jIk..wjIk.",
            ".k....kk..",
            "........n.",
            ".......c..",
            "....mm...."], 2, 5)
A_PROF = (["..bb.",
           ".kkk.",
           ".wHi.",
           ".wjI.",
           "..kk.",
           ".....",
           "c....",
           "...m."], 2, 4)
ZA_FRONT = (["sss.....sss",
             "szzs...szzs",
             "szZs...sZzs",
             ".ss.....ss.",
             "....s.s....",
             "r.........r",
             "..mtmtmtm..",
             "...mmmmm..."], 2, 5)
ZA_QUART = (["ss....sss.",
             "szs..szzs.",
             "sZs..sZzs.",
             ".s....ss..",
             ".......s..",
             "r.........",
             "...mtmtm..",
             "....mmm..."], 2, 5)
ZA_PROF = (["..ss.",
            ".szz.",
            ".sZz.",
            "..ss.",
            ".....",
            ".....",
            "..tm.",
            "..mm."], 2, 4)

def mirror(t):
    rows, ar, ac = t; w = len(rows[0]); return ([r[::-1] for r in rows], ar, w-1-ac)

def apply_face(nm, lv, r, d, kind='human'):
    if d in (5, 6, 7): return
    z = kind == 'zombie'
    T = {2: ZA_FRONT if z else A_FRONT, 1: ZA_QUART if z else A_QUART, 0: ZA_PROF if z else A_PROF}
    t = T.get(d) or mirror({3: T[1], 4: T[0]}[d])
    rows, ar, ac = t
    Pp = np.array(FACE, float) if r.get('warp') is None else r['warp'].fwd(FACE)
    Pw = r['model_R']@Pp+r['model_T']
    fi, fj, tt = project(Pw, r['ax'], r['ay'])
    ci, cj = int(math.floor(fi)), int(math.floor(fj))
    H, W = lv.shape
    if not (0 <= ci < W and 0 <= cj < H): return
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '.': continue
            i, j = ci+x-ac, cj+y-ar
            if 0 <= i < W and 0 <= j < H and nm[j, i] == 'skin':
                n, l = CODE[ch]; nm[j, i] = n; lv[j, i] = l


# ---------------------------------------------------------------- zombies
# 0-3 idle sway  4-9 shamble  10 windup  11 lunge  12 recover  13 hurt
ZFRAMES = 14
def zframe(frame):
    """-> (old-model frame, walk phase or None, body tilt (rad, + = back), side sway (rad))"""
    if frame <= 3: return 0, None, 0.0, [0.0, 0.06, 0.0, -0.06][frame]
    if frame <= 9: return 1, (frame-4)/6*2*math.pi, 0.0, 0.0
    if frame == 10: return 6, None, 0.22, 0.0
    if frame == 11: return 5, None, -0.12, 0.0
    if frame == 12: return 7, None, -0.05, 0.0
    return 0, None, 0.32, 0.08

def zombie(frame, kind):
    """Anime zombie: the classic body plus messy spiky hair, torn collar, exposed bone; returns prims."""
    of, ph, _, _ = zframe(frame)
    if ph is not None:
        old = models.walk; models.walk = lambda f: (math.sin(ph), abs(math.cos(ph))*0.6)
        try: P, _st = models.zombie(1, kind)
        finally: models.walk = old
    else:
        f = of if (kind == 'pz' or of in (0, 5)) else (5 if of in (6, 7) else 0)
        P, _st = models.zombie(f, kind)
    hx, hy = models.HEAD_XY; HEAD[:] = [hx, hy]
    hc = (hx, hy, models.FACE[2]-0.1)
    if kind in ('walker', 'spitter', 'screamer'):
        for ang, el, ln in ((-130, 40, 3.0), (-80, 55, 2.8), (-40, 35, 3.0), (140, 25, 3.0), (100, 40, 3.2), (60, 30, 2.8)):
            a = math.radians(ang); e = math.radians(el)
            base = (hx+math.cos(a)*2.3*math.cos(e), hy-math.sin(a)*2.3*math.cos(e)+0.9, hc[2]+1.4+2.3*math.sin(e))
            tip = (hx+math.cos(a)*(2.3+ln)*math.cos(e), hy-math.sin(a)*(2.3+ln)*math.cos(e)+1.6, hc[2]+1.4+(2.3+ln)*math.sin(e)-0.6)
            P.append(Prim('cone', 'hair', base, tip, 1.3, 0.1))
        for bx, tx in ((-2.0, -2.6), (-0.4, -0.2), (1.6, 2.4)):     # ragged bangs
            P.append(Prim('cone', 'hair', (hx+bx, hy-2.4, hc[2]+2.8), (hx+tx, hy-3.8, hc[2]+0.8), 1.05, 0.1))
    if kind not in ('riot',):
        P.append(Prim('torus', 'shirt', (0, hy*0.5, 19.6), 2.0, 0.7))                        # torn collar
    FACE[:] = list(models.FACE)
    return P
