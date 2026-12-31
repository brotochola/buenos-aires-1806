"""El rebozo atado de la negra. Lo usa caras_vivas.py, y no necesita Blender.

El que trae el modelo esta apoyado en los hombros y no se agarra de nada: los dos bordes de adelante cuelgan sueltos. Aca se lo hace de nuevo: un paño liso, tomado de la nuca, con los dos bordes atados sobre el esternon.
Se simula una sola vez, sobre su cuerpo y su ropa, en la misma postura en que se simulo toda la ropa (Idle_Loop, a los 10/24 de segundo). El nudo se modela aparte y va en la misma malla.

  ata(P, t)   P: la persona, con la camisa ya hecha (camisas.py). t: el Torso. Devuelve la prenda { P, N, UV, T, J, W, plano }. plano: el lugar de cada punto en la tela estirada, de 0 a 1; los del nudo tienen -1
"""
import numpy as np
from camisas import paso, normales, prenda, en255
CUADRO, K, L = .0225, 59, 35         # el paño: cuantos puntos de ancho y de alto, y a que distancia uno del otro, en metros
ANCHO, ALTO = (K - 1) * CUADRO, (L - 1) * CUADRO
ATADO = .3375                        # a cuanto de la nuca, por el borde de arriba, se lo ata: el resto del borde cuelga del nudo
GRUESO = .016                        # lo mas cerca que pueden estar dos dobleces
NUCA, ESTERNON = 1.310, 1.165        # a que altura se apoya atras y se ata adelante, en la postura de reposo
un = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)

# ---------- la postura ----------
def postura(g, esc, clip='Idle_Loop', t=10 / 24): # lo que mueve cada hueso a la piel: una matriz de 4x4 por hueso, de la postura de modelado a la de reposo, en metros
    J = g.J; an = next(a for a in J['animations'] if a['name'] == clip); trs = [dict(translation=np.array(n.get('translation', [0, 0, 0]), float), rotation=np.array(n.get('rotation', [0, 0, 0, 1]), float), scale=np.array(n.get('scale', [1, 1, 1]), float)) for n in J['nodes']]
    for c in an['channels']:
        s = an['samplers'][c['sampler']]; X, Y = g.lee(s['input'])[:, 0], g.lee(s['output']).astype(float); i = int(np.clip(np.searchsorted(X, t, 'right') - 1, 0, len(X) - 1)); j = min(i + 1, len(X) - 1); k = 0 if j == i or s.get('interpolation') == 'STEP' else np.clip((t - X[i]) / (X[j] - X[i]), 0, 1); a, b = Y[i], Y[j]; que = c['target']['path']
        if que == 'rotation': b = b * (1 if a @ b >= 0 else -1); trs[c['target']['node']][que] = un(a + (b - a) * k) # entre dos cuadros vecinos, derecho o por el arco da lo mismo
        else: trs[c['target']['node']][que] = a + (b - a) * k
    padre = {h: i for i, n in enumerate(J['nodes']) for h in n.get('children', [])}; M = {}
    def mundo(i):
        if i not in M:
            x, y, z, w = trs[i]['rotation']; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); m = np.eye(4); m[:3, :3] = R * trs[i]['scale']; m[:3, 3] = trs[i]['translation']; M[i] = mundo(padre[i]) @ m if i in padre else m
        return M[i]
    IB = g.lee(J['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float); return np.stack([mundo(j) @ b for j, b in zip(J['skins'][0]['joints'], IB)]) @ np.diag([1 / esc] * 3 + [1])
def lleva(G, W, P): m = np.einsum('ij,jab->iab', W, G); return np.einsum('iab,ib->ia', m[:, :3, :3], P) + m[:, :3, 3], m # W: los pesos, una columna por hueso
def pesos(o, n): W = np.zeros((len(o['J']), n)); [np.add.at(W, (np.arange(len(W)), o['J'][:, c].astype(int)), o['W'][:, c]) for c in range(4)]; return W / W.sum(1, keepdims=True)

# ---------- el cuerpo, como un campo de distancias ----------
class Cuerpo: # en cada cubito del espacio, a cuanto esta la superficie y para donde es afuera
    def __init__(c, mallas, lado=.01, lejos=.05): # mallas: [(puntos, triangulos, cuanto se la engorda)]
        P, N = [], []
        for X, T, gordo in mallas:
            for _ in range(5): # triangulos chicos: un punto por centimetro
                e = np.stack([np.linalg.norm(X[T[:, k]] - X[T[:, (k + 1) % 3]], axis=1) for k in range(3)], 1); g = e.max(1) > .012
                if not g.any(): break
                k = e[g].argmax(1); t = T[g]; f = np.arange(len(t)); a, b, d = t[f, k], t[f, (k + 1) % 3], t[f, (k + 2) % 3]; m = np.arange(len(t)) + len(X); X = np.r_[X, (X[a] + X[b]) / 2]; T = np.r_[T[~g], np.stack([a, m, d], 1), np.stack([m, b, d], 1)]
            _, pr, de = np.unique(np.round(X * 1e4).astype(int), axis=0, return_index=True, return_inverse=True); X = X[pr]; n = normales(X, de.ravel()[T]); k = np.linalg.norm(n, axis=1) > .5; P.append(X[k] + n[k] * gordo); N.append(n[k])
        P, N = np.concatenate(P), np.concatenate(N); c.lado = lado; c.o = P.min(0) - .06; c.n = np.ceil((P.max(0) + .06 - c.o) / lado).astype(int) + 1; D2 = np.full(c.n.prod(), 9.); cual = np.zeros(c.n.prod(), int); r = int(lejos / lado); base = np.floor((P - c.o) / lado).astype(int); ii = np.arange(len(P))
        for dx in range(-r, r + 1):
            for dy in range(-r, r + 1):
                for dz in range(-r, r + 1):
                    if dx * dx + dy * dy + dz * dz > r * r: continue
                    q = base + [dx, dy, dz]; k = ((q >= 0) & (q < c.n)).all(1); f = (q[k, 0] * c.n[1] + q[k, 1]) * c.n[2] + q[k, 2]; d = ((q[k] * lado + c.o - P[k]) ** 2).sum(1); o = np.argsort(-d); f, d, i = f[o], d[o], ii[k][o]; m = d < D2[f]; f, d, i = f[m], d[m], i[m]; D2[f] = d; cual[f] = i # ordenados de lejos a cerca: queda anotado el mas cercano
        hay = D2 < 9; Q = np.stack(np.meshgrid(*[np.arange(x) for x in c.n], indexing='ij'), -1).reshape(-1, 3) * lado + c.o; c.d = np.where(hay, ((Q - P[cual]) * N[cual]).sum(1), lejos); c.g = np.where(hay[:, None], N[cual], 0)
    def mira(c, X): # distancia y hacia afuera en cada punto, promediando los ocho cubitos
        q = (X - c.o) / c.lado; i = np.clip(np.floor(q).astype(int), 0, c.n - 2); f = np.clip(q - i, 0, 1); d = 0; g = 0
        for e in range(8): b = np.array([e >> 2 & 1, e >> 1 & 1, e & 1]); w = np.where(b, f, 1 - f).prod(1); j = i + b; j = (j[:, 0] * c.n[1] + j[:, 1]) * c.n[2] + j[:, 2]; d = d + w * c.d[j]; g = g + w[:, None] * c.g[j]
        return d, g

# ---------- la tela ----------
I = np.arange(K * L).reshape(L, K); U = np.tile(np.linspace(0, 1, K), L); F = np.repeat(np.linspace(0, 1, L), K); PLANO = np.c_[(U - .5) * ANCHO, F * ALTO] # la fila 0 es la de arriba
def hilos(): # por tandas que no comparten puntos, asi se corrigen todas juntas. (a, b, largo, cuanto resiste estirada, cuanto resiste acortada)
    H = []
    for dk, dl, duro, blando in ((1, 0, 1, .9), (0, 1, 1, .9), (1, 1, .35, .10), (-1, 1, .35, .10), (2, 0, .2, .05), (0, 2, .2, .05), (4, 0, .0, .02), (0, 4, .0, .02)):
        a = I[:L - dl if dl else L, max(0, -dk):K - max(0, dk)]; b = I[dl:, max(0, dk):K - max(0, -dk) or K][:a.shape[0], :a.shape[1]]; s = max(abs(dk), dl); eje = (np.arange(a.shape[1])[None] if dk else np.arange(a.shape[0])[:, None]) // s % 2 + np.zeros(a.shape, int)
        for q in (0, 1): A, B = a[eje == q], b[eje == q]; H.append((A, B, np.linalg.norm(PLANO[A] - PLANO[B], axis=1), duro, blando))
    return H
def simula(cuerpo, nuca, esternon, dice=print):
    h = 1 / 360; H = hilos(); medio = K // 2; ka = int(round(ATADO / (ANCHO / (K - 1)))); X = np.c_[PLANO[:, 0], np.full(K * L, nuca[1] + .035), nuca[2] - .01 - PLANO[:, 1]] # nace acostado a la altura de los hombros, con el borde de arriba en la nuca y el resto para atras
    fijo = np.zeros(K * L, bool); cuello = I[0, medio - 2:medio + 3]; fijo[cuello] = True; punta = [I[:4, medio + s * ka] for s in (-1, 1)]; [fijo.__setitem__(p, True) for p in punta]; libre = np.where(~fijo)[0]; V = np.zeros_like(X); desde = {i: X[p].copy() for i, p in enumerate(punta)}; X0 = X.copy(); pares = None; w = (~fijo).astype(float)
    lugar_nuca = np.c_[PLANO[cuello, 0], np.full(5, nuca[1]), nuca[2] + 6 * PLANO[cuello, 0] ** 2]
    viaje, total = 1.0, 2.6; pasos = int(total / h)
    for s in range(pasos):
        t = s * h; antes = X.copy(); V[libre, 1] -= 9.8 * h; V *= np.exp(-(3.2 if t < 1.7 else 7) * h); X[libre] += V[libre] * h; k = paso(0, .5, t); X[cuello] = X0[cuello] + (lugar_nuca - X0[cuello]) * k
        for i, p in enumerate(punta): # cada punta viaja por afuera del hombro y por encima del pecho, hasta el nudo
            lado = (-1, 1)[i]; A, D = desde[i], esternon + np.c_[np.full(4, lado * .006), -np.arange(4) * .006, .003 * (1 + lado) - np.arange(4) * .001]; q = paso(.1, viaje, t); arco = np.array([lado * .10, .02, .16]) * np.sin(np.pi * q); X[p] = A + (D - A) * q + arco
        for vuelta in range(3):
            for a, b, r, duro, blando in H:
                d = X[b] - X[a]; l = np.sqrt((d * d).sum(1)) + 1e-9; c = np.where(l > r, duro, blando) * (l - r) / l / np.maximum(w[a] + w[b], 1); d *= c[:, None]; X[a] += d * w[a, None]; X[b] -= d * w[b, None]
        if s % 6 == 0: # quien esta cerca de quien, sin contar a los vecinos de tejido
            Y = X.astype(np.float32); x2 = (Y ** 2).sum(1); D = x2[:, None] + x2[None] - 2 * Y @ Y.T; a, b = np.where(np.triu(D < .028 ** 2, 1)); lejos = np.linalg.norm(PLANO[a] - PLANO[b], axis=1) > .055; pares = a[lejos], b[lejos]
        a, b = pares
        if len(a): d = X[b] - X[a]; l = np.sqrt((d * d).sum(1)) + 1e-9; c = np.clip(GRUESO - l, 0, None) / l * .5; d *= c[:, None]; np.add.at(X, a, -d * w[a, None]); np.add.at(X, b, d * w[b, None])
        dis, g = cuerpo.mira(X[libre]); toca = dis < 0; i = libre[toca]; X[i] -= g[toca] * dis[toca, None]; m = X[i] - antes[i]; n = un(g[toca]); X[i] -= (m - (m * n).sum(1, keepdims=True) * n) * .35 # y el roce: lana sobre lino
        V[libre] = (X[libre] - antes[libre]) / h; v = np.linalg.norm(V, axis=1, keepdims=True); V *= np.minimum(1, 3 / (v + 1e-9))
        if s % 120 == 0: dice(f'{t:.2f} s: velocidad {v.mean():.3f}, mas estirado {max(((np.linalg.norm(X[a] - X[b], axis=1) / r).max()) for a, b, r, d, _ in H[:4]):.2f}')
    return X, ka

def vestida(P, t): # el cuerpo entero y la ropa, en la postura de reposo: [(puntos, triangulos, cuanto se engorda, pesos)]. Se engorda para que la tela no quede apoyada justo en la piel
    n = len(P['nom']); G = postura(P['g'], P['esc']); WT = np.zeros((len(t.usa), n)); [WT.__setitem__((slice(None), P['nom'].index(x)), t.W[:, i]) for i, x in enumerate(t.nom) if x in P['nom']]; WT /= WT.sum(1, keepdims=True)
    L = [(P['entero'], np.r_[t.Q[:, [0, 1, 2]], t.Q[:, [0, 2, 3]]], .019, WT)] + [(x['P'], x['T'], gordo, pesos(x, n)) for x, gordo in ((P['p'], .019), (P['camisa'], .017), (prenda(P, 'abajo'), .010))]; return G, [(lleva(G, W, X)[0], T, gordo, W) for X, T, gordo, W in L]

def plancha(X, cuerpo, atado): # la simulacion deja los puntos a los saltitos. Primero se emparejan a lo largo de la tela, asi el tejido corre derecho; despues hacia afuera, para sacar las arrugas de papel; y al final se vuelve a apoyar en el cuerpo
    orilla = np.zeros(K * L, bool); orilla[np.r_[I[0], I[-1], I[:, 0], I[:, -1]]] = True; atadura = np.minimum(*[np.linalg.norm(PLANO - PLANO[p], axis=1) for p in atado]) < .03; a, b = atado; bordes = [(I[0, a:b + 1], 6), (I[0, :a + 1], 2), (I[0, b:], 2), (I[-1], 2), (I[:, 0], 2), (I[:, -1], 2)] # el del cuello, mas
    def fuera(X): Q = X.reshape(L, K, 3); return un(np.cross(np.gradient(Q, axis=1), np.gradient(Q, axis=0))).reshape(-1, 3)
    for vuelta in range(24):
        n = fuera(X); d = vecinos_de_tejido(X) - X; alto = (d * n).sum(1, keepdims=True) * n; X = np.where((orilla | atadura)[:, None], X, X + .5 * (d - alto) + (.5 * alto if vuelta % 4 == 0 else 0))
        for e, veces in bordes:
            for _ in range(veces if vuelta % 4 == 0 else 0): X[e[1:-1]] = .5 * X[e[1:-1]] + .25 * (X[e[:-2]] + X[e[2:]])
        d, n = cuerpo.mira(X); X = X - n * (np.minimum(d, 0) * ~atadura)[:, None]
    return X

# ---------- que hueso lleva a cada punto ----------
def vecinos_de_tejido(M): S = np.zeros_like(M); g = np.zeros(K * L); [(np.add.at(S, a, M[b]), np.add.at(S, b, M[a]), np.add.at(g, a, 1), np.add.at(g, b, 1)) for a, b in ((I[:, :-1].ravel(), I[:, 1:].ravel()), (I[:-1].ravel(), I[1:].ravel()))]; return S / g[:, None]
def huesos(X, cuerpo, nom, codo, atado): # los de la piel que tiene mas cerca, pero sin seguir a las manos, y al antebrazo y a las piernas solo a medias. Lo mismo que hacia Blender (pesos_cerca, en exporta.py)
    B = np.concatenate([x[0] for x in cuerpo]); W = np.concatenate([x[3] for x in cuerpo]); M = np.zeros((len(X), len(nom)))
    for i, x in enumerate(X): d = ((B - x) ** 2).sum(1); k = np.argpartition(d, 6)[:6]; M[i] = (W[k] / (np.sqrt(d[k]) + .01)[:, None]).sum(0)
    h = lambda n: nom.index(n)
    def pasa(de, a, cuanto=1): c = M[:, de] * cuanto; M[:, de] -= c; M[:, a] += c
    for i, n in enumerate(nom):
        if n[-2:] not in ('_l', '_r'): continue
        if n.split('_')[0] in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb'): pasa(i, h('upperarm' + n[-2:]))
        if n.split('_')[0] in ('foot', 'ball'): pasa(i, h('calf' + n[-2:]))
    for l in ('_l', '_r'): pasa(h('lowerarm' + l), h('upperarm' + l)); pasa(h('upperarm' + l), h('spine_01'), .75 * np.clip((codo + .12 - X[:, 1]) / .22, 0, 1)); pasa(h('thigh' + l), h('pelvis'), .62); pasa(h('calf' + l), h('pelvis'), .62)
    M /= M.sum(1, keepdims=True)
    hombro = paso(.26, .16, np.hypot(np.maximum(0, np.abs(PLANO[:, 0]) - ATADO), PLANO[:, 1]))[:, None] # lo que cae suelto se empareja mucho; lo apoyado en los hombros, apenas: tiene que moverse igual que la blusa de abajo
    for v in range(25): M = (lambda E: E if v < 5 else M * hombro + E * (1 - hombro))(.4 * M + .6 * vecinos_de_tejido(M))
    k = np.minimum(*[np.linalg.norm(PLANO - PLANO[p], axis=1) for p in atado]); k = paso(.12, .03, k)[:, None]; return M * (1 - k) + pecho(nom) * k # lo que esta junto al nudo va con el pecho, igual que el nudo
def pecho(nom): w = np.zeros(len(nom)); w[nom.index('spine_03')] = 1; return w

# ---------- el nudo ----------
def tubo(linea, ancho, hondo, frente, lados=12, pliegues=(0, 0, 0)): # una tira de tela enroscada a lo largo de una linea. pliegues: cuantos, cuanto y cuanto se retuercen
    S = np.array(linea, float); n = len(S); t = un(np.gradient(S, axis=0)); c = un(np.cross(np.broadcast_to(frente, S.shape), t)); f = np.cross(t, c); a = np.arange(lados) / lados * 2 * np.pi; P = []
    for i in range(n): r = 1 + pliegues[1] * np.cos(pliegues[0] * a + pliegues[2] * i / n); co, si = np.cos(a), np.sin(a); P.append(S[i] + (np.sign(co) * np.abs(co) ** .85 * r * ancho[i])[:, None] * c[i] + (np.sign(si) * np.abs(si) ** .85 * r * hondo[i])[:, None] * f[i])
    q = np.arange(n * lados).reshape(n, lados); a, b, c_, d = q[:-1], np.roll(q, -1, 1)[:-1], q[1:], np.roll(q, -1, 1)[1:]; T = np.stack([np.stack([a, c_, b], -1), np.stack([b, c_, d], -1)]).reshape(-1, 3); tapa = [[q[0, 0], q[0, i], q[0, i + 1]] for i in range(1, lados - 1)] + [[q[-1, 0], q[-1, i + 1], q[-1, i]] for i in range(1, lados - 1)]; P = np.concatenate(P); T = np.r_[T, tapa]; dentro = (normales(P, T) * (P - np.repeat(S, lados, 0))).sum() < 0; return P, T[:, ::-1] if dentro else T # las caras, siempre para afuera
def curva(*p, n=9): # una linea suave por esos puntos (Catmull-Rom)
    p = np.array(p, float); p = np.r_[[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]; r = []
    for u in np.linspace(0, len(p) - 3 - 1e-9, n): i = int(u); t = u - i; a, b, c, d = p[i:i + 4]; r.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(r)
def nudo(donde, afuera, tela): # en centimetros: x a su izquierda, y para arriba, z hacia afuera del pecho. tela: los puntos del paño, para que las puntas se apoyen encima
    arriba = un(np.array([0, 1, 0]) - afuera * afuera[1]); ejes = np.stack([np.cross(arriba, afuera), arriba, afuera]); D = (tela - donde) @ ejes.T * 100; D = D[D[:, 2] > -8]
    def encima(p, hondo=.7): return np.array([[x, y, max([z] + [q + hondo - .12 * np.hypot(a - x, b - y) ** 2 for a, b, q in D if np.hypot(a - x, b - y) < 2.6])] for x, y, z in p])
    G = lambda n, *p: np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(p)), p); z = np.array([0, 0, 1.]); A = []
    A.append(tubo(curva((1.9, 1.5, -.6), (1.1, .9, 1.0), (-.2, -.1, 1.7), (-1.4, -1.1, .9), (-2.0, -1.8, -.7)), G(9, .9, 1.35, 1.5, 1.35, .9), G(9, .6, .95, 1.05, .95, .6), z, 12, (3, .10, 1.2)))   # la vuelta que cruza por adelante
    A.append(tubo(curva((-2.2, 1.2, -.7), (-1.5, .9, .4), (0, .2, .6), (1.5, -.9, .4), (2.2, -1.4, -.7)), G(9, .9, 1.4, 1.5, 1.4, .9), G(9, .6, .95, 1.0, .95, .6), z, 12, (3, .10, -1.2)))               # y la que va por abajo
    for l, largo in ((1, 9.4), (-1, 8.2)): A.append(tubo(encima(curva((.3 * l, -.8, .3), (1.4 * l, -2.5, 1.6), (2.7 * l, -.62 * largo, 1.8), (3.2 * l, -largo, 1.4), n=9)), G(9, .9, 1.35, 1.7, 1.95, 2.0, 1.8, 1.4, .85, .2), G(9, .65, .75, .75, .68, .6, .5, .4, .3, .15), z, 12, (4, .20, .9 * l))) # las dos puntas
    k = np.cumsum([0] + [len(p) for p, _ in A]); P = np.concatenate([p for p, _ in A]) / 100; T = np.concatenate([t + k[i] for i, (_, t) in enumerate(A)]); return donde + P @ ejes, T, P

# ---------- la prenda ----------
def ata(P, t, dice=lambda *x: None):
    G, B = vestida(P, t); C = Cuerpo([x[:3] for x in B]); nom = P['nom']; hueso = lambda n: (G[nom.index(n)] @ np.r_[np.linalg.inv(P['g'].lee(P['g'].J['skins'][0]['inverseBindMatrices'])[nom.index(n)].reshape(4, 4).T)[:3, 3] * P['esc'], 1])[:3]
    def borde(y, z0, z1): z = np.linspace(z0, z1, 300); d, g = C.mira(np.c_[np.zeros(300), np.full(300, y), z]); i = np.where(d[:-1] * d[1:] <= 0)[0]; return z[i], g[i]
    nuca = borde(NUCA, -.25, 0)[0][0]; z, g = borde(ESTERNON, 0, .3); X, ka = simula(C, np.array([0, NUCA, nuca - .004]), np.array([0, ESTERNON, z[-1] + .012]), dice); atado = [K // 2 - ka, K // 2 + ka]
    X = plancha(X, C, atado); dice('borde de arriba entre los nudos, sobre su largo:', round(np.linalg.norm(np.diff(X[I[0, atado[0]:atado[1] + 1]], axis=0), axis=1).sum() / (2 * ka * CUADRO), 3))
    # los triangulos: la diagonal de cada cuadrito va para el lado de la esquina que tiene mas cerca, y la cenefa dobla justo por ahi
    a, b, c, d = (I[:-1, :-1], I[:-1, 1:], I[1:, :-1], I[1:, 1:]); izq = np.arange(K - 1)[None] < K // 2; T = np.where(izq[..., None, None], np.stack([np.stack([a, c, b], -1), np.stack([b, c, d], -1)], 2), np.stack([np.stack([a, c, d], -1), np.stack([a, d, b], -1)], 2)).reshape(-1, 3)
    N = normales(X, T); afuera = (N * (X - [0, 0, -.02])).sum() > 0; T = T if afuera else T[:, ::-1]; N = N if afuera else -N
    # el dobladillo: una vuelta mas, unos milimetros adentro y abajo del borde. Sin eso, el canto se ve como el de un papel
    vuelta = np.r_[I[0, :-1], I[:-1, -1], I[-1, :0:-1], I[:0:-1, 0]]; dentro = np.where(PLANO[vuelta] <= 1e-9, 1, 0) * [0, 1] + np.where(PLANO[vuelta, 1:] >= ALTO - 1e-9, 1, 0) * [0, -1] + np.where(np.abs(PLANO[vuelta, :1]) >= ANCHO / 2 - 1e-9, -np.sign(PLANO[vuelta, :1]), 0) * [1, 0]; q = PLANO[vuelta] + dentro * .010; f = np.c_[(q[:, 0] + ANCHO / 2), q[:, 1]] / CUADRO; i = np.minimum(np.floor(f).astype(int), [K - 2, L - 2]); r = f - i
    en = lambda Y: sum(Y[I[i[:, 1] + e, i[:, 0] + u]] * ((r[:, 0] if u else 1 - r[:, 0]) * (r[:, 1] if e else 1 - r[:, 1]))[:, None] for u in (0, 1) for e in (0, 1)); H = en(X) - un(en(N)) * .004; m, n = len(vuelta), K * L; v = np.arange(m); w = (v + 1) % m; TH = np.r_[np.c_[vuelta, vuelta[w], n + v], np.c_[vuelta[w], n + w, n + v]]; TH = TH if ((np.cross(X[TH[0, 1]] - X[TH[0, 0]], np.r_[X, H][TH[0, 2]] - X[TH[0, 0]]) @ N[vuelta[0]]) < 0) else TH[:, ::-1]
    X, plano, T = np.r_[X, H], np.r_[PLANO, q], np.r_[T, TH]; W = huesos(X[:n], [B[0], B[3]], nom, hueso('lowerarm_l')[1], [I[0, k] for k in atado]); W = np.r_[W, en(W)]
    # la cenefa: el dibujo tiene las listas a lo largo de un costado. Se lo acomoda a la distancia que hay hasta la orilla mas cercana, sin contar la de arriba
    ancha = lambda s: s + np.maximum(0, s - .25) * .35; x = plano[:, 0] + ANCHO / 2; s = ancha(np.minimum(x, ANCHO - x)); W2 = 2 * ancha(ANCHO / 2); fondo = ALTO - plano[:, 1]; a_lo_largo = np.where(fondo <= s, np.where(x < ANCHO / 2, s, W2 - s), np.where(x < ANCHO / 2, fondo, W2 - fondo)); UV = np.c_[np.minimum(fondo, s), .08 + a_lo_largo / 2]
    XN, TN, PN = nudo(np.array([0, ESTERNON - .008, z[-1] + .020]), un(un(g[-1:])[0] * [0, .5, 1]), X); k = len(X); X, T = np.r_[X, XN], np.r_[T, TN + k]; W = np.r_[W, np.broadcast_to(pecho(nom), (len(XN), len(nom)))]; UV = np.r_[UV, np.c_[0.33 + PN[:, 0], 0.68 - PN[:, 1]]]; plano = np.r_[np.c_[x / ANCHO, 1 - plano[:, 1] / ALTO], np.full((len(XN), 2), -1.)]
    J = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, J, 1); w = np.where(w > .01, w, 0); w = en255(w / w.sum(1, keepdims=True)); W = np.zeros_like(W); np.put_along_axis(W, J, w, 1); _, m = lleva(G, W, X); A = np.linalg.inv(m[:, :3, :3]); Y = np.einsum('iab,ib->ia', A, X - m[:, :3, 3]) # de vuelta a la postura de modelado
    return dict(P=Y, N=normales(Y, T), UV=UV, T=T, J=J, W=w, plano=plano)
