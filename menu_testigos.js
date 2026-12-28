// menu_testigos.js — el botón «Testigos»: las luces del cuadro por colores (rojo: para; amarillo: revisa; verde y azul: informa), con buscador y ficha. Al tocar una se ve
// su ejemplo en 3D con la luz encendida en su propio cuadro y una tarjeta que dice qué hacer.
//   creaMenuTestigos(c) → { abre(clave?), cierra(), ejemplo(clave), pasa(±1), cambia(esc), actual() }      c: { caja, boton, E, trae, abreEscena(id), barra(), guarda(), vuelve(sitio) }
import { TESTIGO, COLORES, DATOS, lista, escenasDe, busca, familia, dibujoTestigo } from './testigos_datos.js?v=543d695c9e';
const html = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `#vTestigos{position:absolute;left:10px;top:60px;z-index:9;width:min(900px,calc(100% - 20px));height:620px;padding:10px;display:flex;flex-direction:column;gap:8px;overflow:hidden}#vTestigos[hidden]{display:none}
#vTestigos .cab{display:flex;gap:8px}#vTestigos .cab input{flex:1;min-width:0;font-size:16px;padding:7px 11px;border-radius:8px;border:1px solid var(--borde);background:rgba(255,255,255,.07)}#vTestigos .cab button{width:40px;padding:0;font-size:19px}
#vTestigos .cuerpo{overflow-y:auto;min-height:0;flex:1;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#4a5568 transparent}#vTestigos h4{margin:12px 0 2px;font-size:16px;display:flex;align-items:center;gap:8px}#vTestigos h4:first-child{margin-top:0}#vTestigos h4 i{width:13px;height:13px;border-radius:50%;flex:none}#vTestigos .nota{margin:0 0 7px;color:var(--suave);font-size:13px}
#vTestigos .rejilla{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px}#vTestigos .rejilla button{display:flex;flex-direction:column;align-items:center;gap:5px;padding:7px 5px;min-width:0}#vTestigos .rejilla canvas{width:62px;height:62px}#vTestigos .rejilla span{font-size:12px;line-height:1.2;font-weight:600;overflow-wrap:anywhere}
#vTestigos .ficha{display:grid;grid-template-columns:200px minmax(0,1fr);gap:6px 20px}#vTestigos .ficha .nav{grid-column:1/-1;display:flex;gap:6px}#vTestigos .ficha .nav i{flex:1}#vTestigos .ficha>canvas{width:200px;height:200px}#vTestigos .ficha h3{margin:0 0 6px;font-size:20px}#vTestigos dl{margin:0}#vTestigos dt{font-weight:700;margin-top:9px;font-size:14px}#vTestigos dd{margin:1px 0 0;font-size:15.5px;line-height:1.4}#vTestigos .casos{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}#vTestigos .casos button{background:var(--marca);border-color:var(--marca);color:#fff;font-weight:650;padding:9px 13px}#vTestigos .aviso{color:var(--suave);font-size:12.5px;margin:12px 0 0}
#tarjetaTestigo{position:absolute;left:10px;z-index:5;width:min(430px,calc(100% - 20px));padding:10px 12px;display:grid;grid-template-columns:64px minmax(0,1fr);gap:4px 12px}#tarjetaTestigo[hidden]{display:none}#tarjetaTestigo canvas{width:64px;height:64px;grid-row:1/3}#tarjetaTestigo b{font-size:16px;line-height:1.22;padding-right:26px}#tarjetaTestigo p{margin:0;font-size:14px;line-height:1.36}#tarjetaTestigo .bot{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;margin-top:5px}#tarjetaTestigo .x{position:absolute;right:6px;top:6px;width:28px;height:28px;padding:0}
@media(max-width:760px){#bTestigos{order:4}#vTestigos{padding:8px}#vTestigos .rejilla{grid-template-columns:repeat(3,minmax(0,1fr))}#vTestigos .ficha{grid-template-columns:minmax(0,1fr)}#vTestigos .ficha>canvas{width:130px;height:130px;margin:auto}#tarjetaTestigo{grid-template-columns:46px minmax(0,1fr);padding:8px 9px}#tarjetaTestigo canvas{width:46px;height:46px}#tarjetaTestigo b{font-size:14px}#tarjetaTestigo p{font-size:13px}}`;
const PUNTO = { rojo: '#ff4336', amarillo: '#ffb300', informa: 'linear-gradient(90deg,#2bd45a 50%,#4a9bff 50%)' };
export function creaMenuTestigos(c) {
  { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }
  const V = c.caja, J = document.createElement('div'); J.id = 'tarjetaTestigo'; J.className = 'caja'; J.hidden = true; V.after(J); let q = '', cod = null, montado = false, act = null, sitio = null;
  const el = s => V.querySelector(s), orden = COLORES.flatMap(f => lista(f.id).map(t => t.clave));
  function monta() {
    montado = true; V.innerHTML = '<div class="cab"><input type="search" placeholder="Busca: temperatura, tortuga, volante…" aria-label="Buscar una luz del cuadro"><button title="Cerrar">×</button></div><div class="cuerpo"></div>';
    el('input').oninput = e => { q = e.target.value; cod = null; pinta(); }; el('.cab button').onclick = cierra; V.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') cierra(); });
    el('.cuerpo').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) ficha(b.dataset.k); else if (b.dataset.n) { const i = orden.indexOf(cod) + +b.dataset.n; if (+b.dataset.n) ficha(orden[i]); else { cod = null; pinta(); } } else if (b.dataset.id) ejemplo(cod, b.dataset.id); };
  }
  const reja = l => { const r = document.createElement('div'); r.className = 'rejilla'; for (const t of l) { const b = document.createElement('button'); b.dataset.k = t.clave; b.append(dibujoTestigo(t.clave, 124)); b.insertAdjacentHTML('beforeend', `<span>${html(t.nombre)}</span>`); r.append(b); } return r; };
  function pinta() {
    const C = el('.cuerpo'); C.textContent = ''; C.scrollTop = 0; if (cod) return pintaFicha(C);
    if (q.trim()) { const l = busca(q); if (l.length) C.append(reja(l)); else C.innerHTML = '<p class="nota">Ninguna luz con esas palabras. Prueba con lo que ves dibujado: «volante», «gota», «rueda».</p>'; return; }
    for (const f of COLORES) { C.insertAdjacentHTML('beforeend', `<h4><i style="background:${PUNTO[f.id]}"></i>${f.nombre}: ${f.lema.toLowerCase()}</h4><p class="nota">${html(f.nota)}</p>`); C.append(reja(lista(f.id))); }
  }
  const nombreEsc = id => { const e = c.trae(id); return e ? e.titulo : id; };
  function pintaFicha(C) {
    const t = TESTIGO[cod], d = DATOS[cod], i = orden.indexOf(cod), f = COLORES.find(x => x.id === familia(t.color)), cs = escenasDe(cod); C.innerHTML = `<div class="ficha"><div class="nav"><button data-n="0">‹ Todas</button><i></i><button data-n="-1"${i > 0 ? '' : ' disabled'}>‹ Anterior</button><button data-n="1"${i < orden.length - 1 ? '' : ' disabled'}>Siguiente ›</button></div><div class="txt"><h3>${html(t.nombre)}</h3><dl><dt>Qué significa</dt><dd>${html(d.que)}</dd><dt>Qué haces ahora mismo</dt><dd>${html(d.haz)}</dd><dt>¿Puedes seguir?</dt><dd>${html(d.seguir)}</dd><dt>Si no haces caso</dt><dd>${html(d.si)}</dd></dl><div class="casos">${cs.map(id => `<button data-id="${id}">${cs.length > 1 ? 'Míralo: ' + html(nombreEsc(id)) : 'Míralo en el coche'}</button>`).join('')}</div><p class="aviso">Luces ${f.nombre.toLowerCase()}: ${f.lema.toLowerCase()}. El dibujo y el color pueden cambiar de un coche a otro: manda el manual del tuyo. Pendiente de revisar por un profesor de autoescuela y por un mecánico.</p></div></div>`;
    C.firstChild.insertBefore(dibujoTestigo(cod, 400), C.querySelector('.txt'));
  }
  function ficha(k) { if (!TESTIGO[k]) return; cod = k; pinta(); }
  function abre(k) { if (!montado) monta(); cod = k && TESTIGO[k] ? k : null; const y = Math.round(c.barra() + 8); V.style.top = y + 'px'; V.style.maxHeight = Math.max(200, innerHeight - y - 10) + 'px'; V.hidden = false; pinta(); if (!k && matchMedia('(pointer: fine)').matches) el('input').focus(); }
  function cierra() { V.hidden = true; }
  function ejemplo(k, id) { if (!TESTIGO[k]) return; const l = escenasDe(k), uno = id && l.includes(id) ? id : l[0]; if (!act) sitio = c.guarda ? c.guarda() : null; act = { cod: k, id: uno }; cierra(); if (c.E.esc && c.E.esc.id === uno) tarjeta(); else c.abreEscena(uno, true); return true; }
  function tarjeta() {
    J.hidden = !act; if (!act) return; const k = act.cod, i = orden.indexOf(k), t = TESTIGO[k], d = DATOS[k];
    J.innerHTML = `<button class="x" title="Quitar esta tarjeta">×</button><b>${html(t.nombre)}</b><p>${html(d.haz)}</p><div class="bot">${sitio && sitio.id !== act.id ? '<button data-v="1">‹ Volver</button>' : ''}<button data-p="-1" title="La luz anterior"${i > 0 ? '' : ' disabled'}>‹</button><button data-p="1" title="La luz siguiente"${i < orden.length - 1 ? '' : ' disabled'}>›</button><button data-f="1">Ficha</button><button data-t="1">Todas</button></div>`; J.insertBefore(dibujoTestigo(k, 128), J.querySelector('b')); J.style.top = Math.round(c.barra() + 8) + 'px';
    J.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.className === 'x') { act = null; J.hidden = true; } else if (b.dataset.v) vuelve(); else if (b.dataset.p) pasa(+b.dataset.p); else abre(b.dataset.f ? k : null); };
  }
  function vuelve() { const s = sitio; act = sitio = null; J.hidden = true; if (s) c.vuelve(s); }
  function pasa(d) { const k = act ? act.cod : (c.E.esc && c.E.esc.testigo) || orden[0], n = orden[orden.indexOf(k) + d]; if (n) ejemplo(n); }
  function cambia(esc) { if (act && esc && esc.id !== act.id) { act = null; sitio = null; } tarjeta(); }      // se ha abierto otra escena: la tarjeta se va
  c.boton.onclick = () => { if (V.hidden) abre(); else cierra(); };
  addEventListener('pointerdown', e => { if (!V.hidden && !V.contains(e.target) && !c.boton.contains(e.target)) cierra(); }); addEventListener('resize', () => { if (!J.hidden) J.style.top = Math.round(c.barra() + 8) + 'px'; });
  return { abre, cierra, ficha: abre, ejemplo, pasa, vuelve, cambia, orden, actual: () => (act ? act.cod : (c.E.esc && c.E.esc.testigo && TESTIGO[c.E.esc.testigo] && c.E.esc.testigo) || ''), volver: () => !!(act && sitio && sitio.id !== act.id) };
}
