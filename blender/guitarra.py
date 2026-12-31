# Guitarra de pulperia, sin voz: un loop original, compuesto para el juego en el estilo de la cifra y el triste.
# Alterna punteos libres en las bordonas con rasguidos secos, como hace el cantor entre copla y copla.
# Cada cuerda se simula entera (Karplus-Strong): un pellizco que va y viene por la cuerda y se apaga. Son ordenes dobles de tripa, como en las guitarras
# de seis ordenes de 1800: cada nota son dos cuerdas apenas desafinadas entre si.
#   python guitarra.py   ->  recursos/sonido/guitarra.mp3
import numpy as np, subprocess, os
from scipy.signal import lfilter, butter, fftconvolve
from scipy.io import wavfile
FS = 44100; R = np.random.default_rng(1806); AQUI = os.path.dirname(os.path.abspath(__file__)); SAL = os.path.join(os.path.dirname(AQUI), 'recursos', 'sonido')
AFINA = [40, 45, 50, 55, 59, 64]; LA = -1.0                          # mi la re sol si mi, un tono abajo: tension de tripa
def cuerda(f, dur, fuerza, donde=.18, brillo=.5, vida=1.):
    n = int(dur * FS); T = FS / f; N = int(T - .5); fr = T - .5 - N; c = (1 - fr) / (1 + fr)
    x = np.zeros(n); e = R.uniform(-1, 1, N); a = np.exp(-(.18 + .55 * brillo * fuerza) * 3); e = lfilter([1 - a], [1, -a], e); e -= e.mean(); e /= np.abs(e).max() + 1e-9; k = max(1, int(donde * N)); e = e - .85 * np.roll(e, k); x[:N] = e * np.hanning(2 * N)[:N] ** .15   # pellizco: donde apoya el dedo
    t60 = np.clip(4.2 * (110 / f) ** .55, .7, 4.5) * vida; g = 10 ** (-3 * T / FS / t60); s = .5 - .32 * brillo * .6                   # lo agudo se apaga antes que lo grave
    b0, b1 = g * (1 - s), g * s; den = np.zeros(N + 3); den[0] = 1; den[1] += c; den[N] -= b0 * c; den[N + 1] -= b0 + b1 * c; den[N + 2] -= b1; return lfilter([1, c], den, x) * fuerza
PISTA = np.zeros(int(75 * FS))
def nota(t, midi, dur=2.2, v=.6, orden=None, **k):
    f = 440 * 2 ** ((midi + LA - 69) / 12); t += R.normal(0, .004); i = int(max(0, t) * FS)
    for q, (d, w) in enumerate(((0, 1), (R.normal(4, 1.2), .62))):   # las dos cuerdas del orden; en las bordonas la segunda va una octava arriba
        y = cuerda(f * 2 ** (d / 1200) * (2 if q and midi < 50 else 1), dur, v * R.uniform(.9, 1.08), **k) * w * (.55 if q and midi < 50 else 1); j = i + int(q * .0022 * FS); y[-600:] *= np.linspace(1, 0, 600); PISTA[j:j + len(y)] += y[:len(PISTA) - j]
AC = {'Lam': [None, 0, 2, 2, 1, 0], 'Mi': [0, 2, 2, 1, 0, 0], 'Rem': [None, None, 0, 2, 3, 1], 'Do': [None, 3, 2, 0, 1, 0], 'Sol': [3, 2, 0, 0, 0, 3], 'Fa': [None, None, 3, 2, 1, 1], 'Mi7': [0, 2, 0, 1, 0, 0]}
def rasgueo(t, ac, v=.5, arriba=False, dur=1.6, vel=.016, seco=False):
    L = [(AFINA[i] + p) for i, p in enumerate(AC[ac]) if p is not None]; L = L[::-1][:4] if arriba else L
    for i, m in enumerate(L): nota(t + i * vel * (1 + .25 * i / len(L)) * (.7 if arriba else 1), m, .16 if seco else dur, v * R.uniform(.75, 1.05) * (.8 if arriba else 1), brillo=.62, donde=.24, vida=.12 if seco else .8)
def golpe(t, v=.25): n = int(.12 * FS); y = lfilter(*butter(2, 420 / (FS / 2)), R.normal(0, 1, n)) * np.exp(-np.arange(n) / FS * 42) * v; i = int(t * FS); PISTA[i:i + n] += y        # la mano que apaga contra la tapa
N = {n: i for i, n in enumerate('do do# re re# mi fa fa# sol sol# la la# si'.split())}; mi = lambda s: N[s[:-1]] + 12 * (int(s[-1]) + 1)
def punteo(t, s, u, v=.62, **k):                                     # "la2:1 si2:.5 ..." notas con su largo en unidades de u segundos
    for x in s.split():
        n, d = x.split(':'); d = float(d) * u * R.uniform(.97, 1.05)
        if n != '-':
            for j, z in enumerate(n.split('+')): nota(t + j * .012, mi(z), max(1.1, d * 2.6), v * R.uniform(.85, 1.1), **k)
        t += d
    return t
T = .8; u = .30
# 1. llamada en las bordonas, sin apuro
T = punteo(T, 'mi2:1 la2:1 si2:.5 do3:.5 re3:1 do3:.5 si2:.5 la2:2.4 -:.6', u); [rasgueo(T + q, a, v, r) for q, a, v, r in ((0, 'Lam', .5, False), (.42, 'Lam', .32, True), (.62, 'Lam', .46, False))]; T += 1.75
T = punteo(T, 'la2:1 do3:1 re3:.5 mi3:1.5 fa3:.5 mi3:.5 re3:.5 do3:.5 si2:2.2 -:.5', u); [rasgueo(T + q, a, v, r) for q, a, v, r in ((0, 'Mi', .52, False), (.42, 'Mi', .32, True), (.62, 'Mi', .46, False))]; T += 1.85
# 2. aire de seis por ocho: bajo, rasguido, apagado
def compas(t, ac, bajo, v=.46, rem=False):
    c = .245; nota(t, bajo, 1.4, .66, brillo=.4); rasgueo(t + c * 1, ac, v * .62, True); rasgueo(t + c * 2, ac, v, seco=False, dur=.8); nota(t + c * 3, bajo + (7 if ac != 'Mi7' else 3), 1.2, .5, brillo=.4); rasgueo(t + c * 4, ac, v * .62, True); rasgueo(t + c * 5, ac, v * .85, seco=not rem); golpe(t + c * 5.02, .16); return t + c * 6 * R.uniform(.995, 1.01)
for a, b in (('Lam', 45), ('Lam', 45), ('Mi7', 40), ('Lam', 45), ('Do', 48), ('Sol', 43), ('Mi7', 40), ('Lam', 45)): T = compas(T, a, b)
# 3. melodia arriba con el bajo caminando
def verso(t, mel, bajos, u=.245):
    t1 = punteo(t, mel, u, .60, brillo=.55, donde=.13); [nota(t + i * 3 * u, mi(b), 1.6, .50, brillo=.35) for i, b in enumerate(bajos.split())]; return t1
T = verso(T, 'mi4:2 mi4:1 fa4:1 mi4:1 re4:1 do4:2 re4:1 mi4:3', 'la2 re3 la2 mi3'); T = verso(T, 'do4+mi4:2 re4:1 do4:1 si3:1 la3:1 si3:2 sol#3:1 mi3:3', 'la2 fa2 mi2 si2')
T = verso(T, 'la3:1 si3:1 do4:1 re4+fa4:2 mi4:1 re4:1 do4:1 si3:1 do4:3', 're3 re3 sol2 do3'); T = verso(T, 'mi4:1 re4:1 do4:1 si3:1.5 la3:.5 sol#3:1 la3:3.6 -:1.4', 'fa2 mi2 la2 la2')
for a, b in (('Lam', 45), ('Rem', 50), ('Mi7', 40), ('Lam', 45)): T = compas(T, a, b, .50)
# 4. floreo que baja y remate
T = punteo(T, 'mi4:.5 re4:.5 do4:.5 si3:.5 la3:.5 sol#3:.5 la3:.5 mi3:.5 fa3:.5 mi3:.5 re3:.5 do3:.5 si2:1 do3:.5 si2:.5 la2:1.6', .27); [rasgueo(T + q, a, v, r) for q, a, v, r in ((0, 'Mi7', .50, False), (.38, 'Mi7', .30, True), (.56, 'Mi7', .46, False), (1.15, 'Lam', .56, False))]; T += 1.15; rasgueo(T + .75, 'Lam', .22, dur=3); T += 4.2
P = PISTA[:int(T * FS)]; cola = PISTA[int(T * FS):int((T + 3) * FS)]; P[:len(cola)] += cola                                                  # lo que sigue sonando al final se suma al principio: el loop no se corta
# la caja: aire a 100 Hz, tapa a 190 y 230, algo a 400; y un cuarto chico de adobe
t = np.arange(int(.25 * FS)) / FS; caja = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d, a in ((98, 26, .75), (188, 34, 1.), (232, 38, .7), (402, 60, .4), (560, 80, .22))); caja /= np.abs(np.fft.rfft(caja, 1 << 16)).max(); y = P + 1.5 * fftconvolve(P, caja)[:len(P)]
n = int(.42 * FS); eco = R.normal(0, 1, n) * np.exp(-np.arange(n) / FS * 13); eco = lfilter(*butter(2, 3200 / (FS / 2)), eco); eco[:int(.006 * FS)] = 0; eco /= np.sqrt((eco ** 2).sum()); y = y + .16 * fftconvolve(np.concatenate([y[-n:], y]), eco)[n:n + len(y)]
y = lfilter(*butter(1, 6500 / (FS / 2)), y); y = lfilter(*butter(1, 60 / (FS / 2), 'high'), y); y = np.tanh(y / np.percentile(np.abs(y), 99.7) * .75) * .9; wavfile.write('/tmp/guitarra.wav', FS, (y * 32000).astype(np.int16)); os.makedirs(SAL, exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/guitarra.wav', '-ac', '1', '-b:a', '96k', os.path.join(SAL, 'guitarra.mp3')], check=True); print(round(len(y) / FS, 1), 's', os.path.getsize(os.path.join(SAL, 'guitarra.mp3')) // 1024, 'KB')
