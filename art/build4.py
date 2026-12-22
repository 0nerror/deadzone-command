import json, numpy as np
from PIL import Image
import tiles3
old = np.array(Image.open('work/px_atlas3.png')); om = json.load(open('work/px_atlas3.json'))
atlas = {k: (old[y:y+h, x:x+w], ax, ay) for k, (x, y, w, h, ax, ay) in om.items()}
for k, im in tiles3.all_tiles().items(): atlas[k] = (im, 0, 0)
items = sorted(atlas.items(), key=lambda kv: (-kv[1][0].shape[0], kv[0]))
W = 2048; x = y = rowh = 0; meta = {}
for name, (img, ax, ay) in items:
    h, w = img.shape[:2]
    if x+w > W: x = 0; y += rowh+1; rowh = 0
    meta[name] = [x, y, w, h, int(ax), int(ay)]; x += w+1; rowh = max(rowh, h)
sheet = np.zeros((y+rowh, W, 4), np.uint8)
for name, (img, ax, ay) in atlas.items():
    m = meta[name]; sheet[m[1]:m[1]+m[3], m[0]:m[0]+m[2]] = img
Image.fromarray(sheet).save('work/px_atlas4.png', optimize=True); json.dump(meta, open('work/px_atlas4.json', 'w'), separators=(',', ':'))
print(sheet.shape, len(meta))
