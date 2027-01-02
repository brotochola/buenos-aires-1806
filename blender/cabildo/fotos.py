# Las fotos propias del Cabildo por dentro: damasco, alfombra, papeles escritos y los dos cuadros.   python fotos.py <carpeta con lo bajado>  ->  mundo/cabildo/*.webp
# El damasco es floral_jacquard, de Poly Haven (CC0), vuelto gris para teñirlo. Los cuadros son de dominio publico: "Carlos IV de rojo" (Goya, 1789) y "Cristo crucificado" (Velazquez, 1632), los dos en el Prado.
# La alfombra y los papeles se dibujan aca: no hay ninguna descripcion de las del Cabildo.
import math, os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC = sys.argv[1]; AQUI = os.path.dirname(os.path.abspath(__file__)); SALE = os.path.join(os.path.dirname(os.path.dirname(AQUI)), 'mundo', 'cabildo'); R = np.random.default_rng(1806)
guarda = lambda im, n, q=82: (im.convert('RGB').save(f'{SALE}/{n}.webp', quality=q, method=6), print(n, im.size, os.path.getsize(f'{SALE}/{n}.webp') // 1024, 'KB'))
ruido = lambda w, h, n: np.asarray(Image.fromarray((R.random((n, n * w // h)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), float) / 255

# damasco: el dibujo de la tela, mas marcado, en gris alrededor de la mitad. El color se lo da cada mueble
a = np.asarray(Image.open(f'{SRC}/tx/floral_jacquard_c.jpg').convert('L').resize((512, 512), Image.LANCZOS), float); b = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(60)), float); a = a / b; a = (a - a.mean()) / a.std()
guarda(Image.fromarray(np.clip(150 + a * 34, 20, 250).astype(np.uint8)), 'damasco_c'); guarda(Image.open(f'{SRC}/tx/floral_jacquard_n.jpg').resize((512, 512), Image.LANCZOS), 'damasco_n', 88)

# los cuadros, oscurecidos por el barniz y el humo de las velas
for n, lado, caja in (('retrato', (512, 600), (.03, .03, .97, .842)), ('cristo', (400, 600), (0, 0, 1, 1))):
    i = Image.open(f'{SRC}/{n}.jpg').convert('RGB'); w, h = i.size; i = i.crop((int(w * caja[0]), int(h * caja[1]), int(w * caja[2]), int(h * caja[3]))).resize(lado, Image.LANCZOS); x = np.asarray(i, float); guarda(Image.fromarray(np.clip(x * (.92, .86, .74), 0, 255).astype(np.uint8)), n, 86)

# papeles: cuatro hojas con letra de escribano. Cada renglon es una linea que sube y baja, mas gruesa al bajar
W, H = 1024, 768; im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
for k in range(4):
    x0, w = k * 256, 256; base = np.array((206, 188, 150)) * (.92 + .06 * k / 3); d.rectangle((x0, 0, x0 + w, H), fill=tuple(int(v) for v in base)); tinta = (58 + 8 * k, 38 + 4 * k, 24)
    y = 60 + (k == 1) * 90; fin = (700, 560, 690, 300)[k]
    if k == 1: [d.ellipse((x0 + 128 - r, 55 - r * .8, x0 + 128 + r, 55 + r * .8), outline=tinta, width=2) for r in (34, 30, 18)]      # el sello
    while y < fin:
        x = x0 + 44 + R.normal(0, 3) + (22 if R.random() < .12 else 0); largo = x0 + 238 if R.random() > .15 else x0 + 120 + R.random() * 90
        while x < largo:
            n = int(R.integers(2, 9)); px, py = x, y
            for _ in range(n):
                alta = R.random() < .22; baja = R.random() < .15; h_ = 15 if alta else 6; ab = 9 if baja else 0; d.line((px, py, px + 3, py - h_), fill=tuple(c + 40 for c in tinta), width=1); d.line((px + 3, py - h_, px + 3.6, py + ab), fill=tinta, width=2); d.arc((px + 2, py - 4, px + 8, py + 1), 0, 180, fill=tuple(c + 25 for c in tinta), width=1); px += 5.5 + R.random() * 1.5
            x = px + 7
        y += 21 + R.normal(0, .7)
    if fin < 720: d.line([(x0 + 130 + 46 * math.sin(t * .9) * (1 - t / 22), fin + 36 + 16 * math.cos(t * 1.3) + t) for t in np.linspace(0, 20, 90)], fill=tinta, width=2)          # la rubrica
x = np.asarray(im, float); m = .86 + .2 * ruido(W, H, 7) + .06 * (ruido(W, H, 90) - .5); borde = np.minimum(np.minimum(np.arange(W) % 256, 255 - np.arange(W) % 256)[None], np.minimum(np.arange(H), H - 1 - np.arange(H))[:, None]); x = x * m[..., None] * (1 - .30 * np.exp(-borde / 9.))[..., None] * (1, .985, .95); guarda(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)), 'papel')

# la alfombra inglesa: campo colorado con ramos en damero, una guarda de hojas y flores y los nudos a la vista. Se dibuja un cuarto y se espeja
W, H = 1024, 512; C = dict(rojo=(104, 26, 22), vino=(66, 16, 20), verde=(44, 58, 38), crema=(178, 152, 108), azul=(30, 40, 62), rosa=(160, 78, 62), oro=(150, 108, 48)); S = 2; im = Image.new('RGB', (W // 2 * S, H // 2 * S), C['rojo']); d = ImageDraw.Draw(im)
def flor(x, y, r, c1, c2, n=8, g=0.): [d.ellipse((x + math.cos(t) * r * .62 - r * .38, y + math.sin(t) * r * .62 - r * .38, x + math.cos(t) * r * .62 + r * .38, y + math.sin(t) * r * .62 + r * .38), fill=C[c1]) for t in (g + k * 2 * math.pi / n for k in range(n))]; d.ellipse((x - r * .42, y - r * .42, x + r * .42, y + r * .42), fill=C[c2]); d.ellipse((x - r * .18, y - r * .18, x + r * .18, y + r * .18), fill=C['oro'])
def hoja(x, y, l, g, c): u, v = math.cos(g), math.sin(g); d.polygon([(x + u * l * t - v * l * .24 * math.sin(math.pi * t) * s, y + v * l * t + u * l * .24 * math.sin(math.pi * t) * s) for s, T in ((1, np.linspace(0, 1, 8)), (-1, np.linspace(1, 0, 8))) for t in T], fill=C[c])
def ramo(x, y, e):
    for k in range(8): hoja(x, y, 46 * e * (1.15 if k % 2 else .85), k * math.pi / 4 + .2, 'verde')
    for k in range(4): flor(x + 27 * e * math.cos(k * math.pi / 2), y + 27 * e * math.sin(k * math.pi / 2), 11 * e, 'rosa', 'vino', 6)
    flor(x, y, 20 * e, 'crema', 'rosa')
wq, hq = W // 2 * S, H // 2 * S
for j in range(6):
    for i in range(10): x, y = wq - i * 128, hq - j * 128 - (64 if i % 2 else 0); ramo(x, y, 1.05 if (i + j) % 2 == 0 else .8); flor(x - 64, y + (32 if i % 2 else -32), 7, 'oro', 'vino', 5)
G = [(0, 14, 'vino'), (14, 20, 'crema'), (20, 104, 'azul'), (104, 110, 'oro'), (110, 122, 'vino'), (122, 126, 'crema')]         # la guarda, de afuera para adentro
for a_, b_, c in G: a_, b_ = a_ * S // 2 * 1, b_ * S // 2 * 1; d.rectangle((a_, a_, wq, b_ - 1), fill=C[c]); d.rectangle((a_, a_, b_ - 1, hq), fill=C[c])
m = 62 * S // 2
for t in np.arange(m, wq + 60, 58): k = int((t - m) // 58); flor(t, m, 21 if k % 2 == 0 else 12, 'crema' if k % 2 == 0 else 'rosa', 'rojo'); [hoja(t + 29, m, 24, g, 'verde') for g in (.7, -.7, math.pi - .7, math.pi + .7)]
for t in np.arange(m + 58, hq + 60, 58): k = int((t - m) // 58); flor(m, t, 21 if k % 2 == 0 else 12, 'crema' if k % 2 == 0 else 'rosa', 'rojo'); [hoja(m, t - 29, 24, g, 'verde') for g in (.9, -.9, math.pi - .9, math.pi + .9)]
q = np.asarray(im.resize((W // 2, H // 2), Image.BOX), float); q = np.concatenate([q, q[:, ::-1]], 1); q = np.concatenate([q, q[::-1]], 0); nudo = .88 + .12 * (np.arange(H)[:, None] % 2) + .07 * (np.arange(W)[None] % 2); gasto = .74 + .42 * ruido(W, H, 9) + .12 * (ruido(W, H, 256) - .5); gris = q.mean(-1, keepdims=True); q = (q * .86 + gris * .14) * (nudo * gasto)[..., None]; guarda(Image.fromarray(np.clip(q, 0, 255).astype(np.uint8)), 'alfombra', 84)
