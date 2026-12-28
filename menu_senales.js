// menu_senales.js — el botón «Señales»: todas las señales por familias, con su dibujo y un buscador; al elegir una, su nombre oficial, qué significa y sus casos.
//   creaMenuSenales(c) → { abre(cod?), cierra(), dibujo(cod, px), datos }
// c: { caja, boton, ESCENAS, E, trae(id), abreEscena(id), enEscena() → códigos de las que hay en la calle, guarda() y vuelve(sitio): dónde se estaba, barra() (dónde acaba la barra de arriba), clase, fav: { es(id), pon(id) } }
// Para el mando del móvil (visor.senales):  familias → [{ i, nombre, n, muestra }]   lista(i o 'texto') → [{ cod, nombre }]   ficha(cod) → promesa { cod, nombre, familia, texto, casos: [{ id, titulo }] }
//   ejemplo(cod) → pone su ejemplo y la tarjeta que lo explica;  enEscena() → [{ cod, nombre }] las que hay en la escena abierta
//   abre(id) → pone ese caso en la pantalla;  los dibujos se pintan en el propio móvil con lienzo(cod, px) de senales.js.
import { CAT, FAMILIAS, lienzo, textos, datos, placasDe } from './senales.js?v=03a4bb36e0';
import { casosDe, ponDefinicion, corta } from './escenas_senales.js?v=03a4bb36e0';
const CORTAS = ['Peligro', 'Prioridad', 'Prohibido entrar', 'Límites de paso', 'Otras prohibiciones', 'Obligación', 'Fin de prohibición', 'Indicaciones generales', 'Carriles', 'Servicios', 'Preseñalización', 'Dirección', 'Nombre de la carretera', 'Localización', 'Confirmación', 'En poblado', 'Paneles', 'Otras señales'];
const MUESTRA = ['P-13a', 'R-1', 'R-101', 'R-205', 'R-301', 'R-400a', 'R-500', 'S-13', 'S-52', 'S-105', 'S-200', 'S-310', 'S-410', 'S-500', 'S-600', 'S-720', 'S-860', 'S-960'];
const llano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), html = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const codigos = Object.keys(CAT), deFam = i => codigos.filter(c => CAT[c][2] === i), verCod = c => c.replace('-excepto', ' excepto');
const muestra = i => (CAT[MUESTRA[i]] && CAT[MUESTRA[i]][2] === i ? MUESTRA[i] : deFam(i)[0]);
// «r205», «R 205» y «R-205» encuentran lo mismo. Con palabras busca en el nombre y, si ya ha llegado, en la definición; primero salen los que lo llevan en el nombre.
function busca(q, T) {
  const p = llano(q).trim(); if (!p) return []; const c = p.replace(/[\s-]/g, ''), pal = p.split(/\s+/), l = [];
  for (const k of codigos) { const kk = llano(k).replace(/-/g, ''), n = llano(CAT[k][3]), d = T ? llano(T[k] || '') : ''; let r = kk === c ? 0 : /^[prs]\d/.test(c) && kk.startsWith(c) ? 1 : pal.every(w => n.includes(w)) ? 2 : p.length > 3 && pal.every(w => (n + ' ' + d).includes(w)) ? 3 : 9; if (r < 9) l.push([r, k]); }
  return l.sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
const CSS = `
#vSenales { position: absolute; left: 10px; top: 60px; z-index: 9; width: min(900px, calc(100% - 20px)); height: 620px; padding: 10px; display: grid; grid-template: auto minmax(0, 1fr) / 206px minmax(0, 1fr); gap: 8px 10px; overflow: hidden; }
#vSenales .cab { grid-column: 1 / -1; display: flex; gap: 8px; align-items: center; } #vSenales .cab input { flex: 1; min-width: 0; font-size: 16px; padding: 7px 11px; border-radius: 8px; border: 1px solid var(--borde); background: rgba(255, 255, 255, .07); }
#vSenales .cab small { color: var(--suave); white-space: nowrap; } #vSenales .cab button { width: 38px; height: 36px; padding: 0; font-size: 19px; line-height: 1; }
#vSenales .fams, #vSenales .cuerpo { overflow-y: auto; min-height: 0; overscroll-behavior: contain; } #vSenales .fams { display: flex; flex-direction: column; gap: 3px; }
#vSenales .fams button { display: flex; align-items: center; gap: 8px; text-align: left; padding: 4px 8px 4px 5px; font-weight: 600; flex: none; line-height: 1.15; } #vSenales .fams span { flex: 1; min-width: 0; } #vSenales .fams small { font-weight: 400; color: var(--suave); } #vSenales .fams .on small { color: #e3eeff; }
#vSenales .dib, #vSenales .fams .dib { display: block; flex: none; } #vSenales .fams .dib { width: 32px; height: 28px; } .dib canvas { width: 100%; height: 100%; object-fit: contain; display: block; } #vSenales .fams, #vSenales .cuerpo { scrollbar-width: thin; scrollbar-color: #4a5568 transparent; }
#vSenales .rejilla { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 6px; align-content: start; } #vSenales .rejilla button { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 8px 5px 6px; min-width: 0; min-height: 124px; }
#vSenales .rejilla .dib { width: 100%; height: 66px; } #vSenales .rejilla b { font-size: 12.5px; } #vSenales .rejilla span { font-size: 11.5px; line-height: 1.18; color: var(--suave); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
#vSenales .rejilla .on span { color: #e3eeff; } #vSenales .nada { color: var(--suave); padding: 14px 6px; }
#vSenales .ficha { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 4px 18px; align-content: start; } #vSenales .ficha .nav { grid-column: 1 / -1; display: flex; gap: 6px; margin-bottom: 6px; } #vSenales .ficha .nav button { min-height: 34px; } #vSenales .ficha .nav i { flex: 1; }
#vSenales .ficha > .dib { width: 220px; height: 220px; align-self: start; } #vSenales .ficha h3 { margin: 0 0 2px; font-size: 19px; line-height: 1.2; } #vSenales .ficha .fam { color: var(--suave); font-size: 12.5px; } #vSenales .ficha p { margin: 10px 0 12px; font-size: 15px; line-height: 1.42; }
#vSenales .casos { display: flex; flex-direction: column; gap: 5px; } #vSenales .casos h4 { margin: 2px 0; font-size: 13px; color: var(--suave); font-weight: 600; } #vSenales .caso { display: flex; gap: 4px; } #vSenales .caso > button:first-child { flex: 1; text-align: left; padding: 9px 11px; font-weight: 600; } #vSenales .caso > button:first-child small { display: block; font-weight: 400; color: var(--suave); margin-top: 1px; }
#vSenales .caso.propio > button:first-child { background: var(--marca); border-color: var(--marca); color: #fff; } #vSenales .caso.propio > button:first-child small { color: #e3eeff; } #vSenales .caso .mini { width: 38px; padding: 0; font-size: 17px; color: var(--suave); } #vSenales .caso .mini.si { color: #ffd34d; }
#bEscena .dib { width: 44px; height: 38px; display: block; flex: none; }
#senalGrande { position: absolute; left: 10px; z-index: 4; padding: 8px; background: rgba(18, 22, 30, .62); display: flex; flex-direction: column; align-items: center; gap: 3px; border-radius: 11px; } #senalGrande .dib { width: 118px; height: 118px; display: block; } #senalGrande .dib.pan { height: 44px; } #senalGrande b { font-size: 12.5px; }
#tarjetaSenal { position: absolute; left: 152px; z-index: 5; width: min(430px, calc(100% - 162px)); padding: 10px 12px; } #tarjetaSenal b { display: block; font-size: 15.5px; line-height: 1.22; padding-right: 30px; } #tarjetaSenal p { margin: 5px 0 9px; font-size: 14px; line-height: 1.38; } #tarjetaSenal .bot { display: flex; flex-wrap: wrap; gap: 6px; } #tarjetaSenal .bot button { min-height: 34px; } #tarjetaSenal .bot .vol { background: var(--marca); border-color: var(--marca); color: #fff; font-weight: 600; } #tarjetaSenal .x { position: absolute; right: 7px; top: 7px; width: 30px; height: 30px; padding: 0; font-size: 18px; line-height: 1; }
@media (max-width: 1023px) and (max-height: 480px) { #tarjetaSenal { left: 104px; width: min(300px, 44%); padding: 7px 9px; } #tarjetaSenal p { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; font-size: 13px; margin: 3px 0 6px; } }
@media (max-width: 760px) { #tarjetaSenal { left: 102px; width: calc(100% - 112px); padding: 8px 9px; } #tarjetaSenal b { font-size: 14px; } #tarjetaSenal p { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; font-size: 13px; margin: 4px 0 7px; } #tarjetaSenal .bot { gap: 5px; } #tarjetaSenal .bot button { min-height: 40px; padding: 4px 9px; } }
@media (max-width: 760px), (max-height: 480px) { #senalGrande { padding: 5px; } #senalGrande .dib { width: 72px; height: 72px; } #senalGrande .dib.pan { height: 30px; } #senalGrande b { font-size: 11.5px; } }
@media (pointer: coarse) { #vSenales .fams button { min-height: 42px; } #vSenales .cab button { width: 44px; height: 42px; } #vSenales .ficha .nav button { min-height: 42px; } #vSenales .caso .mini { width: 44px; } }
@media (max-width: 760px) { #bSenales { order: 4; } #arriba #bClase, #arriba #bLetra, #arriba #bMovil { order: 5; } #vSenales { grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); gap: 7px; padding: 8px; } #vSenales .fams { flex-direction: row; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; } #vSenales .fams button { flex-direction: column; gap: 2px; width: 88px; padding: 5px 4px; text-align: center; font-size: 12px; } #vSenales .fams small { display: none; }
  #vSenales .cab small { display: none; } #vSenales .rejilla { grid-template-columns: repeat(3, minmax(0, 1fr)); } #vSenales.enFicha .fams { display: none; } #vSenales .ficha { grid-template-columns: minmax(0, 1fr); } #vSenales .ficha > .dib { width: 100%; height: 170px; } #vSenales .ficha .nav { position: sticky; top: 0; background: #161b26; z-index: 1; padding-bottom: 4px; } }
@media (max-width: 1023px) and (max-height: 480px) { #vSenales { grid-template-columns: 170px minmax(0, 1fr); } #vSenales .ficha { grid-template-columns: 150px minmax(0, 1fr); } #vSenales .ficha > .dib { width: 150px; height: 130px; } }
`;
export function creaMenuSenales(c) {
  { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }
  const V = c.caja; let fam = 0, q = '', cod = null, T = null, montado = false; textos().then(t => { T = t; if (cod && !V.hidden) pinta(); }).catch(() => {});
  const dibujo = (k, px, op) => { const d = document.createElement('span'); d.className = 'dib'; d.append(lienzo(k, px * Math.min(2, devicePixelRatio || 1), op)); return d; };
  const tarde = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { tarde.unobserve(e.target); const k = e.target.dataset.c; e.target.replaceWith(dibujo(k, 92)); } }, { rootMargin: '300px' });      // los dibujos se pintan según van asomando
  const enCalle = () => (c.enEscena ? c.enEscena() : []).filter(k => CAT[k]), lista = () => (q.trim() ? busca(q, T) : fam < 0 ? enCalle() : deFam(fam));
  const casos = k => casosDe(k).map(x => { const e = c.trae(x.id); return e && { id: x.id, titulo: e.titulo, corto: e.corto, propio: x.propio, variantes: e.variantes.length }; }).filter(Boolean);
  const ficha = k => { const d = datos(k); return textos().then(t => ({ cod: k, nombre: d.nombre, familia: d.familia, texto: t[k] || '', casos: casos(k) })); };
  const el = s => V.querySelector(s);
  function monta() {
    montado = true; V.innerHTML = '<div class="cab"><input type="search" placeholder="Busca: R-205, altura, ceda…" aria-label="Buscar una señal"><small></small><button title="Cerrar">×</button></div><div class="fams"></div><div class="cuerpo"></div>';
    { const b = document.createElement('button'); b.dataset.i = -1; b.title = 'Las señales que hay en la escena abierta'; b.innerHTML = '<span>En esta escena</span><small></small>'; b.onclick = () => { fam = -1; q = el('input').value = ''; cod = null; pinta(); }; el('.fams').append(b); }
    FAMILIAS.forEach((f, i) => { const b = document.createElement('button'); b.dataset.i = i; b.title = f[0] + f.slice(1).toLowerCase(); b.append(dibujo(muestra(i), 32)); b.insertAdjacentHTML('beforeend', `<span>${CORTAS[i]}</span><small>${deFam(i).length}</small>`); b.onclick = () => { fam = i; q = el('input').value = ''; cod = null; pinta(); }; el('.fams').append(b); });
    el('input').oninput = e => { q = e.target.value; cod = null; pinta(); }; el('.cab button').onclick = cierra;
    V.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') cierra(); else if (e.key === 'Enter' && e.target.matches('input') && lista().length) ejemplo(lista()[0]); });
  }
  function pinta() {
    const C = el('.cuerpo'), l = lista(); V.classList.toggle('enFicha', !!cod); V.querySelectorAll('.fams button').forEach(b => b.classList.toggle('on', !q.trim() && +b.dataset.i === fam)); el('.cab small').textContent = `${l.length} de ${codigos.length}`; C.scrollTop = 0;
    if (cod) return pintaFicha(C, l);
    C.innerHTML = l.length ? '<div class="rejilla"></div>' : '<p class="nada">Ninguna señal con esas palabras. Prueba con el código (R-205) o con otra palabra.</p>'; if (!l.length) return;
    const act = c.E.esc && c.E.esc.senal, R = C.firstChild; R.innerHTML = l.map(k => `<button data-k="${k}" title="${html(CAT[k][3])}"${k === act ? ' class="on"' : ''}><span class="dib" data-c="${k}"></span><b>${verCod(k)}</b><span>${html(CAT[k][3])}</span></button>`).join('');
    R.querySelectorAll('.dib').forEach(d => tarde.observe(d)); R.onclick = e => { const b = e.target.closest('button'); if (b) ejemplo(b.dataset.k); };      // al pinchar una señal se ve su ejemplo; la ficha entera, en la tarjeta
  }
  function pintaFicha(C, l) {
    if (!l.includes(cod)) { fam = CAT[cod][2]; q = el('input').value = ''; l = lista(); V.querySelectorAll('.fams button').forEach(b => b.classList.toggle('on', +b.dataset.i === fam)); }
    const d = datos(cod), i = l.indexOf(cod), cs = casos(cod), ver = n => (n > 1 ? 'Bien y mal' : 'Un caso');
    C.innerHTML = `<div class="ficha"><div class="nav"><button data-n="0">‹ Todas</button><i></i><button data-n="-1"${i > 0 ? '' : ' disabled'}>‹ Anterior</button><button data-n="1"${i < l.length - 1 ? '' : ' disabled'}>Siguiente ›</button></div><div class="txt"><h3>${verCod(cod)}. ${html(d.nombre)}</h3><div class="fam">${html(d.familia[0] + d.familia.slice(1).toLowerCase())}</div><p>${T ? html(T[cod] || '') : 'Cargando…'}</p>
      <div class="casos"><h4>Míralo en la calle</h4>${cs.map((x, j) => `${j && !x.propio && cs[j - 1].propio ? '<h4>Más casos sobre esto</h4>' : ''}<div class="caso${j ? '' : ' propio'}"><button data-id="${x.id}">${x.propio ? 'Ver el caso' : html(x.titulo)}<small>${ver(x.variantes)}</small></button><button class="mini${c.clase.tiene(x.id) ? ' si' : ''}" data-cl="${x.id}" title="Añadir a mi clase o quitarla">${c.clase.tiene(x.id) ? '✓' : '+'}</button><button class="mini${c.fav.es(x.id) ? ' si' : ''}" data-fv="${x.id}" title="Favorito">${c.fav.es(x.id) ? '★' : '☆'}</button></div>`).join('')}</div></div></div>`;
    const F = C.firstChild; F.insertBefore(dibujo(cod, 220), F.querySelector('.txt'));
    if (d.imagenes > 1) { const m = document.createElement('div'); m.className = 'fam'; m.textContent = `El catálogo trae ${d.imagenes} dibujos de esta señal; aquí se ve el primero.`; F.querySelector('.txt').insertBefore(m, F.querySelector('p')); }
    F.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n) { cod = +b.dataset.n ? l[i + +b.dataset.n] : null; const k = d.cod; pinta(); if (!cod) { const s = V.querySelector(`[data-k="${k}"]`); if (s) s.scrollIntoView({ block: 'center' }); } } else if (b.dataset.id) { cierra(); c.abreEscena(b.dataset.id); } else if (b.dataset.cl) { c.clase.pon(b.dataset.cl); pinta(); } else if (b.dataset.fv) { c.fav.pon(b.dataset.fv); pinta(); } };
  }
  function abre(k) {      // k: abrir ya la ficha de esa señal
    if (!montado) monta(); if (k && CAT[k]) cod = k; { const n = enCalle(), b = el('.fams button'); b.hidden = !n.length; if (!n.length && fam < 0) fam = 0; b.querySelector('small').textContent = n.length; const d = b.querySelector('.dib'); if (d) d.remove(); if (n.length) b.prepend(dibujo(n[0], 32)); } const y = Math.round(c.barra() + 8); V.style.top = y + 'px'; V.style.maxHeight = Math.max(200, innerHeight - y - 10) + 'px'; V.hidden = false; pinta(); const on = el('.fams .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (!k && matchMedia('(pointer: fine)').matches) el('input').focus();
  }
  function cierra() { V.hidden = true; }
  c.boton.onclick = () => { if (V.hidden) abre(c.E.esc && c.E.esc.senal); else cierra(); };
  addEventListener('pointerdown', e => { if (!V.hidden && !V.contains(e.target) && !c.boton.contains(e.target)) cierra(); });
  // ---- El ejemplo: la señal en la calle, con una tarjeta que dice qué significa y deja volver a donde se estaba ----
  const J = document.createElement('div'); J.id = 'tarjetaSenal'; J.className = 'caja'; J.hidden = true; V.after(J); let act = null, sitio = null;
  function ejemplo(k) {
    const cs = casos(k); if (!cs.length || (c.E.esc && c.E.esc.senal === k && act && act.cod === k)) return abre(k);      // ya se está viendo: su ficha entera
    const ya = c.E.esc && c.E.esc.id, uno = (c.E.esc && c.E.esc.senal === k ? cs[0] : cs.find(x => x.id !== ya)) || cs[0];      // algunas señales se explican en escenas normales: si es justo la que está abierta, otra; y si no hay otra, solo la tarjeta
    if (!act || act.id !== ya) sitio = c.guarda ? c.guarda() : null;      // al pasar de una señal a otra se guarda el sitio del que se salió la primera vez
    const L = lista(); act = { cod: k, id: uno.id, l: L.includes(k) ? L.slice() : deFam(CAT[k][2]) }; cierra(); cod = null; if (!L.includes(k)) { fam = CAT[k][2]; q = ''; if (montado) el('input').value = ''; }
    puesta = ''; if (uno.id === ya) grande(c.E.esc); else c.abreEscena(uno.id, true); return true;
  }
  function tarjeta(esc) {
    J.hidden = !(act && esc && act.id === esc.id); if (J.hidden) { act = null; return; } const k = act.cod, i = act.l.indexOf(k), n = casos(k).length;
    J.innerHTML = `<button class="x" title="Quitar esta tarjeta">×</button><b>${verCod(k)}. ${html(datos(k).nombre)}</b><p>${T ? html(corta(T[k]) || '') : ''}</p><div class="bot">${sitio && sitio.id !== act.id ? '<button class="vol" title="Volver a la escena en la que estabas">‹ Volver</button>' : ''}<button data-n="-1" title="La señal anterior"${i > 0 ? '' : ' disabled'}>‹</button><button data-n="1" title="La señal siguiente"${i < act.l.length - 1 ? '' : ' disabled'}>›</button><button data-f="1">${n > 1 ? 'Más casos' : 'Ficha'}</button><button data-m="1">Todas</button></div>`;
    J.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.className === 'x') { J.hidden = true; act = null; } else if (b.className === 'vol') { const s = sitio; act = sitio = null; c.vuelve(s); } else if (b.dataset.n) ejemplo(act.l[i + +b.dataset.n]); else if (b.dataset.f) abre(k); else { cod = null; abre(); const s = V.querySelector(`[data-k="${k}"]`); if (s) s.scrollIntoView({ block: 'center' }); } };
  }
  textos().then(() => { if (act) tarjeta(c.E.esc); }).catch(() => {});
  // Mientras hay un caso de señal abierto, la señal se ve también en grande en una esquina (en la calle, de lejos, es pequeña). Al pulsarla sale su ficha.
  const G = document.createElement('button'); G.id = 'senalGrande'; G.className = 'caja'; G.hidden = true; G.title = 'Qué significa esta señal'; V.after(G); G.onclick = () => abre(c.E.esc.senal || (act && act.cod)); var puesta = '';
  function coloca() { if (!G.hidden) J.style.top = G.style.top = Math.round(c.barra() + 8) + 'px'; }
  addEventListener('resize', coloca);
  const placas = esc => [...((esc.via && esc.via.senales) || []), ...(esc.senales || [])].map(s => placasDe(s)).find(p => p.some(q => q.tipo === esc.senal)) || [{ tipo: esc.senal }];
  const icono = esc => { const q = placas(esc).find(x => x.tipo === esc.senal); return dibujo(q.tipo, 44, q); };
  function grande(esc) {
    tarjeta(esc); const k = esc && (esc.senal || (act && act.cod)); G.hidden = !k; if (!k) { puesta = ''; return; } coloca(); if (puesta === esc.id + k) return; puesta = esc.id + k; G.textContent = '';
    (esc.senal ? placas(esc) : [{ tipo: k }]).slice(0, 2).forEach((q, i) => { const d = dibujo(q.tipo, i ? 100 : 118, { texto: q.texto, obra: q.obra, letrero: q.letrero }); if (i) d.classList.add('pan'); G.append(d); }); const b = document.createElement('b'); b.textContent = verCod(k); G.append(b);
  }
  return { abre, cierra, dibujo, grande, icono, ejemplo, datos: { ejemplo, enEscena: () => enCalle().map(k => ({ cod: k, nombre: CAT[k][3] })), get familias() { return FAMILIAS.map((f, i) => ({ i, nombre: CORTAS[i], n: deFam(i).length, muestra: muestra(i) })); }, lista: x => (typeof x === 'number' ? deFam(x) : busca(x, T)).map(k => ({ cod: k, nombre: CAT[k][3] })), ficha, nombre: k => (CAT[k] ? CAT[k][3] : ''), abre: id => { if (!c.trae(id)) return false; cierra(); c.abreEscena(id); return true; } } };
}
// Las escenas «de paso» llevan la definición oficial: llega un poco después.
let TX = null; textos().then(t => { TX = t; }).catch(() => {});
export const completa = (e, luego) => { if (TX) return ponDefinicion(e, TX); textos().then(t => { ponDefinicion(e, t); luego(e); }).catch(() => {}); return e; };
