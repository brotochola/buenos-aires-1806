# Personas en una sola postura (sentadas, a caballo): todo junto en una malla y una textura, en dos tamaños. Uso: python exporta_quieto.py mestiza
exec(open('/home/claude/gente/base.py').read()); import json
QUIEN = sys.argv[-1]; O = G + 'sale/'; os.makedirs(O, exist_ok=True); bpy.ops.wm.open_mainfile(filepath=G + QUIEN + '.blend'); sc = bpy.context.scene; CF = json.loads(sc['tipo'])
for o in list(bpy.data.objects):
    if o.name in ('cuerpo_choque', 'apoyo') or o.type != 'MESH': bpy.data.objects.remove(o)
L = [o for o in bpy.data.objects if o.type == 'MESH']; from mathutils.bvhtree import BVHTree; import bmesh
for o in L:
    o.hide_viewport = False; o.hide_set(False)
    for m in list(o.modifiers):
        if m.type in ('COLLISION', 'SOLIDIFY'): o.modifiers.remove(m)
for o in L:
    if o.name == 'fijo_ojo': im_ = next(n.image for n in o.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'); o.data.materials.clear(); m, t, b = mat('ojo_'); i = t.nodes.new('ShaderNodeTexImage'); i.image = im_; t.links.new(i.outputs[0], b.inputs['Base Color']); o.data.materials.append(m)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); mt = next(o for o in L if o.name in ('poncho_sim', 'rebozo_sim')); TP = [(BVHTree.FromObject(o, dg), o) for o in L if o is mt or o.name in ('abajo', 'panuelo')]
def junta_(L, nom):
    C = []
    for o in L: c = o.copy(); c.data = o.data.copy(); sc.collection.objects.link(c); C.append(c); [bpy.context.view_layer.objects.__setattr__('active', c)]; aplica(c)
    for x in bpy.context.selected_objects: x.select_set(False)
    for c in C: c.select_set(True)
    bpy.context.view_layer.objects.active = C[0]; bpy.ops.object.join(); C[0].name = C[0].data.name = nom; return C[0]
def cubierto(o):  # copia sin las caras que tapa la ropa de encima
    c = o.copy(); c.data = o.data.copy(); sc.collection.objects.link(c); c.name = 'tmp'; bm = bmesh.new(); bm.from_mesh(c.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(q is not o and t.ray_cast(f.calc_center_median() - f.normal * .008, f.normal, .10)[0] is not None for t, q in TP)], context='FACES'); bm.to_mesh(c.data); bm.free(); return c
F = [cubierto(o) if o.name in ('camisa', 'fijo_piel', 'abajo') else o for o in L if o.name not in ('fijo_pest', 'fijo_ceja', 'flecos') and not (o.name == 'fijo_pelo' and CF['pelo'] in ('short04', 'short02'))]
far = junta_(F, QUIEN); at = far.data.attributes.new('_manto', 'FLOAT', 'POINT'); ns = [m.name for m in far.data.materials]
for p in far.data.polygons:
    v_ = 1 if ns[p.material_index].startswith(('poncho', 'rebozo')) else 0
    for v in p.vertices: at.data[v].value = max(at.data[v].value, v_)
n0 = sum(len(p.vertices) - 2 for p in far.data.polygons); x = far.modifiers.new('d', 'DECIMATE'); x.ratio = min(1, 13000 / n0); aplica(far)
while far.data.uv_layers: far.data.uv_layers.remove(far.data.uv_layers[0])
far.data.uv_layers.new(name='UVMap'); bpy.context.view_layer.objects.active = far; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.2, island_margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
im = {k: bpy.data.images.new(QUIEN + '_' + k, 1536, 1536) for k in 'cn'}; im['n'].colorspace_settings.name = 'Non-Color'; m, t, b = mat(QUIEN); far.data.materials.clear(); far.data.materials.append(m)
for p in far.data.polygons: p.material_index = 0; p.use_smooth = True
i = t.nodes.new('ShaderNodeTexImage'); t.nodes.active = i; sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.use_denoising = False
for x in bpy.context.selected_objects: x.select_set(False)
for o in F + [q for q in L if q.name == 'fijo_ceja']: o.hide_render = False; o.select_set(True)
far.select_set(True); bpy.context.view_layer.objects.active = far
for k, tp in (('c', 'DIFFUSE'), ('n', 'NORMAL')): i.image = im[k]; bpy.ops.object.bake(type=tp, pass_filter={'COLOR'} if k == 'c' else set(), use_selected_to_active=True, cage_extrusion=.025, max_ray_distance=.05, margin=6); im[k].filepath_raw = O + f'{QUIEN}_{k}.png'; im[k].file_format = 'PNG'; im[k].save()
from PIL import Image; from scipy.ndimage import distance_transform_edt
for k in 'cn':  # lo que ningun rayo toco sale negro: se rellena con el vecino
    f_ = O + f'{QUIEN}_{k}.png'; a_ = np.asarray(Image.open(f_).convert('RGB')); ne = a_.max(2) < 6 if k == 'c' else a_[..., 2] < 40; ix = distance_transform_edt(ne, return_distances=False, return_indices=True); Image.fromarray(a_[tuple(ix)]).save(f_); im[k].reload()
t.links.new(i.outputs[0], b.inputs['Base Color']); i.image = im['c']; n = t.nodes.new('ShaderNodeTexImage'); n.image = im['n']; q = t.nodes.new('ShaderNodeNormalMap'); t.links.new(n.outputs[0], q.inputs[1]); t.links.new(q.outputs[0], b.inputs['Normal']); b.inputs['Roughness'].default_value = .9
P = CF['pelvis']; d = Vector((0, -P[1], -P[2])) if QUIEN == 'jinete' else Vector((-P[0], -P[1], -CF['piso'])); far.data.transform(Matrix.Translation(d) @ far.matrix_world); far.matrix_world = Matrix.Identity(4); far.parent = None      # origen: la cadera del jinete, o el piso debajo del que esta sentado
lej = far.copy(); lej.data = far.data.copy(); lej.name = lej.data.name = QUIEN + '_lejos'; sc.collection.objects.link(lej); x = lej.modifiers.new('d', 'DECIMATE'); x.ratio = .14; aplica(lej)
for o in list(bpy.data.objects):
    if o not in (far, lej): bpy.data.objects.remove(o)
far.vertex_groups.clear(); lej.vertex_groups.clear(); bpy.ops.export_scene.gltf(filepath=O + QUIEN + '.glb', export_format='GLB', export_animations=False, export_attributes=True, export_apply=True); print('listo', QUIEN, len(far.data.polygons), len(lej.data.polygons))
