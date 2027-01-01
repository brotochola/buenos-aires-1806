# Como camina la gente de la plaza: cada uno a su manera, copiado de capturas de personas reales (capturas/*.bvh, base de datos de Carnegie Mellon, uso libre).
# Lleva cada captura al cuerpo que la usa: misma postura, piernas del largo que corresponde, y la velocidad que sale de eso. El pie apoyado queda clavado al piso.
# Uso: python blender/gente/paso/multitud.py          (lee mundo/vida/*.glb y escribe mundo/vida/pasos.bin, que abre pasos.js)
import sys,os,re,json;AQUI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQUI)
from glb import *;from marcha import *
RAIZ=sys.argv[1] if len(sys.argv)>1 else os.path.join(AQUI,'..','..','..','mundo','vida');CAP=os.path.join(AQUI,'capturas','');FPS=24
# quien camina como quien. erguido: grados que se echa el pecho hacia atras; brazo: grados que se abren los brazos, para no atravesar la ropa; ancho: cuanto se separan los pies
QUIEN={
 'hombre': dict(Walk_Loop=dict(bv='08_04',zanc=.92,brazo=13),Walk_Formal_Loop=dict(bv='07_06',zanc=.86,brazo=13)),
 'paisano':dict(Walk_Loop=dict(bv='12_01',erguido=-3,brazo=11),Walk_Formal_Loop=dict(bv='07_04',brazo=11)),
 'negro':  dict(Walk_Loop=dict(bv='02_01',zanc=.9,brazo=10),Walk_Formal_Loop=dict(bv='16_15',brazo=10),Walk_Farol=dict(bv='16_15',farol=True,brazo=10)),
 'senor':  dict(Walk_Loop=dict(bv='49_01',erguido=3),Walk_Formal_Loop=dict(bv='10_04',erguido=3,zanc=.9)),
 'negra':  dict(Walk_Loop=dict(bv='05_01',brazo=10),Walk_Formal_Loop=dict(bv='82_08',brazo=10)),
 'mujer':  dict(Walk_Loop=dict(bv='69_02',brazo=10),Walk_Formal_Loop=dict(bv='06_01',brazo=10)),
 'senora': dict(Walk_Loop=dict(bv='32_01',erguido=2,brazo=10),Walk_Formal_Loop=dict(bv='69_01',erguido=2,brazo=10)),
}
A=lambda g:exp(np.array([np.radians(g),0,0]))
def busca(m,lo=.8,hi=1.7):  # el ciclo que mejor cierra: la postura y la velocidad del final son las del principio
    P=m['P'];J=['LeftFoot','RightFoot','LeftLeg','RightLeg','LeftHand','RightHand','Head','LeftForeArm','RightForeArm'];k=.902/largo(m);dt=m['dt'];s=max(1,round(1/60/dt));h=P['Hips'][::s]*k;dt*=s;F=len(h);rel=np.stack([P[j][::s]*k-h for j in J],1)
    d=np.gradient(h,axis=0);g=-np.unwrap(np.arctan2(suave(d[:,0],12),suave(d[:,2],12)));c,sn=np.cos(g)[:,None],np.sin(g)[:,None];r=rel.copy();r[...,0]=c*rel[...,0]+sn*rel[...,2];r[...,2]=-sn*rel[...,0]+c*rel[...,2];vel=np.gradient(r,axis=0)/dt*.1;mejor=(99,)
    for L in range(int(lo/dt),min(int(hi/dt),F-14)):
        a=np.arange(6,F-L-6);e=((r[a]-r[a+L])**2).sum((1,2))+((vel[a]-vel[a+L])**2).sum((1,2));D=h[a+L]-h[a];v=np.hypot(D[:,0],D[:,2])/(L*dt);e=e+np.where((v<.45)|(v>1.8),9,0)+np.abs(g[a]-g[a+L])*.3;i=e.argmin()
        if e[i]<mejor[0]: mejor=(e[i],a[i]*s,L*s)
    return mejor
largo=lambda m:np.linalg.norm(m['rest']['LeftLeg']-m['rest']['LeftUpLeg'])+np.linalg.norm(m['rest']['LeftFoot']-m['rest']['LeftLeg'])
def corta(m,a,L,n,pierna):  # el ciclo, derecho hacia +z, con la pierna del cuerpo que lo va a usar, y repartido lo que no cierra
    P,R=m['P'],m['R'];h=P['Hips'];d=h[a+L]-h[a];d[1]=0;g=-np.arctan2(d[0],d[2]);c,s=np.cos(g),np.sin(g);Q=np.array([[c,0,s],[0,1,0],[-s,0,c]]);k=pierna/largo(m);t=a+np.arange(n)*L/n;i=t.astype(int);f=(t-i)[:,None];u=(np.arange(n)/n)[:,None];cen=h[a]*[1,0,1];PP={};RR={}
    for q in HS: z=P[q][i]*(1-f)+P[q][i+1]*f;PP[q]=((z-cen-u*(P[q][a+L]-P[q][a]))@Q.T)*k;r=R[q];r0=r[i];RR[q]=Q@r0@exp(f*log(np.swapaxes(r0,1,2)@r[i+1]))@exp(-u*log(r[a].T@r[a+L]))
    o=np.array([PP['Hips'][:,0].mean(),0,PP['Hips'][:,2].mean()]);PP={q:X_-o for q,X_ in PP.items()};i0=int(np.argmax(PP['LeftFoot'][:,2]-PP['Hips'][:,2]));return {q:np.roll(X_,-i0,0) for q,X_ in PP.items()},{q:np.roll(X_,-i0,0) for q,X_ in RR.items()},np.hypot(d[0],d[2])*k
class Cuerpo:
    def __init__(s,q):
        g=s.g=G(os.path.join(RAIZ,q+'.glb'));j=g.j;s.N=N=j['nodes'];pad={c:i for i,n in enumerate(N) for c in n.get('children',[])};sk=j['skins'][0];JT=s.JT=list(sk['joints']);s.NOM=[N[b]['name'] for b in JT];s.IX={n:i for i,n in enumerate(s.NOM)};s.PA=[JT.index(pad[b]) if pad.get(b) in JT else -1 for b in JT];W=np.zeros((len(JT),4,4))
        for i,b in enumerate(JT): W[i]=(W[s.PA[i]] if s.PA[i]>=0 else np.eye(4))@s.loc(N[b])
        s.RP=W[:,:3,3];s.RR=W[:,:3,:3];I=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);T=W[1]@I[1];s.suela={}
        for l in'lr': # los puntos de abajo del pie: del calzado, o de la piel si va descalzo
            fo,ba=s.IX['foot_'+l],s.IX['ball_'+l];V=[];B=[]
            for nom in('botas','piel'):
                m=next((m for m in j['meshes'] if m['name']==nom),None)
                if m is None: continue
                a=m['primitives'][0]['attributes'];P=g.acc(a['POSITION'])@T[:3,:3].T+T[:3,3];w=g.acc(a['WEIGHTS_0']).astype(float);w/=w.sum(1,keepdims=True);o=g.acc(a['JOINTS_0'],False).astype(int);f,b=((w*(o==x)).sum(1) for x in(fo,ba));z=(f+b>.9)&(P[:,1]<.035);V.append(P[z]-s.RP[fo]);B.append(b[z]);
                if z.sum()>8: break
            s.suela[l]=(np.concatenate(V),np.concatenate(B)[:,None])
        s.L1=np.linalg.norm(s.RP[s.IX['calf_l']]-s.RP[s.IX['thigh_l']]);s.L2=np.linalg.norm(s.RP[s.IX['foot_l']]-s.RP[s.IX['calf_l']]);s.pierna=s.L1+s.L2
    def loc(s,n): M=np.eye(4);M[:3,:3]=qm(n.get('rotation',[0,0,0,1]));M[:3,3]=n.get('translation',[0,0,0]);return M
    def vieja(s,nom,cual):  # cuanto gira un hueso respecto de su padre, en promedio, en una animacion de antes
        a=next(a for a in s.g.j['animations'] if a['name']==nom);c=next(c for c in a['channels'] if c['target']['node']==s.JT[s.IX[cual]] and c['target']['path']=='rotation');q=s.g.acc(a['samplers'][c['sampler']]['output']);q=q*np.where((q@q[0])<0,-1,1)[:,None];return qm(nz(q.mean(0)))
    def camina(s,bv,zanc=1.,brazo=7,erguido=0,ancho=.8,farol=False):
        m=lee(CAP+bv+'.bvh');e,a,L=busca(m);IX,RP,RR,PA=s.IX,s.RP,s.RR,s.PA
        # con piernas mas cortas el paso es mas corto y mas seguido, como un pendulo; y un paso mas corto tambien es mas seguido
        T=L*m['dt']*np.sqrt(s.pierna/.90)*zanc**.5;n24=round(T*FPS);n=n24*2;T=n24/FPS;SP,SR,va=corta(m,a,L,n,s.pierna);v=va*zanc/T;J=len(s.JT);R=np.zeros((n,J,3,3));P=np.zeros((n,J,3));R[:]=RR;P[:]=RP;PEL=IX['pelvis']
        D={};incl={}
        for h,b in(('pelvis','Hips'),('spine_01','LowerBack'),('spine_02','Spine'),('spine_03','Spine1'),('neck_01','Neck'),('head','Head')):
            r=SR[b];M=orto(r.mean(0));y=M@Y;p_=np.degrees(np.arctan2(y[2],y[1]));l_=np.degrees(np.arctan2(y[0],y[1]));z=M@Zz;g=np.degrees(np.arctan2(z[0],z[2]));incl[h]=p_;quiere={'pelvis':0,'spine_01':1-erguido*.4,'spine_02':2-erguido*.7,'spine_03':2-erguido,'neck_01':4-erguido*.5,'head':0}[h]  # se guarda el movimiento y se corrige el promedio: los marcadores de cada captura estaban puestos distinto
            D[h]=exp(np.array([0,0,np.radians(l_)]))@exp(np.array([0,-np.radians(g),0]))@A(quiere-p_)@r
        hm=orto(D['head'].mean(0));D['head']=exp(.5*log(D['head']@hm.T));D['neck_01']=D['spine_03']@exp(.5*log(np.swapaxes(D['spine_03'],1,2)@D['head']))
        for i,h in enumerate(s.NOM):
            p=PA[i]
            if p<0: continue
            P[:,i]=P[:,p]+np.einsum('fij,j->fi',R[:,p]@RR[p].T,RP[i]-RP[p]);l=h[-1];Lx={'l':'Left','r':'Right'}.get(l);sg=1 if l=='l' else -1;q=h[:-2]
            if h in D: R[:,i]=D[h]@RR[i]
            elif farol and l=='r' and q in('clavicle','upperarm','lowerarm','hand'): R[:,i]=R[:,p]@s.vieja('Walk_Farol',h)
            elif q=='clavicle': x=log(np.swapaxes(D['spine_03'],1,2)@SR[Lx+'Shoulder']);R[:,i]=D['spine_03']@exp(.6*(x-x.mean(0)))@RR[p]@s.vieja('Walk_Loop',h)  # el hombro, echado para atras como en las animaciones de siempre: si no, la espalda del saco se arruga
            elif q in('upperarm','lowerarm'):
                R[:,i]=exp(np.array([0,0,sg*np.radians(brazo if q=='upperarm' else brazo*.6)]))@SR[Lx+{'upperarm':'Arm','lowerarm':'ForeArm'}[q]]@entre(RP[IX[{'upperarm':'lowerarm_','lowerarm':'hand_'}[q]+l]]-RP[i],np.array([sg,0,0.]))@RR[i]
                if q=='upperarm': e=nz(RP[IX['lowerarm_'+l]]-RP[i]);C_=D['spine_03'];M=np.swapaxes(C_,1,2)@R[:,i]@RR[i].T;S_=np.stack([entre(e,x@e) for x in M]);g_=log(np.swapaxes(S_,1,2)@M)@e;R[:,i]=C_@S_@exp(.33*g_[:,None]*e)@RR[i]  # el brazo gira sobre si mismo un tercio de lo que giro en la captura: el resto queda en el antebrazo, y la manga no se retuerce en el hombro
            elif q=='hand': R[:,i]=R[:,p]@s.vieja('Idle_Loop',h)
            else: R[:,i]=R[:,p]@(RR[p].T@RR[i])
        P[:,PEL]=SP['Hips']*[1,0,1]+[0,RP[PEL,1],0]
        # ---- las piernas: el tobillo va donde lo llevo la captura, y la rodilla se calcula
        pie={}
        for l,Lx in(('l','Left'),('r','Right')):
            F=SR[Lx+'Foot'];t=SP[Lx+'Foot'];z=t[:,2]*zanc;V,wb=s.suela[l];bo=RP[IX['ball_'+l]]-RP[IX['foot_'+l]];vz=(np.roll(z,-1)-np.roll(z,1))*n/T/2;alto=t[:,1]-t[:,1].min();ap=(vz<-v*.72)&(alto<.05);cen=np.where(ap)[0];i0=min(cen,key=lambda i:abs(z[i]-.04));fr=F@Zz;yaw=np.degrees(np.arctan2(fr[i0,0],fr[i0,2]))
            F=F@F[i0].T@exp(np.array([0,np.radians(np.clip(yaw*.7+(3 if l=='l' else -3),-14,14)),0]));pit=np.arcsin(np.clip(-(F@Zz)[:,1],-1,1));dob=np.clip(pit,0,np.radians(38))*np.clip(1-alto*2.2,.35,1);Fb=F@np.stack([exp(np.array([-x,0,0])) for x in dob])
            su=np.einsum('fij,vj->fvi',F,V)*(1-wb)+(np.einsum('fij,vj->fvi',Fb,V-bo)+np.einsum('fij,j->fi',F,bo)[:,None])*wb;bajo=-su[:,:,1].min(1)  # a que altura va el tobillo para que la suela toque
            y=np.maximum(alto+bajo[i0],bajo);ap=su[:,:,1].min(1)+alto+bajo[i0]<.012;y=np.where(ap,bajo,y);vu=np.clip((vz+v-.5)/1.,0,1);y=np.maximum(y,bajo+.018*vu);y=np.maximum(suave(y,3),bajo);ap&=(vz+v<.6)
            # clavada: desde que la suela apoya hasta que despega la punta, la bola del pie va para atras exactamente a la velocidad del cuerpo. Lo que se corrio se reparte en el vuelo
            bz=z+(F@bo)[:,2];bx=t[:,0]+(F@bo)[:,0];vb=(np.roll(bz,-1)-np.roll(bz,1))*n/T/2+v;punta=y+(F@bo)[:,1];pl=(punta<punta.min()+.02)&(vb<.55);ini=i0;fin=i0
            while pl[(ini-1)%n] and i0-ini<n//2: ini-=1
            while pl[(fin+1)%n] and fin-i0<n//2: fin+=1
            k=np.arange(ini,ini+n)%n;m_=fin-ini+1;w=np.linspace(0,1,n-m_+1)[1:];w=w*w*(3-2*w);x=np.arange(n);tx=t[:,0].copy();z=z.copy();apoya=np.zeros(n,bool);apoya[k[:m_]]=True
            for val,pt in((z,bz[k]+x*v*T/n),(tx,bx[k])): er=np.zeros(n);er[:m_]=np.median(pt[:m_])-pt[:m_];er[m_:]=er[m_-1]*(1-w)+er[0]*w;val[k]+=er
            pie[l]=dict(F=F,Fb=Fb,H=SR[Lx+'UpLeg'],ap=ap,dob=dob,bajo=bajo,i0=i0,t=np.stack([tx*ancho+(.018 if l=='l' else -.018),y,z],1),su=su,apoya=apoya,bo=bo)
        cad={l:np.einsum('fij,j->fi',R[:,PEL]@RR[PEL].T,RP[IX['thigh_'+l]]-RP[PEL]) for l in pie};mx=s.pierna*.997
        P[:,PEL,1]=np.mean([SP[Lx+'UpLeg'][:,1]-SP[Lx+'Foot'][:,1].min()+pie[l]['bajo'][pie[l]['i0']]+RP[PEL,1]-RP[IX['thigh_'+l],1] for l,Lx in(('l','Left'),('r','Right'))],0)
        for _ in range(40):  # la cadera, tan alta como dejen las piernas apoyadas
            d=max((np.linalg.norm(P[:,PEL]+cad[l]-pie[l]['t'],axis=1)-mx)[pie[l]['ap']&(pie[l]['dob']<.12)].max() for l in pie)
            if abs(d)<.001: break
            P[:,PEL,1]-=np.clip(d,-.004,.004)
        r=np.full(n,9.)
        for l,q in pie.items(): H=P[:,PEL]+cad[l]-q['t'];h=np.sqrt(np.maximum((mx*.985)**2-H[:,0]**2-H[:,2]**2,.01))+q['t'][:,1]-cad[l][:,1];r=np.where(q['ap']&(q['dob']<.12),np.minimum(r,h),r)
        ok=r<8;x=np.arange(n);r=np.interp(x,np.r_[x[ok]-n,x[ok],x[ok]+n],np.tile(r[ok],3));P[:,PEL,1]+=suave(.55*np.maximum(r-P[:,PEL,1],0),4)  # a mitad del apoyo la pierna casi se estira
        for i in range(J):
            p=PA[i]
            if p>=0 and i!=PEL: P[:,i]=P[:,p]+np.einsum('fij,j->fi',R[:,p]@RR[p].T,RP[i]-RP[p])
        falta=0
        for l,q in pie.items():
            th,ca,fo,ba=(IX[x+l] for x in('thigh_','calf_','foot_','ball_'));L1,L2=s.L1,s.L2;H=P[:,th];d=q['t']-H;r=np.linalg.norm(d,axis=1);rr=np.minimum(r,mx);falta=max(falta,(r-rr).max());u=d/r[:,None];t=H+u*rr[:,None];ch=np.clip((L1**2+rr**2-L2**2)/(2*L1*rr),-1,1);eje=np.einsum('fij,j->fi',q['H'],X)*np.array([1,.5,.6]);fw=np.cross(u,eje)*-1;fw=np.where(((fw@Zz)<0)[:,None],-fw,fw);fw=nz(fw-(fw*u).sum(1,keepdims=True)*u);kn=H+u*(L1*ch)[:,None]+fw*(L1*np.sqrt(1-ch**2))[:,None]
            def marco(a,f): y=nz(a);x=nz(np.cross(y,f));return np.stack([x,y,np.cross(x,y)],-1)
            R[:,th]=marco(kn-H,fw)@marco(RP[ca]-RP[th],Zz).T@RR[th];R[:,ca]=marco(t-kn,fw)@marco(RP[fo]-RP[ca],Zz).T@RR[ca];P[:,ca]=kn;P[:,fo]=t;R[:,fo]=q['F']@RR[fo];R[:,ba]=q['Fb']@RR[ba];P[:,ba]=t+np.einsum('fij,j->fi',q['F'],RP[ba]-RP[fo])
        pat=[]
        for l,q in pie.items(): zt=P[:,IX['ball_'+l],2]+np.arange(n)*T/n*v;d=np.diff(np.r_[zt,zt[0]+T*v]);pl=q['apoya']&np.roll(q['apoya'],-1);pat.append(np.abs(d[pl]).max()*n/T*100 if pl.any() else -1)
        print(f"   {bv} ciclo {T:.2f} s, zancada {v*T:.2f} m, {v:.2f} m/s; patina {max(pat):.1f} cm/s; apoya {'/'.join(str(round(q['apoya'].mean()*100)) for q in pie.values())} %; falta pierna {falta*100:.1f} cm; cadera {np.ptp(P[:,PEL,1])*100:.1f} cm; suela {min((q['su'][:,:,1].min(1)+P[:,IX['foot_'+l],1]).min() for l,q in pie.items())*100:.1f} cm; venia inclinado "+' '.join(f'{h[:3]}{x:.0f}' for h,x in incl.items()))
        return R[::2],P[::2],T,v
def cuat(R):
    m=R;t=np.trace(m,axis1=-2,axis2=-1);c=np.stack([1+2*m[...,0,0]-t,1+2*m[...,1,1]-t,1+2*m[...,2,2]-t,1+t],-1);k=c.argmax(-1);v=np.stack([np.stack([c[...,0],m[...,0,1]+m[...,1,0],m[...,0,2]+m[...,2,0],m[...,2,1]-m[...,1,2]],-1),np.stack([m[...,0,1]+m[...,1,0],c[...,1],m[...,1,2]+m[...,2,1],m[...,0,2]-m[...,2,0]],-1),np.stack([m[...,0,2]+m[...,2,0],m[...,1,2]+m[...,2,1],c[...,2],m[...,1,0]-m[...,0,1]],-1),np.stack([m[...,2,1]-m[...,1,2],m[...,0,2]-m[...,2,0],m[...,1,0]-m[...,0,1],c[...,3]],-1)],-2);return nz(np.take_along_axis(v,k[...,None,None],-2)[...,0,:])
HUESOS=['pelvis','spine_01','spine_02','spine_03','neck_01','head']+[h+l for l in('_l','_r') for h in('clavicle','upperarm','lowerarm','hand','thigh','calf','foot','ball')]
if __name__=='__main__':
    tabla={'huesos':HUESOS,'pasos':{}};datos=[];o=0;solo=sys.argv[2:] 
    for q,C in QUIEN.items():
        if solo and q not in solo: continue
        c=Cuerpo(q);print(q,'pierna %.2f'%c.pierna);tabla['pasos'][q]={}
        for nom,kw in C.items():
            R,P,T,v=c.camina(**kw);f=len(R);Q=np.stack([cuat(np.swapaxes(R[:,c.PA[i]],1,2)@R[:,i]) for i in(c.IX[h] for h in HUESOS)],1)
            for k in range(1,f): Q[k]*=np.where((Q[k]*Q[k-1]).sum(-1,keepdims=True)<0,-1,1)
            pel=np.einsum('fji,fj->fi',R[:,0],P[:,c.IX['pelvis']]-P[:,0]);tabla['pasos'][q][nom]=dict(n=f,v=round(float(v),3),o=o);b=np.concatenate([np.round(Q.reshape(-1)*32767),np.round(pel.reshape(-1)*16384)]).astype('<i2');datos.append(b);o+=len(b)
    t=json.dumps(tabla,separators=(',',':')).encode();t+=b' '*(-len(t)%4);b=np.concatenate(datos).tobytes();sal=os.path.join(RAIZ,'pasos.bin');open(sal,'wb').write(struct.pack('<I',len(t))+t+b);print('pasos.bin',round((4+len(t)+len(b))/1024),'KB')
