# La hoja de tallas: los frisos de una coleccion libre (CC BY, 1d_inc), mirados de frente y guardados como relieve. El retablo es de formas simples, y toma de aca las hojas, las ovas y las volutas.
#   python blender/iglesia/tallas.py frisos.glb      ->  mundo/iglesia/talla_n.jpg (relieve, y en azul cuanta luz llega al hueco), talla_m.webp (donde hay talla) y blender/iglesia/tallas.json (en que renglon quedo cada una)
# La hoja mide 2,56 m de ancho y de alto. Cada friso ocupa un renglon entero, y a lo ancho se repite sin que se note la union
import json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
AQUI = os.path.dirname(os.path.abspath(__file__)); SALE = os.path.join(os.path.dirname(os.path.dirname(AQUI)), 'mundo', 'iglesia'); LADO, METROS = 2048, 2.56
# nombre: [cual es en la coleccion, alto en metros]. 0: el que trae
CUALES = dict(roleo=['21', .15], ramo=['49', .11], acanto=['18', .235], ovas=['19', .13], cresta=['22', .26], corona=['03', .27], colgante=['42', .42], mascaron=['44', .34], flores=['13', .17], rosetas=['14', .17], cuerda=['45', .10], voluta=['34', .15], perlas=['54-1', .07])

def lee(f):
    b = open(f, 'rb').read(); l = int.from_bytes(b[12:16], 'little'); g = json.loads(b[20:20 + l]); bi = 28 + l; tipo = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}
    def acc(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3}[a['type']]; t = np.dtype(tipo[a['componentType']]); o = bi + v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0) or n * t.itemsize; return np.ndarray((a['count'], n), t, b, o, (st, t.itemsize)).copy()
    S = {}
    for q in g['nodes']:
        if not q['name'].startswith('1D_FRZ') or 'children' not in q: continue
        m = np.array(q.get('matrix', np.eye(4).ravel()), float).reshape(4, 4).T; T = []
        for c in q['children']:
            for p in g['meshes'][g['nodes'][c]['mesh']]['primitives']: P = acc(p['attributes']['POSITION']) @ m[:3, :3].T + m[:3, 3]; T.append(P[acc(p['indices'])[:, 0].reshape(-1, 3)])
        S[q['name'][7:]] = np.concatenate(T)[..., [0, 2, 1]] * (1, 1, -1)      # x: a lo largo, y: para arriba, z: para el que mira
    return S
def mira(T, x0, x1, y0, y1, w, h):                                    # la altura de cada punto, vista de frente. -1: no hay nada
    e = rs.EmbreeScene(); TriangleMesh(e, T.astype(np.float32)); z = T[..., 2].max() + 5; X, Y = np.meshgrid(x0 + (np.arange(w) + .5) / w * (x1 - x0), y1 - (np.arange(h) + .5) / h * (y1 - y0)); O = np.stack([X.ravel(), Y.ravel(), np.full(w * h, z)], 1).astype(np.float32); d = e.run(O, np.tile(np.array([0, 0, -1], np.float32), (w * h, 1)), query='DISTANCE'); a = z - d - T[..., 2].min(); return np.where(d > 1e5, -1, a).reshape(h, w)
def paso(A):                                                         # cada cuanto se repite: el corrimiento con que mejor calza consigo mismo
    w = A.shape[1]; c = A[:, w // 8:w - w // 8]; n = c.shape[1]; E = np.array([np.abs(c[:, k:] - c[:, :-k]).mean() for k in range(8, n * 2 // 3)]); m = E.min(); k = int(np.flatnonzero(E < m + (np.median(E) - m) * .12)[0]); k += int(np.argmin(E[k:k + 12])); return k + 8
S = lee(sys.argv[1]); N = np.full((LADO, LADO, 3), 128, np.uint8); N[..., 2] = 255; M = np.zeros((LADO, LADO), np.uint8); y = 0; TAB = {}
for n, (cual, alto) in CUALES.items():
    T = S[cual]; lo, hi = T.reshape(-1, 3).min(0), T.reshape(-1, 3).max(0); px = 8; A = mira(T, lo[0], hi[0], lo[1], hi[1], int((hi[0] - lo[0]) * px), int((hi[1] - lo[1]) * px)); k = paso(A); esc = alto / (hi[1] - lo[1]); veces = max(1, round(METROS / (k / px * esc))); h = int(round(alto / METROS * LADO))
    w = A.shape[1]; x0 = lo[0] + (w - k) / 2 / px if k < w * .8 else lo[0]; an = LADO // veces if LADO % veces == 0 else None; W = int(round(LADO / veces)) * 3; B = mira(T, x0, x0 + k / px, lo[1], hi[1], W, h * 3); esp = k / px * esc / (LADO / veces) / (alto / h)      # al triple, y despues se achica
    B = np.tile(B, (1, 3)); hay = B >= 0; z = np.where(hay, B, 0) * esc / (alto / h) * 3      # el alto, en puntos de esta imagen
    gx, gy = np.gradient(gaussian_filter(z, .8), axis=1), np.gradient(gaussian_filter(z, .8), axis=0); nz = np.stack([-gx, gy, np.ones_like(gx)], -1); nz /= np.linalg.norm(nz, axis=-1, keepdims=True); oc = np.ones_like(z)
    for s, f in ((4, .45), (12, .6), (30, .5)): oc *= 1 / (1 + np.maximum(gaussian_filter(z, s) - z, 0) / s * f * 2)      # los huecos quedan oscuros
    C = np.concatenate([nz, oc[..., None], hay[..., None].astype(float)], -1)[:, W:2 * W]; r = np.stack([np.asarray(Image.fromarray(C[..., e].astype(np.float32)).resize((int(round(LADO / veces)), h), Image.BOX)) for e in range(5)], -1)
    q = np.stack([map_coordinates(r[..., e], np.meshgrid(np.arange(h), (np.arange(LADO) * veces / LADO % 1) * r.shape[1], indexing='ij'), order=1, mode='grid-wrap') for e in range(5)], -1)
    if y + h + 4 > LADO: print('no entra', n); break
    nn = q[..., :3] / np.linalg.norm(q[..., :3], axis=-1, keepdims=True); N[y + 2:y + 2 + h, :, 0] = nn[..., 0] * 127.5 + 127.5; N[y + 2:y + 2 + h, :, 1] = nn[..., 1] * 127.5 + 127.5; N[y + 2:y + 2 + h, :, 2] = q[..., 3] * 255; M[y + 2:y + 2 + h] = q[..., 4] * 255
    TAB[n] = [round((y + 2) / LADO, 5), round((y + 2 + h) / LADO, 5), alto]; print(n, f'cada {k/px*esc*100:.0f} cm, {veces} veces, lleno {q[..., 4].mean():.2f}'); y += h + 4
TAB['_ancho'] = METROS; TAB['liso'] = [round((y + 8) / LADO, 5)] * 2 + [0]; M[y:] = 255; print('renglones hasta', y); assert y < LADO - 20
Image.fromarray(N).save(f'{SALE}/talla_n.jpg', quality=90, subsampling=0); Image.fromarray(M).save(f'{SALE}/talla_m.webp', quality=88, method=6); json.dump(TAB, open(f'{AQUI}/tallas.json', 'w'))
