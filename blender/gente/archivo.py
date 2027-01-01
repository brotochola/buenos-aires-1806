# Abrir, tocar y guardar los .glb de la gente sin Blender. Lo usan nacimiento.py y cuellos.py
import io, json, os, struct
import numpy as np
from PIL import Image
VIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'mundo', 'vida'); T = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}

class Glb:
    def __init__(s, q):
        s.f = os.path.join(VIDA, q + '.glb'); b = open(s.f, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; s.J = json.loads(b[20:20 + n]); bi = b[28 + n:]; s.V = s.J['bufferViews']; s.largo = len(b)
        s.D = [bytearray(bi[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in s.V]; s.lee = {}
    def ve(s, i, c):  # una vista sobre los datos: lo que se escribe ahi queda en el archivo
        a = s.J['accessors'][i]; v = s.V[a['bufferView']]; t = np.dtype(T[a['componentType']]); return np.ndarray((a['count'], c), t, s.D[a['bufferView']], a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * c, t.itemsize))
    def malla(s, nombre): p = s.J['meshes'][next(d for d in s.J['nodes'] if d['name'] == nombre)['mesh']]['primitives'][0]; return p, p['attributes'], s.ve(p['indices'], 1).reshape(-1, 3).astype(int)
    def puntos(s, a, k='POSITION', c=3): x = s.ve(a[k], c); return x.astype(float) / (1 if x.dtype == np.float32 else np.iinfo(x.dtype).max)
    def mueve(s, a, X, k='POSITION'):
        x = s.ve(a[k], X.shape[1]); x[:] = X if x.dtype == np.float32 else np.round(X * np.iinfo(x.dtype).max); c = s.J['accessors'][a[k]]
        if 'min' in c: c['min'], c['max'] = x.min(0).tolist(), x.max(0).tolist()
    def imagen(s, p): t = s.J['textures'][s.J['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]; return s.J['images'][t.get('source', t.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))]
    def foto(s, p): return Image.open(io.BytesIO(bytes(s.D[s.imagen(p)['bufferView']])))
    def pon(s, p, im, calidad): b = io.BytesIO(); im.save(b, 'WEBP', quality=calidad, method=6, exact=True); s.D[s.imagen(p)['bufferView']] = bytearray(b.getvalue()); s.imagen(p)['mimeType'] = 'image/webp'
    def nuevo(s, x, como=None, norma=True):  # una columna nueva, con el paso a multiplo de 4 que pide el formato
        c = x.shape[1]; paso = -(-x.dtype.itemsize * c // 4) * 4; d = np.zeros((len(x), paso), np.uint8); d[:, :x.dtype.itemsize * c] = np.ascontiguousarray(x).view(np.uint8).reshape(len(x), -1); indice = c == 1
        if indice: d = np.ascontiguousarray(x).view(np.uint8)
        s.V.append({'buffer': 0, 'target': 34963 if indice else 34962, **({} if indice else {'byteStride': paso})}); s.D.append(bytearray(d.tobytes())); k = {v: q for q, v in T.items()}[x.dtype.type]
        s.J['accessors'].append({'bufferView': len(s.V) - 1, 'componentType': k, 'count': len(x), 'type': 'SCALAR' if indice else f'VEC{c}', **({'normalized': True} if norma and not indice else {}), **({'min': x.min(0).tolist(), 'max': x.max(0).tolist()} if como == 'POSITION' else {})}); return len(s.J['accessors']) - 1
    def guarda(s):
        o = b''
        for v, d in zip(s.V, s.D): o += b'\0' * (-len(o) % 4); v['byteOffset'] = len(o); v['byteLength'] = len(d); o += bytes(d)
        o += b'\0' * (-len(o) % 4); s.J['buffers'][0]['byteLength'] = len(o); t = json.dumps(s.J, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4)
        open(s.f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(o)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(o), 0x004E4942) + o); return len(t) + len(o) + 28

def cerca(P, Q, N):  # el punto mas cercano de la piel a cada P, su normal y a que altura esta P
    z = np.flatnonzero(((Q > P.min(0) - .04) & (Q < P.max(0) + .04)).all(1)); i = z[np.concatenate([((P[k:k + 400, None] - Q[z][None]) ** 2).sum(-1).argmin(1) for k in range(0, len(P), 400)])]; return i, ((P - Q[i]) * N[i]).sum(1)
