// ayudas.js — lo que ve y lo que nota quien conduce, y lo que miran las ayudas del coche. Se pide con el campo «ayudas» de una escena o de una versión (la versión manda, clave a clave):
//   camara:    { barro: 0…1 o [[momento, valor], …] }      la cámara de atrás, de verdad, en la pantalla del coche y en un recuadro; con el barro que se le pida
//   navegador: [[momento, { flecha: 'izq' | 'der' | 'recto' | 'vuelta', m, texto }], …]      menu: [[momento, 'calor' | 'menu' | 'clima' | 'menos'], …]      lo que hay en la pantalla
//   angulo:    { atras: metros, ancho }      zona que mira el aviso de ángulo muerto y su triángulo en el espejo (se enciende si hay alguien dentro)
//   carril:    { izq: [[u, der], …], der, hasta: momento }      las líneas que lee el mantenedor de carril (solo en carretera)
//   radar:     { m, ancho }      hasta dónde mira la frenada automática; en rojo cuando tiene a alguien delante
//   sonido:    { m }      hasta dónde se oye el coche (orientativo)
//   velocidad: [[momento, km/h o 0], …]      termometro: grados      piloto: [[momento, 0 | 1], …]      un letrero pequeño
//   mirada:    [[desde, hasta, 'pantalla' | 'abajo' | 'copiloto' | 'atras' | 'espejo' | 'cerrados', qué mira], …]      se va la cabeza; en el suelo, los metros a ciegas
//   parpados:  [[momento, 0…1], …]      estrecha: 0…1 o lista      los ojos que se cierran y el campo de visión que se estrecha
//   reaccion:  { peligro: 'B:frena', atento: 1 }      dónde frenaría alguien atento y dónde ha frenado A
// Los momentos: un segundo o 'A:suceso', con '+1.5' o '-2' detrás. Nada guarda memoria de un fotograma a otro. Las escenas que no lo piden no crean nada.
// Sin three.js: se le pasa. Los metros sin mirar y la reacción salen de la simulación; los alcances de los sensores son ejemplos.
import { DT, pos, estado } from './sim.js?v=e92088c298';
import { miradas, sinMirar, cabeza, parpados, reaccion, anguloMuerto, radar, estadoEn, valorEn, segundoDe, metrosDesde, ZONA } from './ayudas_cuentas.js?v=e92088c298';

const VERDE = 0x37c26a, ROJO = 0xe5342b, AMBAR = 0xffb020, AZUL = 0x2f8dff, hex = c => '#' + c.toString(16).padStart(6, '0'), coma = (x, n = 1) => x.toFixed(n).replace('.', ',');
const CAPA = 9, AN = 640, AL = 400;      // tamaño de la pantalla del coche
// Dónde va la pantalla en cada modelo, respecto a los ojos: [delante, abajo, a la derecha, ancho]
const PANTALLA = { tucson: [0.56, 0.095, 0.37, 0.2], peugeot_308: [0.56, 0.095, 0.37, 0.2] };

export function creaAyudas({ THREE, renderer, scene, cam, alto, veh, oculta, espejo }) {
  let sim = null, a = null, c = null, G = null, cosas = [], M = [], R = null, tex = null, cv = null, ultima = '', rt = null, hoja = null, plana = null, quad = null, camT = null, caja = null, mesa = null;
  const el = {}; let T = 0, dentro = false;
  // ---------- piezas del suelo ----------
  const mat = (color, opacity, orden = 0) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6 - orden, polygonOffsetUnits: -6 - orden }); cosas.push(m); return m; };
  function tira(n, m, orden = 0) {      // cinta de n tramos que se vuelve a escribir: pon([[x, y, nx, ny], …], media anchura)
    const g = new THREE.BufferGeometry(), p = new Float32Array((n + 1) * 6), ix = []; for (let i = 0; i < n; i++) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = 5 + orden; o.visible = false; cosas.push(g); G.add(o);
    o.pon = (P, w, y = 0.1) => { const k = Math.min(P.length, n + 1); o.visible = k > 1; for (let i = 0; i < k; i++) { const [x, z, nx, ny] = P[i]; [w, -w].forEach((l, j) => { const X = x + nx * l, Y = z + ny * l, q = i * 6 + j * 3; p[q] = X; p[q + 1] = alto(X, Y) + y; p[q + 2] = -Y; }); } g.setDrawRange(0, Math.max(0, k - 1) * 6); g.attributes.position.needsUpdate = true; };
    return o;
  }
  const recorrido = (s0, s1, paso = 0.5) => { const P = [], n = Math.max(1, Math.ceil((s1 - s0) / paso)); for (let i = 0; i <= n; i++) { const [x, y, h] = pos(a.ru, s0 + (s1 - s0) * i / n); P.push([x, y, -Math.sin(h), Math.cos(h)]); } return P; };
  function letrero(color, ancho = 6) {
    const k = document.createElement('canvas'); k.width = 640; k.height = 96; const x = k.getContext('2d'), t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); o.scale.set(ancho, ancho * 0.15, 1); o.renderOrder = 9; o.raycast = () => {}; o.visible = false; G.add(o); cosas.push(t, o.material); let ant = '';
    o.layers.set(CAPA); cam.layers.enable(CAPA); carteles.push([o, ancho]);      // los carteles, solo en la vista grande: ni en los espejos ni en la cámara de atrás
    o.di = txt => { if (txt === ant) return; ant = txt; x.clearRect(0, 0, 640, 96); x.font = '700 42px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = Math.min(634, x.measureText(txt).width + 40); x.fillStyle = 'rgba(10,12,18,.86)'; x.fillRect(320 - w / 2, 6, w, 84); x.lineWidth = 5; x.strokeStyle = hex(color); x.strokeRect(322 - w / 2, 8, w - 4, 80); x.fillStyle = '#fff'; x.fillText(txt, 320, 50, 615); t.needsUpdate = true; };
    o.en = (s, y, l) => { const [px, py, h] = pos(a.ru, s), X = px - Math.sin(h) * l, Y = py + Math.cos(h) * l; o.position.set(X, alto(X, Y) + y, -Y); }; return o;
  }
  // ---------- la pantalla del coche ----------
  const caja0 = (x, X, Y, W, H, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(X, Y, W, H, r); x.fill(); };
  function flecha(x, que, X, Y, k, color) { x.save(); x.translate(X, Y); x.scale(k, k); x.strokeStyle = color; x.lineWidth = 13; x.lineCap = x.lineJoin = 'round'; if (que === 'der') x.scale(-1, 1); x.beginPath(); if (que === 'recto') { x.moveTo(0, 45); x.lineTo(0, -40); x.moveTo(-22, -18); x.lineTo(0, -42); x.lineTo(22, -18); } else if (que === 'vuelta') { x.arc(0, 0, 32, 0.6, 5.4); x.moveTo(20, -52); x.lineTo(24, -22); x.lineTo(-6, -20); } else { x.moveTo(26, 45); x.lineTo(26, -8); x.quadraticCurveTo(26, -22, 12, -22); x.lineTo(-34, -22); x.moveTo(-14, -44); x.lineTo(-37, -22); x.lineTo(-14, 0); } x.stroke(); x.restore(); }
  function dibuja(x, t) {
    const n = estadoEn(c.navegador, sim, t), me = estadoEn(c.menu, sim, t);
    if (c.navegador) {
      const q = n.v || {}, m = q.m == null ? '' : Math.max(0, Math.round((q.m - metrosDesde(a, n.desde, t)) / 10) * 10), k = JSON.stringify([q, m]); if (k === ultima) return false; ultima = k;
      x.fillStyle = '#dfe5dc'; x.fillRect(0, 0, AN, AL); x.strokeStyle = '#fff'; x.lineCap = 'butt'; x.lineWidth = 44; x.beginPath(); x.moveTo(330, 400); x.lineTo(330, 90); x.moveTo(0, 235); x.lineTo(640, 235); x.moveTo(110, 400); x.lineTo(110, 90); x.stroke();
      x.strokeStyle = '#2f6fde'; x.lineWidth = 17; x.lineJoin = 'round'; x.beginPath(); x.moveTo(330, 372); x.lineTo(330, 235); if (q.flecha === 'izq') x.lineTo(0, 235); else if (q.flecha === 'der') x.lineTo(640, 235); else if (q.flecha === 'recto') x.lineTo(330, 90); x.stroke();
      x.fillStyle = '#173a86'; x.beginPath(); x.moveTo(330, 326); x.lineTo(356, 384); x.lineTo(330, 370); x.lineTo(304, 384); x.fill(); x.fillStyle = '#163b2a'; x.fillRect(0, 0, AN, 104); flecha(x, q.flecha, 62, 54, 0.8, '#fff'); x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = '700 42px system-ui'; x.fillText(q.texto || '', 122, m === '' ? 54 : 34, 500); if (m !== '') { x.font = '500 32px system-ui'; x.fillText(m ? 'en ' + m + ' m' : 'ahora', 122, 78); }
      return true;
    }
    if (c.menu) {
      const e = me.v || 'calor'; if (e === ultima) return false; ultima = e; x.fillStyle = '#12151c'; x.fillRect(0, 0, AN, AL); x.textBaseline = 'middle'; x.textAlign = 'center';
      const boton = (X, Y, W, H, txt, on) => { caja0(x, X, Y, W, H, 16, on ? '#2f6fde' : '#262b36'); x.fillStyle = '#fff'; x.font = '600 30px system-ui'; x.fillText(txt, X + W / 2, Y + H / 2, W - 14); };
      x.fillStyle = '#9aa3b2'; x.font = '500 26px system-ui'; x.fillText(e === 'calor' ? 'Inicio' : e === 'menu' ? 'Menú' : 'Clima', 320, 34);
      if (e === 'calor') { x.fillStyle = '#fff'; x.font = '300 108px system-ui'; x.fillText('28°', 320, 170); boton(230, 296, 180, 74, 'Menú', false); }
      else if (e === 'menu') ['Radio', 'Teléfono', 'Mapa', 'Clima', 'Asientos', 'Coche'].forEach((s, i) => boton(30 + (i % 3) * 200, 80 + Math.floor(i / 3) * 150, 180, 124, s, i === 3));
      else { x.fillStyle = '#fff'; x.font = '300 108px system-ui'; x.fillText(e === 'menos' ? '22°' : '28°', 320, 170); boton(60, 290, 160, 80, '−', e === 'menos'); boton(240, 290, 160, 80, 'Auto', false); boton(420, 290, 160, 80, '+', false); }
      return true;
    }
    return false;
  }
  function haceCamara() {
    rt = new THREE.WebGLRenderTarget(AN, AL, { samples: 4, type: THREE.HalfFloatType }); camT = new THREE.PerspectiveCamera(78, AN / AL, 0.05, 400); camT.userData.espejo = true; tex = rt.texture;
  }
  // El cuadro que pinta la pantalla: la imagen de la cámara vuelta del revés (como en los coches), las guías y el barro; o el dibujo del navegador o del menú, tal cual
  const matPantalla = () => new THREE.ShaderMaterial({ uniforms: { img: { value: null }, barro: { value: 0 }, camara: { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: true,
    vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D img; uniform float barro, camara; varying vec2 q;
      float az(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float rui(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(az(i), az(i + vec2(1, 0)), f.x), mix(az(i + vec2(0, 1)), az(i + vec2(1, 1)), f.x), f.y); }
      float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
      float gota(vec2 p, float b, float k){      // salpicaduras redondas de borde roto, más grandes cuanto más barro
        p += (vec2(rui(p * 3.0), rui(p * 3.0 + 31.0)) - 0.5) * 0.5; vec2 i = floor(p); float t = 0.0;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 c = i + vec2(x, y), h = vec2(az(c), az(c + 17.0)); float r = k * b * (0.35 + 0.65 * az(c + 5.0)); t = max(t, (1.0 - smoothstep(r * 0.72, r + 0.001, length(p - c - h))) * step(0.02, b)); }
        return t; }
      void main(){
        if (camara < 0.5) { gl_FragColor = vec4(texture2D(img, q).rgb, 1.0);
          #include <colorspace_fragment>
          return; }
        vec2 u = vec2(1.0 - q.x, q.y); float b = barro, r = 0.022 * b; vec3 col = vec3(0.0);
        for (int i = 0; i < 9; i++) { float k = float(i) * 0.698; col += texture2D(img, u + vec2(cos(k), sin(k) * 1.6) * r * (i == 0 ? 0.0 : 1.0)).rgb; } col /= 9.0;
        float t = max(max(gota(q * vec2(3.2, 2.0), b, 0.85), gota(q * vec2(8.0, 5.0) + 3.7, b, 0.7)), max(gota(q * vec2(17.0, 10.6) + 9.1, b, 0.5) * 0.95, smoothstep(0.35, 0.9, b) * 0.62));
        vec3 tierra = mix(vec3(0.085, 0.055, 0.032), vec3(0.17, 0.115, 0.07), 0.5 * rui(q * 9.0) + 0.5 * rui(q * 21.0 + 5.0));
        gl_FragColor = vec4(mix(col, tierra, t * 0.985), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  function guias(x) {      // las líneas de guía de la cámara (dibujadas encima, en el recuadro)
    x.clearRect(0, 0, AN, AL); x.lineWidth = 7; const L = [[150, 392, 236, 214, '#37c26a'], [490, 392, 404, 214, '#37c26a']]; for (const [a0, b0, a1, b1, col] of L) { x.strokeStyle = col; x.beginPath(); x.moveTo(a0, b0); x.lineTo(a1, b1); x.stroke(); }
    for (const [k, col] of [[0.18, '#e5342b'], [0.5, '#ffb020'], [1, '#37c26a']]) { const y = 392 - 178 * k, xa = 150 + 86 * k; x.strokeStyle = col; x.beginPath(); x.moveTo(xa, y); x.lineTo(AN - xa, y); x.stroke(); }
  }
  // ---------- montar y desmontar ----------
  function libera() {
    if (G) { scene.remove(G); G = null; } if (mesa) { mesa.parent?.remove(mesa); mesa = null; } for (const x of cosas) x.dispose?.(); cosas = []; if (rt) { rt.dispose(); rt = null; } if (caja) { caja.remove(); caja = null; } for (const k in el) { el[k].remove(); delete el[k]; }
    if (quad) { quad.material.dispose(); quad.geometry.dispose(); quad = null; } if (tex && tex.dispose) tex.dispose(); sim = a = c = R = tex = cv = null; M = []; ultima = '';
  }
  const nace = (clase, css, donde = document.body) => { const d = document.createElement('div'); d.className = clase; d.style.cssText = css; donde.appendChild(d); return d; };
  let suelo = [], carteles = [], luces = {};
  function pon(s, esc, variante) {
    libera(); suelo = []; carteles = []; luces = {}; const q = { ...(esc.ayudas || {}), ...((variante && variante.ayudas) || {}) }; if (!Object.keys(q).length) return;
    sim = s; c = q; a = s.actores.find(o => o.d.id === (q.de || esc.yo || 'A')); if (!a) { libera(); return; } G = new THREE.Group(); G.name = 'ayudas'; scene.add(G); M = miradas(s, a, q.mirada); R = reaccion(s, a, q.reaccion); const m = a.T.L / 2;
    for (const k of M) {      // los metros a ciegas: claros los que va a hacer, fuertes los que lleva
      const P = recorrido(k.s0 + m, k.s1 + m), t0 = tira(P.length, mat(ROJO, 0.28)), t1 = tira(P.length, mat(ROJO, 0.78, 1), 1), l = letrero(ROJO, 7.4); l.en((k.s0 + k.s1) / 2 + m, 1.5, 2.9);
      suelo.push(t => { const si = t >= k.t0 && t < k.t1 + 9; t0.visible = t1.visible = l.visible = si; if (!si) return; t0.pon(P, 0.75); const f = Math.min(1, metrosDesde(a, k.t0, Math.min(t, k.t1)) / Math.max(0.1, k.m)); t1.pon(P.slice(0, Math.max(1, Math.round(f * (P.length - 1)) + 1)), 0.75, 0.11); l.di(`${coma(k.seg * (t >= k.t1 ? 1 : (t - k.t0) / k.seg))} s sin mirar · ${Math.round(k.m * f)} m`); });
    }
    if (R) {
      const raya = (sR, color, txt, t0, l0, y = 1.3) => { if (sR == null) return; const o = tira(1, mat(color, 0.95, 2), 2), l = letrero(color, 6.4); l.en(sR, y, l0); const [x, z, h] = pos(a.ru, sR), nx = -Math.sin(h), ny = Math.cos(h); o.pon([[x - ny * 0 - Math.cos(h) * 0.16, z - Math.sin(h) * 0.16, nx, ny], [x + Math.cos(h) * 0.16, z + Math.sin(h) * 0.16, nx, ny]], 1.45, 0.12); l.di(txt); suelo.push(t => { o.visible = l.visible = t >= t0; }); };
      const mal = R.seg != null && R.seg > (c.reaccion.atento ?? 1) + 0.3; raya(R.sP, 0xffffff, 'aquí aparece el peligro', R.t0, 3.6, 1.0);
      if (mal || R.seg == null) raya(R.sA, VERDE, 'aquí frena quien va atento', R.tA, 3.6, 1.9); if (R.sF != null) raya(R.sF, mal ? ROJO : VERDE, `aquí frena A: ${coma(R.seg)} s${mal ? ' · ' + Math.round(R.sF - R.sP) + ' m' : ''}`, R.tF, 3.6, mal ? 2.8 : 1.9);
    }
    const LADO = { izq: 1, der: -1 };
    if (c.angulo) { const z = ZONA(c.angulo); for (const n of ['izq', 'der']) { const ma = mat(AMBAR, 0.3), o = tira(1, ma), mk = new THREE.SpriteMaterial({ map: triangulo(), transparent: true, depthWrite: false, fog: false, toneMapped: false }), sp = new THREE.Sprite(mk); sp.raycast = () => {}; sp.scale.set(0.34, 0.34, 1); sp.renderOrder = 8; G.add(sp); cosas.push(mk); luces[n] = sp;
      suelo.push((t, e) => { const on = anguloMuerto(sim, a, c.angulo, t)[n], C = Math.cos(e.h), S = Math.sin(e.h), k = LADO[n], y = k * (a.T.W / 2 + z.sep + z.ancho / 2), F = x => [e.x + C * x - S * y, e.y + S * x + C * y, -S, C]; o.pon([F(-m - z.det), F(z.del)], z.ancho / 2, 0.08); ma.opacity = on ? 0.72 : 0.22; sp.visible = on; sp.scale.setScalar(dentro ? 0.045 : 0.34); const X = e.x + C * 0.75 - S * k * (a.T.W / 2 + 0.2), Y = e.y + S * 0.75 + C * k * (a.T.W / 2 + 0.2); sp.position.set(X, alto(X, Y) + 1.25, -Y); }); } }
    if (c.radar) { const ma = mat(AZUL, 0.34), o = tira(12, ma), l = letrero(AZUL, 5.6), w = (c.radar.ancho ?? 2.4) / 2; suelo.push((t, e) => { const d = radar(sim, a, c.radar, t), C = Math.cos(e.h), S = Math.sin(e.h), si = t <= fin0(); ma.color.setHex(d == null ? AZUL : ROJO); ma.opacity = d == null ? 0.34 : 0.55; const P = []; for (let i = 0; i <= 12; i++) { const x = m + 0.3 + c.radar.m * i / 12; P.push([e.x + C * x, e.y + S * x, -S, C]); } o.pon(P, w, 0.09); o.visible = l.visible = si; const x = m + c.radar.m, X = e.x + C * x - S * 2.9, Y = e.y + S * x + C * 2.9; l.position.set(X, alto(X, Y) + 1.1, -Y); l.di(d == null ? `el radar mira ${c.radar.m} m` : `lo tiene a ${Math.round(d)} m`); }); }
    if (c.sonido) { const N = 48, ms = [0, 1, 2].map(() => mat(AZUL, 0.5)), o = ms.map(x => tira(N, x)); suelo.push((t, e) => o.forEach((q2, i) => { const k = (t * 0.55 + i / 3) % 1, r = i === 0 ? c.sonido.m : 1 + (c.sonido.m - 1) * k, P = []; for (let j = 0; j <= N; j++) { const g = j / N * Math.PI * 2; P.push([e.x + Math.cos(g) * r, e.y + Math.sin(g) * r, Math.cos(g), Math.sin(g)]); } ms[i].opacity = i === 0 ? 0.75 : 0.55 * (1 - k); q2.pon(P, i === 0 ? 0.09 : 0.06, 0.09); })); }
    if (c.carril && sim.g.tipo === 'tramo') { const t9 = c.carril.hasta ? segundoDe(sim, c.carril.hasta) : 1e6; for (const n of ['izq', 'der']) { const o = tira(40, mat(VERDE, 0.95, 3), 3), L = c.carril[n], der = u => { for (let i = 1; i < L.length; i++) if (u <= L[i][0] || i === L.length - 1) { const [u0, d0] = L[i - 1], [u1, d1] = L[i]; return d0 + (d1 - d0) * Math.max(0, Math.min(1, (u - u0) / (u1 - u0))); } }; suelo.push((t, e) => { const on = t < t9 && t <= fin0(); o.visible = on; if (!on) return; const u = sim.g.uDe(e.x, e.y), P = []; for (let i = 0; i <= 40; i++) { const k = u + 3 + i, p = sim.g.xy(k, -der(k)); P.push([p[0], p[1], -Math.sin(p[2]), Math.cos(p[2])]); } o.pon(P, 0.13, 0.13); }); } }
    // la pantalla
    if (c.camara || c.navegador || c.menu) {
      if (c.camara) haceCamara(); else { cv = document.createElement('canvas'); cv.width = AN; cv.height = AL; tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; }
      if (!hoja) { hoja = new THREE.Scene(); plana = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -1, 1); }
      quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), matPantalla()); quad.material.uniforms.img.value = tex; quad.material.uniforms.camara.value = c.camara ? 1 : 0; hoja.clear(); hoja.add(quad);
      caja = nace('ayPantalla', 'position:fixed;z-index:3;border:3px solid #0d0f14;display:none;border-radius:10px;box-shadow:0 0 0 1px #596274,0 6px 18px rgba(0,0,0,.45);pointer-events:none;overflow:hidden'); const pie = nace('', 'position:absolute;left:0;right:0;bottom:0;background:rgba(10,12,18,.72);color:#fff;font:600 12px system-ui;padding:3px 8px;text-align:center', caja); pie.textContent = c.camara ? 'La cámara de atrás' : 'La pantalla del coche';
      if (c.camara) { const g = document.createElement('canvas'); g.width = AN; g.height = AL; g.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; guias(g.getContext('2d')); caja.prepend(g); } else { cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; caja.prepend(cv); }
    }
  }
  let texTri = null; function triangulo() { if (texTri) return texTri; const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d'); x.lineJoin = 'round'; x.lineWidth = 14; x.fillStyle = '#ff9d00'; x.strokeStyle = '#ff9d00'; x.beginPath(); x.moveTo(64, 20); x.lineTo(114, 106); x.lineTo(14, 106); x.closePath(); x.stroke(); x.fill(); x.fillStyle = '#1b1200'; x.fillRect(57, 48, 14, 32); x.fillRect(57, 88, 14, 12); texTri = new THREE.CanvasTexture(k); texTri.colorSpace = THREE.SRGBColorSpace; return texTri; }
  const fin0 = () => (a.choque >= 0 ? a.choque : 1e6);
  // ---------- cada fotograma ----------
  function ponTiempo(t, siDentro) { T = t; dentro = siDentro; if (!c) return; const e = estado(sim, a, t); for (const f of suelo) f(t, e); }
  function giro(id, t) { return c && a.d.id === id && M.length ? cabeza(M, t) : null; }      // cuánto se va la cabeza, en grados
  function antes() {      // antes de pintar la escena: la imagen de la cámara y la pantalla del salpicadero
    if (!c) return; for (const [o, w] of carteles) { const k = w * Math.min(1, Math.max(0.12, o.position.distanceTo(cam.position) / 24)); o.scale.set(k, k * 0.15, 1); }      // de cerca no se hacen gigantes
    if (dentro && espejo) for (const n in luces) if (luces[n].visible) { const q = espejo(n); if (!q) { luces[n].visible = false; continue; } const e = estado(sim, a, T), y = e.h + q.yaw * Math.PI / 180, p = q.pitch * Math.PI / 180, d = q.d * 0.93; luces[n].position.set(cam.position.x + Math.cos(y) * Math.cos(p) * d, cam.position.y + Math.sin(p) * d + 0.035, cam.position.z - Math.sin(y) * Math.cos(p) * d); }      // el piloto, en el propio espejo
    if (!quad) return; const o = veh[a.d.id]; if (!o) return; quad.material.uniforms.barro.value = c.camara ? valorEn(c.camara.barro ?? 0, sim, T) : 0;
    if (c.camara) {
      const g = o.v.grupo; g.updateMatrixWorld(); camT.position.set(-a.T.L / 2 - 0.1, 1.0, 0).applyMatrix4(g.matrixWorld); const q = new THREE.Vector3(-a.T.L / 2 - 2.4, 0, 0).applyMatrix4(g.matrixWorld); camT.up.set(0, 1, 0); camT.lookAt(q.x, camT.position.y - 0.85, q.z);
      const fuera = [G, mesa, ...(oculta ? oculta() : [])].filter(q => q && q.visible); for (const q of fuera) q.visible = false; const rtA = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camT); renderer.setRenderTarget(rtA); for (const q of fuera) q.visible = true;
    } else if (dibuja(cv.getContext('2d'), T)) tex.needsUpdate = true;
    const P = PANTALLA[a.d.modelo]; if (P && !mesa && o.cargado !== false) {      // la pantalla, puesta en el salpicadero
      mesa = new THREE.Group(); mesa.name = 'pantalla-del-coche'; const w = P[3], h = w * AL / AN, marco = new THREE.Mesh(new THREE.BoxGeometry(w + 0.018, h + 0.018, 0.012), new THREE.MeshBasicMaterial({ color: 0x0b0c0f })), ma = matPantalla(); ma.depthTest = true; ma.uniforms = quad.material.uniforms; const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ma); p.position.z = 0.0075; for (const x of [marco, p]) { x.raycast = () => {}; x.userData.sinAbollar = true; cosas.push(x.geometry, x.material); } mesa.add(marco, p); o.v.grupo.add(mesa);
    }
    if (mesa) { const j = o.v.ojo; mesa.position.set(j.x + P[0], j.y - P[1], j.z + P[2]); mesa.rotation.set(0, 0, 0); mesa.up.set(0, 1, 0); const f = Math.atan2(P[0], P[2]); mesa.rotation.order = 'YXZ'; mesa.rotation.y = -Math.PI / 2 - (Math.PI / 2 - f) * 0.55; mesa.rotation.x = -0.22; mesa.visible = dentro; }
  }
  const chip = (id, txt, color) => { let d = el[id]; if (!txt) { if (d) d.style.display = 'none'; return; } if (!d) d = el[id] = nace('ayChip', 'position:fixed;z-index:3;pointer-events:none;color:#fff;font:700 15px system-ui;padding:6px 12px;border-radius:9px;background:rgba(10,12,18,.86);border-left:6px solid #888;white-space:nowrap'); d.style.display = ''; d.style.borderLeftColor = color; if (d.textContent !== txt) d.textContent = txt; };
  function pinta({ W, H, der, abajo, espejos, tapado }) {      // después de la escena: el recuadro, los letreros y los ojos
    if (!c) return; const chico = W < 760, w = Math.round(Math.max(150, Math.min(chico ? 190 : 330, W * 0.3))), h = Math.round(w * AL / AN), x = Math.round(der - w - 14); let y = Math.round(abajo - 12);
    if (caja) { caja.style.display = tapado ? 'none' : ''; y -= h; if (!tapado) { Object.assign(caja.style, { left: x - 3 + 'px', top: y - 3 + 'px', width: w + 'px', height: h + 'px' }); if (c.camara) { const b = H - y - h; renderer.setScissorTest(true); renderer.setViewport(x, b, w, h); renderer.setScissor(x, b, w, h); renderer.clearDepth(); renderer.render(hoja, plana); renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); } } y -= 12; }
    const q = sinMirar(M, a, T), ch = [];
    if (c.angulo) { const s = anguloMuerto(sim, a, c.angulo, T), on = s.izq || s.der; ch.push(['angulo', on ? '▲ Aviso del espejo: ENCENDIDO' : '△ Aviso del espejo: apagado', on ? '#ff9d00' : '#6b7484']); }
    if (c.carril) { const on = !c.carril.hasta || T < segundoDe(sim, c.carril.hasta); ch.push(['carril', on ? 'Mantener carril: PUESTO' : 'Mantener carril: quitado', on ? hex(VERDE) : '#6b7484']); }
    if (c.velocidad) { const k = estadoEn(c.velocidad, sim, T).v; ch.push(['vel', k ? `Control de velocidad: ${k}` : 'Control de velocidad: quitado', k ? hex(VERDE) : '#6b7484']); }
    if (c.piloto) { const k = estadoEn(c.piloto, sim, T).v; ch.push(['piloto', k ? 'Aparcamiento automático: EN MARCHA' : 'Aparcamiento automático: parado', k ? hex(VERDE) : '#6b7484']); }
    if (c.termometro != null) ch.push(['termo', `Dentro del coche: ${c.termometro} °C`, c.termometro > 28 ? hex(ROJO) : hex(AZUL)]);
    if (R) { const lento = R.seg == null || R.seg > (c.reaccion.atento ?? 1) + 0.3; let x = ''; if (R.tF != null && T >= R.tF) x = lento ? `A ha tardado ${coma(R.seg)} s: ${Math.round(R.sF - R.sA)} m más que quien va atento` : `A ha tardado ${coma(R.seg)} s en frenar: va atento`; else if (T >= R.tA) x = 'Alguien atento ya estaría frenando'; else if (T >= R.t0) x = 'Aparece el peligro'; if (x) ch.push(['reac', x, T < R.tA && !(T >= R.tF && R.tF) ? hex(AMBAR) : hex(lento ? ROJO : VERDE)]); else chip('reac', ''); }
    if (q) ch.push(['mirar', q.m.lado === 'cerrados' ? `Ojos cerrados · ${coma(q.seg)} s · ${Math.round(q.metros)} m` : `Mira ${q.m.que} · ${coma(q.seg)} s · ${Math.round(q.metros)} m a ciegas`, hex(ROJO)]); else chip('mirar', '');
    for (const [id, txt, col] of ch.reverse()) { chip(id, tapado ? '' : txt, col); const d = el[id]; if (tapado || !d) continue; if (chico) d.style.font = '700 12px system-ui'; y -= d.offsetHeight + 6; d.style.top = y + 'px'; d.style.left = 'auto'; d.style.right = W - der + 14 + 'px'; }
    // el triángulo, también en los espejos que salen en pantalla
    if (c.angulo) { const s = anguloMuerto(sim, a, c.angulo, T); for (const n of ['izq', 'der']) { const m = dentro && espejos ? espejos(n) : null; let d = el['tri' + n]; if (!m) { if (d) d.style.display = 'none'; continue; } if (!d) { d = el['tri' + n] = nace('', 'position:fixed;z-index:4;pointer-events:none;width:0;height:0'); d.innerHTML = '<svg width="34" height="31" viewBox="0 0 34 31"><path d="M17 3L31 28H3z" stroke-width="4" stroke-linejoin="round"/><path d="M17 12v7M17 23v1.500" stroke-width="3" stroke-linecap="round"/></svg>'; } const [p, q2] = d.querySelectorAll('path'); p.setAttribute('fill', s[n] ? '#ff9d00' : 'rgba(20,22,28,.35)'); p.setAttribute('stroke', s[n] ? '#ff9d00' : 'rgba(255,255,255,.45)'); q2.setAttribute('stroke', s[n] ? '#1b1200' : 'rgba(255,255,255,.45)'); d.style.display = ''; d.style.left = (n === 'izq' ? m.left + 8 : m.right - 42) + 'px'; d.style.top = m.top + 8 + 'px'; } }
    // los ojos
    const pa = dentro ? parpados(sim, M, c.parpados, T) : 0, es = dentro ? Math.max(0, Math.min(1, valorEn(c.estrecha ?? 0, sim, T))) : 0;
    if (es > 0.01 || el.vis) { const d = el.vis ||= nace('', 'position:fixed;inset:0;z-index:1;pointer-events:none'); d.style.display = es > 0.01 ? '' : 'none'; const r = 64 - 46 * es; d.style.background = `radial-gradient(ellipse 60% 62% at 50% 48%, rgba(6,7,10,0) ${r}%, rgba(6,7,10,${(0.96 * Math.min(1, es * 1.7)).toFixed(3)}) ${r + 58}%)`; }
    if (pa > 0.01 || el.par) { const d = el.par ||= nace('', 'position:fixed;inset:0;z-index:1;pointer-events:none;overflow:hidden'); if (!d.firstChild) for (let i = 0; i < 2; i++) nace('', `position:absolute;left:-15%;right:-15%;height:70%;background:#050507;box-shadow:0 0 46px 30px #050507;border-radius:${i ? '50% 50% 0 0 / 26% 26% 0 0' : '0 0 50% 50% / 0 0 26% 26%'}`, d); d.style.display = pa > 0.01 ? '' : 'none'; d.firstChild.style.top = -82 + pa * 64 + '%'; d.lastChild.style.bottom = -82 + pa * 64 + '%'; d.style.backgroundColor = `rgba(5,5,7,${(pa * pa * 0.94).toFixed(3)})`; }
  }
  return { pon, ponTiempo, giro, antes, pinta, libera, get hay() { return !!c; }, estado: () => (c ? { t: T, miradas: M, reaccion: R, barro: quad ? quad.material.uniforms.barro.value : 0 } : null) };
}
