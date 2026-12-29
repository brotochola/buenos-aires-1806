exec(open('/home/claude/gente/base.py').read())
import time; T0 = time.time(); QUIEN = sys.argv[-1]
def tic(x): print('>>', x, round(time.time() - T0, 1), flush=True)
S = D + 'skins/'; H_ = QUIEN == 'hombre'
if H_:
    macro = dict(gender=1, age=.6, muscle=.6, weight=.42, proportions=.55, height=.5, race=dict(caucasian=.75, asian=.17, african=.08)); png = glob.glob(S + 'jartur69_middle*/*.png')[0]; tono = (.86, .70, .58)
    cara = {'nose-hump-incr': .5, 'nose-scale-vert-incr': .2, 'head-rectangular': .5, 'chin-width-incr': .5, 'chin-prominent-incr': .3, '*-cheek-bones-incr': .5, '*-cheek-volume-decr': .6, '*-eye-bag-incr': .5, 'mouth-laugh-lines-in': .5, 'nose-width1-incr': .3,
        'forehead-temple-decr': .3, 'mouth-lowerlip-volume-decr': .3, 'mouth-upperlip-volume-decr': .4, '*-eye-scale-decr': .25}
else:
    macro = dict(gender=0, age=.5, muscle=.45, weight=.52, proportions=.6, height=.5, cupsize=.55, firmness=.5, race=dict(caucasian=.62, asian=.28, african=.10)); png = [f for f in glob.glob(S + 'middleage_caucasian_female/*.png')][0]; tono = (.88, .74, .62)
    cara = {'nose-hump-incr': .3, 'nose-scale-vert-incr': .15, 'nose-width1-incr': .2, 'head-oval': .6, '*-cheek-bones-incr': .4, '*-eye-bag-incr': .15, 'mouth-lowerlip-volume-incr': .15, 'chin-prominent-incr': .2, '*-eye-scale-incr': .1, 'nose-point-down': .2}
b, r = humano(macro, cara, png); b.data.materials.clear(); b.data.materials.append(mat_piel(png, tono, .7 if H_ else .32))
pre = lambda *a, **k: prenda(b, *a, **k)
pre('high-poly', 'Eyes'); pre('eyebrow009' if H_ else 'eyebrow002', 'Eyebrows'); pre('eyelashes02' if H_ else 'eyelashes01', 'Eyelashes'); pel = pre('short04' if H_ else 'elvs_braid_bun', 'Hair'); tinte_pelo(pel, (.10, .07, .05) if H_ else (.075, .05, .035))
lino = mat_tela('rough_linen', (.62, .56, .45) if H_ else (.72, .68, .60), 1.2); cuero = mat_tela('brown_leather', (.075, .045, .028), rough=.55, sheen=0)
if H_: cam = pre('elvs_male_boho_top1', m=lino, metros=.22); pan = pre('toigo_wool_pants', m=mat_tela('caban', (.12, .095, .075)), metros=.25); bot = pre('culturalibre_male_boots', m=cuero, metros=.4)
else: cam = pre('punkduck_lace_up_blouse', m=lino, metros=.22); pan = pre('toigo_long_full_skirt', m=mat_tela('caban', (.20, .055, .045), 1.2), metros=.3); bot = pre('toigo_flats', m=cuero, metros=.4)
print('verts', len(cam.data.vertices), len(pan.data.vertices), len(bot.data.vertices))
a = carga_clips(1); A = alineacion(a, r); pose(a, r, A, 'Idle_Loop', 10); junta(r, 9 if H_ else 11); abre_mano(r); tic('pose')
piel = malla(b, 'cuerpo_choque', True, 'body'); solido(piel, .003); piel.hide_render = True
B = {x.name: x.head.copy() for x in r.pose.bones}; HM = r.pose.bones['head'].matrix @ r.data.bones['head'].matrix_local.inverted()
bots = malla(bot, 'botas'); cab = [malla(o, 'fijo_' + o.name) for o in [b] + list(r.children) if o.type == 'MESH' and o not in (cam, pan, bot)]
if b in r.children: bpy.data.objects.remove(cab[0]); cab = cab[1:]
p2 = malla(pan, 'abajo'); c2 = malla(cam, 'camisa'); pel = next(o for o in cab if ('short04' if H_ else 'elvs_braid_bun') in o.name); cej = next(o for o in cab if 'eyebrow' in o.name)
for o in list(bpy.data.objects):
    if o not in cab + [piel, bots, p2, c2, r]: bpy.data.objects.remove(o)
def ver(*os):
    for o in bpy.data.objects:
        if o.type == 'MESH': o.hide_viewport = o not in os
def pts(o, z=-9): return [o.matrix_world @ v.co for v in o.data.vertices if v.co.z > z]
cin = B['pelvis'].z
def partes(o):
    P = list(range(len(o.data.vertices)))
    def f(i):
        while P[i] != i: P[i] = P[P[i]]; i = P[i]
        return i
    for e in o.data.edges: P[f(e.vertices[0])] = f(e.vertices[1])
    d = {}
    for i in range(len(P)): d.setdefault(f(i), []).append(i)
    return sorted(d.values(), key=len, reverse=True)
if not H_:
    L = partes(c2); C = [v.co.copy() for v in c2.data.vertices]
    for q in L[:12]: print('parte', len(q), [round(max(C[i][k] for i in q) - min(C[i][k] for i in q), 3) for k in range(3)])
    malos = {i for q in L if len(q) < len(C) * .1 and max(C[i].y for i in q) < 0 for i in q}
    import bmesh; bm = bmesh.new(); bm.from_mesh(c2.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in malos], context='VERTS'); bm.to_mesh(c2.data); bm.free(); print('saco', len(malos))
if H_:
    ver(piel, p2); simula(p2, 20, .07, 1, lambda c: 1 if c.z > cin + .06 else 0, doblez=.5, calidad=5); tic('pantalon %d' % len(p2.data.vertices)); solido(p2, .002)
    ver(piel, p2, c2); simula(c2, 24, .08, 1, None, doblez=.15, masa=.2, calidad=5); tic('camisa %d' % len(c2.data.vertices)); solido(c2, .002)
    tope = np.percentile([v.co.z for v in bots.data.vertices], 97); recorta(p2, lambda c: c.z < tope - .05)
    zf = max(pts(cej), key=lambda p: p.z) + Vector((0, 0, .016)); som, cin_ = sombrero(HM, pts(piel, B['head'].z) + pts(pel), zf, mat_tela('caban', (.055, .042, .034), 1.3, sheen=.06), mat_tela('cotton_jersey', (.02, .017, .016), .5, .6, 0))
    I = HM.inverted(); zz = (I @ zf).z; recorta(pel, lambda c: (I @ c).z > zz + .012)
    q = pano_plano('poncho', 1.46, 1.75, .0165, .36); q.location = (B['neck_01'].x, B['neck_01'].y - .02, B['neck_01'].z + .045)
    ver(piel, p2, c2, q); bpy.context.view_layer.update(); po = simula_pano(q, 48); tic('poncho %d' % len(po.data.vertices))
    tp = tex_poncho(G + 'telas/poncho1.png', (.24, .17, .115), [(.30, .34, (.36, .075, .05)), (.36, .37, (.55, .46, .32)), (.40, .47, (.09, .065, .05)), (.50, .51, (.55, .46, .32)), (.53, .57, (.36, .075, .05)), (.74, .80, (.09, .065, .05)), (.82, .83, (.55, .46, .32))])
    alisa(c2, 3, 0); mp = mat_png('poncho', tp, G + 'telas/caban_nor_gl.jpg', 7, 1.3, sheen=.12); po.data.materials.append(mp); flecos(po, .065, mp); alisa(po, 5); espesor(po, .005)
else:
    print('pollera z', min(v.co.z for v in p2.data.vertices), max(v.co.z for v in p2.data.vertices)); zt = max(v.co.z for v in p2.data.vertices)
    ver(piel, c2); simula(c2, 22, .07, 1 if len(c2.data.vertices) < 3500 else 0, None, doblez=.15, masa=.2, calidad=5); tic('blusa %d' % len(c2.data.vertices)); solido(c2, .002)
    ver(piel, c2, p2); simula(p2, 32, .05, 1 if len(p2.data.vertices) < 3500 else 0, lambda c: 1 if c.z > zt - .05 else 0, doblez=.6, masa=.4, calidad=5); tic('pollera %d' % len(p2.data.vertices)); solido(p2, .002)
    q = pano_plano('rebozo', 2.25, 1.10, .0185); top = max(p.z for p in pts(piel) + pts(pel)); yb = B['head'].y; solido(pel, .004); q.location = (0, yb + .515, top + .012)
    g = q.vertex_groups.new(name='FIJO'); g.add([v.index for v in q.data.vertices if abs(v.co.x) < .05 and -.54 < v.co.y < -.40], 1, 'REPLACE')
    ver(piel, c2, p2, pel, q); bpy.context.view_layer.update(); po = simula_pano(q, 60, doblez=.5, masa=.35, pin='FIJO'); tic('rebozo %d' % len(po.data.vertices))
    tp = tex_poncho(G + 'telas/rebozo1.png', (.10, .105, .13), [(.86, .87, (.42, .38, .30)), (.89, .93, (.055, .06, .08)), (.95, .96, (.42, .38, .30))], semilla=8)
    mp = mat_png('rebozo', tp, G + 'telas/caban_nor_gl.jpg', 6, 1.1, sheen=.1); po.data.materials.append(mp); alisa(po, 4); espesor(po, .003)
for o in bpy.data.objects: o.hide_viewport = False
bpy.ops.wm.save_as_mainfile(filepath=G + QUIEN + '.blend')
tic('fin')
