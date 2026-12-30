# De la persona simulada (.blend) al .glb de tiempo real: esqueleto, version de cerca, version de lejos en una sola textura y animaciones.
exec(open('/home/claude/gente/base.py').read())
import time, json; from PIL import Image; from mathutils.kdtree import KDTree
T0 = time.time(); QUIEN = sys.argv[-1]; O = G + 'sale/'; os.makedirs(O, exist_ok=True)
def tic(x): print('>>', x, round(time.time() - T0, 1), flush=True)
bpy.ops.wm.open_mainfile(filepath=G + QUIEN + '.blend'); sc = bpy.context.scene
CF = json.loads(sc['tipo']) if 'tipo' in sc else dict(mujer=QUIEN == 'mujer', tono=(.88, .74, .62) if QUIEN == 'mujer' else (.86, .70, .58), nrm=.32 if QUIEN == 'mujer' else .7, tpelo=(.075, .05, .035) if QUIEN == 'mujer' else (.10, .07, .05), descalzo=False, pelo='short04', viejo=True); H_ = not CF['mujer']; NUEVO = not CF.get('viejo')
r = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); r.hide_viewport = False
HUE = [b.name for b in r.data.bones]; DM = {n: r.pose.bones[n].matrix @ r.data.bones[n].matrix_local.inverted() for n in HUE}; NZ = r.data.bones['neck_01'].head_local.z
MS = [o for o in bpy.data.objects if o.type == 'MESH']; cho = next(o for o in MS if o.name == 'cuerpo_choque'); MS.remove(cho); SACO = any(o.name == 'saco' for o in MS); NMANTO = 'saco' if SACO else next(o.name for o in MS if o.name in ('poncho_sim', 'rebozo_sim'))
# ---- materiales simples: color + relieve ----
def color_png(img, tinte, gris=False, lado=1024, nombre='x', opaco=False):
    im = Image.open(bpy.path.abspath(img.filepath)); a = np.asarray(im.convert('RGBA').resize((lado, lado), 1)).astype(float) / 255; al = a[..., 3].copy(); c = np.where(a[..., :3] <= .04045, a[..., :3] / 12.92, ((a[..., :3] + .055) / 1.055) ** 2.4)
    if gris: c = np.repeat((c @ [.2126, .7152, .0722])[..., None], 3, 2)
    c = np.clip(c * np.array(tinte), 0, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); alfa = al.min() < .9 and not opaco
    q = O + QUIEN + '_' + nombre + ('.png' if alfa else '.jpg'); Image.fromarray((np.dstack([c, al]) * 255 + .5).astype('uint8')[..., :4 if alfa else 3]).save(q, **({} if alfa else dict(quality=90))); return q, alfa
def simple(nom, col, nor=None, k=1, rough=.9, esc=1, alfa=False):
    m, t, b = mat(nom); i = t.nodes.new('ShaderNodeTexImage'); i.image = imagen(col); t.links.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    if alfa: t.links.new(i.outputs[1], b.inputs['Alpha'])
    if nor:
        n = t.nodes.new('ShaderNodeTexImage'); n.image = imagen(nor, True); q = t.nodes.new('ShaderNodeNormalMap'); q.inputs[0].default_value = k; t.links.new(n.outputs[0], q.inputs[1]); t.links.new(q.outputs[0], b.inputs['Normal'])
        if esc != 1: c = t.nodes.new('ShaderNodeUVMap'); p = t.nodes.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = (esc, esc, 1); t.links.new(c.outputs[0], p.inputs[0]); t.links.new(p.outputs[0], n.inputs[0])
    return m
def tx(o, i=0): return [n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'][i]
mini = lambda i, l=1024: (lambda q: (Image.open(bpy.path.abspath(i.filepath)).convert('RGB').resize((l, l), 1).save(q, quality=88), q)[1])(O + 'n_' + os.path.basename(i.filepath).rsplit('.', 1)[0] + '.jpg')
MAT = {}; W = {}
def pesos_de(o):
    L = []
    nom = {g.index: g.name for g in o.vertex_groups}
    for v in o.data.vertices: L.append({nom[g.group]: g.weight for g in v.groups if nom.get(g.group) in HUE and g.weight > 0})
    return L
Wc = pesos_de(cho); kd = KDTree(len(cho.data.vertices))
for i, v in enumerate(cho.data.vertices): kd.insert(cho.matrix_world @ v.co, i)
kd.balance()
def pesos_cerca(o, vueltas):
    n = len(o.data.vertices); M = np.zeros((n, len(HUE))); ix = {h: i for i, h in enumerate(HUE)}
    for v in o.data.vertices:
        for co, j, d in kd.find_n(o.matrix_world @ v.co, 6):
            for h, w in Wc[j].items(): M[v.index, ix[h]] += w / (d + .01)
    for h, i in ix.items():  # el poncho no sigue dedos ni tobillos
        p = 'hand' if h.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb') else None
        if h[:4] in ('foot', 'ball'): M[:, ix['calf' + h[-2:]]] += M[:, i]; M[:, i] = 0
        if p or h[:4] == 'hand': M[:, ix['lowerarm' + h[-2:]]] += M[:, i]; M[:, i] = 0
    codo = {l: (DM['lowerarm' + l] @ r.data.bones['lowerarm' + l].head_local).z for l in ('_l', '_r')}
    for v in o.data.vertices:
        z = (o.matrix_world @ v.co).z
        for l in ('_l', '_r'):
            i, u = ix['lowerarm' + l], ix['upperarm' + l]; c = M[v.index, i]; M[v.index, i] = 0; M[v.index, u] += c; k = min(1, max(0, (codo[l] + .12 - z) / .22)); c = M[v.index, u] * k * .75; M[v.index, u] -= c; M[v.index, ix['spine_01']] += c
    for h in ('thigh', 'calf'):  # y acompaña a la pierna solo a medias
        for l in ('_l', '_r'): c = M[:, ix[h + l]] * .62; M[:, ix[h + l]] -= c; M[:, ix['pelvis']] += c
    M /= M.sum(1, keepdims=True); E = np.array([e.vertices[:] for e in o.data.edges]); g = np.zeros(n); np.add.at(g, E[:, 0], 1); np.add.at(g, E[:, 1], 1)
    for _ in range(vueltas):
        S = np.zeros_like(M); np.add.at(S, E[:, 0], M[E[:, 1]]); np.add.at(S, E[:, 1], M[E[:, 0]]); M = M * .4 + .6 * S / np.maximum(g, 1)[:, None]
    return [{HUE[j]: M[i, j] for j in np.argsort(-M[i])[:4] if M[i, j] > .01} for i in range(n)]
from mathutils.bvhtree import BVHTree
_dg = bpy.context.evaluated_depsgraph_get(); _m = next(o for o in MS if o.name == NMANTO); CUB = BVHTree.FromObject(_m, _dg); CUBm = _m.matrix_world.inverted()
ABA = None if H_ else (lambda q: (BVHTree.FromObject(q, _dg), q.matrix_world.inverted()))(next(o for o in MS if o.name == 'abajo'))
def bajo_pollera(p, n): return ABA is not None and p.z < DM['pelvis'].translation.z * 0 + r.pose.bones['spine_01'].head.z + .03 and ABA[0].ray_cast(ABA[1] @ p - n * .01, n, .07)[0] is not None
def tapada(p, n):  # hay manto pegado por fuera?
    h = [CUB.ray_cast(CUBm @ p - n * .01, (n + Vector(d)).normalized(), .055)[0] is not None for d in ((0, 0, 0), (.4, 0, 0), (-.4, 0, 0), (0, .4, 0), (0, -.4, 0), (0, 0, .4), (0, 0, -.4))]; return all(h)
L0 = []; dec = dict(botas=.34 if H_ else .12, camisa=.35 if H_ else .5, abajo=(.45 if NUEVO else .7) if H_ else .5, sim=.65)
CABEZA = ('sombrero', 'cinta', 'hebilla', 'panuelo', 'ojo', 'ceja', 'pest', 'pelo', 'patillas'); TORSO = ('chaleco', 'chaleco2', 'botones', 'botones_saco', 'chorrera', 'corbatin', 'cuello')
por = {}
for o in sorted(MS, key=lambda o: o.name == 'flecos'):
    n = o.name
    for m in list(o.modifiers):
        if m.type in ('COLLISION', 'SUBSURF', 'SOLIDIFY'): o.modifiers.remove(m)
    aplica(o); cubre = {v.index for v in o.data.vertices if ((o.matrix_world @ v.co).z > NZ * (.5 if SACO else .82 if H_ else .52) and tapada(o.matrix_world @ v.co, v.normal)) or bajo_pollera(o.matrix_world @ v.co, v.normal)} if n == 'camisa' else set()
    if cubre:  # se saca solo lo que esta bien adentro: si se corta justo en el borde del manto, asoma un serrucho
        V_ = {}
        for e in o.data.edges: a_, b_ = e.vertices; V_.setdefault(a_, []).append(b_); V_.setdefault(b_, []).append(a_)
        for _ in range(3): cubre = {v for v in cubre if all(q in cubre for q in V_.get(v, []))}
    if n in ('camisa', 'abajo') and not SACO:  # lo que queda debajo del manto se mete unos milimetros
        for v, d in [(v, v.normal * (.007 if H_ else .016)) for v in o.data.vertices if CUB.ray_cast(CUBm @ v.co - v.normal * .01, v.normal, .09)[0] is not None]: v.co -= d
    if 'Human.001' in n or n == 'fijo_piel': k = 'piel'; m = simple('piel', color_png(tx(o), CF['tono'], lado=1024 if NUEVO else 2048, nombre='piel')[0], mini(tx(o, 1), 1024 if NUEVO else 2048), CF['nrm'], .52)
    elif 'eyebrow' in n or n == 'fijo_ceja': k = 'ceja'; m = simple('pelo_ceja', *[(c, None, 1, .8, 1, a) for c, a in [color_png(tx(o), (.6, .5, .4), True, 512, 'ceja')]][0])
    elif 'eyelash' in n or n == 'fijo_pest': k = 'pest'; m = simple('pelo_pest', *[(c, None, 1, .8, 1, a) for c, a in [color_png(tx(o), (.3, .3, .3), True, 512, 'pest')]][0])
    elif 'high-poly' in n or n == 'fijo_ojo': k = 'ojo'; m = simple('ojo', color_png(tx(o), (.9, .9, .9), lado=512, nombre='ojo')[0], rough=.12)
    elif n == 'fijo_pelo' and CF['pelo'] == 'afro01' and len(o.data.materials) and o.data.materials[0].name.startswith('mota'): k = 'pelo'; m = simple('mota', color_png(tx(o), (1, 1, 1), lado=256, nombre='mota')[0], mini(tx(o, 1), 256), 2, 1, 5)
    elif n == 'fijo_pelo': k = 'pelo'; c, a = color_png(tx(o), [x * 2.2 for x in CF['tpelo']], True, 512, 'pelo', opaco='braid' in CF['pelo']); m = simple('pelo', c, None, 1, .8, 1, a)
    elif n in CABEZA + TORSO:
        k = n; im_ = [q.image for q in o.data.materials[0].node_tree.nodes if q.type == 'TEX_IMAGE'] if o.data.materials[0].use_nodes else []; bs_ = next(q for q in o.data.materials[0].node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); ro_ = bs_.inputs['Roughness'].default_value; bn = o.data.materials[0].name.split('.')[0] + '_' + n; m = simple(n, color_png(im_[0], (1, 1, 1), lado=256, nombre=n)[0], mini(im_[1], 256) if len(im_) > 1 else None, .7, ro_, 4 if n in ('panuelo', 'patillas') else 1) if im_ else mat(n)[0]
        if not im_: next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = bs_.inputs['Base Color'].default_value; next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED').inputs['Roughness'].default_value = .35
    elif n == 'saco': k = 'sim'; m = simple('manto', color_png(tx(o), (1, 1, 1), lado=512, nombre='manto')[0], mini(tx(o, 1), 512), 1, .92, 1)
    elif 'short04' in n or 'braid' in n: k = 'pelo'; c, a = color_png(tx(o), [x * 2.2 for x in ((.10, .07, .05) if H_ else (.075, .05, .035))], True, 1024, 'pelo') if H_ else color_png(tx(o), [x * 2.2 for x in (.075, .05, .035)], True, 1024, 'pelo', opaco=True); m = simple('pelo', c, None if H_ else mini(tx(o, 2)), 1, .55, 1, a)
    elif n in ('poncho_sim', 'rebozo_sim'): k = 'sim'; m = simple('manto', color_png(tx(o), (1, 1, 1), lado=1024, nombre='manto')[0], mini(tx(o, 1), 512), 1.2, .92, 7)
    elif n == 'flecos': k = 'flecos'; m = MAT['sim']
    else: k = n; m = simple(n, color_png(tx(o), (1, 1, 1), lado=(512 if NUEVO else 1024) if n != 'cinta' else 64, nombre=n)[0], mini(tx(o, 1), 512) if n != 'cinta' else None, 1.2, .55 if n in ('botas', 'cinta') else .93)
    MAT[k] = m; o.data.materials.clear(); o.data.materials.append(m)
    if k == 'sim' and SACO: w = pesos_de(o)
    elif k in TORSO:  # lo rigido del pecho sigue al cuerpo que tiene debajo, sin los brazos
        w = []
        for v in o.data.vertices:
            q = {}
            for co, j, d in kd.find_n(o.matrix_world @ v.co, 8):
                for h, x in Wc[j].items():
                    if h.split('_')[0] in ('spine', 'neck', 'clavicle', 'pelvis', 'head'): q[h] = q.get(h, 0) + x / (d + .02)
            w.append(q or {'spine_03': 1.})
    elif k == 'sim': w = pesos_cerca(o, 25); kp = KDTree(len(w)); [kp.insert(o.matrix_world @ v.co, v.index) for v in o.data.vertices]; kp.balance(); wp = w
    elif k == 'flecos': w = [wp[kp.find(o.matrix_world @ v.co)[1]] for v in o.data.vertices]
    elif k in CABEZA: w = [{'head': 1.}] * len(o.data.vertices)
    elif k == 'abajo' and not H_:  # la pollera va con la cadera y acompaña a medias a las piernas
        w = []; z0 = NZ * .62
        for v in o.data.vertices:
            p = o.matrix_world @ v.co; t = min(1, max(0, (z0 - p.z) / z0)) ; s = 1 / (1 + math.exp(-p.x * 14)); w.append({'pelvis': 1 - .62 * t, 'thigh_l': .62 * t * s * .6, 'calf_l': .62 * t * s * .4, 'thigh_r': .62 * t * (1 - s) * .6, 'calf_r': .62 * t * (1 - s) * .4})
    else: w = pesos_de(o)
    for i, d in enumerate(w):
        d = dict(sorted(d.items(), key=lambda x: -x[1])[:4]) or {'spine_02': 1.}; s = sum(d.values()); w[i] = {a: b / s for a, b in d.items()}
    if k == 'botas':  # el forro de adentro: sobra y asoma al achicar
        import bmesh; ej = [(B_['calf' + l], B_['foot' + l], B_['ball' + l]) for l in ('_l', '_r')] if (B_ := {x.name: x.head.copy() for x in r.pose.bones}) else 0
        def eje(p):
            L = []
            for a, b_, c in ej:
                for u, v_ in ((a, b_), (b_ + Vector((0, 0, -.03)), c)): t = min(1, max(0, (p - u).dot(v_ - u) / (v_ - u).length_squared)); L.append(u + (v_ - u) * t)
            return min(L, key=lambda q: (q - p).length)
        T_ = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()); mal = set()
        for f in o.data.polygons:
            c = f.center; d = c - eje(c)
            if f.normal.dot(d) < 0 and T_.ray_cast(c - f.normal * .0004, -f.normal, .012)[0] is not None: mal.add(f.index)
        vm = list(range(len(o.data.vertices))); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); capa = bm.verts.layers.int.new('orig')
        for v in bm.verts: v[capa] = v.index
        bmesh.ops.delete(bm, geom=[bm.faces[i] for i in mal], context='FACES'); bm.verts.ensure_lookup_table(); w = [w[v[capa]] for v in bm.verts]; bm.verts.layers.int.remove(capa); bm.to_mesh(o.data); bm.free(); print('forro', len(mal))
    # deshace la pose: cada vertice vuelve al reposo del esqueleto
    mw = o.matrix_world.copy()
    for v in o.data.vertices:
        M = Matrix.Diagonal((0, 0, 0, 0))
        for h, x in w[v.index].items(): M += DM[h] * x
        v.co = M.inverted_safe() @ (mw @ v.co)
    if o.data.shape_keys: o.shape_key_clear()
    o.parent = None; o.matrix_world = Matrix.Identity(4); o.vertex_groups.clear(); gr = {}
    for i, d in enumerate(w):
        for h, x in d.items():
            if h not in gr: gr[h] = o.vertex_groups.new(name=h)
            gr[h].add([i], x, 'REPLACE')
    if k == 'piel':  # solo la piel que se ve
        import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); ok = ('head', 'neck', 'hand', 'inde', 'midd', 'ring', 'pink', 'thum', 'lowe', 'clav') + (() if H_ and not CF['descalzo'] else ('foot', 'ball', 'calf') if H_ else ('foot', 'ball', 'calf', 'uppe')) + (('spin',) if QUIEN in ('negro', 'senora', 'negra') else ())
        bmesh.ops.delete(bm, geom=[bm.verts[i] for i, d in enumerate(w) if max(d, key=d.get)[:4] not in ok and bm.verts[i].co.z < NZ - (.17 if H_ and QUIEN != 'negro' else .24)], context='VERTS'); bm.to_mesh(o.data); bm.free()
    if cubre:  # la camisa que nunca se ve se saca: asi no puede asomar a traves del manto
        import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.index in cubre for v in f.verts)], context='FACES'); bm.to_mesh(o.data); bm.free(); print('camisa tapada', len(cubre))
    q = {'botas': dec['botas'], 'camisa': dec['camisa'], 'abajo': dec['abajo'], 'sim': dec['sim']}.get(k, .2 if k == 'pelo' and 'braid' in CF['pelo'] else .5 if m.name.startswith('mota') else .4 if k in ('panuelo', 'patillas', 'chaleco', 'chaleco2', 'chorrera', 'corbatin', 'sombrero') and NUEVO else .5 if k == 'ojo' else 1)
    if q < 1: x = o.modifiers.new('d', 'DECIMATE'); x.ratio = q; aplica(o)
    for p in o.data.polygons: p.use_smooth = True
    o.name = o.data.name = k; L0.append(o); por[k] = sum(len(p.vertices) - 2 for p in o.data.polygons)
bpy.data.objects.remove(cho); print('TRI', por, sum(por.values())); tic('cerca')
# ---- version de lejos: todo en una malla y una textura ----
def junta_obj(L, nom):
    C = []
    for o in L: c = o.copy(); c.data = o.data.copy(); sc.collection.objects.link(c); C.append(c)
    for x in bpy.context.selected_objects: x.select_set(False)
    for c in C: c.select_set(True)
    bpy.context.view_layer.objects.active = C[0]; bpy.ops.object.join(); C[0].name = nom; return C[0]
def dobla(o, ida):  # reposo -> pose simulada (ida) y vuelta
    for v, w in zip(o.data.vertices, pesos_de(o)):
        M = Matrix.Diagonal((0, 0, 0, 0)); t = sum(w.values()) or 1
        for h, x in w.items(): M += DM[h] * (x / t)
        v.co = (M if ida else M.inverted_safe()) @ v.co
    o.data.update()
for o in L0: dobla(o, True)
bpy.context.view_layer.update(); _dg = bpy.context.evaluated_depsgraph_get(); _s = next(o for o in L0 if o.name == 'sim'); TAPA = BVHTree.FromObject(_s, _dg)
def pelado(o):  # para la version de lejos: sin nada de lo que queda debajo del manto
    import bmesh
    if o.name not in ('camisa', 'piel', 'abajo'): return o
    c = o.copy(); c.data = o.data.copy(); c.name = 'tmp_' + o.name; sc.collection.objects.link(c); bm = bmesh.new(); bm.from_mesh(c.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if TAPA.ray_cast(f.calc_center_median() - f.normal * .012, f.normal, .10)[0] is not None], context='FACES'); bm.to_mesh(c.data); bm.free(); return c
FU = [pelado(o) for o in L0 if o.name not in ('pest', 'ceja', 'cinta', 'flecos', 'hebilla', 'botones')]
far = junta_obj(FU, 'lejos'); n0 = sum(len(p.vertices) - 2 for p in far.data.polygons)
ma = far.data.attributes.new('_manto', 'FLOAT', 'POINT'); im_ = [i for i, m in enumerate(far.data.materials) if m.name.startswith('manto')]; ib_ = [i for i, m in enumerate(far.data.materials) if m.name.startswith('abajo')]
for p in far.data.polygons:
    if p.material_index in im_:
        for v in p.vertices: ma.data[v].value = 1
    elif p.material_index in ib_:
        for v in p.vertices: ma.data[v].value = -1  # negativo = pollera o pantalon
x = far.modifiers.new('d', 'DECIMATE'); x.ratio = 7500 / n0; aplica(far)
while far.data.uv_layers: far.data.uv_layers.remove(far.data.uv_layers[0])
far.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.2, island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
im = {k: bpy.data.images.new('lejos_' + k, 1024, 1024) for k in 'cn'}; im['n'].colorspace_settings.name = 'Non-Color'; m, t, b = mat('lejos'); far.data.materials.clear(); far.data.materials.append(m)
for p in far.data.polygons: p.material_index = 0
i = t.nodes.new('ShaderNodeTexImage'); t.nodes.active = i; sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.use_denoising = False
for x in bpy.context.selected_objects: x.select_set(False)
for o in L0:  # de lejos se copia de las mismas piezas sin lo tapado
    if o.name not in ('pest', 'camisa', 'piel', 'abajo'): o.select_set(True)
[o.select_set(True) for o in FU]; far.select_set(True); bpy.context.view_layer.objects.active = far; far.hide_render = False
for k, tp in (('c', 'DIFFUSE'), ('n', 'NORMAL')):
    i.image = im[k]; bpy.ops.object.bake(type=tp, pass_filter={'COLOR'} if k == 'c' else set(), use_selected_to_active=True, cage_extrusion=.03, max_ray_distance=.06, margin=6); im[k].filepath_raw = O + QUIEN + '_lejos_' + k + '.png'; im[k].file_format = 'PNG'; im[k].save()
[bpy.data.objects.remove(o) for o in FU if o.name.startswith('tmp_')]
for o in L0 + [far]: dobla(o, False)
t.nodes.remove(i); far.data.materials.clear(); far.data.materials.append(simple('lejos', O + QUIEN + '_lejos_c.png', O + QUIEN + '_lejos_n.png', 1, .9))
mini_ = junta_obj([far], 'puntito'); x = mini_.modifiers.new('d', 'DECIMATE'); x.ratio = .2; aplica(mini_); tic('lejos')
# ---- animaciones ----
for p in r.pose.bones: p.matrix_basis = Matrix.Identity(4)
sc.render.fps = 24
if r.animation_data: r.animation_data_clear()
CL = {1: ['Walk_Loop', 'Walk_Formal_Loop', 'Idle_Loop', 'Idle_Talking_Loop']}
FAROL = {}
if CF.get('corre'): CL[1] += ['Jog_Fwd_Loop', 'Sprint_Loop', 'Jump_Loop']
if CF.get('farol'):  # el brazo que sostiene el farol sale de otra animacion y se le pone al paso comun
    a = carga_clips(2); A = alineacion(a, r); a.hide_viewport = False; pose(a, r, A, 'Idle_Lantern_Loop', 5); LADO = max('lr', key=lambda l: r.pose.bones['hand_' + l].head.z); FAROL = {p.name: p.matrix_basis.to_quaternion() for p in r.pose.bones if p.name.endswith('_' + LADO) and p.name.split('_')[0] in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb')}; CL[1] += ['Walk_Farol', 'Idle_Farol']
    for o in [a] + [o for o in bpy.data.objects if o.parent == a]: bpy.data.objects.remove(o)
DE = {'Walk_Farol': 'Walk_Loop', 'Idle_Farol': 'Idle_Loop'}
BRAZO = {'Walk_Loop': .5, 'Walk_Formal_Loop': .55, 'Idle_Talking_Loop': .05, 'Idle_Loop': .8, 'Idle_Tired_Loop': .4, 'Jog_Fwd_Loop': .6, 'Sprint_Loop': .7, 'Jump_Loop': .5}; REPOSO = None
for o in L0 + [far, mini_]: o.hide_viewport = True
for cual, ns in CL.items():
    antes = set(bpy.data.actions); a = carga_clips(cual); A = alineacion(a, r); a.hide_viewport = False
    for h in [o for o in bpy.data.objects if o.type == 'MESH' and o.parent == a]: bpy.data.objects.remove(h)
    for t_ in a.animation_data.nla_tracks: t_.mute = True
    REPOSO = {}; pose(a, r, A, 'Idle_Loop', 10)  # la misma postura con la que se simulo la tela
    for p in r.pose.bones:
        if p.name.split('_')[0] in ('clavicle', 'upperarm', 'lowerarm', 'hand'): REPOSO[p.name] = p.matrix_basis.to_quaternion()
    MANO = []
    for n in ns:
        ac = next((x for x in bpy.data.actions if x not in antes and x.name.split('.')[0] == DE.get(n, n)), None)
        if not ac: print('FALTA', n); continue
        a.animation_data.action = ac; a.animation_data.action_slot = ac.slots[0]; f0, f1 = map(int, ac.frame_range); nu = bpy.data.actions.new('P_' + n); r.animation_data_create(); r.animation_data.action = nu; prev = {}
        for f in range(f0, f1 + 1, 2 if f1 - f0 > 60 else 1):
            sc.frame_set(f); copia_pose(a, r, A)
            if n.startswith('Idle'): junta(r, 9 if H_ else 11)
            if n != 'Walk_Carry_Loop': abre_mano(r)
            if n.startswith('Walk'):  # paso de persona: piernas mas derechas, y el pie de apoyo en el piso
                for l in ('_l', '_r'):
                    for h, k in (('thigh', .82), ('calf', .68), ('foot', .85)): p = r.pose.bones[h + l]; p.rotation_quaternion = Quaternion().slerp(p.rotation_quaternion, k)
                bpy.context.view_layer.update(); dz = min(min(r.pose.bones[h + l].head.z - r.data.bones[h + l].head_local.z for h in ('foot', 'ball')) for l in ('_l', '_r')); p = r.pose.bones['pelvis']; Mp = p.matrix.copy(); Mp.translation.z -= dz; p.matrix = Mp
            for h, q in REPOSO.items(): r.pose.bones[h].rotation_quaternion = q.slerp(r.pose.bones[h].rotation_quaternion, BRAZO[DE.get(n, n)])
            if n in DE:
                for h, q in FAROL.items(): r.pose.bones[h].rotation_quaternion = q
                bpy.context.view_layer.update(); MANO.append(r.pose.bones['middle_01_' + LADO].head.copy())
            for p in r.pose.bones:
                if p.name in prev and prev[p.name].dot(p.rotation_quaternion) < 0: p.rotation_quaternion.negate()
                prev[p.name] = p.rotation_quaternion.copy(); p.keyframe_insert('rotation_quaternion', frame=f - f0)
            r.pose.bones['pelvis'].keyframe_insert('location', frame=f - f0)
        r.animation_data.action = None; tr = r.animation_data.nla_tracks.new(); tr.name = n; tr.strips.new(n, 0, nu); tr.mute = True
    bpy.data.objects.remove(a)
    if MANO: print('MANO', LADO, [round(sum(p[k] for p in MANO) / len(MANO), 3) for k in range(3)])
tic('clips'); sc.frame_set(0)
for p in r.pose.bones: p.matrix_basis = Matrix.Identity(4)
for o in L0 + [far, mini_]:
    o.hide_viewport = False; o.hide_set(False); o.parent = r; 
    if not any(m.type == 'ARMATURE' for m in o.modifiers): x = o.modifiers.new('a', 'ARMATURE'); x.object = r
for o in list(bpy.data.objects):
    if o not in L0 + [far, mini_, r]: bpy.data.objects.remove(o)
r.name = QUIEN; r.hide_set(False); bpy.ops.wm.save_as_mainfile(filepath=G + QUIEN + '-juego.blend')
bpy.ops.export_scene.gltf(filepath=O + QUIEN + '.glb', export_format='GLB', export_animation_mode='NLA_TRACKS', export_yup=True, export_skins=True, export_optimize_animation_size=True, export_image_format='AUTO', export_attributes=True, export_apply=False, export_force_sampling=False)
tic('listo %.1f MB' % (os.path.getsize(O + QUIEN + '.glb') / 1e6))
