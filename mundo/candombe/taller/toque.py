# Del toque grabado a la vuelta que suena en el juego, y a la lista de golpes que mueve las manos de los que tocan.
#   python3 -I mundo/candombe/taller/toque.py <tocada.flac> <pulsos.beats> <vuelta.wav> <toque.json> [compas]
# La vuelta son 16 compases enteros: empieza en un primer pulso y termina justo antes de otro, asi da la vuelta sin que se note.
# Los tres tambores estan grabados en estereo, cada uno en su lugar. Con el lado de donde viene cada golpe y cuanto tiene de grave se sabe quien lo dio.
import sys, json, numpy as np, soundfile as sf
from scipy.signal import stft
from scipy.ndimage import maximum_filter1d
F, B, WAV, SALE = sys.argv[1:5]; N = 16; x, sr = sf.read(F, always_2d=True); p = np.loadtxt(B); t, n = p[:, 0], p[:, 1]; uno = np.where(n == 1)[0]; uno = uno[uno + N * 4 < len(t)]
# ---------- que pedazo: pulso parejo, y la misma fuerza al entrar y al salir ----------
env = lambda a, d=2.4: np.array([np.sqrt((x[int((a + i * d / 8) * sr):int((a + (i + 1) * d / 8) * sr)] ** 2).mean()) for i in range(8)])
def nota(i):
    d = np.diff(t[i:i + N * 4 + 1]); a, b = t[i], t[i + N * 4]; todo = x[int(a * sr):int(b * sr)]; w = np.array([np.sqrt((q ** 2).mean()) for q in np.array_split(todo, N)])
    return 4 * d.std() / d.mean() + abs(d[:4].mean() - d[-4:].mean()) / d.mean() * 6 + np.abs(np.log(env(a) / env(b))).mean() + .8 * w.std() / w.mean()
i0 = int(sys.argv[5]) if len(sys.argv) > 5 else min(uno[2:], key=nota); a, b = t[i0], t[i0 + N * 4]
# el ataque del golpe puede venir unos milesimos antes del pulso anotado: se corta 15 ms antes y se funden 12 ms
A, L = int((a - .015) * sr), int(round((b - a) * sr)); L -= L % 441; f = int(.012 * sr); y = x[A:A + L].copy(); k = np.linspace(0, 1, f)[:, None]; y[:f] = y[:f] * np.sqrt(k) + x[A + L:A + L + f] * np.sqrt(1 - k); sf.write(WAV, y, sr, subtype='PCM_16')
# ---------- los golpes ----------
z = np.concatenate([y[-sr:], y, y[:sr]]); H = 128; fr, tt, l = stft(z[:, 0], sr, nperseg=1024, noverlap=1024 - H); _, _, r = stft(z[:, 1], sr, nperseg=1024, noverlap=1024 - H); l, r = np.abs(l), np.abs(r); tt = tt - 1
def banda(lo, hi, lado=0):
    q = (fr >= lo) & (fr < hi); m = l[q] + r[q]; pan = (r[q] - l[q]) / (m + 1e-9); m = m * (1 if not lado else pan < -.22 if lado < 0 else pan > -.12); e = np.sqrt((m ** 2).sum(0)); return e
def golpes(e, sube, piso, junto=.16):
    s = np.convolve(e, np.ones(3) / 3, 'same'); d = 6; antes = np.array([s[max(0, i - d):max(1, i)].min() for i in range(len(s))]); o = (s - antes) / np.percentile(s, 97); w = int(junto * sr / H); pk = (o == maximum_filter1d(o, w)) & (o > piso) & (s > antes * sube); i = np.where(pk)[0]; return [(tt[j], float(min(1, o[j]))) for j in i if -.02 <= tt[j] < L / sr - .02]
macu = golpes(banda(40, 170), 1.9, .22, .2); rep = golpes(banda(900, 9000, -1), 1.8, .16); lla = golpes(banda(300, 5000, 1), 1.7, .15)
# un golpe grave tambien tiene agudos, del lado derecho: el que coincide con el macu no es del llamador, salvo que sea tan fuerte como los suyos
lla = [g for g in lla if min([abs(g[0] - m[0]) for m in macu] + [9]) > .03 or g[1] > .7]; lla = [g for g in lla if min([abs(g[0] - m[0]) for m in rep] + [9]) > .018 or g[1] > .45]
# el oido junta todo en el ataque, que se ve mejor en los agudos: cada golpe se corre al ataque que tiene al lado
ataque = np.array([g[0] for g in golpes(banda(600, 9000), 1.35, .07, .07)]); al = lambda G: [(float(ataque[np.abs(ataque - s).argmin()]) if np.abs(ataque - s).min() < .045 else s, f) for s, f in G]; macu, lla, rep = al(macu), al(lla), al(rep)
def manos(G): # 0: izquierda, 1: derecha. La derecha lleva el pulso; en las corridas se turnan
    S = []; m = 0; u = -9; Q = []
    for g in sorted(G): # dos golpes del mismo a menos de 9 centesimas son uno solo
        if Q and g[0] - Q[-1][0] < .09: Q[-1] = (Q[-1][0], max(Q[-1][1], g[1]))
        else: Q.append(g)
    for s, f in Q: m = 1 if s - u > .36 else 1 - m; u = s; S.append([round(max(0, s), 3), round(.35 + .65 * f, 2), m])
    return S
T = {'dura': round(L / sr, 5), 'pulsos': [round(v - a + .015, 3) for v in t[i0:i0 + N * 4]], 'macu': manos(macu), 'llamador': manos(lla), 'repicador': manos(rep)}
json.dump(T, open(SALE, 'w'), separators=(',', ':'))
print('desde %.2f s, %.2f s, %.0f pulsos por minuto' % (a, L / sr, 60 * N * 4 / (b - a)), {k: len(v) for k, v in T.items() if k not in ('dura',)}); D = [np.array([g[0] for g in T[k]]) for k in ('macu', 'llamador', 'repicador')]
print('golpes por segundo', [round(len(d) * sr / L, 1) for d in D], 'lo mas junto', [round(float(np.diff(d).min()), 3) for d in D], 'fuera de la grilla (ms)', [round(float(np.median([min(abs(g - (T['pulsos'][i] + k * .153)) for i in range(64) for k in range(4)) for g in d])) * 1000) for d in D])
