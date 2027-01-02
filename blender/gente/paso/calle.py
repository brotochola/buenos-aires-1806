# Lo que hace la gente de la calle cuando no camina: charlar, esperar, fumar, apoyarse o sentarse contra una pared, dormir la mona, barrer, pedir limosna, rezar y saludar.
# Los movimientos salen de capturas de personas reales (capturas/*.bvh, base de datos de Carnegie Mellon, uso libre). Lo que no viene de ahi se dice en cada uno: contra que se apoya, o donde va una mano.
# Cada captura se corta donde mejor cierra sobre si misma, asi se repite sin que se note. Cada cuerpo tiene las suyas (HACE): dos personas distintas no hacen nunca exactamente lo mismo.
# Uso: python blender/gente/paso/calle.py      (lee mundo/vida/*.glb y escribe mundo/vida/calle.bin, que abre calle.js; unos diez segundos, pide numpy)
#      python blender/gente/paso/calle.py hombre paisano     solo esos, sin escribir: para mirar los numeros
# Las que van contra una pared la tienen atras, a PARED metros del lugar donde esta parada la persona.
from multitud import *
from concurrent.futures import ProcessPoolExecutor
PARED=.32;FPS_=12 # se guardan doce cuadros por segundo: son gestos lentos, y el resto se mezcla
LADO={'l':'Left','r':'Right'};SG={'l':1,'r':-1};TRONCO={'pelvis':'Hips','spine_01':'LowerBack','spine_02':'Spine','spine_03':'Spine1','neck_01':'Neck','head':'Head'};BRAZOS=[h+l for l in('_l','_r') for h in('clavicle','upperarm','lowerarm')];PIES=['foot_l','foot_r'];GIRAN=[*TRONCO,*BRAZOS,*PIES]
ry=lambda g:exp(np.array([0,np.radians(g),0]));rx=lambda g:exp(np.array([np.radians(g),0,0]));rz=lambda g:exp(np.array([0,0,np.radians(g)]));V=lambda *a:np.array(a,float)
def marco(a,f): y=nz(a);x=nz(np.cross(y,f));return np.stack([x,y,np.cross(x,y)],-1)
espejo=lambda q:q.replace('Left','#').replace('Right','Left').replace('#','Right')
def curva(t,K): return float(np.interp(t,[k[0] for k in K],[k[1] for k in K]))
def pulso(t,a,b,c,d): u=np.clip(min((t-a)/(b-a),(d-t)/(d-c)),0,1);return float(u*u*(3-2*u))

class Gente(Cuerpo):
    def __init__(s,q):
        super().__init__(q);s.q=q;a=next(a for a in s.g.j['animations'] if a['name']=='Idle_Loop');W=np.zeros((len(s.JT),4,4))
        for i,b in enumerate(s.JT):
            n=dict(s.N[b])
            for ch in a['channels']:
                if ch['target']['node']==b: n[ch['target']['path']]=s.g.acc(a['samplers'][ch['sampler']]['output'])[0].astype(float)
            W[i]=(W[s.PA[i]] if s.PA[i]>=0 else np.eye(4))@s.loc(n)
        s.QG=W[:,:3,:3];s.MANO={h:s.QG[s.PA[i]].T@s.QG[i] for i,h in enumerate(s.NOM) if re.match('hand|index|middle|ring|pinky|thumb',h)}
        # la ropa de lejos, para saber donde termina la espalda
        m=next(m for m in s.g.j['meshes'] if m['name']=='abajo.002')['primitives'][0]['attributes'];I=s.g.acc(s.g.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);p=s.g.acc(m['POSITION']);s.mP=np.c_[p,np.ones(len(p))];w=s.g.acc(m['WEIGHTS_0']).astype(float);s.mW=w/w.sum(1,keepdims=True);s.mJ=s.g.acc(m['JOINTS_0'],False).astype(int);s.mI=I
    def malla(s,R,P):  # la ropa de un cuadro, en metros
        M=np.zeros((len(s.JT),4,4));M[:,:3,:3]=R;M[:,:3,3]=P;M[:,3,3]=1;M=M@s.mI;return np.einsum('vk,vkij,vj->vi',s.mW,M[s.mJ],s.mP)[:,:3]

class Captura:  # una captura puesta en este cuerpo. mira: entre que cuadros se saca para donde mira. espeja: la izquierda pasa a ser la derecha
    def __init__(s,c,bv,espeja=False,mira=None):
        m=lee(CAP+bv+'.bvh');P,R=m['P'],m['R']
        if espeja: E=np.diag([-1.,1,1]);P={espejo(q):x*[-1,1,1] for q,x in P.items()};R={espejo(q):E@x@E for q,x in R.items()}
        s.c=c;s.k=c.pierna/largo(m);s.hz=1/m['dt'];s.F=m['F'];a,b=mira or (0,s.F);v=(R['Hips'][a:b]@Zz).mean(0);s.Q=ry(-np.degrees(np.arctan2(v[0],v[2])));h=P['Hips'][a:b];s.o=V(h[:,0].mean(),0,h[:,2].mean());s.P,s.R=P,R;s.piso=min(np.quantile(P[l+'ToeBase'][:,1],.02) for l in('Left','Right'))*s.k-.02
    def en(s,t):
        f=np.clip(t*s.hz,0,s.F-1.001);i=int(f);u=f-i;RP,IX=s.c.RP,s.c.IX;p={q:s.Q@(s.P[q][i]*(1-u)+s.P[q][i+1]*u-s.o)*s.k-[0,s.piso,0] for q in('Hips','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot')}
        g=lambda q:s.Q@s.R[q][i]@exp(u*log(s.R[q][i].T@s.R[q][i+1]));R={h:g(q) for h,q in TRONCO.items()};r=dict(cad=p['Hips'],pie={},rod={},R=R)
        for l,L in LADO.items():
            t_=R['spine_03'];R['clavicle_'+l]=t_@exp(.6*log(t_.T@g(L+'Shoulder')))
            for h,q,hijo in(('upperarm_','Arm','lowerarm_'),('lowerarm_','ForeArm','hand_')): R[h+l]=rz(SG[l]*(8 if h[0]=='u' else 4))@g(L+q)@entre(RP[IX[hijo+l]]-RP[IX[h+l]],V(SG[l],0,0))
            R['foot_'+l]=g(L+'Foot');r['pie'][l]=p[L+'Foot'].copy();r['rod'][l]=p[L+'Leg']-(p[L+'UpLeg']+p[L+'Foot'])/2
        return r
    def vuelta(s,a,b,lo,hi):  # entre los segundos a y b, el pedazo de lo a hi segundos que mejor cierra
        p=.1;T=np.arange(a,min(b,(s.F-2)/s.hz),p);J=['LeftFoot','RightFoot','LeftHand','RightHand','LeftForeArm','RightForeArm','Head','Hips'];i=(T*s.hz).astype(int);X_=np.stack([s.P[j][i]*s.k for j in J],1).reshape(len(T),-1);v=np.gradient(X_,axis=0)/p*.25;Z=np.concatenate([X_,v],1);m=(1e9,)
        for n in range(round(lo/p),min(round(hi/p),len(T)-1)+1):
            e=((Z[n:]-Z[:len(Z)-n])**2).sum(1);k=e.argmin()
            if e[k]<m[0]: m=(e[k],T[k],n*p)
        return m
mezcla=lambda a,b,u:dict(cad=a['cad']*(1-u)+b['cad']*u,R={h:a['R'][h]@exp(u*log(a['R'][h].T@b['R'][h])) for h in GIRAN},**{x:{l:a[x][l]*(1-u)+b[x][l]*u for l in'lr'} for x in('pie','rod')})

# ---------- retoques a una postura ----------
def calma(L,brazos=.7,cuerpo=1.,cabeza=1.):  # gesticular sin exagerar: cada hueso se aleja menos de su postura media
    for h in GIRAN:
        k=brazos if h in BRAZOS else cabeza if h in('head','neck_01') else cuerpo if h in TRONCO else 1
        if k==1: continue
        M=orto(np.mean([p['R'][h] for p in L],0))
        for p in L: p['R'][h]=M@exp(k*log(M.T@p['R'][h]))
def endereza(L,quiere):  # el promedio de cada hueso del tronco, a tantos grados hacia adelante: los marcadores de cada captura estaban puestos distinto. Brazos y cabeza van con lo que gira el pecho
    for h,g in quiere.items():
        M=orto(np.mean([p['R'][h] for p in L],0));y=M@Y;p_=np.degrees(np.arctan2(y[2],y[1]));G_=rx(g-p_)
        for p in L: p['R'][h]=G_@p['R'][h]
        if h=='spine_03':
            for p in L:
                for b in BRAZOS: p['R'][b]=G_@p['R'][b]
def dobla(p,**g):  # gira huesos del tronco: grados hacia adelante, hacia su derecha y de giro. Lo que cuelga de cada uno va con el
    orden=list(TRONCO)
    for h,(a,b,c) in g.items():
        G_=ry(c)@rz(b)@rx(a)
        for x in(orden[orden.index(h):]+([*BRAZOS] if orden.index(h)<4 else [])): p['R'][x]=G_@p['R'][x]
def mano(c,l,f,n): # hacia donde van los dedos y para donde mira la palma
    de=c.RP[c.IX['middle_01_'+l]]-c.RP[c.IX['hand_'+l]];ac=c.RP[c.IX['index_01_'+l]]-c.RP[c.IX['pinky_01_'+l]];n0=np.cross(ac,de)*-SG[l];return marco(V(*f),V(*n))@marco(de,n0).T@c.RR[c.IX['hand_'+l]]

def arma(c,p,manos,dedos):  # de la postura a los huesos. manos: por lado, (cuanto, donde, para donde sale el codo, dedos, palma). dedos: por lado, cuantos grados se cierra cada falange
    RP,RR,IX,PA=c.RP,c.RR,c.IX,c.PA;N=len(c.JT);R=np.zeros((N,3,3));P=np.zeros((N,3));R[0]=RR[0];P[0]=RP[0]
    for i,h in enumerate(c.NOM):
        q=PA[i]
        if q<0: continue
        P[i]=P[q]+R[q]@RR[q].T@(RP[i]-RP[q]);R[i]=R[q]@RR[q].T@RR[i]
        if h=='pelvis': P[i]=p['cad']
        if h in p['R']: R[i]=p['R'][h]@RR[i]
        elif h in c.MANO: R[i]=R[q]@c.MANO[h]
    def articula(A,T,L1,L2,polo): d=T-A;r=np.linalg.norm(d);u=d/max(r,1e-6);r=max(min(r,(L1+L2)*.998),abs(L1-L2)*1.05+.02);f=polo-(polo@u)*u;f=nz(f) if np.linalg.norm(f)>1e-4 else nz(np.cross(u,X));h=np.clip((L1*L1+r*r-L2*L2)/(2*L1*r),-1,1);return A+u*L1*h+f*L1*np.sqrt(1-h*h),A+u*r,f
    for l in'lr':
        th,ca,fo,ba=(IX[x+l] for x in('thigh_','calf_','foot_','ball_'));F=p['R']['foot_'+l];Vs,wb=c.suela[l];t=p['pie'][l].copy();bo=F@(RP[ba]-RP[fo]);pit=np.arcsin(np.clip(-(F@Zz)[1],-1,1));db=np.clip(pit,0,np.radians(40))*np.clip(1-(t[1]+bo[1]-.02)*5,0,1)*(not p.get('suelto'));Fb=F@exp(V(-db,0,0))
        su=(Vs@F.T)*(1-wb)+((Vs-RP[ba]+RP[fo])@Fb.T+bo)*wb;t[1]=max(t[1],-su[:,1].min());kn,t,f=articula(P[th],t,c.L1,c.L2,p['rod'][l]+.12*(p['R']['pelvis']@Zz))
        R[th]=marco(kn-P[th],f)@marco(RP[ca]-RP[th],Zz).T@RR[th];R[ca]=marco(t-kn,f)@marco(RP[fo]-RP[ca],Zz).T@RR[ca];P[ca]=kn;P[fo]=t;R[fo]=F@RR[fo];R[ba]=Fb@RR[ba];P[ba]=t+bo
    for l in'lr':
        up,lo,ha=(IX[x+l] for x in('upperarm_','lowerarm_','hand_'))
        if l in manos:
            w,T,polo,f,n=manos[l];T=T(R,P) if callable(T) else T;A=P[up];T=P[ha]*(1-w)+T*w;L1=np.linalg.norm(RP[lo]-RP[up]);L2=np.linalg.norm(RP[ha]-RP[lo]);e0=P[lo]-(P[up]+P[ha])/2;polo=nz(nz(e0+1e-5)*(1-w)+nz(polo)*w);k,T,d=articula(A,T,L1,L2,polo);f0=RP[lo]-(RP[up]+RP[ha])/2
            R[up]=marco(k-A,d)@marco(RP[lo]-RP[up],f0).T@RR[up];D=marco(T-k,d)@marco(RP[ha]-RP[lo],f0).T@RR[lo];libre=D@c.MANO['hand_'+l];H=libre@exp(w*log(orto(libre.T@mano(c,l,f,n))));e=nz(T-k);g=log(orto(H@libre.T))@e;D=exp(.55*g*e)@D  # la mitad del giro de la mano la hace el antebrazo
            R[lo]=D;P[lo]=k;P[ha]=T;R[ha]=H
        elif P[ha][1]<.05:  # la mano que la captura dejo abajo del piso, apoyada en el
            A=P[up];polo=nz(P[lo]-(A+P[ha])/2+1e-5);f0=RP[lo]-(RP[up]+RP[ha])/2;k,T,d=articula(A,P[ha]*[1,0,1]+[0,.05,0],np.linalg.norm(RP[lo]-RP[up]),np.linalg.norm(RP[ha]-RP[lo]),polo);R[up]=marco(k-A,d)@marco(RP[lo]-RP[up],f0).T@RR[up];R[lo]=marco(T-k,d)@marco(RP[ha]-RP[lo],f0).T@RR[lo];P[lo]=k;P[ha]=T
        for i,h in enumerate(c.NOM):
            if not re.match('(index|middle|ring|pinky|thumb).*_'+l+'$',h): continue
            q=PA[i];P[i]=P[q]+R[q]@RR[q].T@(RP[i]-RP[q]);R[i]=R[q]@c.MANO[h]
            if dedos.get(l): # el eje de la bisagra va del menique al indice
                eje=nz(P_ac(c,R,ha,l));R[i]=exp(eje*np.radians(dedos[l]*(.45 if h[0]=='t' else 1))*-SG[l])@R[i]
    return R,P
def P_ac(c,R,ha,l): return R[ha]@c.RR[ha].T@(c.RP[c.IX['index_01_'+l]]-c.RP[c.IX['pinky_01_'+l]])

def hace(c,cap,entre_,lo=7,hi=11,funde=.7,retoca=None,manos=None,dedos={},calmo=None,derecho=None,pared=None,centra=True,dura=None):
    """cap: la captura. entre_: de que segundo a que segundo se busca. pared: a que altura toca la espalda, (de, a). retoca(p,t,T): cambia una postura."""
    err,a,T=cap.vuelta(*entre_,lo,hi) if dura is None else (0,entre_[0],dura);n=round(T*FPS_);T=n/FPS_;L=[]
    for f in range(n):  # el final se funde con lo que venia antes del principio
        t=f/FPS_;p=cap.en(a+t);u=np.clip((t-(T-funde))/funde,0,1);u=u*u*(3-2*u)
        L.append(mezcla(p,cap.en(a+t-T),u) if u>0 and a+t-T>=0 else p)
    if centra: o=np.mean([(p['pie']['l']+p['pie']['r'])/2 for p in L],0)*[1,0,1];[p.update(cad=p['cad']-o,pie={l:x-o for l,x in p['pie'].items()}) for p in L]
    if not pared:  # que mire para adelante: la captura entera miraba para varios lados, y este es un pedazo
        f=sum(p['R']['pelvis']@Zz+p['R']['spine_03']@Zz for p in L);g=-np.degrees(np.arctan2(f[0],f[2]));[gira(p,g) for p in L]
    if derecho is not None: endereza(L,derecho)
    if calmo: calma(L,**calmo)
    if retoca: L=[retoca(p,f/n,T) or p for f,p in enumerate(L)]
    A=[arma(c,p,manos(f/n,p) if manos else {},dedos) for f,p in enumerate(L)];R=np.stack([x[0] for x in A]);P=np.stack([x[1] for x in A]);nota=''
    suelas=[min(((c.suela[l][0]@(R[f,c.IX['foot_'+l]]@c.RR[c.IX['foot_'+l]].T).T)[:,1]).min()+P[f,c.IX['foot_'+l],1] for l in'lr') for f in range(n)];k=np.median(suelas);nota=f' suela {k*100:.1f}'
    if not pared or pared[0]>.9: P[:,1:,1]-=k  # el que esta parado apoya en el piso
    if pared:  # se corre para atras hasta que la ropa toca la pared, y ahi queda
        z=min(np.quantile(m[(m[:,1]>pared[0])&(m[:,1]<pared[1])][:,2],.01) for m in(c.malla(R[f],P[f]) for f in range(0,n,max(1,n//8))));P[:,1:]+=[0,0,-PARED-z];nota+=f' espalda {z:.2f}'
    bajo=min(c.malla(R[f],P[f])[:,1].min() for f in range(0,n,max(1,n//6)));return R,P,f'{T:.1f} s, cierra {err:.3f}, desde {a:.1f}, lo mas bajo {bajo*100:.1f} cm{nota}'
DER=dict(pelvis=0,spine_01=1,spine_02=2,spine_03=3,neck_01=8,head=0)

# ---------- lo que se hace ----------
def pecho(c,x,y,z): i=c.IX['spine_03'];return lambda R,P:P[i]+R[i]@c.RR[i].T@V(x,y,z)
def cara(c,x,y,z): i=c.IX['head'];return lambda R,P:P[i]+R[i]@c.RR[i].T@V(x,y,z)
respira=lambda p,u,n,g=1.2:dobla(p,spine_02=(-g*np.sin(2*np.pi*u*n),0,0))
def gira(p,g): Q=ry(g);p.update(cad=Q@p['cad'],pie={l:Q@x for l,x in p['pie'].items()},rod={l:Q@x for l,x in p['rod'].items()},R={h:Q@x for h,x in p['R'].items()})
def brazos(c,como):  # donde van las manos del que esta apoyado
    if como=='cruzados': return lambda u,p:{'l':(1,pecho(c,-.075,.03,.165),V(1,-.9,-.1),(-1,.10,-.35),(-.3,.1,-1)),'r':(1,pecho(c,.085,.085,.20),V(-1,-.9,-.1),(1,.22,-.45),(.3,.1,-1))}
    if como=='faja': return lambda u,p:{l:(1,pecho(c,SG[l]*.145,-.165,.165),V(SG[l],.1,-.5),(-SG[l]*.55,-.75,.25),(-SG[l]*.2,.0,-1)) for l in'lr'}
    return lambda u,p:{'l':(1,pecho(c,-.07,.04,.175),V(1,-.9,-.1),(-1,.10,-.3),(-.3,.1,-1)),'r':(1,pecho(c,.03,.285,.235),V(-.5,-1,.15),(.25,1,-.1),(.35,.1,-1))} # una mano en la barba

def espalda(c,bv,en,como,pie_arriba=True,**k):  # contra la pared, a veces con un pie en ella
    cap=Captura(c,bv)
    def r(p,u,T):
        dobla(p,pelvis=(-9,0,0),spine_02=(3,0,0),neck_01=(8,0,0));z=p['cad'][2];p['cad']=V(p['cad'][0]*.5,c.RP[c.IX['pelvis'],1]-.035,z);p['pie']['l']=V(.10,.08,z+.27);p['R']['foot_l']=ry(12)
        if pie_arriba: p['pie']['r']=V(-.11,.34,z-.075);p['R']['foot_r']=ry(-6)@rx(84);p['rod']['r']=V(-.25,.1,1)
        else: p['pie']['r']=V(-.07,.08,z+.38);p['R']['foot_r']=ry(-22)
    return hace(c,cap,en,retoca=r,calmo=dict(brazos=.3,cuerpo=.35,cabeza=.8),derecho=DER,manos=brazos(c,como),dedos=dict(l=22,r=26),pared=(.95,1.4),**k)
def hombro(c,bv,en,como,gr=66,**k):  # de costado, con un hombro en la pared y los pies cruzados
    cap=Captura(c,bv)
    def r(p,u,T):
        dobla(p,pelvis=(0,-8,0),spine_02=(0,3,0),neck_01=(2,6,-14));x,_,z=p['cad'];p['cad']=V(x,c.RP[c.IX['pelvis'],1]-.02,z);p['pie']['l']=V(x-.10,.08,z-.03);p['R']['foot_l']=ry(6);p['pie']['r']=V(x+.045,.10,z+.15);p['R']['foot_r']=ry(14)@rx(20);p['rod']['r']=V(-.1,0,1);gira(p,gr)
    return hace(c,cap,en,retoca=r,calmo=dict(brazos=.3,cuerpo=.35,cabeza=.8),derecho=DER,manos=brazos(c,como),dedos=dict(l=22,r=26),pared=(1.15,1.42),**k)
SUELO=dict(pelvis=-14,spine_01=-8,spine_02=0,spine_03=5,neck_01=10,head=2)
def sienta(c,en=(0,13),estira=None,manos=None,mas=None,espeja=False,der=SUELO,pared=(.3,.62),**k):  # en el piso, con la espalda en la pared
    cap=Captura(c,'82_05',espeja)
    baja=np.mean([cap.en(t)['cad'][1] for t in np.arange(en[0],en[1],.5)])-.088*c.pierna/.9  # el asiento en el piso: a tantos centimetros del hueso de la cadera
    def r(p,u,T):
        p['cad']=p['cad']-[0,baja,0]
        if estira: p['pie'][estira]=V(SG[estira]*.17,.085,p['cad'][2]+c.pierna*.97);p['R']['foot_'+estira]=ry(SG[estira]*28)@rx(-62);p['rod'][estira]=V(SG[estira]*.3,1,0);p['suelto']=True
        if mas: mas(p,u,T)
        for l in'lr': p['pie'][l]=p['pie'][l]*[1,0,1]  # el talon en el piso: arma() lo sube hasta donde da la suela
    return hace(c,cap,en,retoca=r,derecho=der,manos=manos,pared=pared,**{'calmo':dict(brazos=.8,cuerpo=.6),**k})
def duerme(c):  # la mona: la cabeza caida sobre el pecho, una mano en el piso con la palma para arriba
    def mas(p,u,T): dobla(p,spine_01=(7,5,0),spine_02=(8,6,0),neck_01=(24,10,10),head=(20,6,6));respira(p,u,3,1.6);p['pie']['r']=V(-.25,.085,p['cad'][2]+c.pierna*.80);p['R']['foot_r']=ry(-38)@rx(-48);p['rod']['r']=V(-.55,1,0)
    return sienta(c,(1,5),estira='l',mas=mas,calmo=dict(brazos=.1,cuerpo=.1,cabeza=.15),dura=10,manos=lambda u,p:{'l':(1,p['cad']*[1,0,1]+V(.36,.045,.16),V(1,.2,-.6),(.35,-.05,1),(0,1,0)),'r':(1,p['cad']+V(-.07,.06,.20),V(-1,.1,-.4),(1,-.1,.5),(0,-1,-.3))})
def duerme_rodillas(c):  # hecho un ovillo: los brazos en las rodillas y la cabeza en los brazos
    def mas(p,u,T):
        dobla(p,spine_01=(20,0,0),spine_02=(16,0,0),neck_01=(16,6,0),head=(16,8,14));respira(p,u,3,1.3);z=p['cad'][2]
        for l in'lr': p['pie'][l]=V(SG[l]*.13,.085,z+.42);p['R']['foot_'+l]=ry(SG[l]*12);p['rod'][l]=V(SG[l]*.12,1,.2)
    return sienta(c,(1,5),mas=mas,calmo=dict(brazos=.1,cuerpo=.1,cabeza=.15),dura=10,pared=(.1,.35),manos=lambda u,p:{'l':(1,V(-.13,.51,p['cad'][2]+.40),V(1,.1,.2),(-1,-.15,.1),(0,-1,0)),'r':(1,V(.12,.55,p['cad'][2]+.43),V(-1,.1,.2),(1,-.15,.1),(0,-1,0))})
def pide(c):  # sentado, con la mano tendida
    def mas(p,u,T): b=pulso(u,.08,.16,.40,.5)+pulso(u,.58,.66,.86,.96);dobla(p,spine_02=(5+4*b,0,0),neck_01=(-8-6*b,0,0),head=(-6,8*np.sin(2*np.pi*u),0))
    def m(u,p): b=pulso(u,.08,.16,.40,.5)+pulso(u,.58,.66,.86,.96);return {'r':(1,V(-.20,.50+.05*b+.012*np.sin(2*np.pi*u*12)*b,p['cad'][2]+.50+.09*b),V(-.6,-1,0),(.12,.12,1),(.1,1,-.12))}
    return sienta(c,estira='l',mas=mas,manos=m)
def parado(c,bv,en,der=DER,espeja=False,mira=None,**k): return hace(c,Captura(c,bv,espeja,mira),en,derecho=der,**k)
def reza(c):  # se persigna y queda con la cabeza baja, como cuenta Wilde del toque de oraciones
    K=[(1.2,cara(c,0,.115,.135)),(2.0,pecho(c,0,.05,.20)),(2.7,pecho(c,.13,.21,.17)),(3.4,pecho(c,-.13,.21,.17)),(4.4,None)];junta={l:pecho(c,SG[l]*.022,.10,.27) for l in'lr'}
    def donde(t): return lambda R,P:(lambda X_,i:X_[0] if t<=K[0][0] else X_[-1] if t>=K[-1][0] else (lambda u:X_[i]*(1-u)+X_[i+1]*u+V(0,0,.03)*np.sin(np.pi*u))(np.clip((t-K[i][0])/(K[i+1][0]-K[i][0])*1.25-.1,0,1)))([(junta['r'] if k[1] is None else k[1])(R,P) for k in K],max(0,min(len(K)-2,sum(t>=k[0] for k in K)-1)))
    def m(u,p):
        t=u*12;w=pulso(t,.2,1.1,11,11.9);j=pulso(t,3.5,4.4,12,13);return {'r':(w,donde(t),V(-1,-.8,0),tuple(V(.9,.45,0)*(1-j)+V(.12,1,.35)*j),tuple(V(0,0,-1)*(1-j)+V(1,0,0)*j)),'l':(pulso(t,3.2,4.4,11,11.9),junta['l'],V(1,-.8,0),(-.12,1,.35),(-1,0,0))}
    def r(p,u,T): b=pulso(u*12,.1,1.4,10.8,11.9);dobla(p,spine_03=(5*b,0,0),neck_01=(13*b,0,0),head=(12*b,0,0))
    return hace(c,Captura(c,'77_02'),(0,7),dura=12,derecho=DER,calmo=dict(brazos=.5,cuerpo=.5),retoca=r,manos=m)
def saluda(c,como):  # una vez, al cruzarse: la mano al ala del sombrero, la mano en alto o una inclinacion
    g=lambda u:pulso(u*2.6,.15,.75,1.35,2.4)
    def r(p,u,T):
        b=g(u);dobla(p,spine_02=(5*b,0,0),neck_01=(9*b,0,0),head=(5*b,0,0))
        if como=='falda': p['cad']=p['cad']-[0,.05*b,0]
    def m(u,p):
        if como=='ala': return {'r':(g(u),cara(c,-.135,.155,.13),V(-1,-.2,.3),(.45,.75,.25),(.75,-.25,-.2))}
        if como=='mano': return {'r':(g(u),pecho(c,-.27,.24,.27),V(-1,-.8,-.2),(-.05,1,.12),(.25,0,1))}
        return {l:(g(u),pecho(c,SG[l]*.20,-.27,.13),V(SG[l],0,-.3),(-SG[l]*.15,-1,.3),(-SG[l],0,-.2)) for l in'lr'}
    return hace(c,Captura(c,'77_02'),(0,7),dura=2.6,funde=.01,derecho=DER,calmo=dict(brazos=.3,cuerpo=.3),retoca=r,manos=m)
def fuma(c,**k):  # el cigarro de papel: se lo lleva a la boca, pita, y baja la mano
    def m(u,p): b=pulso(u,.10,.19,.30,.40)+pulso(u,.62,.70,.80,.90);B=cara(c,-.045,-.02,.175);A_=pecho(c,-.13,-.10,.27);return {'r':(1,lambda R,P:A_(R,P)*(1-b)+B(R,P)*b,V(-.8,-1,-.1),tuple(V(.45,.45,.5)*(1-b)+V(.35,.85,-.25)*b),tuple(V(.5,.2,-1)*(1-b)+V(.6,.1,-.8)*b)),'l':(1,pecho(c,.03,-.17,.19),V(1,-.5,-.3),(-1,.15,.15),(0,.1,-1))}
    return parado(c,'137_28',(1,30),lo=9,hi=12,calmo=dict(brazos=.5,cuerpo=.8),manos=m,dedos=dict(r=24,l=20),**k)
SUAVE=dict(brazos=.5,cuerpo=.8);QUIETO=dict(brazos=.85,cuerpo=.9)
HABLA=('19_08',(0,16.5),dict(lo=10,hi=13));ENSENA=('80_14',(.8,12.5),dict(lo=8,hi=11));DISCUTE=('80_48',(.3,8.5),dict(lo=5.5,hi=7.5));ESPERA=('40_10',(8,50),dict(lo=10,hi=13));AGUARDA=('137_28',(1,30),dict(lo=9,hi=12));DAMA=('137_23',(1,37),dict(lo=9,hi=12))
def de(c,x,calmo,**k): return parado(c,x[0],x[1],calmo=calmo,**x[2],**k)
barre=lambda c,**k:parado(c,'13_24',(1,32),lo=7,hi=10,der=dict(pelvis=8,spine_01=14,spine_02=18,spine_03=20,neck_01=26,head=18),calmo=dict(brazos=.9),dedos=dict(l=48,r=48),**k)
# los nombres son los que usa el juego. Habla y Oye: los dos lados de una charla. Espera: parado solo
HACE_={
 'hombre': dict(Habla=lambda c:de(c,HABLA,SUAVE),Oye=lambda c:de(c,ESPERA,QUIETO),Espera=lambda c:de(c,AGUARDA,QUIETO),Fuma=fuma,Espalda=lambda c:espalda(c,'40_10',(0,14),'faja'),Hombro=lambda c:hombro(c,'137_28',(1,14),'faja'),Sentado=lambda c:sienta(c),Duerme=duerme,Reza=reza,Saluda=lambda c:saluda(c,'ala')),
 'paisano':dict(Habla=lambda c:de(c,ENSENA,dict(brazos=.75,cuerpo=.9)),Oye=lambda c:de(c,AGUARDA,QUIETO),Espera=lambda c:de(c,ESPERA,QUIETO,espeja=True),Fuma=fuma,Espalda=lambda c:espalda(c,'137_28',(1,14),'faja',False),Hombro=lambda c:hombro(c,'40_10',(0,14),'faja',74),Sentado=lambda c:sienta(c,estira='r'),Duerme=duerme_rodillas,Pide=pide,Reza=reza,Saluda=lambda c:saluda(c,'mano')),
 'negro':  dict(Habla=lambda c:de(c,HABLA,dict(brazos=.55,cuerpo=.8),espeja=True),Oye=lambda c:de(c,ESPERA,QUIETO,espeja=True),Espera=lambda c:de(c,AGUARDA,QUIETO,espeja=True),Espalda=lambda c:espalda(c,'40_10',(14,30),'barba',False),Sentado=lambda c:sienta(c,espeja=True),Duerme=duerme,Barre=barre,Pide=pide,Reza=reza,Saluda=lambda c:saluda(c,'mano')),
 'senor':  dict(Habla=lambda c:de(c,DISCUTE,dict(brazos=.6,cuerpo=.8)),Oye=lambda c:de(c,AGUARDA,QUIETO,espeja=True),Espera=lambda c:de(c,DAMA,dict(brazos=.5,cuerpo=.7)),Fuma=fuma,Reza=reza,Saluda=lambda c:saluda(c,'ala')),
 'negra':  dict(Habla=lambda c:de(c,ENSENA,dict(brazos=.65,cuerpo=.9),espeja=True),Oye=lambda c:de(c,ESPERA,QUIETO),Espera=lambda c:de(c,AGUARDA,QUIETO),Hombro=lambda c:hombro(c,'137_28',(1,14),'faja'),Barre=lambda c:barre(c,espeja=True),Reza=reza,Saluda=lambda c:saluda(c,'falda')),
 'mujer':  dict(Habla=lambda c:de(c,HABLA,dict(brazos=.5,cuerpo=.7)),Oye=lambda c:de(c,DAMA,dict(brazos=.7,cuerpo=.9)),Espera=lambda c:de(c,AGUARDA,dict(brazos=.7,cuerpo=.9),espeja=True),Hombro=lambda c:hombro(c,'40_10',(0,14),'faja',72),Reza=reza,Saluda=lambda c:saluda(c,'falda')),
 'senora': dict(Habla=lambda c:de(c,DISCUTE,dict(brazos=.5,cuerpo=.7),espeja=True),Oye=lambda c:de(c,DAMA,dict(brazos=.6,cuerpo=.8),espeja=True),Espera=lambda c:de(c,AGUARDA,dict(brazos=.7,cuerpo=.8)),Reza=reza,Saluda=lambda c:saluda(c,'falda')),
}
# ---------- otras tres maneras de caminar, con la misma cuenta que las de siempre (multitud.py) ----------
ANDA={
 'hombre': dict(Walk_Lento=dict(bv='82_09',zanc=.8,brazo=13),Walk_Rapido=dict(bv='82_13',zanc=.95,brazo=13),Walk_Mona=dict(bv='137_16',zanc=.62,brazo=16)),
 'paisano':dict(Walk_Lento=dict(bv='91_10',zanc=.75,brazo=11),Walk_Rapido=dict(bv='82_12',zanc=.9,brazo=11),Walk_Mona=dict(bv='137_16',zanc=.6,brazo=15)),
 'negro':  dict(Walk_Lento=dict(bv='16_33',zanc=.9,brazo=10),Walk_Rapido=dict(bv='82_13',zanc=1.,brazo=10)),
 'senor':  dict(Walk_Lento=dict(bv='07_05',zanc=.75,erguido=4),Walk_Rapido=dict(bv='82_12',zanc=.88,erguido=2)),
 'negra':  dict(Walk_Lento=dict(bv='82_10',zanc=.75,brazo=10),Walk_Rapido=dict(bv='82_12',zanc=.88,brazo=10)),
 'mujer':  dict(Walk_Lento=dict(bv='16_33',zanc=.85,brazo=10),Walk_Rapido=dict(bv='82_13',zanc=.92,brazo=10)),
 'senora': dict(Walk_Lento=dict(bv='82_09',zanc=.72,erguido=3,brazo=10),Walk_Rapido=dict(bv='82_13',zanc=.85,erguido=2,brazo=10)),
}
GUARDA=[*HUESOS,*[f'{d}_0{n}{l}' for l in('_l','_r') for d in('thumb','index','middle','ring','pinky') for n in(1,2,3)]]
def uno(q):
    import io,contextlib;c=Gente(q);sale=io.StringIO();S={}
    with contextlib.redirect_stdout(sale):
        print(q)
        for nom,f in HACE_[q].items():
            try: R,P,nota=f(c)
            except Exception as e: print('  ',nom,'FALLA',repr(e));raise
            print('  ',nom.ljust(8),nota);S[nom]=(R,P,0,FPS_)
        for nom,kw in ANDA[q].items(): print('  ',nom,end='');R,P,T,v=c.camina(**kw);S[nom]=(R,P,v,FPS)
    return q,S,sale.getvalue(),c.PA,c.IX
if __name__=='__main__':
    solo=sys.argv[1:] ;tabla={'huesos':GUARDA,'mueve':len(HUESOS),'pared':PARED,'hace':{}};D=[];o=0
    with ProcessPoolExecutor() as E:
        for q,S,txt,PA,IX in E.map(uno,solo or HACE_):
            print(txt,end='');tabla['hace'][q]={}
            for nom,(R,P,v,fps) in S.items():
                n=len(R);Q=np.stack([cuat(np.swapaxes(R[:,PA[i]],1,2)@R[:,i]) for i in(IX[h] for h in GUARDA)],1)
                for k in range(1,n): Q[k]*=np.where((Q[k]*Q[k-1]).sum(-1,keepdims=True)<0,-1,1)
                pel=np.einsum('fji,fj->fi',R[:,0],P[:,IX['pelvis']]-P[:,0]);m=len(HUESOS);b=np.concatenate([np.round(Q[:,:m].reshape(-1)*32767),np.round(Q[0,m:].reshape(-1)*32767),np.round(pel.reshape(-1)*16384)]).astype('<i2');D.append(b);tabla['hace'][q][nom]=dict(n=n,o=o,fps=fps,**({'v':round(float(v),3)} if v else {}));o+=len(b)
    if not solo: t=json.dumps(tabla,separators=(',',':')).encode();t+=b' '*(-len(t)%4);open(os.path.join(AQUI,'..','..','..','mundo','vida','calle.bin'),'wb').write(struct.pack('<I',len(t))+t+np.concatenate(D).tobytes());print('calle.bin',round((len(t)+o*2)/1024),'KB')
