# La pulperia de la esquina, segun los inventarios y el caso Bazan de 1816 (ver docs/referencias/pulperia.md).
# El edificio y el mostrador son de este proyecto. Los muebles y cacharros son modelos libres (CC0) de Poly Haven y mint.gg.
#   python pulperia.py <carpeta con los modelos>   ->  pulperia.blend
# Ejes: a = por la calle de la plaza, b = por la otra calle, z = arriba. La esquina es (0, 0, 0).
import bpy, json, math, os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import taller as K
from taller import tabla, caja, palo, recta, cuelga, torno, tela, bolsa, teja, malla, suma, en, v3, uni, R
SRC = sys.argv[1] if len(sys.argv) > 1 else 'modelos'; AQUI = os.path.dirname(os.path.abspath(__file__))
LA, LB, G, H, SUBE = 8.6, 7.7, .62, 4.15, .56                        # largo sobre cada calle, espesor de muro, altura del alero, pendiente
PA, PB, ALTP = (.36, 2.10), (.36, 2.10), 2.62                        # las dos puertas, pegadas al poste
VA, VB = (4.75, 5.95, 1.05, 2.45), (4.3, 5.4, 1.05, 2.45); PISO = .14
OSC, MED, CLA, VIEJA = (.30, .31, .33), (.44, .44, .45), (.78, .74, .68), (.62, .66, .70); HIE = (.030, .028, .026)
TELAS = [(.33, .055, .04), (.06, .09, .20), (.50, .43, .31), (.12, .17, .10), (.40, .24, .07), (.60, .55, .45), (.18, .05, .07)]
PONE = []                                                            # modelos bajados: (nombre, matriz, tinte)
def pon(n, a, b, z, g=0, e=1., tinte=(1, 1, 1), M=None):
    with en(a, b, z, g, 1, M): T = K.matriz().copy()
    e = np.broadcast_to(np.asarray(e, float), 3); PONE.append((n, T @ np.diag([*e, 1]), tinte))
VELAS = []                                                           # punta de cada llama
def vela(a, b, z, h=.15, r=.012, chorrea=True):
    pf = [(r * 1.25, 0), (r * 1.05, h * .1), (r, h * .5), (r * .95, h * .93), (r * .55, h), (.002, h * .995)]; torno('sebo', a, b, z, pf, (.74, .64, .44), 10, .05); palo([(a, b, z + h), (a + .002, b, z + h + .012)], .0014, c=(.02, .02, .02), mat='tela', n=4, tosco=0); VELAS.append((a, b, z + h + .03))

# ---------------------------------------------------------------- paredes, piso y techo por adentro
PLANOS = []                                                          # rectangulos lisos: material, esquina, lado u, lado v
def plano(mat, o, u, v): PLANOS.append((mat, v3(*o), v3(*u), v3(*v)))
def pared(o, u, L, alto, huecos, mat='cal_interior'):                # o: esquina abajo; u: hacia donde corre; la cara mira a u x z
    xs = sorted({0, L, *[q for h in huecos for q in h[:2]]})
    for x0, x1 in zip(xs, xs[1:]):
        h = next((h for h in huecos if h[0] <= x0 + 1e-6 and x1 <= h[1] + 1e-6), None)
        for z0, z1 in ([(PISO, alto)] if h is None else [(PISO, h[2]), (h[3], alto)]):
            if z1 - z0 > .01: plano(mat, v3(*o) + v3(*u) * x0 + v3(0, 0, z0), v3(*u) * (x1 - x0), (0, 0, z1 - z0))
I0, IA, IB = G, LA - .42, LB - .42; TRAS = (7.15, 7.95, 0, 2.15)     # puerta a la trastienda
pared((IA, I0, 0), (-1, 0, 0), IA - I0, H, [(IA - VA[1], IA - VA[0], VA[2], VA[3]), (IA - PA[1], IA - I0, 0, ALTP)])
pared((I0, I0, 0), (0, 1, 0), IB - I0, H, [(VB[0] - I0, VB[1] - I0, VB[2], VB[3]), (0, PB[1] - I0, 0, ALTP)])
pared((I0, IB, 0), (1, 0, 0), IA - I0, H, [(TRAS[0] - I0, TRAS[1] - I0, 0, TRAS[3])]); pared((IA, IB, 0), (0, -1, 0), IB - I0, H, [])
plano('ladrillo_piso', (0.02, 0.02, PISO), (LA - .44, 0, 0), (0, LB - .44, 0))
for a0, a1, z0, z1, eje in ((*VA, 0), (*VB, 1)):                       # el derrame de las ventanas
    f = (lambda x, y: (x, y)) if eje == 0 else (lambda x, y: (y, x)); s = 1 if eje == 0 else -1
    for (x, y0, y1, za, zb), m in (((a0, .30, G, z0, z1), 1), ((a1, .30, G, z0, z1), -1)): plano('cal_interior', (*f(x, y0 if m * s > 0 else y1), za), (*f(0, (y1 - y0) * (1 if m * s > 0 else -1)), 0), (0, 0, zb - za))
    plano('cal_interior', (*f(a0, .30), z0), (*f(a1 - a0, 0), 0) if s > 0 else (*f(0, G - .30), 0), (*f(0, G - .30), 0) if s > 0 else (*f(a1 - a0, 0), 0))
with en(TRAS[0] - .05, IB + .02, 0):                                  # la trastienda queda oscura detras de una cortina
    tela('tela', lambda u, v: (-.02 + .92 * u, .06 + .035 * math.sin(u * 26) * (.4 + .6 * v) + .02 * math.sin(u * 9 + 1), 2.12 - 1.93 * v + .01 * math.sin(u * 26)), 60, 14, (.20, .075, .045)); palo(recta((-.12, .05, 2.13), (1.02, .05, 2.13), 6, .003), .014, c=OSC)
caja((TRAS[0] - .05, IB - .02, 1.12), (.10, .10, 2.1), col=OSC); caja((TRAS[1] + .05, IB - .02, 1.12), (.10, .10, 2.1), col=OSC); caja((TRAS[0] + .40, IB - .02, 2.23), (1.12, .13, .13), col=OSC)

# techo a cuatro aguas: cumbrera a lo largo de a
C0, C1, ZC = LB / 2, LA - LB / 2, H + LB / 2 * SUBE; al = lambda d: H + d * SUBE       # d: distancia al borde
for pts in (((0, 0), (LA, 0), (C1, C0), (C0, C0)), ((LA, LB), (0, LB), (C0, C0), (C1, C0)), ((0, LB), (0, 0), (C0, C0), (C0, C0)), ((LA, 0), (LA, LB), (C1, C0), (C1, C0))):
    e0, e1, c1, c0 = [np.array(p, float) for p in pts]; n = 30; Gm = [[(*(e0 + (c0 - e0) * t + ((e1 + (c1 - e1) * t) - (e0 + (c0 - e0) * t)) * s), al(C0 * t) + .10) for s in np.linspace(0, 1, n)] for t in np.linspace(0, 1, 14)]; Gm = np.array(Gm); L = np.linalg.norm(e1 - e0)
    i = np.arange(14 * n).reshape(14, n); a, b, d, e = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); q = Gm.reshape(-1, 3); u = (q[:, :2] - e0) @ ((e1 - e0) / L); w = np.repeat(np.linspace(0, C0 * math.hypot(1, SUBE), 14), n); suma('cana', q, np.concatenate([np.stack([a, d, b], 1), np.stack([a, e, d], 1)]), np.stack([w, u], 1), (.80, .66, .46))
def cabio(a0, b0, a1, b1, r=.052): palo(recta((a0, b0, al(0) + .01), (a1, b1, ZC + .01), 9, .008), r, r * .85, OSC, n=9)
for x in np.arange(.62, LA - .3, .62):
    for s in (0, 1):
        t = min(1, x / C0, (LA - x) / C0); b0 = s * LB; cabio2 = (x, b0 + (C0 - b0) * t); palo(recta((x, b0, al(0) + .01), (*cabio2, al(C0 * t) + .01), 9, .008), .052, .043, OSC, n=9)
for y in np.arange(.62, LB - .3, .62):
    for s in (0, 1): t = min(1, y / C0, (LB - y) / C0); a0 = s * LA; a1 = a0 + ((C0 if s == 0 else C1) - a0) * t; palo(recta((a0, y, al(0) + .01), (a1, y, al(C0 * t) + .01), 9, .008), .052, .043, OSC, n=9)
for a0, b0, a1 in ((0, 0, C0), (0, LB, C0), (LA, 0, C1), (LA, LB, C1)): tabla((a0, b0, H), (a1, C0, ZC), .13, .17, c=OSC, gasto=2)
tabla((C0 - .1, C0, ZC - .06), (C1 + .1, C0, ZC - .06), .15, .2, c=OSC, gasto=2)
for a in (3.05, 5.05): tabla((a, .2, H - .06), (a, LB - .2, H - .06), .17, .22, c=OSC, gasto=2.4); caja((a, C0, (H + ZC) / 2), (.15, .15, ZC - H - .1), col=OSC); [tabla((a, C0 - s * 1.35, H + .04), (a, C0 - s * .08, H + 1.35), .10, .11, c=OSC, gasto=2) for s in (-1, 1)]

# altillo: cuatro palmas y tablas, "como 45 varas" en el caso Bazan
ZA = 2.72; A0 = 5.75
for a in (A0, 6.6, 7.4, 8.05): palo(recta((a, .45, ZA - .10), (a, LB - .3, ZA - .10), 14, .009), .105, .088, OSC, n=12, tosco=.05)
b = .64
while b < IB - .05: w = min(R.uniform(.17, .27), IB - b); tabla((A0 - .10 + R.normal(0, .012), b + w / 2, ZA + .02), (IA - .01, b + w / 2, ZA + .02), w - .008, .032, c=MED, gasto=1.6); b += w
palo(recta((A0, 2.75, PISO), (A0, 2.75, ZA - .18), 10, .006), .115, .095, OSC, n=12, tosco=.06); tabla((A0, 2.25, ZA - .235), (A0, 3.25, ZA - .235), .17, .11, c=OSC, gasto=2.5)
for s in (-1, 1): palo(recta((A0 - .95, 1.12 + s * .19, PISO), (A0 - .10, 1.12 + s * .19, ZA + .62), 9, .005), .034, .028, MED, n=8)          # escalera de mano
for i in range(9): t = (.30 + i * .335) / (ZA + .62 - PISO); x = A0 - .95 + .85 * t; palo(recta((x, .90, PISO + t * (ZA + .62 - PISO)), (x, 1.34, PISO + t * (ZA + .62 - PISO)), 3, .003), .017, c=CLA, n=7)

# ---------------------------------------------------------------- mostrador de tablas viejas, con la tapa que se levanta
M0, M1, MB, AN, ALTM = 2.05, 6.35, 4.72, .62, 1.04
b = 0
for w in (.215, .19, .225): tabla((M0 - .05 + R.normal(0, .01), MB + b + w / 2, PISO + ALTM), (M1 + .06, MB + b + w / 2, PISO + ALTM), w - .004, .05, c=MED, gasto=2.6); b += w
x = M0
while x < M1 - .02: w = min(R.uniform(.15, .24), M1 - x); tabla((x + w / 2, MB + .06, PISO + .06), (x + w / 2, MB + .06, PISO + ALTM - .03), w - .006, .028, (0, -1, 0), MED if R.random() < .6 else OSC, gasto=1.8); x += w
tabla((M0, MB + .045, PISO + .075), (M1, MB + .045, PISO + .075), .13, .03, (0, -1, 0), OSC, gasto=2.2); tabla((M0, MB + .043, PISO + ALTM - .09), (M1, MB + .043, PISO + ALTM - .09), .11, .03, (0, -1, 0), OSC, gasto=1.6)
for a in (M0 + .03, M1 - .03): [tabla((a, y, PISO), (a, y, PISO + ALTM - .03), .18, .03, (1, 0, 0), OSC) for y in (MB + .15, MB + .33, MB + .51)]
[caja((a, MB + .5, PISO + .5), (.07, .07, 1.0), col=OSC) for a in (3.4, 4.9)]; tabla((M0, MB + .36, PISO + .42), (M1, MB + .36, PISO + .42), .46, .028, c=MED)
caja((4.15, MB + .50, PISO + .88), (.52, .10, .16), col=MED); torno('hierro', 4.15, MB + .56, PISO + .87, [(.018, 0), (.022, .012), (.012, .02), (.001, .022)], HIE, 8)     # el cajon de la plata
tabla((M0 - .09, MB + .30, PISO + ALTM + .01), (I0 + .02, MB + .30, PISO + ALTM + .01), .40, .038, c=CLA, gasto=2)
# estanterias: tres modulos de un mueble gastado, contra la pared
for i, a in enumerate((1.75, 3.15, 4.55, 5.95)): pon('wooden_bookshelf_worn', a, IB - .24, PISO, math.pi if i % 2 else 0, (1, .72, 1.02), (.46, .40, .34))
ESTANTES = [PISO + z * 1.02 + .003 for z in (.11, .39, .67, .96, 1.28, 1.66, 2.06)]

VID = [(.018, .032, .012), (.022, .026, .010), (.030, .040, .022), (.035, .020, .008)]
def botella(a, b, z, e=1., llena=True):                               # negra o verde oscura, de hombro redondo y pico largo, como las de 1800
    c = VID[R.integers(4)]; t = R.random()
    if t < .72: pf = [(.002, .012), (.036, .001), (.043, .006), (.044, .05), (.043, .130), (.036, .158), (.022, .178), (.016, .20), (.0135, .245), (.0175, .248), (.0175, .256), (.0135, .259), (.0135, .268), (.010, .268)]
    else: pf = [(.002, .01), (.046, .001), (.057, .012), (.062, .05), (.054, .095), (.032, .125), (.019, .15), (.015, .20), (.018, .203), (.018, .211), (.014, .214), (.013, .222), (.010, .222)]
    torno('vidrio', a, b, z, [(r * e, h * e) for r, h in pf], c, 14)
    if llena: torno('madera', a, b, z + pf[-1][1] * e - .012, [(.0098, 0), (.0105, .022), (.001, .023)], CLA, 8)
def limeta(a, b, z, g=0):                                             # frasco cuadrado de ginebra
    with en(a, b, z, g): q = math.pi / 4; c = K.tono(VID[1], .1); f = np.array([(math.cos(q + i * q * 2 + d) * 1.0, math.sin(q + i * q * 2 + d)) for i in range(4) for d in (-.13, .13)] ); f = np.vstack([f, f[:1]]); malla('vidrio', [[(x * r, y * r, h) for x, y in f] for r, h in ((.044, 0), (.046, .01), (.058, .19), (.054, .205), (.02, .222), (.017, .245), (.021, .247), (.021, .256), (.012, .257))], c)
def vaso(a, b, z, e=1.): torno('vidrio', a, b, z, [(.001, .004), (.026 * e, 0), (.028 * e, .01), (.033 * e, .075 * e), (.031 * e, .075 * e), (.026 * e, .014), (.001, .012)], (.10, .11, .095), 12)
LOZA = (.62, .57, .47)
def plato(a, b, z, e=1.): torno('loza', a, b, z, [(.05 * e, 0), (.055 * e, .006), (.10 * e, .02), (.115 * e, .024), (.10 * e, .025), (.052 * e, .010), (.001, .009)], LOZA, 20)
def jarro(a, b, z, e=1., c=(.34, .15, .07), g=0):
    torno('loza' if c is LOZA else 'barro', a, b, z, [(x * e, h * e) for x, h in ((.002, 0), (.042, 0), (.055, .03), (.060, .07), (.050, .115), (.038, .145), (.041, .17), (.044, .175), (.040, .174), (.036, .145))], c, 16, .015)
    palo([(a + math.cos(g) * r * e, b + math.sin(g) * r * e, z + h * e) for r, h in ((.040, .160), (.070, .162), (.088, .130), (.080, .090), (.056, .065))], .0075 * e, c=c, mat='loza' if c is LOZA else 'barro', n=7, tosco=.02)
def generos(a, b, z, an=.30, pro=.26, n=3):                            # piezas de tela dobladas
    for i in range(n):
        h = R.uniform(.045, .075); w, d = an / 2 * R.uniform(.92, 1), pro / 2 * R.uniform(.93, 1); f = R.random(3) * 6
        pf = [(-1, 0), (-1.03, .25), (-1, .5), (-.97, .52), (-1.03, .75), (-.98, 1), (0, 1.06), (.98, 1), (1.03, .7), (1, .45), (1.02, .2), (1, 0)]
        with en(a, b, z, R.normal(0, .05)): c = K.tono(TELAS[R.integers(7)], .12); malla('tela', [[(x * w + .004 * math.sin(q * 5 + f[0]), q * d, y * h + .004 * math.sin(q * 6 + x * 3 + f[1])) for x, y in pf] for q in np.linspace(-1, 1, 7)], c, 1., da_vuelta=True); [suma('tela', [(x * w, s * d, y * h) for x, y in pf], [(0, j, j + 1)[::s] for j in range(1, 11)], np.array(pf) * .2, c * .8) for s in (-1, 1)]
        z += h
def velas_colgadas(a, b, z, n=7):                                     # las velas de sebo se vendian colgadas del pabilo, en una varilla
    palo(recta((a - n * .021, b, z), (a + n * .021, b, z), 3), .008, c=CLA, n=6)
    for i in range(n): x = a + (i - n / 2 + .5) * .04; palo([(x, b, z), (x + R.normal(0, .003), b + .009, z - .05)], .0016, c=(.5, .42, .3), mat='tela', n=4, tosco=0); torno('sebo', x, b + .009, z - .26, [(.003, 0), (.013, .008), (.0125, .1), (.010, .19), (.003, .215)], (.72, .62, .42), 8, .04)
def ristra(a, b, z, L=.8):                                            # ajos trenzados
    palo(cuelga((a, b, z), (a, b, z - L), 0, 8), .011, c=(.45, .36, .2), mat='tela', n=6, tosco=.2); k = int(L / .023)
    for i in range(k): g = i * 2.4 + R.normal(0, .3); pon('ajo', a + math.cos(g) * .034, b + math.sin(g) * .034, z - .06 - i * .023, g, .029 * R.uniform(.85, 1.15), (.95, .88, .78), None)
def embutido(a, b, z, L=.34, c=(.13, .035, .022)): palo([(a + .05 * math.cos(t * math.pi) , b, z - .10 - abs(L) * math.sin(t * math.pi) ** .7) for t in np.linspace(0, 1, 18)], .015, .015, c, 'cuero', 10, .07); [palo([(a, b, z + .08), (a + s * .05, b, z - .10)], .002, c=(.5, .42, .3), mat='tela', n=4, tosco=0) for s in (-1, 1)]
def rollo(a, b, z, r=.15, n=5, c=(.34, .25, .14), eje=0):             # soga o lazo colgado de un clavo
    P = [(math.cos(t) * (r + .006 * math.sin(t * 3.1 + 1)) , .012 * math.sin(t * 1.7) + .006 * (t / 6.28), math.sin(t) * (r * 1.35)) for t in np.linspace(0, 6.28 * n, 26 * n)]
    with en(a, b, z - r * 1.3, eje): palo(P, .0085, c=c, mat='tela', n=6, tosco=.03)
# lo que hay en los estantes: abajo lo pesado, arriba las botellas
def llena(a0, a1, z, que):
    a = a0; y = IB - .24
    while a < a1:
        q = que[R.integers(len(que))]
        if q == 'botella': botella(a, y + R.normal(0, .03), z, R.uniform(.92, 1.06)); (R.random() < .6) and botella(a + R.normal(0, .02), y + .11, z, .98); a += R.uniform(.095, .14)
        elif q == 'limeta': limeta(a + .03, y + R.normal(0, .02), z, R.normal(0, .12)); a += R.uniform(.13, .16)
        elif q == 'jarro': jarro(a + .06, y + R.normal(0, .02), z, R.uniform(.85, 1.15), LOZA if R.random() < .4 else (.34, .15, .07), R.random() * 6); a += R.uniform(.17, .22)
        elif q == 'genero': generos(a + .16, y - .01, z, .30, .27, R.integers(2, 5)); a += .345
        elif q == 'plato': [plato(a + .11, y, z + i * .011, 1.) for i in range(R.integers(4, 9))]; a += .26
        elif q == 'gres': e = R.uniform(.135, .16); pon('antique-stoneware-jug', a + .10, y, z, R.random() * 6, e, (.80, .72, .62)); a += .22
        elif q == 'olla': pon('ceramic_pot', a + .16, y, z, R.random() * 6, .42, (.95, .88, .8)); a += .33
        elif q == 'nada': a += R.uniform(.06, .14)
MOD = [(1.75 - .60, 1.75 + .60), (3.15 - .60, 3.15 + .60), (4.55 - .60, 4.55 + .60), (5.95 - .60, 5.95 + .60)]
QUE = [('olla', 'olla', 'nada', 'genero'), ('plato', 'jarro', 'olla'), ('genero', 'genero', 'jarro'), ('botella', 'genero', 'limeta'), ('gres', 'botella', 'limeta', 'botella'), ('botella', 'gres', 'botella', 'limeta')]
for j, (a0, a1) in enumerate(MOD):
    for k, z in enumerate(ESTANTES[:6]): llena(a0 + .05, a1 - .05, z, QUE[k])
    k = R.integers(3); pon(['wicker_basket_01', 'wicker_basket_02', 'wooden_crate_01'][j % 3], (a0 + a1) / 2 - .2, IB - .26, ESTANTES[6] + .02, R.normal(0, .2), [1, 1, .8][j % 3]); bolsa((a0 + a1) / 2 + .32, IB - .25, ESTANTES[6] + .02, .13, .30, 0)

# sobre el mostrador
Z = PISO + ALTM + .026
for a, b in ((2.45, .22), (2.56, .29), (3.55, .16), (4.72, .20), (4.84, .14)): vaso(a, MB + b, Z, R.uniform(.95, 1.1))
botella(2.62, MB + .16, Z); botella(4.95, MB + .30, Z, 1.05); jarro(3.40, MB + .28, Z, 1.25, g=2.6); limeta(3.66, MB + .33, Z, .3)
pon('wooden_cutting_board', 5.55, MB + .30, Z, .25, .9, (.75, .65, .55)); pon('pan', 5.58, MB + .30, Z + .035, 1, .105, (.85, .72, .60)); pon('wooden_bowl_02', 6.05, MB + .32, Z, .4, 1.5, (.6, .5, .4))
pon('wooden_candlestick', 3.02, MB + .34, Z, 0, 1.0, (.8, .7, .6)); vela(3.02, MB + .34, Z + .165, .12, .013)
with en(4.18, MB + .33, Z):                                          # balanza de cruz
    torno('metal', 0, 0, 0, [(.07, 0), (.072, .012), (.03, .022), (.011, .04), (.010, .24), (.018, .25), (.010, .27), (.009, .43), (.014, .44), (.001, .47)], (.30, .20, .08), 14); palo([(-.23, 0, .40), (-.12, 0, .425), (0, 0, .43), (.12, 0, .425), (.23, 0, .40)], .006, c=(.30, .20, .08), mat='metal', n=8, tosco=0)
    for s in (-1, 1): z = .13 + s * .015; torno('metal', s * .23, 0, z, [(.001, 0), (.05, .004), (.085, .022), (.083, .022), (.05, .007), (.001, .003)], (.30, .20, .08), 18); [palo([(s * .23, 0, .395), (s * .23 + .083 * math.cos(q), .083 * math.sin(q), z + .02)], .0012, c=(.2, .15, .08), mat='metal', n=4, tosco=0) for q in (0, 2.09, 4.19)]
# colgado de las palmas del altillo y del tirante, arriba del mostrador
for a, b in ((A0 - .16, 5.3), (A0 - .16, 5.62)): ristra(a, b, ZA - .10, .72)
palo(recta((3.05, 3.85, 2.78), (5.05, 3.85, 2.78), 8, .004), .022, c=OSC); [palo([(a, 3.85, H - .15), (a, 3.85, 2.78)], .005, c=(.34, .25, .14), mat='tela', n=5) for a in (3.12, 4.98)]; [palo([(a, 3.85, H - .15), (a, 3.86, H + .05)], .005, c=(.34, .25, .14), mat='tela', n=5) for a in (3.12, 4.98)]
for a in (3.32, 3.62): velas_colgadas(a, 3.85, 2.72)
[embutido(a, 3.85, 2.68, L) for a, L in ((3.88, .24), (3.95, .30), (4.05, .26), (4.12, .31), (4.19, .23))]; pon('brass_pot_02', 4.42, 3.85, 2.42, 0, .9, (1, .85, .7)); [palo([(4.42 + s * .13, 3.85, 2.52), (4.42, 3.85, 2.77)], .003, c=HIE, mat='hierro', n=4, tosco=0) for s in (-1, 1)]; pon('wicker_basket_01', 4.80, 3.85, 2.36, .1, .9); [palo([(4.80 + s * .16, 3.85, 2.46), (4.80, 3.85, 2.77)], .004, c=(.3, .22, .12), mat='tela', n=4) for s in (-1, 1)]
for a, r, c in ((2.55, .14, (.34, .25, .14)), (2.95, .12, (.13, .07, .04)), (3.30, .15, (.15, .08, .045))): palo([(a, G - .02, 2.12), (a, G + .07, 2.14)], .009, c=OSC, n=6); rollo(a, G + .05, 2.13, r, c=c)

# ---------------------------------------------------------------- el salon
def banco(a, b, L=1.5, g=0):
    with en(a, b, PISO, g): tabla((-L / 2, 0, .44), (L / 2, 0, .44), .27, .05, c=MED, gasto=3); [palo(recta((s * (L / 2 - .16), q * .07, .42), (s * (L / 2 - .10), q * .12, 0), 4, .003), .026, .022, OSC, n=8) for s in (-1, 1) for q in (-1, 1)]
def mesa(a, b, L=1.45, W=.82, g=0, alto=.74):
    with en(a, b, PISO, g):
        x = -W / 2
        for w in (W * .27, W * .24, W * .26, W * .23): tabla((-L / 2 + R.normal(0, .01), x + w / 2, alto), (L / 2 + R.normal(0, .01), x + w / 2, alto), w - .004, .042, c=MED, gasto=2.8); x += w
        [tabla((s * (L / 2 - .12), q * (W / 2 - .10), 0), (s * (L / 2 - .12), q * (W / 2 - .10), alto - .02), .07, .07, (1, 0, 0), OSC, gasto=2) for s in (-1, 1) for q in (-1, 1)]; [tabla((-L / 2 + .12, q * (W / 2 - .10), alto - .08), (L / 2 - .12, q * (W / 2 - .10), alto - .08), .10, .026, (0, 1, 0), OSC) for q in (-1, 1)]; [tabla((s * (L / 2 - .12), -W / 2 + .10, alto - .08), (s * (L / 2 - .12), W / 2 - .10, alto - .08), .10, .026, (1, 0, 0), OSC) for s in (-1, 1)]; tabla((-L / 2 + .12, 0, .16), (L / 2 - .12, 0, .16), .08, .03, c=OSC); [tabla((s * (L / 2 - .12), -W / 2 + .1, .16), (s * (L / 2 - .12), W / 2 - .1, .16), .08, .03, c=OSC) for s in (-1, 1)]
def naipe(a, b, z, g): c, s = math.cos(g), math.sin(g); f = lambda x, y: (a + x * c - y * s, b + x * s + y * c, z); malla('naipe', [[f(-.028, -.045), f(.028, -.045)], [f(-.028, .045), f(.028, .045)]], (.55, .48, .34), 1 / .09)
MESA = (7.0, 2.05); mesa(*MESA, 1.5, .84, .06); banco(MESA[0] + .02, MESA[1] + .80, 1.5, .03); pon('wooden_stool_01', MESA[0] - 1.02, MESA[1] + .02, PISO, .4, 1.02, (.62, .52, .44)); pon('wooden_stool_01', MESA[0] - .35, MESA[1] - .72, PISO, 1.7, 1.02, (.62, .52, .44)); pon('wooden_stool_01', MESA[0] + .45, MESA[1] - .74, PISO, 2.9, 1., (.55, .45, .38))
ZM = PISO + .763; botella(MESA[0] - .05, MESA[1] + .10, ZM); vela(MESA[0] - .05, MESA[1] + .10, ZM + .262, .075, .012)
[naipe(MESA[0] + x, MESA[1] + y, ZM + .001 + i * .0004, g) for i, (x, y, g) in enumerate(((-.45, .10, .3), (-.40, .04, .1), (-.35, .06, -.2), (.10, -.18, 1.2), (.18, -.10, .9), (.02, -.05, 2.2), (.33, .20, .4), (.38, .14, .1), (.31, -.24, -.7), (.05, .24, 1.7)))]; vaso(MESA[0] - .52, MESA[1] - .16, ZM); vaso(MESA[0] + .52, MESA[1] - .02, ZM); jarro(MESA[0] + .28, MESA[1] + .02, ZM, 1.15, g=1)
mesa(3.25, 2.55, 1.05, .72, -.12, .72); pon('wooden_stool_01', 3.0, 3.22, PISO, 0, 1.02, (.62, .52, .44)); pon('wooden_stool_01', 4.02, 2.42, PISO, 2, 1.02, (.55, .45, .38)); ZN = PISO + .743; vaso(3.05, 2.70, ZN); vaso(3.55, 2.42, ZN); jarro(3.30, 2.60, ZN, 1.3, g=4); pon('carved_wooden_plate', 3.45, 2.70, ZN, 1, .85, (.75, .65, .55)); pon('pan', 3.45, 2.70, ZN + .02, 2, .075, (.85, .72, .6))
banco(3.75, 1.02, 1.55, 0)                                            # el del payador, de espaldas a la calle
# barriles: dos pipas acostadas sobre su burro contra la pared del fondo, y otros parados
ACO = np.array([[0, 0, 1, 0], [0, 1, 0, 0], [-1, 0, 0, 0], [0, 0, 0, 1.]])
for b in (4.05, 4.88): pon('wine_barrel_01', 7.26, b, PISO + .72, 0, 1.0, (.72, .62, .55), ACO)
for a in (7.42, 7.92): tabla((a, 3.55, PISO + .22), (a, 5.35, PISO + .22), .12, .13, c=OSC, gasto=2); [caja((a, b, PISO + .08), (.10, .10, .16), col=OSC) for b in (3.7, 4.45, 5.2)]
for b in (4.05, 4.88): palo([(7.16, b, PISO + .47), (7.27, b, PISO + .47)], .014, .018, CLA, n=8); palo([(7.18, b, PISO + .44), (7.18, b, PISO + .56)], .009, c=CLA, n=7)
pon('wooden_bucket_02', 6.92, 4.05, PISO, 1, .62, (.8, .7, .6)); pon('wine_barrel_01', 1.18, 3.05, PISO, .6, .92, (.66, .56, .48)); pon('wine_barrel_01', 1.10, 3.86, PISO, 2.2, 1., (.72, .62, .55)); botella(1.12, 3.02, PISO + .80, 1.); vaso(1.28, 3.12, PISO + .80); pon('wooden_bucket_01', 1.10, 3.86, PISO + .872, .5, .8, (.8, .7, .6))
[bolsa(*p) for p in ((7.72, 6.2, PISO, .28, .76, .4), (7.70, 5.68, PISO, .25, .66, 1.2), (6.98, 5.85, PISO, .27, .70, 2.))]; bolsa(7.35, 6.02, PISO + .62, .23, .62, .5, acostada=True); pon('wooden_crate_01', 6.75, 6.75, PISO, .1, .95, (.7, .6, .5)); pon('ceramic_pot', 6.72, 6.75, PISO + .34, 0, .5); pon('wooden_broom', .84, 4.6, PISO + .02, 1.6, .95)
# en el altillo: bolsas, cajones, canastos, cueros
[bolsa(*p) for p in ((6.15, 1.6, ZA + .04, .26, .70, .3), (6.25, 2.2, ZA + .04, .24, .62, 1.), (6.30, 5.9, ZA + .04, .27, .7, 2.), (6.9, 1.9, ZA + .04, .26, .72, .2))]; bolsa(6.2, 1.92, ZA + .52, .21, .56, 1.3, acostada=True)
pon('wooden_crate_01', 6.15, 3.3, ZA + .04, .3, 1.05, (.7, .6, .5)); pon('wooden_crate_01', 6.2, 4.25, ZA + .04, 1.5, 1., (.62, .52, .44)); pon('wicker_basket_02', 6.15, 3.3, ZA + .41, .5, 1.05); pon('wicker_basket_01', 6.15, 4.9, ZA + .04, 1.2, 1.1); pon('wine_barrel_01', 7.1, 3.7, ZA + .04, .6, .85, (.66, .56, .48)); pon('treasure_chest', 6.45, 5.2, ZA + .04, 1.57, .8, (.8, .7, .6))
# imagen de la Virgen en una repisa, con su vela
with en(IA - .02, 1.02, 1.72): tabla((-.22, 0, 0), (0, 0, 0), .34, .03, c=OSC); [caja((-.09, s * .13, .24), (.17, .02, .46), col=OSC) for s in (-1, 1)]; tabla((-.17, -.17, .47), (0, -.17, .47), .02, .02, c=OSC); tabla((-.19, -.16, .48), (-.01, -.16, .48), .02, .02, c=OSC); caja((-.09, 0, .48), (.20, .34, .025), col=OSC)
with en(IA - .11, 1.02, 1.74): torno('tela', 0, 0, 0, [(.055, 0), (.06, .015), (.05, .10), (.042, .19), (.034, .25), (.02, .275), (.019, .285)], (.06, .10, .26), 16, .06); torno('sebo', 0, 0, .283, [(.012, 0), (.022, .015), (.024, .03), (.018, .05), (.002, .058)], (.42, .24, .14), 12); torno('tela', .004, 0, .27, [(.030, 0), (.028, .04), (.022, .065), (.003, .075)], (.06, .10, .26), 12)
torno('metal', IA - .17, 1.14, 1.735, [(.028, 0), (.03, .005), (.012, .012), (.011, .022)], (.3, .2, .08), 10); vela(IA - .17, 1.14, 1.75, .07, .009)
# arana de hierro colgada del tirante, con cuatro velas prendidas
AR = (3.05, 2.35, 2.72)
with en(*AR):
    for r, z in ((.36, 0), ): malla('hierro', [[((r + d) * math.cos(t), (r + d) * math.sin(t), z + h) for t in np.linspace(0, 2 * np.pi, 41)] for d, h in ((-.004, -.02), (.004, -.02), (.004, .02), (-.004, .02), (-.004, -.02))], HIE)
    for g in (0, math.pi / 2): palo([(-.36 * math.cos(g), -.36 * math.sin(g), 0), (.36 * math.cos(g), .36 * math.sin(g), 0)], .009, c=HIE, mat='hierro', n=6, tosco=0)
    for g in (0, 2.094, 4.189): palo([(.355 * math.cos(g), .355 * math.sin(g), .02), (0, 0, .62)], .0055, c=HIE, mat='hierro', n=6, tosco=0)
    palo([(0, 0, .60), (0, 0, H - AR[2] - .15)], .008, c=HIE, mat='hierro', n=6, tosco=0)
    for i in range(4): g = math.pi / 4 + i * math.pi / 2; x, y = .36 * math.cos(g), .36 * math.sin(g); torno('hierro', x, y, .015, [(.034, .012), (.036, .016), (.014, .010), (.013, .035)], HIE, 12)
for i in range(4): g = math.pi / 4 + i * math.pi / 2; vela(AR[0] + .36 * math.cos(g), AR[1] + .36 * math.sin(g), AR[2] + .035, [.13, .10, .15, .115][i], .011)
pon('wooden_lantern_01', 5.35, MB + .36, Z - .001 if False else Z, .35, .78, (.72, .60, .50)); VELAS.append((5.35, MB + .36, Z + .15))
# paja en el piso, como en la pintura de Morel
for _ in range(260): a, b = R.uniform(I0, 7.0), R.uniform(I0, 4.5); g = R.random() * 6.3; l = R.uniform(.05, .16); tabla((a, b, PISO + .003), (a + math.cos(g) * l, b + math.sin(g) * l, PISO + .004 + R.random() * .006), .0035, .0015, c=(.55, .42, .2), mat='tela', paso=1, gasto=0)

# ---------------------------------------------------------------- por afuera
K.nodo = 'afuera'
tabla((.18, .18, .30), (.18, .18, ALTP + .04), .25, .25, (1, 0, 0), OSC, gasto=3); [caja((.18, .18, z), (t, t, h), col=(.55, .52, .47), mat='piedra') for z, t, h in ((.13, .36, .36), )]; tabla((-.02, .18, ALTP - .05), (.62, .18, ALTP - .05), .24, .15, c=OSC, gasto=2.5); tabla((.18, -.02, ALTP - .055), (.18, .62, ALTP - .055), .24, .15, c=OSC, gasto=2.5)
tabla((-.022, .27, ALTP + .16), (2.62, .27, ALTP + .16), .60, .27, c=OSC, gasto=3); tabla((.27, .50, ALTP + .165), (.27, 2.62, ALTP + .165), .60, .272, c=OSC, gasto=3)
for p in (0, 1):                                                     # marcos y umbral
    f = (lambda x, y, z: (x, y, z)) if p == 0 else (lambda x, y, z: (y, x, z)); x0, x1 = PA; [tabla(f(x, .30, PISO), f(x, .30, ALTP), .10, .09, f(1, 0, 0) if False else (1, 0, 0) if p == 0 else (0, 1, 0), OSC, gasto=1.6) for x in (x0 + .045, x1 - .045)]
    tabla(f(x0 - .02, .20, .10), f(x1 + .02, .20, .10), .44, .10, c=(.55, .45, .36), gasto=4)
    a0, a1, z0, z1 = VA if p == 0 else VB; tabla(f(a0 - .25, .30, z1 + .08), f(a1 + .25, .30, z1 + .08), .60, .16, c=OSC, gasto=2.5); tabla(f(a0 - .06, .02, z0 - .035), f(a1 + .06, .02, z0 - .035), .34, .07, c=OSC, gasto=2)
    for x in np.linspace(a0 + .10, a1 - .10, 7): tabla(f(x, .07, z0), f(x, .07, z1), .032, .032, (.7, .7, 0), OSC, gasto=.8)       # reja de palos, no de hierro
    tabla(f(a0, .07, (z0 + z1) / 2), f(a1, .07, (z0 + z1) / 2), .06, .035, (0, 1, 0) if p == 0 else (1, 0, 0), OSC)
def hojap(w, h, c=OSC):                                               # hoja de tablero: x de 0 a w, mira a -y
    for x in (.055, w - .055): tabla((x, 0, 0), (x, 0, h), .11, .05, (0, 1, 0), c, gasto=1.6)
    zs = [.07, h * .27, h * .52, h * .77, h - .06]; [tabla((.10, 0, z), (w - .10, 0, z), .12, .046, (0, 1, 0), c, gasto=1.4) for z in zs]
    for z0, z1 in zip(zs, zs[1:]): tabla((w / 2, .004, z0 + .05), (w / 2, .004, z1 - .05), w - .20, .022, (0, 1, 0), c, gasto=1); tabla((w / 2, -.012, z0 + .12), (w / 2, -.012, z1 - .12), w - .36, .02, (0, 1, 0), c, gasto=2)
    for z in (.32, h - .34): palo([(.02, -.032, z), (w * .62, -.034, z)], .010, c=HIE, mat='hierro', n=5, tosco=0); torno('hierro', w * .64, -.034, z - .02, [(.001, 0), (.02, .02), (.001, .04)], HIE, 8)
def postigo(w, h): [tabla((x + .5 * w / 3, 0, 0), (x + .5 * w / 3, 0, h), w / 3 - .005, .028, (0, 1, 0), OSC, gasto=1.5) for x in np.arange(3) * w / 3]; [tabla((.02, .025, z), (w - .02, .025, z), .09, .024, (0, 1, 0), OSC) for z in (.16, h - .16)]
AN_, HP = (PA[1] - PA[0] - .18) / 2, ALTP - PISO - .06; x0, x1 = PA[0] + .09, PA[1] - .09; F_ = np.diag([-1., 1, 1, 1]); ESP = np.array([[0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1.]])
K.nodo = 'cerrada'                                                   # de dia: las cuatro hojas y los postigos cerrados
with en(x0, .27, PISO + .02): hojap(AN_ - .003, HP)
with en(x1, .27, PISO + .02, M=F_): hojap(AN_ - .003, HP)
with en(M=ESP):
    with en(x0, .27, PISO + .02): hojap(AN_ - .003, HP)
    with en(x1, .27, PISO + .02, M=F_): hojap(AN_ - .003, HP)
    with en(VB[0] + .02, .25, VB[2]): postigo(VB[1] - VB[0] - .04, VB[3] - VB[2])
with en(VA[0] + .02, .25, VA[2]): postigo(VA[1] - VA[0] - .04, VA[3] - VA[2])
K.nodo = 'abierta'                                                   # de noche: la que da a la plaza, abierta de par en par. En la otra queda una hoja cerrada
with en(x0, .32, PISO + .02, 1.46): hojap(AN_ - .003, HP)
with en(x1, .32, PISO + .02, -1.50, M=F_): hojap(AN_ - .003, HP)
with en(M=ESP):
    with en(x0, .27, PISO + .02): hojap(AN_ - .003, HP)
    with en(x1, .32, PISO + .02, -1.62, M=F_): hojap(AN_ - .003, HP)
    with en(VB[1] - .02, .40, VB[2], -1.4, M=F_): postigo(VB[1] - VB[0] - .04, VB[3] - VB[2])
with en(VA[1] - .02, .40, VA[2], -1.45, M=F_): postigo(VA[1] - VA[0] - .04, VA[3] - VA[2])
K.nodo = 'afuera'
# techo de tejas, una por una
ALE = .52; dz = SUBE; largo = math.hypot(1, dz)
def faldon(e0, e1, dentro, corta0, corta1, ale):                     # e0-e1: linea del muro; corta: si de ese lado hay limatesa (45 grados)
    e0, e1, i = v3(*e0, 0), v3(*e1, 0), v3(*dentro, 0); s = uni(e1 - e0); L = np.linalg.norm(e1 - e0); d = uni(i + v3(0, 0, dz)); n = uni(np.cross(s, d)); n = n if n[2] > 0 else -n; sube = (C0 + ale) * largo; filas = int(sube / .335) + 1; k = int((L + 2 * ALE) / .215)
    for f in range(filas):
        t = f * .335; h = t / largo - ale                              # distancia horizontal hacia adentro
        for c in range(k + 1):
            x = -ALE + (L + 2 * ALE) * (c + .5) / (k + 1)
            if h > C0 - .06 or x < (h + .02 if corta0 else -.12) or x > L - (h + .02 if corta1 else -.12): continue
            P = e0 + s * x + i * h + v3(0, 0, H + .16 + h * dz); gi = R.normal(0, .022); dd = uni(d + s * gi); teja(P + s * R.normal(0, .006) + d * R.normal(0, .012) + n * .045, dd, n)
            teja(P + s * .107 + n * .02, d, n, canal=True)
            if f == 0 and ale > .3: suma('barro', [P + n * .05, *[P + s * math.cos(q) * .08 + n * (.045 + math.sin(q) * .068) for q in np.linspace(0, np.pi, 8)]], [(0, j + 1, j + 2) for j in range(7)], np.zeros((9, 2)), (.50, .44, .35))
faldon((0, 0), (LA, 0), (0, 1), True, True, ALE); faldon((0, LB), (0, 0), (1, 0), True, True, ALE); faldon((LA, LB), (0, LB), (0, -1), True, True, .06); faldon((LA, 0), (LA, LB), (-1, 0), True, True, .06)
def lomo(p, q):
    p, q = v3(*p), v3(*q); d = uni(q - p); L = np.linalg.norm(q - p); n = uni(np.cross(np.cross(d, (0, 0, 1)), d)); t = 0
    while t < L: teja(p + d * t + n * (.075 + R.normal(0, .005)), uni(d + R.normal(0, .015, 3)), n, .44, .125, .105); t += .34
Z0 = H + .16; [lomo((a - sa * o, b - sb * o, Z0 - o * dz), (C0 if a == 0 else C1, C0, Z0 + C0 * dz)) for a, b, sa, sb, o in ((0, 0, 1, 1, ALE), (LA, 0, -1, 1, .06), (0, LB, 1, -1, .06), (LA, LB, -1, -1, .06))]; lomo((C1 + .15, C0, Z0 + C0 * dz + .02), (C0 - .15, C0, Z0 + C0 * dz + .02))
for x in np.arange(.31, LA, .62): tabla((x, .1, H + .10), (x, -ALE + .07, H + .10 - (ALE - .07) * dz + .0), .09, .12, c=OSC, gasto=2)                    # canecillos
for y in np.arange(.31, LB, .62): tabla((.1, y, H + .10), (-ALE + .07, y, H + .10 - (ALE - .07) * dz), .09, .12, c=OSC, gasto=2)
tabla((-ALE + .06, -ALE + .09, Z0 - ALE * dz - .01), (LA, -ALE + .09, Z0 - ALE * dz - .01), .05, .12, (0, 0, 1), OSC, gasto=2); tabla((-ALE + .09, -ALE + .06, Z0 - ALE * dz - .012), (-ALE + .09, LB, Z0 - ALE * dz - .012), .05, .12, (0, 0, 1), OSC, gasto=2)
# farol de la esquina, en un brazo de hierro
FE = (-.62, -.62, 2.92); [palo(P, .013, c=HIE, mat='hierro', n=7, tosco=0) for P in ([(.02, .02, 3.42), (-.62, -.62, 3.42)], [(.02, .02, 3.0), (-.15, -.15, 3.02), (-.32, -.32, 3.15), (-.42, -.42, 3.40)], [(-.62, -.62, 3.42), (-.62, -.62, 3.27)])]
with en(*FE, math.pi / 4):
    q = .10; Q = .125; [palo([(sx * q, sy * q, -.16), (sx * Q, sy * Q, .16)], .008, c=HIE, mat='hierro', n=5, tosco=0) for sx in (-1, 1) for sy in (-1, 1)]
    for r, z in ((q, -.16), (Q, .16)): [palo([(sx * r, sy * r, z), (tx * r, ty * r, z)], .009, c=HIE, mat='hierro', n=5, tosco=0) for (sx, sy), (tx, ty) in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1)))]
    malla('hierro', [[(r * 1.414 * math.cos(math.pi / 4 + i * math.pi / 2), r * 1.414 * math.sin(math.pi / 4 + i * math.pi / 2), z) for i in range(5)] for r, z in ((.145, .165), (.05, .27), (.045, .31), (.06, .315), (.001, .36))], HIE); malla('hierro', [[(-q, -q, -.165), (q, -q, -.165)], [(-q, q, -.165), (q, q, -.165)]], HIE); torno('hierro', 0, 0, -.165, [(.03, 0), (.014, .012), (.013, .03)], HIE, 10)
K.nodo = 'abierta'
with en(*FE): vela(0, 0, -.135, .12, .012)
VELAS[-1] = (FE[0], FE[1], FE[2] + .015)

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); esc = bpy.context.scene
    T = np.array([[0, -1, 0, -75.], [1, 0, 0, 20.], [0, 0, 1, 0], [0, 0, 0, 1]])      # a la esquina de la plaza
    FOTO = {'madera': ('wood_table_worn', 1.6), 'cana': ('bamboo_wall', 1.5), 'arpillera': ('hessian_230', .55), 'tela': ('hessian_230', .30), 'naipe': (None, 1)}
    BRILLO = {'vidrio': (.10, 0), 'loza': (.28, 0), 'metal': (.35, .9), 'hierro': (.55, .6), 'cuero': (.5, 0), 'madera': (.62, 0)}
    def material(n):
        m = bpy.data.materials.get(n) or bpy.data.materials.new(n)
        if m.use_nodes and m.get('hecho'): return m
        m.use_nodes = True; m['hecho'] = 1; N, Lk = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; ru, me = BRILLO.get(n, (.9, 0)); b.inputs['Roughness'].default_value = ru; b.inputs['Metallic'].default_value = me; v = N.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; sal = v.outputs[0]
        if n in FOTO and FOTO[n][0]:
            f, mt = FOTO[n]; uv = N.new('ShaderNodeUVMap'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / mt, 1 / mt, 1); Lk.new(uv.outputs[0], mp.inputs[0]); tx = N.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(f'{SRC}/tx/{f}_c.jpg', check_existing=True); Lk.new(mp.outputs[0], tx.inputs[0]); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; Lk.new(tx.outputs[0], x.inputs[6]); sal = x.outputs[2]
            g = N.new('ShaderNodeVectorMath'); g.operation = 'SCALE'; g.inputs[3].default_value = {'madera': 1.9, 'cana': 1.0, 'arpillera': 1.6, 'tela': 2.4}[n]; Lk.new(v.outputs[0], g.inputs[0]); Lk.new(g.outputs[0], x.inputs[7])
            nm = N.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = 1.; t2 = N.new('ShaderNodeTexImage'); t2.image = bpy.data.images.load(f'{SRC}/tx/{f}_n.jpg', check_existing=True); t2.image.colorspace_settings.name = 'Non-Color'; Lk.new(mp.outputs[0], t2.inputs[0]); Lk.new(t2.outputs[0], nm.inputs[1]); Lk.new(nm.outputs[0], b.inputs['Normal'])
        Lk.new(sal, b.inputs['Base Color']); return m
    tot = {}
    for (nd, mt), Ls in K.A.items():
        b, V, F, U, C = 0, [], [], [], []
        for v, f, u, c in Ls: V.append(v); F.append(f + b); U.append(u); C.append(c); b += len(v)
        V, F, U, C = map(np.concatenate, (V, F, U, C)); V = V @ T[:3, :3].T + T[:3, 3]; me = bpy.data.meshes.new(f'{nd}__{mt}'); me.from_pydata(V.tolist(), [], F.tolist()); uvl = me.uv_layers.new(name='UVMap'); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li); uvl.data.foreach_set('uv', U[li].astype(np.float32).ravel()); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel())
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(38)); me.materials.append(material(mt)); o = bpy.data.objects.new(me.name, me); esc.collection.objects.link(o); tot[me.name] = len(F)
    # los modelos bajados: cada uno se junta en una sola malla, se alivia y se copia
    GUIA = {'wine_barrel_01': 2600, 'wooden_stool_01': 1800, 'wooden_bookshelf_worn': 1400, 'wooden_crate_01': 1500, 'wicker_basket_01': 5000, 'wicker_basket_02': 4200, 'wooden_bucket_01': 1700, 'wooden_bucket_02': 2200, 'ceramic_pot': 1100, 'brass_pot_02': 1400, 'wooden_candlestick': 1100, 'wooden_lantern_01': 3600, 'wooden_bowl_02': 900, 'carved_wooden_plate': 600, 'wooden_cutting_board': 500, 'treasure_chest': 6500, 'wooden_broom': 4200, 'antique-stoneware-jug': 1000, 'ajo': 240, 'pan': 700}; ARCH = {'ajo': 'garlic-bulb', 'pan': 'crusty-bread-loaf'}; mall = {}
    for n in sorted({p[0] for p in PONE}):
        k = ARCH.get(n, n); f = f'{SRC}/src/{k}/{k}.gltf'; f = f if os.path.exists(f) else f'{SRC}/src/{k}.glb'; antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); nue = [o for o in bpy.data.objects if o not in antes]; nue = [o.name for o in nue]; ms = [bpy.data.objects[x] for x in nue if bpy.data.objects[x].type == 'MESH']; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ms]; bpy.context.view_layer.objects.active = ms[0]
        len(ms) > 1 and bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); nt = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if n == 'wooden_candlestick':                                # la vela violeta del modelo se saca: va una de sebo
            import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); zb = min(w.co.z for w in bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > zb + .17], context='VERTS'); bm.to_mesh(o.data); bm.free(); nt = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if nt > GUIA.get(n, 9e9): w = o.modifiers.new('d', 'DECIMATE'); w.ratio = GUIA[n] / nt; bpy.ops.object.modifier_apply(modifier='d')
        q = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', q); q = q.reshape(-1, 3); lo, hi = q.min(0), q.max(0); q -= ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2] if n != 'ajo' else hi[2]); o.data.vertices.foreach_set('co', q.ravel()); o.data.name = 'pz__' + n; mall[n] = o.data; print(n, nt, '->', sum(len(p.vertices) - 2 for p in o.data.polygons), (hi - lo).round(2), [m.name for m in o.data.materials])
        [bpy.data.objects.remove(bpy.data.objects[x]) for x in nue if x in bpy.data.objects]
    import mathutils
    for i, (n, M, t) in enumerate(PONE): o = bpy.data.objects.new(f'pz__{n}__{i}', mall[n]); esc.collection.objects.link(o); o.matrix_world = mathutils.Matrix((T @ M).tolist()); o.color = (*t, 1)
    P = [(m, (T[:3, :3] @ o + T[:3, 3]).tolist(), (T[:3, :3] @ u).tolist(), (T[:3, :3] @ v).tolist()) for m, o, u, v in PLANOS]; json.dump(dict(planos=P, velas=[(T[:3, :3] @ v3(*v) + T[:3, 3]).round(4).tolist() for v in VELAS]), open(os.path.join(AQUI, 'planos.json'), 'w'))
    for m, o, u, v in P:                                              # solo para verlas en Blender: en el juego las pinta el material de la plaza
        o, u, v = map(np.array, (o, u, v)); me = bpy.data.meshes.new('plano__' + m); me.from_pydata([o, o + u, o + u + v, o + v], [], [(0, 1, 2, 3)]); mm = bpy.data.materials.get(m) or bpy.data.materials.new(m); mm.use_nodes = True; mm.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.52, .46, .36, 1) if 'cal' in m else (.13, .055, .032, 1); me.materials.append(mm); esc.collection.objects.link(bpy.data.objects.new(me.name, me))
    bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.environ.get('SALE', '/tmp/pulperia.blend')); print(sum(tot.values()), sorted(tot.items(), key=lambda t: -t[1])[:12], 'piezas', len(PONE), 'velas', len(VELAS))
