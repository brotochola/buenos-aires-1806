# La luz de San Ignacio por dentro, para los cuatro momentos del dia: el cielo que entra por las ventanas y la puerta, el sol que rebota, las velas, y todas las vueltas que da la luz en la cal.
# Es la cuenta del Cabildo (blender/cabildo/hornear.py, con la escala y los topes explicados), pero sobre triangulos en vez de rectangulos: aca casi todo es curvo. El sol directo no se guarda: lo pone la placa.
#   python blender/iglesia/levantar.py && python blender/iglesia/hornear.py [rayos]
import gzip, json, math, os, sys, tempfile, time
import numpy as np
from multiprocessing import Pool, shared_memory
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [AQUI, os.path.dirname(AQUI)]
import importlib.util as iu; _e = iu.spec_from_file_location('hornear', os.path.join(os.path.dirname(AQUI), 'hornear.py')); H = iu.module_from_spec(_e); sys.modules['hornear'] = H; _e.loader.exec_module(H); import hornear_luz as L
RAYOS = int(sys.argv[1]) if len(sys.argv) > 1 else 192; SALE = os.path.join(H.RAIZ, 'mundo', 'iglesia'); TMP = os.path.join(tempfile.gettempdir(), 'luz_iglesia'); MM, K = L.MM, len(L.MM)
VUELTAS = (8, 12, 16, 24, 32, 48) if RAYOS > 40 else (6, 8, 10, 12)
GRILLA = dict(o=[-12.9, -.4, -62.6], t=[25.8, 24.2, 62.4], n=[27, 25, 63])        # la luz en el aire, cada metro: para los muebles y la gente
PAREJO, MEDIO = .74, .02                                               # el ojo ve la sombra mas clara de lo que es, y una pantalla no llega a tanto: la luz guardada se empareja un poco, alrededor de ese valor. Sin esto las capillas quedaban negras
def empareja(a): return a * (np.maximum(a.mean(-1, keepdims=True), 1e-6) / MEDIO) ** (PAREJO - 1)
LLAMA = np.array([1., .46, .135]) * 1.7 * .36; DE_DIA = .02; LEJOS = 900.
FLAMA = np.array([(0, 0, 0), (.04, 0, 0), (-.02, 0, .035), (-.02, 0, -.035), (0, .05, 0), (0, -.03, 0)])
G = {}

def inicia(nom, lado):
    try: import ctypes; k = ctypes.windll.kernel32; k.SetPriorityClass(k.GetCurrentProcess(), 0x4000)             # que no le saque la maquina a nadie
    except Exception: pass
    for k in ('T', 'FN', 'AL', 'UV', 'AQ', 'CIE', 'VEL'): G[k] = np.load(f'{TMP}/{k}.npy')
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    G['ESC'] = rs.EmbreeScene(); TriangleMesh(G['ESC'], G['T']); G['mem'] = shared_memory.SharedMemory(name=nom); G['IM'] = np.ndarray((K, lado, lado, 3), np.float16, G['mem'].buf); G['lado'] = lado
def imagen(p, u, v): q = G['UV'][p]; w = (1 - u - v)[:, None]; q = q[:, 0] * w + q[:, 1] * u[:, None] + q[:, 2] * v[:, None]; return G['IM'][:, q[:, 1].astype(int), q[:, 0].astype(int)]      # lo que manda una pared en ese punto
def sol(P, N, i):
    m = MM[i]; c = N @ m['ds']; R = np.zeros(len(P), np.float32); k = np.flatnonzero(c > 0)
    if m['sol'].any() and len(k): d = G['ESC'].run((P[k] + N[k] * .01).astype(np.float32), np.tile(m['ds'].astype(np.float32), (len(k), 1)), query='DISTANCE'); R[k] = c[k] * (d > 1e5)
    return R
def velas(P, N, noche):                                               # la fuerza de cada una va en su lugar 5: una lampara de aceite, un hachon, seis velas de altar
    R = np.zeros((len(P), 3), np.float32); D = np.zeros((len(P), 3), np.float32)
    for *l, dia, libre, fuerza in G['VEL']:
        if not noche and not dia: continue
        d = np.array(l) - P; r2 = np.einsum('ij,ij->i', d, d); k = np.flatnonzero(r2 < LEJOS)
        if not len(k): continue
        q = np.sqrt(r2[k]); u = d[k] / q[:, None]; c = np.ones(len(k)) if N is None else np.einsum('ij,ij->i', u, N[k]); j = c > 0; k, q, u, c = k[j], q[j], u[j], c[j]
        if not len(k): continue
        O = (P[k] + (0 if N is None else N[k] * .01)).astype(np.float32); ve = np.zeros(len(k), np.float32)
        for f in FLAMA: e = np.array(l) + f - P[k]; z = np.linalg.norm(e, axis=1); ve += G['ESC'].run(O, (e / z[:, None]).astype(np.float32), query='DISTANCE') > z - libre
        w = fuerza * (1 - r2[k] / LEJOS) ** 2 * c / (r2[k] * .55 + .35) * ve / len(FLAMA); R[k] += w[:, None] * LLAMA; D[k] += u * (w * LLAMA.mean())[:, None]
    if not noche: R *= DE_DIA; D *= DE_DIA
    return (R, D) if N is None else R
def mira(O, U):                                                      # la luz que llega a O desde U, y a que distancia esta lo que la manda
    h = G['ESC'].run(O.astype(np.float32), U.astype(np.float32), output=1); p = h['primID']; R = np.zeros((K, len(O), 3), np.float32); nq = len(G['UV']); a = np.flatnonzero(p < 0)
    if len(a): R[:, a] = L.cielo(U[a])
    a = np.flatnonzero((p >= 0) & (p < nq))
    if len(a): bien = np.einsum('ij,ij->i', G['FN'][p[a]], U[a]) < 0; R[:, a] = imagen(p[a], h['u'][a], h['v'][a]) * bien[None, :, None]
    a = np.flatnonzero((p >= nq) & (G['AL'][np.maximum(p - nq, 0), 3] > .5))
    if len(a):                                                       # un mueble: su color, con la luz que tiene lo que esta enfrente
        n = G['FN'][p[a]]; n = np.where((np.einsum('ij,ij->i', n, U[a]) > 0)[:, None], -n, n); X = O[a] + U[a] * h['tfar'][a][:, None] + n * .006; d = n * .8; d[:, 1] += np.where(n[:, 1] > .5, 1., -.5); k = G['ESC'].run(X.astype(np.float32), d.astype(np.float32), output=1); q = k['primID']; b = np.flatnonzero((q >= 0) & (q < nq)); al = G['AL'][p[a] - nq, :3]
        if len(b): R[:, a[b]] = imagen(q[b], k['u'][b], k['v'][b]) / G['AQ'][q[b]] * al[b] * .85
    a = np.flatnonzero((p >= nq) & (G['AL'][np.maximum(p - nq, 0), 3] < .5))
    if len(a):                                                       # la calle
        n = G['FN'][p[a]]; X = O[a] + U[a] * h['tfar'][a][:, None]; al = G['AL'][p[a] - nq, :3]
        for i in range(K): R[i, a] = al * (sol(X, n, i)[:, None] * MM[i]['sol'] + G['CIE'][i] * .55)
    return R, h['tfar']
def junta(a):
    P, N, sem, nr = a; r = np.random.default_rng(sem); n = len(P); T = np.where(np.abs(N[:, 1:2]) > .9, [[1., 0, 0]], [[0., 1, 0]]); T = np.cross(T, N); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); B = np.cross(N, T); g = r.random((n, 2)); S = np.zeros((K, n, 3), np.float32); O = P + N * .012
    for k in range(nr): u = (g[:, 0] + (k + .5) / nr) % 1; v = (g[:, 1] + k * .6180339887) % 1; ra = np.sqrt(u)[:, None]; f = (v * 2 * np.pi)[:, None]; S += mira(O, T * (ra * np.cos(f)) + B * (ra * np.sin(f)) + N * np.sqrt(np.maximum(0, 1 - ra * ra)))[0]
    return np.nan_to_num(S / nr)
def directa(a):
    P, N, _s, _n = a; n, d = velas(P, N, True), velas(P, N, False); return np.stack([sol(P, N, i)[:, None] * MM[i]['sol'] for i in range(K)] + [n if MM[i]['vela'] else d for i in range(K)]).astype(np.float32)
def esfera(a):
    P, _N, sem, nr = a; n = len(P); g = np.random.default_rng(sem).random((n, 2)); A = np.zeros((K, n, 3), np.float32); D = np.zeros((K, n, 3), np.float32); ce = np.zeros(n)
    for k in range(nr): z = 1 - 2 * ((g[:, 0] + (k + .5) / nr) % 1); f = ((g[:, 1] + k * .6180339887) % 1) * 2 * np.pi; s = np.sqrt(np.maximum(0, 1 - z * z)); U = np.stack([s * np.cos(f), z, s * np.sin(f)], 1); R, t = mira(P, U); ce += (t < .2) | (R.sum((0, 2)) == 0) | (t > 1e5) | (np.abs(P[:, 1] + U[:, 1] * t + .06) < .005); A += R; D += U[None] * R.mean(2)[:, :, None]
    A /= nr; D /= nr; n, d = velas(P, None, True), velas(P, None, False)
    for i in range(K): v, w = n if MM[i]['vela'] else d; A[i] += v * .25; D[i] += w * .25
    return np.concatenate([A, D, np.tile((ce / nr)[None, :, None], (K, 1, 1))], 2)

def puntos(D, LADO):                                                  # que lugar del edificio es cada punto de la imagen. En el borde de un paño vale el triangulo mas cercano
    UV, P, N, FN = D['UV'].astype(float), D['P'].astype(float), D['N'].astype(float), D['FN'].astype(float); mejor = np.full((LADO, LADO), 9., np.float32); de = np.full((LADO, LADO), -1, np.int32); BU = np.zeros((LADO, LADO, 2), np.float32); R = D['R']; pano = D['pano']
    for t in range(len(UV)):
        p = UV[t]; rx, ry, rw, rh = R[pano[t]]; x0 = max(rx, int(p[:, 0].min() - 1.6)); x1 = min(rx + rw, int(p[:, 0].max() + 1.6) + 1); y0 = max(ry, int(p[:, 1].min() - 1.6)); y1 = min(ry + rh, int(p[:, 1].max() + 1.6) + 1)
        if x0 >= x1 or y0 >= y1: continue
        a, b = p[1] - p[0], p[2] - p[0]; det = a[0] * b[1] - a[1] * b[0]
        if abs(det) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5 - p[0, 0], np.arange(y0, y1) + .5 - p[0, 1]); u = (X * b[1] - Y * b[0]) / det; v = (Y * a[0] - X * a[1]) / det; cu, cv = np.clip(u, 0, 1), np.clip(v, 0, 1); s = np.maximum(cu + cv, 1); cu, cv = cu / s, cv / s; d = np.hypot(cu * a[0] + cv * b[0] - X, cu * a[1] + cv * b[1] - Y); q = (slice(y0, y1), slice(x0, x1)); m = (d < 1.5) & (d < mejor[q] - 1e-6); mejor[q][m] = d[m]; de[q][m] = t; BU[q][m] = np.stack([cu, cv], -1)[m]
    yy, xx = np.nonzero(de >= 0); t = de[yy, xx]; u, v = BU[yy, xx].T.astype(float); w = 1 - u - v; f = lambda A: A[t, 0] * w[:, None] + A[t, 1] * u[:, None] + A[t, 2] * v[:, None]; c = P[t].mean(1); X = f(P); X += (c - X) * np.minimum(.012 / np.maximum(np.linalg.norm(c - X, axis=1), 1e-6), .3)[:, None]; n = f(N); n /= np.linalg.norm(n, axis=1, keepdims=True); return X, n, yy, xx, t
def sin_grano(B, P, N, uno, rep, den):                                # cada punto se promedia con los vecinos que miran para el mismo lado y tienen una luz parecida
    nc = len(uno); cu = np.bincount(rep, minlength=nc); C = np.stack([np.stack([np.bincount(rep, B[i, :, e], nc) / cu for e in range(3)], 1) for i in range(K)]).astype(np.float32); pc, n_ = P[uno].astype(np.float32), N[uno].astype(np.float32); arbol, M = cKDTree(pc), 40000
    def cerca(X, NX, k, s): d, j = arbol.query(X, k, distance_upper_bound=s * 2.5, workers=6); f = j >= nc; j[f] = 0; return j, np.exp(-(np.where(f, 99, d) / s) ** 2).astype(np.float32) * (np.einsum('ij,ikj->ik', NX, n_[j]) > .9)
    V = [cerca(pc[a:a + M], n_[a:a + M], 40, den * 5) for a in range(0, nc, M)]
    for _ in range(3):
        for i in range(K):
            lu = C[i].mean(1); g = np.concatenate([(w * lu[j]).sum(1) / np.maximum(w.sum(1), 1e-9) for j, w in V]); S = np.empty_like(C[i])
            for t, (j, w) in enumerate(V): a = t * M; w = w * np.exp(-np.abs(g[j] - g[a:a + M, None]) / (g[a:a + M, None] * .22 + 1e-7)); S[a:a + M] = np.einsum('ij,ijk->ik', w, C[i][j]) / np.maximum(w.sum(1), 1e-9)[:, None]
            C[i] = S
    R = np.empty_like(B)
    for a in range(0, len(P), M): j, w = cerca(P[a:a + M].astype(np.float32), N[a:a + M].astype(np.float32), 8, den * 1.6); t = w.sum(1); R[:, a:a + M] = np.where((t > 1e-4)[None, :, None], np.einsum('ij,mijk->mik', w, C[:, j]) / np.maximum(t, 1e-9)[None, :, None], C[:, rep[a:a + M]])
    return R
def main():
    t0 = time.time(); D = np.load(os.path.join(AQUI, 'muros.npz')); LADO = int(D['lado']); os.makedirs(TMP, exist_ok=True); nq = len(D['P']); mats = [str(m) for m in D['mats']]; COLOR = json.load(open(f'{SALE}/muros.json'))['color']; alb = np.array([L.albedo(COLOR[m][0], np.array(COLOR[m][1])) for m in mats], np.float32); AQ = alb[D['mat']]
    c = os.path.join(AQUI, 'cosas.npz'); MU = np.load(c) if os.path.exists(c) else dict(T=np.zeros((0, 3, 3), np.float32), AL=np.zeros((0, 3), np.float32), P=np.zeros((0, 3), np.float32), N=np.zeros((0, 3), np.float32)); a = 90.; ca = np.array([[(-a, -.06, a), (a, -.06, a), (a, -.06, -a)], [(-a, -.06, a), (a, -.06, -a), (-a, -.06, -a)]], np.float32); VEL = json.load(open(f'{SALE}/cosas.json'))['velas'] if os.path.exists(f'{SALE}/cosas.json') else []
    T = np.concatenate([D['P'], MU['T'], ca]).astype(np.float32); AL = np.concatenate([np.c_[MU['AL'], np.ones(len(MU['AL']))], np.tile((.24, .18, .12, 0), (2, 1))]).astype(np.float32); FN = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); FN /= np.maximum(np.linalg.norm(FN, axis=1), 1e-12)[:, None]; FN[:nq] = D['FN']; FN[-2:] = (0, 1, 0)
    r = np.random.default_rng(1); g = r.random((4000, 2)); ra = np.sqrt(g[:, 0]); CIE = L.cielo(np.stack([ra * np.cos(g[:, 1] * 6.2832), np.sqrt(1 - g[:, 0]), ra * np.sin(g[:, 1] * 6.2832)], 1)).mean(1)
    for k, a in dict(T=T, FN=FN.astype(np.float32), AL=AL, UV=D['UV'], AQ=AQ, CIE=CIE, VEL=np.array(VEL, float).reshape(-1, 6)).items(): np.save(f'{TMP}/{k}.npy', a)
    P, N, yy, xx, de = puntos(D, LADO); pano = D['pano'][de]; alp = AQ[de]; cl = (pano.astype(np.int64) << 24) | ((yy >> 1).astype(np.int64) << 12) | (xx >> 1); _, uno, rep = np.unique(cl, return_index=True, return_inverse=True); print(f'{len(P)/1e6:.2f} M puntos, {len(uno)/1e6:.2f} M para los rebotes, {len(T)/1e3:.0f} mil triangulos, {time.time()-t0:.0f} s', flush=True)
    mem = shared_memory.SharedMemory(create=True, size=K * LADO * LADO * 3 * 2); IM = np.ndarray((K, LADO, LADO, 3), np.float16, mem.buf); IM[:] = 0; np_ = int(os.environ.get('PROCESOS') or 8)
    with Pool(np_, inicia, (mem.name, LADO)) as pool:
        def corre(fn, P, N, nr, que, eje=1): t = time.time(); M = 20000; R = np.concatenate(pool.map(fn, [(P[i:i + M], N[i:i + M], i + nr, nr) for i in range(0, len(P), M)], chunksize=1), eje); print(f'{que}: {len(P)/1e6:.2f} M x {nr}, {time.time()-t:.0f} s', flush=True); return R
        Di = corre(directa, P, N, 1, 'sol y velas'); VE = Di[K:]; Di = Di[:K] + VE; IM[:, yy, xx] = Di * alp
        for v, nr in enumerate(VUELTAS): B = corre(junta, P[uno], N[uno], nr, f'vuelta {v+1}'); IM[:, yy, xx] = (Di + B[:, rep]) * alp; print('   ', [round(float(B[i].mean()), 4) for i in range(K)], flush=True)
        if RAYOS > 40: B = corre(junta, P, N, RAYOS, 'la buena'); IM[:, yy, xx] = (Di + B) * alp
        else: B = B[:, rep]
        PU = PD = None
        if len(MU['P']): XP, XN = MU['P'].astype(float), MU['N'].astype(float); PD = corre(directa, XP, XN, 1, 'muebles, las velas')[K:]; PU = corre(junta, XP, XN, min(RAYOS, 96), 'muebles') + PD
        o, t_, n = (np.array(GRILLA[k]) for k in 'otn'); I = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3); A = corre(esfera, o + I * t_ / (n - 1), np.zeros((len(I), 3)), min(RAYOS, 200), 'el aire').reshape(K, *n, 7)
    mem.close(); mem.unlink(); t = time.time(); den = float(np.median(np.linalg.norm(P[1:] - P[:-1], axis=1))); B = sin_grano(B, P, N, uno, rep, max(den, .04)); print(f'sin grano, {time.time()-t:.0f} s', flush=True); cara = np.full((LADO, LADO), -1, np.int32); cara[yy, xx] = pano; ce = tuple(distance_transform_edt(cara < 0, return_distances=False, return_indices=True)); tab = {}; nP = len(D['R']); TOPES = np.zeros((nP, 4), np.uint8); carce = cara[ce]
    mal0 = A[0, ..., 6] > .35                                          # no cuenta el que cayo adentro de una pared, debajo del piso o afuera (ve el cielo o la calle): si no, el oro de abajo reflejaba la calle
    for i, (nom, _h) in enumerate(L.MOM):
        M = np.zeros((LADO, LADO, 3), np.float32); M[yy, xx] = empareja(B[i] + VE[i]); br = M[yy, xx].max(1); o_ = np.lexsort((br, pano)); cu = np.bincount(pano, minlength=nP); fin = np.cumsum(cu); mx = np.zeros(nP, np.float32); hay = cu > 0; mx[hay] = br[o_[(fin - 1 - (cu * .003).astype(np.int64))[hay]]]; top = float(mx.max()); TOPES[:, i] = np.clip(np.ceil((mx / top) ** .25 * 255), 1, 255); M = M[ce] / (top * (TOPES[:, i] / 255.) ** 4)[carce][..., None]; Image.fromarray((np.log2(1 + np.clip(M, 0, 1) * 500) / np.log2(501) * 255 + .5).astype(np.uint8)).save(f'{SALE}/luz_{nom}.webp', quality=92, method=5)
        a, d, mal = A[i, ..., :3].copy(), A[i, ..., 3:6].copy(), mal0.copy(); d /= np.maximum(a.mean(-1, keepdims=True), 1e-6); a = empareja(a); d *= a.mean(-1, keepdims=True)
        for _ in range(8):                                           # los puntos que cayeron adentro de una pared toman lo de sus vecinos
            if not mal.any(): break
            sa, sd, w = np.zeros_like(a), np.zeros_like(d), np.zeros(mal.shape)
            for e in range(3):
                for s in (-1, 1): bien = np.roll(~mal, s, e); q = [slice(None)] * 3; q[e] = 0 if s == 1 else -1; bien[tuple(q)] = False; sa += np.roll(a, s, e) * bien[..., None]; sd += np.roll(d, s, e) * bien[..., None]; w += bien
            ll = mal & (w > 0); a[ll] = sa[ll] / w[ll][:, None]; d[ll] = sd[ll] / w[ll][:, None]; mal &= ~ll
        ta = float(np.percentile(a, 99.8)) * 1.1; X = np.concatenate([np.clip(a / ta, 0, 1) ** .25, np.clip(2 * d / np.maximum(a.mean(-1, keepdims=True), 1e-6) * .25 + .5, 0, 1)], 1).transpose(1, 2, 0, 3); Image.fromarray((X.reshape(-1, n[0], 3) * 255 + .5).astype(np.uint8)).save(f'{SALE}/aire_{nom}.webp', quality=90, method=5)
        tab[nom] = dict(top=round(top, 5), aire=round(ta, 5)); print(nom, tab[nom], [os.path.getsize(f'{SALE}/{q}_{nom}.webp') // 1024 for q in ('luz', 'aire')], flush=True)
    if PU is not None:                                               # la luz de cada punta de los muebles: la raiz de la luz, contra el maximo de ese momento. Malla por malla, los cuatro momentos
        PU = np.stack([empareja(q) for q in PU]); mx = [float(np.percentile(q, 99.9)) * 1.05 for q in PU]; Q = np.zeros((K, len(XP), 4), np.uint8); off = 0; f = []
        for i in range(K): Q[i, :, :3] = np.round(np.sqrt(np.clip(PU[i] / mx[i], 0, 1)) * 255); tab[L.MOM[i][0]]['puntas'] = round(mx[i], 5)
        for c in json.load(open(f'{SALE}/cosas.json'))['mallas']: f.append(Q[:, off:off + c['n'], :3].transpose(0, 2, 1).tobytes()); off += c['n']      # primero todos los rojos, despues los verdes y los azules: asi comprime mejor
        open(f'{SALE}/cosas_luz.bin', 'wb').write(gzip.compress(b''.join(f), 9, mtime=0))
    TOPES.tofile(f'{SALE}/topes.bin'); json.dump(dict(grilla=GRILLA, **tab), open(f'{SALE}/luz.json', 'w')); print(f'listo, {time.time()-t0:.0f} s')
if __name__ == '__main__': main()
