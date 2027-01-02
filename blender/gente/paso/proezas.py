# Lo que hace el que juega y no es caminar: el salto a la carrera, caer de un lugar alto, reponerse del golpe y trepar.
# Cada movimiento es una lista de momentos sacados de capturas de personas reales (capturas/*.bvh, base de datos de Carnegie Mellon, uso libre). Entre dos momentos de la misma captura se reproduce lo que hizo la persona; entre dos distintas, se funden.
# Uso: python blender/gente/paso/proezas.py      (lee mundo/vida/forastero.glb y escribe mundo/vida/proezas.bin y proezas.json; tres segundos, pide numpy)
from multitud import *
FPS=30;c=Cuerpo('forastero');IX,RP,RR,PA=c.IX,c.RP,c.RR,c.PA;J=len(HUESOS);PEL=IX['pelvis'];NJ=len(c.JT);ESC=c.pierna
LADO={'l':'Left','r':'Right'};TRONCO={'pelvis':'Hips','spine_01':'LowerBack','spine_02':'Spine','spine_03':'Spine1','neck_01':'Neck','head':'Head'};GIRAN=[*TRONCO]+[h+l for l in('_l','_r') for h in('clavicle','upperarm','lowerarm','foot')]
girar=lambda a:np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
# ---- una postura: cuanto gira cada hueso desde la de reposo, donde esta la cadera, y donde van tobillos y rodillas ----
class Captura:
    def __init__(s,bv,mira=None,va=None,piso=0.):  # mira: el cuadro que mira hacia adelante. va: o los dos cuadros que dicen hacia donde viaja
        m=lee(CAP+bv+'.bvh');s.P,s.R=m['P'],m['R'];s.k=ESC/largo(m);h=s.P['Hips'];v=s.R['Hips'][mira]@Zz if va is None else h[va[1]]-h[va[0]];s.Q=girar(-np.arctan2(v[0],v[2]));s.o=h[mira if va is None else va[0]]*[1,0,1];s.piso=piso
    def en(s,f):
        i=int(f);u=f-i;p={q:s.Q@(s.P[q][i]*(1-u)+s.P[q][min(i+1,len(s.P[q])-1)]*u-s.o)*s.k-[0,s.piso,0] for q in('Hips','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot')};g=lambda q:s.Q@s.R[q][i]@exp(u*log(s.R[q][i].T@s.R[q][min(i+1,len(s.R[q])-1)]));R={h:g(q) for h,q in TRONCO.items()};r=dict(cad=p['Hips'],pie={},rod={})
        for l,L in LADO.items():
            sg=1 if l=='l' else -1;t=R['spine_03'];R['clavicle_'+l]=t@exp(.6*log(t.T@g(L+'Shoulder')))
            for h,q,hijo in(('upperarm_','Arm','lowerarm_'),('lowerarm_','ForeArm','hand_')): R[h+l]=exp(np.array([0,0,sg*np.radians(8)]))@g(L+q)@entre(RP[IX[hijo+l]]-RP[IX[h+l]],np.array([sg,0,0.]))
            R['foot_'+l]=g(L+'Foot');r['pie'][l]=p[L+'Foot']-p[L+'UpLeg'];r['rod'][l]=p[L+'Leg']-p[L+'UpLeg']
            # de la cadera de la captura a la del cuerpo: los dos pies conservan su lugar en el piso
            r['pie'][l]=p[L+'Foot'].copy();r['rod'][l]=p[L+'Leg']-(p[L+'UpLeg']+p[L+'Foot'])/2
        r['R']=R;return r
def quieto():  # parado, como lo deja la animacion de siempre
    a=next(a for a in c.g.j['animations'] if a['name']=='Idle_Loop');W=np.zeros((NJ,4,4))
    for i,b in enumerate(c.JT):
        n=dict(c.N[b])
        for ch in a['channels']:
            if ch['target']['node']==b: n[ch['target']['path']]=c.g.acc(a['samplers'][ch['sampler']]['output'])[0].astype(float)
        M=np.eye(4);M[:3,:3]=qm(n.get('rotation',[0,0,0,1]));M[:3,3]=n.get('translation',[0,0,0]);W[i]=(W[PA[i]] if PA[i]>=0 else np.eye(4))@M
    G=W[:,:3,:3];p=W[:,:3,3];global QP;QP=p;return G,dict(cad=p[PEL],R={h:G[IX[h]]@RR[IX[h]].T for h in GIRAN},pie={l:p[IX['foot_'+l]] for l in'lr'},rod={l:p[IX['calf_'+l]]-(p[IX['thigh_'+l]]+p[IX['foot_'+l]])/2 for l in'lr'})
QG,QUIETO=quieto();MANO={h:QG[PA[IX[h]]].T@QG[IX[h]] for h in c.NOM if re.match('hand|index|middle|ring|pinky|thumb',h)}
def corre(p,d): return dict(cad=p['cad']+d,R=p['R'],rod=p['rod'],pie={l:v+d for l,v in p['pie'].items()})
def funde(a,b,u):
    arco={l:np.array([0,.11*np.sin(np.pi*u)*min(1,np.hypot(*(b['pie'][l]-a['pie'][l])[[0,2]])*3),0]) for l in'lr'}  # el pie que cambia de lugar se levanta
    return dict(cad=a['cad']*(1-u)+b['cad']*u,R={h:a['R'][h]@exp(u*log(a['R'][h].T@b['R'][h])) for h in GIRAN},rod={l:a['rod'][l]*(1-u)+b['rod'][l]*u for l in'lr'},pie={l:a['pie'][l]*(1-u)+b['pie'][l]*u+arco[l]*(a.get('arco',1)) for l in'lr'})
def marco(a,f): y=nz(a);x=nz(np.cross(y,f));return np.stack([x,y,np.cross(x,y)],-1)
def articula(A,T,L1,L2,polo):  # dos huesos que llegan de A a T, doblados hacia polo
    d=T-A;r=np.linalg.norm(d);u=d/max(r,1e-6);r=min(r,(L1+L2)*.998);r=max(r,abs(L1-L2)*1.05+.02);f=polo-(polo@u)*u;f=nz(f) if np.linalg.norm(f)>1e-4 else nz(np.cross(u,X));h=np.clip((L1*L1+r*r-L2*L2)/(2*L1*r),-1,1);return A+u*L1*h+f*L1*np.sqrt(1-h*h),A+u*r,f
def arma(p,piso,agarra,apoya=.0):  # de la postura a los huesos. piso(z): a que altura esta el piso ahi. agarra: por mano, (cuanto, donde, cuanto cuelga)
    R=np.zeros((NJ,3,3));P=np.zeros((NJ,3));R[0]=RR[0];P[0]=RP[0];falta=0
    for i,h in enumerate(c.NOM):
        q=PA[i]
        if q<0: continue
        P[i]=P[q]+R[q]@RR[q].T@(RP[i]-RP[q]);R[i]=R[q]@RR[q].T@RR[i]
        if h=='pelvis': P[i]=p['cad']+[0,0,0]
        if h in p['R']: R[i]=p['R'][h]@RR[i]
        elif h in MANO: R[i]=R[q]@MANO[h]
    for l in'lr':
        th,ca,fo,ba=(IX[x+l] for x in('thigh_','calf_','foot_','ball_'));F=p['R']['foot_'+l];V,wb=c.suela[l];t=p['pie'][l].copy();bo=F@(RP[ba]-RP[fo]);pit=np.arcsin(np.clip(-(F@Zz)[1],-1,1));y0=piso(t[2]+bo[2]*.6);dob=np.clip(pit,0,np.radians(40))*np.clip(1-(t[1]+bo[1]-y0-.02)*5,0,1);Fb=F@exp(np.array([-dob,0,0]))
        su=(V@F.T)*(1-wb)+((V-RP[ba]+RP[fo])@Fb.T+bo)*wb;t[1]=max(t[1],y0-su[:,1].min());kn,t,f=articula(P[th],t,c.L1,c.L2,p['rod'][l]+.15*(p['R']['pelvis']@Zz));falta=max(falta,y0-su[:,1].min()-t[1])
        R[th]=marco(kn-P[th],f)@marco(RP[ca]-RP[th],Zz).T@RR[th];R[ca]=marco(t-kn,f)@marco(RP[fo]-RP[ca],Zz).T@RR[ca];P[ca]=kn;P[fo]=t;R[fo]=F@RR[fo];R[ba]=Fb@RR[ba];P[ba]=t+bo
    for l in'lr':
        w,T,cuelga=agarra.get(l,(0,0,0))
        if w<=0:  # una mano suelta tampoco se hunde en el piso: se apoya
            h=P[IX['hand_'+l]];alto=h[1]-piso(h[2]);w=float(np.clip((.13-alto)/.07,0,1))
            if w<=0: continue
            T=np.array([h[0],piso(h[2])+.05+max(0,alto-.05),h[2]]);cuelga=0;w=w*w*(3-2*w)
        sg=1 if l=='l' else -1;up,lo,ha=(IX[x+l] for x in('upperarm_','lowerarm_','hand_'));A=P[up];L1=np.linalg.norm(RP[lo]-RP[up]);L2=np.linalg.norm(RP[ha]-RP[lo]);w*=1-float(np.clip((np.linalg.norm(T-A)/(L1+L2)-1)/.12,0,1));T=P[ha]*(1-w)+T*w;v=T-A;T=A+v*min(1,.975*(L1+L2)/np.linalg.norm(v));sube=np.clip((A[1]-T[1])/.35,-1,1);polo=np.array([sg*.55,-.9 if sube<0 else -.1,-.35-.5*max(sube,0)]);e0=P[lo]-(P[up]+P[ha])/2;polo=nz(e0+1e-5)*(1-w)+nz(polo)*w
        k,T,f=articula(A,T,L1,L2,polo);f0=RP[lo]-(RP[up]+RP[ha])/2;U=marco(k-A,f)@marco(RP[lo]-RP[up],f0).T;D=marco(T-k,f)@marco(RP[ha]-RP[lo],f0).T
        R[up]=U@RR[up];R[lo]=D@RR[lo];P[lo]=k;P[ha]=T;de=RP[IX['middle_01_'+l]]-RP[ha];ac=RP[IX['index_01_'+l]]-RP[IX['pinky_01_'+l]];a=np.radians(68*cuelga);H=marco(np.array([-sg*.12,np.sin(a),np.cos(a)]),np.array([-sg,0,0.]))@marco(de,ac).T@RR[ha];libre=R[lo]@MANO['hand_'+l];R[ha]=libre@exp(w*log(orto(libre.T@H)))
        for i,h in enumerate(c.NOM):
            if re.match('(index|middle|ring|pinky|thumb).*_'+l+'$',h): q=PA[i];P[i]=P[q]+R[q]@RR[q].T@(RP[i]-RP[q]);R[i]=R[q]@MANO[h]
    return R,P,falta
def liso(a,n):
    for _ in range(n): b=np.concatenate([a[:1],a,a[-1:]]);a=.25*b[:-2]+.5*b[1:-1]+.25*b[2:]
    return a
GORDO=(('head',.19,.10),('neck_01',.09,0),('spine_03',.17,0),('spine_02',.17,0),('spine_01',.17,0),('pelvis',.17,0),('upperarm_l',.09,0),('upperarm_r',.09,0))  # cada parte del cuerpo como una bola: hueso, radio y cuanto mas arriba del hueso esta el centro
def adentro(P,R):  # cuanto hay que correr el cuerpo para atras para que nada quede metido en la pared (ocupa z>0, y<0)
    s=0.
    for h,r,d in GORDO:
        q=P[IX[h]]+R[IX[h]]@RR[IX[h]].T@np.array([0,d,0]);y=max(0,q[1])
        if y<r: s=max(s,q[2]+np.sqrt(r*r-y*y))
    return s
def esquiva(S,piso,ta,tb):  # de ta a tb esta prendido del borde: el cuerpo sube por afuera de la pared, centrado entre las manos, y recien pasa por arriba cuando ya asomo
    n=len(S);S=[dict(p) for p in S];en=np.array([np.clip((f/FPS-ta)/.15,0,1)*np.clip((tb-f/FPS)/.3,0,1) for f in range(n)]);X=[]
    for p in S: R,P,_=arma(p,piso,{});X.append(-(P[IX['upperarm_l'],0]+P[IX['upperarm_r'],0])/2)
    X=liso(np.array(X)*en,3)
    for p,x in zip(S,X): d=np.array([x,0,0]);p['cad']=p['cad']+d;p['pie']={l:p['pie'][l]+d for l in'lr'}
    for _ in range(3):
        s=np.array([adentro(P,R) for R,P,_ in(arma(p,piso,{}) for p in S)]);s[:2]=0;m=np.array([s[max(0,f-4):f+5].max() for f in range(n)]);m=liso(m,8)
        for p,v in zip(S,m): d=np.array([0,0,-v]);p['cad']=p['cad']+d;p['pie']={l:p['pie'][l]+d*np.clip(-p['pie'][l][1]/.15,0,1) for l in'lr'}
    return S
def hace(L,piso=lambda z:0.,manos=None,raiz='quieta',suaviza=2,toque=None,ciclo=False,muro=None):
    """L: momentos (segundo, captura o None si es parado, cuadro, [x,y,z] que se corre). manos(t): por mano, cuanto agarra, donde y cuanto cuelga."""
    T=L[-1][0];n=round(T*FPS)+1;S=[]
    L=[(*k,0) if len(k)<5 else k for k in L]  # quinto dato: cuantos metros mas abajo va la cadera, con los pies en su lugar
    hunde=lambda p,b:{**p,'cad':p['cad']-[0,b,0]};de=lambda k:hunde(corre(QUIETO if k[1] is None else k[1].en(k[2]),np.array(k[3],float)),k[4])
    for f in range(n):
        t=f/FPS;i=max(0,min(len(L)-2,next((i for i in range(len(L)-1) if t<L[i+1][0]),len(L)-2)));a,b=L[i],L[i+1];u=np.clip((t-a[0])/(b[0]-a[0]),0,1)
        if a[1] is b[1] and a[1] is not None: p=hunde(corre(a[1].en(a[2]+(b[2]-a[2])*u),np.array(a[3],float)*(1-u)+np.array(b[3],float)*u),a[4]*(1-u)+b[4]*u)
        else: p=funde(de(a),de(b),u*u*(3-2*u))
        S.append(p if toque is None else toque(t,p))
    for _ in range(suaviza):  # se le saca el tiron de los empalmes
        N=[]
        for f in range(n):
            a,b=(S[(f-1)%(n-1)],S[(f+1)%(n-1)]) if ciclo else (S[max(0,f-1)],S[min(n-1,f+1)]);p=S[f];m=lambda g:.25*g(a)+.5*g(p)+.25*g(b);N.append(dict(cad=m(lambda q:q['cad']),pie={l:m(lambda q:q['pie'][l]) for l in'lr'},rod={l:m(lambda q:q['rod'][l]) for l in'lr'},R={h:orto(m(lambda q:q['R'][h])) for h in GIRAN}))
        S=N if ciclo else [S[0],*N[1:-1],S[-1]]
    if muro: S=esquiva(S,piso,*muro)
    A=[arma(p,piso,manos(f/FPS) if manos else {}) for f,p in enumerate(S)];R=np.stack([a[0] for a in A]);P=np.stack([a[1] for a in A]);h=P[:,PEL]
    if raiz=='quieta': O=np.zeros((n,2))
    elif raiz=='rueda': O=np.stack([0*h[:,0],liso(h[:,2]-h[0,2],6)],1);O[:,1]-=O[0,1]
    else: O=np.stack([liso(np.maximum(h[:,1]-RP[PEL,1]+.02,raiz),4),liso(h[:,2],3)],1);u=np.clip(np.arange(n)/5,0,1);v=np.clip((n-1-np.arange(n))/5,0,1);O[:,0]=(raiz*(1-u)+O[:,0]*u)*v;
    print('   dura %.2f s; la raiz va de (%.2f, %.2f) a (%.2f, %.2f); al pie le falta %.1f cm'%(T,O[0,1],O[0,0],O[-1,1],O[-1,0],max(a[2] for a in A)*100));return R,P,O

# ---- los movimientos ----
ZANCADA=Captura('127_21',va=(66,128));TREPA=Captura('81_14',mira=1700,piso=.69);ALZA=Captura('140_01',mira=360);ALZA2=Captura('140_01',mira=360);CUELGA=Captura('13_12',mira=1040);BRINCA=Captura('127_25',mira=90);CAE=Captura('82_02',mira=1280);RUEDA=Captura('127_24',va=(104,230));ESPALDA=Captura('140_08',mira=700)
def vuelo(t,p):  # del salto se saca lo que avanza y lo que sube: eso lo pone la fisica
    u=np.clip((t-6/48)/(28/48),0,1);return corre(p,np.array([-p['cad'][0],-.26*4*u*(1-u),-p['cad'][2]]))
def bracea(t,p):  # cayendo: los brazos hacen el molinete y las piernas buscan el piso
    a=2*np.pi*t;R=dict(p['R']);pie={};rod={}
    for l,sg in(('l',1),('r',-1)):
        f=a+(0 if l=='l' else 2.1);q=exp(np.array([.55*np.sin(f),0,sg*.38*np.cos(f)]))
        for h in('upperarm_','lowerarm_'): R[h+l]=q@R[h+l]
        w=np.sin(a+(0 if l=='l' else np.pi));pie[l]=p['pie'][l]+[0,.07+.06*np.cos(a+(0 if l=='l' else np.pi)),.17*w];rod[l]=p['rod'][l]+[0,0,.05]
    return {**p,'R':R,'pie':pie,'rod':rod}
AGARRE={}
def prendido(tc,ts,dobla,nom,pasa):  # las manos en el borde, de tc a ts. dobla(t): 1 colgado, 0 apoyado de arriba. pasa: cuando cada una se suelta del borde y se apoya mas adelante, y donde
    def f(t):
        w=np.clip((t-tc+.10)/.10,0,1)*np.clip((ts-t)/.25,0,1);w=w*w*(3-2*w);q=dobla(t);D={}
        for l,sg in(('l',1),('r',-1)): t0,z=pasa[l];u=np.clip((t-t0)/.22,0,1);v=u*u*(3-2*u);D[l]=(w,np.array([sg*.25,.045-.13*q+.07*np.sin(np.pi*u),(.03-.066*q)*(1-v)+z*v]),q)
        return D
    AGARRE[nom]=f;return f
def prension():  # los dedos cerrados sobre un filo: cuanto se dobla cada uno en la palma. Colgado, la mano va contra la pared y los dedos pasan por arriba del borde y se apoyan
    D={}
    for h in c.NOM:
        m=re.match('(index|middle|ring|pinky)_0([123])_([lr])$',h)
        if not m: continue
        l=m[3];de=QP[IX['middle_01_'+l]]-QP[IX['hand_'+l]];pal=np.cross(de,QP[IX['index_01_'+l]]-QP[IX['pinky_01_'+l]])*(1 if l=='l' else -1);eje=QG[PA[IX[h]]].T@nz(np.cross(de,pal));ya=0
        if m[2]=='1': v=nz(QP[IX[h.replace('_01_','_02_')]]-QP[IX[h]]);ya=np.degrees(np.arctan2(v@nz(pal),v@nz(de)))  # lo que ya esta doblado parado
        D[h]=np.round(cuat((exp(eje*np.radians((66-ya,0,0)[int(m[2])-1]))@QG[PA[IX[h]]].T@QG[IX[h]])[None])[0],4).tolist()
    return D
borde=lambda H:lambda z:0. if z>-.03 else -H
def al(D): x=[d[0] for d in D];y=[d[1] for d in D];return lambda t:float(np.interp(t,x,y))
HACE={
 'Jump_Run_Loop':lambda:hace([(0,ZANCADA,64,(0,0,0)),(.125,ZANCADA,76,(0,0,0)),(.708,ZANCADA,129,(0,0,0)),(1.13,ZANCADA,152,(0,0,0))],toque=vuelo,suaviza=1),
 'Cae':lambda:hace([(0,CAE,1228,(0,-.84,.35)),(1,CAE,1228,(0,-.84,.35))],toque=bracea,ciclo=True,piso=lambda z:-9.),
 'Aterriza':lambda:hace([(0,CAE,1256,(0,0,0)),(.11,CAE,1276,(0,0,0),.24),(.24,CAE,1292,(0,0,-.02),.26),(.70,None,0,(0,0,.04))]),
 'Rueda':lambda:hace([(0,CAE,1256,(0,0,-.35)),(.10,CAE,1272,(0,0,-.35),.26),(.27,RUEDA,104,(0,0,0)),(1.02,RUEDA,205,(0,0,0)),(1.20,RUEDA,226,(0,0,0))],raiz='rueda'),
 'Levanta':lambda:hace([(0,CAE,1256,(0,0,0)),(.12,CAE,1274,(0,0,0),.32),(.36,ALZA,345,(0,0,.35)),(.70,ALZA,232,(0,0,.35)),(1.05,ALZA,238,(0,0,.35)),(1.95,ALZA,410,(0,0,.35)),(2.30,ALZA,478,(0,0,.35)),(2.75,None,0,(0,0,0))]),
 # despues de caer como un muñeco (src/muneco.js): desde el piso, boca abajo o boca arriba
 'Repone':lambda:hace([(0,ALZA,232,(0,0,.35)),(.25,ALZA,238,(0,0,.35)),(1.15,ALZA,410,(0,0,.35)),(1.5,ALZA,478,(0,0,.35)),(1.95,None,0,(0,0,0))]),
 'Reponearriba':lambda:hace([(0,ESPALDA,84,(0,0,0)),(.25,ESPALDA,110,(0,0,0)),(.85,ESPALDA,230,(0,0,0)),(1.35,ESPALDA,330,(0,0,0)),(1.75,ESPALDA,410,(0,0,0)),(2.35,ESPALDA,540,(0,0,0)),(2.8,ESPALDA,640,(0,0,0)),(3.2,None,0,(0,0,0))]),
 'Sube':lambda:hace([(0,BRINCA,52,(0,-.7,.10)),(.27,BRINCA,92,(0,-.7,.10)),(.41,CAE,1280,(0,0,.38),.10),(.50,CAE,1292,(0,0,.38),.14),(.80,None,0,(0,0,.42))],piso=borde(.7),raiz=-.7),
 'Trepa':lambda:hace([(0,None,0,(0,-1.25,-.42)),(.13,CAE,1280,(0,-1.25,-.55),.12),(.40,TREPA,1815,(0,0,.05),.10),(.66,TREPA,1722,(0,0,.05),.13),(1.0,ALZA,402,(0,0,.34)),(1.22,ALZA,450,(0,0,.34)),(1.55,None,0,(0,0,.30))],piso=borde(1.25),manos=prendido(.34,1.10,al([(0,.5),(.35,0)]),'Trepa',dict(l=(.50,.40),r=(.62,.30))),muro=(.2,1.2),raiz=-1.25),
 # de una tapia que no llega a 2 metros tambien se cuelga, pero con las piernas encogidas: si no, los pies se hunden en el piso
 'Cuelgabajo':lambda:hace([(0,None,0,(0,-1.68,-.40)),(.14,CAE,1280,(0,-1.68,-.50),.16),(.36,CUELGA,1040,(0,-2.04,-.33)),(.50,CUELGA,1046,(0,-2.04,-.33)),(.98,TREPA,1862,(0,-.62,.12)),(1.32,TREPA,1812,(0,0,.05),.10),(1.58,TREPA,1722,(0,0,.05),.13),(1.92,ALZA,402,(0,0,.34)),(2.14,ALZA,450,(0,0,.34)),(2.47,None,0,(0,0,.30))],piso=borde(1.68),manos=prendido(.34,2.02,al([(0,1),(.98,1),(1.25,.15),(1.35,0)]),'Cuelgabajo',dict(l=(1.30,.40),r=(1.42,.30))),muro=(.2,2.1),raiz=-1.68),
 'Cuelga':lambda:hace([(0,None,0,(0,-2.2,-.40)),(.14,CAE,1280,(0,-2.2,-.50),.16),(.36,CUELGA,1040,(0,-2.04,-.33)),(.50,CUELGA,1046,(0,-2.04,-.33)),(.98,TREPA,1862,(0,-.62,.12)),(1.32,TREPA,1812,(0,0,.05),.10),(1.58,TREPA,1722,(0,0,.05),.13),(1.92,ALZA,402,(0,0,.34)),(2.14,ALZA,450,(0,0,.34)),(2.47,None,0,(0,0,.30))],piso=borde(2.2),manos=prendido(.34,2.02,al([(0,1),(.98,1),(1.25,.15),(1.35,0)]),'Cuelga',dict(l=(1.30,.40),r=(1.42,.30))),muro=(.2,2.1),raiz=-2.2),
}
if __name__=='__main__':
    RAIZ_=RAIZ;tabla={'fps':FPS,'huesos':HUESOS,'hace':{}};datos=[];o=0;VER={}
    tabla['prension']=prension()
    for nom,f in HACE.items():
        print(nom);R,P,O=f();n=len(R);VER[nom]=(P,O);Ro=np.stack([R[:,0]]*1);Q=np.stack([cuat(np.swapaxes(R[:,PA[i]],1,2)@R[:,i]) for i in(IX[h] for h in HUESOS)],1)
        for k in range(1,n): Q[k]*=np.where((Q[k]*Q[k-1]).sum(-1,keepdims=True)<0,-1,1)
        pel=np.einsum('fji,fj->fi',R[:,0],P[:,PEL]-np.stack([0*O[:,0],O[:,0],O[:,1]],1)-P[:,0]);assert np.abs(pel).max()<2
        if nom.startswith('Repone'): a,b=P[0,PEL],P[0,IX['head']];tabla.setdefault('acostado',{})[nom]=[round(float(v),3) for v in(a[0],a[1],a[2],np.arctan2(b[0]-a[0],b[2]-a[2]))]  # donde esta la cadera al empezar, y hacia donde la cabeza
        ag=AGARRE.get(nom);tabla['hace'][nom]=dict(n=n,o=o,**({} if ag is None else dict(agarra=[round(float(ag(i/FPS)['l'][0]*ag(i/FPS)['l'][2]),2) for i in range(n)])),**({} if not O.any() else dict(raiz=np.round(O,3).reshape(-1).tolist())),**({} if nom in('Jump_Run_Loop','Cae') else dict(ojo=np.round(P[:,IX['head'],1]-O[:,0]-RP[IX['head'],1],2).tolist())));b=np.concatenate([np.round(Q.reshape(-1)*32767),np.round(pel.reshape(-1)*16384)]).astype('<i2');datos.append(b);o+=len(b)
    tabla['reposo']={h:[*np.round(RP[IX[h]],4).tolist(),*np.round(cuat(RR[IX[h]][None])[0],5).tolist()] for h in('pelvis','spine_01','spine_02','spine_03','neck_01','head',*[b+l for l in('_l','_r') for b in('upperarm','lowerarm','hand','thigh','calf','foot','ball')])}  # el cuerpo de frente y con los brazos abiertos, para el muñeco
    open(os.path.join(RAIZ_,'proezas.json'),'w').write(json.dumps(tabla,separators=(',',':')));open(os.path.join(RAIZ_,'proezas.bin'),'wb').write(np.concatenate(datos).tobytes());print('proezas.bin',round(o*2/1024),'KB')
    if os.environ.get('VER'): np.save(os.environ['VER'],{'NOM':c.NOM,'PA':PA,**VER},allow_pickle=True)
