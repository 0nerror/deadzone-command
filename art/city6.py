"""City-map buildings and outpost interior props. Models face -Y (toward the viewer)."""
import math
from render import Prim, ramp
from props2 import frac, hsh
B=lambda m,c,h,r=0.15,**k: Prim('box',m,c,h,r,**k)
C=lambda m,a,b,r: Prim('capsule',m,a,b,r)
CY=lambda m,c,r,hh: Prim('cyl',m,c,r,hh,0.15)
S=lambda m,c,r: Prim('sphere',m,c,r)
E=lambda m,c,r: Prim('ellip',m,c,r)
base=dict(win=ramp('#26344a',light=1.6),winl=ramp('#ffc860',dark=.75,light=1.25),winb=ramp('#7a5a38'),trim=ramp('#b9b4a6'),door=ramp('#4a3226'),ac=ramp('#8c9298',light=1.4),
 iron=ramp('#4a4e58',light=1.5),burn=ramp('#2a2428'),rub=ramp('#7c746c'),rubd=ramp('#544c4a'),glass=ramp('#4c7c96',light=1.6),red=ramp('#c83a2c'),white=ramp('#e6e2d6',light=1.12),
 leaf=ramp('#4c7a38'),leafd=ramp('#38602e'),trunk=ramp('#5c4030'),grass=ramp('#5c7a40'),stone=ramp('#9a9890'),gold=ramp('#e8b848'),blue=ramp('#3f6fb0'),asph=ramp('#44464e'),
 orange=ramp('#e07a30'),steel=ramp('#6e7c88',light=1.5),dark=ramp('#24242c'),sand=ramp('#b09a68'),green=ramp('#4a7a52'),yel=ramp('#e0b040'))
# window painter ------------------------------------------------------------
def painter(sx=3.2,sz=4.2,z0=1.6,ztop=99,lit=.14,board=.16,seed=0,brick=False,roofpat=None,doorw=2.0,burn=.0,side=False):
    def f(name,pm,n):
        x,y,z=pm
        if name=='wall':
            front=n[1]<-.6; sd=abs(n[0])>.6
            if front or sd:
                u=x if front else y
                if front and z<4.6 and abs(x)<doorw: return 'door'
                if z>z0 and z<ztop:
                    fu,fz=frac(u/sx+.5),frac((z-z0)/sz)
                    if .22<fu<.78 and .22<fz<.74:
                        k=hsh(math.floor(u/sx+.5),math.floor((z-z0)/sz),seed)
                        if burn and hsh(math.floor(u/sx+.5),math.floor((z-z0)/sz),seed+9)<burn: return 'burn'
                        return 'winl' if k<lit else 'winb' if k<lit+board else 'win'
                    if fz>.92: return 'walld'
                if brick and (frac(z/1.6)<.22): return 'walld'
        if name=='roof' and n[2]>.4:
            if burn and hsh(math.floor(x/3),math.floor(y/3),seed+5)<burn*.6: return 'burn'
            if roofpat=='tile' and frac(z/1.5+y*.05)<.3: return 'roofd'
            if roofpat=='line' and frac(x/3.0)<.2: return 'roofd'
            if roofpat=='tar' and hsh(math.floor(x/4),math.floor(y/4),seed)>.8: return 'roofd'
        return name
    return f
def flat(w,d,h,ac=2,seed=0,parapet=True):
    P=[B('wall',(0,0,h/2),(w/2,d/2,h/2))]
    if parapet:
        P+=[B('trim',(0,-d/2+.5,h+.4),(w/2+.3,.6,.9)),B('trim',(0,d/2-.5,h+.4),(w/2+.3,.6,.9)),B('trim',(-w/2+.5,0,h+.4),(.6,d/2,.9)),B('trim',(w/2-.5,0,h+.4),(.6,d/2,.9))]
    P.append(B('roof',(0,0,h+.1),(w/2-1,d/2-1,.3)))
    for i in range(ac):
        x=(hsh(i,seed)-.5)*(w-7);y=(hsh(i,seed+3)-.5)*(d-6); P.append(B('ac',(x,y,h+1.6),(1.6,1.3,1.4),.3))
    return P
def gable(w,d,h,rh=6):
    n=math.sqrt((d/2)**2+rh**2); a=rh/n; b=(d/2)/n
    top=h+rh
    return [B('wall',(0,0,h/2),(w/2,d/2,h/2)),
      B('roof',(0,0,h+rh/2-.2),(w/2+1,d/2+1,rh/2+.6),0,clip=[((0,a,-b),-(b*top)+0.0),((0,-a,-b),-(b*top)+0.0)])]
ROOFS=dict(tar='#5c5a62',tan='#8c7a5e',red='#9c4636',blue='#4c6484',green='#54705a',brown='#74523c',grey='#7e8088')
WALLS=dict(brick='#a05a44',sand='#c0a47c',grey='#8e929c',white='#cfcabc',teal='#6a9490',plum='#80647c',dkred='#7c3c38',olive='#7c8258')
def pal(wall,roof,trim=None):
    p=dict(base); w=WALLS[wall]; r=ROOFS[roof]
    p.update(wall=ramp(w),walld=ramp(shade(w,.74)),roof=ramp(r),roofd=ramp(shade(r,.78)))
    if trim: p['trim']=ramp(trim)
    return p
def shade(h,f):
    h=h.lstrip('#'); return '#'+''.join('%02x'%max(0,min(255,int(int(h[i:i+2],16)*f))) for i in (0,2,4))
def chimney(x,y,z): return [B('walld',(x,y,z),(1.1,1.0,3))]
def rubble(w,d,seed,n=9):
    return [E('rub' if hsh(i,seed)>.4 else 'rubd',((hsh(i,seed+1)-.5)*w,(hsh(i,seed+2)-.5)*d,.6),(1.4+hsh(i,seed+4)*1.8,1.3+hsh(i,seed+5),1.0+hsh(i,seed+6)*1.4)) for i in range(n)]
CITY={}
def add(name,P,p,m,pad=6): CITY[name]=(P,p,m)
for i,(wl,rf,s) in enumerate([('white','red',1),('sand','brown',2),('teal','blue',3),('olive','green',5)]):
    add(f'b_house{i}',gable(20+i%2*3,15,9)+chimney(5,2,15)+[B('trim',(0,-8.4,4.8),(3.4,1.4,.4)),C('trim',(-3,-9.4,0),(-3,-9.4,4.6),.35),C('trim',(3,-9.4,0),(3,-9.4,4.6),.35)],pal(wl,rf),painter(4.6,6,1.8,8.4,.12,.3,s,roofpat='tile',doorw=1.3))
for i,(wl,rf,w,d,h,s) in enumerate([('brick','tar',22,17,26,1),('sand','tan',26,16,22,4),('dkred','grey',18,18,31,7)]):
    add(f'b_apt{i}',flat(w,d,h,3,s)+([CY('trunk',(4,2,h+4.2),2.6,2.6),Prim('cone','roofd',(4,2,h+6.8),(4,2,h+9),2.9,.2)] if i!=1 else []),pal(wl,rf),painter(3.6,5,2.6,h-1,.16,.12,s,brick=True,roofpat='tar'))
for i,(wl,rf,w,d,h,s) in enumerate([('grey','tar',18,16,44,2),('teal','grey',22,18,36,5),('plum','tar',17,17,50,8)]):
    add(f'b_tower{i}',flat(w,d,h,2,s)+([C('iron',(2,1,h),(2,1,h+11),.4),S('red',(2,1,h+11),.7)] if i!=1 else [B('wall',(0,0,h+3),(w/2-4,d/2-4,3))]),pal(wl,rf),painter(2.9,3.8,3,h-1.4,.15,.05,s,roofpat='tar'))
for i,(wl,rf,sg,s) in enumerate([('sand','tan','red',3),('brick','tar','blue',6),('white','grey','green',9)]):
    add(f'b_shop{i}',flat(24,14,9,2,s)+[B(sg,(0,-8.4,6.4),(10,1.7,.5),.2),B('white',(0,-7.4,8.6),(6.5,.4,1.2),.1)],pal(wl,rf),painter(5,6,.6,6,.2,.25,s,roofpat='tar',doorw=1.6))
P=gable(16,26,13,9); P=[B('wall',(0,2,7),(8,12,7)),B('roof',(0,2,17),(9,13,5.4),0,clip=[((.75,0,-.66),-.66*22.5),((-.75,0,-.66),-.66*22.5)]),B('wall',(0,-12,12),(4,4,12)),Prim('cone','roof',(0,-12,24),(0,-12,36),4.8,.2),B('gold',(0,-12,38.4),(.35,.3,2.6)),B('gold',(0,-12,39),(1.4,.3,.35))]
add('b_church',P,pal('white','blue'),painter(4,8,3,20,.3,.1,2,doorw=1.6))
add('b_hospital',flat(34,20,20,3,2)+[B('white',(0,-2,24),(5.5,4,3.6)),B('red',(0,-6.2,24),(1,.3,2.8)),B('red',(0,-6.2,24),(2.8,.3,1)),B('white',(0,-11.6,4.6),(6,2.4,.5)),CY('roofd',(-10,2,20.6),5,.3),B('white',(-10,2,21.1),(.7,2.6,.2)),B('white',(-12,2,21.1),(.6,2.6,.2)),B('white',(-8,2,21.1),(.6,2.6,.2))],pal('white','grey'),painter(3.6,4.8,2.4,19,.2,.05,4,doorw=2.4))
add('b_school',flat(36,15,12,2,3)+[B('wall',(0,-1,16),(4.5,5,4.5)),B('roof',(0,-1,21),(5,5.6,.8)),S('white',(0,-6.2,17),2),C('iron',(13,-10,0),(13,-10,14),.35),B('red',(15.2,-10,12.6),(2,.2,1.2))],pal('brick','tan'),painter(3.6,5,1.8,11,.12,.2,5,brick=True,doorw=2))
add('b_police',flat(26,17,13,2,5)+[B('blue',(0,-9,9.6),(8,.7,1.6)),B('white',(0,-9.8,9.6),(5.5,.2,.6)),C('iron',(8,3,13),(8,3,25),.35),B('trim',(0,-10.4,3),(4,2,.4))],pal('grey','blue'),painter(3.6,5,2,8,.2,.05,6,doorw=2.2))
add('b_library',flat(28,18,13,0,5)+[B('trim',(0,-12.2,13.2),(11,2.6,1.2)),B('roof',(0,-11,16.6),(11,3.4,3),0,clip=[((.34,0,-.94),-.94*19.4),((-.34,0,-.94),-.94*19.4)])]+[C('white',(x,-13.4,1),(x,-13.4,12),1) for x in (-9,-4.5,4.5,9)]+[B('trim',(0,-13.5,.6),(12,3,.7))],pal('sand','green','#ddd2b8'),painter(4.4,8,3,11,.2,.1,3,doorw=2))
add('b_mall',flat(42,22,12,5,8)+[B('orange',(0,-12,9),(9,1.4,3)),B('white',(0,-13.5,9),(6.5,.2,1.2)),B('glass',(0,-1,13.4),(6,7,1.6),1.2)],pal('white','grey'),painter(5.4,6,.8,6.5,.25,.2,8,doorw=5))
add('b_ware0',[B('wall',(0,0,6),(16,11,6)),]+[B('roof',(x,0,13),(3.9,11.4,1.8),.8) for x in (-12,-4,4,12)]+[B('door',(-7,-11.2,4),(4,.3,4)),B('door',(6,-11.2,4),(4,.3,4))],pal('grey','blue'),painter(99,99,99,0,seed=1,doorw=0,roofpat='line'))
add('b_ware1',gable(34,20,9,6)+[B('trim',(-8,-10.2,4),(4.4,.3,4)),B('trim',(8,-10.2,4),(4.4,.3,4))],pal('dkred','grey'),painter(99,99,99,0,seed=1,doorw=0,roofpat='line'))
add('b_factory',flat(30,18,13,2,4)+[CY('walld',(-9,3,20),2.3,12),CY('trim',(-9,3,31),2.6,.8),CY('walld',(-3,5,17),2,10),CY('steel',(11,-1,17),4,4)],pal('brick','tar'),painter(3.6,6,2,12,.06,.3,3,brick=True))
add('b_station',flat(38,14,10,0,4)+[B('wall',(0,0,14),(6,6.5,5)),B('roof',(0,0,20.4),(7,7.6,3),0,clip=[((.6,0,-.8),-.8*23),((-.6,0,-.8),-.8*23)]),S('white',(0,-6.4,15.4),2.2),S('gold',(0,-8.2,15.5),.6),B('trim',(0,-10,7),(17,3,.5))]+[C('iron',(x,-12,0),(x,-12,6.6),.4) for x in (-15,-7,7,15)],pal('sand','red'),painter(4,6,1.4,9,.2,.1,7,doorw=2.4))
add('b_motel',flat(36,11,11,2,6)+[B('trim',(0,-7.2,5.6),(17.6,2,.4)),C('iron',(15,-10,0),(15,-10,14),.6),B('red',(15,-10,16),(4.4,.8,3)),B('yel',(15,-10.9,16.6),(3.2,.2,.9))],pal('teal','tan'),painter(4.4,5.6,.6,10.6,.3,.1,9,doorw=0))
P=[CY('trim',(0,0,5),21,5),CY('wall',(0,0,8),19.6,8),CY('grass',(0,0,17),13.4,.3)]
def stad(name,pm,n):
    x,y,z=pm; r=math.hypot(x,y/1.0)
    if name in('wall','trim') and n[2]<.5: return 'win' if frac(math.atan2(y,x)*9)<.4 and frac(z/5)>.3 else 'wall'
    if name=='wall': return ['red','white','blue','walld'][int(r*1.1)%4] if r>13.6 else 'grass'
    if name=='grass': return 'leaf' if frac(x/4)<.5 else 'grass'
    return name
P=[Prim('cyl','wall',(0,0,7),21,7,.3),Prim('cyl','trim',(0,0,14.4),21.4,.8,.2),Prim('torus','red',(0,0,15),19,1.3),Prim('torus','white',(0,0,14.8),16.6,1.2),Prim('torus','blue',(0,0,14.6),14.4,1.1),Prim('cyl','grass',(0,0,14.4),13.2,.9)]+[C('iron',(x,y,12),(x*1.02,y,27),.6) for x in(-17,17) for y in(-10,10)]+[B('winl',(x,y-.6,28),(2.6,.6,1.4)) for x in(-17,17) for y in(-10,10)]
add('b_stadium',P,pal('grey','tar'),stad)
add('b_gas',[B('wall',(0,6,4),(9,4,4)),B('trim',(0,-5,9.4),(12,5.5,1)),B('red',(0,-10.6,9.4),(12,.2,.9))]+[C('iron',(x,-5,0),(x,-5,8.6),.6) for x in(-8,8)]+[B('red',(x,-5,2),(1.1,1.4,2)) for x in(-3,3)],pal('white','red'),painter(4,6,.6,6,.3,.1,1,doorw=1.4))
add('b_water',[C('iron',(x,y,0),(x*.7,y*.7,18),.7) for x in(-6,6) for y in(-5,5)]+[CY('steel',(0,0,23),7,5),Prim('cone','roof',(0,0,28),(0,0,32),7.2,.4),C('iron',(0,0,0),(0,0,18),1)],pal('grey','red'),lambda n,p,q:n)
add('b_plant',[CY('steel',(-10,0,4),8,4),CY('glass',(-10,0,8.2),7,.4),CY('steel',(9,2,4),8,4),CY('glass',(9,2,8.2),7,.4),B('wall',(0,8,6),(5,4,6)),C('blue',(-3,-2,3),(3,-1,3),1)],pal('sand','tar'),painter(3.6,5,2,11,.2,.1,3,doorw=1))
add('b_overpass',[B('trim',(0,0,9),(26,6.6,1.2)),B('asph',(0,0,10.1),(26,5.6,.3)),B('trim',(0,-6.2,11.2),(26,.5,1.3)),B('trim',(0,6.2,11.2),(26,.5,1.3))]+[B('stone',(x,0,4),(1.8,4.6,4)) for x in(-17,0,17)],pal('grey','tar'),lambda n,p,q:'yel' if n=='asph' and abs(p[1])<.5 and frac(p[0]/6)<.5 else n)
def chopped(w,d,h,s):
    return [B('wall',(0,0,h/2),(w/2,d/2,h/2),.1,clip=[((-.45,.1,-.88),-.88*h*.72),((.6,-.2,-.77),-.77*h*.86)]),B('burn',(0,0,h*.35),(w/2-1.4,d/2-1.4,h*.35))]+rubble(w+6,d+6,s,12)
for i,(wl,w,d,h) in enumerate([('grey',22,17,27),('brick',20,16,17),('sand',24,14,13)]): add(f'b_ruin{i}',chopped(w,d,h,i*7+1),pal(wl,'tar'),painter(3.6,5,2.4,h,.0,.25,i,brick=True,burn=.5))
add('b_tree0',[C('trunk',(0,0,0),(0,0,4),.9),S('leaf',(0,0,7),4),S('leafd',(-2.4,-.6,5.6),2.6),S('leaf',(2.4,-.4,6.2),2.7)],base,lambda n,p,q:n)
add('b_tree1',[C('trunk',(0,0,0),(0,0,3),.8),Prim('cone','leafd',(0,0,3),(0,0,12),4,.3)],base,lambda n,p,q:n)
add('b_tree2',[C('trunk',(0,0,0),(0,0,7),.8),C('trunk',(0,0,5),(-3,0,9),.5),C('trunk',(0,0,6),(2.6,1,10),.5)],base,lambda n,p,q:n)
add('b_graves',[B('stone',(x,y,1.6),(1.1,.5,1.6),.4) for x in(-7,-2.3,2.3,7) for y in(-5,0,5)],base,lambda n,p,q:n)
add('b_crypt',gable(12,10,7,4),pal('grey','grey'),painter(99,99,99,0,doorw=1.6))
P=flat(40,20,12,2,3)+[B('white',(0,-10.4,10),(10,.4,1.6)),B('wall',(13,3,20),(4,4,9)),B('trim',(13,3,29),(4.8,4.8,.8)),C('iron',(13,3,29),(13,3,39),.4),B('orange',(16.4,3,37),(3.2,.2,1.8))]+[B('steel',(x,-10.4,4),(3.8,.4,3.8)) for x in(-12,-2,8)]
add('b_hq',P,pal('dkred','red'),painter(99,99,99,0,doorw=0,roofpat='line'))
P=[]
for k in range(9): P.append(B('sand',(-24+k*6,0,2.4),(3.1,1.4,2.4),.7))
add('b_wallh',P,base,lambda n,p,q:n)
# ---- outpost interior props (16 units = 1 tile) ----
PROPS={}
def prop(n,P,m=None): PROPS[n]=(P,base|dict(wood=ramp('#8a6040'),woodd=ramp('#5e402c'),lab=ramp('#c8ccd0',light=1.15),liqg=ramp('#60e070',dark=.7,light=1.2),liqb=ramp('#58b8f0',dark=.7,light=1.2),liqp=ramp('#d070e0',dark=.7,light=1.2),scr=ramp('#50e8a0',dark=.8,light=1.15),bag=ramp('#8c3a30'),gun=ramp('#34363e',light=1.9),oliv=ramp('#66703c'),paper=ramp('#e6dcc0',light=1.1),mapc=ramp('#6a9470')),m or (lambda n,p,q:n))
L=lambda xs,ys,h,m='iron':[C(m,(x,y,.2),(x,y,h),.45) for x in xs for y in ys]
prop('p_lab',[B('lab',(0,0,6.6),(11,3.4,.6))]+[B('steel',(x,0,3),(2.6,3,3)) for x in(-8,8)]+[Prim('cone','liqg',(-7,-.6,7.2),(-7,-.6,9.4),1.5,.5),C('liqb',(-3.4,-.4,7.4),(-3.4,-.4,10),.8),Prim('cone','liqp',(-.4,-.8,7.2),(-.4,-.8,9.2),1.4,.5),B('gun',(4,0,8.4),(1.3,1.2,1.4)),C('gun',(4,-.4,9),(5.2,-1,12),.7),B('scr',(8.6,.4,9.8),(2.2,.4,1.8)),B('gun',(8.6,1,9.8),(2.6,.5,2.2))])
prop('p_tank',[CY('steel',(0,0,1),4.6,1),CY('liqg',(0,0,8),3.8,6.2),CY('steel',(0,0,15),4.4,1),C('leafd',(0,-2.8,5),(.4,-3,9),1.2),S('leafd',(.2,-2.9,10.6),1.6)])
prop('p_radio',[B('woodd',(0,0,3.2),(10,3.4,3.2)),B('gun',(-4,.4,9),(5,2,2.8)),B('scr',(-6,-1.8,9.6),(1.8,.3,1)),B('yel',(-2.4,-1.8,9.8),(1.2,.3,.6)),S('red',(-1.6,-1.8,8),.5),S('winl',(-3.4,-1.8,8),.5),B('gun',(5,.6,8.6),(3,1.8,2.2)),S('iron',(5,-1.4,8.8),1.4),C('iron',(8,2,8),(8,2,24),.35),C('iron',(5.6,2,20),(10.4,2,20),.3),C('iron',(6.4,2,23),(9.6,2,23),.3)])
prop('p_bench',[B('wood',(0,0,6),(11,3.6,.7))]+L((-9.6,9.6),(-2.4,2.4),5.6,'woodd')+[B('red',(-7,0,8),(2.4,1.6,1.2)),B('steel',(0,-.4,7),(3,.7,.4)),B('gun',(5.4,0,7.4),(4,.7,.6)),C('iron',(8.4,-1.4,7),(8.4,-1.4,9),.7)])
prop('p_tools',[B('woodd',(0,2,9),(10,.5,5))]+[C('steel',(x,1.2,7),(x,1.2,12),.45) for x in(-7,-4,-1)]+[C('red',(x,1.2,6),(x,1.2,8.4),.65) for x in(-7,-4,-1)]+[B('yel',(4,1.2,9.6),(2.2,.4,1.6)),C('steel',(7.6,1.2,7),(7.6,1.2,12),.5),B('steel',(7.6,1.2,12),(1.4,.4,.8))])
prop('p_bagp',[C('iron',(-5,1,0),(-5,1,18),.6),C('iron',(-5,1,18),(1.4,1,18),.5),C('iron',(1.4,1,18),(1.4,1,15),.3),Prim('cyl','bag',(1.4,1,9),2.7,5.6,1.2),CY('white',(1.4,1,11),2.85,.6),B('iron',(-5,1,.4),(3,3,.4))])
prop('p_weights',[B('gun',(0,0,3.6),(2.2,5.4,.8),.4)]+L((-1.4,1.4),(-4,4),3)+[C('steel',(-9,3,8.4),(9,3,8.4),.45),Prim('cylx','gun',(-7.6,3,8.4),2.9,.9),Prim('cylx','gun',(7.6,3,8.4),2.9,.9)]+[C('iron',(x,3.4,0),(x,3.4,8),.5) for x in(-4,4)])
prop('p_target',[C('wood',(0,0,0),(0,0,6),.7),B('wood',(0,0,.4),(3,2,.4)),CY('white',(0,0,6),.1,.1),Prim('ellip','white',(0,0,10.5),(4.6,.8,5)),Prim('ellip','red',(0,-.5,10.5),(3.1,.7,3.4)),Prim('ellip','white',(0,-.9,10.5),(1.7,.6,1.8)),Prim('ellip','red',(0,-1.3,10.5),(.8,.5,.9))])
prop('p_rack',[B('woodd',(0,1.6,7.6),(10,.7,7)),B('wood',(0,.2,1),(10,1.8,1)),B('wood',(0,.4,9.6),(10,.9,.5))]+[C('gun',(x,-.2,2.4),(x+.2,.4,13),.7) for x in(-7.4,-4.4,-1.4,1.6,4.6,7.6)]+[C('wood',(x,-.4,2),(x,-.2,5),.95) for x in(-7.4,-1.4,4.6)])
def mt(n,p,q):
    if n=='paper' and q[2]>.6:
        a=hsh(math.floor(p[0]/1.7),math.floor(p[1]/1.6))
        if abs(p[1]-math.sin(p[0]*.4)*1.2)<.5: return 'liqb'
        return 'mapc' if a>.55 else 'red' if a<.1 else 'paper'
    return n
prop('p_map',[B('woodd',(0,0,6),(13,6.6,.9))]+L((-11,11),(-5,5),5.4,'woodd')+[B('paper',(0,0,7.1),(11,5.2,.2)),C('red',(-4,1,7),(-4,1,9.4),.4),S('red',(-4,1,9.6),.8),C('blue',(5,-1.6,7),(5,-1.6,9.4),.4),S('blue',(5,-1.6,9.6),.8),C('iron',(10,4,7),(10,4,12),.4),Prim('cone','winl',(10,4,11.4),(10,4,13.6),2,.8)],mt)
prop('p_gen',[B('yel',(0,0,5),(7,4,3.6),.5),B('gun',(0,0,1),(7.4,4.2,.9)),B('gun',(-3,-4.1,5),(2.4,.2,2)),B('scr',(3.4,-4.1,6),(1.4,.2,.9)),C('iron',(4.6,1.6,8),(4.6,1.6,12),.7),S('red',(5.6,-4.1,4),.5)])
prop('p_iv',[C('steel',(0,0,.3),(0,0,14),.35),C('steel',(-2,0,14),(2,0,14),.3),E('liqb',(-1.8,-.2,11.8),(1.2,.7,1.8)),B('iron',(0,0,.4),(2,2,.3))])
prop('p_medcab',[B('white',(0,1,8),(6.4,2.6,8),.3),B('glass',(-3,-1.7,11),(2.4,.2,3.6)),B('red',(3,-1.8,11.4),(.7,.2,2)),B('red',(3,-1.8,11.4),(2,.2,.7)),B('steel',(0,-1.8,3.4),(5.4,.2,2.2))])
prop('p_cot',[B('iron',(0,0,2.4),(5,8,.5)),B('oliv',(0,-1.4,3.8),(4.6,6.2,1),.8),E('white',(0,5.6,4.4),(3.4,1.8,1.2))]+L((-4.4,4.4),(-7,7),2.2))
prop('p_bunk',[B('oliv',(0,0,3.6),(7.4,3.8,.9),.6),B('oliv',(0,0,12.4),(7.4,3.8,.9),.6),E('white',(-5.4,0,4.8),(1.6,2.6,1)),E('white',(-5.4,0,13.6),(1.6,2.6,1))]+L((-7.4,7.4),(-3.6,3.6),16))
prop('p_light',[C('iron',(0,0,0),(0,0,20),.6),C('iron',(0,0,20),(4,-1,22),.5),B('winl',(5,-1.2,21.6),(1.7,.9,.5)),B('iron',(0,0,.8),(1.3,1.3,.8))])
prop('p_tent',[Prim('cone','oliv',(0,0,0),(0,0,12),9.4,1),C('wood',(0,0,8),(0,0,14),.4),E('dark',(0,-8,3),(2.4,2.4,4))])
prop('p_fire',[C('trunk',(-3,-1.4,.7),(3,1.4,.7),.8),C('trunk',(-3,1.4,.7),(3,-1.4,.7),.8)]+[S('stone',(math.cos(a)*4.4,math.sin(a)*3.8,.6),1.1) for a in [i*.785 for i in range(8)]])
prop('p_tower',L((-6,6),(-5,5),17,'woodd')+[B('wood',(0,0,17.6),(8,7,.8)),B('sand',(0,-6.4,20.4),(8,1,2.2),.6),B('sand',(-7.4,0,20.4),(1,6,2.2),.6),B('sand',(7.4,0,20.4),(1,6,2.2),.6),C('woodd',(-6,-5,4),(6,-5,14),.4),C('woodd',(6,-5,4),(-6,-5,14),.4),C('iron',(5,3,18),(5,3,26),.4),B('winl',(5,2,26),(1.6,1,1.2))])
prop('p_wire',sum([[Prim('torus','steel',(x,0,2.6),2.7,.32,local=None)] for x in(-5,0,5)],[])+[C('steel',(-7.6,0,.6),(-4,0,5),.35),C('steel',(-7.6,0,5),(-4,0,.6),.35),C('steel',(-2,0,.6),(2,0,5),.35),C('steel',(-2,0,5),(2,0,.6),.35),C('steel',(4,0,.6),(7.6,0,5),.35),C('steel',(4,0,5),(7.6,0,.6),.35),C('steel',(-7.8,0,3),(7.8,0,3),.3)])
prop('p_couch',[B('bag',(0,0,2.6),(8,3.6,2.2),.9),B('bag',(0,2.8,6),(8,1.2,3),.9),B('bag',(-8,0,4.6),(1.2,3.8,2.2),.8),B('bag',(8,0,4.6),(1.2,3.8,2.2),.8)])
prop('p_stove',[B('steel',(0,0,4),(5,3.4,4),.3),CY('gun',(-2,-.4,8.3),1.6,.3),CY('gun',(2.2,-.4,8.3),1.6,.3),CY('red',(-2,-.4,9.6),1.4,1.1),B('gun',(0,-3.5,3.6),(3.4,.2,2))])
prop('p_crates',[B('wood',(-3,0,3.2),(3.8,3.8,3.2),.2),B('woodd',(4.6,.6,2.6),(3,3,2.6),.2),B('oliv',(-2,.4,8.4),(3,2.4,1.8),.2)],lambda n,p,q:'woodd' if n=='wood' and (frac(p[2]/2.2)<.14 or abs(abs(p[0]+3)-3.4)<.25) else n)
