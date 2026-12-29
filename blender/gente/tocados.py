# Lo que va en la cabeza y el cuello en 1806: pañuelo atado (el pueblo), panza de burro (paisano), galera (señor) y corbatin.
# Todo se calcula sobre la cabeza real: rayos desde afuera hasta tocar la piel o el pelo.
from mathutils.bvhtree import BVHTree
def _toca(objs):
    dg = bpy.context.evaluated_depsgraph_get(); L = [(BVHTree.FromObject(o, dg), o.matrix_world.copy(), o.matrix_world.inverted()) for o in objs]
    def f(p, d):  # primer choque viniendo de afuera
        m = None
        for t, M, I in L:
            h = t.ray_cast(I @ p, (I.to_3x3() @ d).normalized())[0]
            if h is not None:
                h = M @ h
                if m is None or (h - p).length < (m - p).length: m = h
        return m
    return f
def _hace(nom, V, F, U, m, liso=True):
    me = bpy.data.meshes.new(nom); me.from_pydata([tuple(v) for v in V], [], F); l = me.uv_layers.new(name='UVMap')
    for i, q in enumerate(me.loops): l.data[i].uv = U[q.vertex_index]
    for p in me.polygons: p.use_smooth = liso
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); return o
def tex_panuelo(p, fondo, lunar, n=512, tipo='lunares'):
    from PIL import Image
    g = np.random.default_rng(4); y, x = np.mgrid[0:n, 0:n]; im = np.tile(np.array(fondo, float), (n, n, 1)); im *= (1 + .07 * np.where((x // 2 + y // 2) % 2, 1, -1))[..., None] * g.normal(1, .05, (n, n, 1))
    if tipo == 'lunares': q = n // 8; a, b = (x % q) - q / 2, ((y + (x // q % 2) * q // 2) % q) - q / 2; m = a * a + b * b < (q * .16) ** 2
    elif tipo == 'listas': m = (x % (n // 5) < n // 16) | (y % (n // 5) < n // 22)
    else: m = np.zeros((n, n), bool)
    im[m] = np.array(lunar) * g.normal(1, .06, (int(m.sum()), 1)); Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).save(p); return p
def panuelo(H, piel, pelo, zfrente, m, atras=.085, aire=.006, colas=.15, alto_pelo=.012):
    """Pañuelo atado a la nuca. Devuelve la malla, y corta el pelo que queda debajo."""
    I = H.inverted(); tp = _toca([piel]); th = _toca([piel] + pelo); R3 = H.to_3x3(); zf = (I @ zfrente).z; P = [I @ (piel.matrix_world @ v.co) for v in piel.data.vertices]; L = [p for p in P if abs(p.z - zf) < .015 and abs(p.x) < .14]
    x0, x1, y0, y1 = min(p.x for p in L), max(p.x for p in L), min(p.y for p in L), max(p.y for p in L); c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, zf - .012)); N, K = 96, 22; ry = (y1 - y0) / 2
    borde = lambda a: zf - atras * (.5 - .5 * math.cos(a)) ** 1.25      # a = 0 al frente, pi en la nuca
    r = np.zeros((K, N)); D = {}
    for i in range(N):
        a = 6.28318 * i / N; dx, dy = math.sin(a), -math.cos(a); rr = ry * .98; e0 = math.atan2(borde(a) - c.z, rr)
        for k in range(K):
            e = e0 + (math.pi / 2 - e0) * (k / (K - 1)); d = Vector((dx * math.cos(e), dy * math.cos(e), math.sin(e))); D[k, i] = d; o = H @ (c + d * .4); w = -(R3 @ d); s = tp(o, w); h = th(o, w); s = ((I @ s) - c).length if s else .1; h = ((I @ h) - c).length if h else s; r[k, i] = min(h, s + alto_pelo) + aire
    for _ in range(5): r[1:-1] = r[1:-1] * .4 + .15 * (r[:-2] + r[2:] + np.roll(r[1:-1], 1, 1) + np.roll(r[1:-1], -1, 1)); r[0] = r[0] * .5 + .25 * (np.roll(r[0], 1) + np.roll(r[0], -1)); r[-1] = r[-1].mean()
    nudo = Vector((0, 1, -.25)).normalized(); V, U, F = [], [], []; g = np.random.default_rng(7); f = g.uniform(0, 6.28, 5)
    def pliegue(d):  # arrugas que nacen del nudo
        q = d - nudo * d.dot(nudo); an = math.atan2(q.x, q.z); ce = max(0, d.dot(nudo)); return .0032 * math.sin(an * 9 + f[0] + 1.6 * math.sin(an * 2)) * (.25 + ce) + .0018 * math.sin(an * 17 + f[1]) * ce + .0012 * math.sin(d.x * 40 + d.z * 31 + f[2])
    filas = [(0, -.0045), (0, .0015)] + [(k, 0) for k in range(1, K)]      # el borde va doblado hacia adentro
    for j, (k, ex) in enumerate(filas):
        for i in range(N): d = D[k, i]; q = c + d * (r[k, i] + ex + pliegue(d) + (.0022 if k == 1 else 0)); q.z -= .003 if j == 0 else 0; V.append(H @ q); U.append((q.x * 3.2 + .5, q.y * 3.2 + q.z * 1.2 + .5))
    M = len(filas); F = [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(M - 1) for i in range(N)]
    n0 = N // 2; ap = I @ V[N + n0]; n = len(V)
    for a in range(7):  # el nudo
        for b in range(10): t, u = math.pi * a / 6, 6.28318 * b / 10; k = 1 + .18 * math.sin(3 * u + a); V.append(H @ (ap + Vector((.021 * math.cos(t), .006 + .014 * math.sin(t) * math.cos(u) * k, .013 * math.sin(t) * math.sin(u) * k)))); U.append((a / 9, b / 9))
    F += [(n + a * 10 + b, n + a * 10 + (b + 1) % 10, n + (a + 1) * 10 + (b + 1) % 10, n + (a + 1) * 10 + b) for a in range(6) for b in range(10)]
    for s in (-1, 1):  # las dos puntas
        n = len(V); la = colas * (1 if s > 0 else .8)
        for a in range(9):
            t = a / 8; an = .012 + .030 * math.sin(min(1, t * 1.5) * 1.57) * (1 - .55 * t * t)
            for b in range(5): u = (b - 2) / 2; V.append(H @ (ap + Vector((s * (.008 + .030 * t) + u * an, .010 + .020 * math.sin(t * 2.2) + .007 * math.cos(u * 3 + t * 4 + s), -la * t - .012 * abs(u) * t)))); U.append((b / 12 + (.4 if s > 0 else 0), t * .55))
        F += [(n + a * 5 + b, n + a * 5 + b + 1, n + a * 5 + b + 6, n + a * 5 + b + 5) for a in range(8) for b in range(4)]
    for o in pelo: recorta(o, lambda p: (lambda q: q.z > borde(math.atan2(q.x - c.x, -(q.y - c.y))) + .006)(I @ p))
    o = _hace('panuelo', V, F, U, m); x = o.modifiers.new('espesor', 'SOLIDIFY'); x.thickness = .0018; x.offset = -1; return o
PERFIL = {  # (afuera de la medida de la cabeza, alto), de la punta del ala a la tapa
    'panza': [(.030, -.012), (.029, -.006), (.015, -.002), (.004, .000), (.000, .006), (-.001, .030), (-.005, .062), (-.011, .092), (-.020, .116), (-.033, .132), (-.052, .141), (-.074, .144)],
    'galera': [(.052, .010), (.050, .013), (.036, .003), (.018, -.002), (.005, .000), (.000, .006), (-.002, .03), (-.004, .07), (-.004, .09), (-.001, .115), (.001, .124), (-.004, .1265), (-.045, .128), (-.075, .1285)]}
def sombrero_de(tipo, H, cabeza, zfrente, m, cinta=None, incl=-6, hebilla=None):
    I = H.inverted(); P = [I @ p for p in cabeza]; zf = (I @ zfrente).z; L = [p for p in P if abs(p.z - zf) < .014]; x0, x1 = min(p.x for p in L), max(p.x for p in L); y0, y1 = min(p.y for p in L), max(p.y for p in L); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; rx, ry = (x1 - x0) / 2 + .004, (y1 - y0) / 2 + .004
    N = 96; g = np.random.default_rng(3); f = g.uniform(0, 6.28, 6); V, U, F = [], [], []; pf = PERFIL[tipo]; hz = pf[-1][1]; tosco = 1 if tipo == 'panza' else .12
    alto = max(1, (max(p.z for p in P) - zf + .006) / (hz * .96)); C = Matrix.Translation((cx, cy, zf)); G_ = H @ C @ Matrix.Rotation(math.radians(incl), 4, 'X') @ Matrix.Rotation(math.radians(3), 4, 'Y') @ C.inverted()
    for k, (d, z) in enumerate(pf):
        for i in range(N):
            a = 6.28318 * i / N; w = max(d, 0) / pf[0][0]; o = tosco * (w * (.007 * math.sin(2 * a + f[0]) + .005 * math.sin(3 * a + f[1]) + .003 * math.sin(7 * a + f[2])) + (1 - w) * min(1, z / .05) * (.003 * math.sin(3 * a + f[3] + z * 20) + .002 * math.sin(5 * a + f[4] - z * 33))); zz = z * alto + tosco * w * (.008 * math.sin(2 * a + f[5]) + .004 * math.sin(5 * a + f[1]))
            if tipo == 'galera' and w > .3: zz += .013 * w * abs(math.sin(a)) ** 2 - .004 * w * math.cos(a) ** 2      # ala levantada a los costados
            V.append(G_ @ Vector((cx + (rx + d + o) * math.cos(a), cy + (ry + d + o) * math.sin(a), zf + zz))); U.append((a / 6.28318 * 3, z * 8 + w))
    n = len(V); V.append(G_ @ Vector((cx, cy, zf + (hz + .002) * alto))); U.append((.5, 2)); K = len(pf); F = [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(K - 1) for i in range(N)] + [((K - 1) * N + i, (K - 1) * N + (i + 1) % N, n) for i in range(N)]
    s = _hace('sombrero', V, F, U, m); x = s.modifiers.new('espesor', 'SOLIDIFY'); x.thickness = .003; x.offset = 1
    if cinta:
        al = .030 if tipo == 'galera' else .012; B, W = [], []
        for e, z in ((.0042, .004), (.0052, .007), (.0048, al - .003), (.0035, al)):
            for i in range(N): a = 6.28318 * i / N; B.append(G_ @ Vector((cx + (rx + e) * math.cos(a), cy + (ry + e) * math.sin(a), zf + z))); W.append((i / N * 3, z * 9))
        _hace('cinta', B, [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(3) for i in range(N)], W, cinta)
    if hebilla: 
        B, Q = [], []; y = -(ry + .0075)
        for (a0, a1, b0, b1) in ((-.016, .016, .001, .006), (-.016, .016, .029, .034), (-.016, -.011, .001, .034), (.011, .016, .001, .034)):
            n = len(B); B += [G_ @ Vector((cx + a, cy + y - e, zf + b)) for e in (0, .003) for a, b in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))]; Q += [tuple(n + i for i in q) for q in ((4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
        _hace('hebilla', B, Q, [(0, 0)] * len(B), hebilla, False)
    return s
def corbatin(r, piel, m, abajo=-.022, arriba=.030):
    """Vueltas de batista blanca alrededor del cuello, con moño chico."""
    t = _toca([piel]); a0 = r.pose.bones['neck_01'].head.copy(); a1 = r.pose.bones['head'].head.copy(); ej = (a1 - a0).normalized(); N, K = 64, 9; V, U, F = [], [], []; X = Vector((1, 0, 0)); Y = ej.cross(X).normalized(); g = np.random.default_rng(2); f = g.uniform(0, 6.28, 4)
    for k in range(K):
        s = k / (K - 1); c = a0 + ej * (abajo + (arriba - abajo) * s + .012)
        for i in range(N):
            a = 6.28318 * i / N; d = X * math.sin(a) - Y * math.cos(a) * (1 if (-Y).y < 0 else -1); h = t(c + d * .3, -d); R = min((h - c).length, .092) if h else .06; e = .006 + .003 * math.sin(s * 9.4 + .5 * math.sin(a * 2 + f[0])) + .0015 * math.sin(a * 5 + s * 7 + f[1]) - (.004 if k in (0, K - 1) else 0); V.append(c + d * (R + e)); U.append((i / N * 3, s * .6))
    F = [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(K - 1) for i in range(N)]; fr = min(V[2 * N:4 * N], key=lambda p: p.y); c = Vector((0, fr.y - .003, fr.z - .004))
    for s in (-1, 1):
        n = len(V)
        for a in range(6):
            q = a / 5
            for b in range(5): u = (b - 2) / 2; V.append(c + Vector((s * (.004 + .034 * q), -.004 - .008 * math.sin(q * 3.1), u * (.006 + .013 * q) - .012 * q + .002 * math.sin(u * 5 + q * 6)))); U.append((q * .3, b / 9))
        F += [(n + a * 5 + b, n + a * 5 + b + 1, n + a * 5 + b + 6, n + a * 5 + b + 5) for a in range(5) for b in range(4)]
    o = _hace('corbatin', V, F, U, m); x = o.modifiers.new('espesor', 'SOLIDIFY'); x.thickness = .0025; x.offset = 0; return o

def tex_encaje(p, n=1024):
    """Encaje negro: tul liso y una guarda de flores en el borde. Opaco: el dibujo se ve por diferencia de brillo."""
    from PIL import Image
    y, x = np.mgrid[0:n, 0:n] / n; d = np.minimum(np.minimum(x, 1 - x) * 1.85, np.minimum(y, 1 - y)); im = np.full((n, n), .022) * (1 + .5 * (np.sin(x * 700) * np.sin(y * 700) > .2)); s = np.where(np.minimum(x, 1 - x) * 1.85 < np.minimum(y, 1 - y), y, x * 1.85); u = (s * 14) % 1 - .5; v = (d - .075) * 14
    r = np.hypot(u, v); a = np.arctan2(v, u); flor = r < .30 + .10 * np.cos(6 * a); im[flor & (d < .16)] = .062; im[(r < .09)] = np.where(d[r < .09] < .16, .02, im[r < .09]); im[(d > .150) & (d < .158)] = .06; im[d < .018 + .010 * np.sin(s * 200)] = .06
    Image.fromarray((np.clip(np.sqrt(im)[..., None] * [1, .97, 1.02], 0, 1) * 255).astype('uint8')).save(p); return p
def mota(H, piel, zfrente, m):
    """Pelo mota corto: una capa rugosa pegada al cuero cabelludo, con la linea de nacimiento real."""
    I = H.inverted(); t = _toca([piel]); R3 = H.to_3x3(); zf = (I @ zfrente).z; L = [p for p in (I @ (piel.matrix_world @ v.co) for v in piel.data.vertices) if abs(p.z - zf) < .015 and abs(p.x) < .14]; c = Vector((sum((min(p.x for p in L), max(p.x for p in L))) / 2, sum((min(p.y for p in L), max(p.y for p in L))) / 2, zf - .012)); ry = (max(p.y for p in L) - min(p.y for p in L)) / 2; N, K = 150, 46; V, U = [], []; g = np.random.default_rng(6)
    def borde(a): a = abs((a + math.pi) % (2 * math.pi) - math.pi); return zf + float(np.interp(a, [0, .5, .85, 1.05, 1.25, 1.5, 1.75, 2.1, 3.15], [.026, .022, .004, -.030, -.046, -.020, -.030, -.062, -.080]))
    ru = g.normal(0, 1, (K, N)); ru = (ru + np.roll(ru, 1, 1) + np.roll(ru, 1, 0)) / 1.7
    for k in range(K):
        for i in range(N):
            a = 6.28318 * i / N; dx, dy = math.sin(a), -math.cos(a); e0 = math.atan2(borde(a) - c.z, ry); q = k / (K - 1); e = e0 + (math.pi / 2 - e0) * q; d = Vector((dx * math.cos(e), dy * math.cos(e), math.sin(e))); h = t(H @ (c + d * .4), -(R3 @ d)); s = ((I @ h) - c).length if h else .1; V.append(H @ (c + d * (s + min(1, k / 3) * (.0085 + .0016 * ru[k, i]) - (.002 if k == 0 else 0)))); U.append((i / N * 4, q * 2))
    return _hace('fijo_pelo', V, [(k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i) for k in range(K - 1) for i in range(N)], U, m)
def tex_mota(p, c, n=512):
    from PIL import Image
    g = np.random.default_rng(3); a = g.random((n // 4, n // 4)); a = np.asarray(Image.fromarray((a * 255).astype('uint8')).resize((n, n), 3)) / 255.; b = g.random((n, n)); Image.fromarray((np.clip((.45 + 1.1 * a * a + .35 * b)[..., None] * np.array(c), 0, 1) * 255).astype('uint8')).save(p); return p
def cuello(r, piel, m, alto=.040, vuelo=.026, abre=.62):
    """Cuello volcado del saco: sube por la nuca y cae sobre los hombros, abierto adelante."""
    t = _toca([piel]); a0 = r.pose.bones['neck_01'].head.copy(); ej = (r.pose.bones['head'].head - a0).normalized(); X = Vector((1, 0, 0)); Y = ej.cross(X).normalized(); s_ = 1 if (-Y).y < 0 else -1; N = 60; V, U = [], []; pf = [(.012, -.030), (.012, -.008), (.013, alto * .6), (.016, alto), (.021, alto * 1.02), (.027, alto * .7), (.036, alto * .2), (.044, -.012), (.048, -.026)]
    for k, (d_, z) in enumerate(pf):
        for i in range(N + 1):
            a = abre + (6.28318 - 2 * abre) * i / N; fr = max(0, math.cos(a)); d = X * math.sin(a) - Y * math.cos(a) * s_; c = a0 + ej * .012; h = t(c + d * .3, -d); R = min((h - c).length, .085) if h else .065; V.append(c + d * (R + d_ * (1 + .35 * fr) + .012 * fr) + ej * (z * (1 - .35 * fr) - .030 * fr) + Vector((0, 0, -.018 * fr))); U.append((i / N * 2, k / 9))
    o = _hace('cuello', V, [(k * (N + 1) + i, k * (N + 1) + i + 1, (k + 1) * (N + 1) + i + 1, (k + 1) * (N + 1) + i) for k in range(len(pf) - 1) for i in range(N)], U, m); x = o.modifiers.new('espesor', 'SOLIDIFY'); x.thickness = .003; x.offset = 1; return o
def chaleco(r, piel, m, m2):
    """Chaleco: la forma del torso inflada dos centimetros, sin mangas, escote en V y botones."""
    import bmesh
    B = {x.name: x.head.copy() for x in r.pose.bones}; o = piel.copy(); o.data = piel.data.copy(); o.name = 'chaleco'; o.hide_render = False; bpy.context.scene.collection.objects.link(o); o.modifiers.clear(); ix = {g.index: g.name for g in o.vertex_groups}; z0, z1 = B['pelvis'].z - .02, B['clavicle_l'].z + .055; zv = B['spine_03'].z + .035
    def fuera(v):
        w = {ix[g.group]: g.weight for g in v.groups}; br = sum(x for n, x in w.items() if n.split('_')[0] in ('upperarm', 'lowerarm', 'hand')); p = v.co; return p.z < z0 or p.z > z1 or br > .42 or (p.y < B['spine_03'].y and p.z > zv and abs(p.x) < .008 + (p.z - zv) * .42)
    mal = {v.index for v in o.data.vertices if fuera(v)}; nor = [v.normal.copy() for v in o.data.vertices]
    for v in o.data.vertices: v.co += nor[v.index] * .024
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in mal], context='VERTS')
    for _ in range(5): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(o.data); bm.free(); o.data.materials.clear(); o.data.materials.append(m); escala_uv(o, .3)
    for p in o.data.polygons: p.material_index = 0; p.use_smooth = True
    x = o.modifiers.new('espesor', 'SOLIDIFY'); x.thickness = .004; x.offset = 1; bpy.context.view_layer.update(); t = _toca([o]); L = []
    for j in range(8):
        h = t(Vector((.004, -1, z0 + .05 + (zv - z0 - .065) * j / 7)), Vector((0, 1, 0)))
        if h is not None: L.append((h, Vector((0, -1, 0))))
    botones('botones', L, m2, .0065); return o
def patillas(H, piel, zfrente, m):
    """Patillas anchas hasta media mejilla, a la moda de 1800."""
    I = H.inverted(); t = _toca([piel]); R3 = H.to_3x3(); zf = (I @ zfrente).z; L = [p for p in (I @ (piel.matrix_world @ v.co) for v in piel.data.vertices) if abs(p.z - zf) < .015 and abs(p.x) < .14]; c = Vector((0, sum((min(p.y for p in L), max(p.y for p in L))) / 2, 0)); g = np.random.default_rng(8); V, F, U = [], [], []; NI, NK = 16, 34
    for s in (-1, 1):
        n = len(V)
        for k in range(NK):
            q = k / (NK - 1); z = zf - .012 - .088 * q; a0 = 1.42 - .30 * q; an = .16 + .13 * math.sin(q * 2.6)
            for i in range(NI):
                w = i / (NI - 1) * 2 - 1; a = a0 + w * an; d = Vector((s * math.sin(a), -math.cos(a), 0)); b = Vector((c.x, c.y, z)); h = t(H @ (b + d * .3), -(R3 @ d)); R = ((I @ h) - b).length if h else .07; fino = max(0, 1 - w * w) ** .5 * min(1, 5 * (1 - q)); V.append(H @ (b + d * (R - .0012 + fino * (.0042 + .0011 * g.normal())))); U.append((i / 14, k / 14))
        F += [((n + k * NI + i, n + k * NI + i + 1, n + (k + 1) * NI + i + 1, n + (k + 1) * NI + i)) for k in range(NK - 1) for i in range(NI - 1)]
    return _hace('patillas', V, F, U, m)
def chorrera(r, objs, m):
    """Volados de batista que bajan del corbatin hasta el chaleco."""
    t = _toca(objs); a0 = r.pose.bones['neck_01'].head; za, zb = a0.z + .004, a0.z - .165; NK, NI = 40, 25; V, U, F = [], [], []
    for k in range(NK):
        q = k / (NK - 1); z = za + (zb - za) * q; an = (.022 + .026 * math.sin(min(1, q * 1.7) * 1.57)) * (1 - .35 * max(0, q - .7) / .3)
        for i in range(NI): w = i / (NI - 1) * 2 - 1; x = w * an; h = t(Vector((x, -1, z)), Vector((0, 1, 0))); y = h.y if h else a0.y - .06; o = .007 + abs(w) ** 1.5 * (.007 + .0085 * math.sin(q * 46 + (0 if w < 0 else 1.7))); V.append(Vector((x + .004 * abs(w) * math.sin(q * 46 + 1), y - o, z + .006 * abs(w) * math.cos(q * 46)))); U.append((w * .2, q * .7))
    F = [(k * NI + i, k * NI + i + 1, (k + 1) * NI + i + 1, (k + 1) * NI + i) for k in range(NK - 1) for i in range(NI - 1)]
    for k in range(1, NK - 1):
        for i in range(1, NI - 1): n = k * NI + i; V[n].y = min(V[n].y, (V[n - 1].y + V[n + 1].y) / 2 + .002)
    o = _hace('chorrera', V, F, U, m); x = o.modifiers.new('espesor', 'SOLIDIFY'); x.thickness = .0014; x.offset = 0; return o
def botones(nom, puntos, m, rad=.0085):
    V, F, U = [], [], []
    for p, n_ in puntos:
        n_ = n_.normalized(); a = n_.orthogonal().normalized(); b = n_.cross(a); n = len(V); V.append(p + n_ * .006); U.append((.5, .5))
        for i in range(12): t = 6.28318 * i / 12; V.append(p + n_ * .003 + (a * math.cos(t) + b * math.sin(t)) * rad); U.append((.5, .5))
        F += [(n, n + 1 + i, n + 1 + (i + 1) % 12) for i in range(12)]
    return _hace(nom, V, F, U, m)
def tex_rayas(p, a, b, n=512, paso=10):
    from PIL import Image
    g = np.random.default_rng(5); x = np.arange(n) % (n // paso); u = x / (n // paso); c = np.where(((u > .42) & (u < .5))[:, None], np.array(b), np.array(a) * np.where(((u > .10) & (u < .82))[:, None], 1., .82)); im = np.tile(c[None], (n, 1, 1)) * g.normal(1, .03, (n, n, 1)); Image.fromarray((np.clip(im, 0, 1) * 255).astype('uint8')).save(p); return p
def chaleco(r, debajo, saco, m, m2):
    """Dos paños de seda abotonados al medio, escote en V con solapita, siempre por adentro del saco."""
    B = {x.name: x.head.copy() for x in r.pose.bones}; t = _toca(debajo); ts = _toca([saco]); z0, zv, z1 = B['pelvis'].z + .015, B['spine_03'].z + .015, B['clavicle_l'].z + .035; NK, NI = 56, 26; ad = Vector((0, 1, 0))
    for s in (-1, 1):
        Y = np.zeros((NK, NI)); X = np.zeros((NK, NI)); Z = np.zeros((NK, NI))
        for k in range(NK):
            q = k / (NK - 1); z = z0 + (z1 - z0) * q; xi = -.010 if z < zv else min(.105, (z - zv) * .50); xe = .178 - .045 * max(0, (z - zv) / (z1 - zv))
            for i in range(NI):
                x = s * (xi + (xe - xi) * i / (NI - 1)) if s > 0 or z >= zv else s * (.006 + (xe - .006) * i / (NI - 1)); zz = z - (.022 * max(0, 1 - abs(x) / .06) if k < 4 else 0) * (1 - k / 4); h = t(Vector((x, -1, zz)), ad); X[k, i], Z[k, i] = x, zz; Y[k, i] = h.y if h else (Y[k, i - 1] if i else -.1)
        for _ in range(10): Y[1:-1, 1:-1] = .4 * Y[1:-1, 1:-1] + .15 * (Y[:-2, 1:-1] + Y[2:, 1:-1] + Y[1:-1, :-2] + Y[1:-1, 2:])
        V, U, F = [], [], []
        for k in range(NK):
            for i in range(NI):
                y = Y[k, i] - .013 - (.003 if s > 0 and i < 3 else 0) - .003 * math.sin(Z[k, i] * 60 + X[k, i] * 14) * (1 - k / NK) * (i / NI); h = ts(Vector((X[k, i], -1, Z[k, i])), ad)
                if h is not None and i > 2 and abs(h.y - y) < .05: y = max(y, h.y + .009)
                V.append(Vector((X[k, i], y, Z[k, i]))); U.append((X[k, i] * 6, Z[k, i] * 6))
        F = [(k * NI + i, k * NI + i + 1, (k + 1) * NI + i + 1, (k + 1) * NI + i)[::s] for k in range(NK - 1) for i in range(NI - 1)]; o = _hace('chaleco' + ('' if s > 0 else '2'), V, F, U, m); x = o.modifiers.new('espesor', 'SOLIDIFY'); x.thickness = .0035; x.offset = 0
    bpy.context.view_layer.update(); tc = _toca([o_ for o_ in bpy.data.objects if o_.name.startswith('chaleco')]); L = [(tc(Vector((.004, -1, z0 + .03 + (zv - z0 - .045) * j / 6)), ad), Vector((0, -1, 0))) for j in range(7)]; botones('botones', [l for l in L if l[0] is not None], m2, .0065)
