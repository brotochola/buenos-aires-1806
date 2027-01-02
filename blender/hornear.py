# Hornea las sombritas de los rincones (oclusion ambiental): cuanto lugar libre hay alrededor de cada punto de pared, techo y piso.
# No depende de la hora: se hace una vez por cada cambio del modelo. Despues de plaza.py y antes de chico.mjs.
#   pip install numpy scipy trimesh embreex pillow
# Sale:  recursos/tex/ao.webp       paredes y techos, desplegados en una sola imagen (el despliegue, "uv", lo arma este archivo)
#        recursos/tex/ao_piso.webp  el suelo visto desde arriba
#        blender/ao.bin y ao.json: el uv de cada vertice, que chico.mjs mete en plaza.glb
import json, os, re, sys, time
import numpy as np, trimesh
from multiprocessing import Pool
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.ndimage import distance_transform_edt, gaussian_filter
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI)
LADO, RADIO, RAYOS, AREA, CENTRO = 4096, 2.2, 48, 720, (0, -10)      # RADIO: hasta donde un vecino hace sombra, en metros
# lo menudo o curvo no se despliega: lleva un valor por vertice (el uv apunta a una rampa de grises en el borde de la imagen)
MENUDO = re.compile(r'^(mercado__(?!ladrillo|teja)|.*__(urna|hierro|bronce|tela|fruta|cuero|paja|cal_cupula|madera))')
RAMPA = 256
PROCESOS = int(os.environ.get('PROCESOS') or min(os.cpu_count(), 12))                                    # cada uno arma su copia de la escena: unos 400 MB

def densidad(c):                                                     # metros por pixel segun donde este: 11 cm en la plaza, 70 lejos
    d = np.maximum(np.maximum(np.abs(c[:, 0]) - 86, 0), np.maximum(np.maximum(-158 - c[:, 2], c[:, 2] - 122), 0))
    return np.clip(.115 + d * .0085, .115, .70)

def cargar():
    s = trimesh.load(os.path.join(AQUI, 'plaza.glb'), process=False); P = []
    for n in s.graph.nodes_geometry:
        M, g = s.graph[n]; m = s.geometry[g]; nom = n if '__' in n else g
        if nom.startswith('pz_'): continue
        P.append((nom, trimesh.transform_points(np.asarray(m.vertices, float), M), np.asarray(m.faces), g, m.visual.material.name))
    return P

def cabildo(paso=1.5):                                               # el Cabildo de la galeria para adentro (npm run cabildo) no va en plaza.glb ni en su imagen de luz, pero tapa. En cuadrados de hasta paso metros
    V, F, M, b = [], [], [], 0; J = json.load(open(os.path.join(AQUI, 'cabildo/planos.json')))
    for m, p, _n, _r in J['planos']:
        p = np.array(p); w, h = [max(1, int(np.ceil(max(np.linalg.norm(p[i] - p[j]), np.linalg.norm(p[k] - p[l])) / paso))) for i, j, k, l in ((0, 1, 3, 2), (0, 3, 1, 2))]; t, s = np.meshgrid(np.linspace(0, 1, h + 1), np.linspace(0, 1, w + 1), indexing='ij'); s, t = s.reshape(-1, 1), t.reshape(-1, 1)
        V.append(p[0] * (1 - s) * (1 - t) + p[1] * s * (1 - t) + p[2] * s * t + p[3] * (1 - s) * t); i = (np.arange(h)[:, None] * (w + 1) + np.arange(w)).ravel() + b; F += [np.stack([i, i + 1, i + w + 2], 1), np.stack([i, i + w + 2, i + w + 1], 1)]; M += [m] * (2 * w * h); b += (w + 1) * (h + 1)
    return np.concatenate(V), np.concatenate(F), M, J['color']

def suelo():                                                         # mismo terreno que terreno.js
    sys.path.insert(0, AQUI); G = json.load(open(os.path.join(AQUI, 'planta.json')))['fuerte']; F = np.array(G)
    sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    def f(x, z):
        d = np.full(x.shape, 1e9); s = np.ones(x.shape)
        for i in range(len(F)):
            a, b = F[i], F[i - 1]; e = b - a; wx, wz = x - a[0], z - a[1]; t = np.clip((wx * e[0] + wz * e[1]) / (e @ e), 0, 1); d = np.minimum(d, (wx - e[0] * t) ** 2 + (wz - e[1] * t) ** 2)
            c = ((a[1] > z) != (b[1] > z)) & (x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1] + 1e-12) + a[0]); s = np.where(c, -s, s)
        d = np.where((x > -140) & (x < 130) & (z > 70) & (z < 262), s * np.sqrt(d), 99)
        rz = np.sin(x * .031) * 4 + np.sin(x * .011 + 2) * 7 + np.sin(x * .09) * 1.2; b = -7.6 * sm(186, 232, z + rz * .6) - 1.2 * sm(238, 330, z); q = np.minimum(b, -2.9)
        return np.where((x > -26) & (x < -19.6) & (z > -173) & (z < -167), -3.2, np.where(d < 0, np.where(d < -4, 0, q - q * -d / 4), np.minimum(b, -2.9 * (1 - sm(5, 9.5, d)) * (1 - sm(186, 215, z)))))
    return f

def malla(f):                                                        # la misma grilla que dibuja el juego (GRILLA en terreno.js). Con otra, en las bajadas el piso calculado quedaba por debajo del dibujado, a oscuras
    X, Z = np.meshgrid(np.arange(-330, 330.1, 2.4), np.arange(-290, 331.7, 2.4), indexing='ij'); v = np.stack([X, f(X, Z), Z], 2).reshape(-1, 3); nz = X.shape[1]; i = (np.arange(X.shape[0] - 1)[:, None] * nz + np.arange(nz - 1)).ravel()
    return v, np.concatenate([np.stack([i, i + 1, i + nz], 1), np.stack([i + 1, i + nz + 1, i + nz], 1)])

ESC = None
def abre(V, F):
    global ESC
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    ESC = rs.EmbreeScene(); TriangleMesh(ESC, V[F].astype(np.float32))
def rayos(a):                                                        # a: puntos, normales y semilla. Devuelve 0 (encerrado) a 1 (abierto)
    P, N, sem = a; r = np.random.default_rng(sem); n = len(P); T = np.where(np.abs(N[:, 1:2]) > .9, [[1., 0, 0]], [[0., 1, 0]]); T = np.cross(T, N); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(N, T); ac = np.zeros(n, np.float32); g = r.random((n, 2))
    for k in range(RAYOS):
        u = (g[:, 0] + (k + .5) / RAYOS) % 1; v = (g[:, 1] + k * .6180339887) % 1; ra = np.sqrt(u)[:, None]; f = (v * 2 * np.pi)[:, None]
        D = T * (ra * np.cos(f)) + B * (ra * np.sin(f)) + N * np.sqrt(np.maximum(0, 1 - ra * ra))
        d = ESC.run((P + N * .012).astype(np.float32), D.astype(np.float32), query='DISTANCE'); ac += np.where(d < RADIO, 1 - (np.maximum(d, 0) / RADIO) ** 1.2, 0)
    return 1 - ac / RAYOS
def calcula(pool, P, N, que):
    t = time.time(); L = 60000; R = pool.map(rayos, [(P[i:i + L], N[i:i + L], i) for i in range(0, len(P), L)], chunksize=1); print(f'{que}: {len(P)/1e6:.2f} M puntos en {time.time()-t:.0f} s', flush=True); return np.concatenate(R)

def despliega(P):                                                    # junta las caras vecinas del mismo plano en un paño y acomoda los paños en estantes
    F, O, base = [], [], 0
    for i, (nom, v, f, *_x) in enumerate(P):
        if MENUDO.match(nom): continue
        F.append(v[f]); O.append(np.stack([np.full(len(f), i), np.arange(len(f))], 1))
    T = np.concatenate(F); O = np.concatenate(O); n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); ar = np.linalg.norm(n, axis=1); n /= np.maximum(ar, 1e-12)[:, None]
    q = np.round(T.reshape(-1, 3) * 500).astype(np.int64); nq = np.round(n * 40).astype(np.int64); cl = np.concatenate([np.repeat(O[:, :1], 3, 0), np.repeat(nq, 3, 0), q], 1)      # se unen si comparten vertice, normal y malla
    _, id = np.unique(cl, axis=0, return_inverse=True); id = id.ravel(); m = len(T); g = coo_matrix((np.ones(m * 3), (np.repeat(np.arange(m), 3), m + id)), shape=(m + id.max() + 1,) * 2); _, C = connected_components(g, directed=False); _, C = np.unique(C[:m], return_inverse=True); C = C.ravel(); k = C.max() + 1
    # ejes del paño: horizontal y vertical en las paredes; en los techos y pisos, el lado mas largo
    o = np.lexsort((ar, C)); ult = o[np.r_[np.flatnonzero(np.diff(C[o])), len(o) - 1]]; Nc = n[ult]; e = np.roll(T[ult], -1, 1) - T[ult]; l = np.linalg.norm(e, axis=2); e = e[np.arange(k), l.argmax(1)]; e /= np.maximum(np.linalg.norm(e, axis=1), 1e-9)[:, None]
    U = np.cross([[0., 1, 0]], Nc); pl = np.abs(Nc[:, 1]) > .3; U[pl] = e[pl]; U /= np.maximum(np.linalg.norm(U, axis=1), 1e-9)[:, None]; W = np.cross(Nc, U)
    a = np.einsum('ijk,ik->ij', T, U[C]); b = np.einsum('ijk,ik->ij', T, W[C]); mi = lambda x: np.minimum.reduceat(x[np.argsort(C, kind='stable')].min(1), np.r_[0, np.flatnonzero(np.diff(np.sort(C))) + 1]); a0, b0, a1, b1 = mi(a), mi(b), -mi(-a), -mi(-b)
    cen = U * ((a0 + a1) / 2)[:, None] + W * ((b0 + b1) / 2)[:, None] + Nc * np.einsum('ij,ij->i', Nc, T[ult][:, 0])[:, None]; dens = densidad(cen)
    for vez in range(30):
        w = np.ceil((a1 - a0) / dens).astype(int) + 1; h = np.ceil((b1 - b0) / dens).astype(int) + 1; gi = h > w; wr, hr = np.where(gi, h, w) + 2, np.where(gi, w, h) + 2; wr = np.minimum(wr, LADO)      # +2: un pixel de margen por lado
        or_ = np.lexsort((-wr, -hr)); X = np.zeros(k, int); Y = np.zeros(k, int); x, y, alto = 0, 4, 0
        for i in or_:
            if x + wr[i] > LADO: y += alto; x = 0; alto = 0
            if not alto: alto = hr[i]
            X[i], Y[i] = x, y; x += wr[i]
        if y + alto <= LADO: break
        dens = dens * 1.035
    print(f'{m} caras en {k} paños, {vez} ajustes, usa {(y+alto)/LADO*100:.0f}% de la imagen, plaza a {dens.min()*100:.0f} cm por pixel', flush=True)
    u = (a - a0[C][:, None]) / dens[C][:, None]; v = (b - b0[C][:, None]) / dens[C][:, None]; gg = gi[C][:, None]; UV = np.stack([np.where(gg, v, u) + X[C][:, None] + 1.5, np.where(gg, u, v) + Y[C][:, None] + 1.5], 2)      # en pixeles, al centro
    info = dict(X=X, Y=Y, wr=wr, hr=hr, gi=gi, dens=dens, a0=a0, b0=b0, a1=a1, b1=b1, U=U, W=W, N=Nc, d=np.einsum('ij,ij->i', Nc, T[ult][:, 0])); return O, C, UV, info

def punto(I, c, u, v):                                               # el punto de la plaza que le toca a cada pixel. Nunca mas alla del borde del paño: en una moldura de 8 cm el segundo pixel caia adentro de la pared, y quedaba negra
    D = I['dens'][c]; an, al = I['a1'][c] - I['a0'][c], I['b1'][c] - I['b0'][c]; ma, mb = np.minimum(.02, an * .25), np.minimum(.02, al * .25)
    return I['U'][c] * (I['a0'][c] + np.clip(u * D, ma, an - ma))[:, None] + I['W'][c] * (I['b0'][c] + np.clip(v * D, mb, al - mb))[:, None] + I['N'][c] * I['d'][c][:, None]
def main():
    P = cargar(); f = suelo(); gv, gf = malla(f); g = np.arange(-340, 341, 2.)
    V, F, b = [gv], [gf], len(gv)
    for _, v, c, *_x in P: V.append(v); F.append(c + b); b += len(v)
    v, c, *_ = cabildo(); V.append(v); F.append(c + b); b += len(v)
    V, F = np.concatenate(V), np.concatenate(F); O, C, UV, I = despliega(P)
    with Pool(PROCESOS, abre, (V, F)) as pool:
        # que pixeles toca cada paño: se calculan los que caen cerca de alguna de sus caras
        A = np.full((LADO, LADO), 255, np.uint8); de = np.full((LADO, LADO), -1, np.int32)
        for t in range(len(UV)):
            p = UV[t]; x0, y0 = np.floor(p.min(0) - 1).astype(int); x1, y1 = np.ceil(p.max(0) + 1).astype(int); c = C[t]; x0 = max(x0, I['X'][c]); y0 = max(y0, I['Y'][c]); x1 = min(x1, I['X'][c] + I['wr'][c]); y1 = min(y1, I['Y'][c] + I['hr'][c]); xs, ys = np.arange(x0, x1) + .5, np.arange(y0, y1) + .5
            if not len(xs) or not len(ys): continue
            q = p - p[[1, 2, 0]]; s = np.sign((p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[1, 1] - p[0, 1]) * (p[2, 0] - p[0, 0])) or 1; ok = np.ones((len(ys), len(xs)), bool)
            for j in range(3):
                a, e = p[j], p[(j + 1) % 3] - p[j]; L = np.hypot(*e) or 1; ok &= s * (e[0] * (ys[:, None] - a[1]) - e[1] * (xs[None] - a[0])) / L > -1.1
            de[y0:y1, x0:x1][ok] = c
        yy, xx = np.nonzero(de >= 0); c = de[yy, xx]; u, v = xx + .5 - I['X'][c] - 1.5, yy + .5 - I['Y'][c] - 1.5; gi = I['gi'][c]; u, v = np.where(gi, v, u), np.where(gi, u, v)
        Q = punto(I, c, u, v); ao = calcula(pool, Q, I['N'][c], 'paredes y techos'); M = np.zeros((LADO, LADO), np.float32); M[yy, xx] = ao
        ce = distance_transform_edt(de < 0, return_distances=False, return_indices=True); M = M[tuple(ce)]; M[0:4] = np.clip((np.arange(LADO) + .5) / RAMPA, 0, 1)      # rellena lo vacio con el vecino, y arriba la rampa
        Image.fromarray((np.clip(M, 0, 1) * 255 + .5).astype(np.uint8)).convert('RGB').save(os.path.join(RAIZ, 'recursos/tex/ao.webp'), quality=82, method=5)
        # piso: solo donde hay algo a menos de RADIO; el resto queda en blanco
        g = (np.arange(LADO) + .5) / LADO * AREA - AREA / 2; oc = np.zeros((LADO, LADO), bool); T = V[F[len(gf):]]; T = T[(T[:, :, 1].min(1) < 2.2)]; l = np.linalg.norm(T - np.roll(T, 1, 1), axis=2).max(1)
        for j in np.linspace(0, 1, 60):
            for w in (T[:, 0] + (T[:, 1] - T[:, 0]) * j, T[:, 1] + (T[:, 2] - T[:, 1]) * j, T[:, 2] + (T[:, 0] - T[:, 2]) * j):
                a = ((w[:, 0] - CENTRO[0] + AREA / 2) / AREA * LADO).astype(int); e = ((w[:, 2] - CENTRO[1] + AREA / 2) / AREA * LADO).astype(int); k = (a >= 0) & (e >= 0) & (a < LADO) & (e < LADO) & (w[:, 1] < 2.6); oc[e[k], a[k]] = True
        yy, xx = np.nonzero(distance_transform_edt(~oc) * AREA / LADO < RADIO); x, z = g[xx] + CENTRO[0], g[yy] + CENTRO[1]; Q = np.stack([x, f(x, z), z], 1); ao = calcula(pool, Q, np.tile([[0., 1, 0]], (len(Q), 1)), 'piso'); M = np.ones((LADO, LADO), np.float32); M[yy, xx] = ao
        M = gaussian_filter(M, .7); Image.fromarray((np.clip(M, 0, 1) * 255 + .5).astype(np.uint8)).convert('RGB').save(os.path.join(RAIZ, 'recursos/tex/ao_piso.webp'), quality=82, method=5)
        # uv de cada vertice. Un vertice que esta en dos paños se duplica
        bin_, meta, off = [], {}, 0; me = [(i, trimesh.Trimesh(v, c, process=False).vertex_normals) for i, (nom, v, c, *_x) in enumerate(P) if MENUDO.match(nom)]
        pv = np.concatenate([P[i][1] for i, _ in me]); pn = np.concatenate([n for _, n in me]); aov = np.maximum(calcula(pool, pv, pn, 'lo menudo'), calcula(pool, pv, -pn, 'lo menudo, del otro lado')); k = 0; luz = {}
        for i, n in me: luz[i] = aov[k:k + len(n)]; k += len(n)
    for i, (nom, v, c, geo, mat) in enumerate(P):
        if i in luz: viejo = np.arange(len(v)); ind = c.ravel(); uv = np.stack([np.clip(luz[i], .02, .98) * RAMPA, np.full(len(v), 2.)], 1)
        else:
            s = O[:, 0] == i; uvt = UV[s].reshape(-1, 2); cl = np.concatenate([c.ravel()[:, None], np.repeat(C[s], 3)[:, None]], 1); un, pr, ind = np.unique(cl, axis=0, return_index=True, return_inverse=True); ind = ind.ravel(); viejo = un[:, 0]; uv = uvt[pr]
        uv = np.clip(np.round(uv / LADO * 65535), 0, 65535).astype(np.uint16); r = [viejo.astype(np.uint32), ind.astype(np.uint32), uv]; meta[f'{nom}|{mat}'] = [off, len(viejo), len(ind)]; bin_ += [x.tobytes() for x in r]; off += sum(x.nbytes for x in r)
    open(os.path.join(AQUI, 'ao.bin'), 'wb').write(b''.join(bin_)); json.dump(meta, open(os.path.join(AQUI, 'ao.json'), 'w')); print('vertices', sum(len(p[1]) for p in P), '->', sum(m[1] for m in meta.values()))
if __name__ == '__main__': main()
