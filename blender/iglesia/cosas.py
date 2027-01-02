# Lo que hay adentro de San Ignacio: el retablo mayor, los altares de las capillas y del crucero, el pulpito, las barandas, las puertas, las alfombras y las velas.
#   python blender/iglesia/cosas.py      ->  mundo/iglesia/cosas.bin y cosas.json (lo que se dibuja, y donde arden las velas) y blender/iglesia/cosas.npz (para hornear la luz)
# Que es dato y que es supuesto, y de donde salio cada pieza: docs/referencias/san-ignacio.md
import gzip, json, math, os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI); SALE = os.path.join(os.path.dirname(os.path.dirname(AQUI)), 'mundo', 'iglesia')
import kit as K; from kit import *
import importlib.util as iu; _e = iu.spec_from_file_location('planta_iglesia', f'{AQUI}/levantar.py'); E = iu.module_from_spec(_e); _e.loader.exec_module(E)
CUAD = json.load(open(f'{AQUI}/cuadros.json')); R = np.random.default_rng(1806)
AZUL, ROJO, VERDE, CREMA, GRIS = (.030, .085, .165), (.20, .030, .022), (.030, .105, .065), (.52, .44, .31), (.20, .24, .25); BLANCO = (.74, .71, .63); OSC, MED = (.115, .062, .034), (.20, .115, .062); PLATA = (.62, .60, .55); CERA = (.80, .70, .50)

# ---------- las piezas de un altar ----------
def pedestal(h, b='rosetas'): return [(.06, 0), (.06, .12 * h), (.03, .16 * h), (0, .19 * h), (0, .24 * h), (0, .76 * h, b), (0, .80 * h), (.05, .86 * h), (.07, .88 * h), (.07, .96 * h), (-.25, h)]
def entabla(h, s=1., b='roleo'): return [(0, 0), (0, .12 * h), (.02, .13 * h), (.02, .24 * h), (.05, .29 * h), (.05, .31 * h), (0, .33 * h), (0, .63 * h, b), (.03, .65 * h), (.07 * s, .76 * h, 'ovas', 1.), (.17 * s, .78 * h), (.17 * s, .87 * h), (.19 * s, .885 * h), (.27 * s, .98 * h, 'ramo', 1.), (.27 * s, h), (-.3, h + .01)]
MARCO = [(-.02, 0), (-.02, .05), (.0, .065), (.07, .045, 'ramo', 1.), (.09, .03), (.09, 0)]
def planta(W, zb, cols, r, sal):                                      # el contorno, visto de arriba: se adelanta debajo de cada columna
    g = []
    for x in sorted(cols):
        if g and x - r - g[-1][1] < .12: g[-1][1] = x + r
        else: g.append([x - r, x + r])
    L = [(-W / 2, 0)]; z = zb
    if g and g[0][0] <= -W / 2 + .05: g[0][0] = -W / 2; g[-1][1] = W / 2; z = zb + sal
    L.append((-W / 2, z))
    for a, b in g: L += ([] if a <= -W / 2 else [(a, zb), (a, zb + sal)]) + ([(W / 2, zb + sal)] if b >= W / 2 else [(b, zb + sal), (b, zb)])
    if L[-1][1] == zb: L.append((W / 2, zb))
    return [v(x, 0, z) for x, z in L + [(W / 2, 0)]]
def sube(L, y): return [p + v(0, y, 0) for p in L]
def arco(cx, w, ya, imp, z, n=20): t = np.linspace(math.pi, 0, n + 1); return [v(cx - w, ya, z)] + [v(cx + w * math.cos(a), imp + w * math.sin(a), z) for a in t] + [v(cx + w, ya, z)]
def cuadro(n, cx, cy, z, alto=None, ancho=None, marco=True):
    u0, v0, u1, v1, asp = CUAD[n]; h = alto or ancho / asp; w = h * asp; X, Y = cx - w / 2, cy - h / 2; tabla(z, tramo(X, X + w), tramo(Y, Y + h), 'cuadros', (1, 1, 1), .5, lambda P: np.stack([u0 + (P[:, 0] - X) / w * (u1 - u0), v1 + (P[:, 1] - Y) / h * (v0 - v1)], 1))
    if marco: corre(MARCO, [v(X, Y, z - .01), v(X, Y + h, z - .01), v(X + w, Y + h, z - .01), v(X + w, Y, z - .01)], FRENTE, -1, cierra=True); w += .18; h += .18
    return w, h
def peana(x, y, z, h, r, col=ROJO): torno('talla', x, y, z, [(r, 0), (r, h * .15), (r * .8, h * .28), (r * .72, h * .6), (r * .86, h * .8), (r * .95, h * .86), (r * .95, h), (0, h)], col, 1., 20)
def llama(x, y, z): K.LLAMAS.append((T[0] @ v(x, y, z, 1))[:3])
def luz(x, y, z, n, dia=0, libre=.18): K.VELAS.append([*(T[0] @ v(x, y, z, 1))[:3], dia, libre, n])
def vela(x, y, z, h=.28, r=.014, prende=True): torno('cera', x, y, z, [(r, 0), (r, h), (r * .6, h + .004), (0, h - .004)], CERA, .5, 7); prende and llama(x, y + h + .025, z)
def candelero(x, y, z, h=.45, hv=.30, mat='plata', col=PLATA, prende=True):
    P = [(.30, 0), (.30, .03), (.24, .06), (.10, .12), (.06, .18), (.10, .24), (.13, .30), (.08, .38), (.045, .46), (.055, .60), (.085, .68), (.05, .76), (.04, .84), (.14, .94), (.15, .97), (.03, .98)]; torno(mat, x, y, z, [(a * h * .75, b * h) for a, b in P], col, 1., 10); vela(x, y + h * .97, z, hv, .016, prende)
def cruz(x, y, z, h, mat='talla', col=OSC, tipo=1., g=.07): caja(x - g / 2, x + g / 2, y, y + h, z - g / 3, z + g / 3, mat, col, tipo); caja(x - h * .3, x - g / 2, y + h * .66, y + h * .66 + g, z - g / 3, z + g / 3, mat, col, tipo); caja(x + g / 2, x + h * .3, y + h * .66, y + h * .66 + g, z - g / 3, z + g / 3, mat, col, tipo)
def mesa(L, z0, z1, h=1.0, col=ROJO, velas=4, hv=.26, prende=True, luces=None):      # el altar: el frontal, el mantel con puntilla y las velas
    caja(-L / 2, L / 2, 0, h - .04, z0, z1, 'talla', col, .5, 'yYz'); z = z1 + .012; a = L / 2 - .05; corre(MARCO, [v(-a, .07, z), v(-a, h - .12, z), v(a, h - .12, z), v(a, .07, z)], FRENTE, -1, cierra=True); placa(-a + .1, a - .1, h - .40, h - .20, z + .002, 'acanto', col); n = max(2, round(L / 1.1))
    for i in range(n): w = (2 * a - .3) / n; x = -a + .15 + w * i; corre(MARCO[1:-1], [v(x + .08, .2, z), v(x + .08, h - .46, z), v(x + w - .08, h - .46, z), v(x + w - .08, .2, z)], FRENTE, -1, cierra=True)
    caja(-L / 2 - .03, L / 2 + .03, h - .04, h, z0, z1 + .04, 'tela', BLANCO, .5, 'yz'); placa(-L / 2 - .03, L / 2 + .03, h, h - .17, z1 + .046, 'corona', BLANCO, .5, 'calado')
    for s in (-1, 1): X = v(s * (L / 2 + .034), 0, 0); mete('tela', [X + (0, h, z0), X + (0, h, z1 + .04), X + (0, h - .55, z1 + .04), X + (0, h - .55, z0)], np.tile((s, 0, 0), (4, 1)), None, BLANCO, [(0, 1, 2), (0, 2, 3)])
    caja(-L / 2 + .05, L / 2 - .05, h, h + .15, z0, z0 + .24, 'talla', col, .5, 'yz'); placa(-L / 2 + .05, L / 2 - .05, h + .02, h + .13, z0 + .246, 'ramo', col); q = np.linspace(.26, L / 2 - .18, max(1, velas // 2)) if velas else []
    for x in q: [candelero(s * x, h + .15, z0 + .12, .42, hv, prende=prende) for s in (-1, 1)]
    if velas: cruz(0, h + .15, z0 + .12, .5, 'plata', PLATA, 1., .035)
    if velas and prende: luz(0, h + .95, z0 + .30, (luces or velas) * .9)
def sol_(x, y, z, r0, r1, n=32):                                      # los rayos de la gloria
    for i in range(n): a = 2 * math.pi * i / n; r = r1 * (1 if i % 2 else .78); d, t = v(math.cos(a), math.sin(a), 0), v(-math.sin(a), math.cos(a), 0); w = r0 * math.pi / n * .8; c = v(x, y, z); P = [c + d * r0 * .9 + t * w, c + d * r0 * .9 - t * w, c + d * r + v(0, 0, -.02), c + d * r0 * .9 + v(0, 0, .05)]; [mete('talla', [P[p], P[q], P[3]], np.tile(unidad(np.cross(P[p] - P[3], P[q] - P[3]) * (1 if np.cross(P[p] - P[3], P[q] - P[3])[2] > 0 else -1)), (3, 1)), np.tile((0, banda(None)[0]), (3, 1)), OSC, [(0, 1, 2)], 1.) for p, q in ((0, 2), (1, 2))]
def ihs(x, y, z, r):                                                  # el monograma de la Compañia
    torno_f(x, y, z, r); g = r * .13; h = r * .62; B = lambda a, b, c, d: caja(x + a, x + b, y + c, y + d, z + .02, z + .065, 'talla', OSC, 1., 'z'); B(-.62 * r, -.62 * r + g, -h / 2, h / 2); B(-.28 * r, -.28 * r + g, -h / 2, h / 2); B(.12 * r, .12 * r + g, -h / 2, h / 2); B(-.28 * r, .12 * r + g, -g / 2, g / 2); B(-.08 * r, -.08 * r + g, g / 2, h * .95); B(-.2 * r, .05 * r + g * .6, h * .55, h * .55 + g * .8)
    a = np.linspace(.35, math.pi * 1.5, 12); q = r * .155; corre([(-g / 2, 0), (-g / 2, .065), (g / 2, .065), (g / 2, 0)], [v(x + .52 * r + q * math.cos(t), y + q + q * math.sin(t) * .98, z) for t in a] + [v(x + .52 * r - q * math.cos(t), y - q + q * math.sin(t) * -.98 * -1, z) for t in np.linspace(math.pi * .5 + math.pi, math.pi * .5 + math.pi * 2.2, 12)][0:0] + [v(x + .52 * r + q * math.cos(t), y - q + q * math.sin(t), z) for t in np.linspace(math.pi / 2, -math.pi * .9, 12)][1:], FRENTE, 1, OSC, 1., paso=9)
def torno_f(x, y, z, r, col=AZUL): t = np.linspace(0, 2 * math.pi, 41); P = np.stack([np.stack([x + k * r * np.cos(t), y + k * r * np.sin(t), np.full(41, z + .02 - .0 * k)], 1) for k in (.001, .5, 1)], 1); superficie(P, 'talla', col, .5, FRENTE); corre(MARCO, [v(x + r * math.cos(a), y + r * math.sin(a), z) for a in t[:-1]], FRENTE, 1, cierra=True, paso=9)

def cuerpo(W, col, zb, sal, y, ped, hc, he, cols, calles, banda_ped='rosetas', s=1., pila=()):      # un piso del retablo: pedestales, columnas, lo que va entre columna y columna, y la cornisa. Devuelve donde termina
    r = .5 / 2.6 * hc / 2 + .05; L = planta(W, zb, list(cols) + list(pila), r, sal); corre(pedestal(ped, banda_ped), sube(L, y), col=col); ya, yb = y + ped, y + ped + hc; X = [-W / 2] + [(a[0] + b[0]) / 2 for a, b in zip(calles, calles[1:])] + [W / 2]; placa(-W / 2, W / 2, ya - .02, ya - .019, zb, None, col)
    for k, (cx, w, sube_, alto, que) in enumerate(calles):
        a, b = ya + sube_, ya + sube_ + alto - w
        if que[0] == 'nicho': con_arco(X[k], X[k + 1], ya, yb, zb, cx, w, a, b, col); nicho(cx, w, a, b, zb, min(zb * .92, w * 1.15), que[2], tipo_concha=1.); corre(MARCO, arco(cx, w, a, b, zb - .005), FRENTE, -1); n, h = que[1], que[3]; p = dict(candelaria=.10, sanjose=.10, inmaculada=.58).get(n, .16); peana(cx, a, zb - min(zb * .92, w * 1.15) * .42, p, w * .62); santo(n, cx, a + p, zb - min(zb * .92, w * 1.15) * .42, h, *que[4:])
        else: placa(X[k], X[k + 1], ya, yb, zb, None, col); que[0] == 'cuadro' and cuadro(que[1], cx, ya + sube_ + alto / 2, zb + .012, alto)
    q = sorted(list(cols) + list(pila)); [santo('columna', x, ya, zb + sal * .5, hc, (i * 73) % 360 if 0 else 0, x > 0) for i, x in enumerate(q) if x in cols]
    for x in pila: a = r * .62; caja(x - a, x + a, ya, yb, zb, zb + sal * .55, 'talla', col, .5, 'zyY'); z = zb + sal * .55 + .004; h = min(.85, hc * .36); placa(x - a, x + a, yb - h - .1, yb - .1, z, 'mascaron', col, veces=1 / 12); placa(x - a * .8, x + a * .8, ya + .08, ya + .08 + h * 1.25, z, 'colgante', col, veces=1 / 22 * 1.0); corre([(0, 0), (.03, .02), (.05, .09), (0, .1)], [v(x - a, yb - .1, zb), v(x - a, yb - .1, z), v(x + a, yb - .1, z), v(x + a, yb - .1, zb)], col=col)
    corre(entabla(he, s), sube(L, yb), col=col); return yb + he, L
def cresteria(L, y, h=.26, b='cresta', atras=.1): corre([(-atras, 0), (-atras, h, b)], sube(L, y), mat='calado', col=OSC)
def atico(wa, y, h, zb, col, que, vol, alto_v):                       # el remate: un cuerpo chico terminado en curva, con volutas a los costados
    t = np.linspace(0, 1, 25); f = h * .68; curva = [v(-wa + 2 * wa * q, y + f + (h - f) * (math.sin(math.pi * q) ** .8), zb) for q in t]; n = len(curva); P = np.array([[c[0], yy, zb] for c in curva for yy in np.linspace(y, c[1], 5)]).reshape(n, 5, 3); superficie(P, 'talla', col, .5, FRENTE)
    for s in (-1, 1): mete('talla', [v(s * wa, y, 0), v(s * wa, y, zb), v(s * wa, y + f, zb), v(s * wa, y + f, 0)], np.tile((s, 0, 0), (4, 1)), np.tile((0, banda(None)[0]), (4, 1)), col, [(0, 1, 2), (0, 2, 3)], .5)
    corre([(0, 0), (-.0, .05), (.03, .07), (.05, .16, 'ovas', 1.), (.12, .2), (.12, .0)], [v(c[0], c[1], zb - .02) for c in curva], FRENTE, -1, col, paso=9); corre(MARCO, [v(-wa + .1, y + .02, zb), v(-wa + .1, y + f - .06, zb)] + [v(c[0] * (1 - .1 / wa), c[1] - .12, zb) for c in curva[1:-1]] + [v(wa - .1, y + f - .06, zb), v(wa - .1, y + .02, zb)], FRENTE, 1, paso=9)
    P = curva[6:19]; corre([(0, 0), (.3, 0, 'cresta', 0.)], [v(c[0], c[1] + .1, zb + .05) for c in P], FRENTE, -1, OSC, mat='calado', paso=9); que()
    for s in (-1, 1): voluta(s * (wa + vol), s * (wa + .02), y + .02, y + alto_v, zb - .12, .13, .2, da=s, col=col) if s < 0 else voluta(wa + .02, wa + vol, y + alto_v, y + .02, zb - .12, .13, .2, da=-1, col=col)

# ---------- los altares ----------
def mayor():
    K.ZONA[0] = 'mayor'; lugar(0, .68, -E.ALTAR); W = 8.7; zb, sal = 1.05, .42; col = AZUL
    corre([(.05, 0), (.05, .16), (0, .2), (0, .28), (0, .86, 'flores'), (.0, .92), (.05, .98), (.05, 1.06), (-.3, 1.08)], planta(W, zb, [-4.0, -3.45, -1.95, -1.4, 1.4, 1.95, 3.45, 4.0], .33, sal), col=col); cc = [-4.0, -3.45, -1.95, -1.4, 1.4, 1.95, 3.45, 4.0]
    y, L = cuerpo(W, col, zb, sal, 1.06, .95, 3.05, .85, cc, [(-2.7, .50, .35, 2.2, ('nicho', 'gertrudis', ROJO, 1.55)), (0, .98, .0, 2.95, ('nicho', 'inmaculada', ROJO, 2.0)), (2.7, .50, .35, 2.2, ('nicho', 'luisgonzaga', ROJO, 1.55, 0, False))])
    for s in (-1, 1): placa(s * 2.7 - .55, s * 2.7 + .55, 4.72, 4.95, zb + .02, 'roleo', col); santo('querubin', s * 2.7, 4.55, zb + .12, .34, 0, s > 0)
    y, L = cuerpo(W - .2, col, zb - .12, sal * .9, y, .45, 2.25, .62, [-1.95, -1.4, 1.4, 1.95], [(-2.72, .5, .18, 1.9, ('cuadro', 'pedro')), (0, .92, .0, 2.2, ('nada',)), (2.72, .5, .18, 1.9, ('cuadro', 'miguel'))], 'flores', .9, pila=[-3.95, -3.5, 3.5, 3.95])
    z = zb - .12; ya = y - .62 - 2.25; con_arco(-.95, .95, ya, ya + 2.25, z + .01, 0, .78, ya + .05, ya + 1.38, col); torno_cruz(ya, z); [cresteria(planta(W - .2, z, [-3.95, -3.5], .3, sal * .9)[:3], y, .01) for _ in range(0)]
    def gloria(): sol_(0, y + 1.28, z + .03, .52, 1.12, 48); ihs(0, y + 1.28, z + .04, .5)
    atico(1.95, y, 2.75, z, col, gloria, 1.75, 1.35)
    for s in (-1, 1): santo('nino', s * 2.9, y + .02, z + .1, .95, 0, s > 0); santo('angelito', s * 4.0, 1.18 - .2, zb + sal + .22, .62, 0, s < 0); llama(s * 3.72, 1.62, zb + sal + .33)
    # el altar, con el sagrario
    zz = 1.72; mesa(3.6, zz, zz + .95, 1.0, ROJO, 6, .42, luces=7); caja(-1.8, 1.8, 0, 1.3, zb, zz, 'talla', col, .5, 'yz'); caja(-.36, .36, 1.15, 1.84, zz - .25, zz + .22, 'talla', col, .5, 'yz'); corre(entabla(.2, .5, 'ramo'), [v(-.38, 1.84, zz - .25), v(-.38, 1.84, zz + .23), v(.38, 1.84, zz + .23), v(.38, 1.84, zz - .25)], col=col); torno('talla', 0, 2.04, zz, [(.31, 0), (.30, .05), (.24, .12), (.13, .18), (.05, .2), (.04, .26), (0, .28)], col, 1., 20); corre(MARCO, arco(0, .2, 1.2, 1.54, zz + .225, 14), FRENTE, -1, paso=9); placa(-.17, .17, 1.22, 1.55, zz + .232, 'rosetas', ROJO, veces=1.4 / 11, parado=True)
    for s in (-1, 1): [hachon(s * x, zz + 1.5, 1.35) for x in (2.25,)]
def torno_cruz(ya, z): cruz(0, ya + .1, z + .06, 1.85, 'madera', (.09, .045, .025), .5, .16); placa(-.78, .78, ya + .05, ya + 2.2, z - .3, None, ROJO); [mete('talla', [v(s * .78, ya + .05, z - .3), v(s * .78, ya + .05, z + .01), v(s * .78, ya + 1.38, z + .01), v(s * .78, ya + 1.38, z - .3)], np.tile((-s, 0, 0), (4, 1)), np.tile((0, banda(None)[0]), (4, 1)), ROJO, [(0, 1, 2), (0, 2, 3)], .5) for s in (-1, 1)]; corre(MARCO, arco(0, .78, ya + .05, ya + 1.38, z + .012), FRENTE, -1); sol_(0, ya + .1 + 1.85 * .69, z - .05, .2, .66, 36)
def hachon(x, z, h): candelero(x, 0, z, h, .55, 'talla', OSC); luz(x, h + .62, z, 1.1)
def crucero(s, que, lados, col, cuad):
    K.ZONA[0] = 'crucero'; lugar(s * (E.CAP), .17, E.CRU, -90 * s); W = 6.5; zb, sal = .74, .36; cc = [-2.95, -1.45, -1.02, 1.02, 1.45, 2.95]; corre([(.05, 0), (.05, .16), (0, .2), (0, .3), (0, .84, 'flores'), (0, .9), (.05, .95), (.05, 1.02), (-.3, 1.04)], planta(W, zb, cc, .3, sal), col=col)
    y, L = cuerpo(W, col, zb, sal, 1.02, .66, 2.55, .68, cc, [(-2.2, .40, .22, 1.95, ('nicho', lados[0], CREMA, 1.1, 0, False)), (0, .72, .05, 2.42, ('nicho', que, CREMA, 1.72)), (2.2, .40, .22, 1.95, ('nicho', lados[1], CREMA, 1.1, 0, lados[0] == lados[1]))])
    cresteria([L[0], L[1], *L[2:5]], y, .24, atras=.02); cresteria(L[-5:], y, .24, atras=.02); atico(1.35, y, 2.5, zb - .05, col, lambda: cuadro(cuad, 0, y + 1.08, zb - .04, 1.35), 1.3, 1.1); mesa(2.9, zb + sal + .1, zb + sal + .95, 1.0, col, 4, .3)
def capilla(s, i, que, col, prende=True, cara=CREMA):
    K.ZONA[0] = f'capillas{"N" if s > 0 else "S"}'; lugar(s * E.CAP, .17, E.TRAMOS[i], -90 * s); W = 3.7; zb, sal = .46, .30; cc = [-1.55, 1.55] if i % 2 else [-1.62, -1.2, 1.2, 1.62]; hc = 2.0; corre([(.04, 0), (.04, .16), (0, .2), (0, .3), (0, .8, 'flores'), (0, .86), (.04, .92), (.04, 1.0), (-.2, 1.02)], planta(W, zb, cc, .24, sal), col=col); st = que[0] == 'nicho'
    pi = [-1.12, 1.12] if i % 2 else []; y, L = cuerpo(W, col, zb, sal, 1.0, .42, hc, .52, cc, [(0, .62 if st else .7, .04, 1.9, (('nicho', que[1], cara, que[2]) if st else ('cuadro', que[1])))], ('rosetas', 'roleo', 'flores')[i % 3], .85, pila=pi)
    k = i % 2; atico(.92, y, 1.6, zb - .05, col, (lambda: (sol_(0, y + .74, zb - .02, .2, .55, 32), torno_f(0, y + .74, zb - .01, .2, ROJO))) if k else (lambda: placa(-.5, .5, y + .45, y + .78, zb - .03, 'acanto', col)), .78, .8); mesa(2.3, zb + sal + .02, 1.28, 1.0, col, 2, .22, prende)

# ---------- lo demas ----------
def nave():
    K.ZONA[0] = 'nave'; Z = -23.26; lugar(-4.6, 0, Z, 90); santo('pulpito', 0, 2.1, .44, 1.45); corre([(.0, 0), (0, .02)], [v(-.4, 2.1, 0), v(.4, 2.1, 0)], col=OSC); torno('madera', 0, 1.15, .36, [(0, 0), (.05, .02), (.09, .08), (.05, .15), (.10, .22), (.13, .3), (.22, .5), (.40, .74), (.56, .9), (.60, .95), (0, .96)], MED, .5, 16); placa(-.55, .55, 2.1, 4.75, .03, None, ROJO); corre(MARCO, arco(0, .42, 2.3, 3.9, .035), FRENTE, -1)
    o = [v(.95 * math.cos(a), 0, .5 + .72 * math.sin(a)) for a in np.linspace(math.pi, 0, 6)]; o = [v(-.95, 0, 0)] + o + [v(.95, 0, 0)]; corre(entabla(.34, .5, 'ramo'), sube(o, 4.72), col=ROJO, paso=9); cresteria(o, 5.06, .24, atras=-.05); P = np.array([[p * (k, 1, k) + (0, 4.74, 0) for k in (.02, .5, 1)] for p in o]); superficie(P, 'talla', ROJO, .5, -ARRIBA); torno('talla', 0, 5.06, .36, [(.8, 0), (.62, .18), (.34, .3), (.18, .48), (.1, .7), (.12, .78), (.05, .9), (0, .92)], OSC, 1., 12)
    lugar(0, 0, 0)
    # las barandas: fierro en las galerias y en la cupula, madera torneada en el coro y el comulgatorio
    def reja(a, b, h=.98, paso=.13): a, b = v(*a), v(*b); n = max(1, round(np.linalg.norm(b - a) / paso)); barra(a + (0, h, 0), b + (0, h, 0), .07, 'madera', OSC, .05); barra(a + (0, .09, 0), b + (0, .09, 0), .03); barra(a + (0, h - .14, 0), b + (0, h - .14, 0), .02); [barra(a + (b - a) * (i + .5) / n + (0, .09, 0), a + (b - a) * (i + .5) / n + (0, h, 0), .016) for i in range(n)]
    for s in (-1, 1):
        for z in E.TRAMOS + E.PRES: reja((s * (E.NAVE + .12), E.GAL, z - 1.56), (s * (E.NAVE + .12), E.GAL, z + 1.56))
    c = [v((E.CR - .5) * math.sin(a), E.PASARELA, E.CRU + (E.CR - .5) * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 41)]; K.ZONA[0] = 'cupula'; [reja(a, b, .95, .16) for a, b in zip(c, c[1:])]; K.ZONA[0] = 'nave'
    BAL = [(.045, 0), (.045, .07), (.03, .09), (.022, .14), (.045, .26), (.052, .34), (.04, .44), (.022, .58), (.03, .64), (.022, .67), (.045, .70), (.045, .78)]
    def balaustres(x0, x1, y, z, h=.9): n = round(abs(x1 - x0) / .17); e = h / .9; caja(x0, x1, y, y + .06 * e, z - .06, z + .06, 'madera', MED); caja(x0, x1, y + .84 * e, y + .92 * e, z - .075, z + .075, 'madera', MED); [torno('madera', x0 + (x1 - x0) * (i + .5) / n, y + .06 * e, z, [(a, b * e) for a, b in BAL], MED, .5, 7) for i in range(n)]
    balaustres(-4.85, 4.85, E.GAL + .02, -E.CORO + .08, 1.0); [balaustres(s * 1.25, s * 4.6, .17, -47.38, .82) for s in (-1, 1)]; [caja(s * x - .09, s * x + .09, .17, 1.05, -47.47, -47.29, 'madera', MED) for s in (-1, 1) for x in (1.2, 4.66)]
    # las hojas de las puertas, las ventanas
    def hoja(w, h, n, z=0., col=MED):
        caja(0, w, 0, h, z - .04, z + .04, 'madera', col)
        for lado in (-1, 1):
            for i in range(n):
                for j in range(2): a, b = .09 + j * (w - .13) / 2, (w - .13) / 2 - .05; y0 = .14 + i * (h - .2) / n; y1 = y0 + (h - .2) / n - .09; Q = [v(a, y0, z + lado * .04), v(a, y1, z + lado * .04), v(a + b, y1, z + lado * .04), v(a + b, y0, z + lado * .04)]; corre([(0, 0), (-.0, .022), (-.035, .028), (-.05, .008)], Q if lado > 0 else Q[::-1], FRENTE * lado, -1, col, .5, 'madera', True, 9); placa_(a + .1, a + b - .1, y0 + .1, y1 - .1, z + lado * .062, lado, col); corre([(0, 0), (.05, -.022)], [v(a + .1, y0 + .1, z + lado * .062), v(a + .1, y1 - .1, z + lado * .062), v(a + b - .1, y1 - .1, z + lado * .062), v(a + b - .1, y0 + .1, z + lado * .062)][::lado], FRENTE * lado, -1, col, .5, 'madera', True, 9)
    def placa_(x0, x1, y0, y1, z, lado, col): mete('madera', [v(x0, y0, z), v(x1, y0, z), v(x1, y1, z), v(x0, y1, z)], np.tile((0, 0, lado), (4, 1)), None, col, [(0, 1, 2), (0, 2, 3)])
    lugar(-1.34, .02, -1.36, 92); hoja(1.28, 3.66, 5); lugar(1.34, .02, -1.36, 88); hoja(1.28, 3.66, 5); lugar(0, 0, 0); t = np.linspace(0, math.pi, 25); P = np.stack([np.stack([1.3 * k * np.cos(t), 3.7 + 1.3 * k * np.sin(t), np.full(25, -1.1)], 1) for k in (.001, .5, 1)], 1); superficie(P, 'madera', MED, .5, -FRENTE); superficie(P + (0, 0, .07), 'madera', MED, .5, FRENTE); corre([(-.1, 0), (-.1, .06), (0, .06), (0, 0)], [v(1.3 * math.cos(a), 3.7 + 1.3 * math.sin(a), -1.1) for a in t], -FRENTE, 1, MED, .5, 'madera', paso=9); [barra((.1 * math.cos(a), 3.7 + .1 * math.sin(a), -1.13), (1.25 * math.cos(a), 3.7 + 1.25 * math.sin(a), -1.13), .07, 'madera', MED, .05) for a in np.linspace(0, math.pi, 9)]; caja(-1.3, 1.3, 3.62, 3.74, -1.18, -1.02, 'madera', MED)
    for s in (-1, 1): [(lugar(s * 3.2 + k * .85, .02, -1.0, 0 if k < 0 else 180), hoja(.845, 2.9, 4)) for k in (-1, 1)]; lugar(s * 3.2, 2.9, -1.0); superficie(np.stack([np.stack([.85 * k * np.cos(t), .85 * k * np.sin(t), np.zeros(25)], 1) for k in (.001, 1)], 1), 'madera', MED, .5, -FRENTE); lugar(s * (E.NAVE + .27), .17, -49.6, -90 * s); [(lugar(s * (E.NAVE + .27), .17, -49.6 + k * .55, -90 * s if k * s < 0 else 90 * s), hoja(.545, 2.36, 4)) for k in (-1, 1)]
    def vidriera(x, y0, y1, z, w, eje):                               # el bastidor de madera de una ventana
        p = (lambda a, y: (x, y, z + a)) if eje == 'x' else (lambda a, y: (x + a, y, z)); nx, ny = 3, max(3, round((y1 - y0) / .55)); [barra(p(a, y0), p(a, y1), .075 if abs(a) == w else .035, 'madera', OSC, .06) for a in np.linspace(-w, w, nx + 1)]; [barra(p(-w, y), p(w, y), .075 if y in (y0, y1) else .035, 'madera', OSC, .06) for y in np.linspace(y0, y1, ny + 1)]
    lugar(0, 0, 0); [vidriera(s * 12.27, 7.62, 9.73, z, .78, 'x') for s in (-1, 1) for z in E.TRAMOS + E.PRES]; [vidriera(s * 12.32, 9.77, 11.98, E.CRU, .78, 'x') for s in (-1, 1)]; vidriera(0, 8.32, 10.98, -.58, .83, 'z'); K.ZONA[0] = 'cupula'; [vidriera(s * 6.05, 16.56, 18.49, E.CRU, .58, 'x') for s in (-1, 1)]; [vidriera(0, 16.56, 18.49, E.CRU + s * 6.05, .58, 'z') for s in (-1, 1)]; K.ZONA[0] = 'nave'
    # la lampara del Santisimo, que no se apaga nunca, y las pilas de agua bendita
    x, y, z = 0, 4.0, -49.6; torno('plata', x, y, z, [(0, -.28), (.03, -.27), (.05, -.2), (.03, -.16), (.10, -.1), (.2, 0), (.26, .1), (.27, .16), (.24, .17), (.2, .12), (0, .1)], PLATA, 1., 18); torno('plata', x, y + 1.15, z, [(.02, .1), (.05, .06), (.12, 0), (.1, -.02), (0, -.02)], PLATA, 1., 12); [barra((.25 * math.cos(a), y + .15, z + .25 * math.sin(a)), (.09 * math.cos(a), y + 1.15, z + .09 * math.sin(a)), .012, 'plata', PLATA) for a in (.5, 2.6, 4.7)]; barra((x, y + 1.25, z), (x, 14.15, z), .014); llama(x, y + .2, z); luz(x, y + .26, z, .9, 1, .3)
    for s in (-1, 1): lugar(s * 4.62, 0, -6.1, -90 * s); santo('pila', 0, .98, .12, .52)
    # los cuadros de los brazos y de la nave
    lugar(0, 0, 0)
    for s, n in ((-1, 'merced'), (1, 'valvanera')): lugar(s * 8.7, 0, E.CRU - E.NAVE + .001, 0); cuadro(n, 0, 3.6, .07, None, 2.1); lugar(s * 8.7, 0, E.CRU + E.NAVE - .001, 180); cuadro({-1: 'guapulo', 1: 'benito'}[s], 0, 3.6, .07, 2.1)
    # bancos contra la pared, para los cabildantes y los curas; la gente se arrodillaba en el piso
    def banco(x, z, L, g, alto=1.15): lugar(x, 0, z, g); caja(-L / 2, L / 2, .42, .47, .05, .50, 'madera', MED); caja(-L / 2, L / 2, .5, alto, .04, .08, 'madera', MED); corre([(.02, 0), (.05, .03), (.03, .07), (0, .08)], [v(-L / 2, alto, .03), v(-L / 2, alto, .09), v(L / 2, alto, .09), v(L / 2, alto, .03)], col=MED, tipo=.5, mat='madera'); [caja(a - .03, a + .03, 0, .7, .06, .5, 'madera', MED) for a in np.linspace(-L / 2 + .03, L / 2 - .03, 2 + int(L > 2.2))]
    for s in (-1, 1): banco(s * 7.9, E.CRU + E.NAVE - .02, 2.6, 180); banco(s * 4.72, -51.9, 2.8, -90 * s, 1.3)
    # el confesionario
    lugar(-10.6, 0, E.CRU + E.NAVE - .02, 180); caja(-.95, .95, 0, .12, 0, .95, 'madera', MED); caja(-.95, .95, .12, 2.15, 0, .05, 'madera', MED); [caja(a - .025, a + .025, .12, 2.15, .05, .85, 'madera', MED) for a in (-.42, .42)]; caja(-.4, .4, .5, .55, .05, .5, 'madera', MED); caja(-.4, .4, .12, 1.0, .8, .84, 'madera', MED); corre([(0, 0), (.02, .05), (.06, .1), (.10, .17), (.10, .2), (-.3, .22)], [v(-.5, 2.15, 0), v(-.5, 2.15, .86), v(.5, 2.15, .86), v(.5, 2.15, 0)], col=MED, tipo=.5, mat='madera'); placa(-.6, .6, 2.36, 2.62, .8, 'cresta', MED, .5, 'calado'); [barra((s * .46, y, .2 + k), (s * .46, y + .4, .2 + .4 + k * 0), .012, 'madera', OSC) for s in (-1, 1) for y in (1.2,) for k in (0, .1, .2, .3)]
    # alfombras: cada familia traia la suya, y la cargaba un esclavo
    K.ZONA[0] = 'piso'; lugar(0, 0, 0)
    def alfombra(x, z, l, w, g, y=.012, n=14): q = math.radians(g); a, b = np.meshgrid(np.linspace(-.5, .5, n), np.linspace(-.5, .5, n), indexing='ij'); X = a * l; Z = b * w; h = y + .012 * np.sin(X * 3.1 + Z * 2.2 + x) * np.sin(Z * 4.3 + z) ** 2 + .004; P = np.stack([x + X * math.cos(q) - Z * math.sin(q), h, z + X * math.sin(q) + Z * math.cos(q)], -1); superficie(P, 'alfombra', (1, 1, 1), .5, ARRIBA, np.stack([a + .5, b + .5], -1).reshape(-1, 2))
    for x, z, l, w, g in ((-1.9, -33.2, 2.2, 1.35, 93), (1.6, -31.0, 2.0, 1.25, 84), (-.9, -28.4, 1.9, 1.2, 8), (2.3, -25.7, 1.7, 1.1, 97), (-2.9, -38.9, 2.1, 1.3, 79), (3.1, -40.2, 2.0, 1.2, 100), (8.2, -41.0, 1.9, 1.2, 12)): alfombra(x, z, l, w, g)
    Q = [(-53.2, .185), (-54.28, .185), (-54.29, .355), (-54.68, .355), (-54.69, .525), (-55.08, .525), (-55.09, .695), (-57.4, .695)]; s = np.concatenate([[0], np.cumsum([math.hypot(a[0] - b[0], a[1] - b[1]) for a, b in zip(Q, Q[1:])])])
    for k in range(len(Q) - 1): (z0, y0), (z1, y1) = Q[k], Q[k + 1]; N = unidad(v(0, z0 - z1, y1 - y0)); mete('alfombra', [v(-1.5, y0, z0), v(1.5, y0, z0), v(1.5, y1, z1), v(-1.5, y1, z1)], np.tile(N, (4, 1)), [(s[k] / s[-1], 0), (s[k] / s[-1], 1), (s[k + 1] / s[-1], 1), (s[k + 1] / s[-1], 0)], (1, 1, 1), [(0, 1, 2), (0, 2, 3)])

def todo():
    mayor(); crucero(1, 'sanjose', ('nino', 'nino'), VERDE, 'murillo'); crucero(-1, 'candelaria', ('sanbenito', 'alcantara'), ROJO, 'camino')
    for s, i, que, col, cara in ((1, 0, ('nicho', 'sanbenito', 1.25), GRIS, CREMA), (1, 1, ('cuadro', 'miguel'), ROJO, CREMA), (1, 2, ('nicho', 'bartolome', 1.4), AZUL, ROJO), (1, 3, ('cuadro', 'guapulo'), VERDE, CREMA), (1, 4, ('nicho', 'luisgonzaga', 1.45), CREMA, AZUL), (-1, 0, ('nicho', 'cristo', 1.25), ROJO, GRIS), (-1, 1, ('cuadro', 'cocharcas'), CREMA, CREMA), (-1, 2, ('nicho', 'alcantara', 1.3), VERDE, CREMA), (-1, 3, ('cuadro', 'camino'), AZUL, CREMA), (-1, 4, ('nicho', 'gertrudis', 1.45), GRIS, ROJO)): capilla(s, i, que, col, i % 2 == 0 or s < 0, cara)
    nave()
ALB = dict(madera=.75, hierro=.6, tela=.9, cera=.9, plata=.5)
def albedo(mat, C, k):
    oro = np.array([.48, .30, .10])
    if mat == 'talla': f = np.where(k > .75, 1., np.where(k > .25, 0., .35))[:, None]; return C * (1 - f) * .85 + oro * f
    if mat in ('santos', 'cuadros'): return np.tile((.22, .15, .09), (len(C), 1)) if mat == 'santos' else np.tile((.10, .07, .05), (len(C), 1))
    return np.tile((.14, .05, .035), (len(C), 1)) if mat == 'alfombra' else C * ALB[mat]
def main():
    todo(); partes, cab, off, TT, AL, VP, VN = [], [], 0, [], [], [], []
    def guarda(a):
        nonlocal off; b = a.tobytes(); b += bytes(-len(b) & 3); partes.append(b); r = off; off += len(b); return r
    for (zona, mat), L in sorted(K.M.items()):
        o = np.cumsum([0] + [len(q[0]) for q in L]); P, N, UV, C, k = (np.concatenate([q[j] for q in L]) for j in range(5)); I = np.concatenate([q[5] + a for q, a in zip(L, o)]); X = np.concatenate([P.round(4), N.round(2), UV.round(5), C.round(3), k[:, None].round(2)], 1); _, uno, inv = np.unique(X, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); I = inv[I]; P, N, UV, C, k = P[uno], N[uno], UV[uno], C[uno], k[uno]; n = len(P)
        if mat != 'calado': TT.append(P[I]); AL.append(albedo(mat, C, k)[I].mean(1))
        lo, tam = P.min(0), np.maximum(np.ptp(P, 0), 1e-4); p = np.zeros((n, 4), np.uint16); p[:, :3] = np.round((P - lo) / tam * 65535); q = np.zeros((n, 4), np.int8); q[:, :3] = np.round(N * 127); c = np.round(np.concatenate([np.sqrt(np.clip(C, 0, 1)), k[:, None]], 1) * 255).astype(np.uint8); con = mat in ('talla', 'calado', 'santos', 'cuadros', 'alfombra')
        cab.append(dict(zona=zona, m=mat, n=n, ni=I.size, lo=lo.round(4).tolist(), tam=tam.round(4).tolist(), p=guarda(p), no=guarda(q), c=guarda(c), **(dict(uv=guarda(UV.astype(np.float32))) if con else {}), i=guarda(I.astype(np.uint32 if n > 65535 else np.uint16)))); VP.append(P); VN.append(N)
    # los santos y las columnas: cada pieza una sola vez, y la lista de donde va cada copia
    mol = {}
    for zona, L in sorted(K.PUESTOS.items()):
        n = ni = 0; pu = []
        for cual, A, ti in L:
            P, N, UV, I, lo, tam = K.molde(cual)
            if cual not in mol: p = np.zeros((len(P), 4), np.uint16); p[:, :3] = np.round((P - lo) / tam * 65535); q = np.zeros((len(P), 4), np.int8); q[:, :3] = np.round(N * 127); mol[cual] = dict(n=len(P), ni=I.size, lo=lo.round(5).tolist(), tam=tam.round(5).tolist(), p=guarda(p), no=guarda(q), uv=guarda(np.round(UV * 65535).astype(np.uint16)), i=guarda(I.astype(np.uint16)))
            X = P @ A[:3, :3].T + A[:3, 3]; VP.append(X); VN.append(unidad(N @ A[:3, :3].T)); TT.append(X[I]); AL.append(albedo('santos', P, 0)[I].mean(1)); pu.append([cual, *A[:3].ravel().round(5).tolist(), *ti]); n += len(P); ni += I.size
        cab.append(dict(zona=zona, m='santos', n=n, ni=ni, puestos=pu))
    open(f'{SALE}/cosas.bin', 'wb').write(gzip.compress(b''.join(partes), 9, mtime=0)); json.dump(dict(moldes=mol, mallas=cab, velas=[[round(float(a), 3) for a in w] for w in K.VELAS], llamas=[[round(float(a), 3) for a in w] for w in K.LLAMAS]), open(f'{SALE}/cosas.json', 'w')); np.savez_compressed(f'{AQUI}/cosas.npz', T=np.concatenate(TT).astype(np.float32), AL=np.concatenate(AL).astype(np.float32), P=np.concatenate(VP).astype(np.float32), N=np.concatenate(VN).astype(np.float32))
    t = {}; [t.__setitem__(c['m'], t.get(c['m'], 0) + c['ni'] // 3) for c in cab]; print(f'{sum(t.values())} triangulos en {len(cab)} mallas, {sum(c["n"] for c in cab)} puntas, {off/1024:.0f} KB ({os.path.getsize(SALE + '/cosas.bin')//1024} comprimidos), {len(K.LLAMAS)} llamas, {len(K.VELAS)} luces.', t)
if __name__ == '__main__': main()
