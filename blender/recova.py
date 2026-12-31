"""Recova Vieja (1804), Buenos Aires. Prueba parametrica en Blender (bpy).
Proporciones estimadas a ojo desde el grabado de E. E. Vidal (1820); 11 arcos por ala."""
import bpy, bmesh, math, sys
from mathutils import Vector, geometry

# ---------- parametros (metros) ----------
N=11; MOD=4.36; LUZ=2.8; IMP=2.6          # arcos por ala, modulo, luz, altura de imposta
H=5.4; PROF=17.9; ESP=.8; GAL=3.6        # alto del ala, fondo total, espesor de muro, ancho de galeria
CW=5.8; SW=4.2                           # medio ancho del cuerpo central, ancho de sus laterales
ARCO=7.6; AIMP=5.0; CH=10.6              # arco de los Virreyes: luz, imposta, alto del cuerpo
SEG=20
X0=CW+SW

bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; col=S.collection

def mat(name,base,dark=None,rough=.9,scale=.6,zdirt=False,bump=.15,bscale=30,brick=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value=rough; b.inputs['Base Color'].default_value=(*base,1); m.diffuse_color=(*base,1)
    if dark is None: return m
    N_=nt.nodes.new; L=nt.links.new
    geo=N_('ShaderNodeNewGeometry')
    n=N_('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.68
    L(geo.outputs['Position'],n.inputs['Vector'])
    r=N_('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.58
    r.color_ramp.elements[0].color=(*dark,1); r.color_ramp.elements[1].color=(*base,1)
    L(n.outputs['Fac'],r.inputs['Fac']); out=r.outputs['Color']
    if zdirt:
        sep=N_('ShaderNodeSeparateXYZ'); L(geo.outputs['Position'],sep.inputs[0])
        mr=N_('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=0; mr.inputs['From Max'].default_value=1.5
        mr.inputs['To Min'].default_value=.75; mr.inputs['To Max'].default_value=0; L(sep.outputs['Z'],mr.inputs['Value'])
        mul=N_('ShaderNodeMath'); mul.operation='MULTIPLY'; L(mr.outputs[0],mul.inputs[0]); L(n.outputs['Fac'],mul.inputs[1])
        mx=N_('ShaderNodeMix'); mx.data_type='RGBA'; L(mul.outputs[0],mx.inputs[0]); L(out,mx.inputs[6]); mx.inputs[7].default_value=(.20,.12,.07,1)
        out=mx.outputs[2]
    L(out,b.inputs['Base Color'])
    n2=N_('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=bscale; n2.inputs['Detail'].default_value=6; L(geo.outputs['Position'],n2.inputs['Vector'])
    bp=N_('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.05
    L(n2.outputs['Fac'],bp.inputs['Height']); L(bp.outputs['Normal'],b.inputs['Normal'])
    return m
CAL=mat('cal',(.80,.76,.68),(.60,.54,.45),zdirt=True,bump=.25,bscale=9)
INT=mat('cal_interior',(.62,.55,.45),(.42,.36,.28),zdirt=True)
TEJA=mat('bovedilla',(.16,.17,.16),(.09,.09,.08),scale=1.2,bump=.4)
MAD=mat('madera',(.055,.035,.02),(.03,.02,.012),scale=3)
HIE=mat('hierro',(.02,.022,.022),rough=.6)
URN=mat('urna',(.10,.17,.20),(.06,.10,.12),scale=4)
AZU=mat('franja',(.22,.33,.38),(.15,.24,.28),scale=2)

def obj(name,bm,m,smooth=None):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
        me.set_sharp_from_angle(angle=math.radians(smooth))
    o=bpy.data.objects.new(name,me); col.objects.link(o); return o
def prism(name,loops,y0,y1,m,smooth=32):
    """poligono XZ (con agujeros) extruido en Y"""
    bm=bmesh.new(); tri=geometry.tessellate_polygon([[Vector((x,z,0)) for x,z in l] for l in loops])
    flat=[p for l in loops for p in l]
    A=[bm.verts.new((x,y0,z)) for x,z in flat]; B=[bm.verts.new((x,y1,z)) for x,z in flat]
    for a,b,c in tri:
        for V in (A,B):
            try: bm.faces.new((V[a],V[b],V[c]))
            except ValueError: pass
    k=0
    for l in loops:
        n=len(l)
        for i in range(n):
            j=(i+1)%n; bm.faces.new((A[k+i],A[k+j],B[k+j],B[k+i]))
        k+=n
    return obj(name,bm,m,smooth)
def box(bm,x0,x1,y0,y1,z0,z1):
    v=[bm.verts.new(p) for p in((x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1))]
    for f in((0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)): bm.faces.new([v[i] for i in f])
def boxes(name,L,m):
    bm=bmesh.new(); [box(bm,*b) for b in L]; return obj(name,bm,m)
def arch(cx,w,imp,seg=SEG,k=1.0,z0=0):
    """contorno de vano: sube, arco, baja"""
    r=w/2; return [(cx-r,z0)]+[(cx-r*math.cos(math.pi*i/seg),imp+r*k*math.sin(math.pi*i/seg)) for i in range(seg+1)]+[(cx+r,z0)]
def band(cx,w,imp,t,seg=SEG,k=1.0):
    r=w/2; o=[(cx-(r+t)*math.cos(math.pi*i/seg),imp+(r+t)*k*math.sin(math.pi*i/seg)) for i in range(seg+1)]
    return o+[(cx-r*math.cos(math.pi*i/seg),imp+r*k*math.sin(math.pi*i/seg)) for i in range(seg,-1,-1)]
def lathe(name,prof,m,seg=14):
    bm=bmesh.new(); R=[[bm.verts.new((r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z)) for i in range(seg)] for r,z in prof]
    for a,b in zip(R,R[1:]):
        for i in range(seg): bm.faces.new((a[i],a[(i+1)%seg],b[(i+1)%seg],b[i]))
    bm.faces.new(R[0]); bm.faces.new(R[-1]); return obj(name,bm,m,40)
def inst(o,loc,s=1):
    c=o.copy(); c.location=loc; c.scale=(s,)*3; col.objects.link(c); return c

urna=lathe('urna',[(.16,0),(.16,.06),(.07,.12),(.08,.2),(.22,.36),(.25,.62),(.2,.7),(.24,.76),(.13,.86),(.05,.98),(.07,1.04),(.02,1.12)],URN,24)
urna.location=(0,0,-50)

# ---------- alas ----------
for s,tag in((-1,'S'),(1,'N')):
    xa,xb=sorted((s*X0,s*(X0+N*MOD))); cxs=[xa+MOD*(i+.5) for i in range(N)]
    out=[(xa,0)]
    for c in cxs: out+=arch(c,LUZ,IMP)
    out+=[(xb,0),(xb,H),(xa,H)]
    for y0,f in((0,-1),(PROF-ESP,1)):
        prism(f'arcada_{tag}{f}',[out],y0,y0+ESP,CAL)
        yf=y0 if f<0 else y0+ESP
        a,b=sorted((yf,yf+f*.07)); [prism(f'arquivolta_{tag}{f}_{i}',[band(c,LUZ,IMP,.2)],a,b,CAL) for i,c in enumerate(cxs)]
        P=[]
        a,b=sorted((yf-f*.02,yf+f*.10))
        for i in range(N+1):
            x=xa+MOD*i; P.append((max(x-.62,xa),min(x+.62,xb),a,b,IMP-.12,IMP+.06)); P.append((max(x-.66,xa),min(x+.66,xb),a,b,0,.45))
        a2,b2=sorted((yf-f*.02,yf+f*.22)); P.append((xa,xb,a2,b2,H-.18,H)); a3,b3=sorted((yf-f*.02,yf+f*.12)); P.append((xa,xb,a3,b3,H-.42,H-.18))
        P.append((xa,xb,*sorted((yf,yf-f*.35)),H,H+.28))
        for i in range(N+1):
            x=xa+MOD*i; P.append((max(x-.2,xa),min(x+.2,xb),*sorted((yf+f*.02,yf-f*.38)),H,H+1.02)); 
            inst(urna,(min(max(x,xa+.2),xb-.2),yf-f*.18,H+1.02),.85)
        boxes(f'molduras_{tag}{f}',P,CAL)
        R=[]; yr=yf-f*.18
        for i in range(N):
            x=xa+MOD*i; R+= [(x+.2,x+MOD-.2,yr-.02,yr+.02,z,z+.045) for z in(H+.38,H+.92)]
            R+=[(x+.2+j*(MOD-.4)/19-.011,x+.2+j*(MOD-.4)/19+.011,yr-.011,yr+.011,H+.28,H+.92) for j in range(1,19)]
        boxes(f'baranda_{tag}{f}',R,HIE)
        # muro interior con puertas de los cuartos
        yi=GAL if f<0 else PROF-GAL-.4
        w=[(xa,0)]
        for c in cxs: w+=[(c-.65,0),(c-.65,2.5),(c+.65,2.5),(c+.65,0)]
        prism(f'cuartos_{tag}{f}',[w+[(xb,0),(xb,H),(xa,H)]],yi,yi+.4,INT)
        boxes(f'puertas_{tag}{f}',[(c-.65,c+.65,yi+.18,yi+.24,0,2.5) for c in cxs],MAD)
    boxes(f'azotea_{tag}',[(xa,xb,.3,PROF-.3,H-.5,H-.06)],INT)
    boxes(f'testero_{tag}',[((xb-.5 if s>0 else xa),(xb if s>0 else xa+.5),GAL,PROF-GAL,0,H-.05)],CAL)

# ---------- cuerpo central ----------
def side(s,o):   # vano lateral de dos pisos, techo en pendiente
    xi,xe=s*CW,s*X0; c=(xi+xe)/2
    p=[(xi,0)]+(arch(c,2.7,IMP) if s>0 else arch(c,2.7,IMP)[::-1])+[(xe,0),(xe,8.3),(xi,9.5)]
    return p,c
YB=PROF+.6; YF=-.6
for y0,f in((YF,-1),(YB-1.0,1)):
    yf=y0 if f<0 else y0+1.0
    main=[(-CW,0)]+arch(0,ARCO,AIMP,36)+[(CW,0),(CW,CH),(-CW,CH)]
    prism(f'central{f}',[main],y0,y0+1.0,CAL)
    a,b=sorted((yf,yf+f*.12)); prism(f'arquivolta_c{f}',[band(0,ARCO,AIMP,.38,36)],a,b,CAL)
    P=[]
    for s in(-1,1):
        p,c=side(s,0); hole=arch(c,2.7,7.0-.35,SEG,.9,H+.35); prism(f'lateral{f}{s}',[p,hole],y0+.2,y0+.9,CAL)
        a,b=sorted((yf-f*.2,yf-f*.12)); prism(f'arq_l{f}{s}',[band(c,2.7,7.0-.35,.2,SEG,.9)],a,b,CAL)
        prism(f'arq_lb{f}{s}',[band(c,2.7,IMP,.2)],a,b,CAL)
        # cornisa inclinada
        q=[(s*CW,9.5),(s*(X0+.2),8.25),(s*(X0+.2),8.5),(s*CW,9.8)]; prism(f'corn_l{f}{s}',[q],*sorted((yf-f*.95,yf+f*.1)),CAL)
        xs=sorted((s*CW,s*(X0+.05))); P.append((*xs,*sorted((yf-f*.5,yf+f*.02)),H-.18,H+.05)); 
        inst(urna,(s*(X0-.1),yf-f*.45,8.45),1.1)
        P.append((*sorted((s*(CW-1.0),s*(CW+.12))),*sorted((yf-f*.1,yf+f*.16)),0,CH-1.7))      # pilastras
        P.append((*sorted((s*(CW-1.1),s*(CW+.2))),*sorted((yf-f*.1,yf+f*.26)),0,.7)); P.append((*sorted((s*(CW-1.1),s*(CW+.2))),*sorted((yf-f*.1,yf+f*.26)),CH-1.9,CH-1.65))
        P.append((*sorted((s*(ARCO/2-.02),s*(CW-1.0))),*sorted((yf-f*1.0,yf+f*.14)),AIMP-.2,AIMP+.04))
    P+=[(-CW-.15,CW+.15,*sorted((yf-f*.1,yf+f*.2)),CH-1.65,CH-1.45),(-CW-.3,CW+.3,*sorted((yf-f*.1,yf+f*.42)),CH-.28,CH),(-CW-.2,CW+.2,*sorted((yf-f*.1,yf+f*.28)),CH-.5,CH-.28)]
    for g in(-4.1,-2.05,0,2.05,4.1): P+=[(g+d-.09,g+d+.09,*sorted((yf-f*.1,yf+f*.1)),CH-1.35,CH-.6) for d in(-.3,0,.3)]   # triglifos
    boxes(f'orden{f}',P,CAL)
    # atico con volutas
    t=[]
    for i in range(15): a=i/14; t.append((CW-.05-1.35*math.sin(a*math.pi/2)**1.6, CH+2.9*a))
    at=[(-x,z) for x,z in t][::-1]; prism(f'atico{f}',[[(-CW+.05,CH)]+at[::-1][1:]+t[::-1][:-1]+[(CW-.05,CH)]],*sorted((yf-f*.15,yf-f*.95)),CAL)
    boxes(f'atico_det{f}',[(-4.6,4.6,*sorted((yf-f*.2,yf+f*.02)),CH+2.75,CH+3.0)]+[(g-.36,g+.36,*sorted((yf-f*.2,yf-f*.04)),CH+.75,CH+1.45) for g in(-3,-1.5,0,1.5,3)],CAL)
    boxes(f'atico_franja{f}',[(-4.0,4.0,*sorted((yf-f*.2,yf-f*.1)),CH+1.95,CH+2.55)],AZU)
    boxes(f'baranda_c{f}',[(*sorted((s*(CW+.75),s*(CW+3.45))),yf-f*.55-.02,yf-f*.55+.02,z,z+.05) for s in(-1,1) for z in(H+.45,H+1.25)]+[(s*(CW+.75+j*.15)-.011,s*(CW+.75+j*.15)+.011,yf-f*.55-.011,yf-f*.55+.011,H+.35,H+1.25) for s in(-1,1) for j in range(19)],HIE)
    # piramides escalonadas con urna
    for cx,b,h in((0,1.5,3.0),(-3.7,.95,1.9),(3.7,.95,1.9)):
        bm=bmesh.new(); yy=yf-f*.55; k=7
        for i in range(k):
            r=b*(1-i/k)*.95+.14; dz=h/k; box(bm,cx-r,cx+r,yy-min(r,.75),yy+min(r,.75),CH+2.95+i*dz,CH+2.95+(i+1)*dz)
        obj('piramide',bm,CAL); inst(urna,(cx,yy,CH+2.95+h),1.35 if cx==0 else 1.15)
# boveda del pasaje, muros y cubierta
ring=[(-CW,0)]+arch(0,ARCO+.05,AIMP,36)+[(CW,0),(CW,9.4)]+[((CW)*math.cos(math.pi*i/24),9.4+2.6*math.sin(math.pi*i/24)) for i in range(1,24)]+[(-CW,9.4)]
prism('pasaje',[ring],YF+.98,YB-.98,INT)
prism('cubierta',[[((CW+.05)*math.cos(math.pi*i/24),9.4+2.75*math.sin(math.pi*i/24)) for i in range(25)]],YF+.97,YB-.97,TEJA)
for s in(-1,1):
    boxes(f'entrepiso{s}',[(*sorted((s*CW,s*X0)),YF+.8,YB-.8,H-.3,H+.05)],INT)
    prism(f'techo_l{s}',[[(s*CW,9.45),(s*X0,8.25),(s*X0,8.4),(s*CW,9.65)]],YF+.8,YB-.8,TEJA)
    boxes(f'fondo_l{s}',[(*sorted((s*CW,s*X0)),PROF/2-.2,PROF/2+.2,0,8.2)],INT)

EDIF=[o for o in col.objects if o.type=='MESH']
if __name__=='__main__':
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    tris=0
    for o in EDIF:
        me=o.data; me.calc_loop_triangles(); tris+=len(me.loop_triangles)
    print('OBJ',len(EDIF),'TRIS',tris,'LARGO',2*(X0+N*MOD))
