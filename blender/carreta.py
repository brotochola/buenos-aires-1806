"""Carreta tucumana (segun Vidal) y rueda suelta para que gire. Deja mundo/vida/carreta.glb y mundo/vida/rueda.glb"""
import os,sys
AQ=os.path.dirname(os.path.abspath(__file__)); src=open(AQ+'/plaza.py').read(); __file__=AQ+'/plaza.py'
exec(open(AQ+'/recova.py').read().split('# ---------- alas')[0])
import random; from mathutils import Matrix
R=random.Random(3)
def M(n,c): return mat(n,c)
ID=lambda x,y,z:(x,y,z)
exec(src[src.index('class Acc'):src.index('def frame(')])
A=Acc(); CUERO=M('cuero',(.30,.17,.09)); PAJA=M('paja',(.52,.40,.20))
exec(src[src.index('def loc(x,z,g)'):src.index('def toldo(')])
rueda0=rueda
def sale(n):
    global A
    for o in list(col.objects): bpy.data.objects.remove(o)
    A.flush(n)
    for m in bpy.data.materials:
        b=m.node_tree and m.node_tree.nodes.get('Principled BSDF')
        if b:
            for l in list(b.inputs['Base Color'].links)+list(b.inputs['Normal'].links): m.node_tree.links.remove(l)
            b.inputs['Base Color'].default_value=m.diffuse_color
    bpy.ops.export_scene.gltf(filepath=os.path.dirname(AQ)+f'/mundo/vida/{n}.glb',export_texcoords=False); A=Acc()
rueda=lambda *a:None
carreta(0,0,0,False); sale('carreta')
rueda0(ID,0,0,1.15); sale('rueda')
