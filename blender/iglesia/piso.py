# Por donde se puede caminar: un plano cada 10 cm con la altura del piso, abajo y en las galerias. 0: no se pasa.
#   python blender/iglesia/piso.py      ->  mundo/iglesia/piso.bin (dos planos de NX x NZ bytes: 0, o 1 + la altura sobre la base de cada 2 cm)
import os, sys
import numpy as np
from scipy.ndimage import binary_dilation, label
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
AQUI = os.path.dirname(os.path.abspath(__file__)); SALE = os.path.join(os.path.dirname(os.path.dirname(AQUI)), 'mundo', 'iglesia')
X0, Z0, NX, NZ, P, CUERPO = -13., -62., 260, 650, .1, .27; BASE = (-.2, 6.3); OJO = (1.75, 8.2)
m, c = np.load(f'{AQUI}/muros.npz'), np.load(f'{AQUI}/cosas.npz'); T = np.concatenate([m['P'], c['T']]).astype(np.float32); nm = len(m['P']); FN = m['FN']; E = rs.EmbreeScene(); TriangleMesh(E, T); S = []; r = np.hypot(*np.mgrid[-3:4, -3:4]) * P <= CUERPO
for base, ojo in zip(BASE, OJO):
    zz, xx = np.meshgrid(Z0 + (np.arange(NZ) + .5) * P, X0 + (np.arange(NX) + .5) * P, indexing='ij'); O = np.stack([xx.ravel(), np.full(xx.size, ojo), zz.ravel()], 1).astype(np.float32); D = np.tile(np.array([0, -1, 0], np.float32), (len(O), 1)); h = E.run(O, D, output=1); k = h['primID']; y = ojo - h['tfar']; solido = (k < 0) | ((k < nm) & (FN[np.clip(k, 0, nm - 1), 1] < .2))      # adentro de una pared se ve el reves
    afuera = zz.ravel() > -.3; y = np.where(afuera & (ojo < 3), 0, y); solido &= ~(afuera & (ojo < 3) & (np.abs(xx.ravel()) < 12)); y = y.reshape(NZ, NX); mal = solido.reshape(NZ, NX) | (y > base + 1.05) | (y < base)
    # un escalon de mas de 32 cm no se sube: el borde de una mesa o de un banco frena igual que una pared
    y_ = np.where(mal, -9, y); alto = np.zeros_like(mal)
    for e in (0, 1):
        for s in (-1, 1): alto |= np.roll(y_, s, e) - y_ > .32
    mal = binary_dilation(mal, r) | (binary_dilation(alto & ~mal, r)); la, n = label(~mal); t = np.bincount(la.ravel()); t[0] = 0; mal |= ~np.isin(la, np.flatnonzero(t > 150)); S.append(np.where(mal, 0, np.clip(np.round((y - base) / .02) + 1, 1, 255)).astype(np.uint8)); print(f'desde {ojo}: se pisa el {(~mal).mean()*100:.0f} %, {(t > 150).sum()} partes, piso de {y[~mal].min():.2f} a {y[~mal].max():.2f}')
np.stack(S).tofile(f'{SALE}/piso.bin'); from PIL import Image; Image.fromarray(np.concatenate([q.T for q in S]).astype(np.uint8)[:, ::-1] * 3).save(os.environ['MIRA']) if 'MIRA' in os.environ else None
