# El cuello de los animales que pastan. El esqueleto y las animaciones vienen de otro modelo (animales.py): los huesos del cuello quedaban por arriba
# del lomo y los pesos salian del punto mas cercano, asi que al bajar la cabeza el cuello se doblaba en un solo lugar y se metia adentro del pecho.
# Aca los huesos van por el medio del cuello, el peso se reparte parejo desde la cruz hasta la nuca, y la pose de pastar se arma de nuevo (el cuello
# baja en tres tramos y la cabeza queda colgando, con la trompa en el pasto).  Va despues de criollo.py:  python blender/fauna/cuello.py buey burro
import json, struct, os, sys
import numpy as np
V_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'mundo', 'vida')
# medidas en unidades de la malla (el largo va de -1 a 1; y para arriba, z hacia la trompa). base y nuca: dos puntos (y, z) de la linea donde nace el
# cuello y de la linea donde empieza la cabeza. huesos: Neck1, Neck2, Neck3, Head. pasta: grados que baja cada uno. estira: cuanto se alarga al pastar
QUE = {
    'buey': dict(base=((.32, .37), (-.20, .56)), nuca=((.50, .735), (.08, .765)), piso=-.20, huesos=((.10, .47), (.20, .585), (.285, .675), (.39, .76)), pasta=(36, 34, 28, -50), estira=1.25),
}
T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def qm(q): x, y, z, w = q / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def por(a, b): (x, y, z, w), (X, Y, Z, W) = a, b; return np.array([w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z])
con = lambda q: np.array([-q[0], -q[1], -q[2], q[3]]); sua = lambda a, c, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (c - a), 0, 1))
def hace(nom):
    K = QUE[nom]; f = os.path.join(V_, nom + '.glb'); b = open(f, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:]); A, V, N = J['accessors'], J['bufferViews'], J['nodes']
    assert not J.get('extras', {}).get('cuello'), nom + ': ya estaba'
    def trae(i):
        a = A[i]; v = V[a['bufferView']]; t = np.dtype(T[a['componentType']]); c = C[a['type']]; r = np.stack([np.ndarray((a['count'],), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0) + j * t.itemsize, (v.get('byteStride') or t.itemsize * c,)) for j in range(c)], 1).astype(float); return np.maximum(r / np.iinfo(t).max, -1) if a.get('normalized') else r
    def suma(M, tipo, ct, **o):
        d = M.astype(T[ct]).tobytes(); B.extend(b'\0' * (-len(B) % 4)); V.append(dict(buffer=0, byteOffset=len(B), byteLength=len(d), **o.pop('vista', {}))); B.extend(d); A.append(dict(bufferView=len(V) - 1, componentType=ct, count=len(M), type=tipo, **o)); return len(A) - 1
    nd = next(x for x in N if 'skin' in x); sk = J['skins'][nd['skin']]; at = J['meshes'][nd['mesh']]['primitives'][0]['attributes']; L = sk['joints']; nom_ = [N[j]['name'] for j in L]; pad = {c: i for i, x in enumerate(N) for c in x.get('children', [])}; ix = {q: nom_.index(q) for q in ('Chest', 'Neck1', 'Neck2', 'Neck3', 'Head')}
    # 1) los pesos: cada punto sabe en que lugar del cuello esta (0 en la cruz, 1 en la nuca)
    P = trae(at['POSITION']); y, z = P[:, 1], P[:, 2]; W = np.zeros((len(P), len(L))); [np.add.at(W, (np.arange(len(P)), trae(at['JOINTS_0'])[:, k].astype(int)), trae(at['WEIGHTS_0'])[:, k]) for k in range(4)]; W /= W.sum(1, keepdims=True)
    li = lambda q: q[0][1] + (np.clip(y, min(q[0][0], q[1][0]) - .1, max(q[0][0], q[1][0]) + .1) - q[0][0]) / (q[1][0] - q[0][0]) * (q[1][1] - q[0][1]); z0, z1 = li(K['base']), li(K['nuca']); s = (z - z0) / np.maximum(z1 - z0, .05); s = np.where(y > K['nuca'][0][0] + .02, 1.2, s)
    cu = [ix[q] for q in ('Neck1', 'Neck2', 'Neck3', 'Head')] + [nom_.index(q) for q in ('Ear_L', 'Ear_R', 'Jaw') if q in nom_]; W[:, ix['Chest']] += W[:, cu].sum(1); W[:, cu] = 0  # el cuerpo ya no se mueve con el cuello
    pasos = [sua(c - h, c + h, s) for c, h in ((.10, .24), (.40, .24), (.68, .22), (.95, .13))]; dentro = np.where(y > K['piso'], pasos[0], 0); W *= (1 - dentro)[:, None]
    for k, q in enumerate(('Neck1', 'Neck2', 'Neck3', 'Head')): W[:, ix[q]] += dentro * (pasos[k] - (pasos[k + 1] if k < 3 else 0)) / np.maximum(pasos[0], 1e-9)
    pecho = np.flatnonzero((y > K['piso'] - .02) & (z > K['base'][1][1] - .13) & (np.abs(P[:, 0]) < .16)); pa = [nom_.index(f'Front_{q}_{l}') for q in ('Upper', 'Lower', 'Cannon', 'Hoof') for l in 'LR']; q = W[np.ix_(pecho, pa)].sum(1); W[np.ix_(pecho, pa)] = 0; W[pecho, ix['Chest']] += q  # el pecho no se va con la pata
    t = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, t, 1); w /= w.sum(1, keepdims=True); w8 = np.round(w * 255); w8[:, 0] += 255 - w8.sum(1); t[w8 == 0] = 0
    vis = dict(vista=dict(byteStride=4, target=34962)); at['JOINTS_0'] = suma(t, 'VEC4', 5121, **vis); at['WEIGHTS_0'] = suma(w8, 'VEC4', 5121, normalized=True, **dict(vista=dict(byteStride=4, target=34962)))
    # 2) los huesos, por el medio del cuello
    IB = trae(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); G = {}
    def g(i):
        if i not in G: x = N[i]; M = np.eye(4); M[:3, :3] = qm(np.array(x.get('rotation', [0, 0, 0, 1]), float)) * np.array(x.get('scale', [1, 1, 1])); M[:3, 3] = x.get('translation', [0, 0, 0]); G[i] = g(pad[i]) @ M if i in pad else M
        return G[i]
    for i in range(len(N)): g(i)
    R = G[L[0]] @ IB[0]; err = max(np.abs(G[j] @ IB[q] - R).max() for q, j in enumerate(L)); print(nom, 'reposo contra atado:', round(err, 4)); Bi = np.linalg.inv(IB)
    for q, (yy, zz) in zip(('Neck1', 'Neck2', 'Neck3', 'Head'), K['huesos']): Bi[ix[q]][:3, 3] = [0, yy, zz]
    G2 = {j: R @ Bi[q] for q, j in enumerate(L)}; nue = {}
    for q, j in enumerate(L):
        p = pad.get(j)
        if nom_[q] in ix or (p in L and nom_[L.index(p)] in ix): nue[j] = (np.linalg.inv(G2.get(p, G.get(p))) @ G2[j])[:3, 3]; N[j]['translation'] = [float(v) for v in nue[j]]
    sk['inverseBindMatrices'] = suma(np.linalg.inv(Bi).transpose(0, 2, 1).reshape(-1, 16), 'MAT4', 5126)
    # 3) las animaciones: el largo de cada hueso es el nuevo; en la de pastar, ademas, el giro
    eje = lambda j, gr: (lambda a, e: np.r_[e * np.sin(a / 2), np.cos(a / 2)])(np.radians(gr), np.linalg.inv(G[j][:3, :3] / np.cbrt(np.linalg.det(G[j][:3, :3]))) @ np.array([1., 0, 0]))  # de costado, visto desde el hueso
    for an in J['animations']:
        for c in an['channels']:
            j, que = c['target']['node'], c['target']['path']; sm = an['samplers'][c['sampler']]
            if j in nue and que == 'translation': e = K['estira'] if an['name'] == 'Graze' and N[j]['name'] in ('Neck2', 'Neck3', 'Head') else 1; k = A[sm['input']]['count']; an['samplers'].append(dict(input=sm['input'], interpolation='LINEAR', output=suma(np.tile(nue[j] * e, (k, 1)), 'VEC3', 5126))); c['sampler'] = len(an['samplers']) - 1
            if an['name'] == 'Graze' and que == 'rotation' and N[j].get('name') in ix and N[j]['name'] != 'Chest':
                q = trae(sm['output']); q[1:] *= np.sign(np.cumprod(np.sign((q[1:] * q[:-1]).sum(1) + 1e-12)))[:, None]; m = q.mean(0); m /= np.linalg.norm(m); gr = K['pasta'][('Neck1', 'Neck2', 'Neck3', 'Head').index(N[j]['name'])]; pose = por(np.array(N[j].get('rotation', [0, 0, 0, 1]), float), eje(j, gr))
                q = np.stack([por(pose, por(con(m), v)) for v in q]); q /= np.linalg.norm(q, axis=1, keepdims=True); an['samplers'].append(dict(input=sm['input'], interpolation='LINEAR', output=suma(q, 'VEC4', 5126))); c['sampler'] = len(an['samplers']) - 1  # queda el movimiento chico de arrancar pasto
        us = sorted({c['sampler'] for c in an['channels']}); an['samplers'] = [an['samplers'][u] for u in us]
        for c in an['channels']: c['sampler'] = us.index(c['sampler'])
    # 4) se guarda sin los datos que quedaron sin uso
    usa = {}; ref = lambda i: usa.setdefault(i, len(usa)); 
    for me in J['meshes']:
        for p in me['primitives']: p['attributes'] = {k: ref(v) for k, v in p['attributes'].items()}; p['indices'] = ref(p['indices'])
    for s_ in J['skins']: s_['inverseBindMatrices'] = ref(s_['inverseBindMatrices'])
    for an in J['animations']:
        for s_ in an['samplers']: s_['input'], s_['output'] = ref(s_['input']), ref(s_['output'])
    J['accessors'] = [A[i] for i in usa]; vu = {}; D = bytearray(); nv = []
    for a in J['accessors'] + J.get('images', []):
        v = a['bufferView']
        if v not in vu: vu[v] = len(nv); w_ = dict(V[v]); o = w_.get('byteOffset', 0); D.extend(b'\0' * (-len(D) % 4)); w_['byteOffset'] = len(D); D.extend(B[o:o + w_['byteLength']]); nv.append(w_)
        a['bufferView'] = vu[v]
    D.extend(b'\0' * (-len(D) % 4)); J['bufferViews'] = nv; J['buffers'][0]['byteLength'] = len(D); J.setdefault('extras', {})['cuello'] = 1; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(D)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(D), 0x004E4942) + bytes(D)); print(nom, len(b), '->', 28 + len(j) + len(D))
for q in sys.argv[1:] or QUE: hace(q)
