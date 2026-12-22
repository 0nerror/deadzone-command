"""Character models built from primitives. All face -Y (south, toward the viewer) in model space.
Units ~ art pixels. Origin = between the feet on the ground."""
import math, numpy as np
from render import Prim
HEAD_XY = [0.0, 0.0]
WEAP_AXIS = [None]*6
FACE = [0.0, -4.0, 25.0]

def walk(frame):
    """frame 0 = idle, 1..4 = walk cycle. returns (swing -1..1, bob)"""
    if frame == 0 or frame >= 5: return 0.0, 0.0
    ph = (frame-1)/4*2*math.pi
    return math.sin(ph), abs(math.cos(ph))*0.6

def legs(P, swing, mats=('pants', 'boots'), hip=10.5, spread=2.0, r=1.75, drag=0.0, stride=3.4):
    pm, bm = mats
    for side in (-1, 1):
        s = swing*side
        fy = -s*stride + (drag if side == 1 else 0)
        lift = max(0.0, s)*1.4
        foot = (side*spread, fy, 1.5+lift)
        knee = (side*spread*1.05, fy*0.45-0.6, 6.0+lift*0.6)
        P.append(Prim('capsule', pm, (side*spread, 0, hip), knee, r))
        P.append(Prim('capsule', pm, knee, foot, r*0.92))
        P.append(Prim('ellip', bm, (side*spread, fy-0.7, 1.3+lift), (1.75, 2.5, 1.35)))

def soldier(frame, gear='rifle', head='helmet', pack=True):
    swing, bob = walk(frame)
    pose = frame if frame >= 5 else 0
    P = []
    legs(P, swing)
    z = bob
    P.append(Prim('ellip', 'pants', (0, 0, 10.9+z), (3.7, 2.5, 1.9)))
    P.append(Prim('ellip', 'belt', (0, -0.05, 12.2+z), (3.95, 2.75, 0.95)))
    P.append(Prim('ellip', 'uniform', (0, 0, 15.9+z), (4.3, 2.8, 4.9)))
    P.append(Prim('ellip', 'vest', (0, -0.25, 16.2+z), (4.55, 3.1, 3.5)))
    P.append(Prim('box', 'vest', (-2.0, -3.0, 15.4+z), (1.0, 0.5, 1.1), 0.4))   # pouches
    P.append(Prim('box', 'vest', (0.6, -3.05, 15.4+z), (1.0, 0.5, 1.1), 0.4))
    P.append(Prim('sphere', 'uniform', (4.2, 0, 19.0+z), 1.9))
    P.append(Prim('sphere', 'uniform', (-4.2, 0, 19.0+z), 1.9))
    P.append(Prim('capsule', 'skin', (0, 0, 19.5+z), (0, -0.2, 23.0+z), 1.55))
    if pack:
        P.append(Prim('box', 'pack', (0, 3.4, 16.8+z), (3.1, 1.5, 3.5), 0.9))
        P.append(Prim('cyl', 'packroll', (0, 3.2, 20.6+z), 0.9, 2.6) if False else Prim('capsule', 'packroll', (-2.8, 3.3, 20.5+z), (2.8, 3.3, 20.5+z), 1.0))
    # arms holding a rifle at the ready
    sR, sL = (4.3, 0, 18.9+z), (-4.3, 0, 18.9+z)
    hR, hL = (2.5, -3.6, 15.4+z), (1.4, -8.4, 15.6+z)
    eR, eL = (4.6, -1.8, 15.8+z), (-3.0, -4.6, 16.0+z)
    stockA, stockB, muz, mag = (2.8, 0.2, 16.0+z), (2.65, -2.2, 15.8+z), (1.2, -13.0, 15.3+z), (1.95, -6.2, 13.9+z)
    if pose in (5, 6):
        k = 1.0 if pose == 6 else 0.0
        stockA, stockB = (2.6, 1.2+k, 19.4), (2.5, -1.4+k, 19.3)
        muz = (1.0, -13.4+k, 19.4+1.8*k); mag = (1.8, -6.2+k, 17.6+0.8*k)
        hR, hL = (2.5, -2.6+k, 18.6), (1.3, -7.8+k, 19.0+1.0*k)
        eR, eL = (5.0, -0.8+k*0.6, 17.0), (-2.2, -4.4+k, 17.6)
    elif pose == 7:
        stockA, stockB = (2.3, -2.4, 17.6), (2.2, -4.8, 17.5)
        muz = (1.0, -16.0, 17.6); mag = (1.7, -9.0, 16.0)
        hR, hL = (2.4, -5.2, 17.3), (1.3, -10.2, 17.5)
        eR, eL = (4.6, -3.0, 17.4), (-1.6, -7.2, 17.6)
    WEAP_AXIS[:] = [stockA, stockB, muz, mag, hR, hL]
    if gear == 'rifle':
        P.append(Prim('capsule', 'metal', ((stockB[0]+0.1), stockB[1]+0.6, stockB[2]+0.2), muz, 0.8))
        P.append(Prim('box', 'metal', mag, (0.55, 0.8, 1.3), 0.3))
        P.append(Prim('capsule', 'stock', stockA, stockB, 1.0))
    if gear in ('rifle', 'hands'):
        for a, b in ((sR, eR), (eR, hR), (sL, eL), (eL, hL)):
            P.append(Prim('capsule', 'uniform', a, b, 1.45))
        P.append(Prim('sphere', 'glove', hR, 1.3)); P.append(Prim('sphere', 'glove', hL, 1.25))
    else:  # unarmed, arms swinging
        for side in (-1, 1):
            s = -swing*side
            sh = (side*4.3, 0, 18.9+z)
            el = (side*4.9, s*1.4, 15.0+z)
            ha = (side*4.8, s*2.8, 11.6+z)
            P.append(Prim('capsule', 'uniform', sh, el, 1.45))
            P.append(Prim('capsule', 'skin', el, ha, 1.25))
            P.append(Prim('sphere', 'skin', ha, 1.3))
    z += 1.5
    hc = (0, -0.25 - (0.8 if pose == 7 else 0) + (0.5 if pose == 6 else 0), 24.0+z)
    HEAD_XY[:] = [hc[0], hc[1]]
    P.append(Prim('sphere', 'skin', hc, 3.9))
    P.append(Prim('sphere', 'skin', (0, hc[1]-3.65, 23.3+z), 0.9))
    if head == 'helmet':
        P.append(Prim('sphere', 'helmet', (0, 0.9, 25.0+z), 4.3, clip=[((0, 0, 1), 25.1+z)]))
        P.append(Prim('ellip', 'helmet', (0, 0.5, 25.15+z), (4.6, 4.6, 0.5)))
        P.append(Prim('box', 'strap', (0, -0.2, 22.6+z), (3.95, 0.35, 0.3), 0.2))
    elif head == 'hair':
        P.append(Prim('sphere', 'hair', (0, 0.55, 24.5+z), 4.15, clip=[((0, 0, 1), 23.4+z)]))
        P.append(Prim('sphere', 'hair', (0, 0.9, 23.6+z), 4.0, clip=[((0, 1, 0), 0.6)]))
    elif head == 'cap':
        P.append(Prim('sphere', 'helmet', (0, 0.3, 24.6+z), 4.2, clip=[((0, 0, 1), 24.6+z)]))
        P.append(Prim('ellip', 'helmet', (0, -3.4, 24.8+z), (3.0, 2.4, 0.45)))
    elif head == 'long':
        P.append(Prim('sphere', 'hair', (0, 0.55, 24.5+z), 4.2, clip=[((0, 0, 1), 23.4+z)]))
        P.append(Prim('ellip', 'hair', (0, 1.6, 20.5+z), (4.0, 2.2, 4.4), clip=[((0, 1, 0), 0.4)]))
    ey = hc[1]-3.62
    FACE[:] = [0.0, ey, 23.8+z]
    return P, []

def zombie(frame, kind='walker'):
    swing, bob = walk(frame)
    swing *= 0.7
    P = []
    th = {'runner': 0.82, 'screamer': 0.84, 'hunter': 0.9, 'riot': 1.06, 'pz': 0.88}.get(kind, 1.0)
    if kind == 'runner': swing /= 0.7
    legs(P, swing, mats=('pants', 'shoe'), drag=0.8 if kind == 'walker' else 0.0, r=1.7*th, hip=9.0 if kind == 'hunter' else 10.5, spread=2.6 if kind == 'hunter' else 2.0)
    z = bob
    lean = {'runner': -2.2, 'hunter': -3.4, 'screamer': -0.4, 'pz': -1.0}.get(kind, -1.2)
    atk = frame == 5
    if atk: lean -= 2.0
    if kind == 'bloater':
        P.append(Prim('ellip', 'pants', (0, 0, 10.9+z), (4.2, 3.0, 2.2)))
        P.append(Prim('ellip', 'belly', (0, -1.6, 14.4+z), (7.2, 6.2, 6.6)))
        P.append(Prim('ellip', 'shirt', (0, 1.2, 17.3+z), (5.4, 3.6, 3.3)))
    else:
        P.append(Prim('ellip', 'pants', (0, 0, 10.9+z), (3.7*th, 2.5*th, 1.9)))
        P.append(Prim('ellip', 'shirt', (0, lean*0.6, 15.8+z), (4.3*th, 2.9*th, 4.9)))
        if kind == 'riot': P.append(Prim('ellip', 'vest', (0, lean*0.6-0.2, 16.3+z), (4.75, 3.3, 3.5)))
        if kind == 'pz': P.append(Prim('ellip', 'shirt', (0, lean*0.4, 10.6+z), (4.6, 3.2, 4.4)))
    sh = 4.3*th if kind != 'bloater' else 6.2
    sR, sL = (sh, lean, 18.6+z), (-sh, lean, 18.6+z)
    P.append(Prim('sphere', 'shirt', sR, 1.85*th)); P.append(Prim('sphere', 'shirt', sL, 1.85*th))
    # arms reaching forward, slightly uneven
    sw = 0.6*swing
    for side, s in ((1, sR), (-1, sL)):
        el = (side*sh*0.92, lean-3.9-side*sw, 16.9+z-0.15*side)
        ha = (side*2.6, lean-7.9+side*sw*1.5, 15.9+z+0.15*side)
        if atk:
            el = (side*sh*0.95, lean-4.6, 19.0)
            ha = (side*2.2, lean-9.6, 20.0+0.3*side)
        if kind == 'screamer':
            el = (side*sh*1.05, lean+0.2, 14.8); ha = (side*sh*1.1, lean-0.6, 11.2)
            if atk: el = (side*(sh+3.0), lean, 18.0); ha = (side*(sh+6.0), lean-1.0, 19.5)
        if kind == 'pz' and atk: el = (side*sh, lean-4.0, 20.4); ha = (side*3.0, lean-8.0, 20.6)
        if kind == 'pz' and frame == 6: el = (side*(sh+2.0), lean+2.5, 18.5); ha = (side*(sh+3.5), lean+6.0, 21.0)
        if kind == 'pz' and frame == 7: el = (side*(sh-0.5), lean-5.0, 17.0); ha = (-side*2.6, lean-10.0, 15.5)
        P.append(Prim('capsule', 'shirt', s, el, 1.4*th))
        P.append(Prim('capsule', 'skin', el, ha, 1.2*th))
        P.append(Prim('sphere', 'skin', ha, 1.25*th))
        if kind in ('hunter', 'pz'):
            tip = (ha[0]+side*0.4, ha[1]-3.6, ha[2]-0.6)
            P.append(Prim('cone', 'claw', ha, tip, 0.8, 0.2))
            P.append(Prim('cone', 'claw', (ha[0]-side*0.8, ha[1], ha[2]), (tip[0]-side*1.2, tip[1]+0.4, tip[2]), 0.7, 0.2))
    hc = (0.5, lean-1.6, 25.0+z)
    HEAD_XY[:] = [hc[0], hc[1]]
    P.append(Prim('capsule', 'skin', (0, lean*0.7, 19.5+z), hc, 1.5*th))
    P.append(Prim('sphere', 'skin', hc, 3.8 if kind != 'bloater' else 3.4))
    if kind == 'walker':
        P.append(Prim('sphere', 'hair', (0.2, lean-0.6, 25.4+z), 3.85, clip=[((0, 0.75, 0.66), 0.75*(lean-0.6)+0.66*(25.4+z)+1.2)]))
    if kind == 'runner':
        P.append(Prim('sphere', 'hood', (0.5, lean-0.9, 25.4+z), 4.3, clip=[((0, 1, 0.25), lean-1.6+0.25*(25.4+z)-0.6)]))
    if kind == 'riot':
        P.append(Prim('sphere', 'helmet', (hc[0], hc[1]+0.6, hc[2]+0.6), 4.2, clip=[((0, 0, 1), hc[2]+0.9)]))
        P.append(Prim('ellip', 'visor', (hc[0], hc[1]-3.1, hc[2]+1.3), (3.3, 1.0, 0.7)))
    if kind == 'hunter':
        P.append(Prim('sphere', 'hood', (hc[0], hc[1]+0.9, hc[2]+0.5), 4.2, clip=[((0, 1, 0), hc[1]-0.8), ((0, 0, 1), hc[2]-1.5)]))
        P.append(Prim('sphere', 'hood', (hc[0], hc[1]+0.4, hc[2]+0.9), 4.0, clip=[((0, 0, 1), hc[2]+1.6)]))
    if kind == 'screamer':
        P.append(Prim('sphere', 'hair', (hc[0], hc[1]+0.8, hc[2]+0.4), 4.0, clip=[((0, 1, 0.2), hc[1]-0.6+0.2*hc[2])]))
        P.append(Prim('ellip', 'hair', (hc[0], hc[1]+1.8, hc[2]-4.0), (3.6, 1.8, 4.6), clip=[((0, 1, 0), hc[1]+0.4)]))
    if kind == 'spitter':
        P.append(Prim('sphere', 'sac', (0.4, lean-3.6, 19.6+z), 2.5))
        P.append(Prim('sphere', 'sac', (-1.6, lean-2.0, 20.0+z), 1.6))
    ey = hc[1]-3.5
    FACE[:] = [hc[0], ey-0.05, hc[2]+0.1]
    if kind in ('walker', 'runner', 'spitter', 'bloater', 'riot', 'hunter', 'pz', 'screamer'): return P, []
    if kind == 'screamer':
        return P, [('zeye', (hc[0]-1.4, ey, hc[2]+0.6), 0), ('zeye', (hc[0]+1.4, ey, hc[2]+0.6), 0)]+[('mouth', (hc[0]+dx, ey+0.2, hc[2]+dz), 0) for dx in (-0.8, 0, 0.8) for dz in (-1.0, -1.7, -2.4)]
    stamps = [('zeye', (hc[0]-1.4, ey, hc[2]+0.2), 0), ('zeye', (hc[0]+1.4, ey, hc[2]+0.2), 0), ('zeye', (hc[0]-1.4, ey, hc[2]-0.45), 0),
              ('mouth', (hc[0], ey+0.1, hc[2]-1.6), 0), ('mouth', (hc[0]+0.9, ey+0.2, hc[2]-1.5), 0)]
    return P, stamps

def brute(frame):
    swing, bob = walk(frame); swing *= 0.6
    atk = frame == 5; wind = frame == 6; slam = frame == 7
    P = []
    legs(P, swing, mats=('pants', 'shoe'), hip=11.5, spread=2.9, r=2.4, stride=3.0)
    z = bob
    P.append(Prim('ellip', 'pants', (0, 0, 12.0+z), (5.0, 3.3, 2.3)))
    P.append(Prim('ellip', 'skin', (0, -0.6, 17.5+z), (6.2, 3.9, 5.6)))
    P.append(Prim('ellip', 'pants', (0, -0.3, 13.6+z), (5.4, 3.6, 1.8)))
    P.append(Prim('ellip', 'skin', (0, -1.2, 21.0+z), (7.2, 3.8, 3.0)))   # massive shoulders
    for side in (-1, 1):
        sh = (side*7.0, -0.8, 21.0+z)
        el = (side*7.8, -1.5+side*swing, 15.5+z)
        ha = (side*7.0, -4.0+side*swing*2, 11.5+z)
        if atk:
            el = (side*7.4, -3.5, 26.5)
            ha = (side*3.0, -7.0, 30.5)
        if wind:
            el = (side*8.6, 3.5, 22.0)
            ha = (side*6.0, 6.5, 27.5)
        if slam:
            el = (side*6.8, -6.5, 13.5)
            ha = (side*2.4, -9.5, 4.0)
        P.append(Prim('cone', 'skin', sh, el, 2.6, 2.2))
        P.append(Prim('cone', 'skin', el, ha, 2.2, 2.0))
        P.append(Prim('sphere', 'skin', ha, 2.3))
    P.append(Prim('ellip', 'strap', (0, -0.5, 18.5+z), (6.35, 4.05, 0.7)))
    hc = (0, -4.6, 24.6+z)
    P.append(Prim('sphere', 'skin', hc, 3.8))
    P.append(Prim('ellip', 'skin', (0, -7.6, 23.4+z), (2.2, 1.2, 1.4)))
    ey = hc[1]-3.55
    stamps = [('zeye', (-1.3, ey, hc[2]+0.3), 0), ('zeye', (1.3, ey, hc[2]+0.3), 0), ('mouth', (0, ey+0.1, hc[2]-1.5), 0), ('mouth', (-0.8, ey+0.1, hc[2]-1.5), 0)]
    return P, stamps

def lying(model_fn, *a, **kw):
    """returns prims of a body lying on its back (rotated about X), for corpses and downed units"""
    P, stamps = model_fn(*a, **kw)
    return P, stamps


def crawler(frame):
    swing, bob = walk(frame); atk = frame == 5
    P = [Prim('ellip', 'shirt', (0, 1.0, 3.0), (4.0, 5.8, 2.6)), Prim('ellip', 'pants', (0, 6.2, 2.4), (3.4, 2.4, 2.0)),
         Prim('ellip', 'blood', (0, 8.2, 2.1), (2.6, 1.0, 1.6))]
    hc = (0.3, -5.6, 4.8+(2.4 if atk else 0))
    P.append(Prim('capsule', 'skin', (0, -2.5, 3.6), hc, 1.6)); P.append(Prim('sphere', 'skin', hc, 3.7))
    P.append(Prim('sphere', 'hair', (0.3, -4.6, 6.0+(2.4 if atk else 0)), 3.6, clip=[((0, 0.8, 0.6), -4.6*0.8+0.6*(6.0+(2.4 if atk else 0))+0.6)]))
    for side in (-1, 1):
        s = swing*side
        sh = (side*3.8, -2.2, 3.8)
        ha = (side*4.4, -10.0+s*2.6, 1.3) if not atk else (side*3.0, -10.5, 6.5)
        el = (side*5.4, (sh[1]+ha[1])/2, 3.8 if not atk else 6.0)
        P.append(Prim('capsule', 'shirt', sh, el, 1.4)); P.append(Prim('capsule', 'skin', el, ha, 1.2)); P.append(Prim('sphere', 'skin', ha, 1.3))
    ey = hc[1]-3.4
    return P, [('zeye', (hc[0]-1.4, ey, hc[2]+0.4), 0), ('zeye', (hc[0]+1.4, ey, hc[2]+0.4), 0), ('mouth', (hc[0], ey+0.1, hc[2]-1.4), 0)]

def matriarch(frame):
    swing, bob = walk(frame); swing *= 0.5; atk = frame == 5; wind = frame == 6; strike = frame == 7; z = bob
    P = []
    for side in (-1, 1): P.append(Prim('capsule', 'skin', (side*5.0, 0, 6.0), (side*5.6, -swing*side*2.0, 1.6), 2.7))
    P.append(Prim('ellip', 'belly', (0, 0.6, 12.0+z), (11.0, 10.0, 10.5)))
    P.append(Prim('ellip', 'skin', (0, -1.6, 21.5+z), (7.6, 5.6, 6.0)))
    for x, y, zz, r in ((-6.5, 5.5, 17, 3.0), (5.5, 6.0, 19, 2.7), (0, 8.4, 14, 3.3), (7.5, 2.0, 11, 2.4), (-8.0, 1.0, 9, 2.2)):
        P.append(Prim('sphere', 'sac', (x, y, zz+z), r))
    hc = (0, -5.8+(1.5 if wind else -2.0 if strike else 0), 27.6+z+(1.6 if atk else 2.2 if wind else -1.5 if strike else 0)); P.append(Prim('sphere', 'skin', hc, 3.7))
    for side in (-1, 1):
        for i in range(2):
            sh = (side*(6.6-i), -2.0-i, 22.5-i*3.5+z)
            mid = (side*(10.5+i), -6.0+swing*side*1.5, 15.0-i*3.0+(5 if atk else 0))
            tip = (side*(9.0+i*2), -11.5-(3 if atk else 0), 7.0-i*2+(9 if atk else 0))
            if wind: mid = (side*(11.5+i), 1.0+i, 22.0-i*2); tip = (side*(9.0+i*3), 6.0+i*2, 29.0-i*3)
            if strike: mid = (side*(8.0+i), -11.0, 12.0-i*2); tip = (side*(3.0+i*2.5), -19.0+i, 2.5)
            P.append(Prim('cone', 'skin', sh, mid, 2.0, 1.4)); P.append(Prim('cone', 'skin', mid, tip, 1.4, 0.6))
    ey = hc[1]-3.5
    return P, [('zeye', (-1.4, ey, hc[2]+0.4), 0), ('zeye', (1.4, ey, hc[2]+0.4), 0)]+[('mouth', (dx, ey+0.1, hc[2]-1.5), 0) for dx in (-0.7, 0, 0.7)]

def juggernaut(frame):
    P, st = brute(frame); swing, bob = walk(frame); z = bob
    P.append(Prim('ellip', 'metal', (0, -1.2, 21.8+z), (7.7, 4.3, 2.4)))
    P.append(Prim('ellip', 'metal', (0, -1.0, 16.8+z), (6.6, 4.35, 3.0)))
    P.append(Prim('sphere', 'metal', (0, -4.4, 25.0+z), 4.1, clip=[((0, 0, 1), 24.9+z)]))
    for side in (-1, 1):
        P.append(Prim('sphere', 'metal', (side*7.6, -0.8, 22.4+z), 2.6))
        P.append(Prim('cone', 'chain', (side*7.6, -0.8, 24.4+z), (side*8.2, -0.8, 27.0+z), 0.9, 0.15))
    return P, st


def weapon_prims(shape):
    """Weapon geometry for the current pose, built along the stock->muzzle axis captured by soldier()."""
    S, SB, M, MAG, hR, hL = [np.array(v, float) for v in WEAP_AXIS]
    d = M-S; d /= np.linalg.norm(d)
    side = np.cross(d, [0, 0, 1.0]); side /= (np.linalg.norm(side)+1e-9)
    up = np.cross(side, d)
    Pt = lambda t, u=0.0, s=0.0: tuple(S+d*t+up*u+side*s)
    P = []
    if shape == 'rifle':
        P += [Prim('capsule', 'wmetal', Pt(2.6, 0.1), Pt(14.0), 0.8), Prim('box', 'wmetal', tuple(MAG), (0.55, 0.8, 1.3), 0.3), Prim('capsule', 'wwood', Pt(0), Pt(2.6), 1.0)]
    elif shape == 'pistol':
        mid = (hR+hL)/2; P += [Prim('capsule', 'wmetal', tuple(mid), tuple(mid+d*4.2), 0.85), Prim('capsule', 'wmetal', tuple(mid), tuple(mid-up*1.8), 0.6)]
    elif shape == 'smg':
        P += [Prim('capsule', 'wmetal', Pt(3.0, 0.1), Pt(10.0), 1.0), Prim('capsule', 'wmetal', Pt(6.0, -0.6), Pt(6.0, -3.4), 0.6), Prim('capsule', 'wmetal', Pt(10.0), Pt(11.5), 0.5)]
    elif shape == 'shotgun':
        P += [Prim('capsule', 'wmetal', Pt(3.0, 0.4), Pt(14.5, 0.4), 0.85), Prim('capsule', 'wwood', Pt(7.0, -0.6), Pt(11.0, -0.6), 1.3), Prim('capsule', 'wwood', Pt(-0.5, -0.3), Pt(3.4), 1.45)]
    elif shape == 'sniper':
        P += [Prim('capsule', 'wmetal', Pt(2.4, 0.1), Pt(19.5), 0.62), Prim('capsule', 'wscope', Pt(3.5, 1.7), Pt(9.5, 1.7), 0.9), Prim('capsule', 'wwood', Pt(-0.5), Pt(3.4), 1.15)]
    elif shape == 'lmg':
        P += [Prim('capsule', 'wmetal', Pt(0.5, 0.2), Pt(12.0, 0.2), 1.55), Prim('box', 'wtube', Pt(5.5, -2.0), (1.5, 1.5, 1.6), 0.3), Prim('capsule', 'wmetal', Pt(12.0, 0.2), Pt(16.5, 0.2), 0.65),
              Prim('capsule', 'wmetal', Pt(13.0, -0.4, 0.8), Pt(14.5, -3.6, 1.8), 0.35), Prim('capsule', 'wmetal', Pt(13.0, -0.4, -0.8), Pt(14.5, -3.6, -1.8), 0.35)]
    elif shape == 'crossbow':
        P += [Prim('capsule', 'wwood', Pt(0), Pt(10.5), 0.95), Prim('cone', 'wwood', Pt(9.5, 0.2), Pt(7.5, 0.6, 6.5), 0.9, 0.35), Prim('cone', 'wwood', Pt(9.5, 0.2), Pt(7.5, 0.6, -6.5), 0.9, 0.35),
              Prim('capsule', 'wstring', Pt(7.5, 0.6, 6.5), Pt(4.0, 0.6), 0.25), Prim('capsule', 'wstring', Pt(7.5, 0.6, -6.5), Pt(4.0, 0.6), 0.25), Prim('capsule', 'wtip', Pt(4.0, 1.1), Pt(12.0, 1.1), 0.3)]
    elif shape == 'launcher':
        P += [Prim('capsule', 'wtube', Pt(0.5, 0.5), Pt(12.0, 0.5), 1.95), Prim('sphere', 'wtube', Pt(4.5, -1.2), 2.3), Prim('capsule', 'wmetal', Pt(11.5, 0.5), Pt(13.2, 0.5), 1.4)]
    elif shape == 'flamer':
        P += [Prim('capsule', 'wmetal', Pt(2.0, 0.1), Pt(12.0, 0.1), 0.7), Prim('sphere', 'wtip', Pt(12.6, 0.1), 0.8), Prim('capsule', 'wmetal', Pt(5.0, -0.8), Pt(5.0, -2.2), 0.55)]
        bz = WEAP_AXIS[0][2]
        for sx in (-1.5, 1.5): P.append(Prim('capsule', 'wtank', (sx, 3.9, bz-4.5), (sx, 3.9, bz+1.8), 1.45))
        P.append(Prim('capsule', 'wstring', (1.5, 3.2, bz-3.0), Pt(3.0, -0.6), 0.35))
    return P
