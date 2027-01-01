# Adapta un modelo bajado al contrato de docs/ARMAS-MODELOS.md: lo orienta, lo lleva a su medida, lo aliviana, separa las piezas que se mueven, pone los nodos y exporta.
#   powershell -File blender/armas/corre.ps1 adaptar.py fusil mirar [archivo] [carpeta de fotos]    primero: que trae, con cada pieza suelta medida en metros desde la mano
#   powershell -File blender/armas/corre.ps1 adaptar.py fusil hacer [archivo]                       despues: mundo/armas/modelos/fusil.glb
# Sin [archivo] usa `entrada`, adentro de la carpeta de la variable BAJADOS. Lo bajado no se sube al repositorio.
#
# SE AJUSTA A MANO, mirando la salida de `mirar` (en este orden):
#   1. adelante, arriba   que eje del archivo mira a la boca y cual al cielo. Si sale de culata, cambiar el signo
#   2. quitar             lo que sobra: soportes, piso, segunda copia. Busca en el nombre del objeto o del material
#   3. mide               que piezas cuentan para el largo (en el fusil, sin la bayoneta). None: todas
#   4. agarre             donde cierra la mano, como parte del largo desde atras y del alto desde abajo (0 a 1)
#   5. piezas             de que esta hecho cada nodo que se mueve. Se elige por 'nombre' (objeto o material, expresion regular) o por 'caja': ((x0, x1), (y0, y1), (z0, z1)) en metros, y entra toda pieza suelta cuyo centro caiga ahi
#   6. eje                donde gira cada pieza, en metros. None: el centro de la pieza, que solo sirve para empezar
#   7. gira               grados sobre X para dejarla en la postura del contrato: llave montada (hacia atras, positivo) y rastrillo cerrado
#   8. puntos             boca, cazoleta, punta y manos. None: se calcula; revisarlo
# Si la llave o el rastrillo vienen pegados al resto en una sola malla, `mirar` no los muestra como pieza suelta: hay que cortarlos a mano en Blender, guardar y usar ese archivo como entrada.
import sys, os, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
import bmesh
from mathutils import Matrix, Vector
FUEGO = ('llave', 'rastrillo', 'gatillo', 'baqueta')
ARMAS = {
  # Charleville 1777, de Nitropunch. Largo: fusil espaniol modelo 1801, 150,8 cm sin bayoneta (Villena). En la miniatura el rastrillo esta abierto: cerrarlo con `gira`
  'fusil': dict(entrada='charleville_model_1777_musket.glb', adelante='+X', arriba='+Z', largo=1.508, mide=r'^(?!.*(bayo|blade)).*$', quitar=r'', agarre=(.245, .52), caras=32000, lado=1024, finos=r'lock|cock|frizz|flint|trigger|hammer',
    piezas={'llave': dict(nombre=r'cock|hammer|flint(?!lock)', eje=None, gira=0), 'rastrillo': dict(nombre=r'frizz|steel|batt', eje=None, gira=0), 'gatillo': dict(nombre=r'trigger(?!.*guard)', eje=None, gira=0), 'baqueta': dict(nombre=r'ramrod|rod', eje='atras', gira=0)}, puntos={'boca': None, 'cazoleta': None, 'mano_i': None}),
  # m1772, de Tidvis: danesa, de caballeria. Largo: pistola espaniola modelo 1789, 39,2 cm (Museo de Armeria de Alava)
  'pistola': dict(entrada='m1772_flintlock.glb', adelante='+X', arriba='+Z', largo=.392, mide=None, quitar=r'ground|floor|plane|shadow', agarre=(.16, .42), caras=14000, lado=2048, finos=r'.*',
    piezas={'llave': dict(caja=None, eje=None, gira=0), 'rastrillo': dict(caja=None, eje=None, gira=0), 'gatillo': dict(caja=None, eje=None, gira=0), 'baqueta': dict(caja=None, eje='atras', gira=0)}, puntos={'boca': None, 'cazoleta': None, 'mano_i': None}),
  # Blunderbuss, de Dak Attack. Largo: trabuco ingles de hacia 1780, 85,7 cm (Museums Victoria). Falta sacarle los adornos dorados de la madera: ver `retoca`
  'trabuco': dict(entrada='blunderbuss.glb', adelante='+X', arriba='+Z', largo=.857, mide=None, quitar=r'', agarre=(.34, .50), caras=17500, lado=2048, finos=r'.*',
    piezas={'llave': dict(caja=None, eje=None, gira=0), 'rastrillo': dict(caja=None, eje=None, gira=0), 'gatillo': dict(caja=None, eje=None, gira=0), 'baqueta': dict(caja=None, eje='atras', gira=0)}, puntos={'boca': None, 'cazoleta': None, 'mano_i': None}),
  # Belduk, de stasbelyk13. Hoja de 25 cm y cabo de 11,5, dentro de lo que da Hilario: 15 a 30 y 9 a 12
  'cuchillo': dict(entrada='the_spanish_knife_belduk.glb', adelante='+X', arriba='+Z', largo=.365, mide=None, quitar=r'sheath|scabbard', agarre=(.17, .50), caras=9000, lado=1024, finos=r'', piezas={}, puntos={'punta': None}),
}
def retoca(arma, material, a):
    """Retoque del color, pixel por pixel: a es [alto, ancho, 3] de 0 a 1 en sRGB. Se ajusta mirando la foto de cada modelo"""
    if arma == 'trabuco': # el dorado chillon baja a laton gastado. Los adornos sobre la madera son parte de la foto: hay que taparlos con una mascara hecha sobre sus UV
        r, g, b = a[..., 0], a[..., 1], a[..., 2]; oro = suave(.16, .34, r - b) * suave(.34, .55, r) * suave(.60, .74, g / np.maximum(r, .01)); gris = a.mean(-1, keepdims=True); return a * (1 - oro[..., None]) + ((a * .55 + gris * .45) * np.array([.92, .84, .68])) * oro[..., None]
    return a

EJE = lambda s: Vector([(1 if s[0] == '+' else -1) * (c == s[1]) for c in 'XYZ'])
def trae(r):
    e = os.path.splitext(r)[1].lower()
    if e in ('.glb', '.gltf'): bpy.ops.import_scene.gltf(filepath=r)
    elif e == '.fbx': bpy.ops.import_scene.fbx(filepath=r)
    elif e == '.obj': bpy.ops.wm.obj_import(filepath=r)
    elif e == '.blend':
        with bpy.data.libraries.load(r) as (de, a): a.objects = de.objects
        for o in a.objects: bpy.context.scene.collection.objects.link(o)
    else: raise SystemExit('No se leer ' + e)
def islas(me):
    """A que pieza suelta pertenece cada cara. Junta los vertices repetidos en el mismo lugar"""
    n = len(me.vertices); X = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', X); X = X.reshape(-1, 3); d = max(float(np.ptp(X, 0).max()), 1e-9) * 2e-6; _, W = np.unique(np.round(X / d).astype(np.int64), axis=0, return_inverse=True); W = W.ravel(); E = np.zeros(len(me.edges) * 2, np.int64); me.edges.foreach_get('vertices', E); E = W[E.reshape(-1, 2)]; R = np.arange(W.max() + 1)
    while True:
        m = np.minimum(R[E[:, 0]], R[E[:, 1]]); Q = R.copy(); np.minimum.at(Q, E[:, 0], m); np.minimum.at(Q, E[:, 1], m); Q = Q[Q]
        if (Q == R).all(): break
        R = Q
    F = np.array([p.vertices[0] for p in me.polygons]); return np.unique(R[W[F]], return_inverse=True)[1].ravel(), X
def parte(o):
    """Separa un objeto en sus piezas sueltas"""
    I, _ = islas(o.data)
    if I.max() == 0: return [o]
    S = []
    for k in range(I.max() + 1):
        q = o.copy(); q.data = o.data.copy(); q.name = f'{o.name}.{k:03d}'; bpy.context.scene.collection.objects.link(q); b = bmesh.new(); b.from_mesh(q.data); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.faces[i] for i in np.where(I != k)[0]], context='FACES'); b.to_mesh(q.data); b.free(); S.append(q)
    bpy.data.objects.remove(o); return S
def caja(L):
    P = np.concatenate([np.array([o.matrix_world @ v.co for v in o.data.vertices]) for o in L]); return P.min(0), P.max(0)
def dice(o): return ' '.join([o.name, o.data.name] + [m.name for m in o.data.materials if m])
def prepara(arma, archivo):
    c = ARMAS[arma]; limpia(); trae(archivo); bpy.context.view_layer.update(); L = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    print('TRAE', len(L), 'mallas,', sum(map(caras, L)), 'caras,', len([i for i in bpy.data.images if i.size[0]]), 'fotos:', ', '.join(f'{i.name} {i.size[0]}' for i in bpy.data.images if i.size[0]))
    for o in L: M = o.matrix_world.copy(); o.data = o.data.copy(); o.parent = None; o.modifiers.clear(); o.data.transform(M); o.matrix_world = Matrix(); (o.data.flip_normals() if M.determinant() < 0 else None)
    for o in [q for q in bpy.context.scene.objects if q.type != 'MESH']: bpy.data.objects.remove(o)
    if c['quitar']:
        for o in [q for q in L if re.search(c['quitar'], dice(q), re.I)]: print('QUITA', o.name); L.remove(o); bpy.data.objects.remove(o)
    f, a = EJE(c['adelante']), EJE(c['arriba']); d = f.cross(a); G = Matrix((d, f, a)).to_4x4()
    for o in L: o.data.transform(G)
    Q = [o for o in L if not c['mide'] or re.search(c['mide'], dice(o), re.I)] or L; lo, hi = caja(Q); e = c['largo'] / (hi[1] - lo[1]); g = c['agarre']; V = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in Q]); V = V[V[:, 1] > hi[1] - .03 * (hi[1] - lo[1])]; O = Vector(((V[:, 0].min() + V[:, 0].max()) / 2, # el medio lo da la punta del canion: la llave sobresale de un solo lado
        lo[1] + (hi[1] - lo[1]) * g[0], lo[2] + (hi[2] - lo[2]) * g[1]))
    for o in L: o.data.transform(Matrix.Scale(e, 4) @ Matrix.Translation(-O))
    lo, hi = caja(Q); V = (V - np.array(O)) * e; V = V[V[:, 1] > hi[1] - .004]; c['_boca'] = ((V[:, 0].min() + V[:, 0].max()) / 2, hi[1], (V[:, 2].min() + V[:, 2].max()) / 2)   # la boca, sin contar la bayoneta
    print('ESCALA', round(e, 5), 'caja', [np.round(q, 3).tolist() for q in caja(L)]); return c, L
def mirar(arma, archivo, sale):
    c, L = prepara(arma, archivo); P = [q for o in L for q in parte(o)]; P.sort(key=lambda o: -caras(o)); print('PIEZAS SUELTAS', len(P), '(metros desde la mano: x derecha, y adelante, z arriba)')
    for o in P[:90]: lo, hi = caja([o]); print(f'  {o.name[:38]:38} {caras(o):7} caras  x {lo[0]:+.3f} {hi[0]:+.3f}  y {lo[1]:+.3f} {hi[1]:+.3f}  z {lo[2]:+.3f} {hi[2]:+.3f}  {[m.name for m in o.data.materials if m]}')
    if sale: lo, hi = caja(P); fotos(arma, sale, lo, hi)
def fotos(arma, sale, lo, hi):
    """De costado, entera y por cuartos, con una raya cada 10 cm (roja en la mano)"""
    E = bpy.context.scene; os.makedirs(sale, exist_ok=True); w = bpy.data.worlds.new('w'); E.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.7, .72, .75, 1); s = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN')); s.data.energy = 2.5; s.rotation_euler = (.6, .7, 0); E.collection.objects.link(s); cam = bpy.data.objects.new('ojo', bpy.data.cameras.new('ojo')); E.collection.objects.link(cam); E.camera = cam; cam.data.type = 'ORTHO'
    def raya(y, rojo): m = bpy.data.materials.new('r'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (1, 0, 0, 1) if rojo else (.02, .02, .02, 1); me = bpy.data.meshes.new('r'); g = .001; me.from_pydata([(lo[0] - .05, y + a, z) for a, z in ((-g, lo[2]), (g, lo[2]), (g, hi[2]), (-g, hi[2]))], [], [(0, 1, 2, 3)]); me.materials.append(m); E.collection.objects.link(bpy.data.objects.new('r', me))
    for k in range(math.ceil(lo[1] * 10), math.floor(hi[1] * 10) + 1): raya(k / 10, k == 0)
    E.render.engine = 'CYCLES'; E.cycles.device = 'CPU'; E.cycles.samples = 16; E.cycles.use_denoising = True; E.render.threads_mode = 'FIXED'; E.render.threads = 4; E.render.image_settings.file_format = 'JPEG'; cam.rotation_euler = (math.pi / 2, 0, math.pi / 2); L = hi[1] - lo[1]
    for n, y, l in [('entera', (lo[1] + hi[1]) / 2, L * 1.03)] + [(f'cuarto{k + 1}', lo[1] + L * (k + .5) / 4, L / 3.8) for k in range(4)]: cam.location = (3, y, (lo[2] + hi[2]) / 2); cam.data.ortho_scale = l; E.render.resolution_x, E.render.resolution_y = (1400, 420) if n == 'entera' else (900, 600); E.render.filepath = os.path.join(sale, f'{arma}-{n}.jpg'); bpy.ops.render.render(write_still=True); print('FOTO', E.render.filepath)

def junta(L, nombre, eje=(0, 0, 0)):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]
    if len(L) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = nombre; o.data.transform(Matrix.Translation(-Vector(eje))); o.location = eje; bpy.context.view_layer.update(); return o
def suelda(o, angulo=38):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=2e-6); bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=1e-7); b.to_mesh(o.data); b.free()
    if o.data.attributes.get('custom_normal'): o.data.attributes.remove(o.data.attributes['custom_normal'])
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.set_sharp_from_angle(angle=math.radians(angulo))
def alivia(L, tope):
    """Saca caras solo de lo que no es fino ni se mueve, hasta llegar al tope"""
    t = sum(map(caras, L)); A = [o for o in L if o.name not in FUEGO + ('fino',)] or [o for o in L if o.name == 'fino']; a = sum(map(caras, A))
    if t <= tope: return
    k = max(.04, (tope - (t - a)) / a)
    for o in A:
        m = o.modifiers.new('alivia', 'DECIMATE'); m.ratio = k; m.use_collapse_triangulate = True; bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier='alivia')
    print('ALIVIA', t, '->', sum(map(caras, L)))
def achica(arma, lado):
    """Las fotos, al tamanio pedido y en jpg. Las normales, sin perder color"""
    d = carpeta(); H = {}
    for m in {m for o in bpy.context.scene.objects if o.type == 'MESH' for m in o.data.materials if m and m.node_tree}:
        for n in [n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and n.image.size[0]]:
            i = n.image; dato = i.colorspace_settings.name != 'sRGB'; nor = any(l.to_node.type == 'NORMAL_MAP' for l in m.node_tree.links if l.from_node == n)
            if i.name not in H:
                w, h = i.size; k = min(1, lado / max(w, h)); q = i.copy(); (q.scale(max(1, round(w * k)), max(1, round(h * k))) if k < 1 else None); w, h = q.size; a = np.empty(w * h * 4, np.float32); q.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]; a = a if dato else retoca(arma, m.name, a); r = guarda(os.path.join(d, f"{arma}_{len(H):02d}{'_n' if nor else ''}.jpg"), a * 255, 88); H[i.name] = j = bpy.data.images.load(r); j.colorspace_settings.name = i.colorspace_settings.name; bpy.data.images.remove(q)
            n.image = H[i.name]
def hacer(arma, archivo):
    c, L = prepara(arma, archivo); P = [q for o in L for q in parte(o)]; N, resto = {}, list(P)
    for n, p in c['piezas'].items():
        def va(o):
            if p.get('caja'): lo, hi = caja([o]); m = (lo + hi) / 2; return all(a <= x <= b for x, (a, b) in zip(m, p['caja']))
            return bool(p.get('nombre') and re.search(p['nombre'], dice(o), re.I))
        S = [o for o in resto if va(o)]
        if not S: print('FALTA', n, ': no hay pieza suelta que cumpla la regla. Queda quieta con el resto'); continue
        resto = [o for o in resto if o not in S]; lo, hi = caja(S); m = (lo + hi) / 2; e = p['eje']
        if e is None: e = m; print('REVISAR eje de', n, ': usa el centro', np.round(m, 3).tolist())
        elif isinstance(e, str): e = (m[0], lo[1], m[2])
        o = junta(S, n, e); N[n] = o
        if p['gira']: o.data.transform(Matrix.Rotation(math.radians(p['gira']), 4, 'X'))
    F = [o for o in resto if c['finos'] and re.search(c['finos'], dice(o), re.I)]; G = [o for o in resto if o not in F]; B = [junta(q, n) for q, n in ((F, 'fino'), (G, 'grueso')) if q]; T = B + list(N.values()) # lo fino se ve de cerca: no pierde caras
    for o in T: suelda(o)
    alivia(T, c['caras']); cuerpo = junta(B, 'cuerpo'); achica(arma, c['lado']); lo, hi = caja([cuerpo]); V = np.array([v.co for v in cuerpo.data.vertices]); nodo('mano_d', (0, 0, 0))
    for n, p in c['puntos'].items():
        if p is None:
            if n in ('boca', 'punta'): p = c['_boca']
            elif n == 'mano_i': y = c['_boca'][1] * .45; q = V[np.abs(V[:, 1] - y) < .05]; p = ((q[:, 0].min() + q[:, 0].max()) / 2, y, q[:, 2].min()) if len(q) else (0, y, 0)
            elif n == 'cazoleta' and 'rastrillo' in N: a, b = caja([N['rastrillo']]); p = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2])
            else: print('FALTA el punto', n); continue
            print('REVISAR', n, ': calculado en', np.round(np.array(p, float), 3).tolist())
        nodo(n, p)
    exporta(f'{arma}.glb')
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]
    if len(A) < 2 or A[0] not in ARMAS or A[1] not in ('mirar', 'hacer'): raise SystemExit('uso: adaptar.py ' + '|'.join(ARMAS) + ' mirar|hacer [archivo] [carpeta de fotos]')
    r = A[2] if len(A) > 2 else os.path.join(os.environ.get('BAJADOS', ''), ARMAS[A[0]]['entrada'])
    if not os.path.exists(r): raise SystemExit('No esta el archivo: ' + os.path.abspath(r))
    mirar(A[0], r, A[3] if len(A) > 3 else None) if A[1] == 'mirar' else hacer(A[0], r)
