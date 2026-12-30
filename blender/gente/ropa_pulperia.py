# La ropa de los parroquianos: el poncho simulado de nuevo sobre cada uno ya sentado o acodado, y las camisas enteras de los que estan sin poncho.
# (El poncho de los que caminan se simulo de pie: sentado deja los hombros al aire y atraviesa las piernas.)
#   node posturas.mjs /tmp/posturas.json hombre:Naipes paisano:Naipes paisano:Acodado hombre:Escucha negro:Naipes
#   python ropa_pulperia.py /tmp/posturas.json salida.npz [hombre:Naipes]     con el tercero hace una sola: asi se corren varias a la vez
# Necesita la rama fuentes-pesadas en /home/claude/gente (solo hombre.blend, paisano.blend y negro.blend). No usa MPFB.
import bpy, sys, json, math, re, os, numpy as np, time
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
G = '/home/claude/gente/'; POS = json.load(open(sys.argv[1])); SALE = {}; T0 = time.time()
AQUI = os.path.dirname(os.path.abspath(__file__))
# las herramientas de base.py que hacen falta, sin prender MPFB
src = open(os.path.join(AQUI, 'base.py')).read(); i = src.index('def malla('); exec('G = %r\n' % G + src[i:src.index('def tex_poncho(')] + src[src.index('def pano_plano('):src.index('def mat_png(')] + src[src.index('def flecos('):src.index('def recorta(')])
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); CI = C.inverted()  # de los ejes del .glb a los de Blender
def piel_de(d): return {h: C @ Matrix([v[k::4] for k in range(4)]) @ CI for h, v in d.items()}   # matriz de cada hueso respecto del reposo
def pesos(o, HUE):
    nom = {g.index: g.name for g in o.vertex_groups}; L = []
    for v in o.data.vertices:
        d = dict(sorted({nom[g.group]: g.weight for g in v.groups if nom.get(g.group) in HUE and g.weight > 0}.items(), key=lambda x: -x[1])[:4]) or {'spine_02': 1.}; s = sum(d.values()); L.append({k: w / s for k, w in d.items()})
    return L
def mezcla(S, w):
    M = Matrix.Diagonal((0, 0, 0, 0))
    for h, x in w.items(): M += S[h] * x
    return M
def suaviza(o, W, HUE, n):
    ix = {h: i for i, h in enumerate(HUE)}; M = np.zeros((len(W), len(HUE)))
    for i, d in enumerate(W):
        for h, x in d.items(): M[i, ix[h]] = x
    E = np.array([e.vertices[:] for e in o.data.edges]); g = np.zeros(len(W)); np.add.at(g, E[:, 0], 1); np.add.at(g, E[:, 1], 1)
    for _ in range(n): S = np.zeros_like(M); np.add.at(S, E[:, 0], M[E[:, 1]]); np.add.at(S, E[:, 1], M[E[:, 0]]); M = M * .4 + .6 * S / np.maximum(g, 1)[:, None]
    R = []
    for f in M: j = np.argsort(-f)[:4]; s = f[j].sum(); R.append({HUE[k]: f[k] / s for k in j if f[k] > .005})
    return R
def guarda(nom, o, W, HUE):  # en reposo, en ejes del .glb, listo para colgarlo del esqueleto
    me = o.data; me.calc_loop_triangles(); uv = me.uv_layers.active.data; V = np.array([(CI @ v.co)[:] for v in me.vertices]); N = np.array([(CI.to_3x3() @ v.normal)[:] for v in me.vertices]); t = np.array([l.vertices[:] for l in me.loop_triangles]); lo = np.array([l.loops[:] for l in me.loop_triangles]); U = np.array([d.uv[:] for d in uv])
    c = np.concatenate([t.reshape(-1, 1).astype(float), np.round(U[lo.reshape(-1)], 5)], 1); u, inv = np.unique(c, axis=0, return_inverse=True); k = u[:, 0].astype(int); J = np.zeros((len(k), 4), int); P = np.zeros((len(k), 4))
    for i, q in enumerate(k):
        for e, (h, x) in enumerate(W[q].items()): J[i, e] = HUE.index(h); P[i, e] = x
    SALE.update({nom + '|p': V[k].astype('f4'), nom + '|n': N[k].astype('f4'), nom + '|u': np.stack([u[:, 1], 1 - u[:, 2]], 1).astype('f4'), nom + '|j': J.astype('u1'), nom + '|w': P.astype('f4'), nom + '|i': inv.reshape(-1).astype('u4')}); print('>>', nom, len(k), 'vertices', len(t), 'triangulos', round(time.time() - T0), 's', flush=True)

def persona(quien, posturas):
    bpy.ops.wm.open_mainfile(filepath=G + quien + '.blend'); sc = bpy.context.scene; O = {o.name: o for o in bpy.data.objects}; r = next(o for o in O.values() if o.type == 'ARMATURE'); HUE = [b.name for b in r.data.bones]; DM = {n: r.pose.bones[n].matrix @ r.data.bones[n].matrix_local.inverted() for n in HUE}; SALE['huesos'] = np.array(HUE)
    cho, cam, aba = O['cuerpo_choque'], O['camisa'], O['abajo']; cu = r.data.bones['neck_01'].head_local.copy()
    for o in list(O.values()):
        if o not in (r, cho, cam, aba): bpy.data.objects.remove(o)
    B = {}
    for o in (cho, cam, aba):  # al reposo del esqueleto
        o.hide_viewport = False; o.hide_set(False); [o.modifiers.remove(m) for m in list(o.modifiers)]; W = pesos(o, HUE); mw = o.matrix_world.copy()
        for v, w in zip(o.data.vertices, W): v.co = mezcla(DM, w).inverted_safe() @ (mw @ v.co)
        o.parent = None; o.matrix_world = Matrix.Identity(4); B[o.name] = (np.array([v.co[:] for v in o.data.vertices]), W)
    for p in r.pose.bones: p.matrix_basis = Matrix.Identity(4)
    # la camisa entera, para el que esta sin poncho
    k = cam.copy(); k.data = cam.data.copy(); sc.collection.objects.link(k); Wk = B['camisa'][1]; m = k.modifiers.new('a', 'SMOOTH'); m.factor = .5; m.iterations = 3; aplica(k); guarda('camisa_' + quien, k, Wk, HUE); bpy.data.objects.remove(k)
    for pos in posturas:
        SEC = [piel_de(d) for d in POS[f'{quien}:{pos}']]; objs = []
        for o in (cho, cam, aba):  # el cuerpo se mueve por claves de forma: una por cuadro
            q = o.copy(); q.data = o.data.copy(); q.name = 'mueve_' + o.name; sc.collection.objects.link(q); P0, W = B[o.name]; H4 = np.c_[P0, np.ones(len(P0))]; ix = {h: i for i, h in enumerate(HUE)}; Wm = np.zeros((len(P0), len(HUE)))
            for i, d in enumerate(W):
                for h, x in d.items(): Wm[i, ix[h]] = x
            q.shape_key_add(name='base'); ks = []
            for f in range(0, len(SEC), 2):
                S = np.array([np.array(SEC[f][h]) for h in HUE]); X = np.einsum('ij,jkl,il->ik', Wm, S, H4)[:, :3]
                if f == 0: q.data.shape_keys.key_blocks[0].data.foreach_set('co', X.ravel()); q.data.vertices.foreach_set('co', X.ravel()); continue
                s = q.shape_key_add(name=f'k{f}'); s.data.foreach_set('co', X.ravel()); ks.append((f, s))
            for f, s in ks:
                for g_, v_ in ((f - 2, 0.), (f, 1.), (f + 2, 0. if f < ks[-1][0] else 1.)): s.value = v_; s.keyframe_insert('value', frame=14 + g_)
            solido(q, .005 if o is cho else .004); objs.append(q); o.hide_viewport = True
        S0 = SEC[0]; ce = S0['neck_01'] @ cu; an, la, he = {'Acodado': (1.06, 1.45, .36)}.get(pos, (1.02, 1.42, .36))
        po = pano_plano('poncho', an, la, .0165, he); po.location = (ce.x, ce.y - .02, ce.z + .045)
        if pos != 'Acodado':  # el asiento
            me = bpy.data.meshes.new('asiento'); z = {'Escucha': .45, 'Naipes': .45}[pos] - .01; n = 20; me.from_pydata([(0, .02, z)] + [(.20 * math.cos(6.2832 * i / n), .02 + .20 * math.sin(6.2832 * i / n), z) for i in range(n)], [], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]); a = bpy.data.objects.new('asiento', me); sc.collection.objects.link(a); solido(a, .004); objs.append(a)
        bpy.context.view_layer.update(); po = simula_pano(po, 96, doblez=.6, masa=.4); print('>> tela', quien, pos, len(po.data.vertices), round(time.time() - T0), 's', flush=True)
        # cada punto del poncho copia los huesos del cuerpo que tiene debajo, sin manos ni piernas de mas
        sc.frame_set(97); F = piel_de(POS[f'{quien}:{pos}'][-1]) ; P0, Wc = B['cuerpo_choque']; Pc = [mezcla(F, w) @ Vector(p) for p, w in zip(P0, Wc)]; kd = KDTree(len(Pc)); [kd.insert(p, i) for i, p in enumerate(Pc)]; kd.balance(); W = []
        for v in po.data.vertices:
            d = {}
            for co, j, l in kd.find_n(po.matrix_world @ v.co, 6):
                for h, x in Wc[j].items():
                    b = h.split('_')[0]; s = h[-2:]; h2 = 'lowerarm' + s if b in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb') else 'calf' + s if b in ('foot', 'ball') else h; d[h2] = d.get(h2, 0) + x / (l + .01)
            for s in ('_l', '_r'):
                for h, a_, k_ in (('lowerarm', 'upperarm', .6), ('calf', 'thigh', .8)):
                    if h + s in d: x = d[h + s] * k_; d[h + s] -= x; d[a_ + s] = d.get(a_ + s, 0) + x
            t = sum(d.values()); W.append({h: x / t for h, x in d.items()})
        W = suaviza(po, W, HUE, 25); fl = flecos(po, .05); kp = KDTree(len(W)); [kp.insert(po.matrix_world @ v.co, v.index) for v in po.data.vertices]; kp.balance(); Wf = [W[kp.find(fl.matrix_world @ v.co)[1]] for v in fl.data.vertices]
        mo = po.modifiers.new('s', 'SMOOTH'); mo.factor = .5; mo.iterations = 3; aplica(po)
        for o, w_, nom in ((po, W, 'poncho'), (fl, Wf, 'flecos')):
            mw = o.matrix_world.copy()
            for v, w in zip(o.data.vertices, w_): v.co = mezcla(F, w).inverted_safe() @ (mw @ v.co)
            o.matrix_world = Matrix.Identity(4); o.data.update(); guarda(f'{nom}_{quien}_{pos}', o, w_, HUE)
        for o in objs + [po, fl]: bpy.data.objects.remove(o)
Q = {}
for k in sys.argv[3:] or POS: a, b = k.split(':'); Q.setdefault(a, []).append(b)
for a, b in Q.items(): persona(a, b)
np.savez_compressed(sys.argv[2], **SALE)
