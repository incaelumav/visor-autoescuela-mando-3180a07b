// marco.js — el mando dentro de la propia pantalla principal, enlazado con ella misma. Dos usos:
//   'menu'   en un ordenador: solo los dos botones de esquina con sus bandejas y fichas, las mismas del móvil. El marco ocupa todo, pero recortado a lo que hay abierto: el resto sigue siendo la calle.
//   'mando'  la principal hace de mando: lo tapa todo y la escena sigue debajo para las otras pantallas.
import { abreCanal } from './canal.js';
export function creaMarco({ sala, version, v }) {
  let f = null, modo = '', c = null, recibe = () => {}, estado = () => {}, visto = '';
  const alto = si => { v.E.oculto = si; document.body.classList.toggle('conMando', si); };
  function pon(m) {
    if (m === modo) return; if (f) f.remove(); f = null; modo = m; visto = ''; alto(m === 'mando'); document.body.classList.toggle('menuPC', m === 'menu'); dispatchEvent(new Event('resize')); if (!m) { if (c) c.cierra(); c = null; estado(false); return; }
    c ||= abreCanal({ sala, papel: 'visor', via: 'bc', recibe: x => recibe(x), estado: (t, si) => estado(si) });
    f = document.createElement('iframe'); f.id = 'marcoMando'; f.title = m === 'menu' ? 'Menú' : 'Mando'; f.allow = 'fullscreen; screen-wake-lock';
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:transparent;color-scheme:dark;z-index:' + (m === 'menu' ? '7;clip-path:inset(100%)' : '2147481000'); f.src = 'mando.html?papel=mando&sala=' + sala + '&via=bc&v=' + version + '&marco=' + m; document.body.appendChild(f);
  }
  // Lo que se ve del marco: los rectángulos que dice el mando. Lo recortado no se dibuja ni recoge el ratón.
  window.__marco = l => { if (!f || modo !== 'menu') return; const d = l.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`).join(''); if (d === visto) return; visto = d; f.style.clipPath = d ? `path("${d}")` : 'inset(100%)'; };
  return { pon, get modo() { return modo; }, manda: (m, x) => c && c.manda(m, x), alHablar: (r, e) => { recibe = r; estado = e; }, marco: () => f };
}
