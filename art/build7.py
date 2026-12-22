import sys,json,pickle,numpy as np
from PIL import Image
from multiprocessing import Pool
sys.path.insert(0,'.')
from render import render,to_pixels,colorize,roty
from bdefs import autocrop
import icons6 as M
def job(n):
    P,pal,t=M.I[n]
    try:
        r=render(P,48,44,24,35,model_R=roty(t),model_T=np.array([0,0,17.])); nm,lv,ol=to_pixels(r,[p.mat for p in P]); return n,colorize(nm,lv,ol,pal)
    except Exception:
        import traceback; traceback.print_exc(); return n,None
if __name__=='__main__':
    with Pool(4) as p: res=[r for r in p.imap_unordered(job,list(M.I)) if r[1] is not None]
    out={n:autocrop(im,24,22) for n,im in res}
    pickle.dump(out,open('work/icons6.pkl','wb'))
    sh=Image.new('RGB',(1300,800),(36,48,50)); x=y=8; rh=0
    for n in sorted(out):
        im=Image.fromarray(out[n][0]); im=im.resize((im.width*4,im.height*4),0)
        if x+im.width>1290: x=8;y+=rh+8;rh=0
        sh.paste(im,(x,y),im); x+=im.width+8; rh=max(rh,im.height)
    sh.crop((0,0,1300,min(800,y+rh+8))).save('work/icon_prev.png'); print(len(out),max(i[0].shape for i in out.values()))
