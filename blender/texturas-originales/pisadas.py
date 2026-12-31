# Pisadas de 1806 para el piso: pie descalzo, zapato de suela lisa, pezuña de buey y casco de caballo sin herrar. No hay fotos libres de eso: las que hay tienen suela de goma y rueda de camion.
#   python pisadas.py      escribe ../tex/huella_n.jpg: 3,20 m de lado, se repite. Normal en rojo y verde, altura en azul (la mitad es el piso sin pisar)
import numpy as np, os
from PIL import Image
N, L = 1024, 3.2; R = np.random.default_rng(1806); H = np.zeros((N, N), np.float32); px = N / L

def gaussian_filter(a, s, mode='wrap'): # con Fourier: da la vuelta en los bordes, asi la foto se repite sin costura
    y, x = np.fft.fftfreq(a.shape[0])[:, None], np.fft.rfftfreq(a.shape[1])[None]; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (x * x + y * y)), a.shape)

def marca(x, y, g, partes, hondo, borde, espejo=1):
    """partes: elipses (adelante, al costado, largo, ancho, giro, cuanto) en metros. Hunde la forma y levanta un borde de barro alrededor."""
    m = .24; n = int(m * px); j, i = np.mgrid[-n:n + 1, -n:n + 1] / px; c, s = np.cos(g), np.sin(g); a = i * c + j * s; b = (-i * s + j * c) * espejo; F = np.zeros_like(a)
    for ad, co, la, an, gi, k in partes:
        cg, sg = np.cos(gi), np.sin(gi); u, v = a - ad, b - co; u, v = u * cg + v * sg, -u * sg + v * cg; F = np.maximum(F, k * np.clip(1.6 * (1 - (u / la * 2) ** 2 - (v / an * 2) ** 2), 0, 1))
    F = gaussian_filter(F, .004 * px); al = gaussian_filter(F, .014 * px); D = -hondo * F + borde * np.clip(al - F, 0, 1); ci, cj = int(x * px), int(y * px)
    Q = np.ix_((np.arange(-n, n + 1) + cj) % N, (np.arange(-n, n + 1) + ci) % N); H[Q] = H[Q] * (1 - np.clip(F * 1.6, 0, 1)) + D # la pisada nueva borra la que habia

DESCALZO = [(-.088, 0, .082, .062, 0, 1), (-.015, .013, .15, .050, 0, .62), (.055, .002, .085, .088, .15, 1), (.115, -.030, .034, .028, 0, .9), (.118, -.006, .024, .018, 0, .8), (.112, .012, .022, .016, 0, .75), (.103, .027, .020, .015, 0, .7), (.090, .040, .018, .014, 0, .65)]
ZAPATO = [(-.095, 0, .070, .062, 0, 1), (.045, 0, .165, .088, .05, .75)]
BUEY = [(.012, -.030, .118, .050, -.10, 1), (.012, .030, .118, .050, .10, 1)]
CABALLO = [(.0, 0, .125, .115, 0, 1)]
RANILLA = [(-.018, 0, .070, .030, 0, 1)]
def camino(clase, n, paso, ancho, hondo, borde):
    x, y, g = R.random() * L, R.random() * L, R.random() * 6.283
    for k in range(n):
        g += R.normal(0, .07); x += np.cos(g) * paso; y += np.sin(g) * paso; e = 1 if k % 2 else -1; h = hondo * R.uniform(.45, 1.1); X, Y = x - np.sin(g) * ancho * e, y + np.cos(g) * ancho * e
        marca(X % L, Y % L, g + e * .10 + R.normal(0, .08), clase, h, borde * h / hondo, e)
        if clase is CABALLO: marca(X % L, Y % L, g, RANILLA, -h * .55, 0)
for _ in range(5): camino(CABALLO, 9, .78, .10, .011, .010)
for _ in range(9): camino(BUEY, 10, .62, .13, .013, .013)
for _ in range(5): camino(ZAPATO, 8, .62, .09, .0055, .005)
for _ in range(7): camino(DESCALZO, 9, .56, .08, .0075, .007)
# el tiempo las gasta: unas quedan enteras y otras apenas se adivinan
f = gaussian_filter(R.standard_normal((N, N)), .22 * px, mode='wrap'); f = (f - f.min()) / (f.max() - f.min()); vieja = gaussian_filter(H, .011 * px, mode='wrap'); H = H * f + vieja * (1 - f) * .75
g1 = gaussian_filter(R.standard_normal((N, N)), .012 * px, mode='wrap'); H += g1 / g1.std() * .0007
dx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * px / 2; dy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * px / 2; l = np.sqrt(dx * dx + dy * dy + 1)
B = np.dstack([-dx / l * .5 + .5, dy / l * .5 + .5, np.clip(.5 + H / .030, 0, 1)]); Image.fromarray((B * 255 + .5).astype(np.uint8)).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../recursos/tex/huella_n.jpg'), quality=92, subsampling=0); print('altura', H.min(), H.max())
