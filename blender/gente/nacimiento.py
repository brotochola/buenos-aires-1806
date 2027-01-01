# Donde nace el pelo. De cerca eran parches negros de borde duro: la foto del pelo venia casi apagada (7 a 30 de 255),
# las patillas del señor eran dos rectangulos de lana, y la mota del negro y el peinado de las mujeres terminaban en la frente como una gorra.
# Aca se aclara la foto hasta un castaño oscuro, se achatan las patillas contra la piel y se dibujan pelo por pelo, y se afina el borde de la mota y del peinado y se pinta la raiz en la piel.
# Va despues de pelo.py y de hombros.py, sobre los .glb:  python blender/gente/nacimiento.py [tipos]        (numpy y PIL)
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from archivo import Glb, VIDA, cerca
R = np.random.default_rng(1806)
# de que color es cada uno: lo mas oscuro y lo mas claro del mechon, en la foto
TONO = {'hombre': ([27, 19, 13], [108, 77, 53]), 'paisano': ([15, 11, 9], [62, 46, 35]), 'forastero': ([24, 17, 12], [100, 72, 50]), 'senor': ([20, 16, 13], [86, 70, 56]), 'negra': ([7, 5, 4], [30, 22, 18])}
# el pelo que es una malla maciza: en cuantos metros el borde baja hasta la piel y en cuantos ralea; y la raiz pintada en la piel: cuanto sale, que tan fuerte, de que color, y si es enrulada
RAIZ = {'negro': (.024, .016, .009, .93, [30, 24, 21], True), 'mujer': (.011, .0045, .0055, .86, [33, 23, 16], False), 'senora': (.011, .0045, .0055, .84, [23, 18, 15], False)}; PASO = .00025 # metros entre punto y punto de la linea
suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def tapa(O, D, P, F, lejos=.04):  # desde cada O hacia D, hay un triangulo antes de `lejos`?
    A = P[F[:, 0]]; e1, e2 = P[F[:, 1]] - A, P[F[:, 2]] - A; r = np.zeros(len(O), bool)
    for k in range(0, len(O), 64):
        o, d = O[k:k + 64, None], D[k:k + 64, None]; h = np.cross(d, e2[None]); det = (e1[None] * h).sum(-1); f = 1 / np.where(np.abs(det) < 1e-14, 1e9, det); s = o - A[None]; u = f * (s * h).sum(-1); c = np.cross(s, e1[None]); v = f * (d * c).sum(-1); t = f * (e2[None] * c).sum(-1)
        r[k:k + 64] = ((u >= 0) & (v >= 0) & (u + v <= 1) & (t > .0004) & (t < lejos)).any(1)
    return r

def linea(Q, N, Fp, X, F):  # por donde pasa el nacimiento del pelo en la piel: donde se deja de tener pelo encima. Da los puntos, hacia donde queda el pelo, y que puntos de la piel estan tapados
    lo, hi = X.min(0) - .03, X.max(0) + .03; Z = np.flatnonzero(((Q > lo) & (Q < hi)).all(1)); T_ = Fp[np.isin(Fp, Z).all(1)]; si = np.zeros(len(Q), bool); si[Z] = tapa(Q[Z], N[Z], X, F); k = np.flatnonzero(si); si[k[tapa(Q[k] + N[k] * .001, N[k], Q, T_, .03)]] = False # la parte de atras de la oreja mira al pelo, pero no nace nada ahi
    w = np.unique(np.round(Q * 8000).astype(int), axis=0, return_inverse=True)[1].ravel(); TW = w[T_]
    for valor in (True, False):  # islas sueltas: se quedan solo la mancha de pelo mas grande y la de piel mas grande
        sw = np.zeros(w.max() + 1, bool); sw[w[si]] = True; et = np.arange(len(sw)); E = np.concatenate([TW[:, [0, 1]], TW[:, [1, 2]], TW[:, [2, 0]]]); E = E[(sw[E] == valor).all(1)]
        while True:
            n = et.copy(); m = np.minimum(et[E[:, 0]], et[E[:, 1]]); np.minimum.at(n, E[:, 0], m); np.minimum.at(n, E[:, 1], m)
            if (n == et).all(): break
            et = n
        de = et[w[Z]][sw[w[Z]] == valor]; may = np.bincount(de).argmax(); z = Z[sw[w[Z]] == valor]; si[z[et[w[z]] != may]] = not valor
    sw = np.zeros(w.max() + 1, bool); sw[w[si]] = True; si = sw[w]; B, D = [], []
    for t in T_[(si[T_].sum(1) % 3) > 0]:
        c = []
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            if si[a] == si[b]: continue
            if si[b]: a, b = b, a
            u, v = 0., 1. # a tiene pelo, b no: se busca el punto justo
            for _ in range(6): m = (u + v) / 2; n = N[a] * (1 - m) + N[b] * m; u, v = (m, v) if tapa((Q[a] * (1 - m) + Q[b] * m)[None], n[None] / np.linalg.norm(n), X, F)[0] else (u, m)
            c.append((Q[a] * (1 - u) + Q[b] * u, Q[a] - Q[b]))
        (p, d), (r, g) = c; n = max(2, int(np.linalg.norm(r - p) / PASO) + 1); B.append(np.linspace(p, r, n, endpoint=False)); D.append(np.repeat([d / np.linalg.norm(d) + g / np.linalg.norm(g)], n, 0))
    return (np.concatenate(B), np.concatenate(D)), si

def aLinea(P, L):  # a cuanto esta cada P de la linea (mas: del lado del pelo) y a que punto de ella
    d, k = np.empty(len(P)), np.empty(len(P), int)
    for i in range(0, len(P), 300): z = ((P[i:i + 300, None] - L[0][None]) ** 2).sum(-1); k[i:i + 300] = z.argmin(1); d[i:i + 300] = np.sqrt(z.min(1))
    return d * np.where(((P - L[0][k]) * L[1][k]).sum(1) >= 0, 1, -1), k

def aclara(im, osc, cla):  # el mismo dibujo de pelos, llevado al tono de cada uno. Lo transparente toma el color de al lado, para que el borde no tire a negro
    a = np.asarray(im.convert('RGBA')).astype(float); l = a[..., :3] @ [.3, .59, .11]; v = a[..., 3] > 120; b = np.asarray(Image.fromarray(l.astype(np.uint8)).filter(ImageFilter.GaussianBlur(im.size[0] / 26))).astype(float)
    if l[v].std() < 1: l = R.random(l.shape); l = np.asarray(Image.fromarray((l * 255).astype(np.uint8)).resize((im.size[0], im.size[1]))).astype(float); b = l * 0 + 128 # la de la negra es negro parejo
    r = l / np.maximum(b, 2); r0, r1 = np.percentile(r[v], [4, 97]); g0, g1 = np.percentile(l[v], [5, 98]); k = np.clip(.72 * (r - r0) / (r1 - r0) + .38 * (l - g0) / max(g1 - g0, 1), 0, 1.1) ** 1.25; k[a[..., 3] < 40] = .35
    return Image.fromarray(np.dstack([np.clip(np.array(osc) + (np.array(cla) - np.array(osc)) * k[..., None], 0, 255), a[..., 3]]).astype(np.uint8))

def patilla(W=256, H=512):  # de arriba (junto al pelo) a la mandibula, pelo por pelo: hacia abajo y apenas hacia la oreja. u: 0 la oreja, 1 la cara
    Z = 3; im = Image.new('RGBA', (W * Z, H * Z), (0, 0, 0, 0)); d = ImageDraw.Draw(im); osc, cla = map(np.array, TONO['senor']); n = 15000
    for i in range(n):
        u, v = R.random(), R.random() ** .92; lado = min(u / .10, (1 - u + .035 * np.sin(v * 21) + .02 * np.sin(v * 47 + 1)) / .22, 1); fin = (1.02 - v - .10 * abs(u - .45)) / .26
        if R.random() > max(0, min(lado, 1)) * max(0, min(fin, 1)) ** 1.2: continue
        L = R.uniform(.035, .085) * (.55 + .45 * min(1, max(fin, 0))); g = R.normal(-.10, .26); c = R.normal(0, .5); pts = [((u + (g * t + c * t * t) * L * 2) * W * Z, (v + t * L) * H * Z) for t in np.linspace(0, 1, 7)]; k = np.clip(R.beta(1.6, 2.6) * (.35 + .65 * i / n) * 1.3, 0, 1)
        col = tuple((osc + (cla - osc) * k).astype(int)); w = R.choice([2, 3, 3, 4]); d.line(pts[:5], fill=col + (255,), width=int(w)); d.line(pts[4:], fill=col + (190,), width=max(1, int(w) - 2))
    im = im.convert('RGBa').resize((W, H), Image.LANCZOS).convert('RGBA'); a = np.asarray(im).astype(float); m = osc + (cla - osc) * .22; a[..., :3] = np.where(a[..., 3:] > 8, a[..., :3], m); return Image.fromarray(a.astype(np.uint8))

for q in (sys.argv[1:] or ['hombre', 'paisano', 'forastero', 'senor', 'negra', 'negro', 'mujer', 'senora']):
    G = Glb(q)
    if G.J['asset'].get('extras', {}).get('nacimiento'): print(q, 'ya estaba'); continue
    p, a, F = G.malla('pelo')
    if q == 'hombre':  # entre la oreja y la nuca le faltaba un pedazo. El paisano usa el mismo peinado y lo tiene: se copia, llevado a esta cabeza por los puntos que comparten
        O = Glb('paisano'); _, ao, Fo = O.malla('pelo'); U, Uo, X, Xo = G.puntos(a, 'TEXCOORD_0', 2), O.puntos(ao, 'TEXCOORD_0', 2), G.puntos(a), O.puntos(ao); d = np.linalg.norm(U[:, None] - Uo[None], axis=-1); i = d.argmin(1); assert d.min(1).max() < .002
        M = np.linalg.lstsq(np.c_[Xo[i], np.ones(len(i))], X, rcond=None)[0]; de = dict(zip(i, range(len(i)))); tengo = {tuple(sorted(x)) for x in F}; falta = [x for x in Fo if tuple(sorted(de.get(v, -v - 1) for v in x)) not in tengo]; van = sorted({v for x in falta for v in x if v not in de})
        Y = np.c_[Xo[van], np.ones(len(van))] @ M; r = X - np.c_[Xo[i], np.ones(len(i))] @ M; w = 1 / (np.linalg.norm(Y[:, None] - X[None], axis=-1) + .002) ** 3; Y += (w @ r) / w.sum(1, keepdims=True); de.update({v: len(X) + k for k, v in enumerate(van)})
        for k, c in (('POSITION', 3), ('NORMAL', 3), ('TEXCOORD_0', 2), ('JOINTS_0', 4), ('WEIGHTS_0', 4)): x = G.ve(a[k], c); z = O.ve(ao[k], c)[van]; z = np.round(Y * 32767).astype(x.dtype) if k == 'POSITION' else z; a[k] = G.nuevo(np.concatenate([x, z]), k, k != 'JOINTS_0')
        F = np.concatenate([F, [[de[v] for v in x] for x in falta]]); p['indices'] = G.nuevo(F.reshape(-1, 1).astype(np.uint16)); print('hombre:', len(falta), 'triangulos de pelo que faltaban')
    if q in TONO: G.pon(p, aclara(G.foto(p), *TONO[q]), 84)
    piel, ap, Fp = G.malla('piel'); Q = G.puntos(ap); N = G.puntos(ap, 'NORMAL'); N /= np.linalg.norm(N, axis=1, keepdims=True)
    if q == 'senor':
        p, a, F = G.malla('patillas'); X = G.puntos(a); i, h = cerca(X, Q, N); h = np.maximum(h, 0); X -= N[i] * (h - np.minimum(h * .42, .0042) - .0006)[:, None]
        y0, y1 = X[:, 1].min(), X[:, 1].max(); ys = np.linspace(y0, y1, 24); L = [np.abs(X[:, 1] - y) < .007 for y in ys]; z0, z1 = (np.interp(X[:, 1], ys, [f(X[l, 2]) for l in L]) for f in (np.min, np.max)) # lo ancho, a cada altura
        G.mueve(a, X); G.mueve(a, np.stack([(X[:, 2] - z0) / (z1 - z0), (y1 - X[:, 1]) / (y1 - y0)], 1).clip(0, 1), 'TEXCOORD_0'); mat = G.J['materials'][p['material']]; G.pon(p, patilla(), 72)
        mat.pop('normalTexture', None); mat['name'] = 'pelo2'; mat['alphaMode'] = 'BLEND'; mat['doubleSided'] = True; mat['pbrMetallicRoughness'].update(roughnessFactor=.8, metallicFactor=0); t = mat['pbrMetallicRoughness']['baseColorTexture']; t.pop('extensions', None); print('patillas: alto sobre la piel', (h.mean() * 1000).round(1), '->', (np.minimum(h * .42, .0042).mean() * 1000).round(1), 'mm')
    if q in RAIZ:
        finura, ralo, sale, fuerza, tono, rulo = RAIZ[q]; X = G.puntos(a); L, pelos = linea(Q, N, Fp, X, F); j, _ = cerca(X, Q, N); h = np.maximum(_, 0); A = X - N[j] * h[:, None]; dB, _ = aLinea(A, L); k = suave(.012, .020, h); dB = dB * (1 - k) + .1 * k # el rodete esta lejos de la piel: no es borde
        print(q + ': la linea del pelo mide', round(len(L[0]) * PASO * 100), 'cm')
        baja = np.maximum(h - .0005, 0) * (1 - suave(0, finura, dB)); G.mueve(a, X - N[j] * baja[:, None]); print('  el borde baja', (baja.max() * 1000).round(1), 'mm')
        a['COLOR_0'] = G.nuevo(np.c_[np.full((len(X), 3), 255), np.round(255 * suave(0, ralo, dB + R.normal(0, ralo * .09, len(X))))].clip(0, 255).astype(np.uint8)) # cuanto pelo hay en cada punto: en el borde ralea, y el dibujo de la foto decide cual rulo o cual mechon queda
        if q == 'negro': G.pon(p, G.foto(p).convert('RGB').point(lambda v: v * .78), 84)
        U = G.puntos(ap, 'TEXCOORD_0', 2); tr = G.J['materials'][piel['material']]['pbrMetallicRoughness']['baseColorTexture'].get('extensions', {}).get('KHR_texture_transform', {}); U = U * tr.get('scale', [1, 1]) + tr.get('offset', [0, 0]); cabeza = Fp[(np.linalg.norm(Q[Fp].mean(1)[:, None] - L[0][None, ::12], axis=-1).min(1) < .03)]
        gr = lambda n: np.asarray(Image.fromarray((R.random((n, n)) * 255).astype(np.uint8)).resize((2048, 2048), 3)) / 255; grano = .55 * gr(900) + .45 * gr(380); largo = sale * R.beta(1.1, 2.6, len(L[0])) * 2; tinta = R.uniform(.35, 1, len(L[0]))
        def nace(im, X0=0, X1=1, Y0=0, Y1=1):  # pinta la raiz del pelo en la foto de la piel: cada punto, donde cae en la cabeza y a cuanto esta de la linea
            W, H = im.size; e, o = np.array([W / (X1 - X0), H / (Y1 - Y0)]), np.array([X0, Y0]); K = np.zeros((H, W)); col = np.asarray(im.convert('RGB')).astype(float)
            for t in cabeza:
                uv = (U[t] - o) * e; lo = np.maximum(np.floor(uv.min(0)).astype(int) - 1, 0); hi = np.minimum(np.ceil(uv.max(0)).astype(int) + 2, [W, H]); m = np.array([uv[1] - uv[0], uv[2] - uv[0]]).T
                if (hi <= lo).any() or abs(np.linalg.det(m)) < 1e-9: continue
                gx, gy = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); s = np.linalg.solve(m, np.stack([gx.ravel() + .5 - uv[0, 0], gy.ravel() + .5 - uv[0, 1]])); ok = (s.min(0) > -.12) & (s.sum(0) < 1.12)
                if not ok.any(): continue
                Y = Q[t[0]] + s[0, ok, None] * (Q[t[1]] - Q[t[0]]) + s[1, ok, None] * (Q[t[2]] - Q[t[0]]); d, k = aLinea(Y, L); n = pelos[t].sum(); d = np.abs(d) if n == 3 else -np.abs(d) if n == 0 else d; x, y = gx.ravel()[ok], gy.ravel()[ok]
                if rulo: v = np.where(d > 0, 1, 1 - suave(-.002, sale, -d)) * 1.5 - (1 - suave(.34, .62, grano[((y + .5) / e[1] * 2048 + Y0 * 2048).astype(int) % 2048, ((x + .5) / e[0] * 2048 + X0 * 2048).astype(int) % 2048])) * .75
                else: v = np.maximum((1 - suave(largo[k] * .45, largo[k], -d)) * tinta[k], .34 * (1 - suave(-.001, sale * .8, -d)))
                K[y, x] = np.maximum(K[y, x], np.clip(v, 0, fuerza))
            print('  piel', im.size, 'pintados', int((K > .02).sum())); return Image.fromarray((col * (1 - K[..., None]) + np.array(tono) * K[..., None]).astype(np.uint8))
        G.pon(piel, nace(G.foto(piel)), 88); c = os.path.join(VIDA, f'cara_{q}.webp'); nace(Image.open(c), .72, .985, .33, .70).save(c, quality=92, method=6) # la cara tiene otra foto, con el doble de detalle: caras_hd.py
    G.J['asset'].setdefault('extras', {})['nacimiento'] = 1; n = G.guarda(); print(q + '.glb', G.largo, '->', n)
