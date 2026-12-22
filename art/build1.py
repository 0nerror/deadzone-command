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

t0 = time.time()
# ---------- humans ----------
variants = {}   # (head, gear) -> looks
for li, head in enumerate(LOOK_HEAD):
    variants.setdefault((head, 'rifle'), []).append(li)
    if li >= 5: variants.setdefault((head, 'none'), []).append(li)
for (head, gear), looks in variants.items():
    for d in range(8):
        for f in range(8 if gear == 'rifle' else 5):
            nm, lv, ol, ax, ay = render_buffers(models.soldier, (f, 'hands' if gear == 'rifle' else gear, head, gear == 'rifle'), dir_R(d))
            for li in looks:
                img = colorize(nm, lv, ol, LOOKS[li])
                add(f"{'s' if gear == 'rifle' else 'c'}{li}_{d}_{f}", img, ax, ay)
    print('humans', head, gear, round(time.time()-t0, 1))
# death falls (feet pivot). o=0: facing east, falls backward to the west. last frame doubles as the corpse/downed pose
FALL = (35, 65, 90)
for li in range(7):
    for o, a in ((0, math.pi/2), (1, -math.pi/2)):
        for fi, deg in enumerate(FALL):
            ar = math.radians(deg)
            R = rotz(a)@rotx(-ar); T = np.array([0, 0, 3.3*math.sin(ar)])
            nm, lv, ol, ax, ay = render_buffers(models.soldier, (0, 'none', LOOK_HEAD[li], False), R, T, size=(72, 50, 36, 40))
            add(f"die{li}_{o}_{fi}", colorize(nm, lv, ol, LOOKS[li]), ax, ay)
# ---------- zombies & bosses ----------
ZK = {'walker': (models.zombie, ('walker',), (40, 44, 20, 38), None, 3.2), 'runner': (models.zombie, ('runner',), (40, 44, 20, 38), None, 3.2),
      'spitter': (models.zombie, ('spitter',), (40, 44, 20, 38), None, 3.2), 'bloater': (models.zombie, ('bloater',), (40, 44, 20, 38), None, 7.0),
      'brute': (models.brute, (), (52, 54, 26, 47), None, 4.6), 'crawler': (models.crawler, (), (40, 34, 20, 24), None, 0.0),
      'screamer': (models.zombie, ('screamer',), (44, 46, 22, 40), None, 3.0), 'riot': (models.zombie, ('riot',), (40, 46, 20, 40), None, 3.4),
      'hunter': (models.zombie, ('hunter',), (44, 44, 22, 38), None, 3.0),
      'matriarch': (models.matriarch, (), (96, 96, 48, 78), None, 10.5), 'juggernaut': (models.juggernaut, (), (84, 84, 42, 70), 1.5, 7.0),
      'patientzero': (models.zombie, ('pz',), (64, 74, 32, 62), 1.45, 4.6)}
for kind, (fn, extra, size, sc, dep) in ZK.items():
    isboss = kind in ('matriarch', 'juggernaut', 'patientzero')
    for d in range(8):
        for f in range(8 if isboss else 6):
            args = (f,)+extra if fn is models.zombie else (f,)
            nm, lv, ol, ax, ay = render_buffers(fn, args, dir_R(d), size=size, matmap=zmatmap, scale=sc)
            add(f"z{kind}_{d}_{f}", colorize(nm, lv, ol, ZPALS[kind]), ax, ay)
    for o, a in ((0, math.pi/2), (1, -math.pi/2)):
        for fi, deg in enumerate((12, 30, 50, 72, 90) if isboss else FALL):
            ar = math.radians(deg) if kind != 'crawler' else math.radians(deg)*0.25
            R = rotz(a)@rotx(ar); T = np.array([0, 0, dep*math.sin(ar)*(sc or 1)])
            args = (0,)+extra if fn is models.zombie else (0,)
            W, H, AX, AY = size
            nm, lv, ol, ax, ay = render_buffers(fn, args, R, T, size=(W*2, int(H*1.3), W, int(H*0.95)), matmap=zmatmap, scale=sc)
            add(f"zdie_{kind}_{o}_{fi}", colorize(nm, lv, ol, ZPALS[kind]), ax, ay)
    print('zombie', kind, round(time.time()-t0, 1))

# ---------- props ----------
def prop(name, prims, pal, matmap=None, R=np.eye(3), size=(72, 72, 36, 46)):
    W, H, ax, ay = size
    r = render(prims, W, H, ax, ay, model_R=R)
    nm, lv, ol = to_pixels(r, [p.mat for p in prims], matmap=matmap)
    add(name, colorize(nm, lv, ol, pal), ax, ay)

CARCOLS = {'red': '#c03a2a', 'blue': '#3a6ab0', 'green': '#4a8a4a', 'yellow': '#d8a830', 'white': '#d0ccc0', 'black': '#3a3c48', 'brown': '#8a5a34'}
carbase = dict(trim=ramp('#2a2a2e'), glass=ramp('#2e4a7a', light=1.5), glassl=ramp('#a0c8e8'), chrome=ramp('#7a7e86', light=1.5), tire=ramp('#26262a'),
               light=ramp('#d8d0a0', light=1.2), tail=ramp('#a02a20'), rust=ramp('#7a4a28'))
for cn, cc in CARCOLS.items():
    pal = dict(carbase, paint=ramp(cc), paintd=ramp(cc, dark=0.3, light=0.7))
    prop(f'car_{cn}_v', props.car(), pal, props.car_matmap, np.eye(3))
    prop(f'car_{cn}_h', props.car(), pal, props.car_matmap, rotz(math.pi/2))
wreck = dict(carbase, paint=ramp('#3a302a', dark=0.5, light=1.1), paintd=ramp('#201a18'), glass=ramp('#141216'), glassl=ramp('#26201e'),
             rust=ramp('#7a4524', light=1.2), chrome=ramp('#3a3634'), light=ramp('#2a2624'), tail=ramp('#2a2220'), tire=ramp('#1a1818'))
prop('wreck_v', props.car(), wreck, props.car_matmap, np.eye(3))
prop('wreck_h', props.car(), wreck, props.car_matmap, rotz(math.pi/2))
woodpal = dict(wood=ramp('#a06a3a'), woodl=ramp('#c08a50'), woodd=ramp('#4a2a14'))
prop('crate', props.crate(), woodpal, props.crate_matmap)
prop('crate_s', props.crate(4.6, 3.6), woodpal, lambda a, b, c: props.crate_matmap(a, b, c, 4.6, 3.6))
prop('cache', props.cache(), dict(olive=ramp('#4a6a2a'), olived=ramp('#3a5020'), yellow=ramp('#f0c030'), metal=ramp('#4a4c50'), stencil=ramp('#2a3020')), props.cache_matmap)
prop('barrel_red', props.barrel(), dict(drum=ramp('#c03a28'), drumd=ramp('#5a1a10'), rust=ramp('#6a4222')), props.barrel_matmap)
prop('barrel_blue', props.barrel(), dict(drum=ramp('#3a6aa8'), drumd=ramp('#1a2e50'), rust=ramp('#6a4222')), props.barrel_matmap)
prop('barrel_rust', props.barrel(), dict(drum=ramp('#6a4a2a'), drumd=ramp('#3a2414'), rust=ramp('#8a5a2a')), props.barrel_matmap)
prop('tires', props.tires(), dict(tire=ramp('#40404c', light=1.7), hole=ramp('#141416'), tread=ramp('#2a2a2e')), props.tire_matmap)
prop('sandbags', props.sandbags(), dict(bag=ramp('#a8945a'), bagd=ramp('#5a4a2a')), props.bag_matmap)
prop('dumpster', props.dumpster(), dict(dump=ramp('#3a7a4a'), dumpd=ramp('#24502e'), rust=ramp('#6a4a28'), tire=ramp('#222226')), props.dump_matmap)
prop('desk', props.desk(), dict(wood2=ramp('#8a5a34'), paper=ramp('#c8c2a8'), metal=ramp('#3a3c44', light=1.6)))
prop('couch', props.couch(), dict(fabric=ramp('#a03a3a'), fabricd=ramp('#782828'), fabricl=ramp('#b85050')))
prop('couch2', props.couch(), dict(fabric=ramp('#3a5a8a'), fabricd=ramp('#2a4266'), fabricl=ramp('#4a70a0')), R=rotz(math.pi))
prop('cabinet', props.cabinet(), dict(metal2=ramp('#6a7484'), metal2d=ramp('#30343a'), chrome=ramp('#9aa0a8')), props.cab_matmap)
prop('bush', props.bush(), dict(leaf=ramp('#3a7a2a'), leafl=ramp('#6aa83a'), leafd=ramp('#1e4a18')), props.leaf_matmap)
prop('bush_dead', props.bush(), dict(leaf=ramp('#7a5a30'), leafl=ramp('#a07a40'), leafd=ramp('#4a3018')), props.leaf_matmap)
prop('deadtree', props.deadtree(), dict(bark=ramp('#5a4030')))
print('props', round(time.time()-t0, 1))

# ---------- tiles & decals ----------
for i in range(4): add(f'asph{i}', tiles.asphalt(i), crop=False)
add('asph_crack0', tiles.asphalt(11, 'crack'), crop=False); add('asph_crack1', tiles.asphalt(12, 'crack'), crop=False)
add('asph_oil', tiles.asphalt(13, 'oil'), crop=False); add('asph_paint', tiles.asphalt(14, 'paint'), crop=False); add('asph_man', tiles.asphalt(15, 'manhole'), crop=False)
for i in range(3): add(f'walk{i}', tiles.sidewalk(20+i), crop=False)
add('walk_crack', tiles.sidewalk(25, 'crack'), crop=False); add('walk_stain', tiles.sidewalk(26, 'stain'), crop=False)
for i in range(3): add(f'grass{i}', tiles.grass(30+i), crop=False)
add('grass_dirt0', tiles.grass(35, 'dirt'), crop=False); add('grass_dirt1', tiles.grass(36, 'dirt'), crop=False); add('grass_weeds', tiles.grass(37, 'weeds'), crop=False)
for i in range(3): add(f'wood{i}', tiles.woodfloor(40+i), crop=False)
add('wood_dmg', tiles.woodfloor(45, True), crop=False)
for i in range(2): add(f'check{i}', tiles.checker(50+i), crop=False)
for i in range(2): add(f'tilef{i}', tiles.tilefloor(55+i), crop=False)
for i in range(3): add(f'wtop{i}', tiles.wall_top(60+i), crop=False)
for i in range(3): add(f'wface{i}', tiles.wall_face(70+i), crop=False)
add('wwin0', tiles.wall_face(80, True), crop=False); add('wwin1', tiles.wall_face(81, True, True), crop=False)
for i in range(4): add(f'blood{i}', tiles.blood(90+i), crop=False)
for i in range(2): add(f'scorch{i}', tiles.scorch(100+i), crop=False)
for i in range(2): add(f'rubble{i}', tiles.rubble(110+i), crop=False)
for i in range(2): add(f'trash{i}', tiles.trash(120+i), crop=False)
for f in range(4): add(f'fire{f}', tiles.fire_frame(f), crop=False)
for f in range(7): add(f'boom{f}', tiles.explosion_frame(f), crop=False)
add('muzzle', tiles.muzzle(), crop=False)
for k, rows in tiles.ICONS.items(): add('i_'+k, tiles.icon(rows, tiles.IP), crop=False)
sh = np.zeros((6, 14, 4), np.uint8)
for y in range(6):
    for x in range(14):
        if ((x+0.5-7)/7)**2+((y+0.5-3)/3)**2 <= 1: sh[y, x] = (8, 8, 10, 110)
add('shadow', sh, crop=False)
shb = np.zeros((8, 22, 4), np.uint8)
for y in range(8):
    for x in range(22):
        if ((x+0.5-11)/11)**2+((y+0.5-4)/4)**2 <= 1: shb[y, x] = (8, 8, 10, 110)
add('shadow_big', shb, crop=False)
print('tiles', round(time.time()-t0, 1))


# ---------- expanded map props & tiles ----------
for cn, cc in {'rust': '#a0482a', 'blue': '#2e5a9a', 'green': '#3a7a3e', 'yellow': '#c89a2a'}.items():
    pal = dict(cont=ramp(cc), contd=ramp(cc, dark=0.25, light=0.75), rust=ramp('#7a4422'))
    prop(f'cont_{cn}_v', props.container(), pal, props.cont_matmap, np.eye(3))
    prop(f'cont_{cn}_h', props.container(), pal, props.cont_matmap, rotz(math.pi/2))
fpal = dict(post=ramp('#6a4a2a'), plank=ramp('#9a6e3e'))
prop('fence_h', props.fence(), fpal); prop('fence_v', props.fence(), fpal, R=rotz(math.pi/2))
prop('jersey_h', props.jersey(), dict(concb=ramp('#8a8a84'), stripe=ramp('#d8a830')), props.jersey_matmap)
prop('jersey_v', props.jersey(), dict(concb=ramp('#8a8a84'), stripe=ramp('#d8a830')), props.jersey_matmap, R=rotz(math.pi/2))
prop('bench', props.bench(), dict(wood=ramp('#8a5a30'), iron=ramp('#3a3c44')))
prop('bed', props.bed(), dict(iron=ramp('#8a96a4', light=1.5), sheet=ramp('#d8e4ec'), pillow=ramp('#f0f4f8')))
prop('bed_blood', props.bed(), dict(iron=ramp('#8a96a4', light=1.5), sheet=ramp('#b04040'), pillow=ramp('#e0d0d0')))
prop('grave', props.grave(), dict(stone=ramp('#7a7a84'), stoned=ramp('#3a3a44'), moss=ramp('#4a7a3a')), props.grave_matmap)
prop('tree', props.tree(), dict(bark=ramp('#5a3a22'), leaf=ramp('#2e6a2a'), leafl=ramp('#5a9a38'), leafd=ramp('#18401a')), props.leaf_matmap, size=(80, 90, 40, 70))
prop('tree_dead', props.tree(), dict(bark=ramp('#5a3a22'), leaf=ramp('#6a5a2e'), leafl=ramp('#8a7a3e'), leafd=ramp('#3a2e16')), props.leaf_matmap, size=(80, 90, 40, 70))
for i in range(2): add(f'hosp{i}', tiles.hosp(200+i), crop=False)
for i in range(3): add(f'gravel{i}', tiles.gravel(210+i), crop=False)
add('rail_h', tiles.rail(220), crop=False)
for i in range(3): add(f'conc{i}', tiles.concrete(230+i), crop=False)
add('carpet0', tiles.carpet(240), crop=False)


# ---------- the Rig (8 directions) and hive nests ----------
rigpal = dict(armor=ramp('#5e6e3a'), plate=ramp('#4a4c44'), glass=ramp('#1e2a3a', light=1.6), ram=ramp('#3a3a40'), stripe=ramp('#e0b030'),
              metal=ramp('#4a4e58', light=1.8), tire=ramp('#26262c', light=1.5), star=ramp('#e8e4d0'), rust=ramp('#7a4a28'))
for d in range(8):
    r = render(props.rig(), 80, 80, 40, 52, model_R=dir_R(d), warp=Scale(0.7))
    nm, lv, ol = to_pixels(r, [p.mat for p in props.rig()], matmap=props.rig_matmap)
    add(f'rig_{d}', colorize(nm, lv, ol, rigpal), 40, 52)
nestpal = dict(flesh=ramp('#8a4a5a'), fleshd=ramp('#5a2a3a'), vein=ramp('#b0303a'), sac=ramp('#c8f040', light=1.3))
for f in (0, 1):
    prop(f'nest_{f}', props.nest(f), nestpal, props.nest_matmap)


# ---------- weapon overlays: visible weapon pixels only (body occlusion baked in), drawn over the bare-handed body ----------
WPAL = dict(wmetal=ramp('#4a4e5c', light=1.8), wwood=ramp('#7a4a28'), wscope=ramp('#22242a', light=2.0), wtube=ramp('#56682e'),
            wtank=ramp('#b03020'), wtip=ramp('#ffa030', light=1.2), wstring=ramp('#c8c0a8'))
WMATS = set(WPAL)
for shape in ('rifle', 'pistol', 'smg', 'shotgun', 'sniper', 'lmg', 'crossbow', 'launcher', 'flamer'):
    for d in range(8):
        for f in range(8):
            P, st = models.soldier(f, 'hands', 'helmet', True)
            P = P + models.weapon_prims(shape)
            W, H, ax, ay = 40, 44, 20, 38
            r = render(P, W, H, ax, ay, model_R=dir_R(d), warp=Chibi(21.6, *models.HEAD_XY))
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
            add(f"w_{shape}_{d}_{f}", img, ax, ay)
    print('weapon', shape, round(time.time()-t0, 1))


# ---------- portrait busts (2.4x scale, detailed faces) ----------
for li in range(7):
    P, st = models.soldier(0, 'hands', LOOK_HEAD[li], li < 5)
    Rb = rotx(-0.85); hc = Rb@(np.array([0, -0.25, 25.5])*2.4); ayb = hc[1]+K*hc[2]+19
    r = render(P, 48, 48, 24, ayb, model_R=Rb, warp=Scale(2.4))
    nm, lv, ol = to_pixels(r, [p.mat for p in P])
    apply_face(nm, lv, r, 2, 'human', template=BUST)
    img = colorize(nm, lv, ol, LOOKS[li])
    add(f'bust{li}', img, 0, 0, crop=False)

# ---------- pack ----------
items = sorted(atlas.items(), key=lambda kv: (-kv[1][0].shape[0], kv[0]))
W = 1024; x = y = rowh = 0; meta = {}
for name, (img, ax, ay) in items:
    h, w = img.shape[:2]
    if x+w > W: x = 0; y += rowh+1; rowh = 0
    meta[name] = [x, y, w, h, int(ax), int(ay)]; x += w+1; rowh = max(rowh, h)
H = y+rowh
sheet = np.zeros((H, W, 4), np.uint8)
for name, (img, ax, ay) in atlas.items():
    m = meta[name]; sheet[m[1]:m[1]+m[3], m[0]:m[0]+m[2]] = img
Image.fromarray(sheet).save('work/px_atlas.png', optimize=True)
json.dump(meta, open('work/px_atlas.json', 'w'), separators=(',', ':'))
import os
print('atlas', W, H, len(meta), os.path.getsize('work/px_atlas.png'), round(time.time()-t0, 1))
