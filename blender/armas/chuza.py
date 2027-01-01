# La chuza, de cero: cania tacuara larga con un pedazo de hoja de sable en la punta, atado con tiento mojado que al secarse aprieta. Como la describe Lucero (docs/referencias/armas.md): no hay pieza ni dibujo de la epoca.
#   blender --background --factory-startup --python blender/armas/chuza.py   ->  mundo/armas/modelos/chuza.glb
# El origen es donde cierra la mano derecha, a 70 cm del fondo. La punta queda a 1,70 m. En total, 2,40 m. Nodos: punta, mano_d, mano_i.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
from boleadoras import cinta
ATRAS, FIN, PUNTA, ATA = -.70, 1.42, 1.70, 1.305   # donde empieza la cania, donde termina, la punta de la hoja y donde empieza la atadura
NUDOS = [-.625, -.40, -.135, .155, .465, .775, 1.07, 1.285]   # los nudos de la cania: mas juntos abajo
radio = lambda y: np.interp(y, [ATRAS, 0, .8, FIN], [.0168, .0158, .0140, .0118])
eje = lambda y: (.0045 * np.sin((y + .2) * 1.9) - .0045 * math.sin(.38), .006 * np.sin((y - .1) * 1.55) - .006 * math.sin(-.155))   # ninguna cania es derecha; en la mano pasa por el origen
def bulto(y): # cuanto se engorda en cada nudo: una cintura abajo y el anillo arriba
    return sum(.0015 * np.exp(-((y - n) / .0034) ** 2) + .0008 * np.exp(-((y - n - .009) / .007) ** 2) - .0005 * np.exp(-((y - n + .008) / .004) ** 2) for n in NUDOS)

def cania(M, dir):
    w, h, L = 256, 4096, FIN - ATRAS; y = ATRAS + (np.arange(h) + .5) / h * L; a = (np.arange(w) + .5) / w * TAU; Y, A = np.meshgrid(y, a, indexing='ij'); X, Z = np.cos(A), np.sin(A); dn = np.min(np.abs(y[:, None] - np.array(NUDOS)[None]), 1)[:, None]; tramo = np.searchsorted(NUDOS, y)[:, None]
    fibra = nubes(X * 9, Y * 5, Z * 9 + tramo * 3.3, 3, s=2); hilo = ruido(X * 34, Y * 16, Z * 34, s=8); M1 = nubes(X * 1.1, Y * 5, Z * 1.1 + tramo * 1.7, 4, s=14); M2 = nubes(X * 2.6, Y * 22, Z * 2.6, 4, s=24); pinta = nubes(X * 5, Y * 90, Z * 5, 3, s=40); raya = suave(.84, .93, ruido(X * 28 + Y * 3, Y * 5, Z * 28, s=51)); usa = np.maximum(np.exp(-((Y - .01) / .10) ** 2), .9 * np.exp(-((Y - .56) / .13) ** 2)) * suave(.15, .6, M2 + .2); rng = np.random.default_rng(3)
    marca = np.zeros_like(Y) # rayones y golpes
    for _ in range(46): a0, y0, l, g = rng.uniform(0, TAU), rng.uniform(ATRAS, FIN), rng.uniform(.004, .022), rng.uniform(-.7, .7); i = slice(*np.searchsorted(y, (y0 - .03, y0 + .03))); d = ((A[i] - a0 + math.pi) % TAU - math.pi) * .014; p, o = d * math.sin(g) + (Y[i] - y0) * math.cos(g), d * math.cos(g) - (Y[i] - y0) * math.sin(g); marca[i] = np.maximum(marca[i], np.exp(-(o / .00022) ** 2) * suave(l, l * .5, np.abs(p)))
    aro = np.exp(-((dn - .0004) / .0011) ** 2)
    c = mezcla((112, 82, 46), (166, 130, 78), suave(.28, .68, M1)); c = mezcla(c, (192, 160, 106), suave(.5, .8, fibra) * .5); c = mezcla(c, (104, 70, 34), suave(.5, .25, fibra) * .45); c = mezcla(c, (88, 54, 24), suave(.56, .72, M2) * .55); c = mezcla(c, (58, 36, 18), suave(.62, .74, pinta) * suave(.45, .62, M1 * .5 + M2 * .5) * .6)
    c = mezcla(c, (70, 44, 22), np.exp(-(dn / .012) ** 2) * (.35 + .5 * M2)); bajo = np.min(np.where(np.array(NUDOS)[None] - y[:, None] > 0, np.array(NUDOS)[None] - y[:, None], 9), 1)[:, None]; c = mezcla(c, (196, 178, 142), np.exp(-((bajo - .010) / .0045) ** 2) * .40 * suave(.3, .6, fibra)); c = mezcla(c, (46, 28, 15), aro * .7)
    c = mezcla(c, (78, 50, 28), usa * .68); c = mezcla(c, (60, 40, 22), raya * .5); c = mezcla(c, (212, 182, 128), marca * .55); c = mezcla(c, (70, 52, 36), suave(-.60, -.70, Y) * .7 * (.5 + M2)); c *= (.84 + .30 * hilo)[..., None]
    asp = np.clip(.50 + .16 * (1 - fibra) + .18 * suave(.5, .75, M2) - .13 * usa + .3 * aro + .2 * marca + .2 * raya, 0, 1); alto = .00007 * fibra + .00003 * hilo - .00018 * raya - .00016 * marca - .00045 * aro + .00005 * pinta
    m = material('cania', dir, c, normales(alto, radio(y)[:, None] * TAU / w, L / h), asp)
    ys = np.unique(np.round(np.concatenate([np.linspace(ATRAS + .003, FIN - .0012, 48)] + [n + np.array([-.016, -.011, -.007, -.0035, -.0012, .0008, .003, .006, .010, .015, .022]) for n in NUDOS]), 5)); ys = ys[(ys >= ATRAS + .003) & (ys <= FIN - .0012)]; nc = 28; a = np.arange(nc) / nc * TAU
    def anillo(y, r): ex, ez = eje(y); return np.stack([ex + r * np.cos(a), np.full(nc, y), ez + r * np.sin(a)], -1)
    P = [anillo(y, (radio(y) + bulto(y)) * (1 + .012 * np.cos(2 * a + y * 3))) for y in ys]; V = [(y - ATRAS) / L for y in ys]; r0, r1 = radio(ATRAS), radio(FIN)
    atras = [(ATRAS + .010, 0, .004), (ATRAS + .010, r0 * .60, .005), (ATRAS + .001, r0 * .66, .006), (ATRAS, r0 * .74, .007), (ATRAS, r0 * .93, .008)]; adel = [(FIN, r1 * .92, .995), (FIN, r1 * .72, .996), (FIN - .001, r1 * .66, .997), (FIN - .006, r1 * .62, .998), (FIN - .006, 0, .999)]
    P = [anillo(y, r) for y, r, _ in atras] + P + [anillo(y, r) for y, r, _ in adel]; V = [v for *_, v in atras] + V + [v for *_, v in adel]; U = np.zeros((len(P), nc + 1, 2)); U[..., 0] = np.linspace(0, 1, nc + 1); U[..., 1] = np.array(V)[:, None]; M.manto(np.array(P), U, m, alreves=True)

def hoja(M, dir):
    """Un pedazo de sable vuelto a afilar. El lomo arriba, el filo abajo, y el vaceo que le quedo de cuando era sable"""
    y0, n = FIN - .085, 110; y = np.concatenate([np.linspace(y0, FIN + .004, 8)[:-1], np.linspace(FIN + .004, PUNTA, n)]); nf = len(y); t = np.clip((y - FIN - .004) / (PUNTA - FIN - .004), 0, 1); hombro = suave(FIN + .001, FIN + .016, y); rng = np.random.default_rng(5)
    lomo = .0070 + .0062 * hombro - .0085 * suave(.45, 1, t) ** 1.5; filo = -(.0070 + .0078 * hombro + .0012 * np.sin(t * 3)); panza = np.clip((t - .62) / .38, 0, 1); filo = filo * np.sqrt(np.clip(1 - panza ** 2.3, 0, 1)) + (.0047) * (1 - np.sqrt(np.clip(1 - panza ** 2.3, 0, 1)))
    filo = filo + (.0005 * suave(.70, .88, ruido(t * 26, 3.3)) + .00012 * ruido(t * 130, 7.1)) * suave(.02, .1, t) * (1 - panza); g = .0021 * (1 - .55 * suave(.55, 1, t)) * np.where(t > .985, .45, 1); vac = suave(.0, .05, t) * suave(.74, .58, t); ex, ez = eje(FIN); ez0 = eje(FIN)[1]
    K = [0, .035, .10, .15, .22, .30, .36, .44, .68, 1.0]; G = [.80, 1, 1, .98, .62, .62, .96, .97, .78, .05]; GS = [.80, 1, 1, .99, .98, .96, .96, .97, .78, .05] # alto desde el lomo, y cuanto grosor: con vaceo y sin el
    lado = [[(ex + g[i] * (b * (1 - vac[i]) + a * vac[i]), y[i], ez0 + lomo[i] + (filo[i] - lomo[i]) * k) for k, a, b in zip(K, G, GS)] for i in range(nf)]; D = np.array(lado); I = D.copy(); I[..., 0] = 2 * ex - I[..., 0]; P = np.concatenate([D, I[:, ::-1]], 1); P[-1] = P[-1].mean(0)
    w, h = 1024, 512; u, v = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); k = np.where(v < .5, v * 2, 2 - v * 2); yy = y0 + u * (PUNTA - y0); tt = np.clip((yy - FIN) / (PUNTA - FIN), 0, 1); cm = yy * 100; z = k * 2.8 + (v > .5) * 50
    M1 = nubes(cm * .35, z * .7, 0, 5, s=3); M2 = nubes(cm * 1.6, z * 1.6, 0, 4, s=17); pic = nubes(cm * 7, z * 7, 0, 3, s=29); ray = .6 * ruido(cm * 30 + z * 9, z * 1.3, 0, s=37) + .4 * ruido(cm * 62 - z * 11, z * 2.1, 0, s=39); lar = ruido(cm * .5, z * 46, 0, s=47)
    bis = suave(.66, .70, k); ox = np.clip(suave(.50, .70, M1 * .55 + M2 * .45 + .16 * suave(.16, 0, tt) + .05 * (1 - bis)) * (1 - .65 * bis), 0, 1); hoyo = suave(.60, .72, pic) * suave(.35, .7, M2 + .15 * ox) * (1 - .85 * bis); vaceo = suave(.12, .20, k) * suave(.40, .32, k) * suave(.72, .56, tt)
    c = mezcla((92, 88, 82), (140, 136, 129), suave(.3, .7, M1)); c = mezcla(c, (66, 60, 54), suave(.45, .7, M2) * .5 * (1 - bis)); c = mezcla(c, (74, 66, 58), vaceo * .45); c = mezcla(c, (176, 174, 168), bis * .6); c *= (.90 + .16 * (ray * (.35 + .25 * bis) + lar * (.65 - .25 * bis)))[..., None]; c = mezcla(c, mezcla((58, 34, 20), (96, 56, 28), M2), ox * .85); c = mezcla(c, (58, 36, 24), hoyo * .7); c = mezcla(c, (205, 203, 198), suave(.965, .99, k) * .6)
    asp = np.clip(.46 - .12 * bis + .10 * (ray - .5) + .34 * ox + .25 * hoyo + .1 * vaceo, .12, 1); met = np.clip(1 - .6 * ox - .5 * hoyo, 0, 1); alto = .00006 * M2 + .000004 * ray + .000007 * lar - .00014 * hoyo + .00006 * ox * pic
    m = material('hoja', dir, c, normales(alto, (PUNTA - y0) / w, .029 / (h / 2), False, False), asp, met); nc = len(K); U = np.zeros((nf, 2 * nc + 1, 2)); U[..., 0] = ((y - y0) / (PUNTA - y0))[:, None]; U[:, :nc, 1] = np.array(K) * .5; U[:, nc:2 * nc, 1] = 1 - np.array(K[::-1]) * .5; U[:, -1, 1] = 1
    M.manto(P, U, m, filos=(1, 8, 9, 10, 11, 18), alreves=False); return P[-1, 0]

def atadura(M, mt):
    """Tiento chato, vuelta sobre vuelta: aprieta la cania contra la espiga y pasa un poco por encima de la hoja"""
    rng = np.random.default_rng(11); az, ax = .0142, .0044   # lo que mide la hoja pasando la cania: media altura y medio grosor
    def radio_(y, a): # el contorno que abraza la tira, a cada altura y angulo
        k = suave(FIN - .004, FIN + .012, y); r = radio(y) + bulto(y); e = 1 / np.sqrt((np.cos(a) / ax) ** 2 + (np.sin(a) / az) ** 2); return r * (1 - k) + np.maximum(e, .0050) * k
    def tira(y, a, mas, ancho, grueso, tuerce=0):
        y, a = np.broadcast_arrays(np.asarray(y, float), a); r = radio_(y, a) + mas; ex, ez = eje(np.minimum(y, FIN)); C = np.stack([ex + r * np.cos(a), y, ez + r * np.sin(a)], -1); T = np.gradient(C, axis=0); N = np.stack([np.cos(a), 0 * a, np.sin(a)], -1); d = .0008; da = (radio_(y, a + d) - radio_(y, a - d)) / (2 * d) / r; N = np.stack([np.cos(a) + da * np.sin(a), 0 * a + tuerce, np.sin(a) - da * np.cos(a)], -1); T /= np.linalg.norm(T, axis=1)[:, None]; N -= (N * T).sum(1)[:, None] * T; N /= np.linalg.norm(N, axis=1)[:, None]; cinta(M, C, N, ancho, grueso, mt)
    def vueltas(y0, y1, n, mas=0, ancho=.0058, seg=26, s=0): t = np.linspace(0, n * TAU, int(n * seg)); y = y0 + (y1 - y0) * t / t[-1] + .0009 * (ruido(t * .31, s + .5) - .5) + .0005 * np.sin(t + s); tira(y, t + s, mas + .0005 * ruido(t * .6, s + 2.5), ancho, .0011, .10)
    vueltas(ATA, FIN + .0165, 25); vueltas(ATA + .006, ATA + .030, 4.3, .0011, s=2); vueltas(FIN - .016, FIN + .010, 4.6, .0011, s=4)
    for s, g in ((.3, 1), (.3 + math.pi, 1), (1.1, -1), (1.1 + math.pi, -1)): t = np.linspace(0, 1, 60); tira(ATA + .010 + .107 * t, s + g * t * 3.6, .0013 + .0006 * (g > 0) + .0004 * np.sin(t * 9), .0052, .0011) # las cruzadas
    vueltas(FIN - .060, FIN - .046, 2.6, .0027, s=1)
    for y, a, l, s in ((ATA + .016, 2.2, .034, 1), (FIN - .052, 4.4, .026, -1)): t = np.linspace(0, 1, 16); r = radio(y) + .0030; aa = a + s * t * 1.1; rr = r + l * .55 * t ** 1.7; C = np.stack([rr * np.cos(aa), y - l * .75 * t, rr * np.sin(aa) - .006 * t * t], -1); N = np.stack([np.cos(aa), .5 * t, np.sin(aa)], -1); N /= np.linalg.norm(N, axis=1)[:, None]; cinta(M, C, N, .0048, .0010, mt); cinta(M, C[::-1], -N[::-1], .0048, .0003, mt) # las puntas que sobran
    vueltas(NUDOS[6] - .034, NUDOS[6] - .012, 4.4, 0, s=5) # otra atadura mas abajo, para que la cania no se raje

if __name__ == '__main__':
    limpia(); d = carpeta(); mt = tiento(d); M = Malla(); cania(M, d); p = hoja(M, d); atadura(M, mt); o = M.objeto('chuza'); nodo('punta', p); nodo('mano_d', (0, 0, 0)); nodo('mano_i', (float(eje(.56)[0]), .56, float(eje(.56)[1]))); exporta('chuza.glb')
