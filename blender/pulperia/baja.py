# Baja los modelos y fotos libres (CC0) que usa la pulperia.  python baja.py <carpeta>
# Catalogos completos: https://api.polyhaven.com/assets?t=models (tambien t=textures) y https://mint.gg/free-3d-models
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
R = sys.argv[1]; get = lambda u: subprocess.run(['curl', '-sL', '--retry', '3', u], capture_output=True, check=True).stdout
def deja(p, b): os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(b)
def modelo(k):
    f = json.loads(get(f'https://api.polyhaven.com/files/{k}'))['gltf']['1k']['gltf']; deja(f'{R}/src/{k}/{k}.gltf', get(f['url'])); [deja(f'{R}/src/{k}/{p}', get(v['url'])) for p, v in f['include'].items()]
def textura(k):
    f = json.loads(get(f'https://api.polyhaven.com/files/{k}')); [deja(f'{R}/tx/{k}_{s}.jpg', get(f[m]['1k']['jpg']['url'])) for m, s in (('Diffuse', 'c'), ('nor_gl', 'n'))]
def mint(k): deja(f'{R}/src/{k}.glb', get(f'https://mint.gg/free-3d-models/download/{k}.glb'))
PH = 'wine_barrel_01 wooden_stool_01 wooden_bookshelf_worn wooden_crate_01 wicker_basket_01 wicker_basket_02 wooden_bucket_01 wooden_bucket_02 ceramic_pot brass_pot_02 wooden_candlestick wooden_lantern_01 wooden_bowl_02 carved_wooden_plate wooden_cutting_board treasure_chest wooden_broom'.split()
if __name__ == '__main__':
    with ThreadPoolExecutor(5) as e: [q.result() for q in [e.submit(modelo, k) for k in PH] + [e.submit(textura, k) for k in ('wood_table_worn', 'bamboo_wall', 'hessian_230')] + [e.submit(mint, k) for k in ('antique-stoneware-jug', 'garlic-bulb', 'crusty-bread-loaf')]]
