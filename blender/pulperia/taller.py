# Herramientas de carpinteria: tablas con los cantos vencidos, palos torcidos, piezas torneadas, telas, bolsas y tejas.
# Todo sale con uv en metros (para la foto de la madera) y un tinte por vertice, asi no hay dos tablas iguales.
import math, numpy as np
R = np.random.default_rng(1806)
A = {}                                                               # (nodo, material) -> lista de (V, F, UV, C)
nodo = 'adentro'; _T = [np.eye(4)]
v3 = lambda *p: np.asarray(p, float)
def uni(v): return v / max(np.linalg.norm(v), 1e-9)
class en:                                                            # with en(a, b, z, giro): todo lo de adentro queda puesto en ese lugar
    def __init__(s, a=0, b=0, z=0, g=0, esc=1., M=None): c, q = math.cos(g), math.sin(g); s.M = np.array([[c, -q, 0, a], [q, c, 0, b], [0, 0, 1, z], [0, 0, 0, 1.]]) @ np.diag([esc, esc, esc, 1]) @ (np.eye(4) if M is None else M)
    def __enter__(s): _T.append(_T[-1] @ s.M)
    def __exit__(s, *_): _T.pop()
def matriz(): return _T[-1]
def suma(mat, V, F, UV, c, junto=True):
    V = np.asarray(V, float); F = np.asarray(F, int); C = np.broadcast_to(np.asarray(c, float), (len(V), 3)); M = _T[-1]; A.setdefault((nodo, mat), []).append((V @ M[:3, :3].T + M[:3, 3], F, np.asarray(UV, float), C.copy()))
def tono(c, v=.16, m=.05): return np.clip(np.asarray(c, float) * R.lognormal(0, v) * (1 + R.normal(0, m, 3)), .003, 1)
def malla(mat, G, c, uv=1., cerrada=False, da_vuelta=False):          # G: filas x columnas x 3
    G = np.asarray(G, float); n, m = G.shape[:2]; i = np.arange(n * m).reshape(n, m); a, b, d, e = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); F = np.concatenate([np.stack([a, b, d], 1), np.stack([a, d, e], 1)]); F = F[:, ::-1] if da_vuelta else F
    u = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2).mean(0))]); v = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1))]); U, W = np.meshgrid(u, v); suma(mat, G.reshape(-1, 3), F, np.stack([W, U], 2).reshape(-1, 2) * uv + R.random(2) * 3, c)
def ejes(d, up): d = uni(d); s = np.cross(d, up); s = uni(s) if np.linalg.norm(s) > 1e-4 else uni(np.cross(d, v3(1, 0, 0))); return d, s, np.cross(s, d)
def tabla(p, q, an, gr, up=(0, 0, 1), c=(.5, .5, .5), mat='madera', paso=.28, gasto=1., var=.16):  # de p a q; an: ancho; gr: grueso, hacia 'up'
    p, q = v3(*p), v3(*q); L = np.linalg.norm(q - p); d, s, n = ejes(q - p, v3(*up)); k = min(.008 * gasto, gr * .28, an * .2); w, g = an / 2, gr / 2
    pf = np.array([(-w + k, -g), (w - k, -g), (w, -g + k), (w, g - k), (w - k, g), (-w + k, g), (-w, g - k), (-w, -g + k)]); m = max(2, int(math.ceil(L / paso)) + 1); t = np.linspace(0, L, m); f = R.random(4) * 6; comba = R.normal(0, .0016) * L
    G = [];
    for i, x in enumerate(t):
        e = 1 + .018 * gasto * math.sin(x * 3.1 + f[0]) + .012 * gasto * math.sin(x * 7.7 + f[1]); o = n * (comba * math.sin(math.pi * x / L)) + s * .003 * gasto * math.sin(x * 2.3 + f[2]); G.append(p + d * x + o + (pf[:, :1] * e) * s + pf[:, 1:] * n)
    G = np.array(G); C = tono(c, var); u0, v0 = R.random(2) * 5; per = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([pf, pf[:1]]), axis=0), axis=1))])
    V, F, UV = [], [], []
    for j in range(8):                                               # cada lado con sus vertices: los cantos quedan marcados
        a = len(V); [V.extend((G[i, j], G[i, (j + 1) % 8])) for i in range(m)]; [UV.extend(((t[i] + u0, per[j] + v0), (t[i] + u0, per[j + 1] + v0))) for i in range(m)]; F += [f_ for i in range(m - 1) for f_ in ((a + 2 * i, a + 2 * i + 1, a + 2 * i + 3), (a + 2 * i, a + 2 * i + 3, a + 2 * i + 2))]
    for i, o in ((0, 1), (m - 1, -1)): a = len(V); V.extend(G[i]); UV.extend(pf * 1.3 + (u0, v0)); F += [(a, a + j + 1, a + j)[::o] for j in range(1, 7)]
    suma(mat, V, np.array(F)[:, ::-1], UV, C)
def caja(c, t, g=0, col=(.5, .5, .5), mat='madera', gasto=1.):        # caja de madera: la veta va por el lado mas largo
    c, t = v3(*c), v3(*t); e = [v3(math.cos(g), math.sin(g), 0), v3(-math.sin(g), math.cos(g), 0), v3(0, 0, 1)]; i = int(np.argmax(t)); r = [k for k in range(3) if k != i]; w, h = sorted(r, key=lambda k: -t[k]); tabla(c - e[i] * t[i] / 2, c + e[i] * t[i] / 2, t[w], t[h], e[h], col, mat, .28, gasto)
def palo(P, r0, r1=None, c=(.4, .3, .2), mat='madera', n=9, tosco=.06, suave=1):   # tronco o cabo a lo largo de una linea de puntos
    P = np.asarray(P, float); r1 = r0 if r1 is None else r1; m = len(P); T = np.gradient(P, axis=0); s = None; G = []; f = R.random(3) * 6; g = np.linspace(0, 2 * np.pi, n + 1)
    for i in range(m):
        d = uni(T[i]); s = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)) if s is None else s - d * (s @ d); s = uni(s); b = np.cross(d, s); r = (r0 + (r1 - r0) * i / max(1, m - 1)) * (1 + tosco * np.sin(g * 2 + f[0] + i * .7) + tosco * .7 * np.sin(g * 3 + f[1] - i * .9)); r[-1] = r[0]; G.append(P[i] + np.cos(g)[:, None] * r[:, None] * s + np.sin(g)[:, None] * r[:, None] * b)
    malla(mat, G, tono(c), da_vuelta=True)
    for i, o in ((0, 1), (m - 1, -1)): V = np.vstack([P[i], G[i][:-1]]); suma(mat, V, [(0, 1 + j, 1 + (j + 1) % n)[::-o] for j in range(n)], V[:, :2] * 1.0, tono(c) * .8)
def recta(p, q, m=8, tuerce=.0): p, q = v3(*p), v3(*q); t = np.linspace(0, 1, m)[:, None]; o = np.cumsum(R.normal(0, tuerce, (m, 3)), 0); o -= o[:1] + (o[-1:] - o[:1]) * t; return p + (q - p) * t + o
def cuelga(p, q, baja, m=10): t = np.linspace(0, 1, m)[:, None]; return v3(*p) + (v3(*q) - v3(*p)) * t - v3(0, 0, 1) * (4 * t * (1 - t)) * baja
def torno(mat, x, y, z, pf, c, n=16, tosco=.0, uv=1.):                 # pf: (radio, alto) de abajo hacia arriba, por afuera
    g = np.linspace(0, 2 * np.pi, n + 1); f = R.random(2) * 6; w = 1 + tosco * np.sin(g * 2 + f[0]) + tosco * .6 * np.sin(g * 3 + f[1]); w[-1] = w[0]; malla(mat, [[(x + r * k * math.cos(a), y + r * k * math.sin(a), z + h) for a, k in zip(g, w)] for r, h in pf], tono(c, .10), uv)
def tela(mat, fn, nu, nv, c, uv=1.): malla(mat, [[fn(u, v) for u in np.linspace(0, 1, nu)] for v in np.linspace(0, 1, nv)], tono(c, .08), uv)
def bolsa(a, b, z, r=.27, h=.72, g=0, c=(.40, .30, .18), acostada=False):    # bolsa de arpillera llena, con panza, arrugas y la boca atada
    n, m = 28, 22; f = R.random(6) * 6; G = []
    for t in np.linspace(0, 1, m):
        y = h * t; ra = r * (1 - .10 * (1 - t) ** 6) * min(1, (t * 30 + .25) ** .5) * (1 - max(0, (t - .72) / .28) ** 1.6 * .995); fila = []
        for q in np.linspace(0, 2 * np.pi, n + 1):
            q = q % (2 * np.pi); e = ra * (1 + .07 * math.sin(2 * q + f[0]) + .035 * math.sin(3 * q + f[1] + t * 3) + .02 * math.sin(7 * q + f[2] + t * 9) + max(0, t - .66) * .55 * math.sin(11 * q + f[3])); fila.append((e * math.cos(q) * 1.08, e * math.sin(q) * .86, y - .03 * math.sin(2 * q + f[4]) * t))
        G.append(fila)
    M = np.eye(4)
    if acostada: M = np.array([[0, 0, 1, -h / 2], [0, 1, 0, 0], [-.92, 0, 0, r * .92], [0, 0, 0, 1.]])
    with en(a, b, z, g, 1, M): malla('arpillera', G, tono(c, .12), 1.6); palo([(math.cos(q) * r * .22, math.sin(q) * r * .19, h * .93) for q in np.linspace(0, 6.4, 12)], .008, c=(.30, .22, .13), mat='tela', n=5)
TEJA = [(.36, .125, .05), (.28, .095, .045), (.19, .085, .055), (.42, .19, .09), (.24, .12, .075), (.13, .075, .05)]
def teja(P, d, n, L=.44, r0=.098, r1=.078, canal=False, c=None):       # P: punta de abajo; d: hacia arriba por el faldon; n: normal del faldon
    s = np.cross(d, n); k = 5 if canal else 7; g = np.linspace(0, np.pi, k); a = [];
    for t, r in ((0, r1 if canal else r0), (1, r0 if canal else r1)): a.append([P + d * L * t + s * math.cos(q) * r + n * (math.sin(q) * r * (-.62 if canal else .86) + (.055 if canal else 0)) for q in g])
    c = tono(TEJA[R.choice(6, p=[.26, .24, .16, .12, .14, .08])] if c is None else c, .13); malla('teja', a, c, 1., da_vuelta=not canal)
    if not canal:                                                    # el espesor, que se ve en la boca
        q0 = a[0]; q1 = [P + s * math.cos(q) * (r0 - .017) + n * math.sin(q) * (r0 - .017) * .86 for q in g]; malla('teja', [q0, q1], c * .9)
