# Un personaje por receta. Uso: python tipos.py paisano|negro|negra|senor|senora|hombre_ (hombre_ solo le cambia el sombrero al que ya estaba)
import os; exec(open('/home/claude/gente/base.py').read()); exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tocados.py')).read())
import time, json; T0 = time.time(); QUIEN = sys.argv[-1]
def tic(x): print('>>', x, round(time.time() - T0, 1), flush=True)
S = D + 'skins/'; piel_de = lambda n: [f for f in glob.glob(S + n + '/*.png') if not any(k in f.lower() for k in ('norm', 'nrm', 'spec'))][0]
R_ = lambda c, a, f: dict(caucasian=c, asian=a, african=f); HB = dict(gender=1, age=.55, muscle=.6, weight=.42, proportions=.55, height=.5); MB = dict(gender=0, age=.45, muscle=.45, weight=.5, proportions=.6, height=.5, cupsize=.55, firmness=.5)
LINO, OSCURO = (.62, .57, .47), (.03, .028, .028)
TIPOS = {
 'paisano': dict(macro={**HB, 'age': .5, 'race': R_(.42, .5, .08)}, cara={'nose-hump-incr': .4, '*-cheek-bones-incr': .5, 'mouth-laugh-lines-in': .4, 'nose-width1-incr': .3}, piel='jartur69_middleage_slavic_male_with_genitals_and_beard', tono=(.62, .46, .35), nrm=.7, ceja='eyebrow009', pelo='short04', tpelo=(.05, .035, .028),
   camisa=('elvs_male_boho_top1', 'rough_linen', LINO), abajo=('mindfront_male_trousers_1', 'rough_linen', (.66, .62, .53), .11), manto='poncho', panuelo=((.30, .045, .035), (.50, .42, .32), 'listas')),
 'negro': dict(macro={**HB, 'muscle': .72, 'weight': .4, 'race': R_(.03, .02, .95)}, cara={'mouth-laugh-lines-in': .25, '*-cheek-bones-incr': .3}, piel='mindfront_skin_male_african_middleage', tono=(.80, .74, .70), nrm=.6, ceja='eyebrow012', pelo='afro01', tpelo=(.02, .016, .014), bajopelo=.55,
   camisa=('elvs_male_boho_top1', 'rough_linen', (.64, .60, .52)), abajo=('toigo_wool_pants', 'caban', (.055, .058, .075), .05), manto='chaqueta', tela=(.17, .045, .04)),
 'negra': dict(macro={**MB, 'race': R_(.03, .02, .95)}, cara={}, piel='middleage_african_female', tono=(.82, .76, .72), nrm=.3, ceja='eyebrow002', pelo='afro01', tpelo=(.02, .016, .014),
   camisa=('elvs_ruffle_sleeve_peasant_blouse_1', 'rough_linen', (.68, .64, .56)), abajo=('toigo_long_full_skirt', 'cotton_jersey', (.30, .27, .22), .05), manto='chal', listas=((.36, .15, .035), [(.80, .87, (.05, .07, .13)), (.90, .93, (.05, .07, .13))]), panuelo=((.62, .56, .44), (.09, .13, .25), 'listas')),
 'senor': dict(chaleco=(.62, .53, .34), patillas=True, macro={**HB, 'age': .77, 'muscle': .5, 'weight': .68, 'race': R_(.95, .03, .02)}, cara={'head-square': .55, 'chin-width-incr': .7, 'chin-bones-incr': .6, 'chin-prominent-incr': .5, 'neck-double-incr': .35, 'neck-scale-horiz-incr': .4, 'nose-hump-incr': .6, 'nose-scale-horiz-incr': .3, 'mouth-laugh-lines-in': .8, 'mouth-upperlip-volume-decr': .7, 'mouth-lowerlip-volume-decr': .5, '*-eye-bag-incr': .7, '*-eye-scale-decr': .3}, piel='jartur69_middleage_slavic_male_with_genitals_and_beard', tono=(.97, .82, .71), nrm=.9, ceja='eyebrow009', pelo='short02', tpelo=(.13, .115, .10),
   camisa=('elvs_male_shirt_untucked_bd1', 'cotton_jersey', (.78, .76, .71)), abajo=('mindfront_male_trousers_1', 'cotton_jersey', (.50, .44, .33), .02), botas=('culturalibre_male_boots', (.022, .018, .016)), manto='levita', tela=(.035, .06, .13), sombrero='galera', corbatin=True),
 'senora': dict(macro={**MB, 'age': .42, 'firmness': .6, 'race': R_(.95, .03, .02)}, cara={'nose-hump-incr': .25, 'head-oval': .5, 'mouth-lowerlip-volume-incr': .15}, piel='young_caucasian_female', tono=(.93, .82, .75), nrm=.2, ceja='eyebrow002', pelo='elvs_braid_bun', tpelo=(.035, .024, .02),
   camisa=('elvs_ruffle_sleeve_peasant_blouse_1', 'cotton_jersey', (.035, .032, .036)), abajo=('toigo_long_full_skirt', 'cotton_jersey', (.035, .032, .036), .05), botas=('toigo_flats', (.02, .018, .018)), manto='mantilla'),
}
if QUIEN == 'hombre_':
    bpy.ops.wm.open_mainfile(filepath=G + 'hombre.blend'); r = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); HM = r.pose.bones['head'].matrix @ r.data.bones['head'].matrix_local.inverted(); O = {o.name: o for o in bpy.data.objects}
    for n in ('sombrero', 'cinta', 'panuelo'):
        if n in O: bpy.data.objects.remove(O[n])
    O = {o.name: o for o in bpy.data.objects}; pel = next(o for n, o in O.items() if 'short04' in n); cej = next(o for n, o in O.items() if 'eyebrow' in n); piel = O['cuerpo_choque']; piel.hide_viewport = False
    zf = max((cej.matrix_world @ v.co for v in cej.data.vertices), key=lambda p: p.z) + Vector((0, 0, .014)); mp = mat_png('panuelo', tex_panuelo(G + 'telas/pan_hombre.png', (.52, .47, .38), (.30, .06, .05), tipo='listas'), G + 'telas/cotton_jersey_nor_gl.jpg', 6, .6); pa = panuelo(HM, piel, [pel], zf, mp)
    dg = bpy.context.evaluated_depsgraph_get(); sombrero_de('panza', HM, [pa.matrix_world @ v.co for v in pa.data.vertices if (HM.inverted() @ v.co).z > (HM.inverted() @ zf).z - .02], zf + Vector((0, 0, .022)), mat_tela('caban', (.46, .42, .35), 1.6, sheen=.1), mat_tela('cotton_jersey', (.03, .025, .022), .5, .6, 0)); bpy.ops.wm.save_as_mainfile(filepath=G + 'hombre.blend'); tic('fin'); sys.exit()
TIPOS['mestiza'] = {**TIPOS['negra'], 'macro': {**MB, 'age': .5, 'race': R_(.40, .54, .06)}, 'cara': {'*-cheek-bones-incr': .5, 'nose-hump-incr': .2}, 'piel': 'middleage_asian_female', 'tono': (.74, .56, .44), 'pelo': 'elvs_braid_bun', 'tpelo': (.03, .022, .018), 'listas': ((.33, .045, .035), [(.88, .92, (.55, .46, .32))]), 'abajo': ('toigo_long_full_skirt', 'cotton_jersey', (.16, .07, .20), .05), 'panuelo': None, 'manto': 'mantilla'}
TIPOS['vieja'] = {**TIPOS['negra'], 'macro': {**MB, 'age': .8, 'weight': .62, 'race': R_(.03, .02, .95)}, 'piel': 'old_african_female', 'listas': ((.10, .13, .22), [(.86, .90, (.45, .40, .30))]), 'abajo': ('toigo_long_full_skirt', 'cotton_jersey', (.24, .08, .05), .05), 'panuelo': ((.50, .10, .06), (.62, .52, .36), 'lunares')}
TIPOS['forastero'] = {**TIPOS['senor'], 'macro': {**HB, 'age': .53, 'muscle': .6, 'weight': .42, 'height': .56, 'race': R_(.8, .1, .1)}, 'cara': {'nose-hump-incr': .35, '*-cheek-bones-incr': .35, 'chin-width-incr': .3, 'mouth-laugh-lines-in': .3}, 'tono': (.80, .64, .53), 'nrm': .7, 'patillas': False, 'sombrero': None, 'chorrera': False, 'chaleco': (.17, .18, .10), 'tela': (.105, .070, .042), 'pelo': 'ponytail01', 'tpelo': (.055, .036, .024), 'abajo': ('mindfront_male_trousers_1', 'cotton_jersey', (.23, .19, .14), .02), 'botas': ('culturalibre_male_boots', (.060, .034, .020))}  # el que maneja el jugador: se lo ve de espaldas todo el tiempo
TIPOS['jinete'] = {**TIPOS['paisano'], 'panuelo': ((.44, .035, .03), (.5, .1, .06), 'liso'), 'abajo': ('mindfront_male_trousers_1', 'rough_linen', (.60, .55, .45), .09), 'poncho': ((.17, .19, .24), [(.12, .16, (.55, .50, .40)), (.30, .40, (.30, .06, .05)), (.52, .56, (.55, .50, .40)), (.70, .80, (.30, .06, .05)), (.92, .95, (.55, .50, .40))])}
QUIETO = QUIEN in ('mestiza', 'vieja', 'jinete')      # una sola postura: se exportan con exporta_quieto.py
T = TIPOS[QUIEN]; MUJ = T['macro']['gender'] == 0
b, r = humano(T['macro'], T['cara'], piel_de(T['piel'])); b.data.materials.clear(); b.data.materials.append(mat_piel(piel_de(T['piel']), T['tono'], T['nrm'])); b.name = 'piel_b'
pre = lambda *a, **k: prenda(b, *a, **k); OJ = pre('high-poly', 'Eyes'); CE = pre(T['ceja'], 'Eyebrows'); PS = pre('eyelashes01' if MUJ else 'eyelashes02', 'Eyelashes'); PE = pre(T['pelo'], 'Hair'); tinte_pelo(PE, T['tpelo'])
a_, te, co = T['camisa']; cam = pre(a_, m=mat_tela(te, co, 1.1), metros=.22); a_, te, co, ho = T['abajo']; pan = pre(a_, m=mat_tela(te, co, 1.1), metros=.28); bot = pre(T['botas'][0], m=mat_tela('brown_leather', T['botas'][1], rough=.4, sheen=0), metros=.4) if 'botas' in T else None
sac = pre('mindfront_cardigan_long_open_front', m=mat_tela('caban', T['tela'], .9, sheen=.12), metros=.25) if 'tela' in T else None
a = carga_clips(1); A = alineacion(a, r); 
vl = bpy.context.view_layer
def apunta(h, d): M = r.pose.bones[h].matrix.copy(); c = M.translation.copy(); q = M.to_3x3().col[1].normalized().rotation_difference(Vector(d).normalized()).to_matrix().to_4x4(); r.pose.bones[h].matrix = Matrix.Translation(c) @ q @ Matrix.Translation(-c) @ M; vl.update()
if QUIEN == 'jinete':  # a horcajadas: brazos de quien maneja y piernas abrazando el lomo
    pose(a, r, A, 'Driving_Loop', 5); abre_mano(r, .7)
    apunta('spine_01', (0, -.02, 1)); apunta('neck_01', (0, -.12, 1)); apunta('Head', (0, -.05, 1)) if 'Head' in r.pose.bones else apunta('head', (0, -.05, 1))
    for l, s in (('_l', 1), ('_r', -1)): apunta('thigh' + l, (s * .56, -.52, -.62)); apunta('calf' + l, (-s * .02, .30, -.95)); apunta('foot' + l, (s * .12, -.80, -.42)); apunta('upperarm' + l, (s * .30, -.18, -.93)); apunta('lowerarm' + l, (-s * .34, -.90, -.12))
elif QUIETO:  # arrodillada y sentada sobre los talones, una mano ofreciendo
    pose(a, r, A, 'Idle_Loop', 10); abre_mano(r); k_ = 1 if QUIEN == 'mestiza' else -1; apunta('spine_01', (0, -.10, 1)); apunta('neck_01', (0, -.18, 1)); apunta('head', (k_ * .05, -.10, 1))
    for l, s in (('_l', 1), ('_r', -1)): apunta('thigh' + l, (s * .16, -.93, -.33)); apunta('calf' + l, (-s * .06, .955, -.29)); apunta('foot' + l, (0, .93, -.36)); e_ = s == k_; apunta('upperarm' + l, (s * .22, -.42 if e_ else -.12, -.88)); apunta('lowerarm' + l, (-s * .12, -.92, .02) if e_ else (-s * .30, -.80, -.42))
else: pose(a, r, A, 'Idle_Loop', 10); junta(r, 11 if MUJ else 9); abre_mano(r)
tic('pose')
piel = malla(b, 'cuerpo_choque', True, 'body'); solido(piel, .003); piel.hide_render = True; B = {x.name: x.head.copy() for x in r.pose.bones}; HM = r.pose.bones['head'].matrix @ r.data.bones['head'].matrix_local.inverted(); cin = B['pelvis'].z
fij = {n: malla(o, 'fijo_' + n) for n, o in (('piel', b), ('ojo', OJ), ('ceja', CE), ('pest', PS), ('pelo', PE))}; bots = malla(bot, 'botas') if bot else None; p2 = malla(pan, 'abajo'); c2 = malla(cam, 'camisa'); s2 = malla(sac, 'saco') if sac else None; pel, cej = fij['pelo'], fij['ceja']
bien = list(fij.values()) + [x for x in (piel, bots, p2, c2, s2, r) if x]
for o in list(bpy.data.objects):
    if o not in bien: bpy.data.objects.remove(o)
def ver(*os):
    for o in bpy.data.objects:
        if o.type == 'MESH': o.hide_viewport = o not in os
def pts(o, z=-9): return [o.matrix_world @ v.co for v in o.data.vertices if v.co.z > z]
def sueltas(o, chico=.08):  # saca los pedazos sueltos (cordones, botones)
    import bmesh; P = list(range(len(o.data.vertices)))
    def f(i):
        while P[i] != i: P[i] = P[P[i]]; i = P[i]
        return i
    for e in o.data.edges: P[f(e.vertices[0])] = f(e.vertices[1])
    d = {}
    for i in range(len(P)): d.setdefault(f(i), []).append(i)
    print('partes', o.name, sorted(map(len, d.values()))[::-1][:9]); mal = {i for q in d.values() if len(q) < len(P) * chico for i in q}; bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in mal], context='VERTS'); bm.to_mesh(o.data); bm.free(); print('sueltas', o.name, len(mal))
if QUIETO:  # contra que apoya la ropa: el piso, o el lomo del caballo con su recado
    zmin = min(p.z for p in pts(piel)); bm_ = bpy.data.meshes.new('apoyo'); PE_ = B['pelvis']
    if QUIEN == 'jinete':
        pv = Vector((0, PE_.y + .02, PE_.z - .10)); L = [(pv.x + .27 * math.cos(6.28318 * i / 32), pv.y + y, pv.z - .29 + .29 * math.sin(6.28318 * i / 32)) for y in (-.8, -.4, 0, .4, .8) for i in range(32)]; bm_.from_pydata(L, [], [(k * 32 + i, k * 32 + (i + 1) % 32, (k + 1) * 32 + (i + 1) % 32, (k + 1) * 32 + i) for k in range(4) for i in range(32)])
        def manta(nom, y0, y1, an, e, m, on=.004):
            V, U, F = [], [], []; g = np.random.default_rng(4)
            for k in range(19):
                for i in range(37): t_ = (i / 36 - .5) * 2 * an; q = e + on * math.sin(t_ * 9 + k * .8); V.append((pv.x + (.27 + q) * math.sin(t_), pv.y + y0 + (y1 - y0) * k / 18 + .012 * math.sin(t_ * 5), pv.z - .29 + (.29 + q) * math.cos(t_))); U.append((i / 36, k / 18))
            F = [(k * 37 + i, k * 37 + i + 1, (k + 1) * 37 + i + 1, (k + 1) * 37 + i) for k in range(18) for i in range(36)]; o = _hace(nom, V, F, U, m); x = o.modifiers.new('espesor', 'SOLIDIFY'); x.thickness = .014; x.offset = 0; return o
        rec = [manta('recado1', -.30, .34, 1.75, .012, mat_png('recado1', tex_poncho(G + 'telas/recado1.png', (.42, .06, .05), [(.0, .10, (.62, .57, .46)), (.40, .46, (.62, .57, .46)), (.86, .92, (.62, .57, .46))], n=512), G + 'telas/caban_nor_gl.jpg', 6, 1.)), manta('recado2', -.22, .27, 1.05, .034, mat_tela('wool_boucle', (.52, .47, .38), 2.5), .008)]
    else: bm_.from_pydata([(-2, -2, zmin), (2, -2, zmin), (2, 2, zmin), (-2, 2, zmin)], [], [(0, 1, 2, 3)]); rec = []
    apo = bpy.data.objects.new('apoyo', bm_); bpy.context.scene.collection.objects.link(apo); apo.hide_render = True; solido(apo, .004)
else: apo = None; rec = []
_ver = ver
def ver(*os): _ver(*os, *([apo] if apo else []))
sub = lambda o: 1 if len(o.data.vertices) < 3500 else 0
if MUJ:
    zt = max(v.co.z for v in p2.data.vertices); ver(piel, c2); simula(c2, 22, .05, sub(c2), None, doblez=.15, masa=.2, calidad=5); tic('blusa'); solido(c2, .002)
    ver(piel, c2, p2); simula(p2, 32, ho, 0 if QUIETO else sub(p2), lambda c: 1 if c.z > zt - .05 else 0, doblez=.6, masa=.4, calidad=5, propio=not QUIETO); tic('pollera'); solido(p2, .002)
else:
    sueltas(p2, .2); ver(piel, p2); simula(p2, 20, ho, sub(p2), lambda c: 1 if c.z > cin + .05 else 0, doblez=.4, calidad=5); tic('pantalon'); solido(p2, .002); sueltas(c2, .2); ver(piel, p2, c2); simula(c2, 24, .06, sub(c2), None, doblez=.15, masa=.2, calidad=5); tic('camisa'); solido(c2, .002)
    if bots: tope = np.percentile([v.co.z for v in bots.data.vertices], 97); recorta(p2, lambda c: c.z < tope - .05)
for o in bpy.data.objects: o.hide_viewport = False
bpy.context.view_layer.update()
fr = lambda k: max(pts(cej), key=lambda p: p.z) + Vector((0, 0, k))
if T['pelo'] == 'afro01': bpy.data.objects.remove(pel); pel = mota(HM, piel, fr(.012), mat_png('mota', tex_mota(G + 'telas/mota.png', (.16, .14, .13)), G + 'telas/wool_boucle_nor_gl.jpg', 5, 2., rough=1, sheen=0))
if 0:  # pelo mota corto: se achica hacia la cabeza
    cc = HM @ r.data.bones['head'].head_local + Vector((0, 0, .07)); tq = _toca([piel])
    for v in pel.data.vertices:
        p = pel.matrix_world @ v.co; d = (p - cc).normalized(); h = tq(cc + d * .4, -d)
        if h and (p - cc).length > (h - cc).length: v.co = pel.matrix_world.inverted() @ (h + d * (((p - h).length) * T['bajopelo']))
if T.get('panuelo'): f_, l_, t_ = T['panuelo']; panuelo(HM, piel, [pel], fr(.016), mat_png('panuelo', tex_panuelo(G + f'telas/pan_{QUIEN}.png', f_, l_, tipo=t_), G + 'telas/cotton_jersey_nor_gl.jpg', 6, .6), alto_pelo=.010, aire=.006)
if T.get('patillas'): patillas(HM, piel, fr(.012), mat_png('patillas', tex_mota(G + 'telas/patillas.png', (.30, .26, .22)), G + 'telas/wool_boucle_nor_gl.jpg', 4, 1.6, rough=1, sheen=0))
if T.get('corbatin'): corbatin(r, piel, mat_tela('cotton_jersey', (.80, .78, .73), .7))
if T.get('sombrero'):
    z = fr(.020); I = HM.inverted(); zz = (I @ z).z; sombrero_de(T['sombrero'], HM, pts(piel, B['head'].z) + [p for p in pts(pel) if True], z, mat_tela('caban', (.018, .016, .016), .5, .78, .3), mat_tela('cotton_jersey', (.012, .011, .011), .3, .35, 0), hebilla=(lambda m: (setattr(m[2].inputs['Metallic'], 'default_value', 1), setattr(m[2].inputs['Roughness'], 'default_value', .3), setattr(m[2].inputs['Base Color'], 'default_value', (.75, .73, .68, 1)), m[0])[-1])(mat('hebilla'))); recorta(pel, lambda c: (I @ c).z > zz + .010)
M_ = T['manto']
if M_ == 'poncho':
    q = pano_plano('poncho', 1.42, 1.62, .0165, .36); q.location = (B['neck_01'].x, B['neck_01'].y - .02, B['neck_01'].z + .045); ver(piel, p2, c2, q); bpy.context.view_layer.update(); po = simula_pano(q, 48); tic('poncho')
    ro, cr = (.40, .055, .045), (.70, .65, .55); fo_, li_ = T.get('poncho', (cr, [(.10, .125, ro), (.24, .265, ro), (.38, .405, ro), (.52, .545, ro), (.66, .685, ro), (.80, .825, ro), (.93, .97, ro)])); tp = tex_poncho(G + f'telas/poncho_{QUIEN}.png', fo_, li_, semilla=11); alisa(c2, 3, 0); mp = mat_png('poncho', tp, G + 'telas/caban_nor_gl.jpg', 7, 1.1, sheen=.12); po.data.materials.append(mp); flecos(po, .055, mp); alisa(po, 5); espesor(po, .005)
elif M_ in ('chaqueta', 'levita'):
    sueltas(s2, .1); corta = cin - .01 if M_ == 'chaqueta' else B['calf_l'].z + .07; recorta(s2, lambda c: c.z < corta)
    ver(piel, p2, c2, s2); hz = max(v.co.z for v in s2.data.vertices); print('saco', len(s2.data.vertices)); simula(s2, 20, .03, 1 if len(s2.data.vertices) < 1600 else 0, lambda c: 1 if c.z > hz - .035 else 0, doblez=2.5 if M_ == 'levita' else 1.2, masa=.5, calidad=4, dist=.005, propio=False); tic('saco'); recorta(s2, lambda c: abs(c.x) < .092 and c.y < B['spine_02'].y - .03 and c.z < B['clavicle_l'].z - .02); alisa(s2, 3, 0); espesor(s2, .005); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); ts = BVHTree.FromObject(s2, dg); ms = s2.data.materials[0]
    for v in c2.data.vertices:  # la camisa va por adentro del saco: lo que asoma se mete
        q, n, _, d = ts.find_nearest(v.co)
        if q is not None and d < .030 and v.co.z > cin - .1: v.co -= v.normal * (.018 if d < .014 else .010)
    cuello(r, piel, ms, *((.030, .022, .75) if M_ == 'chaqueta' else (.044, .026, .62)))
    # el canesu: entre el cuello y la espalda quedaba un hueco por donde se veia la camisa. Se copia ese pedazo de camisa con el paño del saco
    ca = c2.copy(); ca.data = c2.data.copy(); ca.name = 'canesu'; bpy.context.scene.collection.objects.link(ca); nk = B['neck_01']; recorta(ca, lambda c: c.y < nk.y - .025 or c.z < B['clavicle_l'].z - .16 or c.z > nk.z + .055 or abs(c.x) > .17)
    for v in ca.data.vertices: v.co += v.normal * .0065
    ca.data.materials.clear(); ca.data.materials.append(ms); cu_ = bpy.data.objects['cuello']; [aplica(o) for o in (ca, cu_)]; [o.select_set(False) for o in bpy.context.selected_objects]; ca.hide_set(False); ca.select_set(True); cu_.select_set(True); bpy.context.view_layer.objects.active = cu_; bpy.ops.object.join()
    if 'chaleco' in T:  # camisa adentro del pantalon y pegada al cuerpo; encima el chaleco, los volados y los botones dorados
        cu = BVHTree.FromObject(piel, dg); recorta(c2, lambda c: (c.z < cin + .06 or c.z > B['neck_01'].z + .02) and abs(c.x) < .26 or (abs(c.x) > .092 and c.z > B['clavicle_l'].z - .004))
        for v in c2.data.vertices:
            if abs(v.co.x) < .24:
                q, n, _, d = cu.find_nearest(v.co)
                if q is not None: v.co = q + n * .009
        oro = mat('oro')[0]; b_ = next(n for n in oro.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b_.inputs['Metallic'].default_value = 1; b_.inputs['Roughness'].default_value = .3; b_.inputs['Base Color'].default_value = (.72, .52, .2, 1)
        chaleco(r, [piel, c2], s2, mat_png('chaleco', tex_rayas(G + 'telas/seda1.png', T['chaleco'], (.36, .10, .06)), None, rough=.42, sheen=.5), oro); T.get('chorrera', True) and chorrera(r, [piel, c2], mat_tela('cotton_jersey', (.80, .78, .73), .5)); bpy.context.view_layer.update(); L = []; Z = B['spine_03'].z
        for l in (-1, 1):
            for k in range(5):
                o_ = Vector((l * (.150 - .006 * k), -1, Z + .06 - .062 * k)); h = ts.ray_cast(o_, Vector((0, 1, 0)))
                if h[0] is not None: L.append((h[0], h[1] if h[1].y < 0 else -h[1]))
        botones('botones_saco', L, oro, .0105)
elif M_ in ('chal', 'mantilla'):
    if M_ == 'chal':  # sobre los hombros, cruzado adelante
        q = pano_plano('rebozo', 1.75, .80, .0185); n = B['neck_01']; q.location = (0, n.y + .26, n.z + .075); g = q.vertex_groups.new(name='FIJO'); g.add([v.index for v in q.data.vertices if abs(v.co.x) < .07 and -.27 < v.co.y < -.20], 1, 'REPLACE')
        fo, li = T['listas']; tp = tex_poncho(G + f'telas/chal_{QUIEN}.png', fo, li, semilla=9)
    else:  # encaje negro sobre la cabeza
        q = pano_plano('rebozo', 1.70, .92, .0175); top = max(p.z for p in pts(piel) + pts(pel)); solido(pel, .004); q.location = (0, B['head'].y + .42, top + .012); g = q.vertex_groups.new(name='FIJO'); g.add([v.index for v in q.data.vertices if abs(v.co.x) < .05 and -.46 < v.co.y < -.32], 1, 'REPLACE'); tp = tex_poncho(G + f'telas/chal_{QUIEN}.png', *T['listas'], semilla=9) if 'listas' in T else tex_encaje(G + 'telas/encaje1.png')
    ver(*[x for x in (piel, c2, p2, pel, bpy.data.objects.get('panuelo') if M_ != 'chal' else None, q) if x]); bpy.context.view_layer.update(); po = simula_pano(q, 60, doblez=.35, masa=.3, pin='FIJO'); tic(M_); mp = mat_png('rebozo', tp, G + 'telas/caban_nor_gl.jpg', 6, 1.0 if 'listas' in T else .5, sheen=.1); po.data.materials.append(mp); alisa(po, 4); espesor(po, .003)
for o in bpy.data.objects: o.hide_viewport = False
bpy.context.scene['tipo'] = json.dumps(dict(mujer=MUJ, tono=T['tono'], nrm=T['nrm'], tpelo=T['tpelo'], quieto=QUIETO, pelvis=list(B['pelvis']), piso=min(p.z for p in pts(piel)), descalzo='botas' not in T, pelo=T['pelo'], farol=QUIEN == 'negro', corre=QUIEN == 'forastero')); bpy.ops.wm.save_as_mainfile(filepath=G + QUIEN + '.blend'); tic('fin')
