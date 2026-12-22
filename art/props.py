"""Prop models (same renderer and light as the characters)."""
import math
from render import Prim

def frac(x): return x-math.floor(x)
def hsh(*v):
    s = math.sin(v[0]*12.9898+v[1]*78.233+(v[2] if len(v) > 2 else 0)*37.719)*43758.5453
    return frac(s)

def car():
    P = [Prim('box', 'trim', (0, 0, 2.6), (6.8, 13.9, 1.1), 0.9),
         Prim('box', 'paint', (0, 0, 3.7), (6.6, 13.6, 1.8), 1.4),
         Prim('box', 'glass', (0, 0.8, 7.0), (5.6, 6.6, 2.2), 1.2),
         Prim('box', 'paint', (0, 1.0, 9.0), (5.4, 4.6, 0.6), 0.5),
         Prim('box', 'paint', (0, 0.8, 7.0), (5.75, 0.5, 2.0), 0.2),
         Prim('box', 'chrome', (0, -14.0, 2.8), (6.0, 0.6, 0.8), 0.4),
         Prim('box', 'chrome', (0, 14.0, 2.8), (6.0, 0.6, 0.8), 0.4)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.append(Prim('cylx', 'tire', (sx*6.5, sy*8.6, 2.5), 2.6, 0.95))
        P.append(Prim('sphere', 'light', (sx*4.6, -13.6, 4.2), 0.95))
        P.append(Prim('sphere', 'tail', (sx*4.9, 13.6, 4.2), 0.85))
    return P

def car_matmap(name, pm, n):
    if name == 'tire' and abs(n[0]) > 0.6:
        cy = 8.6 if pm[1] > 0 else -8.6
        if math.hypot(pm[1]-cy, pm[2]-2.5) < 1.25: return 'chrome'
    if name == 'paint' and abs(n[0]) > 0.7 and abs(pm[1]+1.0) < 0.9 and abs(pm[2]-4.3) < 0.5: return 'chrome'
    if name == 'paint':
        h = hsh(math.floor(pm[0]/1.6), math.floor(pm[1]/1.6), math.floor(pm[2]/1.6))
        if h > 0.965: return 'rust'
        # hood seam / door lines
        if abs(n[2]) < 0.6 and abs(pm[1]-1.5) < 0.35: return 'paintd'
        if n[2] > 0.7 and (abs(pm[1]+6.0) < 0.4 or abs(pm[1]-8.2) < 0.4): return 'paintd'
        if n[2] > 0.7 and abs(pm[0]) < 0.35 and pm[1] < -7: return 'paintd'
    if name == 'glass':
        if frac((pm[0]+pm[1]+pm[2])*0.17) < 0.14: return 'glassl'
    return name

def crate(sz=6.4, h=5.0):
    return [Prim('box', 'wood', (0, 0, h), (sz, sz, h), 0.45)]
def crate_matmap(name, pm, n, sz=6.4, h=5.0):
    if name != 'wood': return name
    edge = max(abs(pm[0])-(sz-1.4), abs(pm[1])-(sz-1.4) if abs(n[1]) < 0.7 else -9, abs(pm[2]-h)-(h-1.4) if abs(n[2]) < 0.7 else -9)
    if n[2] > 0.7:
        if abs(pm[0]) > sz-1.3 or abs(pm[1]) > sz-1.3: return 'woodl'
        if frac(pm[0]/3.0+0.5) < 0.16: return 'woodd'
        return name
    if abs(n[1]) > 0.7:
        if abs(pm[0]) > sz-1.3 or abs(pm[2]-h) > h-1.3: return 'woodl'
        if abs(pm[0]-(pm[2]-h)*sz/h) < 1.0: return 'woodl'
        return name
    if abs(n[0]) > 0.7:
        if abs(pm[1]) > sz-1.3 or abs(pm[2]-h) > h-1.3: return 'woodl'
    return name

def cache():
    return [Prim('box', 'olive', (0, 0, 4.2), (6.6, 4.6, 4.2), 0.6),
            Prim('box', 'olived', (0, 0, 8.6), (6.9, 4.9, 0.5), 0.3),
            Prim('box', 'metal', (-7.0, 0, 5.0), (0.5, 1.6, 0.6), 0.2), Prim('box', 'metal', (7.0, 0, 5.0), (0.5, 1.6, 0.6), 0.2)]
def cache_matmap(name, pm, n):
    if name in ('olive', 'olived') and abs(pm[0]) < 1.4 and (n[2] > 0.6 or n[1] < -0.6): return 'yellow'
    if name == 'olive' and n[1] < -0.6 and abs(pm[0]+3.8) < 1.6 and abs(pm[2]-4.4) < 1.2: return 'stencil'
    return name

def barrel():
    return [Prim('cyl', 'drum', (0, 0, 6.0), 4.6, 6.0, 0.7)]
def barrel_matmap(name, pm, n):
    if name != 'drum': return name
    if n[2] > 0.8:
        r = math.hypot(pm[0], pm[1])
        if 3.3 < r < 3.9: return 'drumd'
        if abs(pm[0]-1.8) < 0.7 and abs(pm[1]-1.4) < 0.7: return 'drumd'
        return name
    if abs(pm[2]-3.6) < 0.45 or abs(pm[2]-8.4) < 0.45: return 'drumd'
    if hsh(math.floor(pm[0]*1.2), math.floor(pm[1]*1.2), math.floor(pm[2]*1.2)) > 0.88: return 'rust'
    return name

def tire_matmap(name, pm, n):
    if name == 'tire' and n[2] > 0.5 and math.hypot(pm[0], pm[1]) < 3.4: return 'hole'
    if name == 'tire' and abs(n[2]) < 0.5 and frac(math.atan2(pm[1], pm[0])*3) < 0.25: return 'tread'
    return name

def tires():
    return [Prim('torus', 'tire', (0.3, 0.2, 1.5), 4.1, 1.5), Prim('torus', 'tire', (-0.3, -0.1, 4.4), 4.1, 1.5),
            Prim('torus', 'tire', (0.2, 0.3, 7.3), 4.1, 1.5)]

def sandbags():
    P = []
    for i, x in enumerate((-5.6, 0, 5.6)):
        P.append(Prim('ellip', 'bag', (x, -0.4, 1.9), (3.3, 2.9, 1.9)))
    for x in (-2.8, 2.8):
        P.append(Prim('ellip', 'bag', (x, 0.4, 5.2), (3.2, 2.7, 1.8)))
    P.append(Prim('ellip', 'bag', (-5.4, 1.2, 5.0), (2.0, 2.4, 1.6)))
    return P
def bag_matmap(name, pm, n):
    if name == 'bag':
        if n[2] > 0.2 and (frac(pm[0]/5.6+0.5) < 0.09 or frac(pm[0]/5.6) < 0.09): return 'bagd'
        if abs(n[1]) > 0.6 and abs(frac(pm[0]/2.8)-0.5) < 0.06: return 'bagd'
    return name

def dumpster():
    return [Prim('box', 'dump', (0, 0, 5.4), (7.2, 5.6, 4.9), 0.6),
            Prim('box', 'dumpd', (0, 0.4, 10.6), (7.5, 5.9, 0.5), 0.3),
            Prim('cylx', 'tire', (-5.5, -4.6, 0.9), 0.9, 0.6), Prim('cylx', 'tire', (5.5, -4.6, 0.9), 0.9, 0.6)]
def dump_matmap(name, pm, n):
    if name == 'dump':
        if abs(n[1]) > 0.7 and frac(pm[0]/3.6+0.5) < 0.18: return 'dumpd'
        if hsh(math.floor(pm[0]), math.floor(pm[1]), math.floor(pm[2])) > 0.9: return 'rust'
    if name == 'dumpd' and n[2] > 0.7 and abs(pm[1]-0.4) < 0.4: return 'dump'
    return name

def desk():
    P = [Prim('box', 'wood2', (0, 0, 6.6), (6.8, 4.4, 0.7), 0.3)]
    for sx in (-1, 1):
        P.append(Prim('box', 'wood2', (sx*5.8, 0, 3.0), (0.8, 3.8, 3.0), 0.2))
    P.append(Prim('box', 'paper', (-2.4, -0.6, 7.45), (1.6, 1.2, 0.15)))
    P.append(Prim('box', 'paper', (-1.6, 0.5, 7.5), (1.4, 1.0, 0.15)))
    P.append(Prim('box', 'metal', (3.0, 0.4, 8.2), (1.6, 1.2, 0.9), 0.3))
    return P

def couch():
    return [Prim('box', 'fabric', (0, 0.6, 3.2), (7.0, 4.0, 2.2), 1.0),
            Prim('box', 'fabric', (0, 3.6, 6.4), (7.0, 1.4, 3.8), 1.0),
            Prim('box', 'fabricd', (-6.6, 0.6, 5.0), (1.2, 4.0, 2.4), 0.9),
            Prim('box', 'fabricd', (6.6, 0.6, 5.0), (1.2, 4.0, 2.4), 0.9),
            Prim('box', 'fabricl', (-3.2, -0.2, 5.3), (2.9, 3.0, 0.7), 0.6),
            Prim('box', 'fabricl', (3.2, -0.2, 5.3), (2.9, 3.0, 0.7), 0.6)]

def cabinet():
    return [Prim('box', 'metal2', (0, 0, 7.0), (4.4, 3.8, 7.0), 0.4)]
def cab_matmap(name, pm, n):
    if name == 'metal2' and n[1] < -0.7:
        if abs(frac(pm[2]/4.6)-0.5) < 0.07: return 'metal2d'
        if abs(pm[0]) < 1.2 and abs(frac(pm[2]/4.6)-0.8) < 0.08: return 'chrome'
    return name

def bush(seed=0):
    P = []
    pts = [(0, 0, 5.0, 5.0), (-3.6, -1.5, 3.8, 3.6), (3.8, -1.0, 4.0, 3.8), (0.8, 2.6, 7.0, 3.8), (-2.0, 1.8, 7.6, 3.0), (2.4, -2.6, 2.8, 2.8)]
    for x, y, z, r in pts:
        P.append(Prim('sphere', 'leaf', (x, y, z), r))
    return P
def leaf_matmap(name, pm, n):
    if name != 'leaf': return name
    h = hsh(math.floor(pm[0]*0.9), math.floor(pm[1]*0.9), math.floor(pm[2]*0.9))
    if h > 0.82: return 'leafl'
    if h < 0.14: return 'leafd'
    return name

def deadtree():
    P = [Prim('cone', 'bark', (0, 0, 0), (0.4, 0.2, 13), 1.8, 0.9)]
    for a, z, L in ((0.3, 7, 6), (2.4, 9, 5), (4.2, 11, 4.5), (5.5, 6, 4)):
        P.append(Prim('cone', 'bark', (0.3*math.cos(a), 0.3*math.sin(a), z), (L*math.cos(a), L*math.sin(a), z+3.5), 0.8, 0.35))
    return P

# ---------- new props for the expanded maps ----------
def container():
    return [Prim('box', 'cont', (0, 0, 8.0), (6.8, 14.4, 8.0), 0.4)]
def cont_matmap(name, pm, n):
    if name != 'cont': return name
    side = abs(abs(pm[0])-6.8) < 0.7 and pm[2] < 15.4
    end = abs(abs(pm[1])-14.4) < 0.7 and pm[2] < 15.4
    if side and frac(pm[1]/2.0) < 0.35: return 'contd'
    if end and (abs(pm[0]) < 0.45 or frac(pm[0]/2.6) < 0.2): return 'contd'
    if not side and not end and frac(pm[1]/3.0) < 0.12: return 'contd'
    if hsh(math.floor(pm[0]*0.8), math.floor(pm[1]*0.8), math.floor(pm[2]*0.8)) > 0.93: return 'rust'
    return name

def fence():
    P = [Prim('cyl', 'post', (-7.0, 0, 5.0), 0.9, 5.0), Prim('cyl', 'post', (7.0, 0, 5.0), 0.9, 5.0)]
    for z in (3.2, 7.4):
        P.append(Prim('box', 'plank', (0, -0.2, z), (8.0, 0.5, 1.3), 0.2))
    return P

def jersey():
    return [Prim('box', 'concb', (0, 0, 2.0), (7.6, 3.4, 2.0), 0.6), Prim('box', 'concb', (0, 0, 5.4), (7.4, 1.6, 2.0), 0.6)]
def jersey_matmap(name, pm, n):
    if name == 'concb' and abs(n[1]) > 0.6 and abs(pm[2]-4.0) < 0.6 and frac(pm[0]/4) < 0.5: return 'stripe'
    return name

def bench():
    P = [Prim('box', 'wood', (0, 0.4, 4.0), (7.0, 2.4, 0.5), 0.2), Prim('box', 'wood', (0, 2.6, 7.0), (7.0, 0.4, 1.8), 0.2)]
    for sx in (-5.6, 5.6):
        P.append(Prim('box', 'iron', (sx, 0.8, 2.0), (0.5, 2.0, 2.0), 0.2))
    return P

def bed():
    return [Prim('box', 'iron', (0, 0, 3.0), (5.2, 7.6, 0.6), 0.2),
            Prim('box', 'sheet', (0, 0.6, 4.4), (4.8, 6.6, 1.0), 0.8),
            Prim('box', 'pillow', (0, 5.6, 5.6), (3.6, 1.6, 0.8), 0.7),
            Prim('box', 'iron', (0, -7.8, 4.6), (5.2, 0.4, 2.2), 0.2)]

def grave():
    return [Prim('box', 'stone', (0, 0, 5.0), (4.2, 1.6, 5.0), 1.6), Prim('box', 'stone', (0, 0.2, 0.6), (5.0, 2.6, 0.6), 0.2)]
def grave_matmap(name, pm, n):
    if name == 'stone' and n[1] < -0.7 and (abs(pm[0]) < 0.5 and 3.5 < pm[2] < 8.5 or abs(pm[2]-7.0) < 0.5 and abs(pm[0]) < 2.0): return 'stoned'
    if name == 'stone' and hsh(math.floor(pm[0]*1.4), math.floor(pm[1]*1.4), math.floor(pm[2]*1.4)) > 0.9: return 'moss'
    return name

def tree():
    P = [Prim('cone', 'bark', (0, 0, 0), (0, 0.3, 10), 1.8, 1.2)]
    for x, y, z, r in ((0, 0, 14, 6.6), (-4, -1, 12, 4.6), (4, 1, 12.5, 4.8), (1, 3, 17, 4.8), (-2, -3, 16, 4.0)):
        P.append(Prim('sphere', 'leaf', (x, y, z), r))
    return P

def rig():
    P = [Prim('box', 'armor', (0, 2.5, 6.6), (7.0, 12.0, 4.4), 1.4),
         Prim('box', 'armor', (0, -9.6, 7.6), (6.6, 4.6, 5.4), 1.4),
         Prim('box', 'glass', (0, -14.0, 9.6), (5.0, 0.5, 1.5), 0.3),
         Prim('box', 'plate', (7.2, 2.5, 6.4), (0.6, 10.5, 3.2), 0.3), Prim('box', 'plate', (-7.2, 2.5, 6.4), (0.6, 10.5, 3.2), 0.3),
         Prim('box', 'ram', (0, -15.0, 3.4), (7.6, 1.0, 2.0), 0.4),
         Prim('cyl', 'metal', (0, 4.0, 12.4), 3.3, 1.4, 0.4),
         Prim('capsule', 'metal', (0, 2.0, 13.0), (0, -7.0, 13.2), 0.75),
         Prim('torus', 'tire', (0, 15.0, 7.0), 2.2, 0.9)]
    for sx in (-1, 1):
        for sy in (-8.8, 8.0):
            P.append(Prim('cylx', 'tire', (sx*6.8, sy, 3.0), 3.0, 1.2))
    return P
def rig_matmap(name, pm, n):
    if name == 'ram' and frac((pm[0]+pm[2])/2.4) < 0.5: return 'stripe'
    if name == 'armor' and abs(n[0]) > 0.6 and abs(pm[2]-8.6) < 0.7 and pm[1] < -6: return 'glass'
    if name == 'armor' and n[2] > 0.7 and abs(pm[0]) < 2.2 and -1 < pm[1] < 1.5: return 'star'
    if name == 'armor' and hsh(math.floor(pm[0]), math.floor(pm[1]), math.floor(pm[2])) > 0.95: return 'rust'
    return name

def nest(pulse=0):
    P = []
    for x, y, z, r in ((0, 0, 3.5, 6.0), (-4.5, 2, 2.5, 4.0), (4.5, 1.5, 2.6, 4.2), (1, -3.5, 3.0, 4.0), (-1.5, 3.5, 6.5, 3.6), (2, 1, 8.0, 3.2)):
        P.append(Prim('sphere', 'flesh', (x, y, z), r))
    for x, y, z, r in ((-3.5, -2.5, 5.5, 1.8), (3.6, -1.8, 6.0, 1.6), (0.5, 2.5, 10.0, 1.7), (-5.5, 1.5, 4.0, 1.4)):
        P.append(Prim('sphere', 'sac', (x, y, z), r*(1.25 if pulse else 1.0)))
    for a in range(5):
        an = a*1.25
        P.append(Prim('cone', 'flesh', (math.cos(an)*4, math.sin(an)*4, 1.5), (math.cos(an)*9.5, math.sin(an)*9.5, 0.4), 1.4, 0.3))
    return P
def nest_matmap(name, pm, n):
    if name == 'flesh':
        h = math.sin(pm[0]*2.1+pm[2]*1.7)*math.sin(pm[1]*2.3-pm[2]*1.3)
        if h > 0.75: return 'vein'
        if h < -0.8: return 'fleshd'
    return name
