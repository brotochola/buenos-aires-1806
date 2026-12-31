// De un texto a los movimientos de la boca, sin audio. El castellano se escribe casi como suena: cada letra es una boca.
// Las 15 bocas (aa, E, I, O, U, PP, FF, SS, CH, DD, kk, nn, RR...) son los modelos libres de MakeHuman para hablar.
const suave = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// cuanto dura cada boca, en segundos, y cuanto se marca. La p, la b y la m cierran del todo; la k y la n casi no se ven de afuera
const BOCAS = { aa: [.082, .62], E: [.078, .52], I: [.070, .50], O: [.082, .74], U: [.072, .72], PP: [.078, 1], FF: [.075, .9], SS: [.080, .55], CH: [.085, .75], DD: [.050, .48], kk: [.055, .30], nn: [.055, .40], RR: [.045, .42] };
const CIFRAS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve']; // los numeros los dice cifra por cifra: conviene escribirlos con letras
const VOCAL = { a: 'aa', e: 'E', i: 'I', o: 'O', u: 'U' }, SIN = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' };
// palabras que se dicen sin acento, pegadas a la que sigue
const ATONAS = new Set('el la los las un una lo al del de en a con por para que y e o u ni se me te le les nos mi mis tu tus su sus si como cuando pero'.split(' '));

// una palabra: sus sonidos, y cual es la vocal acentuada
function sonidos(palabra) {
  const S = [], p = palabra; for (let i = 0; i < p.length; i++) {
    const c = p[i], n = p[i + 1] ?? '', v = SIN[c] ?? c, an = p[i - 1] ?? ''; if (v in VOCAL) { if (c === 'u' && (an === 'q' || an === 'g') && /[eiéí]/.test(n)) continue; S.push({ b: VOCAL[v], vocal: v, tilde: c !== v && c !== 'ü' }); continue; }
    if (c === 'y') { if (!n || !((SIN[n] ?? n) in VOCAL)) S.push({ b: 'I', vocal: 'i' }); else S.push({ b: 'CH' }); continue; }
    if (c === 'c' && n === 'h' || c === 'l' && n === 'l') { S.push({ b: 'CH' }); i++; continue; } if (c === 'r' && n === 'r') { S.push({ b: 'RR', largo: 1.7 }); i++; continue; } if (c === 'h') continue; if (c === 'x') { S.push({ b: 'kk' }, { b: 'SS' }); continue; }
    const b = 'pbvm'.includes(c) ? 'PP' : c === 'f' ? 'FF' : 'sz'.includes(c) || c === 'c' && /[eiéí]/.test(n) ? 'SS' : 'td'.includes(c) ? 'DD' : 'nñl'.includes(c) ? 'nn' : c === 'r' ? 'RR' : 'cqkgj'.includes(c) ? 'kk' : c === 'w' ? 'U' : null; if (b) S.push({ b });
  }
  // las silabas: la i y la u pegadas a otra vocal no cuentan aparte, salvo que lleven tilde
  const N = []; S.forEach((s, i) => { if (!s.vocal) return; const a = S[i - 1], debil = x => 'iu'.includes(x.vocal) && !x.tilde; if (a?.vocal && (debil(s) || debil(a))) { const g = N[N.length - 1]; if (debil(S[g])) { // viuda, cuida, pingüino: manda la segunda
        S[g].corta = true; N[N.length - 1] = i; } else s.corta = true; } else N.push(i); });
  const con = N.find(i => S[i].tilde), fuerte = con ?? (N.length < 2 || !/[aeiouns]$/.test(p) ? N[N.length - 1] : N[N.length - 2]); if (fuerte !== undefined) S[fuerte].fuerte = true; return S;
}

// El plan de una frase. boca(t, sale) dice cuanto se marca cada boca en ese momento; golpe(t), cuanto acompaña la cabeza
export function planea(texto, ritmo = 1.1) {
  const L = [], golpes = []; let t = .12; const partes = texto.toLowerCase().replace(/\d/g, d => ' ' + CIFRAS[d] + ' ').match(/[a-záéíóúüñ]+|[.,;:!?…]+/g) ?? [];
  partes.forEach((p, k) => {
    if (!/[a-zñáéíóúü]/.test(p)) { t += (/[.!?…]/.test(p) ? .42 : p.includes(',') ? .20 : .28) * ritmo; return; }
    const S = sonidos(p), atona = ATONAS.has(p), final = !/[a-zñáéíóúü]/.test(partes[k + 1] ?? '.'), ultima = S.findLastIndex(s => s.vocal && !s.corta);
    S.forEach((s, i) => { const [d, f] = BOCAS[s.b], fuerte = s.fuerte && !atona, dura = d * ritmo * (s.largo ?? 1) * (s.corta ? .6 : 1) * (fuerte ? 1.4 : 1) * (final && i >= ultima ? 1.4 : 1); L.push({ b: s.b, t, dura, f: f * (fuerte ? 1.32 : s.vocal ? .92 : 1) }); if (fuerte) golpes.push({ t: t + dura * .4, f: final ? 1 : .6 }); t += dura; });
  });
  const total = L.length ? L[L.length - 1].t + L[L.length - 1].dura + .10 : 0;
  return { texto, total, sonidos: L, golpes,
    // cada boca empieza a formarse antes de su sonido y se va durante el siguiente: por eso hablando nunca hay un salto
    boca(t, sale) { for (const b in BOCAS) sale[b] = 0; for (const s of L) { if (t < s.t - .075 || t > s.t + s.dura + .085) continue; const w = s.f * suave(s.t - .075, s.t + s.dura * .30, t) * (1 - suave(s.t + s.dura * .75, s.t + s.dura + .085, t)); if (w > sale[s.b]) sale[s.b] = w; } const cierra = Math.max(sale.PP, sale.FF); let suma = 0; for (const b in sale) { if (b !== 'PP' && b !== 'FF') sale[b] *= 1 - .92 * cierra; suma += sale[b]; } if (suma > 1.05) for (const b in sale) sale[b] *= 1.05 / suma; return sale; },
    golpe(t) { let g = 0; for (const x of golpes) g += x.f * Math.exp(-(((t - x.t) / .11) ** 2)); return Math.min(1, g); } };
}
