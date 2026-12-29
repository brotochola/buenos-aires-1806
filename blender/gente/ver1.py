# Una foto grande de un solo personaje: python ver1.py tipo
exec(open('/home/claude/gente/base.py').read()); from PIL import Image
q = sys.argv[1]; bpy.ops.wm.open_mainfile(filepath=G + q + '.blend'); estudio(); r = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); h = r.pose.bones['head'].head; bpy.data.objects['cuerpo_choque'].hide_render = True; W = Image.new('RGB', (1000, 800))
foto('/tmp/a1.png', (-1.3, -4.6, 1.35), (0, 0, .97), 60, (420, 800), 14); foto('/tmp/c1.png', (h.x - .5, h.y - 1.35, h.z + .06), (h.x, h.y, h.z - .02), 62, (580, 800), 16); W.paste(Image.open('/tmp/a1.png').convert('RGB'), (0, 0)); W.paste(Image.open('/tmp/c1.png').convert('RGB'), (420, 0)); W.save(f'/home/claude/taller/uno_{q}.png')
