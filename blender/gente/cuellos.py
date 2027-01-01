# El cuello del saco del negro y del señor. Venia recortado de una camisa: la solapa es una pieza prolija, pero traia pegados mas de 2.000 triangulos de trapo rasgado que asomaban entre la solapa y el saco.
# Aca se deja la solapa sola, y el saco se completa con una pieza nueva que sale de su propio borde, apoya en los hombros y el pecho, y termina abajo de la solapa.
# Va despues de hombros.py, sobre los .glb:  python blender/gente/cuellos.py [tipos]        (numpy y PIL)
import sys
import numpy as np
from archivo import Glb, cerca
FILAS, BAJA, AIRE = 7, .125, .0045  # cuantas filas tiene la pieza, cuanto mas abajo que la solapa llega por adelante, y a cuanto queda de la camisa (metros)
uno = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)

def islas(F, n):  # triangulos que comparten puntos
    e = np.arange(n); E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]]])
    while True:
        m = e.copy(); v = np.minimum(e[E[:, 0]], e[E[:, 1]]); np.minimum.at(m, E[:, 0], v); np.minimum.at(m, E[:, 1], v)
        if (m == e).all(): return e
        e = m

def borde(P, F):  # el borde suelto mas largo, en orden
    w = np.unique(np.round(P * 4000).astype(int), axis=0, return_inverse=True)[1].ravel(); E, sig = {}, {}
    for t in F:
        for i in range(3): a, b = t[i], t[(i + 1) % 3]; E.setdefault((min(w[a], w[b]), max(w[a], w[b])), []).append((a, b))
    for v in E.values():
        if len(v) == 1 and w[v[0][0]] != w[v[0][1]]: sig[w[v[0][0]]] = (w[v[0][1]], v[0][0])
    L, visto = [], set()
    for s in sig:
        r, u = [], s
        while u in sig and u not in visto: visto.add(u); r.append(sig[u][1]); u = sig[u][0]
        L.append(r)
    return max(L, key=len), w

for q in (sys.argv[1:] or ['negro', 'senor']):
    G = Glb(q)
    if G.J['asset'].get('extras', {}).get('cuellos'): print(q, 'ya estaba'); continue
    p, a, F = G.malla('cuello'); K = G.puntos(a); e = islas(F, len(K)); ids, n = np.unique(e[F[:, 0]], return_counts=True); antes = len(F); F = F[e[F[:, 0]] == ids[n.argmax()]]; p['indices'] = G.nuevo(F.reshape(-1, 1).astype(np.uint16)); sol = np.unique(F); K = K[sol] # la solapa es la isla mas grande
    # el pie: la punta de abajo de la parte que abraza el cuello, angulo por angulo, desde la nuca (0) hacia cada lado
    eje = np.array([np.median(K[:, 0]), (K[:, 2].min() + K[:, 2].max()) / 2]); an = np.arctan2(K[:, 0] - eje[0], -(K[:, 2] - eje[1])); ra = np.hypot(K[:, 0] - eje[0], K[:, 2] - eje[1]); pie, ang = [], []
    for g in np.radians(np.arange(-178, 179, 4)):
        s = np.flatnonzero(np.abs(an - g) < .06)
        if len(s) < 4: continue
        s = s[ra[s] < ra[s].min() + .011]; pie.append(s[K[s, 1].argmin()]); ang.append(g)
    pie = np.array(pie); Y = K[pie]; Y = np.stack([np.convolve(np.pad(Y[:, k], 2, 'edge'), [.1, .2, .4, .2, .1], 'valid') for k in range(3)], 1); Y[:, 1] += .005; wp = [x[sol][pie] for x in (G.ve(a['JOINTS_0'], 4), G.ve(a['WEIGHTS_0'], 4))]
    # el borde del saco, de una punta a la otra: las puntas quedan BAJA mas abajo que la solapa
    ps, s_, Fs = G.malla('sim'); P = G.puntos(s_); N = uno(G.puntos(s_, 'NORMAL')); L, w = borde(P, Fs); L = np.array(L); nuca = L[np.where(P[L, 2] < eje[1], P[L, 1], -9).argmax()]; i = list(L).index(nuca); L = np.roll(L, -i); tope = min(Y[0, 1], Y[-1, 1]) - BAJA
    ida = next(k for k in range(1, len(L)) if P[L[k], 1] < tope); vuelta = next(k for k in range(1, len(L)) if P[L[-k], 1] < tope); C = np.concatenate([L[-vuelta:], L[:ida + 1]])
    if P[C[0], 0] * Y[0, 0] < 0: Y, wp = Y[::-1], [x[::-1] for x in wp]
    def reparte(X, centro, u):  # puntos de la curva X: u de -1 a 1, con el 0 en la nuca
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]; c = d[centro]; return np.where(u < 0, c + u * c, c + u * (d[-1] - c)), d
    B = P[C]; cn = vuelta; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; u = np.where(d < d[cn], (d - d[cn]) / d[cn], (d - d[cn]) / (d[-1] - d[cn])); x, dy = reparte(Y, int(np.abs(Y[:, 0] - eje[0] + (Y[:, 2] > eje[1]) * 9).argmin()), u)
    A = np.stack([np.interp(x, dy, Y[:, k]) for k in range(3)], 1); cual = np.abs(x[:, None] - dy[None]).argmin(1)
    # la pieza: del borde del saco (fila 0) al pie de la solapa (ultima), un poco combada y siempre por afuera de lo que hay abajo
    r = np.linspace(0, 1, FILAS)[:, None, None]; M = B[None] * (1 - r) + A[None] * r; V, NV = [], []
    for m in ('piel', 'camisa', 'chaleco', 'chorrera', 'corbatin'):
        try: _, am, Fm = G.malla(m)
        except StopIteration: continue
        k = np.unique(Fm); x, n = G.puntos(am)[k], uno(G.puntos(am, 'NORMAL')[k])
        if V: z = ((x > M.min((0, 1)) - .05) & (x < M.max((0, 1)) + .05)).all(1); x, n = x[z], n[z]; i, h = cerca(x, V[0], NV[0]); z = (h < .022) & ((n * NV[0][i]).sum(1) > .5); x, n = x[z], n[z] # las puntas sueltas de la camisa no cuentan
        V.append(x); NV.append(n)
    npiel0 = len(V[0]); V, NV = np.concatenate(V), np.concatenate(NV); z = ((V > M.min((0, 1)) - .05) & (V < M.max((0, 1)) + .05)).all(1); npiel = int(z[:npiel0].sum()); V, NV = V[z], NV[z]
    def lisa(X, k): b = np.pad(X, ((0, 0), (1, 1), (0, 0)), 'edge'); R = X.copy(); R[1:-1] += k * ((X[:-2] + X[2:] + b[1:-1, :-2] + b[1:-1, 2:]) / 4 - X[1:-1]); return R
    for v in range(80):  # alisar y despegar, de a poco: lo que se corre tambien se alisa, asi no copia cada arruga de la camisa
        M = lisa(M, .5); k, h = cerca(M.reshape(-1, 3), V, NV); E = (NV[k] * np.clip(AIRE - h, 0, .006)[:, None]).reshape(M.shape); E[[0, -1]] = 0
        for _ in range(3): E = lisa(E, .6)
        M[1:-1] += E[1:-1]
    h = cerca(M[1:-1].reshape(-1, 3), V, NV)[1]; print(q, 'solapa', antes, '->', len(F), 'triangulos; pieza de', len(C), 'x', FILAS, '; a', (h.min() * 1000).round(1), 'mm o mas de lo de abajo')
    # un dobladillo en los dos frentes: la tela da la vuelta, y el canto se ve con espesor
    nc = len(C); gu, gv = np.gradient(M, axis=1), np.gradient(M, axis=0); NM = uno(np.cross(gu, gv)); NM *= np.sign((NM[1:-1].reshape(-1, 3) * NV[cerca(M[1:-1].reshape(-1, 3), V, NV)[0]]).sum()); ad = lambda c, o: M[:, c] + uno(M[:, o] - M[:, c]) * .010 - NM[:, c] * .004
    M = np.concatenate([ad(0, 1)[:, None], M, ad(-1, -2)[:, None]], 1); NM = np.concatenate([NM[:, :1], NM, NM[:, -1:]], 1); cols = np.r_[0, np.arange(nc), nc - 1]; lado = nc + 2
    # cada punta acompaña a lo suyo: abajo al saco, arriba a la solapa
    JS, WS = G.ve(s_['JOINTS_0'], 4).astype(int), G.ve(s_['WEIGHTS_0'], 4).astype(float); W = np.zeros((FILAS, lado, 256))
    for f in range(FILAS):
        t = f / (FILAS - 1)
        for k, c in enumerate(cols):
            for j in range(4): W[f, k, JS[C[c], j]] += WS[C[c], j] * (1 - t); W[f, k, wp[0][cual[c], j]] += float(wp[1][cual[c], j]) * t
    W = W.reshape(-1, 256); jo = np.argsort(-W, 1)[:, :4]; we = np.take_along_axis(W, jo, 1); we = np.round(we / we.sum(1, keepdims=True) * 255); we[:, 0] += 255 - we.sum(1); jo[we == 0] = 0
    ancho = np.r_[0, np.cumsum(np.linalg.norm(np.diff(M[0], axis=0), axis=1))]; alto = np.concatenate([np.zeros((1, lado)), np.cumsum(np.linalg.norm(np.diff(M, axis=0), axis=2), 0)]); uv = np.stack([np.repeat(ancho[None], FILAS, 0), alto], -1).reshape(-1, 2) * 3.6
    base = len(P); I = np.arange(FILAS * lado).reshape(FILAS, lado) + base; a0, b0, c0, d0 = I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]; T = np.stack([a0, b0, c0, a0, c0, d0], -1).reshape(-1, 3)
    X = np.concatenate([P, M.reshape(-1, 3)]); g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); T = T if (g * NM.reshape(-1, 3)[T[:, 0] - base]).sum() > 0 else T[:, ::-1]
    # el saco y la pieza se juntan sin que se note: en la costura comparten la normal
    fila = NM[0, 1:-1]; mezcla = uno(N[C] + fila); N2 = N.copy()
    for k, c in enumerate(C): N2[w == w[c]] = mezcla[k]
    NM[0, 1:-1] = mezcla; NM[1, 1:-1] = uno(NM[1, 1:-1] + mezcla * .5); NN = np.concatenate([N2, NM.reshape(-1, 3)])
    # lo de abajo no asoma: fuera los triangulos de la camisa que tocan el saco ya completo lejos de su borde, y las puntas sueltas de los hombros
    filo = X[borde(X, np.concatenate([Fs, T]))[0]]; filo = np.concatenate([filo * (1 - v) + np.roll(filo, -1, 0) * v for v in (0, .33, .66)]); medio = np.linalg.norm(X[:, None] - filo[None], axis=-1).min(1) > .012; XM, NNM = X[medio], NN[medio]
    for m in ('camisa', 'chaleco', 'chaleco2'):
        try: pm, am, Fm = G.malla(m)
        except StopIteration: continue
        x = G.puntos(am); z = np.zeros(len(x), bool); s = np.flatnonzero((x[:, 1] > .25) & (np.abs(x[:, 0]) < .30)); i, h = cerca(x[s], XM, NNM); hondo = .004 if m == 'camisa' else .014; z[s] = (h > -hondo) & (np.linalg.norm(x[s] - XM[i], axis=1) < .03)
        if m != 'camisa': k = s[z[s]]; i, h = cerca(x[k], XM, NNM); x[k] -= NNM[i] * (h + hondo)[:, None]; G.mueve(am, x); print('  ' + m, len(k), 'puntos hundidos abajo del saco'); continue # el chaleco no se corta: se ve por el frente
        i, h = cerca(x[s], V[:npiel], NV[:npiel]); z[s] |= (h > .028) & (x[s, 1] > Y[:, 1].min() - .04) ; b = z[Fm].any(1); pm['indices'] = G.nuevo(Fm[~b].reshape(-1, 1).astype(np.uint16)); print('  ' + m, len(Fm), '->', int((~b).sum()))
    for k, x in (('POSITION', X), ('NORMAL', NN)): t = G.ve(s_[k], 3).dtype; s_[k] = G.nuevo(x.astype(t) if t == np.float32 else np.round(x * np.iinfo(t).max).astype(t), k)
    assert set(s_) == {'POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'}, s_; U = G.ve(s_['TEXCOORD_0'], 2); assert U.dtype == np.float32
    s_['TEXCOORD_0'] = G.nuevo(np.concatenate([U, uv]).astype(np.float32), norma=False); s_['WEIGHTS_0'] = G.nuevo(np.concatenate([WS, we]).astype(np.uint8)); s_['JOINTS_0'] = G.nuevo(np.concatenate([JS, jo]).astype(np.uint8), norma=False)
    ps['indices'] = G.nuevo(np.concatenate([Fs, T]).reshape(-1, 1).astype(np.uint16)); G.J['asset'].setdefault('extras', {})['cuellos'] = 1; print(q + '.glb', G.largo, '->', G.guarda())
