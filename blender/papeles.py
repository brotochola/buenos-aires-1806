"""Busca lugares lisos en las paredes para bandos, pasquines y pintadas y los guarda en papeles.json: x, y, z, normal x, normal z, tipo (1 pintada), número, giro."""
import bpy, json, os, random, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
A = os.path.dirname(os.path.abspath(__file__)); R = random.Random(1806); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A + '/plaza.glb'); bpy.context.view_layer.update()
V = []; F = []; N = []
for o in bpy.data.objects:
    if o.type != 'MESH' or o.name.startswith('pz_'): continue
    b = len(V); V += [o.matrix_world @ v.co for v in o.data.vertices]; F += [[b + i for i in p.vertices] for p in o.data.polygons]; m = o.name.split('__')[1] if '__' in o.name else o.name; N += [m] * len(o.data.polygons)
T = BVHTree.FromPolygons(V, F)
P = [(.34, .47, 1.72), (.34, .26, 1.72), (.33, .44, 1.72), (.26, .18, 1.72), (.34, .47, 1.72), (.34, .26, 1.72)]; G = [(1.5, .61, 1.5), (.55, .43, 1.5), (.62, .50, 1.5), (.32, .46, 1.5), (1.35, .35, 1.5)]
def toca(x, y, z, dx, dz):  # ejes de three.js
    h, n, i, t = T.ray_cast(Vector((x, -z, y)), Vector((dx, -dz, 0)), 46)
    if h is None or not N[i].split('.')[0] in ('cal', 'cal_rosa', 'cal_ocre', 'cal_gris', 'ladrillo', 'tapia', 'ladrillo_fuerte'): return None
    if n.dot(Vector((dx, -dz, 0))) > 0: n = -n
    return (h.x, h.z, -h.y, n.x, -n.y, t) if abs(n.z) < .1 and n.dot(Vector((dx, -dz, 0))) < -.96 else None
L = []; cu = [0, 0]
for i in range(60000):
    if len(L) >= 64: break
    este = R.random() < .62; x = R.uniform(-62, 62); z = R.uniform(18, 63) if este else R.uniform(-145, -19); dx, dz = R.choice([(0, -1), (0, -1), (1, 0), (-1, 0)] if este else [(0, -1), (1, 0), (-1, 0), (0, 1), (0, 1)]); g = 1 if cu[1] < cu[0] * .5 else 0; k = cu[g]; w, h, y0 = (G if g else P)[k % len(G if g else P)]; y = y0 + R.uniform(0, .16)
    c = toca(x, y, z, dx, dz)
    if not c or c[5] < 1 or any(math.dist(c[:3], l[:3]) < 1.4 for l in L): continue
    ok = True
    for a in (-1, 1):
        for b in (-1, 0, 1):
            q = toca(x + abs(dz) * a * (w / 2 + .05), y + b * h / 2, z + abs(dx) * a * (w / 2 + .05), dx, dz); ok = ok and bool(q) and abs(q[5] - c[5]) < .02
    # que ninguna reja ni puerta quede encima
    if not ok: continue
    L.append([round(v, 3) for v in (*c[:5], g, k, R.uniform(-.045, .045))]); cu[g] += 1
print('PAP', len(L), cu, i); json.dump(L, open(os.path.dirname(A) + '/mundo/plaza/papeles.json', 'w'), separators=(',', ':'))
