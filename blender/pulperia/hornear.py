# La luz de las velas adentro de la pulperia, con sus sombras y rebotes. Hay tres formas de guardarla:
#   - paredes y piso: una imagen (mundo/pulperia/luz.webp), a 1,7 cm por pixel
#   - maderas, botellas y telas hechas aca: un color en cada vertice
#   - los modelos bajados y la gente que entra: una grilla de puntos en el aire, cada 25 cm (mundo/pulperia/aire.bin)
#   python pulperia.py <modelos> && python hornear.py [rayos]     ->  carpeta mundo/pulperia/ en la raiz del repo
# Unidades y formula de las velas: las mismas que en hornear_luz.py, asi adentro y afuera pegan.
import bpy, json, math, os, sys, time, numpy as np
from multiprocessing import Pool
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); SALE = os.path.join(RAIZ, 'mundo', 'pulperia'); BLEND = os.environ.get('SALE', '/tmp/pulperia.blend')
RAYOS = int(sys.argv[1]) if len(sys.argv) > 1 else 160; LADO = 1024; COL_V = np.array([1., .46, .135]) * 1.7 * .36
G = {}; ej = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)      # de Blender a three.js

def lee():                                                           # todo lo que hay en el .blend, en ejes de three.js
    bpy.ops.wm.open_mainfile(filepath=BLEND); prom = {}
    def media(img):                                                  # color promedio de una foto, en lineal
        if img.name not in prom: q = np.empty(img.size[0] * img.size[1] * 4, np.float32); img.pixels.foreach_get(q); q = q.reshape(-1, 4)[::97]; w = q[:, 3:]; c = (q[:, :3] * w).sum(0) / max(w.sum(), 1e-6); prom[img.name] = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
        return prom[img.name]
    propias, cosas, mallas = {}, [], {}
    for o in bpy.context.scene.objects:
        if o.type != 'MESH' or o.name.startswith('plano__'): continue
        me = o.data
        if me.name in mallas: d = mallas[me.name]
        else:
            me.calc_loop_triangles(); nl = len(me.loops); vi = np.empty(nl, int); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
            uv = np.zeros(nl * 2, np.float32); me.uv_layers and me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); t = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', t); t = t.reshape(-1, 3); mi = np.empty(len(t), int); me.loop_triangles.foreach_get('material_index', mi)
            al = np.array([(lambda im: media(im) if im else np.array([.3, .3, .3]))(next((n.image for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and n.image.colorspace_settings.name == 'sRGB'), None)) for m in me.materials]); c = np.ones((nl, 3), np.float32)
            if 'Col' in me.color_attributes: q = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes['Col'].data.foreach_get('color', q); c = q.reshape(-1, 4)[vi, :3]
            d = mallas[me.name] = dict(co=co, vi=vi, no=no, uv=uv, t=t, mi=mi, al=al, c=c, mats=[m.name for m in me.materials])
        if me.name.startswith('pz__'): cosas.append((me.name[4:], np.array(o.matrix_world), np.array(o.color[:3])))
        else: propias[me.name] = d
    return propias, cosas, mallas

def abre(V, F):
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    s = rs.EmbreeScene(); TriangleMesh(s, V[F].astype(np.float32)); return s
def inicia(): G['ESC'] = abre(G['V'], G['F'])
def velas(P, N, sem, esfera=False, nr=5):                             # luz directa: con sombra blanda, porque la llama tiene tamaño
    r = np.random.default_rng(sem); A = np.zeros((len(P), 3), np.float32); D = np.zeros((len(P), 3), np.float32); O = P + N * .006
    for l in G['VEL']:
        for _ in range(nr):
            d = l + r.normal(0, 1, (len(P), 3)) * (.007, .014, .007) - O; r2 = np.einsum('ij,ij->i', d, d); q = np.sqrt(r2); u = d / q[:, None]; c = np.ones(len(P)) if esfera else np.einsum('ij,ij->i', u, N); k = np.flatnonzero(c > 0)
            t = G['ESC'].run(O[k].astype(np.float32), u[k].astype(np.float32), query='DISTANCE'); e = np.maximum(0, 1 - r2[k] / 150) ** 2 * c[k] / (r2[k] * .55 + .35) * (t > q[k] - .035) / nr
            if esfera: A[k] += (e * .25)[:, None] * COL_V; D[k] += u[k] * (e * .25 * COL_V.mean())[:, None]
            else: A[k] += e[:, None] * COL_V
    return A, D
def aire(X, N):                                                      # lo que devuelve la grilla en un punto, mirando hacia N
    q = np.clip((X - G['o']) / G['p'], 0, np.array(G['n']) - 1.001); i = q.astype(int); f = q - i; A = np.zeros((len(X), 3)); D = np.zeros((len(X), 3))
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): w = np.abs(1 - a - f[:, 0]) * np.abs(1 - b - f[:, 1]) * np.abs(1 - c - f[:, 2]); j = (i[:, 0] + a, i[:, 1] + b, i[:, 2] + c); A += G['AA'][j] * w[:, None]; D += G['AD'][j] * w[:, None]
    return np.maximum(A * np.maximum(1 + 2 * np.einsum('ij,ij->i', D, N) / np.maximum(A.mean(1), 1e-6), .1)[:, None], 0)
def mira(O, U):                                                      # la luz que llega a O desde la direccion U
    h = G['ESC'].run(O.astype(np.float32), U.astype(np.float32), output=1); R = np.zeros((len(O), 3), np.float32); p = h['primID']; ok = p >= 0; s = np.zeros(len(O), bool); s[ok] = np.einsum('ij,ij->i', G['FN'][p[ok]], U[ok]) > 0
    a = ok & (p < G['np2'])
    if a.any(): j = p[a] // 2; X = O[a] + U[a] * h['tfar'][a][:, None]; o, u, v, x, y, w_, h_ = [G['PL'][k][j] for k in range(7)]; d = X - o; s_ = np.clip(np.einsum('ij,ij->i', d, u) / np.einsum('ij,ij->i', u, u), 0, 1); t_ = np.clip(np.einsum('ij,ij->i', d, v) / np.einsum('ij,ij->i', v, v), 0, 1); R[a] = G['IM'][np.clip(y + t_ * h_, 0, LADO - 1).astype(int), np.clip(x + s_ * w_, 0, LADO - 1).astype(int)] * G['AL'][p[a]]
    b = ok & ~a
    if b.any(): n = G['FN'][p[b]]; n = np.where((np.einsum('ij,ij->i', n, U[b]) > 0)[:, None], -n, n); R[b] = aire(O[b] + U[b] * h['tfar'][b][:, None] + n * .12, n) * G['AL'][p[b]]
    return R, h['tfar'], s
def junta(a):
    P, N, sem, nr = a; r = np.random.default_rng(sem); n = len(P); T = np.where(np.abs(N[:, 1:2]) > .9, [[1., 0, 0]], [[0., 1, 0]]); T = np.cross(T, N); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-6); B = np.cross(N, T); g = r.random((n, 2)); S = velas(P, N, sem)[0]; Q = np.zeros((n, 3), np.float32)
    for k in range(nr): u = (g[:, 0] + (k + .5) / nr) % 1; v = (g[:, 1] + k * .6180339887) % 1; ra = np.sqrt(u)[:, None]; f = (v * 2 * np.pi)[:, None]; Q += mira(P + N * .008, T * (ra * np.cos(f)) + B * (ra * np.sin(f)) + N * np.sqrt(np.maximum(0, 1 - ra * ra)))[0]
    return np.nan_to_num(S + Q / max(nr, 1))
def esfera(a):
    P, _N, sem, nr = a; A, D = velas(P, np.zeros_like(P), sem, True); g = np.random.default_rng(sem).random((len(P), 2)); cerca = np.zeros(len(P)); A2 = np.zeros_like(A); D2 = np.zeros_like(D)
    for k in range(nr): z = 1 - 2 * ((g[:, 0] + (k + .5) / nr) % 1); f = ((g[:, 1] + k * .6180339887) % 1) * 2 * np.pi; s = np.sqrt(np.maximum(0, 1 - z * z)); U = np.stack([s * np.cos(f), z, s * np.sin(f)], 1); L, t, _ = mira(P, U); cerca += t < .09; A2 += L; D2 += U * L.mean(1)[:, None]
    return np.concatenate([A + A2 / max(nr, 1), D + D2 / max(nr, 1), (cerca / max(nr, 1))[:, None]], 1)
def corre(fn, P, N, nr, que):
    t = time.time(); L = 12000
    with Pool(os.cpu_count(), inicia) as p: R = p.map(fn, [(P[i:i + L], N[i:i + L], i, nr) for i in range(0, len(P), L)], chunksize=1)
    print(f'{que}: {len(P)/1e3:.0f} mil puntos, {time.time()-t:.0f} s', flush=True); return np.concatenate(R)

def main():
    propias, cosas, mallas = lee(); J = json.load(open(os.path.join(AQUI, 'planos.json'))); os.makedirs(SALE, exist_ok=True); G['VEL'] = ej(np.array(J['velas']))
    ALB = {'cal_interior': (.44, .39, .30), 'ladrillo_piso': (.085, .042, .026)}; FOTO = {'madera': (.105, .043, .018), 'cana': (.34, .235, .16), 'arpillera': (.30, .22, .115), 'tela': (.30, .22, .115)}; GAN = {'madera': 1.9, 'cana': 1., 'arpillera': 1.6, 'tela': 2.4}
    # planos: se acomodan en la imagen
    PL = [(m, ej(np.array([o]))[0], ej(np.array([u]))[0], ej(np.array([v]))[0]) for m, o, u, v in J['planos']]; den = .0165
    while True:
        T = [(max(2, math.ceil(np.linalg.norm(u) / den)), max(2, math.ceil(np.linalg.norm(v) / den))) for _, _, u, v in PL]; x = y = alto = 0; pos = [None] * len(PL)
        for i in sorted(range(len(PL)), key=lambda i: -T[i][1]):
            w, h = T[i]
            if x + w + 4 > LADO: y += alto; x = alto = 0
            pos[i] = (x + 2, y + 2); x += w + 4; alto = max(alto, h + 4)
        if y + alto <= LADO and max(t[0] for t in T) + 4 <= LADO: break
        den *= 1.03
    print(f'paredes y piso a {den*100:.1f} cm por pixel'); V, F, AL, b = [], [], [], 0; pp, pn, pj = [], [], []
    for (m, o, u, v), (w, h), (x, y) in zip(PL, T, pos):
        V.append(np.array([o, o + u, o + u + v, o + v])); F += [(b, b + 1, b + 2), (b, b + 2, b + 3)]; b += 4; AL += [ALB[m]] * 2; n = np.cross(u, v); n /= np.linalg.norm(n); X, Y = np.meshgrid(np.arange(-1, w + 1), np.arange(-1, h + 1)); pp.append(o + np.clip((X.ravel()[:, None] + .5) / w, .002, .998) * u + np.clip((Y.ravel()[:, None] + .5) / h, .002, .998) * v); pn.append(np.tile(n, (X.size, 1))); pj.append(np.stack([Y.ravel() + y, X.ravel() + x], 1))
    F = [np.array(F)]; AL = [np.array(AL)]; G['np2'] = len(F[0]); G['PL'] = [np.array(k) for k in zip(*[(o, u, v, x, y, w, h) for (_, o, u, v), (w, h), (x, y) in zip(PL, T, pos)])]
    for nm, d in propias.items():
        if nm.startswith('cerrada'): continue
        m = nm.split('__')[1]; V.append(ej(d['co'])); F.append(d['vi'][d['t']] + b); b += len(d['co']); AL.append(np.clip(d['c'][d['t']].mean(1) * GAN.get(m, 1) * (np.array(FOTO[m]) if m in FOTO else 1), 0, .85))
    for n, M, t in cosas: d = mallas['pz__' + n]; V.append(ej(d['co'] @ M[:3, :3].T + M[:3, 3])); F.append(d['vi'][d['t']] + b); b += len(d['co']); AL.append(np.clip(d['al'][d['mi']] * t, 0, .85))
    # la cascara de afuera, para que las velas no se escapen por las paredes
    ca = lambda q: q; V, F, AL = np.concatenate(V), np.concatenate(F), np.concatenate(AL); FN = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); FN /= np.maximum(np.linalg.norm(FN, axis=1), 1e-12)[:, None]; G.update(V=V, F=F, AL=AL, FN=FN); print(len(F), 'caras en la escena')
    lo, hi = np.array([-75 - 7.42, .05, -20 - 8.34]), np.array([-75 + .35, 5.6, -20 + .35]); n = np.ceil((hi - lo) / .25).astype(int) + 1; p = (hi - lo) / (n - 1); I = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing='ij'), -1).reshape(-1, 3); QA = lo + I * p; G.update(o=lo, p=p, n=n, AA=np.zeros((*n, 3)), AD=np.zeros((*n, 3)), IM=np.zeros((LADO, LADO, 3), np.float32)); PP, PN, PJ = map(np.concatenate, (pp, pn, pj))
    def guarda_aire(S):
        S = S.reshape(*n, 7); mal = S[..., 6] > .42; A, D = S[..., :3].copy(), S[..., 3:6].copy()
        for _ in range(6):                                           # los puntos que cayeron adentro de un mueble toman lo de sus vecinos
            if not mal.any(): break
            sA, sD, w = np.zeros_like(A), np.zeros_like(D), np.zeros(n)
            for eje in range(3):
                for s in (-1, 1): ok = np.roll(~mal, s, eje); q = [slice(None)] * 3; q[eje] = 0 if s == 1 else -1; ok[tuple(q)] = False; sA += np.roll(A, s, eje) * ok[..., None]; sD += np.roll(D, s, eje) * ok[..., None]; w += ok
            lle = mal & (w > 0); A[lle] = sA[lle] / w[lle][:, None]; D[lle] = sD[lle] / w[lle][:, None]; mal &= ~lle
        G['AA'], G['AD'] = A, D
    for vez, nr in enumerate((0, 24, 40, RAYOS)):
        R = corre(junta, PP, PN, nr, f'paredes, vuelta {vez}'); S = corre(esfera, QA, QA, max(nr, 12) if vez < 3 else 220, f'aire, vuelta {vez}'); IM = np.zeros((LADO, LADO, 3), np.float32); IM[PJ[:, 0], PJ[:, 1]] = R; G['IM'] = IM; guarda_aire(S)
    top = float(np.percentile(R, 99.7)) * 1.1; IM = np.sqrt(np.clip(G['IM'] / top, 0, 1)); Image.fromarray((IM * 255 + .5).astype(np.uint8)).save(os.path.join(SALE, 'luz.webp'), quality=92, method=6)
    ta = float(np.percentile(G['AA'], 99.8)) * 1.1; A8 = np.sqrt(np.clip(G['AA'] / ta, 0, 1)); D8 = np.clip(2 * G['AD'] / np.maximum(G['AA'].mean(-1, keepdims=True), 1e-6) * .25 + .5, 0, 1); q = np.concatenate([A8, np.ones((*n, 1)), D8, np.ones((*n, 1))], -1).transpose(2, 1, 0, 3); (q[..., :4] * 255 + .5).astype(np.uint8).tofile(os.path.join(SALE, 'aire.bin')); open(os.path.join(SALE, 'aire.bin'), 'ab').write((q[..., 4:] * 255 + .5).astype(np.uint8).tobytes())
    # lo hecho aca: un archivo binario chico, con posicion, normal, uv, tinte y luz por vertice
    buf, cab = [], []; off = 0
    def mete(a): nonlocal off; z = a.tobytes(); z += b'\0' * (-len(z) % 4); buf.append(z); r = off; off += len(z); return r
    luzV = {}
    for nm, d in propias.items():
        P, Nn, U, C = ej(d['co'])[d['vi']], ej(d['no']), d['uv'], d['c']; todo = np.concatenate([np.round(P * 5000), np.round(Nn * 60), np.round(U * 2000), np.round(C * 400)], 1).astype(np.int64); _, idx, inv = np.unique(todo, axis=0, return_index=True, return_inverse=True); luzV[nm] = (P[idx], Nn[idx], U[idx], C[idx], inv.ravel()[d['t']])
    den_ = [k for k in luzV if k.split('__')[0] in ('adentro', 'abierta')]; X = np.concatenate([luzV[k][0] for k in den_]); Y = np.concatenate([luzV[k][1] for k in den_]); Y = Y / np.maximum(np.linalg.norm(Y, axis=1), 1e-6)[:, None]; L, L2 = corre(junta, X, Y, RAYOS, 'vertices'), corre(junta, X, -Y, RAYOS, 'vertices, del otro lado'); L = np.where(L.sum(1, keepdims=True) > L2.sum(1, keepdims=True), L, L2);    # telas y piezas dadas vuelta: vale el lado que recibe luz
    tv = float(np.percentile(L, 99.7)) * 1.1; j = 0; lu = {}
    for k in den_: m_ = len(luzV[k][0]); lu[k] = L[j:j + m_]; j += m_
    for nm, (P, Nn, U, C, t) in sorted(luzV.items()):
        a, z = P.min(0), P.max(0); e = np.maximum(z - a, 1e-6); um = np.floor(U.min(0)); us = float(np.ceil((U - um).max())) or 1.; ct = float(C.max()); r = dict(n=nm, nv=len(P), ni=int(t.size), min=a.round(5).tolist(), esc=e.round(6).tolist(), uv=[*um.tolist(), us], ct=round(ct, 5))
        r['p'] = mete(np.concatenate([np.round((P - a) / e * 65535), np.zeros((len(P), 1))], 1).astype(np.uint16)); r['no'] = mete(np.concatenate([np.round(np.clip(Nn, -1, 1) * 127), np.zeros((len(P), 1))], 1).astype(np.int8)); r['u'] = mete(np.round((U - um) / us * 65535).astype(np.uint16)); r['c'] = mete(np.concatenate([np.round(np.sqrt(C / ct) * 255), np.full((len(P), 1), 255)], 1).astype(np.uint8))
        if nm in lu: r['l'] = mete(np.concatenate([np.round(np.sqrt(np.clip(lu[nm] / tv, 0, 1)) * 255), np.full((len(P), 1), 255)], 1).astype(np.uint8))
        r['i'] = mete(t.astype(np.uint32 if len(P) > 65535 else np.uint16)); cab.append(r)
    open(os.path.join(SALE, 'mallas.bin'), 'wb').write(b''.join(buf)); planos = [dict(m=m, o=o.round(4).tolist(), u=u.round(4).tolist(), v=v.round(4).tolist(), r=[round(c / LADO, 6) for c in (x, y, w, h)]) for (m, o, u, v), (w, h), (x, y) in zip(PL, T, pos)]
    json.dump(dict(mallas=cab, planos=planos, velas=G['VEL'].round(4).tolist(), top=[top, ta, tv], aire=dict(o=lo.tolist(), t=(hi - lo).tolist(), n=n.tolist()), cosas=[[k, [round(float(z), 5) for z in M.T.ravel()], np.array(t).round(3).tolist()] for k, M, t in cosas]), open(os.path.join(SALE, 'pulperia.json'), 'w'), separators=(',', ':')); print('top', top, ta, tv, {f: os.path.getsize(os.path.join(SALE, f)) // 1024 for f in os.listdir(SALE)})
if __name__ == '__main__': main()
