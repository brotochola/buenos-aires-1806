"""Pasa el esqueleto y las animaciones de los animales de vinish.dev (CC BY 4.0) a los modelos de mint.gg (CC0), que son más realistas.
Uso: python animales.py carpeta-con-los-glb salida.glb nombre modelo.glb esqueleto.glb largo_m"""
import bpy, sys, math, numpy as np
from mathutils import Vector, Matrix
from mathutils.kdtree import KDTree
D, SAL, NOM, MOD, ESQ, LARGO = sys.argv[1:7]; LARGO = float(LARGO)
bpy.ops.wm.read_factory_settings(use_empty=True)
def trae(f): a = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=D + '/' + f); bpy.context.view_layer.update(); return [o for o in bpy.data.objects if o not in a]
def hornea(o): o.data = o.data.copy(); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix.Identity(4)
E = trae(ESQ); arm = next(o for o in E if o.type == 'ARMATURE'); em = [o for o in E if o.type == 'MESH' and len(o.vertex_groups) > 3]
if arm.animation_data: arm.animation_data.action = None; [setattr(t, 'mute', True) for t in arm.animation_data.nla_tracks]
for p in arm.pose.bones: p.matrix_basis = Matrix.Identity(4)
bpy.context.view_layer.update()
P = []; W = []
for o in em:
    n = {g.index: g.name for g in o.vertex_groups}
    for v in o.data.vertices: P.append(o.matrix_world @ v.co); W.append({n[g.group]: g.weight for g in v.groups if g.weight > .01 and n[g.group] in arm.data.bones})
P = np.array(P); M = [o for o in trae(MOD) if o.type == 'MESH']
for o in M: hornea(o)
for x in bpy.context.selected_objects: x.select_set(False)
for o in M: o.select_set(True)
bpy.context.view_layer.objects.active = M[0]
if len(M) > 1: bpy.ops.object.join()
m = M[0]; Q = np.array([v.co for v in m.data.vertices]); largo = lambda A: (A.max(0) - A.min(0))
if (largo(P)[0] > largo(P)[1]) != (largo(Q)[0] > largo(Q)[1]): Q = Q[:, [1, 0, 2]] * [-1, 1, 1]
def cabeza(A):  # hacia donde mira: la parte alta y extrema del cuerpo
    e = 0 if largo(A)[0] > largo(A)[1] else 1; c = (A[:, e].max() + A[:, e].min()) / 2; h = A[A[:, 2] > A[:, 2].min() + largo(A)[2] * .8]; return e, np.sign(h[:, e].mean() - c)
eP, sP = cabeza(P); eQ, sQ = cabeza(Q)
if sP != sQ: Q[:, 0] *= -1; Q[:, 1] *= -1
# encaje por secciones: patas y lomo a la misma altura, mismo largo y ancho
def marco(A):  # usa percentiles para que cuernos y orejas no molesten
    return np.array([np.percentile(A[:, k], [2, 98]) for k in range(3)])
mP, mQ = marco(P), marco(Q); mP[2, 0], mQ[2, 0] = P[:, 2].min(), Q[:, 2].min()
R = np.stack([(Q[:, k] - mQ[k, 0]) / (mQ[k, 1] - mQ[k, 0]) * (mP[k, 1] - mP[k, 0]) + mP[k, 0] for k in range(3)], 1)
kd = KDTree(len(P)); [kd.insert(Vector(p), i) for i, p in enumerate(P)]; kd.balance(); H = [b.name for b in arm.data.bones]; ix = {h: i for i, h in enumerate(H)}; A = np.zeros((len(R), len(H)))
for i, p in enumerate(R):
    for co, j, d in kd.find_n(Vector(p), 5):
        for h, w in W[j].items(): A[i, ix[h]] += w / (d + .01)
A /= A.sum(1, keepdims=True); ed = np.array([e.vertices[:] for e in m.data.edges]); g = np.bincount(ed.ravel(), minlength=len(R))
# los vertices repetidos en las costuras tienen que pesar igual
cl = np.round(R, 4); _, inv = np.unique(cl, axis=0, return_inverse=True); inv = inv.ravel(); cn = np.bincount(inv)
for _ in range(9):
    S = np.zeros_like(A); np.add.at(S, ed[:, 0], A[ed[:, 1]]); np.add.at(S, ed[:, 1], A[ed[:, 0]]); A = .5 * A + .5 * S / np.maximum(g, 1)[:, None]; G = np.zeros((len(cn), len(H))); np.add.at(G, inv, A); A = (G / cn[:, None])[inv]
for v, p in zip(m.data.vertices, R): v.co = p
m.vertex_groups.clear(); gr = {h: m.vertex_groups.new(name=h) for h in H}
for i in range(len(R)):
    t = np.argsort(-A[i])[:4]; s = A[i, t].sum()
    for j in t:
        if A[i, j] > .005: gr[H[j]].add([i], A[i, j] / s, 'REPLACE')
x = m.modifiers.new('d', 'DECIMATE'); x.ratio = min(1, 11000 / sum(len(p.vertices) - 2 for p in m.data.polygons)); bpy.context.view_layer.objects.active = m; bpy.ops.object.modifier_apply(modifier='d')
mw = arm.matrix_world.copy()
for o in em: bpy.data.objects.remove(o)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o != m: bpy.data.objects.remove(o)
m.name = m.data.name = NOM; m.parent = arm; m.matrix_parent_inverse = mw.inverted(); a = m.modifiers.new('a', 'ARMATURE'); a.object = arm
for p in m.data.polygons: p.use_smooth = True
print('NOM', NOM, 'largo', largo(R).round(2), 'mira', eP, sP, [t.name for t in arm.animation_data.nla_tracks])
for t in list(arm.animation_data.nla_tracks):
    if not any(k == t.name.split('.')[0] for k in ('Idle', 'Walk', 'Graze', 'Eat', 'Eat Grass', 'Drink')): arm.animation_data.nla_tracks.remove(t)
for t in arm.animation_data.nla_tracks: t.name = t.name.split('.')[0]
bpy.ops.export_scene.gltf(filepath=SAL, export_format='GLB', export_animation_mode='NLA_TRACKS', export_force_sampling=False)
# vista previa caminando
s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .6, 1); l = bpy.data.lights.new('l', 'SUN'); l.energy = 3; lo = bpy.data.objects.new('l', l); lo.rotation_euler = (.9, .2, -.6); s.collection.objects.link(lo)
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = largo(R).max() * 1.25; co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; ct = Vector((R.max(0) + R.min(0)) / 2); co.location = ct + (Vector((9, 1.5, 1.5)) if eP == 1 else Vector((1.5, -9, 1.5))); co.rotation_euler = (ct - co.location).to_track_quat('-Z', 'Y').to_euler(); s.render.engine = 'CYCLES'; s.cycles.samples = 10; s.cycles.use_denoising = True; s.render.resolution_x = s.render.resolution_y = 420
for t in arm.animation_data.nla_tracks: t.mute = t.name != 'Walk'
for i, f in enumerate((4, 14)): s.frame_set(f); s.render.filepath = f'/tmp/p_{NOM}_{i}.png'; bpy.ops.render.render(write_still=True)
