# San Ignacio por dentro, con los numeros de la planta y los cortes publicados por la UTN. Fuentes, y que es dato y que es supuesto: docs/referencias/san-ignacio.md
#   python blender/iglesia/levantar.py      ->  mundo/iglesia/muros.bin y muros.json (lo que se dibuja) y blender/iglesia/muros.npz (para hornear la luz)
# Se piensa al reves, como se talla: un bloque macizo al que se le saca el aire de la nave, las capillas, las bovedas y la cupula. Despues se le suman las molduras. Los cortes son exactos (manifold3d), asi que no quedan rendijas.
# Ejes: los de three.js. x: para el norte (la calle de la Moneda Vieja, hoy Alsina), 0 en el medio de la nave. y: para arriba, 0 en el piso. z: la puerta esta en 0 y el altar mayor en -61
import json, math, os
import numpy as np
from manifold3d import Manifold as M, CrossSection as C, OpType
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); SALE = os.path.join(RAIZ, 'mundo', 'iglesia'); LADO = 2048

# ---------- los numeros, en metros ----------
NAVE, MURO, CAP = 4.9, 6.45, 11.45                                    # media nave; hasta donde llega su muro; el fondo de las capillas
AFUERA = 13.05; LARGO = 62.8; ALTAR = 61.2
TRAMOS = [-8.07, -14.15, -20.22, -26.3, -32.37]                       # el medio de cada capilla
PRES = [-50.65, -56.55]                                               # y los dos tramos del presbiterio: abajo las sacristias, arriba la galeria
PILARES = [-11.11, -17.185, -23.26, -29.335]                          # los pilares, entre capilla y capilla
CORO = 5.6; ARRANQUE = 9.3                                            # el fondo del nartex; donde empieza la boveda
CRU, CR = -42.25, 5.6                                                 # el crucero: el medio y la mitad del lado
GAL = 6.5                                                             # el piso de las galerias altas y del coro
ANILLO, PASARELA, TAMBOR, RC = 14.9, 16.1, 17.75, 5.64                # la cupula: el anillo, donde se camina, donde arranca y su radio
GRADAS = [(-47.15, .17), (-54.3, .34), (-54.7, .51), (-55.1, .68)]    # los escalones del presbiterio

# ---------- las piezas. Cada una lleva su numero: por el se sabe despues de quien es cada cara ----------
QUE = {}                                                              # numero -> (material, 'giro' si es redonda alrededor de un eje parado, centro)
def pieza(m, mat, giro=None): m = m.as_original(); QUE[m.original_id()] = (mat, giro); return m
def caja(x0, x1, y0, y1, z0, z1): return M.cube((x1 - x0, y1 - y0, z1 - z0)).translate((x0, y0, z0))
def por_z(P, z0, z1): return M.extrude(C([np.array(P, float)]), z1 - z0).translate((0, 0, z0))                          # un perfil en (x, y), estirado a lo largo de la nave
def por_x(P, x0, x1): return M.extrude(C([np.array(P, float)]), x1 - x0).transform([[0, 0, 1, x0], [0, 1, 0, 0], [1, 0, 0, 0]])     # un perfil en (z, y), estirado a lo ancho
def vuelta(P, x, z, n=96): return M.revolve(C([np.array(P, float)]), n).rotate((-90, 0, 0)).translate((x, 0, z))        # un perfil en (radio, y), girado
def arco(c, w, y0, imp, n=28, alto=None): h = alto or w; return [(c - w, y0), (c + w, y0)] + [(c + w * math.cos(a), imp + h * math.sin(a)) for a in np.linspace(0, math.pi, n + 1)]
def rect(x0, x1, y0, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def moldura(x0, x1, z0, z1, P):                                       # una moldura que rodea un pilar, con las esquinas a inglete. P: (cuanto sale, a que altura)
    L = []
    for (a, ya), (b, yb) in zip(P, P[1:]):
        if yb - ya < 1e-5: continue
        L.append(M.hull_points(np.array([(x, y, z) for e, y in ((a, ya), (b, yb)) for x in (x0 - e, x1 + e) for z in (z0 - e, z1 + e)])))
    return M.batch_boolean(L, OpType.Add)
def media_cana(y, e0, e1, h, n=5, hueca=False): return [(e0 + (e1 - e0) * ((1 - math.cos(t)) if hueca else math.sin(t)), y + h * (math.sin(t) if hueca else 1 - math.cos(t))) for t in np.linspace(0, math.pi / 2, n + 1)]
def toro(y, e, r, n=8): return [(e + r * math.sin(t), y + r - r * math.cos(t)) for t in np.linspace(0, math.pi, n + 1)]
BASA = [(.13, 0), (.13, .30)] + toro(.30, .06, .055) + [(.06, .41), (.05, .43)] + media_cana(.43, .05, .0, .07)
CAPITEL = [(0, 7.98), (.0, 8.0)] + toro(8.0, .005, .03) + [(.005, 8.06), (.005, 8.52)] + media_cana(8.52, .01, .09, .12) + [(.11, 8.64), (.11, 8.74)] + media_cana(8.74, .11, .22, .12, hueca=True) + [(.25, 8.88), (.25, 8.97)] + media_cana(8.97, .26, .36, .14) + [(.38, 9.11), (.38, 9.2)] + [(.38, 9.2), (.02, 9.3)]
IMPOSTA = [(.0, 3.58)] + media_cana(3.58, .0, .05, .08) + [(.05, 3.66), (.05, 3.76)] + media_cana(3.76, .05, .11, .08) + [(.12, 3.84), (.12, 3.9), (.0, 3.92)]
def unir(L): return M.batch_boolean(L, OpType.Add)

def edificio():
    # el macizo: la nave alta, las capillas a los costados, el crucero, el tambor y la cupula
    fuera = unir([caja(-AFUERA, AFUERA, -.6, 12.4, -LARGO, 0), caja(-6.9, 6.9, -.6, 15.6, -LARGO, 0), caja(-AFUERA, AFUERA, -.6, 15.6, CRU - 6.6, CRU + 6.6), vuelta([(0, 15), (6.55, 15), (6.55, 18.6)] + [(6.3 * math.cos(a), TAMBOR + 6.3 * math.sin(a)) for a in np.linspace(.14, math.pi / 2, 16)], 0, CRU)])
    aire = []
    def saca(m, mat='cal', giro=None): aire.append(pieza(m, mat, giro))
    B = arco(0, NAVE, 0, ARRANQUE, 48); saca(por_z(B, CRU + CR - .05, -CORO)); saca(por_z(arco(0, NAVE, GAL, ARRANQUE, 48), -CORO, -1.35))                       # la nave, y el coro arriba de la entrada
    saca(por_z(B, -ALTAR, CRU - CR + .05)); saca(por_x(arco(CRU, NAVE, 0, ARRANQUE, 48), -CAP - .05, CAP + .05))                                                    # el presbiterio y los brazos del crucero
    saca(caja(-CR, CR, 0, ARRANQUE, CRU - CR, CRU + CR))                                                                                                            # el cuadrado del medio
    R = CR * math.sqrt(2); E = vuelta([(0, ARRANQUE)] + [(R * math.cos(a), ARRANQUE + R * math.sin(a)) for a in np.linspace(0, math.pi / 2, 33)], 0, CRU, 128); saca(pieza(E, 'cal', (ARRANQUE, R)) ^ caja(-CR, CR, ARRANQUE, ANILLO + .02, CRU - CR, CRU + CR), 'cal', (ARRANQUE, R))     # las pechinas: una esfera que pasa por las cuatro esquinas
    saca(vuelta([(0, ANILLO), (RC, ANILLO), (RC, TAMBOR)] + [(RC * math.cos(a), TAMBOR + RC * math.sin(a)) for a in np.linspace(0, math.pi / 2, 25)][1:], 0, CRU, 128), 'cal', (TAMBOR, RC))
    for a in range(4): saca(M.hull_points(np.array([(x * w, y + (q - .5) * s * 2, -z) for z, w, s in ((5.2, .78, .1), (6.0, .6, 0), (6.9, .6, 0)) for x in (-1, 1) for q, y in ((0, 16.55), (1, 18.5))])).rotate((0, 90 * a, 0)).translate((0, 0, CRU)))      # las cuatro ventanas de la cupula
    for s in (-1, 1):
        X = lambda a, b: (min(a * s, b * s), max(a * s, b * s))
        for i, z in enumerate(TRAMOS):
            saca(por_x(arco(z, 2.5, 0, 3.75, 32), *X(MURO, CAP))); saca(por_z(arco(s * 8.95, 2.5, 0, 3.75, 32), z - 2.5, z + 2.5))                                 # la capilla: dos bovedas cruzadas
            saca(por_x(arco(z, 1.9, 0, 3.9, 32), *X(NAVE - .3, MURO + .01)))                                                                                       # el arco que da a la nave
            saca(por_z(arco(s * 8.95, 1.45, 0, 2.5, 24), z - 4.9 if i == 4 else z - 3.7, z - 2.45))                                                                # el paso a la capilla que sigue, y de la ultima al crucero
        saca(por_z(arco(s * 8.95, 2.5, GAL, 9.5, 28, 1.6), -35.3, -4.7), 'gal'); saca(por_z(arco(s * 8.95, 2.5, GAL, 9.5, 28, 1.6), -60.2, -49.0), 'gal')          # las galerias altas
        for z in TRAMOS + PRES:
            saca(por_x(arco(z, 2.0, 9.0 if z < -40 else 8.9, ARRANQUE, 32), *X(3.2, NAVE + .0)))                                                                   # el luneto: el mordisco que le hace a la boveda
            saca(por_x(arco(z, 1.55, GAL, ARRANQUE, 28), *X(NAVE - .4, 8.3)))                                                                                      # el arco de la galeria
            saca(M.hull_points(np.array([(s * x, y, z + w * k) for x, w, ya, yb in ((CAP - .02, 1.25, 7.25, 9.95), (12.25, .8, 7.6, 9.75), (12.3, .8, 7.6, 9.75)) for k in (-1, 1) for y in (ya, yb)]))); saca(caja(*X(12.25, AFUERA + .1), 7.6, 9.75, z - .8, z + .8))      # su ventana, que se abre en abanico para adentro
        saca(M.hull_points(np.array([(s * x, y, CRU + w * k) for x, w, ya, yb in ((CAP, 1.25, 9.35, 12.3), (12.3, .8, 9.75, 12.0), (12.35, .8, 9.75, 12.0)) for k in (-1, 1) for y in (ya, yb)]))); saca(caja(*X(12.3, AFUERA + .1), 9.75, 12.0, CRU - .8, CRU + .8))      # la ventana alta de cada brazo
        saca(caja(*X(NAVE - .1, NAVE + .32), .17, 2.55, -50.15, -49.05)); saca(por_z(arco(s * 3.2, .85, .0, 2.9, 20), -1.45, .1))                                  # la puerta de la sacristia (un nicho, con la hoja al fondo) y las dos puertas chicas
    # el nartex: tres tramos con bovedas cruzadas, y tres arcos a la nave
    saca(por_x(arco(-2.95, 1.6, 0, 3.9, 28), -NAVE, NAVE)); saca(por_z(arco(0, 1.3, 0, 4.2, 28), -CORO - .1, -1.35)); [saca(por_z(arco(s * 3.45, 1.15, 0, 4.1, 28), -CORO - .1, -1.35)) for s in (-1, 1)]
    saca(por_z(arco(0, 1.3, 0, 3.7, 28), -1.45, .1)); saca(M.hull_points(np.array([(k * w, y, -z) for z, w, ya, yb in ((1.36, 1.25, 7.9, 11.2), (.6, .85, 8.3, 11.0), (.55, .85, 8.3, 11.0)) for k in (-1, 1) for y in (ya, yb)]))); saca(caja(-.85, .85, 8.3, 11.0, -.56, .1))      # la puerta grande y la ventana del coro
    casa = pieza(fuera, 'fuera') - unir(aire)

    # lo que se le suma: pilastras con basa y capitel, fajones, impostas, la cornisa de la cupula, escalones
    suma = []
    def pone(m, mat='cal', giro=None): suma.append(pieza(m, mat, giro))
    FAJA = lambda w: C([np.array([(r * math.cos(a), ARRANQUE + r * math.sin(a)) for a in np.linspace(0, math.pi, 49)] + [(q * math.cos(a), ARRANQUE + q * math.sin(a)) for a in np.linspace(math.pi, 0, 49)]) for r, q in ((NAVE + .1, NAVE - w),)])
    def fajon(z, ancho, w): return M.extrude(FAJA(w), ancho).translate((0, 0, z - ancho / 2))
    def pilastra(x0, x1, z0, z1): pone(unir([caja(x0, x1, 0, 9.25, z0, z1), moldura(x0, x1, z0, z1, BASA), moldura(x0, x1, z0, z1, CAPITEL)]))
    for z in PILARES + [-5.6 - .5, -35.9]:
        fin = z > -7 or z < -35; a = .5 if fin else .78
        for s in (-1, 1): x = sorted((s * (NAVE - .12), s * (NAVE + .5))); q = sorted((s * (NAVE - .3), s * (NAVE + .5))); pilastra(*x, z - a, z + a); pilastra(*q, z - a + .24, z + a - .24)
        pone(fajon(z, (a - .24) * 2, .16)); pone(fajon(z, a * 2, .06))
        if not fin: [pone(moldura(*sorted((s * NAVE, s * MURO)), z - 1.14, z + 1.14, IMPOSTA)) for s in (-1, 1)]
    for s in (-1, 1):                                                 # los pilares que sostienen la cupula, con la cornisa dando toda la vuelta, y las pilastras del presbiterio
        for zs in (1, -1):
            za, zb = CRU + zs * CR, CRU + zs * NAVE
            pone(unir([moldura(*sorted((s * NAVE, s * 5.9)), *sorted((za, za + zs * .5)), P) for P in (BASA, CAPITEL)] + [moldura(*sorted((s * CR, s * (10.7))), *sorted((zb, zb + zs * .9)), P) for P in (BASA, CAPITEL)]))
        for z, a in ((-53.6, .5), (-60.55, .5)): x = sorted((s * (NAVE - .16), s * (NAVE + .5))); pilastra(*x, z - a, z + a)
        pone(moldura(*sorted((s * NAVE, s * MURO)), -5.9, -6.17, IMPOSTA)); pone(moldura(*sorted((s * NAVE, s * MURO)), -35.2, -34.27, IMPOSTA))
    for z in (-53.6, -60.55): pone(fajon(z, 1.0, .1))
    for z in (CRU + CR + .28, CRU - CR - .28): pone(fajon(z, .5, .1))
    A = [(6.2, 14.72), (CR - .0, 14.72)] + [(CR - e, y) for e, y in [(.06, 14.78), (.06, 14.95), (.1, 14.97), (.1, 15.12)] + media_cana(15.12, .1, .17, .09) + [(.17, 15.24), (.04, 15.26), (.04, 15.56)] + media_cana(15.56, .05, .13, .1, hueca=True) + [(.14, 15.67), (.14, 15.78)] + media_cana(15.80, .36, .44, .1) + [(.46, 15.92), (.46, 16.02)] + media_cana(16.02, .46, .52, .06) + [(.52, PASARELA)]] + [(6.2, PASARELA)]
    pone(vuelta(A, 0, CRU, 128), 'cal', (None, CR))
    D = caja(-.055, .055, 15.67, 15.80, -(CR - .1), -(CR - .29)); pone(unir([D.rotate((0, 360 / 96 * i, 0)) for i in range(96)]).translate((0, 0, CRU)), 'cal')      # los dentellones
    pone(vuelta([(5.3, TAMBOR - .02), (5.9, TAMBOR - .02), (5.9, TAMBOR + .14), (RC - .05, TAMBOR + .14)] + [(RC - e, y) for e, y in [(.09, TAMBOR + .11), (.09, TAMBOR + .05), (.05, TAMBOR - .02)]], 0, CRU, 128) - unir([caja(-.8, .8, 16, 19, -7, 7).rotate((0, 90 * a, 0)) for a in (0, 1)]).translate((0, 0, CRU)), 'cal', (None, RC))      # un filete donde arranca la media naranja
    for (z, y), sig in zip(GRADAS, [g[0] for g in GRADAS[1:]] + [-ALTAR - .1]): pone(caja(-NAVE - .05, NAVE + .05, -.2, y, sig - .01, z), 'grada')
    for s in (-1, 1): pone(caja(*sorted((s * 9.4, s * CAP + s * .1)), -.2, .17, CRU - 2.2, CRU + 2.2), 'grada'); [pone(caja(*sorted((s * 10.15, s * CAP + s * .1)), -.2, .17, z - 1.5, z + 1.5), 'grada') for z in TRAMOS]      # la tarima de cada altar
    for z in TRAMOS + PRES: [pone(caja(*sorted((s * (NAVE - .07), s * (NAVE + .3))), 6.28, GAL + .02, z - 2.02, z + 2.02)) for s in (-1, 1)]                      # el borde de la galeria
    pone(caja(-NAVE - .05, NAVE + .05, 6.2, GAL + .02, -CORO - .12, -CORO + .2))
    return casa + unir(suma)

# ---------- que es cada cara: [el material de src/dibujo/materia.js, el color]. Con esto se pinta y con esto rebota la luz ----------
COLOR = dict(cal=['cal_interior', [1., .975, .92]], fuera=['cal', [.66, .60, .49]], techo=['azotea', [.33, .17, .11]], piso=['azotea', [.33, .19, .12]], grada=['madera', [.20, .125, .075]], ladrillo=['vereda', [.30, .17, .11]])
def material(mat, n, c):                                              # n: para donde mira. c: el medio de la cara
    if mat == 'fuera': return 'fuera' if n[1] < .6 else 'techo'
    if mat == 'grada': return 'grada'
    if n[1] > .9 and c[1] < .3: return 'piso'
    if n[1] > .9 and abs(c[1] - GAL) < .2: return 'ladrillo'
    return 'cal'

def main():
    m = edificio().to_mesh64(); V = np.asarray(m.vert_properties)[:, :3].astype(float); F = np.asarray(m.tri_verts).astype(np.int64); ini = np.asarray(m.run_index).astype(int) // 3; ids = np.asarray(m.run_original_id); de = np.zeros(len(F), int)
    for a, b, i in zip(ini, ini[1:], ids): de[a:b] = i
    N = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); A = np.linalg.norm(N, axis=1); ok = A > 1e-9; F, N, de, A = F[ok], N[ok] / A[ok][:, None], de[ok], A[ok] / 2; c = V[F].mean(1)
    MAT = [material(QUE[d][0], n, q) for d, n, q in zip(de, N, c)]; ok = np.array([not (k == 'fuera' and q[1] < -.5) for k, q in zip(MAT, c)]) & ~((c[:, 1] < -.55)); F, N, de, A, c = F[ok], N[ok], de[ok], A[ok], c[ok]; MAT = [k for k, o in zip(MAT, ok) if o]
    # los paños: caras seguidas de la misma pieza que doblan poco. Se los estira como papel, para que cada uno tenga su lugar en la imagen de la luz
    nt = len(F); lado = {}
    for t in range(nt):
        for k in range(3): lado[(F[t, k], F[t, (k + 1) % 3])] = (t, k)
    UV = np.zeros((nt, 3, 2)); pano = np.full(nt, -1); np_ = 0; redondo = []
    for t0 in np.argsort(-A):
        if pano[t0] >= 0: continue
        g = QUE[de[t0]][1]; n = N[t0]; redondo.append(None); pila = [t0]; pano[t0] = np_
        if not g:                                                     # el primero se apoya con lo que esta parado, parado
            u = np.cross((0., 1, 0), n); u = np.array([1., 0, 0]) if np.linalg.norm(u) < .2 else u / np.linalg.norm(u); u = np.array([0, 0, -1.]) if abs(n[1]) > .98 else u; v = np.cross(n, u); P = V[F[t0]]; UV[t0] = np.stack([P @ u, P @ v], 1)
        while pila:
            t = pila.pop(0)
            for k in range(3):
                a, b = F[t, k], F[t, (k + 1) % 3]; q = lado.get((b, a))
                if q is None: continue
                s, j = q
                if pano[s] >= 0 or de[s] != de[t] or MAT[s] != MAT[t] or N[s] @ N[t] < math.cos(math.radians(38)): continue
                pano[s] = np_; pila.append(s)
                if g: continue
                # la cara vecina se acuesta al lado, apoyada en el borde que comparten
                pa, pb = UV[t, k], UV[t, (k + 1) % 3]; e = pb - pa; L = np.linalg.norm(e); X = V[F[s, (j + 2) % 3]]; d = V[b] - V[a]; l = np.linalg.norm(d)
                if L < 1e-9 or l < 1e-9: L = l = 1e-9
                e1 = e / L; w = X - V[a]; x = w @ d / l; y = math.sqrt(max(w @ w - x * x, 0)); UV[s, j], UV[s, (j + 1) % 3], UV[s, (j + 2) % 3] = pb, pa, pa + e1 * x + np.array([e1[1], -e1[0]]) * y
        if g: redondo[-1] = g
        np_ += 1
    redondo0 = list(redondo)
    for p, g in enumerate(redondo):                                   # lo redondo no se puede estirar: la cupula y las pechinas se miran desde arriba, y los anillos se desenrollan
        if not g: continue
        I = np.flatnonzero(pano == p); P = V[F[I]]; x, z = P[..., 0], P[..., 2] - CRU; r = np.hypot(x, z); th = np.arctan2(x, -z); y0, R = g
        if y0 is not None: f = np.arctan2(r, np.maximum(P[..., 1] - y0, 0)) * R + np.maximum(y0 - P[..., 1], 0); UV[I] = np.stack([f * np.sin(th), -f * np.cos(th)], -1)
        else: th = np.where(th - th[:, :1] > math.pi, th - 2 * math.pi, np.where(th - th[:, :1] < -math.pi, th + 2 * math.pi, th)); s = [0.]; UV[I] = np.stack([th * R, P[..., 1] + (R - r)], -1)
    UV0, pano0 = UV.copy(), pano.copy()
    # un paño con forma de arco, o con agujeros, desperdicia mucho lugar: se lo parte al medio, a lo largo, y cada mitad se acomoda, hasta que llene su rectangulo
    G8 = [(math.cos(a), math.sin(a)) for a in np.radians(np.arange(0, 90, 7.5))]
    def justo(I): q = UV[I].reshape(-1, 2); K = [np.ptp(q @ np.array([[cc, -ss], [ss, cc]]), axis=0) for cc, ss in G8]; k = int(np.argmin([w[0] * w[1] for w in K])); return K[k][0] * K[k][1], k
    pila = [(p, *justo(np.flatnonzero(pano == p))) for p in range(np_)]
    while pila:
        p, cubre, k = pila.pop(); I = np.flatnonzero(pano == p); cc, ss = G8[k]; UV[I] = UV[I] @ np.array([[cc, -ss], [ss, cc]])
        if len(I) < 4 or cubre < .6 or A[I].sum() > cubre * .62: continue
        q = UV[I].mean(1); e = int(np.argmax(np.ptp(UV[I].reshape(-1, 2), axis=0))); mi, ma = UV[I][..., e].min(), UV[I][..., e].max(); b = q[:, e] > (mi + ma) / 2
        if b.all() or not b.any(): continue
        (ca, ka), (cb, kb) = justo(I[~b]), justo(I[b])
        if ca + cb > cubre * .9: continue
        pano[I[b]] = np_; redondo.append(None); pila += [(p, ca, ka), (np_, cb, kb)]; np_ += 1
    # el lugar de cada paño en la imagen. Lo de afuera va con menos detalle
    PA = []; factor = np.ones(np_)
    for p in range(np_):
        I = np.flatnonzero(pano == p); q = UV[I].reshape(-1, 2); lo, hi = q.min(0), q.max(0); k = MAT[I[0]]; factor[p] = .1 if k == 'techo' else .15 if k == 'fuera' else .6 if c[I, 1].mean() > GAL - .1 and abs(c[I, 0]).mean() > MURO else 1; PA.append((lo, hi))
        if (hi - lo)[1] > (hi - lo)[0]: UV[I] = np.stack([UV[I][..., 1], -UV[I][..., 0]], -1); PA[-1] = (np.array([lo[1], -hi[0]]), np.array([hi[1], -lo[0]]))
    den = .03; from scipy.ndimage import maximum_filter1d
    while True:                                                       # cada paño va donde quede mas abajo, como en el Tetris, de mayor a menor
        T = np.array([np.maximum(2, np.ceil((hi - lo) / den * f) + 1) for (lo, hi), f in zip(PA, factor)]).astype(int); R = np.zeros((np_, 4), int); alto = np.zeros(LADO, int); bien = T[:, 0].max() + 2 <= LADO and (T + 2).prod(1).sum() < LADO * LADO * .97
        for p in np.lexsort((-T[:, 0], -T[:, 1])) if bien else []:
            w, h = T[p] + 2; m = maximum_filter1d(alto, w, origin=-(w // 2) if w % 2 else -(w // 2 - 1) - 1 + (w % 2 == 0))[:LADO - w + 1] if w > 1 else alto; x = int(m.argmin()); y = int(alto[x:x + w].max())
            if y + h > LADO: bien = False; break
            R[p] = (x + 1, y + 1, *T[p]); alto[x:x + w] = y + h
        if bien: break
        den *= 1.02
    lo = np.array([p[0] for p in PA]); ES = (R[:, 2:] - 1) / np.maximum(np.array([p[1] - p[0] for p in PA]), 1e-6); ES = np.minimum(ES, 1 / den * 1.0001); PX = R[pano][:, None, :2] + .5 + (UV - lo[pano][:, None]) * ES[pano][:, None]      # en puntos de la imagen
    # para donde mira cada punta: el promedio de las caras de su paño que se juntan ahi
    NS = np.zeros((nt, 3, 3)); J = {}
    for t in range(nt):
        for k in range(3): J.setdefault((F[t, k], pano0[t]), []).append(t)
    for t in range(nt):
        for k in range(3): L = J[(F[t, k], pano0[t])]; L = [s for s in L if N[s] @ N[t] > .7]; e = (N[L] * A[L][:, None]).sum(0); NS[t, k] = e / np.linalg.norm(e)
    # por donde va el dibujo del revoque en lo curvo: lo que se estiro arriba sirve tambien para esto
    DIB = np.zeros((nt, 3, 3)); curvo = {p for p in range(len(redondo0)) if MAT[np.flatnonzero(pano0 == p)[0]] == 'cal' and (N[pano0 == p] @ N[pano0 == p].T).min() < .99}
    for t in range(nt):
        p = pano0[t]
        if p not in curvo: continue
        g = redondo0[p]
        if g and g[0] is not None: DIB[t] = np.concatenate([UV0[t], np.full((3, 1), 3.)], 1); continue      # la cupula y las pechinas, como se ven desde arriba: rodeandola, el dibujo se juntaba en la punta
        if g: P = V[F[t]]; th = np.arctan2(P[:, 0], -(P[:, 2] - CRU)); th = th - np.round((th - th[0]) / (2 * math.pi)) * 2 * math.pi; r = np.hypot(P[:, 0], P[:, 2] - CRU); DIB[t] = np.stack([np.abs(th) * 4.2, np.arctan2(P[:, 1] - (g[0] or 9), r) * g[1] + 20, np.full(3, 3.)], 1); continue
        DIB[t] = np.concatenate([UV0[t], np.full((3, 1), 3.)], 1)
    # las puntas: se juntan las que son iguales en todo
    mallas = {}; partes = []; off = 0; lov, tam = V[np.unique(F)].min(0), np.ptp(V[np.unique(F)], 0)
    def mete(a):
        nonlocal off; b = a.tobytes(); b += bytes(-len(b) & 3); r = off; partes.append(b); off += len(b); return r
    cab = []
    for k in sorted(set(MAT)):
        I = np.flatnonzero(np.array([q == k for q in MAT])); E = np.concatenate([V[F[I]].reshape(-1, 3), NS[I].reshape(-1, 3), PX[I].reshape(-1, 2) / LADO, DIB[I].reshape(-1, 3), np.repeat(pano[I], 3)[:, None]], 1); _, uno, inv = np.unique(np.round(E, 5), axis=0, return_index=True, return_inverse=True); E = E[uno]; n = len(E); ix = inv.reshape(-1); p = np.zeros((n, 4), np.uint16); p[:, :3] = np.round((E[:, :3] - lov) / tam * 65535); q = np.zeros((n, 4), np.int8); q[:, :3] = np.round(E[:, 3:6] * 127)
        cab.append(dict(m=k, n=n, ni=len(ix), p=mete(p), no=mete(q), uv=mete(np.round(E[:, 6:8] * 65535).astype(np.uint16)), c=mete(E[:, 11].astype(np.uint16)), **(dict(d=mete(E[:, 8:11].astype(np.float32))) if E[:, 10].any() else {}), i=mete(ix.astype(np.uint32 if n > 65535 else np.uint16))))
    os.makedirs(SALE, exist_ok=True); open(f'{SALE}/muros.bin', 'wb').write(b''.join(partes)); json.dump(dict(color=COLOR, lo=lov.round(4).tolist(), tam=tam.round(4).tolist(), mallas=cab), open(f'{SALE}/muros.json', 'w')); mats = sorted(set(MAT))
    np.savez_compressed(f'{AQUI}/muros.npz', P=V[F].astype(np.float32), N=NS.astype(np.float32), FN=N.astype(np.float32), UV=PX.astype(np.float32), pano=pano, mat=np.array([mats.index(k) for k in MAT]), mats=mats, R=R, lado=LADO)
    print(f'{nt} triangulos, {np_} paños, luz a {den*100:.1f} cm por punto, {alto.max()} de {LADO}, {off/1024:.0f} KB. ' + ', '.join(f"{c['m']} {c['ni']//3}" for c in cab))
if __name__ == '__main__': main()
