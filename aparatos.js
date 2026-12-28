// aparatos.js — qué hace cada aparato conectado y cómo cambiarlo desde cualquiera de ellos. Lo usan la pantalla principal, las segundas pantallas y el mando.
//   yoSoy() → { id, tipo }   quién es este aparato (se conserva al recargar)
//   creaPanel({ lista(), pon(id, papel), masUno() }) → { abre(), cierra(), pinta(), abierto }
// Papeles: 'todo' (la principal, con sus menús), 'solo' (la principal, solo la calle), 'pantalla' (ve lo mismo que la principal), 'mando'. Mando solo hay uno: al dárselo a otro, se cambian.
export function yoSoy() {
  let id = ''; try { id = sessionStorage.getItem('autoescuela.aparato') || ''; if (!id) sessionStorage.setItem('autoescuela.aparato', id = 'a' + Math.random().toString(36).slice(2, 10)); } catch (e) { id = 'a' + Math.random().toString(36).slice(2, 10); }
  const dedo = matchMedia('(pointer: coarse)').matches, m = Math.min(screen.width, screen.height); return { id, tipo: !dedo ? 'pc' : m < 600 ? 'movil' : 'tableta' };
}
export const vale = a => !!a && typeof a.id === 'string' && /^[\w-]{1,24}$/.test(a.id) && ['pc', 'movil', 'tableta'].includes(a.tipo);
export const NOMBRE = { pc: 'Ordenador', movil: 'Móvil', tableta: 'Tableta' };
const svg = d => '<svg viewBox="0 0 48 34" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const DIB = {
  pc: svg('<rect x="9" y="3" width="30" height="20" rx="2.5"/><path d="M4 29h40M20 23l-1 6M28 23l1 6"/>'), movil: svg('<rect x="16" y="2" width="16" height="30" rx="3.5"/><path d="M22 28h4"/>'), tableta: svg('<rect x="8" y="3" width="32" height="28" rx="3.5"/><path d="M22 27.5h4"/>'),
  todo: svg('<rect x="6" y="3" width="36" height="25" rx="3"/><path d="M6 9h36M11 6h5M19 6h3M6 23h36M14 25.5h22"/><path d="M10 24l3 1.5-3 1.500z" fill="currentColor"/>'), solo: svg('<rect x="6" y="3" width="36" height="25" rx="3"/><path d="M20 12l-8 16M28 12l8 16M24 14v3M24 21v3"/>'),
  mando: svg('<rect x="4" y="6" width="40" height="22" rx="6"/><path d="M15 12v10M10 17h10"/><circle cx="33" cy="17" r="5.500"/>')
};
DIB.pantalla = DIB.solo;
const TXT = { todo: 'Un usuario más', solo: 'Solo pantalla', pantalla: 'Pantalla', mando: 'Mando' };
const ESTILO = `
#aparatos { position: fixed; inset: 0; z-index: 2147482500; display: grid; place-items: center; padding: 12px; background: rgba(8, 10, 12, .62); color: #e9eef2; font: 15px/1.3 system-ui, "Segoe UI", sans-serif; }
#aparatos[hidden] { display: none !important; } #aparatos * { box-sizing: border-box; }
#aparatos .cj { width: min(620px, 100%); max-height: 100%; overflow-y: auto; padding: 14px; border-radius: 18px; background: #1b1f23; border: 1px solid rgba(214, 222, 228, .22); box-shadow: 0 10px 40px #000a; }
#aparatos .cb { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; } #aparatos h3 { flex: 1; margin: 0; font-size: 19px; }
#aparatos button { font: 600 14px/1.15 system-ui, "Segoe UI", sans-serif; color: #e9eef2; background: #2a3036; border: 2px solid transparent; border-radius: 12px; cursor: pointer; min-height: 44px; padding: 6px 12px; } #aparatos .cb .x { width: 44px; padding: 0; font-size: 18px; }
#aparatos .cambia { width: 100%; margin-bottom: 10px; background: #ffb224; color: #14171a; font-size: 16px; min-height: 50px; } #aparatos .cambia i { font-style: normal; font-size: 21px; vertical-align: -2px; margin-right: 6px; }
#aparatos .ap { display: grid; grid-template-columns: 116px 1fr; align-items: center; gap: 10px; padding: 9px; border-radius: 14px; background: #23282d; margin-bottom: 8px; } #aparatos .ap.yo { outline: 2px solid #3fd6d080; }
#aparatos .q { display: flex; flex-direction: column; align-items: center; text-align: center; font-weight: 700; } #aparatos .q svg { width: 44px; color: #9aa7b1; margin-bottom: 2px; } #aparatos .q small { font-weight: 400; font-size: 12px; color: #3fd6d0; }
#aparatos .ops { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 6px; } #aparatos .ops button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; min-height: 68px; padding: 6px 4px; font-size: 13px; color: #9aa7b1; transition: background .2s, color .2s, transform .15s; } #aparatos .ops svg { width: 40px; }
#aparatos .ops button:active { transform: scale(.95); } #aparatos .ops .on { color: #14171a; background: #3fd6d0; } #aparatos .ops .on[data-p=mando] { background: #ffb224; } #aparatos .ops .va { animation: apVa .5s ease-in-out infinite alternate; } @keyframes apVa { to { opacity: .45; } }
#aparatos p { margin: 8px 2px 0; font-size: 13px; color: #9aa7b1; } #aparatos .mas { width: 100%; border: 2px dashed rgba(214, 222, 228, .3); background: none; }
@media (max-width: 430px) { #aparatos .ap { grid-template-columns: 84px 1fr; } #aparatos .ops button { font-size: 12px; } } @media (max-height: 420px) { #aparatos .cj { width: min(760px, 100%); padding: 10px; } #aparatos .ops button { min-height: 54px; } #aparatos .ops svg { width: 32px; } #aparatos .ap { padding: 6px; margin-bottom: 6px; } }
@media (prefers-reduced-motion: reduce) { #aparatos * { animation: none !important; transition: none !important; } }
`;
export function creaPanel({ lista, pon, masUno }) {
  let d = null, visto = '', pide = null, tP = 0; const yo = yoSoy().id, esc = t => String(t).replace(/[<>&"]/g, '');
  const pinta = () => {
    if (!d || d.hidden) return; const l = lista() || [], j = JSON.stringify(l) + JSON.stringify(pide); if (j === visto) return; visto = j; if (pide && l.some(a => a.id === pide.id && a.papel === pide.p)) pide = null;
    const M = l.find(a => a.papel === 'mando'), R = l.filter(a => a !== M), otro = M && (R.find(a => a.id === yo) || (R.filter(a => !a.pral).length === 1 ? R.find(a => !a.pral) : R.length === 1 ? R[0] : null));      // desde quien mira: coger el mando; desde el mando: dárselo a la otra pantalla
    d.querySelector('.cj').innerHTML = '<div class="cb"><h3>¿Qué hace cada aparato?</h3><button type="button" class="x" aria-label="Cerrar">✕</button></div>' + (otro ? `<button type="button" class="cambia" data-id="${esc(otro.id)}" data-p="mando"><i>⇄</i>${otro.id === yo ? 'Coger el mando aquí' : 'Pasar el mando a ' + esc(otro.n)}</button>` : '')
      + l.map(a => `<div class="ap${a.id === yo ? ' yo' : ''}"><div class="q">${DIB[a.tipo] || DIB.movil}${esc(a.n)}<small>${a.id === yo ? 'Este' : a.pral ? 'Principal' : ''}</small></div><div class="ops">${(a.pral ? ['todo', 'solo', 'mando'] : ['pantalla', 'mando']).map(p => `<button type="button" data-id="${esc(a.id)}" data-p="${p}" class="${a.papel === p ? 'on' : ''}${pide && pide.id === a.id && pide.p === p ? ' va' : ''}" aria-pressed="${a.papel === p}">${DIB[p]}${TXT[p]}</button>`).join('')}</div></div>`).join('')
      + '<button type="button" class="mas">+ Añadir otro aparato</button><p>Mando solo hay uno: al dárselo a otro aparato, se cambian los papeles.</p>';
  };
  const cierra = () => { if (d) d.hidden = true; };
  function abre() {
    if (!d) {
      const st = document.createElement('style'); st.textContent = ESTILO; document.head.appendChild(st); d = document.createElement('div'); d.id = 'aparatos'; d.innerHTML = '<div class="cj" role="dialog" aria-label="Aparatos"></div>'; document.body.appendChild(d);
      for (const n of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'wheel']) d.addEventListener(n, e => e.stopPropagation(), { passive: true });
      d.addEventListener('click', e => { e.stopPropagation(); if (e.target === d) { cierra(); return; } const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('x')) cierra(); else if (b.classList.contains('mas')) { cierra(); masUno(); } else if (b.dataset.p) { pide = { id: b.dataset.id, p: b.dataset.p }; clearTimeout(tP); tP = setTimeout(() => { pide = null; pinta(); }, 6000); pon(b.dataset.id, b.dataset.p); pinta(); } });
      setInterval(pinta, 250);
    }
    d.hidden = false; visto = ''; pide = null; pinta();
  }
  return { abre, cierra, pinta, get abierto() { return !!d && !d.hidden; } };
}
