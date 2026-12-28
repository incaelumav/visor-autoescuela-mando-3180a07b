// datos_vista.js — los problemas de vista, sus niveles y lo que pide la norma. Sin three: lo usan el visor y el mando. Lo que se pinta, en vista_ojos.js.
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), d1 = x => x.toFixed(1).replace('.', ','), dio = (m) => v => d1(v * m) + ' D', grado = v => v < 0.34 ? 'leve' : v < 0.67 ? 'medio' : 'fuerte';
// k, nombre, tope en dioptrías (o nada), lo corrigen las gafas, explicación
export const PROBLEMAS = [
  { k: 'astig', n: 'Astigmatismo', txt: dio(6), gafas: 1, que: 'Las luces se estiran en rayos y las letras se ven dobles o corridas en una dirección.' },
  { k: 'eje', n: 'Hacia dónde estira', txt: v => Math.round(v * 180) + '°', sub: 'astig', que: 'La dirección en la que se corre la imagen. Cada ojo tiene la suya.' },
  { k: 'miopia', n: 'Miopía', txt: dio(8), gafas: 1, que: 'De cerca ve bien; de lejos, no. El cuadro se lee y la señal no.' },
  { k: 'hiper', n: 'Hipermetropía', txt: dio(6), gafas: 1, que: 'Cuesta enfocar, sobre todo de cerca. De joven el ojo lo compensa y se cansa.' },
  { k: 'presb', n: 'Vista cansada', txt: grado, gafas: 1, que: 'Desde los 40-45. La carretera se ve bien; el cuadro y el móvil, borrosos.' },
  { k: 'catarata', n: 'Cataratas', txt: grado, que: 'Todo con un velo amarillento. Los faros de cara lo borran todo.' },
  { k: 'glaucoma', n: 'Glaucoma', txt: grado, que: 'Se pierde lo de los lados sin darse cuenta: el cerebro rellena el hueco.' },
  { k: 'macula', n: 'Mácula dañada', txt: grado, que: 'Falla justo el centro, donde se mira. Las líneas rectas se tuercen.' },
  { k: 'retina', n: 'Retina dañada por diabetes', txt: grado, que: 'Manchas que tapan trozos sueltos.' },
  { k: 'hemi', n: 'Medio campo perdido', txt: grado, que: 'Tras un ictus, por ejemplo: no se ve nada de un lado, con ninguno de los dos ojos.' },
  { k: 'doble', n: 'Visión doble', txt: grado, que: 'Dos coches donde hay uno. ¿Cuál es el de verdad?' },
  { k: 'nocturna', n: 'Mala visión nocturna', txt: grado, que: 'Solo se nota con poca luz: lo oscuro desaparece.' },
  { k: 'rojo', n: 'Daltonismo: rojo', txt: grado, que: 'El rojo se apaga: una luz de freno o un semáforo en rojo llaman menos la atención.' },
  { k: 'verde', n: 'Daltonismo: verde', txt: grado, que: 'Rojo, ámbar y verde se parecen. En el semáforo ayuda la posición: el rojo, arriba.' },
];
export const NIVELES = PROBLEMAS.map(p => p.k), SANO = { ...Object.fromEntries(NIVELES.map(k => [k, 0])), eje: 0.5, gafas: false, mitad: false };
export const tiene = v => !!v && NIVELES.some(k => k !== 'eje' && v[k] > 0.004);
export const corregible = v => !!v && PROBLEMAS.some(p => p.gafas && v[p.k] > 0.004);
export function limpia(q, sobre) { const n = { ...SANO, ...sobre }; for (const k in q || {}) if (k in SANO) n[k] = typeof SANO[k] === 'boolean' ? !!q[k] : lim(+q[k] || 0, 0, 1); return n; }

// dioptrías que quedan sin corregir
export const quedan = v => { const g = v.gafas ? 0 : 1; return { M: v.miopia * 8 * g, H: v.hiper * 6 * g, C: v.astig * 6 * g, acomoda: 4 * (1 - g * v.presb ** 0.5) }; };
const TABLA = [[0, 1.2], [0.25, 1], [0.5, 0.7], [1, 0.45], [1.5, 0.3], [2, 0.2], [3, 0.1], [5, 0.05], [9, 0.02]];      // agudeza sin gafas según las dioptrías: valores corrientes, orientativos
export function agudeza(v) {
  const { M, H, C, acomoda } = quedan(v), e = M - H, a = lim(-e - C / 2, 0, acomoda), D = (Math.abs(e + a) + Math.abs(e + C + a)) / 2; let i = 1; while (i < TABLA.length - 1 && TABLA[i][0] < D) i++;
  const [x0, y0] = TABLA[i - 1], [x1, y1] = TABLA[i], f = lim((D - x0) / (x1 - x0), 0, 1); return Math.exp(Math.log(y0) * (1 - f) + Math.log(y1) * f) * (1 - 0.75 * v.catarata) * (1 - 0.92 * v.macula);
}
// lo que diría la norma, en una frase. pide: 0,5 (coche y moto) o 0,8 (camión y autobús)
export function juicio(v, pide = 0.5) {
  if (!tiene(v)) return ''; const a = agudeza(v), x = a >= 1 ? '1' : a < 0.1 ? 'menos de 0,1' : d1(a), g = corregible(v);
  const r = ['Ve más o menos ' + x + '. Para conducir se pide ' + d1(pide) + (g && !v.gafas ? ', con gafas si hacen falta.' : '.')];
  if (a < pide) r.push(g && !v.gafas ? 'Sin gafas no puede conducir.' : 'No llega: así no puede conducir.'); else if (g && v.gafas) r.push('Con las gafas, sí.');
  if (v.glaucoma > 0.3 || v.hemi > 0.05 || v.macula > 0.3 || v.retina > 0.3) r.push('Además se pide un campo de visión normal.'); if (v.doble > 0.05) r.push('La visión doble impide conducir, salvo que el oftalmólogo lo permita.');
  if (v.nocturna > 0.3 || v.catarata > 0.3) r.push('Con poca luz o deslumbrado, el médico puede limitar cuándo conduce.'); return r.join(' ');
}
