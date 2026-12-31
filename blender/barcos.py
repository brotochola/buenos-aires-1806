# Embarcaciones del rio, hacia 1806. Medidas y colores: docs/referencias/rio.md
#   python barcos.py            -> barcos.glb  (un nodo por barco y material: justina__casco, balandra__vela ...)
# Ejes de cada barco: x hacia la proa, z hacia estribor, y arriba, con el agua en y = 0
import os, sys, math, numpy as np, trimesh
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI); A = {}; R = np.random.default_rng(1806)
COL = {'casco': (.026, .021, .017), 'ocre': (.40, .255, .095), 'palo': (.33, .20, .095), 'negro': (.018, .016, .014), 'cubierta': (.34, .27, .185), 'vela': (.56, .50, .39), 'jarcia': (.022, .018, .014), 'cabo': (.24, .175, .095), 'verde': (.20, .27, .14), 'barniz': (.30, .155, .065), 'gris': (.21, .175, .135), 'vidrio': (.03, .04, .045), 'rojo': (.20, .03, .02), 'blanco': (.62, .58, .48), 'carga': (.28, .19, .10)}
barco = None
def pon(m, V, N, F): k = f'{barco}__{m}'; A.setdefault(k, []).append((np.asarray(V, float).reshape(-1, 3), np.asarray(N, float).reshape(-1, 3), np.asarray(F, int).reshape(-1, 3)))
def cara(m, P, doble=False):                                         # poligono plano
    P = np.asarray(P, float); n = np.cross(P[1] - P[0], P[2] - P[0]); n /= np.linalg.norm(n) or 1; pon(m, P, np.tile(n, (len(P), 1)), [[0, i, i + 1] for i in range(1, len(P) - 1)])
def caja(m, c, d, g=0, ej='y'):                                      # centro, medidas, giro
    c, d = np.asarray(c, float), np.asarray(d, float) / 2; q = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * d; s, k = math.sin(g), math.cos(g); M = {'y': [[k, 0, s], [0, 1, 0], [-s, 0, k]], 'z': [[k, -s, 0], [s, k, 0], [0, 0, 1]], 'x': [[1, 0, 0], [0, k, -s], [0, s, k]]}[ej]; q = q @ np.array(M).T + c
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): cara(m, q[list(f)])
def tubo(m, a, b, r0, r1=None, n=8):                                 # palo, verga o cabo
    a, b = np.asarray(a, float), np.asarray(b, float); r1 = r0 if r1 is None else r1; t = b - a; L = np.linalg.norm(t)
    if L < 1e-6: return
    t /= L; u = np.cross(t, [0, 1, 0] if abs(t[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(t, u); g = np.arange(n) / n * 2 * np.pi; d = np.cos(g)[:, None] * u + np.sin(g)[:, None] * w; pon(m, np.concatenate([a + d * r0, b + d * r1]), np.concatenate([d, d]), [q for i in range(n) for q in ((i, i + n, (i + 1) % n), ((i + 1) % n, i + n, (i + 1) % n + n))])
def cabo(m, a, b, r=.018, cae=0, n=1):                               # cabo, con panza si cae > 0
    a, b = np.asarray(a, float), np.asarray(b, float); P = [a + (b - a) * t - np.array([0, 4 * cae * t * (1 - t), 0]) for t in np.linspace(0, 1, n + 1)]
    for p, q in zip(P, P[1:]): tubo(m, p, q, r, n=3)
def malla(m, G, arriba=None):                                        # superficie curva a partir de una grilla de puntos, con normales suaves
    G = np.asarray(G, float); du, dv = np.gradient(G, axis=0), np.gradient(G, axis=1); N = np.cross(du, dv); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9); a, b = G.shape[:2]; i = (np.arange(a - 1)[:, None] * b + np.arange(b - 1)).ravel(); pon(m, G, N, np.concatenate([np.stack([i, i + 1, i + b], 1), np.stack([i + 1, i + b + 1, i + b], 1)]))
def aferrada(a, b, r, cae=.10, m='vela'):                            # vela recogida sobre la verga: un rollo desparejo, atado cada tanto
    a, b = np.asarray(a, float), np.asarray(b, float); n = max(16, int(np.linalg.norm(b - a) * 3)); t = np.linspace(0, 1, n); L = b - a; s = L / np.linalg.norm(L); w = np.cross(s, [0, 1, 0]); w /= np.linalg.norm(w); u = np.cross(w, s); at = np.abs(np.sin(t * n * .52)) ** .35; e = np.sin(np.pi * np.clip(t * .94 + .03, 0, 1)) ** .4; rr = r * e * (.62 + .38 * at) * (1 + R.normal(0, .07, n)); g = np.linspace(0, 2 * np.pi, 9); c = a + L * t[:, None] - u * (rr * .75 + cae * np.sin(np.pi * t) * .4)[:, None]; malla(m, c[:, None] + (np.cos(g)[None, :, None] * w * 1.0 + np.sin(g)[None, :, None] * u * 1.15) * rr[:, None, None])
def casco(L, B, borda, cal, m_alto, m_banda, m_bajo, popa=.72, arr=.05, lleno=1., n=34, banda=None, tumba=.06):
    # secciones de popa a proa. Devuelve f(t, k): punto del costado, t a lo largo (0 popa, 1 proa), k de quilla (0) a borda (1)
    def manga(t): return B / 2 * np.clip(popa + (1 - popa) * np.sin(np.pi / 2 * min(1, t / .38)), 0, 1) if t < .38 else B / 2 * (1 - max(0, (t - .60) / .40) ** (2.5 * lleno)) ** .62
    def alto(t): return borda * (1 + arr * 6 * (t - .45) ** 2 * (1.7 if t < .45 else 1.2))
    def fondo(t): return -cal * (1 - (max(0, (t - .86) / .14)) ** 2.2 * .9) * (1 - (max(0, (.12 - t) / .12)) ** 2 * .45)
    def f(t, k, lado=1):
        b, h, q = manga(t), alto(t), fondo(t); fino = abs(2 * t - .95) ** 2.2; y = q + (h - q) * k; s = k * (h - q) / (h - q) ; an = math.sin(min(1, s * 1.9) * math.pi / 2) ** (.55 + .9 * fino); an *= 1 - tumba * max(0, (k - .62) / .38) ** 1.5; x = -L / 2 + L * t; x += (t > .8) * ((t - .8) / .2) ** 2 * (k - .6) * L * .05; return np.array([x, y, lado * max(b * an, .04 if t > .985 else 0)])
    T = np.concatenate([np.linspace(0, .85, n - 8), np.linspace(.88, 1, 8)]); bn = banda or (.62, .80)
    for sg in (-1, 1):
        for a, b, m in ((0, .52, m_bajo), (.52, bn[0], m_alto), (bn[0], bn[1], m_banda), (bn[1], 1, m_alto)): malla(m, [[f(t, k, sg) for k in np.linspace(a, b, 7 if a == 0 else 4)][::sg] for t in T])
    P = [f(0, k) for k in np.linspace(0, 1, 9)]; cara(m_alto, [(p[0], p[1], p[2]) for p in P] + [(p[0], p[1], -p[2]) for p in P[::-1]]) if popa > .2 else None
    return f, alto, manga
def cubierta(f, t0, t1, y, m='cubierta', n=12, k=None):
    for a, b in zip(np.linspace(t0, t1, n + 1), np.linspace(t0, t1, n + 1)[1:]): kk = (lambda t: k) if k else (lambda t: .72); p, q = f(a, kk(a)), f(b, kk(b)); cara(m, [(p[0], y, -p[2]), (p[0], y, p[2]), (q[0], y, q[2]), (q[0], y, -q[2])])
def tapa(f, t0, t1, an=.22, al=.09, m='negro', n=26):                # tapa de regala
    for sg in (-1, 1):
        T = np.linspace(t0, t1, n); P = np.array([f(t, 1, sg) for t in T]); w = np.array([0, 0, sg * an / 2])
        for p, q in zip(P, P[1:]): cara(m, [p - w + [0, al, 0], q - w + [0, al, 0], q + w + [0, al, 0], p + w + [0, al, 0]][::sg]); cara(m, [p + w, q + w, q + w + [0, al, 0], p + w + [0, al, 0]][::-sg]); cara(m, [p - w, q - w, q - w + [0, al, 0], p - w + [0, al, 0]][::sg])
def cinta(f, t0, t1, k, an=.16, sale=.06, m='negro', n=26):          # refuerzo a lo largo del casco
    for sg in (-1, 1):
        P = np.array([f(t, k, sg) for t in np.linspace(t0, t1, n)]); s = np.array([0, 0, sg * sale]); h = np.array([0, an / 2, 0])
        for p, q in zip(P, P[1:]): cara(m, [p + s - h, q + s - h, q + s + h, p + s + h][::sg]); cara(m, [p + h, q + h, q + s + h, p + s + h][::-sg])
def jarcia(x, y0, y1, bz0, bz1, n, dx, paso=.42, r=.022, x1=None):   # obenques con sus flechastes, a los dos lados del palo
    x1 = x if x1 is None else x1
    for sg in (-1, 1):
        L = [(np.array([x + dx * (i / (n - 1) - .35), y0, sg * bz0]), np.array([x1, y1, sg * bz1])) for i in range(n)]
        for a, b in L: cabo('jarcia', a, b, r)
        for y in np.arange(y0 + .6, y1 - .8, paso): t = (y - y0) / (y1 - y0); a, b = L[0][0] + (L[0][1] - L[0][0]) * t, L[-1][0] + (L[-1][1] - L[-1][0]) * t; cabo('jarcia', a, b, .011)

# ================= el Justina: mercante ingles armado con 26 cañones, unas 350 toneladas, fondeado y con las velas aferradas =================
barco = 'justina'
def justina():
    L, B = 34, 8.8; f, alto, manga = casco(L, B, 3.35, 3.6, 'casco', 'ocre', 'casco', popa=.70, arr=.16, n=44, banda=(.665, .845), tumba=.12); cinta(f, .0, .995, .655, .28, .09); cinta(f, .0, .99, .85, .16, .06); cinta(f, 0, .99, .60, .20, .07); tapa(f, 0, .985)
    yc = 1.95; cubierta(f, .34, .82, yc, k=.80); cubierta(f, .0, .34, yc + 1.55, k=.97); cubierta(f, .82, .97, yc + 1.0, k=.93)      # combes, toldilla y castillo
    for t, y0, y1 in ((.34, yc, yc + 1.55), (.82, yc, yc + 1.0)): p = f(t, .85); cara('barniz', [(p[0], y0, -p[2]), (p[0], y0, p[2]), (p[0], y1, p[2]), (p[0], y1, -p[2])]); caja('negro', (p[0], y1 + .85, 0), (.09, .08, p[2] * 1.9)); [caja('negro', (p[0], y1 + .42, z), (.06, .85, .06)) for z in np.linspace(-p[2] * .92, p[2] * .92, 13)]
    for sg in (-1, 1):                                                                                                                  # portas, cerradas y con su marco
        for i in range(10): t = .17 + i * .0745; p, q = f(t - .0095, .755, sg), f(t + .0095, .755, sg); c = (p + q) / 2; g = math.atan2(q[2] - p[2], q[0] - p[0]); caja('negro', c + [0, 0, sg * .03], (.74, .70, .10), -g); caja('casco', c + [0, 0, sg * .06], (.60, .56, .10), -g); [caja('jarcia', c + [dx, .30, sg * .12], (.05, .16, .05)) for dx in (-.18, .18)]
        for i in range(3): t = .06 + i * .085; p = f(t, .93, sg); caja('negro', p + [0, 0, sg * .03], (.52, .46, .10))
        for t0, t1 in ((.695, .76), (.445, .52), (.175, .235)): P = [f(t, .86, sg) for t in np.linspace(t0, t1, 4)]; [caja('negro', (P[i] + P[i + 1]) / 2 + [0, 0, sg * .28], (np.linalg.norm(P[i + 1] - P[i]) * 1.02, .10, .62)) for i in range(3)]          # mesas de guarnicion
        a = f(.955, .92, sg); caja('negro', a + [0, .1, sg * .5], (.3, .3, 1.7)); tubo('negro', a + [0, -.1, sg * 1.2], a + [-.4, -2.0, sg * 1.05], .09); tubo('negro', a + [-1.0, -1.75, sg * 1.15], a + [.4, -2.15, sg * 1.0], .10, .05); caja('barniz', a + [0, .05, sg * 1.25], (1.9, .2, .2)); a = f(.955, .92, sg)           # ancla
        for y, k in ((.0, .82), (-.5, .7)): b = f(.975, k, sg); tubo('ocre' if y else 'negro', b, (L / 2 + 2.3, 3.4 + y, sg * .12), .09, .06)                                                                                                     # beques
    # espejo de popa: cinco ventanas, molduras, coronamiento y timon
    x = -L / 2 - .06; w = manga(0) * .92
    for i in range(5): z = (i - 2) * w * .35; caja('blanco', (x, 2.35, z), (.10, .98, w * .27)); caja('vidrio', (x - .04, 2.35, z), (.08, .82, w * .21)); [caja('blanco', (x - .09, 2.35 + y, z), (.03, .03, w * .21)) for y in (-.14, .14)]; caja('blanco', (x - .09, 2.35, z), (.03, .82, .03))
    for y, e in ((1.62, .22), (3.02, .20), (4.05, .24)): caja('ocre' if y < 4 else 'negro', (x - .06, y, 0), (.26, e, w * 2.02))
    P = [(x - .05, 4.1, -w)] + [(x - .05, 4.1 + .62 * math.sin(math.pi * u) ** .6, w * (2 * u - 1)) for u in np.linspace(0, 1, 13)] + [(x - .05, 4.1, w)]; cara('casco', P); tubo('barniz', (x - .15, 4.45, 0), (x - .85, 4.9, 0), .05)
    caja('casco', (x - .55, -.6, 0), (.95, 5.0, .22)); caja('negro', (x - .3, 1.2, 0), (.5, .7, .4))
    pts = [(L / 2 + 1.5, 2.4), (L / 2 + 2.6, 3.3), (L / 2 + 2.9, 3.9)]; tubo('casco', (L / 2 - .2, .2, 0), (L / 2 + 1.6, 2.5, 0), .30, .22); tubo('ocre', (*pts[0], 0), (*pts[1], 0), .26, .24); tubo('blanco', (*pts[1], 0), (*pts[2], 0), .25, .14)          # tajamar y mascaron
    # palos: macho, mastelero y mastelerillo
    def palo(x, y0, h, r, cof=True):
        a, b, c = y0 + h * .46, y0 + h * .76, y0 + h; la = -math.radians(1.5) * (x < 5); X = lambda y: x + (y - y0) * la; tubo('palo', (x, y0 - .4, 0), (X(a + 1.6), a + 1.6, 0), r, r * .72, 12); tubo('palo', (X(a - .6) + .28, a - .6, 0), (X(b + 1) + .28, b + 1, 0), r * .62, r * .42, 10); tubo('palo', (X(b - .4) + .45, b - .4, 0), (X(c) + .45, c, 0), r * .36, r * .16, 8)
        if cof: caja('negro', (X(a) + .1, a, 0), (r * 5.4, .12, r * 9.5)); caja('negro', (X(a), a - .35, 0), (r * 3, .5, r * 2.6)); caja('negro', (X(a + 1.6) + .12, a + 1.6, 0), (r * 3.2, .3, r * 1.7)); caja('negro', (X(b) + .2, b, 0), (.9, .08, 1.7)); caja('negro', (X(b + 1) + .3, b + 1, 0), (.8, .2, .35)); caja('barniz', (X(c) + .45, c, 0), (.2, .07, .2))
        for k in (.18, .34, .52, .7, .86): y = y0 + (a - y0) * k; tubo('cabo', (X(y), y - .12, 0), (X(y), y + .12, 0), r * 1.08, n=12)
        return X, a, b, c
    def cruz(X, y, largo, r, dz=.45, vela=.30): x = X(y) + dz; e = largo / 2; tubo('palo', (x, y, 0), (x, y, e), r, r * .45); tubo('palo', (x, y, 0), (x, y, -e), r, r * .45); aferrada((x - .03, y + r * 1.4, -e * .93), (x - .03, y + r * 1.4, e * .93), vela); [cabo('jarcia', (x, y - .45, s * e * .96), (x, y - .45, s * .4), .013) for s in (-1, 1)]; [cabo('jarcia', (x, y, s * e * z), (x, y - .45, s * e * z), .010) for s in (-1, 1) for z in (.3, .5, .7, .9)]; return x, e
    M = {}
    for n, x, y0, h, r, V in (('trinquete', 10.2, yc + 1, 28.0, .31, (14.4, 10.8, 7.2)), ('mayor', -.6, yc, 33.0, .35, (16, 12, 8)), ('mesana', -11.2, yc + 1.55, 20.0, .22, (0, 8.2, 5.4))):
        X, a, b, c = palo(x, y0, h, r); M[n] = (X, a, b, c); bz = manga((x + L / 2) / L) + .42; jarcia(x, 3.55, a - .2, bz, r * 3, 7 if r > .3 else 5, 3.2 if r > .3 else 2.2, x1=X(a)); jarcia(X(a), a + .1, b - .2, r * 4.6, .25, 4, 1.2, r=.016, x1=X(b) + .3)
        for s in (-1, 1): cabo('jarcia', (X(b) + .4, b, s * .7), (X(c) + .45, c - 1.5, 0), .012); cabo('jarcia', (x - 2.6, 3.6, s * bz), (X(b) + .3, b + .6, 0), .016); cabo('jarcia', (x - 3.0, 3.6, s * bz), (X(c) + .45, c - 1.2, 0), .012)
        for y, l, rr, v in zip((a - 1.0, a + 2.3, b + 1.5), V, (.19, .14, .09), (.36, .30, .19)):
            if l: xx, e = cruz(X, y, l, rr, vela=v); [cabo('jarcia', (xx, y, s * e * .97), (X(y + 3.2) + .2, min(y + 3.4, c - .3), 0), .012) for s in (-1, 1)]; [cabo('cabo', (xx, y, s * e * .97), (x - (9.0 if x > -5 else -6), y - (4.4 if y < a + 3 else 6.5), s * .5), .012, .5, 5) for s in (-1, 1)]
    # baupres, botalon y estays
    b0, b1, b2 = np.array([L / 2 - 1.5, 3.7, 0]), np.array([L / 2 + 5.8, 6.7, 0]), np.array([L / 2 + 10.8, 8.75, 0]); tubo('palo', b0, b1, .30, .22, 12); tubo('palo', b0 + (b1 - b0) * .62 + [0, .26, 0], b2, .15, .08, 9); caja('negro', b1 + [-.1, .12, 0], (.25, .6, .34)); aferrada(b1 + [-1.5, .35, 0], b2 + [-.6, .12, 0], .17, .05)
    X, a, b, c = M['trinquete']; cabo('jarcia', (X(a) + .3, a, 0), b1, .034); cabo('jarcia', (X(b) + .3, b, 0), b1 + (b2 - b1) * .4, .02); cabo('jarcia', (X(c) + .45, c - 1.5, 0), b2, .014); cabo('jarcia', b1 + [0, -.1, 0], (L / 2 + .9, .9, 0), .035); cabo('jarcia', b2, b1 + [-.05, -1.7, 0], .016); tubo('palo', b1, b1 + [-.05, -1.8, 0], .07, .05); cabo('jarcia', b1 + [-.05, -1.7, 0], (L / 2 + 1.6, 2.2, 0), .016)
    X2, a2, bb2, c2 = M['mayor']; cabo('jarcia', (X2(a2) + .3, a2, 0), (11.4, yc + 1.3, 0), .034); cabo('jarcia', (X2(bb2) + .3, bb2, 0), (X(a) + .1, a + .3, 0), .02); cabo('jarcia', (X2(c2) + .45, c2 - 1.5, 0), (X(b) + .2, b + .3, 0), .014); X3, a3, b3, c3 = M['mesana']; cabo('jarcia', (X3(a3) + .2, a3, 0), (.0, yc + .6, 0), .026); cabo('jarcia', (X3(b3) + .2, b3, 0), (X2(a2), a2 + .2, 0), .016)
    # cangreja de mesana, con el pico alto: ahi va la bandera
    g0, g1 = np.array([X3(a3 - 1) - .3, a3 - 1.2, 0]), np.array([-L / 2 - .6, a3 + 1.6, 0]); tubo('palo', g0, g1, .13, .08); h0, h1 = np.array([-11.5, yc + 3.1, 0]), np.array([-L / 2 - 3.6, yc + 3.6, 0]); tubo('palo', h0, h1, .15, .09); aferrada(h0 + [-.6, .35, 0], h1 + [1.2, .25, 0], .30, .02); aferrada(g0 + [-.2, -.1, 0], g1 + [1.2, -.12, 0], .17, .02); cabo('cabo', g1, (-L / 2 - .1, 4.7, .6), .012); [cabo('jarcia', g1, (-L / 2 + .3, 4.2, s * 2.4), .012) for s in (-1, 1)]; cabo('jarcia', g1, (X3(b3) + .2, b3, 0), .012); cabo('jarcia', h1, (X3(a3), a3 + .2, 0), .012)
    # sobre cubierta: escotillas, cabrestante, cañones, lancha y barriles
    caja('barniz', (4.0, yc + .25, 0), (2.6, .5, 2.2)); caja('barniz', (-3.4, yc + .22, 0), (1.9, .44, 1.7)); tubo('barniz', (-9.0, yc + 1.55, 0), (-9.0, yc + 2.5, 0), .34, .26, 12); [caja('barniz', (-9.0, yc + 2.42, 0), (2.8, .09, .09), g) for g in (0, .785, 1.57, 2.356)]; tubo('negro', (-14.0, yc + 2.55, -.28), (-14.0, yc + 2.55, .28), .10); [caja('barniz', (-14.0, yc + 2.55, .33), (1.3, .06, .05), g, 'z') for g in (0, .785, 1.57, 2.356)]; caja('barniz', (-14.0, yc + 1.95, 0), (.5, .85, .4))
    for sg in (-1, 1):
        for i in range(6): t = .37 + i * .0745; z = f(t, .80, sg)[2] - sg * 1.05; x = f(t, .8)[0]; tubo('negro', (x, yc + .55, z - sg * .7), (x, yc + .58, z + sg * .75), .16, .10, 9); caja('rojo', (x, yc + .28, z - sg * .15), (.5, .3, 1.0))
    G = [[(x + .9, yc + 1.05 + .5 * abs(u) ** 2.2 + .12 * abs(2 * t - 1) ** 2, u * .85 * (1 - max(0, 2 * t - 1.05) ** 2.6))for u in np.linspace(-1, 1, 9)] for t in np.linspace(0, 1, 14) for x in (-3.0 + 6 * t + 1,)]; malla('blanco', G); [caja('barniz', (x, yc + .95, 0), (.2, .3, 1.9)) for x in (.2, 3.4)]
    cabo('cabo', f(.965, .80, 1) + [0, 0, .1], (L / 2 + 13, -.6, 4.2), .055, 1.6, 9)                                                                                                                                                                # cable del ancla
justina()

# ================= embarcaciones del rio =================
def menor(nombre, L, B, borda, cal, m, banda, popa=.62, arr=.22):
    global barco; barco = nombre; f, alto, manga = casco(L, B, borda, cal, m, banda, m, popa=popa, arr=arr, n=26, banda=(.70, .90), tumba=.03, lleno=.85); tapa(f, 0, .985, .15, .07, 'gris'); cinta(f, 0, .985, .70, .13, .05, 'negro'); return f, alto, manga
def balandra():                                                      # un palo, cangreja y foques; popa de espejo con timon grande
    L = 13.5; f, alto, manga = menor('balandra', L, 4.3, 1.25, 1.3, 'casco', 'gris'); cubierta(f, .0, .97, .62, 'gris', 14, .80); caja('barniz', (-1.9, .85, 0), (2.2, .5, 1.7)); caja('gris', (-1.9, 1.13, 0), (2.4, .07, 1.9)); caja('casco', (-L / 2 - .40, .1, 0), (.75, 2.7, .12)); tubo('barniz', (-L / 2 - .5, 1.4, 0), (-L / 2 + 2.0, 1.75, 0), .06, .04)
    x = 1.7; tubo('palo', (x, .3, 0), (x - .35, 10.2, 0), .17, .13, 10); tubo('palo', (x - .15, 9.4, 0), (x - .3, 13.8, 0), .085, .04, 8); a, b = np.array([x - .3, 1.75, 0]), np.array([-L / 2 - 2.0, 2.5, 0]); tubo('palo', a, b, .11, .08); g = np.array([-L / 2 + .4, 4.1, 0]); tubo('palo', a + [0, .95, 0], g + [0, -.4, 0], .09, .06); aferrada(a + [-.3, .55, 0], b + [2.0, .62, 0], .30, .04); b0, b1 = np.array([L / 2 - 1.4, 1.35, 0]), np.array([L / 2 + 4.6, 3.6, 0]); tubo('palo', b0, b1, .13, .07); aferrada(b0 + [1.7, .85, 0], b1 + [-.6, .12, 0], .15, .03)
    for s in (-1, 1): [cabo('jarcia', (x - .9 + i * .55, 1.45, s * 2.12), (x - .33, 9.4, s * .1), .018) for i in range(4)]; [cabo('jarcia', (x - .9 + .5 * t, 1.45 + 7.95 * t, s * (2.12 - 2.02 * t)), (x + .75 - 1.05 * t, 1.45 + 7.95 * t, s * (2.12 - 2.02 * t)), .010) for t in np.arange(.06, .8, .05)]; cabo('jarcia', (-L / 2 + 1, 1.5, s * 1.5), (x - .28, 13.0, 0), .010); cabo('jarcia', (x - .33, 9.6, 0), b + [0, 0, s * .05], .010)
    cabo('jarcia', (x - .33, 9.6, 0), b1, .024); cabo('jarcia', (x - .3, 13.4, 0), b1, .013); cabo('jarcia', (x - .33, 8.6, 0), (L / 2 - .1, 1.6, 0), .02); [tubo('carga', (3.6 + i * .7, .62, s * .55), (3.6 + i * .7, 1.42, s * .55), .28, .28, 12) for i in range(2) for s in (-1, 1)]; [caja('carga', (-.2, .9 + k * .2, 0), (1.7, .19, 1.5), R.normal(0, .08)) for k in range(3)]; cabo('cabo', (L / 2 - .1, 1.2, .3), (L / 2 + 6.5, -.5, 1.0), .03, .8, 6)
balandra()
def goleta():                                                        # dos palos con cangrejas, y dos vergas en el trinquete, como las que dibujo Brambila
    L = 18; f, alto, manga = menor('goleta', L, 5, 1.45, 1.6, 'casco', 'ocre', .60, .20); cubierta(f, .0, .97, .72, 'cubierta', 14, .80); caja('casco', (-L / 2 - .42, .1, 0), (.8, 3.0, .14)); caja('barniz', (-5.2, 1.05, 0), (2.4, .62, 1.9)); caja('barniz', (.6, .9, 0), (1.6, .4, 1.6))
    for x, h, bo in ((3.9, 11.3, -1.9), (-2.4, 12.2, -L / 2 - 1.8)):
        tubo('palo', (x, .4, 0), (x - .5, h, 0), .19, .14, 10); tubo('palo', (x - .3, h - .9, 0), (x - .45, h + 4.0, 0), .10, .05, 8); caja('negro', (x - .45, h - .9, 0), (.7, .08, 1.1)); a, b = np.array([x - .35, 1.95, 0]), np.array([bo, 2.45, 0]); tubo('palo', a, b, .12, .08); aferrada(a + [-.2, .5, 0], b + [.9, .45, 0], .30, .04); tubo('palo', a + [0, .9, 0], b * [.8, 1, 1] + [0, 1.1, 0], .09, .06)
        for s in (-1, 1): bz = manga((x + L / 2) / L) + .1; [cabo('jarcia', (x - 1.3 + i * .55, 1.65, s * bz), (x - .45, h - .9, s * .15), .019) for i in range(4)]; [cabo('jarcia', (x - 1.3 + .8 * t, 1.65 + (h - 2.55) * t, s * (bz - (bz - .15) * t)), (x + .35 - .75 * t, 1.65 + (h - 2.55) * t, s * (bz - (bz - .15) * t)), .010) for t in np.arange(.05, .82, .042)]; cabo('jarcia', (x - 2.2, 1.6, s * bz), (x - .45, h + 3.6, 0), .011)
    for y, l, v in ((8.6, 8.4, .26), (12.6, 6, .18)): x = 3.9 - .1; tubo('palo', (x, y, 0), (x, y, l / 2), .11, .05); tubo('palo', (x, y, 0), (x, y, -l / 2), .11, .05); aferrada((x, y + .15, -l * .46), (x, y + .15, l * .46), v); [cabo('jarcia', (x, y, s * l * .48), (3.45, y + 2.3, 0), .010) for s in (-1, 1)]
    b0, b1 = np.array([L / 2 - 1.5, 1.6, 0]), np.array([L / 2 + 5.4, 3.7, 0]); tubo('palo', b0, b1, .15, .07); cabo('jarcia', (3.4, 10.4, 0), b1, .024); cabo('jarcia', (3.45, 14.9, 0), b1, .013); cabo('jarcia', (-2.85, 11.3, 0), (3.6, 1.6, 0), .022); cabo('jarcia', (-2.85, 15.8, 0), (3.4, 11.4, 0), .013); aferrada(b0 + [2, .75, 0], b1 + [-.7, .12, 0], .16, .03); cabo('cabo', (L / 2 - .1, 1.4, .3), (L / 2 + 8, -.5, 1.4), .035, .9, 6)
goleta()
def abierto(nombre, L, B, borda, cal, fuera, banda, dentro, bancos, popa=.60, arr=.30):   # botes sin cubierta: forro por dentro, cuadernas y bancos
    global barco; barco = nombre; f, alto, manga = casco(L, B, borda, cal, fuera, banda, fuera, popa=popa, arr=arr, n=22, banda=(.80, .97), tumba=0, lleno=.8); tapa(f, 0, .985, .10, .05, dentro); T = np.linspace(.01, .975, 20); e = .045
    for sg in (-1, 1):
        malla(dentro, [[f(t, k, sg) * [1, 1, 1] - [0, -.03, sg * e] for k in np.linspace(.16, 1, 8)][::-sg] for t in T])
        for t in np.linspace(.06, .93, 15): P = [f(t, k, sg) - [0, -.03, sg * (e + .03)] for k in np.linspace(.16, .97, 6)]; [tubo(dentro, p, q, .028, n=4) for p, q in zip(P, P[1:])]
    for a, b in zip(T, T[1:]): p, q = f(a, .24), f(b, .24); cara(dentro, [(p[0], p[1], -p[2]), (p[0], p[1], p[2]), (q[0], q[1], q[2]), (q[0], q[1], -q[2])])
    for t in bancos: p = f(t, .78); caja(dentro, (p[0], p[1], 0), (.26, .045, p[2] * 1.9))
    P = [f(.012, k) for k in np.linspace(.16, 1, 7)]; cara(dentro, ([(p[0], p[1], p[2] * .95) for p in P] + [(p[0], p[1], -p[2] * .95) for p in P[::-1]])[::-1]); return f, alto, manga
def remo(a, b, m='barniz'): a, b = np.asarray(a, float), np.asarray(b, float); t = (b - a) / np.linalg.norm(b - a); tubo(m, a, b - t * .8, .032, .026, 7); caja(m, b - t * .4, (.85, .15, .025), 0) if False else tubo(m, b - t * .85, b, .03, .085, 4)
def lanchon():                                                       # el que alijaba los barcos grandes: panzudo, sin palo, con un remo largo a popa
    f, *_ = abierto('lanchon', 8.6, 2.5, .72, .45, 'casco', 'gris', 'gris', (.12, .30, .86), .66); remo((-2.9, 1.35, .1), (-8.4, -.45, .35)); R2 = np.random.default_rng(4)
    for i in range(3): [caja('carga', (-1.1 + i * 1.15, .16 + k * .17, R2.normal(0, .05)), (1.05, .16, 1.45), R2.normal(0, .10)) for k in range(5)]          # cueros apilados
    [tubo('carga', (2.45, .05, s * .42), (2.45, .85, s * .42), .27, .27, 12) for s in (-1, 1)]
lanchon()
def bote():                                                          # bote de barco ingles, segun Vidal: tablas solapadas barnizadas, traca verde clara, dos palos cortos
    f, *_ = abierto('bote', 6.8, 1.9, .62, .32, 'barniz', 'verde', 'palo', (.16, .32, .48, .64, .80), .58)
    for sg in (-1, 1): [cinta(f, 0, .98, k, .022, .018, 'barniz', 18) for k in (.36, .46, .56, .66, .76)] if sg > 0 else None; [tubo('palo', (-2.3, .62 + .06 * i, sg * (.28 + .1 * i)), (2.0, .66 + .06 * i, sg * (.20 + .1 * i)), .03, .022, 6) for i in range(2)]
    tubo('palo', (1.3, 0, 0), (1.22, 3.5, 0), .055, .035); tubo('palo', (-1.6, 0, 0), (-1.7, 2.9, 0), .05, .03); caja('casco', (-3.65, .15, 0), (.42, .95, .05)); tubo('barniz', (-3.6, .7, 0), (-2.7, .85, 0), .03)
bote()
def chalana():                                                       # chica y vieja, para dejar varada en la playa
    f, *_ = abierto('chalana', 5.4, 1.75, .58, .26, 'gris', 'gris', 'gris', (.18, .45, .74), .62); remo((-1.8, .55, .35), (2.0, .62, .30), 'gris'); remo((-1.9, .55, -.30), (1.9, .62, -.42), 'gris')
chalana()

if __name__ == '__main__':
    esc = trimesh.Scene(); tot = {}
    for k, L in A.items():
        b, V, N, F = 0, [], [], []
        for v, n, f in L: V.append(v); N.append(n); F.append(f + b); b += len(v)
        V, N, F = map(np.concatenate, (V, N, F)); nm, mt = k.split('__'); ar = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); F = F[ar > 1e-7]; g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); mal = np.einsum('ij,ij->i', g, N[F].sum(1)) < 0; F[mal] = F[mal][:, ::-1]; m = trimesh.Trimesh(V, F, vertex_normals=N, process=False); m.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(name=mt, baseColorFactor=[*(int(255 * c + .5) for c in COL[mt]), 255], roughnessFactor=.9, metallicFactor=0)); esc.add_geometry(m, node_name=k, geom_name=k); tot[nm] = tot.get(nm, 0) + len(F)
    open(os.path.join(RAIZ, 'mundo/playa/barcos.glb'), 'wb').write(trimesh.exchange.gltf.export_glb(esc, include_normals=True)); print(tot, os.path.getsize(os.path.join(RAIZ, 'mundo/playa/barcos.glb')) // 1024, 'KB')
