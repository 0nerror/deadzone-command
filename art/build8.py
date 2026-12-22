import json,re,pickle,numpy as np,os,base64
from PIL import Image
old=np.array(Image.open('work/px_atlas5.png')); om=json.load(open('work/px_atlas5.json'))
dead=set((json.load(open('work/dead.json')) if os.path.exists('work/dead.json') else []))
A={k:(old[y:y+h,x:x+w],ax,ay) for k,(x,y,w,h,ax,ay) in om.items() if k not in dead}
A.update(pickle.load(open('work/city6.pkl','rb'))); A.update(pickle.load(open('work/icons6.pkl','rb')))
items=sorted(A.items(),key=lambda kv:(-kv[1][0].shape[0],kv[0])); W=2048;x=y=rh=0;meta={}
for n,(im,ax,ay) in items:
    h,w=im.shape[:2]
    if x+w>W: x=0;y+=rh+1;rh=0
    meta[n]=[x,y,w,h,int(ax),int(ay)]; x+=w+1; rh=max(rh,h)
sh=np.zeros((y+rh,W,4),np.uint8)
for n,(im,ax,ay) in A.items(): m=meta[n]; sh[m[1]:m[1]+m[3],m[0]:m[0]+m[2]]=im
Image.fromarray(sh).save('work/px_atlas6.png',optimize=True)
b=base64.b64encode(open('work/px_atlas6.png','rb').read()).decode()
open('../src/00_atlas.js','w').write("const ATLAS_SRC='data:image/png;base64,"+b+"';\nconst ATLAS_MAP="+json.dumps(meta,separators=(',',':'))+";\n")
print(sh.shape,len(meta),len(b))
