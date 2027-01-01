# Boleadoras de tres bolas, de cero, siguiendo docs/referencias/armas/boleadoras-museo-historico-nacional.jpg (Museo Historico Nacional).
#   blender --background --factory-startup --python blender/armas/boleadoras.py   ->  mundo/armas/modelos/boleadoras.glb
# Tres piezas sueltas, cada una en el origen; el juego las acomoda y dobla la soga:
#   bola   piedra forrada en cuero, 8 cm de grueso, centrada en el origen. La soga sale hacia +Y (adelante). `bola_sale` marca donde
#   nudo   donde se juntan las tres sogas, centrado en el origen: entran por cualquier lado, entre las hebras
#   soga   un metro recto, del origen hacia +Y, con 336 cortes. El final calza con el principio: se puede repetir o estirar
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
R, GRUESO, VUELTAS, CORTES = .040, .0046, 28, 336   # radio de la bola, radio de la soga, vueltas de la trenza por metro, cortes de la soga

def lobulos(r):
    """El corte de una soga de tres ramales: [angulo, radio, u de la foto]"""
    a = r / 2.1547; d = 1.1547 * a; L = []
    for k in range(3):
        for g, u in ((-60, 0), (-32, .22), (0, .5), (32, .78)): f = math.radians(g); L.append((math.radians(120 * k + g), max(.64 * r, d * math.cos(f) + math.sqrt(max(0, a * a - (d * math.sin(f)) ** 2))), u))
    return L
def soga(M, C, r, mat, cerrada=False, vueltas=None, N0=None, fase=0):
    """Soga torcida a lo largo de una curva. Cada punto sigue a su ramal: por eso alcanza con pocos cortes"""
    C = np.asarray(C, float); n = len(C); D = np.linalg.norm(np.diff(np.vstack([C, C[:1]]) if cerrada else C, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(D)]); largo = s[-1]; vu = vueltas if vueltas is not None else largo * VUELTAS * (GRUESO / r); T, A, B = marcos(C, N0, cerrada); Q = lobulos(r); giro = 0
    if cerrada: # lo que se torcio el marco al dar la vuelta se reparte
        a = A[-1] - (A[-1] @ T[0]) * T[0]; giro = -math.atan2(a @ B[0], a @ A[0]); vu = round(vu * 3) / 3; C = np.vstack([C, C[:1]]); T, A, B = (np.vstack([q, q[:1]]) for q in (T, A, B))
    m = len(C); P = np.zeros((m, 12, 3)); U = np.zeros((m, 13, 2)); rep = max(1, round(largo * 1.25 / LARGO_TIENTO))
    for i in range(m):
        t = s[i] / largo; g = fase + TAU * vu * t + (giro * t if i < n else 0)
        for j, (an, ra, u) in enumerate(Q): P[i, j] = C[i] + ra * (math.cos(an + g) * A[i] + math.sin(an + g) * B[i])
        U[i, :, 1] = t * rep
    I, W = [], []
    for k in range(3): # cada ramal es una tira abierta con su foto entera, de canaleta a canaleta
        c = [4 * k + j for j in range(4)] + [(4 * k + 4) % 12]; uu = np.array([0, .22, .5, .78, 1.]); q = np.stack([np.broadcast_to(uu, (m, 5)), np.broadcast_to(U[:, :1, 1] + k / 3, (m, 5))], -1); M.manto(P[:, c], q, mat, cierra=False)
    return largo
def suelda(o, d=2e-6): # los ramales comparten la canaleta: se pegan sin perder la foto
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=d); b.to_mesh(o.data); b.free()
def cinta(M, C, N, ancho, grueso, mat, L=LARGO_TIENTO):
    """Una tira de cuero apoyada: C por donde pasa, N hacia afuera"""
    C, N = np.asarray(C, float), np.asarray(N, float); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; S = np.cross(T, N); S /= np.linalg.norm(S, axis=1)[:, None]; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]) / L
    K = ((-.5, -.25, 0), (-.47, .55, .1), (-.25, .93, .28), (0, 1, .5), (.25, .93, .72), (.47, .55, .9), (.5, -.25, 1)); P = np.stack([C + S * ancho * a + N * grueso * b for a, b, _ in K], 1); U = np.stack([np.stack([np.full(len(C), u), s], -1) for *_, u in K], 1); M.manto(P, U, mat, cierra=False, alreves=True)

def perfil():
    """La bola y su cuello, de abajo hacia la soga: [y, radio]"""
    a = np.radians(np.linspace(-90, 50, 46)); L = [(R * math.sin(x), R * math.cos(x)) for x in a]; L[0] = (-R, 0); p0, p1 = np.array(L[-1]), np.array((.0520, .0072)); t0, t1 = np.array((math.cos(a[-1]), -math.sin(a[-1]))) * .030, np.array((.020, -.0005))
    for t in np.linspace(0, 1, 17)[1:]: L.append(tuple((2*t**3 - 3*t*t + 1) * p0 + (t**3 - 2*t*t + t) * t0 + (3*t*t - 2*t**3) * p1 + (t**3 - t*t) * t1))
    return np.array(L + [(.0560, .0070), (.0610, .0069), (.0660, .0072), (.0690, .0078)])
def bola(dir, mt):
    L = perfil(); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]); w = h = 1024; v = (np.arange(h) + .5) / h; yy, rr = np.interp(v * s[-1], s, L[:, 0]), np.interp(v * s[-1], s, L[:, 1]); th = (np.arange(w) + .5) / w * TAU
    Y, T = np.meshgrid(yy, th, indexing='ij'); RR = rr[:, None]; X, Z = RR * np.cos(T), RR * np.sin(T); rng = np.random.default_rng(7)
    # los frunces: el cuero juntado en el cuello. Cada uno nace a su altura y se abre al bajar
    F = []; n = 34
    for k in range(n): F.append(((k + rng.uniform(-.34, .34)) * TAU / n, rng.uniform(-.004, .026) if k % 3 else rng.uniform(-.014, .006), rng.uniform(.55, 1.15), rng.uniform(.0007, .0013), rng.uniform(-.25, .25)))
    def frunce(T, Y, RR):
        H = np.zeros(np.broadcast(T, Y, RR).shape, np.float32)
        for a, y0, f, an, tu in F: d = (T - a - tu * (.05 - Y) * 6 + math.pi) % TAU - math.pi; H -= f * np.exp(-(d * RR / (an * (.55 + RR * 26))) ** 2) * suave(y0, .047, Y)
        return H
    fr = frunce(T, Y, RR); q = 1 / .010; M1 = nubes(X * q * .45, Y * q * .45, Z * q * .45, 5, s=2); M2 = nubes(X * q * 2.2, Y * q * 2.2, Z * q * 2.2, 4, s=12); grano = nubes(X * q * 11, Y * q * 11, Z * q * 11, 2, s=31); vena = np.abs(nubes(X * q * 1.1, Y * q * .8, Z * q * 1.1, 4, s=44) - .5) * 2
    costura = (T - math.pi * 1.5 + .10 * np.sin(Y * 90) + math.pi) % TAU - math.pi; dc = np.abs(costura * RR); cos_ = suave(-.030, -.026, Y) * suave(.040, .030, Y); surco = np.exp(-(dc / .0007) ** 2) * cos_; labio = np.exp(-((dc - .0016) / .0011) ** 2) * cos_
    tajo = np.zeros_like(Y) # los cortes y rajaduras que se ven en la pieza del museo
    for _ in range(9): a, y0, l, g = rng.uniform(0, TAU), rng.uniform(-.026, .024), rng.uniform(.0025, .006), rng.uniform(-1, 1); dx, dy = ((T - a + math.pi) % TAU - math.pi) * RR, Y - y0; p, o = dx * math.cos(g) + dy * math.sin(g), -dx * math.sin(g) + dy * math.cos(g); o = o + .0016 * (nubes(p * 420 + a * 9, 0 * p + y0 * 900, 0, 3, s=70) - .5); tajo = np.maximum(tajo, np.exp(-(o / (.00006 + .00030 * suave(l, 0, np.abs(p)))) ** 2) * suave(l, l * .6, np.abs(p)))
    alto = .00075 * fr + .00022 * M2 + .000045 * grano - .00005 * suave(.07, 0, vena) - .0007 * surco + .00035 * labio - .0005 * tajo
    c = mezcla((112, 78, 34), (174, 132, 66), suave(.30, .68, M1)); c = mezcla(c, (200, 162, 94), suave(.55, .8, M2) * .38); c = mezcla(c, (80, 54, 26), suave(.48, .28, M2) * .38); c = mezcla(c, (62, 40, 19), suave(.06, 0, vena) * .22); c = mezcla(c, (48, 31, 15), np.clip(-fr, 0, 1) * .80); c = mezcla(c, (46, 27, 14), np.clip(surco + tajo * .95, 0, 1) * .9); c = mezcla(c, (84, 58, 29), suave(.036, .056, Y) * .5)
    bajo = suave(-.014, -.040, Y); c = mezcla(c, (92, 64, 40), bajo * .45 * suave(.35, .6, M2)); c *= (.93 + .14 * grano)[..., None]; asp = np.clip(.30 + .20 * (1 - M1) + .16 * (1 - grano) + .30 * np.clip(-fr, 0, 1) + .25 * surco + .2 * bajo, 0, 1); dr = np.maximum(rr, .0015)[:, None]
    mc = material('cuero_bola', dir, c, normales(alto, dr * TAU / w, s[-1] / h, True, False), asp)
    nc = 72; t = np.arange(nc) / nc * TAU; yy, rr = L[:, 0][:, None], L[:, 1][:, None]; piedra = lambda x, y, z: (nubes(x * 38, y * 38, z * 38, 2, s=60) - .5) * .0032; r2 = rr + .0006 * frunce(t[None], yy, rr) * (rr > 0); x, z = r2 * np.cos(t), r2 * np.sin(t); e = 1 + piedra(x, yy + 0 * x, z) / R * suave(.045, .02, yy); P = np.stack([x * e, (yy + 0 * x) * e, z * e], -1)
    U = np.zeros((len(L), nc + 1, 2)); U[..., 0] = np.linspace(0, 1, nc + 1); U[..., 1] = (s / s[-1])[:, None]; M = Malla(); M.manto(P, U, mc, alreves=True)
    def sobre(y, a, mas): # un punto sobre el cuero
        r = np.interp(y, L[:, 0], L[:, 1]); return np.array([(r + mas) * math.cos(a), y, (r + mas) * math.sin(a)])
    # la atadura del cuello: dos manojos de tiento y un cruce, como en la foto
    def vuelta(y0, y1, n, gr, an, mas=0, seg=22, s=0): t = np.linspace(0, n * TAU, int(abs(n) * seg) + 1); y = y0 + (y1 - y0) * t / t[-1] + .0004 * np.sin(t * .37 + s); r = np.interp(y, L[:, 0], L[:, 1]) + mas + gr * .22 * np.sin(t * 1.7 + s); N = np.stack([np.cos(t + s), 0 * t, np.sin(t + s)], -1); C = N * r[:, None]; C[:, 1] = y; cinta(M, C, N, an, gr, mt)
    vuelta(.0455, .0545, 4.2, .0012, .0027); vuelta(.0580, .0655, 3.6, .0009, .0026, s=1.3)
    for g in (1, -1): vuelta(.0455, .0560, .75 * g, .0011, .0024, .0011, 40, 2.1)
    for k in range(3): # el cruce sobre el cuello, mas gordo
        a = k * TAU / 3 + .4; t = np.linspace(-1, 1, 11); A = a + t * .55; y = .0500 + .0040 * np.sin(t * 1.5); r = np.interp(y, L[:, 0], L[:, 1]) + .0011 + .0012 * (1 - t ** 4); N = np.stack([np.cos(A), 0 * A, np.sin(A)], -1); C = N * r[:, None]; C[:, 1] = y; cinta(M, C, N, .0030, .0012, mt)
    for k in range(7): # puntas deshilachadas donde termina el forro
        a = k * TAU / 7 + rng.uniform(-.3, .3); l = rng.uniform(.006, .015); t = np.linspace(0, 1, 7); ab = rng.uniform(.25, .9); C = np.stack([(.0072 + l * ab * t ** 1.6) * np.cos(a + t * rng.uniform(-.5, .5)), .0655 + l * t * (1 - .35 * ab * t), (.0072 + l * ab * t ** 1.6) * np.sin(a)], -1); N = np.tile([math.cos(a), -.2, math.sin(a)], (7, 1)); N /= np.linalg.norm(N[0]); cinta(M, C, N, .0019, .0006, mt); cinta(M, C[::-1], -N, .0019, .0002, mt)
    ys = np.arange(-.0235, .033, .0058) # las puntadas
    for j, y in enumerate(ys):
        a0 = math.pi * 1.5 - .10 * math.sin(y * 90); t = np.linspace(-1, 1, 7); r = math.sqrt(max(1e-6, R * R - y * y)); A = a0 + t * .0029 / r; yy_ = y + t * .0011; C = np.array([sobre(b, a, -.0006 + .0011 * (1 - u ** 4)) for b, a, u in zip(yy_, A, t)]); N = C / np.linalg.norm(C, axis=1)[:, None]; cinta(M, C, N, .0013, .0006, mt)
    soga(M, np.stack([0 * (t := np.linspace(.060, .088, 9)), t, 0 * t], -1), GRUESO * .97, mt); o = M.objeto('bola'); suelda(o); nodo('bola_sale', (0, .068, 0), o); return o

def nudo(mt):
    """Una cabeza de turco de tres vueltas y cinco picos: la cuerda pasa una vez por arriba y una por abajo, de verdad"""
    p, q, n, r, rb = 3, 5, 260, .0034, .0108; t = np.arange(n) / n * TAU; lat = 1.02 * np.sin(q * t); K = []
    f = np.arange(6000) / 6000 * TAU # los cruces: dos momentos de la cuerda en el mismo lugar, sin(q a) = sin(q b) con a = b + 2 pi k / p
    for k in range(1, p):
        b = f; a = b + TAU * k / p; g = np.sin(q * a) - np.sin(q * b); i = np.where(np.sign(g) != np.sign(np.roll(g, -1)))[0]; K += list(f[i] + TAU / 12000)
    K = np.array(sorted(K)); K = K[np.append(np.diff(K) > 1e-3, True)]; sg = np.where(np.arange(len(K)) % 2, 1., -1.); KK = np.concatenate([K - TAU, K, K + TAU]); SS = np.tile(sg, 3); j = np.searchsorted(KK, t) - 1; e = (t - KK[j]) / (KK[j + 1] - KK[j]); e = (1 - np.cos(e * math.pi)) / 2; al = SS[j] * (1 - e) + SS[j + 1] * e
    print('  cruces del nudo', len(K)); rr = rb + al * r * .62; C = np.stack([rr * np.cos(lat) * np.cos(p * t), rr * np.sin(lat) * 1.12, rr * np.cos(lat) * np.sin(p * t)], -1); M = Malla(); soga(M, C, r, mt, True)
    la = np.linspace(-math.pi / 2, math.pi / 2, 9); P = np.array([[[.0088 * math.cos(a) * math.cos(b), .0095 * math.sin(a), .0088 * math.cos(a) * math.sin(b)] for b in np.arange(14) / 14 * TAU] for a in la]); M.manto(P, uv(9, 15, .05, .14, 0, .5), mt, alreves=True); o = M.objeto('nudo'); suelda(o); return o

if __name__ == '__main__':
    limpia(); d = carpeta(); mt = tiento(d); bola(d, mt); nudo(mt); M = Malla(); y = np.linspace(0, 1, CORTES + 1); soga(M, np.stack([0 * y, y, 0 * y], -1), GRUESO, mt, vueltas=VUELTAS); suelda(M.objeto('soga')); exporta('boleadoras.glb')
