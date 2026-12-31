// Puerta del hilo de dibujo: espera el lienzo y recien ahi carga visor.js, que ya puede armar el render apenas empieza.
self.cola = []; self.onmessage = ({ data }) => { if (self.inicio) self.cola.push(data); else { self.inicio = data; import('./dibujo/visor.js').catch(e => postMessage({ t: 'falla', txt: 'No se pudo arrancar el dibujo: ' + (e?.message || e) })); } };
