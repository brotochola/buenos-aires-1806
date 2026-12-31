# El pelo de la mujer y de la señora. El modelo libre (MPFB) lo trae en trencitas pegadas, un peinado de otro siglo que de lejos parece un gorro tejido.
# En 1806 iba peinado hacia atras y recogido en un rodete. La malla sirve igual: alcanza con cambiarle la foto y el relieve, que se dibujan aca pelo por pelo.
# Va despues de exporta.py:  python blender/gente/pelo.py
import json, struct, io, os
import numpy as np
from PIL import Image
N = 1024; R = np.random.default_rng(1806); VIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'mundo', 'vida')

def rayas(u, v, fino, largo, sem):  # ruido estirado: v cambia rapido (de un pelo a otro) y u despacio (a lo largo del pelo)
    r = np.random.default_rng(sem); T = r.random((64, 4096)).astype(np.float32); a = u * largo; b = v * fino
    i = np.floor(a).astype(int); j = np.floor(b).astype(int); f = a - i; g = b - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); t = lambda y, x: T[y % 64, x % 4096]
    return (t(i, j) * (1 - f) + t(i + 1, j) * f) * (1 - g) + (t(i, j + 1) * (1 - f) + t(i + 1, j + 1) * f) * g

y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N
# adelante (la franja de la izquierda) los pelos van de la frente hacia atras, apenas ondeados; el rodete (el circulo) es un mechon enroscado
onda = y + .006 * np.sin(x * 9 + y * 14) + .0025 * np.sin(x * 31 + y * 40)
cx, cy, rad = .655, .51, .335; dx, dy = x - cx, y - cy; r = np.hypot(dx, dy) / rad; ang = np.arctan2(dy, dx) / (2 * np.pi); vuelta = r * 2.6 - ang
def pelo(u, v): return .46 * rayas(u, v, 300, 5, 1) + .34 * rayas(u, v, 120, 4, 2) + .20 * rayas(u, v, 520, 9, 3)
A = pelo(x, onda); mechon = rayas(x, onda, 26, 2, 4); surcoA = 1 - .5 * np.exp(-((onda * 26 % 1 - .5) / .10) ** 2) * (mechon > .5)
fr = vuelta % 1; w = np.clip((ang - .38) / .12, 0, 1); w = w * w * (3 - 2 * w) # donde el circulo se cierra, el dibujo se funde con el del otro lado: si no, queda un tajo
cierra = lambda f: f(ang) * (1 - w) + f(ang - 1) * w; B = cierra(lambda a: pelo(a * 3 + 3.5, r + .02 * np.sin(a * 12.566))); surcoB = 1 - .72 * np.exp(-(np.minimum(fr, 1 - fr) / .085) ** 2)
es = 1 / (1 + np.exp((r - 1.0) * 60)); H = A * (1 - es) + B * es; S = surcoA * (1 - es) + surcoB * es; M = mechon * (1 - es) + cierra(lambda a: rayas(a * 3 + 3, r * 2.6 - a + 1, 6, 2, 5)) * es
luz = np.clip(.42 + .95 * (H - .5) * 1.5 + .30 * (M - .5), .06, 1.2) * S
color = lambda osc, cla: np.clip(np.array(osc) + (np.array(cla) - np.array(osc)) * luz[..., None], 0, 255).astype(np.uint8)
alto = (H * .55 + .45 * M) * S; g = 3.2; gy, gx = np.gradient(alto); n = np.dstack([-gx * g, gy * g, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True); NOR = ((n * .5 + .5) * 255).round().astype(np.uint8)
def webp(a, q, l=N): b = io.BytesIO(); Image.fromarray(a).resize((l, l), 1).save(b, 'WEBP', quality=q, method=6); return b.getvalue()

for quien, C, lado in (('mujer', color([26, 19, 14.], [86, 66, 49.]), 1024), ('senora', color([14, 11, 9.], [54, 43, 35.]), 1024)):
    GLB = os.path.join(VIDA, quien + '.glb'); b = open(GLB, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; J = json.loads(b[20:20 + n]); bi = b[28 + n:]; V = J['bufferViews']; nueva = {}
    for im in J['images']:
        if im['name'] == quien + '_pelo': nueva[im['bufferView']] = webp(C, 86, lado)
        if im['name'] == 'n_normalsbuns': nueva[im['bufferView']] = webp(NOR, 88)
    assert nueva, 'cambiaron los nombres de las fotos en ' + GLB
    s = b''
    for i, v in enumerate(V):
        d = nueva.get(i) or bi[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]; s += b'\0' * (-len(s) % 4); v['byteOffset'] = len(s); v['byteLength'] = len(d); s += d
    s += b'\0' * (-len(s) % 4); J['buffers'][0]['byteLength'] = len(s); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(GLB, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(s)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(s), 0x004E4942) + s); print(quien + '.glb', len(b), '->', 28 + len(j) + len(s))
