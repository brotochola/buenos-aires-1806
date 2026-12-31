# El buey del modelo libre es un toro cebado, con joroba y un collar tallado. El ganado criollo de 1806 era otra cosa: flaco, de lomo recto,
# panza recogida, patas largas y cuernos grandes (asi lo pinta Vidal en el matadero y en las carretas). Aca se corre la malla, sin tocar huesos ni
# el orden de los puntos, asi sirven las animaciones y la version de lejos (lejos.mjs). Va despues de animales.py:  python blender/fauna/criollo.py
import json, struct, io, os
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve
from scipy.sparse.csgraph import connected_components
GLB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'mundo', 'vida', 'buey.glb')
b = open(GLB, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:]); A, V = J['accessors'], J['bufferViews']
assert not J.get('extras', {}).get('criollo'), 'ya estaba'
T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5126: np.float32}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def trae(i): a = A[i]; v = V[a['bufferView']]; t = np.dtype(T[a['componentType']]); c = C[a['type']]; return np.stack([np.ndarray((a['count'],), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0) + j * t.itemsize, (v.get('byteStride') or t.itemsize * c,)) for j in range(c)], 1)
p = J['meshes'][0]['primitives'][0]; at = p['attributes']; P = trae(at['POSITION']) / 32767.; F = trae(p['indices']).reshape(-1, 3).astype(int); x, y, z = P.T.copy()  # z: de la cola (-1) a la trompa (1); y: para arriba
c_ = cKDTree(P).query_pairs(.0012, output_type='ndarray'); _, u = connected_components(coo_matrix((np.ones(len(c_)), c_.T), shape=(len(P),) * 2), directed=False); _, pr, u = np.unique(u, return_index=True, return_inverse=True); u = u.ravel(); k = len(pr); G = u[F]  # los puntos repetidos de las costuras se mueven juntos
E = np.unique(np.sort(np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; g = np.bincount(E.ravel(), minlength=k)
sua = lambda a, c, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (c - a), 0, 1))
W = P[pr].copy(); X, Y, Z = W.T
# 1) el collar y la placa: se estira la piel del cuello por encima, como si no estuvieran
zc = .455 + (.49 - Y) * .19; collar = ((np.abs(Z - zc - .015) < .085) & (Y < .56) & (Y > -.05)) | ((Y < .035) & (Y > -.26) & (Z > .515) & (Z < .70))
Ad = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(k, k)).tocsr(); La = diags(1 / np.maximum(g, 1)) @ Ad - diags(np.ones(k)); L2 = (La @ La).tocsr(); L3 = .06 * La - L2; i_, f_ = np.flatnonzero(collar), np.flatnonzero(~collar)  # la superficie mas suave que sigue la curva del cuello de los dos lados, apenas tirante
W[i_] = np.stack([spsolve(L3[i_][:, i_].tocsc(), -L3[i_][:, f_] @ W[f_, j]) for j in range(3)], 1)
ea, ec = np.unique(np.sort(np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]), 1), axis=0, return_counts=True); ea = ea[(ec == 1) & (ea[:, 0] != ea[:, 1])]; ea = ea[c0_[ea].all(1)] if (c0_ := np.isin(np.arange(k), np.r_[i_, E[collar[E].any(1)].ravel()])).any() else ea[:0]
nl, lz = connected_components(coo_matrix((np.ones(len(ea)), ea.T), shape=(k, k)), directed=False)  # los agujeros que tapaba el collar se cierran juntando su borde en un punto
for q in np.unique(lz[ea[:, 0]]): W[lz == q] = W[lz == q].mean(0)
X, Y, Z = W.T.copy()
# 2) lomo recto: baja la joroba. 3) menos ancho, sobre todo en el pecho. 4) panza y papada recogidas
jor = sua(-.55, .22, Z) * (1 - sua(.50, .72, Z)); s = 1 - .47 * jor; base = .12; Y = np.where(Y > base, base + (Y - base) * s, Y)
cu = 1 - sua(.52, .66, Z); X = X * (1 - (.16 + .10 * sua(-.5, .1, Z)) * cu * sua(-.55, -.25, Y) - .06 * cu)
pata = (np.abs(X) > .075) & (((Z > .12) & (Z < .42)) | (Z < -.42)); adentro = np.where(pata, 0., 1.); Y = Y + adentro * (1 - sua(-.32, .02, Y)) * (.075 * sua(-.62, -.40, Z) * (1 - sua(.02, .2, Z)) + .125 * sua(.10, .32, Z) * (1 - sua(.62, .72, Z)))
# 5) se le marca el anca y el hueso de la cadera
Y = Y + .030 * np.exp(-((Z + .62) / .10) ** 2 - ((np.abs(X) - .13) / .06) ** 2) * (Y > .1); W = np.stack([X, Y, Z], 1)
for _ in range(3):  # un repaso suave, solo donde se corrio
    S = np.zeros_like(W); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); m = np.clip(np.linalg.norm(W - P[pr], axis=1) / .04, 0, 1)[:, None] * .5; W = W * (1 - m) + m * S / g[:, None]
Q = W[u]; f = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); N = np.zeros((k, 3)); [np.add.at(N, G[:, j], f) for j in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
al = (np.einsum('ij,ij->i', f, N[G].sum(1)) < 0) & np.isin(np.arange(k), i_)[G].any(1); F2 = F.copy(); F2[al] = F2[al][:, [0, 2, 1]]; ai = A[p['indices']]; np.ndarray((ai['count'],), np.dtype(T[ai['componentType']]), B, V[ai['bufferView']].get('byteOffset', 0) + ai.get('byteOffset', 0))[:] = F2.ravel()  # los pocos triangulos del cuello que quedaron mirando para adentro
def pon(i, M, t):
    a = A[i]; v = V[a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); M = np.round(M).astype(t)
    for j in range(M.shape[1]): np.ndarray((a['count'],), np.dtype(t), B, o + j * M.itemsize, (v['byteStride'],))[:] = M[:, j]
pon(at['POSITION'], np.clip(Q, -1, 1) * 32767, np.int16); pon(at['NORMAL'], N[u] * 127, np.int8)
# 6) en la foto, el cuero del collar pasa a ser pelo: el color del cuello, con su grano
t = J['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']; kt = t.get('extensions', {}).get('KHR_texture_transform', {}); im = J['images'][J['textures'][t['index']]['extensions']['EXT_texture_webp']['source']]; v = V[im['bufferView']]
I = np.asarray(Image.open(io.BytesIO(bytes(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]))).convert('RGB')).astype(np.float32); H, L = I.shape[:2]; a = A[at['TEXCOORD_0']]; uv = trae(at['TEXCOORD_0']).astype(float); uv = uv / np.iinfo(T[a['componentType']]).max if a.get('normalized') else uv; uv = uv * np.array(kt.get('scale', [1, 1])) + np.array(kt.get('offset', [0, 0])); px = uv * [L, H]
def pinta(sel, tono=None):
    M = np.zeros((H, L), bool)
    for q in np.flatnonzero(sel):
        a_, b_, c_ = px[F[q]]; x0, y0 = np.floor(np.minimum(np.minimum(a_, b_), c_)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a_, b_), c_)).astype(int) + 1; gx, gy = np.meshgrid(np.arange(max(x0, 0), min(x1, L - 1) + 1) + .5, np.arange(max(y0, 0), min(y1, H - 1) + 1) + .5); d = (b_[1] - c_[1]) * (a_[0] - c_[0]) + (c_[0] - b_[0]) * (a_[1] - c_[1])
        if abs(d) < 1e-9: continue
        w0 = ((b_[1] - c_[1]) * (gx - c_[0]) + (c_[0] - b_[0]) * (gy - c_[1])) / d; w1 = ((c_[1] - a_[1]) * (gx - c_[0]) + (a_[0] - c_[0]) * (gy - c_[1])) / d; s_ = (w0 > -.15) & (w1 > -.15) & (1 - w0 - w1 > -.15); M[(gy[s_] - .5).astype(int), (gx[s_] - .5).astype(int)] = True
        if tono is not None: a0, a1 = np.clip(w0[s_], 0, 1)[:, None], np.clip(w1[s_], 0, 1)[:, None]; I[(gy[s_] - .5).astype(int), (gx[s_] - .5).astype(int)] = tono[G[q, 0]] * a0 + tono[G[q, 1]] * a1 + tono[G[q, 2]] * np.clip(1 - a0 - a1, 0, 1)
    return M
c0 = collar.copy()
for _ in range(2): c0[E[:, 0]] |= collar[E[:, 1]]; c0[E[:, 1]] |= collar[E[:, 0]]
libre = np.flatnonzero(~c0); I1 = np.stack([np.asarray(Image.fromarray(I[..., c]).resize((L // 8, H // 8), 1).resize((L, H), 1)) for c in range(3)], 2); tono = np.zeros((k, 3)); qx = np.clip(px[pr].astype(int), 0, [L - 1, H - 1]); tono[libre] = I1[qx[libre, 1], qx[libre, 0]]; j_ = np.flatnonzero(c0)  # el color de cada punto del cuello sale de los de alrededor
tono[j_] = np.stack([spsolve(La[j_][:, j_].tocsc(), -La[j_][:, libre] @ tono[libre, c]) for c in range(3)], 1); Mc = pinta(c0[G].any(1), tono); r = np.random.default_rng(3); gr = r.normal(0, 1, (H, L)); gr = (gr + np.roll(gr, 1, 0) + np.roll(gr, 2, 0)) / 1.7
I[Mc] *= (1 + gr[..., None] * .035)[Mc]
# 7) las manchitas negras: triangulos sueltos que caen en un pedazo vacio de la foto. Toman el color de los que tienen alrededor
ce = Q[F].mean(1); en = lambda a, b_, c_: (lambda t: I[np.clip(t[:, 1], 0, H - 1), np.clip(t[:, 0], 0, L - 1)])((px[F[:, 0]] * a + px[F[:, 1]] * b_ + px[F[:, 2]] * c_).astype(int)); co = (en(.34, .33, .33) + en(.6, .2, .2) + en(.2, .6, .2) + en(.2, .2, .6)) / 4
cuerpo = (ce[:, 2] < .70) & (ce[:, 1] > -.50); ar = np.flatnonzero(cuerpo); ve = cKDTree(ce[ar]).query(ce[ar], 25)[1]; me = np.median(co[ar][ve], 1); mal = np.zeros(len(F), bool); mal[ar] = co[ar].min(1) < me.min(1) * .80; mt = np.zeros((len(F), 3)); mt[ar] = me
for q in np.flatnonzero(mal): t1 = np.zeros((k, 3)); t1[G[q]] = mt[q]; pinta(np.arange(len(F)) == q, t1)
print('manchas', int(mal.sum())); o = io.BytesIO(); Image.fromarray(np.clip(I, 0, 255).astype(np.uint8)).save(o, 'WEBP', quality=88, method=6); d = o.getvalue(); B += b'\0' * (-len(B) % 4); v['byteOffset'] = len(B); v['byteLength'] = len(d); B += d; B += b'\0' * (-len(B) % 4)
J['buffers'][0]['byteLength'] = len(B); J.setdefault('extras', {})['criollo'] = 1; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); s = bytes(B)
open(GLB, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(s)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(s), 0x004E4942) + s); print('buey.glb', len(b), '->', 28 + len(j) + len(s), 'collar', int(collar.sum()), 'puntos')
