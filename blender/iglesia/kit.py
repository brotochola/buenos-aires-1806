# Las herramientas con que se arman los altares y los muebles de San Ignacio (blender/iglesia/cosas.py): molduras que recorren un camino, tablas con un hueco en arco, nichos con su concha, piezas de torno.
# Todo se dibuja parado frente a la pared: x a la derecha del que mira, y para arriba, z para el que mira. T lo lleva a su lugar.
import json, math, os
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); TAB = json.load(open(f'{AQUI}/tallas.json')); ANCHO = TAB['_ancho']
M = {}; T = [np.eye(4)]; ZONA = ['']; VELAS, LLAMAS, CAJAS = [], [], []; ARRIBA = np.array([0., 1, 0]); FRENTE = np.array([0., 0, 1])
def v(*a): return np.array(a, float)
def lugar(x, y, z, gira=0.): a = math.radians(gira); T[0] = np.array([[math.cos(a), 0, math.sin(a), x], [0, 1, 0, y], [-math.sin(a), 0, math.cos(a), z], [0, 0, 0, 1]])
def unidad(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def mete(mat, P, N, UV, C, I, tipo=0.):                               # tipo, en lo tallado: 0, el fondo pintado y la talla dorada; .5, todo pintado; 1, todo dorado
    P, N = np.asarray(P, float).reshape(-1, 3), np.asarray(N, float).reshape(-1, 3); N = np.where(np.linalg.norm(N, axis=1, keepdims=True) > 1e-6, N, (0, 1, 0)); UV = np.zeros((len(P), 2)) if UV is None else np.asarray(UV, float).reshape(-1, 2); I = np.asarray(I, np.int64).reshape(-1, 3); g = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); ok = np.linalg.norm(g, axis=1) > 1e-10; I, g = I[ok], g[ok]
    al = (g * N[I].sum(1)).sum(1) < 0; I[al] = I[al][:, ::-1]; C = np.broadcast_to(np.asarray(C, float), (len(P), 3)); R = T[0][:3, :3]; k = np.array(tipo, float); M.setdefault((ZONA[0], mat), []).append((P @ R.T + T[0][:3, 3], unidad(N) @ R.T, UV, C, np.broadcast_to(k, len(P)), I))
def rejilla(nu, nv): i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij'); a = (i * nv + j).ravel(); return np.concatenate([np.stack([a, a + nv, a + 1], 1), np.stack([a + 1, a + nv, a + nv + 1], 1)])
def banda(b): return TAB[b or 'liso']
def parte(L, paso=.45):                                               # corta un camino en tramos cortos: la luz se guarda en las puntas
    R = [L[0]]
    for a, b in zip(L, L[1:]): n = max(1, int(np.ceil(np.linalg.norm(b - a) / paso))); R += [a + (b - a) * k / n for k in range(1, n + 1)]
    return np.array(R)
def corre(perfil, camino, arriba=ARRIBA, lado=1, col=(.3, .2, .1), tipo=1., mat='talla', cierra=False, paso=.45, junta=45):
    # perfil: (cuanto sale, cuanto sube[, talla, tipo]) de abajo para arriba. La talla va en el tramo que termina ahi
    L = np.array(camino, float); L = parte(np.concatenate([L, L[:1]]) if cierra else L, paso); d = unidad(np.diff(L, axis=0)); n = unidad(np.cross(d, arriba)) * lado; a = np.concatenate([n[-1:] if cierra else n[:1], n]); b = np.concatenate([n, n[:1] if cierra else n[-1:]]); ing = (a + b) / np.maximum(1 + (a * b).sum(1, keepdims=True), .25); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))])
    Q = [tuple(q[:2]) for q in perfil]; sg = np.diff(np.array(Q, float), axis=0); ang = [math.atan2(x, y) for x, y in sg]
    def nor(j): return n * math.cos(ang[j]) - arriba * math.sin(ang[j])      # de cada tramo del camino
    for j, q in enumerate(perfil[1:]):
        b_ = q[2] if len(q) > 2 else None; ti = q[3] if len(q) > 3 else (0. if b_ else tipo); v0, v1, al = banda(b_); l = np.hypot(*sg[j]); e = l / al if al else 1
        if l < 1e-6: continue
        N0 = nor(j); Na = unidad(nor(j) + nor(j - 1)) if j and abs(ang[j] - ang[j - 1]) < math.radians(junta) else N0; Nb = unidad(nor(j) + nor(j + 1)) if j + 1 < len(sg) and abs(ang[j] - ang[j + 1]) < math.radians(junta) else N0; (o0, u0), (o1, u1) = Q[j], Q[j + 1]
        suave = np.einsum('ij,ij->i', n[:-1], n[1:]) > math.cos(math.radians(junta)) if len(n) > 1 else []
        def punta(A, k, i): w = A[k]; o = i if i != k else k; c = k - 1 if i == k else k + 1; lim = min(k, c); return unidad(A[k] + A[c]) if 0 <= c < len(n) and suave[lim] else w
        for k in range(len(n)):
            A, B = L[k], L[k + 1]; P = [A + ing[k] * o0 + arriba * u0, B + ing[k + 1] * o0 + arriba * u0, B + ing[k + 1] * o1 + arriba * u1, A + ing[k] * o1 + arriba * u1]; w = [s[k] + (P[0] - A) @ d[k], s[k] + (P[1] - A) @ d[k], s[k] + (P[2] - A) @ d[k], s[k] + (P[3] - A) @ d[k]]; f = ANCHO * e * lado
            mete(mat, P, [punta(Na, k, k), punta(Na, k, k + 1), punta(Nb, k, k + 1), punta(Nb, k, k)], [(w[0] / f, v1), (w[1] / f, v1), (w[2] / f, v0), (w[3] / f, v0)], col, [(0, 1, 2), (0, 2, 3)], ti)
def tabla(f, xs, ys, mat, col, tipo=.5, uv=None): X, Y = np.meshgrid(xs, ys, indexing='ij'); n = X.size; P = np.stack([X, Y, np.full_like(X, f)], -1).reshape(-1, 3); mete(mat, P, np.tile(FRENTE, (n, 1)), uv(P) if uv else np.tile((0, banda(None)[0]), (n, 1)), col, rejilla(len(xs), len(ys)), tipo)
def tramo(a, b, paso=.35): return np.linspace(a, b, max(2, int(np.ceil(abs(b - a) / paso)) + 1))
def placa(x0, x1, y0, y1, z, b=None, col=(.3, .2, .1), tipo=None, mat='talla', veces=None, parado=False):      # un rectangulo de frente, liso o con una talla. parado: el friso va para arriba
    v0, v1, al = banda(b)
    if not b: return tabla(z, tramo(x0, x1), tramo(y0, y1), mat, col, .5 if tipo is None else tipo)
    l, h = (y1 - y0, x1 - x0) if parado else (x1 - x0, y1 - y0); u = veces / 1 if veces else l / (ANCHO * h / al)
    def uv(P): x, y = (P[:, 0] - x0) / (x1 - x0), (P[:, 1] - y0) / (y1 - y0); return np.stack([y * u, v0 + x * (v1 - v0)], 1) if parado else np.stack([x * u, v1 + y * (v0 - v1)], 1)
    tabla(z, tramo(x0, x1), tramo(y0, y1), mat, col, 0. if tipo is None else tipo, uv)
def con_arco(x0, x1, y0, y1, z, cx, w, ya, imp, col, tipo=.5, n=20):  # una tabla con un hueco terminado en arco
    for a, b, c, d in ((x0, cx - w, y0, y1), (cx + w, x1, y0, y1), (cx - w, cx + w, y0, ya)):
        if b - a > 1e-4 and d - c > 1e-4: placa(a, b, c, d, z, None, col, tipo)
    t = np.linspace(math.pi, 0, n + 1); x = cx + w * np.cos(t); y = imp + w * np.sin(t); P = np.concatenate([np.stack([x, y, x * 0 + z], 1), np.stack([x, x * 0 + y1, x * 0 + z], 1)]); k = np.arange(n); mete('talla', P, np.tile(FRENTE, (len(P), 1)), np.tile((0, banda(None)[0]), (len(P), 1)), col, np.concatenate([np.stack([k, k + 1, k + n + 1], 1), np.stack([k + 1, k + n + 2, k + n + 1], 1)]), tipo)
def superficie(P, mat, col, tipo, hacia, uv=None):                    # una rejilla de puntos, con la normal sacada de los vecinos
    nu, nv = P.shape[:2]; a, b = np.gradient(P, axis=0), np.gradient(P, axis=1); N = unidad(np.cross(a, b)); N = np.where((N * hacia).sum(-1, keepdims=True) < 0, -N, N); mete(mat, P, N, np.tile((0, banda(None)[0]), (nu * nv, 1)) if uv is None else uv, col, rejilla(nu, nv), tipo)
def nicho(cx, w, ya, imp, z, prof, col, concha=(.3, .2, .1), tipo_concha=1.):      # el hueco redondo, y arriba la concha
    t = np.linspace(0, math.pi, 21); y = tramo(ya, imp, .3); P = np.stack(np.broadcast_arrays((cx + w * np.cos(t))[:, None], y[None], (z - prof * np.sin(t))[:, None]), -1); superficie(P, 'talla', col, .5, v(cx, 0, z + 3) - P * (1, 0, 1)); placa(cx - w, cx + w, ya - .001, ya, z, None, col)
    X = np.stack([cx + np.cos(t)[:, None] * np.array([0, 1]) * w, np.full((21, 2), ya), z - np.sin(t)[:, None] * np.array([0, 1]) * prof], -1); superficie(X, 'talla', col, .5, ARRIBA)
    a = np.linspace(0, math.pi, 97); f = np.linspace(0, math.pi / 2, 10); A, F = np.meshgrid(a, f, indexing='ij'); g = 1 - .075 * (np.abs(np.cos(A * 6)) ** .7) * np.cos(F) ** .6; P = np.stack([cx + w * g * np.cos(F) * np.cos(A), imp + w * g * np.cos(F) * np.sin(A), z - prof * np.sin(F)], -1); superficie(P, 'talla', concha, tipo_concha, v(cx, imp, z + 1) - P)
def torno(mat, x, y, z, P, col=(.3, .2, .1), tipo=1., n=14, b=None):  # P: (radio, alto)
    P = np.array(P, float); a = np.linspace(0, 2 * math.pi, n + 1); d = np.diff(P, axis=0); nn = unidad(np.stack([d[:, 1], -d[:, 0]], 1))
    for j in range(len(d)):
        q = lambda k, o: unidad(nn[k] + nn[o]) if 0 <= o < len(nn) and nn[k] @ nn[o] > .5 else nn[k]; n0, n1 = q(j, j - 1), q(j, j + 1); X = np.stack([np.stack([x + P[j + e, 0] * np.cos(a), np.full(n + 1, y + P[j + e, 1]), z + P[j + e, 0] * np.sin(a)], 1) for e in (0, 1)], 1); N = np.stack([np.stack([m[0] * np.cos(a), np.full(n + 1, m[1]), m[0] * np.sin(a)], 1) for m in (n0, n1)], 1); mete(mat, X, N, np.tile((0, banda(None)[0]), (2 * n + 2, 1)), col, rejilla(n + 1, 2), tipo)
def caja(x0, x1, y0, y1, z0, z1, mat='madera', col=(.2, .12, .07), tipo=.5, sin=''):      # sin: las caras que no se ven (x X y Y z Z)
    L = [('x', (-1, 0, 0), [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)]), ('X', (1, 0, 0), [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)]), ('y', (0, -1, 0), [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]), ('Y', (0, 1, 0), [(x0, y1, z0), (x0, y1, z1), (x1, y1, z1), (x1, y1, z0)]), ('z', (0, 0, -1), [(x0, y0, z0), (x0, y1, z0), (x1, y1, z0), (x1, y0, z0)]), ('Z', (0, 0, 1), [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)])]
    for c, n, q in L:
        if c in sin: continue
        q = np.array(q, float); nu, nv = (max(2, int(np.ceil(np.linalg.norm(q[k] - q[0]) / .5)) + 1) for k in (1, 3)); a, b = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); P = q[0] + (q[1] - q[0]) * a[..., None] + (q[3] - q[0]) * b[..., None]; mete(mat, P, np.tile(n, (nu * nv, 1)), np.tile((0, banda(None)[0]), (nu * nv, 1)), col, rejilla(nu, nv), tipo)
def barra(a, b, l, mat='hierro', col=(.03, .028, .026), h=None):     # un hierro cuadrado entre dos puntos
    a, b = v(*a), v(*b); d = unidad(b - a); s = unidad(np.cross(d, ARRIBA if abs(d[1]) < .9 else FRENTE)); u = np.cross(s, d); h = h or l
    for p, q, e, f in ((s, u, l, h), (-s, u, l, h), (u, s, h, l), (-u, s, h, l)): mete(mat, [a + p * e / 2 - q * f / 2, a + p * e / 2 + q * f / 2, b + p * e / 2 + q * f / 2, b + p * e / 2 - q * f / 2], np.tile(p, (4, 1)), None, col, [(0, 1, 2), (0, 2, 3)])
PZ = {}; PUESTOS = {}                                                # las piezas escaneadas, y donde va cada copia: se guardan una sola vez
def molde(n):
    from hoja_santos import ORDEN as O
    if n not in PZ: d = np.load(f'{AQUI}/santos/{n}.npz'); i = O.index(n); P = d['P'].astype(float); lo, tam = P.min(0), np.ptp(P, 0); P = lo + np.round((P - lo) / tam * 65535) / 65535 * tam; PZ[n] = [P, d['N'].astype(float), (d['UV'] + (i % 4, i // 4)) / 4, d['I'].astype(np.int64), lo, tam]
    return PZ[n]
def santo(n, x, y, z, alto, gira=0., espejo=False, tinte=(1, 1, 1)):  # una de las piezas escaneadas
    P = molde(n)[0]; a = math.radians(gira); R = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); e = alto / np.ptp(P[:, 1]); k = (-1, 1, 1) if espejo else (1, 1, 1); A = np.eye(4); A[:3, :3] = R * np.array(k) * e; A[:3, 3] = (x, y, z); PUESTOS.setdefault(ZONA[0], []).append((n, T[0] @ A, tinte))
def voluta(x0, x1, y0, y1, z, ancho=.10, sale=.12, vueltas=1.25, col=(.3, .2, .1), cara='cuerda', da=1):      # una ese que termina en caracol en las dos puntas, estirada al rectangulo
    t = np.linspace(-1, 1, 90); k = np.sign(t) * np.abs(t) ** 2.6; th = np.cumsum(k) * (t[1] - t[0]); th *= vueltas * 2 * math.pi / np.abs(th).max() * da; th -= th[45]; P = np.cumsum(np.stack([np.cos(th), np.sin(th)], 1), 0); a = math.atan2(*(P[-20] - P[20])[::-1]); R = np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]]); P = P @ R.T; ob = math.atan2(y1 - y0, x1 - x0) * .8; R = np.array([[math.cos(ob), -math.sin(ob)], [math.sin(ob), math.cos(ob)]]); P = P @ R.T; lo, hi = P.min(0), P.max(0); P = (P - lo) / (hi - lo) * (abs(x1 - x0), abs(y1 - y0)) + (min(x0, x1), min(y0, y1))
    corre([(-ancho / 2, 0), (-ancho / 2, sale), (ancho / 2, sale, cara, 1.), (ancho / 2, 0)], np.c_[P, np.full(len(P), z)], FRENTE, 1, col, 1., paso=9)
