# De una captura de movimiento (BVH de CMU) a un ciclo parejo para el esqueleto del forastero
from bvh import *
X=np.array([1.,0,0]);Y=np.array([0,1.,0]);Zz=np.array([0,0,1.])
nz=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
def entre(a,b):  # giro minimo que lleva a en b
    a,b=nz(np.asarray(a,float)),nz(np.asarray(b,float));v=np.cross(a,b);c=(a*b).sum(-1);K=np.zeros(v.shape[:-1]+(3,3));K[...,0,1]=-v[...,2];K[...,0,2]=v[...,1];K[...,1,0]=v[...,2];K[...,1,2]=-v[...,0];K[...,2,0]=-v[...,1];K[...,2,1]=v[...,0]
    return np.eye(3)+K+K@K/(1+c)[...,None,None]
def exp(w):
    a=np.linalg.norm(w,axis=-1);K=np.zeros(w.shape[:-1]+(3,3));u=w/np.maximum(a,1e-9)[...,None];K[...,0,1]=-u[...,2];K[...,0,2]=u[...,1];K[...,1,0]=u[...,2];K[...,1,2]=-u[...,0];K[...,2,0]=-u[...,1];K[...,2,1]=u[...,0]
    return np.eye(3)+np.sin(a)[...,None,None]*K+(1-np.cos(a))[...,None,None]*K@K
def log(R):
    c=np.clip((np.trace(R,axis1=-2,axis2=-1)-1)/2,-1,1);a=np.arccos(c);w=np.stack([R[...,2,1]-R[...,1,2],R[...,0,2]-R[...,2,0],R[...,1,0]-R[...,0,1]],-1);s=np.sin(a);return w*np.where(s<1e-6,.5,a/(2*np.maximum(s,1e-9)))[...,None]
def orto(R): u,_,v=np.linalg.svd(R);return u@v
def suave(a,n,per=True):
    for _ in range(n): a=.25*np.roll(a,1,0)+.5*a+.25*np.roll(a,-1,0)
    return a
HS=['Hips','LowerBack','Spine','Spine1','Neck','Neck1','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase']
def ciclo(p,n24,T=None,sub=2):
    """Corta un ciclo, lo endereza hacia +z y reparte lo que no cierra. Devuelve n24*sub cuadros."""
    m=lee(p);P=m['P'];R=m['R'];dt=m['dt'];h=P['Hips'];mejor=None
    J=['LeftFoot','RightFoot','LeftLeg','RightLeg','LeftHand','RightHand','Head','LeftForeArm','RightForeArm'];rel=np.stack([P[j]-h for j in J],1);vel=np.gradient(rel,axis=0)*12
    lo,hi=(int(x/dt) for x in(T or(.55,1.35)))
    for a in range(6,m['F']-lo-6):
        for L in range(lo,min(hi,m['F']-a-6)):
            e=((rel[a]-rel[a+L])**2).sum()+((vel[a]-vel[a+L])**2).sum()
            if mejor is None or e<mejor[0]: mejor=(e,a,L)
    e,a,L=mejor;d=h[a+L]-h[a];d[1]=0;g=-np.arctan2(d[0],d[2]);c,s=np.cos(g),np.sin(g);Q=np.array([[c,0,s],[0,1,0],[-s,0,c]])
    leg=lambda s:np.linalg.norm(m['rest'][s+'Leg']-m['rest'][s+'UpLeg'])+np.linalg.norm(m['rest'][s+'Foot']-m['rest'][s+'Leg']);k=.902/leg('Left')
    n=n24*sub;t=a+np.arange(n)*L/n;i=t.astype(int);f=(t-i)[:,None];u=(np.arange(n)/n)[:,None]
    cen=(h[a]*[1,0,1]);PP={};RR={}
    ex=lambda A:(A[i]*(1-f)+A[i+1]*f)
    for q in HS+['Fin_LeftToeBase','Fin_RightToeBase','Fin_Head']:
        A=ex(P[q]);dd=P[q][a+L]-P[q][a];PP[q]=((A-cen-u*dd)@Q.T)*k
    for q in HS:
        A=R[q];r0=A[i];r=r0@exp(f*log(np.swapaxes(r0,1,2)@A[i+1]));z=log(A[a].T@A[a+L]);RR[q]=Q@(r@exp(-u*z))@Q.T
    # el que camina derecho no se va de costado: el promedio va a x=0
    mx=PP['Hips'][:,0].mean();mz=PP['Hips'][:,2].mean()
    for q in PP: PP[q]=PP[q]-[mx,0,mz]
    # todos los pasos arrancan con el pie izquierdo adelante: asi se pueden mezclar
    i0=int(np.argmax(PP['LeftFoot'][:,2]-PP['Hips'][:,2]));PP={q:np.roll(A,-i0,0) for q,A in PP.items()};RR={q:np.roll(A,-i0,0) for q,A in RR.items()}
    v=np.hypot(d[0],d[2])*k/(n24/24)
    return dict(P=PP,R=RR,v=v,n=n,T=L*dt,e=e,v0=np.hypot(d[0],d[2])*k/(L*dt))
# un salto no se repite: tiene impulso, vuelo y caida. Cada tramo de la captura se estira para durar lo mismo que en el juego
SALTO=(6,28,20)  # cuadros de cada tramo, a 48 por segundo; vida.js tiene los mismos tiempos en SALTO
def tramo(p,ini,fin,antes,despues):
    """ini y fin: cuadros de la captura donde se despega y se apoya. antes y despues: cuantos segundos se toman a cada lado."""
    m=lee(p);P=m['P'];R=m['R'];dt=m['dt'];k=.902/(np.linalg.norm(m['rest']['LeftLeg']-m['rest']['LeftUpLeg'])+np.linalg.norm(m['rest']['LeftFoot']-m['rest']['LeftLeg']));a,b,c=SALTO
    t=np.concatenate([ini-antes/dt*(1-np.arange(a)/a),ini+(fin-ini)*np.arange(b)/b,fin+despues/dt*np.arange(c)/(c-1)]);t=np.clip(t,0,m['F']-1.01);i=t.astype(int);f=(t-i)[:,None];n=len(t)
    fr=(R['Hips'][ini]+R['Hips'][fin])@Zz;g=-np.arctan2(fr[0],fr[2]);cg,sg=np.cos(g),np.sin(g);Q=np.array([[cg,0,sg],[0,1,0],[-sg,0,cg]]);o=P['Hips'][ini]*[1,0,1]
    PP={q:((P[q][i]*(1-f)+P[q][i+1]*f-o)@Q.T)*k for q in P};RR={q:Q@(R[q][i]@exp(f*log(np.swapaxes(R[q][i],1,2)@R[q][i+1])))@Q.T for q in HS}
    return dict(P=PP,R=RR,v=0,n=n)
