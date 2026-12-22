"""Interior and site props for location-specific maps. Model faces -Y (toward the viewer); 1 tile = 16 units."""
import math
from render import Prim

def frac(x): return x-math.floor(x)
def hsh(*v):
    h = 0.0
    for i, a in enumerate(v): h += math.sin(a*12.9898+i*78.233)*43758.5453
    return frac(h)

def bookshelf():
    P = [Prim('box', 'wood', (0, 0.6, 8.0), (7.8, 2.6, 8.0), 0.3)]
    P.append(Prim('box', 'books', (0, -1.6, 8.0), (7.0, 0.6, 7.0), 0.0))
    return P
def book_matmap(name, pm, n):
    if name == 'books':
        row = math.floor((pm[2]-1.0)/3.5)
        if frac((pm[2]-1.0)/3.5) > 0.86: return 'wood'                       # shelf boards
        k = hsh(math.floor(pm[0]*1.4), row)
        return ['bookr', 'bookb', 'bookg', 'booky', 'bookr', 'bookb', 'wood'][int(k*7)]
    return name

def shelf():   # store gondola with goods on both faces
    P = [Prim('box', 'metal', (0, 0, 0.8), (7.8, 3.2, 0.8), 0.2), Prim('box', 'metal', (0, 0, 6.5), (7.6, 0.5, 6.0), 0.1)]
    for z in (3.2, 7.0, 10.8): P.append(Prim('box', 'metal', (0, 0, z-0.8), (7.8, 3.0, 0.25), 0.1))
    for z in (3.2, 7.0, 10.8):
        for sy in (-1, 1): P.append(Prim('box', 'goods', (0, sy*1.8, z+0.6), (7.4, 1.1, 1.2), 0.2))
    return P
def goods_matmap(name, pm, n):
    if name == 'goods':
        k = hsh(math.floor(pm[0]/1.6), math.floor(pm[2]/3.8), 1 if pm[1] > 0 else 0)
        return ['gred', 'gyel', 'gblu', 'ggrn', 'gwht', 'gred', 'gora'][int(k*7)]
    return name

def pew():
    return [Prim('box', 'wood', (0, -0.6, 3.6), (7.8, 2.2, 0.55), 0.3), Prim('box', 'wood', (0, 1.6, 6.4), (7.8, 0.5, 3.2), 0.3),
            Prim('box', 'woodd', (-7.2, -0.6, 1.8), (0.5, 2.0, 1.8), 0.1), Prim('box', 'woodd', (7.2, -0.6, 1.8), (0.5, 2.0, 1.8), 0.1)]

def altar():
    return [Prim('box', 'stone', (0, 0, 3.6), (6.0, 3.0, 3.6), 0.3), Prim('box', 'cloth', (0, -0.1, 7.3), (6.4, 3.2, 0.3), 0.15),
            Prim('box', 'runner', (0, -3.1, 5.6), (1.4, 0.2, 1.8), 0.1),
            Prim('capsule', 'candle', (-3.8, 0, 7.6), (-3.8, 0, 10.0), 0.45), Prim('capsule', 'candle', (3.8, 0, 7.6), (3.8, 0, 10.0), 0.45),
            Prim('sphere', 'flame', (-3.8, 0, 10.6), 0.55), Prim('sphere', 'flame', (3.8, 0, 10.6), 0.55),
            Prim('box', 'gold', (0, 0.8, 8.8), (0.4, 0.3, 1.8), 0.1), Prim('box', 'gold', (0, 0.8, 9.8), (1.2, 0.3, 0.35), 0.1)]

def lockers():
    return [Prim('box', 'locker', (0, 0.4, 7.6), (7.8, 2.6, 7.6), 0.2)]
def locker_matmap(name, pm, n):
    if name == 'locker' and n[1] < -0.6:
        if frac((pm[0]+7.8)/3.9) < 0.08: return 'lockerd'
        if 11.5 < pm[2] < 12.4 and frac((pm[0]+7.8)/1.0) < 0.5: return 'lockerd'
        if 7.0 < pm[2] < 8.0 and abs(frac((pm[0]+7.8)/3.9)-0.8) < 0.07: return 'chrome'
    return name

def schooldesk():
    return [Prim('box', 'wood', (0, -0.8, 6.0), (4.6, 2.6, 0.45), 0.2), Prim('box', 'metal', (0, -0.8, 3.0), (3.8, 1.8, 3.0), 0.0, ) if False else
            Prim('capsule', 'metal', (-3.6, -0.8, 0.2), (-3.6, -0.8, 5.6), 0.45), Prim('capsule', 'metal', (3.6, -0.8, 0.2), (3.6, -0.8, 5.6), 0.45),
            Prim('box', 'seat', (0, 3.2, 3.6), (3.0, 2.0, 0.45), 0.2), Prim('box', 'seat', (0, 4.9, 6.2), (3.0, 0.4, 2.2), 0.2),
            Prim('capsule', 'metal', (0, 3.2, 0.2), (0, 3.2, 3.2), 0.5), Prim('box', 'paper', (-1.2, -1.2, 6.6), (1.6, 1.1, 0.12))]

def counter():
    return [Prim('box', 'panel', (0, 0, 3.6), (7.8, 3.0, 3.6), 0.2), Prim('box', 'top', (0, -0.3, 7.4), (7.9, 3.4, 0.35), 0.2),
            Prim('box', 'metal', (2.6, 0.4, 8.6), (1.8, 1.4, 1.0), 0.3), Prim('box', 'paper', (-3.0, -0.4, 7.85), (1.6, 1.2, 0.12))]

def bars():
    P = [Prim('box', 'iron', (0, 0, 0.5), (7.8, 0.6, 0.5), 0.1), Prim('box', 'iron', (0, 0, 14.0), (7.8, 0.6, 0.6), 0.1)]
    for x in (-6.6, -4.0, -1.4, 1.2, 3.8, 6.4): P.append(Prim('capsule', 'iron', (x, 0, 0.5), (x, 0, 14.0), 0.42))
    return P

def tank():
    return [Prim('cyl', 'tank', (0, 0, 6.5), 7.0, 6.5, 0.4), Prim('ellip', 'tank', (0, 0, 13.0), (7.0, 7.0, 2.4)),
            Prim('cyl', 'tankd', (0, 0, 0.8), 7.3, 0.8, 0.2), Prim('box', 'iron', (5.6, -4.0, 7.0), (0.3, 0.4, 7.0)),
            Prim('box', 'iron', (4.0, -5.4, 7.0), (0.3, 0.4, 7.0))]
def tank_matmap(name, pm, n):
    if name == 'tank':
        if abs(frac(pm[2]/4.2)-0.5) < 0.05: return 'tankd'
        if hsh(math.floor(pm[0]*0.8), math.floor(pm[2]*0.6)) > 0.93: return 'rust'
    return name

def machine():
    P = [Prim('box', 'mach', (0, 0, 2.6), (7.8, 3.6, 2.6), 0.3), Prim('box', 'belt', (0, -0.4, 5.6), (7.8, 2.6, 0.5), 0.1)]
    for x in (-5.0, -1.0, 3.0): P.append(Prim('box', 'can', (x, -0.4, 6.8), (1.0, 1.0, 0.9), 0.4))
    P += [Prim('box', 'machd', (5.2, 2.6, 7.0), (2.4, 1.6, 2.6), 0.3), Prim('capsule', 'iron', (5.2, 2.6, 9.6), (5.2, 2.6, 13.5), 0.6),
          Prim('sphere', 'warn', (5.2, 0.9, 8.4), 0.5)]
    return P

def vending():
    return [Prim('box', 'vend', (0, 0.4, 7.0), (4.4, 3.2, 7.0), 0.3), Prim('box', 'vglass', (-0.9, -2.85, 8.4), (2.6, 0.12, 4.2), 0.1),
            Prim('box', 'vbtn', (3.0, -2.9, 8.8), (0.7, 0.12, 2.6), 0.05), Prim('box', 'machd', (-0.9, -2.9, 2.4), (2.6, 0.12, 0.8), 0.05)]
def vend_matmap(name, pm, n):
    if name == 'vglass':
        k = hsh(math.floor(pm[0]/1.3), math.floor(pm[2]/1.6))
        return ['gred', 'gyel', 'gblu', 'vglass', 'ggrn', 'gora'][int(k*6)]
    if name == 'vbtn' and frac(pm[2]/1.2) < 0.5: return 'warn'
    return name

def planter():
    P = [Prim('box', 'stone', (0, 0, 2.4), (6.4, 4.4, 2.4), 0.6), Prim('box', 'soil', (0, 0, 4.7), (5.6, 3.6, 0.3), 0.2)]
    for (x, y, z, r) in ((0, 0, 8.0, 3.6), (-2.6, -1.2, 6.6, 2.6), (2.8, -0.6, 6.8, 2.8), (0.6, 1.8, 10.0, 2.6)):
        P.append(Prim('sphere', 'leaf', (x, y, z), r))
    return P

def table():
    P = [Prim('cyl', 'top', (0, 0, 6.2), 4.6, 0.4, 0.2), Prim('capsule', 'metal', (0, 0, 0.4), (0, 0, 6.0), 0.6), Prim('cyl', 'metal', (0, 0, 0.3), 2.2, 0.3)]
    for a in (0.6, 2.2, 3.8, 5.4):
        x, y = math.cos(a)*5.8, math.sin(a)*4.6
        P.append(Prim('box', 'seat', (x, y, 3.4), (1.5, 1.5, 0.4), 0.3))
        P.append(Prim('capsule', 'metal', (x, y, 0.2), (x, y, 3.2), 0.35))
    P.append(Prim('box', 'paper', (-1.0, -0.6, 6.7), (1.8, 1.3, 0.15)))
    return P

def cart():
    return [Prim('box', 'wire', (0, 0, 5.8), (3.6, 5.0, 2.6), 0.3), Prim('capsule', 'metal', (0, 5.4, 8.4), (0, 5.4, 8.4), 0.1) if False else
            Prim('capsule', 'metal', (-3.4, 5.6, 8.6), (3.4, 5.6, 8.6), 0.4),
            Prim('capsule', 'metal', (-3.0, -4.0, 1.2), (-3.0, -4.0, 3.4), 0.3), Prim('capsule', 'metal', (3.0, -4.0, 1.2), (3.0, -4.0, 3.4), 0.3),
            Prim('capsule', 'metal', (-3.0, 4.0, 1.2), (-3.0, 4.0, 3.4), 0.3), Prim('capsule', 'metal', (3.0, 4.0, 1.2), (3.0, 4.0, 3.4), 0.3),
            Prim('sphere', 'tire', (-3.0, -4.0, 0.8), 0.8), Prim('sphere', 'tire', (3.0, -4.0, 0.8), 0.8), Prim('sphere', 'tire', (-3.0, 4.0, 0.8), 0.8), Prim('sphere', 'tire', (3.0, 4.0, 0.8), 0.8),
            Prim('box', 'goods', (-1.0, -1.0, 7.8), (1.4, 1.4, 1.2), 0.3)]
def cart_matmap(name, pm, n):
    if name == 'wire' and (frac(pm[0]/1.2) > 0.3 and frac(pm[1]/1.2) > 0.3 and frac(pm[2]/1.2) > 0.3): return 'wired'
    return goods_matmap(name, pm, n)

def slide():
    return [Prim('capsule', 'iron', (-5.0, 3.0, 0.2), (-5.0, 3.0, 12.0), 0.5), Prim('capsule', 'iron', (-2.0, 3.0, 0.2), (-2.0, 3.0, 12.0), 0.5),
            Prim('box', 'plast', (-3.5, 3.0, 12.0), (2.2, 1.6, 0.5), 0.3),
            Prim('box', 'plastb', (1.8, -0.6, 7.2), (2.0, 5.2, 0.5), 0.3, ) if False else Prim('capsule', 'plastb', (-1.6, 2.0, 12.0), (6.5, -4.5, 1.0), 1.6),
            Prim('capsule', 'iron', (-5.0, 3.0, 4.0), (-2.0, 3.0, 4.0), 0.3), Prim('capsule', 'iron', (-5.0, 3.0, 8.0), (-2.0, 3.0, 8.0), 0.3)]

def turret():
    P = [Prim('torus', 'bag', (0, 0, 1.6), 5.6, 1.7)]                                        # sandbag ring
    for a in range(0, 360, 45):
        r = math.radians(a+22); P.append(Prim('ellip', 'bag', (math.cos(r)*5.6, math.sin(r)*5.6, 3.6), (1.9, 1.9, 1.0)))
    P += [Prim('capsule', 'iron', (0, 0, 0.5), (0, 0, 6.5), 0.6),
          Prim('capsule', 'iron', (0, 0, 0.5), (-2.4, 1.6, 0.2), 0.35), Prim('capsule', 'iron', (0, 0, 0.5), (2.4, 1.6, 0.2), 0.35),
          Prim('box', 'gun', (0, -0.6, 7.4), (1.3, 3.0, 1.2), 0.3), Prim('capsule', 'gun', (0, -3.4, 7.6), (0, -9.5, 7.6), 0.55),
          Prim('box', 'ammo', (1.6, 0.2, 7.0), (0.9, 1.2, 0.9), 0.2), Prim('box', 'shield', (0, -2.6, 8.6), (2.6, 0.3, 2.0), 0.2)]
    return P
def flameturret():
    P = [Prim('box', 'plate', (0, 0, 1.2), (5.5, 5.5, 1.2), 0.6)]
    for sx in (-1.6, 1.6): P.append(Prim('capsule', 'tankr', (sx, 2.4, 2.4), (sx, 2.4, 9.0), 1.6))
    P += [Prim('capsule', 'iron', (0, 0.6, 2.4), (0, -0.6, 7.2), 0.7), Prim('capsule', 'gun', (0, -0.6, 7.2), (0, -8.0, 7.6), 0.75),
          Prim('sphere', 'pilot', (0, -8.4, 7.7), 0.75), Prim('capsule', 'hose', (1.6, 2.4, 8.6), (0.4, -0.6, 7.6), 0.35)]
    return P
def mine():
    return [Prim('cyl', 'mine', (0, 0, 0.7), 3.0, 0.7, 0.3), Prim('cyl', 'minet', (0, 0, 1.5), 1.2, 0.3, 0.1), Prim('sphere', 'led', (1.6, -1.2, 1.6), 0.45)]
