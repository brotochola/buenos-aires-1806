# Fotos de prueba de un arma, leyendo el .glb ya exportado: lo que se ve es lo que baja el juego.
#   powershell -File blender/armas/corre.ps1 ver.py chuza.glb C:/carpeta/de/salida perfil mano punta
# Vistas: perfil (de costado, entera), mano (como en el juego, con el lugar y el giro de MANO, o los de la variable EN_MANO='((x, y, z), (rx, ry, rz))'), y de cerca: las de CERCA. Para las boleadoras, `armada` las muestra con las sogas dobladas.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
from mathutils import Matrix, Vector, Euler
A = sys.argv[sys.argv.index('--') + 1:]; archivo, sale, vistas = A[0], A[1], A[2:] or ['perfil', 'mano']; base = os.path.splitext(os.path.basename(archivo))[0]; os.makedirs(sale, exist_ok=True)
MANO = {'chuza': ((.20, -.24, -.30), (.05, .05, 0)), 'cuchillo': ((.19, -.20, -.44), (.35, .16, -.12)), 'fusil': ((.155, -.185, -.33), (.012, .016, 0)), 'pistola': ((.145, -.17, -.50), (.010, .012, 0)), 'trabuco': ((.155, -.19, -.34), (.012, .016, 0))} # copiado de mundo/armas/lista.js
CERCA = {'chuza': {'punta': ((.42, 1.42, .12), (0, 1.48, 0), 35), 'filo': ((.30, 1.58, .06), (0, 1.60, .003), 40), 'otro': ((-.26, 1.56, .10), (0, 1.60, .003), 40), 'atado': ((.16, 1.30, .10), (0, 1.385, 0), 40), 'agarre': ((.30, -.05, .22), (0, .12, 0), 50), 'atras': ((.20, -.90, .12), (0, -.64, 0), 40)},
         'boleadoras': {'bola': ((.17, .03, .09), (0, .015, 0), 32), 'bola2': ((-.03, -.10, .16), (0, .005, 0), 32), 'costura': ((.03, .01, -.19), (0, .004, 0), 32), 'cuello': ((.085, .085, .05), (0, .052, 0), 36)}}
limpia(); E = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=archivo if os.path.isabs(archivo) else os.path.join(SALIDA, archivo)); T = list(E.objects)
def prepara(luz='courtyard.exr', fuerza=1., fondo=(.20, .20, .19)):
    w = bpy.data.worlds.new('w'); E.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; N.clear(); e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', luz)); a, b = N.new('ShaderNodeBackground'), N.new('ShaderNodeBackground'); a.inputs[1].default_value = fuerza; b.inputs[0].default_value = (*fondo, 1); m, c, o = N.new('ShaderNodeMixShader'), N.new('ShaderNodeLightPath'), N.new('ShaderNodeOutputWorld'); L.new(e.outputs[0], a.inputs[0]); L.new(c.outputs['Is Camera Ray'], m.inputs[0]); L.new(a.outputs[0], m.inputs[1]); L.new(b.outputs[0], m.inputs[2]); L.new(m.outputs[0], o.inputs[0])
    s = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); s.data.energy = 2.6; s.data.angle = .02; s.data.color = (1, .93, .82); s.rotation_euler = (math.radians(48), math.radians(12), math.radians(125)); E.collection.objects.link(s)
    E.render.engine = 'CYCLES'; E.cycles.device = 'CPU'; E.cycles.samples = 40; E.cycles.use_denoising = True; E.render.threads_mode = 'FIXED'; E.render.threads = 4; E.view_settings.view_transform = 'AgX'; E.render.image_settings.file_format = 'JPEG'; E.render.image_settings.quality = 92
    c = bpy.data.objects.new('ojo', bpy.data.cameras.new('ojo')); c.data.clip_start = .004; E.collection.objects.link(c); E.camera = c; return c
cam = prepara()
def foto(n, w=960, h=600): E.render.resolution_x, E.render.resolution_y = w, h; E.render.filepath = os.path.join(sale, f'{base}-{n}.jpg'); bpy.ops.render.render(write_still=True); print('FOTO', E.render.filepath)
def mira(de, a, grados): cam.data.type = 'PERSP'; cam.data.angle = math.radians(grados); cam.location = de; cam.rotation_euler = (Vector(a) - Vector(de)).to_track_quat('-Z', 'Y').to_euler()
def medidas():
    bpy.context.view_layer.update(); P = [o.matrix_world @ Vector(c) for o in E.objects if o.type == 'MESH' and not o.hide_render for c in o.bound_box]; return [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]
if base == 'boleadoras':
    import boleadoras as BO
    o = {n: next(q for q in T if q.name == n) for n in ('bola', 'nudo', 'soga')}
    def sola(*n):
        for q in E.objects:
            if q.type == 'MESH': q.hide_render = q.name not in n
    def dobla(C, k): # lo que tiene que hacer el juego: llevar cada corte de la soga a un punto de la curva
        q = o['soga'].copy(); q.data = o['soga'].data.copy(); q.name = f'soga_{k}'; E.collection.objects.link(q); me = q.data; X = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', X); X = X.reshape(-1, 3); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); t = np.clip(X[:, 1], 0, 1) * s[-1]; Tn, a, b = marcos(C); f = lambda V: np.stack([np.interp(t, s, V[:, i]) for i in range(3)], 1); R = f(C) + f(a) * X[:, :1] + f(b) * X[:, 2:]; me.vertices.foreach_set('co', R.ravel())
        if me.attributes.get('custom_normal'): me.attributes.remove(me.attributes['custom_normal'])
        me.update(); return q, Tn[-1]
    def armada(puntas, control):
        n = []
        for k, (p, c) in enumerate(zip(puntas, control)):
            p, c = np.array(p), np.array(c); t = np.linspace(0, 1, 120)[:, None]; C = 2 * t * (1 - t) * c + t * t * p; q, d = dobla(C, k); b = o['bola'].copy(); b.name = f'bola_{k}'; E.collection.objects.link(b); d = Vector(d); b.rotation_mode = 'QUATERNION'; b.rotation_quaternion = Vector((0, 1, 0)).rotation_difference(-d); b.location = Vector(p) + d * .068; n += [q.name, b.name]
        return n
for v in vistas:
    if base == 'boleadoras':
        if v == 'armada': n = armada([(.20, .05, -.16), (-.16, .12, -.20), (.02, -.17, -.05)], [(.16, .2, .16), (-.14, .18, .16), (.02, -.12, .07)]); sola('nudo', *n); mira((.10, -.72, .28), (.02, .02, -.09), 46); foto(v); mira((.05, -.14, .12), (0, 0, 0), 38); foto('union')
        elif v == 'soga': sola('soga'); mira((.10, .05, .07), (0, .09, 0), 40); foto(v)
        elif v == 'nudo': sola('nudo'); mira((.05, -.05, .05), (0, 0, 0), 36); foto(v)
        else: sola('bola'); mira(*CERCA[base][v]); foto(v, 800, 640)
    elif v == 'perfil': a, b = medidas(); cam.data.type = 'ORTHO'; l = b[1] - a[1]; cam.data.ortho_scale = l * 1.04; cam.location = (3, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); cam.rotation_euler = (math.pi / 2, 0, math.pi / 2); foto(v, 1500, 320)
    elif v == 'mano':
        p, r = eval(os.environ['EN_MANO']) if os.environ.get('EN_MANO') else MANO[base]; C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); M = C @ Matrix.Translation(p) @ Euler(r, 'XYZ').to_matrix().to_4x4() @ C.inverted(); R = [q for q in T if q.parent is None]; G = [q.matrix_world.copy() for q in R]
        for q in R: q.matrix_world = M @ q.matrix_world
        cam.data.type = 'PERSP'; cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(60); cam.location = (0, 0, 0); cam.rotation_euler = (math.pi / 2, 0, 0); foto(v, 1120, 630); cam.data.sensor_fit = 'AUTO' # 60 grados de alto, como en visor.js
        for q, m in zip(R, G): q.matrix_world = m
    else: mira(*CERCA[base][v]); foto(v)
