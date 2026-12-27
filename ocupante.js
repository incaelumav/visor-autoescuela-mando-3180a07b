// ocupante.js — vista didáctica de lo que le pasa a quien va dentro en un golpe, con un maniquí de ensayo de choque (figura neutra amarilla
// y negra, sin cara). Lo abre la ficha «El golpe». No importa three.js: se le pasa (creaOcupante(THREE)), y las cuentas valen en Node.
//
// ES UN MOVIMIENTO SIMPLE Y ORIENTATIVO, NO UN ENSAYO: sale del cambio de velocidad de analizaChoque (choque.js) y de supuestos nuestros
// (LIMITES, cuándo salta el airbag, cuánto dura el golpe). No dice nada de lesiones. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
//
// Marco del vehículo: x hacia delante, y hacia arriba, z hacia su derecha; metros. El maniquí conduce; detrás, el niño (con o sin sillita)
// y, a su lado, el bulto suelto.
const KMH = 3.6, lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
export const MS_FIN = 300;                    // hasta dónde se enseña, en milésimas de segundo desde que se tocan
export const AVISO = 'Movimiento simplificado y orientativo, no es un ensayo de choque real.';
// Cuánto puede desplazarse cada cosa dentro del coche antes de que algo la pare, en metros (supuestos): [hacia delante, hacia atrás, de lado]
const LIMITES = { con: [0.13, 0.04, 0.09], sin: [0.34, 0.05, 0.2], bulto: [0.36, 0.06, 0.25], sillita: [0.05, 0.02, 0.04], nino: [0.34, 0.05, 0.22] };

// Datos del vehículo del que se enseña el interior: el propio (A si participa en el golpe). null si nadie va dentro de una carrocería.
export function cocheDe(G) {
  if (!G || !G.a || !G.b) return null;
  const vale = r => r && !r.persona && !r.animal && !r.fijo, prop = [G.a, G.b].find(r => r.id === G.propio);
  return vale(prop) ? prop : [G.a, G.b].find(vale) || null;
}

// Las cuentas del movimiento a los «ms» milisegundos del golpe. Todo a cero con ms <= 0. Devuelve null si no hay ocupante que enseñar.
export function movimiento(ms, G) {
  const r = cocheDe(G); if (!r) return null;
  const dv = Math.max(0, r.dv || 0) / KMH, t = lim(+ms || 0, 0, MS_FIN) / 1000, cinturon = G.cinturon !== false;
  // Hacia dónde se va el cuerpo respecto al coche: al revés de hacia donde empujan al coche.
  let ux = -(r.dirx || 0), uz = -(r.dirz || 0); const n = Math.hypot(ux, uz); if (n < 1e-6) { ux = 1; uz = 0; } else { ux /= n; uz /= n; }
  const chapa = r.lado === 'delante' ? 0.75 : r.lado === 'detras' ? 0.55 : 0.3;             // los mismos supuestos de choque.js
  const T = dv > 0.01 ? lim(2 * chapa / dv, 0.05, 0.15) : 0.15;                              // cuánto dura el golpe
  const libre = t < T ? dv * t * t / (2 * T) : dv * (t - T / 2);                             // lo que avanzaría un cuerpo que nada sujeta
  const fuerza = Math.min(1, dv * KMH / 30);                                                 // en un golpe flojo todo se mueve poco (el roce lo frena)
  const vuelta = suave((t - T) / 0.15);                                                      // lo que va sujeto vuelve a su sitio
  const va = (L, queda) => {
    const tope = (Math.abs(ux) * (ux > 0 ? L[0] : L[1]) + Math.abs(uz) * L[2]) * fuerza; if (tope < 1e-9) return { m: 0, x: 0, z: 0 };
    const m = tope * (1 - Math.exp(-libre / tope)) * (1 - (1 - queda) * vuelta);
    return { m, x: ux * m, z: uz * m };
  };
  const cuerpo = va(cinturon ? LIMITES.con : LIMITES.sin, cinturon ? 0.1 : 0.8);
  const airbag = ux > 0.7 && dv * KMH >= 25 ? suave((t - 0.015) / 0.03) * (1 - 0.55 * suave((t - 0.11) / 0.15)) : 0;    // supuesto: solo de frente y desde 25 km/h de cambio
  return { id: r.id, t, T, dv: dv * KMH, ux, uz, cinturon, cuerpo, airbag, tension: cinturon && ux > 0 ? lim(cuerpo.m / 0.1, 0, 1) : 0,
    bulto: G.carga ? { kg: G.carga.kg, ...va(LIMITES.bulto, 0.9) } : null,
    nino: G.nino ? { sillita: G.nino.sillita, ...va(G.nino.sillita ? LIMITES.sillita : LIMITES.nino, G.nino.sillita ? 0.1 : 0.85) } : null };
}

// Dónde queda cada punto del maniquí. d: { x, z } desplazamiento del pecho; e: escala (1 = adulto); cad: [x, y, z] de la cadera en reposo.
function postura(d, e, cad, manos, pies) {
  const giro = d.x * 1.5 / e, ladea = d.z * 1.5 / e, cx = cad[0] + d.x * 0.45, cy = cad[1], cz = cad[2] + d.z * 0.45;
  const gira = (x, y, z, g, l) => { const X = x * Math.cos(g) + y * Math.sin(g), Y = -x * Math.sin(g) + y * Math.cos(g); return [X, Y * Math.cos(l) - z * Math.sin(l), Y * Math.sin(l) + z * Math.cos(l)]; };
  const en = (x, y, z, g = giro, l = ladea) => { const p = gira(x * e, y * e, z * e, g - 0.2, l); return [cx + p[0], cy + p[1], cz + p[2]]; };      // −0,2 rad: respaldo algo echado atrás
  const cuello = en(0, 0.56, 0), k = gira(0.03 * e, 0.17 * e, 0, giro * 1.7 - 0.05, ladea * 1.7), cabeza = [cuello[0] + k[0], cuello[1] + k[1], cuello[2] + k[2]];
  // articulación entre p y q con dos huesos de largo a y b, doblada hacia «hacia» (en el plano vertical)
  const dobla = (p, q, a, b, sube) => {
    const D = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.max(1e-6, Math.hypot(...D)), l = Math.min(L, (a + b) * 0.999), u = D.map(v => v / L);
    const m = lim((a * a - b * b + l * l) / (2 * l), -a, a), h = Math.sqrt(Math.max(0, a * a - m * m)), nx = -u[1], ny = u[0], nn = Math.hypot(nx, ny) || 1, s = sube * (ny >= 0 ? 1 : -1);
    return { codo: [p[0] + u[0] * m + nx / nn * h * s, p[1] + u[1] * m + ny / nn * h * s, p[2] + u[2] * m], fin: [p[0] + u[0] * l, p[1] + u[1] * l, p[2] + u[2] * l] };
  };
  const lados = [-1, 1].map(s => {
    const hombro = en(0, 0.5, s * 0.19), ca = [cx, cy, cz + s * 0.09 * e];
    const br = dobla(hombro, [manos[0] + Math.max(0, d.x) * 0.3, manos[1], cz + s * manos[2] + d.z * 0.3], 0.31 * e, 0.29 * e, -1), pi = dobla(ca, [pies[0], pies[1], cad[2] + s * pies[2]], 0.43 * e, 0.43 * e, 1);
    return { hombro, codo: br.codo, mano: br.fin, cadera: ca, rodilla: pi.codo, pie: pi.fin };
  });
  return { cadera: [cx, cy, cz], cuello, cabeza, pecho: en(0.11, 0.3, 0), hombroCint: en(0.09, 0.47, -0.12), lados, en };
}

export function creaOcupante(THREE) {
  const g = new THREE.Group(); g.name = 'ocupante';
  const mat = (color, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...x });
  const M = { amarillo: mat(0xf2c21a), negro: mat(0x1c1d20), asiento: mat(0x4a5058, { roughness: 0.9 }), tapiz: mat(0x343940, { roughness: 0.9 }), cinta: mat(0xd6453a), airbag: mat(0xf4f4f0, { transparent: true, opacity: 0.82 }),
    silla: mat(0x2f6fde), bulto: mat(0xb07a45), cristal: mat(0xa9cfe0, { transparent: true, opacity: 0.3 }), suelo: mat(0x2a2d31) };
  const malla = (geo, m, padre = g) => { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; padre.add(x); return x; };
  const caja = (lx, ly, lz, m, x, y, z, rz = 0, padre = g) => { const c = malla(new THREE.BoxGeometry(lx, ly, lz), m, padre); c.position.set(x, y, z); c.rotation.z = rz; return c; };
  const bola = (r, m) => malla(new THREE.SphereGeometry(r, 24, 16), m);
  // pieza alargada entre dos puntos (cilindro de alto 1 que se estira)
  const palo = (r0, r1, m) => malla(new THREE.CylinderGeometry(r1, r0, 1, 18), m);
  const tiende = (o, p, q) => {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.max(1e-5, Math.hypot(...d));
    o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); o.scale.y = L; o.rotation.set(Math.atan2(d[2], d[1]), 0, -Math.asin(lim(d[0] / L, -1, 1)));
  };

  // ---------- el coche: suelo, asientos, volante, salpicadero y parabrisas ----------
  caja(2.6, 0.04, 1.5, M.suelo, -0.35, 0.02, 0.2);
  const asiento = (x, z, ancho) => { caja(0.52, 0.16, ancho, M.asiento, x + 0.16, 0.33, z, 0.08); caja(0.14, 0.68, ancho, M.asiento, x - 0.22, 0.72, z, 0.2); };
  asiento(0, 0, 0.5); caja(0.1, 0.2, 0.28, M.tapiz, -0.31, 1.17, 0, 0.2);
  caja(0.28, 0.24, 1.3, M.tapiz, 0.86, 0.8, 0.2);
  const cristal = caja(0.02, 0.75, 1.3, M.cristal, 0.62, 1.2, 0.2, 0.75); cristal.castShadow = false;
  const volante = malla(new THREE.TorusGeometry(0.18, 0.016, 10, 32), M.negro); volante.position.set(0.49, 0.88, 0); volante.rotation.set(0, Math.PI / 2, 0); 
  tiende(palo(0.025, 0.025, M.negro), [0.49, 0.88, 0], [0.8, 0.77, 0]);
  const airbag = malla(new THREE.SphereGeometry(1, 28, 18), M.airbag); airbag.castShadow = false;
  const detras = new THREE.Group(); g.add(detras);
  { const f = (lx, ly, x, y, r) => caja(lx, ly, 1.2, M.asiento, x, y, 0.25, r, detras); f(0.5, 0.16, -0.86, 0.33, 0.06); f(0.14, 0.6, -1.2, 0.7, 0.2); }

  // ---------- maniquíes ----------
  const maniqui = e => {
    const P = { torso: palo(0.13 * e, 0.17 * e, M.amarillo), cadera: bola(0.145 * e, M.negro), cuello: palo(0.045 * e, 0.045 * e, M.negro), cabeza: bola(0.115 * e, M.amarillo), marcas: [], lados: [] };
    P.torso.scale.z = 1.15;
    // las dianas amarillas y negras de los maniquíes de ensayo, a los dos lados de la cabeza (sin cara)
    for (const s of [-1, 1]) for (const q of [0, 1]) { const c = malla(new THREE.CircleGeometry(0.05 * e, 12, q * Math.PI, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c1d20, side: THREE.DoubleSide })); c.userData.s = s; P.marcas.push(c); }
    for (let i = 0; i < 2; i++) P.lados.push({ brazo: palo(0.04 * e, 0.047 * e, M.amarillo), ante: palo(0.032 * e, 0.038 * e, M.amarillo), muslo: palo(0.075 * e, 0.06 * e, M.amarillo), pierna: palo(0.058 * e, 0.042 * e, M.amarillo),
      hombro: bola(0.06 * e, M.negro), codo: bola(0.044 * e, M.negro), mano: bola(0.045 * e, M.negro), rodilla: bola(0.064 * e, M.negro), pie: bola(0.055 * e, M.negro) });
    const todas = [P.torso, P.cadera, P.cuello, P.cabeza, ...P.marcas, ...P.lados.flatMap(l => Object.values(l))];
    const pon = q => {
      const s = (o, p) => o.position.set(p[0], p[1], p[2]);
      tiende(P.torso, q.cadera, q.cuello); s(P.cadera, q.cadera); tiende(P.cuello, q.cuello, q.cabeza); s(P.cabeza, q.cabeza);
      for (const c of P.marcas) c.position.set(q.cabeza[0], q.cabeza[1], q.cabeza[2] + c.userData.s * 0.117 * e);
      P.lados.forEach((l, i) => { const k = q.lados[i]; tiende(l.brazo, k.hombro, k.codo); tiende(l.ante, k.codo, k.mano); tiende(l.muslo, k.cadera, k.rodilla); tiende(l.pierna, k.rodilla, k.pie); for (const n of ['hombro', 'codo', 'mano', 'rodilla', 'pie']) s(l[n], k[n]); });
    };
    return { pon, ver: si => { for (const o of todas) o.visible = si; } };
  };
  const adulto = maniqui(1), peque = maniqui(0.62);
  const cinta = [0, 1, 2, 3].map(() => palo(0.016, 0.016, M.cinta)), arnes = [0, 1, 2, 3].map(() => palo(0.011, 0.011, M.cinta));
  const silla = new THREE.Group(); g.add(silla);
  caja(0.36, 0.1, 0.4, M.silla, 0.08, -0.12, 0, 0.1, silla); caja(0.09, 0.62, 0.4, M.silla, -0.17, 0.2, 0, 0.2, silla);
  for (const s of [-1, 1]) { caja(0.2, 0.2, 0.04, M.silla, -0.1, 0.42, s * 0.2, 0.2, silla); caja(0.3, 0.12, 0.04, M.silla, 0.06, 0, s * 0.2, 0.1, silla); }
  const bulto = caja(1, 1, 1, M.bulto, 0, 0, 0);

  const CAD = [0, 0.52, 0], CADN = [-0.9, 0.5, 0], reposo = { x: 0, z: 0 };
  // ms: milésimas desde el golpe; G: lo que devuelve analizaChoque. Devuelve las cuentas de movimiento(), o null (y se esconde) si no hay nadie dentro.
  function mueve(ms, G) {
    const m = movimiento(ms, G); g.visible = !!m;
    const d = m ? m.cuerpo : reposo, q = postura(d, 1, CAD, [0.46, 0.92, 0.17], [0.7, 0.12, 0.1]); adulto.pon(q);
    cinta.forEach(c => { c.visible = !m || m.cinturon; });
    const hebilla = [q.cadera[0] + 0.06, q.cadera[1] + 0.04, q.cadera[2] + 0.17], otra = [hebilla[0], hebilla[1], q.cadera[2] - 0.17];
    const pecho = q.en(0.17, 0.27, 0.02), bajo = [q.cadera[0] + 0.15, q.cadera[1] + 0.07, q.cadera[2]];
    tiende(cinta[0], [-0.26, 1.12, -0.28], q.en(0.13, 0.5, -0.13)); tiende(cinta[1], q.en(0.13, 0.5, -0.13), pecho); tiende(cinta[2], pecho, hebilla); tiende(cinta[3], otra, bajo);
    const a = m ? m.airbag : 0; airbag.visible = a > 0.01; 
    const libreBolsa = Math.max(0.09, 0.47 - q.en(0.15, 0.36, 0)[0]), gordo = Math.min(0.02 + 0.13 * a, libreBolsa / 2);      // entre el pecho y el volante: el cuerpo la aplasta
    airbag.scale.set(gordo, 0.02 + 0.25 * a, 0.02 + 0.25 * a); airbag.position.set(0.47 - gordo, 0.92, 0);
    const n = m && m.nino, b = m && m.bulto; detras.visible = !!(n || b);
    peque.ver(!!n); silla.visible = !!(n && n.sillita); arnes.forEach(c => { c.visible = silla.visible; });
    const k = postura(n || reposo, 0.62, CADN, [CADN[0] + 0.25, 0.56, 0.09], [CADN[0] + 0.42, 0.24, 0.07]); peque.pon(k);
    silla.position.set(CADN[0] + (n ? n.x * 0.4 : 0), CADN[1], CADN[2] + (n ? n.z * 0.4 : 0));
    const centro = k.en(0.21, 0.12, 0); arnes.forEach((c, i) => tiende(c, i < 2 ? k.en(0.17, 0.5, i ? 0.09 : -0.09) : [k.cadera[0], k.cadera[1], k.cadera[2] + (i === 2 ? -0.13 : 0.13)], centro));
    bulto.visible = !!b; const lado = b ? 0.19 + 0.0035 * Math.min(40, b.kg) : 0.2; bulto.scale.set(lado, lado * 0.8, lado); bulto.position.set(-0.86 + (b ? b.x : 0), 0.42 + lado * 0.4, 0.55 + (b ? b.z : 0));
    return m;
  }
  mueve(0, null); g.visible = true;
  return { grupo: g, mueve, AVISO, MS_FIN };
}

// Ventana lista para usar: pinta el maniquí dentro de «caja» (un elemento con tamaño), con cámara lenta, barra de tiempo y giro arrastrando.
// Devuelve { pon(G), cierra(), el }.  pon(G) cambia el golpe sin mover el tiempo; cierra() lo quita todo.
export function ventanaOcupante(THREE, cajaEl) {
  const el = document.createElement('div'); el.className = 'ocupante';
  el.innerHTML = '<div class="oLienzo" style="position:relative;width:100%;height:240px;border-radius:8px;overflow:hidden;touch-action:none;cursor:grab"></div>'
    + '<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><button type="button" class="oPlay">Pausa</button><input class="oT" type="range" min="0" max="' + MS_FIN + '" step="1" value="0" style="flex:1" aria-label="Tiempo desde el golpe"><span class="oMs" style="min-width:58px;text-align:right"></span></div>'
    + '<p class="oTxt" style="margin:6px 0 0"></p><p class="aviso" style="margin:4px 0 0">' + AVISO + '</p>';
  cajaEl.appendChild(el);
  const $ = s => el.querySelector(s), L = $('.oLienzo'), R = new THREE.WebGLRenderer({ antialias: true }), esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1.6, 0.05, 30);
  R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.domElement.style.display = 'block'; L.appendChild(R.domElement);
  esc.background = new THREE.Color(0xdfe5ea); esc.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, 2)); const sol = new THREE.DirectionalLight(0xffffff, 2.2); sol.position.set(1.5, 3, 2.5); esc.add(sol);
  const O = creaOcupante(THREE); esc.add(O.grupo);
  let G = null, ms = 0, play = true, az = 0.3, al = 0.16, vivo = true, ant = performance.now(), pul = null, espera = 0, girado = false;
  const pinta = () => {
    const w = L.clientWidth, h = L.clientHeight; if (!w || !h) return;
    if (R.domElement.width !== Math.round(w * R.getPixelRatio()) || R.domElement.height !== Math.round(h * R.getPixelRatio())) { R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const m = O.mueve(ms, G), cx = m && (m.nino || m.bulto) ? -0.2 : 0.2, cy = 0.75, D = Math.max(3, 4.6 / cam.aspect);
    cam.position.set(cx + Math.sin(az) * Math.cos(al) * D, cy + Math.sin(al) * D, Math.cos(az) * Math.cos(al) * D); cam.lookAt(cx, cy, 0);
    $('.oT').value = ms; $('.oMs').textContent = Math.round(ms) + ' ms';
    $('.oTxt').textContent = !m ? 'En este golpe no hay nadie dentro de un vehículo que enseñar.'
      : m.dv < 4 ? 'El cambio de velocidad es tan pequeño que dentro apenas se nota.'
        : (m.ux < -0.7 ? 'Golpe por detrás: el respaldo y el reposacabezas empujan el cuerpo y lo sujetan.' : Math.abs(m.uz) > 0.8 ? 'Golpe de lado: el cuerpo se va hacia el lado del golpe' + (m.cinturon ? ' y el cinturón lo sujeta en parte.' : ', y sin cinturón nada lo sujeta.') : m.cinturon ? 'Con cinturón: el cuerpo se frena con el coche y vuelve al asiento.' : 'Sin cinturón: el cuerpo sigue a la velocidad que llevaba hasta que da con lo que tiene cerca.') + ' La cámara lenta dura unas 30 veces más que el golpe.';
    R.render(esc, cam);
  };
  const cuadro = t => {
    if (!vivo) return; if (!el.isConnected) { cierra(); return; }
    const dt = Math.min(100, t - ant); ant = t;
    if (play) { if (espera > 0) { espera -= dt; if (espera <= 0) ms = 0; } else { ms += dt / 30; if (ms >= MS_FIN) { ms = MS_FIN; espera = 1200; } } }
    pinta(); requestAnimationFrame(cuadro);
  };
  const cierra = () => { if (!vivo) return; vivo = false; O.grupo.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); R.dispose(); if (R.forceContextLoss) R.forceContextLoss(); el.remove(); };
  $('.oPlay').onclick = () => { play = !play; $('.oPlay').textContent = play ? 'Pausa' : 'Seguir'; };
  $('.oT').oninput = e => { play = false; espera = 0; $('.oPlay').textContent = 'Seguir'; ms = +e.target.value; };
  L.onpointerdown = e => { pul = [e.clientX, e.clientY, az, al]; L.setPointerCapture(e.pointerId); };
  L.onpointermove = e => { if (pul) { girado = true; az = pul[2] - (e.clientX - pul[0]) * 0.008; al = lim(pul[3] + (e.clientY - pul[1]) * 0.006, -0.1, 1.3); } };
  L.onpointerup = L.onpointercancel = () => { pul = null; };
  requestAnimationFrame(cuadro);
  return { el, cierra, pon: q => { G = q; const m = movimiento(60, G); if (m && !girado) { const deLado = Math.abs(m.uz) > 0.8; az = deLado ? 1.1 : 0.3; al = deLado ? 0.36 : 0.16; } }, ve: (x, giro, alto) => { ms = x; if (giro != null) { girado = true; az = giro; } if (alto != null) al = alto; play = false; $('.oPlay').textContent = 'Seguir'; }, vivo: () => vivo };
}
