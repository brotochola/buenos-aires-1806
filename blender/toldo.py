"""Simula un toldo de lienzo atado de las cuatro puntas y guarda su forma en toldo.json (u, v, z). Lo usa plaza.py."""
import bpy, json, os, math
bpy.ops.wm.read_factory_settings(use_empty=True)
W, D_, NX, NY = 2.9, 2.4, 44, 36; V = []; F = []; alto = lambda b: 1.99 + .52 * b
for j in range(NY + 1):
    for i in range(NX + 1): a, b = i / NX, j / NY; V.append((-W / 2 + W * a, -D_ / 2 + D_ * b, alto(b) + .02 + .01 * math.sin(i * 1.7) * math.cos(j * 2.1)))
for j in range(NY):
    for i in range(NX): k = j * (NX + 1) + i; F.append((k, k + 1, k + NX + 2, k + NX + 1))
me = bpy.data.meshes.new('t'); me.from_pydata(V, [], F); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o)
g = o.vertex_groups.new(name='P'); q = lambda i, j: j * (NX + 1) + i
P = [q(i, j) for i in (0, 1, NX - 1, NX) for j in (0, 1, NY - 1, NY)] + [q(NX // 2, 0), q(NX // 2, NY)]; g.add(P, 1, 'REPLACE')
c = o.modifiers.new('c', 'CLOTH'); s = c.settings; s.quality = 7; s.mass = .35; s.tension_stiffness = s.compression_stiffness = 25; s.bending_stiffness = .25; s.vertex_group_mass = 'P'; s.shrink_min = s.shrink_max = -.035; s.air_damping = 2; c.collision_settings.use_self_collision = False
c.point_cache.frame_end = 70
for f in range(1, 71): bpy.context.scene.frame_set(f)
r = [tuple(round(x, 3) for x in v.co) for v in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices]
print('z', min(v[2] for v in r), max(v[2] for v in r)); json.dump({'nx': NX, 'ny': NY, 'v': r}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'toldo.json'), 'w'), separators=(',', ':'))
