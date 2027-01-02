"""Plaza Mayor y Plaza del Fuerte, Buenos Aires, 1806. Genera plaza.glb.
Ejes Blender: x = norte, y = oeste, z = arriba. Origen: centro de la Recova. En three.js: x = norte, z = este.
Planta: plano de 1867 (manzanas, Recova) y plano del Fuerte de c.1800, ambos en Schavelzon et al. 2019."""
import os
AQUI=os.path.dirname(os.path.abspath(__file__)); SITIO=os.path.join(os.path.dirname(AQUI),'mundo','plaza')      # blender/ y donde el juego busca lo de la plaza
exec(open(os.path.join(AQUI,'recova.py')).read().split("if __name__")[0])
import random
from mathutils import Matrix
R=random.Random(1806)
S67=130.8/336                                   # m por px del plano de 1867 (manzana + calle = 151 varas)
def P67(px,py): return ((px-765)*S67, -(py-326)*S67)
# ---- Recova a escala real, centrada ----
K=130.8/(2*(X0+N*MOD)); T=Matrix.Translation((0,-(PROF/2)*K,0))@Matrix.Scale(K,4)
bpy.context.view_layer.update()
for o in list(col.objects):
    if o.location.z<-40: bpy.data.objects.remove(o); continue
    o.matrix_world=T@o.matrix_world
# ---- materiales extra ----
def M(n,c): return mat(n,c)
ROSA=M('cal_rosa',(.62,.38,.30)); OCRE=M('cal_ocre',(.66,.50,.28)); GRIS=M('cal_gris',(.55,.52,.46)); LAD=M('ladrillo',(.42,.19,.12)); LADV=M('ladrillo_fuerte',(.36,.22,.16))
TEJ=M('teja',(.42,.17,.09)); PIE=M('losa',(.36,.33,.29)); VERDE=M('madera_verde',(.10,.17,.12)); AZO=M('azotea',(.45,.30,.22)); BRO=M('bronce',(.09,.08,.05)); PAT=M('tapia',(.40,.29,.19))
class Acc:
    def __init__(s): s.b={}
    def bm(s,m): return s.b.setdefault(m.name,(bmesh.new(),m))[0]
    def face(s,m,pts):
        b=s.bm(m); 
        try: b.faces.new([b.verts.new(p) for p in pts])
        except ValueError: pass
    def box(s,m,F,u0,u1,v0,v1,z0,z1,bottom=False):
        p=[F(*q) for q in((u0,v0,z0),(u1,v0,z0),(u1,v1,z0),(u0,v1,z0),(u0,v0,z1),(u1,v0,z1),(u1,v1,z1),(u0,v1,z1))]
        for f in((4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))+(((3,2,1,0),) if bottom else ()): s.face(m,[p[i] for i in f])
    def poly(s,m,pts,z0,z1,top=None):
        """prisma vertical de planta poligonal"""
        n=len(pts)
        for i in range(n):
            a,b=pts[i],pts[(i+1)%n]; s.face(m,[(*a,z0),(*b,z0),(*b,z1),(*a,z1)])
        for t in geometry.tessellate_polygon([[Vector((*p,0)) for p in pts]]): s.face(top or m,[(*pts[i],z1) for i in t])
    def wallh(s,m,F,loops,v0,v1):
        """muro (plano u-z) con vanos, espesor v0..v1"""
        fl=[p for l in loops for p in l]
        for t in geometry.tessellate_polygon([[Vector((x,z,0)) for x,z in l] for l in loops]):
            s.face(m,[F(fl[i][0],v0,fl[i][1]) for i in t]); s.face(m,[F(fl[i][0],v1,fl[i][1]) for i in t])
        for l in loops:
            for i in range(len(l)):
                a,b=l[i],l[(i+1)%len(l)]; s.face(m,[F(a[0],v0,a[1]),F(b[0],v0,b[1]),F(b[0],v1,b[1]),F(a[0],v1,a[1])])
    def gable(s,m,F,u0,u1,v0,v1,z,h,along='u',ov=.4):
        if along=='u':
            v=(v0+v1)/2; u0-=ov;u1+=ov;v0-=ov;v1+=ov
            for q in([(u0,v0,z),(u1,v0,z),(u1,v,z+h),(u0,v,z+h)],[(u0,v1,z),(u1,v1,z),(u1,v,z+h),(u0,v,z+h)],[(u0,v0,z),(u0,v1,z),(u0,v,z+h)],[(u1,v0,z),(u1,v1,z),(u1,v,z+h)]): s.face(m,[F(*p) for p in q])
        else:
            u=(u0+u1)/2; u0-=ov;u1+=ov;v0-=ov;v1+=ov
            for q in([(u0,v0,z),(u0,v1,z),(u,v1,z+h),(u,v0,z+h)],[(u1,v0,z),(u1,v1,z),(u,v1,z+h),(u,v0,z+h)],[(u0,v0,z),(u1,v0,z),(u,v0,z+h)],[(u0,v1,z),(u1,v1,z),(u,v1,z+h)]): s.face(m,[F(*p) for p in q])
    def lathe(s,m,c,prof,seg=20,sq=None):
        R_=[[(c[0]+r*math.cos(2*math.pi*(i+.5)/seg),c[1]+r*math.sin(2*math.pi*(i+.5)/seg),c[2]+z) for i in range(seg)] for r,z in prof]
        b=s.bm(m); V=[[b.verts.new(p) for p in r] for r in R_]
        for A,B in zip(V,V[1:]):
            for i in range(seg): b.faces.new((A[i],A[(i+1)%seg],B[(i+1)%seg],B[i]))
        b.faces.new(V[-1])
    def flush(s,prefix):
        for n,(b,m) in s.b.items():
            bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0005); obj(f'{prefix}__{n}',b,m,30)
def frame(p,q):
    """u de p a q, v hacia la izquierda de p->q (hacia adentro de la manzana si se recorre antihorario)"""
    p=Vector(p);q=Vector(q);d=(q-p).normalized();n=Vector((-d.y,d.x)); L=(Vector(q)-Vector(p)).length
    return (lambda u,v,z:(p.x+d.x*u+n.x*v,p.y+d.y*u+n.y*v,z)),L
ID=lambda x,y,z:(x,y,z)

# ================= CABILDO (11 arcos, dos plantas, torre) =================
# Aca van la fachada, las galerias, el techo y la torre. De la pared del fondo de la galeria (v = 4.6) para adentro lo hace mundo/cabildo/levantar.mjs, con los numeros de mundo/cabildo/planta.js
A=Acc(); mod=5.4; c0=-31.0; y0=152.0
F=lambda u,v,z:(c0+u,y0+v,z)
half=5.5*mod; H1=5.6; H2=11.0; W=3.5
for lvl,(zb,imp,ht) in enumerate(((0,3.0,H1),(H1,3.0,H2))):
    out=[(-half,zb)]
    for i in range(-5,6): out+=arch(i*mod,W,zb+imp,16,1,zb)
    out+=[(half,zb),(half,ht),(-half,ht)]
    A.wallh(CAL,F,[out],0,.9)
    for i in range(-5,6): A.wallh(CAL,F,[band(i*mod,W,zb+imp,.22,16)],-.08,0)
    for i in range(-5,7):
        u=(i-.5)*mod; A.box(CAL,F,max(u-.55,-half),min(u+.55,half),-.16,0,zb,ht-.5); A.box(CAL,F,max(u-.65,-half),min(u+.65,half),-.22,0,zb,zb+.5)
    A.box(CAL,F,-half-.1,half+.1,-.35 if lvl else -.25,.1,ht-.45,ht)
A.box(PIE,F,-half,half,.1,4.6,H1-.35,H1,True); A.box(PIE,F,-half-.3,half+.3,-1.3,0,H1-.12,H1+.1,True)     # entrepiso y balcon
for z in(H1+.25,H1+1.1): A.box(HIE,F,-half-.25,half+.25,-1.26,-1.2,z,z+.06)
for j in range(int(2*half/.32)): A.box(VERDE,F,-half+j*.32,-half+j*.32+.05,-1.25,-1.2,H1+.1,H1+1.1)
for i in range(-11,12): A.box(MAD,F,i*mod/2-.08,i*mod/2+.08,-1.25,0,H1-.32,H1-.12,True)
for s in(-1,1): A.box(CAL,F,*sorted((s*half,s*(half-.6))),.9,4.6,0,H2)
for q in([(-1,-.6,0),(1,-.6,0),(1,7.4,3.6),(-1,7.4,3.6)],[(-1,17.1,0),(1,17.1,0),(1,7.4,3.6),(-1,7.4,3.6)],[(-1,-.6,0),(-1,17.1,0),(-1,7.4,3.6)],[(1,-.6,0),(1,17.1,0),(1,7.4,3.6)]): A.face(TEJ,[F(s*(half+.4),v,H2+z) for s,v,z in q])      # el techo: la caida de atras es mas larga, porque el cuerpo de dos pisos termina a 16,70 del frente
# cuerpo central y torre
A.box(CAL,F,-3.3,-2.2,-.5,0,0,H2+1.0); A.box(CAL,F,2.2,3.3,-.5,0,0,H2+1.0); A.box(CAL,F,-3.5,3.5,-.6,1.2,H2,H2+.55)
fr=[(-3.4,H2+.5)]+[(-3.4+1.0*math.sin(i/8*math.pi/2),H2+.5+2.6*(i/8)) for i in range(1,9)]+[(-1.6,H2+3.1)]+[(1.6*math.cos(math.pi-math.pi*i/10),H2+3.1+1.0*math.sin(math.pi*i/10)) for i in range(1,10)]+[(1.6,H2+3.1)]+[(3.4-1.0*math.sin(i/8*math.pi/2),H2+.5+2.6*(i/8)) for i in range(8,0,-1)]+[(3.4,H2+.5)]
A.wallh(CAL,F,[fr],-.3,.6)
for s in(-1,1):
    A.box(CAL,F,s*3.1-.35,s*3.1+.35,-.5,.3,H2+.5,H2+2.0); A.lathe(CAL,F(s*3.1,-.1,H2+2.0),[(.3,0),(.14,.2),(.3,.55),(.26,.9),(.05,1.5)],10)
tb=2.7; tz=H2+7.6
A.box(CAL,F,-tb,tb,.9,.9+2*tb,H2,tz); A.box(CAL,F,-tb-.25,tb+.25,.65,1.15+2*tb,tz-.4,tz)
A.lathe(PIE,F(0,.86,tz-2.2),[(0,0)],20) if False else None
cl=[(1.15*math.cos(2*math.pi*i/24),tz-2.3+1.15*math.sin(2*math.pi*i/24)) for i in range(24)]; A.wallh(PIE,F,[cl],.78,.92)
cl2=[(.95*math.cos(2*math.pi*i/24),tz-2.3+.95*math.sin(2*math.pi*i/24)) for i in range(24)]; A.wallh(CAL,F,[cl2],.72,.8)
# las agujas del reloj no van en el modelo: las pone el visor, en hora
t2=2.25; z2=tz+5.2; ctr=.9+tb
for sgn in(0,1,2,3):
    a=sgn*math.pi/2; ca,sa=round(math.cos(a)),round(math.sin(a))
    G=(lambda ca,sa:lambda u,v,z:F(u*ca-v*sa,ctr+u*sa+v*ca,z))(ca,sa)
    A.wallh(CAL,G,[[(-t2,tz)]+arch(0,1.9,tz+3.0,12,1,tz+.7)+[(t2,tz),(t2,z2),(-t2,z2)] if False else [(-t2,tz),(t2,tz),(t2,z2),(-t2,z2)],arch(0,1.9,tz+3.0,12,1,tz+.7)],-t2,-t2+.6)
A.box(CAL,F,-t2-.3,t2+.3,ctr-t2-.3,ctr+t2+.3,z2,z2+.45,True)
A.lathe(URN,F(0,ctr,z2+.45),[(2.1,0),(2.0,.7),(1.55,1.5),(.8,2.1),(.65,2.3),(.65,3.0),(.75,3.1),(.35,3.7),(.1,4.2),(.05,5.6)],8)
A.lathe(BRO,F(0,ctr,tz+2.6),[(.75,0),(.6,.35),(.42,.9),(.3,1.2),(.05,1.3)],14)
A.flush('cabildo')

# ================= CATEDRAL sin fachada =================
A=Acc(); x0=82.0; yc=113.0                       # frente mirando al sur (x-), nave hacia el norte
F=lambda u,v,z:(x0+u,yc+v,z)
nw=7.2; aw=15.5; L_=60
gb=[(-nw,0),(nw,0),(nw,19),(0,22.5),(-nw,19)]
Gf=lambda u,v,z:F(v,-u,z)
A.wallh(LAD,Gf,[gb,arch(0,8.6,10.5,20,1,6.2)],0,1.3); A.box(LADV,Gf,-4.3,4.3,1.1,1.5,6,15.5)
A.wallh(LAD,Gf,[[(-aw-2.5,0)]+arch(0,3.4,3.4,12)+[(aw+2.5,0),(aw+2.5,5.6),(-aw-2.5,5.6)]],-9.5,-8.6)   # muro bajo del portico nunca hecho
for s in(-1,1): A.box(LAD,Gf,*sorted((s*(aw+2.5),s*(aw+1.6))),-8.6,0,0,5.0)
A.box(MAD,Gf,-1.7,1.7,-.1,.05,0,4.6)
for s in(-1,1):
    lo,hi=sorted((s*nw,s*aw)); A.box(LAD,Gf,lo,hi,0,1,0,12.5); A.box(LAD,F,1,L_,*sorted((-s*nw,-s*aw)),0,12.5)
    for i in range(7):                             # ventanas y contrafuertes de los flancos
        u=5+i*7.6; vv=-s*aw
        A.wallh(CAL,(lambda vv,s:lambda a,b,z:F(a,vv-s*b,z))(vv,s),[arch(u,2.2,8.6,10,1,6.2)],0,.12); A.wallh(HIE,(lambda vv,s:lambda a,b,z:F(a,vv-s*b,z))(vv,s),[arch(u,1.5,8.6,10,1,6.6)],.1,.16)
        A.box(LAD,F,u+3.1,u+4.5,*sorted((vv,vv-s*1.1)),0,11)
    A.box(TEJ,F,0,L_,*sorted((-s*nw,-s*(aw+.4))),12.5,13.0)
A.box(LAD,F,1.2,L_,-nw,nw,12,19)
A.gable(TEJ,F,1.2,L_,-nw,nw,19,3.5,'u',.3)
A.box(LAD,F,38,56,-aw-1.5,aw+1.5,0,18.5); A.gable(TEJ,F,38,56,-aw-1.5,aw+1.5,18.5,3.2,'v',.3)
c=CUP=(x0+47,yc,18.5)
A.lathe(CAL,c,[(8.2,0),(8.2,3.6),(8.5,3.7),(8.5,4.2),(7.7,4.3),(7.7,10.4),(8.3,10.6),(8.3,11.3)],32)
for i in range(8):
    a=2*math.pi*(i+.5)/8; G=(lambda a:lambda u,v,z:(c[0]+math.cos(a)*(7.55+v)-math.sin(a)*u,c[1]+math.sin(a)*(7.55+v)+math.cos(a)*u,z))(a)
    A.wallh(HIE,G,[arch(0,1.9,c[2]+8.2,10,1,c[2]+5.2)],.0,.22)
A.lathe(M('cal_cupula',(.50,.48,.43)),(c[0],c[1],c[2]+11.3),[(7.9*math.cos(i/12*math.pi/2*.93),9.0*math.sin(i/12*math.pi/2*.93)) for i in range(13)],32)
A.lathe(CAL,(c[0],c[1],c[2]+20.1),[(1.5,0),(1.4,2.6),(1.8,2.8),(1.5,3.1),(.8,4.2),(.12,4.9),(.06,6.6)],12)
A.flush('catedral')

# ================= PIEZAS QUE SE REPITEN (se exportan una vez y three.js las instancia) =================
VEN=M('ventana_luz',(.9,.45,.12)); VID=M('vidrio',(.02,.025,.03)); AZUL=M('madera_azul',(.10,.16,.24)); VER=M('vereda',(.30,.17,.11)); CUPU=M('cal_cupula',(.50,.48,.43))      # las cupulas, encaladas: los azulejos celestes llegaron de Francia recien hacia 1860
PZ={}; INS={}
def pieza(n):
    a=Acc(); PZ[n]=a; INS[n]=[]; return a
def poner(n,F,u,h,sx=1.0,sy=1.0,v=0.0):
    a=F(u,v,h); b=F(u,v-1,h); INS[n].append([round(a[0],3),round(a[2],3),round(-a[1],3),round(math.atan2(b[0]-a[0],-(b[1]-a[1])),4),round(sx,3),round(sy,3)])
def hoja(a,m,x0,x1,z0,z1,v,pan=3):            # hoja de madera con tableros
    a.box(m,ID,x0,x1,v,v+.05,z0,z1,True); w=x1-x0; hh=(z1-z0-.1)/pan
    for i in range(pan):
        b0=z0+.1+i*hh; a.box(m,ID,x0+.08,x1-.08,v-.022,v,b0,b0+hh-.1,True); a.box(m,ID,x0+.14,x1-.14,v-.04,v-.02,b0+.06,b0+hh-.16,True)
# ventana con reja volada: vano 1,15 x 2,0
a=pieza('reja')
a.box(CAL,ID,-.74,.74,-.36,.02,-.16,-.03,True); a.box(CAL,ID,-.68,.68,-.30,.0,-.24,-.16,True); a.box(CAL,ID,-.74,.74,-.36,.02,2.05,2.17,True); a.box(CAL,ID,-.80,.80,-.40,.02,2.17,2.24,True)
for i in range(9): x=-.60+i*.15; a.box(HIE,ID,x-.009,x+.009,-.29,-.272,-.03,2.05)
for s in(-1,1):
    for v in(-.20,-.10): a.box(HIE,ID,s*.60-.009,s*.60+.009,v-.009,v+.009,-.03,2.05)
for z in(.22,.86,1.5,1.92):
    a.box(HIE,ID,-.615,.615,-.297,-.267,z-.007,z+.007,True)
    for s in(-1,1): a.box(HIE,ID,s*.60-.012,s*.60+.012,-.29,0,z-.007,z+.007,True)
for s in(-1,1): a.box(MAD,ID,*sorted((s*.575,s*.52)),.12,.24,0,2.0,True)
a.box(MAD,ID,-.575,.575,.12,.24,1.94,2.0,True); a.box(MAD,ID,-.575,.575,.12,.24,0,.06,True)
for s in(-1,1): hoja(a,VERDE,*sorted((s*.015,s*.52)),.06,1.94,.16,3)
# la misma, con un postigo abierto y luz de vela adentro
a=pieza('reja_luz'); a.b=None; a.b={}
def copia(o,d):
    for n_,(b,m) in PZ[o].b.items(): c=d.bm(m); me=bpy.data.meshes.new('t'); b.to_mesh(me); c.from_mesh(me)
copia('reja',a); a.box(VEN,ID,-.50,-.02,.10,.12,.10,1.90,True); a.box(MAD,ID,-.27,-.25,.08,.13,.06,1.94,True); a.box(MAD,ID,-.52,-.02,.08,.13,.95,.98,True)
# puerta de dos hojas: vano 1,5 x 2,9
for nm,mt in(('puerta',MAD),('puerta_v',VERDE),('puerta_a',AZUL)):
    a=pieza(nm); a.box(PIE,ID,-.86,.86,-.30,.32,0,.13); a.box(PIE,ID,-.75,.75,-.02,.32,.13,.20)
    for s in(-1,1):
        a.box(mt,ID,*sorted((s*.75,s*.68)),.16,.30,.2,2.9,True); hoja(a,mt,*sorted((s*.008,s*.68)),.2,2.82,.22,4)
        for z in(.55,1.3,2.05): a.box(HIE,ID,*sorted((s*.10,s*.62)),.165,.18,z,z+.035,True)
        a.lathe(HIE,(s*.09,.17,1.25),[(.05,-.05),(.05,.05),(.01,.06)],8)
    a.box(mt,ID,-.75,.75,.16,.30,2.82,2.9,True)
# portales de revoque
a=pieza('portal')
for s in(-1,1): a.box(CAL,ID,*sorted((s*.77,s*1.05)),-.12,.02,.0,3.0); a.box(CAL,ID,*sorted((s*.74,s*1.09)),-.17,.02,.0,.45); a.box(CAL,ID,*sorted((s*.74,s*1.09)),-.17,.02,2.86,3.02)
a.box(CAL,ID,-1.05,1.05,-.12,.02,3.0,3.28,True); a.box(CAL,ID,-1.18,1.18,-.26,.02,3.28,3.38,True); a.box(CAL,ID,-1.26,1.26,-.33,.02,3.38,3.45,True)
a=pieza('portal_f'); copia('portal',a)
fr2=[(-1.22,3.45),(1.22,3.45)]+[(1.22*math.cos(math.pi*i/14),3.45+.72*math.sin(math.pi*i/14)) for i in range(1,14)]
a.wallh(CAL,ID,[fr2],-.18,.1); a.wallh(CAL,ID,[band(0,2.3,3.45,.12,14,.60)],-.28,-.12); a.lathe(CAL,(0,-.05,4.12),[(.16,0),(.08,.12),(.18,.3),(.14,.5),(.03,.72)],16)
for s in(-1,1): a.lathe(CAL,(s*1.1,-.12,3.45),[(.13,0),(.06,.1),(.14,.26),(.1,.42),(.02,.6)],16)
# balcon con puerta: vano 1,1 x 2,5
a=pieza('balcon')
a.box(PIE,ID,-1.05,1.05,-.82,.02,-.16,-.04,True); a.box(CAL,ID,-.98,.98,-.70,.02,-.24,-.16,True)
for s in(-1,1):
    for k in range(4): a.box(CAL,ID,s*.72-.07,s*.72+.07,-.60+k*.15,.0,-.24-(k+1)*.09,-.24-k*.09,True)
for i in range(15): x=-1.0+i*2/14; a.box(HIE,ID,x-.008,x+.008,-.788,-.772,-.04,.95)
for s in(-1,1):
    for k in range(5): a.box(HIE,ID,s*1.0-.008,s*1.0+.008,-.65+k*.145-.008,-.65+k*.145+.008,-.04,.95)
    a.box(HIE,ID,s*1.0-.02,s*1.0+.02,-.80,0,.93,.965,True); a.box(HIE,ID,s*1.0-.012,s*1.0+.012,-.79,0,.06,.08,True); a.lathe(BRO,(s*1.0,-.78,.96),[(.035,0),(.045,.05),(.01,.09)],8)
a.box(HIE,ID,-1.02,1.02,-.80,-.76,.93,.965,True); a.box(HIE,ID,-1.0,1.0,-.792,-.768,.06,.08,True)
for s in(-1,1): a.box(MAD,ID,*sorted((s*.55,s*.49)),.14,.26,0,2.5,True); hoja(a,VERDE,*sorted((s*.01,s*.49)),.03,2.44,.18,4)
a.box(MAD,ID,-.55,.55,.14,.26,2.44,2.5,True)
for s in(-1,1): a.box(CAL,ID,*sorted((s*.56,s*.72)),-.06,.02,0,2.66)
a.box(CAL,ID,-.72,.72,-.06,.02,2.5,2.68,True); a.box(CAL,ID,-.86,.86,-.20,.02,2.68,2.78,True)
a=pieza('gargola'); 
for i in range(5):
    q0,q1=math.pi*i/5,math.pi*(i+1)/5; a.face(TEJ,[(-.09*math.cos(q0),-.62,-.09*math.sin(q0)),(-.09*math.cos(q1),-.62,-.09*math.sin(q1)),(-.09*math.cos(q1),.1,-.09*math.sin(q1)+.05),(-.09*math.cos(q0),.1,-.09*math.sin(q0)+.05)])
a=pieza('pinaculo'); a.box(CAL,ID,-.22,.22,-.22,.22,0,.32); a.box(CAL,ID,-.27,.27,-.27,.27,.32,.38,True); a.lathe(CAL,(0,0,.38),[(.10,0),(.08,.06),(.20,.24),(.22,.40),(.14,.54),(.16,.58),(.05,.76),(.06,.82),(.01,.92)],20)
a=pieza('balaustre'); a.box(CAL,ID,-.5,.5,.06,.24,0,.12); a.box(CAL,ID,-.5,.5,.02,.28,.70,.82,True)
for i in range(4): a.lathe(CAL,(-.375+i*.25,.15,.12),[(.07,0),(.05,.06),(.085,.2),(.045,.4),(.05,.5),(.075,.58)],12)
a=pieza('poste'); a.lathe(MAD,(0,0,-.1),[(.10,0),(.095,1.0),(.105,1.02),(.10,1.12),(.04,1.17)],8)
a=pieza('chimenea'); a.box(LAD,ID,-.35,.35,-.3,.3,0,1.6); a.box(CAL,ID,-.42,.42,-.37,.37,1.6,1.7,True); a.gable(TEJ,ID,-.35,.35,-.3,.3,2.0,.3,'u',.06)
for s in(-1,1):
    for q in(-1,1): a.box(LAD,ID,s*.29-.06,s*.29+.06,q*.24-.06,q*.24+.06,1.7,2.0)
a=pieza('aljibe'); a.lathe(CAL,(0,0,0),[(.78,0),(.78,.16),(.66,.2),(.66,.82),(.74,.86),(.74,.96),(.52,.96),(.52,.3)],32)
for s in(-1,1): a.box(HIE,ID,s*.70-.025,s*.70+.025,-.025,.025,.9,2.2)
for i in range(8): q0,q1=math.pi*i/8,math.pi*(i+1)/8; a.wallh(HIE,ID,[[(.725*math.cos(q0),2.2+.5*math.sin(q0)),(.725*math.cos(q1),2.2+.5*math.sin(q1)),(.675*math.cos(q1),2.2+.45*math.sin(q1)),(.675*math.cos(q0),2.2+.45*math.sin(q0))]],-.025,.025)
a.box(MAD,ID,-.02,.02,-.02,.02,.9,2.6)
a=pieza('mechinal'); a.box(MAD,ID,-.08,.08,-.012,.0,-.08,.08,True)
a=pieza('viga'); a.box(MAD,ID,-.085,.085,0,1,-.17,0,True)               # un tirante; sy = largo
a=pieza('bala'); a.lathe(HIE,(0,0,0),[(.02,0),(.07,.02),(.095,.09),(.07,.16),(.01,.18)],8)
ARB=[]

# ================= CASAS =================
A=Acc(); FAR=[]
def farol(F,u,h=2.75,v=-.55):
    a=F(u,v,h); b=F(u,v-1,h); FAR.append([round(a[0],2),round(a[2],2),round(-a[1],2),round(b[0]-a[0],3),round(-(b[1]-a[1]),3)])
def moldura(F,u0,u1,h,m=None,esc=1.0):
    for v,z0,z1 in((.10,.40,.30),(.18,.30,.14),(.27,.14,0)): A.box(m or CAL,F,u0-.02,u1+.02,-v*esc,.02,h-z0*esc,h-z1*esc,True)
def frente(F,u0,u1,h,floors,m,hg=4.75,puertas=None,n=None,arc=False,luz=.22,port=True,vp=('puerta','puerta_v','puerta_a'),esp=.36,top=None):
    """muro de frente con vanos de verdad (36 cm de profundidad) y piezas instanciadas adentro"""
    w=u1-u0; n=n or max(1,int(w/3.2)); s=w/n; puertas=(n//2,) if puertas is None else puertas; out=[(u0,0)]; ho=[]; dp=R.choice(vp); pt=R.random()
    for i in range(n):
        c=u0+s*(i+.5)
        if i in puertas and s>1.9:
            if arc: out+=arch(c,1.5,2.45,10); 
            else: out+=[(c-.75,0),(c-.75,2.9),(c+.75,2.9),(c+.75,0)]
            poner(dp,F,c,0); 
            if port and not arc: poner('portal_f' if pt<.35 and h>4.9 else 'portal',F,c,0)
            if arc: A.wallh(CAL,F,[band(c,1.5,2.45,.24,10)],-.10,0)
        elif s>1.7: ho.append([(c-.575,.95),(c+.575,.95),(c+.575,2.95),(c-.575,2.95)]); poner('reja_luz' if R.random()<luz else 'reja',F,c,.95)
        for f in range(1,floors):
            if s>1.7: z=hg*f+.12; ho.append([(c-.55,z),(c+.55,z),(c+.55,z+2.5),(c-.55,z+2.5)]); poner('balcon',F,c,z)
    A.wallh(m,F,[out+[(u1,0),(u1,h),(u0,h)]]+ho,0,esp)
    for f in range(1,floors): A.box(CAL,F,u0,u1,-.08,0,hg*f-.30,hg*f-.14,True)
    return s,n
def vereda(F,u0,u1,post=False):              # "apenas una vara de ancho" (Wilde): 87 cm
    A.box(VER,F,u0,u1,-.87,0,-.2,.10); A.box(PIE,F,u0,u1,-1.0,-.87,-.2,.12)
    if post:
        k=max(1,int((u1-u0)/3.4))
        for i in range(k): poner('poste',F,u0+(u1-u0)*(i+.5)/k,0,1,R.uniform(.92,1.05),v=-1.22)
def house(F,u0,u1,floors,m,dep,shop=False,arc=False,detail=True,post=False,esq=False):   # esq: del lado u1 hay otra calle, y ese costado tambien lleva ventanas
    w=u1-u0; hg=4.75; h=(R.uniform(4.2,4.7) if shop else R.uniform(4.7,5.5))+(floors-1)*4.5; fd=min(7,dep*.4); teja=floors==1 and not arc and R.random()<(.5 if shop else .2)
    if not detail:
        A.box(m,F,u0,u1,0,fd,0,h); n=max(1,int(w/3.4)); 
        for i in range(n):
            c=u0+w*(i+.5)/n; A.box(MAD,F,c-.5,c+.5,-.03,0,0 if i==n//2 else 1,2.8)
            for f in range(1,floors): A.box(MAD,F,c-.5,c+.5,-.03,0,hg*f+.2,hg*f+2.6)
        A.box(CAL,F,u0,u1,-.15,0,h-.25,h)
    else:
        n=max(1,int(w/(3.0 if shop else 3.25))); d=n//2
        s,n=frente(F,u0,u1,h,floors,m,hg,tuple(range(n)) if shop or arc else (d,),n,arc,port=not shop)
        A.box(m,F,u0,u1-(.36 if esq else 0),.36,fd,0,h-.02)
        if esq: F2=lambda a,v,z:F(u1-v,a,z); frente(F2,0,fd,h,floors,m,hg,(),2); A.box(GRIS,F2,0,fd,-.06,0,0,.62); vereda(F2,-1,fd); (teja or moldura(F2,0,fd,h))
        moldura(F,u0,u1,h); A.box(R.choice([m,GRIS,CAL]),F,u0,u1,-.06,0,0,.62); vereda(F,u0,u1,post)
        if R.random()<.35:
            for q in(u0+.02,u1-.42): A.box(CAL,F,q,q+.4,-.09,0,.62,h-.4)
        if shop or arc: [farol(F,u0+s*(i+1),2.45,-.45) for i in range(0,max(1,n-1),2) if R.random()<.8]
        elif R.random()<.62: farol(F,u0+s*(d+.5)+1.45,2.85)
    if teja: A.gable(TEJ,F,u0-.2,u1+.2,0,fd,h,1.9,'u',.42); A.wallh(m,lambda a_,b_,c_:F(b_,a_,c_),[[(0,h),(fd,h),(fd/2,h+1.7)]],u0,u0+.2); A.wallh(m,lambda a_,b_,c_:F(b_,a_,c_),[[(0,h),(fd,h),(fd/2,h+1.7)]],u1-.2,u1)
    else:
        ph=R.uniform(.7,1.05); A.box(AZO,F,u0+.3,u1-.3,.3,fd-.3,h-.02,h+.03); k=R.random(); A.box(m,F,u0,u0+.3,.3,fd,h,h+ph); A.box(m,F,u1-.3,u1,.3,fd,h,h+ph); A.box(m,F,u0,u1,fd-.3,fd,h,h+ph*.8)
        if detail and k<.22:
            q=max(1,int((w-.8)/1.0)); L=(w-.8)/q; A.box(m,F,u0,u0+.4,0,.3,h,h+.95); A.box(m,F,u1-.4,u1,0,.3,h,h+.95); [poner('balaustre',F,u0+.4+L*(i+.5),h,L,1.1) for i in range(q)]
        else:
            A.box(m,F,u0,u1,0,.3,h,h+ph); A.box(CAL,F,u0-.03,u1+.03,-.06,.36,h+ph,h+ph+.09,True)
            if detail and k>.62: [poner('pinaculo',F,u0+.25+(w-.5)*i/max(1,round(w/5)),h+ph+.09,.85,.9,v=.15) for i in range(max(1,round(w/5))+1)]
        if detail: [poner('gargola',F,u0+w*(i+.5)/max(1,int(w/4.5)),h+.12) for i in range(max(1,int(w/4.5)))]
        if R.random()<.4: poner('chimenea',F,u0+w*R.uniform(.25,.75),h,1,R.uniform(.8,1.1),v=fd*.7)
    if shop and not teja and detail:
        for dz in(0,.1): A.face(TEJ,[F(*p) for p in((u0,-1.7,2.98-dz),(u1,-1.7,2.98-dz),(u1,0,3.75-dz),(u0,0,3.75-dz))])
        q=int(w/3.0); [A.box(MAD,F,u0+.1+i*(w-.3)/max(1,q),u0+.22+i*(w-.3)/max(1,q),-1.62,-1.5,0,3.0) for i in range(q+1)]
    d2=dep
    if d2>16:
        aw_=min(4.5,w*.38); hh=min(h,4.6); izq=R.random()<.5; s0=u0 if izq else u1-aw_
        A.box(m,F,s0,s0+aw_,fd,d2*.75,0,hh-.4); A.box(AZO,F,s0+.2,s0+aw_-.2,fd,d2*.75,hh-.4,hh-.36); A.box(m,F,u0,u1,d2*.42,d2*.42+5,0,hh); A.box(PAT,F,u0-.12,u0+.12,fd,d2,0,2.6); A.box(PAT,F,u0,u1,d2-.12,d2+.12,0,2.4)
        A.box(VER,F,u0+.03,u1-.03,fd+.02,d2*.42-.02,-.2,.04)
        G=(lambda s0,aw_,izq:(lambda u,v,z:F(s0+aw_+v*-1 if izq else s0+v,u,z)))(s0,aw_,izq)
        if detail:
            for i in range(int((d2*.42-fd)/2.6)): poner('puerta' if i%2 else 'reja',(lambda sg,x0:(lambda u,v,z:F(x0-sg*v,u,z)))(1 if izq else -1,s0+aw_ if izq else s0),fd+1.6+i*2.6,.0 if i%2 else .95,1,.8,v=-.28)
            cu=(s0+aw_+u1)/2 if izq else (u0+s0)/2
            if R.random()<.45 and w>8: poner('aljibe',F,cu,0,1,1,v=(fd+d2*.42)/2)
            elif R.random()<.6: p=F(cu,(fd+d2*.42)/2,0); ARB.append([round(p[0],1),round(-p[1],1),round(R.uniform(3.2,5),1),0])
        if R.random()<.55: A.gable(TEJ,F,u0,u1,d2*.42,d2*.42+5,hh,1.4)
        else: A.box(AZO,F,u0+.2,u1-.2,d2*.42+.2,d2*.42+4.8,hh,hh+.05)
        if R.random()<.7: p=F(R.uniform(u0+2,u1-2),d2*R.uniform(.72,.92),0); ARB.append([round(p[0],1),round(-p[1],1),round(R.uniform(3.5,7),1),R.choice([0,0,1])])
def sin_dejar(fn):                                 # corre fn sin que quede nada: los sorteos siguen igual, asi el resto de la ciudad no cambia
    global A
    a,A=A,Acc(); n={k:len(v) for k,v in INS.items()}; f,t=len(FAR),len(ARB); fn(); A=a; del FAR[f:]; del ARB[t:]
    for k,v in INS.items(): del v[n[k]:]
def vecina(F,u0,u1,m):                             # lo que queda del lote al lado de la pulperia
    r=R.getstate(); R.seed(int(abs(u0*10))); house(F,u0,u1,1,m,16,post=True); R.setstate(r)
ESQ=6.4                                            # fondo de la casa de esquina. La cuadra que sigue arranca recien ahi: antes las dos casas ocupaban el mismo lugar y las paredes titilaban
def esquina(hace,F,u,w,ini,fin,fl,m,dep,**k):      # hace: como era. Se corre igual, sin dejar nada, para no mover los sorteos del resto de la ciudad
    a=R.getstate(); sin_dejar(hace); b=R.getstate(); R.setstate(a); u0=u+(ESQ if ini else 0); u1=u+w
    if u1-u0<3: A.box(m,F,u0,u1,0,5,0,4.5); A.box(AZO,F,u0,u1,0,5,4.5,4.55); moldura(F,u0,u1,4.5); vereda(F,u0,u1)
    else: house(F,u0,u1,fl,m,min(16,dep) if fin else dep,esq=fin,**k)
    R.setstate(b)
def row(p,q,dep=36,style='mix',lo=8,hi=17,detail=True,two=.18,post=False,ini=True,fin=True,corto=None):   # ini, fin: si en esa punta hay esquina con otra cuadra. corto: [desde donde, fondo], para las casas que dan atras a un edificio grande
    F,L=frame(p,q); u=0
    while u<L-.5:
        w=R.uniform(lo,hi)
        if L-u-w<lo*.8: w=L-u
        PU=0 if (p==(xa,W1) and u==0) else 1 if (q==(xa,W1) and u+w>L-.01) else None      # las dos casas que tocan la esquina de la pulperia
        m=R.choice([CAL,CAL,CAL,GRIS,ROSA,OCRE,LAD]) if style!='shop' else R.choice([CAL,GRIS,OCRE,CAL])
        if R.random()<.05 and style=='mix' and w<14 and detail and not(ini and u==0) and not(fin and u+w>L-.01): A.box(PAT,F,u,u+w,0,.5,0,2.7); vereda(F,u,u+w); p_=F(u+w/2,6,0); ARB.append([round(p_[0],1),round(-p_[1],1),6.5,0])
        else:
            fl=2 if (R.random()<two and style!='shop') else 1; f_=lambda: house(F,u,u+w,fl,m,dep,style=='shop',False,detail,post)
            angosta=corto and u+w>corto[0]
            if PU is None and (angosta or ini and u==0 or fin and u+w>L-.01): esquina(f_,F,u,w,ini and u==0,fin and u+w>L-.01,fl,m,corto[1] if angosta else dep,shop=style=='shop',detail=detail,post=post)
            elif PU is None: f_()
            else:
                sin_dejar(f_); print('pulperia',PU,'lote',round(w,2)); resto=w-(8.6 if PU==0 else 7.7)
                if resto>3: vecina(F,*((8.6,w) if PU==0 else (L-w,L-7.7)),GRIS if PU==0 else CAL)
        u+=w
def rowr(p,q,dep=26,two=.15,detail=True,post=False,ini=True,fin=True,corta=0):   # en las esquinas en diagonal, ini o fin van en False: ahi las dos casas se cruzan sin compartir plano, y separarlas dejaria un hueco. corta: metros que ocupa al final un edificio de la otra calle
    # el interior queda a la derecha de p->q
    F,L=frame(p,q); FF=lambda u,v,z:F(u,-v,z); u=0
    while u<L-.5:
        w=R.uniform(8,16)
        if L-u-w<7: w=L-u
        fl=2 if R.random()<two else 1; m=R.choice([CAL,CAL,GRIS,ROSA,OCRE,LAD]); i_,f_=ini and u==0,fin and u+w>L-.01
        if corta and u+w>L-.01: esquina(lambda: house(FF,u,u+w,fl,m,dep,detail=detail,post=post),FF,u,w-corta,i_,False,fl,m,dep,detail=detail,post=post)
        elif i_ or f_: esquina(lambda: house(FF,u,u+w,fl,m,dep,detail=detail,post=post),FF,u,w,i_,f_,fl,m,dep,detail=detail,post=post)
        else: house(FF,u,u+w,fl,m,dep,detail=detail,post=post)
        u+=w
def block(pts,skip=(),detail=(),dep=40):
    n=len(pts)
    for i in range(n):
        if i not in skip: row(pts[i],pts[(i+1)%n],dep,detail=i in detail)
def rect(xa,xb,ya,yb): return [(xa,ya),(xb,ya),(xb,yb),(xa,yb)]      # lados: 0 este, 1 norte, 2 oeste, 3 sur
xa,xb=-75.,80.; W1,W2=20.,143.
F,L=frame((1.5,152),(70,152)); u=0
for w,f,m in((13,2,ROSA),(17,2,CAL),(12,1,OCRE),(14,1,CAL),(12.5,2,CAL)): house(F,u,u+w,f,m,16 if w==12.5 else 38,post=True,esq=w==12.5); u+=w
row((-73.5,152),(-61.2,152),30,lo=6,hi=13,post=True,fin=False); row((70,152),(70,272),34); row((70,272),(-73.5,272),34); row((-73.5,272),(-73.5,152),34,corto=(66.,12.6))      # las ultimas dan por atras al Cabildo, que llega hasta x = -60.7
block(rect(82,202,152,272),detail=(0,1,2,3)); block(rect(-204,-84,152,272),detail=(0,1,2,3))
row((xa,W1),(xa,W2),30,'shop',9,18,post=True,ini=False)
row((-204,W1),(xa,W1),30,fin=False); row((-204,W2),(-204,W1),34); row((xa,W2),(-204,W2),34)
F,L=frame((xb,94),(xb,W1-4)); u=0
for w,f,m in((15,2,CAL),(16,2,CAL),(13,1,ROSA),(17,2,OCRE),(17,2,CAL)): house(F,u,min(u+w,L),f,m,34,post=True); u+=w
row((202,W1-4),(202,W2),34); row((xb+34,W1-4),(202,W1-4),30,ini=False); row((202,W2),(xb+64,W2),34,fin=False)
f=[P67(585,465),P67(577,300),(-204.,P67(285,290)[1]),(-204.,P67(285,610)[1]),P67(455,607)]   # hacia Alsina, hasta la calle del mapa
G_,L=frame(f[1],f[0]); house(lambda u,v,z:G_(u,-v,z),0,L,2,GRIS,30,arc=True,post=True)      # Altos de Escalada
rowr(f[2],f[1],30,fin=False,corta=7); rowr(f[0],f[4],24,post=True,ini=False,fin=False); rowr(f[4],f[3],30,ini=False); rowr(f[3],f[2],34)
g=[P67(965,312),P67(1290,316),P67(1290,630),P67(1070,622),P67(965,480)]
rowr(g[0],g[1],30); rowr(g[1],g[2],34); rowr(g[2],g[3],30,fin=False); rowr(g[3],g[4],26,post=True,ini=False,fin=False); rowr(g[4],g[0],30,.5,post=True,ini=False)
# de estas ocho manzanas para afuera, las casas salen de mundo/mapa/mapa.json y las arma el visor (ciudad.js)
for x0_,x1_,y0_,y1_ in((-168,-112,56,106),(116,168,56,106),(-168,-120,186,238),(116,168,186,238),(-34,34,188,238),(-168,-122,-74,-28),(116,170,-72,-26)):   # frutales en el corazon de cada manzana
    for i in range(9): ARB.append([round(R.uniform(x0_,x1_),1),round(-R.uniform(y0_,y1_),1),round(R.uniform(3,6.5),1),R.choice([0,0,1])])
for sg in(-1,1):                                  # Recova: un farol en la puerta de cada dos cuartos, por los dos frentes
    for i in range(0,N,2):
        for fr_ in(-1,1): u=sg*(X0+MOD*(i+.5))+1.15; yy=(GAL-.35) if fr_<0 else (PROF-GAL+.35); FAR.append([round(u*K,2),2.6,round(-((yy-PROF/2)*K),2),0,(1 if fr_<0 else -1)])
for i in(-4,-1,1,4): FAR.append([round(-31+i*5.4+2.7,2),2.9,-151.35,0,1])
for q in(-1.1,1.1): FAR.append([79.6,3.0,round(-(113+q*2.6),2),-1,0])
for q in(-3.1,3.1): FAR.append([round(8.7+q,2),2.9,115.2,0,-1])
A.flush('casas')

# ================= PULPERIA: la cascara. El techo de tejas, las puertas y todo lo de adentro salen de pulperia/pulperia.py =================
A=Acc(); Fp=lambda a,b,z:(xa-b,W1+a,z); Fq=lambda b,a,z:(xa-b,W1+a,z); hp=4.15          # a: por la vereda de las tiendas; b: por la otra calle
for F,L,vn in((Fp,8.6,(4.75,5.95)),(Fq,7.7,(4.3,5.4))):
    o=[(.60 if F is Fq else 0,2.90),(2.10,2.90),(2.10,0),(L,0),(L,hp),(.60 if F is Fq else 0,hp)]
    A.wallh(CAL,F,[o,[(vn[0],1.05),(vn[1],1.05),(vn[1],2.45),(vn[0],2.45)]],0,.60)
    for q0,q1 in((2.10,L),): A.box(GRIS,F,q0,q1,-.05,0,0,.55)
A.box(CAL,Fp,8.2,8.6,.6,7.7,0,hp); A.box(CAL,Fp,.6,8.2,7.42,7.7,0,hp); A.box(PAT,Fq,7.7,10.1,0,.5,0,2.75); vereda(lambda u,v,z:Fq(u,v,z),7.7,10.1,True)
su=.56; za=lambda d:hp+.13+d*su; cu=3.85; al=.46
for q in([(-al,-al,za(-al)),(8.6,-al,za(-al)),(8.6-cu,cu,za(cu)),(cu,cu,za(cu))],[(8.6,7.7,za(0)),(-al,7.7,za(0)),(cu,cu,za(cu)),(8.6-cu,cu,za(cu))],[(-al,7.7,za(-al)),(-al,-al,za(-al)),(cu,cu,za(cu))],[(8.6,-al,za(0)),(8.6,7.7,za(0)),(8.6-cu,cu,za(cu))]): A.face(TEJ,[Fp(*v) for v in q])
vereda(Fp,-.87,8.6,True); vereda(lambda u,v,z:Fq(u,v,z),0,7.7,True); A.box(VER,Fp,0,8.6,0,7.7,-.2,.095)
A.flush('pulperia')

# ================= detalle de RECOVA, CABILDO y CATEDRAL =================
A=Acc(); FR=lambda u,v,z:(u*K,(v-PROF/2)*K,z*K); FRb=lambda u,v,z:(-u*K,(PROF/2-v)*K,z*K)
for Fx in(FR,FRb):
    for s in(-1,1):
        xa_,xb_=sorted((s*X0,s*(X0+N*MOD)))
        A.box(AZO,Fx,xa_,xb_,.02,GAL,-.2,.10); A.box(PIE,Fx,xa_,xb_,-.35,.02,-.2,.09)
        for i in range(N):
            c=xa_+MOD*(i+.5); poner(('puerta','puerta_v')[i%3==1],Fx,c,.10,1.0,.95,v=GAL); A.box(CAL,Fx,c-.17,c+.17,-.13,0,IMP+LUZ/2-.05,IMP+LUZ/2+.42)
            for sg in(-1,1): A.box(CAL,Fx,c+sg*.95-.12,c+sg*.95+.12,GAL-.05,GAL,.1,2.75)
            A.box(CAL,Fx,c-1.12,c+1.12,GAL-.10,GAL,2.72,2.98)
        for j in range(int(N*MOD/.62)): poner('viga',Fx,xa_+.3+j*.62,H-.52,1.13,(GAL-.8)*K,v=.8)
        A.box(CAL,Fx,xa_,xb_,.8,.95,H-.85,H-.55,True)
FC=lambda u,v,z:(c0+u,y0+v,z)
for lvl in(0,1):
    zb=lvl*H1
    if not lvl: A.box(AZO,FC,-half,half,-.1,4.6,-.2,.12); A.box(PIE,FC,-half-1,half+1,-1.1,-.1,-.2,.10)
    for i in range(-5,6):
        A.box(CAL,FC,i*mod-.2,i*mod+.2,-.16,0,zb+3.0+W/2-.05,zb+3.0+W/2+.5)
    for i in range(-5,7):
        u=(i-.5)*mod; A.box(CAL,FC,max(u-.68,-half-.06),min(u+.68,half+.06),-.28,0,zb+2.86,zb+3.06); A.box(CAL,FC,max(u-.7,-half-.06),min(u+.7,half+.06),-.32,0,zb+(H1 if lvl else H1)-.95,zb+H1-.72)
    for j in range(int(2*half/.62)): poner('viga',FC,-half+.3+j*.62,zb+H1-.36,1,3.7,v=.9)
import json
for h in json.load(open(os.path.join(AQUI,'cabildo','planos.json')))['hojas']:      # el marco de cada puerta y ventana que da a la galeria
    if h['eje']!='v' or h['a']!=4.6: continue
    c,w,z,t=h['c'],h['ancho']/2,h['y'],h['y']+h['alto']; baja=h['que']=='ventana'
    for sg in(-1,1): A.box(CAL,FC,*sorted((c+sg*(w+.02),c+sg*(w+.28))),4.52,4.6,z-(.1 if baja else 0),t+.1)
    A.box(CAL,FC,c-w-.45,c+w+.45,4.45,4.6,t+.05,t+.32)
    if baja: A.box(CAL,FC,c-w-.4,c+w+.4,4.42,4.6,z-.16,z,True)
for i in range(12):                                # horas del reloj, moldura de la torre
    q=2*math.pi*i/12; A.box(HIE,FC,.78*math.sin(q)-.04,.78*math.sin(q)+.04,.69,.73,tz-2.3+.78*math.cos(q)-.08,tz-2.3+.78*math.cos(q)+.08)
A.wallh(PIE,FC,[band(0,2.0,tz-2.3,.14,16),] ,.66,.8)
for z in(H2+4.0,): A.box(CAL,FC,-tb-.12,tb+.12,.78,1.0+2*tb,z,z+.22,True)
for s in(-1,1):
    for q in(.9,.9+2*tb-.5): A.box(CAL,FC,*sorted((s*(tb+.1),s*(tb-.45))),q-.1 if q<1 else q,q+.5 if q<1 else q+.6,H2,tz-.4)
    for q in(0,1,2,3): a_=q*math.pi/2
for sx_ in(-1,1):
    for sy_ in(-1,1): A.lathe(CAL,(c0+sx_*2.5,y0+ctr+sy_*2.5,tz),[(.3,0),(.12,.15),(.28,.5),(.22,.85),(.04,1.4)],8)
# escudo real en el frontis
A.lathe(PIE,(0,0,-99),[(0.1,0),(0.1,.1)],6)
sh=[(-.55,H2+2.5),(.55,H2+2.5),(.55,H2+1.75),(.35,H2+1.35),(0,H2+1.1),(-.35,H2+1.35),(-.55,H2+1.75)]; A.wallh(CAL,FC,[sh],-.44,-.28); A.wallh(OCRE,FC,[[(x*.8,(z-H2-1.8)*.8+H2+1.8) for x,z in sh]],-.49,-.42)
for x in(-.4,-.2,0,.2,.4): A.box(OCRE,FC,x-.07,x+.07,-.46,-.32,H2+2.55,H2+2.95-abs(x)*.3)
for s in(-1,1): p=FC(s*12,58,0); ARB.append([p[0],-p[1],5,0])                 # dos arboles atras de la tapia del fondo
A.flush('cabildo')
A=Acc(); FG=lambda v,u,z:(x0+u,yc-v,z)              # Catedral: v a lo ancho del frente, u hacia adentro
for s in(-1,1):                                    # adarajas: el trabado de ladrillo que quedo esperando la fachada
    for i in range(38): z=.5*i; w_=.28 if i%2 else .0; A.box(LAD,FG,*sorted((s*(nw-.05),s*(nw-.75))),-.28-w_,.05,z,z+.5)
    for i in range(22): z=.5*i; A.box(LAD,FG,*sorted((s*(aw-.0),s*(aw-.6))),-.22-(.26 if i%2 else 0),.05,z,z+.5)
for z,v in((12.2,.25),(12.45,.4),(18.6,.25),(18.85,.42)): A.box(LAD,FG,-nw if z>15 else -aw,nw if z>15 else aw,-v,.05,z,z+.25,True)
FGi=lambda u,v,z:FG(u,v,z)
for z in(3,5.6,8.2,10.8,13.4,16):
    for x in(-6.4,-5.2,5.2,6.4)+((-12.8,-10.4,-8.6,8.6,10.4,12.8) if z<12 else ()): poner('mechinal',FGi,x,z)
for z in(17.4,): [poner('mechinal',FGi,x,z) for x in(-4,-2,0,2,4)]
for s in(-1,1):
    Ff=(lambda s:lambda u,v,z:F_cat(u,s*(-aw)+s*v,z))(s) if False else (lambda s:lambda u,v,z:(x0+u,yc-s*aw+s*v,z))(s)
    for z,v in((11.7,.22),(11.95,.36),(12.2,.5)): A.box(LAD,Ff,0,L_,-v,.02,z,z+.25,True)
    A.box(LADV,Ff,0,L_,-.15,.02,0,1.1)
    for i in range(7): u=5+i*7.6; A.wallh(LAD,Ff,[band(u,2.2,8.6,.3,10)],-.2,0); A.box(LAD,Ff,u-1.4,u+1.4,-.28,0,5.9,6.2,True); A.face(TEJ,[Ff(u+3.0,-1.2,11),Ff(u+4.6,-1.2,11),Ff(u+4.6,0,11.7),Ff(u+3.0,0,11.7)])
    for i in range(14):
        for z in(2.6,5.0): poner('mechinal',Ff,3+i*4.2,z)
c=CUP
for i in range(16):                                # costillas de la cupula
    q=2*math.pi*(i+.5)/16
    for k_ in range(10):
        q0,q1=k_/10*math.pi/2*.93,(k_+1)/10*math.pi/2*.93; r0,r1=8.0*math.cos(q0),8.0*math.cos(q1); z0_,z1_=c[2]+11.3+9.1*math.sin(q0),c[2]+11.3+9.1*math.sin(q1); d_=.16
        px,py=-math.sin(q)*d_,math.cos(q)*d_; cx_,cy_=math.cos(q),math.sin(q)
        A.face(CAL,[(c[0]+cx_*r0-px,c[1]+cy_*r0-py,z0_),(c[0]+cx_*r0+px,c[1]+cy_*r0+py,z0_),(c[0]+cx_*r1+px,c[1]+cy_*r1+py,z1_),(c[0]+cx_*r1-px,c[1]+cy_*r1-py,z1_)])
A.flush('catedral')

# ================= IGLESIAS del horizonte (ubicacion real, volumen supuesto) =================
A=Acc()
def iglesia(x,y,rot,w,L,h,torres,ht,cup=True,m=CAL):
    ca,sa=math.cos(math.radians(rot)),math.sin(math.radians(rot)); F=lambda u,v,z:(x+u*ca-v*sa,y+u*sa+v*ca,z)
    A.wallh(m,F,[[(-w/2,0)]+arch(0,2.8,3.4,12)+[(w/2,0),(w/2,h),(w*.3,h+1.2),(0,h+3.6),(-w*.3,h+1.2),(-w/2,h)],[(-1.1,h*.62),(1.1,h*.62),(1.1,h*.62+2.4),(-1.1,h*.62+2.4)]],0,1.0); A.box(m,F,-w/2,w/2,1,L,0,h-1); A.box(MAD,F,-1.4,1.4,.7,.8,0,4.8); A.box(VID,F,-1.1,1.1,.7,.8,h*.62,h*.62+2.4)
    A.gable(TEJ,F,-w/2,w/2,1,L,h-1,2.6,'v',.3); moldura(F,-w/2,w/2,h,m,1.6); moldura(F,-w/2,w/2,h*.55,m,1.2)
    for q in(-w/2+.4,-w*.2,w*.2,w/2-.4): A.box(m,F,q-.4,q+.4,-.2,0,0,h-.6)
    for q in(-w/2+.4,-w*.2,w*.2,w/2-.4):              # basas, capiteles y pinaculos
        A.box(m,F,q-.62,q+.62,-.34,0,0,1.0); A.box(m,F,q-.58,q+.58,-.34,0,h*.55-1.1,h*.55-.65,True); A.box(m,F,q-.58,q+.58,-.34,0,h-1.1,h-.62,True); A.lathe(m,F(q,.35,h+(.2 if abs(q)>w*.3 else 1.5)),[(.42,0),(.42,.5),(.2,.7),(.4,1.3),(.3,1.8),(.05,2.6)],20)
    A.wallh(m,F,[band(0,2.8,3.4,.42,14)],-.22,0); A.box(m,F,-2.5,2.5,-.42,0,5.35,5.7,True)                 # portada
    for q in(-2.05,2.05): A.box(m,F,q-.3,q+.3,-.32,0,0,5.35); A.box(m,F,q-.42,q+.42,-.42,0,0,.7)
    A.wallh(m,F,[[(-2.4,5.7),(2.4,5.7),(1.3,6.6),(0,7.2),(-1.3,6.6)]],-.3,0); A.wallh(m,F,[[(-1.5,h*.62-.4),(1.5,h*.62-.4),(1.5,h*.62+2.8),(-1.5,h*.62+2.8)],[(-1.1,h*.62),(1.1,h*.62),(1.1,h*.62+2.4),(-1.1,h*.62+2.4)]],-.16,0)
    for q in(-1,1): A.wallh(VID,F,[arch(q*w*.35,1.5,5.4,10,1,2.6)],-.03,.0); A.wallh(m,F,[band(q*w*.35,1.5,5.4,.25,10)],-.15,0); A.box(m,F,q*w*.35-1,q*w*.35+1,-.2,0,2.35,2.6,True)  # nichos
    A.box(HIE,F,-.06,.06,.4,.52,h+3.4,h+5.6); A.box(HIE,F,-.55,.55,.4,.52,h+4.6,h+4.72)
    for sd in(-1,1):                                  # costados: contrafuertes, ventanas altas y cornisa
        Fl=(lambda sd:lambda a,b,z:F(sd*(w/2+b*1.0),a,z))(sd); n_=max(2,int((L-9)/6.5)); pz=(L-9)/n_
        for k in range(n_):
            u=8+pz*(k+.5); A.box(m,Fl,u-pz/2-.45,u-pz/2+.45,0,1.0,0,h*.72); A.face(TEJ,[Fl(u-pz/2-.55,1.1,h*.72),Fl(u-pz/2+.55,1.1,h*.72),Fl(u-pz/2+.55,0,h*.84),Fl(u-pz/2-.55,0,h*.84)])
            A.wallh(HIE,Fl,[arch(u,1.4,h*.66,8,1,h*.5)],.02,.05); A.wallh(m,Fl,[band(u,1.4,h*.66,.22,8)],0,.16); A.box(m,Fl,u-.95,u+.95,0,.22,h*.5-.2,h*.5,True)
        A.box(m,Fl,1,L,0,.28,h-1.35,h-1.0,True); A.box(GRIS,Fl,5.2,L,0,.07,0,.9)
    for s in torres:
        cx=s*(w/2+2.4); A.box(m,F,cx-2.7,cx+2.7,-.3,5.1,0,ht*.62); moldura(F,cx-2.7,cx+2.7,ht*.62,m,1.3); z=ht*.62
        for q in range(4):
            a_=q*math.pi/2; G=(lambda ca2,sa2,cx:lambda u,v,z:F(cx+u*ca2-v*sa2,2.4+u*sa2+v*ca2,z))(round(math.cos(a_)),round(math.sin(a_)),cx); A.wallh(m,G,[[(-2.3,z),(2.3,z),(2.3,z+ht*.24),(-2.3,z+ht*.24)],arch(0,1.6,z+ht*.13,10,1,z+1)],-2.3,-1.7)
        A.box(m,F,cx-2.6,cx+2.6,-.2,5.0,z+ht*.24,z+ht*.24+.4,True); A.lathe(CUPU,F(cx,2.4,z+ht*.24+.4),[(2.3,0),(2.2,.8),(1.7,1.8),(.8,2.5),(.5,2.8),(.5,3.4),(.12,4.0),(.05,5.6)],16)
    if cup: p=F(0,L*.72,h); A.lathe(m,p,[(w*.33,0),(w*.33,3.2),(w*.35,3.4)],20); A.lathe(CUPU,(p[0],p[1],p[2]+3.4),[(w*.34*math.cos(i/9*1.45),w*.36*math.sin(i/9*1.45)) for i in range(10)],28); A.lathe(m,(p[0],p[1],p[2]+3.4+w*.355),[(.9,0),(.8,1.6),(.2,2.3),(.05,3.6)],8)
# San Ignacio mira al este. San Francisco (44) y San Roque (43) salen del plano de 1867: al este de Defensa, con el atrio en la esquina de Alsina.
# Santo Domingo mira al norte y en 1806 tenia una sola torre, la del este (la otra es de mediados del siglo XIX). La Merced mira al oeste.
iglesia(-232,151.5,0,19,52,17,(-1,1),34); iglesia(-234,-8,90,20,56,18,(-1,1),31); iglesia(-489,-6,90,19,56,17,(-1,),32); iglesia(361,5,180,18,48,17,(1,),30)
iglesia(-222.5,-26,180,12,34,9,(),0,False)
FQ=lambda u,v,z:(-222.5-u,-26-v,z)                                  # la espadaña de San Roque
A.wallh(CAL,FQ,[[(-2,10),(2,10),(2,14.6),(0,16.2),(-2,14.6)],arch(0,1.5,12.9,10,1,11.2)],0,.9); A.lathe(HIE,FQ(0,.45,16.1),[(.06,0),(.05,1.2)],6)
def claustro(x0,x1,y0,y1,h=5.4,dep=6.5,ga=3.3):
    """cuatro alas alrededor de un patio, con galeria de arcos hacia adentro"""
    r_=rect(x0,x1,y0,y1)
    for i in range(4):
        F,L=frame(r_[i],r_[(i+1)%4]); n=max(2,int(L/4.2)); frente(F,0,L,h,1,CAL,puertas=(n//2,),n=n,luz=.12); moldura(F,0,L,h); A.box(GRIS,F,0,L,-.06,0,0,.6)
        A.box(CAL,F,.36,L-.36,.36,dep,0,h-.02); A.box(AZO,F,.3,L-.3,.3,dep-.3,h-.02,h+.03); A.box(CAL,F,0,L,0,.3,h,h+.8); A.box(CAL,F,dep,L-dep,dep-.3,dep,h,h+.8)
        q=dep+ga; m=max(2,round((L-2*q)/3.5)); s_=(L-2*q)/m; o=[(q,0)]
        for k in range(m): o+=arch(q+s_*(k+.5),s_-.85,2.6,10)
        A.wallh(CAL,F,[o+[(L-q,0),(L-q,4.5),(q,4.5)]],q-.5,q); A.box(VER,F,dep,L-dep,dep,q,-.2,.12); A.box(CAL,F,q-.6,L-q+.6,q-.6,q+.08,4.5,4.7,True)
        A.face(TEJ,[F(dep,dep,5.3),F(L-dep,dep,5.3),F(L-q+.4,q+.4,4.55),F(q-.4,q+.4,4.55)]); A.face(MAD,[F(dep,dep,5.2),F(L-dep,dep,5.2),F(L-q+.3,q+.3,4.48),F(q-.3,q+.3,4.48)])
        for k in range(m): poner('puerta',F,q+s_*(k+.5),.12,.8,.85,v=dep) if k%2 else None
    cx_,cy_=(x0+x1)/2,(y0+y1)/2; poner('aljibe',lambda u,v,z:(cx_+u,cy_+v,z),0,0,1.25,1.1)
    for a_ in(-1,1):
        for b_ in(-1,1): ARB.append([round(cx_+a_*(x1-x0)*.16,1),round(-(cy_+b_*(y1-y0)*.16),1),round(R.uniform(3.4,4.8),1),0])
def tapial(*pts,h=3.1,m=PAT):                       # el muro que cierra la manzana del convento
    for p,q in zip(pts,pts[1:]): F,L=frame(p,q); A.box(m,F,0,L,-.28,.28,-.2,h); A.box(TEJ,F,-.1,L+.1,-.42,.42,h,h+.12,True); vereda(lambda u,v,z:F(u,-v+.0,z) if False else F(u,v-.28,z),0,L)
def huerta_(x0,x1,y0,y1,paso=7.5):
    x=x0
    while x<=x1:
        y=y0
        while y<=y1: ARB.append([round(x+R.uniform(-1.2,1.2),1),round(-(y+R.uniform(-1.2,1.2)),1),round(R.uniform(3,5.2),1),R.choice([0,0,1])]); y+=paso
        x+=paso
# los tres conventos: la forma es supuesta; que tuvieran la manzana, no (Schavelzon, rescate en Santo Domingo; GCBA, San Francisco)
claustro(-292,-245,-77,-27); tapial((-334,-109),(-215,-109),(-215,-62)); tapial((-290,9),(-334,9),(-334,-109)); huerta_(-325,-300,-100,-15); huerta_(-288,-228,-100,-86)
claustro(-547,-500,-79,-29); tapial((-595,-109),(-475,-109),(-475,-30)); tapial((-545,9),(-595,9),(-595,-109)); huerta_(-586,-556,-100,-15); huerta_(-540,-485,-100,-88)
claustro(378,424,-62,-14); tapial((344,-109),(464,-109),(464,9),(424,9)); tapial((344,-6),(344,-109)); huerta_(434,456,-100,-10); huerta_(355,420,-100,-72)
A.flush('iglesias')

# ================= FUERTE =================
A=Acc(); a_=math.radians(-1.11+.0); SF=.42*S67; ax,ay=P67(790,667)
def PF(fx,fy):
    dx,dy=(fx-845)*SF,(fy-245)*SF; ca,sa=math.cos(a_),math.sin(a_)
    ex,ey=dx*ca-dy*sa,dx*sa+dy*ca            # px con y hacia el rio
    return (ax+ex,ay-ey)
O=[(350,22),(530,55),(540,135),(1135,132),(1133,50),(1396,25),(1336,280),(1281,285),(1288,600),(1355,600),(1405,895),(1082,865),(1075,780),(408,772),(402,860),(95,848),(202,628),(268,640),(370,210),(325,195)]
I=[(362,42),(512,70),(520,150),(1145,150),(1155,70),(1372,45),(1325,258),(1255,265),(1265,632),(1335,632),(1372,865),(1110,840),(1102,748),(378,740),(378,830),(138,825),(212,665),(290,675),(402,190),(348,175)]
O=[Vector(PF(*p)) for p in O]; I=[Vector(PF(*p)) for p in I]; n=len(O)
def offs(P,d):
    out=[]
    for i in range(len(P)):
        p0,p1,p2=P[i-1],P[i],P[(i+1)%len(P)]; e1=(p1-p0).normalized(); e2=(p2-p1).normalized(); n1=Vector((e1.y,-e1.x)); n2=Vector((e2.y,-e2.x)); b=(n1+n2); b/=max(.35,b.length_squared/2); out.append(p1+b*d)
    return out
J=offs(I,1.7)                      # cara interior del parapeto
ZB,ZC,ZT=-3.2,3.6,5.2; BAL={0,1,4,5,8,9,10,13,14,15,18,19}
gx0,gx1=Vector(PF(824,150)),Vector(PF(860,150))
def lp(a,b,t): return a+(b-a)*t
# El parapeto que da a la plaza, comido: Gillespie (p. 83) lo vio bajo y en parte derrumbado. Sorteo propio, para no correr el de las casas
PLAZA_={0,1,2,3,4}; RF=random.Random(83); ESCOMBRO=[]
def gastado(p):
    a,b,c,d=p; L=(b-a).length; m=max(1,round(L/.55)); alto=[ZT-RF.choice((0,0,0,.07,.07,.14)) for _ in range(m+1)]
    if L>5:
        for _ in range(int(L/12)+1):                 # derrumbes: un valle, a escalones de ladrillo
            q=RF.uniform(.1,.9)*m; w=RF.uniform(1.4,5.5); h=RF.uniform(.45,1.6); ESCOMBRO.append((lp(a,b,q/m),(b-a).normalized(),w*.55,h))
            for k in range(m+1): alto[k]=min(alto[k],ZT-math.floor(max(0,1-(abs(k-q)/w)**1.6)*h/.07+RF.uniform(0,1.6))*.07)
    f=[lp(a,b,k/m) for k in range(m+1)]; g=[lp(d,c,k/m) for k in range(m+1)]
    for k in range(m):
        z=min(alto[k],alto[k+1]) if RF.random()<.5 else alto[k]; A.poly(LADV,[tuple(f[k]),tuple(f[k+1]),tuple(g[k+1]),tuple(g[k])],ZC,z)
for i in range(n):
    k=(i+1)%n; segs=[(0,1)]
    if i==2:
        L=(I[k]-I[i]).length; t0=(gx0-I[i]).length/L; t1=(gx1-I[i]).length/L; segs=[(0,t0),(t1,1)]
    for t0,t1 in segs:
        o0,o1,i0,i1,j0,j1=lp(O[i],O[k],t0),lp(O[i],O[k],t1),lp(I[i],I[k],t0),lp(I[i],I[k],t1),lp(J[i],J[k],t0),lp(J[i],J[k],t1)
        zb0,zb1=[(-9.5 if p.y<-185 else ZB) for p in(o0,o1)]; A.face(LADV,[(*o0,zb0),(*o1,zb1),(*i1,ZC),(*i0,ZC)])   # talud, mas hondo hacia el rio
        A.face(LADV,[(*j0,-.5),(*j1,-.5),(*j1,ZC),(*j0,ZC)]); A.face(LADV,[(*i0,ZC),(*i1,ZC),(*j1,ZC),(*j0,ZC)])
        if len(segs)>1:
            for (o,ii,jj) in((o0,i0,j0),(o1,i1,j1)): A.face(LADV,[(*o,ZB),(*ii,ZC),(*jj,ZC),(*jj,ZB)])
        # parapeto con troneras en los baluartes
        LL=(i1-i0).length; m=max(1,round(LL/6.2)) if (LL>9 and i not in(2,7,12,17)) else 0; cuts=[]
        for q in range(m): c=(q+.5)/m; cuts.append((c-.55/LL,c+.55/LL,c-1.0/LL,c+1.0/LL))
        t=0; b0=b1=0; prev=(0,0)
        for c in cuts+[(1,1,1,1)]:
            a0,a1=prev; e0,e1=c[2],c[0]
            p=[lp(i0,i1,a0),lp(i0,i1,e0),lp(j0,j1,e1),lp(j0,j1,a1)]; prev=(c[3],c[1])
            if i in PLAZA_: gastado(p)
            else: A.poly(LADV,[tuple(v) for v in p],ZC,ZT)
        for c in cuts:                                                              # canon en cada tronera
            u=(c[0]+c[1])/2; q=lp(j0,j1,u); d=(i1-i0).normalized(); nn=Vector((d.y,-d.x)); 
            if (lp(i0,i1,u)-q).dot(nn)>0: nn=-nn
            Fc=(lambda q,d,nn:lambda a,b,z:(q.x+d.x*a+nn.x*b,q.y+d.y*a+nn.y*b,z))(q,d,nn)
            A.box(MAD,Fc,-.42,-.28,-.1,1.7,ZC-1.0,ZC-.35); A.box(MAD,Fc,.28,.42,-.1,1.7,ZC-1.0,ZC-.35)
            b=A.bm(BRO); rr=[(-1.3,.13),(-1.2,.17),(.2,.18),(1.5,.24),(1.75,.12)]; V=[[b.verts.new(Fc(r*math.cos(2*math.pi*s/10),w_,ZC-.15+r*math.sin(2*math.pi*s/10))) for s in range(10)] for w_,r in rr]
            for X,Y in zip(V,V[1:]):
                for s in range(10): b.faces.new((X[s],X[(s+1)%10],Y[(s+1)%10],Y[s]))
            b.faces.new(V[0]); b.faces.new(V[-1])
for p_,d_,w_,h_ in ESCOMBRO:                          # lo que se cayo, al pie
    nn=Vector((d_.y,-d_.x)); c_=sum(O,Vector((0,0)))/n
    if (p_-c_).dot(nn)<0: nn=-nn
    for k in range(int(10+h_*26)):
        q=p_+d_*RF.gauss(0,w_*.55)+nn*(4.0+abs(RF.gauss(0,.8))); s_=RF.uniform(.07,.24); an_=RF.uniform(0,6.3); ca_,sa_=math.cos(an_)*s_,math.sin(an_)*s_
        A.box(LADV,(lambda q,ca_,sa_:lambda u,v,z:(q.x+u*ca_-v*sa_,q.y+u*sa_+v*ca_,z))(q,ca_,sa_),-1,1,-.6,.6,ZB+.15,ZB+.35+s_*RF.uniform(.5,1.3))
# plataformas de los baluartes
K2=offs(I,1.6)
def plat(idx,extra): A.poly(PAT,[tuple(K2[i]) for i in idx]+[PF(*e) for e in extra],-.5,ZC-1.0)
plat((18,19,0,1,2),[(520,205),(440,205)]); plat((3,4,5,6,7),[(1240,262),(1165,205)]); plat((8,9,10,11,12),[(1112,700),(1235,650)]); plat((13,14,15,16,17),[(345,660)][:0]+[(330,640),(350,752)][:0])
# puerta, puente
Fg,L=frame(PF(824,140),PF(860,140)); 
A.wallh(CAL,Fg,[[(-1.1,-.4)]+arch(L/2,3.6,2.6,14,1,-.4)+[(L+1.1,-.4),(L+1.1,ZT+.9),(-1.1,ZT+.9)]],-2.2,1.6)
A.box(CAL,Fg,-1.4,L+1.4,-2.4,1.8,ZT+.9,ZT+1.3); A.wallh(CAL,Fg,[band(L/2,3.6,2.6,.3,14)],1.6,1.75); A.wallh(CAL,Fg,[band(L/2,3.6,2.6,.3,14)],-2.35,-2.2)
A.box(PIE,Fg,L/2-.6,L/2+.6,1.6,1.8,4.7,5.7)
A.box(MAD,Fg,L/2-2.0,L/2+2.0,1.5,14.5,-.12,.12,True)
for s in(-1,1):
    A.box(MAD,Fg,L/2+s*2.0-.06,L/2+s*2.0+.06,2.2,14.3,.95,1.07,True)
    for j in range(7): A.box(MAD,Fg,L/2+s*2.0-.07,L/2+s*2.0+.07,2.2+j*2-.07,2.2+j*2+.07,-3,1.0)
# edificios interiores, segun planta c.1800
def ed(pts,h,m=CAL,roof=AZO,win=True,floors=1):
    p=[PF(*q) for q in pts]
    if (sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p))))<0: p=p[::-1]
    V_=[Vector(q) for q in p]; inn=offs(V_,.36); 
    if (inn[0]-sum(V_,Vector((0,0)))/len(V_)).length>(V_[0]-sum(V_,Vector((0,0)))/len(V_)).length: inn=offs(V_,-.36)
    A.poly(m,[tuple(q) for q in inn],-.3,h-.02,roof)
    for i in range(len(p)):
        F,L=frame(p[i],p[(i+1)%len(p)])
        if win and L>6: n=max(2,int(L/3.9)); frente(F,0,L,h,floors,m,4.6,tuple(range(1,n,3)),n,port=h>8,luz=.3); [farol(F,L*(k+.5)/3,2.9) for k in range(3) if L>25 and k!=1]
        else: A.box(m,F,0,L,0,.36,-.3,h)
        moldura(F,0,L,h); A.box(m,F,0,L,0,.3,h,h+.75); A.box(CAL,F,-.03,L+.03,-.05,.35,h+.75,h+.84,True); A.box(GRIS,F,0,L,-.05,0,0,.6); [poner('gargola',F,L*(k+.5)/max(1,int(L/5)),h+.12) for k in range(max(1,int(L/5)))]
ed([(845,243),(925,262),(835,645),(752,626)],9.4,floors=2); ed([(472,452),(775,520),(752,632),(443,590)],9.0,floors=2)
ed([(890,412),(1078,437),(1060,520),(870,498)],8.6,floors=2); ed([(870,585),(1052,602),(1040,672),(845,640)],8.6,floors=2); ed([(1040,470),(1072,470),(1056,610),(1018,606)],8.6,floors=2)
ed([(925,252),(1003,258),(998,292),(935,290)],5); ed([(905,372),(1005,385),(1000,425),(893,412)],5)
ed([(1150,262),(1208,262),(1220,640),(1155,640)],6.2,win=True); ed([(445,200),(503,212),(440,500),(370,482)],5)
ed([(590,165),(818,165),(818,205),(590,228)],4.4); ed([(866,165),(1155,165),(1155,214),(866,220)],4.4); ed([(625,715),(1070,703),(1070,745),(625,740)],4); ed([(357,647),(497,647),(497,738),(357,738)],4.6,LADV,TEJ)
for i in range(n):                                   # cordon de piedra bajo el parapeto
    k=(i+1)%n; e_=(I[k]-I[i]).normalized(); q_=[I[i],I[k],lp(I[k],O[k],.10),lp(I[i],O[i],.10)]
    if i!=2: A.poly(PIE,[tuple(v) for v in q_],ZC-.28,ZC+.02)
    else:
        for t0,t1 in((0,(gx0-I[i]).length/(I[k]-I[i]).length),((gx1-I[i]).length/(I[k]-I[i]).length,1)): A.poly(PIE,[tuple(lp(I[i],I[k],t0)),tuple(lp(I[i],I[k],t1)),tuple(lp(lp(I[i],I[k],t1),lp(O[i],O[k],t1),.10)),tuple(lp(lp(I[i],I[k],t0),lp(O[i],O[k],t0),.10))],ZC-.28,ZC+.02)
for i in(0,5,10,15):                                 # garitas en las cuatro puntas
    p_=lp(I[i],J[i],-.15); q_=(p_.x,p_.y,ZC-1.4); A.lathe(LADV,q_,[(.1,0),(.55,.7),(1.05,1.3),(1.12,1.5),(1.0,1.55),(1.0,3.9),(1.14,4.0),(1.14,4.15)],12); A.lathe(CAL,(q_[0],q_[1],ZC+2.75),[(1.1,0),(1.0,.35),(.7,.75),(.3,1.0),(.12,1.1),(.16,1.3),(.02,1.6)],12)
    for w_ in range(4): qa=w_*math.pi/2+.6; A.box(HIE,(lambda qa,q_:lambda u,v,z:(q_[0]+math.cos(qa)*(1.0+v)-math.sin(qa)*u,q_[1]+math.sin(qa)*(1.0+v)+math.cos(qa)*u,z))(qa,q_),-.09,.09,-.05,.03,ZC+1.1,ZC+1.9)
F,L=frame(PF(775,520),PF(472,452)); F2=(lambda F,L:lambda u,v,z:F(u,-v,z))(F,L)       # balcon limeño de madera del Palacio, sobre el patio
for sg_ in(1,): A.box(VERDE,F,L*.45,L*.45+7,-1.3 if False else 0.02,1.35,4.4,4.7,True); A.box(VERDE,F,L*.45,L*.45+7,.02,1.3,4.7,5.6); A.box(MAD,F,L*.45+.05,L*.45+6.95,.02,1.22,5.6,7.0); A.box(VERDE,F,L*.45-.1,L*.45+7.1,.02,1.45,7.0,7.3,True); [A.box(VERDE,F,L*.45+i_*.875-.06,L*.45+i_*.875+.06,1.2,1.33,5.6,7.0) for i_ in range(9)]
for bx_,by_ in((1240,120),(1300,110),(430,110),(1300,760),(1180,790),(250,760),(320,790)):   # pilas de balas
    p_=PF(bx_,by_)
    for k_ in range(4):
        for a__ in range(4-k_):
            for b__ in range(4-k_): INS['bala'].append([round(p_[0]+(a__+k_*.5)*.19,3),round(ZC-1+k_*.14,3),round(-p_[1]+(b__+k_*.5)*.19,3),0,1,1])
A.lathe(MAD,(*PF(1290,200),ZC-1),[(.16,0),(.10,15),(.03,15.3)],8)
A.flush('fuerte')
FLAG=PF(1290,200)


# ================= MERCADO, segun el grabado de Vidal =================
A=Acc(); CUERO=M('cuero',(.30,.17,.09)); TELA=M('tela',(.74,.69,.58)); TELB=M('tela_azul',(.22,.32,.42)); PAJA=M('paja',(.52,.40,.20)); FRUTA=M('fruta',(.55,.23,.06))
def loc(x,z,g):
    """ejes locales en coordenadas del visor (x norte, z este), giro en grados"""
    c,s_=math.cos(math.radians(g)),math.sin(math.radians(g)); return lambda u,v,h:(x+c*u-s_*v,-z+s_*u+c*v,h)
def barra(m,F,a,b,r):
    a,b=Vector(a),Vector(b); d=(b-a).normalized(); n=d.cross(Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0))).normalized()*r; k=d.cross(n).normalized()*r
    P=[[F(*(p+n*i+k*j)) for i,j in((1,1),(-1,1),(-1,-1),(1,-1))] for p in(a,b)]
    for i in range(4): j=(i+1)%4; A.face(m,[P[0][i],P[0][j],P[1][j],P[1][i]])
    A.face(m,P[0]); A.face(m,P[1])
def rueda(F,u,v,r):
    n=18
    for i in range(n):
        a,b=2*math.pi*i/n,2*math.pi*(i+1)/n; q=[]
        for ang in(a,b): q.append([F(u+math.cos(ang)*R_,v+w,r+math.sin(ang)*R_) for R_,w in((r,-.07),(r,.07),(r-.17,.07),(r-.17,-.07))])
        for k in range(4): A.face(MAD,[q[0][k],q[0][(k+1)%4],q[1][(k+1)%4],q[1][k]])
    for i in range(10):
        a=2*math.pi*i/10; barra(MAD,F,(u,v,r),(u+math.cos(a)*(r-.1),v,r+math.sin(a)*(r-.1)),.035)
    barra(MAD,F,(u,v-.2,r),(u,v+.2,r),.15)
def carreta(x,z,g,caida=True):
    F=loc(x,z,g); r=1.15; h=1.3
    for v in(-1.02,1.02): rueda(F,0,v,r)
    barra(MAD,F,(0,-1.0,r),(0,1.0,r),.07); A.box(MAD,F,-1.9,1.9,-.78,.78,h-.08,h+.04,True)
    for v in(-.76,.76):
        barra(MAD,F,(-1.9,v,h+.55),(1.9,v,h+.55),.035)
        for i in range(8): barra(MAD,F,(-1.85+i*.53,v,h),(-1.85+i*.53,v,h+.62),.03)
        for i in range(8): A.box(PAJA,F,-1.85+i*.47,-1.42+i*.47,*sorted((v*.93,v*.97)),h+.02,h+.55)
    nseg=12; pts=[(-.86*math.cos(math.pi*i/nseg),h+.6+1.15*math.sin(math.pi*i/nseg)) for i in range(nseg+1)]
    for (v0,z0),(v1,z1) in zip(pts,pts[1:]):
        A.face(CUERO,[F(-2.1,v0,z0),F(2.05,v0,z0),F(2.05,v1,z1),F(-2.1,v1,z1)]); A.face(CUERO,[F(-2.1,v0*.95,z0-.05),F(2.05,v0*.95,z0-.05),F(2.05,v1*.95,z1-.05),F(-2.1,v1*.95,z1-.05)])
    for u in(-2.0,-.7,.7,1.95):
        for (v0,z0),(v1,z1) in zip(pts,pts[1:]): barra(MAD,F,(u,v0*1.01,z0),(u,v1*1.01,z1+.01),.03)
    barra(MAD,F,(1.7,0,h-.12),(6.0,0,.28 if caida else 1.25),.07); barra(MAD,F,(5.8,-.75,.4 if caida else 1.35),(5.8,.75,.4 if caida else 1.35),.06)
    if not caida: barra(MAD,F,(4.6,0,0),(4.6,0,1.2),.05)
def pano(m,F,u,v0,v1,z0,z1):                         # un paño colgado de una punta del puesto, con sus pliegues; cuelga de a poco mas angosto
    n=14; fa=R.uniform(0,6.28); a=lambda i,j:(lambda s,t:F(u+math.sin(s*15+fa)*(.012+.030*t)+math.sin(s*6.3+fa*2)*.022*t,lerp_(v0+.05*t,v1-.05*t,s),lerp_(z1-.045*math.sin(math.pi*s),z0+.03*math.sin(s*9+fa),t)))(i/n,j/5)
    for i in range(n):
        for j in range(5): A.face(m,[a(i,j),a(i+1,j),a(i+1,j+1),a(i,j+1)])
lerp_=lambda a,b,t:a+(b-a)*t
def doblado(m,F,u0,u1,v0,v1,z,h):                    # genero doblado: el lomo redondo hacia la calle y los costados apenas caidos, no una tabla
    q=[(v0+.012,0),(v0,.25),(v0,.75),(v0+.012,1),(lerp_(v0,v1,.5),1.06),(v1-.01,.97),(v1,.7),(v1,.0)]
    for (a,b),(c_,d_) in zip(q,q[1:]): A.face(m,[F(u0,a,z+b*h),F(u1,a,z+b*h),F(u1,c_,z+d_*h),F(u0,c_,z+d_*h)])
    for u in(u0,u1): A.face(m,[F(u,a,z+b*h) for a,b in q])
def toldo(x,z,g,w=2.6,d=2.0,t=None):
    F=loc(x,z,g); t=t or TELA
    for u,v,h in((-w/2,-d/2,2.0),(w/2,-d/2,2.0),(-w/2,d/2,2.5),(w/2,d/2,2.5)): barra(MAD,F,(u,v,0),(u,v,h),.04)
    nx,ny,TV=TOLDO['nx'],TOLDO['ny'],TOLDO['v']; ku,kv=(w+.3)/2.9,(d+.4)/2.4; vu=R.random()<.5; f=lambda i,j:(lambda q:F(q[0]*ku,q[1]*kv,q[2]))(TV[j*(nx+1)+(nx-i if vu else i)])   # lienzo simulado (toldo.py)
    for i in range(nx):
        for j in range(ny): A.face(t if (i//7)%2 or t is TELA else TELA,[f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1)])
    A.box(MAD,F,-w/2+.2,w/2-.2,-.35,.45,.72,.78,True)
    for u in(-w/2+.3,w/2-.3): barra(MAD,F,(u,-.3,0),(u,.4,.74),.03); barra(MAD,F,(u,.4,0),(u,-.3,.74),.03)
    u=-w/2+.3                                         # baratijas: generos doblados en pilas, y un cajoncito de peines, cintas y rosarios
    while u<w/2-.75:
        an=R.uniform(.34,.50); z=.78
        for k in range(R.randint(2,6)): g_=R.uniform(.035,.07); q=R.uniform(-.02,.02); doblado(R.choice(GENEROS),F,u+q,u+an+q,-.24+q,.22-q,z,g_*.94); z+=g_
        u+=an+R.uniform(.04,.10)
    A.box(MAD,F,w/2-.70,w/2-.28,-.25,.30,.78,.86,True); A.box(R.choice(GENEROS),F,w/2-.67,w/2-.31,-.22,.27,.86,.872)
    for s_ in(-1,1): pano(R.choice(GENEROS),F,s_*(w/2+.02),-.55+R.uniform(-.1,.1),.15+R.uniform(-.1,.2),R.uniform(1.05,1.35),2.10)      # pañuelos colgados en las dos puntas: adelante taparian al que vende
import json as _jt; TOLDO=_jt.load(open(os.path.join(AQUI,'toldo.json'))); GENEROS=[TELA,TELB,M('tela_roja',(.20,.045,.035)),M('tela_cruda',(.47,.40,.29)),M('tela_parda',(.17,.115,.075))]
def canasto(x,z,y=0,r=.3):
    aros=[(r*(.72+.30*math.sin(k/7*1.45))*(1+(.035 if k%2 else 0)),r*.86*k/7) for k in range(8)]; A.lathe(PAJA,(x,-z,y),aros+[(r*1.09,r*.88),(r*1.07,r*.95),(r*.94,r*.9),(r*.9,r*.6)],18)
    A.lathe(PAJA,(x,-z,y+r*.5),[(r*.92,0),(.001,.01)],10); c=R.choice([NARANJA,LIMA,ZAPA,PANC]); q=r*R.uniform(.24,.30)*(1.35 if c in(ZAPA,PANC) else 1)
    for niv,(n,rr) in enumerate(((8,.66),(5,.40),(1,0))):
        for k in range(n): a=k/n*6.283+niv; A.lathe(c,(x+math.cos(a)*rr*r+R.uniform(-.01,.01),-z+math.sin(a)*rr*r,y+r*.62+niv*q*1.15),[(q*.02,0),(q*.72,q*.28),(q,q*.95),(q*.74,q*1.62),(q*.02,q*(1.62 if c is PANC else 1.9))],8)
def barril(x,z,r=.33,h=.95): A.lathe(MAD,(x,-z,0),[(r*.82,0),(r*.98,h*.3),(r,h*.5),(r*.98,h*.7),(r*.82,h)],12)
def rancho(x,z,g,w,d,h,alero=True):
    F=loc(x,z,g); A.box(LADV,F,-w/2,w/2,-d/2,d/2,0,h); A.gable(TEJ,F,-w/2,w/2,-d/2,d/2,h,1.3,'u',.35)
    for q in(-w*.22,w*.2): A.box(MAD,F,q-.5,q+.5,-d/2-.05,-d/2,0,2.05)
    if alero:
        for dz in(0,.1): A.face(TEJ,[F(-w*.36,-d/2-2.0,2.15-dz),F(w*.36,-d/2-2.0,2.15-dz),F(w*.36,-d/2,h-.15-dz),F(-w*.36,-d/2,h-.15-dz)])
        for u in(-w*.34,0,w*.34): barra(MAD,F,(u,-d/2-1.9,0),(u,-d/2-1.9,2.1),.06)
def palenque(x,z,g,L_):
    F=loc(x,z,g); n=int(L_/2.6)
    for i in range(n+1): barra(MAD,F,(i*L_/n,0,0),(i*L_/n,0,1.35),.085)
    barra(MAD,F,(-.3,0,1.12),(L_+.3,0,1.12),.055)
rancho(33,33,18,9.5,4.6,2.7); rancho(42,27.5,14,7,5.5,3.6,False); rancho(-52,40,-60,7,4.4,2.6)
palenque(20,36,-8,7.5); palenque(-46,30,20,8)
# En la plaza chica se vende en el suelo y desde las carretas (Vidal, p. 23): eso lo pone el visor, porque cambia con la hora. Toldos llevan solo los puestos de baratijas, en la vereda ancha del lado sur de la plaza grande (Vidal, p. 27)
for i in range(6): toldo(-61.5,-36-i*13,90,2.8,2.0,TELB if i%2 else None)
def corral(x0,x1,z0,z1,h=2.3):                       # el mercado de carne: cercado con pared, con su porton, y adentro las barras donde cuelgan las reses
    F=lambda u,v,z:(u,-v,z); g=.45
    for a,b,c,d in((x0,x1,z0,z0+g),(x0,x1,z1-g,z1),(x0,x0+g,z0+g,z1-g),(x1-g,x1,z0+g,(z0+z1)/2-1.7),(x1-g,x1,(z0+z1)/2+1.7,z1-g)): A.box(LADV,F,a,b,c,d,-.2,h); A.box(TEJ,F,a-.12,b+.12,c-.12,d+.12,h,h+.10,True)
    for q in(-1.95,1.95): m_=(z0+z1)/2+q; A.box(LADV,F,x1-g-.08,x1+.08,m_-.28,m_+.28,-.2,h+.55); A.box(TEJ,F,x1-g-.2,x1+.2,m_-.4,m_+.4,h+.55,h+.65,True)
    for q in(-1,1): m_=(z0+z1)/2+q*1.62; A.box(MAD,F,x1-.35-1.45,x1-.35,m_-.04,m_+.04,.06,h-.15,True)       # las dos hojas, abiertas para adentro
    for k in range(2):                               # dos galpones bajos contra las paredes largas, con las barras
        s_=1 if k else -1; zc=z0+2.6 if s_<0 else z1-2.6; m_=int((x1-x0-3)/3.2)
        for i in range(m_+1): barra(MAD,F,(x0+1.2+i*3.2,zc+s_*-1.1,0),(x0+1.2+i*3.2,zc+s_*-1.1,2.35),.08)
        barra(MAD,F,(x0+.9,zc-s_*1.1,2.35),(x0+1.5+m_*3.2,zc-s_*1.1,2.35),.07); barra(MAD,F,(x0+.9,zc+s_*.5,1.95),(x0+1.5+m_*3.2,zc+s_*.5,1.95),.05)
        for dz in(0,.09): A.face(TEJ,[F(x0+.5,zc-s_*1.5,2.38-dz),F(x0+1.9+m_*3.2,zc-s_*1.5,2.38-dz),F(x0+1.9+m_*3.2,zc+s_*2.3,3.15-dz),F(x0+.5,zc+s_*2.3,3.15-dz)])
corral(-73,-53,73,89)
for i in range(5):                                                                       # pilas de cueros
    x,z=((-44,46),(-41.5,47),(46,40),(60,46),(-60,-60))[i]
    for k in range(7): F=loc(x+R.uniform(-.1,.1),z+R.uniform(-.1,.1),R.uniform(0,25)); A.box(CUERO,F,-1.0,1.0,-.75,.75,k*.09,k*.09+.07,True)
for x in range(-60,62,6):                                                                 # postes de quebracho en los bordes
    barra(MAD,ID,(x,24.5+110-0,0) if False else (x,-19.8-0,0),(x,-19.8,.95),.11)
A.flush('mercado')

# ================= COSTA =================
A=Acc()
def barco(x,z,g,L,mast=1):
    F=loc(x,z,g); n=12; b=A.bm(MAD); sec=[]
    for i in range(n+1):
        t=i/n; u=-L/2+L*t; w=L*.15*(math.sin(math.pi*min(1,t*.9+.12))**.6); sh=.35*(2*t-1)**2*L*.12; sec.append([F(u,-w,-8.2+L*.12+sh),F(u,-w*.85,-8.5),F(u,0,-9.0),F(u,w*.85,-8.5),F(u,w,-8.2+L*.12+sh)])
    for p,q in zip(sec,sec[1:]):
        for k in range(4): A.face(MAD,[p[k],q[k],q[k+1],p[k+1]])
        A.face(PAJA,[p[0],q[0],q[4],p[4]])
    for m_ in range(mast):
        u=-L*.05+(m_-.5*(mast-1))*L*.34; barra(MAD,F,(u,0,-8.4),(u,0,-8.2+L*1.05),.10); barra(MAD,F,(u-.1,-L*.02,-8.2+L*.28),(u-L*.36,0,-8.2+L*.34),.07); barra(TELA,F,(u-.2,0,-8.2+L*.31),(u-L*.35,0,-8.2+L*.37),.16)
        for sg in(-1,1): barra(HIE,F,(u-.5,sg*L*.13,-8.2+L*.13),(u,0,-8.2+L*.9),.018); barra(HIE,F,(u+.5,sg*L*.13,-8.2+L*.13),(u,0,-8.2+L*.9),.018)
    barra(MAD,F,(L*.46,0,-8.2+L*.15),(L*.72,0,-8.2+L*.24),.07); barra(HIE,F,(L*.70,0,-8.2+L*.235),(0,0,-8.2+L*1.0),.018)
for c in((-60,330,12,14),(35,352,-160,17),(120,345,25,12),(-150,390,170,20,2),(190,430,8,24,2),(-10,520,-14,26,2),(260,560,30,28,3),(-230,600,12,30,3)): barco(*c)
def lancha(x,z,g):
    F=loc(x,z,g); y=-7.9
    for s_ in(-1,1): A.face(MAD,[F(-2,s_*.7,y+.7),F(2.2,0,y+.85),F(2.0,0,y),F(-1.9,s_*.45,y)])
    A.face(MAD,[F(-2,-.7,y+.7),F(-2,.7,y+.7),F(-1.9,.45,y),F(-1.9,-.45,y)]); [A.box(MAD,F,q,q+.25,-.55,.55,y+.45,y+.5,True) for q in(-1.2,-.1,.8)]
for c in((-40,268,70),(-34,271,95),(70,266,110),(-160,270,60)): lancha(*c)
A.flush('costa')

# ================= unir por edificio+material y exportar =================
for o in col.objects:
    if '__' not in o.name: o['ed']='recova'
groups={}
for o in col.objects:
    g=o.name.split('__')[0] if '__' in o.name else 'recova'; m=o.data.materials[0].name; groups.setdefault((g,m),[]).append(o)
tot=0; rep={}; nm=0
for (g,m),os_ in groups.items():
    bm=bmesh.new()
    for o in os_:
        me=o.data.copy(); me.transform(o.matrix_world); bm.from_mesh(me); sm=True
    for o in os_: bpy.data.objects.remove(o)
    bm.verts.index_update(); cel={}
    for f_ in bm.faces:
        if f_.calc_area()<1e-7: continue
        c_=f_.calc_center_median(); cel.setdefault((math.floor((c_.x+100)/200),math.floor((c_.y+100)/200)) if g in('casas','iglesias','costa') else (0,0),[]).append(f_)
    for (i_,j_),fs in cel.items():
        vs={}; V=[]; P=[]; S_=[]
        for f_ in fs:
            q=[]
            for v in f_.verts:
                if v.index not in vs or vs.get(v.index) is None: vs[v.index]=len(V); V.append(tuple(v.co))
                q.append(vs[v.index])
            P.append(q); S_.append(f_.smooth)
        me=bpy.data.meshes.new(f'{g}__{m}__{i_}_{j_}'); me.from_pydata(V,[],P); me.polygons.foreach_set('use_smooth',S_); me.set_sharp_from_angle(angle=math.radians(32)); me.materials.append(bpy.data.materials[m]); o=bpy.data.objects.new(me.name,me); col.objects.link(o); me.calc_loop_triangles(); nt_=len(me.loop_triangles); tot+=nt_; rep[g]=rep.get(g,0)+nt_; nm+=1
    bm.free()
# Cada cara tiene que mirar para afuera. Blender lo adivina, y con las mallas abiertas del Fuerte se equivocaba: el muro que da a la plaza quedaba dado vuelta, y salia negro.
# Una cara esta al reves si desde su lado no se ve nada de cielo y desde el otro si; las que siguen en el mismo plano van con ella
from mathutils.bvhtree import BVHTree
V_,P_=[],[]
for o in col.objects: k_=len(V_); V_+=[v.co.copy() for v in o.data.vertices]; P_+=[[k_+i for i in p.vertices] for p in o.data.polygons]
ARBOL=BVHTree.FromPolygons(V_,P_); RAYOS=[Vector((math.sqrt(u)*math.cos(f),math.sqrt(u)*math.sin(f),math.sqrt(1-u))) for u,f in(((k+.5)/24,k*2.39996) for k in range(24))]
def cielo_(c,n): g=n.to_track_quat('Z','X').to_matrix(); return sum(1 for d in RAYOS if (g@d).z>.02 and ARBOL.ray_cast(c+n*.03,g@d)[0] is None)
for o in col.objects:
    if not o.name.startswith('fuerte__') or o.data.materials[0].name not in('ladrillo_fuerte','losa','cal'): continue
    me=o.data; mal={p.index for p in me.polygons if p.area>.05 and cielo_(p.center,p.normal)==0 and cielo_(p.center,-p.normal)>2}; de_={}
    for p in me.polygons: [de_.setdefault(tuple(round(q*50) for q in me.vertices[v].co),[]).append(p.index) for v in p.vertices]
    pila=list(mal)
    while pila:
        p=me.polygons[pila.pop()]
        for v in p.vertices:
            for i in de_[tuple(round(q*50) for q in me.vertices[v].co)]:
                q=me.polygons[i]
                if i not in mal and q.normal.dot(p.normal)>.99 and abs((q.center-p.center).dot(p.normal))<.5 and cielo_(q.center,q.normal)==0: mal.add(i); pila.append(i)
    for i in mal: me.polygons[i].flip()
    if mal: print('al reves',o.name,len(mal),'caras',round(sum(me.polygons[i].area for i in mal)),'m2')
pt_={}
for n_,a_ in PZ.items():
    for mn,(b,m) in a_.b.items():
        bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0004); o=obj(f'pz_{n_}__{mn}',b,m,30); o.data.calc_loop_triangles(); pt_[n_]=pt_.get(n_,0)+len(o.data.loop_triangles)
print('TRIS',tot,rep,'mallas',nm); print('PIEZAS',{k:(len(INS[k]),pt_.get(k,0)) for k in PZ},'suma',sum(len(INS[k])*pt_.get(k,0) for k in PZ)); print('faroles',len(FAR),'arboles',len(ARB))
json_piezas={k:v for k,v in INS.items() if v}
import json as _j; _j.dump(json_piezas,open(os.path.join(SITIO,'piezas.json'),'w'),separators=(',',':')); ARB=[a for a in ARB if not(abs(a[0]+31)<30 and -197.4<a[1]<-152)]; _j.dump(ARB,open(os.path.join(SITIO,'arboles.json'),'w'),separators=(',',':')); _j.dump(FAR,open(os.path.join(SITIO,'faroles.json'),'w'),separators=(',',':'))
json.dump({'fuerte':[[round(p.x,2),round(-p.y,2)] for p in O],'puente':[[round(Fg(L_x,v,0)[0],2),round(-Fg(L_x,v,0)[1],2)] for L_x,v in((0,-3),(0,15),((gx1-gx0).length,15),((gx1-gx0).length,-3))],'faroles':FAR,'bandera':[round(FLAG[0],2),round(-FLAG[1],2)]},open(os.path.join(AQUI,'planta.json'),'w'))
for m in bpy.data.materials:          # el GLB lleva color plano; el desgaste lo hace el shader del visor
    b=m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if b:
        for l in list(b.inputs['Base Color'].links)+list(b.inputs['Normal'].links): m.node_tree.links.remove(l)
        b.inputs['Base Color'].default_value=m.diffuse_color
bpy.ops.export_scene.gltf(filepath=os.path.join(AQUI,'plaza.glb'),export_apply=False,export_yup=True,export_extras=False,export_texcoords=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(AQUI,'plaza.blend'))
