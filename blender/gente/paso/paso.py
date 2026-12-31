# El forastero camina, trota, corre y salta como una persona, y el saco cae como tela.
# Toma el .glb que sale de exporta.py + achica.mjs y le rehace cuatro cosas:
#   1. los pasos, copiados de capturas de movimiento reales (capturas/*.bvh, base de datos de Carnegie Mellon, uso libre)
#   2. las piernas, con cinematica inversa: el pie apoyado queda clavado al piso y la rodilla sale sola
#   3. el saco, ceñido y parejo, sin panza; y sin la camisa y el chaleco de adentro, que lo atravesaban
#   4. el faldon, con 33 huesos nuevos que se simulan colgados de la cintura y chocan con las piernas
# Uso: git show e55473a:vida/forastero.glb > /tmp/antes.glb
#      python blender/gente/paso/paso.py /tmp/antes.glb /tmp/f.glb && node blender/gente/paso/cuantiza.mjs /tmp/f.glb mundo/vida/forastero.glb
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import *;from marcha import *
from scipy.spatial import cKDTree
ENT,SAL=sys.argv[1:3];BV=os.path.join(os.path.dirname(os.path.abspath(__file__)),'capturas','')
g=G(ENT);j=g.j;N=j['nodes'];pad={c:i for i,n in enumerate(N) for c in n.get('children',[])};sk=j['skins'][0];JT=list(sk['joints']);NOM=[N[b]['name'] for b in JT];IX={n:i for i,n in enumerate(NOM)}
PA=[JT.index(pad[b]) if pad.get(b) in JT else -1 for b in JT]
def loc(n,q=None,t=None):
    M=np.eye(4);M[:3,:3]=qm(n.get('rotation',[0,0,0,1]) if q is None else q);M[:3,3]=n.get('translation',[0,0,0]) if t is None else t;return M
RW=np.zeros((len(JT),4,4))
for i,b in enumerate(JT): RW[i]=(RW[PA[i]] if PA[i]>=0 else np.eye(4))@loc(N[b])
I=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);TQ=RW[1]@I[1];RP=RW[:,:3,3];RR0=RW[:,:3,:3]
# ---- la malla en reposo, en metros ----
ME={}
for m in j['meshes']:
    for p in m['primitives']:
        a=p['attributes'];ME[m['name']]=dict(p=p,pos=g.acc(a['POSITION'])@TQ[:3,:3].T+TQ[:3,3],nor=g.acc(a['NORMAL']),W=np.zeros((j['accessors'][a['POSITION']]['count'],len(JT))),ix=g.acc(p['indices'],False).reshape(-1,3).astype(int),man=g.acc(a['_MANTO'])[:,0] if '_MANTO' in a else None)
        w=g.acc(a['WEIGHTS_0']).astype(float);q=g.acc(a['JOINTS_0'],False).astype(int);W=ME[m['name']]['W'];[np.add.at(W,(np.arange(len(W)),q[:,c]),w[:,c]) for c in range(4)];W/=W.sum(1,keepdims=True)
BR=[i for i,n in enumerate(NOM) if re.match('upperarm|lowerarm|hand|index|middle|ring|pinky|thumb',n)] if (re:=__import__('re')) else 0
borra=lambda m,malo: m.__setitem__('ix',m['ix'][~malo[m['ix']].any(1)])
def juntos(P,d=.003):  # numero de punto de cada vertice: los que estan pegados (costuras de UV o de la tela) cuentan como uno
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    q=cKDTree(P).query_pairs(d,output_type='ndarray');n=len(P);return connected_components(coo_matrix((np.ones(len(q)),(q[:,0],q[:,1])),(n,n)),False)[1]
def alisa(m,A,n,mask):  # promedio con los vecinos, uniendo los vertices repetidos por la costura de UV
    inv=m['id'];u=np.arange(inv.max()+1);e=inv[np.concatenate([m['ix'][:,[0,1]],m['ix'][:,[1,2]],m['ix'][:,[2,0]]])];e=np.unique(np.sort(e,1),axis=0);k=len(u);c=np.bincount(inv,minlength=k)[:,None];B=np.zeros((k,A.shape[1]));np.add.at(B,inv,A);B/=c;mk=np.zeros(k);np.maximum.at(mk,inv,mask);mk=mk[:,None]
    d=np.maximum(np.bincount(e.ravel(),minlength=k),1)[:,None]
    for _ in range(n): S=np.zeros_like(B);np.add.at(S,e[:,0],B[e[:,1]]);np.add.at(S,e[:,1],B[e[:,0]]);B=B*(1-.6*mk)+.6*mk*S/d
    return B[inv]
# ---- el saco: se le saca la panza y el vuelo torcido; queda ceñido en la cintura y abierto abajo ----
ALT=np.array([.50,.70,.86,.97,1.05,1.15,1.28,1.40,1.50]);ANCHO=np.array([.285,.272,.254,.230,.204,.184,.196,.205,.18]);FRE=np.array([.200,.190,.178,.162,.150,.152,.160,.150,.12]);ATR=np.array([.235,.212,.188,.160,.138,.135,.150,.150,.13]);CEN=np.array([-.005,-.005,-.005,-.002,0,.0,.0,-.005,-.01])
cur=lambda t,y:np.interp(y,ALT,t)
def contorno(th,y):  # th=0 atras, crece hacia la izquierda; +-pi es adelante
    s,c=np.sin(th),np.cos(th);a=cur(ANCHO,y);b=np.where(c>0,cur(ATR,y),cur(FRE,y));r=(np.abs(s/a)**2.3+np.abs(c/b)**2.3)**(-1/2.3);return np.stack([r*s,y,cur(CEN,y)-r*c],-1)
ABRE=lambda y:np.interp(y,[.5,.95,1.15,1.35,1.5],[2.62,2.66,2.62,2.50,2.45])  # hasta donde llega cada delantero
def borde(m):
    inv=m['id'];u=np.arange(inv.max()+1);e=np.sort(inv[np.concatenate([m['ix'][:,[0,1]],m['ix'][:,[1,2]],m['ix'][:,[2,0]]])],1);e=e[e[:,0]!=e[:,1]];e,c=np.unique(e,axis=0,return_counts=True);b=np.zeros(len(u),bool);b[e[c==1].ravel()]=True;return b[inv]
def ajusta(m,saco):
    m['pos0']=m['pos'].copy();P=m['pos'];b=m['W'][:,BR].sum(1);y=P[:,1].copy();t=np.where(saco,np.clip((.55-b)/.4,0,1)*np.interp(y,[1.30,1.43],[1,0]),0.);t=np.where(saco&(y<1.0),1,t)
    if not saco.any(): return t
    th=np.arctan2(P[:,0],-(P[:,2]-cur(CEN,y)));lim=ABRE(y)
    # cada delantero se corre entero para que su borde caiga donde va
    for s in(1,-1):
        for yy in np.arange(.4,1.6,.02):
            q=saco&(t>0)&(th*s>0)&(abs(y-yy)<=.0101);z=saco&(t>.3)&(th*s>0)&(abs(y-yy)<.05)
            if z.sum()<4: continue
            e=np.quantile(th[z]*s,.985);a0=1.2;k=(lim[q]-a0)/max(e-a0,.2);v=th[q]*s;th[q]=s*np.where(v>a0,a0+(v-a0)*k,v)
    # el ruedo parejo
    yb=y.copy();z=t>0
    if z.any():
        for s0 in np.linspace(-2.7,2.7,28):
            q=z&(abs(th-s0)<=.1001);f=z&(abs(th-s0)<.2)
            if f.sum()<3 or not q.any(): continue
            h=np.quantile(y[f],.01);u=np.clip((1.0-y[q])/(1.0-h),0,1.05);yb[q]=np.where(y[q]<1.0,1.0-u*(1.0-RUEDO),y[q])
    if saco.all():
        B=borde(m)&(t>0);rue=B&(yb<RUEDO+.075)&(abs(th)<lim-.12);yb[rue]=RUEDO;de=B&~rue&(abs(th)>1.9)&(P[:,1]<1.40);th[de]=np.sign(th[de])*ABRE(yb[de]);yb[de&(yb<RUEDO+.05)]=RUEDO;m['borde']=B
        print('   borde',rue.sum(),de.sum())
    c=contorno(th,yb);r0=np.hypot(P[:,0],P[:,2]-cur(CEN,y));rc=np.hypot(c[:,0],c[:,2]-cur(CEN,yb));rel=1+np.clip((r0-rc)/rc,-.10,.10)*.12
    n=np.stack([c[:,0]*rel,yb,(c[:,2]-cur(CEN,yb))*rel+cur(CEN,yb)],-1);m['pos']=P+(n-P)*t[:,None];return t
RUEDO=.545
S=ME['sim'];S['id']=juntos(S['pos']);print('costuras del saco',len(S['pos']),'->',S['id'].max()+1);saco=np.ones(len(S['pos']),bool);t=ajusta(S,saco);S['pos']=alisa(S,S['pos'],6,np.where(t>0,.5,.15)*~S['borde'])
for q in('abajo.002','abajo.003'): m=ME[q];z=m['man']>.5;t2=ajusta(m,z)
ME['abajo']['id']=juntos(ME['abajo']['pos'],.006)
def cose(m,A): k=m['id'];B=np.zeros((k.max()+1,A.shape[1]));np.add.at(B,k,A);return (B/np.bincount(k)[:,None])[k]
def tapa(m,largo=.25):  # cierra los agujeros chicos de la malla con un abanico
    k=m['id'];rep={};[rep.setdefault(c,i) for i,c in enumerate(k)];C={}
    for t_ in k[m['ix']]:
        for a,b in((0,1),(1,2),(2,0)):
            if t_[a]!=t_[b]: C.setdefault((min(t_[a],t_[b]),max(t_[a],t_[b])),[]).append((t_[a],t_[b]))
    sig={}
    for v in C.values():
        if len(v)==1: sig.setdefault(v[0][1],[]).append(v[0][0])
    nu=[];hechos=0
    for i in list(sig):
        L=[i];
        while sig.get(L[-1]):
            q=sig[L[-1]].pop()
            if q==L[0]: break
            L.append(q)
            if len(L)>60: break
        P=m['pos'][[rep[c] for c in L]]
        if 3<=len(L)<=24 and np.linalg.norm(P-np.roll(P,1,0),axis=1).sum()<largo: nu+=[(rep[L[0]],rep[L[a]],rep[L[a+1]]) for a in range(1,len(L)-1)];hechos+=1
    print('agujeros tapados',hechos,len(nu));m['ix']=np.concatenate([m['ix'],np.array(nu,int).reshape(-1,3)])
tapa(ME['abajo'])
# ---- lo que nunca se ve se saca: chaleco de atras, camisa bajo el saco, vuelta del cuello ----
def lados(n): P=ME[n]['pos'];return P,np.arctan2(abs(P[:,0]),-P[:,2])
for q in('chaleco','chaleco2'): P,a=lados(q);borra(ME[q],a<2.02)
P,a=lados('camisa');b=ME['camisa']['W'][:,BR].sum(1);mano=ME['camisa']['W'][:,[IX['hand_l'],IX['hand_r']]].sum(1);borra(ME['camisa'],((b<.6)&((P[:,1]<1.16)|(abs(P[:,0])>np.interp(P[:,1],[1.16,1.25,1.38,1.5],[.03,.055,.088,.10]))|(a<1.6)))|((b>=.6)&(mano<.35)))
P,a=lados('cuello');b=ME['cuello']['W'][:,BR].sum(1);print('cuello',P.min(0),P.max(0));borra(ME['cuello'],(P[:,1]<1.455)|(abs(P[:,0])>.135)|(b>.2)|((P[:,2]>.055)&(P[:,1]<1.50)))
P=ME['botones_saco']['pos'];print('botones saco',P.min(0),P.max(0));borra(ME['botones_saco'],np.ones(len(P),bool))
for a,b in(('thigh_l','calf_l'),('thigh_r','calf_r'),('calf_l','foot_l')):
    A,B=RP[IX[a]],RP[IX[b]];V=np.concatenate([ME[q]['pos'][ME[q]['W'][:,IX[a]]>.5] for q in('abajo','botas')]);ab=B-A;s_=((V-A)@ab)/(ab@ab);d=np.linalg.norm(V-A-np.clip(s_,0,1)[:,None]*ab,axis=1);0 and print('   radio',a,[round(float(np.quantile(d[(s_>=u)&(s_<u+.2)],.97)),3) for u in(0,.2,.4,.6,.8) if ((s_>=u)&(s_<u+.2)).any()])
def mete(q,z,d):
    P=ME[q]['pos'];n=nz(np.stack([P[:,0],0*P[:,0],P[:,2]-cur(CEN,P[:,1])],1));P-=n*(d*z)[:,None]
for q in('chaleco','chaleco2'): P,a=lados(q);mete(q,np.clip((2.78-a)/.2,0,1)*(1+1.2*np.clip((P[:,1]-1.24)/.08,0,1)),.016);borra(ME[q],P[:,1]>1.44)
P,a=lados('camisa');mete('camisa',(ME['camisa']['W'][:,BR].sum(1)<.6)*1.,.006)
P,a=lados('abajo');mete('abajo',np.clip((P[:,1]-.90)/.06,0,1),.014)
# calzon ceñido: el muslo un poco mas fino, para que el faldon le pase por encima
for l in'lr':
    A,B=RP[IX['thigh_'+l]],RP[IX['calf_'+l]];m=ME['abajo'];V=m['pos'];ab=B-A;s_=np.clip(((V-A)@ab)/(ab@ab),0,1);d=V-A-s_[:,None]*ab;V-=d*(.13*np.clip((s_-.02)/.2,0,1)*m['W'][:,IX['thigh_'+l]]*np.clip((abs(V[:,0])-.012)/.04,0,1))[:,None]
# ---- faldon: hileras de huesos nuevos ----
K=11;NV=np.array([1.02,.87,.71,RUEDO]);TH=np.linspace(-2.62,2.62,K);Q=np.stack([contorno(TH,np.full(K,y)) for y in NV],1);PEL=IX['pelvis'];nb=len(JT)
HU=lambda k,l:nb+k*3+l
def faldon(m,z):
    P=m['pos'];y=P[:,1];th=np.arctan2(P[:,0],-(P[:,2]-cur(CEN,y)));f=np.clip((th-TH[0])/(TH[1]-TH[0]),0,K-1.001);k=f.astype(int);u=f-k;W=np.concatenate([m['W'],np.zeros((len(P),K*3))],1);b=W[:,BR].sum(1)
    for i in np.where(z)[0]:
        if y[i]<1.30 and b[i]<.55:  # el torso del saco no sigue al brazo
            q=np.clip((1.30-y[i])/.12,0,1);s=W[i,BR].sum()*q;W[i,BR]*=1-q;W[i,IX['spine_03']]+=s
        w=np.clip((1.06-y[i])/.08,0,1)  # 0 arriba, 1 del todo faldon
        if y[i]<1.0: w=1.
        if w<=0 or (y[i]>.95 and b[i]>.55): continue
        W[i]*=1-w;l=np.interp(y[i],NV[::-1],[2.5,1.5,.5,-.5]);l=np.clip(l,0,2);a=int(min(l,1));v=l-a
        for kk,c in((k[i],1-u[i]),(k[i]+1,u[i])):
            for ll,d in((a,1-v),(a+1,v)): W[i,HU(kk,ll)]+=w*c*d
    m['W']=W
for q,m in ME.items(): faldon(m,np.ones(len(m['pos']),bool) if q=='sim' else m['man']>.5 if m['man'] is not None else np.zeros(len(m['pos']),bool))
m=S;m['pos0']=m['pos'];tz=np.clip((1.36-m['pos'][:,1])/.1,0,1)*(m['W'][:,BR].sum(1)<.55);m['W']=alisa(m,m['W'],4,np.maximum(tz,.6)) # pesos parejos
for q in('sim','abajo'): m=ME[q];m['pos']=cose(m,m['pos']);m['W']=cose(m,m['W'])  # sin tajos: cada costura se mueve como un solo punto
# ---- clips ----
def quieta(nom,fps=24):
    a=next(a for a in j['animations'] if a['name']==nom);C={(c['target']['node'],c['target']['path']):a['samplers'][c['sampler']] for c in a['channels']};T=max(g.acc(s['input'])[-1,0] for s in a['samplers']);n=round(T*fps);R=np.zeros((n,len(JT),3,3));P=np.zeros((n,len(JT),3))
    for i,b in enumerate(JT):
        L=np.tile(loc(N[b]),(n,1,1))
        for cam in('rotation','translation'):
            s=C.get((b,cam))
            if not s: continue
            t=g.acc(s['input'])[:,0];v=g.acc(s['output']);tt=np.arange(n)*T/n
            if cam=='rotation':
                for k in range(1,len(v)): v[k]*=np.sign((v[k]*v[k-1]).sum()) or 1
            q=np.stack([np.interp(tt,t,v[:,c]) for c in range(v.shape[1])],1)
            if cam=='rotation': L[:,:3,:3]=qm(nz(q))
            else: L[:,:3,3]=q
        p=PA[i];R[:,i]=L[:,:3,:3] if p<0 else R[:,p]@L[:,:3,:3];P[:,i]=L[:,:3,3] if p<0 else P[:,p]+np.einsum('fij,fj->fi',R[:,p],L[:,:3,3])
    return R,P,n/fps
DED=re.compile('index|middle|ring|pinky|thumb')
idR,idP,_=quieta('Idle_Loop')
MAPA={'pelvis':('Hips',0),'spine_01':('LowerBack',0),'spine_02':('Spine',0),'spine_03':('Spine1',0),'neck_01':('Neck',0),'head':('Head',0)}
LAD={'l':'Left','r':'Right'}
def posa_salto(P,R,SP,SR,pie,corre):
    # alturas de la captura; en el aire se le saca la parabola, porque en el juego esa la pone la fisica
    a,b,c=SALTO;n=len(P);h=SP['Hips'];med=(SP['LeftFoot']+SP['RightFoot'])/2*[1,0,1]
    if corre: base=h*[1,0,1]
    else: u=np.clip((np.arange(n)-a)/b,0,1)[:,None];base=med[a-1]*(1-u)+med[a+b]*u
    P[:,PEL]=h-base+[0,.01,0];su={}
    for l,L in LAD.items():
        fo,ba=IX['foot_'+l],IX['ball_'+l];F=SR[L+'Foot'];hip=P[:,PEL]+np.einsum('fij,j->fi',R[:,PEL]@RR0[PEL].T,RP[IX['thigh_'+l]]-RP[PEL]);t=hip+(SP[L+'Foot']-SP[L+'UpLeg'])*[1,1,.74 if corre else 1]
        if corre: d=hip[:,1]-t[:,1];t[:,1]-=suave(np.maximum(.60-d,0),3)*.9  # el talon de atras no sube hasta el saco
        B=ME['botas'];z=(B['W'][:,fo]+B['W'][:,ba]>.9)&(B['pos'][:,1]<.035);V=B['pos'][z]-RP[fo];y=np.einsum('fij,vj->fvi',F,V)[:,:,1].min(1);pit=np.arcsin(np.clip(-np.einsum('fij,j->fi',F,Zz)[:,1],-1,1))
        en=np.ones(n);en[a:a+b]=np.clip(np.abs(np.arange(b)-b/2)/(b/2)*1.6-.6,0,1);dob=np.clip(pit,0,np.radians(35))*np.maximum(en,.25)*np.clip(1-(t[:,1]+y-np.minimum(t[:,1]+y,9))*4,0,1)
        Fb=F@np.stack([exp(np.array([-x,0,0])) for x in dob]);bo=RP[ba]-RP[fo];wb=B['W'][z][:,ba:ba+1];s1=np.einsum('fij,vj->fvi',F,V)*(1-wb)+(np.einsum('fij,vj->fvi',Fb,V-bo)+np.einsum('fij,j->fi',F,bo)[:,None])*wb
        pie[l]=dict(F=F,Fb=Fb,H=SR[L+'UpLeg'],t=t);su[l]=t[:,1]+s1[:,:,1].min(1)
    m=np.minimum(su['l'],su['r']);sh=-m;u=np.arange(b)/b;H=max(0,(h[a:a+b,1]-h[a,1]*(1-u)-h[a+b,1]*u).max());sh[a:a+b]=-m[a]*(1-u)-m[a+b]*u-4*H*u*(1-u)
    print('   salto: sube %.2f'%H,'suela en el aire, respecto del piso de la fisica',np.round((m+sh)[a:a+b:4],2),'cadera',np.round((P[:,PEL,1]+sh)[::6],2))
    P[:,PEL,1]+=sh
    for q in pie.values(): q['t'][:,1]+=sh
def marcha(bv,n24,zanc=1.,brazo=7,**o):
    c=o['c'] if 'c' in o else ciclo(BV+bv+'.bvh',n24);n=c['n'];SR,SP=c['R'],c['P'];R=np.zeros((n,len(JT),3,3));P=np.zeros((n,len(JT),3))
    D={}
    inc=o.get('erguido',0);giro=o.get('cabeza',0)
    for h,(s,_) in MAPA.items(): D[h]=SR[s]
    A=lambda d:exp(np.array([np.radians(d),0,0]))
    for h,k in(('spine_01',.4),('spine_02',.7),('spine_03',1),('neck_01',1),('head',1)): D[h]=A(-inc*k)@D[h]
    # la cabeza va a nivel: se le saca la inclinacion media y la mitad del bamboleo
    hm=orto(D['head'].mean(0));D['head']=np.stack([exp(.55*log(r@hm.T)) for r in D['head']])@A(giro);D['neck_01']=np.stack([a@exp(.5*log(a.T@b)) for a,b in zip(D['spine_03'],D['head'])])
    piv=SP['Hips'].copy();sube=.976+(piv[:,1]-SP['Hips'][:,1].mean());
    for i,b in enumerate(JT):
        h=NOM[i];p=PA[i]
        if p<0: R[:,i]=RR0[i];P[:,i]=RP[i];continue
        off=np.einsum('fij,j->fi',R[:,p]@RR0[p].T,RP[i]-RP[p]);P[:,i]=P[:,p]+off
        if h=='pelvis': P[:,i]=np.stack([piv[:,0],sube,piv[:,2]+.006],1);R[:,i]=D[h]@RR0[i];continue
        if h in D: R[:,i]=D[h]@RR0[i];continue
        l=h[-1];L=LAD.get(l)
        if h[:-2]=='clavicle': q=np.stack([a@exp(.6*log(a.T@b)) for a,b in zip(D['spine_03'],SR[L+'Shoulder'])]);R[:,i]=q@RR0[i];continue
        if h[:-2] in('upperarm','lowerarm','hand'):
            s={'upperarm':'Arm','lowerarm':'ForeArm','hand':'Hand'}[h[:-2]];hijo={'upperarm':'lowerarm_','lowerarm':'hand_','hand':'middle_01_'}[h[:-2]]+l;sg=1 if l=='l' else -1
            q=SR[L+s]@entre(RP[IX[hijo]]-RP[i],np.array([sg,0,0.])) if h[:-2]!='hand' else R[:,p]@RR0[p].T
            if h[:-2]!='hand': q=np.einsum('ij,fjk->fik',exp(np.array([0,0,sg*np.radians(brazo)])),q)
            else: k=idR[0,p].T@idR[0,i];R[:,i]=R[:,p]@k;continue
            R[:,i]=q@RR0[i];continue
        if DED.match(h): R[:,i]=R[:,p]@(idR[0,p].T@idR[0,i]);continue
        R[:,i]=R[:,p]@(RR0[p].T@RR0[i])
    # piernas: el tobillo va donde lo llevo la captura, la rodilla se calcula
    pie={}
    if 'c' in o: posa_salto(P,R,SP,SR,pie,o.get('corre'));vz=0;T=n/48
    else:
        for l,L in LAD.items():
            th,ca,fo,ba=(IX[x+l] for x in('thigh_','calf_','foot_','ball_'));d=SP[L+'Foot']-SP[L+'UpLeg'];F=SR[L+'Foot'];w=log(F);bajo=SP[L+'Foot'][:,1];z=SP[L+'Foot'][:,2];vz=(np.roll(z,-1)-np.roll(z,1))*c['n']/(n24/24)/2;ap=(vz<-c['v']*.72)&(bajo<bajo.min()+.05)
            # apoyado de lleno, la suela esta a nivel
            fr=np.einsum('fij,j->fi',F,Zz);pit=np.degrees(np.arcsin(fr[:,1]));yaw=np.degrees(np.arctan2(fr[:,0],fr[:,2]));cen=np.where(ap)[0];i0=min(cen,key=lambda i:abs(z[i]-(SP['Hips'][i,2]+.05))) if len(cen) else 0
            pie[l]=dict(F=F@F[i0].T@exp(np.array([0,np.radians(yaw[i0]*.7+(3 if l=='l' else -3)),0])),z=z,x=SP[L+'Foot'][:,0],i0=i0,H=SR[L+'UpLeg'],y=bajo-bajo.min(),ap=ap)
        # suela real de la bota
        B=ME['botas'];
        for l,q in pie.items():
            fo,ba=IX['foot_'+l],IX['ball_'+l];z=(B['W'][:,fo]+B['W'][:,ba]>.9)&(B['pos'][:,1]<.035);V=B['pos'][z]-RP[fo];wb=B['W'][z][:,ba:ba+1];bo=RP[ba]-RP[fo];F=q['F'];pit=np.arcsin(np.clip(-np.einsum('fij,j->fi',F,Zz)[:,1],-1,1)) # + = talon arriba
            dob=np.clip(pit,0,np.radians(38))*np.clip(1-q['y']*2.2,.35,1);q['bola']=dob;Fb=F@np.stack([exp(np.array([-a,0,0])) for a in dob])
            a=np.einsum('fij,vj->fvi',F,V);b=np.einsum('fij,vj->fvi',Fb,V-bo)+np.einsum('fij,j->fi',F,bo)[:,None];su=a*(1-wb)+b*wb;q['su']=su;q['min']=su[:,:,1].min(1);q['Fb']=Fb
        T=n24/24;vz=c['v']*zanc
        for l,q in pie.items():
            fo=IX['foot_'+l];lev=np.maximum(q['y']-.012,0);cont=suave(np.clip(1-(q['y']+q['min']-q['min'][q['i0']])/.05,0,1),2)
            alt=q['y']+.0;suelo=-q['min'];y=np.maximum(alt+suelo[q['i0']],suelo);ap=(q['su'][:,:,1].min(1)+alt+suelo[q['i0']]<.012);y=np.where(ap,suelo,y);vw=(np.roll(q['z'],-1)-np.roll(q['z'],1))*n/T/2+c['v'];vu=np.clip((vw-.7)/1.2,0,1);y=np.maximum(y,suelo+.022*vu);y=np.maximum(suave(y,3),suelo);q['ap']=ap&(vw<.9)
            z=q['z']*zanc+o.get('atras',0);x=q['x']*o.get('ancho',.75)+(.03 if l=='l' else -.03)*o.get('sep',1);q['t']=np.stack([x,y,z],1)
        # caderas: tan altas como dejen las piernas
        hip={l:np.einsum('fij,j->fi',R[:,PEL]@RR0[PEL].T,RP[IX['thigh_'+l]]-RP[PEL]) for l in pie};L1=np.linalg.norm(RP[IX['calf_l']]-RP[IX['thigh_l']]);L2=np.linalg.norm(RP[IX['foot_l']]-RP[IX['calf_l']]);mx=(L1+L2)*.997
        P[:,PEL,1]=np.mean([SP[L+'UpLeg'][:,1]-SP[L+'Foot'][:,1].min()-pie[l]['min'][pie[l]['i0']]+RP[PEL,1]-RP[IX['thigh_'+l],1] for l,L in LAD.items()],0)+o.get('alto',0)
        for _ in range(o.get('sube',10)):
            d=max((np.linalg.norm(P[:,PEL]+hip[l]-pie[l]['t'],axis=1)-mx)[pie[l]['ap']&(pie[l]['bola']<.12)].max() for l in pie)
            if abs(d)<.001: break
            P[:,PEL,1]-=np.clip(d,-.004,.004)
        
        if o.get('estira',0):  # a mitad del apoyo la pierna casi se estira y el cuerpo sube, como en una persona
            r=np.full(n,9.)
            for l,q in pie.items():
                H=P[:,PEL]+hip[l]-q['t'];h=np.sqrt(np.maximum((mx*.985)**2-H[:,0]**2-H[:,2]**2,.01))+q['t'][:,1]-hip[l][:,1];w=q['ap']&(q['bola']<.12);r=np.where(w,np.minimum(r,h),r)
            ok=r<8;x=np.arange(n);r=np.interp(x,np.r_[x[ok]-n,x[ok],x[ok]+n],np.tile(r[ok],3));P[:,PEL,1]+=suave(o['estira']*np.maximum(r-P[:,PEL,1],0),4)
    L1=np.linalg.norm(RP[IX['calf_l']]-RP[IX['thigh_l']]);L2=np.linalg.norm(RP[IX['foot_l']]-RP[IX['calf_l']]);mx=(L1+L2)*.997
    # todo lo de arriba acompaña a la pelvis nueva
    for i in range(len(JT)):
        p=PA[i]
        if p>=0 and NOM[i]!='pelvis': P[:,i]=P[:,p]+np.einsum('fij,j->fi',R[:,p]@RR0[p].T,RP[i]-RP[p])
    for l,q in pie.items():
        th,ca,fo,ba=(IX[x+l] for x in('thigh_','calf_','foot_','ball_'));H=P[:,th];t=q['t'];d=t-H;r=np.linalg.norm(d,axis=1);rr=np.minimum(r,mx);u=d/r[:,None];t=H+u*rr[:,None];q['falta']=(r-rr).max()
        ch=np.clip((L1**2+rr**2-L2**2)/(2*L1*rr),-1,1);eje=np.einsum('fij,j->fi',q['H'],X);eje=eje*np.array([1,.5,.6]);fw=nz(np.cross(eje,-u)*-1);fw=np.where(((fw@Zz)<0)[:,None],-fw,fw);fw=nz(fw-(fw*u).sum(1,keepdims=True)*u);kn=H+u*(L1*ch)[:,None]+fw*(L1*np.sqrt(1-ch**2))[:,None]
        def marco(a,f): y=nz(a);x=nz(np.cross(f,y)*-1);return np.stack([x,y,np.cross(x,y)],-1)
        def fr(i,j_,a): f0=marco(RP[j_]-RP[i],Zz);return marco(a,fw)@f0.T
        R[:,th]=fr(th,ca,kn-H)@RR0[th];R[:,ca]=fr(ca,fo,t-kn)@RR0[ca];P[:,ca]=kn;P[:,fo]=t;R[:,fo]=q['F']@RR0[fo];R[:,ba]=q['Fb']@RR0[ba];P[:,ba]=t+np.einsum('fij,j->fi',q['F'],RP[ba]-RP[fo])
    if 'c' in o: return R,P,T,0
    # patinazo: cuanto se corre la suela apoyada respecto del piso, que va hacia atras a v
    for l,q in pie.items():
        rv=(np.roll(rz_,-1)-np.roll(rz_,1))*n/T/2 if (rz_:=q['z']*zanc) is not None else 0;pl=(abs(rv+vz)<.5)&q['ap']&(q['bola']<.12)&(np.roll(q['bola'],-1)<.12)&np.roll(q['ap'],-1);zt=P[:,IX['foot_'+l],2]+np.arange(n)*T/n*vz;d=np.roll(zt,-1)-zt;d[-1]+=T*vz;rz=q['z']+np.arange(n)*T/n*vz
        print('  ',bv,l,'v %.2f'%vz,'cuadros de pie plano',pl.sum(),'/',n,'patina %.2f m/s, deriva total %.3f m'%(abs(d[pl]).mean()*n/T,d[pl].sum()),'falta %.3f'%q['falta'],'cadera',round(P[:,PEL,1].min(),3),round(P[:,PEL,1].max(),3),'suela min %.3f'%(q['su'][:,:,1].min(1)+P[:,IX['foot_'+l],1]).min())
    return R,P,T,vz
# ---- el faldon se simula como hileras colgadas de la cintura que chocan con las piernas ----
def tela(R,P,T,v,vueltas=5,salto=False):
    n=len(R);H=1/240;m=max(1,round(T/n/H));h=T/n/m;Dp=R[:,PEL]@RR0[PEL].T;off=Q-RP[PEL]
    def en(A,t): i=int(t)%n;f=t-int(t);return A[i]*(1-f)+A[(i+1)%n]*f
    cap=[(IX['thigh_'+l],IX['calf_'+l],.112,.092) for l in'lr']+[(IX['calf_'+l],IX['foot_'+l],.096,.06) for l in'lr']
    def hueco(S):
        m_=9
        for a,b,ra,rb in cap:
            A,B=P[:,a][:,None,None],P[:,b][:,None,None];ab=B-A;q=S[:,:,1:];s=np.clip(((q-A)*ab).sum(-1)/(ab*ab).sum(-1),0,1);m_=min(m_,(np.linalg.norm(q-A-s[...,None]*ab,axis=-1)-(ra+(rb-ra)*s)).min())
        return m_
    def tieso(d): b=np.zeros_like(d);b[1:-1]=d[:-2]+d[2:]-2*d[1:-1];b[0]=d[1]-d[0];b[-1]=d[-2]-d[-1];return b*260
    p=None;sal=np.zeros((n,K,4,3));Lv=np.linalg.norm(Q[:,1:]-Q[:,:-1],axis=2);Lh=np.linalg.norm(Q[1:]-Q[:-1],axis=2);rig=np.array([0,120,60,30.]);mg=np.array([0,.012,.024,.026])
    pos=lambda t:np.einsum('ij,klj->kli',orto(en(Dp,t)),off)+en(P[:,PEL],t)
    p=pos(0);pv=np.zeros_like(p);gr=np.array([0,-9.8,0])
    for paso in range(n*m*vueltas):
        t=(paso+1)/m;met=pos(t);viento=np.array([0,0,-v]);u=(t%n-SALTO[0])/SALTO[1];vuela=salto and 0<=u<1;viento=np.array([0,-.9*(1-2*u),-v]) if vuela else viento;f=gr*(.75 if vuela else 1)+(met-p)*rig[None,:,None]+(viento-pv)*np.array([0,1.1,1.3,1.5])[None,:,None]*(.55+.09*np.linalg.norm(viento))-pv*1.8+tieso(p-met)
        q=p+pv*h+f*h*h;q[:,0]=met[:,0];toco=np.zeros(q.shape[:2],bool)
        for it in range(7):
            for l in range(1,4):
                d=q[:,l]-q[:,l-1];r=np.linalg.norm(d,axis=1,keepdims=True);q[:,l]=q[:,l-1]+d/r*Lv[:,l-1:l]
            d=q[1:]-q[:-1];r=np.linalg.norm(d,axis=2);c=np.where(r>Lh*1.04,r-Lh*1.04,np.where(r<Lh*.75,r-Lh*.75,0))/r;c[:,0]=0;c=c[...,None]*d*.45;q[:-1]+=c;q[1:]-=c
            for a,b,ra,rb in cap:
                A,B=en(P[:,a],t),en(P[:,b],t);ab=B-A;L2_=ab@ab;s=np.clip(((q-A)@ab)/L2_,0,1);c=A+s[...,None]*ab;d=q-c;r=np.linalg.norm(d,axis=2);ra_=ra+(rb-ra)*s+mg;mal=r<ra_;mal[:,0]=False
                # sale hacia afuera del cuerpo, no hacia el medio
                afu=nz(Q-np.array([0,0,0])*1.)*np.array([1,0,1]);dn=nz(d+.35*np.einsum('ij,klj->kli',orto(en(Dp,t)),afu)*ra_[...,None]);hon=np.minimum(ra_-r,.006)[...,None];q=np.where(mal[...,None],q+dn*hon,q);toco|=mal
        q[:,0]=met[:,0]
        nv=(q-p)/h;s=np.linalg.norm(nv,axis=2,keepdims=True);nv*=np.minimum(1,4/np.maximum(s,1e-6));nv=np.where(toco[...,None],pv*.5+np.clip(nv-pv*.5,-.8,.8),nv);pv=nv;p=q
        i=(paso+1)//m
        if (paso+1)%m==0 and paso>=n*m*(vueltas-1)-1: sal[i%n]=p
    print('   faldon: hueco minimo pierna %.3f'%hueco(sal),'vel max %.1f'%(abs(np.diff(sal,axis=0)).max()*n/T));sal=suave(sal,2)
    # se empareja a lo ancho lo que se aparto de la forma en reposo (no la posicion: eso la achicaria)
    rep=np.einsum('fij,klj->fkli',Dp,off)+P[:,PEL][:,None,None]
    def ancho(d): e=np.concatenate([d[:,:1],d,d[:,-1:]],1);return .25*e[:,:-2]+.5*e[:,1:-1]+.25*e[:,2:]
    d=sal-rep
    for _ in range(4): d=ancho(d)
    sal=rep+d
    # lo que todavia toca la pierna la empuja parejo: los vecinos y lo que cuelga abajo acompañan, asi no se hacen picos
    W_=np.exp(-((np.arange(K)[:,None]-np.arange(K)[None])/2.2)**2)
    for _ in range(14):
        E=np.zeros_like(sal)
        for a,b,ra,rb in cap:
            A,B=P[:,a][:,None,None],P[:,b][:,None,None];ab=B-A;s=np.clip(((sal-A)*ab).sum(-1)/(ab*ab).sum(-1),0,1);d=sal-A-s[...,None]*ab;r=np.linalg.norm(d,axis=-1);f=np.clip(ra+(rb-ra)*s+mg-r,0,.02);f[:,:,0]=0;v_=d/r[...,None]*f[...,None];E=np.where((f>np.linalg.norm(E,axis=-1))[...,None],v_,E)
        m_=np.linalg.norm(E,axis=-1)
        for l in(2,3): q=np.einsum('fkc->fkc',E[:,:,l-1])*.9;g_=np.linalg.norm(q,axis=-1)>m_[:,:,l];E[:,:,l]=np.where(g_[...,None],q,E[:,:,l]);m_=np.linalg.norm(E,axis=-1)
        cual=(W_[None,:,:,None]*m_[:,None]).argmax(2);F_=np.take_along_axis(E,cual[...,None],1)*np.take_along_axis(np.broadcast_to(W_[None,:,:,None],(n,K,K,4)),cual[:,:,None,:],2)[:,:,0][...,None]
        sal=sal+ancho(F_)*1.1;sal[:,:,1:]=.7*sal[:,:,1:]+.15*(np.roll(sal,1,0)+np.roll(sal,-1,0))[:,:,1:]
    print('      al final %.3f'%hueco(sal))
    out=np.zeros((n,K*3,3,3));Po=np.zeros((n,K*3,3));Rt=None
    for k in range(K):
        o=np.einsum('fij,j->fi',Dp,off[k,0])+P[:,PEL]
        for l in range(3):
            d=sal[:,k,l+1]-sal[:,k,l];r0=np.einsum('fij,j->fi',Dp,Q[k,l+1]-Q[k,l]);G_=entre(r0,d)@Dp;out[:,k*3+l]=G_;Po[:,k*3+l]=o;o=o+np.einsum('fij,j->fi',G_,Q[k,l+1]-Q[k,l])
    return out,Po
def cuat(R):
    q=np.zeros(R.shape[:-2]+(4,));m=R;t=np.trace(m,axis1=-2,axis2=-1);c=np.stack([1+2*m[...,0,0]-t,1+2*m[...,1,1]-t,1+2*m[...,2,2]-t,1+t],-1);k=c.argmax(-1);v=np.stack([np.stack([c[...,0],m[...,0,1]+m[...,1,0],m[...,0,2]+m[...,2,0],m[...,2,1]-m[...,1,2]],-1),np.stack([m[...,0,1]+m[...,1,0],c[...,1],m[...,1,2]+m[...,2,1],m[...,0,2]-m[...,2,0]],-1),np.stack([m[...,0,2]+m[...,2,0],m[...,1,2]+m[...,2,1],c[...,2],m[...,1,0]-m[...,0,1]],-1),np.stack([m[...,2,1]-m[...,1,2],m[...,0,2]-m[...,2,0],m[...,1,0]-m[...,0,1],c[...,3]],-1)],-2)
    return nz(np.take_along_axis(v,k[...,None,None],-2)[...,0,:])
def endereza(R,P,esp,cab,junta=None):
    # la espalda y la cabeza, menos echadas para adelante; y los pies, mas juntos (junta = cuanto queda de la separacion)
    R,P=R.copy(),P.copy();n=len(R);D={h:exp(np.array([-np.radians(a),0,0])) for h,a in(('spine_01',esp*.4),('spine_02',esp*.7),('spine_03',esp),('neck_01',esp+cab*.5),('head',esp+cab))};R0,P0=R.copy(),P.copy();G_=[np.eye(3)]*len(JT)
    for i in range(len(JT)):
        p=PA[i];
        if p<0: continue
        G_[i]=D.get(NOM[i],G_[p]);R[:,i]=G_[i]@R0[:,i];P[:,i]=P[:,p]+np.einsum('fij,fj->fi',R[:,p]@np.swapaxes(R0[:,p],1,2),P0[:,i]-P0[:,p])
    if junta is None: return R,P
    T_={};L1=np.linalg.norm(RP[IX['calf_l']]-RP[IX['thigh_l']]);L2=np.linalg.norm(RP[IX['foot_l']]-RP[IX['calf_l']]);mx=(L1+L2)*.994;c=(P0[:,IX['foot_l']]+P0[:,IX['foot_r']])/2
    for l in'lr': t=P0[:,IX['foot_'+l]].copy();t[:,2]=c[:,2]+(t[:,2]-c[:,2])*junta;t[:,0]=c[:,0]+(t[:,0]-c[:,0])*.8;T_[l]=t
    med=lambda a:a-P0[:,PEL]*[1,0,1]
    dz=c-P0[:,PEL];P[:,:]+=(np.array([1,0,1])*dz*.85)[:,None]
    sub=np.min([np.sqrt(mx**2-((P[:,IX['thigh_'+l]]-T_[l])[:,[0,2]]**2).sum(1))+T_[l][:,1]-P[:,IX['thigh_'+l],1] for l in'lr']);P[:,:,1]+=sub-.004
    for l in'lr':
        th,ca,fo,ba=(IX[x+l] for x in('thigh_','calf_','foot_','ball_'));H=P[:,th];t=T_[l];d=t-H;rr=np.minimum(np.linalg.norm(d,axis=1),mx);u=nz(d);ch=np.clip((L1**2+rr**2-L2**2)/(2*L1*rr),-1,1);fw=np.einsum('fij,j->fi',R0[:,fo]@RR0[fo].T,Zz)*[1,0,1];fw=nz(fw-(fw*u).sum(1,keepdims=True)*u);kn=H+u*(L1*ch)[:,None]+fw*(L1*np.sqrt(1-ch**2))[:,None]
        def marco(a,f): y=nz(a);x=nz(np.cross(f,y)*-1);return np.stack([x,y,np.cross(x,y)],-1)
        R[:,th]=marco(kn-H,fw)@marco(RP[ca]-RP[th],Zz).T@RR0[th];R[:,ca]=marco(t-kn,fw)@marco(RP[fo]-RP[ca],Zz).T@RR0[ca];P[:,ca]=kn;dp=t-P0[:,fo];P[:,fo]=t;P[:,ba]=P0[:,ba]+dp;R[:,fo]=R0[:,fo];R[:,ba]=R0[:,ba]
    return R,P
CLIPS={};VEL={}
for nom,kw in PASOS.items() if (PASOS:=dict(Walk_Loop=dict(bv='08_08',n24=22,estira=.6),Jog_Fwd_Loop=dict(bv='35_20',n24=18,brazo=9),Sprint_Loop=dict(bv='16_46',n24=16,brazo=9,zanc=1.06))) else 0: R,P,T,v=marcha(**kw);CLIPS[nom]=(R,P,T,v);VEL[nom]=round(v,2)
CAP=dict(Jump_Loop=dict(cap=('13_41',179,246,.19,.62)),Jump_Run_Loop=dict(cap=('49_05',41,111,.12,.3),corre=True,brazo=9))
for nom,kw in CAP.items(): bv,*q=kw.pop('cap');R,P,T,v=marcha(bv,0,c=tramo(BV+bv+'.bvh',*q),**kw);CLIPS[nom]=(R,P,T,2.2 if kw.get('corre') else 0)
# el que salto para la camara abria los brazos como un bailarin: se lo lleva hacia los brazos del que corre, con la misma pierna adelante
R,P,T,v=CLIPS['Jump_Run_Loop'];Rc,Pc=CLIPS['Sprint_Loop'][:2];z=lambda Q,f:Q[f,IX['foot_l'],2]-Q[f,IX['foot_r'],2];mit=SALTO[0]+SALTO[1]//2;i=max(range(len(Rc)),key=lambda f:z(Pc,f)*np.sign(z(P,mit)));R0=R.copy();print('   adelante va la', 'izquierda' if z(P,mit)>0 else 'derecha','al caer apoya la','izquierda' if P[sum(SALTO[:2]),IX['foot_l'],1]<P[sum(SALTO[:2]),IX['foot_r'],1] else 'derecha')
for q in range(len(JT)):
    if q in BR: p_=PA[q];a=Rc[i,p_].T@Rc[i,q];R[:,q]=R[:,p_]@np.stack([a@exp(.4*log(orto(a.T@R0[f,p_].T@R0[f,q]))) for f in range(len(R))]) if re.match('upperarm|lowerarm',NOM[q]) else R[:,p_]@(R0[:,p_].swapaxes(1,2)@R0[:,q]);P[:,q]=P[:,p_]+np.einsum('fij,j->fi',R[:,p_]@RR0[p_].T,RP[q]-RP[p_])
for nom in('Idle_Loop','Idle_Talking_Loop'): R,P,T=quieta(nom);CLIPS[nom]=(*endereza(R,P,5,11,.38),T,0)
print('velocidades',VEL)
# ---- se escribe todo ----
j['animations']=[]
for k in range(K):
    for l in range(3): N.append(dict(name=f'faldon_{k}_{l}',translation=(RR0[PEL].T@(Q[k,0]-RP[PEL]) if l==0 else Q[k,l]-Q[k,l-1]).tolist(),**({'rotation':cuat(RR0[PEL].T).tolist()} if l==0 else {})));JT.append(len(N)-1);(N[JT[PEL]] if l==0 else N[JT[-2]]).setdefault('children',[]).append(JT[-1])
FAL=np.tile(np.eye(4),(K*3,1,1));FAL[:,:3,3]=Q[:,:3].reshape(-1,3);RWt=np.concatenate([RW,FAL]);sk['joints']=JT
sk['inverseBindMatrices']=g.pon(np.linalg.inv(RWt).transpose(0,2,1).reshape(-1,16),'MAT4');PAt=PA+[PEL if l==0 else nb+k*3+l-1 for k in range(K) for l in range(3)]
for nom,(R,P,T,v) in CLIPS.items():
    fR,fP=tela(R,P,T,v,5 if v else 3,'Jump' in nom);Rt=np.concatenate([R,fR],1);n=len(R);per=np.r_[np.arange(n),0];ti=g.pon((np.arange(n+1)*T/n)[:,None],'SCALAR');a=dict(name=nom,channels=[],samplers=[])
    def canal(i,cam,d,tp): a['samplers'].append(dict(input=ti,output=g.pon(d,tp)));a['channels'].append(dict(sampler=len(a['samplers'])-1,target=dict(node=JT[i],path=cam)))
    for i in range(len(JT)):
        q=cuat(np.swapaxes(Rt[:,PAt[i]],1,2)@Rt[:,i] if PAt[i]>=0 else Rt[:,i])[per]
        for f in range(1,n+1):
            if (q[f]*q[f-1]).sum()<0: q[f]*=-1
        canal(i,'rotation',q,'VEC4')
    canal(PEL,'translation',np.einsum('fji,fj->fi',R[:,0],P[:,PEL]-P[:,0])[per],'VEC3');j['animations'].append(a)
def normales(p,ix,inv):
    u=np.arange(inv.max()+1);f=np.cross(p[ix[:,1]]-p[ix[:,0]],p[ix[:,2]]-p[ix[:,0]]);S_=np.zeros((len(u),3))
    for c in range(3): np.add.at(S_,inv[ix[:,c]],f)
    return nz(S_+1e-12)[inv]
for q in('sim','abajo'): m=ME[q];m['nor']=normales(m['pos'],m['ix'],m['id'])
for m in ME.values():
    W=m['W'];o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True);o=np.where(w>0,o,0);a=m['p']['attributes'];a['POSITION']=g.pon(m['pos'],'VEC3',target=34962);a['NORMAL']=g.pon(nz(m['nor']),'VEC3',target=34962);a['WEIGHTS_0']=g.pon(w,'VEC4',target=34962);a['JOINTS_0']=g.pon(o,'VEC4',np.uint8,34962);m['p']['indices']=g.pon(m['ix'],'SCALAR',np.uint32,34963)
j['meshes']=[x for x in j['meshes']];vac={q for q,m in ME.items() if not len(m['ix'])}
for n in N:
    if 'mesh' in n and j['meshes'][n['mesh']]['name'] in vac: del n['mesh'];n.pop('skin',None);n['name']+='_nada'
g.guarda(SAL)
