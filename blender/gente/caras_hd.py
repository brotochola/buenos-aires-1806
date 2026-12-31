"""La cara ocupa un pedacito de la textura de piel: de cerca se ve borrosa. Esto recorta esa zona del original de 4096
y la guarda aparte (mundo/vida/cara_*.webp), con el mismo tono que ya tiene la persona. La usa materiaGente. Uso: python caras_hd.py"""
import json, struct, io, os, sys, glob, numpy as np
from PIL import Image
R = os.path.dirname(os.path.abspath(__file__)) + '/../../mundo/vida/'; S = os.environ.get('PIELES', '/root/.config/blender/5.3/extensions/.user/user_default/mpfb/data/skins/')
X0, X1, Y0, Y1 = .72, .985, .33, .70  # donde esta la cara en la textura (desde arriba a la izquierda)
PIEL = json.loads(os.environ['CUALES']) if 'CUALES' in os.environ else {'paisano': 'jartur69_middleage_slavic_male_with_genitals_and_beard', 'negro': 'mindfront_skin_male_african_middleage', 'negra': 'middleage_african_female', 'senora': 'young_caucasian_female', 'forastero': 'jartur69_middleage_slavic_male_with_genitals_and_beard'}
def saca(n):
    b = open(R + n + '.glb', 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); o = 28 + l; m = next(m for m in j['materials'] if m['name'].startswith('piel')); t = j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]; i = t.get('source', t.get('extensions', {}).get('EXT_texture_webp', {}).get('source')); v = j['bufferViews'][j['images'][i]['bufferView']]; p = o + v.get('byteOffset', 0); return Image.open(io.BytesIO(b[p:p + v['byteLength']])).convert('RGB')
todas = {d: next((f for f in sorted(glob.glob(S + d + '/*.png')) if not any(k in f.lower() for k in ('norm', 'nrm', 'spec'))), None) for d in os.listdir(S)}
for n in ('forastero', 'hombre', 'paisano', 'negro', 'negra', 'mujer', 'senor', 'senora'):
    a = np.asarray(saca(n).resize((256, 256))).astype(float); mejor = None; zona = np.s_[int(Y0 * 256):int(Y1 * 256), int(X0 * 256):int(X1 * 256)]
    for d, f in ([(PIEL[n], todas[PIEL[n]])] if n in PIEL else todas.items()):  # si no se sabe de que piel salio, es la que mejor calza
        if not f: continue
        c = np.asarray(Image.open(f).convert('RGB').resize((256, 256))).astype(float); G = [np.polyfit(c[zona][..., k].ravel(), a[zona][..., k].ravel(), 1) for k in range(3)]; e = np.mean([np.abs(np.polyval(G[k], c[zona][..., k]) - a[zona][..., k]).mean() for k in range(3)])
        if mejor is None or e < mejor[0]: mejor = (e, d, f, G)
    e, d, f, G = mejor; im = Image.open(f).convert('RGB'); W, H = im.size; c = np.asarray(im.crop((int(X0 * W), int(Y0 * H), int(X1 * W), int(Y1 * H))).resize((544, 758), Image.LANCZOS)).astype(float); q = np.dstack([np.polyval(G[k], c[..., k]) for k in range(3)]).clip(0, 255).astype('uint8'); Image.fromarray(q).save(R + f'cara_{n}.webp', quality=84); print(n, d, W, 'error', round(e, 1), os.path.getsize(R + f'cara_{n}.webp') // 1024, 'KB')
