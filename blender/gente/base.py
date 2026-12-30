# Herramientas comunes: MPFB sin interfaz, telas, poses copiadas de las animaciones y render de prueba.
import bpy, addon_utils, sys, importlib, math, glob, os
import numpy as np
from mathutils import Matrix, Vector, Quaternion
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable('bl_ext.user_default.mpfb', default_set=True, persistent=False)
def di(p, k):
    for a in list(sys.modules):
        if a.endswith(p): return getattr(importlib.import_module(a), k)
HS = di('mpfb.services.humanservice', 'HumanService'); TS = di('mpfb.services.targetservice', 'TargetService')
D = '/root/.config/blender/5.3/extensions/.user/user_default/mpfb/data/'; G = '/home/claude/gente/'

def humano(macro, cara, piel):
    m = TS.get_default_macro_info_dict(); m.update({k: v for k, v in macro.items() if k != 'race'}); m['race'].update(macro['race'])
    b = HS.create_human(macro_detail_dict=m, mask_helpers=True)
    for n, v in cara.items():
        for nn in ([n] if not n.startswith('*') else ['l' + n[1:], 'r' + n[1:]]):
            p = TS.target_full_path(nn)
            if not p: print('SIN TARGET', nn); continue
            TS.load_target(b, p, weight=v, name=nn)
    r = HS.add_builtin_rig(b, 'game_engine')
    b.data.materials.clear(); b.data.materials.append(mat_piel(piel))
    for poly in b.data.polygons: poly.material_index = 0; poly.use_smooth = True
    return b, r

def imagen(p, dato=False):
    i = bpy.data.images.load(p, check_existing=True)
    if dato: i.colorspace_settings.name = 'Non-Color'
    return i

def mat(nombre):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; m.use_fake_user = True; t = m.node_tree
    return m, t, next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')

def mat_piel(png, tinte=(1, 1, 1)):
    m, t, b = mat('piel'); i = t.nodes.new('ShaderNodeTexImage'); i.image = imagen(png)
    x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
    t.links.new(i.outputs[0], x.inputs[6]); x.inputs[7].default_value = (*tinte, 1); t.links.new(x.outputs[2], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .47; b.inputs['Subsurface Weight'].default_value = .18
    b.inputs['Subsurface Radius'].default_value = (1, .35, .2); b.inputs['Subsurface Scale'].default_value = .008
    v = t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 900; c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], v.inputs['Vector'])
    u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .12; u.inputs['Distance'].default_value = .0006
    t.links.new(v.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal']); return m

_t = {}
def tenida(base, color):
    """Tiñe una tela escaneada: conserva la trama y le cambia el color. Devuelve la ruta del png."""
    from PIL import Image
    k = (base, color)
    if k in _t: return _t[k]
    a = np.asarray(Image.open(G + f'telas/{base}_diff.jpg').convert('RGB')).astype(float) / 255
    l = a @ [.3, .59, .11]; l = l / l.mean(); l = np.clip(1 + (l - 1) * 1.1, .35, 1.6)[..., None]
    p = G + 'telas/t_%s_%02x%02x%02x.png' % (base, *[int(x * 255) for x in color])
    Image.fromarray((np.clip(l * np.array(color), 0, 1) * 255).astype('uint8')).save(p); _t[k] = p; return p

def mat_tela(base, color, relieve=1., rough=.9, sheen=.25):
    m, t, b = mat('tela_' + base); i = t.nodes.new('ShaderNodeTexImage'); i.image = imagen(tenida(base, color)); t.links.new(i.outputs[0], b.inputs['Base Color'])
    n = t.nodes.new('ShaderNodeTexImage'); n.image = imagen(G + f'telas/{base}_nor_gl.jpg', True); q = t.nodes.new('ShaderNodeNormalMap'); q.inputs[0].default_value = relieve
    t.links.new(n.outputs[0], q.inputs[1]); t.links.new(q.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Roughness'].default_value = .5
    return m

def escala_uv(o, metros):
    """Ajusta las UV para que un mosaico de tela mida `metros`."""
    me = o.data; uv = me.uv_layers.active.data; au = a3 = 0
    for p in me.polygons:
        q = [uv[i].uv for i in p.loop_indices]; s = 0
        for i in range(len(q)): s += q[i].x * q[i - 1].y - q[i - 1].x * q[i].y
        au += abs(s) / 2; a3 += p.area
    k = math.sqrt(a3 / max(au, 1e-9)) / metros
    for d in uv: d.uv = d.uv * k

def prenda(b, carpeta, tipo='Clothes', m=None, metros=.3):
    s = {'Clothes': 'clothes', 'Hair': 'hair', 'Eyebrows': 'eyebrows', 'Eyelashes': 'eyelashes', 'Eyes': 'eyes', 'Teeth': 'teeth'}[tipo]
    f = glob.glob(D + f'{s}/{carpeta}/*.mhclo'); assert f, carpeta
    o = HS.add_mhclo_asset(f[0], b, asset_type=tipo, material_type='MAKESKIN', subdiv_levels=0)
    if m is not None:
        o.data.materials.clear(); o.data.materials.append(m); escala_uv(o, metros)
        for p in o.data.polygons: p.material_index = 0
    for p in o.data.polygons: p.use_smooth = True
    return o

# ---------- poses: de los clips de Quaternius al esqueleto de MPFB ----------
def carga_clips(cual=1):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=G + f'x/UAL{cual}.glb'); nue = [o for o in bpy.data.objects if o not in antes]
    a = next(o for o in nue if o.type == 'ARMATURE')
    for o in nue: o.hide_render = True; o.hide_set(True)
    return a
HIJO = {'clavicle': 'upperarm', 'upperarm': 'lowerarm', 'lowerarm': 'hand', 'thigh': 'calf', 'calf': 'foot'}
for f in ('index', 'middle', 'ring', 'pinky', 'thumb'): HIJO[f + '_01'] = f + '_02'; HIJO[f + '_02'] = f + '_03'
def alineacion(src, dst):
    """Rotación que lleva la pose de reposo de MPFB (brazos en A) a la de los clips (en T), hueso por hueso."""
    S = src.data.bones; T = dst.data.bones; A = {}
    def base(B, x, y): y = y - x * x.dot(y); y.normalize(); return Matrix((x, y, x.cross(y))).transposed()
    for b in T:
        n = b.name; A[n] = Matrix.Identity(3)
        if n[-2:] not in ('_l', '_r'): continue
        r, l = n[:-2], n[-2:]
        if r in HIJO:
            f = T[HIJO[r] + l].head_local - b.head_local; g = S[HIJO[r] + l].head_local - S[n].head_local
            A[n] = f.normalized().rotation_difference(g.normalized()).to_matrix()
        if r == 'hand' or r.split('_')[0] in ('index', 'middle', 'ring', 'pinky'):
            q = [base(B, (B['middle_01' + l].head_local - B['hand' + l].head_local).normalized(), B['pinky_01' + l].head_local - B['index_01' + l].head_local) for B in (T, S)]
            A[n] = q[1] @ q[0].transposed()
    for l in ('_l', '_r'):
        for f in ('index', 'middle', 'ring', 'pinky', 'thumb'): A[f + '_03' + l] = A[f + '_02' + l]
        A['ball' + l] = A['foot' + l] = Matrix.Identity(3)
    return A
def copia_pose(src, dst, A, quieto=False):
    """Pone en dst la pose actual de src."""
    N = {'Root': 'root', 'head': 'Head'}; dg = bpy.context.evaluated_depsgraph_get(); s = src.evaluated_get(dg); W = {}
    k = dst.data.bones['pelvis'].head_local.z / src.data.bones['pelvis'].head_local.z
    for b in dst.data.bones:  # viene ordenado de padre a hijo
        n = N.get(b.name, b.name); R = b.matrix_local
        d = s.pose.bones[n].matrix.to_3x3().normalized() @ src.data.bones[n].matrix_local.to_3x3().normalized().transposed()
        rot = d @ A[b.name] @ R.to_3x3()
        if b.parent is None: M = R.copy()
        else:
            M = rot.to_4x4(); M.translation = (W[b.parent.name] @ (b.parent.matrix_local.inverted() @ R)).translation
            if b.name == 'pelvis': M.translation = R.translation + (s.pose.bones['pelvis'].matrix.translation - src.data.bones['pelvis'].head_local) * k
        W[b.name] = M; p = dst.pose.bones[b.name]; p.rotation_mode = 'QUATERNION'
        q = (R.inverted() if b.parent is None else (W[b.parent.name] @ b.parent.matrix_local.inverted() @ R).inverted()) @ M
        p.matrix_basis = q
def pose(src, dst, A, clip, cuadro):
    a = bpy.data.actions[clip]; src.animation_data.action = a
    if hasattr(src.animation_data, 'action_slot') and a.slots: src.animation_data.action_slot = a.slots[0]
    for t in src.animation_data.nla_tracks: t.mute = True
    bpy.context.scene.frame_set(int(a.frame_range[0] + cuadro)); copia_pose(src, dst, A); bpy.context.view_layer.update()

# ---------- fotos ----------
def estudio():
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.cycles.transparent_max_bounces = 24
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .72, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    def luz(p, e, t, c, a=(0, 0, 1.2)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = t; l.color = c; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    luz((-2.6, -2.6, 3.4), 330, .7, (1, .9, .76)); luz((3, 2.2, 2.6), 120, 1.5, (.75, .85, 1))
    me = bpy.data.meshes.new('piso'); me.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 5, 0), (-9, 5, 0), (9, 5, 7), (-9, 5, 7)], [], [(0, 1, 2, 3), (3, 2, 4, 5)]); o = bpy.data.objects.new('piso', me); s.collection.objects.link(o)
    m, t, b = mat('piso'); b.inputs['Base Color'].default_value = (.17, .145, .115, 1); b.inputs['Roughness'].default_value = 1; me.materials.append(m)
def foto(sal, de, a, lente=70, tam=(700, 1000), n=40):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.lens = lente; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o
    o.location = de; o.rotation_euler = (Vector(a) - Vector(de)).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'VERTICAL'
    s.render.resolution_x, s.render.resolution_y = tam; s.cycles.samples = n; s.render.filepath = sal; bpy.ops.render.render(write_still=True)

# ---------- segunda tanda: piel con poros y arrugas, postura y tela simulada ----------
def mat_piel(png, tinte=(1, 1, 1), nrm=.8):
    m, t, b = mat('piel'); i = t.nodes.new('ShaderNodeTexImage'); i.image = imagen(png)
    x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
    t.links.new(i.outputs[0], x.inputs[6]); x.inputs[7].default_value = (*tinte, 1); t.links.new(x.outputs[2], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .5; b.inputs['Subsurface Weight'].default_value = .15; b.inputs['Subsurface Radius'].default_value = (1, .35, .2); b.inputs['Subsurface Scale'].default_value = .006
    n = t.nodes.new('ShaderNodeTexImage'); n.image = imagen(D + 'skins/mindfront_aksel_skin/Aksel_Skin_NRM.png', True); q = t.nodes.new('ShaderNodeNormalMap'); q.inputs[0].default_value = nrm
    t.links.new(n.outputs[0], q.inputs[1]); t.links.new(q.outputs[0], b.inputs['Normal']); return m
def tinte_pelo(o, c):
    """Lleva el pelo al color c (los paquetes traen verdes y rosas)."""
    for m in o.data.materials:
        t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); l = b.inputs['Base Color'].links
        if not l: b.inputs['Base Color'].default_value = (*c, 1); continue
        s = l[0].from_socket; g = t.nodes.new('ShaderNodeRGBToBW'); x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
        t.links.new(s, g.inputs[0]); t.links.new(g.outputs[0], x.inputs[6]); x.inputs[7].default_value = (*[k * 2.2 for k in c], 1); t.links.new(x.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55
def junta(dst, grados):
    """Cierra las piernas (los clips paran a la gente como a un superhéroe) y vuelve a apoyar los pies."""
    vl = bpy.context.view_layer; vl.update()
    for l, s in (('_l', 1), ('_r', -1)):
        P = dst.pose.bones; pie = P['foot' + l].matrix.copy(); th = P['thigh' + l]
        M = th.matrix.copy(); c = M.translation.copy(); th.matrix = Matrix.Translation(c) @ Matrix.Rotation(math.radians(grados * s), 4, 'Y') @ Matrix.Translation(-c) @ M; vl.update()
        N = P['foot' + l].matrix.copy(); q = pie.to_3x3().to_4x4(); q.translation = N.translation; P['foot' + l].matrix = q; vl.update()
    dz = min(dst.pose.bones['foot' + l].head.z - dst.data.bones['foot' + l].head_local.z for l in ('_l', '_r')); p = dst.pose.bones['pelvis']; M = p.matrix.copy(); M.translation.z -= dz; p.matrix = M; vl.update()
def abre_mano(dst, k=.45):
    """Afloja los puños."""
    for p in dst.pose.bones:
        if p.name.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb'): p.rotation_quaternion = Quaternion().slerp(p.rotation_quaternion, k)
    bpy.context.view_layer.update()

def malla(o, nombre, sin_mascaras=False, grupo=None):
    """Copia de la malla ya posada (con huesos aplicados), que conserva grupos de pesos y UV."""
    apag = [m for m in o.modifiers if sin_mascaras and m.type == 'MASK' and m.show_viewport]
    for m in apag: m.show_viewport = False
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    for m in apag: m.show_viewport = True
    n = bpy.data.objects.new(nombre, me); n.matrix_world = o.matrix_world; bpy.context.scene.collection.objects.link(n)
    if not n.vertex_groups:
        for g in o.vertex_groups: n.vertex_groups.new(name=g.name)
    if grupo:
        import bmesh
        gi = n.vertex_groups[grupo].index; bm = bmesh.new(); bm.from_mesh(me); d = bm.verts.layers.deform.active
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if gi not in v[d]], context='VERTS'); bm.to_mesh(me); bm.free()
    return n
def aplica(o):
    bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def solido(o, grosor=.004):
    m = o.modifiers.new('choque', 'COLLISION'); o.collision.thickness_outer = grosor; o.collision.thickness_inner = .02; o.collision.cloth_friction = 12; return o
def simula(o, cuadros=30, holgura=.05, sube=2, fijo=None, doblez=.4, masa=.3, tension=12, propio=True, dist=.004, calidad=8, presion=0):
    """Simula la prenda como tela: holgura > 0 la hace más grande que el molde, y esa tela de más es la que se arruga."""
    if sube: s = o.modifiers.new('sub', 'SUBSURF'); s.levels = s.render_levels = sube; aplica(o)
    if fijo:
        g = o.vertex_groups.new(name='FIJO')
        for v in o.data.vertices:
            w = fijo(v.co)
            if w > 0: g.add([v.index], min(1, w), 'REPLACE')
    c = o.modifiers.new('tela', 'CLOTH'); s = c.settings; s.quality = calidad; s.mass = masa; s.tension_stiffness = s.compression_stiffness = tension; s.shear_stiffness = 5; s.bending_stiffness = doblez; s.air_damping = 1.5; s.tension_damping = s.compression_damping = 8
    s.shrink_min = s.shrink_max = -holgura
    if fijo: s.vertex_group_mass = 'FIJO'; s.pin_stiffness = 1
    k = c.collision_settings; k.collision_quality = 3; k.distance_min = dist; k.use_self_collision = propio; k.self_distance_min = .003; k.self_friction = 5
    c.point_cache.frame_start = 1; c.point_cache.frame_end = cuadros + 1; sc = bpy.context.scene
    for f in range(1, cuadros + 1): sc.frame_set(f)
    aplica(o)
    for p in o.data.polygons: p.use_smooth = True
    return o
def espesor(o, g=.004):
    m = o.modifiers.new('espesor', 'SOLIDIFY'); m.thickness = g; m.offset = 0; return o

# ---------- prendas hechas acá ----------
def tex_poncho(p, fondo, franjas, n=1024, semilla=3):
    """Tejido de telar: urdimbre a lo largo, listas de color a los costados, hilado irregular y tierra en los bordes."""
    from PIL import Image
    from numpy.random import default_rng
    g = default_rng(semilla); u = np.abs(np.linspace(-1, 1, n)); c = np.tile(np.array(fondo, float), (n, 1))
    for a, b, col in franjas: c[(u >= a) & (u < b)] = col
    im = np.tile(c[None], (n, 1, 1)); hilo = g.normal(1, .07, n)[None, :, None]; trama = g.normal(1, .05, n)[:, None, None]; y, x = np.mgrid[0:n, 0:n]
    im = im * hilo * trama * (1 + .10 * np.where((x // 2 + y // 2) % 2, 1, -1))[..., None]
    k = np.array(Image.fromarray((g.random((14, 14)) * 255).astype('uint8')).resize((n, n), 3)).astype(float) / 255; im *= (.78 + .34 * k)[..., None]
    v = np.abs(np.linspace(-1, 1, n))[:, None]; d = np.clip((np.maximum(v, u[None]) - .82) / .18, 0, 1)[..., None] * (.35 + .4 * k[..., None]); im = im * (1 - d) + np.array([.30, .24, .17]) * d
    Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).save(p); return p
def pano_plano(nombre, ancho, largo, paso, tajo=0, hueco=.085):
    """Rectángulo de tela con tajo para la cabeza. Arranca con el tajo abierto y su medida de reposo es la plana."""
    nx = int(ancho / paso) | 1; ny = int(largo / paso); X = np.linspace(-ancho / 2, ancho / 2, nx + 1); Y = np.linspace(-largo / 2, largo / 2, ny + 1); V = []; U = []; R = []
    for y in Y:
        w = hueco * math.sqrt(max(0, 1 - (y / (tajo * .55)) ** 2)) if tajo else 0
        for x in X:
            s = 1 if x > 0 else -1; V.append((s * (w + abs(x) * (1 - w / (ancho / 2))), y, 0)); R.append((x, y, 0)); U.append((x / ancho + .5, y / largo + .5))
    F = []
    for j in range(ny):
        for i in range(nx):
            if tajo and i == nx // 2 and abs(Y[j] + Y[j + 1]) / 2 < tajo / 2: continue
            a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new(nombre); me.from_pydata(V, [], F); l = me.uv_layers.new(name='UVMap')
    for i, q in enumerate(me.loops): l.data[i].uv = U[q.vertex_index]
    o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o)
    if tajo:
        o.shape_key_add(name='ahora'); k = o.shape_key_add(name='plano')
        for i, c in enumerate(R): k.data[i].co = c
    return o
def simula_pano(o, cuadros=45, doblez=.8, masa=.45, dist=.006, calidad=6, tension=20, pin=None):
    c = o.modifiers.new('tela', 'CLOTH'); s = c.settings; s.quality = calidad; s.mass = masa; s.tension_stiffness = s.compression_stiffness = tension; s.shear_stiffness = 8; s.bending_stiffness = doblez; s.air_damping = 1.2
    if pin: s.vertex_group_mass = pin; s.pin_stiffness = 1
    if o.data.shape_keys: s.rest_shape_key = o.data.shape_keys.key_blocks['plano']
    k = c.collision_settings; k.collision_quality = 3; k.distance_min = dist; k.use_self_collision = True; k.self_distance_min = .006; k.self_friction = 5; k.friction = 15 if hasattr(k, 'friction') else 0
    c.point_cache.frame_start = 1; c.point_cache.frame_end = cuadros + 1
    for f in range(1, cuadros + 1): bpy.context.scene.frame_set(f)
    n = malla(o, o.name + '_sim'); n.data.materials.clear(); bpy.data.objects.remove(o)
    for p in n.data.polygons: p.use_smooth = True
    return n
def mat_png(nombre, png, nrm=None, esc=1, relieve=1., rough=.92, sheen=.3, alfa=False):
    m, t, b = mat(nombre); i = t.nodes.new('ShaderNodeTexImage'); i.image = imagen(png); t.links.new(i.outputs[0], b.inputs['Base Color'])
    if alfa: t.links.new(i.outputs[1], b.inputs['Alpha'])
    if nrm:
        c = t.nodes.new('ShaderNodeTexCoord'); p = t.nodes.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = (esc, esc, 1); n = t.nodes.new('ShaderNodeTexImage'); n.image = imagen(nrm, True); q = t.nodes.new('ShaderNodeNormalMap'); q.inputs[0].default_value = relieve
        t.links.new(c.outputs['UV'], p.inputs[0]); t.links.new(p.outputs[0], n.inputs[0]); t.links.new(n.outputs[0], q.inputs[1]); t.links.new(q.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Roughness'].default_value = .5; return m
def flecos(o, largo=.055, mat_=None, paso=2):
    """Flecos en el orillo de adelante y de atrás: hilos sueltos que siguen la caída del borde."""
    me = o.data; uv = me.uv_layers.active.data; V = []; F = []; U = []; lu = {}
    for p in me.polygons:
        for i in p.loop_indices: lu[me.loops[i].vertex_index] = uv[i].uv.copy()
    g = np.random.default_rng(1)
    for borde in (0, 1):
        ids = sorted([i for i, u in lu.items() if abs(u.y - borde) < 1e-4], key=lambda i: lu[i].x)
        for a, b in zip(ids, ids[1:]):
            A = me.vertices[a].co; B = me.vertices[b].co
            for k in range(3):
                t = (k + .5) / 3; c = A.lerp(B, t); d = (B - A) * .13; e = Vector((g.normal(0, .007), g.normal(0, .007), -largo * g.uniform(.75, 1.1))); n = len(V)
                V += [c - d, c + d, c + d * .8 + e * .5, c - d * .8 + e * .5, c + e]; F += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 4)]
                U += [(lu[a].x + (lu[b].x - lu[a].x) * t, .02 if not borde else .98)] * 7
    m = bpy.data.meshes.new('flecos'); m.from_pydata(V, [], F); l = m.uv_layers.new(name='UVMap')
    for i in range(len(l.data)): l.data[i].uv = U[i]
    q = bpy.data.objects.new("flecos", m); q.matrix_world = o.matrix_world; bpy.context.scene.collection.objects.link(q)
    if mat_: m.materials.append(mat_)
    return q
def recorta(o, f):
    """Corta la tela donde f(co) es verdadero. Primero parte cada arista justo en el limite: el borde sale limpio, sin dientes."""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); fuera = {v: bool(f(v.co)) for v in bm.verts}; nu = []
    for e in list(bm.edges):
        a, b = e.verts
        if fuera[a] == fuera[b]: continue
        x0, x1 = 0., 1.
        for _ in range(12):
            m = (x0 + x1) / 2
            if bool(f(a.co.lerp(b.co, m))) == fuera[a]: x0 = m
            else: x1 = m
        t = min(.97, max(.03, (x0 + x1) / 2)); _, v = bmesh.utils.edge_split(e, a, t); nu.append(v)
    if nu: bmesh.ops.connect_verts(bm, verts=nu)
    bmesh.ops.delete(bm, geom=[v for v, q in fuera.items() if q], context='VERTS'); bm.to_mesh(o.data); bm.free()

def alisa(o, n=4, sub=1):
    m = o.modifiers.new('alisa', 'SMOOTH'); m.factor = .5; m.iterations = n
    if sub: x = o.modifiers.new('sub', 'SUBSURF'); x.levels = x.render_levels = sub
def sombrero(H, cabeza, zfrente, mat_f, mat_c, ala=.08, copa=.085, incl=-7):
    """Chambergo de fieltro sobre la medida real de la cabeza. H = matriz de la cabeza posada; cabeza = puntos de cabeza y pelo."""
    I = H.inverted(); P = [I @ p for p in cabeza]; zf = (I @ zfrente).z; L = [p for p in P if abs(p.z - zf) < .014]
    x0, x1 = min(p.x for p in L), max(p.x for p in L); y0, y1 = min(p.y for p in L), max(p.y for p in L); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; rx, ry = (x1 - x0) / 2 + .005, (y1 - y0) / 2 + .005
    alto = max(copa, max(p.z for p in P) - zf + .008); N = 96; g = np.random.default_rng(5); f = g.uniform(0, 6.28, 4)
    perfil = [(ala, -.004), (ala * .97, .0), (ala * .7, -.002), (ala * .4, -.002), (ala * .15, .0), (.004, .003), (0, .012), (-.001, .03), (-.004, alto * .5), (-.010, alto * .74), (-.020, alto * .89), (-.034, alto * .97), (-.052, alto), (-.066, alto + .001)]
    V = []; F = []; U = []
    for k, (d, z) in enumerate(perfil):
        for i in range(N):
            a = 6.28318 * i / N; w = max(d, 0) / ala; zz = z + w * w * (.007 * math.cos(2 * a + .5) + .005 * math.sin(3 * a + f[0]) + .004 * math.sin(7 * a + f[1]) - .004); dd = d + w * .006 * math.sin(4 * a + f[2]) + (.003 * math.sin(3 * a + f[3]) * min(1, z / alto) if d < 0 else 0)
            V.append((cx + (rx + dd) * math.cos(a), cy + (ry + dd) * math.sin(a), zf + zz)); U.append((a / 6.28318 * 3, k / 5))
    for k in range(len(perfil) - 1):
        for i in range(N): j = (i + 1) % N; F.append((k * N + i, k * N + j, (k + 1) * N + j, (k + 1) * N + i))
    n = len(V); V.append((cx, cy, zf + alto + .002)); U.append((.5, 3)); k = len(perfil) - 1
    F += [(k * N + i, k * N + (i + 1) % N, n) for i in range(N)]
    def hace(nom, V, F, U, m):
        me = bpy.data.meshes.new(nom); me.from_pydata(V, [], F); l = me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            us = [U[me.loops[i].vertex_index] for i in p.loop_indices]; mx = max(u[0] for u in us)
            for i, u in zip(p.loop_indices, us): l.data[i].uv = (u[0] + (3 if mx - u[0] > 1.5 else 0), u[1])
            p.use_smooth = True
        o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
        c = Matrix.Translation((cx, cy, zf)); o.matrix_world = H @ c @ Matrix.Rotation(math.radians(incl), 4, 'X') @ Matrix.Rotation(math.radians(2.5), 4, 'Y') @ c.inverted(); return o
    s = hace('sombrero', V, F, U, mat_f); espesor(s, .0035); s.modifiers['espesor'].offset = 1
    B = [(cx + (rx + e) * math.cos(6.28318 * i / N), cy + (ry + e) * math.sin(6.28318 * i / N), zf + z) for e, z in ((.0062, .004), (.0072, .008), (.0066, .026), (.0045, .029)) for i in range(N)]
    c = hace('cinta', B, [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(3) for i in range(N)], [(i % N / N * 3, i // N / 8) for i in range(4 * N)], mat_c); return s, c
