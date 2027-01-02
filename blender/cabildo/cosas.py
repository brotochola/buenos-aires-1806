# Los muebles del Cabildo, cuarto por cuarto. Lo de madera, tela y hierro se hace aca con las herramientas de la pulperia (blender/pulperia/taller.py); los modelos bajados solo se ubican.
#   npm run cabildo && python blender/cabildo/cosas.py    (no usa Blender: numpy, scipy y embreex)
# Sale: mundo/cabildo/cosas.bin (comprimido) y cosas.json (mallas por cuarto y material, donde va cada modelo, las llamas de las velas y contra que se choca) y blender/cabildo/cosas.npz, para que hornear.py les haga sombra
# Ejes: a = metros al norte del medio, b = metros para adentro desde el frente, z = arriba. Los mismos de mundo/cabildo/planta.js. Todo lo que hay en cada cuarto es supuesto, salvo el dosel y el retrato: docs/referencias/cabildo.md
import json, math, os, sys, numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); SALE = os.path.join(RAIZ, 'mundo', 'cabildo'); sys.path.insert(0, os.path.join(os.path.dirname(AQUI), 'pulperia'))
import taller as K
from taller import palo, recta, cuelga, torno, tela, malla, suma, en, v3, R, tono
P0, PA, ALTOS = .12, .05, 5.6; pi = math.pi; cos, sin = math.cos, math.sin
def tabla(*a, **k): k.setdefault('paso', .7); K.tabla(*a, **k)        # con menos cortes a lo largo que las de la pulperia: son muchas mas
def caja(c, t, g=0, col=(.5, .5, .5), mat='madera', gasto=1.): c, t = v3(*c), v3(*t); e = [v3(cos(g), sin(g), 0), v3(-sin(g), cos(g), 0), v3(0, 0, 1)]; i = int(np.argmax(t)); w, h = sorted([k for k in range(3) if k != i], key=lambda k: -t[k]); tabla(c - e[i] * t[i] / 2, c + e[i] * t[i] / 2, t[w], t[h], e[h], col, mat, gasto=gasto)
OSC, MED, CLA, NEG = (.27, .27, .28), (.42, .42, .43), (.74, .70, .64), (.15, .14, .14); HIE, BRO, ORO, PLA = (.030, .028, .026), (.30, .20, .08), (.52, .34, .10), (.44, .42, .38); CRUDO, LANA, CARM, BLAN = (.46, .40, .31), (.30, .22, .15), (.34, .022, .030), (.62, .58, .50); CUERO, PERG = (.105, .048, .022), (.50, .42, .29)
PONE, VELAS, TOPES = [], [], []                                      # modelos: (cuarto, nombre, matriz, tinte). VELAS: la punta de cada llama, si arde tambien de dia, y a cuanto de ella no hace sombra nada (el farol no se tapa a si mismo). TOPES: cajas contra las que se choca
def pon(n, a, b, z=0., g=0., e=1., tinte=(1, 1, 1)):
    with en(a, b, z, g): T = K.matriz().copy()
    PONE.append((K.nodo, n, T @ np.diag([*np.broadcast_to(np.asarray(e, float), 3), 1]), tinte))
def tope(a, b, la, lb, alto, g=0., z=0.):                            # una caja de la x lb, centrada en (a, b)
    with en(a, b, z, g): M = K.matriz(); TOPES.append([(M @ np.array([x * la / 2, y * lb / 2, h, 1]))[:3] for h in (0, alto) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
def llama(a, b, z, dia=0, libre=.12): VELAS.append((*(K.matriz() @ np.array([a, b, z, 1]))[:3], dia, libre))
def vela(a, b, z, h=.15, r=.012, dia=0):
    torno('sebo', a, b, z, [(r * 1.25, 0), (r * 1.05, h * .1), (r, h * .5), (r * .95, h * .93), (r * .55, h), (.002, h * .995)], (.74, .64, .44), 8, .05); palo([(a, b, z + h), (a + .002, b, z + h + .012)], .0014, c=(.02, .02, .02), mat='tela', n=4, tosco=0); llama(a, b, z + h + .03, dia)
def palma(a, b, z, e=1., dia=0): pon('palmatoria', a, b, z, R.random() * 6, e); llama(a, b, z + .345 * e, dia)
def candil(a, b, z, g, dia=0):                                       # de pared: un plato de hierro con su vela
    with en(a, b, z, g): caja((0, -.01, 0), (.10, .02, .16), 0, NEG); palo([(0, -.02, -.02), (0, -.14, -.03)], .008, c=HIE, mat='hierro', n=6, tosco=0); torno('hierro', 0, -.15, -.035, [(.001, 0), (.05, .004), (.055, .02), (.05, .016), (.001, .012)], HIE, 12); vela(0, -.15, -.024, .13, dia=dia)
def lisa(mat, a, b, z, w, l, uv=(0, 0, 1, 1), c=(1, 1, 1), n=2, comba=0.): # un rectangulo acostado, con la foto entera
    s, t = np.linspace(-.5, .5, n), np.linspace(-.5, .5, n); G = np.array([[(a + x * w, b + y * l, z + comba * (x * x * 4 + y * y * 2)) for x in s] for y in t]).reshape(-1, 3); i = np.arange(n * n).reshape(n, n); p, q, r, u = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); X, Y = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n))
    suma(mat, G, np.concatenate([np.stack([p, q, r], 1), np.stack([p, r, u], 1)]), np.stack([uv[0] + X.ravel() * (uv[2] - uv[0]), uv[1] + (1 - Y.ravel()) * (uv[3] - uv[1])], 1), c)
def hojas(a, b, z, n=1, g=0., e=1., abre=.5):                         # papeles escritos, uno arriba de otro
    for i in range(n):
        k = R.integers(4)
        with en(a + R.normal(0, .02 * (i > 0)), b + R.normal(0, .02 * (i > 0)), z + .002 + i * .0016, g + R.normal(0, .12 * abre)): lisa('papel', 0, 0, 0, .215 * e, .31 * e, (k / 4 + .004, .004, k / 4 + .246, .996), (1, 1, 1), 4, .004 + .006 * R.random())
def bloque(c, t, g, col, mat):                                       # una caja sin cantos ni fondo, para lo que hay de a cientos: 10 triangulos
    x, y, h = t[0] / 2, t[1] / 2, t[2] / 2; q, s = cos(g), sin(g); E = [(-x, -y), (x, -y), (x, y), (-x, y)]; V, F, U = [], [], []
    for i in range(5):
        L = [(*E[i], -h), (*E[(i + 1) % 4], -h), (*E[(i + 1) % 4], h), (*E[i], h)] if i < 4 else [(*e, h) for e in E]; k = len(V); w = math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]); V += [(c[0] + p * q - r * s, c[1] + p * s + r * q, c[2] + o) for p, r, o in L]; U += [(0, 0), (w, 0), (w, t[2] if i < 4 else t[1]), (0, t[2] if i < 4 else t[1])]; F += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    suma(mat, V, F, np.array(U) + R.random(2) * 3, col)
def pluma(a, b, z, g, sube=.16, L=.24):                               # de ganso: el cañon y la barba, curva
    d = v3(cos(g), sin(g), 0); G = [[v3(a, b, z) + d * L * t * .55 + v3(0, 0, sube * t ** .8) + v3(-sin(g), cos(g), 0) * (s * .014 * max(0, min(1, (t - .30) * 5)) * (1 - max(0, t - .8) * 4.6) + .018 * t * t) for s in (-1, 0, 1)] for t in np.linspace(0, 1, 9)]; malla('tela', G, tono((.66, .62, .54), .08))
def tintero(a, b, z, g=0., plata=True):                               # bandeja, tintero, arenilla y plumas
    m, c = ('metal', PLA) if plata else ('loza', (.50, .45, .36))
    with en(a, b, z, g):
        if plata: malla(m, [[(x * .15 * k, y * .085 * k, h) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))] for k, h in ((.001, .007), (.9, .007), (1, .018), (1.02, .016), (.92, 0))], c)
        for x in (-.075, .075): torno(m, x, 0, .007, [(.030, 0), (.034, .012), (.024, .045), (.030, .060), (.027, .060), (.018, .045), (.001, .040)] if plata else [(.030, 0), (.036, .02), (.030, .050), (.014, .056), (.014, .064), (.009, .063), (.001, .05)], c, 12)
        pluma(-.075, 0, .045, 2.2, .17); R.random() < .7 and pluma(-.07, .005, .045, 1.2, .18, .22)
def campanilla(a, b, z): torno('metal', a, b, z, [(.036, 0), (.033, .012), (.024, .035), (.014, .048), (.006, .052), (.008, .07), (.012, .09), (.007, .11), (.001, .112)], BRO, 14)
def libro(a, b, z, l=.30, w=.21, h=.05, g=0., c=CUERO, parado=False): # tapas de cuero y el canto de las hojas. Parado: el lomo mira a -b
    M = None if not parado else np.array([[0, 0, 1, 0], [-1, 0, 0, 0], [0, -1, 0, 0], [0, 0, 0, 1.]]) @ np.diag([1, 1, 1, 1.])
    with en(a, b, z, g, 1, np.eye(4)):
        if parado:                                                   # h: grueso sobre a; w: fondo sobre b; l: alto
            C = tono(c, .25); s = np.linspace(0, pi, 5); pf = [(-h / 2, w - .0)] + [(-h / 2 * cos(t), -h * .16 * sin(t)) for t in s] + [(h / 2, w)]; malla('cuero', [[(x, y, q) for x, y in pf] for q in (0, l)], C, da_vuelta=False); suma('naipe', [(-h / 2 + .003, .002, l - .008), (h / 2 - .003, .002, l - .008), (h / 2 - .003, w, l - .008), (-h / 2 + .003, w, l - .008)], [(0, 1, 2), (0, 2, 3)], np.zeros((4, 2)), tono(PERG, .1))
            if R.random() < .55: malla('naipe', [[(-h / 2 * cos(t) * 1.02, -h * .16 * sin(t) - .0015, q) for t in s[1:-1]] for q in (l * .70, l * .83)], tono(PERG, .1))      # el tejuelo
        else:
            C = tono(c, .2); [caja((0, 0, q), (l, w, .006), 0, C, 'cuero') for q in (.003, h - .003)]; caja((.004, 0, h / 2), (l - .016, w - .012, h - .010), 0, PERG, 'naipe'); malla('cuero', [[(x, -w / 2 - .5 * h * .3 * sin(t), h / 2 - h / 2 * cos(t)) for t in np.linspace(0, pi, 5)] for x in (-l / 2, l / 2)], C, da_vuelta=True)
def abierto(a, b, z, g=0., e=1.):                                     # un libro abierto, con su letra
    with en(a, b, z, g, e):
        caja((0, 0, .006), (.50, .36, .010), 0, CUERO, 'cuero'); H_ = lambda x: .012 + .034 * (1 - math.exp(-abs(x) * 30)) * (1 - .45 * abs(x) / .24)
        for s, k in ((-1, 0), (1, 2)): X = np.linspace(.002, .235, 7); G = np.array([[(s * x, y, H_(x)) for x in X] for y in (-.165, .165)]).reshape(-1, 3); U = np.array([[((k + (x / .235 if s > 0 else 1 - x / .235) * .97 + .015) / 4, v) for x in X] for v in (.995, .005)]).reshape(-1, 2); F = [f for i in range(6) for f in ((i, i + 1, i + 8), (i, i + 8, i + 7))]; suma('papel', G, np.array(F) if s > 0 else np.array(F)[:, ::-1], U, (1, 1, 1)); [malla('naipe', [[(s * x, y, H_(x)) for x in X], [(s * x, y, .01) for x in X]], tono(PERG, .05)) for y in (-.165, .165)]; malla('naipe', [[(s * .235, y, h) for h in (.01, H_(.235))] for y in (-.165, .165)], tono(PERG, .05))
def legajo(a, b, z, l=.33, w=.23, h=.10, g=0., fino=True):                       # un atado de expedientes con su cinta
    with en(a, b, z, g):
        q = 0
        while q < h - .012: t = R.uniform(.010, .026) if fino else R.uniform(.022, .045); t = min(t, h - q); bloque((R.normal(0, .004), R.normal(0, .004), q + t / 2), (l * R.uniform(.95, 1), w * R.uniform(.95, 1), t - .0012), R.normal(0, .02), tono(PERG, .14), 'naipe'); q += t
        c = tono([(.30, .05, .035), (.10, .13, .08), (.34, .25, .12)][R.integers(3)], .1); e = .004
        for x in (-l * .22, l * .22): malla('tela', [[(x + s, y, q_) for y, q_ in ((-w / 2 - e, 0), (-w / 2 - e, h + e), (w / 2 + e, h + e), (w / 2 + e, 0))] for s in (-.006, .006)], c)

# ---------- carpinteria ----------
def mesa(a, b, L, W, z=0., alto=.76, g=0., c=MED, cajon=False):
    with en(a, b, z, g):
        n = max(3, round(W / .22)); w = W / n; [tabla((-L / 2 + R.normal(0, .004), -W / 2 + (i + .5) * w, alto - .02), (L / 2 + R.normal(0, .004), -W / 2 + (i + .5) * w, alto - .02), w - .003, .040, c=c, gasto=2.) for i in range(n)]; x, y = L / 2 - .11, W / 2 - .09
        for s in (-1, 1):
            for q in (-1, 1): torno('madera', s * x, q * y, 0, [(.030, 0), (.034, .02), (.034, .12), (.022, .15), (.036, .22), (.030, .30), (.020, .36), (.034, .44), (.034, alto - .17)], OSC, 10); caja((s * x, q * y, alto - .10), (.075, .075, .14), 0, OSC)
            tabla((s * x, -y, .10), (s * x, y, .10), .06, .035, c=OSC); tabla((s * x, -y, alto - .11), (s * x, y, alto - .11), .12, .025, (1, 0, 0), OSC)
        [tabla((-x, q * y, alto - .11), (x, q * y, alto - .11), .12, .025, (0, 1, 0), OSC) for q in (-1, 1)]; tabla((-x, 0, .10), (x, 0, .10), .07, .035, c=OSC)
        if cajon: caja((0, -y - .018, alto - .11), (min(.6, L * .4), .016, .095), 0, c); torno('hierro', 0, 0, 0, [(.001, 0), (.001, .001)], HIE, 4); palo([(-.03, -y - .03, alto - .10), (-.03, -y - .05, alto - .125), (.03, -y - .05, alto - .125), (.03, -y - .03, alto - .10)], .004, c=HIE, mat='hierro', n=5, tosco=0)
        tope(0, 0, L, W, alto)
def banco(a, b, L=1.5, z=0., g=0., c=MED, alto=.45):
    with en(a, b, z, g): tabla((-L / 2, 0, alto - .025), (L / 2, 0, alto - .025), .28, .05, c=c, gasto=2.6); [palo(recta((s * (L / 2 - .16), q * .07, alto - .03), (s * (L / 2 - .10), q * .12, 0), 4, .003), .026, .022, OSC, n=8) for s in (-1, 1) for q in (-1, 1)]; tope(0, 0, L, .28, alto)
def frailero(a, b, z=0., g=0., c=CUERO, mat='cuero'):                  # sillon de brazos, de asiento y respaldo tirantes, con tachas. Mira a -b
    with en(a, b, z, g):
        W, F, S, T = .29, .25, .46, 1.10
        for s in (-1, 1): tabla((s * W, -F, 0), (s * W, -F, .68), .05, .05, (1, 0, 0), OSC); tabla((s * W, F, 0), (s * W, F + .05, T), .05, .05, (1, 0, 0), OSC); tabla((s * W, -F - .07, .69), (s * W, F + .02, .69), .075, .035, c=OSC); tabla((s * W, -F, .14), (s * W, F, .14), .05, .03, (1, 0, 0), OSC); torno('metal', s * W, F + .05, T - .005, [(.022, 0), (.014, .012), (.024, .035), (.012, .055), (.001, .060)], BRO, 9)
        tabla((-W, -F, .29), (W, -F, .29), .13, .025, (0, 1, 0), OSC); tabla((-W, F + .02, .30), (W, F + .02, .30), .05, .025, (0, 1, 0), OSC); C = tono(c, .1)
        tela(mat, lambda u, v: ((u - .5) * 2 * (W + .03), (v - .5) * 2 * (F + .01), S - .05 * sin(pi * u) * (.3 + .7 * sin(pi * v))), 9, 7, C, 1.); [tela(mat, lambda u, v, s=s: (s * (W + .03), (u - .5) * 2 * F, S - .07 * v), 4, 2, C) for s in (-1, 1)]; tela(mat, lambda u, v: ((u - .5) * 2 * (W + .02), F + .052 * (.55 + .40 * v) - .028 + .04 * sin(pi * u) * sin(pi * v), .60 + .44 * v), 9, 6, C, 1.); tela(mat, lambda u, v: ((u - .5) * 2 * (W + .02), F + .052 * (.55 + .40 * v) + .020, .60 + .44 * v), 2, 2, C)
        for x in np.linspace(-W - .01, W + .01, 9):
            for h in (.625, 1.015): palo([(x, F + .012 + .04 * (h > .8) * .5, h), (x, F - .012 + .02 * (h > .8), h)], .009, .003, BRO, 'metal', 6, 0)
        tope(0, 0, .66, .62, .9)
def taburete(a, b, z=0., g=0., e=1.): pon('wooden_stool_01', a, b, z, g, 1.02 * e, (.62, .52, .44))
def cojin(mat, x0, x1, y0, y1, z, h, c):                              # tapizado: un poco mas alto en el medio y con el borde redondo
    f = lambda u, v: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z + h * min(1, (1 - abs(2 * u - 1) ** 14) ** .5 + .0) * min(1, (1 - abs(2 * v - 1) ** 4) ** .5)); tela(mat, f, max(9, int((x1 - x0) / .16)), 9, c, 1.)
def escano(a, b, L=2.9, z=0., g=0.):                                  # banco de respaldo alto, forrado de damasco. Mira a -b
    with en(a, b, z, g):
        D, S, T = .25, .44, 1.20; n = 3; x = np.linspace(-L / 2 + .03, L / 2 - .03, n)
        for q in x: tabla((q, -D, 0), (q, -D, S - .03), .06, .06, (1, 0, 0), OSC); tabla((q, D, 0), (q, D + .08, T), .06, .055, (1, 0, 0), OSC); tabla((q, -D, .12), (q, D, .12), .05, .03, (1, 0, 0), OSC)
        tabla((-L / 2, -D, S - .07), (L / 2, -D, S - .07), .10, .03, (0, 1, 0), OSC); tabla((-L / 2, 0, S - .03), (L / 2, 0, S - .03), 2 * D + .02, .03, c=OSC); tabla((-L / 2 - .02, D + .085, T + .02), (L / 2 + .02, D + .085, T + .02), .075, .06, c=OSC); tabla((-L / 2, D + .05, S + .12), (L / 2, D + .05, S + .12), .07, .03, (0, 1, 0), OSC)
        cojin('damasco', -L / 2 + .015, L / 2 - .015, -D - .01, D - .01, S - .015, .065, CARM); tela('damasco', lambda u, v: (-L / 2 + .04 + (L - .08) * u, D + .030 + .05 * v - .022 * sin(pi * v) ** .5 * min(1, 8 * u, 8 - 8 * u), S + .16 + (T - S - .17) * v), 15, 7, CARM); tela('damasco', lambda u, v: (-L / 2 + (L) * u, D + .068 + .05 * v, S - .05 + (T - S + .04) * v), 2, 2, CARM)
        for s in (-1, 1): tabla((s * (L / 2 - .03), -D - .03, .68), (s * (L / 2 - .03), D + .04, .70), .07, .04, c=OSC); torno('madera', s * (L / 2 - .03), -D, S - .01, [(.026, 0), (.018, .05), (.030, .11), (.018, .17), (.026, .225)], OSC, 9)
        for q in np.linspace(-L / 2 + .05, L / 2 - .05, int(L / .11)): palo([(q, -D - .018, S - .022), (q, -D - .010, S - .022)], .008, .008, BRO, 'metal', 5, 0)
        tope(0, .03, L, .62, 1.1)
def mantel(a, b, L, W, alto, baja, c, z=0., g=0., mat='damasco', fleco=ORO):  # tapete que cuelga con pliegues. Las esquinas se abren
    with en(a, b, z, g):
        r = .05; per = []; lados = [((-L / 2 + r, -W / 2), (L / 2 - r, -W / 2), (0, -1)), ((L / 2, -W / 2 + r), (L / 2, W / 2 - r), (1, 0)), ((L / 2 - r, W / 2), (-L / 2 + r, W / 2), (0, 1)), ((-L / 2, W / 2 - r), (-L / 2, -W / 2 + r), (-1, 0))]
        for p, q, nn in lados:
            m = max(6, int(math.hypot(q[0] - p[0], q[1] - p[1]) / .045))
            for t in np.linspace(0, 1, m, endpoint=False): per.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, *nn, 1 - min(1, 7 * min(t, 1 - t))))
            for t in (.25, .5, .75): w = (nn[0] * cos(t * pi / 2) - nn[1] * sin(t * pi / 2), nn[0] * sin(t * pi / 2) + nn[1] * cos(t * pi / 2)); e = lados[(lados.index((p, q, nn)) + 1) % 4]; cx = (q[0] - nn[0] * r, q[1] - nn[1] * r); per.append((cx[0] + w[0] * r, cx[1] + w[1] * r, *w, 1))
        per.append(per[0]); f = R.random(4) * 6; s = 0; G = [[] for _ in range(8)]; ant = per[0]
        for i, (x, y, nx, ny, esq) in enumerate(per):
            s += math.hypot(x - ant[0], y - ant[1]); ant = (x, y); s_ = s if i < len(per) - 1 else 0.
            for k, t in enumerate(np.linspace(0, 1, 8)): o = .004 + t ** .8 * (.016 + .020 * sin(s_ * 15 + f[0] + .9 * sin(s_ * 2.1 + f[1])) + .010 * sin(s_ * 34 + f[2])) + esq * t * .075; G[k].append((x + nx * o, y + ny * o, alto + .004 - baja * t + (.018 * esq * t)))
        malla(mat, G, tono(c, .04), 1., da_vuelta=True); tela(mat, lambda u, v: ((u - .5) * L, (v - .5) * W, alto + .004), 9, 5, tono(c, .04), 1.)
        if fleco: q = np.array(G[-1]); malla('tela', [q + (0, 0, .012), q * (1.004, 1.004, 1) + (0, 0, -.012), q + (0, 0, -.05)], fleco, 1., da_vuelta=True)
def estante(a, b, L, alto, z=0., g=0., n=5, lleno=.9, fondo=.34, que='mezcla'): # con libros y legajos. Mira a -b
    with en(a, b, z, g):
        for s in (-1, 1): tabla((s * L / 2, 0, 0), (s * L / 2, 0, alto), fondo, .035, (1, 0, 0), OSC)
        tabla((-L / 2 - .04, -.01, alto + .02), (L / 2 + .04, -.01, alto + .02), fondo + .06, .045, c=OSC); tabla((-L / 2, fondo / 2 - .012, alto / 2), (L / 2, fondo / 2 - .012, alto / 2), alto - .02, .014, (0, 1, 0), NEG, paso=.6)
        for k in range(n):
            h = .09 + k * (alto - .12) / n; tabla((-L / 2 + .02, 0, h), (L / 2 - .02, 0, h), fondo - .03, .028, c=OSC); x = -L / 2 + .05; libre = (alto - .12) / n - .05
            while x < L / 2 - .10:
                if R.random() > lleno: x += R.uniform(.08, .22); continue
                if (R.random() < .5 or que == 'legajos') and que != 'libros':
                    w = R.uniform(.20, .25)
                    if x + w > L / 2 - .03: break
                    q = 0
                    while q < libre * R.uniform(.45, .95): t = R.uniform(.05, .10); legajo(x + w / 2, -.01, h + .015 + q, .30, w, t, pi / 2 + R.normal(0, .05), False) if q + t < libre else None; q += t + .004
                    x += w + .015
                else:
                    for _ in range(R.integers(3, 8)):
                        t = R.uniform(.028, .062)
                        if x + t > L / 2 - .03: break
                        libro(x + t / 2, -fondo / 2 + .035 + R.uniform(0, .02), h + .015, min(libre * .93, R.uniform(.23, .31)), .21, t, 0, [CUERO, (.16, .09, .045), (.34, .27, .17), (.34, .27, .17), (.07, .04, .025)][R.integers(5)], True); x += t + .002
        tope(0, 0, L, fondo, alto)
def percha(a, b, z, g, L=.9, n=4, cosas=()):                          # una tabla con clavijas en la pared y lo que cuelga. La pared esta en +b
    with en(a, b, z, g):
        tabla((-L / 2, -.015, 0), (L / 2, -.015, 0), .09, .025, (0, 1, 0), OSC)
        for i in range(n):
            x = -L / 2 + (i + .5) * L / n; palo([(x, -.02, 0), (x, -.11, .025)], .011, c=OSC, n=7); q = cosas[i] if i < len(cosas) else None
            if q == 'capa': C = tono([(.06, .065, .09), (.16, .09, .05), (.11, .10, .09)][R.integers(3)], .1); f = R.random(3) * 6; G = [[(x + (.03 + .17 * t ** .7) * sin(u) * (1 + .10 * sin(9 * u + f[0]) * t), -.055 - (.03 + .085 * t ** .6) * (cos(u) * .9 + .30 * t * sin(7 * u + f[1]) * .5), .02 - 1.15 * t - .03 * sin(4 * u + f[2]) * t) for u in np.linspace(-1.75, 1.75, 22)] for t in np.linspace(0, 1, 12)]; malla('tela', G, C, 1.2)
            if q == 'sombrero':
                with en(x, -.10, -.02, R.normal(0, .3), 1, np.array([[1, 0, 0, 0], [0, .22, -.97, 0], [0, .97, .22, 0], [0, 0, 0, 1.]])): torno('tela', 0, 0, -.02, [(.19, .012), (.185, .0), (.10, .004), (.092, .05), (.085, .10), (.05, .118), (.001, .12)], (.05, .045, .04), 18, .03)
            if q == 'llaves': manojo(x, -.115, .02)
            if q == 'soga': rollo(x, -.10, .01, .11, 3)
def rollo(a, b, z, r=.15, n=5, c=(.34, .25, .14)): P = [(cos(t) * (r + .006 * sin(t * 3.1 + 1)), .012 * sin(t * 1.7) + .006 * (t / 6.28), sin(t) * (r * 1.35)) for t in np.linspace(0, 6.28 * n, 20 * n)]; [palo([v3(a, b, z - r * 1.3) + q for q in P], .0085, c=c, mat='tela', n=5, tosco=.03)]
def llave(L=.15): palo([(.018 * cos(t), 0, .018 + .018 * sin(t) - .018 * 2) for t in np.linspace(0, 2 * pi, 9)], .0032, c=HIE, mat='hierro', n=5, tosco=0); palo([(0, 0, -.036), (0, 0, -.036 - L)], .004, c=HIE, mat='hierro', n=6, tosco=0); caja((.014, 0, -.036 - L + .016), (.026, .004, .026), 0, HIE, 'hierro')
def manojo(a, b, z, n=6):
    with en(a, b, z, 0): palo([(.05 * cos(t), 0, .05 * sin(t) - .05) for t in np.linspace(0, 2 * pi, 15)], .003, c=HIE, mat='hierro', n=5, tosco=0)
    for i in range(n):
        with en(a + (i - n / 2 + .5) * .012, b + R.normal(0, .004), z - .095 + .006 * abs(i - n / 2), R.normal(0, .5), 1, np.array([[cos(q := (i - n / 2 + .5) * .07), 0, -sin(q), 0], [0, 1, 0, 0], [sin(q), 0, cos(q), 0], [0, 0, 0, 1.]])): llave(R.uniform(.09, .15))

# ---------- la carcel ----------
def cadena(P, l=.060, r=.0055):                                       # eslabones a lo largo de una linea de puntos
    P = np.asarray(P, float); d = np.linalg.norm(np.diff(P, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(d)]); n = max(2, int(s[-1] / (l * .74)))
    for i in range(n):
        t = (i + .5) / n * s[-1]; c = np.array([np.interp(t, s, P[:, k]) for k in range(3)]); e = np.array([np.interp(min(s[-1], t + .01), s, P[:, k]) - np.interp(max(0, t - .01), s, P[:, k]) for k in range(3)]); e, a, b = K.ejes(e, v3(0, 0, 1) if abs(K.uni(e)[2]) < .9 else v3(1, 0, 0)); q = a if i % 2 else b; palo([c + e * cos(w) * l * .5 + q * sin(w) * l * .27 for w in np.linspace(0, 2 * pi, 7)], r, c=HIE, mat='hierro', n=3, tosco=0)
def grillo(a, b, z, g=0., pared=True):                                # argolla en la pared (+b), cadena que cae y grillete en el piso
    with en(a, b, z, g): palo([(.045 * cos(t), -.03, .045 * sin(t)) for t in np.linspace(0, 2 * pi, 11)], .008, c=HIE, mat='hierro', n=6, tosco=0); caja((0, -.008, .03), (.09, .016, .09), 0, HIE, 'hierro'); x = R.normal(0, .12); cadena([(0, -.03, -.045), (.01, -.05, -z * .55), (x * .5, -.09, -z + .03), (x, -.30, -z + .012), (x + .12, -.52, -z + .012), (x + .05, -.70, -z + .012)]); palo([(x + .05 + .05 * cos(t), -.77 + .05 * sin(t), -z + .016) for t in np.linspace(.5, 2 * pi - .2, 11)], .010, c=HIE, mat='hierro', n=6, tosco=0)
def paja(a, b, la, lb, n=700, alto=.07, z=0.):                         # esparcida, con un monton en el medio
    V, F, C = [], [], []; col = np.array((.40, .29, .12))
    for i in range(n):
        x, y = np.clip(R.normal(0, .40, 2), -1, 1); h = z + alto * math.exp(-(x * x + y * y) * 2.4) * R.random() ** .6 + .004; g = R.random() * 6.3; L = R.uniform(.12, .34); q = R.normal(0, .10); d = v3(cos(g), sin(g), q); p = v3(a + x * la / 2, b + y * lb / 2, h + abs(q) * L / 2); s = v3(-sin(g), cos(g), R.normal(0, .5)) * .0035; k = len(V); m = p + v3(0, 0, .012 * R.random()); V += [p - d * L / 2 - s, p - d * L / 2 + s, m + s, m - s, p + d * L / 2 + s, p + d * L / 2 - s]; F += [(k, k + 1, k + 2), (k, k + 2, k + 3), (k + 3, k + 2, k + 4), (k + 3, k + 4, k + 5)]; C += [np.clip(col * R.lognormal(0, .28), 0, 1)] * 6
    suma('paja', V, F, np.zeros((len(V), 2)), np.array(C))
def manta(a, b, L, W, z=0., g=0., c=LANA, h=.05, rayas=None):          # tirada y arrugada
    f = R.random(6) * 6
    with en(a, b, z, g): H_ = lambda u, v: .006 + h * (.5 + .5 * sin(u * 9 + f[0] + 2 * sin(v * 4 + f[1]))) * (.4 + .6 * sin(v * 6 + f[2])) ** 2 * sin(pi * min(1, max(0, u))) + .012 * abs(sin(u * 23 + f[3] + 3 * v)); tela('tela', lambda u, v: ((u - .5) * L + .05 * sin(v * 5 + f[4]), (v - .5) * W + .04 * sin(u * 6 + f[5]), H_(u, v)), 22, 15, c, 1.3)
def tarima(a, b, L, W, z=0., g=0., alto=.42, cae=.10):                # para dormir muchos, apenas inclinada. La cabecera en +b
    with en(a, b, z, g):
        n = max(3, round(L / .26)); w = L / n; [tabla((-L / 2 + (i + .5) * w, -W / 2, alto - cae), (-L / 2 + (i + .5) * w, W / 2, alto), w - .006, .035, c=tono(MED, .12), gasto=2.5) for i in range(n)]; [tabla((-L / 2 + .04, y, h), (L / 2 - .04, y, h), .08, .08, c=OSC) for y, h in ((-W / 2 + .10, alto - cae - .055), (W / 2 - .12, alto - .065))]; [tabla((x, y, 0), (x, y, h), .08, .08, (1, 0, 0), OSC) for x in np.linspace(-L / 2 + .12, L / 2 - .12, max(2, int(L / 1.4) + 1)) for y, h in ((-W / 2 + .10, alto - cae - .09), (W / 2 - .12, alto - .10))]; tope(0, 0, L, W, alto - .03)
def cepo(a, b, L=2.3, z=0., g=0.):                                    # dos maderos con los huecos para los tobillos, y el candado
    with en(a, b, z, g):
        for s in (-1, 1): tabla((s * (L / 2 - .10), -.20, .04), (s * (L / 2 - .10), .20, .04), .12, .08, c=OSC, gasto=2); tabla((s * (L / 2 - .10), 0, 0), (s * (L / 2 - .10), 0, .56), .13, .05, (1, 0, 0), OSC, gasto=2)
        for h in (.20, .385): tabla((-L / 2, 0, h), (L / 2, 0, h), .18, .11, (0, 1, 0), MED, gasto=3)
        for i in range(8):
            x = -L / 2 + .34 + i * (L - .68) / 7
            for s in (-1, 1): V = [(x, s * .0575, .293)] + [(x + .05 * cos(t), s * .0575, .293 + .05 * sin(t)) for t in np.linspace(0, 2 * pi, 15)]; suma('hierro', V, [(0, 1 + j, 2 + j)[::s] for j in range(14)], np.zeros((16, 2)), (.006, .005, .004)); palo([(x + .052 * cos(t), s * .057, .293 + .052 * sin(t)) for t in np.linspace(0, 2 * pi, 13)], .004, c=HIE, mat='hierro', n=4, tosco=0)
        palo([(L / 2 - .24, -.06, .48), (L / 2 - .24, -.085, .44), (L / 2 - .24, -.085, .15), (L / 2 - .24, -.06, .12)], .010, c=HIE, mat='hierro', n=6, tosco=0); caja((L / 2 - .24, -.11, .27), (.08, .03, .09), 0, HIE, 'hierro'); tope(0, 0, L, .30, .5)
def balde(a, b, z=0., cual=1): pon(f'wooden_bucket_0{cual}', a, b, z, R.random() * 6, 1, (.75, .66, .56))
def jarra(a, b, z=0., e=.17): pon('antique-stoneware-jug', a, b, z, R.random() * 6, e, (.80, .72, .62))
def tinaja(a, b, z=0., e=1.): torno('barro', a, b, z, [(x * e, h * e) for x, h in ((.10, 0), (.15, .06), (.235, .24), (.25, .38), (.20, .54), (.125, .62), (.14, .66), (.135, .675), (.115, .66), (.11, .60), (.001, .45))], (.28, .12, .06), 22, .012); tope(a, b, .42 * e, .42 * e, .6 * e)
def brasero(a, b, z=0.):
    torno('madera', a, b, z, [(.34, .10), (.35, .12), (.34, .15), (.24, .15), (.235, .10), (.34, .10)], OSC, 20); [palo([(a + .28 * cos(t), b + .28 * sin(t), z + .11), (a + .30 * cos(t), b + .30 * sin(t), z)], .022, c=OSC, n=7) for t in (.5, 2.07, 3.64, 5.21)]; torno('metal', a, b, z + .05, [(.10, 0), (.20, .03), (.245, .10), (.30, .118), (.30, .124), (.235, .108), (.19, .07), (.001, .055)], (.24, .12, .05), 22)
    for i in range(46): t, r = R.random() * 6.3, .17 * R.random() ** .5; e = R.uniform(.018, .034); torno('barro', a + r * cos(t), b + r * sin(t), z + .112 + .02 * R.random() - r * .05, [(.001, -e * .6), (e, -e * .2), (e * .8, e * .5), (.001, e * .7)], (.03, .028, .026) if R.random() < .6 else (.26, .24, .22), 5, .3)
    tope(a, b, .6, .6, .3)
def catre(a, b, z=0., g=0., c=(.24, .09, .06)):                       # cama de tientos con colchon, almohada y frazada
    with en(a, b, z, g):
        L, W = 1.95, .95
        for x in (-1, 1):
            for y in (-1, 1): torno('madera', x * (L / 2 - .04), y * (W / 2 - .04), 0, [(.032, 0), (.040, .05), (.040, .36), (.026, .42), (.036, .50), (.030, .60 if x < 0 else .95), (.018, .64 if x < 0 else .99), (.026, .68 if x < 0 else 1.03), (.001, .72 if x < 0 else 1.07)], OSC, 10)
        [tabla((-L / 2 + .05, y * (W / 2 - .04), .33), (L / 2 - .05, y * (W / 2 - .04), .33), .11, .035, (0, 1, 0), OSC) for y in (-1, 1)]; [tabla((x * (L / 2 - .04), -W / 2 + .05, h), (x * (L / 2 - .04), W / 2 - .05, h), .12, .03, (1, 0, 0), OSC) for x, h in ((-1, .33), (1, .33), (1, .78), (1, .60))]
        B = lambda u, v, h: (min(1, (1 - abs(2 * u - 1) ** 8) ** .5 + .02), min(1, (1 - abs(2 * v - 1) ** 6) ** .5 + .02))
        tela('tela', lambda u, v: ((u - .5) * (L - .10), (v - .5) * (W - .05), .36 + .15 * B(u, v, 0)[0] * B(u, v, 0)[1]), 26, 16, CRUDO, 1.1); f = R.random(3) * 6; tela('tela', lambda u, v: (-L / 2 + .03 + (L * .72) * u, (v - .5) * (W + .12), (.525 + .012 * sin(u * 14 + f[0] + 2 * v) + .008 * sin(v * 17 + f[1])) - (.20 * max(0, abs(2 * v - 1) - .86) / .14)), 26, 22, c, 1.4); tela('tela', lambda u, v: (L / 2 - .46 + .36 * u, (v - .5) * .70, .50 + .11 * max(0, 1 - abs(2 * u - 1) ** 3) ** .5 * max(0, 1 - abs(2 * v - 1) ** 5) ** .5), 12, 14, BLAN, 1.)
        tope(0, 0, L, W, .55)
def olla(a, b, z=0.):                                                 # el caldero de la carcel, de hierro, arriba de tres piedras y con las brasas abajo
    torno('hierro', a, b, z + .13, [(.001, 0), (.13, .01), (.23, .07), (.275, .17), (.265, .29), (.235, .36), (.255, .405), (.262, .405), (.240, .352), (.255, .29), (.24, .17), (.001, .30)], HIE, 26, .006); torno('barro', a, b, z + .13, [(.001, .302), (.20, .303), (.243, .300)], (.16, .085, .035), 20, .02); [palo([(a + .262 * cos(t + q * .22), b + .262 * sin(t + q * .22), z + .44 + .05 * (1 - abs(q))) for q in (-1, -.5, 0, .5, 1)], .010, c=HIE, mat='hierro', n=6, tosco=0) for t in (0, pi)]
    for t in (.4, 2.5, 4.6): torno('barro', a + .25 * cos(t), b + .25 * sin(t), z, [(.001, 0), (.11, .01), (.12, .09), (.08, .17), (.001, .18)], (.21, .19, .17), 9, .22)
    T = np.linspace(0, 2 * pi, 41); orilla = 1 + .16 * np.sin(3 * T + 1) + .09 * np.sin(7 * T + 2) + .05 * np.sin(13 * T); malla('barro', [[(a + r * (1 + (o - 1) * r / .46) * cos(t), b + r * (1 + (o - 1) * r / .46) * sin(t), z + h) for t, o in zip(T, orilla)] for r, h in ((.01, .026), (.2, .024), (.34, .014), (.50, .002))], (.060, .054, .048)); [palo(recta((a + .16 * cos(t), b + .16 * sin(t), z + .04), (a + R.uniform(.5, .72) * cos(t + .1), b + R.uniform(.5, .72) * sin(t + .1), z + .05), 4, .006), .034, .028, (.05, .04, .034), n=7, tosco=.16) for t in (1.5, 3.3, 3.8, 5.6)]; llama(a, b, z + .10); tope(a, b, .62, .62, .55)
def lena(a, b, z=0., g=0., L=.7, n=5):
    with en(a, b, z, g):
        for k in range(n): [palo(recta((-L / 2 + R.normal(0, .03), (i - (n - k) / 2 + .5) * .115, .06 + k * .10), (L / 2 + R.normal(0, .03), (i - (n - k) / 2 + .5) * .115, .06 + k * .10), 4, .004), .05 * R.uniform(.8, 1.1), c=(.24, .20, .16), n=7, tosco=.14) for i in range(n - k)]
        tope(0, 0, L, n * .115, n * .09)
def farol(a, b, z, cuelga_=0.):                                       # de chapa calada y vidrio; cuelga de una cadena
    pon('wooden_lantern_01', a, b, z, .4, 1.25); llama(a, b, z + .17, 0, .36); cuelga_ and cadena([(a, b, z + .46), (a, b, z + .46 + cuelga_)], .05, .004)

# ================================================================ cuarto por cuarto
def sala():                                                          # ---- la Sala Capitular, sobre el zaguan
    K.nodo = 'a1'; z = ALTOS; M = 8.45
    lisa('alfombra', -.1, M, z + .010, 9.4, 4.05, n=14, comba=0.)
    # la tarima del dosel, en la punta norte
    for h, x0, w in ((.15, 6.05, 3.7), (.30, 6.45, 3.1)): n = 9; [tabla((x0 + (i + .5) * (8.08 - x0) / n, M - w / 2, z + h - .018), (x0 + (i + .5) * (8.08 - x0) / n, M + w / 2, z + h - .018), (8.08 - x0) / n - .003, .034, c=MED, gasto=1.4) for i in range(n)]; tabla((x0 + .015, M - w / 2, z + h - .09), (x0 + .015, M + w / 2, z + h - .09), .12, .025, (1, 0, 0), OSC); [tabla((x0, M + s * (w / 2 - .013), z + h - .09), (8.08, M + s * (w / 2 - .013), z + h - .09), .12, .025, (0, 1, 0), OSC) for s in (-1, 1)]; TOPES.append([(x, y, q) for q in (z, z + h) for x, y in ((x0, M - w / 2), (8.1, M - w / 2), (8.1, M + w / 2), (x0, M + w / 2))])
    zt = z + .30; TE = 3.55                                          # el dosel: paño de fondo, cielo y cenefa con fleco de oro
    tela('damasco', lambda u, v: (8.06 - .030 - .022 * sin(u * 46 + 1.2 * sin(v * 2)) * (.35 + .65 * v), M + (u - .5) * 2.50, zt + TE - (TE - .03) * v), 70, 10, CARM); tela('damasco', lambda u, v: (8.06 - 1.16 * u, M + (v - .5) * 2.66, zt + TE + .012 * sin(u * 9)), 8, 10, CARM); [tabla((8.06, M + s * 1.33, zt + TE + .02), (6.88, M + s * 1.33, zt + TE + .02), .05, .05, c=NEG) for s in (-1, 1)]; tabla((6.90, M - 1.35, zt + TE + .02), (6.90, M + 1.35, zt + TE + .02), .05, .05, c=NEG)
    def cenefa(p, q, n_):                                            # ondas que caen, cada una con su borde
        p, q = v3(*p), v3(*q); L = np.linalg.norm(q - p); d = (q - p) / L; s = v3(d[1], -d[0], 0); baja = lambda u: .20 + .13 * abs(sin(u * n_ * pi)) ** .8; f = lambda u, v: p + d * L * u + s * (.015 + .02 * v * (1 + .6 * sin(u * n_ * pi * 4))) - v3(0, 0, baja(u) * v - .035); tela('damasco', f, n_ * 10, 5, CARM); m = n_ * 10; G = [[f(u, 1) + v3(0, 0, h) + s * .004 for u in np.linspace(0, 1, m)] for h in (.018, -.012, -.050)]; malla('tela', G, ORO); palo([p + d * L * u + s * .03 + v3(0, 0, .04) for u in (0, .5, 1)], .016, c=ORO, mat='metal', n=7, tosco=0)
    cenefa((8.04, M + 1.35, zt + TE), (6.89, M + 1.35, zt + TE), 4); cenefa((6.89, M + 1.35, zt + TE), (6.89, M - 1.35, zt + TE), 9); cenefa((6.89, M - 1.35, zt + TE), (8.04, M - 1.35, zt + TE), 4)
    for s in (-1, 1): tela('damasco', lambda u, v, s=s: (8.02 - .42 * u * (1 - .62 * sin(pi * min(1, v * 1.45)) ** 2 * (v < .69) - .55 * (v >= .69)) - .01, M + s * (1.27 + .035 * sin(u * 24 + 2 * v)), zt + TE - 3.42 * v), 22, 16, CARM); palo([(8.03, M + s * 1.31, zt + 1.55), (7.83, M + s * 1.35, zt + 1.20), (7.80, M + s * 1.20, zt + 1.18), (8.0, M + s * 1.18, zt + 1.50)], .012, c=ORO, mat='tela', n=6)
    # el retrato del rey
    e = 1.85; h = zt + 1.72; M_ = np.array([[0, 0, -1, 0], [-1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1.]])          # el marco mira a -a
    with en(7.935, M, h): PONE.append((K.nodo, 'marco', K.matriz() @ np.array([[0, 1, 0, 0], [-1, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1.]]) @ np.diag([e, e, e, 1]), (1, .92, .80)))
    w, al = .435 * e, .55 * e; V = [(7.945, M + s * w / 2, h + .385 * e + t * al / 2) for s, t in ((1, -1), (-1, -1), (-1, 1), (1, 1))]; suma('retrato', V, [(0, 1, 2), (0, 2, 3)], [(0, 1), (1, 1), (1, 0), (0, 0)], (1, 1, 1))
    pon('sillon', 7.15, M, zt, -pi / 2, 1.16, (1, .92, .86)); tope(7.15, M, .7, .7, 1.0, 0, zt); cojin_c = lambda a, b, zz: tela('damasco', lambda u, v: (a + (u - .5) * .46, b + (v - .5) * .46, zz + .07 * max(0, 1 - abs(2 * u - 1) ** 4) ** .5 * max(0, 1 - abs(2 * v - 1) ** 4) ** .5), 9, 9, CARM); cojin_c(7.12, M, zt + .515)
    # la mesa, con su tapete, y lo que tiene encima
    L, W, A = 6.2, 1.30, .78; mantel(-.35, M, L, W, z + A, .60, CARM); tope(-.35, M, L + .1, W + .1, A, 0, z); [caja((-.35 + s * (L / 2 - .35), M + q * .42, z + .30), (.10, .10, .60), 0, OSC) for s in (-1, 1) for q in (-1, 1)]; [caja((-.35, M + q * .42, z + .12), (L - .7, .07, .07), 0, OSC) for q in (-1, 1)]; zm = z + A + .008
    for x in (-2.05, 1.35): pon('candelabro', x, M, zm, .35, .92); [llama(x + .92 * r * cos(t + .35), M + .92 * r * sin(t + .35), zm + .92 * .80) for r, t in ((0, 0), (.175, .0), (.175, pi), (.160, pi / 2), (.160, -pi / 2))]
    abierto(2.35, M + .02, zm, -pi / 2, 1.05); tintero(2.20, M - .44, zm, -pi / 2); campanilla(2.42, M + .46, zm); hojas(2.05, M + .40, zm, 3, -pi / 2 + .1); libro(1.95, M - .08, zm, .34, .24, .07, .3)
    with en(2.62, M - .46, zm): torno('madera', 0, 0, 0, [(.085, 0), (.085, .018), (.055, .030), (.040, .065), (.022, .075), (.022, .085)], NEG, 14); caja((0, 0, .30), (.022, .026, .44), 0, NEG); caja((0, 0, .40), (.022, .20, .026), 0, NEG); [torno('metal', 0, y, q, [(.017, 0), (.017, .03), (.001, .034)], PLA, 8) for y, q in ((0, .515),)]; palo([(-.014, 0, .47), (-.016, 0, .30)], .008, .005, PLA, 'metal', 6, 0); palo([(-.014, -.075, .405), (-.016, 0, .385), (-.014, .075, .405)], .005, c=PLA, mat='metal', n=5, tosco=0)
    for x, s in ((-2.9, 1), (-1.2, -1), (-.3, 1), (.55, -1), (-2.3, -1)): hojas(x, M + s * .40, zm, R.integers(1, 5), (0 if s < 0 else pi) + R.normal(0, .15))
    tintero(-.75, M - .05, zm, 0); tintero(-2.75, M - .28, zm, .1); legajo(-1.45, M + .22, zm, .33, .23, .12, .4); libro(-.10, M + .05, zm, .30, .21, .05, -.4); libro(-.08, M + .05, zm + .05, .28, .20, .045, -.1)
    for x in (-1.95, 1.25): escano(x, M - 1.50, 3.0, z, pi); escano(x, M + 1.50, 3.0, z, 0)
    hojas(-3.33, M, zm, 3, -pi / 2); frailero(-3.84, M, z, pi / 2, CARM, 'damasco')                     # el del escribano, en la otra punta. Mira a la mesa
    K.PONEz = z; pon('armario', -6.55, 10.72, z, 0, 1.0, (1, .95, .9)); tope(-6.55, 10.72, 1.75, .95, 2.3, 0, z); arca(-4.75, 10.82, z, 0); pon('arcon', 6.9, 6.25, z, pi, 1.05); tope(6.9, 6.25, .9, .55, .5, 0, z); jarra(7.0, 6.22, z + .51, .15); estante(-7.90, 6.55, 1.4, 1.95, z, pi / 2, 5, .95, que='libros')
    for s in (-1, 1): pon('sillon', 4.55, M + s * 1.28, z, -pi / 2 - s * .30, 1.04, (.95, .88, .8)); tope(4.55, M + s * 1.28, .6, .6, 1, 0, z)
def arca(a, b, z, g=0.):                                              # el arca de tres llaves: madera gruesa, flejes de hierro y tres cerraduras. La guardaban entre tres
    with en(a, b, z, g):
        L, W, H_ = 1.15, .58, .56; [caja((0, s * (W / 2 - .02), .08 + H_ * .36), (L, .04, H_ * .72), 0, OSC) for s in (-1, 1)]; [caja((s * (L / 2 - .02), 0, .08 + H_ * .36), (.04, W - .08, H_ * .72), 0, OSC) for s in (-1, 1)]; G = [[(x, -W / 2 - .012 + (W + .024) * (1 - cos(t)) / 2, .08 + H_ * .73 + .14 * sin(t)) for t in np.linspace(0, pi, 11)] for x in np.linspace(-L / 2 - .01, L / 2 + .01, 6)]; malla('madera', G, tono(OSC), 1.); [suma('madera', [(x, *q[1:]) for q in G[0]], [(0, j, j + 1)[::-s] for j in range(1, 10)], np.array(G[0])[:, 1:], tono(OSC)) for x, s in ((-L / 2 - .01, 1), (L / 2 + .01, -1))]
        for x in (-.47, -.24, 0, .24, .47): malla('hierro', [[(x + s * .024, -W / 2 - .018 + (W + .036) * (1 - cos(t)) / 2, .08 + H_ * .73 + .147 * sin(t)) for t in np.linspace(0, pi, 11)] for s in (-1, 1)], HIE); [caja((x, s * (W / 2 + .004), .08 + H_ * .36), (.048, .006, H_ * .70), 0, HIE, 'hierro') for s in (-1, 1)]
        for x in (-.355, 0, .355): caja((x, -W / 2 - .008, .40), (.12, .012, .13), 0, HIE, 'hierro'); caja((x, -W / 2 - .020, .46), (.05, .014, .12), 0, HIE, 'hierro'); caja((x, -W / 2 - .0155, .375), (.012, .004, .03), 0, (.004, .004, .004), 'hierro')
        [caja((s * (L / 2 - .09), q * (W / 2 - .09), .04), (.09, .09, .08), 0, NEG) for s in (-1, 1) for q in (-1, 1)]; tope(0, 0, L, W, .6)
def antesala():
    K.nodo = 'a0'; z = ALTOS; banco(-11.1, 10.90, 2.4, z); banco(-18.55, 9.0, 2.2, z, pi / 2); mesa(-17.55, 6.55, 1.25, .70, z, .76, 0, MED, True); frailero(-17.55, 7.35, z, 0); palma(-17.95, 6.50, z + .765, .8); tintero(-17.30, 6.60, z + .765, 0, False); hojas(-17.62, 6.62, z + .765, 2); percha(-12.95, 11.19, z + 1.75, 0, 1.1, 4, ('capa', 'sombrero', 'capa', None)); estante(-9.95, 10.98, 1.3, 2.0, z, 0, 5, .85, que='legajos')
    candil(-18.86, 7.0, z + 1.9, pi / 2)
def guardia():                                                       # ---- el cuerpo de guardia. El armero esta casi vacio: en la capitulacion hubo que entregar las armas
    K.nodo = 'c2'; z = P0; tarima(-6.28, 10.28, 2.9, 1.80, z); manta(-7.2, 10.35, .85, 1.5, z + .40, .1, (.20, .10, .07)); manta(-5.5, 10.9, .7, .45, z + .45, .2, LANA, .13)
    with en(-10.76, 6.95, z, pi / 2):
        for h in (.30, 1.25): tabla((-1.05, -.13, h), (1.05, -.13, h), .09, .05, (0, 1, 0), OSC); [tabla((-1.05 + i * 2.1, 0, h), (-1.05 + i * 2.1, -.16, h), .08, .05, (1, 0, 0), OSC) for i in (0, 1)]
        tabla((-1.05, -.14, .05), (1.05, -.14, .05), .24, .05, c=OSC); [caja((-1. + i * .1667, -.165, 1.285), (.02, .05, .07), 0, OSC) for i in range(13)]
        for x in (-.75, -.25, .08): palo(recta((x, -.20, .08), (x + .02, -.055, 2.25), 7, .003), .015, c=MED, n=8); malla('hierro', [[(x + .02 + s * w, -.05 + q * .006, 2.22 + h) for s, q in ((-1, 0), (0, 1), (1, 0), (0, -1), (-1, 0))] for w, h in ((.012, 0), (.012, .05), (.030, .09), (.002, .30))], HIE)
        tope(0, -.1, 2.15, .30, 1.4)
    mesa(-8.35, 7.75, 1.35, .80, z); tp = z + .765; taburete(-9.35, 7.7, z, .3); taburete(-8.55, 7.02, z, 1.2); taburete(-7.9, 8.50, z, 2.3); palma(-8.35, 7.92, tp, .75); [torno('loza', x, y, tp, [(.030, 0), (.036, .02), (.034, .075), (.031, .075), (.032, .02), (.001, .01)], (.55, .48, .36), 12) for x, y in ((-8.75, 7.62), (-7.98, 7.95))]; jarra(-8.0, 7.55, tp, .13)
    for i, (x, y, g) in enumerate(((-8.62, 7.90, .3), (-8.57, 7.84, .1), (-8.52, 7.86, -.2), (-8.28, 7.58, 1.2), (-8.20, 7.64, .9), (-8.35, 7.66, 2.2))): c, s = cos(g), sin(g); f = lambda p, q: (x + p * c - q * s, y + p * s + q * c, tp + .001 + i * .0005); malla('naipe', [[f(-.028, -.045), f(.028, -.045)], [f(-.028, .045), f(.028, .045)]], (.55, .48, .34))
    brasero(-6.45, 7.35, z); percha(-10.1, 11.19, z + 1.75, 0, 1.0, 4, ('capa', None, 'sombrero', 'soga')); balde(-4.98, 6.1, z, 2); pon('wooden_broom', -4.92, 5.98, z, .5, 1, (.8, .72, .62)); farol(-7.6, 8.9, z + 2.35, 1.9)
def oficial():
    K.nodo = 'c3'; z = P0; mesa(5.55, 10.55, 1.10, .62, z, .76, pi, MED, True); frailero(5.55, 9.82, z, pi); palma(5.20, 10.68, z + .765, .8); tintero(5.72, 10.66, z + .765, 0, False); hojas(5.55, 10.42, z + .765, 2, pi); libro(5.92, 10.48, z + .765, .28, .20, .045, .2); percha(4.72, 7.0, z + 1.75, pi / 2, .7, 3, ('capa', 'sombrero')); pon('arcon', 6.10, 6.55, z, -pi / 2, .9); tope(6.10, 6.55, .5, .78, .45, 0, z)
def alcaidia():                                                      # ---- donde se anota a cada preso que entra
    K.nodo = 'c4'; z = P0; mesa(8.95, 6.85, 1.45, .75, z, .77, 0, MED, True); frailero(8.95, 7.62, z, 0); abierto(8.95, 6.92, z + .775, pi); tintero(9.40, 6.72, z + .775, 0, False); palma(8.45, 6.68, z + .775, .8); hojas(8.50, 7.0, z + .775, 2, .2 + pi); banco(7.15, 7.1, 1.5, z, pi / 2)
    with en(9.35, 11.19, z + 1.45):                                  # el tablero de las llaves
        caja((0, -.012, 0), (.95, .022, .62), 0, OSC); [tabla((-.49, -.02, s * .31), (.49, -.02, s * .31), .05, .035, (0, 1, 0), MED) for s in (-1, 1)]
        for j in range(3):
            for i in range(6):
                x, h = -.39 + i * .156, .24 - j * .19; palo([(x, -.02, h), (x, -.05, h + .006)], .004, c=HIE, mat='hierro', n=5, tosco=0)
                if R.random() < .78:
                    with en(x, -.040, h + .012, R.normal(0, .5)): llave(R.uniform(.08, .12))
    pon('arcon', 7.6, 10.85, z, 0, 1.); tope(7.6, 10.85, .85, .55, .5, 0, z); farol(8.0, 9.3, z + 2.35, 1.9)
def alcaidia2():
    K.nodo = 'c5'; z = P0; estante(12.05, 10.98, 2.0, 2.2, z, 0, 6, .92, que='legajos'); estante(14.35, 10.98, 2.0, 2.2, z, 0, 6, .88); mesa(13.9, 8.3, 1.5, .8, z, .77, .05, MED, True); frailero(13.9, 9.1, z, .1); hojas(13.87, 8.42, z + .775, 4, pi + .05); tintero(13.55, 8.2, z + .775, 0, False); legajo(14.42, 8.2, z + .775, .33, .23, .14, .3); palma(13.3, 8.5, z + .775, .8); pon('baul', 15.45, 6.5, z, 0, 1.05); tope(15.45, 6.5, .58, 1.25, .48, 0, z); banco(12.1, 6.05, 1.0, z)
    for i, y in enumerate((8.2, 8.75, 9.3)):                         # grillos colgados en la pared
        with en(15.79, y, z + 1.65, -pi / 2): palo([(0, 0, 0), (0, -.09, .02)], .009, c=HIE, mat='hierro', n=6, tosco=0); cadena([(0, -.07, 0), (.06, -.05, -.30), (0, -.045, -.52), (-.06, -.05, -.30), (0, -.07, 0)]); [palo([(s * .10 + .05 * cos(t), -.05, -.44 + .05 * sin(t)) for t in np.linspace(.3, 6.0, 11)], .009, c=HIE, mat='hierro', n=6, tosco=0) for s in (-1, 1)]
def escribania(nodo, u0, u1, v, n_=1, doble=False, paso=None):                   # ---- mesa al fondo mirando a la puerta, protocolos contra las paredes
    K.nodo = nodo; z = P0; m = (u0 + u1) / 2; w = u1 - u0; x, lm, fo = (m - .15, min(1.7, w - 1.3), (m, w - .5)) if paso is None else ((u0 + paso) / 2 + .12, 1.25, ((u0 + paso) / 2 - .02, paso - u0 - .25))      # paso: desde donde queda libre, para llegar a la puerta del fondo
    mesa(x, v - 1.75, lm, .82, z, .78, 0, MED, True); frailero(x, v - 1.0, z, .08); q = z + .785; hojas(x, v - 1.68, q, 3, pi); hojas(x + .45, v - 1.85, q, 2, pi - .4); tintero(x - .33, v - 1.80, q, 0, n_ == 1); palma(x - .55, v - 1.55, q, .85); legajo(x + .60, v - 1.55, q, .33, .23, .13, 1.3)
    estante(fo[0], v - .20, fo[1], 2.35, z, 0, 6, .93); estante(u0 + .20, v - 2.1, 2.1, 2.1, z, pi / 2, 5, .85, que='legajos'); banco(u1 - .22, v - 3.4, 1.6, z, pi / 2); doble and (mesa(u1 - .55, v - 1.45, 1.1, .6, z, .78, pi / 2), taburete(u1 - 1.15, v - 1.45, z, 1.), hojas(u1 - .66, v - 1.45, q, 3, -pi / 2), tintero(u1 - .5, v - 1.77, q, pi / 2, False)); pon('wicker_basket_02', u0 + .5, v - 4.7, z, .3, 1.); [palo(recta((u0 + .5 + R.normal(0, .07), v - 4.7 + R.normal(0, .07), z + .06), (u0 + .5 + R.normal(0, .12), v - 4.7 + R.normal(0, .12), z + .52), 3, .002), .018, c=PERG, mat='naipe', n=8, tosco=.02) for _ in range(6)]
def de_paso():                                                       # el cuarto de la escalera
    K.nodo = 'c8'; z = P0; banco(-18.60, 8.4, 2.2, z, pi / 2); tinaja(-14.85, 6.15, z); farol(-16.7, 9.6, z + 2.35, 1.9); percha(-18.88, 7.1, z + 1.75, pi / 2, .8, 3, (None, 'capa', 'sombrero'))
def casa_alcaide():                                                  # ---- donde vive
    K.nodo = 'c16'; z = P0; catre(5.75, 15.45, z, pi); pon('baul', 9.25, 15.4, z, 0, 1.); tope(9.25, 15.4, .55, 1.2, .48, 0, z); mesa(7.6, 15.80, 1.0, .55, z, .76); palma(7.3, 15.8, z + .765, .8, 1); jarra(7.9, 15.85, z + .765, .15); frailero(7.55, 13.3, z, 2.6); percha(4.72, 13.2, z + 1.75, pi / 2, .9, 4, ('capa', 'llaves', 'sombrero')); lisa('alfombra', 6.0, 14.35, z + .008, 1.9, .85, (.0, .0, 1., .5), (.72, .72, .72), 5)
    with en(4.71, 15.3, z + 1.75, pi / 2): caja((0, -.012, 0), (.03, .022, .42), 0, NEG); caja((0, -.012, .08), (.24, .022, .03), 0, NEG)
    K.nodo = 'c17'; mesa(13.6, 14.3, 1.5, .85, z); taburete(12.6, 14.3, z, .5); taburete(13.4, 13.55, z, 2.); taburete(14.0, 15.05, z, 3.); q = z + .765; [torno('loza', x, y, q, [(.05, 0), (.055, .006), (.10, .02), (.115, .024), (.10, .025), (.052, .010), (.001, .009)], (.60, .55, .45), 18) for x, y in ((13.15, 14.25), (13.95, 14.5))]; pon('pan', 13.6, 14.2, q + .0, 1, .105, (.85, .72, .60)); jarra(13.85, 14.05, q, .13); palma(13.45, 14.5, q, .8, 1)
    brasero(15.5, 12.9, z); pon('ceramic_pot', 15.5, 12.9, z + .17, 0, .45, (.95, .88, .8)); pon('wine_barrel_01', 15.95, 15.7, z, .4, .85); tope(15.95, 15.7, .6, .6, .9, 0, z); tinaja(15.2, 15.75, z, .9); lena(11.2, 12.55, z, 0, .7, 4); pon('wicker_basket_01', 14.5, 12.5, z, .2); pon('wooden_broom', 16.15, 14.6, z, 2.2, 1, (.8, .72, .62))
def escalera(): K.nodo = 'c13'; candil(-19.16, 13.85, 4.05, pi / 2, 1); candil(-14.34, 13.85, 2.05, -pi / 2, 1)   # la escalera vieja: una vela abajo y otra en el descanso, siempre prendidas
def candiles():                                                       # donde hay gente presa: uno por cuarto, de noche. De la luz se ocupaba el alcaide
    for n, a, b, g in (('c22', -8.97, 37., pi / 2), ('c15', -11.5, 15.40, 0), ('c34', -16.8, 18.43, pi), ('c32', 12.2, 28.27, 0), ('c18', 24.2, 15.77, 0)): K.nodo = n; candil(a, b, P0 + 1.95, g)
def llaveros():
    K.nodo = 'c31'; z = P0; banco(5.80, 21.3, 1.7, z, pi / 2); percha(5.52, 23.6, z + 1.7, pi / 2, .9, 4, ('llaves', 'capa', 'llaves', 'sombrero')); taburete(7.1, 17.5, z, .4); farol(6.5, 20.6, z + 2.1, 1.1); balde(7.2, 24.2, z, 1)
def capilla():                                                       # ---- el altar contra la pared del sur, con un cuadro en lugar de imagen
    K.nodo = 'c21'; z = P0; M = 26.2; x = -13.6
    for h, a1, w in ((.15, 1.75, 3.6), (.30, 1.35, 3.0)): n = 7; [tabla((x + (i + .5) * a1 / n, M - w / 2, z + h - .018), (x + (i + .5) * a1 / n, M + w / 2, z + h - .018), a1 / n - .003, .034, c=MED, gasto=1.5) for i in range(n)]; tabla((x + a1 - .015, M - w / 2, z + h - .09), (x + a1 - .015, M + w / 2, z + h - .09), .12, .025, (1, 0, 0), OSC); [tabla((x, M + s * (w / 2 - .013), z + h - .09), (x + a1, M + s * (w / 2 - .013), z + h - .09), .12, .025, (0, 1, 0), OSC) for s in (-1, 1)]; TOPES.append([(p, q, k) for k in (z, z + h) for p, q in ((x, M - w / 2), (x + a1, M - w / 2), (x + a1, M + w / 2), (x, M + w / 2))])
    za = z + .30; mantel(x + .52, M, .72, 2.30, za + .98, .28, BLAN, mat='tela', fleco=(.58, .53, .44)); tela('damasco', lambda u, v: (x + .895 + .004 * sin(u * 30), M + (u - .5) * 2.22, za + .90 - .86 * v), 12, 4, CARM); [malla('tela', [[(x + .902, M + y, za + .05), (x + .902, M + y, za + .70)], [(x + .902, M + y + .05, za + .05), (x + .902, M + y + .05, za + .70)]], ORO) for y in (-1.10, -.40, .35, 1.05)]; caja((x + .50, M, za + .48), (.70, 2.20, .94), 0, OSC); tope(x + .52, M, .8, 2.35, 1., 0, za)
    # el retablo: dos columnas torneadas, cornisa y el cuadro
    zr = za + .98; azul, oro = (.16, .21, .24), (.52, .34, .10); caja((x + .09, M, zr + 1.05), (.06, 2.16, 2.1), 0, azul, 'madera'); caja((x + .16, M, zr + .09), (.22, 2.30, .18), 0, (.34, .30, .24)); caja((x + .16, M, zr + 2.13), (.24, 2.36, .12), 0, (.34, .30, .24)); caja((x + .18, M, zr + 2.22), (.30, 2.50, .05), 0, oro, 'metal')
    for s in (-1, 1): torno('madera', x + .20, M + s * .90, zr + .18, [(.095, 0), (.095, .05), (.070, .07), (.082, .10), (.062, .13), (.066, .9), (.058, 1.60), (.075, 1.63), (.060, 1.66), (.095, 1.80), (.095, 1.89)], (.40, .36, .28), 16); [torno('metal', x + .20, M + s * .90, zr + h, [(.071, 0), (.075, .012), (.071, .024)], oro, 16) for h in (.31, 1.20, 1.78)]
    V = [(x + .135, M + s * .575, zr + 1.13 + t * .87) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; suma('cristo', V, [(0, 1, 2), (0, 2, 3)], [(0, 1), (1, 1), (1, 0), (0, 0)], (1, 1, 1)); [tabla((x + .15, M + s * .60, zr + .24), (x + .15, M + s * .60, zr + 2.02), .065, .05, (1, 0, 0), (.62, .42, .14)) for s in (-1, 1)]; [tabla((x + .15, M - .63, zr + h), (x + .15, M + .63, zr + h), .065, .05, (1, 0, 0), (.62, .42, .14)) for h in (.24, 2.02)]
    G = [[(x + .15, M + 1.18 * cos(t) * k, zr + 2.245 + .50 * sin(t) * k) for t in np.linspace(0, pi, 15)] for k in (0, 1)]; malla('madera', G, azul); palo([(x + .17, M + 1.18 * cos(t), zr + 2.245 + .50 * sin(t)) for t in np.linspace(0, pi, 17)], .035, c=oro, mat='metal', n=7, tosco=0); torno('metal', x + .17, M, zr + 2.72, [(.05, 0), (.03, .03), (.045, .06), (.001, .09)], oro, 12)
    for s in (-1, 1): pon('tresvelas', x + .45, M + s * .82, zr + .01, pi / 2, 1.25); [llama(x + .45, M + s * .82 + q * .125 * 1.25, zr + .01 + 1.25 * .262, 1) for q in (-1, 0, 1)]; palma(x + .52, M + s * .50, zr + .01, .95)
    pon('caliz', x + .48, M, zr + .01, 0, .95); abierto(x + .62, M - .24, zr + .01, pi / 2, .7)
    for bx in (-10.3, -9.2, -8.1): [banco(bx, M + s * 1.55, 2.1, z, pi / 2) for s in (-1, 1)]
    with en(-4.78, 27.45, z): torno('piedra', -.05, 0, 0, [(.16, 0), (.16, .06), (.08, .10), (.07, .70), (.10, .78), (.21, .86), (.23, .95), (.20, .95), (.16, .88), (.001, .86)], (.36, .34, .30), 20, .01); tope(-.05, 0, .4, .4, .95)
def presos():                                                        # ---- los dos cuartos grandes, del lado de los hombres
    K.nodo = 'c15'; z = P0; tarima(-11.75, 14.45, 3.1, 1.7, z); manta(-12.5, 14.5, .8, 1.5, z + .38, .05); manta(-11.1, 14.3, .8, 1.5, z + .37, -.1, (.20, .17, .15)); cepo(-6.2, 15.0, 2.4, z); paja(-5.9, 13.9, 2.6, 1.4, 420, .05, z); balde(-13.1, 12.5, z, 1); tinaja(-4.6, 12.5, z, .85); [grillo(x, 15.39, z + .75) for x in (-8.0, -4.9)]
    K.nodo = 'c22'; tarima(-8.15, 38.4, 9.6, 1.65, z, pi / 2); [manta(-8.2, v, .85, 1.45, z + .38, pi / 2 + R.normal(0, .1), c) for v, c in ((34.4, LANA), (36.1, (.20, .17, .15)), (38.0, (.24, .10, .07)), (39.9, LANA), (42.2, (.15, .15, .17)))]; paja(-6.1, 32.2, 1.6, 3.2, 380, .05, z); paja(-5.9, 41.5, 1.4, 3.6, 380, .05, z); balde(-5.5, 43.7, z, 1); balde(-8.6, 30.5, z, 2); tinaja(-5.55, 30.6, z, .95); [grillo(-5.11, v, z + .75, -pi / 2) for v in (34.2, 39.3)]; taburete(-6.3, 38.6, z, 1.)
def calabozos():
    for i, (u0, u1) in zip((24, 25, 26, 27, 28), ((6.5, 10.4), (11.2, 15.), (15.9, 19.6), (20.4, 24.1), (25., 28.5))):
        K.nodo = f'c{i}'; z = P0; s = 1 if i % 2 else -1; m = (u0 + u1) / 2; x = m + s * .85; paja(x, 43.1, 1.9, 2.3, 520, .08, z); manta(x, 43.2, .95, 1.5, z + .05, R.normal(0, .3), (LANA, (.20, .17, .15), (.24, .10, .07))[i % 3]); grillo(x, 44.39, z + .7); balde(m - s * 1.5, 44.0, z, 1 + i % 2); jarra(m - s * 1.55, 42.9, z, .16)
        if i == 26: cepo(m - s * 1.2, 41.0, 2.2, z, pi / 2)
        if i in (24, 27): tarima(m - s * 1.25, 41.3, 1.9, .85, z, s * pi / 2)
        # los dias, rayados en la pared
        c = (.10, .08, .06)
        for k in range(R.integers(14, 30)): h = z + 1.25 - (k // 12) * .16; y = 42.0 + (k % 12) * .035 + (k % 12 // 4) * .03; w = (u0 + .004) if s < 0 else (u1 - .004); suma('barro', [(w, y, h), (w, y + .004, h), (w, y + .008 + R.normal(0, .003), h + .10), (w, y + .003, h + .10)], [(0, 1, 2), (0, 2, 3)], np.zeros((4, 2)), c)
    K.nodo = 'c32'; paja(12.2, 26.6, 2.6, 2.4, 620, .08, P0); manta(12.9, 26.8, .95, 1.5, P0 + .05, .2); [grillo(13.89, v, P0 + .75, -pi / 2) for v in (22.4, 25.2)]; balde(11.0, 27.9, P0, 2); jarra(13.4, 27.9, P0, .16); tarima(13.35, 22.0, 2.0, .9, P0, -pi / 2)
def mujeres():                                                       # ---- hilaban y cosian para afuera
    K.nodo = 'c34'; z = P0; tarima(-16.8, 23.0, 3.9, 1.6, z); manta(-18.0, 23.0, .8, 1.4, z + .38, .05, (.24, .10, .07)); manta(-16.4, 23.1, .8, 1.4, z + .38, -.1, LANA); manta(-15.3, 23.4, .6, .5, z + .42, .3, CRUDO, .10); pon('rueca', -17.5, 21.55, z, .5, 1.05); tope(-17.5, 21.55, .5, .9, .9, .5, z); taburete(-16.8, 21.25, z, .4); pon('wicker_basket_01', -18.45, 21.6, z, .2, 1.); [torno('tela', -18.45 + x, 21.6 + y, z + .13 + h, [(.001, -.06), (.045, -.045), (.062, 0), (.045, .045), (.001, .06)], c, 10, .06) for x, y, h, c in ((-.06, .03, 0, CRUDO), (.06, .05, .01, (.34, .25, .16)), (.01, -.07, .02, (.28, .06, .05)))]; brasero(-16.1, 19.3, z); pon('ceramic_pot', -16.1, 19.3, z + .17, 0, .42, (.95, .88, .8)); banco(-15.0, 21.4, 1.3, z, pi / 2); tinaja(-14.95, 18.8, z, .8)
    K.nodo = 'c33'; z = PA                                              # el patio: la batea y la ropa tendida
    for s in (-1, 1): palo(recta((-22.5 + s * 2.1, 18.9, z), (-22.5 + s * 2.1, 18.9, z + 2.15), 6, .006), .035, .028, MED, n=8); tope(-22.5 + s * 2.1, 18.9, .1, .1, 2, 0, z)
    S_ = cuelga((-24.6, 18.9, z + 2.08), (-20.4, 18.9, z + 2.08), .16, 22); palo(S_, .006, c=(.40, .31, .19), mat='tela', n=5)
    for x, w, h, c in ((-24.0, .80, 1.15, BLAN), (-23.05, .62, .90, CRUDO), (-22.25, .70, 1.10, (.20, .07, .05)), (-21.35, .72, .95, BLAN)): f = R.random(3) * 6; zz = np.interp(x, S_[:, 0], S_[:, 2]); tela('tela', lambda u, v: (x + (u - .5) * w * (1 - .05 * v), 18.9 + (.010 if v < .5 else -.010) + .035 * sin(u * 13 + f[0]) * v + .02 * sin(u * 23 + f[1]) * v, zz + .006 - h * v), 24, 10, c, 1.2); tela('tela', lambda u, v: (x + (u - .5) * w, 18.9 + .02 + .030 * sin(u * 13 + f[0]) * v, zz + .006 - h * .8 * v), 20, 8, c, 1.2)
    with en(-20.9, 21.7, z, .2): tabla((-.55, 0, .52), (.55, 0, .52), .50, .05, c=MED, gasto=3); [tabla((-.55, s * .26, .60), (.55, s * .26, .60), .17, .04, (0, 1, 0), MED, gasto=3) for s in (-1, 1)]; [tabla((s * .55, -.26, .60), (s * .55, .26, .60), .17, .04, (1, 0, 0), MED, gasto=3) for s in (-1, 1)]; [palo([(s * .42, q * .18, .50), (s * .50, q * .24, 0)], .028, c=OSC, n=7) for s in (-1, 1) for q in (-1, 1)]; manta(-.1, 0, .6, .35, .56, .3, BLAN, .09); tope(0, 0, 1.15, .6, .65)
    balde(-21.8, 21.9, z, 2); tinaja(-24.45, 22.3, z, 1.); olla(-23.3, 20.56, z); pon('wicker_basket_01', -23.75, 19.65, z, .9, .9); lena(-24.35, 21.35, z, pi / 2, .6, 3); [torno('barro', -23.75 + R.normal(0, .07), 19.65 + R.normal(0, .07), z + .17, [(.001, -.05), (.040, -.03), (.046, 0), (.032, .035), (.001, .05)], c, 9, .12) for c in ((.30, .20, .09), (.34, .25, .12), (.10, .16, .05), (.28, .16, .07), (.12, .18, .06))]
def patio():                                                         # ---- el patio grande, con el pozo de balde de 1729
    K.nodo = 'c19'; z = PA; a, b = 2.35, 27.5; r0, r1, h = .62, .86, .82; n = 24; G = [(r1, 0), (r1, h - .10), (r1 + .04, h - .08), (r1 + .04, h), (r0 - .02, h), (r0, h - .05), (r0, -.02)]
    with en(a, b, z):
        L = 15
        for k in range(8):                                           # hiladas de ladrillo
            for j in range(L): t = (j + (k % 2) * .5) / L * 2 * pi; w = 2 * pi * r1 / L - .012; c = tono([(.30, .155, .10), (.25, .13, .085), (.34, .19, .125)][R.integers(3)], .14); caja(((r0 + r1) / 2 * cos(t), (r0 + r1) / 2 * sin(t), .045 + k * .0905), (r1 - r0, w, .078), t, c, 'teja', 1.5)
        torno('barro', 0, 0, 0, [(r1 - .012, 0), (r1 - .012, h - .09)], (.34, .31, .26), 24); torno('barro', 0, 0, 0, [(r0 + .012, h - .09), (r0 + .012, -.02)], (.20, .18, .15), 24); torno('piedra', 0, 0, h - .09, [(r1 + .03, 0), (r1 + .04, .03), (r1 + .03, .07), (r0 - .02, .07), (r0 - .02, 0)], (.33, .30, .26), 26, .006); V = [(0, 0, .03)] + [(r0 * cos(t), r0 * sin(t), .03) for t in np.linspace(0, 2 * pi, 21)]; suma('hierro', V, [(0, j, j + 1) for j in range(1, 21)], np.zeros((22, 2)), (.004, .005, .005))
        for s in (-1, 1): tabla((s * .80, 0, h - .02), (s * .80, 0, 2.35), .11, .10, (1, 0, 0), OSC, gasto=2)
        tabla((-1.0, 0, 2.38), (1.0, 0, 2.38), .13, .13, c=OSC, gasto=2); torno_ = [(.10 * cos(t), 0, 2.16 + .10 * sin(t)) for t in np.linspace(0, 2 * pi, 15)]; palo(torno_, .018, c=HIE, mat='hierro', n=6, tosco=0); palo([(0, 0, 2.27), (0, 0, 2.34)], .010, c=HIE, mat='hierro', n=6, tosco=0); palo([(.10, 0, 2.16), (.10, .01, h + .36)], .010, c=(.36, .27, .16), mat='tela', n=6); palo([(-.10, 0, 2.16), (-.30, -.25, 1.5), (-.62, -.42, h + .02), (-.70, -.55, h - .30)], .010, c=(.36, .27, .16), mat='tela', n=6); pon('wooden_bucket_01', .10, .01, h + .02, .3, 1., (.75, .66, .56)); tope(0, 0, 1.55, 1.55, .85); tope(-.80, 0, .12, .12, 2.3); tope(.80, 0, .12, .12, 2.3)
    banco(-3.85, 20.6, 1.7, z, pi / 2); banco(4.58, 37.0, 2.0, z, pi / 2); pon('wine_barrel_01', 4.35, 43.9, z, .4, .95); tope(4.35, 43.9, .66, .66, .95, 0, z); balde(3.75, 43.95, z, 2); lena(-3.6, 42.4, z, pi / 2, .9, 6); pon('wooden_crate_01', -3.7, 29.2, z, .1, 1.)
    K.nodo = 'c20'; lena(-13.0, 21.3, z, pi / 2, .9, 5); tinaja(-4.75, 22.35, z, 1.1); pon('wine_barrel_01', -5.6, 22.4, z, .1, .95); tope(-5.6, 22.4, .66, .66, .95, 0, z); banco(-10.6, 22.6, 1.7, z)
    K.nodo = 'c23'; banco(15.5, 29.05, 1.8, z); banco(21.0, 29.05, 1.8, z); pon('wine_barrel_01', 5.95, 29.2, z, 1., .95); tope(5.95, 29.2, .66, .66, .95, 0, z); balde(6.6, 29.15, z, 1); tinaja(25.9, 29.3, z, 1.1)
    with en(26.48, 34.5, z + 2.3, -pi / 2): palo([(0, 0, .18), (0, -.34, .22), (0, -.36, .16)], .010, c=HIE, mat='hierro', n=6, tosco=0); palo([(0, 0, -.10), (0, -.20, .19)], .008, c=HIE, mat='hierro', n=6, tosco=0)
    farol(26.12, 34.5, z + 1.98, .02); K.nodo = 'c29'; balde(8.15, 27.9, z, 2)
def zaguan():
    K.nodo = 'c1'; z = P0; farol(.05, 10.6, z + 2.75, 1.5); banco(-2.62, 11.4, 1.7, z, pi / 2); banco(2.72, 12.9, 1.7, z, pi / 2)
    for s, y, h in ((1, 7.3, 1.62), (1, 7.62, 1.58), (-1, 7.2, 1.60)):                 # bandos clavados en la pared
        x = (2.995 if s > 0 else -2.895); k = R.integers(4); V = [(x, y + q * .13, h + t * .185) for q, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; u = (k / 4 + .004, k / 4 + .246); suma('papel', V, [(0, 1, 2), (0, 2, 3)], [(u[0], .996), (u[1], .996), (u[1], .004), (u[0], .004)] if s < 0 else [(u[1], .996), (u[0], .996), (u[0], .004), (u[1], .004)], (1, 1, 1))
def galeria(): K.nodo = 'c0'; z = P0; [banco(x, 4.28, 2.0, z) for x in (-18.9, 16.2, 19.6)]
def fondo():                                                         # ---- la carcel nueva: materiales, y nada mas. Si en 1806 ya estaba en obra no se sabe
    K.nodo = 'c35'; z = 0.
    for a, b, n, m, k in ((3.5, 51.6, 7, 4, 9), (6.1, 51.4, 6, 4, 6), (17.0, 47.0, 7, 4, 8)):
        g = R.normal(0, .08)
        with en(a, b, z, g):
            for q in range(k):
                for i in range(n if q < k - 1 else n - 3):
                    for j in range(m): bloque(((i - n / 2 + .5) * .27, (j - m / 2 + .5) * .30, .03 + q * .062), (.255, .285, .055) if q % 2 else (.262, .28, .055), R.normal(0, .015), tono([(.30, .155, .10), (.25, .13, .085), (.36, .20, .13)][R.integers(3)], .16), 'teja') if (i in (0, n - 1) or j in (0, m - 1) or q >= k - 2) else None
            tope(0, 0, n * .27, m * .30, k * .06)
    for i in range(9): palo(recta((9.2 + R.normal(0, .1), 52.15 - i % 5 * .12, .06 + i // 5 * .11), (13.6 + R.normal(0, .15), 52.1 - i % 5 * .12, .06 + i // 5 * .11), 7, .006), .055, .045, (.30, .25, .19), n=8, tosco=.10)
    tope(11.4, 51.9, 4.6, .6, .25); torno('barro', 21.5, 49.5, 0, [(1.25, -.02), (1.0, .18), (.62, .44), (.25, .60), (.001, .63)], (.62, .59, .52), 26, .09); tope(21.5, 49.5, 1.7, 1.7, .4); balde(20.0, 50.2, 0, 1)
    with en(-9.0, 49.0, 0, pi / 2): [tabla((s * .22, -.75, 0), (s * .20, -.06, 2.85), .07, .04, (1, 0, 0), MED) for s in (-1, 1)]; [palo([(-.22, -.75 + .69 * t, 2.85 * t), (.22, -.75 + .69 * t, 2.85 * t)], .016, c=MED, n=6) for t in np.linspace(.10, .94, 9)]
for f in (sala, antesala, guardia, oficial, alcaidia, alcaidia2): f()
escribania('c6', -28.8, -24.6, 11.2); escribania('c7', -23.9, -19.4, 11.2, 2, True); escribania('c11', 23.4, 28.4, 11.2, 2, True, 25.4)
for f in (de_paso, escalera, candiles, casa_alcaide, llaveros, capilla, presos, calabozos, mujeres, patio, zaguan, galeria, fondo): f()
def angosta(): K.nodo = 'c10'; z = P0; mesa(21.55, 10.0, 1.3, .7, z, .78, 0, MED, True); frailero(21.55, 10.68, z, 0); hojas(21.5, 10.05, z + .785, 3, pi); tintero(21.9, 9.9, z + .785, 0, False); palma(21.1, 9.85, z + .785, .8); estante(20.60, 8.0, 2.4, 2.2, z, pi / 2, 5, .9, que='legajos')
angosta()

# ================================================================ a los archivos
def suaviza(V, F, ang=38.):                                          # una normal por punta: el promedio de las caras vecinas que doblan menos de `ang`
    from scipy.sparse import csr_matrix
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); ar = np.linalg.norm(fn, axis=1); u = fn / np.maximum(ar, 1e-12)[:, None]; _, vi = np.unique(np.round(V * 1e4).astype(np.int64), axis=0, return_inverse=True); vi = vi.ravel()[F].ravel(); n = len(vi); fa = np.repeat(np.arange(len(F)), 3); C = csr_matrix((np.ones(n), (np.arange(n), vi))); Q = (C @ C.T).tocoo(); i, j = Q.row, Q.col; ok = np.einsum('ij,ij->i', u[fa[i]], u[fa[j]]) > cos(math.radians(ang)); N = np.zeros((n, 3)); np.add.at(N, i[ok], fn[fa[j[ok]]]); return N / np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
def sombras(P, N, T):                                                # cuanto lo tapan las cosas de al lado: los rincones de un mueble quedan oscuros
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    s = rs.EmbreeScene(); TriangleMesh(s, T.astype(np.float32)); r = np.random.default_rng(5); n = len(P); A = np.zeros(n); t = np.where(np.abs(N[:, 1:2]) > .9, [[1., 0, 0]], [[0., 1, 0]]); t = np.cross(t, N); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); b = np.cross(N, t); g = r.random((n, 2)); RA, k_ = .55, 28
    for k in range(k_): u = (g[:, 0] + (k + .5) / k_) % 1; f = ((g[:, 1] + k * .6180339887) % 1) * 2 * pi; ra = np.sqrt(u)[:, None]; d = s.run((P + N * .004).astype(np.float32), (t * (ra * np.cos(f)[:, None]) + b * (ra * np.sin(f)[:, None]) + N * np.sqrt(np.maximum(0, 1 - ra * ra))).astype(np.float32), query='DISTANCE'); A += np.where(d < RA, 1 - d / RA, 0)
    return 1 - .88 * (A / k_)
ej = lambda p: np.stack([p[..., 0] - 31, p[..., 2], -p[..., 1] - 152], -1); ejn = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)
mallas = {}
for (nd, mt), Ls in K.A.items():
    b = 0; V, F, U, C = [], [], [], []
    for v, f, u, c in Ls: V.append(v); F.append(f + b); U.append(u); C.append(c); b += len(v)
    V, F, U, C = map(np.concatenate, (V, F, U, C)); ar = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); F = F[ar > 1e-9]; N = suaviza(V, F); P, U, C = V[F].reshape(-1, 3), U[F].reshape(-1, 2), C[F].reshape(-1, 3); q = np.concatenate([np.round(P * 5000), np.round(N * 60), np.round(U * 2000), np.round(C * 300)], 1).astype(np.int64); _, idx, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); mallas[f'{nd}__{mt}'] = [ej(P[idx]), ejn(N[idx]), U[idx], C[idx], inv.ravel().reshape(-1, 3)]
# los modelos bajados, para que tambien hagan sombra
def lee_glb(f):
    import struct
    d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); B = d[28 + n:]; T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; S = {}
    def acc(i): a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; t = T[a['componentType']]; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0) or w * t().nbytes; x = np.lib.stride_tricks.as_strided(np.frombuffer(B, t, offset=o, count=1), (a['count'], w), (st, t().nbytes)).astype(float); return x / np.iinfo(t).max if a.get('normalized') else x
    for nd in J['nodes']:
        if 'mesh' not in nd: continue
        M = np.eye(4); M[:3, 3] = nd.get('translation', (0, 0, 0)); M[:3, :3] = M[:3, :3] * np.array(nd.get('scale', (1, 1, 1))); V = [acc(p['attributes']['POSITION'])[acc(p['indices']).astype(int).ravel()] for p in J['meshes'][nd['mesh']]['primitives']]; V = np.concatenate(V) @ M[:3, :3].T + M[:3, 3]; S[nd['name'].replace('pz__', '')] = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)      # a los ejes de aca
    return S
MOD = {**lee_glb(os.path.join(RAIZ, 'mundo/pulperia/cosas.glb')), **lee_glb(os.path.join(SALE, 'cosas.glb'))}; falta = {p[1] for p in PONE} - set(MOD); assert not falta, falta
PROPIAS = np.concatenate([m[0][m[4]] for m in mallas.values()]); BAJADAS = np.concatenate([ej(MOD[n] @ M[:3, :3].T + M[:3, 3]).reshape(-1, 3, 3) for _, n, M, _t in PONE]); J = json.load(open(os.path.join(AQUI, 'planos.json'))); Q = np.array([p[1] for p in J['planos']]); MUROS = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
alb = {'madera': .075, 'damasco': .5, 'papel': .45, 'alfombra': .10, 'retrato': .12, 'cristo': .1, 'tela': .5, 'arpillera': .4}; AL = np.concatenate([np.clip(m[3][m[4]].mean(1) * ({'madera': np.array((.20, .082, .034)), 'tela': np.array((.72, .53, .28)), 'damasco': 1.}.get(k.split('__')[1], alb.get(k.split('__')[1], 1.))), 0, .8) for k, m in mallas.items()] + [np.tile((.10, .065, .04), (len(BAJADAS), 1))]); np.savez(os.path.join(AQUI, 'cosas.npz'), T=np.concatenate([PROPIAS, BAJADAS]).astype(np.float32), AL=AL.astype(np.float32))
T = np.concatenate([PROPIAS, BAJADAS, MUROS]); todo = list(mallas.values()); X = np.concatenate([m[0] for m in todo]); Y = np.concatenate([m[1] for m in todo]); A = sombras(X, Y, T); j = 0
for k, m in mallas.items(): n = len(m[0]); m[3] = np.clip(m[3] * (1 if k.endswith('paja') else A[j:j + n, None]), 0, 1); j += n
buf, cab, off = [], [], 0                                            # los numeros viajan como los de los tuneles (mundo/tuneles/lee.js): la diferencia con el anterior, en bytes bajos y altos, y todo junto en gzip
def corto(a): d = np.diff(a.astype(np.int64), axis=0, prepend=0); d = ((d + 32768) % 65536 - 32768); z = ((d << 1) ^ (d >> 63)).astype(np.uint16); [buf.append((z[:, k] & 255).astype(np.uint8).tobytes() + (z[:, k] >> 8).astype(np.uint8).tobytes()) for k in range(z.shape[1])]
def byte(a): z = (np.diff(a.astype(np.int64), axis=0, prepend=0) & 255).astype(np.uint8); [buf.append(z[:, k].tobytes()) for k in range(z.shape[1])]
def orden(t):                                                        # los triangulos: cuanto falta para el punto mas nuevo. Los puntos ya estan en el orden en que aparecen
    t = t.ravel().astype(np.int64); alto = np.concatenate([[0], np.maximum.accumulate(t)[:-1] + 1]); d = alto - t; assert d.min() >= 0; buf.append((d & 255).astype(np.uint8).tobytes() + (d >> 8 & 255).astype(np.uint8).tobytes() + (d >> 16).astype(np.uint8).tobytes())
for nm, (P, N, U, C, t) in sorted(mallas.items()):
    _, pri, inv = np.unique(t.ravel(), return_index=True, return_inverse=True); o = np.argsort(pri); nuevo = np.empty(len(o), int); nuevo[o] = np.arange(len(o)); t = nuevo[inv.ravel()].reshape(-1, 3); vi = np.unique(mallas[nm][4])[o]; P, N, U, C = P[vi], N[vi], U[vi], C[vi]
    a, z = P.min(0), P.max(0); e = np.maximum(z - a, 1e-6); um = np.floor(U.min(0)); us = float(np.ceil((U - um).max())) or 1.; ct = float(max(C.max(), 1e-3)); cab.append(dict(n=nm, nv=len(P), ni=int(t.size), min=a.round(4).tolist(), esc=e.round(5).tolist(), uv=[*um.tolist(), us], ct=round(ct, 5))); corto(np.round((P - a) / e * 65535)); byte(np.round(np.clip(N, -1, 1) * 127)); corto(np.round((U - um) / us * 65535)); byte(np.round(np.sqrt(C / ct) * 255)); orden(t)
import gzip; z = gzip.compress(b''.join(buf), 9, mtime=0); open(os.path.join(SALE, 'cosas.bin'), 'wb').write(z); off = len(z); eje = np.array([[1, 0, 0, -31], [0, 1, 0, 152], [0, 0, 1, 0], [0, 0, 0, 1.]])
json.dump(dict(mallas=cab, velas=np.column_stack([ej(np.array(VELAS)[:, :3]).round(3), np.array(VELAS)[:, 3:]]).tolist(), cosas=[[nd, n, [round(float(v), 4) for v in (eje @ M).T.ravel()], list(t)] for nd, n, M, t in PONE]), open(os.path.join(SALE, 'cosas.json'), 'w'), separators=(',', ':'))
json.dump(ej(np.array(TOPES)).round(3).reshape(len(TOPES), -1).tolist(), open(os.path.join(SALE, 'topes.json'), 'w'), separators=(',', ':'))
por = {}
for k, m in mallas.items(): r = k.split('__')[0]; por[r] = por.get(r, 0) + len(m[4])
print(sum(por.values()), 'triangulos hechos aca,', len(BAJADAS), 'de modelos bajados,', len(PONE), 'modelos,', len(VELAS), 'velas,', len(TOPES), 'topes,', len(cab), 'mallas,', off // 1024, 'KB'); print(dict(sorted(por.items(), key=lambda t: -t[1])))
