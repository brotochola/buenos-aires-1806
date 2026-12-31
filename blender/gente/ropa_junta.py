# Junta las telas de ropa_pulperia.py en un solo archivo para el juego. Uso: python ropa_junta.py ../../mundo/pulperia/ropa a.npz b.npz ...
import sys, json, numpy as np
R, B = {}, b''; H = None
def mete(a):
    global B
    B += b'\0' * (-len(B) % 4); o = len(B); B += a.tobytes(); return o
for f in sys.argv[2:]:
    Z = dict(np.load(f)); H = [str(h) for h in Z['huesos']]
    for n in ('camisa_hombre', 'camisa_paisano', 'camisa_negro'):  # los cordones del cuello quedaron sueltos y flotan: se deja solo el pedazo grande
        if n + '|p' not in Z or n in R: continue
        I = Z[n + '|i'].reshape(-1, 3); _, uno = np.unique(Z[n + '|p'].round(5), axis=0, return_inverse=True); uno = uno.reshape(-1); par = np.arange(uno.max() + 1)
        while True:
            m = par[uno[I]].min(1); q = par.copy(); [np.minimum.at(q, uno[I[:, k]], m) for k in range(3)]
            if (q == par).all(): break
            par = q
        c = par[uno[I[:, 0]]]; v, k = np.unique(c, return_counts=True); print(n, 'pedazos', sorted(k)[::-1][:6]); Z[n + '|i'] = I[np.isin(c, v[k > len(I) * .08])].reshape(-1)
    for n in sorted({k.split('|')[0] for k in Z if '|' in k} - set(R)):
        p, u, w = Z[n + '|p'], Z[n + '|u'], Z[n + '|w']; mi, es = p.min(0), np.ptp(p, 0); ui, ue = u.min(0), np.ptp(u, 0); W = np.round(w * 255).astype(int); W[:, 0] += 255 - W.sum(1); N = np.zeros((len(p), 4), 'i1'); N[:, :3] = np.round(Z[n + '|n'] * 127)
        R[n] = dict(nv=len(p), ni=len(Z[n + '|i']), min=mi.round(5).tolist(), esc=es.round(5).tolist(), uv=[*ui.round(5).tolist(), *ue.round(5).tolist()], p=mete(np.c_[np.round((p - mi) / es * 65535), np.zeros(len(p))].astype('u2')), n=mete(N), u=mete(np.round((u - ui) / ue * 65535).astype('u2')), j=mete(Z[n + '|j'].astype('u1')), w=mete(W.astype('u1')), i=mete(Z[n + '|i'].astype('u2')))
open(sys.argv[1] + '.bin', 'wb').write(B); json.dump(dict(huesos=H, telas=R), open(sys.argv[1] + '.json', 'w'), separators=(',', ':')); print(len(B), list(R))
