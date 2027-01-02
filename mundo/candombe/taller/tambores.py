# Los tambores del candombe: un tronco ahuecado a golpe de azuela y un cuero crudo clavado en la boca. Que se sabe y que se supone: docs/referencias/candombe.md
#   python3 -I mundo/candombe/taller/tambores.py <carpeta con rough_wood_*.jpg y brown_leather_*.jpg, de Poly Haven (CC0)>
# Escribe mundo/candombe/tambores.bin (las mallas, de cerca y de lejos, con la luz que les llega en cada punto) y tambores_c.webp / tambores_n.webp (color y relieve).
# En la foto, la mitad izquierda es la madera (a lo ancho, la vuelta del tronco; a lo alto, de la punta a la boca) y la derecha el cuero (el centro del parche al medio).
import sys, json, struct, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
DE, AQUI = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); N = 1024; az = np.random.default_rng(1806)
foto = lambda n: np.asarray(Image.open(os.path.join(DE, n)).convert('RGB').resize((N, N), Image.LANCZOS), float) / 255
lin, srgb = lambda c: np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4), lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
def ruido(s, sx=None): a = gaussian_filter(az.standard_normal((N, N)), (s, sx or s), mode='wrap'); return a / a.std()
def nubes(s): return sum(ruido(s / 2 ** k) * .5 ** k for k in range(4)) / 1.33
sube = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def normal(h, k): dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.stack([-dx, dy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def suma(a, b): n = np.stack([a[..., 0] + b[..., 0], a[..., 1] + b[..., 1], a[..., 2] * b[..., 2]], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
# ---------- la madera: la foto de un tronco viejo, pintada del marron de una madera en uso, con los bocados de la azuela y la grasa de las manos cerca de la boca ----------
Y = np.linspace(1, 0, N)[:, None] * np.ones((1, N)); w = lin(foto('rough_wood_Diffuse.jpg')); l = w.mean(-1); l = l / l.mean()
bocado = np.zeros((N, N)); U, W = np.meshgrid(np.arange(N), np.arange(N))
for _ in range(520): # cada golpe de azuela saca una cuchara alargada: el fondo, hundido, y un filo donde salio la astilla
    cx, cy, a, b = az.uniform(0, N), az.uniform(0, N), az.uniform(16, 30), az.uniform(38, 80); dx, dy = (U - cx + N / 2) % N - N / 2, (W - cy + N / 2) % N - N / 2; r = (dx / a) ** 2 + (dy / b) ** 2; bocado = np.minimum(bocado, np.where(r < 1, -(1 - r) * az.uniform(.5, 1), 0))
mano = sube(Y + .05 * nubes(60), .70, .93); viejo = nubes(90); c = np.array([.235, .125, .060]) * (l[..., None] ** np.array([.95, 1.05, 1.15])); c *= (1 + .13 * viejo)[..., None]; gris = l[..., None] * np.array([.17, .125, .085]); c = c * (1 - .35 * sube(viejo, .2, 1.6)[..., None]) + gris * .35 * sube(viejo, .2, 1.6)[..., None]
c *= (1 - .55 * mano)[..., None] * (1 + .30 * (bocado - bocado.mean()))[..., None]; pie = sube(-Y + .02 * nubes(30), -.16, -.02)[..., None]; c = c * (1 - .6 * pie) + np.array([.115, .085, .055]) * .6 * pie
nw = foto('rough_wood_nor_gl.jpg') * 2 - 1; nw[..., :2] *= 1.25; madera, nm = c, suma(nw, normal(gaussian_filter(bocado, 1.6, mode='wrap'), 2.6))
# ---------- el cuero crudo: sin curtir, amarillento, con la raya oscura del lomo, pelo que quedo en el borde y el medio gastado por las manos ----------
x, y = (U - N / 2 + .5) / (N / 2), (N / 2 - W - .5) / (N / 2); r, a = np.hypot(x, y), np.arctan2(y, x); BORDE = .80 # hasta aca es parche; de aca al final, lo que baja por el costado
n1, n2, n3 = nubes(70), nubes(24), nubes(7); c = np.array([.44, .325, .185]) * np.exp(.10 * n1 + .05 * n2 + .025 * n3)[..., None] * np.stack([np.ones((N, N)), 1 + .03 * n1, 1 + .08 * n1], -1)
lomo = np.exp(-((x * .94 + y * .34 + .10 * y * y - .12 + .02 * n2) / .11) ** 2); c *= (1 - .42 * lomo * (.8 + .2 * n2))[..., None]
gasta = np.exp(-((np.hypot(x * 1.1, (y + .28) * 1.25) + .05 * n2) / .33) ** 2); c = c * (1 - .55 * gasta[..., None]) + np.array([.17, .105, .055]) * .55 * gasta[..., None]; canto = np.exp(-((r - BORDE) / .045) ** 2); c *= (1 - .35 * canto)[..., None]
pelo = gaussian_filter(az.standard_normal((N, N)), .7); ang, rad = ((a / (2 * np.pi) + .5) * N * 3) % N, r * 90; pelo = map_coordinates(pelo, [rad % N, ang], order=1, mode='wrap'); pelo /= pelo.std(); hay = sube(r + .05 * n2 + .05 * n1, .86, .95); overo = sube(n1 + .3 * n2, -.1, .25)[..., None]
cp = (np.array([.075, .038, .018]) * (1 - overo) + np.array([.40, .33, .24]) * overo) * np.exp(.38 * pelo)[..., None]; c = c * (1 - hay[..., None]) + cp * hay[..., None]; venas = np.abs(ruido(16)); c *= (1 - .10 * np.exp(-(venas / .05) ** 2) * (1 - hay))[..., None]
pliegue = np.sin(a * 46 + 2.5 * n1) * sube(r, .78, .88) * (1 - .5 * hay); nc = foto('brown_leather_nor_gl.jpg') * 2 - 1; nc[..., :2] *= .5; cuero, nq = c, suma(suma(nc, normal(gaussian_filter(n2, 3) * (1 - gasta), 1.3)), normal(pliegue * 2.2 + pelo * hay * .5, .9))
img = lambda m: Image.fromarray((np.clip(m, 0, 1) * 255 + .5).astype('uint8')); img(srgb(np.concatenate([madera, cuero], 1))).save(os.path.join(AQUI, 'tambores_c.webp'), quality=88, method=6); img(np.concatenate([nm, nq], 1) * .5 + .5).save(os.path.join(AQUI, 'tambores_n.webp'), quality=90, method=6)
# ---------- las mallas ----------
class Malla:
    def __init__(s): s.p, s.u, s.c, s.i, s.n = [], [], [], [], 0
    def red(s, P, UV, C, filas, cols, vuelta=False): # filas por columnas de puntos
        s.p.append(np.asarray(P, float).reshape(-1, 3)); s.u.append(np.asarray(UV, float).reshape(-1, 2)); s.c.append(np.asarray(C, float).reshape(-1, 3)); k = np.arange(filas * cols).reshape(filas, cols) + s.n; a, b, c, d = k[:-1, :-1], k[:-1, 1:], k[1:, :-1], k[1:, 1:]; t = np.stack([a, b, c, b, d, c], -1).reshape(-1, 3); s.i.append(t[:, ::-1] if vuelta else t); s.n += filas * cols
    def cierra(s):
        p, u, c, i = np.concatenate(s.p), np.concatenate(s.u), np.concatenate(s.c), np.concatenate(s.i); q = p[i]; f = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); i = i[np.linalg.norm(f, axis=1) > 1e-12]; q = p[i]; f = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); n = np.zeros_like(p); [np.add.at(n, i[:, k], f) for k in range(3)]
        _, v = np.unique(np.round(p * 2e4), axis=0, return_inverse=True); v = v.ravel(); m = np.zeros((v.max() + 1, 3)); np.add.at(m, v, n); n = m[v]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; return p, n, u, c, i # los puntos repetidos en la costura de la foto comparten la normal
def tronco(L, boca, pie, panza, semilla, clavos, estacas=False, fino=True):
    g = np.random.default_rng(semilla); M = Malla(); A, F = (80, 44) if fino else (18, 6); a = np.linspace(0, 2 * np.pi, A + 1); fa = g.uniform(0, 6.28, 9); sg = g.uniform(0, 1)
    def radio(t, a): # t: 0 el pie, 1 la boca. Nunca es redondo del todo: es un arbol, y lo trabajaron a mano
        r = pie + (boca - pie) * t ** .85 + panza * np.sin(np.pi * t) ; return r * (1 + .020 * np.sin(2 * a + fa[0]) + .012 * np.sin(3 * a + fa[1] + 2 * t) + .008 * np.sin(5 * a + fa[2] + 5 * t) + (.006 * np.sin(11 * a + fa[3] + 9 * t) * np.sin(7 * t * np.pi + fa[4]) if fino else 0))
    eje = lambda t: (.018 * L * np.sin(np.pi * t) * np.cos(fa[5]), .018 * L * np.sin(np.pi * t) * np.sin(fa[5])); uw = lambda a, t: np.stack([(a / (2 * np.pi)) * .5 * .998 + .001, .012 + .976 * t], -1)
    t = np.linspace(0, 1, F); T, AA = np.meshgrid(t, a, indexing='ij'); R = radio(T, AA); ex, ez = eje(T); P = np.stack([ex + R * np.sin(AA), T * L + (.006 * np.sin(3 * AA + fa[6]) * (1 - T) ** 4), ez + R * np.cos(AA)], -1); baja = sube(T, 1 - .10 / L, 1 - .05 / L); M.red(P, uw(AA, T), np.repeat((1 - .45 * baja * (T < 1 - .05 / L))[..., None], 3, -1) * (.72 + .28 * sube(T, 0, .12))[..., None], F, A + 1)
    if fino: # por adentro: el hueco, negro de hollin, que se ve por el pie
        q = np.array([0, .004, .02, .4]); T, AA = np.meshgrid(q, a, indexing='ij'); gr = .030 * np.array([0, .8, 1, 1])[:, None]; R = radio(T, AA) - gr; y = np.array([0, -.004, .01, .4])[:, None] * L; M.red(np.stack([R * np.sin(AA), y + .006 * np.sin(3 * AA + fa[6]) * (1 - T) ** 4, R * np.cos(AA)], -1), uw(AA, .05 + T * .5), np.repeat(np.array([.6, .5, .3, .06])[:, None, None] * np.ones((1, A + 1, 1)), 3, -1), 4, A + 1, True)
    # el cuero: el parche apenas hundido, el canto redondo y lo que baja por el costado, cortado a cuchillo
    falda = (.060 + .010 * np.sin(4 * a + fa[7]) + .006 * np.sin(9 * a + fa[8]) + (g.uniform(-.004, .004, A + 1) if fino else 0)); falda[-1] = falda[0]; pr = ([0, .2, .4, .6, .75, .87, .94] if fino else [0, .6, .94]); m = len(pr); ba = ([.15, .4, .65, .9, 1, 1.0] if fino else [1]); filas = m + (3 if fino else 1) + len(ba); P, UV, C = [], [], []; Rb = radio(np.ones_like(a), a) + .0035; cr = .009
    for k in pr: P.append(np.stack([Rb * k * np.sin(a), np.full_like(a, L + cr - .004 * (1 - k * k)), Rb * k * np.cos(a)], -1)); UV.append((k * BORDE * .985, a)); C.append(1.)
    for k in ([30, 60, 90] if fino else [60]): s = np.radians(k); R = Rb - cr + cr * np.sin(s); P.append(np.stack([R * np.sin(a), np.full_like(a, L + cr * np.cos(s)), R * np.cos(a)], -1)); UV.append((BORDE * .985 + .012 * k / 90, a)); C.append(1.)
    for j, k in enumerate(ba): y = L - falda * k; q = np.clip(y / L, 0, 1); ult = fino and j == len(ba) - 1; R = radio(q, a) + (-.001 if ult else .0035 + .0022 * np.sin(a * clavos + fa[2]) * k * (k > .3) + .002 * k); P.append(np.stack([R * np.sin(a), y + (.002 if ult else 0), R * np.cos(a)], -1)); UV.append((BORDE + .19 * k, a)); C.append(.94 if not ult else .35)
    giro = fa[4]; M.red(np.stack(P), np.stack([np.stack([.75 + .25 * u * np.sin(b + giro), .5 + .5 * u * np.cos(b + giro)], -1) for u, b in UV]), np.stack([np.full((A + 1, 3), v) for v in C]), filas, A + 1, True)
    if fino: # clavos de herrero, de cabeza despareja, o estacas de madera metidas a golpes
        for k in range(clavos):
            b = (k + g.uniform(-.16, .16)) / clavos * 2 * np.pi; f = np.interp(b % (2 * np.pi), a, falda); y = L - f * g.uniform(.52, .68); R = float(radio(np.array(y / L), np.array(b))) + .005; o = np.array([np.sin(b), 0, np.cos(b)]); lado = np.array([np.cos(b), 0, -np.sin(b)]); arr = np.array([0, 1, 0.]); S = 9; w = np.linspace(0, 2 * np.pi, S); Q, UV, C = [], [], []
            if estacas: o2 = o * .93 + arr * g.uniform(.15, .35); o2 /= np.linalg.norm(o2); l2 = lado; a2 = np.cross(o2, l2); z = [(0, .0078), (.010, .0076), (.030, .0066), (.034, .0052), (.035, 0)]; tono = np.array([1.25, 1.2, 1.1]) * g.uniform(.75, 1.1)
            else: o2, l2, a2 = o, lado, arr; h = g.uniform(.0066, .0088); z = [(-.002, h * 1.02), (.0012, h), (.0035, h * .72), (.0046, h * .3), (.0048, 0)]; tono = np.array([.16, .145, .14]) * g.uniform(.8, 1.3)
            fac = 1 + g.uniform(-.10, .10, S); fac[-1] = fac[0]
            for d, rr in z: Q.append(o * R + arr * y + o2 * d + (np.cos(w) * rr * fac)[:, None] * l2 + (np.sin(w) * rr * fac)[:, None] * a2); UV.append(np.stack([.1 + .02 * np.cos(w) + .03 * (k % 9), .35 + .03 * np.sin(w) + d * 2], -1)); C.append(np.tile(tono, (S, 1)))
            M.red(np.stack(Q), np.stack(UV), np.stack(C), len(z), S, estacas)
    return M.cierra()
def tabla(M, largo, ancho, grueso, mover, fino, uv0=0, semilla=1): # una tabla hachada: los cantos comidos, la cara despareja. A lo largo de x
    g = np.random.default_rng(semilla); f = g.uniform(0, 6.28, 6); A, F = (24, 26) if fino else (8, 2); b = np.linspace(0, 2 * np.pi, A + 1); t = np.linspace(-1, 1, F); pts, UV, C = [], [], []; n = 7; cx, sy = np.cos(b), np.sin(b); k = (np.abs(cx) ** n + np.abs(sy) ** n) ** (-1 / n)
    for j, x in enumerate(np.concatenate([[-1], t, [1]])):
        e = 0 if j in (0, F + 1) else 1 - .12 * (j in (1, F)); z = cx * k * ancho / 2 * (1 + .03 * np.sin(2.2 * x + f[0]) + .012 * np.sin(7 * x + f[1])) * e; y = sy * k * grueso / 2 * (1 + .05 * np.sin(4 * x + f[2] + cx)) * e - .10 * grueso * np.exp(-((x - .05) / .6) ** 2) * (sy > 0) * (1 - np.abs(cx) ** 2); pts.append(np.stack([np.full_like(b, x * largo / 2 * (.994 if 1 < j < F else 1)) + .004 * np.sin(5 * b + f[3]) * (abs(x) == 1), y, z], -1)); UV.append(np.stack([uv0 + .02 + (b / (2 * np.pi)) * .30, np.full_like(b, .10 + .55 * (x + 1) / 2)], -1)); C.append(np.repeat((np.where(sy < -.5, .5, .95) * (1.25))[:, None], 3, 1))
    M.red(mover(np.stack(pts)), np.stack(UV), np.stack(C), F + 2, A + 1, True)
def banco(fino):
    M = Malla(); gira = lambda g, o, e='z': (lambda P: P @ np.array([[np.cos(g), np.sin(g), 0], [-np.sin(g), np.cos(g), 0], [0, 0, 1]]).T[:, :] + o)
    tabla(M, 2.05, .30, .050, lambda P: P + [0, .405, 0], fino, 0, 3)
    for s in (-1, 1): tabla(M, .42, .25, .042, gira(np.pi / 2 + s * .14, [s * .72, .19, 0]), fino, .1, 5 + s) # dos tablones de punta, abiertos hacia afuera
    return M.cierra()
COSAS = {'macu': lambda f: tronco(1.16, .185, .135, .030, 11, 13, True, f), 'llamador': lambda f: tronco(.78, .150, .092, .012, 23, 15, False, f), 'repicador': lambda f: tronco(.62, .122, .080, .010, 37, 13, False, f), 'banco': banco}
listas = {}; cuenta = {}
for k, hace in COSAS.items():
    for v, f in (('', True), ('_lejos', False)):
        p, n, u, c, i = hace(f); cuenta[k + v] = len(i); listas |= {f'{k}{v}_p': p.astype('<f4'), f'{k}{v}_n': n.astype('<f4'), f'{k}{v}_u': u.astype('<f4'), f'{k}{v}_c': c.astype('<f4'), f'{k}{v}_i': i.astype('<u2')}
partes, cuerpo, o = {}, b'', 0
for k, x in listas.items(): b = x.tobytes(); partes[k] = ['u2' if x.dtype == '<u2' else 'f4', o, x.size]; b += b'\0' * (-len(b) % 4); cuerpo += b; o += len(b)
t = json.dumps({'partes': partes}, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); open(os.path.join(AQUI, 'tambores.bin'), 'wb').write(struct.pack('<I', len(t)) + t + cuerpo); print(cuenta, [(f, os.path.getsize(os.path.join(AQUI, f))) for f in ('tambores.bin', 'tambores_c.webp', 'tambores_n.webp')])
