// menu_pc.js — la pantalla del ordenador, ordenada como el mando del móvil: ☰ abajo a la izquierda, Escenas abajo a la derecha, la bola arriba a la derecha y los mismos botones de tiempo.
// Las bandejas son las del propio mando (marco.js). El panel de siempre sigue entero, plegado, detrás de la flecha de la derecha.
const ESTILO = `
body.menuPC { --marca: #ffb224; --fondo: rgba(27, 31, 35, .92); --borde: rgba(214, 222, 228, .22); --txt: #e9eef2; --suave: #9aa7b1; }
body.menuPC button { border-radius: 10px; } body.menuPC button.on { background: rgba(58, 46, 22, .96); border-color: var(--marca); color: var(--marca); } body.menuPC #cMom { color: #14171a; } body.menuPC .caja { border-radius: 14px; }
body.menuPC #arriba .var.ok.on { background: rgba(24, 62, 40, .96); border-color: #4fd08a; color: #7be3a1; } body.menuPC #arriba .var.mal.on { background: rgba(74, 28, 26, .96); border-color: #ff6363; color: #ff9c92; } body.menuPC #bMovil.on { background: rgba(20, 58, 57, .96); border-color: #3fd6d0; color: #3fd6d0; }
body.menuPC #arriba button { min-height: 40px; padding: 5px 12px; } body.menuPC #bEscena svg { color: var(--marca); } body.menuPC #arriba, body.menuPC:has(#panel.cerrado) #arriba { max-width: calc(100% - 190px); } body.menuPC:has(#panel:not(.cerrado)) #arriba { max-width: calc(100% - 520px); }
body.menuPC:has(#panel.cerrado) :is(#bSenales, #bTaller, #bTestigos, #bClase, #bSala, #bLetra) { display: none; }
body.menuPC #abajo, body.menuPC #panel.cerrado ~ #abajo { left: 88px; right: 88px; bottom: 14px; } body.menuPC #panel:not(.cerrado) ~ #abajo { right: 420px; } body.menuPC #panel { bottom: 90px; }
body.menuPC:has(#panel.cerrado) #tiempo2:not(:has(#bRegla.on)) { display: none; } body.menuPC:has(#panel.cerrado) #tiempo2 > :not(#bRegla):not(#reglaOps):not(#bReglaQ) { display: none; }
body.menuPC #tiempo button, body.menuPC #tiempo select { min-width: 46px; min-height: 42px; padding: 4px 8px; background: #23282d; border-radius: 10px; font-size: 16px; } body.menuPC #tiempo button svg, .mPC svg { width: 21px; height: 21px; display: block; margin: auto; } body.menuPC #tiempo button:hover, .mPC:hover { background: #343b42 !important; }
body.menuPC #tiempo > * { order: 5; } body.menuPC #tiempo > :is(#bIni, #bAtr, #bAtrF, #bPlay) { order: 1; } body.menuPC #pista { order: 2; } body.menuPC #reloj { order: 3; min-width: 104px; text-align: center; } body.menuPC #tiempo > :is(#bDelF, #bDel) { order: 4; }
#filaR { display: contents; } body.menuPC #filaR { display: flex; align-items: center; gap: 6px; margin-bottom: 7px; } body.menuPC #rotulo { flex: 1; margin: 0 8px; text-align: center; }
.mPC { display: none; } body.menuPC .mPC:not([hidden]) { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; min-width: 96px; min-height: 42px; padding: 3px 10px; font-size: 12px; line-height: 1.1; font-weight: 600; background: #23282d; border: 1px solid var(--borde); border-radius: 10px; white-space: nowrap; }
body.menuPC .mPC[data-m=qMom] { background: var(--marca); color: #14171a; } body.menuPC .mPC[data-m=qMom]:hover { background: #ffc452 !important; } body.menuPC .mPC[data-m=tVar] { min-width: 76px; font-size: 15px; } .mPC.bien { color: #4fd08a; border-color: #4fd08a !important; } .mPC.mal { color: #ff8a80; border-color: #ff6363 !important; }
body.menuPC.clase .mPC:is([data-m=qMom], [data-m=qEsc]) { display: none; } body.vis #marcoMando, body.proy #marcoMando { visibility: hidden; } body.conMando #marcoMando { visibility: visible; }
`;
export function creaMenuPC({ marco }) {
  const $ = s => document.querySelector(s), st = document.createElement('style'); st.textContent = ESTILO; document.head.appendChild(st);
  const D = () => { const f = marco.marco(); return f && marco.modo === 'menu' ? f.contentWindow : null; };
  const r = $('#rotulo'), fila = document.createElement('div'); fila.id = 'filaR'; r.before(fila);
  // Los mismos botones que tiene el mando a los lados del plano: se copian de él y, al pulsarlos, se pulsan en él.
  const B = {}; for (const m of ['qMom', 'qVista', 'qEsc', 'tVar']) { const b = B[m] = document.createElement('button'); b.className = 'mPC'; b.dataset.m = m; b.hidden = true; b.onclick = () => { const w = D(); if (w) w.document.getElementById(m).click(); }; }
  B.qMom.title = 'Reproduce hasta el próximo momento y se para (tecla AvPág)'; B.qVista.title = 'Cambiar de vista. Todas están en ☰ › Vista'; B.qEsc.title = 'Siguiente escena'; B.tVar.title = 'Cambiar entre bien y mal';
  fila.append(B.qMom, r, B.qVista, B.qEsc); $('#tiempo').appendChild(B.tVar);
  let icos = false; setInterval(() => {
    const w = D(), d = w && w.__mando && w.document; if (!d) return;
    if (!icos) { icos = true; for (const [a, b] of [['bIni', 'tIni'], ['bAtr', 'tAtr5'], ['bAtrF', 'tAtr'], ['bDelF', 'tDel'], ['bDel', 'tDel5']]) { const h = d.getElementById(b).innerHTML; if (h) $('#' + a).innerHTML = h; } }
    for (const m in B) { const o = d.getElementById(m), b = B[m], h = o.innerHTML; if (b.h !== h) { b.h = h; b.innerHTML = h; } if (b.hidden !== o.hidden) b.hidden = o.hidden; const c = 'mPC' + (o.classList.contains('bien') ? ' bien' : o.classList.contains('mal') ? ' mal' : ''); if (b.className !== c) b.className = c; }
  }, 150);
  // El panel de siempre empieza plegado; si alguien lo abre, se recuerda.
  const P = $('#pliega'), abierto = () => !$('#panel').classList.contains('cerrado'); P.title = 'Todos los ajustes en una columna'; let ya = false;
  P.addEventListener('click', () => { try { localStorage.setItem('autoescuela-panel', abierto() ? '1' : ''); } catch (e) { /* no se guarda */ } });
  const alPoner = () => { if (ya || marco.modo !== 'menu') return; ya = true; let q = ''; try { q = localStorage.getItem('autoescuela-panel'); } catch (e) { /* sin almacén */ } if (!q && abierto()) P.onclick(); };
  // Un clic en la calle (sin arrastrar) o Escape cierran la bandeja, como al tocar fuera en el móvil.
  let g = null; addEventListener('pointerdown', e => { g = [e.clientX, e.clientY]; }, true); addEventListener('pointerup', e => { const w = D(); if (g && Math.hypot(e.clientX - g[0], e.clientY - g[1]) < 5 && w && w.__mando) w.__mando.cierraTodo(); g = null; }, true);
  addEventListener('keydown', e => { const w = D(); if (e.key === 'Escape' && w && w.__mando) w.__mando.cierraTodo(); });
  return { alPoner };
}
