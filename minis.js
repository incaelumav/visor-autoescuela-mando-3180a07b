// minis.js — la miniatura animada de cada situación: la escena de verdad sobre una plataforma que flota (webp animado, siempre en movimiento). Sin dependencias: la usan el visor y el mando.
//   mini(id)              el <img> como texto; solo se descarga cuando va a verse y, si no hay miniatura, se quita solo
//   lupa(caja, { nombre }) deja el ratón quieto un momento encima (o, en un teléfono, el dedo) y se abre en grande. nombre(id) → texto de debajo
const V = 1, ESPERA = 900, src = id => 'minis/' + encodeURIComponent(id) + '.webp?v=' + V;
export const mini = id => /^[A-Z]+-\d+[a-z]?$/i.test(id) ? `<img class="mini" data-mini="${id}" src="${src(id)}" alt="" loading="lazy" decoding="async" draggable="false" onerror="this.remove()">` : '';
export const ESTILO = `.mini { width: 104px; height: 78px; object-fit: contain; flex: none; display: block; -webkit-user-drag: none; -webkit-touch-callout: none; filter: drop-shadow(0 7px 5px rgba(0, 0, 0, .45)); }
  #lupa { position: fixed; z-index: 60; width: min(440px, 88vw); padding: 10px 12px 12px; border-radius: 16px; background: rgba(18, 22, 29, .97); border: 1px solid rgba(255, 255, 255, .16); box-shadow: 0 18px 50px rgba(0, 0, 0, .55); color: #eef2f7; font: 600 15px/1.3 system-ui, sans-serif; pointer-events: none; opacity: 0; transform: scale(.86); transition: opacity .16s, transform .16s; }
  #lupa.on { opacity: 1; transform: none; } #lupa img { width: 100%; aspect-ratio: 4 / 3; object-fit: contain; display: block; filter: drop-shadow(0 16px 12px rgba(0, 0, 0, .5)); }
  @media (max-height: 460px) { #lupa { width: min(340px, 60vw); } }`;
let hoja = null; const estilo = () => { if (!document.getElementById('minisE')) { const s = document.createElement('style'); s.id = 'minisE'; s.textContent = ESTILO; document.head.append(s); } };
export function cierraLupa() { if (hoja) { const h = hoja; hoja = null; h.classList.remove('on'); setTimeout(() => h.remove(), 180); } }
function abre(img, txt) {
  cierraLupa(); const h = hoja = document.createElement('div'); h.id = 'lupa'; const g = new Image(); g.src = img.src; const p = document.createElement('div'); p.textContent = txt || ''; h.append(g, p); document.body.append(h);
  const r = img.getBoundingClientRect(), W = h.offsetWidth, H = h.offsetHeight, lim = (x, a, b) => Math.max(a, Math.min(Math.max(a, b), x)); h.style.left = lim(r.right + 14 + W < innerWidth ? r.right + 14 : (innerWidth - W) / 2, 8, innerWidth - W - 8) + 'px'; h.style.top = lim(r.top + r.height / 2 - H / 2, 8, innerHeight - H - 8) + 'px'; requestAnimationFrame(() => h.classList.add('on'));
}
export function lupa(caja, op = {}) {
  estilo(); if (caja.dataset.lupa) return; caja.dataset.lupa = 1; let t = 0, en = null, dedo = false, abierta = false; const fila = e => { const f = e.target.closest && e.target.closest(op.fila || '.mini'); return f && caja.contains(f) ? (f.matches('.mini') ? f : f.querySelector('.mini')) : null; };
  const fuera = () => { clearTimeout(t); t = 0; en = null; cierraLupa(); }, pide = (i, ms) => { clearTimeout(t); en = i; t = setTimeout(() => { if (i.isConnected && i.naturalWidth) { abierta = true; abre(i, op.nombre ? op.nombre(i.dataset.mini) : ''); } }, ms); };
  caja.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const i = fila(e); if (i !== en) { fuera(); if (i) pide(i, ESPERA); } });
  caja.addEventListener('pointerleave', fuera); caja.addEventListener('scroll', fuera, { passive: true, capture: true });
  caja.addEventListener('pointerdown', e => { abierta = false; if (e.pointerType === 'mouse') return fuera(); const i = fila(e); if (i) { dedo = true; pide(i, 380); } });
  for (const k of ['pointerup', 'pointercancel']) caja.addEventListener(k, () => { if (dedo) { dedo = false; fuera(); } });
  caja.addEventListener('click', e => { if (abierta && e.pointerType !== 'mouse') { e.preventDefault(); e.stopPropagation(); } abierta = false; if (hoja) fuera(); }, true);      // mantener el dedo para verla en grande no abre la escena
  caja.addEventListener('contextmenu', e => { if (e.target.closest('.mini')) e.preventDefault(); });
}
