# Fotos de prueba: python ver.py tipo [tipo ...]  -> una hoja con cuerpo de frente, de atras y cara
exec(open('/home/claude/gente/base.py').read()); from PIL import Image
Q = [a for a in sys.argv[1:] if a[0] != '-']; W = Image.new('RGB', (len(Q) * 620, 760))
for k, q in enumerate(Q):
    bpy.ops.wm.open_mainfile(filepath=G + q + '.blend'); estudio(); r = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); h = r.pose.bones['head'].head; bpy.data.objects['cuerpo_choque'].hide_render = True
    foto('/tmp/a.png', (-1.3, -4.3, 1.35), (0, 0, .92), 66, (310, 760), 10); foto('/tmp/b.png', (1.6, 4.2, 1.5), (0, 0, .92), 66, (310, 380), 8); foto('/tmp/c.png', (h.x - .55, h.y - 1.3, h.z + .14), (h.x, h.y, h.z + .07), 72, (310, 380), 12)
    for f, p in (('a', (0, 0)), ('b', (310, 380)), ('c', (310, 0))): W.paste(Image.open(f'/tmp/{f}.png').convert('RGB'), (k * 620 + p[0], p[1]))
    W.save('/home/claude/taller/tipos.png')
