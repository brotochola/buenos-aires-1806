# Exporta los modelos bajados, ya aliviados, una vez cada uno. Las fotos quedan en 512 (1024 lo grande)
import bpy, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); bpy.ops.wm.open_mainfile(filepath=os.environ.get('SALE', '/tmp/pulperia.blend')); S = bpy.context.scene; vis = {}
for o in list(S.objects):
    if o.type == 'MESH' and o.data.name.startswith('pz__') and o.data.name not in vis: vis[o.data.name] = o.data
for o in list(S.objects): bpy.data.objects.remove(o)
GR = ('wooden_bookshelf_worn', 'wine_barrel_01'); usa = {}
for n, me in vis.items():
    o = bpy.data.objects.new(n, me); S.collection.objects.link(o)
    for m in me.materials:
        for nd in m.node_tree.nodes:
            if nd.type == 'TEX_IMAGE' and nd.image: usa[nd.image.name] = max(usa.get(nd.image.name, 0), 1024 if any(g in n for g in GR) else 256 if n in ('pz__ajo', 'pz__pan', 'pz__wooden_cutting_board', 'pz__carved_wooden_plate') else 512)
for n, t in usa.items():
    i = bpy.data.images[n]
    if max(i.size) > t: i.scale(max(1, i.size[0] * t // max(i.size)), max(1, i.size[1] * t // max(i.size)))
bpy.ops.export_scene.gltf(filepath='/tmp/cosas.glb', export_image_format='WEBP', export_image_quality=80, export_yup=True, export_apply=False); print(os.path.getsize('/tmp/cosas.glb') // 1024, 'KB', len(vis))
