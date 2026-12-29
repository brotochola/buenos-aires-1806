"""Junta los objetos de época en un solo archivo: medida real, menos triángulos. Uso: python objetos.py carpeta salida.glb"""
import bpy, sys, math
from mathutils import Vector, Matrix
D, SAL = sys.argv[1:3]
L = dict(olla=('colonial-earthenware-pot', .42, 1800), tinaja=('antique-stoneware-jug', .52, 1800), soga=('coiled-hemp-rope', .5, 2600), craneo=('cow-skull', .52, 2200), barril=('medieval-wooden-barrel', .95, 2200), barrica=('oak-wine-barrel', .85, 2000), balde=('rustic-wooden-bucket', .55, 1800), canasta=('wicker-basket', .62, 3000), cajon=('wooden-crate', .75, 1800),
  fogon=('unlit-campfire-log-pile', 1.0, 3000), tronco=('fallen-wooden-log', .85, 1200), caldero=('cast-iron-hanging-cauldron', .75, 2200), banco=('three-legged-wooden-stool', .44, 1400), escoba=('straw-broom', 1.35, 1200), trigo=('wheat-bundle', .85, 2600), carreton=('medieval-wooden-cart', 2.7, 7000), galera=('horse-drawn-carriage', 4.6, 12000), gallina=('brown-hen', .40, 3000), paloma=('city-pigeon', .27, 1800), pita=('agave-plant', 1.0, 3000), tuna=('prickly-pear-cactus', 1.0, 3000))
bpy.ops.wm.read_factory_settings(use_empty=True); T = 0
for n, (f, med, tri) in L.items():
    a = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{D}/{f}.glb'); bpy.context.view_layer.update(); N = [o for o in bpy.data.objects if o not in a]; M = [o for o in N if o.type == 'MESH']
    for o in M: o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix.Identity(4)
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in M: o.select_set(True)
    m = M[0]; bpy.context.view_layer.objects.active = m
    if len(M) > 1: bpy.ops.object.join()
    P = [v.co for v in m.data.vertices]; lo = Vector([min(p[k] for p in P) for k in range(3)]); hi = Vector([max(p[k] for p in P) for k in range(3)]); e = med / max(hi - lo)
    m.data.transform(Matrix.Scale(e, 4) @ Matrix.Translation(-Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)))); q = sum(len(p.vertices) - 2 for p in m.data.polygons)
    if q > tri: x = m.modifiers.new('d', 'DECIMATE'); x.ratio = tri / q; bpy.ops.object.modifier_apply(modifier='d')
    m.name = m.data.name = n; T += min(q, tri); print('OBJ', n, len(m.data.materials), [round(v * e, 2) for v in hi - lo])
    for o in [x for x in bpy.data.objects if x.type != 'MESH']: bpy.data.objects.remove(o)
print('TRI', T); bpy.ops.export_scene.gltf(filepath=SAL, export_format='GLB', export_animations=False)
