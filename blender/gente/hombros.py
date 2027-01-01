# El cuello del saco es una pieza aparte, que por atras bajaba hasta los hombros y quedaba abajo del saco. La llevan los huesos del pecho: al adelantar el brazo la manga se iba, y la pieza asomaba hasta 6 cm por la espalda.
# Aca se le saca lo que pasa del cuello para afuera: el saco ya tapa los hombros. Y a la camisa, lo que queda abajo del saco en la espalda y las axilas: asomaba un puntito claro por la costura de la manga.
# Va despues de costuras.py, sobre los .glb:  python blender/gente/hombros.py [tipos]        (solo usa numpy)
import json, struct, os, sys
import numpy as np
VIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'mundo', 'vida'); T = {5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; ANCHO = .135
for q in (sys.argv[1:] or ['negro', 'senor']):
    f = os.path.join(VIDA, q + '.glb'); b = open(f, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:]); A, V = J['accessors'], J['bufferViews']
    if J['asset'].get('extras', {}).get('hombros'): print(q, 'ya estaba'); continue
    def ve(i, c): a = A[i]; v = V[a['bufferView']]; t = np.dtype(T[a['componentType']]); return np.ndarray((a['count'], c), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * c, t.itemsize))
    def recorta(k, sobra):  # saca los triangulos que tienen las tres puntas en lo que sobra
        p = J['meshes'][next(d for d in J['nodes'] if d['name'] == k)['mesh']]['primitives'][0]; X = ve(p['attributes']['POSITION'], 3); X = X / 32767 if X.dtype == np.int16 else X; i = ve(p['indices'], 1); F = i.reshape(-1, 3).copy(); z = sobra(np.abs(X[:, 0]), X[:, 1], X[:, 2])[F].all(1)
        F = F[~z]; i[:F.size] = F.reshape(-1, 1); A[p['indices']]['count'] = int(F.size); print(q, k, len(z), 'triangulos ->', len(F))
    recorta('cuello', lambda x, y, z: x >= ANCHO); recorta('camisa', lambda x, y, z: (x > .11) & (x < .36) & (y > .28) & (y < .58) & (z < -.02))
    J['asset'].setdefault('extras', {})['hombros'] = 1
    t = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4); open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(B)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(B), 0x004E4942) + B)
