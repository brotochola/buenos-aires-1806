# Calca las casas del plano de c. 1800 (docs/referencias/planos/azara-c1800.jpg) y las deja en calco.json, con su medida y su forma.
#   pip install opencv-python-headless numpy ; python mundo/mapa/calcar_casas.py [foto.jpg: el plano con lo que encontro, para revisarlo]
# Cada casa: [x, z, giro, largo en x, largo en z, (dx, dz, largo en x, largo en z) por cada ala de mas]. Metros de verdad, sin el camino acortado. Las alas van corridas desde la primera.
import json, os, sys
import cv2
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
PLANO = os.path.join(AQUI, '..', '..', 'docs', 'referencias', 'planos', 'azara-c1800.jpg')
# de la copia vieja de 1024 x 570 (las medidas de mapa.js) a esta, de 2400 x 1380. Sale de 581 puntos iguales en las dos; el error del medio es de 0,9 puntos
H = np.array([[2.241, -.01335, 53.2], [.0081, 2.2433, 46.3]])
K = 4                        # se agranda cuatro veces: una casita tiene apenas 4 x 3 puntos
M = 6.5 / 2.242 / K          # metros por punto ya agrandado
TINTA = 1.5                  # el trazo y su sombra agrandan el dibujo: se lo resta a cada medida
ALA = (5.2, 8.5)             # fondo de un ala: un cuarto, con o sin corredor. Es un supuesto: el plano no da para medirlo

im = cv2.imdecode(np.fromfile(PLANO, np.uint8), 1)
gris = cv2.resize(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)

# 1. las casas son manchas oscuras y gruesas; los surcos y el borde de los cercos son finos, y se borran
mancha = cv2.morphologyEx((gris < 152).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
mancha = cv2.morphologyEx(mancha, cv2.MORPH_OPEN, np.ones((10, 10), np.uint8))
# 2. algunas estan dibujadas huecas: un claro chico, lleno, rodeado entero de tinta
for T in (152, 165, 178):
    n, l, s, _ = cv2.connectedComponentsWithStats((gris >= T).astype(np.uint8), connectivity=4)
    for i in range(1, n):
        x, y, w, h, a = s[i]
        if a < 36 or a > 1500 or min(w, h) < 5 or max(w, h) > 60 or a / (w * h) < .62 or max(w, h) / min(w, h) > 3.5: continue
        y0, x0 = max(0, y - 9), max(0, x - 9); corte = np.s_[y0:y + h + 9, x0:x + w + 9]
        yo = (l[corte] == i).astype(np.uint8); crece = lambda k: cv2.dilate(yo, np.ones((k, k), np.uint8)); r = gris[corte]; borde = (crece(7) > 0) & (yo == 0); fuera = (crece(17) > 0) & (crece(13) == 0)
        if r[borde].mean() < 138 and np.percentile(r[borde], 85) < 168 and r[fuera].mean() > 168: mancha[corte] |= crece(7)

def metros(X, Y):
    px, py = np.linalg.solve(H[:, :2], np.array([X / K, Y / K]) - H[:, 2]); x = (px - 624.3) * 6.5 + 76
    return (x - 20 if x < -40 else x), (py - 406) * 6.5 - 147.5

# la forma que mejor la cubre: una caja, una L o una U. Devuelve [x0, x1, y0, y1] de cada ala, en puntos
def forma(m):
    h, w = m.shape; S = cv2.integral(m); hay = lambda x0, x1, y0, y1: int(S[y1, x1] - S[y0, x1] - S[y1, x0] + S[y0, x0]); total = hay(0, w, 0, h); parecido = lambda falta, tapado: (total - tapado) / (w * h - falta + tapado)
    mejor = [(parecido(0, 0), 'caja', [[0, w, 0, h]])]
    if min(w, h) * M > 11:
        L, U = (0,), (0,); u = max(6, int(4.5 / M))
        for a in range(4, w - u + 1, 2):
            for b in range(4, h - u + 1, 2):
                for dx in (0, 1):
                    for dy in (0, 1):
                        q = (w - a if dx else 0, w if dx else a, h - b if dy else 0, h if dy else b); v = parecido(a * b, hay(*q))
                        if v > L[0]: L = (v, 'L', q, dx, dy, a, b)
        for lado in range(4):
            A, B = (w, h) if lado < 2 else (h, w)
            for a in range(6, A - 2 * u + 1, 2):
                for o in range(u, A - a - u + 1, 2):
                    for b in range(6, B - u + 1, 2):
                        q = [(o, o + a, 0, b), (o, o + a, h - b, h), (0, b, o, o + a), (w - b, w, o, o + a)][lado]; v = parecido(a * b, hay(*q))
                        if v > U[0]: U = (v, 'U', q, lado, o, a, b)
        mejor += [c for c in (L, U) if len(c) > 1]
    caja = mejor[0]; otra = max(mejor[1:], key=lambda c: c[0] - (.03 if c[1] == 'U' else 0), default=None)
    if not otra or otra[0] < caja[0] + (.045 if otra[1] == 'U' else .07): return caja
    return otra

def alas(f, w, h):
    g = lambda v: min(ALA[1] / M, max(ALA[0] / M, v)); W, Q = w, h
    if f[1] == 'caja': return [[0, w, 0, h]]
    if f[1] == 'L':
        _, _, _, dx, dy, a, b = f; gh = gw = g((h - b + w - a) / 2)  # el hueco cae en la esquina (dx, dy); las dos alas, contra los lados de enfrente
        if w >= h: A = [0, w, 0, gh] if dy else [0, w, h - gh, h]; B = [0, gw, 0, 0] if dx else [w - gw, w, 0, 0]; B[2:] = [A[3], h] if dy else [0, A[2]]
        else: A = [0, gw, 0, h] if dx else [w - gw, w, 0, h]; B = [0, 0, 0, gh] if dy else [0, 0, h - gh, h]; B[:2] = [A[1], w] if dx else [0, A[0]]
        return [A, B]
    _, _, _, lado, o, a, b = f; n = (w if lado < 2 else h); e = g((h if lado < 2 else w) - b); i, d = min(e, g(o)), min(e, g(n - o - a))
    if lado == 0: return [[0, w, h - e, h], [0, i, 0, h - e], [w - d, w, 0, h - e]]
    if lado == 1: return [[0, w, 0, e], [0, i, e, h], [w - d, w, e, h]]
    if lado == 2: return [[w - e, w, 0, h], [0, w - e, 0, i], [0, w - e, h - d, h]]
    return [[0, e, 0, h], [e, w, 0, i], [e, w, h - d, h]]

# lo que no es la ciudad: el titulo, los bordes, y las dos hileras de arboles del camino del Bajo. En puntos del plano
def afuera(px, py):
    if px < 90 or px > 2320 or py < 72 or py > 1290 or px < 480 and py < 430: return True
    return cv2.pointPolygonTest(HILERAS, (float(px), float(py)), False) >= 0
HILERAS = np.int32([[1470, 1082], [1830, 1082], [1920, 1052], [2040, 985], [2160, 875], [2322, 710], [2322, 790], [2170, 940], [2040, 1052], [1920, 1100], [1836, 1115], [1470, 1115]])

n, l, s, _ = cv2.connectedComponentsWithStats(mancha)
casas, dibujo, cuenta = [], [], {}
for i in range(1, n):
    x, y, w, h, a = s[i]
    if a < 125 or w > 110 or h > 110 or afuera((x + w / 2) / K, (y + h / 2) / K): continue  # menos es una mata; mas, una manzana edificada, un titulo o la orilla
    m = (l[y:y + h, x:x + w] == i).astype(np.uint8); (cx, cy), (rw, rh), ang = cv2.minAreaRect(np.argwhere(m)[:, ::-1].astype(np.float32)); lleno = a / ((rw + 1) * (rh + 1))
    if a < 230 and lleno < .8 or a / (w * h) < .38 and lleno < .5: continue  # una mata es redonda o despareja; un pedazo de arroyo, flaco
    g = (ang + 45) % 90 - 45
    if abs(g) < 15 or a < 260 or a / (w * h) > lleno - .12: g = 0  # casi todas estan a escuadra con las calles
    if g:
        d = int(np.hypot(w, h)) + 8; R = cv2.getRotationMatrix2D((cx, cy), g, 1); R[:, 2] += d / 2 - np.array([cx, cy]); m = (cv2.warpAffine(m * 255, R, (d, d)) > 127).astype(np.uint8); yy, xx = np.nonzero(m); ox, oy = xx.min(), yy.min(); m = m[oy:yy.max() + 1, ox:xx.max() + 1]
    hh, ww = m.shape; m = np.ascontiguousarray(m); f = forma(m); t = TINTA / M / 2; P = []
    for x0, x1, y0, y1 in alas(f, ww, hh): P.append([x0 + t * (x0 == 0), x1 - t * (x1 == ww), y0 + t * (y0 == 0), y1 - t * (y1 == hh)])
    def centro(q):
        u, v = (q[0] + q[1]) / 2, (q[2] + q[3]) / 2
        if not g: return x + u, y + v
        c, e = np.cos(np.radians(g)), np.sin(np.radians(g)); u += ox - d / 2; v += oy - d / 2; return x + cx + c * u - e * v, y + cy + e * u + c * v
    C = [metros(*centro(q)) for q in P]; fila = [round(C[0][0], 1), round(C[0][1], 1), round(g)]
    for k, q in enumerate(P):
        if k: u0 = P[0]; fila += [round(((q[0] + q[1]) - (u0[0] + u0[1])) / 2 * M, 1), round(((q[2] + q[3]) - (u0[2] + u0[3])) / 2 * M, 1)]
        fila += [round((q[1] - q[0]) * M, 1), round((q[3] - q[2]) * M, 1)]
    casas.append(fila); cuenta[f[1]] = cuenta.get(f[1], 0) + 1; dibujo.append((i, [(centro(q), q[1] - q[0], q[3] - q[2], g) for q in P]))
casas.sort(key=lambda c: (c[0], c[1])); print(len(casas), 'casas', cuenta)

CALCO = os.path.join(AQUI, 'calco.json'); t = open(CALCO, encoding='utf8').read(); ini = t.index('"casas"'); fin = t.index('"callesEO"')
open(CALCO, 'w', encoding='utf8', newline='\n').write(t[:ini] + '"casas": [' + ', '.join(json.dumps(c, separators=(',', ':')) for c in casas) + '],\n  ' + t[fin:]); json.load(open(CALCO, encoding='utf8'))
if len(sys.argv) > 1:
    v = cv2.resize(im, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC)
    for _, A in dibujo:
        for (c, w, h, g) in A: cv2.polylines(v, [np.int32(cv2.boxPoints((c, (w, h), g)))], True, (0, 0, 255), 2)
    cv2.imwrite(sys.argv[1], v, [cv2.IMWRITE_JPEG_QUALITY, 85])
