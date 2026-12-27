// panel_ruedas.js — el coche visto desde arriba, sin carrocería: motor, ejes, qué ruedas empujan, cuál patina, cuál frena el ABS y los pedales.
//   pintaRuedas(ctx, W, H, datos, { nombre })      datos: ruedasEn() de averias_sim.js (o null)
//   creaPanelRuedas(donde) → { pon(datos, nombre), ver(si), el }
// Es una vista sencilla y provisional: la de rayos X del Taller la puede sustituir (recibe los mismos datos y el mismo campo «traccion» del actor).
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
const VERDE = '#35d06a', ROJO = '#ff5145', AZUL = '#4aa8ff', GRIS = '#8d97a3', AMAR = '#ffc53d';
export function pintaRuedas(c, W, H, R) {
  c.clearRect(0, 0, W, H); if (!R) return; const B = R.B, k = Math.min(W / 250, H / 150); c.save(); c.translate((W - 250 * k) / 2, (H - 150 * k) / 2); c.scale(k, k);
  // carrocería, en línea: el morro a la derecha
  c.strokeStyle = 'rgba(220,230,240,.35)'; c.lineWidth = 2; c.beginPath(); c.roundRect(18, 26, 168, 84, 24); c.stroke();
  const X = i => (i < 2 ? 150 : 52), Y = i => (i % 2 ? 106 : 30), del = B.par[0] > 0, tras = B.par[2] > 0;      // 0 di, 1 dd, 2 ti, 3 td; la izquierda del coche queda arriba
  // motor y transmisión
  c.lineWidth = 5; c.strokeStyle = 'rgba(190,200,212,.8)'; const eje = (i, j, si) => { c.strokeStyle = si ? 'rgba(200,210,222,.95)' : 'rgba(150,160,172,.35)'; c.lineWidth = si ? 5 : 3; c.beginPath(); c.moveTo(X(i), Y(i)); c.lineTo(X(j), Y(j)); c.stroke(); if (si) { c.fillStyle = '#cdd6e0'; c.beginPath(); c.arc(X(i), 68, 7, 0, 7); c.fill(); } };
  eje(0, 1, del); eje(2, 3, tras); if (tras) { c.strokeStyle = 'rgba(200,210,222,.95)'; c.lineWidth = 5; c.beginPath(); c.moveTo(52, 68); c.lineTo(156, 68); c.stroke(); }
  c.fillStyle = '#5f6b79'; c.beginPath(); c.roundRect(146, 54, 30, 28, 5); c.fill(); c.fillStyle = '#fff'; c.font = '700 9px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('motor', 161, 68);
  // ruedas
  for (let i = 0; i < 4; i++) {
    const emp = B.par[i] > 0 && R.gas > 0.04, res = R.des[i] > 1.1, cla = R.blo[i], fr = R.pie > 0.04, abs = fr && R.abs && !cla, col = R.aire[i] < 0.6 ? AMAR : cla || (res && !abs) ? ROJO : abs ? AZUL : fr && Math.abs(R.fx[i]) > 60 ? VERDE : emp ? VERDE : GRIS;
    c.save(); c.translate(X(i), Y(i)); if (i < 2) c.rotate(-R.vol); c.fillStyle = col; c.beginPath(); c.roundRect(-17, -7, 34, 14, 4); c.fill(); c.fillStyle = 'rgba(0,0,0,.45)'; const g = ((R.gir[i] * 6) % 9 + 9) % 9; for (let x = -17 + g; x < 17; x += 9) c.fillRect(x, -7, 2.4, 14);
    // hacia dónde empuja o frena
    const f = lim(R.fx[i] / 2600, -1, 1); if (Math.abs(f) > 0.05 && (R.pie > 0.04 || R.gas > 0.04 || Math.abs(R.fx[i]) > 300)) { const l = f * 34, y = i % 2 ? 15 : -15, s = Math.sign(l); c.strokeStyle = c.fillStyle = col; c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, y); c.lineTo(l, y); c.stroke(); c.beginPath(); c.moveTo(l + s * 7, y); c.lineTo(l - s * 1, y - 5); c.lineTo(l - s * 1, y + 5); c.fill(); }
    c.restore();
    const t = R.aire[i] < 0.6 ? 'sin aire' : cla ? 'clavada' : res && !abs ? 'patina' : ''; if (t) { c.fillStyle = col; c.font = '700 10px system-ui, sans-serif'; c.fillText(t, X(i) + (i < 2 ? -8 : 8), Y(i) + (i % 2 ? -15 : 15)); }
  }
  // pedales: el del freno se hunde
  const ped = (x, v, col, t) => { c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.roundRect(x, 34, 14, 66, 4); c.fill(); c.fillStyle = col; const h = 66 * lim(v, 0, 1); c.beginPath(); c.roundRect(x, 34, 14, h, 4); c.fill(); c.fillStyle = '#dfe6ee'; c.font = '600 9.5px system-ui, sans-serif'; c.fillText(t, x + 7, 111); }; ped(204, R.pie, ROJO, 'freno'); ped(228, R.gas, VERDE, 'gas');
  const luz = R.abs ? 'ABS' : R.esp ? 'ESP' : R.tcs ? 'control de tracción' : ''; if (luz) { c.fillStyle = AMAR; c.font = '800 11px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText(luz, 70, 137); }
  c.textAlign = 'left'; c.fillStyle = '#c4ced9'; c.font = '600 10.5px system-ui, sans-serif'; if (!luz) c.fillText(B.tr === 'total' ? 'Empujan las cuatro' : B.tr === 'trasera' ? 'Empujan las de atrás' : 'Empujan las de delante', 50, 137); c.restore();
}
export function creaPanelRuedas(donde, clase = 'panRuedas') {
  if (!document.getElementById('css-ruedas')) { const s = document.createElement('style'); s.id = 'css-ruedas'; s.textContent = `.panRuedas{position:absolute;z-index:6;width:250px;background:rgba(14,18,24,.82);border-radius:14px;padding:6px 6px 4px;pointer-events:none;color:#eef3f8}.panRuedas canvas{display:block;width:100%;height:auto}.panRuedas[hidden]{display:none}@media(max-width:720px){.panRuedas{width:172px}}`; document.head.append(s); }
  const el = document.createElement('div'), cv = document.createElement('canvas'), c = cv.getContext('2d'); el.className = clase; cv.width = 500; cv.height = 300; el.append(cv); el.hidden = true; donde.append(el); let ult = '';
  return { el, ver(si) { if (el.hidden === !si) return; el.hidden = !si; }, pon(R) { if (el.hidden || !R) return; const k = [R.vol, R.pie, R.gas, ...R.gir, ...R.fx, ...R.aire].map(x => x.toFixed(2)).join(); if (k === ult) return; ult = k; pintaRuedas(c, 500, 300, R); }, quita() { el.remove(); } };
}
