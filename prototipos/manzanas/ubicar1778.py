# Estima la cuadra de cada vecino con oficio del padrón de 1778 y escribe de1778.js.
# Uso: python3 -I ubicar1778.py texto-del-padron.txt   (el _djvu.txt de archive.org, padron-de-la-ciudad-de-buenos-aires-de-1778)
# El padrón recorre cada vereda en orden, de este a oeste o de norte a sur. Se cuentan los nombres que hay antes de cada uno
# y ese avance se pasa a metros, con más gente por cuadra cerca de la plaza que lejos (sale de cuánta gente tiene cada calle).
import re, sys, json, os
aca = os.path.dirname(os.path.abspath(__file__))
EO = ([112, -15, -147, -278, -408, -539], [1.6, 2.75, 3.3, 2.8, 1.9])
NS = ([1386, 1255, 1124, 993, 862, 731, 600, 470, 340, 210, 76], [.4, .4, .42, .5, .87, 1.1, 1.3, 1.5, 2, 1.9])
NSC = (NS[0] + [-79], NS[1] + [1.5])
P2 = ([-20, -147, -278, -408, -539], [1.5, 3.3, 2.8, 1.9]); P1 = ([-147, -278, -408, -539], [3.3, 2.8, 1.9]); RIO = ([110, -9], [1])
# desde, hasta, eje de la calle, lado donde está la casa, tramo, orientación
T = [(265,401,-79,-1,EO,'x'),(402,903,-79,1,P1,'x'),(943,1601,76,-1,P1,'x'),(1610,2221,76,1,P2,'x'),(2222,2287,76,1,RIO,'x'),(2288,3553,210,-1,EO,'x'),(3554,4695,210,1,EO,'x'),(4696,5470,340,-1,EO,'x'),(5471,6246,340,1,EO,'x'),(6247,7145,470,-1,EO,'x'),(7146,7654,470,1,EO,'x'),(7655,8034,600,-1,EO,'x'),(8035,8829,600,1,EO,'x'),(8830,9367,731,-1,EO,'x'),(9368,10033,731,1,EO,'x'),(10034,10250,862,-1,EO,'x'),(10251,10674,862,1,EO,'x'),(10675,10923,993,-1,EO,'x'),(10924,10998,993,1,EO,'x'),(10999,11226,1124,-1,EO,'x'),(11227,11567,1124,1,EO,'x'),(12226,12992,-539,1,NS,'z'),(12993,13718,-408,1,NS,'z'),(13719,15282,-408,-1,NS,'z'),(15283,16858,-278,1,NSC,'z'),(16859,18552,-278,-1,NSC,'z'),(18553,20294,-147.5,-1,NSC,'z'),(20295,21956,-147.5,1,NSC,'z'),(21957,23111,-15,1,NS,'z'),(23112,24551,-15,-1,NS,'z'),(24552,25152,115,-1,NS,'z'),(25153,25682,115,1,NS,'z')]
NOM = re.compile(r'[A-ZÁÉÍÓÚa-z]\S*[a-z]{2,}.* \S*[a-z]{3,}')
NO = re.compile(r'calle|cera|mira|cortes|pasa |suma|soltero|casado|viuda|id\.', re.I)
L = []
for i, l in enumerate(open(sys.argv[1], encoding='utf8', errors='replace'), 1):
    l = re.sub(' +', ' ', l.strip())
    if i < 25700 and not 22361 <= i <= 22845 and NOM.search(l) and not NO.search(l): L.append(i)  # sin los frailes de la Merced
def lugar(n):
    a, b, eje, lado, (c, w), o = next(t for t in T if t[0] <= n <= t[1])
    v = [x for x in L if a <= x <= b]; f = sum(x < n for x in v) / max(1, len(v)) * sum(w)
    for i, k in enumerate(w):
        if f <= k: break
        f -= k
    else: f = k
    s = c[i] + (c[i + 1] - c[i]) * f / w[i]; e = eje + lado * 11
    return [round(e), round(s)] if o == 'x' else [round(s), round(e)]
if len(sys.argv) > 2:
    for n in sys.argv[2:]: print(n, lugar(int(n)))
    sys.exit()
out = []
for r in open(aca + '/de1778.txt', encoding='utf8'):
    if r[0] == '#' or not r.strip(): continue
    n, o, q = r.rstrip('\n').split('|'); out.append([q, o, lugar(int(n))])
open(aca + '/de1778.js', 'w', encoding='utf8').write('// Generado por ubicar1778.py. [nombre, oficio, [x, z] estimado]\nexport const DE_1778 = [\n' + ''.join('  ' + json.dumps(a, ensure_ascii=False) + ',\n' for a in out) + '];\n')
print(len(out), 'vecinos')
