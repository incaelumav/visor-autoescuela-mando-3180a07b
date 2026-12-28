// fichas.js — lo que contesta cada alumno, guardado en el ordenador del profesor, y las cuentas para saber qué repasar.
// No sale nada de aquí: vive en el almacén del navegador. No usa el DOM ni three: se prueba en Node.
//   creaFichas({ almacen, temaDe(idEscena), tituloDe(idEscena) })
// Formato (corto, para que quepan cursos enteros):
//   En «Primera mirada» (m: 'mirada'), la respuesta lleva los cuatro puntos: 256 + preguntados × 16 + acertados (guarda y saca, en cuentas_mirada.js)
//   { v: 1, alumnos: { id: { n: nombre, d: díaDeAlta } }, sesiones: [{ f: milisegundos, m: modo, g: grupo de clase, r: [[alumno, escena, respuesta, bien 1/0, décimas de segundo]] }] }
const CLAVE = 'autoescuela-fichas';
export const limpiaNombre = t => [...String(t || '').slice(0, 400).replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff<>]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 24).join('').trim();      // sin signos invisibles ni de los que dan la vuelta al texto; por letras, para no partir un emoji
export function creaFichas(c) {
  let D = null; const vacio = () => ({ v: 1, alumnos: {}, sesiones: [] });
  try { const d = JSON.parse(c.almacen.getItem(CLAVE) || 'null'); if (d && d.v === 1 && d.alumnos && Array.isArray(d.sesiones)) D = d; } catch (e) { /* se empieza de nuevo */ } D = D || vacio();
  let lleno = false;
  const guarda = () => { try { c.almacen.setItem(CLAVE, JSON.stringify(D)); lleno = false; } catch (e) { lleno = true; } return !lleno; };
  let S = null, pend = false;      // S: la sesión de hoy
  const luego = () => { if (pend) return; pend = true; queueMicrotask(() => { pend = false; guarda(); }); };      // contestan veinticinco a la vez: se guarda una sola vez
  // El nombre con el que se enseña: si hay dos Anas, la que entró después es «Ana (2)». Las cuentas van siempre por el número del móvil, no por el nombre.
  const rotulo = id => { const a = Object.hasOwn(D.alumnos, id) && D.alumnos[id]; if (!a) return '¿?'; const k = Object.keys(D.alumnos).filter(i => i !== id && D.alumnos[i].n.toLowerCase() === a.n.toLowerCase() && (D.alumnos[i].d < a.d || (D.alumnos[i].d === a.d && i < id))).length; return k ? `${a.n} (${k + 1})` : a.n; };
  const filas = (id, desde = 0) => { const l = []; for (const s of D.sesiones) if (s.f >= desde) for (const r of s.r) if (id == null || r[0] === id) l.push({ f: s.f, a: r[0], e: r[1], o: r[2], ok: r[3], ds: r[4], s }); return l; };
  // cuenta aciertos por lo que diga «clave»; [{ k, n, ok, pc }], de peor a mejor. «Pocas» respuestas no bastan para sacar conclusiones.
  const cuenta = (l, clave) => { const m = new Map(); for (const q of l) { const k = clave(q); if (k == null) continue; const o = m.get(k) || { k, n: 0, ok: 0 }; o.n++; o.ok += q.ok; m.set(k, o); } return [...m.values()].map(o => ({ ...o, pc: Math.round(100 * o.ok / o.n) })).sort((a, b) => a.pc - b.pc || b.n - a.n); };
  const total = l => ({ n: l.length, ok: l.reduce((q, r) => q + r.ok, 0), pc: l.length ? Math.round(100 * l.reduce((q, r) => q + r.ok, 0) / l.length) : null });
  const dia = f => { const d = new Date(f); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  return {
    get lleno() { return lleno; },
    alumno(id, nombre) { const n = limpiaNombre(nombre) || 'Sin nombre'; if (!Object.hasOwn(D.alumnos, id)) D.alumnos[id] = { n, d: Date.now() }; else if (D.alumnos[id].n !== n) D.alumnos[id].n = n; else return rotulo(id); guarda(); return rotulo(id); },
    nombre: rotulo, tiene: id => Object.hasOwn(D.alumnos, id),
    alumnos: () => Object.keys(D.alumnos).map(id => ({ id, n: D.alumnos[id].n })).sort((a, b) => a.n.localeCompare(b.n, 'es')),
    abre(modo) { S = { f: Date.now(), m: modo, r: [] }; D.sesiones.push(S); return S; },
    apunta(id, escena, opcion, ok, ms) { if (!S) this.abre('pregunta'); S.r.push([id, escena, opcion, ok ? 1 : 0, Math.round((ms || 0) / 100)]); luego(); },
    cierra() { if (S && !S.r.length) D.sesiones = D.sesiones.filter(q => q !== S); S = null; guarda(); },
    sesion: () => S,
    // Ficha de un alumno (id) o de toda la clase (null), desde un momento
    informe(id = null, desde = 0) {
      const l = filas(id, desde), temas = cuenta(l, q => c.temaDe(q.e)), esc = cuenta(l, q => q.e).map(q => ({ ...q, titulo: c.tituloDe(q.k) }));
      const dias = [...cuenta(l, q => dia(q.f))].sort((a, b) => a.k < b.k ? -1 : 1);
      // Repasar: temas con tres respuestas o más y menos del 70 % bien. Y lo último de cada escena: si ya la acertó, no hace falta repetirla.
      const ult = new Map(); if (id != null) for (const q of l) ult.set(q.e, q.ok);
      // «Primera mirada»: los cuatro puntos, [acertados, preguntados]
      let mirada = null; for (const q of l) if (q.s.m === 'mirada' && q.o >= 256 && q.o < 512) { mirada ||= { n: 0, p: [0, 1, 2, 3].map(() => [0, 0]) }; mirada.n++; for (let i = 0; i < 4; i++) if ((q.o >> (4 + i)) & 1) { mirada.p[i][1]++; mirada.p[i][0] += (q.o >> i) & 1; } }
      return { ...total(l), mirada, temas, escenas: esc, dias, repasa: temas.filter(q => q.n >= 3 && q.pc < 70), pendientes: [...ult].filter(q => !q[1]).map(q => ({ id: q[0], titulo: c.tituloDe(q[0]) })), falladas: esc.filter(q => q.ok < q.n) };
    },
    clase(desde = 0) { const l = filas(null, desde), m = new Map(); for (const q of l) { const o = m.get(q.a) || { id: q.a, n: 0, ok: 0, ult: 0 }; o.n++; o.ok += q.ok; o.ult = Math.max(o.ult, q.f); m.set(q.a, o); } return [...m.values()].map(o => ({ ...o, nombre: rotulo(o.id), pc: Math.round(100 * o.ok / o.n) })).sort((a, b) => a.pc - b.pc); },
    csv() { const q = t => { t = String(t); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }; const nom = new Map(), de = id => { if (!nom.has(id)) nom.set(id, q(rotulo(id))); return nom.get(id); }; return '\ufeff' + ['Alumno;Fecha;Modo;Tema;Escena;Título;Bien;Segundos', ...filas(null).map(r => [de(r.a), q(dia(r.f)), q(r.s.m), q(c.temaDe(r.e) || ''), q(r.e), q(c.tituloDe(r.e) || ''), r.ok ? 'sí' : 'no', String(r.ds / 10).replace('.', ',')].join(';'))].join('\r\n'); },
    borraAlumno(id) { delete D.alumnos[id]; for (const s of D.sesiones) s.r = s.r.filter(r => r[0] !== id); D.sesiones = D.sesiones.filter(s => s.r.length || s === S); guarda(); },
    borraTodo() { D = vacio(); S = null; guarda(); },
  };
}
