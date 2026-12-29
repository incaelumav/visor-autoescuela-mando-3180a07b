// elige_vehiculo.js — «Vehículo»: con qué coche se hace cada caso. La lista sale de los modelos instalados (vehiculos.js) más el coche de prácticas.
// Se recuerda por permiso, mapa y caso. Solo cambia el coche que se ve: el tamaño y la física del turismo son los mismos, y los demás siguen igual.
const K = 'autoescuela-vehiculo', BASE_ESCUELA = 'peugeot_308';
export function creaElige({ VEH, permiso, alCambiar, avisa }) {
  let G = {}; try { G = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { /* sin almacén */ }
  const lista = () => [{ id: '', nombre: 'El de siempre' }, { id: 'escuela', nombre: VEH.marcaEscuela.nombrePuesto || 'Coche de autoescuela' }, ...VEH.MODELOS.turismo.map(m => ({ id: m.clave, nombre: m.nombre }))];
  const llave = esc => [permiso() || 'B', (esc.cruce && esc.cruce.lugar && esc.cruce.lugar.split('_')[0]) || '-', esc.id].join('|'), malos = new Set();
  const yoDe = esc => { for (const v of esc.variantes || []) for (const a of v.actores || []) if (a.id === (esc.yo || 'A')) return a; return null; };
  // Se puede elegir si en ese caso llevas un turismo y el caso no va de una pieza de ese coche
  const porque = esc => { const p = permiso(); if (p && p !== 'B') return 'Con este permiso el vehículo ya viene puesto.'; const y = yoDe(esc); if (!y || y.tipo !== 'turismo') return 'En este caso no llevas un turismo.'; if (y.sinEspejo || y.faroFundido || esc.testigo || esc.taller) return 'Este caso va de una pieza de su propio coche.'; return ''; };
  const elegido = esc => { const id = G[llave(esc)] || ''; if (!id || porque(esc)) return ''; if (malos.has(id) || !lista().some(q => q.id === id)) { delete G[llave(esc)]; guarda(); avisa('Ese vehículo ya no está. Se ha puesto el de siempre.'); return ''; } return id; };
  const guarda = () => { try { localStorage.setItem(K, JSON.stringify(G)); } catch (e) { /* vale hasta cerrar */ } };
  function para(esc, d) { const e = esc.base || esc; if (d.id !== esc.yo || d.tipo !== 'turismo') return null; const id = elegido(e); return !id ? null : id === 'escuela' ? { modelo: BASE_ESCUELA, color: VEH.ROJO_ESCUELA, escuela: true, id } : { modelo: id, color: d.color, id }; }
  function pon(esc, id) { esc = esc.base || esc; if (porque(esc) || !lista().some(q => q.id === id) || malos.has(id)) return false; if (id) G[llave(esc)] = id; else delete G[llave(esc)]; guarda(); alCambiar(esc); return true; }
  function falla(esc, id) { malos.add(id); delete G[llave(esc.base || esc)]; guarda(); avisa('No se ha podido cargar ese vehículo. Se ha puesto el de siempre.'); alCambiar(esc.base || esc); }
  // Tira de miniaturas. alElegir: para repintar quien la enseñe.
  function tira(caja, esc, alElegir) {
    esc = esc.base || esc; const no = porque(esc), id = elegido(esc), y = no ? null : yoDe(esc), suyo = y && VEH.modeloPara(esc, y); caja.classList.add('coches');
    if (no) { caja.innerHTML = `<p class="nota">${no}</p>`; return; }
    const x = caja.querySelector('.tira'), sc = x ? x.scrollLeft : 0;
    caja.innerHTML = `<div class="tira" role="group" aria-label="Vehículo">${lista().filter(q => q.id !== suyo).map(q => `<button data-c="${q.id}" class="${q.id === id ? 'on' : ''}" aria-pressed="${q.id === id}" title="${q.nombre}"${malos.has(q.id) ? ' disabled' : ''}><img src="minis/coche-${q.id || suyo}.webp?v=1" alt="" loading="lazy"><span>${q.nombre}</span></button>`).join('')}</div>`;
    const t = caja.querySelector('.tira'), o = t.querySelector('.on'); t.scrollLeft = x ? sc : o ? Math.max(0, o.offsetLeft - 60) : 0; for (const b of t.children) b.onclick = ev => { ev.stopPropagation(); pon(esc, b.dataset.c); tira(caja, esc, alElegir); if (alElegir) alElegir(); };
  }
  VEH.marcaEscuela().then(n => { if (n) { VEH.marcaEscuela.nombrePuesto = n; alCambiar(null); } });
  return { lista, para, pon, elegido, porque, tira, falla, get guardado() { return { ...G }; } };
}
