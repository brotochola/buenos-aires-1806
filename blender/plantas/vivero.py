"""Arma las plantas con las ramitas del atlas: tronco y ramas de verdad, y hojas en tarjetas dobladas por el medio.
Uso: python vivero.py <carpeta con ramitas.json> <salida.blend>"""
import bpy, sys, json, math, random, numpy as np
from mathutils import Vector, Matrix
E_, OUT = sys.argv[-2], sys.argv[-1]; TAB = json.load(open(E_ + '/ramitas.json')); R = random.Random(12); TAU = math.tau; V = Vector; Z = V((0, 0, 1))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def nodos(n): m = bpy.data.materials.new(n); m.use_nodes = True; return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']
def im(p, raw=False):
    i = bpy.data.images.load(p, check_existing=True)
    if raw: i.colorspace_settings.name = 'Non-Color'
    return i
def m_hoja():
    m, N, K, b = nodos('ramitas'); t = N.new('ShaderNodeTexImage'); t.image = im(E_ + '/ramitas_c.png'); K.new(t.outputs[0], b.inputs['Base Color']); K.new(t.outputs[1], b.inputs['Alpha']); n = N.new('ShaderNodeTexImage'); n.image = im(E_ + '/ramitas_n.png', True); nm = N.new('ShaderNodeNormalMap'); K.new(n.outputs[0], nm.inputs[1]); K.new(nm.outputs[0], b.inputs['Normal']); b.inputs['Roughness'].default_value = .5; b.inputs['Transmission Weight'].default_value = 0
    tl = N.new('ShaderNodeBsdfTranslucent'); K.new(t.outputs[0], tl.inputs[0]); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .3; tr = N.new('ShaderNodeBsdfTransparent'); m2 = N.new('ShaderNodeMixShader'); K.new(t.outputs[1], m2.inputs[0]); K.new(tr.outputs[0], m2.inputs[1]); K.new(mx.outputs[0], m2.inputs[2]); K.new(b.outputs[0], mx.inputs[1]); K.new(tl.outputs[0], mx.inputs[2]); b.inputs['Alpha'].default_value = 1; K.remove(b.inputs['Alpha'].links[0]); K.new(m2.outputs[0], N['Material Output'].inputs[0]); return m
def m_liso(n, c, r=.9, bulto=0):
    m, N, K, b = nodos(n); b.inputs['Roughness'].default_value = r; ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 30; ns.inputs['Detail'].default_value = 8; cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*[q * .55 for q in c], 1); cr.color_ramp.elements[1].color = (*[min(1, q * 1.5) for q in c], 1); K.new(ns.outputs[0], cr.inputs[0]); K.new(cr.outputs[0], b.inputs['Base Color'])
    if bulto: bu = N.new('ShaderNodeBump'); bu.inputs[0].default_value = bulto; K.new(ns.outputs[0], bu.inputs['Height']); K.new(bu.outputs[0], b.inputs['Normal'])
    return m
HO = m_hoja(); CO = m_liso('corteza', (.13, .105, .075), .95, .5); PI = m_liso('pita', (.17, .235, .165), .6); TI = m_liso('tierra', (.05, .035, .022)); PA = m_liso('palo', (.17, .12, .08), .9, .3)
class P:
    def __init__(s): s.v, s.f, s.u, s.m, s.n, s.ms = [], [], [], [], [], []
    def mm(s, m):
        if m not in s.ms: s.ms.append(m)
        return s.ms.index(m)
    def tarjeta(s, n, p, d, up, k=1, cen=None, dobl=.35, ancho=1):  # una ramita: 4 triangulos, doblada en la nervadura; la normal mira hacia afuera de la copa
        u0, v0, lado = TAB[n]; d = d.normalized(); x = d.cross(up).normalized(); z = x.cross(d); L = lado * k; b = len(s.v); mi = s.mm(HO); dx = R.choice((-1, 1)); p = p - d * .012 * k
        for i in (0, 1):
            for j in (-1, 0, 1): q = p + d * L * i * (1 if j == 0 else .985) + x * L / 2 * j * math.cos(dobl) * ancho + z * L / 2 * (abs(j) * math.sin(dobl) - .0) - z * L * .10 * i; s.v.append(q); s.n.append(((q - cen).normalized() * .75 + z * .45).normalized() if cen is not None else (z + V((0, 0, .5))).normalized())
        for j in (0, 1): s.f.append((b + j, b + j + 1, b + 4 + j, b + 3 + j)); s.m.append(mi); s.u += [(u0 + .25 * (.5 + dx * (jj - 1) * .5), v0 + .25 * ii) for ii, jj in ((0, j), (0, j + 1), (1, j + 1), (1, j))]
    def tubo(s, Q, r, m, n=7, irr=0):
        b = len(s.v); mi = s.mm(m); L = 0
        for i, p in enumerate(Q):
            d = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); x = d.orthogonal().normalized() if i == 0 else (X - d * X.dot(d)).normalized(); X = x; y = d.cross(x)
            for j in range(n): a = j / n * TAU; o = x * math.cos(a) + y * math.sin(a); s.v.append(p + o * r[i] * (1 + irr * math.sin(a * 3 + i * .7) * .5 + irr * R.uniform(-.4, .4))); s.n.append(o)
        for i in range(len(Q) - 1):
            l = (Q[i + 1] - Q[i]).length
            for j in range(n): s.f.append((b + i * n + j, b + i * n + (j + 1) % n, b + (i + 1) * n + (j + 1) % n, b + (i + 1) * n + j)); s.m.append(mi); s.u += [(j / n, L * 2), ((j + 1) / n, L * 2), ((j + 1) / n, (L + l) * 2), (j / n, (L + l) * 2)]
            L += l
    def hace(s, nom, x=0, y=0):
        me = bpy.data.meshes.new(nom); me.from_pydata([tuple(q) for q in s.v], [], s.f); [me.materials.append(m) for m in s.ms]; me.polygons.foreach_set('material_index', s.m); me.uv_layers.new(name='uv').data.foreach_set('uv', [c for u in s.u for c in u]); me.polygons.foreach_set('use_smooth', [True] * len(s.f)); me.normals_split_custom_set_from_vertices([tuple(q) for q in s.n]); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); o.location = (x, y, 0); print(nom, sum(len(f) - 2 for f in s.f), 'tri', flush=True); return o
def crece(p, d, l, n, tuerce=.25, sube=.1):
    Q = [p.copy()]; d = d.normalized()
    for _ in range(n): d = (d + V((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))) * tuerce + Z * sube).normalized(); Q.append(Q[-1] + d * l / n)
    return Q
def frutal(h, fichas, denso=1, gr=.075, tarj=1.0):  # copa redonda que baja casi hasta el piso, como un naranjo de patio
    a = P(); c = V((0, 0, h * .60)); rx, rz = h * .37, h * .40; ft = h * .20; T = crece(V((0, 0, -.05)), Z, ft + .05, 5, .08); a.tubo(T, [gr * (1.45 - .45 * min(1, i / 2)) for i in range(6)], CO, 9, .16); n1 = 5; F = []
    for i in range(n1):
        an = i / n1 * TAU + R.uniform(-.3, .3); Q = crece(T[-1] - Z * .04 * i / n1, V((math.cos(an), math.sin(an), R.uniform(.9, 1.7))), h * .36, 6, .16, .06); a.tubo(Q, [gr * .62 * (1 - .62 * j / 6) for j in range(7)], CO, 6, .1); F.append((Q, 1))
        for k in range(6):
            q = Q[2 + k % 5]; b = an + R.uniform(-1.6, 1.6); S = crece(q, V((math.cos(b), math.sin(b), R.uniform(-.3, 1.2))), h * R.uniform(.18, .27), 4, .2, .02); a.tubo(S, [gr * .24 * (1 - .7 * j / 4) for j in range(5)], CO, 4); F.append((S, 2))
    pts = [q for Q, _ in F for q in Q[1:]]; n = int(760 * denso * (h / 4) ** 2)
    for i in range(n):  # tarjetas repartidas parejo en la cascara, colgadas de la rama mas cercana
        g = i * 2.39996; zz = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - zz * zz); o = V((r * math.cos(g), r * math.sin(g), zz)); k = R.uniform(.50, 1.0) ** .7 * (1 + .13 * math.sin(3 * g + 5 * zz) * r); q = c + V((o.x * rx, o.y * rx, o.z * rz)) * k
        if q.z < h * .17: continue
        t_ = V((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-.7, 1))); d = (t_ - o * t_.dot(o)).normalized() + o * R.uniform(.1, .8); d.normalize(); a.tarjeta(R.choices([f for f, _ in fichas], [w for _, w in fichas])[0], q - d * .22, d, (o + Z * .25 + V((R.uniform(-.35, .35), R.uniform(-.35, .35), 0))).normalized(), R.uniform(.95, 1.2) * tarj, c - Z * .3)
        if i % 7 == 0: s_ = min(pts, key=lambda w: (w - q).length); a.tubo([s_, s_.lerp(q, .5) + Z * .03, q], [.007, .005, .003], CO, 3)
    return a
def rosal(h, flores=.35, n=60, base=0):  # mata redonda: varas desde el pie y hojas en toda la copa
    a = P(); c = V((0, 0, base + h * .50)); r = h * .40
    for i in range(7): an = i / 7 * TAU + R.uniform(-.3, .3); Q = crece(V((0, 0, base - .02)), V((math.cos(an) * .5, math.sin(an) * .5, 1)), h * R.uniform(.55, .8), 5, .12, .1); a.tubo(Q, [.008 * (h / .9) ** .5 * (1 - .5 * j / 5) for j in range(6)], CO, 4)
    for i in range(n):
        g = i * 2.39996; zz = 1 - 1.75 * (i + .5) / n; q = math.sqrt(1 - zz * zz); o = V((q * math.cos(g), q * math.sin(g), zz)); p = c + V((o.x * r, o.y * r, o.z * h * .42)) * R.uniform(.35, .95); t_ = V((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-.2, 1.4))); d = ((t_ - o * t_.dot(o)).normalized() + o * R.uniform(.1, .8)).normalized()
        a.tarjeta('rosal_flor' if zz > -.35 and R.random() < flores else R.choice(('rosal', 'rosal2')), p - d * .16, d, (o + Z * .3).normalized(), R.uniform(.6, .85), c - Z * h * .35)
    return a
def mata(f, base, n=5, k=1, ab=.0):  # tarjetas paradas que se cruzan
    a = P()
    for i in range(n): b = i / n * math.pi + R.uniform(-.15, .15); up = V((math.cos(b), math.sin(b), 0)); a.tarjeta(R.choice(f), V((0, 0, base)) + up * R.uniform(-.03, .03), Z + up * ab, up, k * R.uniform(.9, 1.1), None, .15)
    return a
def trepadora(w, h, fichas, n):  # sobre una pared en y=0, hacia -y
    a = P()
    for i in range(4):
        Q = [V((-.1 + .06 * i, -.05, 0))]; tx = (i / 3 - .5) * w * .8
        for j in range(1, 13): Q.append(V((-.1 + .06 * i + (tx - Q[0].x) * (j / 12) ** 1.4 + .06 * math.sin(j * 1.1 + i * 2), -.05 - .02 * math.sin(j * 2.1 + i), h * .92 * j / 12)))
        a.tubo(Q, [.016 * (1 - .75 * j / 12) for j in range(13)], CO, 5, .1)
    for i in range(n):
        t = R.random() ** .75; z = h * (.10 + .90 * t); ww = w * (.22 + .78 * min(1, t * 1.25)); x = R.uniform(-.5, .5) * ww
        if R.random() < .5 * abs(2 * x / w) ** 3: continue
        an = R.uniform(-1.9, 1.9); d = V((math.sin(an), -.30, math.cos(an) * .9 - .15)); a.tarjeta(R.choices([f for f, _ in fichas], [q for _, q in fichas])[0], V((x, -R.uniform(.05, .20), z)), d, V((0, -1, .35)), R.uniform(.7, 1.0), V((x * .5, 1.2, z - .3)))
    return a
def parral(w=3.2, l=3.4, h=2.35):  # parra pelada sobre un parral de palo a pique
    a = P()
    for x in (-w / 2, w / 2):
        for y in (-l / 2, 0, l / 2): a.tubo([V((x, y, -.1)), V((x + .01, y, h * .5)), V((x, y, h))], [.055, .05, .045], PA, 7, .12)
        a.tubo([V((x, -l / 2 - .25, h)), V((x, 0, h + .02)), V((x, l / 2 + .25, h))], [.045] * 3, PA, 6, .1)
    for i in range(8): y = -l / 2 + l * i / 7; a.tubo([V((-w / 2 - .3, y, h + .07)), V((0, y + .02, h + .06)), V((w / 2 + .3, y - .01, h + .07))], [.026, .024, .022], PA, 5, .1)
    T = [V((w / 2 - .22, l / 2 - .3, -.05))]; [T.append(T[0] + V((.06 * math.sin(j * 1.2), .05 * math.cos(j * .9) - .05, (h + .15) * j / 9))) for j in range(1, 10)]; a.tubo(T, [.075 - .003 * j + .008 * math.sin(j * 2) for j in range(10)], CO, 8, .28)
    for i in range(6):
        an = math.pi + (i / 5) * 1.5 + .05; Q = crece(T[-1], V((math.cos(an), math.sin(an), 0)), R.uniform(2.6, 3.6), 11, .13, 0); Q = [V((max(-w / 2 - .2, min(w / 2 + .2, q.x)), max(-l / 2 - .2, min(l / 2 + .2, q.y)), h + .11 + .03 * math.sin(j + i))) for j, q in enumerate(Q)]; a.tubo(Q, [.026 * (1 - .7 * j / 11) for j in range(12)], CO, 5, .2)
        for j in range(2, 12):
            for _ in range(2): b = R.uniform(0, TAU); a.tarjeta(R.choice(('sarmiento', 'sarmiento2')), Q[j], V((math.cos(b), math.sin(b), R.uniform(-.05, .5))), Z, R.uniform(.9, 1.5), None, .2)
    return a
def pita(r=1.0):
    a = P(); mi = a.mm(PI); n = 34
    for i in range(n):
        k = i / n; an = i * 2.39996; el = .12 + 1.32 * k ** .8; L = r * (1.0 - .25 * k) * R.uniform(.9, 1.08); W = r * .115; d = V((math.cos(an), math.sin(an), 0)); x = V((-d.y, d.x, 0)); b = len(a.v); N = 9
        for j in range(N + 1):
            t = j / N; e = el + .30 * t * (1 - k) - .55 * max(0, t - .55) * (1 - k); q = d * (.05 * r + L * t * math.cos(e)) + Z * (.04 * r + L * t * math.sin(e)); w = W * (.75 + .9 * t - 1.55 * t ** 2.2) if j < N else .002; nn = (Z * math.cos(e) - d * math.sin(e))
            for s_, up in ((-1, .55), (0, 0), (1, .55), (0, -.35)): a.v.append(q + x * w * s_ + nn * w * up); a.n.append((nn * (1 if up >= 0 else -1) - x * s_ * .5).normalized())
        for j in range(N):
            for s_ in range(4): A_, B_ = b + j * 4, b + (j + 1) * 4; a.f.append((A_ + s_, B_ + s_, B_ + (s_ + 1) % 4, A_ + (s_ + 1) % 4)); a.m.append(mi); a.u += [(s_ / 4, j / N)] * 4
    return a
PLANTAS = {'naranjo': lambda: frutal(4.3, [('naranjo', 3), ('naranjo2', 3), ('naranjo_fruta', 2)]), 'limonero': lambda: frutal(3.3, [('naranjo', 3), ('naranjo2', 2), ('limonero_fruta', 2.4)], 1.05, .06, .92), 'rosal': lambda: rosal(1.25, .42, 95), 'rosal_maceta': lambda: rosal(.50, .42, 42, .19), 'jazmin': lambda: trepadora(2.6, 3.0, [('jazmin', 3), ('jazmin2', 3), ('jazmin_flor', 1.6)], 330), 'parral': parral, 'clavel_maceta': lambda: mata(['clavel', 'clavel2'], .185, 4, .95), 'toronjil_maceta': lambda: mata(['toronjil', 'toronjil2'], .18, 5, .85), 'pita': pita}
if __name__ == '__main__':
    for i, (n, f) in enumerate(PLANTAS.items()): f().hace(n, i * 5)
    bpy.ops.wm.save_as_mainfile(filepath=OUT)
