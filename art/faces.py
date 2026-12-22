"""Hand-drawn pixel face templates, stamped onto rendered heads (only over skin pixels)."""
import numpy as np, math
from render import project
import models

CODE = {'p': ('eye', 0), 'w': ('eyew', 0), 'b': ('brow', 0), 'n': ('skin', 1), 'm': ('mouth', 0), 't': ('teeth', 0), 'z': ('zeye', 0),
        's': ('skin', 0), 'l': ('lip', 0), 'k': ('eye', 0), 'i': ('iris', 0), 'c': ('cheek', 0), 'h': ('eyew', 0)}
H_FRONT = (["bb...bb", "wp...pw", "pp...pp", "...n...", "..mmm.."], 1, 3)
H_QUART = (["b..bb.", "p..pw.", "p..pp.", "....n.", "..mm.."], 1, 3)
H_PROF = (["bb..", "wp..", "pp..", "....", "m..."], 1, 3)
Z_FRONT = (["ss...ss", "sz...zs", "..s.s..", ".mtmtm.", "..mmm.."], 1, 3)
Z_QUART = (["s..ss.", "z..sz.", "..s...", ".mtmt.", "..mm.."], 1, 3)
Z_PROF = (["ss..", "sz..", "....", "tm..", "mm.."], 1, 3)
BUST = (["..bbbb...bbbb..", "...............", "..kkkk...kkkk..", "..wppw...wppw..", "..wiiw...wiiw..", "...............",
         ".c.....n.....c.", "......nn.......", "...............", ".....mmmmm.....", "......lll......"], 3, 7)

def mirror(t):
    rows, ar, ac = t
    w = len(rows[0]); return ([r[::-1] for r in rows], ar, w-1-ac)

def apply_face(nm, lv, r, d, kind='human', template=None, allow=('skin',)):
    if template is None:
        if d in (5, 6, 7): return
        z = kind == 'zombie'
        template = {2: Z_FRONT if z else H_FRONT, 1: Z_QUART if z else H_QUART, 0: Z_PROF if z else H_PROF}.get(d)
        if template is None: template = mirror({3: Z_QUART if z else H_QUART, 4: Z_PROF if z else H_PROF}[d])
    rows, ar, ac = template
    Pp = np.array(models.FACE, float) if r.get('warp') is None else r['warp'].fwd(models.FACE)
    Pw = r['model_R']@Pp+r['model_T']
    fi, fj, tt = project(Pw, r['ax'], r['ay'])
    ci, cj = int(math.floor(fi)), int(math.floor(fj))
    H, W = lv.shape
    if not (0 <= ci < W and 0 <= cj < H): return
    if nm[cj, ci] not in allow or abs(r['depth'][cj, ci]-tt) > 2.5: return
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '.': continue
            i, j = ci+x-ac, cj+y-ar
            if 0 <= i < W and 0 <= j < H and nm[j, i] in allow:
                n, l = CODE[ch]; nm[j, i] = n; lv[j, i] = l
