// cuadro.js — el cuadro de mandos: relojes que se mueven con la velocidad y la marcha, y testigos que se encienden de verdad.
//   creaMotor(sim, actor, clave)  → en(t) = { rpm, marcha, encendido }: el cambio de marchas, calculado de una vez para toda la escena
//   creaCuadro({ … })             → { pon(estado), malla, abre(si), ponTestigo(clave, 'fijo' | 'parpadea' | 'no' | null) }
//   TESTIGOS                      → [{ clave, nombre, color, dibujo(ctx) }]: dibujo en una caja de 100 × 100, con el color ya puesto
//   pintaTestigo(ctx, clave, x, y, tam, color?)  para fichas, menús y rótulos
// Desde las escenas (en la escena, en la variante o en el actor; manda lo más concreto):
//   testigos: { aceite: 'fijo', motor: 'parpadea', temperatura: { modo: 'fijo', desde: 4, hasta: 9 } }
//   temperatura: 90 o [[0, 90], [6, 118]] (°C del refrigerante, según el segundo) · combustible: 0.5 o [[0, 0.2], [10, 0.05]] (0 vacío, 1 lleno)
// Los dibujos son nuestros, hechos a partir de lo que piden el Reglamento 121 de Naciones Unidas (tabla 1: qué símbolo y de qué color) y la norma ISO 2575.
// Colores de esa tabla: verde, algo puesto; azul, las largas; amarillo, aviso; rojo, peligro. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const TAU = Math.PI * 2, lim = (x, a, b) => Math.max(a, Math.min(b, x));
export const COLOR = { rojo: '#ff2f22', amarillo: '#ffb300', verde: '#2fe04a', azul: '#3a86ff', blanco: '#eef3f8' };

// ---------- Dibujos ----------
const lin = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const pol = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const arc = (c, x, y, r, a = 0, b = 360, lleno) => { c.beginPath(); c.arc(x, y, r, a * TAU / 360, b * TAU / 360); lleno ? c.fill() : c.stroke(); };
const txt = (c, s, x, y, h, peso = 800) => { c.font = `${peso} ${h}px "Segoe UI", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
const excl = (c, x, y, h, w = 8) => { c.fillRect(x - w / 2, y - h / 2, w, h * 0.66); arc(c, x, y + h / 2 - w * 0.3, w * 0.62, 0, 360, true); };
const flecha = (c, s) => { pol(c, [50 - s * 42, 50], [50 - s * 2, 14], [50 - s * 2, 35], [50 + s * 40, 35], [50 + s * 40, 65], [50 - s * 2, 65], [50 - s * 2, 86]); c.fill(); };
const foco = (c, x = 52, s = 1) => { c.beginPath(); c.moveTo(x, 24); c.bezierCurveTo(x + s * 46, 24, x + s * 46, 76, x, 76); c.bezierCurveTo(x - s * 8, 62, x - s * 8, 38, x, 24); c.closePath(); c.stroke(); };
const rayos = (c, x0, x1, cae, n = 4) => { for (let i = 0; i < n; i++) { const y = 29 + i * 42 / (n - 1); lin(c, [x0, y], [x1, y + cae]); } };
const onda = (c, x) => { c.beginPath(); c.moveTo(x, 18); c.bezierCurveTo(x + 12, 30, x - 12, 38, x, 50); c.bezierCurveTo(x + 12, 62, x - 12, 70, x, 82); c.stroke(); };
const zapata = c => { arc(c, 50, 50, 27); arc(c, 50, 50, 41, 128, 232); arc(c, 50, 50, 41, -52, 52); };
const coche = c => { c.beginPath(); c.moveTo(20, 52); c.lineTo(30, 30); c.quadraticCurveTo(32, 26, 37, 26); c.lineTo(63, 26); c.quadraticCurveTo(68, 26, 70, 30); c.lineTo(80, 52); c.lineTo(80, 70); c.lineTo(20, 70); c.closePath(); };
const bloque = c => { c.beginPath(); for (const [i, p] of [[22, 40], [36, 40], [44, 30], [66, 30], [66, 40], [76, 40], [76, 50], [86, 50], [86, 42], [93, 42], [93, 74], [86, 74], [86, 66], [76, 66], [70, 78], [40, 78], [32, 68], [22, 68]].entries()) i ? c.lineTo(...p) : c.moveTo(...p); c.closePath(); c.stroke(); lin(c, [10, 40], [10, 68]); lin(c, [10, 54], [22, 54]); lin(c, [44, 18], [66, 18]); lin(c, [55, 18], [55, 30]); };
const persona = (c, x = 44) => { arc(c, x, 20, 11, 0, 360, true); c.beginPath(); c.moveTo(x - 14, 40); c.quadraticCurveTo(x, 30, x + 14, 40); c.lineTo(x + 14, 62); c.lineTo(x + 32, 66); c.lineTo(x + 32, 86); c.lineTo(x + 20, 86); c.lineTo(x + 18, 76); c.lineTo(x - 14, 76); c.closePath(); };
const T = (clave, nombre, color, dibujo) => ({ clave, nombre, color, dibujo });
export const TESTIGOS = [
  T('intIzq', 'Intermitente izquierdo', 'verde', c => flecha(c, 1)),
  T('intDer', 'Intermitente derecho', 'verde', c => flecha(c, -1)),
  T('emergencia', 'Luces de emergencia', 'rojo', c => { pol(c, [50, 14], [90, 84], [10, 84]); c.stroke(); pol(c, [50, 42], [68, 73], [32, 73]); c.stroke(); }),
  T('pos', 'Luces de posición', 'verde', c => { for (const s of [-1, 1]) { const x = 50 + s * 10; c.beginPath(); c.moveTo(x, 32); c.bezierCurveTo(x + s * 26, 32, x + s * 26, 68, x, 68); c.closePath(); c.stroke(); for (const [dy, k] of [[-20, -10], [0, 0], [20, 10]]) lin(c, [x + s * 25, 50 + dy], [x + s * 39, 50 + dy + k]); } }),
  T('cruce', 'Luces de cruce (cortas)', 'verde', c => { foco(c); rayos(c, 38, 8, 12); }),
  T('carretera', 'Luces de carretera (largas)', 'azul', c => { foco(c); rayos(c, 38, 7, 0); }),
  T('nieblaDel', 'Antiniebla delanteras', 'verde', c => { foco(c, 56); rayos(c, 42, 8, 12, 3); onda(c, 25); }),
  T('nieblaTras', 'Antiniebla trasera', 'amarillo', c => { foco(c, 44, -1); rayos(c, 58, 92, 0, 3); onda(c, 75); }),
  T('luzAuto', 'Largas automáticas', 'verde', c => { foco(c); rayos(c, 38, 7, 0); txt(c, 'A', 65, 51, 30); }),
  T('frenoMano', 'Freno de estacionamiento', 'rojo', c => { zapata(c); txt(c, 'P', 51, 52, 40); }),
  T('freno', 'Sistema de frenos: avería o falta líquido', 'rojo', c => { zapata(c); excl(c, 50, 50, 34); }),
  T('cinturon', 'Cinturón sin abrochar', 'rojo', c => { arc(c, 50, 20, 12, 0, 360, true); c.beginPath(); c.moveTo(24, 88); c.lineTo(28, 46); c.quadraticCurveTo(30, 38, 40, 38); c.lineTo(60, 38); c.quadraticCurveTo(70, 38, 72, 46); c.lineTo(76, 88); c.closePath(); c.stroke(); c.lineWidth = 9; lin(c, [66, 40], [32, 78]); arc(c, 32, 80, 7, 0, 360, true); }),
  T('puerta', 'Puerta abierta', 'rojo', c => { pol(c, [36, 16], [64, 16], [69, 34], [69, 84], [31, 84], [31, 34]); c.fill(); lin(c, [27, 40], [8, 58]); lin(c, [73, 40], [92, 58]); }),
  T('capo', 'Capó abierto', 'rojo', c => { lin(c, [8, 72], [14, 54], [40, 50], [54, 34], [76, 34], [92, 54], [92, 72], [8, 72]); lin(c, [40, 48], [14, 20]); }),
  T('maletero', 'Maletero abierto', 'rojo', c => { lin(c, [8, 72], [12, 54], [28, 50], [42, 34], [62, 34], [74, 50], [92, 54], [92, 72], [8, 72]); lin(c, [72, 47], [92, 20]); }),
  T('abs', 'ABS: avería', 'amarillo', c => { zapata(c); txt(c, 'ABS', 50, 52, 24); }),
  T('esp', 'Control de estabilidad', 'amarillo', c => { c.save(); c.translate(0, -12); coche(c); c.fill(); c.restore(); for (const x of [30, 62]) { c.beginPath(); c.moveTo(x, 64); c.bezierCurveTo(x + 14, 72, x - 12, 80, x + 6, 92); c.stroke(); } }),
  T('espOff', 'Control de estabilidad quitado', 'amarillo', c => { c.save(); c.translate(14, -8); c.scale(0.72, 0.72); coche(c); c.fill(); c.restore(); txt(c, 'OFF', 50, 80, 32); }),
  T('airbag', 'Airbag: avería', 'rojo', c => { persona(c, 60); c.stroke(); arc(c, 24, 46, 15); }),
  T('airbagOff', 'Airbag del acompañante quitado', 'amarillo', c => { persona(c, 60); c.stroke(); arc(c, 24, 46, 15); lin(c, [8, 90], [92, 10]); }),
  T('motor', 'Motor: avería', 'amarillo', bloque),
  T('aceite', 'Presión del aceite', 'rojo', c => { pol(c, [18, 48], [30, 48], [30, 40], [56, 40], [64, 48], [92, 34], [84, 50], [68, 72], [30, 72], [18, 60]); c.stroke(); lin(c, [43, 40], [43, 30]); lin(c, [34, 29], [52, 29]); c.beginPath(); c.moveTo(91, 54); c.quadraticCurveTo(99, 67, 91, 69); c.quadraticCurveTo(83, 67, 91, 54); c.fill(); }),
  T('temperatura', 'Motor demasiado caliente', 'rojo', c => { lin(c, [50, 12], [50, 56]); arc(c, 50, 60, 11, 0, 360, true); for (const y of [16, 28, 40]) lin(c, [50, y], [66, y]); for (const [x0, x1, y] of [[8, 34, 68], [66, 92, 68], [14, 86, 86]]) { c.beginPath(); c.moveTo(x0, y); const n = Math.round((x1 - x0) / 13); for (let i = 0; i < n; i++) c.quadraticCurveTo(x0 + (i + 0.5) * (x1 - x0) / n, y + (i % 2 ? 7 : -7), x0 + (i + 1) * (x1 - x0) / n, y); c.stroke(); } }),
  T('bateria', 'La batería no carga', 'rojo', c => { c.strokeRect(12, 32, 76, 48); c.fillRect(21, 20, 16, 10); c.fillRect(63, 20, 16, 10); lin(c, [22, 55], [38, 55]); lin(c, [62, 55], [78, 55]); lin(c, [70, 47], [70, 63]); }),
  T('combustible', 'Queda poco combustible', 'amarillo', c => { c.strokeRect(20, 16, 38, 68); c.strokeRect(28, 25, 22, 18); lin(c, [12, 86], [66, 86]); c.beginPath(); c.moveTo(58, 52); c.lineTo(67, 52); c.lineTo(67, 68); c.quadraticCurveTo(74, 80, 81, 68); c.lineTo(81, 38); c.lineTo(68, 24); c.stroke(); }),
  T('neumaticos', 'Presión de los neumáticos', 'amarillo', c => { c.beginPath(); c.moveTo(24, 16); c.bezierCurveTo(6, 46, 14, 66, 28, 80); c.lineTo(72, 80); c.bezierCurveTo(86, 66, 94, 46, 76, 16); c.stroke(); for (let i = 0; i < 5; i++) lin(c, [30 + i * 10, 80], [30 + i * 10, 90]); excl(c, 50, 44, 40, 9); }),
  T('pastillas', 'Pastillas de freno gastadas', 'amarillo', c => { arc(c, 50, 50, 25); for (const s of [-1, 1]) { c.save(); c.setLineDash([9, 8]); arc(c, 50, 50, 41, s < 0 ? 122 : -58, s < 0 ? 238 : 58); c.restore(); } }),
  T('calentadores', 'Precalentamiento del diésel', 'amarillo', c => { c.beginPath(); c.moveTo(6, 62); c.lineTo(20, 62); for (let i = 0; i < 3; i++) c.bezierCurveTo(26 + i * 20, 20, 48 + i * 20, 20, 36 + i * 20, 62); c.lineTo(94, 62); c.stroke(); }),
  T('lavaparabrisas', 'Falta líquido del limpiaparabrisas', 'amarillo', c => { c.beginPath(); c.moveTo(10, 78); c.lineTo(22, 42); c.quadraticCurveTo(50, 28, 78, 42); c.lineTo(90, 78); c.quadraticCurveTo(50, 64, 10, 78); c.stroke(); lin(c, [50, 72], [50, 30]); c.save(); c.setLineDash([6, 8]); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(50, 28); c.quadraticCurveTo(50 + s * 8, 8, 50 + s * 28, 22); c.stroke(); } c.restore(); }),
  T('direccion', 'Dirección asistida: avería', 'rojo', c => { arc(c, 42, 50, 33); arc(c, 42, 50, 8, 0, 360, true); lin(c, [10, 46], [34, 48]); lin(c, [50, 48], [74, 46]); lin(c, [42, 58], [42, 82]); excl(c, 90, 50, 60, 9); }),
  T('inmovilizador', 'La llave no se reconoce', 'amarillo', c => { arc(c, 28, 50, 17); lin(c, [45, 50], [92, 50]); lin(c, [78, 50], [78, 66]); lin(c, [90, 50], [90, 62]); }),
  T('adblue', 'Queda poco AdBlue', 'azul', c => { c.beginPath(); c.moveTo(50, 12); c.bezierCurveTo(80, 48, 74, 82, 50, 82); c.bezierCurveTo(26, 82, 20, 48, 50, 12); c.stroke(); txt(c, 'AdB', 50, 60, 20); }),
  T('filtro', 'Filtro de partículas lleno', 'amarillo', c => { c.strokeRect(30, 28, 44, 44); lin(c, [6, 50], [30, 50]); lin(c, [74, 50], [94, 50]); for (const [x, y] of [[42, 40], [54, 44], [64, 38], [44, 54], [56, 58], [66, 54], [48, 65], [62, 66]]) arc(c, x, y, 3.6, 0, 360, true); }),
  T('hielo', 'Puede haber hielo', 'amarillo', c => { for (let i = 0; i < 6; i++) { c.save(); c.translate(50, 50); c.rotate(i * TAU / 6); lin(c, [0, 0], [0, -40]); lin(c, [-10, -34], [0, -24], [10, -34]); c.restore(); } }),
  T('agua', 'Agua en el gasóleo', 'amarillo', c => { pol(c, [24, 16], [76, 16], [58, 44], [58, 58], [42, 58], [42, 44]); c.stroke(); for (const x of [32, 50, 68]) { c.beginPath(); c.moveTo(x, 66); c.quadraticCurveTo(x + 9, 82, x, 84); c.quadraticCurveTo(x - 9, 82, x, 66); c.fill(); } }),
  T('cuatro4', 'Tracción a las cuatro ruedas', 'verde', c => { for (const x of [18, 82]) for (const y of [24, 76]) c.fillRect(x - 7, y - 14, 14, 28); lin(c, [18, 24], [82, 24]); lin(c, [18, 76], [82, 76]); lin(c, [50, 24], [50, 76]); }),
  T('bloqueo', 'Diferencial bloqueado', 'amarillo', c => { for (const x of [18, 82]) for (const y of [24, 76]) c.fillRect(x - 7, y - 14, 14, 28); lin(c, [18, 24], [82, 24]); lin(c, [18, 76], [82, 76]); lin(c, [50, 24], [50, 56]); lin(c, [38, 64], [62, 88]); lin(c, [62, 64], [38, 88]); }),
  T('reductora', 'Marchas cortas (reductora)', 'verde', c => { txt(c, '4L', 50, 52, 62); }),
  T('descenso', 'Control de descenso', 'verde', c => { lin(c, [6, 34], [94, 88]); c.save(); c.translate(26, 8); c.rotate(0.55); c.scale(0.6, 0.6); coche(c); c.fill(); c.restore(); }),
  T('remolque', 'Intermitente del remolque', 'verde', c => { flecha(c, 1); c.save(); c.globalCompositeOperation = 'destination-out'; txt(c, 'R', 58, 52, 26); c.restore(); }),
  T('servicio', 'Toca revisión', 'amarillo', c => { c.save(); c.translate(50, 50); c.rotate(TAU / 8); c.lineWidth = 14; lin(c, [0, -16], [0, 40]); c.lineWidth = 11; arc(c, 0, -28, 16, -50, 230); c.restore(); }),
  T('aire', 'Poca presión de aire en los frenos', 'rojo', c => { zapata(c); arc(c, 50, 58, 9, 0, 360, true); lin(c, [50, 58], [62, 36]); }),
  T('ralentizador', 'Ralentizador en marcha', 'verde', c => { zapata(c); lin(c, [38, 44], [62, 44]); lin(c, [38, 56], [62, 56]); lin(c, [50, 32], [50, 68]); }),
  T('cabina', 'Cabina sin cerrar', 'rojo', c => { c.save(); c.translate(52, 78); c.rotate(0.45); lin(c, [0, 0], [0, -58], [-34, -58], [-42, -30], [-42, 0], [0, 0]); c.restore(); lin(c, [44, 88], [94, 88]); arc(c, 66, 88, 7, 0, 360, true); }),
  T('bateriaEV', 'Batería eléctrica: avería', 'rojo', c => { coche(c); c.stroke(); pol(c, [54, 34], [42, 52], [50, 52], [46, 66], [59, 47], [51, 47]); c.fill(); lin(c, [10, 84], [90, 84]); }),
  T('potencia', 'Potencia limitada', 'amarillo', c => { c.beginPath(); c.arc(46, 62, 30, Math.PI, 0); c.closePath(); c.stroke(); arc(c, 86, 54, 8, 0, 360, true); lin(c, [26, 66], [24, 80]); lin(c, [64, 66], [66, 80]); lin(c, [46, 34], [46, 60]); }),
  T('enchufe', 'Cargando o enchufado', 'verde', c => { c.beginPath(); c.moveTo(28, 38); c.lineTo(72, 38); c.lineTo(72, 50); c.quadraticCurveTo(72, 68, 50, 68); c.quadraticCurveTo(28, 68, 28, 50); c.closePath(); c.fill(); lin(c, [38, 38], [38, 16]); lin(c, [62, 38], [62, 16]); lin(c, [50, 68], [50, 92]); }),
  T('listo', 'Listo para salir (eléctrico)', 'verde', c => { txt(c, 'READY', 50, 52, 30); }),
];
export const TESTIGO = Object.fromEntries(TESTIGOS.map(t => [t.clave, t]));

const sello = new Map();      // cada dibujo, hecho una vez por tamaño y color
export function pintaTestigo(ctx, clave, x, y, tam, color) {
  const t = TESTIGO[clave]; if (!t) return; const col = color || COLOR[t.color], k = clave + '|' + Math.round(tam) + '|' + col; let q = sello.get(k);
  if (!q) { q = document.createElement('canvas'); q.width = q.height = Math.ceil(tam); const c = q.getContext('2d'); c.scale(tam / 100, tam / 100); c.strokeStyle = c.fillStyle = col; c.lineWidth = 6.5; c.lineCap = c.lineJoin = 'round'; t.dibujo(c); if (sello.size > 400) sello.clear(); sello.set(k, q); }
  ctx.drawImage(q, x - tam / 2, y - tam / 2, tam, tam);
}

// ---------- Motores: a cuánto gira cada marcha ----------
// k: km/h por cada 1.000 vueltas en cada marcha (cifras típicas, no de un coche concreto)
const MOTOR = {
  gasolina: { k: [7.6, 14, 20.5, 27.5, 35, 42], ral: 780, sube: 2350, brio: 1500, baja: 1250, tope: 6200 },
  diesel: { k: [8.6, 16.5, 25.5, 35.5, 46, 56], ral: 800, sube: 2050, brio: 900, baja: 1200, tope: 4400 },
  viejo: { k: [7.2, 13.4, 20, 27, 34], ral: 850, sube: 2600, brio: 1500, baja: 1400, tope: 5800 },
  furgo: { k: [7, 13.5, 21.5, 31, 41, 50], ral: 800, sube: 2100, brio: 800, baja: 1200, tope: 4000 },
  camion: { k: [5.5, 7.2, 9.4, 12.2, 15.8, 20.5, 26.6, 34.5, 45, 58, 70, 82], ral: 550, sube: 1350, brio: 350, baja: 950, tope: 1900, auto: true, salto: 2, sale: 3 },
  bus: { k: [12, 21, 30, 40, 52, 64], ral: 600, sube: 1350, brio: 450, baja: 900, tope: 2100, auto: true },
  tractor: { k: [3, 4.6, 6.8, 9.6, 13.5, 18.5, 25], ral: 850, sube: 1650, brio: 400, baja: 1100, tope: 2200, sale: 2 },
  moto: { k: [9.5, 14.5, 19, 23, 26.5, 30], ral: 1300, sube: 4000, brio: 3000, baja: 2400, tope: 10500 },
};
const DT = 0.05, guardado = new WeakMap();
export function creaMotor(sim, a, tipoMotor) {
  let g = guardado.get(a); if (g && g.sim === sim && g.m === tipoMotor) return g; const M = MOTOR[tipoMotor], n = sim.nT, R = new Float32Array(n), G = new Int8Array(n);      // 0: punto muerto; −1: marcha atrás
  if (M) {
    const sale = M.sale || 1, rpmDe = (v, m) => v / M.k[(m < 0 ? 1 : m) - 1] * 1000, ideal = v => { let m = sale; while (m < M.k.length && rpmDe(v, m) > M.sube - 250) m++; return m; };
    let m = 0, quieto = 0, cambia = 0, r = M.ral; const v0 = Math.abs(a.V[0]) * 3.6; m = v0 > 2 ? ideal(v0) : 0;
    for (let i = 0; i < n; i++) {
      const vs = a.V[i] * 3.6, v = Math.abs(vs), ac = a.AC[i] || 0, prox = Math.min(n - 1, i + 16); cambia = Math.max(0, cambia - DT);
      if (v < 0.6) { quieto += DT; const va = a.V[prox] * 3.6; m = Math.abs(va) > 0.8 ? (va < 0 ? -1 : sale) : quieto > 2.5 || i < 3 || M.auto ? 0 : m > 0 ? sale : m; }      // parado un rato, en punto muerto; justo antes de arrancar, mete la marcha
      else {
        quieto = 0; if (vs < -0.6) m = -1; else {
          if (m < 1) m = ideal(v);
          const q = rpmDe(v, m), sube = M.sube + M.brio * lim(ac / 2.2, 0, 1), baja = M.baja + (ac > 0.8 ? M.brio * 0.35 * lim(ac / 2.2, 0, 1) : 0);
          if (!cambia) { if (q > sube && m < M.k.length) { const s = Math.min(M.k.length, m + (M.salto || 1)); m = M.salto && m < 7 && rpmDe(v, s) > baja + 80 ? s : m + 1; cambia = 0.7; } else if (M.auto && m < M.k.length && Math.abs(ac) < 0.12 && rpmDe(v, m + 1) > M.baja + 80) { m++; cambia = 0.7; } else if (q < baja && m > sale && ac > -5) { m--; while (m > sale && rpmDe(v, m) < M.baja * 0.86) m--; cambia = 0.55; } }
        }
      }
      let q = v < 0.6 || !m ? M.ral : rpmDe(v, m); if (m && Math.abs(m) <= sale + 1 && ac > 0.2) q = Math.max(q, M.ral + (M.sube - M.ral) * 0.42 * lim(ac / 1.6, 0.35, 1));      // al salir patina el embrague: el motor va por encima de las ruedas
      if (cambia > 0.4 && ac > 0.3) q *= 0.93; q = lim(q, M.ral, M.tope); r += (q - r) * (1 - Math.exp(-DT / (cambia ? 0.13 : 0.09))); R[i] = r; G[i] = m;
    }
  }
  g = { sim, m: tipoMotor, M, en(t) { const x = lim(t / DT, 0, n - 1.001), i = Math.floor(x), f = x - i; return { rpm: M ? R[i] + (R[i + 1] - R[i]) * f : 0, marcha: M ? G[i] : Math.abs(a.V[i]) < 0.15 ? 0 : a.V[i] < 0 ? -1 : 1 }; } };
  guardado.set(a, g); return g;
}

// ---------- Qué cuadro lleva cada uno ----------
// ac: color de la iluminación; rm, vm: final de escala (miles de vueltas, km/h); roja: dónde empieza la zona roja; cifras: velocidad también en número
const P = (o) => ({ W: 1024, H: 366, forma: 'coche', motor: 'gasolina', ac: '#dfe9f5', aguja: '#ff4a26', rm: 7, vm: 240, roja: 6.2, cifras: true, ...o });
export const PERFILES = {
  bmw_e90: P({ motor: 'diesel', ac: '#ffb27a', aguja: '#ff5a2a', rm: 6, roja: 4.8, vm: 260, cifras: false }), corolla: P({ ac: '#e6eef7', cifras: false, vm: 220 }), duster: P({ motor: 'diesel', ac: '#e8eef5', rm: 6, roja: 4.8, vm: 220 }), ibiza_1996: P({ motor: 'viejo', ac: '#b9f0c0', aguja: '#ff6a3a', vm: 220, cifras: false }),
  megane2: P({ motor: 'diesel', ac: '#ffc58f', rm: 6, roja: 4.8, vm: 230 }), peugeot_308: P({ motor: 'diesel', ac: '#f2f5fa', rm: 6, roja: 4.8, vm: 240 }), qashqai: P({ ac: '#e6eefc' }), tucson: P({ ac: '#d9e8ff' }), turismo: P({}),
  tesla3: P({ forma: 'tesla', motor: '', W: 1024, H: 640, ac: '#f2f5fa' }), furgon: P({ motor: 'furgo', rm: 5, roja: 4.2, vm: 200 }), man_tgx: P({ forma: 'camion', motor: 'camion', rm: 2.5, roja: 2.0, vm: 125 }), bus_urbano: P({ forma: 'camion', motor: 'bus', rm: 3, roja: 2.3, vm: 125 }),
  tranvia: P({ forma: 'electrico', motor: '', vm: 80 }), patinete: P({ forma: 'patinete', motor: '', W: 384, H: 256 }),      // eléctricos: potencia y batería, sin cuentavueltas
  bomberos: P({ forma: 'camion', motor: 'camion', rm: 2.5, roja: 2.0, vm: 125 }), tractor: P({ forma: 'tractor', motor: 'tractor', rm: 3, roja: 2.5, W: 768, H: 384 }), moto: P({ forma: 'moto', motor: 'moto', rm: 12, roja: 10.5, W: 768, H: 384 }),
};
const POR_TIPO = { turismo: 'turismo', furgo: 'furgon', camion: 'man_tgx', rigido: 'man_tgx', bus: 'bus_urbano', tractor: 'tractor', moto: 'moto', ambulancia: 'furgon', policia: 'turismo', bomberos: 'bomberos', bus_articulado: 'bus_urbano', acompanamiento: 'furgon', tranvia: 'tranvia', patinete: 'patinete' };
export function perfilDe(tipo, clave) { return PERFILES[clave] || PERFILES[POR_TIPO[tipo] || (/^(moto|ciclomotor)/.test(tipo) ? 'moto' : /^turismo/.test(tipo) ? 'turismo' : /quitanieves|especial|camion|gondola|pala|grua|hormigonera|^tren/.test(tipo) ? 'man_tgx' : /tractor|cosech/.test(tipo) ? 'tractor' : /furgo|conserv/.test(tipo) ? 'furgon' : '')] || null; }

// ---------- Dibujo del cuadro ----------
const A0 = 135, A1 = 405;      // de abajo a la izquierda a abajo a la derecha (grados)
const ang = (x, m) => (A0 + (A1 - A0) * lim(x / m, 0, 1)) * TAU / 360;
function reloj(c, cx, cy, r, m, p, { paso, num, roja, div = 2, rot, verde, dice = String }) {
  const g = c.createRadialGradient(cx, cy, r * 0.2, cx, cy, r); g.addColorStop(0, '#15181d'); g.addColorStop(1, '#090b0e'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
  c.strokeStyle = '#4b525b'; c.lineWidth = r * 0.025; c.beginPath(); c.arc(cx, cy, r * 0.985, 0, TAU); c.stroke();
  if (verde) { c.strokeStyle = '#22b14c'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(cx, cy, r * 0.9, ang(verde[0], m), ang(verde[1], m)); c.stroke(); }
  if (roja) { c.strokeStyle = '#e0261b'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(cx, cy, r * 0.9, ang(roja, m), ang(m, m)); c.stroke(); }
  c.fillStyle = p.ac; c.strokeStyle = p.ac; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i <= m / paso * div + 1e-6; i++) { const x = i * paso / div, a = ang(x, m), g = i % div === 0, r0 = r * (g ? 0.82 : 0.875); c.lineWidth = r * (g ? 0.028 : 0.014); c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94); c.stroke(); }
  c.font = `600 ${r * (num.length > 8 ? 0.15 : 0.19)}px "Segoe UI", Arial, sans-serif`; for (const x of num) { const a = ang(x, m); c.fillText(dice(x), cx + Math.cos(a) * r * 0.66, cy + Math.sin(a) * r * 0.66); }
  if (rot) { c.font = `500 ${r * 0.115}px "Segoe UI", Arial, sans-serif`; c.fillStyle = '#9aa5b1'; c.fillText(rot, cx, cy - r * 0.3); }
}
const nums = (m, p) => Array.from({ length: Math.floor(m / p + 1e-6) + 1 }, (_, i) => +(i * p).toFixed(1));
function barra(c, x, y, w, h, k, col, clave, rojoAbajo, rojoArriba) {      // nivel: diez trazos
  pintaTestigo(c, clave, x - h * 1.5, y + h / 2, h * 2.2, '#aab4bf'); for (let i = 0; i < 10; i++) { const si = (i + 0.5) / 10 <= k + 0.02; c.fillStyle = (rojoAbajo && i < 1) || (rojoArriba && i > 8) ? (si ? '#ff3b2a' : '#4a1612') : si ? col : '#262b31'; c.fillRect(x + i * w / 10, y, w / 10 - 3, h); }
}
const RUTINA = new Set(['intIzq', 'intDer', 'pos', 'cruce', 'carretera', 'nieblaDel', 'nieblaTras', 'emergencia', 'luzAuto', 'cuatro4', 'listo', 'ralentizador', 'remolque', 'enchufe']);
const ORDEN = { rojo: 0, amarillo: 1, azul: 2, verde: 3 };
const nivT = t => lim((t - 50) / 80, 0, 1);      // 50 °C a la izquierda, 90 °C en medio, 130 °C a la derecha
const marchaTxt = (p, e) => e.letra || (e.marcha < 0 ? 'R' : p.motor === '' ? (e.parado ? 'P' : 'D') : !e.marcha ? 'N' : (MOTOR[p.motor].auto ? 'D' : '') + e.marcha);
function corta(c, s, w) { if (c.measureText(s).width <= w) return [s]; const l = []; let q = ''; for (const x of s.split(' ')) { if (c.measureText(q + ' ' + x).width > w && q) { l.push(q); q = x; } else q = q ? q + ' ' + x : x; } l.push(q); return l.slice(0, 3); }
// Los testigos encendidos: los de siempre, cada uno en su sitio; los demás, en fila, primero los rojos
function fila(c, l, x, y, w, tam, n = 99) { const v = l.slice(0, n), paso = Math.min(tam * 1.18, w / Math.max(1, v.length)); v.forEach((k, i) => pintaTestigo(c, k, x + (i - (v.length - 1) / 2) * paso, y, tam)); }
function centro(c, p, e, x, y, w, h, on) {      // pantallita del medio
  c.fillStyle = '#05070a'; c.strokeStyle = '#2d343c'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - w / 2, y, w, h, 12); c.fill(); c.stroke(); const av = on.filter(k => !RUTINA.has(k)).sort((a, b) => ORDEN[TESTIGO[a].color] - ORDEN[TESTIGO[b].color]); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (e.mensaje || av.length) {
    const k = av[0], s = e.mensaje || TESTIGO[k].nombre; if (!e.mensaje) pintaTestigo(c, k, x, y + h * 0.24, h * 0.34); c.fillStyle = e.mensaje ? COLOR.amarillo : COLOR[TESTIGO[k].color]; c.font = `700 ${h * 0.13}px "Segoe UI", Arial, sans-serif`; const L = corta(c, s, w * 0.9), y0 = y + h * (e.mensaje ? 0.3 : 0.52); L.forEach((q, i) => c.fillText(q, x, y0 + i * h * 0.145));
    c.fillStyle = p.ac; c.font = `700 ${h * 0.15}px "Segoe UI", Arial, sans-serif`; c.fillText(marchaTxt(p, e) + '   ' + e.kmh + ' km/h', x, y + h * 0.89); return;
  }
  c.fillStyle = p.ac; if (p.cifras) { c.font = `700 ${h * 0.42}px "Segoe UI", Arial, sans-serif`; c.fillText(e.kmh, x, y + h * 0.28); c.font = `500 ${h * 0.11}px "Segoe UI", Arial, sans-serif`; c.fillStyle = '#9aa5b1'; c.fillText('km/h', x, y + h * 0.52); }
  c.fillStyle = p.ac; c.font = `800 ${h * (p.cifras ? 0.28 : 0.5)}px "Segoe UI", Arial, sans-serif`; c.fillText(e.encendido ? marchaTxt(p, e) : '–', x, y + h * (p.cifras ? 0.74 : 0.4)); c.fillStyle = '#7d8894'; c.font = `500 ${h * 0.085}px "Segoe UI", Arial, sans-serif`; c.fillText(e.encendido ? 'marcha' : 'motor parado', x, y + h * 0.92);
}
function pinta(c, p, e, on) {
  const { W, H } = p; c.clearRect(0, 0, W, H); c.fillStyle = '#07080a'; c.fillRect(0, 0, W, H); const fijos = new Set(['intIzq', 'intDer']), resto = on.filter(k => !fijos.has(k)), luces = resto.filter(k => RUTINA.has(k)), av = resto.filter(k => !RUTINA.has(k)).sort((a, b) => ORDEN[TESTIGO[a].color] - ORDEN[TESTIGO[b].color]);
  const flechas = (x0, x1, y, t) => { for (const [k, x] of [['intIzq', x0], ['intDer', x1]]) pintaTestigo(c, k, x, y, t, on.includes(k) ? null : '#1b2521'); };
  if (p.forma === 'coche') {
    const r = H * 0.47, y = H * 0.5, x0 = r + 16, x1 = W - r - 16, m = W / 2, w = x1 - x0 - 2 * r - 18;
    reloj(c, x0, y, r, p.rm, p, { paso: 1, num: nums(p.rm, 1), roja: p.roja, rot: 'vueltas ×1000' }); reloj(c, x1, y, r, p.vm, p, { paso: 20, num: nums(p.vm, 20), rot: 'km/h' });
    flechas(m - w * 0.34, m + w * 0.34, H * 0.1, 50); fila(c, luces, m, H * 0.235, w * 1.05, 46, 5); centro(c, p, e, m, H * 0.335, w * 0.94, H * 0.43, on); fila(c, av, m, H * 0.845, w * 1.1, 44, 7);
    barra(c, x0 - r * 0.2, y + r * 0.72, r * 0.62, 11, nivT(e.temp), p.ac, 'temperatura', false, true); barra(c, x1 - r * 0.2, y + r * 0.72, r * 0.62, 11, e.comb, p.ac, 'combustible', true);
  } else if (p.forma === 'camion') {
    const r = H * 0.46, y = H * 0.5, x0 = r + 12, x1 = W - r - 12, m = W / 2, w = x1 - x0 - 2 * r - 14;
    reloj(c, x0, y, r, p.rm, p, { paso: 0.5, num: nums(p.rm, 0.5), roja: p.roja, verde: [1.0, 1.5], div: 5, rot: 'vueltas ×1000' }); reloj(c, x1, y, r, p.vm, p, { paso: 10, num: nums(p.vm, 20), rot: 'km/h' });
    flechas(m - w * 0.36, m + w * 0.36, H * 0.09, 46); fila(c, luces, m, H * 0.215, w * 1.05, 42, 6); centro(c, p, e, m, H * 0.305, w * 0.92, H * 0.38, on); fila(c, av, m, H * 0.75, w * 1.1, 42, 7);
    c.fillStyle = '#9aa5b1'; c.font = `600 ${H * 0.048}px "Segoe UI", Arial, sans-serif`; c.textAlign = 'center'; c.fillText('AIRE  1   ' + (e.aire ?? 9.5).toFixed(1).replace('.', ',') + ' bar     2   ' + (e.aire ?? 9.3).toFixed(1).replace('.', ',') + ' bar', m, H * 0.88);
    barra(c, x0 - r * 0.2, y + r * 0.72, r * 0.62, 11, nivT(e.temp), p.ac, 'temperatura', false, true); barra(c, x1 - r * 0.2, y + r * 0.72, r * 0.62, 11, e.comb, p.ac, 'combustible', true);
  } else if (p.forma === 'electrico') {      // a la izquierda, lo que tira el motor o lo que devuelve al frenar; a la derecha, la velocidad
    const r = H * 0.47, y = H * 0.5, x0 = r + 16, x1 = W - r - 16, m = W / 2, w = x1 - x0 - 2 * r - 18;
    reloj(c, x0, y, r, 200, p, { paso: 50, num: [0, 50, 100, 150, 200], div: 5, verde: [0, 100], rot: 'potencia %', dice: x => (x > 100 ? '+' : '') + (x - 100) }); reloj(c, x1, y, r, p.vm, p, { paso: 10, num: nums(p.vm, 10), rot: 'km/h' }); c.fillStyle = '#9aa5b1'; c.font = `500 ${r * 0.115}px "Segoe UI", Arial, sans-serif`; c.fillText(e.pot < -0.02 ? 'frena' : e.pot > 0.02 ? 'tira' : 'rueda libre', x0, y + r * 0.42);
    flechas(m - w * 0.34, m + w * 0.34, H * 0.1, 50); fila(c, luces, m, H * 0.235, w * 1.05, 46, 5); centro(c, p, e, m, H * 0.335, w * 0.94, H * 0.43, on); fila(c, av, m, H * 0.845, w * 1.1, 44, 7);
  } else if (p.forma === 'patinete') {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = p.ac; c.font = `700 ${H * 0.52}px "Segoe UI", Arial, sans-serif`; c.fillText(e.kmh, W / 2, H * 0.4); c.font = `500 ${H * 0.12}px "Segoe UI", Arial, sans-serif`; c.fillStyle = '#9aa5b1'; c.fillText('km/h', W / 2, H * 0.71); fila(c, [...av, ...luces], W * 0.86, H * 0.2, W * 0.2, 44, 1);
    for (let i = 0; i < 5; i++) { c.fillStyle = (i + 0.5) / 5 <= e.comb + 0.05 ? (e.comb < 0.15 ? '#ff3b2a' : '#2fe04a') : '#262b31'; c.fillRect(W * 0.26 + i * W * 0.1, H * 0.84, W * 0.085, H * 0.08); }
  } else if (p.forma === 'tractor') {
    const r = H * 0.47, x0 = W * 0.36; reloj(c, x0, H * 0.5, r, p.rm, p, { paso: 0.5, num: nums(p.rm, 0.5), roja: p.roja, div: 5, rot: 'vueltas ×1000' }); c.textAlign = 'center'; c.textBaseline = 'middle';
    const x = W * 0.80; c.fillStyle = p.ac; c.font = `700 ${H * 0.24}px "Segoe UI", Arial, sans-serif`; c.fillText(e.kmh, x, H * 0.36); c.font = `500 ${H * 0.06}px "Segoe UI", Arial, sans-serif`; c.fillStyle = '#9aa5b1'; c.fillText('km/h', x, H * 0.51); c.fillStyle = p.ac; c.font = `800 ${H * 0.13}px "Segoe UI", Arial, sans-serif`; c.fillText(e.encendido ? marchaTxt(p, e) : '–', x, H * 0.63);
    flechas(x - 70, x + 70, H * 0.12, 52); fila(c, [...av, ...luces], x, H * 0.78, W * 0.36, 44, 6); fila(c, [], x, 0, 1, 1); barra(c, x0 - r * 0.25, H * 0.5 + r * 0.6, r * 0.5, 9, nivT(e.temp), p.ac, 'temperatura', false, true); barra(c, x0 - r * 0.25, H * 0.5 + r * 0.76, r * 0.5, 9, e.comb, p.ac, 'combustible', true);
    c.fillStyle = '#7d8894'; c.font = `500 ${H * 0.045}px "Segoe UI", Arial, sans-serif`; c.fillText('2.314 horas', x, H * 0.94);
  } else if (p.forma === 'moto') {
    const r = H * 0.47, x0 = W * 0.33; reloj(c, x0, H * 0.5, r, p.rm, p, { paso: 1, num: nums(p.rm, 2), roja: p.roja, rot: 'vueltas ×1000' }); c.textAlign = 'center'; c.textBaseline = 'middle';
    const x = W * 0.79; c.fillStyle = '#05070a'; c.beginPath(); c.roundRect(x - W * 0.19, H * 0.2, W * 0.38, H * 0.56, 14); c.fill(); c.fillStyle = p.ac; c.font = `700 ${H * 0.28}px "Segoe UI", Arial, sans-serif`; c.fillText(e.kmh, x - 34, H * 0.38); c.font = `500 ${H * 0.055}px "Segoe UI", Arial, sans-serif`; c.fillStyle = '#9aa5b1'; c.fillText('km/h', x - 34, H * 0.55); c.fillStyle = e.marcha ? p.ac : COLOR.verde; c.font = `800 ${H * 0.2}px "Segoe UI", Arial, sans-serif`; c.fillText(e.encendido ? marchaTxt(p, e) : '–', x + W * 0.13, H * 0.38);
    barra(c, x - W * 0.09, H * 0.66, W * 0.24, 11, e.comb, p.ac, 'combustible', true); flechas(x - 96, x + 96, H * 0.1, 50); fila(c, [...av, ...luces], x, H * 0.88, W * 0.38, 46, 6);
  } else if (p.forma === 'tesla') {      // pantalla del medio: a la izquierda, lo de conducir; a la derecha, el mapa. Sin cuentarrevoluciones
    const os = e.oscuro, C1 = os ? '#eef2f6' : '#14181c', C2 = os ? '#8b949d' : '#6a737c', C3 = os ? '#2c3238' : '#dfe3e6'; const w = W * 0.36, m = w / 2; c.fillStyle = os ? '#12151a' : '#f8f9fa'; c.fillRect(0, 0, w, H); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `600 ${H * 0.045}px "Segoe UI", Arial, sans-serif`; const g = e.marcha < 0 ? 'R' : e.parado ? 'P' : 'D'; ['P', 'R', 'N', 'D'].forEach((q, i) => { c.fillStyle = q === g ? C1 : os ? '#4a525a' : '#b3bac1'; c.fillText(q, 34 + i * 34, 34); });
    c.fillStyle = C1; c.font = `500 ${H * 0.21}px "Segoe UI", Arial, sans-serif`; c.fillText(e.kmh, m, H * 0.24); c.font = `500 ${H * 0.04}px "Segoe UI", Arial, sans-serif`; c.fillStyle = C2; c.fillText('km/h', m, H * 0.36);
    for (const [k, x] of [['intIzq', m - 120], ['intDer', m + 120]]) pintaTestigo(c, k, x, H * 0.24, 62, on.includes(k) ? '#12a834' : C3);
    const pw = lim(e.pot ?? 0, -1, 1); c.fillStyle = C3; c.fillRect(m - 130, H * 0.415, 260, 7); c.fillStyle = pw < 0 ? '#12a834' : C2; c.fillRect(pw < 0 ? m + 130 * pw : m, H * 0.415, 130 * Math.abs(pw), 7);
    const OSC = os ? COLOR : { verde: '#12a834', amarillo: '#e08a00', rojo: '#dc1f14', azul: '#1b62e0' }; [...luces, ...av].slice(0, 10).forEach((k, i) => pintaTestigo(c, k, 44 + (i % 5) * 68, H * 0.5 + Math.floor(i / 5) * 66, 54, OSC[TESTIGO[k].color]));
    const s = e.mensaje || (av[0] && TESTIGO[av[0]].nombre); if (s) { c.fillStyle = e.mensaje ? OSC.amarillo : OSC[TESTIGO[av[0]].color]; c.font = `700 ${H * 0.045}px "Segoe UI", Arial, sans-serif`; corta(c, s, w * 0.88).forEach((q, i) => c.fillText(q, m, H * 0.72 + i * 34)); }
    c.fillStyle = C2; c.font = `600 ${H * 0.042}px "Segoe UI", Arial, sans-serif`; c.textAlign = 'left'; c.fillText(Math.round(e.comb * 100) + ' %', 92, H * 0.93); c.strokeStyle = C2; c.lineWidth = 3; c.strokeRect(26, H * 0.93 - 12, 50, 24); c.fillRect(76, H * 0.93 - 5, 4, 10); c.fillStyle = e.comb < 0.1 ? OSC.rojo : '#12a834'; c.fillRect(29, H * 0.93 - 9, 44 * e.comb, 18);
    c.save(); c.beginPath(); c.rect(w, 0, W - w, H); c.clip(); c.fillStyle = os ? '#1d2329' : '#e4e9ec'; c.fillRect(w, 0, W - w, H); c.fillStyle = os ? '#22332a' : '#cfe3c8'; c.fillRect(W * 0.72, H * 0.08, W * 0.2, H * 0.26); c.fillStyle = os ? '#1a2c40' : '#c4dcf0'; c.fillRect(w, H * 0.8, W, H * 0.2); c.strokeStyle = os ? '#39424b' : '#fff'; c.lineWidth = 26; for (const q of [[[w, 180], [W, 250]], [[w, 430], [W, 380]], [[600, 0], [560, H]], [[830, 0], [870, H]]]) lin(c, ...q); c.strokeStyle = '#2f7cf6'; c.lineWidth = 14; lin(c, [582, H], [572, 408], [858, 392], [846, 0]); c.fillStyle = '#2f7cf6'; arc(c, 578, 520, 17, 0, 360, true); c.restore();
  }
}
// Las agujas, aparte: se mueven sin volver a dibujar el fondo. { x, y, l: largo, a: ángulo }
function agujas(p, e) {
  const { W, H } = p; if (p.forma === 'coche') { const r = H * 0.47; return [{ x: r + 16, y: H * 0.5, l: r * 0.83, a: ang(e.rpm / 1000, p.rm) }, { x: W - r - 16, y: H * 0.5, l: r * 0.83, a: ang(e.kmhF, p.vm) }]; }
  if (p.forma === 'electrico') { const r = H * 0.47; return [{ x: r + 16, y: H * 0.5, l: r * 0.83, a: ang(100 + 100 * e.potF, 200) }, { x: W - r - 16, y: H * 0.5, l: r * 0.83, a: ang(e.kmhF, p.vm) }]; }
  if (p.forma === 'camion') { const r = H * 0.46; return [{ x: r + 12, y: H * 0.5, l: r * 0.83, a: ang(e.rpm / 1000, p.rm) }, { x: W - r - 12, y: H * 0.5, l: r * 0.83, a: ang(e.kmhF, p.vm) }]; }
  if (p.forma === 'tractor' || p.forma === 'moto') return [{ x: W * (p.forma === 'moto' ? 0.33 : 0.36), y: H * 0.5, l: H * 0.39, a: ang(e.rpm / 1000, p.rm) }]; return [];
}

// ---------- Valor según el segundo ----------
export const valorEn = (x, t, def) => { if (typeof x === 'number') return x; if (!Array.isArray(x) || !x.length) return def; if (t <= x[0][0]) return x[0][1]; for (let i = 1; i < x.length; i++) if (t <= x[i][0]) return x[i - 1][1] + (x[i][1] - x[i - 1][1]) * (t - x[i - 1][0]) / (x[i][0] - x[i - 1][0] || 1); return x.at(-1)[1]; };
// Qué se enciende. d: { luces, inter, parpadeo, freno…, forzados: [testigos de la escena, de la variante, del actor], mano: puestos a mano }; tel: ms para los que parpadean
export function testigosDe(d) {
  const r = {}, L = d.luces || {}, si = (k, x) => { if (x) r[k] = x === 'parpadea' ? x : 'fijo'; };
  si('pos', L.pos); si('cruce', L.cruce && !L.carretera); si('carretera', L.carretera); si('nieblaDel', L.nieblaDel); si('nieblaTras', L.nieblaTras);
  si('intIzq', (d.inter === 'izq' || d.inter === 'emerg') && 'parpadea'); si('intDer', (d.inter === 'der' || d.inter === 'emerg') && 'parpadea'); si('emergencia', d.inter === 'emerg' && 'parpadea');
  si('frenoMano', d.frenoMano); si('puerta', d.puerta); si('cinturon', d.cinturon === false); si('abs', d.absRoto || (d.absActua && 'parpadea')); si('esp', d.patina && 'parpadea');
  if (d.temp >= 115) r.temperatura = d.temp >= 122 ? 'parpadea' : 'fijo'; if (d.comb <= 0.1 && !/tesla|electrico|patinete/.test(d.clase)) r.combustible = 'fijo';
  for (const f of [...(d.forzados || []), d.mano]) if (f) for (const k in f) { let x = f[k]; if (!TESTIGO[k]) continue; if (x && typeof x === 'object') x = d.t >= (x.desde ?? -1e9) && d.t <= (x.hasta ?? 1e9) ? x.modo || 'fijo' : undefined; if (x === true) x = 'fijo'; if (x === undefined) continue; if (!x || x === 'no') delete r[k]; else r[k] = x; }
  return r;
}

// ---------- El cuadro, en la cabina y en grande en la pantalla ----------
export function creaCuadro({ THREE, contenedor, alCambiar = () => {} }) {
  const lienzo = document.createElement('canvas'), ctx = lienzo.getContext('2d'), tex = new THREE.CanvasTexture(lienzo); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const U = { map: { value: tex }, uT: { value: new THREE.Vector2(1024, 366) }, uA: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uN: { value: 0 }, uCol: { value: new THREE.Color('#ff4a26') }, uLuz: { value: 1 }, uR: { value: 0.12 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec2 uT; uniform vec4 uA[2]; uniform int uN; uniform vec3 uCol; uniform float uLuz, uR; varying vec2 vU;
      void main() { vec2 p = vec2(vU.x, 1.0 - vU.y) * uT; float rr = uT.y * uR; vec2 qq = abs(p - uT * 0.5) - uT * 0.5 + rr; if (length(max(qq, 0.0)) > rr) discard; float g = max(fwidth(p.x), fwidth(p.y)); vec3 c = texture2D(map, vU).rgb;
        for (int i = 0; i < 2; i++) { if (i >= uN) break; vec2 d = p - uA[i].xy; vec2 e = vec2(cos(uA[i].w), sin(uA[i].w)); float a = dot(d, e), b = abs(dot(d, vec2(-e.y, e.x))), L = uA[i].z, w = mix(5.0, 1.8, clamp(a / L, 0.0, 1.0));
          float k = (1.0 - smoothstep(w, w + g, b)) * step(0.0, a) * (1.0 - smoothstep(L, L + g, a)); c = mix(c, uCol, k); float r = length(d); c = mix(c, vec3(0.05), 1.0 - smoothstep(L * 0.12, L * 0.12 + g, r)); c = mix(c, vec3(0.012), 1.0 - smoothstep(L * 0.085, L * 0.085 + g, r)); }
        gl_FragColor = vec4(c * uLuz, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const malla = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); malla.name = 'cuadro'; malla.raycast = () => {}; malla.castShadow = malla.receiveShadow = false;
  const fondo = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.12, 0.04).translate(0, 0, -0.0215), new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.85 })); fondo.raycast = () => {}; malla.add(fondo);      // carcasa, donde el salpicadero no trae hueco
  const caja = document.createElement('canvas'); caja.id = 'cuadroPan'; caja.hidden = true; if (contenedor) contenedor.appendChild(caja);
  let clave = '', p = null, abierto = false, ultimo = null; const mano = {};
  const parp = () => performance.now() / 1000 * 1.5 % 1 < 0.5;      // el mismo compás que las luces del vehículo
  function monta(v, tipo) {      // la pone en el salpicadero del vehículo que se conduce
    const s = v && (typeof v.cuadro === 'function' ? v.cuadro() : v.cuadro); p = perfilDe(tipo, v && v.clave); if (!p || !s) { malla.removeFromParent(); return !!p; }
    if (malla.parent !== (s.en || v.grupo) || malla.userData.s !== s) { (s.en || v.grupo).add(malla); malla.userData.s = s; const al = s.al || s.an * p.H / p.W; malla.scale.set(s.an, al, 1); malla.position.set(...s.c); malla.rotation.set(0, 0, 0); malla.rotation.order = 'YXZ'; malla.rotation.y = -Math.PI / 2 + (s.gira || 0); malla.rotation.x = -(s.incl || 0); fondo.visible = !!s.caja;
      malla.matrixAutoUpdate = !s.m; if (s.m) { malla.matrix.copy(s.m).scale(malla.scale); malla.matrixWorldNeedsUpdate = true; } }
    return true;
  }
  // d: { v, tipo, t, vel (m/s), acel, motor: de creaMotor, encendido, parado, noche, …lo de testigosDe }
  function pon(d) {
    if (!d || !monta(d.v, d.tipo)) { malla.removeFromParent(); if (!d || !d.chica) { caja.style.display = 'none'; ultimo = null; } return null; }
    const m = d.encendido === false ? { rpm: 0, marcha: 0 } : d.motor ? d.motor.en(d.t) : { rpm: 0, marcha: 0 }, kF = Math.abs(d.vel) * 3.6, T = testigosDe({ ...d, clase: p.forma, mano }), on = Object.keys(T).filter(k => T[k] === 'fijo' || parp()).sort((a, b) => TESTIGOS.indexOf(TESTIGO[a]) - TESTIGOS.indexOf(TESTIGO[b]));
    const potF = p.motor === '' && d.encendido !== false ? lim((d.acel || 0) / (p.forma === 'tesla' ? 3 : 1.4) + kF / 700, -1, 1) : 0;
    const e = { rpm: m.rpm, marcha: m.marcha, kmhF: kF, kmh: Math.round(kF), temp: d.temp ?? 90, comb: d.comb ?? 0.6, encendido: d.encendido !== false, parado: d.parado, letra: d.letra || '', mensaje: d.mensaje || '', aire: d.aire, oscuro: (d.noche || 0) > 0.5, pot: p.motor === '' ? Math.round(potF * 20) / 20 : 0, potF, testigos: T, encendidos: on, perfil: p };
    const k = [d.v && d.v.clave, d.tipo, e.kmh, e.marcha, e.encendido, e.parado, e.letra, e.mensaje, on.join(), Math.round(nivT(e.temp) * 10), Math.round(e.comb * (p.forma === 'tesla' ? 100 : 10)), e.pot, e.aire, e.oscuro].join('|');
    if (k !== clave) { clave = k; if (lienzo.width !== p.W || lienzo.height !== p.H) { lienzo.width = p.W; lienzo.height = p.H; tex.dispose(); } pinta(ctx, p, e, on); tex.needsUpdate = true; }
    const A = agujas(p, e); U.uN.value = A.length; A.forEach((q, i) => U.uA.value[i].set(q.x, q.y, q.l, q.a)); U.uT.value.set(p.W, p.H); U.uCol.value.set(p.aguja); U.uLuz.value = p.forma === 'tesla' ? 0.8 : 1.15 * (1 - 0.5 * (d.noche || 0)); U.uR.value = p.forma === 'tesla' ? 0.035 : 0.12;
    if (d.chica) return e;
    if (abierto && !caja.hidden) {
      const r = Math.min(2, devicePixelRatio || 1), w = caja.clientWidth || 640, W = Math.round(w * r), H = Math.round(W * p.H / p.W); caja.style.display = 'block'; if (caja.width !== W || caja.height !== H) { caja.width = W; caja.height = H; } const c = caja.getContext('2d'), z = W / p.W; c.setTransform(z, 0, 0, z, 0, 0); c.imageSmoothingQuality = 'high'; pinta(c, p, e, on);
      for (const q of A) { c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.fillStyle = p.aguja; pol(c, [0, -5], [0, 5], [q.l, 1.8], [q.l, -1.8]); c.fill(); c.fillStyle = '#3b4148'; arc(c, 0, 0, q.l * 0.12, 0, 360, true); c.fillStyle = '#16191d'; arc(c, 0, 0, q.l * 0.085, 0, 360, true); c.restore(); }
    } else caja.style.display = 'none';
    return ultimo = e;
  }
  return { malla, lienzo, pon, caja, get estado() { return ultimo; }, get abierto() { return abierto; }, abre(si) { abierto = !!si; caja.hidden = !abierto; alCambiar(); },
    ponTestigo(k, modo = null) { if (!TESTIGO[k]) return false; if (modo == null) delete mano[k]; else mano[k] = modo; return true; }, quitaTestigos() { for (const k in mano) delete mano[k]; }, get mano() { return { ...mano }; } };
}
// Todos los testigos en una lámina (para fichas y para comprobarlos)
export function lamina(c, x, y, cols, tam, letra = '#dfe6ee') { TESTIGOS.forEach((t, i) => { const X = x + (i % cols) * tam * 2.3, Y = y + Math.floor(i / cols) * tam * 1.75; pintaTestigo(c, t.clave, X + tam * 1.1, Y + tam / 2, tam); c.fillStyle = letra; c.textAlign = 'center'; c.textBaseline = 'top'; c.font = `500 ${tam * 0.2}px "Segoe UI", Arial, sans-serif`; corta(c, t.nombre, tam * 2.1).forEach((s, k) => c.fillText(s, X + tam * 1.1, Y + tam * 1.08 + k * tam * 0.23)); }); }
