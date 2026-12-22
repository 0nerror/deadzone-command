import sys,json,numpy as np,os
from PIL import Image
from multiprocessing import Pool
sys.path.insert(0,'.')
from render import render,to_pixels,colorize
from bdefs import autocrop
import city6 as M
def job(a):
    grp,n=a; P,pal,mm=getattr(M,grp)[n]
    W,H,ax,ay=(110,120,55,95) if grp=='CITY' else (64,64,32,48)
    try:
        r=render(P,W,H,ax,ay); nm,lv,ol=to_pixels(r,[p.mat for p in P],matmap=mm); return n,colorize(nm,lv,ol,pal),ax,ay
    except Exception as e:
        import traceback; traceback.print_exc(); return n,None,0,0
if __name__=='__main__':
    only=sys.argv[1] if len(sys.argv)>1 else ''
    jobs=[('CITY',n) for n in M.CITY if only in n]+[('PROPS',n) for n in M.PROPS if only in n]
    with Pool(4) as p: res=[r for r in p.imap_unordered(job,jobs) if r[1] is not None]
    out={n:autocrop(im,ax,ay) for n,im,ax,ay in res}
    # preview
    k=sorted(out); sh=Image.new('RGB',(1500,1500),(88,96,84)); x=y=rh=6
    y=6; rh=0
    for n in k:
        im=Image.fromarray(out[n][0]); im=im.resize((im.width*3,im.height*3),0)
        if x+im.width>1494: x=6; y+=rh+6; rh=0
        sh.paste(im,(x,y),im); x+=im.width+6; rh=max(rh,im.height)
    sh.crop((0,0,1500,min(1500,y+rh+6))).save('work/city_prev.png')
    if not only:
        import pickle; pickle.dump(out,open('work/city6.pkl','wb'))
    print(len(out))
