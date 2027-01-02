# La luz del Cabildo por dentro, para los cuatro momentos del dia: el cielo que entra por puertas, rejas y patios, y todo lo que rebota. El sol directo NO entra: lo hace la placa, con sombras nitidas.
# Es la cuenta de hornear_luz.py, con dos diferencias: adentro la luz da muchas mas vueltas, y de la plaza alcanza con saber si le da el sol.
#   npm run cabildo && python blender/cabildo/cosas.py && python blender/cabildo/hornear.py [rayos]      con blender/plaza.glb ya hecho (plaza.py)
# Sale, por momento:  mundo/cabildo/luz_*.webp (paredes, pisos y techos, en el lugar que le dio levantar.mjs a cada cara), aire_*.webp (una grilla en el aire, para la gente y los muebles), luz.json y topes.bin.
# Un calabozo tiene mil veces menos luz que un patio, y en una imagen de 8 bits no entran los dos: cada cara se guarda medida contra su propio maximo, y los maximos van en topes.bin, cuatro numeros por cara (uno por momento), a la cuarta
import json, math, os, sys, tempfile, time
import numpy as np
from multiprocessing import Pool, shared_memory
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(AQUI))
import hornear as H, hornear_luz as L
RAYOS = int(sys.argv[1]) if len(sys.argv) > 1 else 192; SALE = os.path.join(H.RAIZ, 'mundo', 'cabildo'); TMP = os.path.join(tempfile.gettempdir(), 'luz_cabildo'); MM, K = L.MM, len(L.MM)
VUELTAS = (6, 8, 8, 12, 16, 24)                                       # rayos de cada rebote antes del bueno. Se calculan en uno de cada cuatro puntos
GRILLA = dict(o=[-61.3, -2.95, -205.4], t=[61.2, 13.6, 50.25], n=[83, 18, 68])      # la del aire: cada 75 cm. En la galeria se funde con la de la plaza
LLAMA = np.array([1., .46, .135]) * 1.7 * .36                         # una vela, como en la plaza
FLAMA = np.array([(0, 0, 0), (.04, 0, 0), (-.02, 0, .035), (-.02, 0, -.035), (0, .05, 0), (0, -.03, 0)])      # la llama tiene tamaño: se la mira desde seis lugares, y el borde de la sombra sale blando
DE_DIA = .02                                                          # y cuanto vale de dia una de las que arden siempre, en los cuartos sin ventana. De verdad es mil veces menos, pero el ojo del juego no se abre tanto
G = {}

def inicia(nom, lado):
    for k in ('T', 'FN', 'AL', 'Q0', 'QU', 'QV', 'QR', 'AQ', 'CIE', 'VEL'): G[k] = np.load(f'{TMP}/{k}.npy')
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    G['ESC'] = rs.EmbreeScene(); TriangleMesh(G['ESC'], G['T']); G['nc'] = len(G['T']) - int(np.load(f'{TMP}/nc.npy')); G['mem'] = shared_memory.SharedMemory(name=nom); G['IM'] = np.ndarray((K, lado, lado, 3), np.float16, G['mem'].buf); G['lado'] = lado
def imagen(P, q):                                                     # lo que manda cada pared en los puntos P; q: que cara es
    X = P - G['Q0'][q]; u, v = G['QU'][q], G['QV'][q]; s = np.clip(np.einsum('ij,ij->i', X, u) / np.einsum('ij,ij->i', u, u), 0, 1); t = np.clip(np.einsum('ij,ij->i', X, v) / np.einsum('ij,ij->i', v, v), 0, 1); r = G['QR'][q]; return G['IM'][:, (r[:, 1] + t * (r[:, 3] - 1) + .5).astype(int), (r[:, 0] + s * (r[:, 2] - 1) + .5).astype(int)]
def sol(P, N, i):                                                    # cuanto sol le da a cada punto en el momento i
    m = MM[i]; c = N @ m['ds']; R = np.zeros(len(P), np.float32); k = np.flatnonzero(c > 0)
    if m['sol'].any() and len(k): d = G['ESC'].run((P[k] + N[k] * .01).astype(np.float32), np.tile(m['ds'].astype(np.float32), (len(k), 1)), query='DISTANCE'); R[k] = c[k] * (d > 1e5)
    return R
def velas(P, N, noche):                                              # las velas de adentro, con su sombra: de noche todas, de dia las que arden siempre. N = None: en el aire
    R = np.zeros((len(P), 3), np.float32); D = np.zeros((len(P), 3), np.float32)
    for *l, dia, libre in G['VEL']:
        if not noche and not dia: continue
        d = np.array(l) - P; r2 = np.einsum('ij,ij->i', d, d); k = np.flatnonzero(r2 < 150)
        if not len(k): continue
        q = np.sqrt(r2[k]); u = d[k] / q[:, None]; c = np.ones(len(k)) if N is None else np.einsum('ij,ij->i', u, N[k]); j = c > 0; k, q, u, c = k[j], q[j], u[j], c[j]
        if not len(k): continue
        O = (P[k] + (0 if N is None else N[k] * .01)).astype(np.float32); ve = np.zeros(len(k), np.float32)
        for f in FLAMA: e = np.array(l) + f - P[k]; z = np.linalg.norm(e, axis=1); ve += G['ESC'].run(O, (e / z[:, None]).astype(np.float32), query='DISTANCE') > z - libre
        w = (1 - r2[k] / 150) ** 2 * c / (r2[k] * .55 + .35) * ve / len(FLAMA); R[k] += w[:, None] * LLAMA; D[k] += u * (w * LLAMA.mean())[:, None]
    if not noche: R *= DE_DIA; D *= DE_DIA
    return (R, D) if N is None else R
def mira(O, U):                                                      # la luz que llega a O desde la direccion U: (momentos, n, 3), y a que distancia esta lo que la manda
    h = G['ESC'].run(O.astype(np.float32), U.astype(np.float32), output=1); p = h['primID']; R = np.zeros((K, len(O), 3), np.float32); nq = len(G['Q0']) * 2
    a = np.flatnonzero(p < 0)
    if len(a): R[:, a] = L.cielo(U[a])
    a = np.flatnonzero((p >= 0) & (p < nq))
    if len(a):
        bien = np.einsum('ij,ij->i', G['FN'][p[a]], U[a]) < 0; R[:, a] = imagen(O[a] + U[a] * h['tfar'][a][:, None], p[a] // 2) * bien[None, :, None]
    a = np.flatnonzero(p >= G['nc'])
    if len(a):                                                       # un mueble: su color, con la luz que tiene la pared, el piso o el techo que esta enfrente
        n = G['FN'][p[a]]; n = np.where((np.einsum('ij,ij->i', n, U[a]) > 0)[:, None], -n, n); X = O[a] + U[a] * h['tfar'][a][:, None] + n * .006; d = n * .8; d[:, 1] += np.where(n[:, 1] > .5, 1., -.6); k = G['ESC'].run(X.astype(np.float32), d.astype(np.float32), output=1); q = k['primID']; b = np.flatnonzero((q >= 0) & (q < nq)); al = G['AL'][p[a] - nq]
        if len(b): R[:, a[b]] = imagen(X[b] + d[b] * k['tfar'][b][:, None], q[b] // 2) / G['AQ'][q[b] // 2] * al[b] * .85
    a = np.flatnonzero((p >= nq) & (p < G['nc']))
    if len(a):                                                       # la plaza: su color, con el sol si le da y la mitad del cielo
        n = G['FN'][p[a]]; n = np.where((np.einsum('ij,ij->i', n, U[a]) > 0)[:, None], -n, n); X = O[a] + U[a] * h['tfar'][a][:, None]; al = G['AL'][p[a] - nq]
        for i in range(K): R[i, a] = al * (sol(X, n, i)[:, None] * MM[i]['sol'] + G['CIE'][i] * .55)
    return R, h['tfar']
def junta(a):
    P, N, sem, nr = a; r = np.random.default_rng(sem); n = len(P); T = np.where(np.abs(N[:, 1:2]) > .9, [[1., 0, 0]], [[0., 1, 0]]); T = np.cross(T, N); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(N, T); g = r.random((n, 2)); S = np.zeros((K, n, 3), np.float32); O = P + N * .01
    for k in range(nr): u = (g[:, 0] + (k + .5) / nr) % 1; v = (g[:, 1] + k * .6180339887) % 1; ra = np.sqrt(u)[:, None]; f = (v * 2 * np.pi)[:, None]; S += mira(O, T * (ra * np.cos(f)) + B * (ra * np.sin(f)) + N * np.sqrt(np.maximum(0, 1 - ra * ra)))[0]
    return np.nan_to_num(S / nr)
def directa(a):                                                      # sol y velas, para que reboten
    P, N, _s, _n = a; n, d = velas(P, N, True), velas(P, N, False); return np.stack([sol(P, N, i)[:, None] * MM[i]['sol'] for i in range(K)] + [n if MM[i]['vela'] else d for i in range(K)]).astype(np.float32)
def esfera(a):
    P, _N, sem, nr = a; n = len(P); g = np.random.default_rng(sem).random((n, 2)); A = np.zeros((K, n, 3), np.float32); D = np.zeros((K, n, 3), np.float32); ce = np.zeros(n)
    for k in range(nr): z = 1 - 2 * ((g[:, 0] + (k + .5) / nr) % 1); f = ((g[:, 1] + k * .6180339887) % 1) * 2 * np.pi; s = np.sqrt(np.maximum(0, 1 - z * z)); U = np.stack([s * np.cos(f), z, s * np.sin(f)], 1); R, t = mira(P, U); ce += t < .22; A += R; D += U[None] * R.mean(2)[:, :, None]
    A /= nr; D /= nr
    n, d = velas(P, None, True), velas(P, None, False)
    for i in range(K): v, w = n if MM[i]['vela'] else d; A[i] += v * .25; D[i] += w * .25
    return np.concatenate([A, D, np.tile((ce / nr)[None, :, None], (K, 1, 1))], 2)

def redondas(Q, Nq):                                                  # para donde mira cada esquina. En las bovedas, el promedio de las caras que se juntan ahi: si no, se ven los gajos
    NV = np.repeat(Nq[:, None], 4, 1).astype(np.float64); _, v = np.unique(np.round(Q.reshape(-1, 3) * 500).astype(int), axis=0, return_inverse=True); v = v.reshape(-1, 4); caras = {}
    for i, e in enumerate(v):
        for k in set(e.tolist()): caras.setdefault(k, []).append(i)
    for i in np.flatnonzero(np.abs(Nq).max(1) < .9999):
        for c in range(4): L = [j for j in caras[v[i, c]] if Nq[j] @ Nq[i] > .85]; n = Nq[L].sum(0); NV[i, c] = n / np.linalg.norm(n)
    return NV
def sin_grano(B, P, N, uno, rep, cuartos, altos):                     # a cada punto le suma los vecinos del mismo cuarto que miran para el mismo lado y tienen una luz parecida. Va por el lugar y no cara por cara: una pared con una puerta son tres caras, y se notaban los cortes
    nc = len(uno); cu = np.bincount(rep, minlength=nc); C = np.stack([np.stack([np.bincount(rep, B[i, :, e], nc) / cu for e in range(3)], 1) for i in range(K)]).astype(np.float32); pc, n_ = P[uno].astype(np.float32), N[uno].astype(np.float32)
    def cual(X): u, v, r = X[:, 0] + 31, -152 - X[:, 2], np.full(len(X), -1); [r.__setitem__((u > a) & (u < b) & (v > c) & (v < d) & ((X[:, 1] > 5.3) == (i >= altos)), i) for i, (a, b, c, d) in enumerate(cuartos)]; return r
    q, arbol, M = cual(pc + n_ * .06), cKDTree(pc), 40000
    def cerca(X, NX, QX, k, s): d, j = arbol.query(X, k, distance_upper_bound=s * 2.5, workers=H.PROCESOS); f = j >= nc; j[f] = 0; return j, np.exp(-(np.where(f, 9, d) / s) ** 2).astype(np.float32) * (np.einsum('ij,ikj->ik', NX, n_[j]) > .92) * (q[j] == QX[:, None])
    V = [cerca(pc[a:a + M], n_[a:a + M], q[a:a + M], 48, .24) for a in range(0, nc, M)]
    for _ in range(3):
        for i in range(K):
            lu = C[i].mean(1); g = np.concatenate([(w * lu[j]).sum(1) / np.maximum(w.sum(1), 1e-9) for j, w in V]); S = np.empty_like(C[i])      # lo parecido se mide sobre una copia ya promediada: si no, un punto suelto muy claro no se junta con nadie
            for t, (j, w) in enumerate(V): a = t * M; w = w * np.exp(-np.abs(g[j] - g[a:a + M, None]) / (g[a:a + M, None] * .25 + 1e-7)); S[a:a + M] = np.einsum('ij,ijk->ik', w, C[i][j]) / np.maximum(w.sum(1), 1e-9)[:, None]
            C[i] = S
    R = np.empty_like(B); qf = cual(P + N * .06)
    for a in range(0, len(P), M): j, w = cerca(P[a:a + M].astype(np.float32), N[a:a + M].astype(np.float32), qf[a:a + M], 8, .07); t = w.sum(1); R[:, a:a + M] = np.where((t > 1e-4)[None, :, None], np.einsum('ij,mijk->mik', w, C[:, j]) / np.maximum(t, 1e-9)[None, :, None], C[:, rep[a:a + M]])
    return R
def main():
    t0 = time.time(); J = json.load(open(os.path.join(AQUI, 'planos.json'))); LADO = J['lado']; os.makedirs(TMP, exist_ok=True); Q = np.array([p[1] for p in J['planos']], np.float32); Nq = np.array([p[2] for p in J['planos']], np.float32); QR = np.array([p[3] for p in J['planos']]); alq = np.array([L.albedo(J['color'][p[0]][0], np.array(J['color'][p[0]][1])) for p in J['planos']], np.float32)
    import trimesh; col = {m.visual.material.name: np.array(m.visual.material.baseColorFactor[:3]) / 255. for m in trimesh.load(os.path.join(H.AQUI, 'plaza.glb'), process=False).geometry.values()}
    gv, gf = H.malla(H.suelo()); T, al = [gv[gf]], [np.tile((.25, .17, .10), (len(gf), 1))]
    for _n, v, c, _g, mat in H.cargar(): T.append(v[c]); al.append(np.tile(L.albedo(mat, col[mat]), (len(c), 1)))
    cb = os.path.join(H.AQUI, 'ciudad.bin')
    if os.path.exists(cb): v = np.fromfile(cb, np.float32).reshape(-1, 3, 3); T.append(v); al.append(np.tile((.45, .40, .33), (len(v), 1)))
    T, al = np.concatenate(T).astype(np.float32), np.concatenate(al).astype(np.float32); c = T.mean(1); ok = np.hypot(c[:, 0] + 31, c[:, 2] + 175) < 170; T, al = T[ok], al[ok]; M_ = np.load(os.path.join(AQUI, 'cosas.npz')); np.save(f'{TMP}/nc.npy', len(M_['T'])); T, al = np.concatenate([T, M_['T']]), np.concatenate([al, M_['AL']]); T = np.concatenate([np.stack([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]], 1).reshape(-1, 3, 3), T]); FN = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); FN /= np.maximum(np.linalg.norm(FN, axis=1), 1e-12)[:, None]; FN[:len(Q) * 2] = np.repeat(Nq, 2, 0)
    r = np.random.default_rng(1); g = r.random((4000, 2)); ra = np.sqrt(g[:, 0]); CIE = L.cielo(np.stack([ra * np.cos(g[:, 1] * 6.2832), np.sqrt(1 - g[:, 0]), ra * np.sin(g[:, 1] * 6.2832)], 1)).mean(1)      # lo que manda el cielo entero sobre el piso
    def lado(a, b, c, d): p, q = Q[:, b] - Q[:, a], Q[:, d] - Q[:, c]; return np.where((np.linalg.norm(p, axis=1) > np.linalg.norm(q, axis=1))[:, None], p, q)      # en las puntas de las bovedas un lado mide cero: vale el de enfrente
    for k, a in dict(T=T, FN=FN.astype(np.float32), AL=al, Q0=Q[:, 0], QU=lado(0, 1, 3, 2), QV=lado(0, 3, 1, 2), QR=QR, AQ=alq, CIE=CIE, VEL=np.array(json.load(open(f'{SALE}/cosas.json'))['velas'], float).reshape(-1, 5)).items(): np.save(f'{TMP}/{k}.npy', a)
    # los puntos de cada cara. Los del borde caen justo en el rincon: se los corre un centimetro para adentro
    NV = redondas(Q, Nq); pp, pn, yy, xx, de, rep = [], [], [], [], [], []; b = 0
    for i, (q, n, (x, y, w, h)) in enumerate(zip(Q, Nq, QR)):
        X, Y = np.meshgrid(np.arange(w), np.arange(h)); X, Y = X.ravel(), Y.ravel(); lu, lv = max(np.linalg.norm(q[1] - q[0]), np.linalg.norm(q[2] - q[3]), 1e-6), max(np.linalg.norm(q[3] - q[0]), np.linalg.norm(q[2] - q[1]), 1e-6); es, et = min(.012 / lu, .25), min(.012 / lv, .25); s = np.clip(X / max(w - 1, 1), es, 1 - es)[:, None]; t = np.clip(Y / max(h - 1, 1), et, 1 - et)[:, None]
        pp.append(q[0] * (1 - s) * (1 - t) + q[1] * s * (1 - t) + q[2] * s * t + q[3] * (1 - s) * t); pn.append(NV[i, 0] * (1 - s) * (1 - t) + NV[i, 1] * s * (1 - t) + NV[i, 2] * s * t + NV[i, 3] * (1 - s) * t); yy.append(Y + y); xx.append(X + x); de.append(np.full(w * h, i)); rep.append((Y & ~1) * w + (X & ~1) + b); b += w * h
    P, N, yy, xx, de, rep = map(np.concatenate, (pp, pn, yy, xx, de, rep)); N /= np.linalg.norm(N, axis=1, keepdims=True); uno = np.unique(rep); lugar = np.zeros(len(P), int); lugar[uno] = np.arange(len(uno)); rep = lugar[rep]; alp = alq[de]; print(f'{len(P)/1e6:.2f} M puntos, {len(T)/1e3:.0f} mil triangulos, {time.time()-t0:.0f} s', flush=True)
    mem = shared_memory.SharedMemory(create=True, size=K * LADO * LADO * 3 * 2); IM = np.ndarray((K, LADO, LADO, 3), np.float16, mem.buf); IM[:] = 0
    with Pool(H.PROCESOS, inicia, (mem.name, LADO)) as pool:
        def corre(fn, P, N, nr, que, eje=1): t = time.time(); M = 20000; R = np.concatenate(pool.map(fn, [(P[i:i + M], N[i:i + M], i + nr, nr) for i in range(0, len(P), M)], chunksize=1), eje); print(f'{que}: {len(P)/1e6:.2f} M x {nr}, {time.time()-t:.0f} s', flush=True); return R
        D = corre(directa, P, N, 1, 'sol y velas'); VE = D[K:]; D = D[:K] + VE; IM[:, yy, xx] = D * alp
        for v, nr in enumerate(VUELTAS): B = corre(junta, P[uno], N[uno], nr, f'vuelta {v+1}'); IM[:, yy, xx] = (D + B[:, rep]) * alp; print('   ', [round(float(B[i].mean()), 4) for i in range(K)], flush=True)
        B = corre(junta, P, N, RAYOS, 'la buena'); IM[:, yy, xx] = (D + B) * alp
        o, t_, n = (np.array(GRILLA[k]) for k in 'otn'); I = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3); A = corre(esfera, o + I * t_ / (n - 1), np.zeros((len(I), 3)), 240, 'el aire').reshape(K, *n, 7)
    mem.close(); mem.unlink(); t = time.time(); B = sin_grano(B, P, N, uno, rep, np.array(J['cuartos']), J['altos']); print(f'sin grano, {time.time()-t:.0f} s', flush=True); cara = np.full((LADO, LADO), -1, np.int32); cara[yy, xx] = de; ce = tuple(distance_transform_edt(cara < 0, return_distances=False, return_indices=True)); tab = {}; TOPES = np.zeros((len(Q), 4), np.uint8); carce = cara[ce]
    mal0 = A[0, ..., 6] > .45
    for i, (nom, _h) in enumerate(L.MOM):
        M = np.zeros((LADO, LADO, 3), np.float32); M[yy, xx] = B[i] + VE[i]   # las velas van en la imagen; el sol no
        # el maximo de cada cara, sin el 0.3 % mas brillante: una vela pegada a la pared se comia la escala entera, y el resto quedaba en 15 de 255, con franjas de color
        br = M[yy, xx].max(1); o_ = np.lexsort((br, de)); cu = np.bincount(de, minlength=len(Q)); fin = np.cumsum(cu); mx = np.zeros(len(Q), np.float32); hay = cu > 0; mx[hay] = br[o_[(fin - 1 - (cu * .003).astype(np.int64))[hay]]]; top = float(mx.max()); TOPES[:, i] = np.clip(np.ceil((mx / top) ** .25 * 255), 1, 255); M = M[ce] / (top * (TOPES[:, i] / 255.) ** 4)[carce][..., None]; Image.fromarray((np.log2(1 + np.clip(M, 0, 1) * 500) / np.log2(501) * 255 + .5).astype(np.uint8)).save(f'{SALE}/luz_{nom}.webp', quality=90, method=5)      # en escala de logaritmo, asi lo oscuro tiene tantos pasos como lo claro. La cuenta al reves, en materia.js
        a, d, mal = A[i, ..., :3].copy(), A[i, ..., 3:6].copy(), mal0.copy()
        for _ in range(8):                                           # los puntos que cayeron adentro de una pared toman lo de sus vecinos
            if not mal.any(): break
            sa, sd, w = np.zeros_like(a), np.zeros_like(d), np.zeros(mal.shape)
            for e in range(3):
                for s in (-1, 1): bien = np.roll(~mal, s, e); q = [slice(None)] * 3; q[e] = 0 if s == 1 else -1; bien[tuple(q)] = False; sa += np.roll(a, s, e) * bien[..., None]; sd += np.roll(d, s, e) * bien[..., None]; w += bien
            ll = mal & (w > 0); a[ll] = sa[ll] / w[ll][:, None]; d[ll] = sd[ll] / w[ll][:, None]; mal &= ~ll
        ta = float(np.percentile(a, 99.8)) * 1.1; X = np.concatenate([np.clip(a / ta, 0, 1) ** .25, np.clip(2 * d / np.maximum(a.mean(-1, keepdims=True), 1e-6) * .25 + .5, 0, 1)], 1).transpose(1, 2, 0, 3)      # (alturas x 2, fondo, ancho, 3): una tira de cuadros, primero la luz y despues de donde viene
        Image.fromarray((X.reshape(-1, n[0], 3) * 255 + .5).astype(np.uint8)).save(f'{SALE}/aire_{nom}.webp', quality=90, method=5); tab[nom] = dict(top=round(top, 5), aire=round(ta, 5)); print(nom, tab[nom], [os.path.getsize(f'{SALE}/{q}_{nom}.webp') // 1024 for q in ('luz', 'aire')], flush=True)
    TOPES.tofile(f'{SALE}/topes.bin'); json.dump(dict(grilla=GRILLA, **tab), open(f'{SALE}/luz.json', 'w')); print(f'listo, {time.time()-t0:.0f} s')
if __name__ == '__main__': main()
