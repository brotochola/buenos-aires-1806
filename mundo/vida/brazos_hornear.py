# Los antebrazos de la mujer. A su modelo le sacaron la piel que tapaba el rebozo, y las que venden en el mercado van sin rebozo: al levantar los brazos se veian huecos.
# La mujer y la negra salen del mismo cuerpo: tienen los mismos puntos, con el mismo lugar en la textura. Aca se buscan los triangulos del antebrazo y del codo que tiene una y le faltan a la otra, en el modelo o porque ropa/mujer.bin los da por tapados.
#   python3 mundo/vida/brazos_hornear.py      escribe mundo/vida/ropa/brazos_mujer.bin: de a tres numeros, los puntos de cada triangulo. Hay que volver a correrlo si cambia mujer.glb o ropa/mujer.bin
import json, os, struct
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); TIPO = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32, 5122: np.int16, 5120: np.int8}; ANCHO = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def abre(q): # lee(malla, que): un atributo de una malla del modelo
    b = open(f'{AQUI}/{q}.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    def lee(malla, que):
        x = next(i for i, m in enumerate(j['meshes']) if m['name'] == malla); m = j['meshes'][x]['primitives'][0]
        if que == 'huesos': return [j['nodes'][k]['name'] for k in j['skins'][next(n for n in j['nodes'] if n.get('mesh') == x)['skin']]['joints']]
        a = j['accessors'][m['indices'] if que == 'indices' else m['attributes'][que]]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(TIPO[a['componentType']]); k = ANCHO[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        R = np.ndarray((a['count'], k), t, B, o, (v.get('byteStride') or k * t.itemsize, t.itemsize)).astype(float); return R / np.iinfo(t).max if a.get('normalized') and que == 'POSITION' else R
    return lee
def piel(q):
    lee = abre(q); nom = lee('piel', 'huesos'); J, W = lee('piel', 'JOINTS_0').astype(int), lee('piel', 'WEIGHTS_0'); fuerte = lambda p: np.where(np.isin(J, [nom.index(p + l) for l in 'lr']), W, 0).sum(1) / W.sum(1)
    return [tuple(u) for u in lee('piel', 'TEXCOORD_0')], lee('piel', 'indices').astype(int).reshape(-1, 3), [nom[k] for k in J[np.arange(len(J)), W.argmax(1)]], fuerte('lowerarm_') > .02 # codo: lo que se dobla con el antebrazo, aunque sea un poco

if __name__ == '__main__':
    uv, tiene, *_ = piel('mujer'); UV, todos, hueso, codo = piel('negra'); donde = {}
    for i, u in enumerate(uv): donde.setdefault(u, i)
    b = open(f'{AQUI}/ropa/mujer.bin', 'rb').read(); n = struct.unpack('<I', b[:4])[0]; _, o, c = json.loads(b[4:4 + n])['partes']['piel_queda']; queda = np.unpackbits(np.frombuffer(b, np.uint8, c, 4 + n + o), bitorder='little')[:len(tiene)] > 0
    hay = {frozenset(uv[i] for i in t) for t in tiene[queda]}; faltan = [[donde[UV[i]] for i in t] for t in todos if any(hueso[i].startswith(('lowerarm', 'hand')) or codo[i] for i in t) and frozenset(UV[i] for i in t) not in hay]
    np.array(faltan, '<u2').tofile(f'{AQUI}/ropa/brazos_mujer.bin'); print(len(faltan), 'triangulos')
