exec(open('/home/claude/gente/base.py').read())
Q, *V = sys.argv[1:]
bpy.ops.wm.open_mainfile(filepath=G + Q + '.blend'); r = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); h = r.pose.bones['head'].head.copy(); k = Q[0]
estudio(); X = {'cuerpo': ((-1.3, -5.2, 1.3), (0, 0, .86), 62, (640, 1100), 26), 'cara': ((h.x - .72, h.y - 1.45, h.z + .1), (h.x, h.y - .02, h.z + .045), 75, (900, 1100), 36),
 'atras': ((2.2, 4.4, 1.7), (0, 0, .86), 62, (640, 1100), 22), 'frente': ((h.x + .25, h.y - 1.5, h.z + .03), (h.x, h.y - .02, h.z + .06), 95, (900, 1100), 36), 'torso': ((-1.6, -2.4, 1.5), (0, 0, 1.15), 62, (900, 1100), 30)}
for v in V: foto(f'/tmp/{k}_{v}.png', *X[v])
print('>> listo')
