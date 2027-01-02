# Las tres casas de la historia donde se alquila un cuarto, por afuera y por adentro, con su luz calculada.
#   npm run cuartos      (python blender/cuartos/cuartos.py [rayos]; no usa Blender: numpy y embreex; un minuto)
# Sale: mundo/historia/cuartos.bin y cuartos.json. Los lee mundo/historia/cuartos.js.
# Ejes: a = a lo largo de la calle, b = metros para adentro desde el frente, z = arriba. Afuera es b < 0. Las maderas, telas y loza se hacen con las herramientas de la pulperia (blender/pulperia/taller.py).
# Que es dato y que es supuesto de cada casa: docs/referencias/historia.md
import json, math, os, sys, time, numpy as np
from multiprocessing import Pool
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); SALE = os.path.join(RAIZ, 'mundo', 'historia'); sys.path.insert(0, os.path.join(os.path.dirname(AQUI), 'pulperia'))
import taller as K
from taller import palo, recta, cuelga, torno, malla, suma, en, v3, tono, caja, tabla, bolsa, teja
RAYOS = int(sys.argv[1]) if len(sys.argv) > 1 else 1200
pi, sin, cos = math.pi, math.sin, math.cos
OSC, MED, CLA, NEG = (.34, .32, .31), (.42, .42, .43), (.74, .70, .64), (.15, .14, .14); HIE, BRO = (.030, .028, .026), (.30, .20, .08); CRUDO, LANA, CARM, BLAN, AZUL = (.46, .40, .31), (.30, .22, .15), (.30, .03, .035), (.62, .58, .50), (.06, .10, .19); CUERO, BARRO, LOZA = (.17, .085, .04), (.36, .16, .08), (.62, .60, .54)
R = K.R
# lo que se junta de cada casa, ademas de las mallas
PONE, VELAS, TOPES, MUROS = [], [], [], []
CAJA = {}                                                            # de cada modelo bajado: donde empieza y donde termina, en los ejes de aca (dims, al final)
def pon(n, a, b, z=0., g=0., e=1., t=(1, 1, 1)):                      # z: donde apoya
    lo, hi = CAJA[n]; c = (lo + hi) / 2
    with en(a, b, z, g): M = K.matriz().copy()
    PONE.append((n, M @ np.diag([e, e, e, 1]) @ np.block([[np.eye(3), -v3(c[0], c[1], lo[2])[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]]), t))
def tope(a, b, la, lb): TOPES.append([a - la / 2, a + la / 2, b - lb / 2, b + lb / 2])
def llama(a, b, z): VELAS.append([a, b, z])
def vela(a, b, z, h=.13, r=.012):
    torno('sebo', a, b, z, [(r * 1.25, 0), (r * 1.05, h * .1), (r, h * .5), (r * .95, h * .93), (r * .55, h), (.002, h * .995)], (.74, .64, .44), 8, .05); palo([(a, b, z + h), (a + .002, b, z + h + .012)], .0014, c=(.02, .02, .02), mat='tela', n=4, tosco=0); llama(a, b, z + h + .03)
# ---------- paredes, pisos y techos: en cuadritos, para guardar la luz en cada punto ----------
TORCIDO = [.012]
def tuerce(P):                                                       # el mismo corrimiento para el mismo lugar: lo que estaba pegado sigue pegado
    f = lambda a, b, c, s: np.sin(P[:, 0] * a + s) * np.sin(P[:, 1] * b + s * 2.1) + .6 * np.sin(P[:, 2] * c + s * 1.3 + P[:, 0] * .7)
    return P + TORCIDO[0] * np.stack([f(.9, 1.3, 1.9, 1.), f(1.1, .8, 2.3, 4.), f(1.4, 1.2, .8, 2.5) * .35 * np.clip(P[:, 2] * 3, 0, 1)], 1)
def cortes(x0, x1, paso, L=()):
    c = sorted({x0, x1, *[x for x in L if x0 < x < x1]}); r = []
    for p, q in zip(c, c[1:]): r += list(np.linspace(p, q, max(1, math.ceil((q - p) / paso - .01)) + 1)[:-1])
    return np.array(r + [x1])
PASO = .15
uni3 = lambda n: n / np.linalg.norm(n)
CARAS, RADIO = [], [.05]                                              # las caras se anotan y se arman al final (arma): para redondear un canto hay que saber que otra cara llega hasta ahi
def cara(mat, o, u, v, L, H, col, huecos=(), paso=None, alto=None, torcida=True, rad=None): # o + u*s + v*t. Mira hacia u x v. alto(s): hasta donde llega en cada lugar. rad: cuanto se redondea el canto; 0, nada
    M = K.matriz(); o, u, v = M[:3, :3] @ v3(*o) + M[:3, 3], M[:3, :3] @ v3(*u), M[:3, :3] @ v3(*v)
    CARAS.append(dict(m=mat, o=o, u=u, v=v, n=uni3(np.cross(u, v)), L=L, H=H, c=col, h=list(huecos), paso=paso or PASO, alto=alto, t=torcida, r=0 if alto is not None or abs(u @ v) > 1e-6 else RADIO[0] if rad is None else rad))
def bordes(c): # los bordes de una cara: (donde esta fijo, 's' o 't', desde, hasta, para que lado sigue la pared)
    b = [(0, 's', 0, c['H'], 1), (c['L'], 's', 0, c['H'], -1), (0, 't', 0, c['L'], 1), (c['H'], 't', 0, c['L'], -1)]
    for x0, x1, z0, z1 in c['h']: b += [(x0, 's', z0, z1, -1), (x1, 's', z0, z1, 1), (z0, 't', x0, x1, -1), (z1, 't', x0, x1, 1)]
    return b
def adentro_de(c, P, e): # que puntos caen en esta cara, con e de mas (o de menos) en los bordes
    d = P - c['o']; s, t = d @ c['u'], d @ c['v']; k = (np.abs(d @ c['n']) < 2e-3) & (s > -e) & (s < c['L'] + e) & (t > -e) & (t < c['H'] + e)
    for x0, x1, z0, z1 in c['h']: k &= ~((s > x0 + e) & (s < x1 - e) & (t > z0 + e) & (t < z1 - e))
    return k
def canto(c, P, adentro): # P, puntos de un borde: es un canto vivo para afuera si llega otra cara en escuadra, que se va para atras, y la pared no sigue derecho
    si = np.zeros(len(P), bool)
    for q in CARAS:
        if q is c or not q['r']: continue
        e = q['n'] @ c['n']
        if abs(e) < .02 and q['n'] @ adentro < -.9: si |= adentro_de(q, P, 2e-3) & adentro_de(q, P - c['n'] * .012, 2e-3) & ~adentro_de(q, P + c['n'] * .012, 2e-3)
    for q in CARAS:
        if q is not c and q['n'] @ c['n'] > .98: si &= ~adentro_de(q, P - adentro * .012, -1e-3)
    return si
def arma():
    T = []
    for c in CARAS:
        o, u, v, L, H, r, paso = (c[k] for k in ('o', 'u', 'v', 'L', 'H', 'r', 'paso')); S0, T0 = [x for h in c['h'] for x in h[:2]], [x for h in c['h'] for x in h[2:4]]; viv = []
        if r:
            for b in bordes(c):
                x, eje, d, e, lado = b; w = np.linspace(d, e, 9)[1:-1, None]; P = o + (x * u + w * v if eje == 's' else x * v + w * u)
                if canto(c, P, (u if eje == 's' else v) * lado).any(): viv.append(b); (S0 if eje == 's' else T0).extend((x + lado * r / 2, x + lado * r))
        S = cortes(0, L, paso, S0); Z = cortes(0, H, paso, T0); X, Y = np.meshgrid(S, Z); Y = Y if c['alto'] is None else Y * np.vectorize(c['alto'])(X) / H; X, Y = X.ravel(), Y.ravel(); n = len(S); F = []
        for j in range(len(Z) - 1):
            for i in range(n - 1):
                s, t = (S[i] + S[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2
                if any(h[0] < s < h[1] and h[2] < t < h[3] for h in c['h']): continue
                a = j * n + i; F += [(a, a + 1, a + n + 1), (a, a + n + 1, a + n)]
        P = o + X[:, None] * u + Y[:, None] * v; D = np.zeros((len(P), 3)); toca = np.zeros(len(P)); F = np.array(F)
        for x, eje, d, e, lado in viv:                                # cada punto cerca del canto baja a la curva: un cuarto de vuelta de radio r, mitad en cada cara
            p, q = (X, Y) if eje == 's' else (Y, X); eu, ev = (u, v) if eje == 's' else (v, u); g = (p - x) * lado; otro = np.maximum(0, np.maximum(d - q, q - e)); k = np.flatnonzero((g > -1e-6) & (np.maximum(g, otro) < r - 1e-6))
            if not len(k): continue
            k = k[canto(c, o + x * eu + np.clip(q[k], d, e)[:, None] * ev, eu * lado)]
            if not len(k): continue
            m = np.maximum(g, otro)[k].clip(0); an = (1 - m / r) * pi / 4; baja, corre_ = r - r * np.cos(an), r - r * np.sin(an) - m
            for w, x_ in ((-c['n'], baja), (eu * lado, corre_)): D[k] = np.where(np.abs(x_[:, None] * w) > np.abs(D[k]), x_[:, None] * w, D[k])
            toca[k] = 1
        use = np.unique(F); ix = np.full(len(P), -1); ix[use] = np.arange(len(use)); T.append([P[use], ix[F], D[use], toca[use], c])
    # los puntos que comparten lugar se corren juntos: asi no se abre ninguna esquina
    P = np.concatenate([t[0] for t in T]); D = np.concatenate([t[2] for t in T]); toca = np.concatenate([t[3] for t in T]); _, g = np.unique(np.round(P * 2000).astype(np.int64), axis=0, return_inverse=True); g = g.ravel(); mx = np.zeros((g.max() + 1, 3)); mn = mx.copy(); np.maximum.at(mx, g, D); np.minimum.at(mn, g, D); al = np.zeros(g.max() + 1); np.maximum.at(al, g, toca)
    D = np.where(mx > -mn, mx, mn)[g]; toca = al[g]; k = 0
    with K.en(0, 0, 0, 0):
        for V, F, _, _, c in T: m = len(V); Q = V + D[k:k + m]; Q = tuerce(Q) if c['t'] else Q; suma('=' + c['m'], Q, F, np.concatenate([np.tile(c['n'], (m, 1)), toca[k:k + m, None]], 1), c['c']); k += m
def muro(eje, f, g, s0, s1, H, huecos, mb, ma, cb, ca, jamba=None, tapa=True, picos=None, dentro=0): # dentro: -1 o 1, la cara que da adentro: se acorta en las puntas, para que no asome en la otra pared. eje 'a': corre a lo largo de a, con las caras en b=f (mira a -b) y b=f+g. Eje 'b': corre a lo largo de b, con las caras en a=f y a=f+g. mb, ma: material de la cara de menos y de la de mas
    x = s0
    for p0, p1 in sorted((q[0], q[1]) for q in huecos if q[2] < .5) + [(s1, s1)]: # lo que no deja pasar: la pared, menos las puertas
        if p0 > x: MUROS.append([x, p0, f, f + g] if eje == 'a' else [f, f + g, x, p0])
        x = p1
    L = s1 - s0; h0 = [(x0 - s0, x1 - s0, z0, z1) for x0, x1, z0, z1 in huecos]; h1 = [(L - q, L - p, r, t) for p, q, r, t in h0]; Z = (0, 0, 1); mj, cj = jamba or (ma, ca)
    if eje == 'a': p = lambda s, q, z=0: (s0 + s, f + q, z); U, V = (1, 0, 0), (0, 1, 0)
    else: p = lambda s, q, z=0: (f + q, s0 + s, z); U, V = (0, 1, 0), (1, 0, 0)
    e = 1 if eje == 'a' else -1; M = lambda *q: tuple(-x for x in q)
    w = [(mb, p(0, 0), U, h0, cb), (ma, p(L, g), M(*U), h1, ca)] if e > 0 else [(mb, p(L, 0), M(*U), h1, cb), (ma, p(0, g), U, h0, ca)]
    for k, (m, o, u, h, c) in zip((-1, 1), w):
        y = abs(g) if k == dentro else 0; o = tuple(a + b * y for a, b in zip(o, u)); cara(m, o, u, Z, L - 2 * y, H, c, [(a - y, b - y, *q) for a, b, *q in h])
        if picos: cara(m, (o[0], o[1], H), u, Z, L - 2 * y, 1., c, alto=(lambda s, y=y, r=u[0] + u[1] < 0: picos(L - s - y if r else s + y)))
    for x0, x1, z0, z1 in h0:                                        # el grueso de la pared en cada hueco
        o = lambda s, q, z: p(s, q, z); d = [(o(x0, 0, z0), V, Z, g, z1 - z0), (o(x1, g, z0), M(*V), Z, g, z1 - z0), (o(x0, 0, z1), V, U, g, x1 - x0) if e > 0 else (o(x0, 0, z1), U, V, x1 - x0, g)]
        if z0 > .05: d.append((o(x0, 0, z0), U, V, x1 - x0, g) if e > 0 else (o(x0, 0, z0), V, U, g, x1 - x0))
        if e < 0: d[0], d[1] = (o(x0, g, z0), M(*V), Z, g, z1 - z0), (o(x1, 0, z0), V, Z, g, z1 - z0)
        for q in d: cara(mj, *q, cj)
    if tapa: cara(ma, p(0, 0, H), U, V, L, g, ca) if e > 0 else cara(ma, p(0, 0, H), V, U, g, L, ca)
# ---------- puertas, ventanas, herrajes ----------
def hoja(w, h, c, n=4, g=.045):                                      # una hoja de tablas, con el gozne en (0, 0): se abre girando ahi
    for i in range(n): tabla((w * (i + .5) / n, 0, .02), (w * (i + .5) / n, 0, h), w / n - .004, g, (0, 1, 0), c)
    for z in (.28, h * .52, h - .25): tabla((.02, g * .9, z), (w - .02, g * .9, z), .12, .03, (0, 1, 0), tuple(x * .85 for x in c)); tabla((-.01, g * 1.35, z), (w * .55, g * 1.35, z), .035, .006, (0, 1, 0), HIE, 'hierro')
    torno('hierro', w - .11, -g / 2 - .012, h * .47, [(.03, 0), (.03, .004), (.012, .006), (.001, .006)], HIE, 10)
def marco(x0, x1, z1, b, c, z0=0, g=.11):
    for x in (x0 + .05, x1 - .05): tabla((x, b, z0), (x, b, z1), .10, g, (0, 1, 0), c)
    tabla((x0, b, z1 - .05), (x1, b, z1 - .05), .10, g, (0, 1, 0), c)
def reja(x0, x1, z0, z1, b):
    for x in np.linspace(x0 + .08, x1 - .08, max(4, round((x1 - x0) / .13))): palo([(x, b, z0 - .03), (x, b, z1 + .03)], .009, c=HIE, mat='hierro', n=6, tosco=.02)
    for z in (z0 + .22, z1 - .22): tabla((x0 - .03, b, z), (x1 + .03, b, z), .035, .012, (0, 1, 0), HIE, 'hierro')
def ventana(x0, x1, z0, z1, b, c, abre=1.35):                         # dos postigos abiertos para adentro. Sin vidrio
    marco(x0, x1, z1, b, c, z0); tabla((x0, b, z0 + .04), (x1, b, z0 + .04), .09, .11, (0, 1, 0), c); w = (x1 - x0) / 2 - .06; h = z1 - z0 - .12
    for x, s in ((x0 + .06, 1), (x1 - .06, -1)):
        with en(x, b + .05, z0 + .06, abre if s > 0 else pi - abre):
            for i in range(2): tabla((w * (i + .5) / 2, 0, 0), (w * (i + .5) / 2, 0, h), w / 2 - .004, .028, (0, 1, 0), c)
            for z in (.14, h - .14): tabla((.01, .025 * s, z), (w - .01, .025 * s, z), .08, .022, (0, 1, 0), c)
# ---------- muebles ----------
def colchon(a, b, z, L, w, c, h=.11):
    n, m = 22, 12; f = lambda u, v: (a + (u - .5) * L * (1 - .01 * (abs(v - .5) > .48)), b + (v - .5) * w, z + h * (1 - max(0, abs(u - .5) * 2 - .88) ** 2 * 40 * .6) * (1 - max(0, abs(v - .5) * 2 - .8) ** 2 * 16 * .9) + .008 * sin(u * 23) * sin(v * 17)); K.tela('arpillera', f, n, m, c, 1.4)
    malla('arpillera', [[(a + x * L / 2, b + y * w / 2, z + q) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))] for q in (0, h * .45)], tono(c, .05))
def manta(a, b, z, L, w, c, raya=None, cae=.18, h=.13):               # la frazada, que cuelga a los costados
    def f(u, v): y = (v - .5) * (w + 2 * cae); s = abs(y) - w / 2; q = max(0, s); return (a + (u - .5) * L, b + math.copysign(min(abs(y), w / 2 + .018 + .012 * sin(u * 31)), y), z + h + .006 * sin(u * 19 + 1) * sin(v * 13) - q * .96 - .02 * max(0, 1 - abs(s) * 30))
    franjas = np.linspace(0, 1, 15) if raya else [0, 1]
    for i, (p, q) in enumerate(zip(franjas, franjas[1:])): K.tela('tela', lambda u, v: f(p + u * (q - p), v), 3 if raya else 30, 34, raya if raya and i % 7 in (2, 3, 5) else c, 1.5)
def almohada(a, b, z, l=.34, w=.62, c=BLAN):
    f = lambda s: lambda u, v: (a + (u - .5) * l, b + (v - .5) * w, z + .06 + s * .065 * max(0, (1 - (2 * u - 1) ** 4) * (1 - (2 * v - 1) ** 6)) ** .6); K.tela('tela', f(1), 12, 16, c); K.tela('tela', f(-1), 12, 16, c)
def catre(a, b, g=0, L=1.9, w=.85, cama=True, lana=LANA, raya=None, cuero=False): # de tijera: dos varas, patas cruzadas y el cuero o los tientos
    with en(a, b, 0, g):
        for y in (-w / 2, w / 2): palo(recta((-L / 2 - .05, y, .50), (L / 2 + .05, y, .50), 6, .003), .028, c=MED)
        for x in (-L * .36, L * .36):
            for s in (-1, 1): tabla((x + s * .02, -w / 2 * s * 1.05, .02), (x + s * .02, w / 2 * s, .52), .055, .03, (1, 0, 0), MED)
        def f(u, v): return ((u - .5) * L, (v - .5) * w, .515 - .05 * (1 - (2 * v - 1) ** 2) * (.7 + .3 * sin(pi * u)))
        K.tela('cuero' if cuero else 'arpillera', f, 14, 10, CUERO if cuero else CRUDO)
        if cama: colchon(0, 0, .47, L * .97, w * .96, BLAN, .12); manta(.22, 0, .475, L * .70, w * .96, lana, raya, .2, .135); almohada(-L / 2 + .24, 0, .585)
        M = K.matriz(); q = abs(cos(g)) > .5; tope(a, b, L if q else w, w if q else L)
def mesa(a, b, g=0, L=1.2, w=.7, h=.74, c=MED, cajon=True):
    with en(a, b, 0, g):
        for i in range(4): tabla((-L / 2, (i - 1.5) * w / 4, h - .018), (L / 2, (i - 1.5) * w / 4, h - .018), w / 4 - .003, .036, c=c)
        for x in (-L / 2 + .08, L / 2 - .08):
            for y in (-w / 2 + .07, w / 2 - .07): tabla((x, y, 0), (x, y, h - .04), .065, .065, (1, 0, 0), c)
            tabla((x, -w / 2 + .07, .16), (x, w / 2 - .07, .16), .05, .03, c=c)
        for y in (-w / 2 + .07, w / 2 - .07): tabla((-L / 2 + .08, y, h - .10), (L / 2 - .08, y, h - .10), .11, .025, (0, 1, 0), c)
        q = abs(cos(g)) > .5; tope(a, b, L if q else w, w if q else L)
def silla(a, b, g, c=MED):                                           # de paja, con travesaños: la comun
    with en(a, b, 0, g):
        for x in (-.20, .20): palo([(x, .19, 0), (x, .19, .45), (x * .98, .225, .95)], .018, c=c, n=7); palo([(x, -.19, 0), (x, -.19, .46)], .018, c=c, n=7)
        for z in (.62, .76, .89): tabla((-.20, .205 + (z - .45) * .04, z), (.20, .205 + (z - .45) * .04, z), .06, .014, (0, 1, 0), c)
        for z in (.16, .30): [palo([p, q], .010, c=c, n=5) for p, q in (((-.2, -.19, z), (.2, -.19, z)), ((-.2, .19, z), (.2, .19, z)), ((-.2, -.19, z + .03), (-.2, .19, z + .03)), ((.2, -.19, z + .03), (.2, .19, z + .03)))]
        for s in range(13):                                           # el asiento, de totora trenzada
            t = (s + .5) / 13; palo([(-.20 + .4 * t, -.20, .455), (-.19 + .38 * t, 0, .438), (-.20 + .4 * t, .20, .455)], .017, c=(.46, .35, .17), mat='paja', n=5, tosco=.1)
    tope(a, b, .44, .44)
def petaca(a, b, g=0, c=CUERO, L=.72, w=.42, h=.38):                  # la valija de cuero crudo, cosida con tientos
    with en(a, b, 0, g):
        pf = [(-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1)]; N = lambda k, q, z: [(x * L / 2 * k, y * w / 2 * q, z) for x, y in pf]; malla('cuero', [N(.96, .96, .0), N(1, 1, .03), N(1.02, 1.03, h * .5), N(1, 1, h * .74)], tono(c)); malla('cuero', [N(1.03, 1.05, h * .66), N(1.03, 1.05, h * .9), N(1, 1, h), N(.01, .01, h * 1.05)], tono(tuple(x * 1.15 for x in c)))
        for x in (-L * .25, L * .25): tabla((x, -w / 2 - .018, h * .35), (x, -w / 2 - .018, h * .86), .035, .008, (0, 1, 0), NEG, 'cuero')
        for i in range(18): x = -L / 2 + L * (i + .5) / 18; palo([(x, -w / 2 * 1.05, h * .67), (x + .012, -w / 2 * 1.06, h * .72)], .003, c=CRUDO, mat='tela', n=4)
    q = abs(cos(g)) > .5; tope(a, b, L if q else w, w if q else L)
def brasero(a, b):
    torno('metal', a, b, 0, [(.10, 0), (.11, .02), (.05, .05), (.05, .12), (.20, .17), (.27, .20), (.27, .215), (.19, .20), (.001, .175)], BRO, 20)
    for i in range(26): r, t = .16 * math.sqrt(R.random()), R.random() * 6.3; caja((a + r * cos(t), b + r * sin(t), .195 + R.random() * .02), (.04, .03, .025), t, (.05, .045, .04) if i % 3 else (.42, .40, .38), 'barro')
    torno('hierro', a, b, .215, [(.03, 0), (.075, .02), (.085, .07), (.06, .125), (.035, .14), (.04, .15), (.001, .152)], HIE, 14); tope(a, b, .5, .5)  # la pava
def jarra(a, b, z, e=1., c=BARRO): torno('barro', a, b, z, [(.05 * e, 0), (.085 * e, .06 * e), (.09 * e, .12 * e), (.05 * e, .20 * e), (.052 * e, .24 * e), (.044 * e, .24 * e), (.04 * e, .20 * e), (.001, .12 * e)], c, 16, .02)
def plato(a, b, z, r=.11, c=LOZA): torno('loza', a, b, z, [(r * .5, 0), (r * .55, .006), (r, .024), (r, .029), (r * .6, .012), (.001, .010)], c, 20)
def mate_(a, b, z): torno('cuero', a, b, z, [(.02, 0), (.042, .025), (.045, .05), (.026, .08), (.028, .088), (.022, .086), (.001, .07)], (.20, .09, .04), 12, .03); palo([(a, b, z + .06), (a + .045, b + .01, z + .17)], .0035, c=(.44, .42, .38), mat='metal', n=5, tosco=0)
def crucifijo(a, b, z, g=0, e=1.):
    with en(a, b, z, g, e): tabla((0, 0, -.22), (0, 0, .22), .035, .02, (0, 1, 0), NEG); tabla((-.13, 0, .08), (.13, 0, .08), .035, .02, (0, 1, 0), NEG); palo([(0, -.02, -.13), (0, -.025, .06), (0, -.02, .11)], .014, .010, (.52, .40, .24), 'loza', 7); palo([(-.11, -.018, .10), (0, -.02, .065), (.11, -.018, .10)], .006, c=(.52, .40, .24), mat='loza', n=5)
def estampa(a, b, z, g, w=.34, h=.44):                                # el cuadro con el retrato oscuro, colgado apenas inclinado
    with en(a, b, z, g):
        s = np.linspace(-.5, .5, 2); suma('cristo', [(x * w, -.02 - .03 * (y + .5), y * h) for y in s for x in s], [(0, 1, 3), (0, 3, 2)], [(0, 0), (1, 0), (0, 1), (1, 1)], (1, 1, 1))
        for p, q in (((-w / 2, 0), (w / 2, 0)),): [tabla((-w / 2 - .03, -.025 - .03 * (k + .5), k * (h + .03)), (w / 2 + .03, -.025 - .03 * (k + .5), k * (h + .03)), .05, .03, (0, 1, 0), (.34, .22, .10)) for k in (-.5, .5)]; [tabla((x, -.025, -h / 2), (x, -.055, h / 2), .05, .03, (0, 1, 0), (.34, .22, .10)) for x in (-w / 2, w / 2)]
def percha(a, b, z, g, cosas):                                        # estacas en la pared, con ropa o lazos
    with en(a, b, z, g):
        for i, (q, c) in enumerate(cosas):
            x = (i - (len(cosas) - 1) / 2) * .34; palo([(x, .06, 0), (x, -.10, .025)], .011, c=MED, n=6)
            if q == 'poncho':
                for k in range(5): w = .07 + .02 * k; K.tela('tela', lambda u, v, k=k: (x + (u - .5) * (.10 + .34 * v ** .6) * (1 - .08 * k), -.07 - .035 * k * v - .03 * sin(u * 14 + k * 2) * v, .02 - v * (.92 - .05 * k)), 14, 16, c, 1.4)
            if q == 'lazo': [palo([(x + r * .11 * sin(t), -.06 - .012 * j, -.13 + r * .14 * cos(t)) for t in np.linspace(0, 6.3, 20)], .007, c=CUERO, mat='cuero', n=5) for j, r in enumerate((1, 1.08, .94, 1.03))]
            if q == 'sombrero': torno('tela', x, -.13, -.10, [(.16, 0), (.165, .006), (.085, .012), (.08, .09), (.05, .12), (.001, .125)], c, 18, .03)
def ristra(a, b, z, n, c, e=1., mat='barro'):                         # ajos, cebollas o ajies colgando
    palo([(a, b, z), (a, b, z - n * .035)], .008, c=(.42, .34, .18), mat='paja', n=5)
    for i in range(n): t = i * 2.4; r = .032 * e; x, y, q = a + .035 * cos(t), b + .035 * sin(t), z - .04 - i * .034; torno(mat, x, y, q - r, [(.002, 0), (r * .8, r * .35), (r, r), (r * .6, r * 1.6), (.004, r * 2.3)], c, 7, .05)
def alero_paja(a0, a1, b, z, sale, baja):                             # las puntas del techo de paja, desparejas
    for i in range(int((a1 - a0) / .035)): a = a0 + .035 * i + R.normal(0, .012); L = .22 + R.random() * .22; tabla((a, b, z + .05 * R.random()), (a + R.normal(0, .03), b + sale * L, z - baja * L - .05 * L), .035, .012, (0, 0, 1), (.30, .24, .13), 'paja')
# ---------- las casas ----------
CAL, CALI, PISO, TIERRA, ADOBE = (.74, .69, .59), (.68, .62, .52), (.24, .125, .08), (.20, .135, .085), (.33, .225, .14)
def tirantes(a0, a1, b0, b1, z, c=OSC):                               # vigas a la vista, listones y ladrillos encima
    for a in np.arange(a0 + .35, a1, .68): tabla((a, b0 - .1, z - .10), (a, b1 + .1, z - .10), .13, .18, c=c, paso=.6)
    for b in np.arange(b0 + .15, b1, .31): tabla((a0 - .05, b, z + .005), (a1 + .05, b, z + .005), .06, .03, c=c, paso=.9)
def viuda():                                                         # doña Petrona Arce: casa de material, con sala y un cuarto que alquila
    TORCIDO[0] = .012; RADIO[0] = .045; A0, A1, B, g, H = -5.5, 5.5, 5.6, .5, 3.45; t0, t1 = .85, 1.15; p = (-2.45, -1.35, 0, 2.3); v1 = (-4.35, -3.35, .85, 2.15); v2 = (2.6, 3.6, .85, 2.15); HT = H + .95
    muro('a', 0, g, A0, A1, HT, [p, v1, v2], 'cal', 'cal_interior', CAL, CALI); muro('a', B - g, g, A0, A1, HT, [(-4.0, -3.1, 0, 2.1)], 'cal_interior', 'cal', CALI, CAL)
    muro('b', A0, g, 0, B, HT, [], 'cal', 'cal_interior', CAL, CALI, tapa=False, dentro=1); muro('b', A1 - g, g, 0, B, HT, [], 'cal_interior', 'cal', CALI, CAL, tapa=False, dentro=-1); [cara('cal', (a, g, HT), (1, 0, 0), (0, 1, 0), g, B - 2 * g, CAL) for a in (A0, A1 - g)]; muro('b', t0, t1 - t0, g, B - g, H, [(3.55, 4.45, 0, 2.05)], 'cal_interior', 'cal_interior', CALI, CALI, tapa=False)
    for k in range(2):                                               # la cornisa: dos hiladas que salen, una mas que la otra
        q, z = .09 + .07 * k, H + .30 + .09 * k
        for o, u, L in (((A0 - .02, -q, z), (1, 0, 0), A1 - A0 + .04), ((A1 + .02, B + q, z), (-1, 0, 0), A1 - A0 + .04)):
            d = 1 if u[0] > 0 else -1; cara('cal', o, u, (0, 0, 1), L, .09, CAL, paso=.3, torcida=False, rad=.03); cara('cal', (o[0], o[1] + d * q, z), u, (0, -d, 0), L, q, CAL, paso=.3, torcida=False, rad=.03); cara('cal', (o[0], o[1], z + .09), u, (0, d, 0), L, q, CAL, paso=.3, torcida=False, rad=.03)
            for a, e in ((o[0], -1), (o[0] + d * L, 1)): cara('cal', (a, o[1] + (d * q if e < 0 else 0), z), (0, -d if e < 0 else d, 0), (0, 0, 1), q, .09, CAL, torcida=False, rad=.03)
    cara('vereda', (A0 + g, g, 0), (1, 0, 0), (0, 1, 0), A1 - A0 - 2 * g, B - 2 * g, PISO); cara('bovedilla', (A1 - g, g, H + .02), (-1, 0, 0), (0, 1, 0), A1 - A0 - 2 * g, B - 2 * g, (.30, .17, .11), paso=.3); cara('azotea', (A0 + g, g, H + .25), (1, 0, 0), (0, 1, 0), A1 - A0 - 2 * g, B - 2 * g, (.30, .17, .11), paso=.5)
    cara('vereda', (p[0], 0, .005), (1, 0, 0), (0, 1, 0), 1.1, g, PISO); cara('vereda', (A0 - .1, -1.15, .10), (1, 0, 0), (0, 1, 0), A1 - A0 + .2, 1.15, PISO); cara('ladrillo', (A0 - .1, -1.15, -.5), (1, 0, 0), (0, 0, 1), A1 - A0 + .2, .6, (.42, .19, .12)); cara('ladrillo', (A0 - .1, 0, -.5), (0, -1, 0), (0, 0, 1), 1.15, .6, (.42, .19, .12)); cara('ladrillo', (A1 + .1, -1.15, -.5), (0, 1, 0), (0, 0, 1), 1.15, .6, (.42, .19, .12))
    enterrado(A0, A1, B, 'cal', CAL); tirantes(A0 + g, t0, g, B - g, H); tirantes(t1, A1 - g, g, B - g, H); V = (.12, .24, .17)
    marco(*p[:2], 2.3, .16, V); ventana(*v1, .2, V); ventana(*v2, .2, V); reja(*v1, .03); reja(*v2, .03); marco(-4.0, -3.1, 2.1, B - .12, V)
    with en(-3.95, B - .15, 0): hoja(.80, 2.02, V, 3)
    with en(t0 + .15, 0, 0, pi / 2): marco(3.55, 4.45, 2.05, 0, V)
    with en(t1 + .03, 4.42, 0, -.12): hoja(.82, 2.0, V, 3)
    # la sala: estrado con alfombra, mesa, arcon, el nicho de la Virgen y el brasero
    caja((-4.2, 3.55, .08), (1.5, 2.0, .16), 0, MED); K.tela('alfombra', lambda u, v: (-4.92 + u * 1.42, 2.62 + v * 1.9, .168), 3, 3, (1, 1, 1), 1.); tope(-4.2, 3.6, 1.5, 1.95)
    for x, y, c in ((-4.55, 3.0, CARM), (-4.5, 3.9, AZUL), (-3.95, 4.2, CARM)): almohada(x, y, .17, .5, .5, c)
    pon('rueca', -4.05, 3.15, .16, 2.2); mesa(-.75, 2.9, pi / 2, 1.3, .8); silla(-1.5, 2.55, -pi / 2 + .15); silla(-1.47, 3.3, -pi / 2 - .1); silla(-.1, 3.1, pi / 2 + .1); pon('sillon', -.42, 1.25, 0, 2.5); tope(-.42, 1.25, .6, .6)
    pon('palmatoria', -.72, 3.15, .74); llama(-.72, 3.15, .74 + .345); jarra(-.95, 2.55, .74); plato(-.62, 2.55, .74); pon('pan', -.62, 2.55, .775, .6, .11); mate_(-.95, 2.95, .74); pon('carved_wooden_plate', -.72, 2.3, .74, .3)
    pon('arcon', -2.25, 4.75, 0, 0, 1.25); tope(-2.25, 4.75, 1.05, .65); pon('tresvelas', -2.45, 4.75, .61, .1); [llama(-2.45 + x, 4.75, .61 + .30) for x in (-.09, 0, .09)]; pon('treasure_chest', -1.95, 4.72, .61, .1, .42)
    estampa(-2.25, 5.08, 1.75, 0, .5, .66); crucifijo(-.55, 5.08, 2.0, 0, 1.1); crucifijo(.83, 1.9, 1.95, -pi / 2, .8); brasero(-3.0, 2.85); pon('armario', -.35, 4.72, 0, 0, .8); tope(-.35, 4.72, 1.4, .9); pon('wicker_basket_02', -4.6, 1.05, 0, .4); tope(-4.6, 1.05, .4, .4); pon('antique-stoneware-jug', -4.75, 1.55, 0, 0, .34)
    percha(.83, 2.9, 1.75, -pi / 2, [('poncho', (.07, .06, .06)), ('sombrero', NEG)])
    # el cuarto: catre, petaca, silla con la palangana, vela y una cruz
    catre(4.45, 2.6, pi / 2, lana=(.34, .27, .19), raya=CARM); petaca(1.75, 1.0); silla(3.35, 4.45, .05); pon('brass_pot_02', 3.35, 4.42, .455, 0, 1.15); mesa(4.45, 4.35, 0, .62, .5, .66, MED); pon('wooden_candlestick', 4.52, 4.4, .66, 0, 1.2); vela(4.52, 4.4, .66 + .17); jarra(4.28, 4.3, .66, .9); crucifijo(4.98, 2.6, 1.85, -pi / 2, 1.1); percha(1.17, 2.2, 1.7, pi / 2, [('poncho', (.24, .05, .045)), ('nada', 0), ('nada', 0)]); K.tela('arpillera', lambda u, v: (3.05 + u * .8, 1.7 + v * 1.7, .006 + .002 * sin(u * 20)), 6, 12, (.40, .33, .20), 2); pon('wooden_bucket_01', 2.1, 4.8, 0, .4, .7); tope(2.1, 4.8, .3, .3)
    # afuera, en la vereda
    tabla((1.9, -.42, .54), (4.3, -.42, .54), .32, .05, c=MED); [tabla((a, -.42, .10), (a, -.42, .52), .28, .06, (1, 0, 0), MED) for a in (2.1, 4.1)]; tope(3.1, -.42, 2.4, .35); pon('tinaja', -.75, -.42, .10, 0, 1.2); tope(-.75, -.42, .45, .45); pon('wooden_bucket_01', -.25, -.4, .10, .6, .8)
    return dict(hoja=dict(a=p[0] + .05, b=.18, w=1.0, h=2.24, c=V, abre=1.45), dueno=[-3.0, 1.75], adentro=[-2.0, 1.5], cama=[3.75, 2.6], cuarto=[2.6, 2.9], alto=H, caja=[A0, A1, 0, B], puerta=[(p[0] + p[1]) / 2, 0])
def adobe_techo(A0, A1, B, H, cumbre, sale, mat, c, gr):               # dos aguas: la cara de abajo, la de arriba y los bordes
    M = B / 2; pend = math.hypot(M, cumbre - H); ub = M / pend; uz = (cumbre - H) / pend; L = A1 - A0 + 2 * sale; for_ = []
    for s in (-1, 1):                                                 # s=-1: el agua del frente
        y0 = M + s * (M + sale); z0 = cumbre - (M + sale) * uz / ub; lar = (M + sale) / ub
        u = (s * -1., 0, 0); o = (A0 - sale if s < 0 else A1 + sale, y0, z0); cara(mat[1], (A0 - sale if s > 0 else A1 + sale, y0, z0), (float(s), 0, 0), (0, -s * ub, uz), L, lar, c[1], paso=.25, rad=0); cara(mat[0], (o[0], y0, z0 + gr), (-s * 1., 0, 0), (0, -s * ub, uz), L, lar + gr * .5, c[0], paso=.3, rad=0)
        cara(mat[0], (o[0], y0, z0), (-s * 1., 0, 0), (0, 0, 1), L, gr, c[0], paso=.3, rad=0); for_.append((s, y0, z0, ub, uz, lar))
    for a, s in ((A0 - sale, -1), (A1 + sale, 1)):                    # los bordes de las puntas
        for q, y0, z0, ub, uz, lar in for_: o = (a, y0, z0); cara(mat[0], *((o, (0, -q * ub, uz), (0, 0, 1)) if -q * s > 0 else ((a, y0 - q * ub * lar, z0 + uz * lar), (0, q * ub, -uz), (0, 0, 1))), lar, gr, c[0], paso=.3, rad=0)
    return for_
def parda():                                                         # Rosa Cabral, parda libre: rancho de adobe y paja, piso de tierra. Hace empanadas y las vende en la calle
    TORCIDO[0] = .03; RADIO[0] = .075; A0, A1, B, g, H, cu = -4.3, 4.3, 4.7, .42, 2.15, 3.75; p = (-1.55, -.6, 0, 1.92); v1 = (-3.3, -2.7, .95, 1.55); v2 = (2.1, 2.75, .95, 1.6); pico = lambda s: max(.02, (cu - H) * (1 - abs(s - B / 2) / (B / 2)) - .02); t0, t1 = .75, .95
    muro('a', 0, g, A0, A1, H + .12, [p, v1, v2], 'cal', 'tapia', (.60, .53, .43), ADOBE, jamba=('tapia', ADOBE)); muro('a', B - g, g, A0, A1, H + .12, [], 'tapia', 'tapia', ADOBE, ADOBE)
    muro('b', A0, g, 0, B, H, [], 'tapia', 'tapia', ADOBE, ADOBE, tapa=False, picos=pico, dentro=1); muro('b', A1 - g, g, 0, B, H, [], 'tapia', 'tapia', ADOBE, ADOBE, tapa=False, picos=pico, dentro=-1); muro('b', t0, t1 - t0, g, B - g, 2.2, [(2.0, 2.9, 0, 1.9)], 'tapia', 'tapia', ADOBE, ADOBE)
    cara('tapia', (A0 + g, g, 0), (1, 0, 0), (0, 1, 0), A1 - A0 - 2 * g, B - 2 * g, TIERRA); cara('tapia', (p[0], 0, .0), (1, 0, 0), (0, 1, 0), .95, g, TIERRA)
    enterrado(A0, A1, B, 'tapia', ADOBE); F = adobe_techo(A0, A1, B, H, cu, .48, ('quincha', 'quincha'), ((.30, .235, .13), (.24, .175, .095)), .24)
    for s, y0, z0, ub, uz, lar in F: alero_paja(A0 - .48, A1 + .48, y0 - s * .08, z0 + .10, s, uz / ub)
    palo(recta((A0 - .3, B / 2, cu - .10), (A1 + .3, B / 2, cu - .10), 9, .008), .065, c=OSC, n=9); [palo(recta((a, B / 2 + s * (B / 2 + .25), cu - (B / 2 + .25) * (cu - H) / (B / 2) - .05), (a, B / 2, cu - .06), 6, .008), .038, .03, OSC, n=7) for a in np.arange(A0 + .25, A1, .88) for s in (-1, 1)]; [palo(recta((A0 + .3, y, cu - abs(y - B / 2) * (cu - H) / (B / 2) - .02), (A1 - .3, y, cu - abs(y - B / 2) * (cu - H) / (B / 2) - .02), 8, .004), .016, c=(.7, .62, .48), mat='cana', n=6) for y in np.arange(.55, B - .4, .24)]
    [palo(recta((a, g - .05, H - .02), (a, B - g + .05, H - .02), 6, .01), .055, c=OSC, n=8) for a in (-2.6, .85)]
    M_ = (.30, .28, .25); marco(*p[:2], 1.92, .2, M_); marco(*v1[:2], v1[3], .2, M_, v1[2], .07); marco(*v2[:2], v2[3], .2, M_, v2[2], .07); [palo([(x, .1, v[2]), (x, .1, v[3])], .016, c=MED, n=6) for v in (v1, v2) for x in np.linspace(v[0] + .14, v[1] - .14, 3)]
    with en(v2[1] - .05, .26, v2[2] + .03, 1.75): tabla((.28, 0, 0), (.28, 0, .6), .54, .025, (0, 1, 0), MED)
    K.tela('cuero', lambda u, v: (t0 - .035 - .05 * sin(u * 9) * (1 - v) * .6, 2.88 - u * .34 - .12 * (1 - v) * u, .10 + v * 1.78), 14, 14, CUERO)      # la puerta de adentro es un cuero, corrido a un lado
    # cocina y sala, todo junto: fogon en el piso, mesa de amasar, canastas, ristras
    pon('fogon', -3.1, 3.45, 0, .4, .78); tope(-3.1, 3.45, .8, .8); llama(-3.1, 3.45, .34); llama(-3.0, 3.38, .30); palo([(-3.1, 3.45, 2.3), (-3.1, 3.45, .92)], .008, c=HIE, mat='hierro', n=5); palo([(-3.1, 2.6, H - .02), (-3.1, B - g, H - .02)], .03, c=OSC); pon('olla', -3.1, 3.45, .52, .3, .95)
    mesa(-.35, 1.35, pi / 2, 1.35, .72, .72, MED); [torno('barro', -.35 + x, 1.35 + y, .72, [(.055, 0), (.062, .014), (.03, .034), (.001, .037)], (.62, .44, .22), 12, .05) for x in (-.22, -.07, .08, .23) for y in (.18, .33, .48)]; pon('wooden_cutting_board', -.35, .98, .72, 1.5); plato(-.50, 1.25, .72, .12, BARRO); pon('wooden_bowl_02', -.15, 1.2, .72, 0, 2.1); pon('ceramic_pot', -.42, .82, .76, 0, .4)
    pon('tinaja', -3.55, .85, 0, 0, 1.35); tope(-3.55, .85, .5, .5); pon('tinaja', -3.05, .75, 0, 1, 1.0); tope(-3.05, .75, .35, .35); pon('canasta', .25, 3.85, 0, .2, 1.0); pon('trigo', .25, 3.3, 0, .4, .8); tope(.25, 3.6, .6, 1.0); pon('wooden_stool_01', -2.2, 3.0, 0, .7, .95); pon('banco', -3.0, 2.45, 0, .3, .95); tope(-2.2, 3.0, .4, .4); tope(-3.0, 2.45, .4, .4); pon('escoba' if 0 else 'wooden_broom', -1.75, 4.18, 0, .1)
    for a, n, c, m in ((-2.35, 13, (.66, .60, .50), 'barro'), (-2.05, 11, (.48, .05, .02), 'barro'), (-1.75, 14, (.42, .19, .08), 'barro')): ristra(a, 4.1, 2.05, n, c, 1.1 if n > 11 else .7, m)
    estampa(-.55, 4.27, 1.5, 0, .30, .38); tabla((-.95, 4.17, 1.15), (-.15, 4.17, 1.15), .2, .03, c=MED); vela(-.8, 4.15, 1.17, .09); plato(-.35, 4.14, 1.17, .07, BARRO); mate_(-.2, 4.15, 1.17); K.tela('cuero', lambda u, v: (-1.1 + (u - .5) * 1.25 * (1 - .25 * abs(sin(v * 6))), 2.85 + (v - .5) * 1.6, .008 + .004 * sin(u * 9)), 12, 14, (.30, .17, .09)); percha(-1.1, 4.27, 1.85, 0, [('nada', 0), ('lazo', 0)])
    # el cuarto: catre de cuero, tronco por mesa de luz, petaca
    catre(3.35, 2.75, pi / 2, 1.85, .78, lana=(.24, .17, .11), raya=AZUL, cuero=True); pon('tronco', 2.55, 3.85, 0, .3, .62); pon('wooden_stool_01', 2.55, 3.8, 0, 0, 1.); vela(2.52, 3.8, .44, .10); tope(2.55, 3.8, .42, .42); petaca(1.45, 3.95, 0, (.24, .13, .065), .62, .38, .34); percha(.97, 1.3, 1.6, pi / 2, [('poncho', (.13, .10, .08)), ('sombrero', (.10, .085, .07))]); crucifijo(3.86, 2.75, 1.55, -pi / 2, .7); pon('balde', 1.35, .85, 0, .2, 1); tope(1.35, .85, .5, .5); pon('canasta', 2.9, .8, 0, .9, .9)
    # afuera: la leña, el tocon de partirla y un banquito al sol
    for i in range(38): f = i // 9; x = 2.95 + R.random() * .25; palo(recta((x, -.16 - .085 * (i % 9) * (1 - f * .04), .0 + .085 * f), (x + .75 + R.random() * .25, -.16 - .085 * (i % 9) * (1 - f * .04) + R.normal(0, .02), .0 + .085 * f + R.normal(0, .012)), 5, .008), .034 + R.random() * .014, c=[MED, OSC, (.36, .27, .18)][i % 3], n=6, tosco=.12)
    tope(3.5, -.5, 1.2, .85); pon('tronco', 1.95, -.85, -.08, .4, 1.1); tope(1.95, -.85, .5, .5); pon('banco', .25, -.55, -.06, .2, 1.05); tope(.25, -.55, .45, .45); pon('canasta', -2.6, -.5, -.05, .3, 1.1); pon('craneo', -3.9, -.5, -.05, 2.4, .9)
    return dict(hoja=dict(a=p[0] + .05, b=.22, w=.85, h=1.86, c=M_, abre=1.5), dueno=[-2.1, 1.75], adentro=[-1.25, 1.35], cama=[2.75, 2.75], cuarto=[1.85, 2.5], alto=H + .5, caja=[A0, A1, 0, B], puerta=[(p[0] + p[1]) / 2, 0])
def tonelero():                                                      # Jaime Puig, tonelero catalan: el taller al frente y el cuarto al lado
    TORCIDO[0] = .014; RADIO[0] = .05; A0, A1, B, g, H, cu = -5.2, 5.2, 5.4, .48, 2.95, 4.5; p = (-3.0, -1.4, 0, 2.35); v2 = (2.5, 3.4, .9, 2.0); ROSA, OC = (.66, .43, .31), (.62, .55, .44); t0, t1 = 1.05, 1.33; pico = lambda s: max(.02, (cu - H) * (1 - abs(s - B / 2) / (B / 2)) - .02)
    muro('a', 0, g, A0, A1, H + .1, [p, v2], 'cal_rosa', 'cal_interior', ROSA, OC); muro('a', B - g, g, A0, A1, H + .1, [(-.6, .3, 0, 2.05), (-4.2, -3.4, 1.0, 1.9)], 'cal_interior', 'cal', OC, CAL); muro('b', A0, g, 0, B, H, [], 'cal_rosa', 'cal_interior', ROSA, OC, tapa=False, picos=pico, dentro=1); muro('b', A1 - g, g, 0, B, H, [], 'cal_interior', 'cal_rosa', OC, ROSA, tapa=False, picos=pico, dentro=-1); muro('b', t0, t1 - t0, g, B - g, H, [(2.35, 3.25, 0, 2.05)], 'cal_interior', 'cal_interior', OC, CALI)
    cara('vereda', (t1, g, 0), (1, 0, 0), (0, 1, 0), A1 - g - t1, B - 2 * g, PISO); cara('tapia', (A0 + g, g, 0), (1, 0, 0), (0, 1, 0), t0 - A0 - g, B - 2 * g, TIERRA); cara('tapia', (t0, 2.35, .0), (1, 0, 0), (0, 1, 0), t1 - t0, .9, TIERRA); cara('tapia', (p[0], 0, 0), (1, 0, 0), (0, 1, 0), 1.6, g, TIERRA)
    enterrado(A0, A1, B, 'cal_rosa', ROSA); F = adobe_techo(A0, A1, B, H, cu, .35, ('ladrillo', 'madera'), ((.30, .16, .09), (.16, .11, .07)), .07)
    for s, y0, z0, ub, uz, lar in F:                                  # las tejas, una por una: canales y cobijas
        d, n = v3(0, -s * ub, uz), v3(0, s * uz, ub)
        for a in np.arange(A0 - .33, A1 + .36, .205):
            for i in range(int(lar / .35) + 1):
                teja(v3(a + R.normal(0, .006), y0, z0 + .085) + d * (.35 * i - .05), d, n, .42, canal=True); teja(v3(a + .102 + R.normal(0, .006), y0, z0 + .10) + d * (.35 * i - .03), d, n, .42)
    for a in np.arange(A0 - .3, A1 + .3, .36): teja(v3(a, B / 2, cu + .13), v3(1, 0, 0), v3(0, 0, 1), .44, .115, .095)
    [tabla((a, B / 2 + s * (B / 2 + .2), cu - (B / 2 + .2) * (cu - H) / (B / 2) - .07), (a, B / 2, cu - .07), .08, .13, c=OSC, paso=.8) for a in np.arange(A0 + .5, A1 - .3, .74) for s in (-1, 1)]; [tabla((a, g - .1, H - .02), (a, B - g + .1, H - .02), .16, .18, c=OSC, paso=.6) for a in (-3.2, -.9, 3.2)]; tabla((A0 + .2, B / 2, cu - .12), (A1 - .2, B / 2, cu - .12), .09, .14, c=OSC, paso=.8)
    V = (.30, .18, .10); marco(*p[:2], 2.35, .18, V); ventana(*v2, .2, V); reja(*v2, .03); marco(-.6, .3, 2.05, B - .12, V); [palo([(x, B - .25, 1.0), (x, B - .25, 1.9)], .018, c=MED, n=6) for x in np.linspace(-4.05, -3.55, 4)]
    with en(-.55, B - .15, 0): hoja(.80, 1.98, V, 3)
    with en(p[1] - .05, .24, 0, pi - 1.62): hoja(.72, 2.28, V, 3)     # la otra hoja de la puerta grande, siempre abierta
    with en(t0 + .14, 0, 0, pi / 2): marco(2.35, 3.25, 2.05, 0, V)
    with en(t1 + .03, 3.22, 0, -.1): hoja(.82, 2.0, V, 3)
    # el taller: barriles a medio armar, duelas, aros, banco de trabajo, virutas
    for n, a, b, e in (('barrica', -4.2, 1.1, 1.), ('wine_barrel_01', -4.25, 1.95, .95), ('barril', -3.5, 4.35, .95), ('barrica', -4.25, 4.3, 1.0)): pon(n, a, b, 0, R.random() * 6, e); tope(a, b, .7, .7)
    pon('barril', -3.9, 4.35, .84, 1, .6)
    for i in range(20): t = i / 20 * 2 * pi; r0, r1, r2 = .25, .33, .40; P = [(-2.0 + r * cos(t), 3.35 + r * sin(t), z) for r, z in ((r0, .0), (r1, .32), (r1 + .03, .62), (r2, .92))]; [tabla(x, y, .095, .018, (cos(t), sin(t), 0), (.62, .50, .34)) for x, y in zip(P, P[1:])]                                                        # un barril abierto: las duelas prendidas de un solo aro
    [palo([(-2.0 + r * cos(t), 3.35 + r * sin(t), z) for t in np.linspace(0, 2 * pi, 30)], .012, c=HIE, mat='hierro', n=5) for r, z in ((.275, .08), (.322, .24))]; tope(-2.0, 3.35, .85, .85)
    mesa(-.25, 1.3, 0, 1.9, .62, .8, OSC); tabla((-1.0, 1.15, .84), (-.1, 1.2, .84), .10, .02, c=(.66, .54, .36)); tabla((-.9, 1.42, .84), (.2, 1.38, .84), .09, .02, c=(.60, .48, .32)); palo([(.25, 1.1, .82), (.45, 1.2, .83)], .02, c=CLA); caja((.50, 1.225, .845), (.11, .06, .06), .45, HIE, 'hierro'); palo([(.3, 1.45, .815), (.55, 1.5, .815)], .013, c=CLA); tabla((.55, 1.5, .815), (.72, 1.53, .815), .045, .006, c=(.20, .19, .18), mat='metal')
    for i in range(17): a = -4.55 + .11 * i; tabla((a, 4.55 + R.random() * .1, .0), (a + R.normal(0, .03), 4.86, 1.25 + R.random() * .25), .09, .02, (0, 1, 0), (.55, .44, .30)) if i > 11 else None
    [palo([(.98, .95 + r * 1.0 * sin(t) * 1. + .35 * k, 1.75 + r * cos(t)) for t in np.linspace(0, 6.3, 28)], .009, c=HIE, mat='hierro', n=5) for k, r in ((0, .30), (.1, .34), (.9, .26), (1.0, .31))]; percha(.97, 3.9, 1.8, -pi / 2, [('lazo', 0), ('nada', 0), ('sombrero', (.12, .10, .08))])
    for i in range(150): a, b = R.normal(-1.3, .8), R.normal(2.2, .8); t = R.random() * 6; (A0 + .6 < a < t0 - .1 and g + .1 < b < B - .6) and palo([(a + .02 * cos(t + k), b + .02 * sin(t + k), .008 + .006 * k) for k in np.linspace(0, 4.5, 7)], .006, c=(.66, .52, .33), mat='paja', n=3)
    pon('wooden_lantern_01', -3.2, 2.7, 1.72 + .5, .4, .8); palo([(-3.2, 2.7, H - .1), (-3.2, 2.7, 2.63)], .004, c=HIE, mat='hierro', n=4); llama(-3.2, 2.7, 2.38); pon('wooden_stool_01', -1.15, 2.2, 0, .3); tope(-1.15, 2.2, .4, .4); pon('wooden_bucket_02', .55, 4.6, 0, 0, .8); tope(.55, 4.6, .45, .45); pon('soga', -4.4, 3.1, 0, 0, .8); tope(-4.4, 3.1, .5, .5); estampa(-1.8, 4.88, 1.85, 0, .3, .4)
    # el cuarto: la cama son tablas sobre dos bancos
    for x in (1.15, 2.65): tabla((4.0 - .44, x + .55, .42), (4.0 + .46, x + .55, .42), .2, .05, c=MED); [tabla((4.0 + s * .34, x + .47 + q * .16, 0), (4.0 + s * .30, x + .55, .41), .05, .04, (1, 0, 0), MED) for s in (-1, 1) for q in (0, 1)]
    for i in range(4): tabla((3.66 + .225 * i, 1.35, .46), (3.66 + .225 * i, 3.45, .46), .215, .028, c=CLA)
    with en(4.0, 2.4, 0, pi / 2): colchon(0, 0, .475, 1.95, .86, (.48, .44, .38), .12); manta(.24, 0, .48, 1.4, .86, (.10, .13, .17), (.40, .34, .25), .17, .135); almohada(-.72, 0, .59)
    tope(4.02, 2.4, .95, 2.1); pon('baul', 1.72, 4.4, 0, 0, .8); tope(1.72, 4.4, .5, 1.); pon('wooden_crate_01', 4.35, 4.35, 0, 0, 1.15); tope(4.35, 4.35, .9, .5); pon('wooden_candlestick', 4.2, 4.35, .40, 0, 1.2); vela(4.2, 4.35, .57, .12); jarra(4.5, 4.35, .4, .9); pon('brass_pot_02', 2.9, 4.6, .44, .4); pon('wooden_stool_01', 2.9, 4.6, 0, 0, 1); tope(2.9, 4.6, .42, .42); crucifijo(4.70, 2.4, 1.75, -pi / 2, .9); percha(1.35, 1.3, 1.7, pi / 2, [('poncho', (.11, .13, .17)), ('nada', 0)]); K.tela('arpillera', lambda u, v: (2.45 + u * .75, 1.5 + v * 1.6, .006 + .002 * sin(u * 20)), 6, 12, (.38, .30, .18), 2)
    # afuera: barriles terminados y duelas estacionandose contra la pared
    for n, a, b, e in (('wine_barrel_01', -4.55, -.55, 1.), ('barrica', -3.75, -.62, 1.)): pon(n, a, b, -.06, R.random() * 6, e); tope(a, b, .8, .8)
    for i in range(13): a = -.75 + .135 * i; tabla((a, -.50 + R.normal(0, .03), -.08), (a + R.normal(0, .03), -.04, 1.30 + R.random() * .22), .10, .022, (0, 1, 0), (.52, .42, .30))
    tope(.05, -.3, 1.9, .55); pon('wooden_crate_01', 4.35, -.45, -.06, .1, 1.2); tope(4.35, -.45, 1.0, .5)
    return dict(hoja=dict(a=p[0] + .05, b=.22, w=.74, h=2.28, c=V, abre=1.55), dueno=[-3.2, 2.25], adentro=[-2.2, 1.6], cama=[3.2, 2.4], cuarto=[2.3, 2.7], alto=H + .6, caja=[A0, A1, 0, B], puerta=[(p[0] + p[1]) / 2, 0])
def enterrado(A0, A1, B, mat, c):
    for o, u, L in (((A0, 0, -.6), (1, 0, 0), A1 - A0), ((A1, 0, -.6), (0, 1, 0), B), ((A1, B, -.6), (-1, 0, 0), A1 - A0), ((A0, B, -.6), (0, -1, 0), B)): cara(mat, o, u, (0, 0, 1), L, .6, c, paso=.3, torcida=False)
CASAS = [('viuda', viuda), ('parda', parda), ('tonelero', tonelero)]

# ---------- la luz. Las mismas cuentas que luz(), en visor.js y en prototipos/mundo.js ----------
ABIERTO = json.load(open(os.path.join(RAIZ, 'recursos', 'tex', 'luz.json')))
def lin(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def suave(a, b, v): v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v)
def hora(h):                                                         # de donde viene el sol (en a, b, z) y con cuanta fuerza
    br, lat, dec = .19, math.radians(-34.6), math.radians(15); H = math.radians((h - 12) * 15); sn = sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H); n = sin(dec) - sn * sin(lat); e = -cos(dec) * sin(H) * cos(lat); l = math.hypot(n, e); ce = math.sqrt(1 - sn * sn)
    c = lin('#ff9a55') + (lin('#ffeccd') - lin('#ff9a55')) * suave(0, .46, sn); I = (3.6 + (7.4 - 3.6) * suave(.02, .42, sn)) * (1 - br * .55); return v3(-e / l * ce, -n / l * ce, sn), c * I / pi
MOM = [('manana', *hora(8.8), np.array(ABIERTO['manana']['abierto']) * 1.75, float(0)), ('atardecer', *hora(16.9), np.array(ABIERTO['atardecer']['abierto']) * 1.9, .5), ('noche', v3(0, 0, 1), np.zeros(3), np.array(ABIERTO['noche']['abierto']), 1.)]
FUEGO = np.array([1., .53, .21]) * 1.7 * .36 * .42                    # cada llama
ALB = {'cal': .8, 'cal_interior': .8, 'cal_rosa': .8, 'madera': .25, 'tapia': 1., 'vereda': .9, 'bovedilla': .8, 'azotea': .8, 'ladrillo': .8, 'quincha': .9, 'cana': .33, 'arpillera': .35, 'tela': .5, 'alfombra': .15, 'cristo': .1}
G = {}
def inicia():
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    G['ESC'] = rs.EmbreeScene(); TriangleMesh(G['ESC'], G['V'][G['F']].astype(np.float32))
def ve(O, U, q): return G['ESC'].run(O.astype(np.float32), U.astype(np.float32), query='DISTANCE') > q
def velas(P, N, r):
    A = np.zeros((len(P), 3)); D = np.zeros((len(P), 3))
    for l in G['VEL']:
        d = l + r.normal(0, .012, (len(P), 3)) - P; r2 = (d * d).sum(1); q = np.sqrt(r2); u = d / q[:, None]; c = np.full(len(P), .25) if N is None else (u * N).sum(1); k = np.flatnonzero((c > 0) & (r2 < 140)); e = np.zeros(len(P))
        if len(k): e[k] = (1 - r2[k] / 150) ** 2 * c[k] / (r2[k] * .55 + .35) * ve(P[k] + (0 if N is None else N[k] * .006), u[k], q[k] - .05)
        A += e[:, None] * FUEGO; D += u * (e * FUEGO.mean())[:, None]
    return A, D
def mira(O, U):                                                      # lo que llega por cada rayo, en los tres momentos
    h = G['ESC'].run(O.astype(np.float32), U.astype(np.float32), output=1); p = h['primID']; L = np.zeros((len(O), 3, 3)); no = p < 0; L[no] = G['CIELO'] * np.clip(U[no, 2:3] * 30 + .5, 0, 1)[:, None]
    k = np.flatnonzero(~no); L[k] = G['SALE'][p[k]]; h['tfar'][k[(G['FN'][p[k]] * U[k]).sum(1) > 0]] *= -1; return L, h['tfar']  # negativo: la cara se ve de atras
def base(N): T = np.where(np.abs(N[:, 2:3]) > .9, [[1., 0, 0]], [[0., 0, 1]]); T = np.cross(T, N); T /= np.linalg.norm(T, axis=1, keepdims=True); return T, np.cross(N, T)
def junta(x):
    P, N, sem, nr = x; r = np.random.default_rng(sem); T, B = base(N); g = r.random((len(P), 2)); Q = np.zeros((len(P), 3, 3)); mal = np.zeros(len(P))
    for k in range(nr): u = (g[:, 0] + (k + .5) / nr) % 1; f = ((g[:, 1] + k * .6180339887) % 1 * 2 * pi)[:, None]; ra = np.sqrt(u)[:, None]; l, t = mira(P + N * .008, T * ra * np.cos(f) + B * ra * np.sin(f) + N * np.sqrt(np.maximum(0, 1 - ra * ra))); Q += l; mal += (t < 0) & (t > -.7)
    return np.concatenate([(Q / nr + velas(P, N, r)[0][:, None] * G['ARDE']).reshape(len(P), 9), (mal / nr)[:, None]], 1)
def esfera(x):
    P, _, sem, nr = x; r = np.random.default_rng(sem); g = r.random((len(P), 2)); A = np.zeros((len(P), 3, 3)); D = np.zeros((len(P), 3, 3)); mal = np.zeros(len(P))
    for k in range(nr): z = 1 - 2 * ((g[:, 0] + (k + .5) / nr) % 1); f = (g[:, 1] + k * .6180339887) % 1 * 2 * pi; s = np.sqrt(np.maximum(0, 1 - z * z)); U = np.stack([s * np.cos(f), s * np.sin(f), z], 1); L, t = mira(P, U); mal += np.abs(t) < .07; A += L; D += L.mean(2)[:, :, None] * U[:, None]
    a, d = velas(P, None, r); return np.concatenate([(A / nr + a[:, None] * G['ARDE']).reshape(len(P), 9), (D / nr + d[:, None] * G['ARDE']).reshape(len(P), 9), (mal / nr)[:, None]], 1)
def corre(fn, P, N, nr): L = 6000; return np.concatenate(G['POOL'](fn, [(P[i:i + L], None if N is None else N[i:i + L], i, nr) for i in range(0, len(P), L)]))
def tapa_huecos(Q, F):                                                # un punto que quedo metido adentro de otra pared (en los rincones) no sirve: toma la luz de los de al lado
    L, mal = Q[:, :9].copy(), Q[:, 9] > .22; E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]])
    for _ in range(5): e = E[mal[E[:, 0]] & ~mal[E[:, 1]]]; s, n = np.zeros_like(L), np.zeros(len(L)); np.add.at(s, e[:, 0], L[e[:, 1]]); np.add.at(n, e[:, 0], 1); k = n > 0; L[k] = s[k] / n[k][:, None]; mal &= ~k
    return L.reshape(-1, 3, 3)
def normales(V, F): n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], n) for i in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9), n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

def main():
    solo = os.environ.get('CASA'); bin_, J = bytearray(), dict(momentos=[m[0] for m in MOM], casas={})
    def mete(a): 
        while len(bin_) % 4: bin_.append(0)
        o = len(bin_); bin_.extend(np.ascontiguousarray(a).tobytes()); return o
    for nombre, hace in CASAS:
        if solo and nombre != solo: continue
        t0 = time.time(); K.A.clear(); PONE.clear(); VELAS.clear(); TOPES.clear(); MUROS.clear(); K.R = R; CARAS.clear(); K.nodo = 'casa'; info = hace(); arma(); h = info['hoja']; K.nodo = 'hoja'; hoja(h['w'], h['h'], h['c'])
        juntas = {}
        for (nd, m), L in K.A.items():
            V, F, UV, C, k = [], [], [], [], 0
            for v, f, u, c in L: V.append(v); F.append(f + k); UV.append(u); C.append(c); k += len(v)
            juntas[nd, m] = [np.concatenate(x) for x in (V, F, UV, C)]
        # lo que tapa y devuelve luz: todo lo de la casa menos la hoja, el piso de afuera, y una caja por cada mueble bajado
        VV, FF, AL, k, de, JT = [], [], [], 0, {}, []
        for (nd, m), (V, F, UV, C) in juntas.items():
            if nd != 'casa': continue
            de[m] = (k, len(V)); VV.append(V); FF.append(F + k); AL.append(np.clip(C[F[:, 0]] * ALB.get(m.lstrip('='), .8 if m[0] == '=' else .9), .01, .85)); k += len(V)
        nprop = k; ext = [(-60., -60., -.02), (60., -60., -.02), (60., 60., -.02), (-60., 60., -.02)]; VV.append(np.array(ext)); FF.append(np.array([(0, 1, 2), (0, 2, 3)]) + k); AL.append(np.tile([.17, .12, .075], (2, 1))); k += 4
        for n, M, t in PONE:
            lo_, hi_ = CAJA[n]; q = (lo_ + hi_) / 2 + np.array([(x, y, z) for z in (-1, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]) * (hi_ - lo_) * np.array([.42, .42, .46])
            if n in ('fogon', 'wooden_lantern_01', 'palmatoria', 'tresvelas', 'candelabro', 'wooden_candlestick', 'marco'): continue
            VV.append(q @ M[:3, :3].T + M[:3, 3]); FF.append(np.array([(0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7), (0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7)]) + k); AL.append(np.tile([.13, .085, .05], (12, 1))); k += 8
        V, F, AL = np.concatenate(VV), np.concatenate(FF), np.concatenate(AL); N, FN = normales(V, F)
        for m, (k0, c0) in de.items():                                # en los cantos redondeados, las dos caras comparten la normal: la luz da la vuelta sin escalon
            if m[0] == '=': JT.append((np.arange(k0, k0 + c0), juntas['casa', m][2][:, 3]))
        k_ = np.concatenate([a[t > 0] for a, t in JT]); _, g_ = np.unique(np.round(V[k_] * 2000).astype(np.int64), axis=0, return_inverse=True); sn = np.zeros((g_.max() + 1, 3)); np.add.at(sn, g_.ravel(), N[k_]); N[k_] = sn[g_.ravel()]; N[k_] /= np.maximum(np.linalg.norm(N[k_], axis=1, keepdims=True), 1e-9); G.update(V=V, F=F, FN=FN, VEL=np.array(VELAS), CIELO=np.stack([m[3] for m in MOM]), ARDE=np.array([.45 if nombre == 'parda' and i == 0 else m[4] for i, m in enumerate(MOM)])[None, :, None], SALE=np.zeros((len(F), 3, 3)))
        inicia(); cen = V[F].mean(1); solB = np.zeros((len(F), 3, 3))
        for i, (_, d, c, _, _) in enumerate(MOM): co = np.maximum(0, FN @ d); k_ = np.flatnonzero(co > 0) if c.any() else []; len(k_) and solB.__setitem__((k_, i), (co[k_] * ve(cen[k_] + FN[k_] * .01, np.tile(d, (len(k_), 1)), 1e5))[:, None] * c)
        # el piso de afuera son dos triangulos enormes: vale el cielo abierto y el sol
        pis = np.flatnonzero(np.all(F >= nprop, 1) & (np.abs(cen).max(1) > 15)); solB[pis] = np.stack([max(0, d[2]) * c for _, d, c, _, _ in MOM]); B = np.zeros((len(V), 3, 3)); X = np.arange(nprop)
        for vez in range(4):
            cae = B[F].mean(1); cae[pis] = G['CIELO'] * .9; np.copyto(G['SALE'], (cae + solB) * AL[:, None]); ult = vez == 3
            with Pool(os.cpu_count(), inicia) as po:
                G['POOL'] = po.map; B[:nprop] = tapa_huecos(corre(junta, V[:nprop], N[:nprop], RAYOS if ult else 48), F[:, :][np.all(F < nprop, 1)])
                if not ult: B[nprop:] = .15 * G['CIELO']
        cae = B[F].mean(1); cae[pis] = G['CIELO'] * .9; np.copyto(G['SALE'], (cae + solB) * AL[:, None])
        # de dia el ojo ve claro un cuarto con una ventanita; la pantalla, no. Adentro se aclara el dia, sin tocar lo de afuera
        a0, a1, b0, b1 = info['caja']; adentro = lambda P: np.clip((np.minimum.reduce([P[:, 0] - a0, a1 - P[:, 0], P[:, 1] - b0, b1 - P[:, 1]]) - .15) / .3, 0, 1)
        for i, k_ in enumerate(ACLARA[nombre]): B[:nprop, i] *= 1 + (k_ - 1) * adentro(V[:nprop])[:, None]
        # la luz en el aire: para la gente y los muebles bajados. La grilla va en los ejes del juego: x = -b, y = z, z = -a
        a0, a1, b0, b1 = info['caja']; lo = v3(a0 - 1.1, b0 - 1.1, .02); hi = v3(a1 + 1.1, b1 + 1.1, info['alto']); n = np.ceil((hi - lo) / .27).astype(int) + 1; ax = [np.linspace(lo[i], hi[i], n[i]) for i in range(3)]; Q = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
        with Pool(os.cpu_count(), inicia) as po: G['POOL'] = po.map; E = corre(esfera, Q, None, max(96, RAYOS))
        for i, k_ in enumerate(ACLARA[nombre]): E[:, [*range(i * 3, i * 3 + 3), *range(9 + i * 3, 12 + i * 3)]] *= (1 + (k_ - 1) * adentro(Q))[:, None]
        A = E[:, :9].reshape(*n, 3, 3); D = E[:, 9:18].reshape(*n, 3, 3); mal = (E[:, 18] > .40).reshape(n)
        for _ in range(4):                                            # los puntos metidos adentro de una pared toman lo de sus vecinos
            w = (~mal).astype(float); sA, sD, sw = np.zeros_like(A), np.zeros_like(D), np.zeros_like(w)
            for e in range(3):
                for s in (-1, 1): r_ = lambda x: np.roll(x, s, e); sA += r_(A * w[..., None, None]); sD += r_(D * w[..., None, None]); sw += r_(w)
            k_ = mal & (sw > 0); A[k_] = sA[k_] / sw[k_][:, None, None]; D[k_] = sD[k_] / sw[k_][:, None, None]; mal &= ~k_
        sal = dict(mallas=[], cosas=[[n_, [round(float(z), 4) for z in M.T.ravel()], list(t)] for n_, M, t in PONE], velas=np.round(VELAS, 3).tolist(), topes=np.round(TOPES, 3).tolist(), muros=np.round(MUROS, 3).tolist(), **info, aire=dict(lo=lo.tolist(), hi=hi.tolist(), n=n.tolist(), top=[], A=[], D=[]))
        for i in range(3):
            a, d = A[..., i, :], D[..., i, :]; top = float(np.percentile(a, 99.7)) * 1.05; A8 = np.sqrt(np.clip(a / top, 0, 1)); D8 = np.clip(2 * d / np.maximum(a.mean(-1, keepdims=True), 1e-6) * .25, -.5, .5); D8 = np.stack([-D8[..., 1], D8[..., 2], -D8[..., 0]], -1) + .5
            for q, l in ((A8, 'A'), (D8, 'D')): q = np.concatenate([q, np.ones((*q.shape[:3], 1))], -1)[::-1, ::-1].transpose(0, 2, 1, 3); sal['aire'][l].append(mete((q * 255 + .5).astype(np.uint8)))      # x mas rapido, despues y, despues z
            sal['aire']['top'].append(round(top, 5))
        for (nd, m), (V_, F_, UV, C) in sorted(juntas.items()):
            CN, UV = UV, UV[:, :2]
            if nd == 'casa': k0, c0 = de[m]; L = B[k0:k0 + c0]; Nn = N[k0:k0 + c0]
            else: L = None; Nn = normales(V_, F_)[0]
            Pt = np.stack([V_[:, 0], V_[:, 2], -V_[:, 1]], 1); Nt = np.stack([Nn[:, 0], Nn[:, 2], -Nn[:, 1]], 1); mn = Pt.min(0); es = np.maximum(Pt.max(0) - mn, 1e-5); ct = float(C.max()); r = dict(n=m.lstrip('='), obra=int(m[0] == '='), de=nd, nv=len(V_), ni=F_.size, min=mn.round(5).tolist(), esc=es.round(5).tolist(), ct=round(ct, 5), uv=[*UV.min(0).round(4).tolist(), *np.maximum(np.ptp(UV, 0), 1e-5).round(5).tolist()])
            r['p'] = mete(np.concatenate([((Pt - mn) / es * 65535 + .5).astype(np.uint16), np.zeros((len(Pt), 1), np.uint16)], 1)); r['no'] = mete(np.concatenate([np.round(Nt * 127).astype(np.int8), np.zeros((len(Pt), 1), np.int8)], 1)); r['c'] = mete(np.concatenate([(np.sqrt(C / ct) * 255 + .5).astype(np.uint8), np.full((len(C), 1), 255, np.uint8)], 1)); r['u'] = mete(((UV - np.array(r['uv'][:2])) / np.array(r['uv'][2:]) * 65535 + .5).clip(0, 65535).astype(np.uint16)); r['i'] = mete(F_.astype(np.uint32 if len(V_) > 65535 else np.uint16))
            if m[0] == '=': r['cara'] = mete(np.concatenate([np.round(np.stack([CN[:, 0], CN[:, 2], -CN[:, 1]], 1) * 127).astype(np.int8), np.zeros((len(Pt), 1), np.int8)], 1))
            if L is not None: r['l'] = [mete(np.concatenate([(np.sqrt(np.clip(L[:, i] / TOP[i], 0, 1)) * 65535 + .5).astype(np.uint16), np.full((len(L), 1), 65535, np.uint16)], 1)) for i in range(3)]
            sal['mallas'].append(r)
        J['casas'][nombre] = sal; print(f"{nombre}: {sum(r['ni'] for r in sal['mallas']) // 3} triangulos, {nprop} puntos, {time.time() - t0:.0f} s, tope {[round(float(B[:nprop, i].max()), 2) for i in range(3)]}", flush=True)
    J['top'] = TOP; open(os.path.join(SALE, 'cuartos.bin'), 'wb').write(bin_); json.dump(J, open(os.path.join(SALE, 'cuartos.json'), 'w'), separators=(',', ':')); print(round(len(bin_) / 1e6, 1), 'MB')
TOP = [2.4, 1.2, .9]; ACLARA = dict(viuda=(5., 1., 1.), parda=(2.2, 1., 1.), tonelero=(5., 1., 1.))
def dims():
    for f in ('mundo/cabildo/cosas.glb', 'mundo/pulperia/cosas.glb', 'mundo/vida/objetos.glb'):
        b = open(os.path.join(RAIZ, f), 'rb').read(); n = int.from_bytes(b[12:16], 'little'); j = json.loads(b[20:20 + n]); par = {c: i for i, x in enumerate(j['nodes']) for c in x.get('children', [])}
        def local(x):
            if 'matrix' in x: return np.array(x['matrix'], float).reshape(4, 4).T
            M = np.eye(4); q = x.get('rotation', [0, 0, 0, 1]); a, b_, c, w = q; M[:3, :3] = np.array([[1 - 2 * (b_ * b_ + c * c), 2 * (a * b_ - c * w), 2 * (a * c + b_ * w)], [2 * (a * b_ + c * w), 1 - 2 * (a * a + c * c), 2 * (b_ * c - a * w)], [2 * (a * c - b_ * w), 2 * (b_ * c + a * w), 1 - 2 * (a * a + b_ * b_)]]) * np.array(x.get('scale', [1, 1, 1])); M[:3, 3] = x.get('translation', [0, 0, 0]); return M
        for i, x in enumerate(j['nodes']):
            if 'mesh' not in x: continue
            M, q = np.eye(4), i
            while q is not None: M = local(j['nodes'][q]) @ M; q = par.get(q)
            nom = (x['name'] if x.get('name', '').startswith('pz__') or i not in par or 'objetos' in f else j['nodes'][par[i]]['name']).replace('pz__', '')
            for p in j['meshes'][x['mesh']]['primitives']:
                a = j['accessors'][p['attributes']['POSITION']]; k = 32767 if a.get('normalized') else 1; P = np.array([(x_, y_, z_, 1) for x_ in (a['min'][0], a['max'][0]) for y_ in (a['min'][1], a['max'][1]) for z_ in (a['min'][2], a['max'][2])], float); P[:, :3] /= k; P = (P @ M.T)[:, :3]; P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
                u = CAJA.get(nom); CAJA[nom] = (P.min(0), P.max(0)) if u is None else (np.minimum(u[0], P.min(0)), np.maximum(u[1], P.max(0)))
dims()
if __name__ == '__main__': main()
