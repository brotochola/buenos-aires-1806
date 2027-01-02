# Achica una captura antes de guardarla en capturas/: se queda con un pedazo, a 30 cuadros por segundo y con dos decimales. Las de CMU vienen a 120 y pesan hasta 5 MB.
# Uso: python blender/gente/paso/recorta.py original.bvh 1200 3600 blender/gente/paso/capturas/40_10.bvh      (el cuadro 0, que es la T, se queda)
import sys
def recorta(de,a,b,sale,salto=4):
    L=open(de).read().split('\n');i=next(k for k,l in enumerate(L) if l.startswith('MOTION'));F=[l for l in L[i+3:] if l.strip()];dt=float(L[i+2].split()[-1]);b=min(b,len(F)-1);M=[F[0]]+F[1:][a:b:salto]
    open(sale,'w').write('\n'.join(L[:i]+['MOTION',f'Frames: {len(M)}',f'Frame Time: {dt*salto:.7f}']+[' '.join(f'{float(x):.2f}' for x in l.split()) for l in M])+'\n')
if __name__=='__main__': recorta(sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4])
