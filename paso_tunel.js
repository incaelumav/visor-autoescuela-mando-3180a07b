// paso_tunel.js — el túnel que une un caso con el siguiente sin cortes. Va en CSS (solo escala y opacidad), que el navegador anima aparte:
// así no se para mientras se prepara la escena nueva. entra(texto) → promesa: ya lo tapa todo. sale() → promesa: ya se ve la calle.
const N = 9, SEG = 1.5;
const ESTILO = `
#pasoTunel { position: fixed; inset: -6px; z-index: 40; overflow: hidden; background: #050607; opacity: 0; visibility: hidden; transition: opacity .55s ease-in, visibility 0s .55s; contain: strict; }
#pasoTunel .pared { position: absolute; inset: 0; background: radial-gradient(ellipse 62vmax 50vmax at 50% 54%, #07090b 4%, #14181b 30%, #262b30 75%, #30363b 100%); }
#pasoTunel .piso { position: absolute; left: 0; right: 0; top: 56%; bottom: 0; background: linear-gradient(#0c0d0e, #26292c); clip-path: polygon(49.6% 0, 50.4% 0, 108% 100%, -8% 100%); }
#pasoTunel.ve { opacity: 1; visibility: visible; transition: opacity .55s ease-in; }
#pasoTunel .aro { position: absolute; left: 50%; top: 56%; width: 150vmax; height: 96vmax; margin: -48vmax 0 0 -75vmax; will-change: transform, opacity; transform: scale(.02); opacity: 0; animation: pasoAro ${SEG}s linear infinite; background:
  radial-gradient(ellipse 50% 100% at 50% 100%, transparent 86%, #24282c 86.4%, #3a4046 92%, #191c1f 100%);
 border-radius: 50% 50% 0 0 / 88% 88% 0 0; }
#pasoTunel .aro::before, #pasoTunel .aro::after { content: ''; position: absolute; top: 15%; width: 5%; height: 2.4%; border-radius: 40%; background: #ffd9a0; box-shadow: 0 0 5vmax 1.6vmax rgba(255, 176, 84, .55); }
#pasoTunel .aro::before { left: 21%; } #pasoTunel .aro::after { right: 21%; }
#pasoTunel .raya { position: absolute; left: 50%; bottom: -7vmax; width: 1.4%; height: 6vmax; margin-left: -.7%; background: #d9dcdf; }
#pasoTunel .fondo { position: absolute; left: 50%; top: 56%; width: 9vmax; height: 7vmax; margin: -6vmax 0 0 -4.5vmax; border-radius: 50% 50% 0 0; background: #eaf3ff; box-shadow: 0 0 9vmax 5vmax rgba(214, 232, 255, .55); transform: scale(.12); opacity: .5; }
#pasoTunel.luz .fondo { transform: scale(46); opacity: 1; transition: transform .95s cubic-bezier(.6, 0, .9, .5), opacity .3s; }
#pasoTunel.fuera { opacity: 0; visibility: hidden; transition: opacity .7s ease-out, visibility 0s .7s; }
#pasoTunel .cartel { position: absolute; left: 0; right: 0; top: 15%; text-align: center; color: #fff; font: 700 clamp(26px, 4.4vw, 64px) "Segoe UI", system-ui, sans-serif; text-shadow: 0 3px 22px #000; }
#pasoTunel .cartel small { display: block; font-size: .45em; font-weight: 500; opacity: .85; margin-top: .3em; }
@keyframes pasoAro { from { transform: scale(.02); opacity: 0; } 12% { opacity: 1; } ${[20, 40, 60, 80].map(q => `${q}% { transform: scale(${(0.02 * Math.pow(75, q / 100)).toFixed(4)}); }`).join(' ')} 90% { opacity: 1; } to { transform: scale(1.5); opacity: .6; } }
@media (prefers-reduced-motion: reduce) { #pasoTunel .aro { animation: none; opacity: 0; } }`;
const espera = s => new Promise(r => setTimeout(r, s * 1000));
export function creaPaso() {
  const st = document.createElement('style'); st.textContent = ESTILO; document.head.append(st);
  const d = document.createElement('div'); d.id = 'pasoTunel'; for (const k of ['pared', 'piso']) { const x = document.createElement('div'); x.className = k; d.append(x); } for (let i = 0; i < N; i++) { const a = document.createElement('div'); a.className = 'aro'; a.style.animationDelay = (-SEG * i / N).toFixed(3) + 's'; const r = document.createElement('div'); r.className = 'raya'; a.append(r); d.append(a); }
  const f = document.createElement('div'); f.className = 'fondo'; const c = document.createElement('div'); c.className = 'cartel'; d.append(f, c); document.body.append(d); let desde = 0, vez = 0;      // vez: si se sale de la partida o empieza otro túnel, el que se estaba abriendo ya no toca nada
  return {
    async entra(titulo = '', debajo = '') { vez++; c.textContent = titulo; if (debajo) { const s = document.createElement('small'); s.textContent = debajo; c.append(s); } d.className = 've'; desde = performance.now(); await espera(0.6); },
    async sale(minimo = 2) { const yo = vez, q = minimo - (performance.now() - desde) / 1000; if (q > 0) await espera(q); if (yo !== vez) return; d.classList.add('luz'); await espera(0.85); if (yo !== vez) return; d.classList.add('fuera'); d.classList.remove('ve'); await espera(0.7); if (yo === vez) d.className = ''; },
    quita() { vez++; d.className = ''; },
  };
}
