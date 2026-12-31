from PIL import Image
import numpy as np, json, os, sys
R=os.path.dirname(os.path.abspath(__file__))+'/'; O=R+'../../recursos/tex/'; inf={}
# nombre corto: (asset, metros que cubre, relieve en metros)
T={'revoque':('clay_plaster',2.2,.02),'cal':('white_rough_plaster',2.0,.012),'roto':('damaged_plaster',2.6,.03),'ladrillo':('medieval_red_brick',2.0,.03),'muro':('castle_brick_02_red',2.6,.05),'teja':('clay_roof_tiles_02',2.4,.08),'baldosa':('square_brick_floor',1.8,.012),'vereda':('worn_brick_floor',1.6,.02),'tierra':('brown_mud',1.3,.02),'terron':('brown_mud_dry',1.3,.035),'piedra':('cobblestone_floor_04',2.6,.06),'pasto':('sparse_grass',2.0,.04),'tabla':('old_planks_02',1.6,.012),'losa':('grassy_cobblestone',2.6,.03)}
# huella_n la hace pisadas.py. Para rehacer solo algunas: python empaquetar.py tierra terron
PAREJA={'tierra','terron'}   # a las que se repiten por hectareas se les saca lo grande (manchas de mas de unos 15 cm): eso es lo que delata la repeticion, y lo pone el juego con ruido
# suelas de goma en el relieve de la foto: se tapan con tierra de otro lado de la misma foto. [x0, y0, x1, y1, de donde: dx, dy], en puntos de 1024
TAPA={'tierra':[(118,85,265,262,0,440),(262,55,472,256,500,205),(498,25,765,252,260,540),(885,118,1030,232,-780,450)]}
def tapa(a,L):
    a=a.astype(float); o=a.copy(); y,x=np.mgrid[0:1024,0:1024]
    for x0,y0,x1,y1,dx,dy in L:
        w=np.clip(np.minimum(np.minimum(x-x0,x1-x),np.minimum(y-y0,y1-y))/22,0,1); w=w*w*(3-2*w); w=w[...,None] if a.ndim==3 else w; a=a*(1-w)+np.roll(o,(-dy,-dx),(0,1))*w
    return np.clip(a+.5,0,255).astype(np.uint8)
def grande(a,s=60):          # lo borroso de una foto, dando la vuelta en los bordes
    y,x=np.fft.fftfreq(a.shape[0])[:,None],np.fft.rfftfreq(a.shape[1])[None]; return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*(np.pi*s)**2*(x*x+y*y)),a.shape)
for k,(a,m,rel) in T.items():
    if len(sys.argv)>1 and k not in sys.argv[1:]: continue
    d=Image.open(R+a+'_diff.jpg').convert('RGB').resize((1024,1024)); n=np.asarray(Image.open(R+a+'_nor_gl.jpg').convert('RGB').resize((1024,1024)))
    try: h=np.asarray(Image.open(R+a+'_disp.jpg').convert('L').resize((1024,1024))).astype(float)
    except Exception: h=np.full((1024,1024),128.)
    if k in TAPA: d=Image.fromarray(tapa(np.asarray(d),TAPA[k])); n=tapa(n,TAPA[k]); h=tapa(h,TAPA[k]).astype(float)
    if k in PAREJA:
        l=(np.asarray(d)/255.)**2.2; lu=l.mean(2); l*=(lu.mean()/grande(lu))[...,None]; d=Image.fromarray((np.clip(l,0,1)**(1/2.2)*255+.5).astype(np.uint8)); h=h-grande(h)
    lo,hi=np.percentile(h,1),np.percentile(h,99); h=np.clip((h-lo)/max(hi-lo,1)*255,0,255).astype(np.uint8)
    B=np.dstack([n[...,0],n[...,1],h]); d.save(O+k+'_c.jpg',quality=86); Image.fromarray(B).save(O+k+'_n.jpg',quality=90,subsampling=0)
    c=(np.asarray(d)/255.)**2.2; r=np.asarray(Image.open(R+a+'_rough.jpg').convert('L')).mean()/255 if os.path.exists(R+a+'_rough.jpg') else .9
    inf[k]=dict(m=m,rel=rel,prom=[round(float(x),4) for x in c.reshape(-1,3).mean(0)],rug=round(float(r),2),asset=a)
print(json.dumps(inf,indent=0))   # promedios que usa materia.js
