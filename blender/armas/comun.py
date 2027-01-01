# Lo que comparten los scripts de las armas: ruido, texturas hechas a mano, mallas de tiras y tubos, materiales y la salida a .glb.
# Corre adentro de Blender (trae numpy y OpenImageIO): no hay que instalar nada.
# Ejes de Blender, los del contrato (docs/ARMAS-MODELOS.md): +Y hacia donde apunta, +Z arriba, +X a la derecha, en metros.
import bpy, os, math, warnings, numpy as np, OpenImageIO as oiio
warnings.filterwarnings('ignore', category=DeprecationWarning)
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); SALIDA = os.environ.get('SALIDA') or os.path.join(RAIZ, 'mundo', 'armas', 'modelos')   # con la variable SALIDA se prueba sin tocar el juego
TAU = 2 * math.pi
_p = np.random.default_rng(1806).permutation(256); _v = np.random.default_rng(1810).random(256).astype(np.float32)

def ruido(x, y, z=0., per=(0, 0, 0), s=0):
    """Ruido suave de 0 a 1. per: cada cuantas celdas se repite en cada eje (0: no se repite)"""
    x, y, z = np.broadcast_arrays(np.asarray(x, np.float32), np.asarray(y, np.float32), np.asarray(z, np.float32)); I = [np.floor(q).astype(np.int64) for q in (x, y, z)]; F = [q - i for q, i in zip((x, y, z), I)]; F = [f * f * (3 - 2 * f) for f in F]
    def e(k, d): i = I[k] + d; return (i % per[k] if per[k] else i) + s * 17
    def a(dx, dy, dz): return _v[_p[(_p[(_p[e(0, dx) & 255] + e(1, dy)) & 255] + e(2, dz)) & 255]]
    X = lambda dy, dz: a(0, dy, dz) * (1 - F[0]) + a(1, dy, dz) * F[0]
    Y = lambda dz: X(0, dz) * (1 - F[1]) + X(1, dz) * F[1]
    return Y(0) * (1 - F[2]) + Y(1) * F[2]
def nubes(x, y, z=0., n=4, per=(0, 0, 0), s=0):
    t = 0; w = 0
    for k in range(n): f = 2 ** k; t = t + ruido(np.asarray(x) * f, np.asarray(y) * f, np.asarray(z) * f, tuple(p * f for p in per), s + k) / f; w += 1 / f
    return t / w
suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mezcla = lambda a, b, k: np.asarray(a, np.float32) * (1 - np.asarray(k)[..., None]) + np.asarray(b, np.float32) * np.asarray(k)[..., None]

# ---------- texturas. Las matrices van [v, u], con v = 0 abajo, como las coordenadas UV de Blender ----------
def guarda(ruta, a, calidad=88):
    a = np.clip(np.ascontiguousarray(a[::-1]), 0, 255).astype(np.uint8); sp = oiio.ImageSpec(a.shape[1], a.shape[0], a.shape[2], 'uint8'); sp.attribute('Compression', f'jpeg:{calidad}'); sp.attribute('jpeg:subsampling', '4:4:4' if '_n' in ruta else '4:2:0')
    o = oiio.ImageOutput.create(ruta); o.open(ruta, sp); o.write_image(a); o.close(); return ruta
def normales(h, du, dv, cierra_u=True, cierra_v=False, fuerza=1.):
    """Mapa de normales a partir de alturas en metros. du, dv: metros por pixel (numero, o columna por fila)"""
    def g(a, eje, cierra):
        if cierra: return (np.roll(a, -1, eje) - np.roll(a, 1, eje)) / 2
        return np.gradient(a, axis=eje)
    x, y = -g(h, 1, cierra_u) / du * fuerza, -g(h, 0, cierra_v) / dv * fuerza; l = np.sqrt(x * x + y * y + 1); return np.stack([x / l, y / l, 1 / l], -1) * 127.5 + 127.5
def material(nombre, dir, color, nor, asp, metal=None):
    """color 0-255 en sRGB; asp y metal de 0 a 1. Sin `metal`, el material no es metalico en todos lados (asi lo entiende tambien la luz de los tuneles)"""
    r = lambda s: os.path.join(dir, f'{nombre}_{s}.jpg'); guarda(r('c'), color, 88); guarda(r('n'), nor, 88); o = np.stack([np.full_like(asp, 1), asp, np.zeros_like(asp) if metal is None else metal], -1) * 255; guarda(r('r'), o, 85)
    m = bpy.data.materials.new(nombre); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value = 0
    def im(s, dato): t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(r(s)); t.image.colorspace_settings.name = 'Non-Color' if dato else 'sRGB'; return t
    L.new(im('c', 0).outputs['Color'], b.inputs['Base Color']); n = N.new('ShaderNodeNormalMap'); L.new(im('n', 1).outputs['Color'], n.inputs['Color']); L.new(n.outputs['Normal'], b.inputs['Normal'])
    q = N.new('ShaderNodeSeparateColor'); L.new(im('r', 1).outputs['Color'], q.inputs['Color']); L.new(q.outputs['Green'], b.inputs['Roughness'])
    if metal is not None: L.new(q.outputs['Blue'], b.inputs['Metallic'])
    return m

# ---------- mallas ----------
class Malla:
    """Junta mantos (grillas de puntos) con sus UV y materiales, y arma un objeto"""
    def __init__(s): s.P = []; s.C = []; s.U = []; s.M = []; s.F = []; s.n = 0; s.mats = []
    def manto(s, P, UV, mat, cierra=True, filos=(), alreves=False):
        """P [filas, columnas, 3]; UV [filas, columnas + 1 si cierra, 2]. filos: columnas que quedan como arista viva. Una fila con todos los puntos juntos se cierra en un solo punto"""
        P = np.asarray(P, float); nf, nc = P.shape[:2]; idx = np.zeros((nf, nc), int)
        for i in range(nf):
            if np.ptp(P[i], 0).max() < 1e-7: idx[i] = s.n; s.P.append(P[i, 0]); s.n += 1
            else: idx[i] = np.arange(s.n, s.n + nc); s.P.extend(P[i]); s.n += nc
        if mat not in s.mats: s.mats.append(mat)
        for i in range(nf - 1):
            for j in range(nc if cierra else nc - 1):
                k = (j + 1) % nc; q = [(idx[i, j], UV[i, j]), (idx[i, k], UV[i, j + 1]), (idx[i + 1, k], UV[i + 1, j + 1]), (idx[i + 1, j], UV[i + 1, j])]
                if q[0][0] == q[1][0]: q = [(q[0][0], (np.array(UV[i, j]) + UV[i, j + 1]) / 2), q[2], q[3]]
                elif q[2][0] == q[3][0]: q = [q[0], q[1], (q[2][0], (np.array(UV[i + 1, j]) + UV[i + 1, j + 1]) / 2)]
                if alreves: q = q[::-1]
                s.C.append([a for a, _ in q]); s.U.extend([tuple(b) for _, b in q]); s.M.append(s.mats.index(mat))
            for j in filos: s.F.append((idx[i, j], idx[i + 1, j]))
        return idx
    def objeto(s, nombre, origen=(0, 0, 0)):
        o_ = np.array(origen, float); me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(p - o_) for p in s.P], [], s.C); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.array(s.U, np.float32).ravel()); me.polygons.foreach_set('material_index', s.M); me.polygons.foreach_set('use_smooth', [True] * len(s.C))
        for m in s.mats: me.materials.append(m)
        if s.F:
            f = {tuple(sorted(map(int, e))) for e in s.F}; me.edges.foreach_set('use_edge_sharp', [tuple(sorted(e.vertices)) in f for e in me.edges])
        me.validate(); me.update(); o = bpy.data.objects.new(nombre, me); o.location = origen; bpy.context.scene.collection.objects.link(o); return o
def uv(nf, nc, u0=0, u1=1, v0=0, v1=1): U, V = np.meshgrid(np.linspace(u0, u1, nc), np.linspace(v0, v1, nf)); return np.stack([U, V], -1)
def marcos(C, N0=None, cerrada=False):
    """Tangente y dos costados a lo largo de una curva, sin que se retuerzan"""
    C = np.asarray(C, float); T = (np.roll(C, -1, 0) - np.roll(C, 1, 0)) if cerrada else np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; A = np.zeros_like(C); a = np.array(N0 if N0 is not None else (0, 0, 1.)) ; a = a if abs(a @ T[0]) < .95 else np.array([1., 0, 0])
    for i, t in enumerate(T): a = a - (a @ t) * t; a /= np.linalg.norm(a); A[i] = a
    return T, A, np.cross(T, A)
def nodo(nombre, pos, padre=None): o = bpy.data.objects.new(nombre, None); o.empty_display_size = .02; o.location = pos; bpy.context.scene.collection.objects.link(o); o.parent = padre; return o

# ---------- el tiento: cuero crudo torcido, seco y manoseado. La misma foto sirve para la soga, las ataduras y las costuras: u cruza la tira, v va a lo largo y se repite ----------
def tiento(dir):
    w, h = 256, 1024; u, v = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); b = np.abs(u - .5) * 2
    hebra = nubes(u * 22 + v * 3, v * 10, 0, 3, (0, 10, 0), 3); fina = ruido(u * 90 + v * 6, v * 24, 0, (0, 24, 0), 9); mancha = nubes(u * 1.5, v * 6, 0, 4, (0, 6, 0), 21); poro = ruido(u * 60, v * 300, 0, (0, 300, 0), 5); raja = .5 * suave(.80, .92, ruido(u * 24 + v * 2, v * 14, 0, (0, 14, 0), 33)) * (1 - suave(.6, .95, b))
    alto = .00016 * hebra + .00005 * fina - .00022 * raja - .00006 * suave(.7, .95, poro) - .0004 * suave(.82, 1, b) ** 2
    c = mezcla((104, 73, 33), (162, 122, 64), suave(.25, .75, mancha)); c = mezcla(c, (194, 154, 92), suave(.55, .85, hebra) * .45 * (1 - b)); c = mezcla(c, (78, 52, 23), suave(.5, .15, hebra) * .55); c = mezcla(c, (40, 24, 13), raja * .85); c = mezcla(c, (40, 23, 9), suave(.66, 1, b) * .82); c *= (.92 + .16 * fina)[..., None]
    asp = np.clip(.50 + .22 * (1 - hebra) + .25 * suave(.6, 1, b) + .15 * raja, 0, 1); return material('tiento', dir, c, normales(alto, .0055 / w, .05 / h, False, True), asp)
LARGO_TIENTO = .05   # metros de tira que cubre una vuelta de la foto

# ---------- escena limpia y salida ----------
def limpia(): bpy.ops.wm.read_factory_settings(use_empty=True)
def caras(o): return sum(len(p.vertices) - 2 for p in o.data.polygons) if o.type == 'MESH' else 0
def exporta(archivo):
    os.makedirs(SALIDA, exist_ok=True); r = os.path.join(SALIDA, archivo); bpy.ops.export_scene.gltf(filepath=r, export_format='GLB', export_yup=True, export_image_format='JPEG', export_image_quality=86, export_apply=True, export_animations=False, export_cameras=False, export_lights=False, export_extras=False, export_draco_mesh_compression_enable=False)
    for o in bpy.context.scene.objects: print('  ', o.name, o.type, caras(o), 'caras', tuple(round(x, 4) for x in o.location), [m.name for m in o.data.materials] if o.type == 'MESH' else '')
    print('LISTO', r, sum(map(caras, bpy.context.scene.objects)), 'caras', os.path.getsize(r) // 1024, 'KB'); return r
def carpeta(): # donde quedan las fotos sueltas antes de meterlas en el .glb: fuera del proyecto
    import tempfile; d = os.environ.get('TEX') or os.path.join(tempfile.gettempdir(), 'armas_tex'); os.makedirs(d, exist_ok=True); return d
