import numpy as np
def rot(ax,d):
    a=np.radians(d);c,s=np.cos(a),np.sin(a);z=np.zeros_like(a);o=z+1
    m={'X':[[o,z,z],[z,c,-s],[z,s,c]],'Y':[[c,z,s],[z,o,z],[-s,z,c]],'Z':[[c,-s,z],[s,c,z],[z,z,o]]}[ax]
    return np.moveaxis(np.array(m),2,0)
def lee(p):
    T=open(p).read().split();i=0;N=[];pila=[];ch=0
    while T[i]!='MOTION':
        t=T[i]
        if t in('ROOT','JOINT'): N.append(dict(n=T[i+1],p=pila[-1] if pila else -1,ch=[]));cur=len(N)-1;i+=2;continue
        if t=='End': N.append(dict(n='Fin_'+N[pila[-1]]['n'],p=pila[-1],ch=[]));cur=len(N)-1;i+=2;continue
        if t=='{': pila.append(cur)
        elif t=='}': pila.pop()
        elif t=='OFFSET': N[pila[-1]]['o']=np.array(list(map(float,T[i+1:i+4])));i+=4;continue
        elif t=='CHANNELS': k=int(T[i+1]);N[pila[-1]]['ch']=[(c,ch+j) for j,c in enumerate(T[i+2:i+2+k])];ch+=k;i+=2+k;continue
        i+=1
    F=int(T[i+2]);dt=float(T[i+5]);D=np.array(list(map(float,T[i+6:i+6+F*ch]))).reshape(F,ch)[1:]  # el cuadro 0 es la T
    F-=1;R={};P={}
    for k,j in enumerate(N):
        r=np.tile(np.eye(3),(F,1,1));t=np.tile(j['o'],(F,1)).astype(float)
        for c,q in j['ch']:
            if c.endswith('position'): t[:,'XYZ'.index(c[0])]+=D[:,q]
            else: r=r@rot(c[0],D[:,q])
        if j['p']>=0: q=j['p'];P[k]=P[q]+np.einsum('fij,fj->fi',R[q],t);r=R[q]@r
        else: P[k]=t
        R[k]=r
    nm=[j['n'] for j in N];rep={}
    j0=0;REST={}
    for k,j in enumerate(N): REST[k]=j['o']*(j['p']>=0)+(REST[j['p']] if j['p']>=0 else 0)
    return dict(n=nm,dt=dt,P={nm[k]:P[k] for k in P},R={nm[k]:R[k] for k in R},rest={nm[k]:REST[k] for k in REST},F=F)
