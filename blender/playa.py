# Lo que habia en la playa y al pie de la barranca. Ver docs/referencias/rio.md y docs/referencias/naturaleza.md
#   python playa.py   -> playa.glb   (casita_a, casita_b, casita_c, carretilla, tendal, empalizada)
import os, math, numpy as np, trimesh
import barcos as B
B.A.clear(); R = np.random.default_rng(1794); caja, cara, tubo, cabo = B.caja, B.cara, B.tubo, B.cabo
COL = {'cal': (.78, .74, .66), 'tapia': (.40, .29, .188), 'paja': (.30, .235, .14), 'teja': (.42, .17, .09), 'madera': (.17, .125, .08), 'madera_verde': (.10, .17, .12), 'hueco': (.012, .010, .008), 'red': (.16, .12, .075), 'cabo': (.24, .175, .095), 'ladrillo': (.42, .188, .122)}
def muro(m, a, b, h, g, huecos=()):                                  # pared con espesor, y con puertas y ventanas caladas: (desde, ancho, abajo, alto)
    a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); u = (b - a) / L; an = math.atan2(-u[1], u[0]); xs = sorted({0, L, *[q for w in huecos for q in (w[0], w[0] + w[1])]})
    def tramo(x0, x1, y0, y1): c = a + u * (x0 + x1) / 2; caja(m, (c[0], (y0 + y1) / 2, c[1]), (x1 - x0, y1 - y0, g), an)
    for x0, x1 in zip(xs, xs[1:]):
        w = next((w for w in huecos if w[0] <= x0 + 1e-6 and x1 <= w[0] + w[1] + 1e-6), None)
        if w is None: tramo(x0, x1, -.6, h)
        else:
            if w[2] > 0: tramo(x0, x1, -.6, w[2])
            tramo(x0, x1, w[2] + w[3], h)
    for x, an_, y, al in huecos: c = a + u * (x + an_ / 2); n = np.array([-u[1], u[0]]); caja('madera_verde' if y > 0 else 'madera', (c[0] - n[0] * g * .2, y + al / 2, c[1] - n[1] * g * .2), (an_ * .98, al * .98, .06), an); caja('madera', (c[0], y + al + .06, c[1]), (an_ + .5, .13, g + .04), an)
def techo(m, L, W, h, alto, vuelo, esp):                             # dos aguas, con grueso y el borde desparejo si es de paja
    n = 26; xs = np.linspace(-L / 2 - vuelo, L / 2 + vuelo, n); paja = m == 'paja'
    for s in (-1, 1):
        k = lambda x, t, e: (x, h + alto - (alto + vuelo * alto / (W / 2)) * t + e - (.05 * math.sin(x * 2.1 + s) * t if paja else 0), s * (W / 2 + vuelo + (R.normal(0, .045) if paja and t == 1 else 0)) * t); up = [[k(x, t, esp) for t in (0, .35, .7, 1)] for x in xs]; do = [[(p[0], p[1] - esp, p[2]) for p in f] for f in up]; B.malla(m, up); B.malla(m, do)
        for a, b, c, d in zip([f[-1] for f in up], [f[-1] for f in up][1:], [f[-1] for f in do][1:], [f[-1] for f in do]): cara(m, [a, b, c, d])
        for f, g in ((up[0], do[0]), (up[-1], do[-1])): [cara(m, [f[i], f[i + 1], g[i + 1], g[i]]) for i in range(3)]
    tubo(m, (xs[0], h + alto + esp * .7, 0), (xs[-1], h + alto + esp * .7, 0), .16 if paja else .10, n=8)
def casita(n, L, W, h, alto, mur, tec, frente, fondo=(), chim=False, alero=False):
    B.barco = n; g = .42; muro(mur, (-L / 2, W / 2), (L / 2, W / 2), h, g, frente); muro(mur, (L / 2, -W / 2), (-L / 2, -W / 2), h, g, fondo); [muro(mur, (s * (L / 2 - g / 2), W / 2 * s), (s * (L / 2 - g / 2), -W / 2 * s), h, g) for s in (-1, 1)]
    for s in (-1, 1): x = s * (L / 2 - g / 2); [cara(mur, [(x + d, h, -W / 2 - g / 2), (x + d, h, W / 2 + g / 2), (x + d, h + alto * 1.0, 0)]) for d in (-g / 2, g / 2)]; tubo('madera', (s * (L / 2 + .5), h + alto - .05, 0), (s * (L / 2 - 1), h + alto - .05, 0), .09)
    techo(tec, L, W + g, h, alto, .55, .24 if tec == 'paja' else .09); [tubo('madera', (x, h - .06, W / 2 + .75), (x, h + .10, W / 2 - .3), .055) for x in np.arange(-L / 2 + .5, L / 2, 1.1)]
    if chim: caja(mur, (L / 2 - .55, h + alto * .7, -W * .22), (.75, alto * 1.7, .75)); caja('hueco', (L / 2 - .55, h + alto * 1.56, -W * .22), (.45, .02, .45))
    if alero:                                                        # ramada de palos y paja adelante, donde se remiendan las redes
        [tubo('madera', (x, -.4, W / 2 + 2.9), (x, 2.05, W / 2 + 2.9), .07, .05) for x in np.linspace(-L / 2 + .3, L / 2 - .6, 4)]; tubo('madera', (-L / 2, 2.05, W / 2 + 2.9), (L / 2 - .3, 2.05, W / 2 + 2.9), .055); G = [[(x, h - .28 - (h - 2.45) * t + R.normal(0, .025), W / 2 + .1 + 3.2 * t + (R.normal(0, .08) if t == 1 else 0)) for t in np.linspace(0, 1, 5)] for x in np.linspace(-L / 2 - .1, L / 2, 18)]; B.malla('paja', G); B.malla('paja', [[(p[0], p[1] - .10, p[2]) for p in f] for f in G])
    caja('madera', (-L / 2 + 1.0, .22, W / 2 + .75), (1.6, .07, .34)); [caja('madera', (-L / 2 + 1.0 + d, .1, W / 2 + .75), (.07, .3, .3)) for d in (-.6, .6)]
casita('casita_a', 7.2, 4.2, 2.45, 1.45, 'cal', 'teja', [(1.2, .95, 0, 1.95), (3.6, .75, .95, .85), (5.4, .75, .95, .85)], [(2.0, .7, 1.0, .8)], True)
casita('casita_b', 6.0, 3.9, 2.25, 1.75, 'cal', 'paja', [(2.4, .95, 0, 1.85), (4.4, .6, 1.0, .7)], (), False)
casita('casita_c', 5.4, 3.7, 2.1, 1.7, 'tapia', 'paja', [(1.0, .9, 0, 1.8), (3.3, .55, 1.05, .6)], (), False, True)
def carretilla():                                                    # la que entraba al agua a buscar pasajeros: ruedas de 2,4 m, piso alto y estacas
    B.barco = 'carretilla'; r = 1.2; y = 1.42
    for s in (-1, 1):
        z = s * 1.02; g = np.linspace(0, 2 * np.pi, 25)
        for a, b in zip(g, g[1:]):
            P = [(q * math.cos(t), r + q * math.sin(t), z + w) for t in (a, b) for q in (r, r - .13) for w in (-.055, .055)]; cara('madera', [P[0], P[1], P[5], P[4]][::-1]); cara('madera', [P[2], P[3], P[7], P[6]]); cara('madera', [P[1], P[3], P[7], P[5]][::-1]); cara('madera', [P[0], P[2], P[6], P[4]])
        tubo('madera', (0, r, z - .22), (0, r, z + .22), .17, .15, 12); [tubo('madera', (.12 * math.cos(t), r + .12 * math.sin(t), z), ((r - .1) * math.cos(t), r + (r - .1) * math.sin(t), z), .042, .034, 6) for t in np.arange(12) / 12 * 2 * np.pi]
    tubo('madera', (0, r, -1.1), (0, r, 1.1), .07); [caja('madera', (-.1, y, z), (2.9, .10, .09)) for z in (-.62, .62)]; [caja('madera', (x, y + .08, 0), (.225, .045, 1.5)) for x in np.arange(-1.45, 1.3, .24)]
    for s in (-1, 1): [tubo('madera', (x, y, s * .68), (x + R.normal(0, .02), y + 1.05, s * .72), .03, .024, 6) for x in np.linspace(-1.4, 1.2, 6)]; [tubo('cabo', (-1.45, y + h, s * .71), (1.25, y + h, s * .71), .022, n=5) for h in (.45, .85)]
    tubo('madera', (1.2, y - .02, 0), (4.3, 1.08, 0), .075, .055); tubo('madera', (4.15, 1.1, -.95), (4.15, 1.1, .95), .045)
carretilla()
def tendal():                                                        # palos con las redes colgadas a secar
    B.barco = 'tendal'; X = (-4.2, -1.4, 1.5, 4.3); [tubo('madera', (x, -.5, 0), (x + R.normal(0, .08), 1.95 + R.normal(0, .06), R.normal(0, .05)), .06, .045) for x in X]
    for a, b in zip(X, X[1:]): cabo('cabo', (a, 1.9, 0), (b, 1.9, 0), .016, .10, 6); n = 14; G = [[(a + (b - a) * u, 1.9 - .4 * u * (1 - u) - (1.45 + .25 * math.sin(u * 7 + a)) * t, .10 * math.sin(u * 9 + a) * t + .22 * t * t * math.sin(u * 4)) for t in np.linspace(0, 1, 8)] for u in np.linspace(0, 1, n)]; B.malla('red', G); [tubo('paja', (*G[i][-1][:2], G[i][-1][2] - .06), (*G[i][-1][:2], G[i][-1][2] + .06), .05, n=7) for i in range(1, n - 1, 2)]
tendal()
def empalizada():
    B.barco = 'empalizada'; [tubo('madera', (x + R.normal(0, .03), -.5, R.normal(0, .04)), (x + R.normal(0, .06), 1.05 + R.normal(0, .12), R.normal(0, .06)), .055 + R.random() * .02, .045, 6) for x in np.arange(-4.5, 4.6, .19)]; tubo('madera', (-4.6, .75, .08), (4.6, .72, .08), .04)
empalizada()
if __name__ == '__main__':
    esc = trimesh.Scene(); tot = {}; RAIZ = B.RAIZ
    for k, L in B.A.items():
        b, V, N, F = 0, [], [], []
        for v, n, f in L: V.append(v); N.append(n); F.append(f + b); b += len(v)
        V, N, F = map(np.concatenate, (V, N, F)); nm, mt = k.split('__'); g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F, g = F[np.linalg.norm(g, axis=1) > 1e-7], g[np.linalg.norm(g, axis=1) > 1e-7]; mal = np.einsum('ij,ij->i', g, N[F].sum(1)) < 0; F[mal] = F[mal][:, ::-1]; kw = {}
        if mt == 'red': kw = dict(uv=np.stack([V[:, 0] * 2.6, V[:, 1] * 2.6], 1))
        m = trimesh.Trimesh(V, F, vertex_normals=N, process=False); m.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(name=mt, baseColorFactor=[*(int(255 * c + .5) for c in COL[mt]), 255], roughnessFactor=.9, metallicFactor=0), **kw); esc.add_geometry(m, node_name=k, geom_name=k); tot[nm] = tot.get(nm, 0) + len(F)
    open(os.path.join(RAIZ, 'mundo/playa/playa.glb'), 'wb').write(trimesh.exchange.gltf.export_glb(esc, include_normals=True)); print(tot, os.path.getsize(os.path.join(RAIZ, 'mundo/playa/playa.glb')) // 1024, 'KB')
