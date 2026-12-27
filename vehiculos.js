// vehiculos.js — vehículos del visor de autoescuela (three.js 0.180): modelos 3D reales (GLB de la carpeta modelos/, CC BY,
// ver modelos/CREDITOS.txt) y, mientras llegan o para la vista desde dentro, la maqueta hecha por código.
//
//   const v = creaVehiculo('turismo' | 'furgo' | 'bus' | 'camion', 0x2f6fb5, { modelo, maqueta });
//                op.modelo: clave de MODELOS[tipo]; si falta, cada llamada coge el siguiente de la lista (variedad).
//                op.maqueta: true → solo la maqueta por código.
//   v.grupo      THREE.Group del vehículo (en 'camion', la tractora). Origen en el centro, a ras de suelo.
//                Delante = +X, izquierda = −Z, arriba = +Y.
//   v.remolque   null salvo en 'camion': THREE.Group del semirremolque (origen en su centro; lo coloca quien llama).
//   v.ponLuces({ pos, cruce, carretera, nieblaDel, nieblaTras, freno, atras, intIzq, intDer })
//   v.ojo        THREE.Vector3 con el ojo del conductor en coordenadas del grupo. Empieza donde dice VISION y, al llegar un
//                modelo con cabina propia, se corrige sobre el mismo vector (como mucho 15 cm en planta; la altura, lo que pida).
//   Añadidos:
//   v.espejos    { izq, der, int? }: la malla del cristal de cada retrovisor (un plano con UV, por si se le quiere
//                poner la textura de una cámara). Mira hacia atrás (−X); su +X local es la derecha del coche.
//   v.ponRuedas(avance, direccion)   gira las ruedas: avance en metros recorridos, direccion en radianes (+ = izquierda).
//   v.tipo
//   v.listo      Promise que se resuelve (true/false) cuando el modelo real está cargado y puesto; hasta entonces se ve la maqueta.
//   v.ponInterior(si)   true → vista desde dentro; false → modelo real visto desde fuera. Solo cambia visibilidades (es barata
//                y se puede llamar varias veces por fotograma). Según la ficha del modelo (interior: 'real' | 'maqueta'):
//                'real' deja el modelo con su salpicadero y su volante, cambia las lunas tintadas por unas claras y quita lo
//                que tapa la vista (reposacabezas del conductor); 'maqueta' esconde el modelo y enseña la cabina hecha por
//                código, con pilares y techo forrados en oscuro.
//   v.modelo     nombre legible del modelo ('Renault Mégane II'), o 'Maqueta'.
//   ponNoche(f)  (exportada aparte) f = 1 noche, 0 día: baja los charcos de luz y los destellos a pleno sol.
//   ponBruma(f)  0 día claro … 1 niebla cerrada: fuerza de los haces volumétricos de los faros.
//   MODELOS      { turismo: [{ clave, nombre }], furgo: [...], bus: [...], camion: [...] }
//   precarga()   Promise: baja y prepara todos los GLB.
//
// Las coordenadas de sim.js son (x delante, y izquierda); aquí son (x, altura, −y).
// El semirremolque del camión va entero por código (plantillaSemi), con los ejes donde lo hace girar el simulador.
// Todo lo fijo de cada tipo se funde en tres mallas (chapa, detalles y cristales) y las luces en una malla por función,
// con las geometrías compartidas entre todos los vehículos del mismo tipo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TIPOS, VISION } from './sim.js';

const RAD = Math.PI / 180, DL = THREE.DoubleSide;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const tras = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const _c = new THREE.Color();
// color (hex sRGB, o ya [r, g, b] lineal) → [r, g, b] lineal; f lo multiplica (para las lentes claras)
function rgb(c, f = 1) { if (Array.isArray(c)) return c; _c.set(c); return [_c.r * f, _c.g * f, _c.b * f]; }

// Colores de los detalles
const NEGRO = 0x16181b, BAJOS = 0x0b0c0e, INTERIOR = 0x24272c, TAPIZ = 0x39404b, MOQUETA = 0x1c1e22;
const PLACA = 0xf2f2ee, GRIS = 0x8d939b, PLATA = 0xb9bec6, GOMA = 0x111214, BLANCO = 0xe8e9e4;

// Clases de luz: color de la pieza (encendida se pinta tal cual; apagada, oscurecida) y su destello.
// dia: cuánto queda del destello a pleno sol (los blancos se comen la imagen; freno e intermitentes tienen que seguir viéndose)
const TL = {
  faro: { c: rgb(0xffffff, 3), halo: 0xfff0c8, op: 0.95, dia: 0.3 },   // cruce, carretera y antiniebla delantero
  posB: { c: rgb(0xffffff, 3), halo: 0xfff4dc, op: 0.55, dia: 0.4 },   // posición delantera y gálibo blanco
  ambar: { c: rgb(0xff9d00), halo: 0xff9000, op: 0.9, dia: 0.85 },
  ambarS: { c: rgb(0xff9d00), halo: 0xff9000, op: 0.5, dia: 0.5 },     // gálibo lateral
  roja: { c: rgb(0xb00c0c), halo: 0xff1400, op: 0.4, dia: 0.5 },       // posición trasera: roja tenue
  freno: { c: rgb(0xff2a12, 2.6), halo: 0xff2410, op: 1, dia: 1 },      // bastante más viva que la de posición: tiene que verse de día y de lejos
  niebla: { c: rgb(0xff1400, 2.4), halo: 0xff1000, op: 1, dia: 1 },
  atras: { c: rgb(0xffffff, 3), halo: 0xffffff, op: 0.8, dia: 0.45 },
};

// ---------- Geometrías y materiales compartidos ----------
let U = null;   // geometrías unidad
function unidades() {
  if (U) return U;
  const caja = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const cilY = new THREE.CylinderGeometry(1, 1, 1, 26).toNonIndexed();
  const cilZ = new THREE.CylinderGeometry(1, 1, 1, 26).rotateX(Math.PI / 2).toNonIndexed();
  const cilX = new THREE.CylinderGeometry(1, 1, 1, 20).rotateZ(Math.PI / 2).toNonIndexed();
  const aro = new THREE.TorusGeometry(1, 0.1, 8, 26).toNonIndexed();
  const plano = new THREE.PlaneGeometry(1, 1);                               // cristal de los retrovisores
  const suelo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);         // charcos de luz
  // rueda de radio 1 y ancho 1, eje en Z: goma, llanta, tres barras oscuras (para que se vea girar) y buje
  const esc = (x, y, z) => new THREE.Matrix4().makeScale(x, y, z);
  const partes = [{ geo: cilZ, matriz: esc(1, 1, 1), color: rgb(GOMA) }, { geo: cilZ, matriz: esc(0.64, 0.64, 1.03), color: rgb(PLATA) }];
  for (let i = 0; i < 3; i++) partes.push({ geo: caja, matriz: new THREE.Matrix4().makeRotationZ(i * Math.PI / 3).multiply(esc(1.18, 0.11, 1.05)), color: rgb(0x2a2d31) });
  partes.push({ geo: cilZ, matriz: esc(0.19, 0.19, 1.08), color: rgb(GRIS) });
  U = { caja, cilX, cilY, cilZ, aro, plano, suelo, rueda: une(partes) };
  return U;
}

const MAT = {};
const mat = (clave, crea) => MAT[clave] || (MAT[clave] = crea());
const matChapa = color => mat('chapa' + color, () => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.2, vertexColors: true, side: DL }));
const matDet = () => mat('det', () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.1, vertexColors: true, side: DL }));
// Plástico o tela del habitáculo: mate y con un grano fino sacado de la posición (sin texturas ni uv); de lejos el grano se funde
function conGrano(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGr;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGr = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGr;\nfloat granoH(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  float grF = 1.0 - smoothstep(0.25, 0.9, length(fwidth(vGr)) * 420.0);\n  float gr = granoH(vGr * 420.0) * 0.6 + granoH(vGr * 150.0 + 7.3) * 0.4;\n  diffuseColor.rgb *= 1.0 + 0.30 * grF * (gr - 0.5);');
  };
  return m;
}
const matGrano = () => mat('grano', () => conGrano(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0, vertexColors: true, side: DL })));
// pilares, montantes y techo vistos desde dentro: guarnecido gris oscuro (desde fuera esas mismas piezas van del color de la chapa)
const matForro = () => mat('forro', () => conGrano(new THREE.MeshStandardMaterial({ color: 0x25282d, roughness: 0.95, metalness: 0, vertexColors: true, side: DL })));
const matCristal = () => mat('cristal', () => new THREE.MeshStandardMaterial({ color: 0xa9cfe2, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false, side: DL }));
const matEspejo = () => mat('espejo', () => new THREE.MeshStandardMaterial({ color: 0xb9c7d6, roughness: 0.2, metalness: 0.35, side: DL }));
const matLuzOff = () => mat('luzOff', () => new THREE.MeshStandardMaterial({ color: 0xa0a0a0, roughness: 0.25, metalness: 0.3, vertexColors: true, side: DL }));
const matLuzOn = () => mat('luzOn', () => new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false, side: DL }));

// Destello: degradado redondo hecho en un canvas
let _texHalo = null;
function texHalo() {
  if (_texHalo) return _texHalo;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const ctx = cv.getContext('2d'), g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.32)'); g.addColorStop(0.6, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  _texHalo = new THREE.CanvasTexture(cv); _texHalo.colorSpace = THREE.SRGBColorSpace;
  return _texHalo;
}
let NOCHE = 1, BRUMA = 0;
// haces volumétricos: casi nada a pleno sol, sutiles de noche y marcados con niebla
const fVol = () => 0.008 + 0.06 * NOCHE + BRUMA * (0.07 + 0.13 * NOCHE);
const UVOL = { value: 0.068 };
const fHalo = tl => TL[tl].dia + (1 - TL[tl].dia) * NOCHE, fHaz = () => 0.04 + 0.96 * NOCHE;
const matHalo = tl => mat('halo' + tl, () => {
  const m = new THREE.SpriteMaterial({ map: texHalo(), color: TL[tl].halo, transparent: true, opacity: TL[tl].op * fHalo(tl), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  m.userData.base = TL[tl].op; m.userData.tl = tl; return m;
});

// Charcos de luz sobre el suelo: u = 0 junto al coche → 1 lejos; s = −1 izquierda → +1 derecha
const HAZ = {
  cruce: { largo: 36, ancho: 13, op: 0.5 },
  carretera: { largo: 92, ancho: 18, op: 0.45 },
  niebla: { largo: 11, ancho: 13, op: 0.2 },
};
function texHaz(clase) {
  const w = 256, h = 128, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(w, h), d = im.data;
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / (w - 1), s = (j / (h - 1)) * 2 - 1, as = Math.abs(s);
    let a;
    if (clase === 'cruce') {          // corte asimétrico: alumbra más lejos el lado derecho (el arcén)
      const alc = 0.6 + 0.4 * ss(-0.12, 0.22, s), uu = Math.min(1, u / alc), hw = 0.16 + 0.84 * Math.pow(u, 0.75);
      a = ss(0, 0.05, u) * Math.pow(1 - uu, 1.4) * (1 - ss(0.45 * hw, hw, as));
    } else if (clase === 'carretera') {
      const hw = 0.11 + 0.89 * Math.pow(u, 0.7);
      a = ss(0, 0.03, u) * Math.pow(1 - u, 1.2) * (1 - ss(0.4 * hw, hw, as));
    } else {                           // antiniebla: ancho y corto
      const hw = 0.3 + 0.7 * Math.pow(u, 0.5);
      a = ss(0, 0.1, u) * Math.pow(1 - u, 1.1) * (1 - ss(0.5 * hw, hw, as));
    }
    const k = (j * w + i) * 4; d[k] = 255; d[k + 1] = 243; d[k + 2] = 212; d[k + 3] = Math.round(255 * a);
  }
  ctx.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const matHaz = clase => mat('haz' + clase, () => {
  const m = new THREE.MeshBasicMaterial({ map: texHaz(clase), transparent: true, opacity: HAZ[clase].op * fHaz(), blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false, side: DL, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.userData.base = HAZ[clase].op; return m;
});

// f = 1 de noche (como nace), 0 a pleno sol: de día los charcos de luz casi no se ven y los destellos se quedan cortos.
export function ponNoche(f) {
  NOCHE = Math.min(1, Math.max(0, +f || 0));
  for (const k in MAT) {
    if (k.startsWith('halo')) MAT[k].opacity = MAT[k].userData.base * fHalo(MAT[k].userData.tl);
    else if (k.startsWith('haz')) MAT[k].opacity = MAT[k].userData.base * fHaz();
  }
  UVOL.value = fVol();
}
// f = 0 aire limpio … 1 niebla cerrada: cuanto más hay en el aire, más se ven los haces de los faros.
export function ponBruma(f) { BRUMA = Math.min(1, Math.max(0, +f || 0)); UVOL.value = fVol(); }

// Foco único por vehículo: [intensidad, alcance, ángulo, a qué distancia apunta]
// La luz cae con la distancia más despacio que en la realidad (exponente 0,6): así alumbra igual a lo lejos y no quema de blanco lo que tiene pegado delante.
const FOCO = { cruce: [8.7, 55, 0.5, 22], carretera: [11, 130, 0.42, 70], niebla: [2.2, 16, 0.9, 8] };

// ---------- Fundir piezas en una sola geometría (posición, normal y color por vértice) ----------
function une(partes) {
  let n = 0;
  for (const p of partes) n += p.num ?? p.geo.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let k = 0;
  for (const p of partes) {
    const A = p.geo.attributes.position, N = p.geo.attributes.normal, ini = p.ini || 0, num = p.num ?? A.count;
    nm.getNormalMatrix(p.matriz);
    for (let i = ini; i < ini + num; i++, k += 3) {
      v.fromBufferAttribute(A, i).applyMatrix4(p.matriz); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
      col[k] = p.color[0]; col[k + 1] = p.color[1]; col[k + 2] = p.color[2];
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Perfil lateral: "arriba" va del bajo delantero al bajo trasero pasando por encima; los pasos de rueda se abren por debajo.
function contorno(arriba, arcos, yb) {
  const s = new THREE.Shape();
  s.moveTo(arriba[0][0], arriba[0][1]);
  for (let i = 1; i < arriba.length; i++) s.lineTo(arriba[i][0], arriba[i][1]);
  for (const a of arcos) {          // de atrás hacia delante
    const d = Math.asin((a.y - yb) / a.r);
    s.lineTo(a.x - a.r * Math.cos(d), yb);
    s.absarc(a.x, a.y, a.r, Math.PI + d, -d, true);
  }
  s.closePath();
  return s;
}
const extruye = (forma, fondo) => new THREE.ExtrudeGeometry(forma, { depth: fondo, bevelEnabled: false, curveSegments: 14 });
// Losa horizontal a partir de su planta [[x, z], ...]; queda de y = −grosor a y = 0
function losa(planta, grosor) {
  const s = new THREE.Shape();
  planta.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: grosor, bevelEnabled: false }).rotateX(Math.PI / 2);
}
function cuad(a, b, c, d) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([a, b, c, a, c, d].flatMap(p => [p.x, p.y, p.z])), 3));
  g.computeVertexNormals();
  return g;
}

// ---------- Plano de un tipo de vehículo: listas de piezas que luego se funden ----------
class Plano {
  constructor() { this.g = 0; this.listas = {}; this.ruedas = []; this.halos = []; this.espejos = []; this.remolque = false; this.faro = 0.7; unidades(); }
  _pon(m, geo, matriz, color, ini, num) { const k = this.g + '|' + m; (this.listas[k] || (this.listas[k] = [])).push({ geo, matriz, color: color === 1 ? [1, 1, 1] : rgb(color), ini, num }); }
  // m: 'chapa' (color de la carrocería; el color es 1) o 'det' (color propio)
  caja(m, color, x0, x1, y0, y1, z0, z1) {
    this._pon(m, U.caja, new THREE.Matrix4().compose(V3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), new THREE.Quaternion(), V3(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0))), color);
  }
  // listón de a a b; "ancho" es perpendicular a la normal y "grosor" va a lo largo de ella
  barra(m, color, a, b, ancho, grosor, normal) {
    const y = b.clone().sub(a), largo = y.length(); y.normalize();
    const z = normal.clone().addScaledVector(y, -normal.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    this._pon(m, U.caja, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V3(ancho, largo, grosor)), color);
  }
  // poste inclinado de caras horizontales (un paralelepípedo): "ancho" y "grosor" se miden en horizontal, el grosor hacia la normal
  poste(m, color, a, b, ancho, grosor, normal) {
    const z = V3(normal.x, 0, normal.z).normalize(), x = V3(0, 1, 0).cross(z);
    const mt = new THREE.Matrix4().makeBasis(x.multiplyScalar(ancho), b.clone().sub(a), z.multiplyScalar(grosor));
    this._pon(m, U.caja, mt.setPosition(a.clone().add(b).multiplyScalar(0.5)), color);
  }
  cilX(m, color, cx, cy, cz, r, largo) { this._pon(m, U.cilX, new THREE.Matrix4().compose(V3(cx, cy, cz), new THREE.Quaternion(), V3(largo, r, r)), color); }
  cilY(m, color, cx, cy, cz, r, alto) { this._pon(m, U.cilY, new THREE.Matrix4().compose(V3(cx, cy, cz), new THREE.Quaternion(), V3(r, alto, r)), color); }
  pieza(m, color, geo, matriz) { this._pon(m, geo, matriz || new THREE.Matrix4(), color); }
  // cuerpo extruido: las tapas (los costados, que quedan detrás de los laterales) van oscuras y el resto del color de la chapa
  cuerpo(geo, matriz) {
    const [tapas, costados] = geo.groups;
    this._pon('det', geo, matriz, BAJOS, tapas.start, tapas.count);
    this._pon('chapa', geo, matriz, 1, costados.start, costados.count);
  }
  cristal(a, b, c, d) { this._pon('cristal', cuad(a, b, c, d), new THREE.Matrix4(), 1); }
  // luz: clave de ponLuces, clase de TL, centro, tamaño, hacia dónde mira (para adelantar el destello) y tamaño del destello (0 = sin él)
  luz(clave, tl, cx, cy, cz, sx, sy, sz, n, tam) {
    const k = this.g + '|luz:' + clave;
    (this.listas[k] || (this.listas[k] = [])).push({ geo: U.caja, matriz: new THREE.Matrix4().compose(V3(cx, cy, cz), new THREE.Quaternion(), V3(sx, sy, sz)), color: TL[tl].c });
    if (tam) this.halos.push({ g: this.g, clave, tl, pos: V3(cx + n[0] * 0.1, cy + n[1] * 0.1, cz + n[2] * 0.1), tam });
  }
  rueda(x, z, r, w, dir) { this.ruedas.push({ g: this.g, x, z, r, w, dir: !!dir }); }
  espejo(n, x, y, z, ancho, alto) { this.espejos.push({ n, x, y, z, ancho, alto }); }
  cierra() {
    const geos = {};
    for (const k in this.listas) geos[k] = une(this.listas[k]);
    return { geos, ruedas: this.ruedas, halos: this.halos, espejos: this.espejos, remolque: this.remolque, faro: this.faro };
  }
}

// Pilar A del lado s (−1 izquierda, +1 derecha): pasa, a la altura del ojo, por donde dice VISION (rumbo c y anchura w vistos
// desde el ojo). hB/hT: alturas de la base y del tope; yB/yT: semiancho del habitáculo a esas alturas; pend: metros que
// avanza por metro de altura (negativo = echado hacia atrás).
function pilarA(P, V, s, hB, hT, yB, yT, pend, grosor = 0.07) {
  const pil = V.pilares[s < 0 ? 0 : 1];
  const yO = yB + (yT - yB) * (V.alto - hB) / (hT - hB), yl = -s * yO;
  const dx = (yl - V.ojo[1]) / Math.tan(pil.c * RAD), x0 = V.ojo[0] + dx;
  const ancho = 2 * Math.hypot(dx, yl - V.ojo[1]) * Math.tan(pil.w * RAD / 2);
  const base = V3(x0 + pend * (hB - V.alto), hB, s * yB), tope = V3(x0 + pend * (hT - V.alto), hT, s * yT);
  P.poste('forro', 1, base, tope, ancho, grosor, V3(V.ojo[0] - x0, 0, -V.ojo[1] - s * yO));
  return { base, tope };
}
// Pieza de perfil lateral [[x, y], ...] (cerrado) extruida a lo ancho, de z0 a z1: para formas que no sean cajas
function perfil(P, m, color, pts, z0, z1) {
  const f = new THREE.Shape(); pts.forEach((p, i) => (i ? f.lineTo(p[0], p[1]) : f.moveTo(p[0], p[1]))); f.closePath();
  P.pieza(m, color, extruye(f, z1 - z0), tras(0, 0, z0));
}
// Asiento: xt = borde trasero del cojín, yc = cara de arriba del cojín, z = centro, an = ancho, alto = respaldo sobre el cojín.
// El del conductor va sin reposacabezas: quedaría pegado a la cámara al mirar hacia atrás.
function asiento(P, xt, yc, z, an, alto, color = TAPIZ, fondo = 0.5, cabecero = true) {
  perfil(P, 'grano', color, [[xt + fondo, yc - 0.015], [xt + fondo + 0.025, yc - 0.06], [xt + fondo, yc - 0.13], [xt - 0.02, yc - 0.13], [xt - 0.06, yc - 0.05],
    [xt - 0.16, yc + alto - 0.03], [xt - 0.14, yc + alto + 0.015], [xt - 0.08, yc + alto], [xt + 0.06, yc + 0.04], [xt + 0.13, yc + 0.005]], z - an / 2, z + an / 2);
  const osc = rgb(color, 0.72);      // pétalos laterales, un punto más oscuros
  for (const s of [-1, 1]) perfil(P, 'grano', osc, [[xt + fondo - 0.02, yc + 0.02], [xt + fondo, yc - 0.05], [xt + 0.1, yc - 0.05], [xt - 0.02, yc + 0.1], [xt - 0.13, yc + alto - 0.1], [xt - 0.06, yc + alto - 0.1], [xt + 0.1, yc + 0.07]],
    z + s * an / 2 - (s > 0 ? 0.05 : 0), z + s * an / 2 + (s > 0 ? 0 : 0.05));
  if (cabecero) for (let k = 0; k < Math.max(1, Math.round(an / 0.55)); k++) {
    const n = Math.max(1, Math.round(an / 0.55)), zc = z - an / 2 + an * (k + 0.5) / n;
    perfil(P, 'grano', color, [[xt - 0.175, yc + alto + 0.05], [xt - 0.2, yc + alto + 0.19], [xt - 0.17, yc + alto + 0.235], [xt - 0.11, yc + alto + 0.22], [xt - 0.09, yc + alto + 0.06]], zc - 0.125, zc + 0.125);
    P.caja('det', NEGRO, xt - 0.15, xt - 0.13, yc + alto, yc + alto + 0.07, zc - 0.07, zc - 0.055); P.caja('det', NEGRO, xt - 0.15, xt - 0.13, yc + alto, yc + alto + 0.07, zc + 0.055, zc + 0.07);
  }
}
// Volante: centro, radio y grados que se tumba respecto a la vertical. Aro, tres radios, almohadilla, columna y mandos.
function volante(P, c, r, incl) {
  const t = incl * RAD, n = V3(-Math.cos(t), Math.sin(t), 0), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n);
  const e1 = V3(0, 0, 1), e2 = new THREE.Vector3().crossVectors(n, e1); if (e2.y < 0) e2.negate();      // e2: «arriba» dentro del plano del aro
  const en = (d, k) => c.clone().addScaledVector(d, k);
  P.pieza('grano', 0x17181b, U.aro, new THREE.Matrix4().compose(c, q, V3(r, r, r)));
  for (const d of [e1, e1.clone().negate(), e2.clone().negate()]) P.barra('grano', 0x1e2024, en(d, r * 0.25), en(d, r * 0.96), r * 0.24, 0.022, n);
  P.pieza('grano', 0x1b1d21, U.cilZ, new THREE.Matrix4().compose(en(n, -0.012), q, V3(r * 0.37, r * 0.37, 0.05)));
  P.pieza('det', PLATA, U.cilZ, new THREE.Matrix4().compose(en(n, 0.012), q, V3(r * 0.09, r * 0.09, 0.006)));
  P.barra('det', NEGRO, en(n, -0.02), en(n, -0.42), 0.075, 0.075, e1);
  for (const s of [-1, 1]) P.barra('det', NEGRO, en(n, -0.09), en(n, -0.09).addScaledVector(e1, s * r * 1.05).addScaledVector(e2, 0.02), 0.022, 0.016, n);   // mandos de luces y limpias
}
// Salpicadero: xf = pie del parabrisas, xc = cara que mira al conductor, yt = alto, yb = borde de abajo, z0..z1 = ancho,
// zc = z del conductor, zs = z de la consola central. Perfil redondeado, visera con los relojes, pantalla, aireadores y moldura.
function salpicadero(P, o) {
  const { xf, xc, yt, yb, z0, z1, zc, zs = 0 } = o, I = new THREE.Quaternion(), M = (x, y, z, sx, sy, sz) => new THREE.Matrix4().compose(V3(x, y, z), I, V3(sx, sy, sz));
  perfil(P, 'grano', 0x1c1e22, [[xf, yt - 0.03], [xc + 0.25, yt], [xc + 0.1, yt - 0.005], [xc + 0.035, yt - 0.035], [xc + 0.005, yt - 0.095], [xc, yt - 0.19], [xc + 0.04, yb + 0.03], [xc + 0.16, yb], [xf, yb]], z0, z1);
  P.pieza('grano', 0x16171a, U.cilX, M(xc + 0.15, yt - 0.02, zc, 0.27, 0.085, 0.2));                                  // visera del cuadro
  P.pieza('det', 0x0a0b0d, U.cilX, M(xc + 0.012, yt - 0.02, zc, 0.012, 0.062, 0.175));                              // fondo del cuadro
  for (const s of [-1, 1]) {
    P.pieza('det', PLATA, U.cilX, M(xc + 0.006, yt - 0.025, zc + s * 0.082, 0.004, 0.05, 0.05));                    // aro del reloj
    P.pieza('det', 0x101114, U.cilX, M(xc + 0.004, yt - 0.025, zc + s * 0.082, 0.005, 0.044, 0.044));
    P.barra('det', 0xd9482b, V3(xc, yt - 0.025, zc + s * 0.082), V3(xc, yt + 0.008, zc + s * (0.082 - 0.022)), 0.005, 0.003, V3(1, 0, 0));   // aguja
    P.pieza('det', 0x0c0d0f, U.cilX, M(xc + 0.012, yt - 0.075, s > 0 ? z1 - 0.1 : z0 + 0.1, 0.012, 0.042, 0.042));  // aireadores de los extremos
    P.pieza('det', 0x34383e, U.cilX, M(xc + 0.014, yt - 0.075, s > 0 ? z1 - 0.1 : z0 + 0.1, 0.008, 0.049, 0.049));
  }
  // consola central: pantalla, aireadores y mandos
  P.caja('det', 0x0b0d10, xc - 0.004, xc + 0.03, yt - 0.165, yt - 0.03, zs - 0.13, zs + 0.13);
  P.caja('det', 0x16263a, xc - 0.006, xc, yt - 0.155, yt - 0.04, zs - 0.12, zs + 0.12);
  for (const s of [-1, 1]) { P.caja('det', 0x0c0d0f, xc - 0.002, xc + 0.03, yt - 0.225, yt - 0.18, zs + s * 0.07 - 0.055, zs + s * 0.07 + 0.055); P.pieza('det', PLATA, U.cilX, M(xc + 0.012, yb + 0.07, zs + s * 0.07, 0.02, 0.018, 0.018)); }
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) P.caja('det', 0x30343a, xc - 0.004, xc + 0.01, yt - 0.218 + k * 0.012, yt - 0.214 + k * 0.012, zs + s * 0.07 - 0.05, zs + s * 0.07 + 0.05);
  // moldura decorativa del lado del acompañante
  const za = Math.max(zc, zs) + 0.2;
  if (z1 - za > 0.3) P.caja('det', 0x4a4f57, xc - 0.003, xc + 0.02, yt - 0.135, yt - 0.115, za, z1 - 0.2);
}
// Retrovisor exterior: carcasa centrada donde dice VISION, brazo hasta la carrocería y cristal mirando atrás
function retrovisor(P, e, an, al, zCarr, m, color) {
  const [x, yl] = e.pos, z = -yl, s = Math.sign(z), y = e.alto;
  // carcasa ovalada (un cilindro achatado) que envuelve el cristal
  P.pieza(m, color, U.cilX, new THREE.Matrix4().compose(V3(x + 0.0025, y, z), new THREE.Quaternion(), V3(0.095, al * 0.6 + 0.012, an * 0.6 + 0.012)));
  if (Math.abs(z) - an / 2 > zCarr) P.caja(m, color, x - 0.02, x + 0.03, y - 0.03, y + 0.03, s * (zCarr - 0.02), s * (Math.abs(z) - an / 2));
  P.espejo(e.n, x - 0.049, y, z, an, al);
}

// ---------- Turismo ----------
function planoTurismo(P) {
  const T = TIPOS.turismo, V = VISION.turismo, L2 = T.L / 2, W2 = T.W / 2;
  const yb = 0.22, cint = 0.93, hT = 1.42, rr = 0.32, xr = 1.32;
  const arcos = [{ x: -xr, y: rr, r: 0.385 }, { x: xr, y: rr, r: 0.385 }];
  const morro = [[L2 - 0.06, yb], [L2, 0.34], [L2, 0.66], [L2 - 0.08, 0.80], [1.24, cint]];
  const cola = [[-1.76, cint], [-L2 + 0.06, 0.91], [-L2, 0.80], [-L2, 0.36], [-L2 + 0.07, yb]];
  const lat = extruye(contorno([...morro, ...cola], arcos, yb), 0.05);
  P.pieza('chapa', 1, lat, tras(0, 0, -W2)); P.pieza('chapa', 1, lat, tras(0, 0, W2 - 0.05));
  // cuerpo central con el hueco del habitáculo
  P.cuerpo(extruye(contorno([...morro, [1.02, cint], [1.02, 0.70], [0.88, 0.32], [-0.88, 0.32], [-0.98, cint], ...cola], [], yb), T.W - 0.1), tras(0, 0, -W2 + 0.05));
  // pilares, techo y cristales
  const A = { [-1]: pilarA(P, V, -1, cint, hT, 0.87, 0.74, -1.2), 1: pilarA(P, V, 1, cint, hT, 0.87, 0.74, -1.2) };
  P.pieza('forro', 1, losa([[A[-1].tope.x + 0.06, -0.77], [A[1].tope.x + 0.06, 0.77], [-1.37, 0.77], [-1.37, -0.77]], 0.055), tras(0, hT + 0.035, 0));
  P.cristal(A[-1].base, A[1].base, A[1].tope, A[-1].tope);
  P.cristal(V3(-1.8, cint, -0.84), V3(-1.8, cint, 0.84), V3(-1.37, hT - 0.01, 0.72), V3(-1.37, hT - 0.01, -0.72));
  P.caja('grano', 0x1a1c1f, -1.79, -0.98, cint - 0.004, cint + 0.006, -0.85, 0.85);                             // bandeja trasera
  for (const s of [-1, 1]) {
    P.poste('forro', 1, V3(-0.14, cint, s * 0.87), V3(-0.14, hT, s * 0.74), 0.1, 0.06, V3(0, 0, s));          // pilar B
    P.poste('forro', 1, V3(-1.72, cint, s * 0.87), V3(-1.3, hT, s * 0.74), 0.26, 0.06, V3(0, 0, s));           // pilar C
    P.cristal(A[s].base, V3(-1.7, cint, s * 0.865), V3(-1.28, hT, s * 0.735), A[s].tope);
    // puerta por dentro, juntas de las puertas, manetas y taloneras
    P.caja('grano', INTERIOR, -0.97, 1.02, 0.33, cint, s * 0.83, s * 0.852);
    P.caja('grano', 0x191b1e, -0.97, 1.02, cint - 0.035, cint + 0.006, s * 0.80, s * (W2 - 0.002));                     // remate de la ventanilla
    for (const [x0, x1] of [[-0.02, 0.8], [-0.95, -0.25]]) {                                                   // reposabrazos, tirador y altavoz de cada puerta
      perfil(P, 'grano', 0x1b1d21, [[x1, 0.66], [x1 - 0.04, 0.7], [x0 + 0.04, 0.7], [x0, 0.66], [x0 + 0.04, 0.6], [x1 - 0.04, 0.6]], s > 0 ? 0.775 : -0.83, s > 0 ? 0.83 : -0.775);
      P.caja('det', PLATA, x1 - 0.22, x1 - 0.1, 0.775, 0.795, s * 0.822, s * 0.83);
      P.pieza('det', 0x0e0f11, U.cilZ, new THREE.Matrix4().compose(V3(x1 - 0.12, 0.47, s * 0.829), new THREE.Quaternion(), V3(0.075, 0.075, 0.004)));
    }
    P.caja('det', 0x2c3036, A[s].tope.x - 0.2, A[s].tope.x - 0.03, hT - 0.045, hT - 0.022, s * 0.14, s * 0.62);  // parasol
    for (const x of [1.0, -0.14, -1.0]) P.caja('det', NEGRO, x - 0.006, x + 0.006, 0.32, cint, s * W2, s * (W2 + 0.004));
    for (const x of [-0.02, -0.88]) P.caja('det', GRIS, x - 0.07, x + 0.07, 0.82, 0.845, s * W2, s * (W2 + 0.02));
    P.caja('det', NEGRO, -0.92, 0.92, yb, 0.3, s * W2, s * (W2 + 0.006));
    P.rueda(xr, s * 0.77, rr, 0.22, true); P.rueda(-xr, s * 0.77, rr, 0.22, false);
  }
  // interior: moqueta, forros del hueco, salpicadero, túnel con la palanca, volante y asientos
  P.caja('grano', MOQUETA, -0.9, 0.9, 0.32, 0.335, -0.84, 0.84);
  P.caja('grano', MOQUETA, 0.84, 0.9, 0.33, 0.7, -0.84, 0.84); P.caja('grano', MOQUETA, -1.0, -0.94, 0.33, cint, -0.84, 0.84);
  salpicadero(P, { xf: 1.29, xc: 0.70, yt: 0.955, yb: 0.66, z0: -0.85, z1: 0.85, zc: -V.ojo[1], zs: 0 });
  perfil(P, 'grano', 0x1f2226, [[0.76, 0.68], [0.6, 0.57], [0.25, 0.53], [-0.32, 0.57], [-0.32, 0.33], [0.9, 0.33]], -0.11, 0.11);
  P.cilY('det', NEGRO, 0.36, 0.6, 0, 0.011, 0.13); P.cilY('grano', 0x17181b, 0.36, 0.675, 0, 0.026, 0.04);
  P.barra('det', NEGRO, V3(0.02, 0.56, 0.05), V3(0.2, 0.61, 0.05), 0.03, 0.025, V3(0, 1, 0));                 // freno de mano
  volante(P, V3(0.62, 0.85, -V.ojo[1]), 0.175, 24);
  asiento(P, -0.22, 0.50, -V.ojo[1], 0.5, 0.55, TAPIZ, 0.5, false); asiento(P, -0.22, 0.50, V.ojo[1], 0.5, 0.55);
  asiento(P, -0.9, 0.50, 0, 1.6, 0.5, TAPIZ, 0.45);
  // retrovisores
  for (const e of V.espejos) {
    if (e.n === 'int') {
      P.caja('det', NEGRO, e.pos[0] + 0.002, e.pos[0] + 0.03, e.alto - 0.04, e.alto + 0.04, -0.125, 0.125);
      P.caja('det', NEGRO, e.pos[0] + 0.02, e.pos[0] + 0.05, e.alto + 0.03, hT - 0.015, -0.015, 0.015);
      P.espejo('int', e.pos[0], e.alto, 0, 0.23, 0.065);
    } else {
      retrovisor(P, e, 0.18, 0.11, W2, 'chapa', 1);
      const s = e.n === 'izq' ? -1 : 1;
      P.luz(s < 0 ? 'intIzq' : 'intDer', 'ambar', e.pos[0] + 0.04, e.alto, s * 1.06, 0.035, 0.03, 0.08, [0.4, 0, s], 0.28);   // repetidor
    }
  }
  // frontal y trasera
  P.caja('det', NEGRO, L2 - 0.05, L2 + 0.004, 0.24, 0.44, -0.8, 0.8);
  P.caja('det', NEGRO, L2 - 0.02, L2 + 0.006, 0.50, 0.66, -0.4, 0.4);
  P.caja('det', PLACA, L2, L2 + 0.012, 0.345, 0.455, -0.26, 0.26);
  P.caja('det', NEGRO, -L2 - 0.004, -L2 + 0.05, 0.24, 0.42, -0.8, 0.8);
  P.caja('det', PLACA, -L2 - 0.012, -L2, 0.48, 0.59, -0.26, 0.26);
  const f = [1, 0, 0], t = [-1, 0, 0];
  for (const s of [-1, 1]) {
    const int = s < 0 ? 'intIzq' : 'intDer';
    P.luz('cruce', 'faro', L2 - 0.01, 0.62, s * 0.69, 0.05, 0.11, 0.2, f, 0.9);
    P.luz('carretera', 'faro', L2 - 0.01, 0.62, s * 0.5, 0.05, 0.11, 0.16, f, 1.3);
    P.luz('pos', 'posB', L2 - 0.01, 0.54, s * 0.6, 0.05, 0.025, 0.38, f, 0.3);
    P.luz(int, 'ambar', L2 - 0.025, 0.62, s * 0.84, 0.07, 0.11, 0.075, [0.8, 0, s * 0.6], 0.5);
    P.luz('nieblaDel', 'faro', L2 - 0.005, 0.37, s * 0.66, 0.04, 0.07, 0.16, f, 0.7);
    P.luz(int, 'ambar', -L2 + 0.02, 0.715, s * 0.84, 0.06, 0.17, 0.09, [-0.8, 0, s * 0.6], 0.5);
    P.luz('freno', 'freno', -L2 + 0.01, 0.76, s * 0.68, 0.05, 0.08, 0.2, t, 0.75);
    P.luz('pos', 'roja', -L2 + 0.01, 0.67, s * 0.68, 0.05, 0.07, 0.2, t, 0.4);
    P.luz('atras', 'atras', -L2 + 0.01, 0.715, s * 0.5, 0.05, 0.17, 0.12, t, 0.55);
  }
  P.luz('freno', 'freno', -1.385, hT + 0.01, 0, 0.04, 0.03, 0.42, t, 0.5);            // tercera luz de freno
  P.luz('nieblaTras', 'niebla', -L2 + 0.005, 0.33, -0.55, 0.04, 0.06, 0.16, t, 1.1);  // antiniebla trasero, solo a la izquierda
  P.faro = 0.62;
}

// ---------- Furgoneta ----------
function planoFurgo(P) {
  const T = TIPOS.furgo, V = VISION.furgo, L2 = T.L / 2, W2 = T.W / 2;
  const yb = 0.26, cint = 1.16, hT = 2.2, alto = 2.35, rr = 0.35, xd = 1.78, xt = -1.62, xB = 0.70, suelo = 0.72;
  const arcos = [{ x: xt, y: rr, r: 0.43 }, { x: xd, y: rr, r: 0.43 }];
  const morro = [[L2 - 0.06, yb], [L2, 0.40], [L2, 1.02], [L2 - 0.08, cint]];
  const caja = [[xB, alto], [-L2 + 0.04, alto], [-L2, alto - 0.05], [-L2, 0.40], [-L2 + 0.06, yb]];
  const lat = extruye(contorno([...morro, [xB, cint], ...caja], arcos, yb), 0.05);
  P.pieza('chapa', 1, lat, tras(0, 0, -W2)); P.pieza('chapa', 1, lat, tras(0, 0, W2 - 0.05));
  P.cuerpo(extruye(contorno([...morro, [2.2, cint], [2.2, suelo], [xB, suelo], ...caja], [], yb), T.W - 0.1), tras(0, 0, -W2 + 0.05));
  const A = { [-1]: pilarA(P, V, -1, cint, hT, 0.97, 0.91, -0.42, 0.08), 1: pilarA(P, V, 1, cint, hT, 0.97, 0.91, -0.42, 0.08) };
  P.pieza('forro', 1, losa([[A[-1].tope.x + 0.07, -0.94], [A[1].tope.x + 0.07, 0.94], [xB, W2], [xB, -W2]], alto - hT + 0.02), tras(0, alto, 0));
  P.cristal(A[-1].base, A[1].base, A[1].tope, A[-1].tope);
  for (const s of [-1, 1]) {
    P.cristal(A[s].base, V3(xB, cint, s * 0.965), V3(xB, hT, s * 0.905), A[s].tope);
    P.caja('grano', INTERIOR, xB, 2.62, suelo, cint, s * 0.93, s * 0.952);
    P.caja('det', NEGRO, 2.2 - 0.006, 2.2 + 0.006, 0.45, cint, s * W2, s * (W2 + 0.004));
    P.caja('det', NEGRO, xB - 0.006, xB + 0.006, 0.45, alto - 0.1, s * W2, s * (W2 + 0.004));
    P.caja('det', GRIS, 0.82, 0.96, 1.02, 1.05, s * W2, s * (W2 + 0.02));
    P.caja('det', NEGRO, xt + 0.45, xd - 0.45, yb, 0.36, s * W2, s * (W2 + 0.006));
    P.rueda(xd, s * 0.86, rr, 0.24, true); P.rueda(xt, s * 0.86, rr, 0.24, false);
  }
  P.caja('det', NEGRO, -0.75, -0.738, 0.45, alto - 0.1, W2, W2 + 0.004);            // puerta corredera, lado derecho
  P.caja('det', NEGRO, -0.75, xB, alto - 0.13, alto - 0.118, W2, W2 + 0.004);
  // interior de la cabina
  P.caja('grano', MOQUETA, xB, 2.2, suelo, suelo + 0.015, -0.95, 0.95);
  salpicadero(P, { xf: 2.61, xc: 1.9, yt: cint + 0.03, yb: 0.92, z0: -0.95, z1: 0.95, zc: -V.ojo[1], zs: 0.05 });
  volante(P, V3(1.76, 1.24, -V.ojo[1]), 0.2, 38);
  asiento(P, 1.02, 0.87, -V.ojo[1], 0.5, 0.6, TAPIZ, 0.5, false);
  asiento(P, 1.02, 0.87, 0.42, 0.9, 0.6);
  for (const e of V.espejos) retrovisor(P, e, 0.16, 0.3, W2, 'det', NEGRO);
  // frontal
  P.caja('det', NEGRO, L2 - 0.05, L2 + 0.005, yb, 0.54, -W2, W2);
  P.caja('det', NEGRO, L2 - 0.02, L2 + 0.006, 0.74, 0.94, -0.42, 0.42);
  P.caja('det', PLACA, L2 + 0.004, L2 + 0.013, 0.34, 0.45, -0.26, 0.26);
  // trasera: paragolpes, junta de las dos puertas, manetas y matrícula
  P.caja('det', NEGRO, -L2 - 0.005, -L2 + 0.05, yb, 0.52, -W2, W2);
  P.caja('det', NEGRO, -L2 - 0.004, -L2, 0.54, alto - 0.12, -0.007, 0.007);
  P.caja('det', GRIS, -L2 - 0.02, -L2, 1.05, 1.2, 0.03, 0.06);
  P.caja('det', PLACA, -L2 - 0.013, -L2 - 0.004, 0.62, 0.73, -0.56, -0.04);
  const f = [1, 0, 0], t = [-1, 0, 0];
  for (const s of [-1, 1]) {
    const int = s < 0 ? 'intIzq' : 'intDer';
    P.luz('cruce', 'faro', L2 - 0.01, 0.84, s * 0.76, 0.05, 0.14, 0.2, f, 0.95);
    P.luz('carretera', 'faro', L2 - 0.01, 0.84, s * 0.56, 0.05, 0.14, 0.16, f, 1.35);
    P.luz('pos', 'posB', L2 - 0.01, 0.94, s * 0.66, 0.05, 0.025, 0.38, f, 0.3);
    P.luz(int, 'ambar', L2 - 0.025, 0.84, s * 0.93, 0.07, 0.14, 0.11, [0.8, 0, s * 0.6], 0.55);
    P.luz('nieblaDel', 'faro', L2 - 0.003, 0.4, s * 0.7, 0.04, 0.07, 0.18, f, 0.7);
    P.luz(int, 'ambar', 2.38, 0.98, s * W2, 0.09, 0.04, 0.03, [0, 0, s], 0.28);                    // repetidor en la aleta
    // columna trasera: marcha atrás, intermitente, posición y freno
    P.luz('atras', 'atras', -L2 + 0.01, 0.86, s * 0.89, 0.05, 0.12, 0.16, t, 0.55);
    P.luz(int, 'ambar', -L2 + 0.01, 1.0, s * 0.89, 0.05, 0.12, 0.16, [-0.8, 0, s * 0.6], 0.55);
    P.luz('pos', 'roja', -L2 + 0.01, 1.14, s * 0.89, 0.05, 0.12, 0.16, t, 0.42);
    P.luz('freno', 'freno', -L2 + 0.01, 1.28, s * 0.89, 0.05, 0.12, 0.16, t, 0.8);
    // gálibo: blancas delante arriba, rojas detrás arriba y ámbar en el costado
    P.luz('pos', 'posB', (A[-1].tope.x + A[1].tope.x) / 2 + s * 0.8 * (A[1].tope.x - A[-1].tope.x) / 1.88 + 0.065, alto - 0.07, s * 0.8, 0.04, 0.04, 0.1, f, 0.26);
    P.luz('pos', 'roja', -L2 + 0.005, alto - 0.12, s * 0.9, 0.04, 0.05, 0.1, t, 0.3);
    for (const x of [0.2, -0.95]) P.luz('pos', 'ambarS', x, 0.62, s * W2, 0.09, 0.04, 0.03, [0, 0, s], 0.24);
  }
  P.luz('freno', 'freno', -L2 + 0.005, alto - 0.09, 0, 0.04, 0.04, 0.36, t, 0.5);
  P.luz('nieblaTras', 'niebla', -L2 + 0.002, 0.42, -0.62, 0.04, 0.07, 0.18, t, 1.1);
  P.faro = 0.84;
}

// ---------- Autobús ----------
function planoBus(P) {
  const T = TIPOS.bus, V = VISION.bus, L2 = T.L / 2, W2 = T.W / 2;
  const yb = 0.30, cint = 1.25, hT = 2.8, alto = 3.08, rr = 0.5, xd = 3.3, xt = -2.9, suelo = 0.85, xF = -5.6;
  const arcos = [{ x: xt, y: rr, r: 0.6 }, { x: xd, y: rr, r: 0.6 }];
  const morro = [[L2 - 0.06, yb], [L2, 0.42], [L2, cint]];
  const lat = extruye(contorno([...morro, [-L2, cint], [-L2, 0.5], [-L2 + 0.08, yb]], arcos, yb), 0.05);
  P.pieza('chapa', 1, lat, tras(0, 0, -W2)); P.pieza('chapa', 1, lat, tras(0, 0, W2 - 0.05));
  P.cuerpo(extruye(contorno([...morro, [5.72, cint], [5.72, suelo], [xF, suelo], [xF, alto], [-L2 + 0.06, alto], [-L2, alto - 0.13], [-L2, 0.5], [-L2 + 0.08, yb]], [], yb), T.W - 0.1), tras(0, 0, -W2 + 0.05));
  const A = { [-1]: pilarA(P, V, -1, cint, hT, 1.225, 1.2, -0.15, 0.09), 1: pilarA(P, V, 1, cint, hT, 1.225, 1.2, -0.15, 0.09) };
  const xTecho = z => (A[-1].tope.x + A[1].tope.x) / 2 + z * (A[1].tope.x - A[-1].tope.x) / 2.5 + 0.07;   // borde delantero del techo
  P.pieza('forro', 1, losa([[xTecho(-1.25), -1.25], [xTecho(1.25), 1.25], [xF, W2], [xF, -W2]], alto - hT + 0.02), tras(0, alto, 0));
  P.barra('det', NEGRO, V3(xTecho(-0.95) + 0.006, 2.93, -0.95), V3(xTecho(0.95) + 0.006, 2.93, 0.95), 0.2, 0.012, V3(1, 0, 0));   // letrero de destino
  P.cristal(A[-1].base, A[1].base, A[1].tope, A[-1].tope);
  for (const s of [-1, 1]) {
    P.cristal(A[s].base, V3(xF, cint, s * 1.235), V3(xF, hT, s * 1.215), A[s].tope);
    for (const x of [4.3, 2.9, 1.5, 0.1, -1.3, -2.7, -4.1]) P.poste('forro', 1, V3(x, cint, s * 1.24), V3(x, hT, s * 1.22), 0.12, 0.06, V3(0, 0, s));
    P.caja('chapa', 1, -L2, xF, cint, alto, s * (W2 - 0.05), s * W2);                       // esquina trasera
    P.caja('det', INTERIOR, xF, 5.72, suelo, cint, s * 1.2, s * 1.224);
    P.caja('det', INTERIOR, 2.6, 4.0, suelo, 1.15, s * 0.85, s * 1.22);                      // cajas de los pasos de rueda
    P.caja('det', INTERIOR, -3.65, -2.15, suelo, 1.15, s * 0.62, s * 1.22);
    P.rueda(xd, s * 1.105, rr, 0.3, true); P.rueda(xt, s * 0.98, rr, 0.55, false);
  }
  // puertas (lado derecho): hoja oscura hasta la cintura y marco
  for (const [x0, x1] of [[4.45, 5.65], [-0.95, 0.45]]) {
    P.caja('det', 0x20242a, x0, x1, 0.4, cint, W2, W2 + 0.005);
    for (const x of [x0, (x0 + x1) / 2, x1]) P.poste('det', NEGRO, V3(x, cint, 1.245), V3(x, hT, 1.225), 0.05, 0.07, V3(0, 0, 1));
  }
  // interior: suelo, puesto de conducción delante a la izquierda, mampara y asientos
  P.caja('det', 0x34373c, xF, 5.72, suelo, suelo + 0.015, -1.22, 1.22);
  P.caja('det', INTERIOR, 5.45, L2 - 0.005, 1.19, cint + 0.02, -1.22, 1.22);
  P.caja('det', INTERIOR, 5.3, 5.72, 0.98, cint + 0.02, -1.22, -0.1);
  P.caja('det', NEGRO, 5.36, 5.6, cint + 0.02, 1.37, -V.ojo[1] - 0.25, -V.ojo[1] + 0.25);
  volante(P, V3(5.4, 1.53, -V.ojo[1]), 0.24, 55);
  P.caja('det', NEGRO, 4.8, 5.15, suelo, 1.17, -V.ojo[1] - 0.2, -V.ojo[1] + 0.2);
  asiento(P, 4.72, 1.29, -V.ojo[1], 0.5, 0.68, TAPIZ, 0.5, false);
  P.caja('det', INTERIOR, 4.36, 4.4, suelo, 1.9, -1.22, -0.2);
  const AZUL = 0x2c4a78;
  const fila = (x, s) => { P.caja('det', AZUL, x, x + 0.42, 1.25, 1.33, s * 0.4, s * 1.19); P.caja('det', AZUL, x - 0.03, x + 0.05, 1.33, 1.95, s * 0.4, s * 1.19); };
  for (const x of [3.4, 2.5, 1.6, 0.7, -0.2, -1.1, -2.0, -2.9, -3.8, -4.7]) fila(x, -1);
  for (const x of [3.4, 2.5, 1.6, -2.0, -2.9, -3.8, -4.7]) fila(x, 1);
  P.caja('det', AZUL, xF, xF + 0.45, 1.25, 1.33, -1.19, 1.19); P.caja('det', AZUL, xF, xF + 0.08, 1.33, 1.95, -1.19, 1.19);
  // retrovisores colgados de las esquinas del techo
  for (const e of V.espejos) {
    const s = e.n === 'izq' ? -1 : 1;
    P.caja('det', NEGRO, e.pos[0] - 0.045, e.pos[0] + 0.05, e.alto - 0.22, e.alto + 0.22, -e.pos[1] - 0.1, -e.pos[1] + 0.1);
    P.barra('det', NEGRO, V3(xTecho(s * 1.2) - 0.1, hT - 0.02, s * 1.22), V3(e.pos[0], e.alto + 0.2, -e.pos[1]), 0.05, 0.05, V3(1, 0, 0));
    P.espejo(e.n, e.pos[0] - 0.049, e.alto, -e.pos[1], 0.17, 0.4);
  }
  // frontal y trasera
  P.caja('det', NEGRO, L2 - 0.05, L2 + 0.005, yb, 0.62, -W2, W2);
  P.caja('det', PLACA, L2 + 0.004, L2 + 0.013, 0.4, 0.51, -0.26, 0.26);
  P.caja('det', NEGRO, -L2 - 0.005, -L2 + 0.05, yb, 0.62, -W2, W2);
  P.caja('det', 0x15181c, -L2 - 0.006, -L2, 1.65, 2.6, -0.95, 0.95);                          // luneta trasera (oscura)
  P.caja('det', NEGRO, -L2 - 0.005, -L2, 0.7, 1.0, -0.6, 0.6);                                // rejilla del motor
  P.caja('det', PLACA, -L2 - 0.014, -L2 - 0.005, 1.08, 1.19, -0.26, 0.26);
  const f = [1, 0, 0], t = [-1, 0, 0];
  for (const s of [-1, 1]) {
    const int = s < 0 ? 'intIzq' : 'intDer';
    P.luz('cruce', 'faro', L2 - 0.01, 0.86, s * 0.98, 0.05, 0.14, 0.22, f, 1.0);
    P.luz('carretera', 'faro', L2 - 0.01, 0.86, s * 0.74, 0.05, 0.14, 0.18, f, 1.4);
    P.luz('pos', 'posB', L2 - 0.01, 0.97, s * 0.86, 0.05, 0.025, 0.44, f, 0.32);
    P.luz(int, 'ambar', L2 - 0.025, 0.86, s * 1.2, 0.07, 0.14, 0.13, [0.8, 0, s * 0.6], 0.6);
    P.luz('nieblaDel', 'faro', L2 - 0.003, 0.46, s * 0.85, 0.04, 0.08, 0.2, f, 0.75);
    P.luz(int, 'ambar', 4.15, 1.02, s * W2, 0.1, 0.05, 0.03, [0, 0, s], 0.3);
    P.luz('atras', 'atras', -L2 + 0.01, 0.95, s * 1.08, 0.05, 0.13, 0.18, t, 0.6);
    P.luz(int, 'ambar', -L2 + 0.01, 1.11, s * 1.08, 0.05, 0.13, 0.18, [-0.8, 0, s * 0.6], 0.6);
    P.luz('pos', 'roja', -L2 + 0.01, 1.27, s * 1.08, 0.05, 0.13, 0.18, t, 0.45);
    P.luz('freno', 'freno', -L2 + 0.01, 1.43, s * 1.08, 0.05, 0.13, 0.18, t, 0.85);
    P.luz('pos', 'posB', xTecho(s * 1.05) + 0.005, 2.99, s * 1.05, 0.04, 0.05, 0.12, f, 0.28);
    P.luz('pos', 'roja', -L2 + 0.005, 2.97, s * 1.12, 0.04, 0.06, 0.12, t, 0.32);
    for (const x of [1.3, -1.6, -4.8]) P.luz('pos', 'ambarS', x, 0.74, s * W2, 0.1, 0.05, 0.03, [0, 0, s], 0.26);
  }
  P.luz('freno', 'freno', -L2 + 0.004, 2.82, 0, 0.04, 0.05, 0.5, t, 0.55);
  P.luz('nieblaTras', 'niebla', -L2 + 0.002, 0.74, -0.85, 0.04, 0.08, 0.2, t, 1.15);
  P.faro = 0.86;
}

// ---------- Camión articulado: tractora (grupo 0) y semirremolque (grupo 1) ----------
function planoCamion(P) {
  const T = TIPOS.camion, V = VISION.camion, L2 = T.L / 2, W2 = T.W / 2, R = T.rem;
  const yb = 0.48, cint = 1.95, hT = 3.22, alto = 3.45, suelo = 1.5, xC = 0.8, xB = 1.85, xM = 1.55;   // xC: trasera de la cabina; xB: pilar B; xM: mampara
  const rd = 0.52, xd = 1.6, ejesT = [-0.9, -2.2];
  const morro = [[L2 - 0.06, yb], [L2, 0.6], [L2, cint]];
  const lat = extruye(contorno([...morro, [xB, cint], [xB, alto], [xC, alto], [xC, yb]], [{ x: xd, y: rd, r: 0.62 }], yb), 0.05);
  P.pieza('chapa', 1, lat, tras(0, 0, -W2)); P.pieza('chapa', 1, lat, tras(0, 0, W2 - 0.05));
  P.cuerpo(extruye(contorno([...morro, [2.74, cint], [2.74, suelo], [xM, suelo], [xM, alto], [xC, alto], [xC, yb]], [], yb), T.W - 0.1), tras(0, 0, -W2 + 0.05));
  const A = { [-1]: pilarA(P, V, -1, cint, hT, 1.2, 1.15, -0.07, 0.09), 1: pilarA(P, V, 1, cint, hT, 1.2, 1.15, -0.07, 0.09) };
  const xTecho = z => (A[-1].tope.x + A[1].tope.x) / 2 + z * (A[1].tope.x - A[-1].tope.x) / 2.4 + 0.07;
  P.pieza('forro', 1, losa([[xTecho(-1.2), -1.2], [xTecho(1.2), 1.2], [xM, W2], [xM, -W2]], alto - hT + 0.02), tras(0, alto, 0));
  P.barra('chapa', 1, V3(2.55, alto, 0), V3(0.92, 3.95, 0), 2.3, 0.06, V3(0, 1, 0));                    // deflector del techo
  P.cristal(A[-1].base, A[1].base, A[1].tope, A[-1].tope);
  for (const s of [-1, 1]) {
    P.cristal(A[s].base, V3(xB, cint, s * 1.2), V3(xB, hT, s * 1.15), A[s].tope);
    P.caja('forro', 1, xM, xB, cint, hT, s * 1.14, s * 1.2);                                              // pared de la litera por dentro
    P.caja('forro', 1, xB, xB + 0.012, cint, alto - 0.02, s * 1.14, s * (W2 - 0.002));                    // canto del montante B
    P.caja('grano', INTERIOR, xM, 2.95, suelo, cint, s * 1.18, s * 1.203);
    P.caja('grano', 0x191b1e, xB, 2.95, cint - 0.04, cint + 0.006, s * 1.14, s * (W2 - 0.002));
    perfil(P, 'grano', 0x1b1d21, [[2.8, 1.82], [2.76, 1.86], [2.0, 1.86], [1.96, 1.82], [2.0, 1.76], [2.76, 1.76]], s > 0 ? 1.11 : -1.18, s > 0 ? 1.18 : -1.11);   // reposabrazos de la puerta
    P.caja('det', 0x2c3036, xTecho(s * 0.65) - 0.24, xTecho(s * 0.65) - 0.04, hT - 0.03, hT - 0.005, s * 0.2, s * 1.05);                                      // parasol
    P.caja('det', NEGRO, xB - 0.006, xB + 0.006, 1.05, alto - 0.15, s * W2, s * (W2 + 0.004));
    P.caja('det', NEGRO, 2.94, 2.952, 1.05, cint, s * W2, s * (W2 + 0.004));
    P.caja('det', GRIS, 1.95, 2.1, 1.75, 1.78, s * W2, s * (W2 + 0.02));
    P.caja('det', NEGRO, 2.28, 2.9, 0.8, 0.86, s * (W2 - 0.02), s * (W2 + 0.03));                         // estribo
    P.rueda(xd, s * 1.07, rd, 0.32, true);
    for (const x of ejesT) P.rueda(x, s * 0.93, rd, 0.6, false);
    P.caja('det', NEGRO, ejesT[1] - 0.62, ejesT[0] + 0.62, 1.07, 1.11, s * 0.62, s * 1.24);               // guardabarros
    P.cilX('det', PLATA, 0.22, 0.8, s * 0.97, 0.3, 1.0);                                                  // depósito
  }
  // bastidor y quinta rueda (el enganche está a R.eng por detrás del centro)
  P.caja('det', 0x2b2e33, -L2, xC, 0.68, 1.0, -0.43, 0.43);
  P.cilY('det', NEGRO, -R.eng, 1.08, 0, 0.5, 0.14);
  // interior de la cabina
  P.caja('grano', MOQUETA, xM, 2.74, suelo, suelo + 0.015, -1.2, 1.2);
  P.caja('grano', MOQUETA, 2.7, 2.76, suelo, 1.72, -1.2, 1.2);
  salpicadero(P, { xf: 2.985, xc: 2.36, yt: cint + 0.035, yb: 1.68, z0: -1.2, z1: 1.2, zc: -V.ojo[1], zs: 0.02 });
  perfil(P, 'grano', 0x1f2226, [[2.42, 1.7], [2.3, 1.62], [1.7, 1.6], [1.7, suelo], [2.7, suelo]], -0.2, 0.22);                // consola entre asientos
  P.caja('grano', INTERIOR, xM, xM + 0.03, suelo, hT, -1.14, 1.14);                                                          // mampara de la litera
  perfil(P, 'grano', 0x2a2f38, [[xM + 0.03, 1.85], [xM + 0.62, 1.85], [xM + 0.66, 1.92], [xM + 0.62, 1.99], [xM + 0.03, 1.99]], -1.1, 1.1);   // colchón de la litera
  volante(P, V3(2.62, 2.08, -V.ojo[1]), 0.23, 50);
  for (const z of [-V.ojo[1], V.ojo[1]]) { P.cilY('det', NEGRO, 2.18, (suelo + 1.74) / 2, z, 0.11, 1.74 - suelo); asiento(P, 1.93, 1.87, z, 0.52, 0.7, TAPIZ, 0.5, z > 0); }
  // retrovisores: carcasa alta con dos brazos
  for (const e of V.espejos) {
    const s = e.n === 'izq' ? -1 : 1, z = -e.pos[1];
    P.caja('det', NEGRO, e.pos[0] - 0.045, e.pos[0] + 0.05, e.alto - 0.24, e.alto + 0.24, z - 0.1, z + 0.1);
    for (const y of [e.alto + 0.2, e.alto - 0.2]) P.caja('det', NEGRO, e.pos[0] - 0.02, e.pos[0] + 0.02, y - 0.02, y + 0.02, s * 1.2, z - s * 0.1);
    P.espejo(e.n, e.pos[0] - 0.049, e.alto, z, 0.17, 0.44);
  }
  // frontal: paragolpes, calandra, franja de los limpias y matrícula
  P.caja('det', NEGRO, L2 - 0.05, L2 + 0.006, yb, 0.9, -W2, W2);
  P.caja('det', NEGRO, L2 - 0.01, L2 + 0.006, 1.0, 1.78, -0.82, 0.82);
  P.caja('det', NEGRO, L2 - 0.01, L2 + 0.006, 1.84, cint, -1.2, 1.2);
  P.caja('det', PLACA, L2 + 0.02, L2 + 0.03, 0.57, 0.68, -0.26, 0.26);
  const f = [1, 0, 0], t = [-1, 0, 0];
  for (const s of [-1, 1]) {
    const int = s < 0 ? 'intIzq' : 'intDer';
    P.luz('cruce', 'faro', L2, 0.72, s * 0.98, 0.05, 0.13, 0.22, f, 1.0);
    P.luz('carretera', 'faro', L2, 0.72, s * 0.74, 0.05, 0.13, 0.18, f, 1.4);
    P.luz('pos', 'posB', L2, 0.82, s * 0.86, 0.05, 0.022, 0.44, f, 0.32);
    P.luz(int, 'ambar', L2 - 0.012, 0.72, s * 1.19, 0.075, 0.13, 0.11, [0.8, 0, s * 0.6], 0.6);
    P.luz('nieblaDel', 'faro', L2, 0.56, s * 0.6, 0.05, 0.07, 0.2, f, 0.75);
    P.luz(int, 'ambar', 2.75, 1.3, s * W2, 0.1, 0.05, 0.03, [0, 0, s], 0.3);                    // repetidor lateral
    P.luz('pos', 'posB', xTecho(s) + 0.005, alto - 0.07, s * 1.0, 0.04, 0.05, 0.12, f, 0.28);  // gálibo de la cabina
    P.luz('pos', 'ambarS', 1.2, 0.62, s * W2, 0.1, 0.05, 0.03, [0, 0, s], 0.24);
    // pilotos de la tractora (quedan debajo del remolque: sin destello)
    P.luz(int, 'ambar', -L2 + 0.005, 0.89, s * 1.1, 0.05, 0.12, 0.16, t, 0);
    P.luz('freno', 'freno', -L2 + 0.005, 0.89, s * 0.92, 0.05, 0.12, 0.16, t, 0);
    P.luz('pos', 'roja', -L2 + 0.005, 0.89, s * 0.74, 0.05, 0.12, 0.16, t, 0);
    P.luz('atras', 'atras', -L2 + 0.005, 0.89, s * 0.57, 0.05, 0.12, 0.14, t, 0);
  }
  P.caja('det', NEGRO, -L2, -L2 + 0.07, 0.8, 0.98, -1.2, 1.2);
  P.luz('nieblaTras', 'niebla', -L2 + 0.005, 0.89, -0.36, 0.05, 0.1, 0.14, t, 0);
  P.faro = 0.72;

  // ----- semirremolque: origen en su centro; el enganche queda a R.del de su frente -----
  P.g = 1; P.remolque = true;
  const M2 = R.L / 2, A2 = R.W / 2, y0 = 1.2, y1 = 4.0, xEje = M2 - R.del - R.eje, rr = 0.5;
  P.caja('det', BLANCO, -M2, M2, y0, y1, -A2, A2);
  for (const s of [-1, 1]) {
    P.caja('chapa', 1, -M2, M2, y0, y0 + 0.2, s * A2, s * (A2 + 0.004));                                   // faldón del color de la tractora
    for (const x of [xEje - 1.31, xEje, xEje + 1.31]) P.rueda(x, s * 1.065, rr, 0.38, false);
    P.caja('det', NEGRO, xEje - 1.95, xEje + 1.95, 1.06, 1.1, s * 0.86, s * A2);                           // guardabarros
    P.caja('det', GRIS, 2.52, 2.66, 0.24, y0, s * 0.62, s * 0.76); P.caja('det', GRIS, 2.44, 2.74, 0.2, 0.24, s * 0.54, s * 0.84);   // patas de apoyo
    for (const y of [0.55, 0.83]) P.caja('det', PLATA, xEje + 2.1, 2.35, y, y + 0.12, s * 1.24, s * 1.268);  // protección lateral
    P.caja('det', GRIS, -M2, -M2 + 0.08, 0.58, 0.9, s * 0.55, s * 0.63);
    P.caja('det', PLATA, -M2 - 0.02, -M2, y0 + 0.1, y1 - 0.1, s * 0.33, s * 0.36);                         // barras de cierre de las puertas
  }
  P.caja('det', 0x2b2e33, -M2 + 0.1, 3.0, 0.95, y0, -0.5, 0.5);                                            // bastidor
  P.caja('det', PLATA, -M2, -M2 + 0.08, 0.45, 0.58, -1.2, 1.2);                                            // barra antiempotramiento
  P.caja('det', NEGRO, -M2, -M2 + 0.1, 0.9, y0, -A2, A2);                                                  // travesaño de los pilotos
  P.caja('det', NEGRO, -M2 - 0.004, -M2, y0 + 0.04, y1 - 0.04, -0.01, 0.01);
  P.caja('det', PLACA, -M2 - 0.014, -M2 - 0.004, 0.99, 1.1, -0.2, 0.32);
  for (const s of [-1, 1]) {
    const int = s < 0 ? 'intIzq' : 'intDer';
    P.luz(int, 'ambar', -M2 + 0.005, 1.05, s * 1.15, 0.05, 0.14, 0.18, [-0.8, 0, s * 0.6], 0.65);
    P.luz('freno', 'freno', -M2 + 0.005, 1.05, s * 0.95, 0.05, 0.14, 0.18, t, 0.9);
    P.luz('pos', 'roja', -M2 + 0.005, 1.05, s * 0.75, 0.05, 0.14, 0.18, t, 0.45);
    P.luz('atras', 'atras', -M2 + 0.005, 1.05, s * 0.56, 0.05, 0.14, 0.16, t, 0.6);
    P.luz('pos', 'roja', -M2 + 0.005, y1 - 0.1, s * 1.18, 0.05, 0.06, 0.12, t, 0.32);                     // gálibo
    P.luz('pos', 'posB', M2 - 0.005, y1 - 0.1, s * 1.18, 0.05, 0.06, 0.12, f, 0.28);
    for (const x of [4.8, 1.6, -1.6, -4.8]) P.luz('pos', 'ambarS', x, y0 + 0.1, s * (A2 + 0.004), 0.1, 0.05, 0.03, [0, 0, s], 0.26);
  }
  P.luz('freno', 'freno', -M2 + 0.005, y1 - 0.1, 0, 0.05, 0.05, 0.5, t, 0.55);                            // tercera luz de freno
  P.luz('nieblaTras', 'niebla', -M2 + 0.005, 1.05, -0.36, 0.05, 0.12, 0.16, t, 1.15);
}

const DIBUJA = { turismo: planoTurismo, furgo: planoFurgo, bus: planoBus, camion: planoCamion };
const PLANOS = {};

// ====================================================================================================================
// Modelos reales (GLB)
// ====================================================================================================================
// Cada GLB se baja una vez y se convierte en una "plantilla": todo lo fijo fundido en pocas mallas (una por acabado),
// las ruedas separadas por geometría (lo que cae dentro del cilindro de cada neumático), las piezas de luz y los destellos.
// Después cada vehículo es una copia barata que comparte geometrías y materiales (menos la pintura, que va por color).
//
// Ficha de cada modelo:
//   archivo, nombre, tipo ('turismo' | 'furgo' | 'bus' | 'camion' | 'remolque')
//   vuelta    true si el archivo mira hacia −X
//   ancho     ancho de carrocería del archivo, sin retrovisores (m); con él se ajusta a TIPOS[tipo].W
//   pintura   nombres de los materiales que son chapa pintada
//   nodos     [[expresión regular sobre el nombre de la pieza, rol]]: manda sobre el material (tulipas que comparten material con las lunas)
//   espejo    true: el modelo viene con el volante a la derecha y se pone del revés (izquierda ↔ derecha)
//   interior  'real': desde dentro se ve la cabina del propio modelo (lunas claras); si no, la cabina hecha por código
//   ojo       [dx, altura, dz]: ojo del conductor de este modelo; dx y dz son lo que se aparta del de VISION (15 cm como mucho)
//   forro     [x0, x1]: tramo del habitáculo en el que la chapa que mira al conductor se pinta como forro oscuro (modelos sin guarnecido)
//   dentroQuita (x, y, z, material, pieza) → true: triángulos que se esconden en la vista desde dentro (lo que taparía la vista)
//   recorta   (x, y, z) → true para tirar los triángulos de esa zona (ya en metros y en los ejes del visor)
//   mats      { material: rol | { rol, color } }; roles: pintura, cristal, claro (tulipa transparente), rojoT (tulipa roja),
//             goma, negro, negroB (negro brillante), cromo, llanta, mate, brillo, metal, rojo, ambar, blanco, tal (su textura), quita
//   luces     piezas del propio modelo que se encienden: { m: material(es), c: 'freno+pos' | 'int' | ..., zona: 'del' | 'tras',
//             lado: −1 | 1, si: (x, y, z) => bool, off: aspecto apagada, tam: tamaño del destello (0 = sin él) }
//   lentes    luces puestas a mano sobre la chapa (un parche que solo se ve encendido, más el destello):
//             { c, cara: 'del' | 'tras' | 'lat', y, z (o x si cara = 'lat'), w, h, tam, lado }; se repiten a los dos lados
//   noGira    materiales que caen dentro de la rueda pero no giran (pinzas de freno)
//   remolque  clave de la ficha del semirremolque (solo la tractora)
const FH = {       // materiales de los modelos de Nieve5677 (Fiesta y Transit): vienen sin color, se reconocen por el nombre
  fh_rim: 'llanta', fh_rim3: 'llanta', fh_lettering: 'blanco', fh_headlight_part1: 'cromo', fh_headlight_part4: 'cromo', fh_taillight_part1: 'rojo',
  fh_plate_light: 'blanco', fh_black: 'negro', fh4_transit_grille: 'plata',
};
const LUCES_FH = [
  { m: ['fh_lowbeam_black', 'fh_lowbeam'], c: 'cruce+pos' }, { m: 'fh_highbeam', c: 'carretera' },
  { m: ['fh_signal_L', 'fh_signal_R', 'fh_front_indicator_orange_L', 'fh_front_indicator_orange_R'], c: 'int' },
  { m: 'fh_taillight', c: 'freno+pos' }, { m: 'fh_taillight_no_brake', c: 'nieblaTras+pos', lado: -1 }, { m: 'fh_taillight_no_brake', c: 'pos' }, { m: 'fh_chmsl', c: 'freno' }, { m: 'fh_reverse', c: 'atras', off: 'blanco' },
  { m: 'fh_foglight', c: 'nieblaDel' }, { m: 'fh_foglight_red', c: 'nieblaTras', lado: -1 },
];
const LUCES_RAZOR = [   // Tucson y Duster (razor24): los pilotos vienen en materiales aparte
  { m: 'front_lamps', c: 'nieblaDel', si: (x, y) => y < 0.7 }, { m: 'front_lamps', c: 'cruce+carretera+pos' },
  { m: ['blinker_lamps', 'back_blinkers'], c: 'int' },
  { m: 'brakelights_red', c: 'nieblaTras', si: (x, y, z) => y < 0.75 && z < 0 }, { m: 'brakelights_red', c: 'freno+pos', si: (x, y) => y >= 0.75 },
  { m: 'rearlights_white', c: 'atras', off: 'blanco' },
];
// zona que se esconde en la vista desde dentro (el reposacabezas del conductor, sobre todo): una caja en metros
const caja = (x0, x1, y0, y1, z0, z1) => (x, y, z) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1;
const CAT = {
  megane2: { archivo: 'megane2.glb', nombre: 'Renault Mégane II', tipo: 'turismo', vuelta: true, ancho: 1.80, pintura: ['gvde_boya'],
    mats: { material_12: 'negroB', itex: 'claro', 'Material.013': 'goma', 'Material.014': 'llanta' },
    lentes: [
      { c: 'int', cara: 'del', y: 0.709, z: 0.769, w: 0.09, h: 0.07 }, { c: 'cruce', cara: 'del', y: 0.698, z: 0.656, w: 0.13, h: 0.09 },
      { c: 'carretera', cara: 'del', y: 0.693, z: 0.534, w: 0.13, h: 0.09 }, { c: 'pos', cara: 'del', y: 0.70, z: 0.595, w: 0.05, h: 0.05 },
      { c: 'nieblaDel', cara: 'del', y: 0.354, z: 0.688, w: 0.09, h: 0.09 }, { c: 'int', cara: 'lat', x: 0.78, y: 0.70, w: 0.06, h: 0.03 },
      { c: 'int', cara: 'tras', y: 0.858, z: 0.75, w: 0.08, h: 0.08 }, { c: 'freno+pos', cara: 'tras', y: 0.865, z: 0.669, w: 0.12, h: 0.1 },
      { c: 'atras', cara: 'tras', y: 0.848, z: 0.579, w: 0.08, h: 0.07 }, { c: 'freno', cara: 'tras', y: 1.326, z: 0, w: 0.4, h: 0.03, tam: 0.5 },
      { c: 'nieblaTras', cara: 'tras', y: 0.42, z: 0.45, w: 0.12, h: 0.06, lado: -1 },
    ] },
  tucson: { archivo: 'tucson.glb', nombre: 'Hyundai Tucson', tipo: 'turismo', ancho: 1.85, pintura: ['varnish'],
    interior: 'real', ojo: [-0.07, 1.25, 0], dentroQuita: caja(-0.5, -0.1, 1.02, 1.42, -0.62, -0.12),
    // los antiniebla quedan detrás de una tapa de cristal oscuro: la pieza se enciende sin destello y el destello lo pone una lente por delante
    luces: LUCES_RAZOR.map(e => e.c === 'nieblaDel' ? { ...e, tam: 0 } : e), lentes: [{ c: 'nieblaDel', cara: 'del', y: 0.557, z: 0.754, w: 0.11, h: 0.08 }], nodos: [[/(front|back)lights_glass/, 'claro']] },
  tesla3: { archivo: 'tesla3.glb', nombre: 'Tesla Model 3', tipo: 'turismo', ancho: 1.849, pintura: ['CAR_PAINT'],
    // su interior es un bulto negro sin detalle que tapa medio parabrisas: desde dentro se ve la cabina hecha por código
    mats: { 'Material.017': 'cristal' }, interior: 'maqueta',
    lentes: [
      { c: 'int', cara: 'del', y: 0.732, z: 0.67, w: 0.09, h: 0.04 }, { c: 'cruce', cara: 'del', y: 0.71, z: 0.612, w: 0.1, h: 0.07 },
      { c: 'carretera', cara: 'del', y: 0.69, z: 0.534, w: 0.1, h: 0.07 }, { c: 'pos', cara: 'del', y: 0.735, z: 0.60, w: 0.12, h: 0.025 },
      { c: 'nieblaDel', cara: 'del', y: 0.442, z: 0.598, w: 0.16, h: 0.03 }, { c: 'int', cara: 'lat', x: 0.95, y: 0.76, w: 0.07, h: 0.03 },
      { c: 'int', cara: 'tras', y: 0.847, z: 0.619, w: 0.09, h: 0.06 }, { c: 'freno+pos', cara: 'tras', y: 0.838, z: 0.494, w: 0.14, h: 0.08 },
      { c: 'atras', cara: 'tras', y: 0.845, z: 0.398, w: 0.07, h: 0.05 }, { c: 'freno', cara: 'tras', y: 1.157, z: 0, w: 0.5, h: 0.025, tam: 0.5 },
      { c: 'nieblaTras', cara: 'tras', y: 0.361, z: 0.453, w: 0.16, h: 0.035, lado: -1 },
    ] },
  duster: { archivo: 'duster.glb', nombre: 'Dacia Duster', tipo: 'turismo', ancho: 1.771, pintura: ['varnish'], luces: LUCES_RAZOR,
    interior: 'real', ojo: [-0.13, 1.31, 0], dentroQuita: caja(-0.62, -0.08, 0.78, 1.5, -0.62, -0.12), nodos: [[/(front|back)lights_glass/, 'claro']] },
  peugeot_308: { archivo: 'peugeot_308.glb', nombre: 'Peugeot 308', tipo: 'turismo', ancho: 1.804, pintura: ['Carro_Pintura'],
    interior: 'real', dentroQuita: caja(-0.65, -0.2, 1.08, 1.34, -0.62, -0.12),
    lentes: [
      { c: 'int', cara: 'del', y: 0.762, z: 0.75, w: 0.08, h: 0.05 }, { c: 'cruce', cara: 'del', y: 0.739, z: 0.672, w: 0.1, h: 0.08 },
      { c: 'carretera', cara: 'del', y: 0.722, z: 0.537, w: 0.1, h: 0.07 }, { c: 'pos', cara: 'del', y: 0.74, z: 0.605, w: 0.04, h: 0.04 },
      { c: 'nieblaDel', cara: 'del', y: 0.362, z: 0.674, w: 0.08, h: 0.08 }, { c: 'int', cara: 'lat', x: 0.75, y: 1.0, w: 0.05, h: 0.03 },
      { c: 'int', cara: 'tras', y: 0.957, z: 0.72, w: 0.08, h: 0.07 }, { c: 'freno+pos', cara: 'tras', y: 0.957, z: 0.61, w: 0.12, h: 0.09 },
      { c: 'nieblaTras', cara: 'tras', y: 0.94, z: 0.505, w: 0.07, h: 0.06, lado: -1 }, { c: 'atras', cara: 'tras', y: 0.94, z: 0.44, w: 0.05, h: 0.05 },
      { c: 'freno', cara: 'tras', y: 1.365, z: 0, w: 0.4, h: 0.025, tam: 0.5 },
    ] },
  fiesta: { archivo: 'fiesta.glb', nombre: 'Ford Fiesta', tipo: 'turismo', ancho: 1.704, pintura: ['fh_paint'], mats: FH, luces: LUCES_FH,
    espejo: true, interior: 'real', ojo: [-0.1, 1.25, 0], dentroQuita: caja(-0.8, -0.25, 1.08, 1.45, -0.62, -0.12) },
  transit: { archivo: 'transit.glb', nombre: 'Ford Transit', tipo: 'furgo', ancho: 1.987, pintura: ['fh_paint'], mats: FH, luces: LUCES_FH,
    // la cabina de este modelo va más alta y más atrás que la de VISION: el ojo sube y se retrasa lo que se permite
    espejo: true, interior: 'real', ojo: [-0.15, 1.95, 0] },
  bus_urbano: { archivo: 'bus_urbano.glb', nombre: 'Autobús urbano', tipo: 'bus', ancho: 2.499, pintura: ['standard', 'standard21'], quita: /^1616862037160$/, interior: 'real', ojo: [0, 1.9, 0],
    lentes: [
      { c: 'cruce', cara: 'del', y: 0.835, z: 0.80, w: 0.16, h: 0.12 }, { c: 'carretera', cara: 'del', y: 0.837, z: 0.645, w: 0.14, h: 0.12 },
      { c: 'pos', cara: 'del', y: 0.90, z: 0.72, w: 0.06, h: 0.03 }, { c: 'int', cara: 'del', y: 1.142, z: 1.088, w: 0.2, h: 0.08 },
      { c: 'nieblaDel', cara: 'del', y: 0.534, z: 0.869, w: 0.16, h: 0.07 }, { c: 'pos', cara: 'del', y: 2.525, z: 0.941, w: 0.07, h: 0.04, tam: 0.28 },
      { c: 'int', cara: 'lat', x: 4.4, y: 1.1, w: 0.1, h: 0.05 },
      { c: 'int', cara: 'tras', y: 1.309, z: 0.874, w: 0.15, h: 0.07 }, { c: 'freno+pos', cara: 'tras', y: 1.213, z: 0.874, w: 0.15, h: 0.07 },
      { c: 'nieblaTras+atras', cara: 'tras', y: 1.118, z: 0.874, w: 0.15, h: 0.07, lado: -1 }, { c: 'atras', cara: 'tras', y: 1.118, z: 0.874, w: 0.15, h: 0.07, lado: 1 },
      { c: 'pos', cara: 'tras', y: 2.53, z: 1.101, w: 0.07, h: 0.04, tam: 0.32 },
    ] },
  man_tgx: { archivo: 'man_tgx.glb', nombre: 'MAN TGX con semirremolque', tipo: 'camion', ancho: 2.587, pintura: ['Grey'], remolque: 'semi',
    lentes: [
      { c: 'cruce', cara: 'del', y: 1.109, z: 0.971, w: 0.15, h: 0.1 }, { c: 'carretera', cara: 'del', y: 1.11, z: 0.812, w: 0.13, h: 0.1 },
      { c: 'pos', cara: 'del', y: 1.18, z: 0.891, w: 0.1, h: 0.03 }, { c: 'int', cara: 'del', y: 0.778, z: 1.002, w: 0.12, h: 0.07 },
      { c: 'nieblaDel', cara: 'del', y: 0.747, z: 0.638, w: 0.16, h: 0.05 }, { c: 'pos', cara: 'del', y: 3.364, z: 0.827, w: 0.06, h: 0.04, tam: 0.28 },
      { c: 'int', cara: 'lat', x: 2.3, y: 1.35, w: 0.1, h: 0.05 },
    ] },
  // el semirremolque va entero por código (plantillaSemi): el modelo que había se veía borroso de cerca
  semi: { nombre: 'Semirremolque de 3 ejes', tipo: 'remolque', codigo: (clave, cfg) => plantillaSemi(clave, cfg) },
};
const LISTAS = {
  turismo: ['megane2', 'tucson', 'tesla3', 'duster', 'peugeot_308', 'fiesta'],
  furgo: ['transit'], bus: ['bus_urbano'], camion: ['man_tgx'],
};
// Modelos que no salen de este ordenador: su procedencia es dudosa (ver modelos/CREDITOS.txt), así que en la web publicada
// ni se suben ni se usan. Allí los turismos se reparten entre los demás y la furgoneta sale con la figura hecha por código.
const SOLO_EN_CASA = ['fiesta', 'transit'];
const EN_CASA = typeof location === 'undefined' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
if (!EN_CASA) for (const t in LISTAS) LISTAS[t] = LISTAS[t].filter(c => !SOLO_EN_CASA.includes(c));
export const MODELOS = {};
for (const t in LISTAS) MODELOS[t] = LISTAS[t].map(clave => ({ clave, nombre: CAT[clave].nombre }));
const TURNO = { turismo: 0, furgo: 0, bus: 0, camion: 0 };
const DIR_MODELOS = new URL('./modelos/', import.meta.url).href;

// ---------- Acabados ----------
const LISO = {            // rol → [cubo, color lineal]
  goma: ['mate', [0.014, 0.014, 0.016]], negro: ['mate', [0.022, 0.022, 0.025]], negroB: ['brillo', [0.012, 0.012, 0.014]],
  cromo: ['metal', [0.9, 0.9, 0.92]], llanta: ['metal', [0.5, 0.51, 0.53]], blanco: ['mate', [0.8, 0.8, 0.78]],
  rojo: ['brillo', [0.3, 0.012, 0.012]], ambar: ['brillo', [0.75, 0.2, 0.01]], plata: ['metal', [0.72, 0.72, 0.74]],
};
const sube = v => Math.max(0.011, v);          // los negros puros se levantan un poco: que no sean agujeros
function rolDe(m, cfg, pieza) {
  const n = m.name || '', o = cfg.mats && cfg.mats[n];
  if (cfg.nodos) for (const [re, rol] of cfg.nodos) if (re.test(pieza)) return { rol };
  if (o) return typeof o === 'string' ? { rol: o } : o;
  if (cfg.pintura && cfg.pintura.includes(n)) return { rol: 'pintura' };
  const s = n.toLowerCase();
  if (m.map) return { rol: 'tal' };
  if (/glass|vidro|window|cristal|windshield/.test(s) || m.transparent) return { rol: /red|tail/.test(s) ? 'rojoT' : /light|lamp|far|head/.test(s) ? 'claro' : 'cristal' };
  if (/tire|tyre|pneu|rubber|rezina|lastik/.test(s)) return { rol: 'goma' };
  if (/chrome|crom|mirror/.test(s)) return { rol: 'cromo' };
  return { rol: 'liso' };
}
// → { cubo, color } (color solo en los cubos de color por vértice)
function cuboDe(m, cfg, pieza) {
  const r = rolDe(m, cfg, pieza), rol = r.rol;
  if (rol === 'quita') return null;
  if (rol === 'pintura' || rol === 'cristal' || rol === 'claro' || rol === 'rojoT') return { cubo: rol };
  if (rol === 'tal') return { cubo: 'tal:' + m.uuid, mat: m };
  if (LISO[rol]) return { cubo: LISO[rol][0], color: r.color != null ? rgb(r.color) : LISO[rol][1] };
  const c = r.color != null ? rgb(r.color) : [sube(m.color.r), sube(m.color.g), sube(m.color.b)];
  if (rol === 'mate' || rol === 'brillo' || rol === 'metal') return { cubo: rol, color: c };
  return { cubo: m.metalness >= 0.6 ? 'metal' : m.roughness <= 0.35 ? 'brillo' : 'mate', color: c };
}
// La chapa solo va pintada por fuera: la cara de dentro (la que se ve desde el asiento o a través de las lunas) sale como un
// forro gris oscuro mate, sin barniz.
const matPintura = color => mat('pintura' + color, () => {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, side: DL });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n  if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.028, 0.029, 0.032);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  if (!gl_FrontFacing) { material.roughness = 0.9;\n#ifdef USE_CLEARCOAT\n    material.clearcoat = 0.0;\n#endif\n  }');
  };
  return m;
});
// luna vista desde dentro: casi no tiñe ni oscurece
const matCristalDentro = () => mat('cristalDentro', () => new THREE.MeshBasicMaterial({ color: 0xb9c9cf, transparent: true, opacity: 0.045, depthWrite: false, side: DL }));
const MATCUBO = {
  mate: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: DL }),
  brillo: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0, side: DL }),
  metal: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 1, side: DL }),
  panel: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, side: DL }),        // chapa lacada de la caja del remolque
  alu: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.85, side: DL }),       // aluminio y acero galvanizado
  reflec: () => {                                                                                                     // lámina reflectante: devuelve algo de luz siempre
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0, side: DL });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.07;'); };
    return m;
  },
  cristal: () => new THREE.MeshStandardMaterial({ color: 0x0a0f14, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.68, depthWrite: false, side: DL }),
  claro: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: DL }),
  rojoT: () => new THREE.MeshStandardMaterial({ color: 0x8a0a0a, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.6, depthWrite: false, side: DL }),
};
function matCubo(c, color) {
  if (c.tipo === 'pintura') return matPintura(color);
  if (c.tipo === 'tal') return c.mat;
  return mat('cubo:' + c.tipo, MATCUBO[c.tipo]);
}
const TRANSP = { cristal: 1, claro: 1, rojoT: 1 };
// luz encendida: color plano sin sombrear (parche = las lentes puestas a mano, un pelo por delante de la chapa)
const matLuzM = (tl, parche) => mat('luzM' + tl + (parche ? 'p' : ''), () => {
  const c = TL[tl].c, m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0], c[1], c[2]), toneMapped: false, side: DL });
  if (parche) { m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3; }
  return m;
});
// qué luz manda en una pieza que hace varias funciones, y de qué clase es según hacia dónde mire
const PRIO = ['freno', 'nieblaTras', 'intIzq', 'intDer', 'atras', 'carretera', 'cruce', 'nieblaDel', 'pos'];
function tlDe(clave, cara) {
  if (clave === 'pos') return cara === 'del' ? 'posB' : cara === 'tras' ? 'roja' : 'ambarS';
  if (clave === 'intIzq' || clave === 'intDer') return 'ambar';
  return clave === 'freno' ? 'freno' : clave === 'nieblaTras' ? 'niebla' : clave === 'atras' ? 'atras' : 'faro';
}
const TAM = { pos: 0.32, cruce: 0.9, carretera: 1.3, nieblaDel: 0.42, nieblaTras: 1.7, freno: 1.35, atras: 0.55, intIzq: 0.55, intDer: 0.55 };

// ---------- Haces volumétricos ----------
// Un cono por faro, pintado sumando luz: se apaga con la distancia y hacia el contorno (donde la pared del cono queda de canto),
// así no se ve como un cono duro. La fuerza la mandan ponNoche y ponBruma.
const CONO = {
  cruce: { largo: 15, r0: 0.09, r1: 2.3, cae: 0.04, ey: 0.75, ez: 1.25, f: 1 },
  carretera: { largo: 30, r0: 0.1, r1: 3.0, cae: 0, ey: 0.8, ez: 1.1, f: 0.75 },
  niebla: { largo: 5.5, r0: 0.07, r1: 1.3, cae: 0.07, ey: 0.42, ez: 2.0, f: 0.4 },
};
const GEOCONO = {};
function geoCono(clase) {
  if (GEOCONO[clase]) return GEOCONO[clase];
  const c = CONO[clase], g = new THREE.CylinderGeometry(c.r1, c.r0, c.largo, 36, 1, true);   // uv.y: 0 en el faro → 1 lejos
  g.rotateZ(-Math.PI / 2); g.translate(c.largo / 2, 0, 0); g.scale(1, c.ey, c.ez); g.rotateZ(-Math.atan(c.cae));
  return (GEOCONO[clase] = g);
}
const matCono = clase => mat('cono' + clase, () => new THREE.ShaderMaterial({
  uniforms: { fuerza: UVOL, gana: { value: CONO[clase].f }, color: { value: new THREE.Color(1, 0.93, 0.78) } },
  vertexShader: 'varying float vT; varying vec3 vN; varying vec3 vV;\nvoid main() { vT = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform float fuerza; uniform float gana; uniform vec3 color; varying float vT; varying vec3 vN; varying vec3 vV;\nvoid main() { float b = clamp(abs(dot(normalize(vN + vec3(0.0, 0.0, 1e-5)), normalize(vV))), 0.0, 1.0); b = b * b * b;\n  float t = clamp(vT, 0.0, 1.0);\n  float l = smoothstep(0.0, 0.05, t) * pow(1.0 - t, 1.7);\n  gl_FragColor = vec4(max(color * (fuerza * gana * b * l), vec3(0.0)), 1.0); }',
  blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: DL, fog: false, toneMapped: false,
}));

// ---------- Del GLB a la plantilla ----------
// Todas las mallas, con su transformación ya aplicada, como triángulos sueltos (posición, normal y uv)
function leePiezas(raiz, cfg) {
  raiz.updateMatrixWorld(true);
  const giro = new THREE.Matrix4().makeRotationY(cfg.vuelta ? Math.PI : 0); if (cfg.espejo) giro.premultiply(new THREE.Matrix4().makeScale(1, 1, -1));
  const M = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  const piezas = [];
  raiz.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (cfg.quita && (cfg.quita.test(m.name) || cfg.quita.test(o.name))) return;
    const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, T = m.map ? g.attributes.uv : null, ix = g.index;
    const nt = Math.floor((ix ? ix.count : P.count) / 3);
    M.multiplyMatrices(giro, o.matrixWorld); nm.getNormalMatrix(M);
    const inv = M.determinant() < 0;      // pieza espejada: se cambia el sentido de los triángulos
    const pos = new Float32Array(nt * 9), nor = new Float32Array(nt * 9), uv = T ? new Float32Array(nt * 6) : null;
    for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
      const kk = inv && k ? 3 - k : k, j = ix ? ix.getX(t * 3 + kk) : t * 3 + kk, a = (t * 3 + k) * 3;
      v.fromBufferAttribute(P, j).applyMatrix4(M); pos[a] = v.x; pos[a + 1] = v.y; pos[a + 2] = v.z;
      if (N) { v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); nor[a] = v.x; nor[a + 1] = v.y; nor[a + 2] = v.z; }
      if (uv) { uv[(t * 3 + k) * 2] = T.getX(j); uv[(t * 3 + k) * 2 + 1] = T.getY(j); }
    }
    if (!N) for (let t = 0; t < nt; t++) {   // sin normales: la de la cara
      const a = t * 9, ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2], wx = pos[a + 6] - pos[a], wy = pos[a + 7] - pos[a + 1], wz = pos[a + 8] - pos[a + 2];
      v.set(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx).normalize();
      for (let k = 0; k < 3; k++) { nor[a + k * 3] = v.x; nor[a + k * 3 + 1] = v.y; nor[a + k * 3 + 2] = v.z; }
    }
    piezas.push({ pos, nor, uv, mat: m, nombre: o.name, nt });
  });
  return piezas;
}
// Lleva las piezas a las medidas del tipo: largo L y ancho W (el perfil lateral se escala igual a lo largo y a lo alto, para
// que las ruedas sigan redondas; a lo ancho va aparte). Centro en el origen, apoyado en el suelo.
function encaja(piezas, L, W, cfg) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of piezas) for (let i = 0; i < p.pos.length; i += 3) {
    const x = p.pos[i], y = p.pos[i + 1], z = p.pos[i + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  let b0 = Infinity, b1 = -Infinity; const tope = y0 + 0.5 * (y1 - y0);      // ancho de la mitad de abajo (sin retrovisores)
  for (const p of piezas) for (let i = 0; i < p.pos.length; i += 3) if (p.pos[i + 1] < tope) { const z = p.pos[i + 2]; if (z < b0) b0 = z; if (z > b1) b1 = z; }
  const anchoM = cfg.ancho || (b1 - b0), xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
  const s = L / (x1 - x0), sz = W / anchoM, v = new THREE.Vector3();
  for (const p of piezas) for (let i = 0; i < p.pos.length; i += 3) {
    p.pos[i] = (p.pos[i] - xc) * s; p.pos[i + 1] = (p.pos[i + 1] - y0) * s; p.pos[i + 2] = (p.pos[i + 2] - zc) * sz;
    v.set(p.nor[i] / s, p.nor[i + 1] / s, p.nor[i + 2] / sz).normalize(); p.nor[i] = v.x; p.nor[i + 1] = v.y; p.nor[i + 2] = v.z;
  }
  return { s, sz, alto: (y1 - y0) * s, largoM: x1 - x0, anchoM, anchoBajo: b1 - b0, deforma: Math.max(s / sz, sz / s) - 1 };
}
// Neumáticos: grupos de triángulos de una pieza que, vistos de lado, son redondos, apoyan en el suelo y están a un costado.
function buscaRuedas(piezas, H, W) {
  const cand = [];
  for (const p of piezas) {
    let px0 = Infinity, px1 = -Infinity, py0 = Infinity, py1 = -Infinity;
    for (let i = 0; i < p.pos.length; i += 3) { const x = p.pos[i], y = p.pos[i + 1]; if (x < px0) px0 = x; if (x > px1) px1 = x; if (y < py0) py0 = y; if (y > py1) py1 = y; }
    if (py0 > 0.2 || py1 > Math.max(0.62 * H, 0.95) || py1 - py0 < 0.4) continue;
    const nb = Math.max(1, Math.ceil((px1 - px0) / 0.02));
    for (const lado of [-1, 1]) {
      const ocu = new Uint8Array(nb + 1), tris = [];
      for (let t = 0; t < p.nt; t++) {
        const a = t * 9, zc = (p.pos[a + 2] + p.pos[a + 5] + p.pos[a + 8]) / 3;
        if (zc * lado <= 0) continue;
        tris.push(t);
        const xa = Math.min(p.pos[a], p.pos[a + 3], p.pos[a + 6]), xb = Math.max(p.pos[a], p.pos[a + 3], p.pos[a + 6]);
        for (let b = Math.floor((xa - px0) / 0.02), bf = Math.floor((xb - px0) / 0.02); b <= bf; b++) ocu[b] = 1;
      }
      if (!tris.length) continue;
      // tramos seguidos ocupados a lo largo del coche (se salta un hueco de hasta 4 cm)
      const tramos = []; let ini = -1, hueco = 0;
      for (let b = 0; b <= nb + 1; b++) {
        if (b <= nb && ocu[b]) { if (ini < 0) ini = b; hueco = 0; }
        else if (ini >= 0 && (++hueco > 2 || b > nb)) { tramos.push([px0 + ini * 0.02, px0 + (b - hueco + 1) * 0.02]); ini = -1; hueco = 0; }
      }
      for (const [ta, tb] of tramos) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (const t of tris) {
          const a = t * 9, xc = (p.pos[a] + p.pos[a + 3] + p.pos[a + 6]) / 3;
          if (xc < ta - 0.001 || xc > tb + 0.001) continue;
          for (let k = 0; k < 9; k += 3) { const x = p.pos[a + k], y = p.pos[a + k + 1], z = p.pos[a + k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        }
        const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
        if (dy < 0.4 || dy > 1.4 || Math.abs(dx / dy - 1) > 0.13 || y0 > 0.13 * dy || dz > 0.95 * dy || dz < 0.08 || Math.abs((z0 + z1) / 2) < 0.22 * W) continue;
        cand.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.max(dx, dy) / 2, z0, z1, lado });
      }
    }
  }
  // la misma rueda vista en varias piezas (flanco y banda de rodadura, por ejemplo): se queda la mayor
  const ruedas = [];
  for (const c of cand.sort((a, b) => b.r - a.r)) {
    const o = ruedas.find(r => r.lado === c.lado && Math.abs(r.x - c.x) < 0.6 * r.r);
    if (o) { o.z0 = Math.min(o.z0, c.z0); o.z1 = Math.max(o.z1, c.z1); o.z = (o.z0 + o.z1) / 2; } else ruedas.push(c);
  }
  return ruedas.sort((a, b) => b.x - a.x || a.lado - b.lado);
}
// Montones de triángulos por acabado
class Cubos {
  constructor() { this.m = new Map(); }
  de(clave, info) { let c = this.m.get(clave); if (!c) { c = { ...info, clave, pos: [], nor: [], col: info.col ? [] : null, uv: info.uv ? [] : null }; this.m.set(clave, c); } return c; }
  pon(c, p, t, color) {
    const a = t * 9;
    for (let k = 0; k < 9; k++) { c.pos.push(p.pos[a + k]); c.nor.push(p.nor[a + k]); }
    if (c.col) for (let k = 0; k < 3; k++) c.col.push(color[0], color[1], color[2]);
    if (c.uv) { const b = t * 6; for (let k = 0; k < 6; k++) c.uv.push(p.uv ? p.uv[b + k] : 0); }
  }
}
function geoDe(c, centro) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(c.pos);
  if (centro) for (let i = 0; i < pos.length; i += 3) { pos[i] -= centro.x; pos[i + 1] -= centro.y; pos[i + 2] -= centro.z; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(c.nor), 3));
  if (c.col) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c.col), 3));
  if (c.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.uv), 2));
  const gi = mergeVertices(g, 1e-4);
  gi.computeBoundingBox(); gi.computeBoundingSphere();
  return gi;
}
// Sonda: ¿dónde está la superficie de fuera del vehículo en un punto, mirando a lo largo de un eje? (para pegar las luces a la chapa)
// eje 0: a lo largo de X, se pregunta con (y, z); eje 2: a lo largo de Z, se pregunta con (x, y).
function hazSonda(pos, eje) {
  const iu = eje === 0 ? 1 : 0, iv = eje === 0 ? 2 : 1, C = 0.08, celdas = new Map();
  const nt = pos.length / 9;
  for (let t = 0; t < nt; t++) {
    const a = t * 9;
    const u0 = Math.floor(Math.min(pos[a + iu], pos[a + 3 + iu], pos[a + 6 + iu]) / C), u1 = Math.floor(Math.max(pos[a + iu], pos[a + 3 + iu], pos[a + 6 + iu]) / C);
    const v0 = Math.floor(Math.min(pos[a + iv], pos[a + 3 + iv], pos[a + 6 + iv]) / C), v1 = Math.floor(Math.max(pos[a + iv], pos[a + 3 + iv], pos[a + 6 + iv]) / C);
    if ((u1 - u0 + 1) * (v1 - v0 + 1) > 20000) continue;
    for (let i = u0; i <= u1; i++) for (let j = v0; j <= v1; j++) { const k = i * 100003 + j; let l = celdas.get(k); if (!l) celdas.set(k, l = []); l.push(a); }
  }
  // signo +1: la superficie más hacia +eje; −1: la más hacia −eje. Devuelve la coordenada o null.
  return (u, v, signo) => {
    const l = celdas.get(Math.floor(u / C) * 100003 + Math.floor(v / C)); if (!l) return null;
    let mejor = null;
    for (const a of l) {
      const ax = pos[a + iu], ay = pos[a + iv], bx = pos[a + 3 + iu], by = pos[a + 3 + iv], cx = pos[a + 6 + iu], cy = pos[a + 6 + iv];
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-12) continue;
      const l1 = ((by - cy) * (u - cx) + (cx - bx) * (v - cy)) / d, l2 = ((cy - ay) * (u - cx) + (ax - cx) * (v - cy)) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
      const w = l1 * pos[a + eje] + l2 * pos[a + 3 + eje] + l3 * pos[a + 6 + eje];
      if (mejor === null || (signo > 0 ? w > mejor : w < mejor)) mejor = w;
    }
    return mejor;
  };
}
// Grumos de una pieza de luz (cada faro o piloto por separado): centro ponderado por superficie de cada uno
function grumos(pos, celda = 0.14) {
  const cel = new Map(), nt = pos.length / 9;
  for (let t = 0; t < nt; t++) {
    const a = t * 9, x = (pos[a] + pos[a + 3] + pos[a + 6]) / 3, y = (pos[a + 1] + pos[a + 4] + pos[a + 7]) / 3, z = (pos[a + 2] + pos[a + 5] + pos[a + 8]) / 3;
    const ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2], wx = pos[a + 6] - pos[a], wy = pos[a + 7] - pos[a + 1], wz = pos[a + 8] - pos[a + 2];
    const ar = 0.5 * Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) + 1e-9;
    const k = Math.floor(x / celda) + ',' + Math.floor(y / celda) + ',' + Math.floor(z / celda);
    let c = cel.get(k); if (!c) cel.set(k, c = { i: Math.floor(x / celda), j: Math.floor(y / celda), k: Math.floor(z / celda), a: 0, x: 0, y: 0, z: 0, g: -1 });
    c.a += ar; c.x += x * ar; c.y += y * ar; c.z += z * ar;
  }
  const res = [];
  for (const c of cel.values()) {
    if (c.g >= 0) continue;
    const gr = { a: 0, x: 0, y: 0, z: 0 }, cola = [c]; c.g = res.length;
    while (cola.length) {
      const q = cola.pop(); gr.a += q.a; gr.x += q.x; gr.y += q.y; gr.z += q.z;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
        const o = cel.get((q.i + i) + ',' + (q.j + j) + ',' + (q.k + k)); if (o && o.g < 0) { o.g = res.length; cola.push(o); }
      }
    }
    res.push({ a: gr.a, x: gr.x / gr.a, y: gr.y / gr.a, z: gr.z / gr.a });
  }
  return res.sort((p, q) => q.a - p.a);
}

// ====================================================================================================================
// Semirremolque hecho por código (plantilla sin GLB): lo que se ve de cerca desde el coche de detrás va con aristas limpias
// ====================================================================================================================
// Origen en el centro de la caja, frente hacia +X. El pivote de enganche queda a R.del del frente y el grupo de tres ejes
// centrado a R.eje del pivote, que es donde lo hace girar el simulador.
let _placaSemi = null;
function matPlacaSemi() {
  if (_placaSemi) return _placaSemi;
  const c = document.createElement('canvas'); c.width = 1040; c.height = 220;
  const x = c.getContext('2d');
  x.fillStyle = '#c3161c'; x.fillRect(0, 0, 1040, 220);                      // placa de remolque: fondo rojo y caracteres negros
  x.strokeStyle = '#111'; x.lineWidth = 8; x.strokeRect(8, 8, 1024, 204);
  x.fillStyle = '#0c0c0c'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 168px "Arial Narrow", "DIN Alternate", Arial, sans-serif';
  x.fillText('R 4821 BDK', 520, 118, 960);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return (_placaSemi = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0, side: DL }));
}
// Rueda de semirremolque (sencilla ancha): goma con hombros y canales, llanta de disco con buje y tuercas. Eje en Z, cara de fuera hacia s.
function geoRuedaSemi(r, w, s) {
  const P2 = (a, b) => new THREE.Vector2(a, b), h = w / 2, k = r / 0.535, rl = 0.288 * k;
  const perfil = [P2(rl, -h * 0.8), P2(rl + 0.03 * k, -h * 0.93), P2(r * 0.8, -h), P2(r * 0.93, -h * 0.97), P2(r * 0.985, -h * 0.85), P2(r, -h * 0.72)];
  const T = 1.44 * h, canal = 0.016, banda = (T - 4 * canal) / 5;
  for (let i = 0, a = -T / 2; i < 4; i++) { a += banda; perfil.push(P2(r, a), P2(r - 0.013, a + 0.003), P2(r - 0.013, a + canal - 0.003), P2(r, a + canal)); a += canal; }
  perfil.push(P2(r, h * 0.72), P2(r * 0.985, h * 0.85), P2(r * 0.93, h * 0.97), P2(r * 0.8, h), P2(rl + 0.03 * k, h * 0.93), P2(rl, h * 0.8));
  const goma = new THREE.LatheGeometry(perfil, 40).rotateX(Math.PI / 2).toNonIndexed();
  const llanta = new THREE.LatheGeometry([P2(rl + 0.006, h * 0.8), P2(rl + 0.012, h * 0.86), P2(rl - 0.004, h * 0.87), P2(rl - 0.02, h * 0.74), P2(rl - 0.045 * k, h * 0.58), P2(0.2 * k, h * 0.5), P2(0.185 * k, h * 0.54), P2(0.125 * k, h * 0.54),
    P2(0.108 * k, h * 0.6), P2(0.1 * k, h * 0.86), P2(0.086 * k, h * 0.93), P2(0.0005, h * 0.94)], 32).rotateX(Math.PI / 2).toNonIndexed();
  const I = new THREE.Quaternion(), giro = new THREE.Matrix4().makeRotationY(s < 0 ? Math.PI : 0), M = m => giro.clone().multiply(m);
  const cil = new THREE.CylinderGeometry(1, 1, 1, 10).rotateX(Math.PI / 2).toNonIndexed();      // tuercas y huecos: con pocos lados basta
  const G = [0.014, 0.014, 0.016], A = [0.66, 0.67, 0.69], O = [0.03, 0.03, 0.034];
  const mate = [{ geo: goma, matriz: M(new THREE.Matrix4()), color: G }, { geo: U.cilZ, matriz: M(new THREE.Matrix4().compose(V3(0, 0, -h * 0.25), I, V3(rl - 0.02, rl - 0.02, h * 1.4))), color: O }];
  const alu = [{ geo: llanta, matriz: M(new THREE.Matrix4()), color: A }];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    alu.push({ geo: cil, matriz: M(new THREE.Matrix4().compose(V3(Math.cos(a) * 0.155 * k, Math.sin(a) * 0.155 * k, h * 0.54 + 0.012), I, V3(0.014, 0.014, 0.026))), color: [0.45, 0.46, 0.48] });
    const b = a + Math.PI / 10;      // huecos de ventilación del disco
    mate.push({ geo: cil, matriz: M(new THREE.Matrix4().compose(V3(Math.cos(b) * 0.222 * k, Math.sin(b) * 0.222 * k, h * 0.545), I, V3(0.021 * k, 0.021 * k, 0.012))), color: O });
  }
  return [{ tipo: 'mate', geo: une(mate) }, { tipo: 'alu', geo: une(alu) }];
}
function plantillaSemi(clave, cfg) {
  unidades();
  const R = TIPOS.camion.rem, M2 = R.L / 2, A2 = R.W / 2, X0 = -M2, xPiv = M2 - R.del, xEje = xPiv - R.eje;
  const y0 = 1.22, yT = 3.98, rr = 0.535, wr = 0.385, zr = A2 - 0.035 - wr / 2, ejes = [xEje + 1.31, xEje, xEje - 1.31];
  const P = new Plano(), I = new THREE.Quaternion();
  const BL = [0.78, 0.79, 0.80], ALU = [0.60, 0.61, 0.63], ALUO = [0.34, 0.35, 0.37], ACERO = [0.05, 0.054, 0.062], NEG = [0.015, 0.015, 0.017];
  const R_ROJO = [0.62, 0.02, 0.025], R_BLANCO = [0.86, 0.86, 0.82], R_AMAR = [0.85, 0.62, 0.02];
  const APAG = { rojo: [0.3, 0.012, 0.012], ambar: [0.75, 0.2, 0.01], claro: [0.75, 0.75, 0.75] };
  // luces: cada función va en su malla (apagada, la lente con su color; encendida, la enciende ponLuces) y con su destello
  const lc = new Map(), halos = [], fT = 1.15;
  const luz = (c, cara, apag, x0, x1, ya, yb, z0, z1, tam) => {
    const claves = c.split('+');
    let e = lc.get(c + '|' + cara); if (!e) lc.set(c + '|' + cara, e = { claves, cara, tipo: 'brillo', col: true, oculta: false, partes: [] });
    e.partes.push({ geo: U.caja, matriz: new THREE.Matrix4().compose(V3((x0 + x1) / 2, (ya + yb) / 2, (z0 + z1) / 2), I, V3(Math.abs(x1 - x0), Math.abs(yb - ya), Math.abs(z1 - z0))), color: APAG[apag] });
    if (!tam) return;
    const zc = (z0 + z1) / 2, pos = cara === 'lat' ? V3((x0 + x1) / 2, (ya + yb) / 2, Math.sign(zc) * (Math.max(Math.abs(z0), Math.abs(z1)) + 0.05)) : V3(cara === 'del' ? Math.max(x0, x1) + 0.05 : Math.min(x0, x1) - 0.05, (ya + yb) / 2, zc);
    for (const cl of claves) halos.push({ clave: cl, tl: tlDe(cl, cara), pos, tam: (typeof tam === 'number' ? tam : tam[cl]) * fT, lat: cara === 'lat' });
  };

  // ----- caja: planta con las esquinas de delante redondeadas, techo, perfiles de arriba y de abajo -----
  const f = new THREE.Shape(), rc = 0.1, xa = X0 + 0.05;
  f.moveTo(xa, -A2); f.lineTo(M2 - rc, -A2); f.absarc(M2 - rc, -A2 + rc, rc, -Math.PI / 2, 0, false); f.lineTo(M2, A2 - rc); f.absarc(M2 - rc, A2 - rc, rc, 0, Math.PI / 2, false); f.lineTo(xa, A2); f.closePath();
  P.pieza('panel', BL, new THREE.ExtrudeGeometry(f, { depth: yT - y0 - 0.02, bevelEnabled: false, curveSegments: 8 }).rotateX(Math.PI / 2), tras(0, yT - 0.02, 0));
  P.caja('mate', [0.5, 0.51, 0.52], xa, M2 - 0.03, yT - 0.02, yT, -A2 + 0.012, A2 - 0.012);
  P.caja('mate', ACERO, xa, M2 - 0.05, y0 - 0.07, y0, -A2 + 0.02, A2 - 0.02);                               // bajos del piso
  for (const s of [-1, 1]) {
    P.caja('alu', ALU, xa, M2 - rc, yT - 0.085, yT + 0.004, s * (A2 - 0.01), s * (A2 + 0.007));             // perfil de arriba
    P.caja('alu', ALUO, xa, M2 - rc, y0 - 0.03, y0 + 0.15, s * (A2 - 0.01), s * (A2 + 0.008));               // perfil de abajo
    P.caja('alu', ALU, xa, M2 - rc, y0 + 0.15, y0 + 0.165, s * (A2 - 0.01), s * (A2 + 0.004));
    // distintivo reflectante de contorno: línea blanca a todo lo largo y escuadras en las esquinas de arriba
    P.caja('reflec', R_BLANCO, xa + 0.12, M2 - 0.3, y0 + 0.2, y0 + 0.25, s * (A2 - 0.004), s * (A2 + 0.002));
    for (const [xe, d] of [[xa + 0.12, 1], [M2 - 0.3, -1]]) {
      P.caja('reflec', R_BLANCO, xe, xe + d * 0.5, yT - 0.18, yT - 0.13, s * (A2 - 0.004), s * (A2 + 0.002));
      P.caja('reflec', R_BLANCO, xe, xe + d * 0.05, yT - 0.63, yT - 0.18, s * (A2 - 0.004), s * (A2 + 0.002));
    }
    // luces de posición laterales (ámbar) y catadióptricos entre ellas
    for (const x of [6.25, 3.75, 1.25, -1.25, -3.75, -6.25]) luz('pos', 'lat', 'ambar', x - 0.055, x + 0.055, y0 + 0.04, y0 + 0.085, s * (A2 + 0.006), s * (A2 + 0.02), 0.26);
    for (const x of [5.0, 2.5, 0, -2.5, -5.0]) P.caja('brillo', [0.7, 0.22, 0.01], x - 0.045, x + 0.045, y0 + 0.04, y0 + 0.085, s * (A2 + 0.006), s * (A2 + 0.014));
    luz('pos', 'del', 'claro', M2 - 0.004, M2 + 0.01, yT - 0.17, yT - 0.13, s * 0.93, s * 1.07, 0.28);       // gálibo delantero
  }
  // frente: caja de conexiones con las tomas de aire y corriente
  P.caja('mate', NEG, M2, M2 + 0.025, 1.55, 1.8, -0.32, 0.32);
  for (const [z, c] of [[-0.2, [0.5, 0.02, 0.02]], [-0.07, [0.75, 0.55, 0.02]], [0.1, [0.04, 0.04, 0.05]], [0.22, [0.04, 0.04, 0.05]]]) P.cilX('brillo', c, M2 + 0.04, 1.675, z, 0.032, 0.04);

  // ----- trasera: marco, dos hojas, bisagras, barras de cierre con sus manetas -----
  for (const s of [-1, 1]) P.caja('alu', ALU, X0, X0 + 0.07, y0, yT, s * (A2 - 0.085), s * A2);
  P.caja('alu', ALU, X0, X0 + 0.07, yT - 0.13, yT, -A2, A2);
  P.caja('alu', ALU, X0, X0 + 0.07, y0, y0 + 0.13, -A2, A2);
  P.caja('mate', NEG, X0 + 0.02, X0 + 0.06, y0 + 0.13, yT - 0.13, -A2 + 0.085, A2 - 0.085);                 // juntas de goma
  const yd0 = y0 + 0.136, yd1 = yT - 0.136, zd1 = A2 - 0.091, H = yd1 - yd0;
  const xP = X0 + 0.009;                                                                                    // cara de las hojas
  for (const s of [-1, 1]) {
    P.caja('panel', BL, xP, X0 + 0.035, yd0, yd1, s * 0.005, s * zd1);
    // cerco de cada hoja
    P.caja('alu', ALU, xP - 0.004, xP, yd1 - 0.035, yd1, s * 0.005, s * zd1); P.caja('alu', ALU, xP - 0.004, xP, yd0, yd0 + 0.035, s * 0.005, s * zd1);
    P.caja('alu', ALU, xP - 0.004, xP, yd0, yd1, s * 0.005, s * 0.04); P.caja('alu', ALU, xP - 0.004, xP, yd0, yd1, s * (zd1 - 0.035), s * zd1);
    for (let i = 0; i < 5; i++) {                                                                           // bisagras
      const y = yd0 + 0.2 + i * (H - 0.4) / 4;
      P.caja('alu', ALUO, X0 - 0.007, xP, y - 0.035, y + 0.035, s * (A2 - 0.02), s * (A2 - 0.3));
      P.cilY('alu', ALUO, X0 - 0.013, y, s * (A2 - 0.02), 0.016, 0.11);
      for (const z of [A2 - 0.12, A2 - 0.24]) P.cilX('alu', ALU, X0 - 0.009, y, s * z, 0.008, 0.006);
    }
    [[0.3, y0 + 0.95, 1], [0.93, y0 + 1.1, -1]].forEach(([zb, yH, d]) => {
      P.cilY('alu', ALU, X0 - 0.034, (y0 + yT) / 2, s * zb, 0.017, yT - y0 - 0.1);                           // barra de cierre
      for (const y of [y0 + 0.03, yT - 0.1]) P.caja('alu', ALUO, X0 - 0.056, X0, y, y + 0.07, s * (zb - 0.05), s * (zb + 0.05));       // cierres de leva en el marco
      for (const y of [yd0 + 0.45, yd0 + 1.5, yd1 - 0.75, yd1 - 0.25]) P.caja('alu', ALUO, X0 - 0.054, xP, y - 0.025, y + 0.025, s * (zb - 0.038), s * (zb + 0.038));   // guías
      // maneta: pletina tumbada sobre la hoja, con su retén y la empuñadura
      P.caja('alu', ALUO, X0 - 0.068, X0 - 0.016, yH - 0.04, yH + 0.04, s * (zb - 0.032), s * (zb + 0.032));
      P.caja('alu', ALU, X0 - 0.064, X0 - 0.05, yH - 0.02, yH + 0.02, s * zb, s * (zb + d * 0.42));
      P.caja('alu', ALUO, X0 - 0.072, xP, yH - 0.05, yH + 0.05, s * (zb + d * 0.31), s * (zb + d * 0.37));
      P.caja('mate', NEG, X0 - 0.068, X0 - 0.046, yH - 0.025, yH + 0.025, s * (zb + d * 0.4), s * (zb + d * 0.5));
    });
    // placa de vehículo largo (V-6): amarilla reflectante con el borde rojo, una en cada hoja
    P.caja('reflec', R_ROJO, xP - 0.005, xP, yd0 + 0.1, yd0 + 0.35, s * 0.365, s * 0.865);
    P.caja('reflec', R_AMAR, xP - 0.006, xP, yd0 + 0.14, yd0 + 0.31, s * 0.405, s * 0.825);
    // contorno reflectante rojo de la trasera
    P.caja('reflec', R_ROJO, X0 - 0.002, X0 + 0.001, y0 + 0.14, yT - 0.14, s * (A2 - 0.07), s * (A2 - 0.02));
    luz('pos', 'tras', 'rojo', X0 - 0.012, X0, yT - 0.05, yT - 0.016, s * 0.98, s * 1.14, 0.32);             // gálibo trasero
  }
  P.caja('reflec', R_ROJO, X0 - 0.002, X0 + 0.001, yT - 0.118, yT - 0.068, -A2 + 0.02, A2 - 0.02);
  P.caja('reflec', R_ROJO, X0 - 0.002, X0 + 0.001, y0 + 0.04, y0 + 0.09, -A2 + 0.02, A2 - 0.02);

  // ----- travesaño de los pilotos, matrícula, catadióptricos triangulares y barra antiempotramiento -----
  P.caja('mate', NEG, X0 + 0.004, X0 + 0.16, 0.9, y0, -A2, A2);
  const la = 0.985, lb = 1.115, lx0 = X0 - 0.012, lx1 = X0 + 0.006;
  for (const s of [-1, 1]) {
    luz('int', 'tras', 'ambar', lx0, lx1, la, lb, s * 1.085, s * 1.235, 0.65);
    luz('freno+pos', 'tras', 'rojo', lx0, lx1, la, lb, s * 0.875, s * 1.075, { freno: 0.9, pos: 0.5 });
    if (s < 0) luz('nieblaTras', 'tras', 'rojo', lx0, lx1, la, lb, s * 0.755, s * 0.865, 1.1);              // antiniebla: solo a la izquierda
    else P.caja('brillo', APAG.rojo, lx0, lx1, la, lb, s * 0.755, s * 0.865);
    luz('atras', 'tras', 'claro', lx0, lx1, la, lb, s * 0.635, s * 0.745, 0.55);
    P.caja('mate', [0.03, 0.03, 0.034], lx0 + 0.004, lx1, la - 0.012, lb + 0.012, s * 0.625, s * 1.245);     // cerco del piloto
    // catadióptrico triangular rojo (los llevan los remolques)
    const t = new THREE.Shape(), zc = s * 0.47, l = 0.16;
    t.moveTo(zc - l / 2, 0.98); t.lineTo(zc + l / 2, 0.98); t.lineTo(zc, 0.98 + l * 0.866); t.closePath();
    P.pieza('reflec', R_ROJO, new THREE.ExtrudeGeometry(t, { depth: 0.008, bevelEnabled: false }), new THREE.Matrix4().makeBasis(V3(0, 0, 1), V3(0, 1, 0), V3(-1, 0, 0)).setPosition(X0 + 0.004, 0, 0));
    P.caja('mate', ACERO, X0 + 0.03, X0 + 0.11, 0.55, 0.9, s * 0.58, s * 0.66);                              // soportes de la barra
    P.caja('reflec', R_ROJO, X0 - 0.002, X0 + 0.02, 0.44, 0.54, s * 1.06, s * 1.2);
  }
  P.caja('mate', NEG, X0 - 0.004, X0 + 0.004, 0.975, 1.105, -0.275, 0.275);
  P.caja('mate', NEG, X0 - 0.03, X0 + 0.004, 1.108, 1.13, -0.09, 0.09);                                     // luz de la matrícula
  P.caja('alu', ALU, X0, X0 + 0.1, 0.43, 0.55, -1.2, 1.2);                                                  // barra antiempotramiento
  const gp = new THREE.BufferGeometry(), px = X0 - 0.0045;
  gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array([px, 0.985, 0.26, px, 0.985, -0.26, px, 1.095, -0.26, px, 0.985, 0.26, px, 1.095, -0.26, px, 1.095, 0.26]), 3));
  gp.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0]), 3));
  gp.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1]), 2));

  // ----- bastidor, ejes, suspensión, guardabarros, faldillas, patas de apoyo y protección lateral -----
  for (const s of [-1, 1]) {
    P.caja('mate', ACERO, X0 + 0.16, 3.3, 0.86, y0 - 0.07, s * 0.42, s * 0.54);                              // larguero
    P.caja('mate', ACERO, X0 + 0.16, 3.3, 0.84, 0.86, s * 0.38, s * 0.58);
    for (const x of ejes) {
      P.cilY('mate', NEG, x, 0.76, s * 0.48, 0.13, 0.2);                                                    // fuelle neumático
      P.caja('mate', ACERO, x - 0.05, x + 0.55, rr - 0.06, rr + 0.06, s * 0.44, s * 0.52);                   // brazo
      P.caja('mate', ACERO, x + 0.48, x + 0.6, rr - 0.06, 0.86, s * 0.42, s * 0.54);
      const n = 10, a0 = 14 * RAD, a1 = 166 * RAD, rg = rr + 0.075;                                         // guardabarros
      for (let i = 0; i < n; i++) {
        const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n + 0.01, m = (a + b) / 2;
        P.barra('mate', NEG, V3(x + Math.cos(a) * rg, rr + Math.sin(a) * rg, s * zr), V3(x + Math.cos(b) * rg, rr + Math.sin(b) * rg, s * zr), wr + 0.07, 0.014, V3(Math.cos(m), Math.sin(m), 0));
      }
      P.caja('mate', ACERO, x - 0.02, x + 0.02, rr + rg - 0.01, y0 - 0.07, s * (zr - 0.02), s * (zr + 0.02));
    }
    const xf = ejes[2] - Math.cos(14 * RAD) * (rr + 0.075);
    P.caja('mate', NEG, xf - 0.012, xf, 0.17, rr + 0.2, s * (zr - wr / 2 - 0.035), s * (zr + wr / 2 + 0.035));   // faldilla
    P.caja('reflec', R_BLANCO, xf - 0.014, xf - 0.012, 0.3, 0.36, s * (zr - 0.15), s * (zr + 0.15));
    // patas de apoyo recogidas
    P.caja('mate', ACERO, 2.64, 2.76, 0.52, y0 - 0.07, s * 0.56, s * 0.68); P.caja('alu', ALUO, 2.655, 2.745, 0.4, 0.56, s * 0.575, s * 0.665);
    P.caja('mate', ACERO, 2.56, 2.84, 0.36, 0.4, s * 0.5, s * 0.74);
    // protección lateral: dos largueros de aluminio con sus soportes
    for (const y of [0.5, 0.8]) P.caja('alu', ALU, ejes[0] + 0.78, 2.35, y, y + 0.12, s * (A2 - 0.04), s * (A2 - 0.012));
    for (const x of [ejes[0] + 1.0, (ejes[0] + 3.15) / 2, 2.15]) { P.caja('mate', ACERO, x - 0.03, x + 0.03, 0.48, y0 - 0.07, s * (A2 - 0.09), s * (A2 - 0.04)); P.caja('mate', ACERO, x - 0.03, x + 0.03, 1.02, 1.08, s * 0.54, s * (A2 - 0.04)); }
  }
  for (const x of ejes) P.pieza('mate', ACERO, U.cilZ, new THREE.Matrix4().compose(V3(x, rr, 0), I, V3(0.065, 0.065, 2 * zr - wr)));   // ejes
  for (let x = X0 + 0.6; x < 3.3; x += 1.15) P.caja('mate', ACERO, x - 0.04, x + 0.04, 0.98, y0 - 0.07, -0.42, 0.42);                   // travesaños
  P.caja('mate', ACERO, 2.66, 2.74, 0.62, 0.7, -0.56, 0.56);
  P.caja('mate', ACERO, xPiv - 0.9, xPiv + 1.1, y0 - 0.1, y0 - 0.07, -0.62, 0.62);                          // placa del pivote
  P.cilY('alu', ALUO, xPiv, y0 - 0.15, 0, 0.045, 0.1);

  let tris = 0, mallas = 0;
  const cuenta = geo => { tris += geo.attributes.position.count / 3; mallas++; return geo; };
  const cubos = Object.keys(P.listas).map(k => ({ tipo: k.slice(k.indexOf('|') + 1), col: true, geo: cuenta(une(P.listas[k])) }));
  cubos.push({ tipo: 'tal', mat: matPlacaSemi(), geo: cuenta(gp) });
  const RG = { [-1]: geoRuedaSemi(rr, wr, -1), 1: geoRuedaSemi(rr, wr, 1) };
  const ruedas = [];
  for (const x of ejes) for (const s of [-1, 1]) { ruedas.push({ centro: V3(x, rr, s * zr), r: rr, dir: false, cubos: RG[s] }); for (const c of RG[s]) cuenta(c.geo); }
  return { clave, cfg, alto: yT, med: { s: 1, sz: 1, alto: yT, largoM: R.L, anchoM: R.W, anchoBajo: R.W, deforma: 0 }, faros: {}, cubos, luces: [...lc.values()].map(e => ({ claves: e.claves, cara: e.cara, tipo: e.tipo, col: true, oculta: false, geo: cuenta(une(e.partes)) })), halos, ruedas, tris, mallas };
}

const cargador = new GLTFLoader();
async function hazPlantilla(clave) {
  const cfg = CAT[clave], esRem = cfg.tipo === 'remolque';
  if (cfg.codigo) return cfg.codigo(clave, cfg);
  const T = esRem ? TIPOS.camion.rem : TIPOS[cfg.tipo], L = T.L, W = T.W;
  const gltf = await cargador.loadAsync(DIR_MODELOS + cfg.archivo);
  const piezas = leePiezas(gltf.scene, cfg);
  const med = encaja(piezas, L, W, cfg), H = med.alto;
  if (med.deforma > 0.12) console.warn('vehiculos: ' + clave + ' se deforma un ' + Math.round(med.deforma * 100) + ' % al ajustarlo a ' + L + ' × ' + W + ' m');
  for (const p of piezas) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) if (p.mat[k]) { const t = p.mat[k]; t.anisotropy = 16; if (t.magFilter === THREE.NearestFilter) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; } }   // algunas texturas vienen «a bloques» (filtro más cercano): de cerca se ven pixeladas

  // ruedas
  const ruedas = cfg.ruedas ? cfg.ruedas.flatMap(([x, z, r, an]) => [-1, 1].map(lado => ({ x, y: r, z: lado * z, r, z0: lado * z - an / 2, z1: lado * z + an / 2, lado }))) : buscaRuedas(piezas, H, W);
  if (ruedas.length < 4) console.warn('vehiculos: ' + clave + ': solo se han encontrado ' + ruedas.length + ' ruedas');
  for (const r of ruedas) { r.dir = !esRem && r.x > 0; r.cubos = new Cubos(); r.zin = r.lado > 0 ? r.z0 - 0.03 : r.z1 + 0.03; r.zout = r.lado > 0 ? r.z1 + 0.16 : r.z0 - 0.16; r.R2 = (r.r * 1.02) ** 2; }
  const noGira = cfg.noGira || /brake|freio|calip|^cal/i;

  // reparto de cada triángulo: rueda, pieza de luz o cuerpo
  const cuerpo = new Cubos(), luces = new Cubos();
  const quitaDentro = cfg.interior === 'real' ? cfg.dentroQuita : null, forro = cfg.interior === 'real' ? cfg.forro : null;
  const VV = VISION[cfg.tipo] || VISION.camion, ojoM = [VV.ojo[0] + (cfg.ojo ? cfg.ojo[0] : 0), (cfg.ojo && cfg.ojo[1]) || VV.alto, -VV.ojo[1] + (cfg.ojo ? cfg.ojo[2] : 0)], FORRO = [0.03, 0.031, 0.035];
  const entradas = (cfg.luces || []).map(e => ({ ...e, m: [].concat(e.m), c: e.c.split('+') }));
  const OFF = { rojo: ['brillo', LISO.rojo[1]], ambar: ['brillo', LISO.ambar[1]], claro: ['metal', [0.8, 0.8, 0.8]], cromo: ['metal', LISO.cromo[1]], negro: ['brillo', LISO.negroB[1]], blanco: ['brillo', [0.75, 0.75, 0.75]] };
  for (const p of piezas) {
    const info = cuboDe(p.mat, cfg, p.nombre); if (!info) continue;
    const ents = entradas.filter(e => e.m.includes(p.mat.name)), gira = !noGira.test(p.mat.name);
    const base = { tipo: info.cubo.startsWith('tal:') ? 'tal' : info.cubo, mat: info.mat, col: info.color != null, uv: !!info.mat };
    for (let t = 0; t < p.nt; t++) {
      const a = t * 9, x = (p.pos[a] + p.pos[a + 3] + p.pos[a + 6]) / 3, y = (p.pos[a + 1] + p.pos[a + 4] + p.pos[a + 7]) / 3, z = (p.pos[a + 2] + p.pos[a + 5] + p.pos[a + 8]) / 3;
      if (cfg.recorta && cfg.recorta(x, y, z)) continue;
      if (forro && info.cubo === 'pintura' && x > forro[0] && x < forro[1] && Math.abs(z) < W / 2 - 0.03) {
        // chapa del habitáculo que mira hacia el conductor (modelos sin guarnecido): va como forro oscuro mate, no del color del coche
        const ux = p.pos[a + 3] - p.pos[a], uy = p.pos[a + 4] - p.pos[a + 1], uz = p.pos[a + 5] - p.pos[a + 2], wx = p.pos[a + 6] - p.pos[a], wy = p.pos[a + 7] - p.pos[a + 1], wz = p.pos[a + 8] - p.pos[a + 2];
        if ((uy * wz - uz * wy) * (ojoM[0] - x) + (uz * wx - ux * wz) * (ojoM[1] - y) + (ux * wy - uy * wx) * (ojoM[2] - z) > 0) { cuerpo.pon(cuerpo.de('mate', { tipo: 'mate', col: true, uv: false }), p, t, FORRO); continue; }
      }
      if (quitaDentro && quitaDentro(x, y, z, p.mat.name, p.nombre)) { cuerpo.pon(cuerpo.de(info.cubo + '|fuera', { ...base, fuera: true }), p, t, info.color); continue; }
      let rueda = null;
      if (gira && y < 1.5) for (const r of ruedas) {
        if (Math.abs(x - r.x) > r.r || (r.lado > 0 ? z < r.zin || z > r.zout : z > r.zin || z < r.zout)) continue;
        let dentro = true;
        for (let k = 0; k < 9 && dentro; k += 3) { const dx = p.pos[a + k] - r.x, dy = p.pos[a + k + 1] - r.y; if (dx * dx + dy * dy > r.R2) dentro = false; }
        if (dentro) { rueda = r; break; }
      }
      if (rueda) { rueda.cubos.pon(rueda.cubos.de(info.cubo, base), p, t, info.color); continue; }
      const e = ents.find(e => (!e.zona || (e.zona === 'del') === (x > 0)) && (!e.lado || e.lado * z > 0) && (!e.si || e.si(x, y, z)));
      if (e) {
        const claves = e.c.map(c => c === 'int' ? (z < 0 ? 'intIzq' : 'intDer') : c), cara = e.cara || (x > 0 ? 'del' : 'tras');
        const off = OFF[e.off || (/freno|nieblaTras/.test(claves[0]) || (claves[0] === 'pos' && cara === 'tras') ? 'rojo' : claves[0].startsWith('int') ? 'ambar' : 'claro')];
        const c = info.mat ? luces.de(claves.join('+') + '|' + cara + '|' + info.cubo, { claves, cara, tipo: 'tal', mat: info.mat, uv: true, col: false, oculta: false, tam: e.tam, max: e.max })
          : luces.de(claves.join('+') + '|' + cara + '|' + (e.off || ''), { claves, cara, tipo: off[0], col: true, oculta: false, tam: e.tam, max: e.max });
        luces.pon(c, p, t, off[1]);
        continue;
      }
      cuerpo.pon(cuerpo.de(info.cubo, base), p, t, info.color);
    }
  }

  // sondas para pegar luces y destellos a la superficie
  let nPos = 0; for (const c of cuerpo.m.values()) nPos += c.pos.length;
  const todo = new Float32Array(nPos); { let k = 0; for (const c of cuerpo.m.values()) { todo.set(c.pos, k); k += c.pos.length; } }
  let sondaX = null, sondaZ = null;
  const sx = (y, z, s) => (sondaX || (sondaX = hazSonda(todo, 0)))(y, z, s), sz = (x, y, s) => (sondaZ || (sondaZ = hazSonda(todo, 2)))(x, y, s);
  const halos = [];
  const fT = cfg.tipo === 'turismo' ? 1 : cfg.tipo === 'furgo' ? 1.05 : 1.15;

  // destellos de las piezas de luz del propio modelo: uno por grumo (faro, piloto, repetidor)
  for (const c of luces.m.values()) {
    if (c.tam === 0) continue;
    const gs = grumos(c.pos), mayor = gs[0].a;
    for (const g of gs.slice(0, c.max || 6)) {
      if (g.a < 0.08 * mayor) continue;
      const lat = Math.abs(g.z) > W / 2 - 0.07 && Math.abs(g.x) < L / 2 - 0.4, s = Math.sign(g.z) || 1;
      let pos;
      if (lat) { const w = sz(g.x, g.y, s); pos = V3(g.x, g.y, (w != null && Math.abs(w - g.z) < 0.3 ? w : g.z) + s * 0.05); }
      else { const d = g.x > 0 ? 1 : -1, w = sx(g.y, g.z, d); pos = V3((w != null && Math.abs(w - g.x) < 0.5 ? w : g.x) + d * 0.05, g.y, g.z); }
      for (const cl of c.claves) halos.push({ clave: cl, tl: tlDe(cl, c.cara), pos, tam: (c.tam || TAM[cl] * (lat ? 0.5 : 1)) * fT, lat });
    }
  }
  // lentes puestas a mano
  const N = 14;
  for (const e of cfg.lentes || []) {
    const lados = e.lado ? [e.lado] : (e.cara !== 'lat' && !e.z) ? [0] : [-1, 1];
    for (const s of lados) {
      const claves = e.c.split('+').map(c => c === 'int' ? (s < 0 ? 'intIzq' : 'intDer') : c);
      const w = e.w || 0.12, h = e.h || 0.08, pts = [];
      let centro, fuera;      // fuera: vector unidad hacia el exterior
      if (e.cara === 'lat') {
        const z0 = sz(e.x, e.y, s) ?? s * W / 2; centro = V3(e.x, e.y, z0); fuera = V3(0, 0, s);
        for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, x = e.x + Math.cos(a) * w / 2, y = e.y + Math.sin(a) * h / 2; let z = sz(x, y, s); if (z == null || Math.abs(z - z0) > 0.1) z = z0; pts.push(V3(x, y, z)); }
      } else {
        const d = e.cara === 'del' ? 1 : -1, zz = s * (e.z || 0), x0 = sx(e.y, zz, d) ?? d * L / 2; centro = V3(x0, e.y, zz); fuera = V3(d, 0, 0);
        for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, z = zz + Math.cos(a) * w / 2, y = e.y + Math.sin(a) * h / 2; let x = sx(y, z, d); if (x == null || Math.abs(x - x0) > 0.14) x = x0; pts.push(V3(x, y, z)); }
      }
      const cara = e.cara === 'lat' ? (claves[0] === 'pos' ? 'lat' : 'del') : e.cara;
      const c = luces.de(claves.join('+') + '|' + cara + '|parche', { claves, cara, tipo: 'parche', col: false, oculta: true });
      const ad = 0.012;
      for (let i = 0; i < N; i++) {
        const p = [centro, pts[i], pts[(i + 1) % N]];
        for (const q of p) { c.pos.push(q.x + fuera.x * ad, q.y, q.z + fuera.z * ad); c.nor.push(fuera.x, 0, fuera.z); }
      }
      if (e.tam !== 0) for (const cl of claves) halos.push({ clave: cl, tl: tlDe(cl, cara), pos: centro.clone().addScaledVector(fuera, 0.05), tam: (e.tam || TAM[cl] * (e.cara === 'lat' ? 0.5 : 1)) * fT, lat: e.cara === 'lat' });
    }
  }

  // de dónde salen los haces: los destellos de cruce (o, si no hay, los de carretera) de cada lado
  const faro = (cl, s) => { const hs = halos.filter(h => h.clave === cl && !h.lat && h.pos.x > 0 && h.pos.z * s > 0.1); return hs.length ? hs.reduce((a, b) => (Math.abs(b.pos.z) > Math.abs(a.pos.z) ? b : a)).pos : null; };
  const faros = {};
  for (const [nombre, cl, otra] of [['cruce', 'cruce', 'carretera'], ['carretera', 'carretera', 'cruce'], ['niebla', 'nieblaDel', null]]) {
    const i = faro(cl, -1) || (otra && faro(otra, -1)), d = faro(cl, 1) || (otra && faro(otra, 1));
    if (i && d) faros[nombre] = [i, d];
  }

  let tris = 0, mallas = 0;
  const cierra = cubos => [...cubos.m.values()].filter(c => c.pos.length).map(c => { tris += c.pos.length / 9; mallas++; return { ...c, geo: geoDe(c), pos: null, nor: null, col: null, uv: null }; });
  const pl = {
    clave, cfg, alto: H, med, faros,
    cubos: cierra(cuerpo), luces: cierra(luces), halos,
    ruedas: ruedas.map(r => {
      const centro = V3(r.x, r.y, r.z);
      return { centro, r: r.r, dir: r.dir, cubos: [...r.cubos.m.values()].map(c => { tris += c.pos.length / 9; mallas++; return { tipo: c.tipo, mat: c.mat, geo: geoDe(c, centro) }; }) };
    }),
  };
  pl.tris = tris; pl.mallas = mallas;
  return pl;
}
const CARGA = {};     // clave → Promise<plantilla | null>
function pidePlantilla(clave) {
  return CARGA[clave] || (CARGA[clave] = hazPlantilla(clave).catch(e => { console.warn('vehiculos: no se ha podido cargar el modelo "' + clave + '"', e); return null; }));
}
// plantillas de un modelo de la lista: [vehículo] o [tractora, semirremolque]
function pideModelo(clave) {
  const cfg = CAT[clave];
  return Promise.all([pidePlantilla(clave), ...(cfg.remolque ? [pidePlantilla(cfg.remolque)] : [])]);
}
export function precarga() {
  return Promise.all(Object.values(LISTAS).flat().map(pideModelo)).then(r => r.every(l => l.every(Boolean)));
}
// Una copia del modelo: comparte geometrías y materiales con las demás (la pintura va por color)
function monta(pl, color) {
  const g = new THREE.Group(); g.name = 'modelo:' + pl.clave;
  const fija = o => { o.matrixAutoUpdate = false; o.updateMatrix(); return o; };
  const malla = (c, donde) => {
    const m = new THREE.Mesh(c.geo, matCubo(c, color)); m.name = c.tipo;
    if (TRANSP[c.tipo] || m.material.transparent) m.renderOrder = 2; else { m.castShadow = true; m.receiveShadow = c.tipo === 'pintura'; }
    donde.add(fija(m)); return m;
  };
  // vista desde dentro con la cabina del propio modelo: lunas claras en vez de las tintadas, y fuera lo que tapa la vista
  const dentro = pl.cfg.interior === 'real', soloFuera = [], soloDentro = [];
  for (const c of pl.cubos) {
    const m = malla(c, g);
    if (!dentro) continue;
    if (c.fuera) soloFuera.push(m);
    else if (c.tipo === 'cristal') {
      soloFuera.push(m);
      const d = new THREE.Mesh(c.geo, matCristalDentro()); d.name = 'cristalDentro'; d.renderOrder = 2; d.visible = false; d.raycast = () => {};
      g.add(fija(d)); soloDentro.push(d);
    }
  }
  const ruedas = pl.ruedas.map(r => {
    const pivote = new THREE.Group(), giro = new THREE.Group(); pivote.name = 'rueda'; pivote.position.copy(r.centro); pivote.add(giro); g.add(pivote);
    for (const c of r.cubos) malla(c, giro);
    return { pivote, malla: giro, r: r.r, dir: r.dir };
  });
  const luces = pl.luces.map(l => {
    const off = l.oculta ? null : l.tipo === 'tal' ? l.mat : mat('cubo:' + l.tipo, MATCUBO[l.tipo]);
    const m = new THREE.Mesh(l.geo, off || matLuzM('faro', true)); m.name = 'luz:' + l.claves.join('+'); m.visible = !l.oculta;
    if (l.oculta) m.renderOrder = 1; else m.castShadow = true;
    g.add(fija(m));
    return { malla: m, claves: l.claves, cara: l.cara, oculta: l.oculta, off, on: null };
  });
  const halos = pl.halos.map(h => {
    const sp = new THREE.Sprite(matHalo(h.tl));
    sp.position.copy(h.pos); sp.scale.set(h.tam, h.tam, 1); sp.visible = false; sp.renderOrder = 3; sp.name = 'destello:' + h.clave;
    g.add(fija(sp)); return { sp, clave: h.clave };
  });
  return { g, ruedas, luces, halos, dentro, soloFuera, soloDentro };
}

// ---------- Lo que se exporta ----------
export function creaVehiculo(tipo, color = 0x2f6fb5, op = {}) {
  if (!DIBUJA[tipo]) throw new Error('creaVehiculo: tipo desconocido "' + tipo + '"');
  let pl = PLANOS[tipo];
  if (!pl) { const P = new Plano(); DIBUJA[tipo](P); pl = PLANOS[tipo] = P.cierra(); }
  const T = TIPOS[tipo], V = VISION[tipo];
  const grupos = [new THREE.Group()];
  grupos[0].name = 'vehiculo:' + tipo;
  if (pl.remolque) { grupos.push(new THREE.Group()); grupos[1].name = 'remolque:' + tipo; }
  // la maqueta hecha por código va en su propio grupo: se ve mientras llega el modelo real y en la vista desde dentro
  const maq = grupos.map(g => { const m = new THREE.Group(); m.name = 'maqueta'; g.add(m); return m; });
  const fija = o => { o.matrixAutoUpdate = false; o.updateMatrix(); return o; };

  // mallas fijas y luces (una malla por función y grupo)
  const luces = {}, forros = [];      // forros: pilares y techo, del color de la chapa por fuera y gris oscuro en la vista desde dentro
  const deLuz = clave => luces[clave] || (luces[clave] = { mallas: [], halos: [], on: null });
  for (const k in pl.geos) {
    const [g, m] = k.split('|'), geo = pl.geos[k];
    let malla;
    if (m.startsWith('luz:')) { malla = new THREE.Mesh(geo, matLuzOff()); deLuz(m.slice(4)).mallas.push(malla); }
    else {
      malla = new THREE.Mesh(geo, m === 'chapa' || m === 'forro' ? matChapa(color) : m === 'cristal' ? matCristal() : m === 'grano' ? matGrano() : matDet());
      if (m === 'cristal') malla.renderOrder = 2; else malla.castShadow = true;
      if (m === 'forro') forros.push(malla);
    }
    malla.name = m; maq[g].add(fija(malla));
  }
  for (const h of pl.halos) {
    const sp = new THREE.Sprite(matHalo(h.tl));
    sp.position.copy(h.pos); sp.scale.set(h.tam, h.tam, 1); sp.visible = false; sp.renderOrder = 3; sp.name = 'destello:' + h.clave;
    maq[h.g].add(fija(sp)); deLuz(h.clave).halos.push(sp);
  }
  // ruedas: un pivote (dirección) y dentro la rueda (giro)
  const ruedas = [];
  for (const r of pl.ruedas) {
    const pivote = new THREE.Group(), malla = new THREE.Mesh(U.rueda, matDet());
    pivote.position.set(r.x, r.r, r.z); malla.scale.set(r.r, r.r, r.w); malla.castShadow = true; malla.name = 'rueda';
    pivote.add(malla); maq[r.g].add(pivote); ruedas.push({ pivote, malla, r: r.r, dir: r.dir });
  }
  // cristales de los retrovisores
  const espejos = {};
  for (const e of pl.espejos) {
    const malla = new THREE.Mesh(U.plano, matEspejo());
    malla.position.set(e.x, e.y, e.z); malla.rotation.y = -Math.PI / 2; malla.scale.set(e.ancho, e.alto, 1); malla.name = 'espejo:' + e.n;
    maq[0].add(fija(malla)); espejos[e.n] = malla;
  }
  // charcos de luz y foco
  const haces = {};
  for (const clase in HAZ) {
    const h = HAZ[clase], malla = new THREE.Mesh(U.suelo, matHaz(clase));
    malla.position.set(T.L / 2 - 0.15 + h.largo / 2, 0.03, 0); malla.scale.set(h.largo, 1, h.ancho);
    malla.visible = false; malla.renderOrder = 1; malla.name = 'haz:' + clase;
    grupos[0].add(fija(malla)); haces[clase] = malla;
  }
  const foco = new THREE.SpotLight(0xfff1d6, 0, 50, 0.5, 0.7, 0.6);
  foco.position.set(T.L / 2 + 0.05, pl.faro, 0); foco.target.position.set(T.L / 2 + 20, 0.2, 0); foco.name = 'foco';
  grupos[0].add(foco, foco.target);
  let focoAct = null;
  // haces volumétricos: un cono por faro y clase (salen de los faros de la maqueta hasta que llega el modelo real)
  const conos = {};
  const faroMaq = (cl, s) => { const h = pl.halos.find(h => h.g === 0 && h.clave === cl && h.pos.z * s > 0 && h.pos.x > 0); return h ? h.pos : V3(T.L / 2, pl.faro, s * T.W * 0.38); };
  for (const [clase, cl] of [['cruce', 'cruce'], ['carretera', 'carretera'], ['niebla', 'nieblaDel']]) {
    conos[clase] = [-1, 1].map(s => {
      const m = new THREE.Mesh(geoCono(clase), matCono(clase));
      m.position.copy(faroMaq(cl, s)); m.visible = false; m.renderOrder = 4; m.frustumCulled = true; m.name = 'cono:' + clase; m.raycast = () => {};
      grupos[0].add(fija(m)); return m;
    });
  }

  // ----- modelo real -----
  let clave = null;
  if (!op.maqueta) {
    const lista = MODELOS[tipo] || [];
    if (op.modelo && CAT[op.modelo] && CAT[op.modelo].tipo === tipo && (EN_CASA || !SOLO_EN_CASA.includes(op.modelo))) clave = op.modelo;
    else if (lista.length) clave = lista[TURNO[tipo]++ % lista.length].clave;
  }
  let real = null, interior = false;      // real: [{ g, ruedas, luces, halos }] por grupo
  const ojo = V3(V.ojo[0], V.alto, -V.ojo[1]);
  function reparte() {
    const r = real && real[0], suya = !!(r && r.dentro);      // suya: desde dentro se ve la cabina del propio modelo
    maq[0].visible = !r || (interior && !suya);
    const mf = interior ? matForro() : matChapa(color); for (const m of forros) m.material = mf;
    if (r) {
      r.g.visible = !interior || suya;
      if (suya) { for (const m of r.soloFuera) m.visible = !interior; for (const m of r.soloDentro) m.visible = interior; }
    }
    if (maq[1]) maq[1].visible = !real || !real[1];
  }
  const listo = !clave ? Promise.resolve(false) : pideModelo(clave).then(pls => {
    if (!pls[0]) return false;
    real = pls.map((p, g) => {
      if (!p) return null;
      const r = monta(p, color);
      r.g.traverse(o => { Object.assign(o.userData, grupos[g].userData); });   // lo que quien llama haya apuntado en el grupo (para elegir con el ratón)
      grupos[g].add(r.g); return r;
    });
    for (const clase in conos) { const f = pls[0].faros[clase] || pls[0].faros.cruce; if (f) conos[clase].forEach((m, i) => { m.position.copy(f[i]); if (clase === 'niebla' && !pls[0].faros.niebla) m.position.y *= 0.6; m.updateMatrix(); }); }
    if (pls[0].faros.cruce) foco.position.y = pls[0].faros.cruce[0].y;
    const co = pls[0].cfg.interior === 'real' && pls[0].cfg.ojo;      // ojo propio del modelo: [dx, altura, dz] (dx y dz, respecto al de VISION)
    if (co) ojo.set(V.ojo[0] + co[0], co[1] ?? V.alto, -V.ojo[1] + co[2]);
    reparte(); firma = -1; ponLuces(ultimas); ponRuedas(ultAv, ultDir);
    return true;
  });

  const pon = (clave, v) => {
    const l = luces[clave];
    if (!l || l.on === v) return;
    l.on = v;
    for (const m of l.mallas) m.material = v ? matLuzOn() : matLuzOff();
    for (const h of l.halos) h.visible = v;
  };
  // e: todo booleanos; el parpadeo de los intermitentes ya viene resuelto. La de posición va también con cualquier otro alumbrado.
  let firma = -1, ultimas = {}, ultAv = 0, ultDir = 0;
  const est = {};
  function ponLuces(e = {}) {
    ultimas = e;
    est.pos = !!(e.pos || e.cruce || e.carretera || e.nieblaDel || e.nieblaTras);
    est.cruce = !!e.cruce; est.carretera = !!e.carretera; est.nieblaDel = !!e.nieblaDel; est.nieblaTras = !!e.nieblaTras;
    est.freno = !!e.freno; est.atras = !!e.atras; est.intIzq = !!e.intIzq; est.intDer = !!e.intDer;
    let f = 0; for (let i = 0; i < PRIO.length; i++) if (est[PRIO[i]]) f |= 1 << i;
    if (f === firma) return;
    firma = f;
    for (const k of PRIO) pon(k, est[k]);
    haces.cruce.visible = est.cruce; haces.carretera.visible = est.carretera; haces.niebla.visible = est.nieblaDel;
    for (const m of conos.cruce) m.visible = est.cruce;
    for (const m of conos.carretera) m.visible = est.carretera;
    for (const m of conos.niebla) m.visible = est.nieblaDel;
    const cual = est.carretera ? 'carretera' : est.cruce ? 'cruce' : est.nieblaDel ? 'niebla' : null;
    if (cual !== focoAct) {
      focoAct = cual;
      if (!cual) foco.intensity = 0;
      else { const c = FOCO[cual]; foco.intensity = c[0]; foco.distance = c[1]; foco.angle = c[2]; foco.target.position.set(T.L / 2 + c[3], cual === 'carretera' ? 0.6 : 0.1, 0); }
    }
    if (real) for (const r of real) {
      if (!r) continue;
      for (const h of r.halos) h.sp.visible = est[h.clave];
      for (const l of r.luces) {
        let on = null; for (const k of PRIO) if (est[k] && l.claves.includes(k)) { on = k; break; }
        if (on === l.on) continue;
        l.on = on;
        if (on) { l.malla.material = matLuzM(tlDe(on, l.cara), l.oculta); l.malla.visible = true; }
        else if (l.oculta) l.malla.visible = false; else l.malla.material = l.off;
      }
    }
  }
  function ponRuedas(avance = 0, direccion = 0) {
    ultAv = avance; ultDir = direccion;
    for (const r of ruedas) { r.malla.rotation.z = -avance / r.r; if (r.dir) r.pivote.rotation.y = direccion; }
    if (real) for (const q of real) if (q) for (const r of q.ruedas) { r.malla.rotation.z = -avance / r.r; if (r.dir) r.pivote.rotation.y = direccion; }
  }
  function ponInterior(si) { interior = !!si; reparte(); }
  ponLuces({});
  return { grupo: grupos[0], remolque: grupos[1] || null, ponLuces, ojo, espejos, ponRuedas, tipo,
    listo, ponInterior, modelo: clave ? CAT[clave].nombre : 'Maqueta', clave };
}
// para la página de pruebas
export const _interno = { CAT, CARGA, LISTAS, pidePlantilla };
