// Las piezas que comparten la pausa y la depuracion
export const crea = (t, p = {}, ...h) => { const { clase, ...r } = p, e = document.createElement(t); if (clase) e.className = clase; for (const k in r) k in e && !k.startsWith('aria') ? e[k] = r[k] : e.setAttribute(k, r[k]); e.append(...h); return e; };
export const ad = (cual, t = 'i') => crea(t, { clase: 'ad ' + cual, 'aria-hidden': 'true' });
export const orla = cual => crea('div', { clase: 'orla ' + cual, 'aria-hidden': 'true' }, ...['n', 's', 'e', 'o'].map(c => crea('i', { clase: c })), ...[0, 1, 2, 3].map(() => crea('b')));
export const trazo = (d, caja) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', caja); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); p.setAttribute('pathLength', '1'); s.append(p); return s; };
