// mando_modos.js — los modos de clase en el mando del profesor: elegir escena y, en «Aquí hay 5 fallos», la lista con casillas, la pista de cada uno y los botones.
// Lo usa mando_movil.js. X: { el, pulsa, cuerpo, montaHoja, cierraHoja, manda, S (el estado que manda el visor) }.
//   abreModos()       elegir modo y escena;  abreModo()   la hoja del modo en marcha;  refresca()   al llegar un estado nuevo;  lista(m)   al llegar la lista de escenas
const NOM = { mirada: 'Primera mirada', fallos: 'Aquí hay 5 fallos', viaje: 'Antes de un viaje', error: '¿Dónde estaba el error?', vistas: 'El mismo accidente, visto por todos', cadena: 'Fallos encadenados', limites: '¿A cuánto puedo ir?', tarjetas: 'Preguntas rápidas' };
export function creaHojaModos(X) {
  const { el, pulsa, cuerpo, montaHoja, cierraHoja, manda, S } = X; let L = null, visto = '', antes = '', cual = 'mirada';
  const pide = (q, x) => () => manda({ t: 'modos', q, ...(x != null ? { x } : {}) }), fila = (...h) => el('div', { className: 'fila', style: 'margin-top:8px;flex-wrap:wrap' }, ...h), txt = t => (typeof t === 'string' ? t : '');
  const verde = b => { b.style.background = '#2e9d57'; b.style.borderColor = '#2e9d57'; b.style.color = '#fff'; return b; };
  function abreModos(k) {      // k: abrir por ese modo (lo usa el Taller)
    if (typeof k === 'string') cual = k;
    const y = montaHoja('modos', 'Modos de clase'); if (!L) { cuerpo.append(el('p', { textContent: 'Pidiendo la lista a la pantalla…' })); manda({ t: 'modos', q: 'lista' }); return; }
    if (S.modos) cuerpo.append(fila(verde(pulsa('Volver a ' + (NOM[S.modos.rv ? 'viaje' : S.modos.m] || 'lo que hay en marcha'), abreModo)), pulsa('Salir del modo', () => { manda({ t: 'modos', q: 'salir' }); cierraHoja(); })));
    const hay = Object.keys(NOM).filter(k => Array.isArray(L[k]) && L[k].length); if (!hay.includes(cual)) cual = hay[0]; cuerpo.append(fila(...hay.map(k => pulsa(NOM[k], () => { cual = k; abreModos(); }, k === cual))));
    for (const q of L[cual] || []) { const b = pulsa(txt(q[1]), () => { manda({ t: 'modos', q: cual, x: q[0] }); }, null, txt(q[2])); const m = b.querySelector('small'); if (m) m.style.cssText = 'display:block;font-size:12px;opacity:.7;margin-top:2px'; b.style.cssText = 'display:block;width:100%;text-align:left;margin-top:8px;min-height:50px'; cuerpo.append(b); } cuerpo.scrollTop = y;
  }
  const huella = () => JSON.stringify(S.modos || 0);
  function abreModo() {
    const M = S.modos; if (!M) { cierraHoja(); return; } const y = montaHoja('modo', M.m === 'fallos' ? txt(M.t) || NOM.fallos : NOM[M.m] || 'Modo de clase'); visto = huella();
    if (M.m === 'fallos') {
      const F = Array.isArray(M.f) ? M.f : [], n = F.filter(q => q[3]).length, ad = M.fase === 'adivina';
      cuerpo.append(el('p', {}, el('b', { textContent: ad ? `${n} de ${F.length} encontrados. ` : 'Ya se están enseñando en la pantalla. ' }), ad ? 'Esto solo lo ves tú.' : ''));
      for (const [id, nom, pista, ok] of F) {
        const c = el('input', { type: 'checkbox', checked: !!ok }); c.style.cssText = 'width:28px;height:28px;margin:2px 0;flex:none;accent-color:#ffb224'; c.addEventListener('change', pide('marca', id));
        const t = el('b', { textContent: txt(nom) }); t.style.cssText = 'font-size:16.5px;line-height:1.2' + (ok ? ';color:#ffb224' : ''); const lab = el('label', {}, c, el('span', {}, t, el('br'), el('small', { textContent: 'Si se atascan: ' + txt(pista) }))); lab.style.cssText = 'display:flex;gap:12px;align-items:flex-start;padding:11px 0 6px;border-top:1px solid rgba(255,255,255,.1)'; lab.querySelector('small').style.cssText = 'color:var(--tenue);font-size:13.5px;line-height:1.3';
        cuerpo.append(lab); if (ad && !ok) { const b = pulsa('Acercar la cámara, sin decirlo', pide('pista', id)); b.style.cssText = 'margin:0 0 8px 40px;min-height:34px;font-size:13px;padding:4px 12px'; cuerpo.append(b); }
      }
      if (ad) cuerpo.append(fila(pulsa(M.q ? 'Seguir' : 'Parar', pide('pausa')), pulsa('Desde el principio', pide('principio')), pulsa(M.rv ? 'La vuelta' : 'Fuera', pide('vista', 'fuera')), pulsa('Dentro', pide('vista', 'dentro')), pulsa('Arriba', pide('vista', 'arriba'))), fila(verde(pulsa('Enseñar los fallos', pide('ensena'))), pulsa('Ver la buena', pide('buena'))));
      if (ad && M.rv) cuerpo.append(el('p', { textContent: 'Para, gira tú la vista con el dedo y dale a Seguir: la vuelta sigue desde ese lado.', style: 'opacity:.75;font-size:13.5px' }));
      if (!ad) cuerpo.append(fila(pulsa('‹ Anterior', pide('atras')), pulsa(M.q ? 'Seguir' : 'Parar', pide('pausa')), pulsa('Siguiente ›', pide('sigue'))), fila(pulsa('Enseñar los fallos', pide('ensena'), M.fase === 'mala'), M.fase === 'buena' ? pulsa('Ver la buena', pide('buena'), true) : verde(pulsa('Ver la buena', pide('buena'))), pulsa('Otra escena', pide('otra'))));
    } else {
      for (const t of Array.isArray(M.lin) ? M.lin : []) cuerpo.append(el('p', { textContent: txt(t) }));
      const B = Array.isArray(M.bot) ? M.bot : []; if (B.length) cuerpo.append(fila(...B.map(([q, t, x, ya]) => { const b = pulsa(txt(t), pide(q, x)); return ya ? verde(b) : b; })));
    }
    cuerpo.append(fila(pulsa('Elegir otra', abreModos), pulsa('Salir del modo', () => { manda({ t: 'modos', q: 'salir' }); cierraHoja(); }))); cuerpo.scrollTop = y;
  }
  return { abreModos, abreModo, pide,
    lista(m) { L = m.l && typeof m.l === 'object' ? m.l : null; if (X.viva() === 'modos') abreModos(); },
    refresca() { const m = S.modos ? S.modos.m : ''; if (m && m !== antes && (!X.viva() || X.viva() === 'modos')) { antes = m; abreModo(); return; } antes = m; if (X.viva() === 'modo') { if (!S.modos) cierraHoja(); else if (huella() !== visto) abreModo(); } } };      // al empezar un modo, su hoja se abre sola
}
