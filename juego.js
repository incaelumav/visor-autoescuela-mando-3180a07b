// juego.js — las reglas de la sala, sin pantalla: qué escena toca, qué se vota, quién sigue vivo. Se prueba en Node.
//   baraja(lista, azar)                     orden al azar
//   eligeAlAzar(ESCENAS, PREGUNTAS, n, op)  n escenas distintas, repartidas entre temas
//   creaPartida({ lista, vidas })           «Llegar vivos»: { actual(), resultado(bien), ... }
//   recuento(respuestas, op)                votos por respuesta y la que manda
export const baraja = (l, azar = Math.random) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

export function eligeAlAzar(ids, temaDe, n, azar = Math.random) {      // por turnos entre temas, para que no salgan ocho glorietas seguidas
  const m = new Map(); for (const id of baraja(ids, azar)) { const k = temaDe(id); if (!m.has(k)) m.set(k, []); m.get(k).push(id); }
  const cola = baraja([...m.values()], azar), r = []; n = Math.min(n, ids.length);
  while (r.length < n) { for (const l of cola) if (l.length && r.length < n) r.push(l.pop()); } return baraja(r, azar);
}

// respuestas: Map(alumno → { o: opción, t: ms }). Manda la más votada; si empatan, la que llegó antes a esos votos. Sin votos, null.
export function recuento(resp, cuantas) {
  const n = Array(cuantas).fill(0), ult = Array(cuantas).fill(0); for (const r of resp.values()) if (r.o >= 0 && r.o < cuantas) { n[r.o]++; ult[r.o] = Math.max(ult[r.o], r.t); }
  let g = null; n.forEach((q, i) => { if (q && (g == null || q > n[g] || (q === n[g] && ult[i] < ult[g]))) g = i; }); return { n, gana: g, total: n.reduce((a, b) => a + b, 0) };
}

export function creaPartida({ lista, vidas = 1 }) {
  let i = 0, v = vidas, intento = 1, fin = null, mejor = 0;
  return {
    lista, get i() { return i; }, get vidas() { return v; }, get intento() { return intento; }, get fin() { return fin; }, get mejor() { return mejor; }, total: lista.length, tope: vidas,
    actual: () => fin === 'meta' ? null : lista[i], siguiente: () => lista[i + 1] || null,
    // Una vida menos no repite el caso: se sigue. Sin vidas, se acaba, y «otra()» vuelve a empezar con los mismos casos.
    resultado(bien) { if (fin) return fin; if (!bien) { v--; if (v <= 0) { mejor = Math.max(mejor, i); return fin = 'fuera'; } } i++; mejor = Math.max(mejor, i); if (i >= lista.length) return fin = 'meta'; return 'sigue'; },
    otra() { i = 0; v = vidas; fin = null; intento++; },
  };
}
