# Las imagenes de bulto: santos escaneados (de cientos de miles de triangulos), achicados a unos pocos miles. Lo finito queda en una foto del relieve, asi no se ven mordisqueados.
#   python blender/iglesia/santos.py carpeta_con_los_glb [cuales]      ->  blender/iglesia/santos/<nombre>.npz, y sus fotos en santos/hojas/. Despues, blender/iglesia/hoja_santos.py las junta
# De donde es cada uno, con autor y licencia: docs/referencias/san-ignacio.md
import io, json, os, sys, time
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, map_coordinates, gaussian_filter
AQUI = os.path.dirname(os.path.abspath(__file__)); SALE = os.path.join(AQUI, 'santos'); C = 768; G = 2
# nombre: [alto en metros, triangulos, para donde mira en el archivo (grados), recorte: lo que no va (eje, desde, hasta, en partes del alto)]
QUIENES = dict(inmaculada=[1.35, 8000, 0, []], sanjose=[1.25, 7000, 0, []], candelaria=[1.25, 7500, 0, []], luisgonzaga=[1.35, 7000, 0, []], gertrudis=[1.35, 6000, 0, []], bartolome=[1.2, 7000, 0, []], sanbenito=[1.15, 6000, 0, []], alcantara=[1.0, 5500, 0, []], nino=[.85, 5500, 0, []], angelito=[.55, 4000, 0, []], cristo=[1.0, 6000, -90, []], columna=[2.6, 2600, 0, []], pulpito=[1.5, 5000, 0, []], querubin=[.34, 2600, 0, []], pila=[.62, 2200, 0, []])

def lee(f):                                                           # todas las mallas del archivo: puntos, uv, color de cada triangulo
    b = open(f, 'rb').read(); l = int.from_bytes(b[12:16], 'little'); g = json.loads(b[20:20 + l]); bi = 28 + l; tipo = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
    def acc(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; t = np.dtype(tipo[a['componentType']]); return np.ndarray((a['count'], n), t, b, bi + v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', 0) or n * t.itemsize, t.itemsize)).copy()
    def foto(m):
        p = m.get('pbrMetallicRoughness', {}); q = p.get('baseColorTexture') or m.get('extensions', {}).get('KHR_materials_pbrSpecularGlossiness', {}).get('diffuseTexture') or m.get('emissiveTexture')
        if not q: return None
        v = g['bufferViews'][g['images'][g['textures'][q['index']]['source']]['bufferView']]; o = bi + v.get('byteOffset', 0); return np.asarray(Image.open(io.BytesIO(b[o:o + v['byteLength']])).convert('RGB')).astype(np.float32) / 255
    P, UV, I, M, F, of = [], [], [], [], [], 0
    def anda(i, m):
        nonlocal of; n = g['nodes'][i]; t = np.eye(4)
        if 'matrix' in n: t = np.array(n['matrix'], float).reshape(4, 4).T
        else:
            x, y, z, w = n.get('rotation', [0, 0, 0, 1]); t[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(n.get('scale', [1, 1, 1])); t[:3, 3] = n.get('translation', [0, 0, 0])
        m = m @ t
        if 'mesh' in n:
            for p in g['meshes'][n['mesh']]['primitives']: q = acc(p['attributes']['POSITION']); P.append(q @ m[:3, :3].T + m[:3, 3]); u = p['attributes'].get('TEXCOORD_0'); UV.append(acc(u)[:, :2] if u is not None else np.zeros((len(q), 2), np.float32)); x = acc(p['indices']).reshape(-1, 3).astype(np.int64) + of; I.append(x); M.append(np.full(len(x), p.get('material', 0))); of += len(q)
        for c in n.get('children', []): anda(c, m)
    for i in g['scenes'][g.get('scene', 0)]['nodes']: anda(i, np.eye(4))
    return np.concatenate(P), np.concatenate(UV), np.concatenate(I), np.concatenate(M), [foto(m) for m in g['materials']]
def normales(P, I): n = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); N = np.zeros_like(P); [np.add.at(N, I[:, k], n) for k in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-20)
def suelda(P, I): _, a, b = np.unique(np.round(P / np.ptp(P, 0).max() * 2e5).astype(np.int64), axis=0, return_index=True, return_inverse=True); b = b.reshape(-1); J = b[I]; return P[a], J, (J[:, 0] != J[:, 1]) & (J[:, 1] != J[:, 2]) & (J[:, 0] != J[:, 2])

def uno(carpetas, n):
    import xatlas, fast_simplification as fs; from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    t0 = time.time(); alto, tri, gira, _ = QUIENES[n]; f = next(f'{c}/{n}.glb' for c in carpetas if os.path.exists(f'{c}/{n}.glb')); P, UV, I, M, fotos = lee(f); P = P.astype(float)
    if n == 'pila': f0 = next(f for f in fotos if f is not None); a = UV[I].mean(1) % 1; k = f0[(a[:, 1] * f0.shape[0]).astype(int), (a[:, 0] * f0.shape[1]).astype(int)]; ok = ~((k[:, 0] > k[:, 2] * 1.75)) | (P[I].mean(1)[:, 2] > P[:, 2].min() + np.ptp(P[:, 2]) * .45); I, M = I[ok], M[ok]      # la pared naranja de atras no va
    if gira: a = np.radians(gira); P = P @ np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]])
    u = np.unique(I); lo, hi = P[u].min(0), P[u].max(0); P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * alto / (hi[1] - lo[1]); PS, J, ok = suelda(P, I); J, IH, MH = J[ok], I[ok], M[ok]; NH = normales(PS, J)
    V, K = fs.simplify(PS.astype(np.float32), J.astype(np.int32), target_count=tri, agg=4); K = np.asarray(K).astype(np.int64); V = np.asarray(V).astype(float); NL = normales(V, K)
    at = xatlas.Atlas(); at.add_mesh(V.astype(np.float32), K.astype(np.uint32), NL.astype(np.float32)); co, po = xatlas.ChartOptions(), xatlas.PackOptions(); co.max_iterations = 2; po.resolution = C - 8; po.padding = 3; po.bilinear = True; at.generate(co, po); ma, X, Q = at[0]; W, H = at.width, at.height; X = X.astype(np.int64); V, NL = V[ma], NL[ma]; q = Q * (W, H) * (C - 8) / max(W, H) + 4      # en puntos de una hoja de C x C
    # que punto del modelo chico es cada punto de la hoja
    S = C * G; de = np.full((S, S), -1, np.int32); BU = np.zeros((S, S, 2), np.float32)
    for t in range(len(X)):
        p = q[X[t]] * G; x0, y0 = np.floor(p.min(0) - .5).astype(int); x1, y1 = np.ceil(p.max(0) + .5).astype(int); a, b = p[1] - p[0], p[2] - p[0]; d = a[0] * b[1] - a[1] * b[0]
        if abs(d) < 1e-9: continue
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, S), min(y1, S); xx, yy = np.meshgrid(np.arange(x0, x1) + .5 - p[0, 0], np.arange(y0, y1) + .5 - p[0, 1]); u_ = (xx * b[1] - yy * b[0]) / d; v_ = (yy * a[0] - xx * a[1]) / d; m = (u_ > -.02) & (v_ > -.02) & (u_ + v_ < 1.02); de[y0:y1, x0:x1][m] = t; BU[y0:y1, x0:x1][m] = np.stack([u_, v_], -1)[m]
    yy, xx = np.nonzero(de >= 0); t = de[yy, xx]; u_, v_ = BU[yy, xx].T.astype(float)[..., None]; w_ = 1 - u_ - v_; T = X[t]; O = V[T[:, 0]] * w_ + V[T[:, 1]] * u_ + V[T[:, 2]] * v_; N = NL[T[:, 0]] * w_ + NL[T[:, 1]] * u_ + NL[T[:, 2]] * v_; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    e1, e2 = V[X[:, 1]] - V[X[:, 0]], V[X[:, 2]] - V[X[:, 0]]; d1, d2 = q[X[:, 1]] - q[X[:, 0]], q[X[:, 2]] - q[X[:, 0]]; dd = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; dd = np.where(np.abs(dd) < 1e-9, 1e-9, dd)[:, None]; TA = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / dd; BT = (e2 * d1[:, :1] - e1 * d2[:, :1]) / dd      # para donde crecen x e y de la hoja
    # desde el modelo chico se busca el grande, para afuera y para adentro, y se copia lo que haya
    E = rs.EmbreeScene(); TriangleMesh(E, PS[J].astype(np.float32)); lim = alto * .03; r1 = E.run((O - N * 1e-5).astype(np.float32), N.astype(np.float32), output=1); r2 = E.run((O + N * 1e-5).astype(np.float32), (-N).astype(np.float32), output=1); d1, d2 = (np.where(r['primID'] >= 0, r['tfar'], 9e9) for r in (r1, r2)); af = d1 < d2; g = {k: np.where(af, r1[k], r2[k]) for k in ('primID', 'u', 'v')}; di = np.minimum(d1, d2); mal = di > lim
    if mal.any():
        from scipy.spatial import cKDTree; ce = PS[J].mean(1); _, k = cKDTree(ce).query(O[mal]); g['primID'][mal] = k; g['u'][mal] = g['v'][mal] = 1 / 3
    k = g['primID'].astype(np.int64); u_, v_ = g['u'][:, None].astype(float), g['v'][:, None].astype(float); w_ = 1 - u_ - v_; n_ = NH[J[k, 0]] * w_ + NH[J[k, 1]] * u_ + NH[J[k, 2]] * v_; n_ /= np.maximum(np.linalg.norm(n_, axis=1, keepdims=True), 1e-9); n_ = np.where((n_ * N).sum(1, keepdims=True) < 0, N, n_); uv = UV[IH[k, 0]] * w_ + UV[IH[k, 1]] * u_ + UV[IH[k, 2]] * v_; col = np.zeros((len(k), 3), np.float32) + .5
    for j, f in enumerate(fotos):
        s = MH[k] == j
        if f is None or not s.any(): continue
        a = uv[s] % 1; col[s] = np.stack([map_coordinates(f[..., e], [a[:, 1] * f.shape[0] - .5, a[:, 0] * f.shape[1] - .5], order=1, mode='grid-wrap') for e in range(3)], 1)
    # cuanto cielo ve cada punto: los huecos de los pliegues quedan oscuros
    rn = np.random.default_rng(3); s2 = rn.permutation(len(O))[:len(O)]; oc = np.zeros(len(O), np.float32); nr = 24; X3 = PS[J[k, 0]] * w_ + PS[J[k, 1]] * u_ + PS[J[k, 2]] * v_ + n_ * alto * .002; A = np.where(np.abs(n_[:, 1:2]) > .9, [[1., 0, 0]], [[0., 1, 0]]); A = np.cross(A, n_); A /= np.maximum(np.linalg.norm(A, axis=1, keepdims=True), 1e-9); B = np.cross(n_, A); g2 = rn.random((len(O), 2))
    for i in range(nr): a = (g2[:, 0] + (i + .5) / nr) % 1; f = ((g2[:, 1] + i * .618034) % 1) * 6.28318; ra = np.sqrt(a)[:, None]; D = A * (ra * np.cos(f)[:, None]) + B * (ra * np.sin(f)[:, None]) + n_ * np.sqrt(1 - a)[:, None]; oc += E.run(X3.astype(np.float32), D.astype(np.float32), query='DISTANCE') > alto * .25
    oc /= nr; ta, bt = TA[t], BT[t]; ta = ta - N * (ta * N).sum(1, keepdims=True); bt = bt - N * (bt * N).sum(1, keepdims=True); ta /= np.maximum(np.linalg.norm(ta, axis=1, keepdims=True), 1e-9); bt /= np.maximum(np.linalg.norm(bt, axis=1, keepdims=True), 1e-9); nt = np.stack([(n_ * ta).sum(1), -(n_ * bt).sum(1), np.maximum((n_ * N).sum(1), .05)], 1); nt /= np.linalg.norm(nt, axis=1, keepdims=True)
    R = np.zeros((S, S, 7), np.float32); R[yy, xx] = np.concatenate([col ** 2.2, nt, oc[:, None]], 1); hay = de >= 0; ce = distance_transform_edt(~hay, return_distances=False, return_indices=True); R = R[tuple(ce)].reshape(C, G, C, G, 7).mean((1, 3)); R[..., 3:6] /= np.maximum(np.linalg.norm(R[..., 3:6], axis=-1, keepdims=True), 1e-6)
    np.savez_compressed(f'{SALE}/{n}.npz', P=V.astype(np.float32), N=NL.astype(np.float32), UV=(q / C).astype(np.float32), I=X.astype(np.uint16)); np.savez_compressed(f'{SALE}/hojas/{n}.npz', hoja=np.concatenate([np.clip(R[..., :3], 0, 1) ** (1 / 2.2), R[..., 3:6] * .5 + .5, R[..., 6:]], -1).astype(np.float16)); return f'{n}: de {len(I)//1000} mil a {len(X)} triangulos, {np.ptp(V,0).round(2)} m, hoja llena al {hay.mean()*100:.0f} %, {time.time()-t0:.0f} s'
def tarea(a):
    try: import ctypes; k = ctypes.windll.kernel32; k.SetPriorityClass(k.GetCurrentProcess(), 0x4000)
    except Exception: pass
    try: return uno(*a)
    except Exception as e: import traceback; return a[1] + ' FALLA ' + traceback.format_exc()[-400:]
if __name__ == '__main__':
    from multiprocessing import Pool
    os.makedirs(f'{SALE}/hojas', exist_ok=True); car = sys.argv[1].split(','); L = sys.argv[2:] or list(QUIENES)
    with Pool(min(5, len(L))) as p:
        for r in p.imap_unordered(tarea, [(car, n) for n in L], chunksize=1): print(r, flush=True)
