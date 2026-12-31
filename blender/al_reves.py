# Encuentra las caras de plaza.glb que miran para adentro (como el muro del Fuerte, que salia negro), las da vuelta y les hornea la luz de nuevo. El resto queda como esta.
#   pip install numpy scipy embreex pillow
#   python al_reves.py [ver]      con `ver` solo las lista. Va despues de `npm run modelo`
# Una cara esta al reves si de su lado no se ve nada de cielo y del otro si. Se hace por paño: las caras del mismo plano que comparten lugar en la imagen de luz.
import json, os, struct, sys, time
import numpy as np
from multiprocessing import Pool
from PIL import Image
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI); GLB = os.path.join(RAIZ, 'plaza.glb')
TIPO = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; CUANTOS = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def lee(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), bytearray(b[28 + n:]), b[:20 + n + 8]
def columna(J, B, i):                                                # una vista, no una copia: lo que se escribe queda en el archivo
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(TIPO[a['componentType']]); c = CUANTOS[a['type']]
    return np.ndarray((a['count'], c), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or c * t.itemsize, t.itemsize))
def suelo():
    sys.path.insert(0, AQUI); import re; T = open(os.path.join(RAIZ, 'datos.js'), encoding='utf8').read(); F = np.array(json.loads(re.search(r'FUERTE = (\[\[.*?\]\])', T).group(1))); sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    def f(x, z):                                                     # el mismo terreno que terreno.js
        d = np.full(x.shape, 1e9); s = np.ones(x.shape)
        for i in range(len(F)): a, b = F[i], F[i - 1]; e = b - a; wx, wz = x - a[0], z - a[1]; t = np.clip((wx * e[0] + wz * e[1]) / (e @ e), 0, 1); d = np.minimum(d, (wx - e[0] * t) ** 2 + (wz - e[1] * t) ** 2); c = ((a[1] > z) != (b[1] > z)) & (x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1] + 1e-12) + a[0]); s = np.where(c, -s, s)
        d = np.where((x > -140) & (x < 130) & (z > 70) & (z < 262), s * np.sqrt(d), 99); b = -7.6 * sm(186, 232, z) - 1.2 * sm(238, 330, z); return np.where(d < 0, np.minimum(b, -2.9) * np.clip(1 + d / 4, 0, 1), np.minimum(b, -2.9 * (1 - sm(5, 9.5, d)) * (1 - sm(186, 215, z)))) # la rampa de adentro tambien: con el piso a nivel ahi, el pie de la muralla quedaba enterrado y negro
    return f

ESC = NOR = None
def abre(V):
    global ESC, NOR; ESC = rs.EmbreeScene(); TriangleMesh(ESC, V.astype(np.float32)); NOR = np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0]); NOR /= np.maximum(np.linalg.norm(NOR, axis=1), 1e-9)[:, None]
def abanico(N, n, semilla):                                          # n direcciones por punto, repartidas segun el coseno
    r = np.random.default_rng(semilla); T = np.where(np.abs(N[:, 1:2]) > .9, [[1., 0, 0]], [[0., 1, 0]]); T = np.cross(T, N); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(N, T); g = r.random((len(N), 2))
    for k in range(n): u = (g[:, 0] + (k + .5) / n) % 1; v = (g[:, 1] + k * .6180339887) % 1; ra = np.sqrt(u)[:, None]; f = (v * 2 * np.pi)[:, None]; yield T * (ra * np.cos(f)) + B * (ra * np.sin(f)) + N * np.sqrt(np.maximum(0, 1 - ra * ra))
def abierto(a): P, N, s = a; return sum(((ESC.run((P + N * .03).astype(np.float32), D.astype(np.float32), query='DISTANCE') > 1e5) & (D[:, 1] > 0)).astype(np.float32) for D in abanico(N, 48, s)) / 48 # solo cuenta lo que se escapa para arriba
def mira(a):                                                         # a que cara llega cada rayo, en que lugar, y cuanto sol le da ahi en cada momento
    P, N, s, n, soles = a; R = []
    for D in abanico(N, n, s): 
        r = ESC.run((P + N * .03).astype(np.float32), D.astype(np.float32), output=1); k = r['primID']; h = np.flatnonzero(k >= 0); S = np.zeros((len(soles), len(P)), np.float16)
        if len(h):
            m = NOR[k[h]]; m = np.where((np.einsum('ij,ij->i', m, D[h]) > 0)[:, None], -m, m); X = (P + N * .03)[h] + D[h] * r['tfar'][h][:, None] + m * .03
            for i, d in enumerate(soles):
                c = m @ d; e = np.flatnonzero(c > 0)
                if len(e): S[i, h[e]] = c[e] * (ESC.run(X[e].astype(np.float32), np.tile(d.astype(np.float32), (len(e), 1)), query='DISTANCE') > 1e5)
        R.append((D.astype(np.float32), k.copy(), r['u'].copy(), r['v'].copy(), r['tfar'].copy(), S))
    return R

def main():
    J, B, cabeza = lee(GLB); mats = [m['name'] for m in J['materials']]; L = []
    for n in J['nodes']:
        if 'mesh' not in n or n['name'].startswith('pz_'): continue
        assert 'rotation' not in n and 'matrix' not in n, n['name']; p = J['meshes'][n['mesh']]['primitives'][0]; q = p['attributes']; V = columna(J, B, q['POSITION']).astype(float)
        if J['accessors'][q['POSITION']].get('normalized'): V /= np.iinfo(columna(J, B, q['POSITION']).dtype).max
        uv = columna(J, B, q['TEXCOORD_0']); I = columna(J, B, p['indices']); L.append(dict(nom=n['name'], mat=mats[p['material']], V=V * np.array(n.get('scale', [1, 1, 1])) + np.array(n.get('translation', [0, 0, 0])), uv=uv.astype(float) / (np.iinfo(uv.dtype).max if uv.dtype.kind == 'u' else 1), I=I, N=columna(J, B, q['NORMAL']), nI=p['indices'], nN=q['NORMAL']))
    T = np.concatenate([l['V'][l['I'][:, 0].reshape(-1, 3)] for l in L]); UV = np.concatenate([l['uv'][l['I'][:, 0].reshape(-1, 3)] for l in L]); de = np.concatenate([np.full(len(l['I']) // 3, i) for i, l in enumerate(L)]); cual = np.concatenate([np.arange(len(l['I']) // 3) for l in L])
    f = suelo(); X, Z = np.meshgrid(np.arange(-330, 331, 2.4), np.arange(-290, 332, 2.4), indexing='ij'); G = np.stack([X, f(X, Z) - .02, Z], 2); piso = np.concatenate([np.stack([G[:-1, :-1], G[:-1, 1:], G[1:, :-1]], 2).reshape(-1, 3, 3), np.stack([G[:-1, 1:], G[1:, 1:], G[1:, :-1]], 2).reshape(-1, 3, 3)])
    c = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); area = np.linalg.norm(c, axis=1) / 2; N = c / np.maximum(area * 2, 1e-9)[:, None]; ojo = np.flatnonzero((area > .25) & np.array([l['mat'] in ('cal', 'cal_rosa', 'cal_ocre', 'cal_gris', 'ladrillo', 'ladrillo_fuerte', 'tapia', 'losa', 'franja') for l in L])[de])
    P = T[ojo].mean(1); pool = Pool(max(1, os.cpu_count() - 2), abre, (np.concatenate([T, piso]),)); parte = lambda n: [slice(i, i + 20000) for i in range(0, n, 20000)]
    a = np.concatenate(pool.map(abierto, [(P[s], N[ojo][s], 1) for s in parte(len(P))])); b = np.concatenate(pool.map(abierto, [(P[s], -N[ojo][s], 2) for s in parte(len(P))])); mal = ojo[(a < .01) & (b > .12)]
    # y las que la tocan en el mismo plano: la mitad de abajo del muro del Fuerte ve poco cielo, porque da al foso
    q = np.flatnonzero(np.isin(de, np.unique(de[mal]))); pt = lambda t: [tuple(v) for v in np.round(T[t] * 50).astype(int)]; de_p = {}
    for t in q:
        for v in pt(t): de_p.setdefault((de[t], v), []).append(t)
    todas = set(mal.tolist()); pila = list(todas); solas = dict(zip(ojo.tolist(), a.tolist()))
    while pila:
        t = pila.pop()
        for v in pt(t):
            for o in de_p.get((de[t], v), []):
                if o not in todas and solas.get(o, 0) < .02 and N[o] @ N[t] > .99 and abs((T[o].mean(0) - T[t][0]) @ N[t]) < .5: todas.add(o); pila.append(o)
    mal = np.array(sorted(todas))
    pie = np.setdiff1d([t for t in np.flatnonzero((T[:, :, 1].min(1) < -1.5) & (area > 1)) if L[de[t]]['mat'] == 'ladrillo_fuerte'], mal).astype(int) # el pie de la muralla: esta al derecho, pero su luz se horneo con el piso mal
    print(f'{len(pie)} caras del pie de la muralla: solo la luz'); print(f'{len(ojo)} caras miradas, {len(mal)} al reves, {area[mal].sum():.0f} m2'); por = {}
    for t in mal: k = L[de[t]]['nom']; por.setdefault(k, [0, 0., T[t].mean(0).round(1).tolist()]); por[k][0] += 1; por[k][1] += area[t]
    for k, v in sorted(por.items(), key=lambda q: -q[1][1])[:40]: print(f'  {k:44} {v[0]:4} caras {v[1]:8.1f} m2   cerca de {v[2]}')
    if 'ver' in sys.argv: return
    # 1. la luz: a cada punto de esas caras le llega la del cielo y la que devuelve lo que tiene enfrente, que ya esta horneada
    import hornear_luz as H; tab = json.load(open(os.path.join(RAIZ, 'tex/luz.json'))); LADO = H.LADO; at = np.zeros((len(T) + len(piso), 3), np.float32); base = {m['name']: np.array(m['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1])[:3]) for m in J['materials']}
    for i, l in enumerate(L): at[:len(T)][de == i] = H.albedo(l['mat'], base[l['mat']])
    at[len(T):] = (.21, .145, .09); PX, PQ, PN = [], [], []; ya = np.zeros((LADO, LADO), bool)
    for t, lado in [(t, -1) for t in mal] + [(t, 1) for t in pie]:
        q = UV[t] * LADO; x0, y0 = np.floor(q.min(0) - 2).astype(int); x1, y1 = np.ceil(q.max(0) + 2).astype(int); xx, yy = np.meshgrid(np.arange(max(x0, 0), min(x1, LADO)), np.arange(max(y0, 0), min(y1, LADO))); xx, yy = xx.ravel(), yy.ravel(); M = np.array([q[1] - q[0], q[2] - q[0]]).T
        if abs(np.linalg.det(M)) < 1e-6: continue
        w = np.linalg.solve(M, np.stack([xx + .5 - q[0, 0], yy + .5 - q[0, 1]])); mar = 1.6 / np.sqrt(abs(np.linalg.det(M))) + .004; k = (w[0] > -mar) & (w[1] > -mar) & (w.sum(0) < 1 + mar) & ~ya[yy, xx]; xx, yy, w = xx[k], yy[k], np.clip(w[:, k], 0, 1); ya[yy, xx] = True
        PX.append(np.stack([yy, xx], 1)); PQ.append(T[t][0] + (T[t][1] - T[t][0]) * w[0][:, None] + (T[t][2] - T[t][0]) * w[1][:, None]); PN.append(np.tile(lado * N[t], (len(xx), 1)))
    PX, PQ, PN = map(np.concatenate, (PX, PQ, PN)); print(f'{len(PX)/1e3:.0f} mil puntos de luz'); n = 48; t0 = time.time(); rayos = pool.map(mira, [(PQ[s], PN[s], i, n, [m['ds'] for m in H.MM]) for i, s in enumerate(parte(len(PQ)))]); print(f'rayos: {time.time()-t0:.0f} s')
    for q, (nom, _h) in enumerate(H.MOM):
        im = Image.open(os.path.join(RAIZ, f'tex/luz_{nom}.webp')).convert('RGB'); A = np.asarray(im).astype(np.float32) / 255; A = A * A * tab[nom]['top']; pi_ = np.asarray(Image.open(os.path.join(RAIZ, f'tex/luz_{nom}_piso.webp')).convert('RGB')).astype(np.float32) / 255; pi_ = pi_ * pi_ * tab[nom]['top']; S = []
        for i, s in enumerate(parte(len(PQ))):
            ac = np.zeros((len(PQ[s]), 3), np.float32)
            for D, pr, u, v, tf, so in rayos[i]:
                l = H.cielo(D)[q].copy(); h = np.flatnonzero(pr >= 0); k = pr[h]; pared = k < len(T); l[h] = 0; X_ = (PQ[s] + PN[s] * .03)[h] + D[h] * tf[h][:, None]; a_ = h[pared]; uvh = UV[k[pared]]; w = np.stack([1 - u[a_] - v[a_], u[a_], v[a_]], 1); e = np.clip(np.einsum('ijk,ij->ik', uvh, w) * LADO, 0, LADO - 1).astype(int); l[a_] = A[e[:, 1], e[:, 0]]
                b_ = h[~pared]; e = np.clip((X_[~pared][:, [0, 2]] - np.array(H.CENTRO) + H.AREA / 2) / H.AREA * pi_.shape[0], 0, pi_.shape[0] - 1).astype(int); l[b_] = pi_[e[:, 1], e[:, 0]]; l[h] += so[q][h][:, None] * H.MM[q]['sol']; l[h] *= at[k]; ac += l
            S.append(ac / n)
        S = np.concatenate(S); A[PX[:, 0], PX[:, 1]] = S; print(nom, 'luz media', S.mean(0).round(4)); Image.fromarray((np.sqrt(np.clip(A / tab[nom]['top'], 0, 1)) * 255 + .5).astype(np.uint8)).save(os.path.join(RAIZ, f'tex/luz_{nom}.webp'), quality=82, method=5)
    # 2. la geometria: se invierte el orden de los puntos y la normal
    for i, l in enumerate(L):
        m = mal[de[mal] == i]
        if not len(m): continue
        t = cual[m]; I = l['I'][:, 0]; pu = np.unique(I[(t[:, None] * 3 + np.arange(3)).ravel()]); otros = np.setdiff1d(np.arange(len(I) // 3), t); com = np.intersect1d(pu, np.unique(I[(otros[:, None] * 3 + np.arange(3)).ravel()]))
        if len(com): print(f'  ojo: {l["nom"]} comparte {len(com)} puntos con caras que estan bien; a esos no se les cambia la normal')
        x = I[t * 3 + 1].copy(); I[t * 3 + 1] = I[t * 3 + 2]; I[t * 3 + 2] = x; pu = np.setdiff1d(pu, com); l['N'][pu, :3] = -l['N'][pu, :3]
    open(GLB, 'wb').write(cabeza + bytes(B)); print('listo')
if __name__ == '__main__': main()
