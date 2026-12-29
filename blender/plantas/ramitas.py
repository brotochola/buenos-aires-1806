"""Ramitas con hojas escaneadas (ambientCG, CC0), fotografiadas desde arriba sobre un atlas: color, transparencia y normal.
Los arboles y las macetas se arman despues con tarjetas que usan estas fotos (ver vivero.py).
Uso: python ramitas.py <carpeta de hojas> <salida>"""
import bpy, sys, math, random, numpy as np
from mathutils import Vector, Matrix, Euler
from scipy import ndimage
from PIL import Image
H, OUT = sys.argv[-2], sys.argv[-1]; R = random.Random(1806); TAU = math.tau
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def img(n, m, raw=False):
    i = bpy.data.images.load(f'{H}/{n}/LeafSet{n}_1K-JPG_{m}.jpg', check_existing=True)
    if raw: i.colorspace_settings.name = 'Non-Color'
    return i
# ---- cada hoja del escaneo: su rectangulo, con el tallito abajo
def hojas(n, ang=0, chica=.012):
    a = np.asarray(Image.open(f'{H}/{n}/LeafSet{n}_1K-JPG_Opacity.jpg').convert('L')) > 110; l, k = ndimage.label(ndimage.binary_dilation(a, iterations=2)); T = a.shape[0]; L = []
    for i, s in enumerate(ndimage.find_objects(l)):
        y, x = np.nonzero(l[s] == i + 1)
        if len(y) < T * T * chica: continue
        c = math.radians(ang); d = np.array([math.sin(c), math.cos(c)]); p = np.stack([x + s[1].start, T - 1 - (y + s[0].start)], 1).astype(float); t = p @ d; q = p @ np.array([d[1], -d[0]])  # d: de la base a la punta, en uv
        L.append((d / T, np.array([d[1], -d[0]]) / T, t.min(), t.max(), q.min(), q.max()))
    return L
def mat(nombre, n=None, color=(1, 1, 1), tono=(.5, 1, 1), liso=None):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); mix = N.new('ShaderNodeMixShader'); tr = N.new('ShaderNodeBsdfTransparent'); em = N.new('ShaderNodeEmission'); K.new(tr.outputs[0], mix.inputs[1]); K.new(em.outputs[0], mix.inputs[2]); K.new(mix.outputs[0], o.inputs[0]); mix.inputs[0].default_value = 1
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .05; ao.samples = 8; g = N.new('ShaderNodeMath'); g.operation = 'POWER'; K.new(ao.outputs['AO'], g.inputs[0]); g.inputs[1].default_value = .8
    col = N.new('ShaderNodeMix'); col.data_type = 'RGBA'; col.blend_type = 'MULTIPLY'; col.inputs[0].default_value = 1; K.new(g.outputs[0], col.inputs[7])
    va = N.new('ShaderNodeAttribute'); va.attribute_name = 'tinte'; c2 = N.new('ShaderNodeMix'); c2.data_type = 'RGBA'; c2.blend_type = 'MULTIPLY'; c2.inputs[0].default_value = 1; K.new(va.outputs[0], c2.inputs[7])
    if n:
        u = N.new('ShaderNodeTexImage'); u.image = img(n, 'Color'); h = N.new('ShaderNodeHueSaturation'); h.inputs[0].default_value, h.inputs[1].default_value, h.inputs[2].default_value = tono; K.new(u.outputs[0], h.inputs['Color']); K.new(h.outputs[0], c2.inputs[6]); al = N.new('ShaderNodeTexImage'); al.image = img(n, 'Opacity', True); K.new(al.outputs[0], mix.inputs[0]); nt = N.new('ShaderNodeTexImage'); nt.image = img(n, 'NormalGL', True); nm = N.new('ShaderNodeNormalMap'); K.new(nt.outputs[0], nm.inputs[1]); nor = nm.outputs[0]
    else: c2.inputs[6].default_value = (*color, 1); nor = N.new('ShaderNodeNewGeometry').outputs['Normal']
    K.new(c2.outputs[2], col.inputs[6]); em2 = N.new('ShaderNodeVectorMath'); em2.operation = 'MULTIPLY_ADD'; K.new(nor, em2.inputs[0]); em2.inputs[1].default_value = em2.inputs[2].default_value = (.5, .5, .5)
    m['c'] = 1; m['f'] = (col.name, em2.name, em.name); return m
def modo(k):
    for m in bpy.data.materials:
        if 'f' in m: c, n, e = m['f']; N = m.node_tree; N.links.new(N.nodes[n].outputs[0] if k else N.nodes[c].outputs[2], N.nodes[e].inputs[0])
class M:  # malla que se va armando
    def __init__(s): s.v, s.f, s.u, s.m, s.c, s.ms = [], [], [], [], [], []
    def mm(s, m):
        if m not in s.ms: s.ms.append(m)
        return s.ms.index(m)
    def hoja(s, L, m, p, d, up, largo, ancho=1, cae=.25, plie=.25, t=1, tint=(1, 1, 1)):
        e, w, t0, t1, q0, q1 = L; d = d.normalized(); x = d.cross(up).normalized(); z = x.cross(d); W = largo * (q1 - q0) / (t1 - t0) * ancho; b = len(s.v); NL = 5; qm = (q0 + q1) / 2; mi = s.mm(m)
        for i in range(NL + 1):
            k = i / NL; c = p + d * largo * (k - cae * .25 * k * k) - z * largo * cae * k * k
            for j in (-1, 0, 1): s.v.append(c + x * (W / 2 * j * math.cos(plie)) + z * (W / 2 * abs(j) * math.sin(plie)))
        for i in range(NL):
            for j in (0, 1): a = b + i * 3 + j; s.f.append((a, a + 1, a + 4, a + 3)); s.m.append(mi); s.c.append(tint); s.u += [tuple(e * (t0 + (t1 - t0) * (i + di) / NL) + w * (q0 + (q1 - q0) * (j + dj) / 2)) for di, dj in ((0, 0), (0, 1), (1, 1), (1, 0))]
    def tubo(s, P, r, m, n=6, tint=(1, 1, 1)):
        b = len(s.v); mi = s.mm(m); u = Vector((.3, .2, 1)).normalized()
        for i, p in enumerate(P):
            d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); x = d.cross(u).normalized(); y = d.cross(x); q = r[i] if hasattr(r, '__len__') else r
            for j in range(n): a = j / n * TAU; s.v.append(p + (x * math.cos(a) + y * math.sin(a)) * q)
        for i in range(len(P) - 1):
            for j in range(n): s.f.append((b + i * n + j, b + i * n + (j + 1) % n, b + (i + 1) * n + (j + 1) % n, b + (i + 1) * n + j)); s.m.append(mi); s.c.append(tint); s.u += [(0, 0)] * 4
    def bola(s, c, r, m, eje=Vector((0, 0, 1)), largo=1, punta=0, tint=(1, 1, 1), n=18):
        b = len(s.v); mi = s.mm(m); q = Vector((0, 0, 1)).rotation_difference(eje).to_matrix()
        for i in range(n + 1):
            t = math.pi * i / n; z = math.cos(t); rr = math.sin(t) * (1 - punta * max(0, z) ** 6); z = z * largo + punta * .35 * max(0, z) ** 10
            for j in range(n): a = j / n * TAU; s.v.append(c + q @ Vector((rr * math.cos(a), rr * math.sin(a), z)) * r)
        for i in range(n):
            for j in range(n): s.f.append((b + i * n + j, b + (i + 1) * n + j, b + (i + 1) * n + (j + 1) % n, b + i * n + (j + 1) % n)); s.m.append(mi); s.c.append(tint); s.u += [(0, 0)] * 4
    def petalo(s, c, d, up, l, w, m, copa=.5, onda=0, t0=(1, 1, 1), t1=(1, 1, 1), diente=0):  # un petalo: chapa curva, con color de la base al borde
        d = d.normalized(); x = d.cross(up).normalized(); z = x.cross(d); b = len(s.v); mi = s.mm(m); A, B = 6, 6
        for i in range(A + 1):
            k = i / A; a_ = w * math.sin(math.pi * min(1, .16 + k * .72)) ** .8
            for j in range(B + 1): h = j / B * 2 - 1; kk = k * (1 - .10 * h * h * k) + (diente * (R.random() - .5) if i == A else 0); s.v.append(c + d * l * kk + x * a_ * h / 2 + z * l * (copa * (k * k * .6 + h * h * .22 * k) + onda * math.sin(h * 6 + k * 4) * k * .12))
        for i in range(A):
            for j in range(B): a = b + i * (B + 1) + j; s.f.append((a, a + 1, a + B + 2, a + B + 1)); s.m.append(mi); k = (i + .5) / A; s.c.append(tuple(p * (1 - k) + q * k for p, q in zip(t0, t1))); s.u += [(0, 0)] * 4
    def hace(s, n):
        me = bpy.data.meshes.new(n); me.from_pydata([tuple(v) for v in s.v], [], s.f); [me.materials.append(m) for m in s.ms]; me.polygons.foreach_set('material_index', s.m); me.polygons.foreach_set('use_smooth', [True] * len(s.f)); me.uv_layers.new().data.foreach_set('uv', [c for u in s.u for c in u]); a = me.color_attributes.new('tinte', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', [c for f, t in zip(s.f, s.c) for _ in f for c in (*t, 1)]); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
V = Vector; Z = V((0, 0, 1))
def sanas(L): return L if R.random() < .12 else [L[i] for i in SANAS]  # casi todas las hojas verdes; alguna manchada
SANAS = [1, 2, 4, 5]
def tono(): k = R.uniform(.78, 1.12); return (k * R.uniform(.92, 1.10), k, k * R.uniform(.85, 1.05))
def dire(a, z=0): return V((math.sin(a), math.cos(a), z))
CIT, ROS, JAZ, TOR = hojas('022'), hojas('001'), hojas('003'), hojas('009')
mCit = mat('citrico', '022', tono=(.5, 1.08, .62)); mRos = mat('rosal', '001', tono=(.49, 1.05, .60)); mJaz = mat('jazmin', '003', tono=(.49, 1.0, .70)); mTor = mat('toronjil', '009', tono=(.53, .95, .62))
tallo = mat('tallo', color=(.075, .085, .028)); lena = mat('lena', color=(.115, .082, .052)); fNar = mat('naranja', color=(.80, .235, .018)); fLim = mat('limon', color=(.80, .54, .035)); pet = mat('petalo', color=(1, 1, 1)); ver = mat('verde', color=(.07, .115, .030)); azu = mat('glauco', color=(.115, .165, .115))
def eje(l, n=9, c=.12): a = R.uniform(-c, c); return [V((l * a * math.sin(i / n * 2.4), l * i / n, .015 * math.sin(i / n * 3))) for i in range(n + 1)]
def rama_hojas(m, P, L, mt, lar, n, desde=.12, ang=.9, r=.0022, mtallo=tallo, z=.35, capas=1):
    m.tubo(P, [r * (1.6 - i / len(P)) for i in range(len(P))], mtallo)
    for i in range(n):
        k = desde + (1 - desde) * i / (n - 1); j = min(len(P) - 2, int(k * (len(P) - 1))); p = P[j].lerp(P[j + 1], k * (len(P) - 1) - j); s = 1 if i % 2 else -1; a = s * (ang * (1 - .75 * k ** 3) + R.uniform(-.25, .25)); d0 = (P[j + 1] - P[j]).normalized(); d = Matrix.Rotation(-a, 3, 'Z') @ d0; d.z = R.uniform(-.2, z); f = lar * R.uniform(.72, 1.1) * (1 - .25 * k); m.hoja(R.choice(sanas(L)), mt, p, d, (Z + V((R.uniform(-.5, .5), R.uniform(-.5, .5), 0))).normalized(), f, cae=R.uniform(.05, .35), plie=R.uniform(.1, .4), tint=tono())
def citrico(fruta=None, n=0, flor=0):
    m = M(); P = eje(.30); rama_hojas(m, P, CIT, mCit, .098, 13)
    for s in (-1, 1, -1, 1):
        k = R.randint(2, 6); d = dire(s * R.uniform(.55, .95)); l = R.uniform(.13, .20); Q = [P[k] + d * l * i / 5 + V((0, l * .12 * (i / 5) ** 2, .02 * i / 5)) for i in range(6)]; rama_hojas(m, Q, CIT, mCit, .090, 9)
    for i in range(n):
        c = V((R.choice((-1, 1)) * R.uniform(.03, .11), .10 + .17 * i / max(1, n - 1) + R.uniform(-.02, .02), .045)); k = R.uniform(.9, 1.08); m.bola(c, .034 if fruta is fNar else .028, fruta, dire(R.uniform(2, 4.2), .3).normalized(), 1.0 if fruta is fNar else 1.35, 0 if fruta is fNar else .7, (k, k * R.uniform(.9, 1.1), k)); m.tubo([c + V((0, .02, .02)), c + V((0, .06, 0))], .0015, tallo)
    return m, .46
def rosa(m, c, up, r, col, n=26):  # muchos petalos en espiral, apretados al centro
    up = up.normalized(); x = up.orthogonal().normalized(); y = up.cross(x)
    for i in range(n):
        k = i / (n - 1); a = i * 2.399; d = x * math.cos(a) + y * math.sin(a); ab = .12 + 1.15 * k ** 1.2; e = d * math.sin(ab) + up * math.cos(ab); v = R.uniform(.88, 1.1); m.petalo(c + d * r * .10 * k - up * r * .15 * k, e, (up * math.sin(ab) - d * math.cos(ab)), r * (.62 + .5 * k), r * (.55 + .55 * k), pet, .55, .25, tuple(q * v * .62 for q in col), tuple(min(1, q * v) for q in col))
def rosal(flor=0, bot=0):
    m = M(); P = eje(.30); m.tubo(P, .0026, tallo)
    for i in range(9):
        k = .06 + .9 * i / 8; j = min(8, int(k * 9)); p = P[j]; s = 1 if i % 2 else -1; d = dire(s * R.uniform(.7, 1.15) * (1 - .4 * k), .15); l = R.uniform(.085, .115); Q = [p + d * l * q / 5 + V((0, .012 * (q / 5) ** 2, .012 * q / 5)) for q in range(6)]; m.tubo(Q, .0009, tallo)
        for q, a in ((2, 1), (2, -1), (4, 1), (4, -1), (5, 0)): e = Matrix.Rotation(-a * 1.1, 3, 'Z') @ d; e.z = R.uniform(-.1, .3); m.hoja(R.choice(ROS), mRos, Q[q], e, Z, R.uniform(.036, .048), cae=R.uniform(.05, .3), tint=tono())
    for i in range(flor): rosa(m, V((R.uniform(-.02, .02) + (.09 if i else 0), .27 - .10 * i, .05)), V((R.uniform(-.5, .5), R.uniform(-.1, .5), 1)), R.uniform(.030, .037), (.86, .36, .42))
    for i in range(bot): c = V((-.10 + .05 * i, .20 + .05 * i, .04)); rosa(m, c, V((-.5, .8, .4)), .016, (.80, .24, .32), 9); m.tubo([P[6], c], .0012, tallo)
    return m, .42
def jazmin(flor=0):
    m = M(); P = eje(.40, 12, .3); m.tubo(P, .0016, tallo)
    for i in range(16):
        k = i / 15; j = min(11, int(k * 12)); s = 1 if i % 2 else -1; d = dire(s * R.uniform(.8, 1.3) * (1 - .5 * k), .1); l = R.uniform(.05, .08) * (1 - .3 * k); Q = [P[j] + d * l * q / 4 for q in range(5)]; m.tubo(Q, .0007, tallo)
        for q, a in ((1, 1), (1, -1), (2, 1), (2, -1), (3, 1), (3, -1), (4, 0)): e = Matrix.Rotation(-a * 1.05, 3, 'Z') @ d; e.z = R.uniform(-.1, .35); m.hoja(R.choice(JAZ), mJaz, Q[q], e, Z, R.uniform(.030, .042) * (1.35 if a == 0 else 1), cae=.15, tint=tono())
    for i in range(flor):
        c = P[min(12, 2 + int(11 * i / flor))] + V((R.uniform(-.05, .05), R.uniform(-.01, .02), .03 + R.uniform(0, .02))); u = V((R.uniform(-.5, .5), R.uniform(-.5, .5), 1)).normalized(); x = u.orthogonal().normalized(); y = u.cross(x); a0 = R.uniform(0, 6)
        for j in range(5): a = a0 + j / 5 * TAU; m.petalo(c, x * math.cos(a) + y * math.sin(a) + u * .1, u, .017, .011, pet, .1, 0, (.82, .80, .70), (.93, .92, .90))
        m.tubo([c, c - u * .02], .0012, mat_rosa)
    return m, .46
mat_rosa = mat('tubito', color=(.45, .20, .22))
def clavel(cols):  # mata vista de costado
    m = M()
    for i in range(120): a = R.uniform(-.95, .95); l = R.uniform(.07, .17) * (1 - .3 * abs(a)); p = V((R.uniform(-.05, .05), 0, R.uniform(-.03, .03))); d = dire(a, R.uniform(-.3, .3)).normalized(); Q = [p + d * l * q / 6 + V((math.copysign(1, a) * .03 * (q / 6) ** 2, -.02 * (q / 6) ** 3, 0)) for q in range(7)]; k = R.uniform(.7, 1.25); m.tubo(Q, [.0026 * math.sin(math.pi * (.25 + .74 * q / 6)) + .0003 for q in range(7)], azu, 4, (k, k, k))
    for i, co in enumerate(cols):
        a = (i / max(1, len(cols) - 1) - .5) * 1.0; l = R.uniform(.21, .29); Q = [dire(a * (q / 8) ** 1.2) * l * q / 8 + V((0, 0, .02)) for q in range(9)]; m.tubo(Q, .0014, azu); d = (Q[-1] - Q[-2]).normalized(); up = (d + Z * .55).normalized(); m.bola(Q[-1], .0065, azu, d, 1.7); x = up.orthogonal().normalized(); y = up.cross(x)
        for j in range(30): b = j * 2.399; ab = .15 + 1.2 * j / 30; e = (x * math.cos(b) + y * math.sin(b)) * math.sin(ab) + up * math.cos(ab); v = R.uniform(.8, 1.1); m.petalo(Q[-1] + d * .008, e, up * math.sin(ab) - (x * math.cos(b) + y * math.sin(b)) * math.cos(ab), .021, .017, pet, .2, 1.2, tuple(c * .55 * v for c in co), tuple(min(1, c * v) for c in co), .16)
    return m, .36
def toronjil():  # mata tupida de hoja redonda, de costado
    m = M()
    for i in range(15):
        a = R.uniform(-.75, .75); l = R.uniform(.14, .26); Q = [V((R.uniform(-.03, .03), 0, 0)) * (1 - q / 8) + dire(a * (q / 8) ** .8) * l * q / 8 + V((0, 0, R.uniform(-.004, .004))) for q in range(9)]; m.tubo(Q, .0015, ver)
        for q in range(2, 9):
            for s in (-1, 1): d = dire(a + s * R.uniform(.7, 1.3), R.uniform(-.2, .5)); m.hoja(R.choice(TOR), mTor, Q[q], d, (Z + dire(R.uniform(0, 6)) * .5).normalized(), R.uniform(.028, .048) * (1.15 - .06 * q), cae=.25, plie=.3, tint=tono())
    return m, .44
def sarmiento():  # parra en invierno: varas peladas con nudos
    m = M()
    for i in range(4):
        a = R.uniform(-.35, .35); l = R.uniform(.38, .46); w = R.uniform(0, 6); Q = [V((-.06 + .04 * i, 0, .01 * i)) + dire(a) * l * q / 14 + V((.012 * math.sin(q * 1.3 + w), 0, 0)) for q in range(15)]; k = R.uniform(.8, 1.3); m.tubo(Q, [.0042 * (1 - .55 * q / 14) * (1.35 if q % 3 == 0 else 1) for q in range(15)], lena, 7, (k * 1.5, k * 1.1, k * .8))
        for q in range(3, 14, 3): d = dire(a + R.choice((-1, 1)) * R.uniform(.6, 1.2)); g = [Q[q] + d * .05 * h / 9 + V((.010 * math.sin(h * 1.5), .010 * math.cos(h * 1.5), 0)) * (h / 9) for h in range(10)]; m.tubo(g, .0007, lena, 4)
    return m, .48
BL, CO, RJ = (.90, .88, .84), (.80, .22, .30), (.62, .03, .035)
FICHAS = [('naranjo', citrico()), ('naranjo_fruta', citrico(fNar, 3)), ('naranjo2', citrico()), ('limonero_fruta', citrico(fLim, 4)), ('rosal', rosal()), ('rosal_flor', rosal(2, 1)), ('rosal2', rosal(0, 2)), ('jazmin', jazmin()), ('jazmin_flor', jazmin(6)), ('jazmin2', jazmin(1)), ('clavel', clavel([RJ, CO, RJ, BL])), ('clavel2', clavel([BL, CO, CO])), ('toronjil', toronjil()), ('toronjil2', toronjil()), ('sarmiento', sarmiento()), ('sarmiento2', sarmiento())]
T = 512; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = T; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '8'; sc.cycles.transparent_max_bounces = 32
sc.world = bpy.data.worlds.new('w'); cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
A, B = Image.new('RGBA', (T * 4, T * 4)), Image.new('RGB', (T * 4, T * 4), (128, 128, 255)); import json; tab = {}
for i, (n, (m, lado)) in enumerate(FICHAS):
    o = m.hace(n); cd.ortho_scale = lado; cam.location = (0, lado / 2 - .012, 1)
    for k in (0, 1):
        modo(k); sc.view_settings.view_transform = 'Raw' if k else 'Standard'; sc.render.filepath = f'/tmp/ram{k}.png'; bpy.ops.render.render(write_still=True)
    a, b = Image.open('/tmp/ram0.png').convert('RGBA'), Image.open('/tmp/ram1.png').convert('RGBA'); q = np.asarray(a).astype(float); al = q[..., 3] / 255; ix = ndimage.distance_transform_edt(al < .5, return_distances=False, return_indices=True); rgb = q[..., :3][tuple(ix)]; nn = np.asarray(b).astype(float)[..., :3][tuple(ix)]  # el color sigue por fuera del borde: sin halo negro
    x, y = i % 4 * T, i // 4 * T; A.paste(Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype('uint8'), 'RGBA'), (x, y)); B.paste(Image.fromarray(nn.clip(0, 255).astype('uint8')), (x, y)); tab[n] = [i % 4 / 4, 1 - (i // 4 + 1) / 4, lado]; bpy.data.objects.remove(o); print('ficha', n, flush=True)
A.save(OUT + '/ramitas_c.png'); B.save(OUT + '/ramitas_n.png'); json.dump(tab, open(OUT + '/ramitas.json', 'w'))
