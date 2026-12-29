from PIL import Image
import numpy as np, json, os
R=os.path.dirname(os.path.abspath(__file__))+'/'; O=R+'../tex/'; inf={}
# nombre corto: (asset, metros que cubre, relieve en metros)
T={'revoque':('clay_plaster',2.2,.02),'cal':('white_rough_plaster',2.0,.012),'roto':('damaged_plaster',2.6,.03),'ladrillo':('medieval_red_brick',2.0,.03),'muro':('castle_brick_02_red',2.6,.05),'teja':('clay_roof_tiles_02',2.4,.08),'baldosa':('square_brick_floor',1.8,.012),'vereda':('worn_brick_floor',1.6,.02),'barro':('brown_mud_03',2.4,.06),'tierra':('brown_mud_dry',2.6,.05),'piedra':('cobblestone_floor_04',2.6,.06),'huella':('muddy_tracks',3.6,.07),'pasto':('sparse_grass',2.0,.04),'tabla':('old_planks_02',1.6,.012),'losa':('grassy_cobblestone',2.6,.03)}
for k,(a,m,rel) in T.items():
    d=Image.open(R+a+'_diff.jpg').convert('RGB').resize((1024,1024)); n=np.asarray(Image.open(R+a+'_nor_gl.jpg').convert('RGB').resize((1024,1024)))
    try: h=np.asarray(Image.open(R+a+'_disp.jpg').convert('L').resize((1024,1024))).astype(float)
    except Exception: h=np.full((1024,1024),128.)
    lo,hi=np.percentile(h,1),np.percentile(h,99); h=np.clip((h-lo)/max(hi-lo,1)*255,0,255).astype(np.uint8)
    B=np.dstack([n[...,0],n[...,1],h]); d.save(O+k+'_c.jpg',quality=86); Image.fromarray(B).save(O+k+'_n.jpg',quality=90,subsampling=0)
    c=(np.asarray(d)/255.)**2.2; r=np.asarray(Image.open(R+a+'_rough.jpg').convert('L')).mean()/255 if os.path.exists(R+a+'_rough.jpg') else .9
    inf[k]=dict(m=m,rel=rel,prom=[round(float(x),4) for x in c.reshape(-1,3).mean(0)],rug=round(float(r),2),asset=a)
print(json.dumps(inf,indent=0))   # promedios que usa materia.js
