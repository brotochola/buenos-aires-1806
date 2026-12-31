# Dos arreglos en la ropa de cada persona, sobre los .glb ya exportados (el que habla con vos se ve a un metro):
#  1) el borde de la camisa. exporta.py saca la tela que queda debajo del saco o del rebozo cortando por los triangulos, y ese borde quedaba como un serrucho: se empareja.
#  2) la piel que la ropa tapa se saca. No se ve nunca, y si la prenda se corria un centimetro asomaba a manchones entre la camisa y el saco.
# Va despues de exporta.py y de pelo.py:  python blender/gente/costuras.py [tipos]
import json, struct, os, sys
import numpy as np
import bpy  # trae mathutils
from mathutils import Vector
from mathutils.bvhtree import BVHTree
VIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'mundo', 'vida')
T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def une(P):  # los puntos repetidos por las costuras de la foto cuentan como uno
    _, i = np.unique(np.round(P * 20000).astype(np.int64), axis=0, return_inverse=True); return i.ravel()
def aristas(F): e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1); return np.unique(e, axis=0, return_counts=True)

for q in (sys.argv[1:] or ['hombre', 'paisano', 'negro', 'senor', 'negra', 'mujer', 'senora', 'forastero']):
    f = os.path.join(VIDA, q + '.glb'); b = open(f, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:]); A, V = J['accessors'], J['bufferViews']
    if J.get('extras', {}).get('costuras'): print(q, 'ya estaba'); continue
    def lee(i):
        a = A[i]; v = V[a['bufferView']]; t = np.dtype(T[a['componentType']]); c = C[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); p = v.get('byteStride') or t.itemsize * c
        r = np.lib.stride_tricks.as_strided(np.frombuffer(B, t, offset=o, count=(p * (a['count'] - 1)) // t.itemsize + c), (a['count'], c), (p, t.itemsize)); return r, o, p
    val = lambda i: (lambda r: r.astype(np.float64) / np.iinfo(r.dtype).max if A[i].get('normalized') else r.astype(np.float64))(lee(i)[0])
    M = {}
    for nd in J['nodes']:
        if 'mesh' in nd and nd.get('skin') is not None:
            for p in J['meshes'][nd['mesh']]['primitives']:
                m = J['materials'][p['material']]['name'].split('.')[0]
                if m != 'lejos': M.setdefault(m, []).append((p, val(p['attributes']['POSITION']), val(p['attributes']['NORMAL']), lee(p['indices'])[0].reshape(-1, 3).astype(int), nd['skin']))
    assert len({x[4] for l in M.values() for x in l}) == 1; piel = M['piel'][0]; alto = piel[1][:, 1].max() - piel[1][:, 1].min(); m1 = alto / 1.70; pie = piel[1][:, 1].min()  # cuanto es un metro
    # 1) borde de la camisa: se suaviza a lo largo sin que se achique (una pasada hacia adentro y otra hacia afuera)
    for p, P, N, F, _ in M.get('camisa', []):
        u = une(P); k = u.max() + 1; W = np.zeros((k, 3)); W[u] = P; E, c = aristas(u[F]); E = E[(c == 1) & (E[:, 0] != E[:, 1])]; g = np.bincount(E.ravel(), minlength=k); W0 = W.copy()
        for v in range(24):
            for l in (.60, -.62):
                S = np.zeros_like(W); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); s = g == 2; W[s] += l * (S[s] / 2 - W[s])
        d = np.linalg.norm(W - W0, axis=1); t = d > .035 * m1; W[t] = W0[t] + (W[t] - W0[t]) * (.035 * m1 / d[t])[:, None]; r, o, paso = lee(p['attributes']['POSITION']); R = np.round(np.clip(W[u], -1, 1) * 32767).astype('<i2'); mueve = np.flatnonzero(np.abs(R - r).max(1) > 0)
        for i in mueve: struct.pack_into('<3h', B, o + i * paso, *R[i])
        print(q, 'borde de la camisa:', int((g == 2).sum()), 'puntos, corridos hasta', round(float(np.linalg.norm(W - W0, axis=1).max() / m1 * 1000)), 'mm')
    # 2) piel tapada
    p, P, N, F, _ = piel; V3, F3, base = [], [], 0
    for m, l in M.items():
        if m in ('camisa', 'manto', 'abajo', 'cuello', 'botas', 'chaleco', 'chaleco2', 'saco', 'medias'):
            for x in l: V3.append(val(x[0]['attributes']['POSITION'])); F3.append(x[3] + base); base += len(x[1])
    t = BVHTree.FromPolygons(np.concatenate(V3).tolist(), np.concatenate(F3).tolist()); u = une(P); k = u.max() + 1; ta = np.zeros(k, bool); DIR = [(0, 0, 0), (.45, 0, 0), (-.45, 0, 0), (0, .45, 0), (0, -.45, 0), (0, 0, .45), (0, 0, -.45)]
    _, pr = np.unique(u, return_index=True); cuello = pie + 1.40 * m1; manos = np.zeros(k, bool)
    for j, i in enumerate(pr):
        if P[i, 1] > cuello: continue
        no = Vector(N[i]).normalized(); o = Vector(P[i]) - no * .012 * m1; ta[j] = all(t.ray_cast(o, (no + Vector(d)).normalized(), .13 * m1)[0] is not None for d in DIR)
    E, _ = aristas(u[F])
    for _ in range(3): malo = np.zeros(k, bool); malo[E[:, 0]] |= ~ta[E[:, 1]]; np.logical_or.at(malo, E[:, 0], ~ta[E[:, 1]]); np.logical_or.at(malo, E[:, 1], ~ta[E[:, 0]]); ta &= ~malo  # se guarda un margen de tres puntos alrededor de lo que se ve
    fuera = ta[u[F]].all(1); a = A[p['indices']]; q_ = F[~fuera].ravel(); o = V[a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); d = q_.astype(T[a['componentType']]).tobytes(); B[o:o + len(d)] = d; a['count'] = len(q_); a.pop('min', None); a.pop('max', None)
    J.setdefault('extras', {})['costuras'] = 1; print(q, 'piel tapada:', int(fuera.sum()), 'de', len(F), 'triangulos')
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); s = bytes(B); open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(s)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(s), 0x004E4942) + s)
