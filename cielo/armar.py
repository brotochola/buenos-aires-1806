"""Arma el cielo nocturno real: estrellas.json (catálogo) y vialactea.jpg, a partir de d3-celestial (Olaf Frohn, BSD-3).
Uso: python armar.py carpeta-data-de-d3-celestial"""
import json, sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = sys.argv[1]; A = os.path.dirname(os.path.abspath(__file__))
E = []
for f in json.load(open(D + '/stars.6.json'))['features']:
    r, d = f['geometry']['coordinates']; p = f['properties']; E += [round(r % 360, 2), round(d, 2), round(p['mag'], 2), round(float(p['bv'] or .5), 2)]
json.dump(E, open(A + '/estrellas.json', 'w'), separators=(',', ':')); print(len(E) // 4, 'estrellas')
W, H = 2048, 1024; s = np.zeros((H, W))   # columna = ascensión recta, fila = declinación (90 arriba)
for f in json.load(open(D + '/mw.json'))['features']:
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    for pol in f['geometry']['coordinates']:
        for k, anillo in enumerate(pol):
            if len(anillo) < 3: continue
            x = np.unwrap(np.radians([c[0] for c in anillo])); p = [(a / 6.283185 * W, (90 - c[1]) / 180 * H) for a, c in zip(x, anillo)]
            for o in (-W, 0, W): d.polygon([(a + o, b) for a, b in p], fill=0 if k else 255)
    s += np.asarray(im).astype(float) / 255
s = np.tile(s / s.max(), (1, 3)); suave = lambda a, r: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255
s = (.55 * suave(s, 9) + .45 * suave(s, 26))[:, W:2 * W]
g = np.random.default_rng(1806); n = np.zeros((H, W)); amp = 0
for o in range(2, 8):
    c = g.random((2 ** o, 2 ** (o + 1))); c = np.hstack([c, c, c]); q = np.asarray(Image.fromarray((c * 255).astype('uint8')).resize((W * 3, H), 3)).astype(float)[:, W:2 * W] / 255; n += q * .62 ** o; amp += .62 ** o
n = (n / amp - .5) * 3.2 + .5
ra = np.radians(np.arange(W) / W * 360)[None]; de = np.radians(90 - np.arange(H) / H * 180)[:, None]
polo = (np.radians(192.86), np.radians(27.13)); cen = (np.radians(266.4), np.radians(-29.0)); ang = lambda c: np.sin(de) * np.sin(c[1]) + np.cos(de) * np.cos(c[1]) * np.cos(ra - c[0])
b = np.degrees(np.arcsin(np.clip(ang(polo), -1, 1))); cc = np.clip(ang(cen), 0, 1); plano = np.exp(-(b / 9) ** 2)
polvo = np.exp(-((b - 1.0 + (n - .5) * 9) / 2.6) ** 2) * (.35 + .65 * cc ** 2)          # la franja oscura de polvo
l = (s * .75 + plano * .35) * (.42 + .95 * cc ** 3) * np.clip(.35 + .9 * n, .15, 1.5) * (1 - .78 * np.clip(polvo, 0, 1))
rgb = l[..., None] * (np.array([.78, .86, 1.0]) * (1 - cc ** 4)[..., None] + np.array([1.0, .86, .68]) * (cc ** 4)[..., None])
Image.fromarray((np.clip(rgb, 0, 1) ** (1 / 2.2) * 255).astype('uint8')).save(A + '/vialactea.jpg', quality=88)
