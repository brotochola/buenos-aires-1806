# Hornea la luz que rebota, para los cuatro momentos del dia. El sol directo NO entra: lo sigue haciendo la placa, con sombras nitidas.
# De cada punto de pared y de piso salen rayos en todas direcciones. El que se escapa trae el color del cielo; el que choca trae
# el color de lo que toco, iluminado por el sol y por el rebote anterior. Se repite y la luz va dando vueltas, como en la realidad.
# De noche, ademas, entran los faroles (con sus sombras) y las ventanas prendidas.
# Sale, por momento:  recursos/tex/luz_*.webp (paredes y techos, mismo despliegue que ao.webp), luz_*_piso.webp y luz_*_sondas.webp
# (una grilla de puntos en el aire, para lo que se mueve: la gente toma de ahi la luz del lugar donde esta parada)
#   python hornear_luz.py [rayos]      despues de hornear.py y con el mismo plaza.glb
import json, math, os, sys, tempfile, time
import numpy as np
from multiprocessing import Pool
from scipy.ndimage import distance_transform_edt
from PIL import Image
import hornear as H
RAIZ, LADO, AREA, CENTRO = H.RAIZ, H.LADO, H.AREA, H.CENTRO; RAYOS = int(sys.argv[1]) if len(sys.argv) > 1 else 40; NP = 2048; PASES = os.environ.get('PASES') or os.path.join(tempfile.gettempdir(), 'luz_pases')     # cada pase queda guardado: si se corta, sigue desde ahi
MOM = [('amanecer', 7.05), ('manana', 8.8), ('atardecer', 16.9), ('noche', 20.5)]
lin = lambda h: np.array([(lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)]); mix = lambda a, b, t: a + (b - a) * t
def sua(a, b, v): v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v)
def momento(hora, br=.08, lu=.03):                                    # los mismos numeros que luz() en visor.js
    la, dc, h = -34.6 * math.pi / 180, 15 * math.pi / 180, (hora - 12) * 15 * math.pi / 180; sn = math.sin(la) * math.sin(dc) + math.cos(la) * math.cos(dc) * math.cos(h); el = math.asin(sn); n, e = math.sin(dc) - sn * math.sin(la), -math.cos(dc) * math.sin(h) * math.cos(la); l = math.hypot(n, e); ce = max(math.cos(el), .01)
    d = np.array([n / l * ce, sn, e / l * ce]); d /= np.linalg.norm(d); alto = sua(.02, .42, sn); no, cr = 1 - sua(-.26, -.015, sn), sua(-.30, .02, sn); cs = mix(lin('#ff9a55'), lin('#ffeccd'), sua(0, .46, sn)); osc = .0042 + lu * .012
    cen = mix(mix(lin('#4f7ab4'), lin('#2763b0'), alto), lin('#b9b6ac'), br * .75) * cr * cr + np.array([.28, .42, .85]) * osc * .8; ho = mix(mix(lin('#a8aab2'), lin('#a9c0d6'), alto), lin('#cfc7b8'), br * .7) * cr * cr + np.array([.5, .55, .75]) * osc * 1.3
    dia = sn > -.02; I = mix(3.6, 7.4, alto) * (1 - br * .55) * sua(-.02, .05, sn) if dia else 0; ds = d.copy(); ds[1] = max(ds[1], .03); ds /= np.linalg.norm(ds)
    return dict(d=d, ds=ds, sol=cs * I / math.pi, cen=cen, hor=ho, luz=cs * sua(-.2, .05, sn), no=no, env=.42 + br * .4 + no * 1.5, br=.35 + br * .65, vela=0 if dia else 1.7)
MM = [momento(h) for _, h in MOM]
def cielo(D):                                                        # radiancia del cielo en cada direccion y momento: (momentos, n, 3)
    y = np.maximum(D[:, 1], 0)[:, None]; R = np.empty((len(MM), len(D), 3), np.float32)
    for i, m in enumerate(MM):
        s = np.maximum(D @ m['d'], 0)[:, None]; c = mix(m['hor'], m['cen'], np.sqrt(y)) + m['luz'] * (s ** 6 * .18 + np.minimum(s ** 60, 1) * .35); az = m['d'][[0, 2]] / np.linalg.norm(m['d'][[0, 2]]); lado = .5 + .5 * (D[:, [0, 2]] @ az) / np.maximum(np.hypot(D[:, 0], D[:, 2]), 1e-4); bajo = 1 - sua(0, .35, abs(m['d'][1])); c = c + m['luz'] * (bajo * lado[:, None] ** 3 * np.exp(-y * 7) * .55 * (1 - m['no']))
        nub = m['hor'] * .55 + m['luz'] * .42; t = np.clip((y - .02) / .15, 0, 1) * .30; c = mix(c, nub, t); w = 1 - np.clip(y / .35, 0, 1); c = mix(c, m['hor'], m['br'] * w * w * (3 - 2 * w)); R[i] = np.where(D[:, 1:2] < 0, m['hor'] * .6, c) * m['env']
    return R
# color de cada material, en promedio (ver CLASE y T en materia.js)
FOTO = {'ladrillo': ((.2313, .1333, .0864), .30), 'ladrillo_fuerte': ((.246, .1339, .0778), .6), 'teja': ((.3156, .0847, .023), .35), 'bovedilla': ((.13, .0875, .063), .8), 'tapia': ((.1712, .1012, .0412), .55), 'azotea': ((.13, .0875, .063), .55), 'losa': ((.1969, .1368, .083), .75), 'vereda': ((.1134, .0516, .0276), .45)}
def albedo(mat, base): return mix(np.array(FOTO[mat][0]), base, FOTO[mat][1]) * .9 if mat in FOTO else base * (.70 if mat.startswith(('cal', 'franja')) else .75)

G = {}                                                               # lo que comparten los procesos: escena, tablas y la luz del pase anterior
EN_DISCO = {}                                                        # cada proceso lee lo compartido de un archivo, sin copiarlo: en Windows un proceso nuevo no hereda la memoria del que lo creo
def comparte(**k):
    os.makedirs(PASES, exist_ok=True); G.update(k)
    for n, a in k.items(): f = f'{PASES}/_{n}_{time.time_ns()}.npy'; np.save(f, a); viejo = EN_DISCO.get(n); EN_DISCO[n] = f; borra(viejo)
def borra(f):
    try: f and os.remove(f)
    except OSError: pass                                             # algun proceso todavia lo tiene abierto
def inicia(archivos):
    for n, f in archivos.items(): G[n] = np.load(f, mmap_mode='r')
    H.abre(G['V'], G['F'])
def busca(prim, u, v, X):                                            # luz que sale de cada punto tocado: (momentos, n, 3)
    K = G['clase'][prim]; R = np.empty((len(MM), len(prim), 3), np.float32); a = K == 1
    if a.any(): p = prim[a]; q = G['UV'][p]; w = (1 - u[a] - v[a])[:, None]; q = q[:, 0] * w + q[:, 1] * u[a][:, None] + q[:, 2] * v[a][:, None]; xi, yi = np.clip(q.astype(int), 0, LADO - 1).T; R[:, a] = G['Ra'][:, yi, xi]
    b = K == 2
    if b.any(): R[:, b] = G['Rm'][:, prim[b]]
    c = K == 0
    if c.any(): e = np.clip((X[c][:, [0, 2]] - np.array(CENTRO) + AREA / 2) / AREA * NP, 0, NP - 1).astype(int); R[:, c] = G['Rp'][:, e[:, 1], e[:, 0]]
    return R
def traza(P, D):                                                     # lo que se ve desde P hacia D
    r = H.ESC.run(P.astype(np.float32), D.astype(np.float32), output=1); L = cielo(D); h = r['primID'] >= 0
    if h.any(): L[:, h] = busca(r['primID'][h], r['u'][h], r['v'][h], P[h] + D[h] * r['tfar'][h][:, None])
    return L, r['tfar']
def junta(a):                                                        # promedio de lo que llega a cada punto, pesado por el coseno
    P, N, sem, nr = a; N = N.copy(); N[~(np.linalg.norm(N, axis=1) > .5)] = (0, 1, 0); r = np.random.default_rng(sem); n = len(P); T = np.where(np.abs(N[:, 1:2]) > .9, [[1., 0, 0]], [[0., 1, 0]]); T = np.cross(T, N); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(N, T); g = r.random((n, 2)); S = np.zeros((len(MM), n, 3), np.float32); O = P + N * .015
    for k in range(nr): u = (g[:, 0] + (k + .5) / nr) % 1; v = (g[:, 1] + k * .6180339887) % 1; ra = np.sqrt(u)[:, None]; f = (v * 2 * np.pi)[:, None]; S += traza(O, T * (ra * np.cos(f)) + B * (ra * np.sin(f)) + N * np.sqrt(np.maximum(0, 1 - ra * ra)))[0]
    return np.nan_to_num(S / nr)
def solea(a):                                                        # le da el sol? y de noche, los faroles
    P, N, _s, _r = a; R = np.zeros((len(MM), len(P), 3), np.float32); O = (P + N * .02).astype(np.float32)
    for i, m in enumerate(MM):
        if m['sol'].any(): c = np.maximum(N @ m['ds'], 0); k = np.flatnonzero(c > 0); d = H.ESC.run(O[k], np.tile(m['ds'].astype(np.float32), (len(k), 1)), query='DISTANCE'); R[i, k] = (c[k] * (d > 1e5))[:, None] * m['sol']
        if m['vela']:
            for l in G['LUCES']:
                dd = l - P; r2 = np.einsum('ij,ij->i', dd, dd); k = np.flatnonzero((r2 < 150) & (np.einsum('ij,ij->i', dd, N) > 0))
                if not len(k): continue
                e = dd[k]; q = np.sqrt(r2[k]); u = e / q[:, None]; t = H.ESC.run(O[k], u.astype(np.float32), query='DISTANCE'); w = (1 - r2[k] / 150) ** 2; R[i, k] += (w * np.einsum('ij,ij->i', u, N[k]) / (r2[k] * .55 + .35) * (t > q - .30))[:, None] * np.array([1., .46, .135]) * m['vela'] * .36
    return np.nan_to_num(R)
def esfera(a):                                                       # sondas en el aire: promedio y direccion de donde viene la luz
    P, _n, sem, nr = a; n = len(P); g = np.random.default_rng(sem).random((n, 2)); A = np.zeros((4, len(MM), n, 3), np.float32); cerca = np.zeros(n)
    for k in range(nr): z = 1 - 2 * ((g[:, 0] + (k + .5) / nr) % 1); f = ((g[:, 1] + k * .6180339887) % 1) * 2 * np.pi; s = np.sqrt(np.maximum(0, 1 - z * z)); D = np.stack([s * np.cos(f), z, s * np.sin(f)], 1); L, t = traza(P, D); cerca += t < .40; A[0] += L; [A.__setitem__(j + 1, A[j + 1] + L * D[:, j][None, :, None]) for j in range(3)]
    return A / nr, cerca / nr
def corre(fn, P, N, que, nr=0, eje=1):
    t = time.time(); L = 40000
    with Pool(H.PROCESOS, inicia, (EN_DISCO,)) as pool:
        it = pool.imap(fn, [(P[i:i + L], N[i:i + L], i, nr) for i in range(0, len(P), L)])
        if eje is None: R = list(it)
        else:
            R = np.zeros((len(MM), len(P), 3), np.float32)
            for i, q in enumerate(it): R[:, i * L:i * L + q.shape[1]] = q
    print(f'{que}: {len(P)/1e6:.2f} M puntos en {time.time()-t:.0f} s', flush=True); return R

def pixeles(UV, C, I):                                               # igual que en hornear.py: que paño ocupa cada pixel, y que punto de la plaza es
    de = np.full((LADO, LADO), -1, np.int32)
    for t in range(len(UV)):
        p = UV[t]; x0, y0 = np.floor(p.min(0) - 1).astype(int); x1, y1 = np.ceil(p.max(0) + 1).astype(int); c = C[t]; x0 = max(x0, I['X'][c]); y0 = max(y0, I['Y'][c]); x1 = min(x1, I['X'][c] + I['wr'][c]); y1 = min(y1, I['Y'][c] + I['hr'][c]); xs, ys = np.arange(x0, x1) + .5, np.arange(y0, y1) + .5
        if not len(xs) or not len(ys): continue
        s = np.sign((p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[1, 1] - p[0, 1]) * (p[2, 0] - p[0, 0])) or 1; ok = np.ones((len(ys), len(xs)), bool)
        for j in range(3): a, e = p[j], p[(j + 1) % 3] - p[j]; L = np.hypot(*e) or 1; ok &= s * (e[0] * (ys[:, None] - a[1]) - e[1] * (xs[None] - a[0])) / L > -1.1
        de[y0:y1, x0:x1][ok] = c
    yy, xx = np.nonzero(de >= 0); c = de[yy, xx]; u, v = xx + .5 - I['X'][c] - 1.5, yy + .5 - I['Y'][c] - 1.5; gi = I['gi'][c]; u, v = np.where(gi, v, u), np.where(gi, u, v)
    return de, yy, xx, H.punto(I, c, u, v), I['N'][c]
def limpia(M, de, pasos=(1, 2, 3)):                                  # saca el grano sin mezclar un paño con otro ni borrar los bordes de sombra
    for p in pasos:
        lu = M.mean(-1); S = M.copy(); W = np.ones(de.shape, np.float32)
        for dy, dx in ((0, p), (0, -p), (p, 0), (-p, 0), (p, p), (-p, -p), (p, -p), (-p, p)):
            q = np.roll(M, (dy, dx), (0, 1)); w = (np.roll(de, (dy, dx), (0, 1)) == de) * np.exp(-np.abs(np.roll(lu, (dy, dx), (0, 1)) - lu) / (lu * .30 + 1e-4)) * (.7 if dy and dx else 1); S += q * w[..., None]; W += w
        M = S / W[..., None]
    return M
def velas_pulperia():                                                # las velas de adentro: por la puerta abierta, la luz sale a la vereda
    return [[x, z, -y] for x, y, z in json.load(open(os.path.join(H.AQUI, 'pulperia/planos.json')))['velas']]
def faroles():                                                       # los mismos que luces() en visor.js
    L = json.load(open(os.path.join(RAIZ, 'mundo/plaza/faroles.json'))); q = [l[:3] for i, l in enumerate(L) if (i % 2 if abs(l[2]) < 17.5 and abs(l[0]) < 67 else (i * .6180339) % 1 < .58)]
    q += [[x + math.cos(g) * 1.45 - math.sin(g) * 1.6, 1.95, z - math.sin(g) * 1.45 - math.cos(g) * 1.6] for x, z, g in ((-50, 60, .5), (-41, 66, 1.1), (34, 60, 2.2))] + [[x, .5, z] for x, z in ((-45.5, 63), (31, 64.5), (12, 58))]; q += velas_pulperia(); return np.array(q) - [0, .04, 0]

def main():
    P = H.cargar(); f = H.suelo(); gv, gf = H.malla(f)
    import trimesh; col = {m.visual.material.name: np.array(m.visual.material.baseColorFactor[:3]) / 255. for m in trimesh.load(os.path.join(H.AQUI, 'plaza.glb'), process=False).geometry.values()}
    V, F, b, kl, al, ve, ini = [gv], [gf], len(gv), [np.zeros(len(gf), np.int8)], [np.zeros((len(gf), 3))], [np.zeros(len(gf), bool)], []
    n0 = len(gf)
    for nom, v, c, _g, mat in P: ini.append(n0); n0 += len(c); V.append(v); F.append(c + b); b += len(v); kl.append(np.full(len(c), 2 if H.MENUDO.match(nom) else 1, np.int8)); al.append(np.tile(albedo(mat, col[mat]), (len(c), 1))); ve.append(np.full(len(c), mat == 'ventana_luz'))
    cb = os.path.join(H.AQUI, 'ciudad.bin')                            # las casas de afuera (blender/ciudad.mjs): tapan luz y devuelven la del piso que tienen al pie
    n1 = sum(map(len, F))
    if os.path.exists(cb): v = np.fromfile(cb, np.float32).reshape(-1, 3); m = len(v) // 3; V.append(v); F.append(np.arange(m * 3).reshape(-1, 3) + b); b += len(v); kl.append(np.zeros(m, np.int8)); al.append(np.zeros((m, 3))); ve.append(np.zeros(m, bool))
    v, c, mm, co = H.cabildo(); n2 = sum(map(len, F)); V.append(v); F.append(c + b); b += len(v); kl.append(np.full(len(c), 2, np.int8)); al.append(np.array([albedo(co[m][0], np.array(co[m][1])) for m in mm])); ve.append(np.zeros(len(c), bool))      # el Cabildo por dentro: un color por cara. Su propia imagen de luz la hace cabildo/hornear.py
    V, F, kl, al, ve = map(np.concatenate, (V, F, kl, al, ve)); O, C, UV, I = H.despliega(P); prim = np.array(ini)[O[:, 0]] + O[:, 1]; uvt = np.zeros((len(F), 3, 2), np.float32); uvt[prim] = UV; comparte(V=V, F=F, clase=kl, UV=uvt, LUCES=faroles()); print('faroles', len(G['LUCES']))
    t = time.time(); de, yy, xx, Qa, Na = pixeles(UV, C, I); ce = distance_transform_edt(de < 0, return_distances=False, return_indices=True); alA = np.zeros((C.max() + 1, 3)); alA[C] = al[prim]; alA = alA[de[yy, xx]].astype(np.float32); veA = np.zeros(C.max() + 1, bool); veA[C] = ve[prim]; veA = veA[de[yy, xx]]; print(f'{len(yy)/1e6:.1f} M pixeles de pared, {time.time()-t:.0f} s', flush=True)
    # piso: fino en la plaza, uno de cada cuatro mas lejos
    e = (np.arange(NP) + .5) / NP * AREA - AREA / 2; ex, ez = e + CENTRO[0], e + CENTRO[1]; fin = (np.abs(ex)[None] < 165) & (ez > -178)[:, None] & (ez < 170)[:, None]; gru = (np.arange(NP) % 4 == 1)[None] & (np.arange(NP) % 4 == 1)[:, None]; pj, pi_ = np.nonzero(fin | gru); cp = distance_transform_edt(~(fin | gru), return_distances=False, return_indices=True)
    x, z = ex[pi_], ez[pj]; Qp = np.stack([x, f(x, z), z], 1); h = .3; Np = np.stack([f(x - h, z) - f(x + h, z), np.full(len(x), 2 * h), f(x, z - h) - f(x, z + h)], 1); Np /= np.linalg.norm(Np, axis=1, keepdims=True); emp = (np.abs(x) < 66.6) & (np.abs(z) < 16.8); alP = np.where(emp[:, None], [[.20, .165, .115]], [[.27, .175, .096]]).astype(np.float32); alP[Qp[:, 1] < -7.6] = (.12, .09, .06)
    # enterrado: lo que quedo adentro de una casa cerrada, debajo de una vereda o debajo del terreno. Ahi la luz da cero, y ese negro se colaba en los cordones, en las veredas y en el pie del Fuerte. Toma la del piso libre mas cercano
    H.abre(V, F); ho = H.ESC.run((Qp + [0, .01, 0]).astype(np.float32), np.tile(np.float32([0, 1, 0]), (len(Qp), 1)), output=1); hp = ho['primID']; T = V[F[np.maximum(hp, 0)]]; arriba = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])[:, 1] > 0; ent = (hp >= 0) & ((hp < n0) | (hp >= n1) | arriba | (ho['tfar'] < .5))
    va = np.zeros((NP, NP), bool); va[pj[~ent], pi_[~ent]] = True; cp = distance_transform_edt(~va, return_distances=False, return_indices=True); print(f'piso enterrado: {ent.mean():.3f}', flush=True)
    mi = np.flatnonzero(kl == 2); T = V[F[mi]]; Qm = T.mean(1); Nm = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); Nm /= np.maximum(np.linalg.norm(Nm, axis=1), 1e-9)[:, None]; alM = al[mi].astype(np.float32); veM = ve[mi]; dos = lambda a, b: np.where((mi >= n2)[None, :, None], a, (a + b) / 2)      # lo menudo se ve de los dos lados; las paredes del Cabildo, de uno
    VENT = np.array([1., .33, .047]) * .85
    k = len(MM); os.makedirs(PASES, exist_ok=True); hay = lambda n: os.path.exists(f'{PASES}/{n}.npz'); trae = lambda n: [(lambda z: [np.nan_to_num(z[c]) for c in 'apm'])(np.load(f'{PASES}/{n}.npz'))][0]; guarda = lambda n, a, p, m: np.savez(f'{PASES}/{n}.npz', a=a, p=p, m=m)
    if hay('sol'): Da, Dp, Dm = trae('sol')
    else: Da, Dp = corre(solea, Qa, Na, 'sol y faroles en paredes'), corre(solea, Qp, Np, 'en el piso'); Dm = dos(corre(solea, Qm, Nm, 'en lo menudo'), corre(solea, Qm, -Nm, 'del otro lado')); guarda('sol', Da, Dp, Dm)
    Ba, Bp, Bm = np.zeros_like(Da), np.zeros_like(Dp), np.zeros_like(Dm)
    def arma():
        Ra = np.zeros((k, LADO, LADO, 3), np.float16); Rp = np.zeros((k, NP, NP, 3), np.float16); Rm = np.zeros((k, len(F), 3), np.float16)
        for q in range(k): M = np.zeros((LADO, LADO, 3), np.float32); M[yy, xx] = (Da[q] + Ba[q]) * alA + (veA[:, None] * VENT if MM[q]['vela'] else 0); Ra[q] = M[tuple(ce)]; M = np.zeros((NP, NP, 3), np.float32); M[pj, pi_] = (Dp[q] + Bp[q]) * alP; Rp[q] = M[tuple(cp)]; Rm[q, mi] = (Dm[q] + Bm[q]) * alM + (veM[:, None] * VENT if MM[q]['vela'] else 0)
        comparte(Ra=Ra, Rp=Rp, Rm=Rm)
    for vez, nr in enumerate((6, 8, RAYOS)):
        if hay(f'rebote{vez}'): Ba, Bp, Bm = trae(f'rebote{vez}'); continue
        arma(); Ba = corre(junta, Qa, Na, f'rebote {vez+1}, paredes', nr); Bp = corre(junta, Qp, Np, f'rebote {vez+1}, piso', nr * (1 if vez < 2 else 3)); Bm = dos(corre(junta, Qm, Nm, 'menudo', 8), corre(junta, Qm, -Nm, 'menudo', 8)); guarda(f'rebote{vez}', Ba, Bp, Bm)
    arma(); tab = {}
    # sondas: 240 x 240 lugares cada 1,25 m, a cuatro alturas
    ns, alt = 240, [.35, 1.7, 4.5, 10.]; sx = -150 + (np.arange(ns) + .5) * 1.25; sz = -170 + (np.arange(ns) + .5) * 1.25; SZ, SX = np.meshgrid(sz, sx, indexing='ij'); Qs = np.concatenate([np.stack([SX, np.maximum(f(SX, SZ), 0) + a, SZ], 2).reshape(-1, 3) for a in alt]); r = corre(esfera, Qs, Qs, 'sondas', 96, None); As = np.concatenate([a for a, _ in r], 2).reshape(4, k, 4, ns, ns, 3); mal = (np.concatenate([c for _, c in r]) > .45).reshape(4, ns, ns); print('sondas adentro de una pared', mal.mean(axis=(1, 2)))
    for q in range(k): 
        for a in range(4): c = distance_transform_edt(mal[a], return_distances=False, return_indices=True); As[:, q, a] = As[:, q, a][(slice(None),) + tuple(c)]
    for q, (nom, _h) in enumerate(MOM):
        noche = MM[q]['vela'] > 0; M = np.zeros((LADO, LADO, 3), np.float32); M[yy, xx] = Ba[q]; M = limpia(M, de)
        if noche: D = np.zeros_like(M); D[yy, xx] = Da[q]; M += limpia(D, de, (1,))
        M = M[tuple(ce)]; J = np.zeros((NP, NP, 3), np.float32); J[pj, pi_] = Bp[q]; J = J[tuple(cp)]; J = limpia(J, np.zeros((NP, NP), int), (1,))
        if noche: D = np.zeros_like(J); D[pj, pi_] = Dp[q]; J += D[tuple(cp)]
        top = float(max(np.percentile(M[yy, xx], 99.7), np.percentile(J[pj, pi_], 99.9))) * 1.1; enc = lambda A: Image.fromarray((np.sqrt(np.clip(A / top, 0, 1)) * 255 + .5).astype(np.uint8)); enc(M).save(os.path.join(RAIZ, f'recursos/tex/luz_{nom}.webp'), quality=80, method=5); enc(J).save(os.path.join(RAIZ, f'recursos/tex/luz_{nom}_piso.webp'), quality=88, method=5)
        L0 = As[0, q]; ts = float(np.percentile(L0, 99.9)) * 1.1; S = np.zeros((4 * ns, 4 * ns, 3)); 
        for a in range(4):
            S[a * ns:(a + 1) * ns, :ns] = np.sqrt(np.clip(L0[a] / ts, 0, 1))
            for j in range(3): S[a * ns:(a + 1) * ns, (j + 1) * ns:(j + 2) * ns] = np.clip(2 * As[j + 1, q, a] / np.maximum(L0[a], 1e-6) * .25 + .5, 0, 1)
        Image.fromarray((S * 255 + .5).astype(np.uint8)).save(os.path.join(RAIZ, f'recursos/tex/luz_{nom}_sondas.webp'), quality=90, method=5); ab = Bp[q][(np.abs(Qp[:, 0]) < 40) & (Qp[:, 2] > 40) & (Qp[:, 2] < 80)].mean(0); tab[nom] = dict(top=round(top, 5), sondas=round(ts, 5), abierto=[round(float(v), 5) for v in ab]); print(nom, tab[nom], [os.path.getsize(os.path.join(RAIZ, f'recursos/tex/luz_{nom}{s}.webp')) // 1024 for s in ('', '_piso', '_sondas')], flush=True)
    json.dump(tab, open(os.path.join(RAIZ, 'recursos/tex/luz.json'), 'w'))
if __name__ == '__main__': main()
