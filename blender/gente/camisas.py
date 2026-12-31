"""Rehace las camisas que se rompieron al armar los modelos. La usa caras_vivas.py.

A los modelos del juego se les saco la camisa y la piel que quedaban tapadas por el poncho, el rebozo o el saco. De lejos no se nota, pero de cerca quedaba en jirones y por ahi asomaba la piel.
Aca se hace de nuevo sobre el mismo cuerpo: cada punto de la camisa es un punto de la piel, corrido unos milimetros para afuera y llevado por los mismos huesos. Asi la piel no puede atravesarla.
De la camisa original queda lo que esta sano (las mangas y el faldon de los hombres), y donde estaba se respeta cuanto se separa del cuerpo.

  Torso(G_, V, cuerpo)            le completa el cuerpo a cada uno: P['entero']
  presta(G_, torso, de, a, ...)   una prenda rota se cambia por la de otro que la tenga entera, acomodada a este cuerpo: el chaleco del forastero y la camisa del negro
  camisas(G_, torso, VT, ad, ref) a cada persona de G_ le agrega P['camisa'] = { P, N, UV, T, J, W }
  tapados(...)                    que piel queda abajo
El rebozo atado de la negra se hace aparte, en rebozo.py
"""
import numpy as np
TORSO = ('spine', 'clavicle', 'neck', 'upperarm', 'lowerarm', 'pelvis')
paso = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# Que tapa la camisa de cada uno. Las alturas y los anchos, en metros sobre el cuerpo de la señora (canon), que sirve de regla para todos
#   escote(x, y, z)  positivo donde hay camisa     manga   hasta que parte del brazo llega (0 el hombro, 1 el codo)     baja   hasta donde llega por abajo
#   queda            (altura, manga): de ahi para abajo se usa la camisa original. None: se la cambia entera             aire   cuanto se separa, como minimo
def escote_mujer(x, y, z): return (.392 + .62 * np.abs(x) - y) / 1.18 - .0122 # donde termina la puntilla que dibuja la piel (tapado, en cara.js)
def escote_hombre(x, y, z): return np.minimum(.505 - y, np.maximum(np.maximum(np.abs(x) - .068 * np.sqrt(np.clip((y - .327) / .13, 0, 1)), .327 - y), 2 * (.03 - z))) # una U hasta el pecho, y atras cerrada
def escote_cerrado(x, y, z): return np.minimum(.520 - y, .125 - np.abs(x)) # a los de saco les falta solo al pie del cuello: lo demas lo tapan el chaleco y el saco
MUJER = dict(escote=escote_mujer, manga=.80, baja=-.2, queda=None, aire=.0065, vuelo=.010); PONCHO = dict(escote=escote_hombre, manga=.90, baja=.20, queda=(.25, .76), aire=.006, vuelo=0); SACO = dict(escote=escote_cerrado, manga=.35, baja=.37, queda=(9, -9), aire=.0035, vuelo=0)
CORTES = dict(senora=MUJER, mujer=MUJER, negra=MUJER, hombre=PONCHO, paisano=PONCHO, negro={**PONCHO, 'manga': .45, 'queda': (.25, .30)}, senor=SACO, forastero={**SACO, 'baja': .24}); DE_SACO = ('negro', 'senor', 'forastero')

def rayos(O, D, tri, desde, hasta): # de cada punto, hacia D: todas las distancias a las que cruza un triangulo, de menor a mayor
    medio = tri.mean(1); radio = (np.linalg.norm(tri - medio[:, None], axis=2).max(1) + max(abs(desde), hasta)) ** 2; A, E, F = tri[:, 0], tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]; R = []; nada = np.zeros(0); m2 = (medio ** 2).sum(1); cruz = lambda a, b: np.stack([a[..., 1] * b[..., 2] - a[..., 2] * b[..., 1], a[..., 2] * b[..., 0] - a[..., 0] * b[..., 2], a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]], -1)
    for o, d in zip(O, D):
        i = np.where(m2 - 2 * (medio @ o) + o @ o < radio)[0] if d.any() else []
        if not len(i): R.append(nada); continue
        e, f = E[i], F[i]; h = cruz(d, f); det = (e * h).sum(1); det[np.abs(det) < 1e-14] = np.nan; s = o - A[i]; u = (s * h).sum(1) / det; q = cruz(s, e); v = (q @ d) / det; t = (f * q).sum(1) / det; R.append(np.sort(t[(u >= -1e-3) & (v >= -1e-3) & (u + v <= 1.001) & (t > desde) & (t < hasta)]))
    return R
class Red: # quien es vecino de quien, para emparejar y promediar
    def __init__(r, n, caras): e = np.concatenate([np.stack([caras[:, k], caras[:, (k + 1) % caras.shape[1]]], 1) for k in range(caras.shape[1])]); e = np.unique(np.sort(e, 1), axis=0); r.a = np.r_[e[:, 0], e[:, 1]]; r.b = np.r_[e[:, 1], e[:, 0]]; r.n = n; r.g = np.bincount(r.a, minlength=n).astype(float)
    def suma(r, X): return np.stack([np.bincount(r.a, X[r.b, c], r.n) for c in range(X.shape[1])], 1)
    def medio(r, X): return r.suma(X) / np.maximum(r.g, 1)[:, None]
    def rellena(r, X, sabe, vueltas=1500): # donde no se sabe, lo mas parejo posible entre lo que se sabe
        X = X.copy(); X[~sabe] = X[sabe].mean(0)
        for _ in range(vueltas): X[~sabe] = r.medio(X)[~sabe]
        return X
def normales(P, T):
    n = np.zeros_like(P); c = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def en255(W): # los pesos se guardan en enteros de 0 a 255. La suma tiene que dar justo 255: cada unidad que falta corre el punto varios milimetros. El primero es siempre el mas grande
    q = np.floor(W * 255 + .5); q[:, 0] += 255 - q.sum(1); return q / 255
def redondea(Q, *X): # una vuelta de Catmull-Clark: la misma cuenta que hace cara.js con la piel. Devuelve los cuadrados nuevos, y cada lista de X en los puntos nuevos
    n, nf = int(Q.max()) + 1, len(Q); e = np.stack([Q, np.roll(Q, -1, 1)], 2).reshape(-1, 2); o = np.sort(e, 1); E, de, veces = np.unique(o, axis=0, return_inverse=True, return_counts=True); de = de.reshape(nf, 4); ne = len(E); orilla = veces == 1; S = []
    for x in X:
        c = x[Q].mean(1); s = np.zeros((ne, x.shape[1])); np.add.at(s, de.ravel(), np.repeat(c, 4, 0)); m = x[E].mean(1); pe = np.where(orilla[:, None], m, (x[E].sum(1) + s) / 4)
        gf = np.bincount(Q.ravel(), minlength=n)[:, None]; sf = np.zeros((n, x.shape[1])); np.add.at(sf, Q.ravel(), np.repeat(c, 4, 0)); se = np.zeros((n, x.shape[1])); ge = np.zeros(n); [np.add.at(se, E[:, k], m) for k in (0, 1)]; [np.add.at(ge, E[:, k], 1) for k in (0, 1)]
        g = np.maximum(gf, 1); pv = (sf / g + 2 * se / np.maximum(ge, 1)[:, None] + (g - 3) * x[:n]) / g; so = np.zeros((n, x.shape[1])); go = np.zeros(n); [np.add.at(so, E[orilla, k], x[E[orilla, 1 - k]]) for k in (0, 1)]; [np.add.at(go, E[orilla, k], 1) for k in (0, 1)]; b = go > 0; pv[b] = .75 * x[:n][b] + .25 * so[b] / go[b][:, None]; S.append(np.r_[pv, pe, c])
    i = np.arange(nf); N = np.concatenate([np.stack([Q[:, k], n + de[:, k], n + ne + i, n + de[:, (k + 3) % 4]], 1) for k in range(4)]); return N, S
def recorta(T, f, *X): # se queda con lo que tiene f > 0, partiendo los triangulos justo por el borde
    f = np.where(np.abs(f) < 1e-9, 1e-9, f); X = [list(x) for x in X]; f = list(f); ya = {}; S = []
    def corte(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in ya: a, b = k; t = f[a] / (f[a] - f[b]); ya[k] = len(f); f.append(0.); [x.append(x[a] * (1 - t) + x[b] * t) for x in X]
        return ya[k]
    for t in T.tolist():
        d = [f[i] > 0 for i in t]; n = sum(d)
        if n == 3: S.append(t)
        elif n: k = d.index(True) if n == 1 else (d.index(False) + 1) % 3; a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; S += [[a, corte(a, b), corte(a, c)]] if n == 1 else [[a, b, corte(b, c)], [a, corte(b, c), corte(a, c)]]
    S = np.array(S, int).reshape(-1, 3); u, i = np.unique(S, return_inverse=True); return i.reshape(-1, 3), [np.array(x)[u] for x in X]

class Torso: # el tronco y los brazos enteros de cada uno, aunque al modelo le falte un pedazo
    def __init__(t, G_, V, cuerpo):
        # los pesos de cada punto, por nombre de hueso: de alguien que todavia lo tenga
        t.nom = nom = sorted({n for P in G_.values() for n in P['nom']}); W = np.zeros((len(V), len(nom))); hay = np.zeros(len(V), bool)
        for q in ('negro', 'senora', 'mujer', 'hombre', 'paisano', 'senor'):
            P = G_[q]; m = np.array([nom.index(n) for n in P['nom']]); X = np.zeros((len(P['ids']), len(nom))); [np.add.at(X, (np.arange(len(X)), m[P['p']['J'][:, c]]), P['p']['W'][:, c]) for c in range(4)]; f = ~hay[P['ids']]; W[P['ids'][f]] = X[f]; hay[P['ids'][f]] = True
        dom = np.array(nom, dtype=object)[W.argmax(1)]; mio = np.array([h and d.startswith(TORSO) for h, d in zip(hay, dom)]); t.caras = [f for f in cuerpo if all(mio[v] for v, _ in f)]; t.usa = np.array(sorted({v for f in t.caras for v, _ in f})); nuevo = np.full(len(V), -1); nuevo[t.usa] = np.arange(len(t.usa))
        t.Q = np.array([[nuevo[v] for v, _ in f] for f in t.caras]); t.W = W[t.usa] / W[t.usa].sum(1, keepdims=True); t.red = Red(len(t.usa), t.Q); t.brazo = t.W[:, t.de_brazo()].sum(1)
        for q in ('negro', 'hombre', 'paisano', 'senor', 'forastero', 'senora', 'mujer', 'negra'): # el negro es el hombre mas completo: a los otros se les sigue la forma de el. Lo que falta, parejo con lo que tiene alrededor
            P = G_[q]; M = P['M'][t.usa]; k = ~np.isnan(M[:, 0]); otro = V[t.usa] if CORTES[q] is MUJER or q == 'negro' else G_['negro']['entero']; r = np.linalg.lstsq(np.c_[otro[k], np.ones(k.sum())], M[k], rcond=None)[0]; a = np.c_[otro, np.ones(len(otro))] @ r; P['entero'] = a + t.red.rellena(np.where(k[:, None], M - a, 0), k)
            if q in DE_SACO and not k.all(): # y el tronco tiene que entrar en el saco, con lugar para la camisa y el chaleco: hasta la piel del modelo se salia por algunos lados
                N = normales(P['entero'], np.r_[t.Q[:, [0, 1, 2]], t.Q[:, [0, 2, 3]]]); e = np.concatenate([(lambda x: x['P'][x['T']])(P['g'].parte(n, P['esc'])) for n in ('sim', 'cuello')]); entra = np.minimum(0, np.array([x[0] if len(x) else 9 for x in rayos(P['entero'], N, e, -.06, .03)]) - .018)[:, None]
                for _ in range(4): entra = np.minimum(entra, .85 * t.red.medio(entra))
                P['entero'] += N * entra
    def de_brazo(t): return [i for i, n in enumerate(t.nom) if n.startswith(('upperarm', 'lowerarm', 'hand'))]

def prenda(P, n): return P.get('nuevas', {}).get(n) or P['g'].parte(n, P['esc'])
def presta(G_, t, de, a, cuales, encima, adentro=()): # cada punto de la prenda se corre lo mismo que la piel que tiene al lado entre un cuerpo y el otro. Donde la suya esta sana se apoya en ella, y no pasa de lo que lleva encima
    A, B = G_[de], G_[a]; TQ = np.r_[t.Q[:, [0, 1, 2]], t.Q[:, [0, 2, 3]]]; tri = np.concatenate([(lambda x: x['P'][x['T']])(prenda(B, n)) for n in encima]); B['nuevas'] = {}
    for n in cuales:
        o = prenda(A, n); X = o['P']; d = ((X[:, None] - A['entero'][None]) ** 2).sum(2); k = np.argsort(d, 1)[:, :6]; w = 1 / (np.take_along_axis(d, k, 1) + 1e-5); w /= w.sum(1, keepdims=True); mezcla = lambda Y: (Y[k] * w[..., None]).sum(1)
        S = X + mezcla(B['entero'] - A['entero']); N = mezcla(normales(B['entero'], TQ)); N /= np.linalg.norm(N, axis=1, keepdims=True); _, pr, de_ = np.unique(np.round(X * 2e4).astype(int), axis=0, return_index=True, return_inverse=True); de_ = de_.ravel(); red = Red(len(pr), de_[o['T']]); S, N = S[pr], N[pr]
        sana = (lambda x: x['P'][x['T']])(prenda(B, n)); h = np.array([x[np.abs(x).argmin()] if len(x) else np.nan for x in rayos(S, N, sana, -.07, .07)]); h = red.rellena(np.nan_to_num(h)[:, None], ~np.isnan(h), 400)
        for _ in range(3): h = .5 * h + .5 * red.medio(h)
        S = S + N * h; tope = np.minimum(0, np.array([x[0] if len(x) else 9 for x in rayos(S, N, tri, -.03, .03)]) - .004)[:, None]
        for _ in range(4): tope = np.minimum(tope, .85 * red.medio(tope)) # el hundido, repartido: sin escalones
        S = S + N * tope; hunde = np.maximum(0, .010 - ((S - mezcla(B['entero'])[pr]) * N).sum(1))[:, None] # y siempre por afuera de la piel, con lugar para la camisa: el cuello del saco tiene una capa de adentro que lo empujaria hasta los huesos
        for _ in range(4): hunde = np.maximum(hunde, .85 * red.medio(hunde))
        S = S + N * hunde
        if adentro: # y por afuera del pantalon, que manda mas
            sale = np.array([x[x > -.003].max(initial=-.003) + .003 for x in rayos(S, N, np.concatenate([(lambda x: x['P'][x['T']])(prenda(B, n)) for n in adentro]), -.003, .05)])[:, None]
            for _ in range(4): sale = np.maximum(sale, .85 * red.medio(sale))
            S = S + N * sale
        pesos = lambda x, nom: np.stack([np.bincount(np.arange(len(x['J'])).repeat(4), (x['W'] * (x['J'].astype(int) == nom.index(b))).ravel(), len(x['J'])) if b in nom else np.zeros(len(x['J'])) for b in B['nom']], 1)
        W = pesos(o, A['nom'])[pr]
        if not adentro: # donde lo tapa el saco se mueve igual que el saco. Si no, al bajar los brazos se cruzan, aunque en la postura en que se arman esten uno adentro del otro
            saco = prenda(B, encima[0]); toca = np.array([[float(len(x) > 0)] for x in rayos(S, N, saco['P'][saco['T']], -.03, .05)]); cual = np.concatenate([((x[:, None] - saco['P'][None]) ** 2).sum(2).argmin(1) for x in np.array_split(S, 8)])
            for _ in range(2): toca = .5 * toca + .5 * red.medio(toca)
            W = W * (1 - toca) + pesos(saco, B['nom'])[cual] * toca
        J = np.argsort(-W, 1)[:, :4]; W = np.take_along_axis(W, J, 1); W /= W.sum(1, keepdims=True); B['nuevas'][n] = dict(P=S[de_], N=normales(S, de_[o['T']])[de_], UV=o['UV'], T=o['T'], J=J[de_], W=W[de_])

def cuelga(X, de, eje, cuanto=1): # X cae derecho desde lo que mas sobresale mas arriba, con apenas una caida hacia adentro. Se la corre casi todo (.9), para que los dobleces no queden uno encima del otro. de: los puntos del pecho y la espalda. eje: el medio del cuerpo, visto de arriba
    polar = lambda Y: (np.arctan2(Y[:, 0] - eje[0], Y[:, 2] - eje[1]), np.hypot(Y[:, 0] - eje[0], Y[:, 2] - eje[1])); a, r = polar(X); b, q = polar(de); baja = de[None, :, 1] - X[:, None, 1]; lado = np.abs(np.angle(np.exp(1j * (b[None] - a[:, None])))); hasta = np.where((baja > 0) & (baja < .32) & (lado < .3), q[None] - .13 * baja - .25 * lado ** 2, 0).max(1)
    Y = X.copy(); Y[:, [0, 2]] += (X[:, [0, 2]] - eje) / r[:, None] * (.9 * np.clip(hasta - r, 0, .05) * cuanto)[:, None]; return Y
def camisas(G_, t, VT, ad, ref):
    usa, Q, W, red, brazo, nom = t.usa, t.Q, t.W, t.red, t.brazo, t.nom; QT = np.array([[x for _, x in f] for f in t.caras])
    K = G_[ref]['entero']; TQ = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]; hueso = lambda P, n: np.linalg.inv(P['g'].lee(P['g'].J['skins'][0]['inverseBindMatrices'])[P['nom'].index(n)].reshape(4, 4).T)[:3, 3] * P['esc']
    def en_brazo(P, X): # que tan lejos del hombro esta, hacia el codo: 0 en el hombro, 1 en el codo
        a, b = hueso(P, 'upperarm_l'), hueso(P, 'lowerarm_l'); d = b - a; return ((np.c_[np.abs(X[:, 0]), X[:, 1:]] - a) @ d) / (d @ d)
    for q, P in G_.items():
        C = CORTES[q]; M = P['entero']; N = normales(M, TQ); o = prenda(P, 'camisa'); O = o['P']; tri = O[o['T']]; por = en_brazo(P, M); largo = np.linalg.norm(hueso(P, 'lowerarm_l') - hueso(P, 'upperarm_l'))
        # cuanto se separa del cuerpo: lo que se separaba la original donde esta, y parejo donde falta
        H = rayos(M - N * 0, N, tri, -.012, .035 if C['queda'] else .02); h0 = np.array([x[0] if len(x) else np.nan for x in H]); sabe = ~np.isnan(h0); h0 = np.where(sabe, np.maximum(h0, C['aire']), C['aire']); peso = np.where(sabe, .6, .02 if C['queda'] else .1); h = h0.copy()
        for _ in range(400): h = (peso * h0 + 3 * red.medio(h[:, None])[:, 0]) / (peso + 3)
        if C['queda'] and C['queda'][0] >= 9: h = np.full(len(h), C['aire'])
        h = h + C['vuelo'] * paso(.25, C['manga'], por) * paso(.4, .8, brazo); S = M + N * h[:, None]
        if C['queda'] and C['queda'][0] < 9: # en la union va por debajo de la original, para que mande la otra
            u = np.where(brazo > .3, paso(C['queda'][1] - .12, C['queda'][1] - .02, por), paso(C['queda'][0] + .03, C['queda'][0] + .005, K[:, 1])) * sabe; S = M + N * (h * (1 - u) + np.where(sabe, [x[0] if len(x) else 0 for x in H], 0) * u - .004 * u)[:, None]
        # y cae como tela: tendida sobre los huecos del cuerpo, y sin copiarle los detalles. Abajo no queda piel que pueda atravesarla (ver tapada), salvo cerca de los bordes
        S0 = S.copy(); borde = C['escote'](*K.T); cerca = paso(0, .05, borde)[:, None]
        if C['queda'] and C['queda'][0] < 9: cerca = cerca * (np.where(brazo > .3, paso(0, .25, C['queda'][1] - .05 - por), paso(0, .05, K[:, 1] - C['queda'][0])))[:, None]
        for _ in range(30): f = ((red.medio(S) - S) * N).sum(1); S = S + N * (.5 * np.clip(f, 0, None) * ((S - S0) * N).sum(1).__lt__(.022))[:, None] * cerca
        suelta = C is not MUJER and C['queda'][0] < 9
        if suelta: # una camisa floja no copia el pecho: donde el cuerpo empuja, se levanta parejo un pedazo ancho de tela, y de ahi para abajo cuelga derecho (tambien la parte original, mas adelante)
            tronco = paso(.5, .1, brazo)
            for _ in range(30): S = S + .5 * (red.medio(S) - S) * cerca * tronco[:, None]
            falta = np.maximum(0, C['aire'] - ((S - M) * N).sum(1)) * tronco; sube = falta.copy()
            for _ in range(3): v = sube.copy(); np.maximum.at(v, red.a, sube[red.b]); sube = v
            for _ in range(8): sube = .5 * sube + .5 * red.medio(sube[:, None])[:, 0]
            S = S + N * (np.maximum(sube, falta) * tronco)[:, None]; tr = (brazo < .3) & (K[:, 1] < .42); eje = np.array([0, np.median(S[tr, 2])]); pecho = S[tr]; S[brazo < .3] = cuelga(S, pecho, eje, paso(0, .05, borde))[brazo < .3]
        for _ in range(14):
            for k in (.5, -.52) if C is MUJER else (.5, -.25): S = S + k * (red.medio(S) - S) * cerca
        encima = [n for n in ('sim', 'cuello', 'chaleco', 'chaleco2', 'chorrera', 'corbatin') if any(x.get('name') == n and 'mesh' in x for x in P['g'].J['nodes'])] if q in DE_SACO else []
        if encima: e = np.concatenate([(lambda x: x['P'][x['T']])(prenda(P, n)) for n in encima]); tope = np.array([x[0] if len(x) else 9 for x in rayos(M, N, e, -.05, .05)]) - .006; tope = np.maximum(tope, .002); S -= N * np.maximum(0, ((S - M) * N).sum(1) - tope)[:, None]
        # la malla es la misma de la piel sin partir. Los puntos, donde los deja el redondeo que hace cara.js: si no, en las curvas la piel quedaria por afuera
        _, R_ = redondea(Q, S, K, W, M); SF, KF, WF, MF = [x[:len(usa)] for x in R_]; uvq = ad(VT[QT.ravel()]); cl = np.c_[Q.ravel(), np.round(uvq * 16384).astype(int)]; _, pr, de = np.unique(cl, axis=0, return_index=True, return_inverse=True); de = de.reshape(-1, 4); p = Q.ravel()[pr]; T = np.r_[de[:, [0, 1, 2]], de[:, [0, 2, 3]]]; NF = normales(SF, TQ)
        X = [SF[p], NF[p], uvq[pr], WF[p], KF[p], MF[p]]
        def deja(f): nonlocal T, X; T, X = recorta(T, f(X), *X)
        deja(lambda X: C['escote'](*X[4].T)); deja(lambda X: (C['manga'] - en_brazo(P, X[5])) * largo * np.where(X[3][:, [i for i, n in enumerate(nom) if n.startswith(('upperarm', 'lowerarm', 'hand'))]].sum(1) > .3, 1, 0) + np.where(X[3][:, [i for i, n in enumerate(nom) if n.startswith(('upperarm', 'lowerarm', 'hand'))]].sum(1) > .3, 0, 1)); deja(lambda X: X[4][:, 1] - C['baja'])
        # la tela se repite con el mismo tamaño que en la original
        area = lambda X, T: np.linalg.norm(np.cross(*[np.c_[X[T[:, k]] - X[T[:, 0]], np.zeros((len(T), 3 - X.shape[1]))] for k in (1, 2)]), axis=1); med = lambda A, U, T: np.median(np.sqrt(area(A, T) / (area(U, T) + 1e-12))); X[2] = X[2] * med(X[0], X[2], T) / med(O, o['UV'], o['T'])
        J4 = np.argsort(-X[3], 1)[:, :4]; W4 = np.take_along_axis(X[3], J4, 1); W4 /= W4.sum(1, keepdims=True); num = np.array([P['nom'].index(n) if n in P['nom'] else 0 for n in nom]); parte = dict(P=X[0], N=X[1], UV=X[2], T=T, J=num[J4], W=W4)
        if C['queda']: # y se le cose lo sano de la original, cortado parejo
            alto, manga = C['queda']; k = np.argsort(((O[:, None] - M[None]) ** 2).sum(2), 1)[:, :4]; w = 1 / (np.take_along_axis(((O[:, None] - M[None]) ** 2).sum(2), k, 1) + 1e-6); can = O[:, 1] + ((K[k, 1] - M[k, 1]) * w).sum(1) / w.sum(1); br = (brazo[k] * w).sum(1) / w.sum(1); f = np.maximum(alto - can, np.where(br > .3, (en_brazo(P, O) - manga) * largo, -1))
            WO = np.zeros((len(O), len(P['nom']))); [np.add.at(WO, (np.arange(len(O)), o['J'][:, c]), o['W'][:, c]) for c in range(4)]; nr = o['N'] if 'N' in o else P['g'].lee(next(P['g'].J['meshes'][x['mesh']]['primitives'][0] for x in P['g'].J['nodes'] if x.get('name') == 'camisa')['attributes']['NORMAL']).astype(float); _, pr, de = np.unique(np.round(O * 2e4).astype(int), axis=0, return_index=True, return_inverse=True); de = de.ravel(); OC = np.where((br < .3)[:, None], cuelga(O, pecho, eje), O) if suelta else O; movio = np.linalg.norm(OC - O, axis=1) > .001; nr = np.where(movio[:, None], normales(OC[pr], de[o['T']])[de], nr); To, (Po, No, Uo, Wo) = recorta(o['T'], f, OC, nr, o['UV'], WO); j = np.argsort(-Wo, 1)[:, :4]; w = np.take_along_axis(Wo, j, 1); w /= w.sum(1, keepdims=True); n = len(parte['P'])
            parte = dict(P=np.r_[parte['P'], Po], N=np.r_[parte['N'], No], UV=np.r_[parte['UV'], Uo], T=np.r_[parte['T'], To + n], J=np.r_[parte['J'], j], W=np.r_[parte['W'], w])
        parte['N'] /= np.linalg.norm(parte['N'], axis=1, keepdims=True) + 1e-9; P['camisa'] = parte; print(q.ljust(10), 'camisa: puntos', len(parte['P']), 'triangulos', len(parte['T']), '(antes', len(o['T']), ') la original estaba en', int(sabe.sum()), 'de', len(sabe), 'puntos')
        # que piel queda abajo. Los de saco cerrado: del cuello para abajo no se ve nada
        P['cubre'] = (C['escote'](*K.T) > 0) & ((brazo < .3) | (por < C['manga'])) & (K[:, 1] > C['baja']) | (q in ('senor', 'forastero')) & (K[:, 1] < .50) & ((brazo < .3) | (por < .7)); P['tapa'] = np.concatenate([(lambda x: x['P'][x['T']])(x) for x in [parte if C['queda'] else dict(P=np.zeros((3, 3)), T=np.array([[0, 1, 2]]))] + [prenda(P, n) for n in ['abajo', 'botas'] + (encima if q != 'negro' else []) if C is not MUJER and any(x.get('name') == n for x in P['g'].J['nodes'])]])
        abrigo = [n for n in encima if n not in ('chorrera', 'corbatin')]
        if abrigo: P['camisa'] = debajo(parte, np.concatenate([(lambda x: x['P'][x['T']])(prenda(P, n)) for n in abrigo]), .42 if q == 'negro' else -9, (lambda x: x['P'][x['T']])(prenda(P, 'abajo')))

def debajo(c, tapa, alto, pantalon): # a la camisa le pasa lo mismo que a la piel: lo que tapa el saco no hace falta, y cerca del borde se hunde para no atravesarlo. alto: de ahi para abajo no se saca nada, porque se ve por la abertura y por el ruedo de la chaqueta
    _, pr, de = np.unique(np.round(c['P'] * 2e4).astype(int), axis=0, return_index=True, return_inverse=True); de = de.ravel(); X = c['P'][pr]; T = de[c['T']]; N = normales(X, T); fuera, hunde = tapados(X, N, Red(len(X), T), tapa, np.zeros(len(X), bool), -.03, .03, np.where(X[:, 1] < alto, 9, .035))
    hunde = np.minimum(hunde, np.array([max(0, -x[x < .004].max(initial=-9) - .003) for x in rayos(X, N, pantalon, -.06, .004)])) # pero sin meterse adentro del pantalon
    S = c['P'] - (N * hunde[:, None])[de]; T = c['T'][~fuera[de][c['T']].all(1)]; u, i = np.unique(T, return_inverse=True); print('           bajo el saco:', len(c['T']) - len(T), 'triangulos menos, y', int((hunde[~fuera] > 0).sum()), 'puntos hundidos'); return {**{k: c[k][u] for k in ('N', 'UV', 'J', 'W')}, 'P': S[u], 'T': i.reshape(-1, 3)}

def tapados(X, N, red, tapa, ya, desde=-.012, hondo=.017, margen=.035): # de cada punto de piel: si lo cubre la ropa, a cuanto esta del borde, y cuanto hay que hundirlo para que no la toque
    H = rayos(X, N, tapa, desde, .05); t = np.array([h[0] if len(h) else np.nan for h in H]); cubre = ~np.isnan(t) | ya; lejos = np.where(cubre, 9., 0.); d = np.linalg.norm(X[red.a] - X[red.b], axis=1)
    for _ in range(40): np.minimum.at(lejos, red.a, lejos[red.b] + d) # por encima de la piel, de vecino en vecino
    return cubre & (lejos > margen), np.where(cubre, np.clip(.005 - np.nan_to_num(t, nan=9), 0, hondo), 0)
