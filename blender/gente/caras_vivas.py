"""Arma las caras en vivo de todos los personajes, para el editor (mundo/vida/personajes.html). No necesita Blender y tarda menos de un minuto.

La idea: toda la gente salio de la misma malla de MakeHuman, y su piel conserva la textura original. Asi que cada punto de la cabeza se reconoce por su lugar en
la textura, y el punto 1234 es la misma puntita de la nariz en todos. Entonces la malla, los gestos, las bocas para hablar y los rasgos se guardan una sola vez:
  mundo/vida/gente/comun.bin    la malla de la cabeza, los gestos, los dientes y la lengua. La forma de referencia es la de la señora
  mundo/vida/gente/rasgos.bin   las perillas del editor: nariz, menton, edad...
  mundo/vida/gente/pelos.bin    los peinados, atados al cuero cabelludo: le quedan a cualquiera
  mundo/vida/gente/<quien>.bin  lo propio de cada uno: donde esta cada punto, los ojos, las pestañas y las cejas
  mundo/vida/gente/*.webp       la piel de cada uno, y lo que comparten

Uso: python caras_vivas.py <carpeta>
En la carpeta van, todos de uso libre (CC0):
  base.obj     github.com/makehumancommunity/makehuman, makehuman/data/3dobjs/base.obj
  faceunits/   files.makehumancommunity.org/functional/faceunits01.zip, abierto
  cara/        del mismo lugar que base.obj: poseunits/face-poseunits.*, rigs/default.mhskel, rigs/default_weights.mhw y, en cara/musculos, targets/expression/units/caucasian
  hablar/      files.makehumancommunity.org/functional/visemes02.zip, los .target sin 'viseme_' en el nombre
  rasgos/      del mismo lugar que base.obj: targets/{nose,mouth,eyes,chin,cheek,forehead,head,ears,eyebrows,neck,macrodetails}
  sys/         de files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip: teeth/teeth_base, tongue/tongue01,
               eyelashes/eyelashes0[12], eyebrows/eyebrow0{02,09,12} y hair/{short01,short02,short03,short04,ponytail01,braid01}"""
import sys, os, io, re, json, glob, struct, numpy as np
from PIL import Image, ImageFilter
from camisas import DE_SACO, Torso, presta, camisas, tapados, normales, en255, Red
from rebozo import ata
C = sys.argv[1].rstrip('/\\') + '/'; VIDA = os.path.dirname(os.path.abspath(__file__)) + '/../../mundo/vida/'; SALE = VIDA + 'gente/'; os.makedirs(SALE, exist_ok=True)
REF = 'senora' # la cabeza de referencia: en ella se miden la linea del pelo, los labios y el escote
QUIENES = {q: dict(pest=p, ceja=c) for q, p, c in (('senora', 'eyelashes01', 'eyebrow002'), ('mujer', 'eyelashes01', 'eyebrow002'), ('negra', 'eyelashes01', 'eyebrow002'), ('hombre', 'eyelashes02', 'eyebrow009'),
    ('paisano', 'eyelashes02', 'eyebrow009'), ('negro', 'eyelashes02', 'eyebrow012'), ('senor', 'eyelashes02', 'eyebrow009'), ('forastero', 'eyelashes02', 'eyebrow009'))}
PELOS = ['short01', 'short02', 'short03', 'short04', 'ponytail01', 'braid01']

# ---------- lectores ----------
class Glb:
    def __init__(g, f): g.b = open(f, 'rb').read(); n = struct.unpack('<I', g.b[12:16])[0]; g.J = json.loads(g.b[20:20 + n]); g.o = 28 + n
    def lee(g, i):
        T = {5120: ('i1', 127), 5121: ('u1', 255), 5122: ('<i2', 32767), 5123: ('<u2', 65535), 5125: ('<u4', 1), 5126: ('<f4', 1)}; a = g.J['accessors'][i]; v = g.J['bufferViews'][a['bufferView']]; d, k = T[a['componentType']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        w = np.dtype(d).itemsize; s = v.get('byteStride', w * c); r = np.lib.stride_tricks.as_strided(np.frombuffer(g.b, d, offset=g.o + v.get('byteOffset', 0) + a.get('byteOffset', 0), count=((a['count'] - 1) * s + w * c) // w), (a['count'], c), (s, w)); return r / k if a.get('normalized') else r.copy()
    def imagen(g, t): t = g.J['textures'][t]; i = t.get('extensions', {}).get('EXT_texture_webp', {}).get('source', t.get('source')); v = g.J['bufferViews'][g.J['images'][i]['bufferView']]; p = g.o + v.get('byteOffset', 0); return Image.open(io.BytesIO(g.b[p:p + v['byteLength']]))
    def parte(g, nombre, esc):
        pr = next(g.J['meshes'][x['mesh']]['primitives'][0] for x in g.J['nodes'] if x.get('name') == nombre and 'mesh' in x); t = g.J['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture']; x = t.get('extensions', {}).get('KHR_texture_transform', {}); A = pr['attributes']
        return dict(P=g.lee(A['POSITION']) * esc, UV=g.lee(A['TEXCOORD_0']) * x.get('scale', [1, 1]) + x.get('offset', [0, 0]), T=g.lee(pr['indices']).reshape(-1, 3), J=g.lee(A['JOINTS_0']), W=g.lee(A['WEIGHTS_0']), tex=t['index'])
def objeto(f):
    V, VT, F, g = [], [], [], None
    for l in open(f):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f': F.append((g, [tuple(int(x) - 1 for x in q.split('/')[:2]) for q in p[1:]]))
    return np.array(V), np.array(VT), F
def atadura(f):  # .mhclo: de que tres puntos del cuerpo cuelga cada punto, con cuanto peso y corrido cuanto
    L = [l.split() for l in open(f)]; k = next(i for i, l in enumerate(L) if l[:1] == ['verts']); esc = {l[0][0]: (int(l[1]), int(l[2]), float(l[3])) for l in L[:k] if l and l[0] in ('x_scale', 'y_scale', 'z_scale')}; I, W, O = [], [], []
    for l in L[k + 1:]:
        if not l or not l[0].lstrip('-').isdigit(): continue
        if len(l) == 1: I.append([int(l[0])] * 3); W.append([1, 0, 0]); O.append([0, 0, 0])
        else: I.append([int(x) for x in l[:3]]); W.append([float(x) for x in l[3:6]]); O.append([float(x) for x in l[6:9]])
    return np.array(I), np.array(W), np.array(O), [esc[x] for x in 'xyz'] # lo ultimo: entre que puntos se mide el tamaño del corrimiento
def parecidos(uv, X, lado=1 / 800):  # a cada uv, el de X que tiene mas cerca. Con una grilla: punto contra punto eran cien millones de cuentas
    G = {}; [G.setdefault((a, b), []).append(i) for i, (a, b) in enumerate(np.floor(X / lado).astype(int).tolist())]; r = np.empty(len(uv), int); d = np.empty(len(uv))
    for i, ((a, b), p) in enumerate(zip(np.floor(uv / lado).astype(int).tolist(), uv)):
        c = [j for u in (a - 1, a, a + 1) for v in (b - 1, b, b + 1) for j in G.get((u, v), ())]; c = c or range(len(X)); e = ((X[c] - p) ** 2).sum(1); k = e.argmin(); r[i] = c[k]; d[i] = e[k] ** .5
    return r, d
ad = lambda uv: np.c_[uv[:, 0], 1 - uv[:, 1]]  # MakeHuman cuenta la v desde abajo
def triangulos(f): # los pares (punto, lugar en la textura) sin repetir, y los triangulos
    par, tri, vis = {}, [], []
    for _, q in f:
        k = []
        for x in q:
            if x not in par: par[x] = len(vis); vis.append(x)
            k.append(par[x])
        tri += [[k[0], k[a], k[a + 1]] for a in range(1, len(k) - 1)]
    return vis, np.array(tri)

# ---------- la malla de todos ----------
V, VT, F = objeto(C + 'base.obj'); cuerpo = [f for g, f in F if g == 'body']; de = {t: v for f in cuerpo for v, t in f}; ts = np.array(sorted(de)); vs = np.array([de[t] for t in ts]); LUGAR = ad(VT[ts])
GR = {}; [GR.setdefault(g, set()).update(v for v, _ in f) for g, f in F]
def persona(q): # donde esta, en este modelo, cada punto de MakeHuman. En metros
    g = Glb(VIDA + q + '.glb'); IB = g.lee(g.J['skins'][0]['inverseBindMatrices']); esc = float(np.linalg.norm(IB[0][:3])); p = g.parte('piel', esc); cual, lejos = parecidos(p['UV'], LUGAR); assert lejos.max() < 4e-4, q + ': la piel no calza con la malla original'
    M = np.full((len(V), 3), np.nan); ids = vs[cual]; M[ids] = p['P']; return dict(q=q, g=g, esc=esc, nom=[g.J['nodes'][i]['name'] for i in g.J['skins'][0]['joints']], p=p, ids=ids, M=M, hay=~np.isnan(M[:, 0]))
G_ = {q: persona(q) for q in QUIENES}; R0 = G_[REF]; torso = Torso(G_, V, cuerpo); M0 = R0['M'].copy(); k = np.isnan(M0[torso.usa, 0]); M0[torso.usa[k]] = R0['entero'][k]; zona = ~np.isnan(M0[:, 0]) & (M0[:, 1] > .25) & (np.abs(M0[:, 0]) < .20); caras = [f for f in cuerpo if all(zona[v] for v, _ in f)]; assert all(len(f) == 4 for f in caras)
usa = np.array(sorted({v for f in caras for v, _ in f})); nuevo = np.full(len(V), -1); nuevo[usa] = np.arange(len(usa)); cab = usa[M0[usa, 1] > .52]; NOM = R0['nom']
JJ = np.zeros((len(V), 4), int); WW = np.zeros((len(V), 4)); JJ[R0['ids']] = R0['p']['J']; WW[R0['ids']] = R0['p']['W']
k = torso.usa[k]; w = torso.W[np.searchsorted(torso.usa, k)]; j = np.argsort(-w, 1)[:, :4]; WW[k] = np.take_along_axis(w, j, 1); JJ[k] = np.array([NOM.index(n) if n in NOM else 0 for n in torso.nom])[j] # la piel de atras del hombro, que a la señora le falta
ATA = {k: atadura(C + 'sys/' + r + '.mhclo') for k, r in {**{x['pest']: 'eyelashes/{0}/{0}'.format(x['pest']) for x in QUIENES.values()}, **{x['ceja']: 'eyebrows/{0}/{0}'.format(x['ceja']) for x in QUIENES.values()}, 'dientes': 'teeth/teeth_base/teeth_base', 'lengua': 'tongue/tongue01/tongue01', **{h: f'hair/{h}/{h}' for h in PELOS}}.items()}
extra = np.array(sorted({int(v) for a in ATA.values() for v in a[0].ravel()} - set(usa.tolist()))); nuevo[extra] = len(usa) + np.arange(len(extra)) # los puntos de los que cuelga algo y no estan en la malla van al final de la lista
boca = np.array(sorted(GR['helper-upper-teeth'] | GR['helper-lower-teeth'] | GR['helper-tongue']))

def completa(P): # lo que no trae el modelo: la piel que le sacaron debajo de la ropa, y los puntos de ayuda de la boca y del pelo
    M, hay = P['M'], P['hay']; P['s'] = s = np.array([np.polyfit(V[cab, k], M[cab, k], 1)[0] for k in range(3)]); P['falta'] = ~hay[usa]
    c = V[boca].mean(0); q = usa[np.argsort(((V[usa] - c) ** 2).sum(1))[:700]]; q = q[hay[q]]; r = np.linalg.lstsq(np.c_[V[q], np.ones(len(q))], M[q], rcond=None)[0]; M[boca] = np.c_[V[boca], np.ones(len(boca))] @ r # la boca, como la carne que tiene alrededor
    k_ = usa[hay[usa]]; r = np.linalg.lstsq(np.c_[V[k_], np.ones(len(k_))], M[k_], rcond=None)[0]; sobra = M[k_] - np.c_[V[k_], np.ones(len(k_))] @ r
    for i in np.array([v for v in np.concatenate([usa, extra]) if np.isnan(M[v, 0])], int): d = ((V[k_] - V[i]) ** 2).sum(1); n = np.argpartition(d, 12)[:12]; w = 1 / (d[n] + 1e-3); M[i] = np.r_[V[i], 1] @ r + (sobra[n] * w[:, None]).sum(0) / w.sum()
for P in G_.values(): completa(P)
s0 = R0['s']; print('puntos', len(usa), 'y', len(extra), 'de ayuda; caras', len(caras), '| tapados por la ropa:', {q: int(P['falta'].sum()) for q, P in G_.items()})

# ---------- las camisas, y la piel que tapan ----------
presta(G_, torso, 'senor', 'forastero', ['chaleco', 'chaleco2'], ['sim', 'cuello']); presta(G_, torso, 'paisano', 'negro', ['camisa'], ['sim', 'cuello'], ['abajo']); camisas(G_, torso, VT, ad, REF); G_['negra']['nuevas'] = {'sim': ata(G_['negra'], torso)}; QC = np.array([[v for v, _ in f] for f in cuerpo]); TC = np.r_[QC[:, [0, 1, 2]], QC[:, [0, 2, 3]]]
for q, P in G_.items():
    M = P['M']; k = ~P['hay'][torso.usa]; M[torso.usa[k]] = P['entero'][k]; en = ~np.isnan(M[:, 0]); X = np.where(en[:, None], M, 0); N = normales(X, TC[en[TC].all(1)]) * en[:, None]; ya = np.zeros(len(V), bool); ya[torso.usa] = P['cubre']
    P['tapada'], hunde = tapados(X, N, Red(len(V), QC[en[QC].all(1)]), P['tapa'], ya, -.012 if q not in DE_SACO else -.04); P['falta'] = P['tapada'][usa]; P['corre'] = -N * (hunde * ~P['tapada'])[:, None]; M[en] += P['corre'][en]; print(q.ljust(10), 'piel tapada', int(P['tapada'].sum()), 'hundida', int((np.abs(P['corre']).max(1) > 1e-4).sum()))

# ---------- los gestos y las bocas para hablar (v_): tres juegos de musculos de MakeHuman ----------
# 1) los 52 con nombre de ARKit, que mueven bien los parpados y la mandibula, pero su sonrisa solo sube las puntas de la boca y da miedo
# 2) 'm_': modelados a mano. Ensanchan la boca y marcan la mejilla
# 3) 'b_': poses de los huesos de la cara. Levantan el cachete y el parpado de abajo
SIRVEN = 'm_mouth-corner-puller m_mouth-retraction m_mouth-depression m_mouth-compression m_nose-left-elevation m_nose-right-elevation b_LeftCheekUp b_RightCheekUp b_LeftLowerLidUp b_RightLowerLidUp b_LeftBrowDown b_RightBrowDown b_NoseWrinkler b_lowerLipUp b_MouthLeftPullSide b_MouthRightPullSide'.split() + [f'm_eyebrows-{l}-{k}' for l in ('left', 'right') for k in ('up', 'inner-up', 'down')]
def corridos(f): L = [l.split() for l in open(f) if l.strip() and l[0] != '#']; return np.array([int(l[0]) for l in L], int), np.array([[float(x) for x in l[1:]] for l in L]).reshape(-1, 3)
def de_huesos(): # cada pose gira unos huesitos; aca queda cuanto corre a cada punto
    sk = json.load(open(C + 'cara/default.mhskel')); pes = json.load(open(C + 'cara/default_weights.mhw'))['weights']; nom = json.loads(re.sub(r',\s*\]', ']', open(C + 'cara/face-poseunits.json').read()))['framemapping']; L = open(C + 'cara/face-poseunits.bvh').read().split('\n'); can, pila, padre = [], [], {}
    for k, l in enumerate(L):
        q = l.split()
        if not q: continue
        if q[0] in ('ROOT', 'JOINT'): act = q[1]; padre[act] = pila[-1] if pila else None
        elif q[0] == 'End': act = None
        elif q[0] == '{': pila.append(act)
        elif q[0] == '}': pila.pop()
        elif q[0] == 'CHANNELS': can += [(act, x) for x in q[2:]]
        elif q[0] == 'Frame': break
    X = np.array([[float(x) for x in l.split()] for l in L[k + 1:] if l.strip()]); Z = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]]); H = np.c_[V, np.ones(len(V))]; medio = {b_: V[sk['joints'][v['head']]].mean(0) for b_, v in sk['bones'].items()} # el archivo tiene la z para arriba
    def gira(e, a): c, s_ = np.cos(a), np.sin(a); return np.array({'X': [[1, 0, 0], [0, c, -s_], [0, s_, c]], 'Y': [[c, 0, s_], [0, 1, 0], [-s_, 0, c]], 'Z': [[c, -s_, 0], [s_, c, 0], [0, 0, 1]]}[e], float)
    def pose(f):
        r = {b_: np.eye(3) for b_ in padre}; g = {}; d = np.zeros((len(V), 3))
        for (b_, c), x in zip(can, X[f]):
            if c.endswith('rotation'): r[b_] = r[b_] @ gira(c[0], np.radians(x))
        for b_ in padre: h = medio.get(b_, np.zeros(3)); T = np.eye(4); T[:3, :3] = Z @ r[b_] @ Z.T; T[:3, 3] = h - T[:3, :3] @ h; g[b_] = (g[padre[b_]] if padre[b_] else np.eye(4)) @ T
        for b_, w in pes.items():
            if b_ in g and w: i = np.array([int(a) for a, _ in w]); d[i] += ((H[i] @ g[b_].T)[:, :3] - V[i]) * np.array([x for _, x in w])[:, None]
        return d
    cero = pose(0)
    for f, n_ in enumerate(nom):
        if 'b_' + n_ in SIRVEN: d = pose(f) - cero; i = np.where(np.abs(d).max(1) > 2e-4)[0]; yield 'b_' + n_, i, d[i]
MUSCULOS = [(os.path.basename(f)[:-7], *corridos(f)) for f in sorted(glob.glob(C + 'faceunits/targets/faceunits/*.target'))] + [('m_' + os.path.basename(f)[:-7], *corridos(f)) for f in sorted(glob.glob(C + 'cara/musculos/*.target')) if 'm_' + os.path.basename(f)[:-7] in SIRVEN] + list(de_huesos()) + [('v_' + os.path.basename(f)[:-7], *corridos(f)) for f in sorted(glob.glob(C + 'hablar/*.target'))]; assert set(SIRVEN) <= {m[0] for m in MUSCULOS}
gestos, gi, gd, Q = [], [], [], .1 / 32767
for n_, i, d in MUSCULOS: i = nuevo[i]; d = d * s0; k = (i >= 0) & (np.abs(d).max(1) > 3e-5); gestos.append([n_, sum(map(len, gi)), int(k.sum())]); gi.append(i[k]); gd.append(np.round(d[k] / Q))

# ---------- a los archivos ----------
class Archivo: # un encabezado con el nombre, el tipo, el lugar y el largo de cada lista, y despues todas pegadas
    def __init__(a): a.p, a.b = {}, b''
    def pon(a, nombre, x, tipo): x = np.ascontiguousarray(x, tipo); a.b += b'\0' * (-len(a.b) % 4); a.p[nombre] = [x.dtype.str[1:], len(a.b), int(x.size)]; a.b += x.tobytes()
    def guarda(a, nombre, **mas): c = json.dumps(dict(partes=a.p, **mas)).encode(); c += b' ' * (-(len(c) + 4) % 4); open(SALE + nombre, 'wb').write(struct.pack('<I', len(c)) + c + a.b); print(nombre.ljust(16), (len(c) + len(a.b)) // 1024, 'KB', end='   ', flush=True)
def cuelga(P, cual, malla=None): # donde cae en esta persona cada punto de algo atado: { P, UV, T, I, W }
    I, W, O, esc = ATA[cual]; e = np.array([abs(P['M'][a, k] - P['M'][b, k]) / d for k, (a, b, d) in enumerate(esc)]); v, vt, f = MALLAS[cual]; vis, T = triangulos(f); vi = np.array([a for a, _ in vis]); uv = ad(vt[[t for _, t in vis]])
    if malla: g = P['g'].parte(malla, P['esc']); c, d = parecidos(g['UV'], uv, 1 / 100); assert d.max() < .004, (P['q'], malla, d.max()); return dict(P=g['P'], UV=g['UV'], T=g['T'], I=I[vi[c]], W=W[vi[c]]) # esta en el modelo: se usa donde esta, y del original solo de que cuelga
    return dict(P=((P['M'][I] * W[..., None]).sum(1) + O * e)[vi], UV=uv, T=T, I=I[vi], W=W[vi], O=(O * e)[vi])
RUTA = lambda k: 'eyelashes' if k.startswith('eyelash') else 'eyebrows' if k.startswith('eyebrow') else 'teeth' if k == 'dientes' else 'tongue' if k == 'lengua' else 'hair'
MALLAS = {k: objeto(C + 'sys/' + RUTA(k) + '/{0}/{0}.obj'.format({'dientes': 'teeth_base', 'lengua': 'tongue01'}.get(k, k))) for k in ATA}

TAPA = {tuple(sorted(c[:k] + c[k + 1:])) for c in ([v for v, _ in f] for f in caras) for k in range(4)}
a = Archivo(); a.pon('canon', M0[np.r_[usa, extra]], '<f4'); a.pon('huesos', JJ[usa], 'u1'); a.pon('pesos', np.round(WW[usa] * 255), 'u1'); a.pon('caras', [[nuevo[v] for v, _ in f] for f in caras], '<u2'); a.pon('uvs', [ad(VT[[t for _, t in f]]) for f in caras], '<f4'); a.pon('gi', np.concatenate(gi), '<u2'); a.pon('gd', np.concatenate(gd), '<i2')
for k in ('dientes', 'lengua'): x = cuelga(R0, k); a.pon(k + '_uv', x['UV'], '<f4'); a.pon(k + '_t', x['T'], '<u2'); a.pon(k + '_i', nuevo[x['I']], '<u2'); a.pon(k + '_w', x['W'], '<f4')
a.guarda('comun.bin', huesosDe=NOM, gestos=gestos, paso=Q, extra=len(extra), ref=REF)

for q, P in G_.items():
    a = Archivo(); a.pon('puntos', P['M'][np.r_[usa, extra]], '<f4'); a.pon('falta', P['falta'], 'u1'); t_ = P['ids'][P['p']['T']]; a.pon('fuera', [int(tuple(sorted(x)) in TAPA or P['tapada'][list(x)].all()) for x in t_.tolist()], 'u1') # fuera: que triangulos de la piel del modelo reemplaza la cara en vivo, o tapa la ropa
    h = np.where(np.abs(P['corre'][P['ids']]).max(1) > 1e-4)[0]; a.pon('hunde_i', h, '<u2'); a.pon('hunde_d', P['corre'][P['ids'][h]], '<f4'); [a.pon(f'ropa_{n}_{k.lower()}', en255(C_[k]) * 255 + .5 if k == 'W' else C_[k], f) for n, C_ in {**P.get('nuevas', {}), 'camisa': P['camisa']}.items() for k, f in (('P', '<f4'), ('N', '<f4'), ('UV', '<f4'), ('T', '<u2'), ('J', 'u1'), ('W', 'u1'), ('plano', '<f4')) if k in C_]
    for k, cual in (('pest', QUIENES[q]['pest']), ('ceja', QUIENES[q]['ceja'])): x = cuelga(P, cual, k); a.pon(k + '_p', x['P'], '<f4'); a.pon(k + '_uv', x['UV'], '<f4'); a.pon(k + '_t', x['T'], '<u2'); a.pon(k + '_i', nuevo[x['I']], '<u2'); a.pon(k + '_w', x['W'], '<f4')
    for k in ('dientes', 'lengua'): a.pon(k + '_p', cuelga(P, k)['P'], '<f4')
    o = P['g'].parte('ojo', P['esc'])['P']; ojos = [] # el modelo trae una esfera por ojo: alcanza con el centro y el radio
    for lado in (1, -1): z = o[o[:, 0] * lado > 0]; r = np.linalg.lstsq(np.c_[2 * z, np.ones(len(z))], (z ** 2).sum(1), rcond=None)[0]; ojos.append([*map(float, r[:3]), float(np.sqrt(r[3] + r[:3] @ r[:3]))])
    a.guarda(q + '.bin', escala=P['esc'], proporcion=(P['s'] / s0).round(5).tolist(), unidad=P['s'].round(6).tolist(), ojos=ojos, pestanas=QUIENES[q]['pest'], cejas=QUIENES[q]['ceja'])
print()

a = Archivo(); L = []
for h in PELOS: x = cuelga(R0, h); L.append(h); a.pon(h + '_uv', x['UV'], '<f4'); a.pon(h + '_t', x['T'], '<u2'); a.pon(h + '_i', nuevo[x['I']], '<u2'); a.pon(h + '_w', x['W'], '<f4'); a.pon(h + '_o', x['O'], '<f4')
a.guarda('pelos.bin', pelos=L)

# ---------- los rasgos ----------
def suma(*L): # (signo, archivo)...: una sola deformacion, para todos los puntos
    d = np.zeros((len(V), 3))
    for g, f in L: i, x = corridos(C + 'rasgos/' + f + '.target'); d[i] += x * g
    return d * s0
R = {}
for f in sorted(glob.glob(C + 'rasgos/*/*.target')):
    z_, n_ = f.replace('\\', '/').split('/')[-2:]; n_ = n_[:-7]
    if z_ != 'macrodetails' and not n_.startswith('r-'): R[n_[2:] if n_.startswith('l-') else n_] = suma((1, z_ + '/' + n_), *([(1, z_ + '/r-' + n_[2:])] if n_.startswith('l-') else [])) # los dos lados juntos
m_ = lambda *L: suma(*[(g, 'macrodetails/' + f) for g, f in L]); jov, u_ = 'caucasian-female-young', 'universal-female-young-averagemuscle-'
macro = {'edad': m_((1, 'caucasian-female-old'), (-1, jov), (1, 'universal-female-old-averagemuscle-averageweight'), (-1, u_ + 'averageweight')), 'africana': m_((1, 'african-female-young'), (-1, jov)), 'asiatica': m_((1, 'asian-female-young'), (-1, jov)), 'varonil': m_((1, 'caucasian-male-young'), (-1, jov))}
alto = np.polyval(np.polyfit(V[usa, 1], M0[usa, 1], 1), V[:, 1]); nuca = (alto > .47) & (alto < .51) & R0['hay']; sube = np.clip((alto - .45) / .09, 0, 1); sube = sube * sube * (3 - 2 * sube) # estas cambian el cuerpo entero: aca solo la cabeza, apoyada en el mismo cuello
for k_, d in macro.items(): R[k_] = (d - d[nuca].mean(0)) * sube[:, None]
oj = [np.array(sorted(GR[g])) for g in ('helper-l-eye', 'helper-r-eye')]; oj.sort(key=lambda i: -V[i, 0].mean()); ri, rd, rasgos, Q2 = [], [], [], .06 / 32767; usados = np.where(nuevo >= 0)[0]
for n_, d in R.items():
    d_ojo = d if n_ not in macro else (macro[n_] - macro[n_][nuca].mean(0)); ojo = []
    for i in oj: c0 = (V[i] * s0).mean(0); r0 = np.linalg.norm(V[i] * s0 - c0, axis=1).mean(); q = V[i] * s0 + d_ojo[i]; ojo += [*np.round(q.mean(0) - c0, 6).tolist(), round(float(np.linalg.norm(q - q.mean(0), axis=1).mean() / r0 - 1), 5)] # los ojos son esferas: alcanza con cuanto se corren y cuanto crecen
    v_ = usados[np.abs(d[usados]).max(1) > 4e-5]; rasgos.append([n_, sum(map(len, ri)), len(v_), ojo]); ri.append(nuevo[v_]); rd.append(np.round(np.clip(d[v_] / Q2, -32767, 32767)))
a = Archivo(); a.pon('gi', np.concatenate(ri), '<u2'); a.pon('gd', np.concatenate(rd), '<i2'); a.guarda('rasgos.bin', rasgos=rasgos, paso=Q2); print()

# ---------- las imagenes ----------
X0, X1, Y0, Y1 = .64, 1., .16, .87 # el pedazo de la textura de piel que usa la cabeza (VENTANA, en cara.js)
FX, FY, FW, FH = .72, .33, .265, .37 # y donde calza el recorte fino de la cara que ya usa el juego (caras_hd.py)
for q, P in G_.items():
    if q == REF and os.path.exists(SALE + q + '_piel.webp'): continue # la de la señora salio del original de 4096 y es mas fina que esta
    fina = Image.open(VIDA + f'cara_{q}.webp').convert('RGB'); k = fina.width / FW; ancho, alto_ = round((X1 - X0) * k), round((Y1 - Y0) * k); todo = P['g'].imagen(P['p']['tex']).convert('RGB'); w = todo.width; fondo = todo.crop((int(X0 * w), int(Y0 * w), int(X1 * w), int(Y1 * w))).resize((ancho, alto_), Image.LANCZOS)
    b = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * .06), 0, 1); m = np.outer(b(fina.height), b(fina.width)); m = m * m * (3 - 2 * m); fondo.paste(fina, (round((FX - X0) * k), round((FY - Y0) * k)), Image.fromarray((m * 255).astype('uint8'))); fondo.save(SALE + q + '_piel.webp', quality=88); print(q + '_piel', fondo.size, os.path.getsize(SALE + q + '_piel.webp') // 1024, 'KB', end='   ')
def guarda(f, sale, t, modo): Image.open(C + 'sys/' + f).convert(modo).resize((t, t), Image.LANCZOS).save(SALE + sale + '.webp', quality=88)
for k in sorted({x[c] for x in QUIENES.values() for c in ('pest', 'ceja')}): guarda(f'{RUTA(k)}/{k}/{k}.png', k, 512, 'RGBA')
guarda('teeth/teeth_base/teeth.png', 'dientes', 512, 'RGB'); guarda('tongue/tongue01/tongue01_diffuse.png', 'lengua', 256, 'RGB')
for h in PELOS: # el pelo va en grises: el color lo pone el editor. Cada zona se lleva al mismo brillo medio, y quedan solo las hebras: con sus partes oscuras y claras, teñido de claro salia a manchas
    im = np.asarray(Image.open(C + f'sys/hair/{h}/{h}_diffuse.png').convert('RGBA').resize((1024, 1024), Image.LANCZOS)).astype(float); l = im[..., :3] @ [.3, .59, .11]; al = im[..., 3] / 255; borra = lambda x: np.asarray(Image.fromarray(x.astype('uint8')).filter(ImageFilter.GaussianBlur(28))).astype(float); medio = (borra(l * al) + 2) / (borra(al * 255) / 255 + .02); g = np.clip(l / medio, .55, 1.7) * 128; g = g * 128 / ((g * al).sum() / al.sum()); Image.fromarray(np.dstack([g, g, g, im[..., 3]]).astype('uint8')).save(SALE + 'pelo_' + h + '.webp', quality=82)
print('\nTODO', sum(os.path.getsize(f) for f in glob.glob(SALE + '*.*')) // 1024, 'KB en mundo/vida/gente')
