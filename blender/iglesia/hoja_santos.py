# Junta las fotos de los santos en una sola hoja de 4 x 4: santos_c.jpg (el color) y santos_n.jpg (el relieve, y en azul donde es dorado). Tambien la de los cuadros.
#   python blender/iglesia/hoja_santos.py [carpeta con los cuadros]
import json, os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); SALE = os.path.join(os.path.dirname(os.path.dirname(AQUI)), 'mundo', 'iglesia')
ORDEN = ['inmaculada', 'sanjose', 'candelaria', 'luisgonzaga', 'gertrudis', 'bartolome', 'sanbenito', 'alcantara', 'nino', 'angelito', 'cristo', 'columna', 'pulpito', 'querubin', 'pila']
DORADOS = dict(luisgonzaga=1., querubin=1., gertrudis=1.); ORO = np.array([.86, .60, .25])
def gama(a): return np.clip(a, 0, 1) ** 2.2
def main():
    C = 768; A, B = np.full((C * 4, C * 4, 3), .2, np.float32), np.zeros((C * 4, C * 4, 3), np.float32); B[..., :2] = .5
    for i, n in enumerate(ORDEN):
        h = np.load(f'{AQUI}/santos/hojas/{n}.npz')['hoja'].astype(np.float32); c = gama(h[..., :3]); l = c @ (.3, .59, .11); y, x = i // 4 * C, i % 4 * C
        if n in DORADOS: k = np.clip(l / np.percentile(l, 75), .12, 1.5)[..., None]; c = k * ORO * .78; oro = np.clip(k[..., 0] * 1.5 - .25, 0, 1)      # dorado a la hoja: en lo hondo se ve la tierra roja de abajo
        else: m, p = c.max(-1), c.min(-1); oro = np.clip((m - p) / np.maximum(m, 1e-4) * 2.2 - 1.05, 0, 1) * np.clip((c[..., 1] / np.maximum(c[..., 0], 1e-4) - .48) * 6, 0, 1) * np.clip((c[..., 0] - c[..., 2]) * 9 - .25, 0, 1) * (0 if n in ('cristo', 'pila') else 1)
        if n == 'candelaria': c = c * .72
        if n == 'columna': k = np.clip(oro * 2.2, 0, 1)[..., None]; c = c * (1.25 + .9 * k); oro = k[..., 0]
        if n in ('bartolome', 'alcantara'): c = c * 1.5
        if n == 'pila': c = c * .8
        A[y:y + C, x:x + C] = np.clip(c, 0, 1) ** (1 / 2.2); B[y:y + C, x:x + C, :2] = h[..., 3:5]; B[y:y + C, x:x + C, 2] = oro
    Image.fromarray((A * 255 + .5).astype(np.uint8)).save(f'{SALE}/santos_c.jpg', quality=86); Image.fromarray((np.clip(B, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{SALE}/santos_n.jpg', quality=88, subsampling=0)
    if len(sys.argv) < 2: return
    L = {'guapulo': (437271, .02), 'valvanera': (764091, .055), 'merced': (764092, .0), 'cocharcas': (764094, .012), 'camino': (635399, .01), 'miguel': (437729, .012), 'benito': (437970, .035), 'pedro': (441971, .0), 'murillo': (437175, .03)}; W, H = 512, 682; Q = np.zeros((H * 2, W * 4, 3), np.uint8); J = {}; x = y = 0
    for n, (i, q) in L.items():
        im = Image.open(f'{sys.argv[1]}/{i}.jpg').convert('RGB'); a = np.asarray(im).astype(int).sum(2) > 40; c = np.flatnonzero(a.mean(0) > .5); r = np.flatnonzero(a.mean(1) > .5); im = im.crop((c[0] + 3, r[0] + 3, c[-1] - 3, r[-1] - 3)); asp = im.width / im.height; h = H if asp < 1 else H // 2; w = min(W, int(h * asp)) if asp < 1 else W
        if asp < 1 and x + w > W * 4: x, y = 0, y + H
        if asp >= 1: continue
        Q[y:y + h, x:x + w] = np.asarray(im.resize((w, h), Image.LANCZOS)); J[n] = [(x + 1) / W / 4, (y + 1) / H / 2, (x + w - 1) / W / 4, (y + h - 1) / H / 2, round(asp, 3)]; x += w
    for n in ('valvanera', 'merced'): im = Image.open(f'{sys.argv[1]}/{L[n][0]}.jpg').convert('RGB'); a = np.asarray(im).astype(int).sum(2) > 40; c = np.flatnonzero(a.mean(0) > .5); r = np.flatnonzero(a.mean(1) > .5); im = im.crop((c[0] + 3, r[0] + 3, c[-1] - 3, r[-1] - 3)); asp = im.width / im.height; w = W * 4 - x if n == 'valvanera' else w; h = H // 2; Q[y + (n == 'merced') * h:y + (n == 'merced') * h + h, x:x + w] = np.asarray(im.resize((w, h), Image.LANCZOS)); y0 = y + (n == 'merced') * h; J[n] = [(x + 1) / W / 4, (y0 + 1) / H / 2, (x + w - 1) / W / 4, (y0 + h - 1) / H / 2, round(asp, 3)]
    Image.fromarray(Q).save(f'{SALE}/cuadros.jpg', quality=88); json.dump(J, open(f'{AQUI}/cuadros.json', 'w')); print(J)
if __name__ == '__main__': main()
