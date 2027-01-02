# La cara de enojo de las que venden en el mercado. El gesto ya estaba hecho para el editor de personajes (enojo, en cara/gestos.js): baja las cejas, frunce la nariz, aprieta la boca y entrecierra los ojos.
# El editor lo calcula en cada cuadro sobre una cabeza de 20.000 puntos. Aca se lo pasa a la cabeza que usa el juego, una sola vez: cuanto se corre cada punto y para donde mira despues. Jugando, la placa lo aplica mas o menos, segun la bronca.
#   python3 mundo/vida/enojo_hornear.py      escribe mundo/vida/ropa/enojo.bin (se lee con partes.js). Hay que volver a correrlo si cambian mujer.glb, negra.glb, gente/*.bin o GESTO
import json, os, struct
import numpy as np
from brazos_hornear import AQUI, abre
# el enojo de gestos.js, mas marcado en la nariz y en la boca: se lo mira desde unos metros
lr = lambda k, v: {k + 'Left': v, k + 'Right': v}; cejas = lambda k, v: {f'm_eyebrows-{l}-{k}': v for l in ('left', 'right')}; par = lambda k, v: {f'b_{l}{k}': v for l in ('Left', 'Right')}
GESTO = {**cejas('down', .85), **par('BrowDown', .42), **lr('browDown', .1), 'b_NoseWrinkler': .5, **lr('noseSneer', .3), 'm_mouth-compression': .6, **lr('mouthFrown', .6), **lr('eyeSquint', .2), **par('LowerLidUp', .3)}

def partes(f):
    b = open(f'{AQUI}/gente/{f}.bin', 'rb').read(); n = struct.unpack('<I', b[:4])[0]; C = json.loads(b[4:4 + n]); T = {'f4': '<f4', 'u1': 'u1', 'u2': '<u2', 'i2': '<i2'}
    return {**C, **{k: np.frombuffer(b, T[t], c, 4 + n + o) for k, (t, o, c) in C['partes'].items()}}
def normales(P, caras):
    N = np.zeros_like(P); a, b, c, d = (P[caras[:, k]] for k in range(4)); n = np.cross(c - a, d - b)
    for k in range(4): np.add.at(N, caras[:, k], n)
    return N / np.maximum(1e-12, np.linalg.norm(N, axis=1))[:, None]
def cerca(A, B): # de cada punto de A, los tres mas cercanos de B y cuanto pesa cada uno
    I, W = [], []
    for p in np.array_split(A, max(1, len(A) // 500)): D = ((p[:, None] - B[None]) ** 2).sum(2); i = np.argpartition(D, 3, 1)[:, :3]; w = 1 / (np.take_along_axis(D, i, 1) + 1e-10); I.append(i); W.append(w / w.sum(1, keepdims=True))
    return np.concatenate(I), np.concatenate(W)

if __name__ == '__main__':
    C = partes('comun'); sale = {}; caras = C['caras'].reshape(-1, 4).astype(int)
    for q in ('mujer', 'negra'):
        D = partes(q); P = D['puntos'].reshape(-1, 3).astype(float); n = len(P) - C['extra']; d = np.zeros_like(P); falta = set(GESTO) - {g[0] for g in C['gestos']}; assert not falta, falta
        for k, a, m in C['gestos']:
            if k in GESTO: np.add.at(d, C['gi'][a:a + m], C['gd'].reshape(-1, 3)[a:a + m] * C['paso'] * GESTO[k])
        d *= D['proporcion']; F = caras[(caras < n).all(1)]; N0, N1 = normales(P, F), normales(P + d, F); dn = N1 - N0; lee = abre(q)
        for malla in ('piel', 'ceja', 'pest'):
            V = lee(malla, 'POSITION') * D['escala']
            if malla == 'piel': sel = np.where(V[:, 1] > P[:n, 1].min() + .05)[0]; I, W = cerca(V[sel], P[:n])
            else: sel = np.arange(len(V)); x = cerca(V, D[malla + '_p'].reshape(-1, 3))[0]; x = x[sel, ((V[:, None] - D[malla + '_p'].reshape(-1, 3)[x]) ** 2).sum(2).argmin(1)]; I, W = D[malla + '_i'].reshape(-1, 3)[x], D[malla + '_w'].reshape(-1, 3)[x] # las cejas y las pestañas ya vienen atadas a tres puntos de la piel
            m = (d[I] * W[..., None]).sum(1) / D['escala']; mn = (dn[I] * W[..., None]).sum(1) * (malla == 'piel'); lejos = np.linalg.norm(V[sel] - (P[I] * W[..., None]).sum(1), axis=1)
            k = np.linalg.norm(m, axis=1) > 5e-5; print(q, malla, k.sum(), 'puntos, hasta', round(np.linalg.norm(m, axis=1).max() * 1000, 1), 'mm; error', round(lejos[k].max() * 1000, 2), 'mm')
            sale[f'{q}_{malla}_i'] = sel[k].astype('<u2'); sale[f'{q}_{malla}_p'] = np.round(m[k] * 1e6).clip(-32767, 32767).astype('<i2').ravel(); sale[f'{q}_{malla}_n'] = np.round(mn[k] / 2 * 32767).astype('<i2').ravel()
    tabla, o = {}, 0
    for k, x in sale.items(): tabla[k] = ['u2' if x.dtype == np.uint16 else 'i2', o, len(x)]; o += x.nbytes + 3 & ~3
    t = json.dumps({'partes': tabla}, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); b = struct.pack('<I', len(t)) + t + b''.join(x.tobytes() + b'\0' * (-x.nbytes % 4) for x in sale.values()); open(f'{AQUI}/ropa/enojo.bin', 'wb').write(b); print(len(b) // 1024, 'KB')
