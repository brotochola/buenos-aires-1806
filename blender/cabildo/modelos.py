# Los muebles bajados del Cabildo (Poly Haven, CC0): los alivia, les achica las fotos y los exporta una vez cada uno a mundo/cabildo/cosas.glb. Donde va cada uno: cosas.py
#   python ../pulperia/baja.py y los de LISTA en <carpeta>/src, y despues:   python modelos.py <carpeta>
import bpy, os, sys, numpy as np
SRC = sys.argv[1]; AQUI = os.path.dirname(os.path.abspath(__file__)); SALE = os.path.join(os.path.dirname(os.path.dirname(AQUI)), 'mundo', 'cabildo', 'cosas.glb')
LISTA = {                                                            # nombre: [modelo, que partes, triangulos, lado de la foto]
    'sillon': ('gallinera_chair', None, 4200, 1024), 'arcon': ('gallinera_table', None, 2200, 512), 'tablon': ('WoodenTable_01', None, 950, 512), 'armario': ('GothicCabinet_01', None, 5200, 1024), 'baul': ('wooden_crate_02', None, 1600, 512),
    'candelabro': ('brass_candleholders', ('brass_candleholder_03',), 5200, 512), 'palmatoria': ('brass_candleholders', ('brass_candleholder_01',), 1500, 512), 'tresvelas': ('brass_candleholders', ('brass_candleholder_02',), 3000, 512),
    'caliz': ('brass_goblets', ('brass_goblet_01',), 900, 256), 'marco': ('fancy_picture_frame_02', ('fancy_picture_frame_02',), 5200, 1024), 'rueca': ('spinning_wheel_01', None, 9000, 1024) }
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; lado = {}
for n, (arch, partes, tope, px) in LISTA.items():
    antes = set(o.name for o in bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{SRC}/src/{arch}/{arch}.gltf'); nue = [o.name for o in bpy.data.objects if o.name not in antes]; raiz = lambda s: s.split('.')[0]
    ms = [bpy.data.objects[x] for x in nue if bpy.data.objects[x].type == 'MESH' and (partes is None or raiz(x) in partes)]; assert ms, (n, nue); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ms]; bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); nt = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if nt > tope: w = o.modifiers.new('d', 'DECIMATE'); w.ratio = tope / nt; bpy.ops.object.modifier_apply(modifier='d')
    q = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', q); q = q.reshape(-1, 3); lo, hi = q.min(0), q.max(0); q -= ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]); o.data.vertices.foreach_set('co', q.ravel()); o.data.update()
    o.name = 'pz__' + n; o.data.name = 'pz__' + n; print(n, nt, '->', sum(len(p.vertices) - 2 for p in o.data.polygons), (hi - lo).round(3).tolist(), [m.name for m in o.data.materials])
    for m in o.data.materials:
        for nd in m.node_tree.nodes:
            if nd.type == 'TEX_IMAGE' and nd.image: lado[nd.image.name] = max(lado.get(nd.image.name, 0), px)
    for x in nue:
        if x in bpy.data.objects and bpy.data.objects[x] is not o and not x.startswith('pz__'): bpy.data.objects.remove(bpy.data.objects[x])
for n, t in lado.items():
    i = bpy.data.images[n]
    if max(i.size) > t: i.scale(max(1, i.size[0] * t // max(i.size)), max(1, i.size[1] * t // max(i.size)))
bpy.ops.export_scene.gltf(filepath=SALE, export_image_format='WEBP', export_image_quality=80, export_yup=True, export_apply=False); print(os.path.getsize(SALE) // 1024, 'KB')
