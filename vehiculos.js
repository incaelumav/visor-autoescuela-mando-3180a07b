// vehiculos.js — vehículos del visor de autoescuela (three.js 0.180): modelos 3D reales (GLB de la carpeta modelos/, CC BY,
// ver modelos/CREDITOS.txt). La maqueta hecha por código queda para la vista desde dentro y por si un modelo no llega a cargarse.
//
//   const v = creaVehiculo('turismo' | 'furgo' | 'bus' | 'camion', 0x2f6fb5, { modelo, maqueta });
//                También 'peaton' | 'ciclista' | 'moto' | 'patinete' | 'jinete' | 'tractor' | 'ambulancia' | 'policia' | 'oveja' |
//                'ciervo': figuras hechas por código (medidas en tipos_extra.js), con el mismo contrato. Van explicadas más
//                abajo, en «Figuras que no son coches» (variantes, luces azules de urgencia, rotativo del tractor).
//                op.modelo: clave de MODELOS[tipo]; si falta, sale del color pedido (siempre el mismo para el mismo color).
//                op.maqueta: true → solo la maqueta por código.
//   v.grupo      THREE.Group del vehículo (en 'camion', la tractora). Origen en el centro, a ras de suelo.
//                Delante = +X, izquierda = −Z, arriba = +Y.
//   v.remolque   null salvo en 'camion': THREE.Group del semirremolque (origen en su centro; lo coloca quien llama).
//   v.ponLuces({ pos, cruce, carretera, nieblaDel, nieblaTras, freno, atras, intIzq, intDer })
//   v.ojo        THREE.Vector3 con el ojo del conductor en coordenadas del grupo. Empieza donde dice VISION y, al llegar un
//                modelo con cabina propia, se corrige sobre el mismo vector (como mucho 15 cm en planta; la altura, lo que pida).
//   v.ponV16(si)  baliza V-16 de avería en lo más alto del techo, con su destello (en los de cuatro ruedas; en los demás no hace nada).
//   Añadidos:
//   v.espejos    { izq, der, int? }: la malla del cristal de cada retrovisor (un plano con UV, por si se le quiere
//                poner la textura de una cámara). Mira hacia atrás (−X); su +X local es la derecha del coche.
//   v.ponRuedas(avance, direccion)   gira las ruedas: avance en metros recorridos, direccion en radianes (+ = izquierda).
//   v.tipo
//   v.listo      Promise que se resuelve (true/false) cuando el modelo real está cargado y puesto; hasta entonces no se ve nada (pasados 8 s, o si falla, la maqueta).
//   v.ponInterior(si)   true → vista desde dentro; false → modelo real visto desde fuera. Solo cambia visibilidades (es barata
//                y se puede llamar varias veces por fotograma). Según la ficha del modelo (interior: 'real' | 'maqueta'):
//                'real' deja el modelo con su salpicadero y su volante, cambia las lunas tintadas por unas claras y quita lo
//                que tapa la vista (reposacabezas del conductor); 'maqueta' esconde el modelo y enseña la cabina hecha por
//                código, con pilares y techo forrados en oscuro.
//   v.modelo     nombre legible del modelo ('Renault Mégane II'), o 'Maqueta'.
//   ponNoche(f)  (exportada aparte) f = 1 noche, 0 día: baja los charcos de luz y los destellos a pleno sol.
//   ponBruma(f)  0 día claro … 1 niebla cerrada: fuerza de los haces volumétricos de los faros.
//   MODELOS      { turismo: [{ clave, nombre }], furgo: [...], bus: [...], camion: [...] }
//   VARIANTES    { peaton: ['adulto1', …], jinete: ['castano', …], … }: lo que admite op.modelo en cada figura nueva.
//   precarga([claves])   Promise: baja y prepara esos GLB. Sin claves no baja nada (cada escena pide solo los que usa).
//   modeloPara(escena, actor)   la clave de modelo que le toca a ese actor en esa escena: siempre la misma.
//
// Las coordenadas de sim.js son (x delante, y izquierda); aquí son (x, altura, −y).
// El semirremolque del camión va entero por código (plantillaSemi), con los ejes donde lo hace girar el simulador.
// Todo lo fijo de cada tipo se funde en tres mallas (chapa, detalles y cristales) y las luces en una malla por función,
// con las geometrías compartidas entre todos los vehículos del mismo tipo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TIPOS, VISION } from './sim.js?v=85cd2dcccf';
import { TIPOS_EXTRA, VISION_EXTRA } from './tipos_extra.js?v=85cd2dcccf';
import { conNiveles, pideSimple, numeros, suelta } from './niveles.js?v=85cd2dcccf';
import { TIPOS_REMOLQUES } from './tipos_remolques.js?v=85cd2dcccf';
import { creaTranvia } from './tranvia.js?v=85cd2dcccf';
import { esDeAutopista, creaDeAutopista } from './vehiculos_autopista.js?v=85cd2dcccf';      // quitanieves, conservación y transporte especial
import { creaConRemolque, esConRemolque, ponNocheRemolques } from './vehiculos_remolques.js?v=85cd2dcccf';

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
const UVOL = { value: 0.068 }, UNOCHE = { value: 1 };
const fHalo = tl => TL[tl].dia + (1 - TL[tl].dia) * NOCHE, fHaz = () => 0.04 + 0.96 * NOCHE;
const matHalo = tl => mat('halo' + tl, () => {
  const m = new THREE.SpriteMaterial({ map: texHalo(), color: TL[tl].halo, transparent: true, opacity: TL[tl].op * fHalo(tl), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  m.userData.base = TL[tl].op; m.userData.tl = tl; return m;
});

// Dibujo de un haz sobre el suelo: u = 0 junto al coche → 1 lejos; s = −1 izquierda → +1 derecha. Ya solo lo usa el rotativo del tractor:
// los faros alumbran con su foco (sumar una mancha blanca al suelo quemaba la calzada y tapaba las zonas de visión).
const HAZ = { niebla: { op: 0.2 } };
function texHaz(clase) {
  const w = 256, h = 128, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(w, h), d = im.data;
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / (w - 1), s = (j / (h - 1)) * 2 - 1, as = Math.abs(s);
    const hw = 0.3 + 0.7 * Math.pow(u, 0.5), a = ss(0, 0.1, u) * Math.pow(1 - u, 1.1) * (1 - ss(0.5 * hw, hw, as));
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
  if (MAT.cristalDentro) MAT.cristalDentro.color.setHex(0xb9c9cf).multiplyScalar(1 - 0.9 * NOCHE);      // de noche la luna no devuelve luz: si no, todo se veía lechoso desde dentro
  UVOL.value = fVol(); UNOCHE.value = NOCHE * NOCHE; ponNocheRemolques(NOCHE);
}
// f = 0 aire limpio … 1 niebla cerrada: cuanto más hay en el aire, más se ven los haces de los faros.
export function ponBruma(f) { BRUMA = Math.min(1, Math.max(0, +f || 0)); UVOL.value = fVol(); }

// ---------- La luz de los faros ----------
// Un foco por vehículo que alumbra de verdad el suelo, los demás vehículos, las personas y las señales, con el dibujo de cada luz:
//   cortas: unos 40 m por delante, algo más por la derecha, y con corte: por encima de los faros casi no llega nada;
//   largas: más de 100 m, más altas y más concentradas;   antiniebla: ancha, baja y corta.
// Va en el sombreador de las luces de three: un foco con decay 11, 12 o 13 se reparte así en vez de como un cono. La luz llega al suelo
// algo más de pie de lo que tocaría (en la realidad entra rasante y la calzada devuelve parte hacia el conductor): por eso se suma «arriba».
// FOCO: [intensidad, alcance en metros, clase en el sombreador]
const FOCO = { cruce: [10, 42, 11], carretera: [14, 125, 12], niebla: [4, 17, 13] };
if (!THREE.ShaderChunk.lights_pars_begin.includes('faroCoche')) {
  THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace(/void getSpotLightInfo\([^)]*\)\s*\{/, m => `
	void faroCoche( const in SpotLight s, const in vec3 p, out IncidentLight light ) {
		light.color = vec3( 0.0 ); light.visible = false; light.direction = vec3( 0.0, 1.0, 0.0 );
		vec3 d = p - s.position, f = - s.direction; float x = dot( d, f );
		if ( x < 0.02 || x > s.distance * 1.7 || dot( s.color, s.color ) < 1e-8 ) return;
		vec3 w = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ), u = normalize( w - f * dot( w, f ) );
		float y = dot( d, u ), z = dot( d, cross( f, u ) ), az = abs( z ), e, hw;
		if ( s.decay < 11.5 ) {
			hw = 1.1 + 0.34 * x; float al = s.distance * ( 1.0 + 0.4 * smoothstep( -0.5, 3.0, z ) );
			e = ( 1.0 - smoothstep( 0.3 * al, al * 1.12, x ) ) / ( 1.0 + x / 20.0 );
			e *= mix( 0.045, 1.0, 1.0 - smoothstep( -0.06, 0.1 + 0.006 * x, y + 0.004 * x - 0.13 * clamp( z - 0.4, 0.0, 6.0 ) ) );
		} else if ( s.decay < 12.5 ) {
			hw = 1.0 + 0.2 * x;
			e = ( 1.0 - smoothstep( 0.45 * s.distance, 1.25 * s.distance, x ) ) / ( 1.0 + x / 48.0 );
			e *= 1.0 - smoothstep( 0.35 + 0.05 * x, 0.9 + 0.12 * x, y );
		} else {
			hw = 1.4 + 0.9 * x;
			e = ( 1.0 - smoothstep( 0.25 * s.distance, s.distance, x ) ) * ( 1.0 - smoothstep( 0.0, 0.25, y + 0.01 * x ) );
		}
		e *= ( 1.0 - smoothstep( 0.35 * hw, hw, az ) ) * smoothstep( 0.05, 2.6, x );
		if ( e < 0.0008 ) return;
		light.color = s.color * e; light.visible = true; light.direction = normalize( normalize( - d ) + 0.55 * w );
	}
	${m}
		if ( spotLight.decay > 10.0 ) { faroCoche( spotLight, geometryPosition, light ); return; }`);
}
// El foco que lleva cada vehículo; ponFoco lo pone en una clase de luz (o null: apagado)
function hazFoco(x, y) {
  const foco = new THREE.SpotLight(0xfff0d4, 0, 50, 0.62, 1, 11); foco.name = 'foco';
  foco.position.set(x + 0.05, y, 0); foco.target.position.set(x + 20, y, 0);
  foco.shadow.mapSize.set(1024, 1024); foco.shadow.camera.near = 0.2; foco.shadow.bias = -0.0006; foco.shadow.normalBias = 0.05; foco.shadow.radius = 2.5;      // solo la usa uno a la vez, en calidad alta (ver ambiente.js)
  return foco;
}
const fFoco = () => 0.12 + 0.88 * NOCHE;      // a pleno sol los faros no alumbran nada que se note
function ponFoco(foco, cual, k = 1) {
  if (!cual) { foco.intensity = 0; return; }
  const c = FOCO[cual]; foco.intensity = c[0] * k * fFoco(); foco.distance = c[1]; foco.decay = c[2]; foco.target.position.y = foco.position.y;
}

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
  P.caja('grano', INTERIOR, xB, xB + 0.012, suelo, alto - 0.02, -0.95, 0.95); P.caja('grano', rgb(INTERIOR, 1.35), xB + 0.012, xB + 0.026, cint + 0.12, hT - 0.12, -0.8, 0.8);      // tabique con la carga, forrado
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
//             goma, negro, negroB (negro brillante), cromo, llanta, mate, brillo, metal, rojo, ambar, blanco, tal (su textura), quita,
//             tinte (su textura; donde el alfa vale 1 es chapa y se tiñe del color del coche)
//   luces     piezas del propio modelo que se encienden: { m: material(es), c: 'freno+pos' | 'int' | ..., zona: 'del' | 'tras',
//             lado: −1 | 1, si: (x, y, z) => bool, off: aspecto apagada, tam: tamaño del destello (0 = sin él) }
//   lentes    luces puestas a mano sobre la chapa (un parche que solo se ve encendido, más el destello):
//             { c, cara: 'del' | 'tras' | 'lat', y, z (o x si cara = 'lat'), w, h, tam, lado }; se repiten a los dos lados
//   noGira    materiales que caen dentro de la rueda pero no giran (pinzas de freno)
//   cabina    'turismo' | 'camion': modelo sin nada dentro; se le ponen asientos, salpicadero y volante hechos por código (cabinaPara)
//   lunas     (x, y, z, material) → true: triángulos que son luna aunque el modelo los traiga opacos
//   remolque  clave de la ficha del semirremolque (solo la tractora)
const LUCES_RAZOR = [   // Tucson y Duster (razor24): los pilotos vienen en materiales aparte
  { m: 'front_lamps', c: 'nieblaDel', si: (x, y) => y < 0.7 }, { m: 'front_lamps', c: 'cruce+carretera+pos' },
  { m: ['blinker_lamps', 'back_blinkers'], c: 'int' },
  { m: 'brakelights_red', c: 'nieblaTras', si: (x, y, z) => y < 0.75 && z < 0 }, { m: 'brakelights_red', c: 'freno+pos', si: (x, y) => y >= 0.75 },
  { m: 'rearlights_white', c: 'atras', off: 'blanco' },
];
// zona que se esconde en la vista desde dentro (el reposacabezas del conductor, sobre todo): una caja en metros
const caja = (x0, x1, y0, y1, z0, z1) => (x, y, z) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1;
const CAT = {
  megane2: { archivo: 'megane2.glb', nombre: 'Renault Mégane II', tipo: 'turismo', vuelta: true, ancho: 1.80, pintura: ['gvde_boya'], cabina: 'turismo',      // traía las lunas opacas y nada dentro
    mats: { material_12: 'cristal', itex: 'claro', 'Material.013': 'goma', 'Material.014': 'llanta' },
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
    mats: { 'Material.017': 'cristal' }, interior: 'maqueta', endereza: /^(wheel|cal)/i,      // las ruedas de delante venían torcidas
   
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
  peugeot_308: { archivo: 'peugeot_308.glb', nombre: 'Peugeot 308', tipo: 'turismo', ancho: 1.804, normales: 40, pintura: ['Carro_Pintura'],
    interior: 'real', dentroQuita: caja(-0.65, -0.2, 1.08, 1.34, -0.62, -0.12),
    lentes: [
      { c: 'int', cara: 'del', y: 0.762, z: 0.75, w: 0.08, h: 0.05 }, { c: 'cruce', cara: 'del', y: 0.739, z: 0.672, w: 0.1, h: 0.08 },
      { c: 'carretera', cara: 'del', y: 0.722, z: 0.537, w: 0.1, h: 0.07 }, { c: 'pos', cara: 'del', y: 0.74, z: 0.605, w: 0.04, h: 0.04 },
      { c: 'nieblaDel', cara: 'del', y: 0.362, z: 0.674, w: 0.08, h: 0.08 }, { c: 'int', cara: 'lat', x: 0.75, y: 1.0, w: 0.05, h: 0.03 },
      { c: 'int', cara: 'tras', y: 0.957, z: 0.72, w: 0.08, h: 0.07 }, { c: 'freno+pos', cara: 'tras', y: 0.957, z: 0.61, w: 0.12, h: 0.09 },
      { c: 'nieblaTras', cara: 'tras', y: 0.94, z: 0.505, w: 0.07, h: 0.06, lado: -1 }, { c: 'atras', cara: 'tras', y: 0.94, z: 0.44, w: 0.05, h: 0.05 },
      { c: 'freno', cara: 'tras', y: 1.365, z: 0, w: 0.4, h: 0.025, tam: 0.5 },
    ] },
  // berlina: traía dentro un letrero suelto del autor (Text__0), que se quita; está citado en modelos/CREDITOS.txt
  bmw_e90: { archivo: 'bmw_e90.glb', nombre: 'BMW Serie 3 (berlina)', tipo: 'turismo', ancho: 1.79, pintura: ['material_0'], quita: /^Text__0/, interior: 'maqueta',
    mats: { 'Material.001': 'negro', 'Material.004': 'negroB', 'Material.009': 'negro', velg: 'tal', 'Material.008': 'plastico', 'Material.006': 'cromo', glass: 'cristal' },
    lentes: [
      { c: 'int', cara: 'del', y: 0.632, z: 0.755, w: 0.07, h: 0.06 }, { c: 'cruce', cara: 'del', y: 0.628, z: 0.655, w: 0.1, h: 0.09 },
      { c: 'carretera', cara: 'del', y: 0.62, z: 0.52, w: 0.1, h: 0.08 }, { c: 'pos', cara: 'del', y: 0.625, z: 0.588, w: 0.045, h: 0.045 },
      { c: 'nieblaDel', cara: 'del', y: 0.312, z: 0.66, w: 0.13, h: 0.04 }, { c: 'int', cara: 'lat', x: 0.98, y: 0.72, w: 0.07, h: 0.028 },
      { c: 'int', cara: 'tras', y: 0.842, z: 0.63, w: 0.16, h: 0.05 }, { c: 'freno+pos', cara: 'tras', y: 0.763, z: 0.655, w: 0.15, h: 0.08 },
      { c: 'atras', cara: 'tras', y: 0.812, z: 0.475, w: 0.07, h: 0.05 }, { c: 'nieblaTras', cara: 'tras', y: 0.757, z: 0.515, w: 0.08, h: 0.06, lado: -1 },
      { c: 'freno', cara: 'tras', y: 1.235, z: 0, w: 0.34, h: 0.025, tam: 0.5 },
    ] },
  // utilitario de tres puertas de los años 90
  ibiza_1996: { archivo: 'ibiza_1996.glb', nombre: 'Seat Ibiza (1996)', tipo: 'turismo', ancho: 1.64, pintura: ['Carpaint_Flakes_Ruby'], interior: 'maqueta',
    mats: { Acrylic_Opaque_Black_Dirty: 'plastico', Aluminium_Clean: 'cromo', Glass_Mirror: 'cromo', Glass_Amber: 'cristal', Material_242: 'negro' },
    lentes: [
      { c: 'int', cara: 'del', y: 0.677, z: 0.738, w: 0.06, h: 0.08 }, { c: 'cruce', cara: 'del', y: 0.677, z: 0.635, w: 0.11, h: 0.09 },
      { c: 'carretera', cara: 'del', y: 0.677, z: 0.5, w: 0.1, h: 0.08 }, { c: 'pos', cara: 'del', y: 0.66, z: 0.568, w: 0.045, h: 0.045 },
      { c: 'nieblaDel', cara: 'del', y: 0.372, z: 0.62, w: 0.12, h: 0.045 }, { c: 'int', cara: 'lat', x: 0.86, y: 0.66, w: 0.06, h: 0.03 },
      { c: 'int', cara: 'tras', y: 0.9, z: 0.7, w: 0.09, h: 0.045 }, { c: 'freno+pos', cara: 'tras', y: 0.845, z: 0.69, w: 0.12, h: 0.06 },
      { c: 'atras', cara: 'tras', y: 0.875, z: 0.575, w: 0.05, h: 0.07 }, { c: 'nieblaTras', cara: 'tras', y: 0.875, z: 0.515, w: 0.05, h: 0.07, lado: -1 },
      { c: 'freno', cara: 'tras', y: 1.3, z: 0, w: 0.3, h: 0.025, tam: 0.5 },
    ] },
  // todocamino, aligerado de 155.000 a 36.000 triángulos
  qashqai: { archivo: 'qashqai.glb', nombre: 'Nissan Qashqai', tipo: 'turismo', ancho: 1.835, pintura: ['qcarpaint_red1'], interior: 'real', ojo: [-0.08, 1.29, 0], dentroQuita: (x, y, z, m) => x > -0.65 && x < -0.1 && z > -0.59 && z < -0.12 && y < 1.45 && (y > 0.92 || (m === 'qneishi_mix1' && y > 0.5 && x < -0.3 - 0.1 * (0.92 - y))), forro: [-2.1, 0.75], aclara: { qneishi_mix1: [2.5, 3.1, 3] },
    mats: { qblackplasic_ref1: 'negroB', qblack3: 'negro', qblackplasic_roughness_withouttex1: 'plastico', qblackplasic_roughness1: 'plastico', qMaterial__2256: 'negroB', qMaterial__2257: 'negro', qsliver_plastic1: { rol: 'metal', color: 0x8a8d91 },
      qlight_glass3: 'claro', qwindow1: 'cristal' },
    lentes: [
      { c: 'int', cara: 'del', y: 0.853, z: 0.7, w: 0.09, h: 0.04 }, { c: 'cruce', cara: 'del', y: 0.822, z: 0.622, w: 0.09, h: 0.07 },
      { c: 'carretera', cara: 'del', y: 0.8, z: 0.52, w: 0.09, h: 0.065 }, { c: 'pos', cara: 'del', y: 0.775, z: 0.575, w: 0.16, h: 0.018 },
      { c: 'nieblaDel', cara: 'del', y: 0.363, z: 0.69, w: 0.1, h: 0.06 }, { c: 'int', cara: 'lat', x: 0.6, y: 1.1, w: 0.1, h: 0.02 },
      { c: 'int', cara: 'tras', y: 1.02, z: 0.62, w: 0.13, h: 0.045 }, { c: 'freno+pos', cara: 'tras', y: 0.965, z: 0.68, w: 0.14, h: 0.05 },
      { c: 'atras', cara: 'tras', y: 1.015, z: 0.47, w: 0.09, h: 0.04 }, { c: 'nieblaTras', cara: 'tras', y: 0.409, z: 0, w: 0.15, h: 0.04, tam: 0.75 },
      { c: 'freno', cara: 'tras', y: 1.434, z: 0, w: 0.22, h: 0.03, tam: 0.5 },
    ] },
  // berlina clásica de los 80: la chapa va en su textura (limpia y sin matrícula); el alfa dice dónde hay pintura y se tiñe (rol 'tinte')
  corolla: { archivo: 'corolla.glb', nombre: 'Toyota Corolla (años 80)', tipo: 'turismo', ancho: 1.635, normales: 42, mats: { Default_Material_0: 'tinte', material: 'cristal' }, interior: 'maqueta',
    lentes: [
      { c: 'int', cara: 'del', y: 0.496, z: 0.57, w: 0.17, h: 0.045 }, { c: 'cruce', cara: 'del', y: 0.673, z: 0.655, w: 0.13, h: 0.09 },
      { c: 'carretera', cara: 'del', y: 0.673, z: 0.52, w: 0.1, h: 0.09 }, { c: 'pos', cara: 'del', y: 0.655, z: 0.588, w: 0.045, h: 0.045 },
      { c: 'nieblaDel', cara: 'del', y: 0.36, z: 0.55, w: 0.11, h: 0.06 }, { c: 'int', cara: 'lat', x: 0.9, y: 0.6, w: 0.06, h: 0.03 },
      { c: 'int', cara: 'tras', y: 0.843, z: 0.655, w: 0.13, h: 0.045 }, { c: 'freno+pos', cara: 'tras', y: 0.912, z: 0.655, w: 0.15, h: 0.07 },
      { c: 'atras', cara: 'tras', y: 0.843, z: 0.515, w: 0.08, h: 0.045 }, { c: 'nieblaTras', cara: 'tras', y: 0.912, z: 0.515, w: 0.1, h: 0.065, lado: -1 },
      { c: 'freno', cara: 'tras', y: 1.075, z: 0, w: 0.26, h: 0.03, tam: 0.5 },
    ] },
  // furgón de techo alto, sin emblema (furgon.glb): el de la calle y, con su librea, la ambulancia. No trae salpicadero: desde dentro, la cabina por código
  furgon: { archivo: 'furgon.glb', nombre: 'Furgón de techo alto', tipo: 'furgo', ancho: 1.975, normales: 38, pintura: ['Color_A01_1'], interior: 'maqueta',
    mats: { Color_A10: 'plastico', Color_A11: 'negro', Color_A13: 'mate', Color_A18: { rol: 'mate', color: 0x24262b }, FrontColor: { rol: 'mate', color: 0x2c2e33 }, Color_C12: 'negro', Color_004: 'negro', Color_B02: 'goma', Color_A25: 'llanta', Color_B01: 'negro',
      Color_B04: 'cromo', material: 'cromo', Color_007: { rol: 'metal', color: 0x9a9da2 }, Color_000: 'blanco', Color_002: 'blanco', Color_A01: 'ambar', Color_F19: 'ambar', Color_A23: 'rojo',
      Translucent_Glass_Gray: 'claro', Translucent_Glass_Gray_2: 'claro', Translucent_Glass_Gray_1: 'cristal', Material: 'cristal', 'Material.001': 'cristal', 'Material.002': 'cristal', 'Material.003': 'cristal', 'Material.004': 'cristal' },
    luces: [
      { m: 'material', c: 'cruce+pos', zona: 'del', tam: 0 }, { m: 'Color_000', c: 'cruce+carretera', tam: 0, off: 'blanco' },
      { m: ['Color_A01', 'Color_F19'], c: 'int', tam: 0 }, { m: 'Color_A23', c: 'nieblaTras', si: (x, y, z) => y < 0.6 && z < 0, tam: 1.2 }, { m: 'Color_A23', c: 'pos', si: (x, y) => y < 0.6, tam: 0 },
      { m: 'Color_A23', c: 'int', si: (x, y) => y > 1.08 }, { m: 'Color_A23', c: 'freno+pos', si: (x, y) => y > 0.6, max: 2 },
      { m: 'material', c: 'atras', zona: 'tras', tam: 0 }, { m: 'Translucent_Glass_Gray_2', c: 'atras', max: 2 } ],
    lentes: [ { c: 'cruce', cara: 'del', y: 0.86, z: 0.81, w: 0.13, h: 0.11 }, { c: 'carretera', cara: 'del', y: 0.77, z: 0.67, w: 0.1, h: 0.09 }, { c: 'pos', cara: 'del', y: 0.93, z: 0.88, w: 0.04, h: 0.04 },
      { c: 'int', cara: 'del', y: 0.96, z: 0.84, w: 0.13, h: 0.05 }, { c: 'nieblaDel', cara: 'del', y: 0.54, z: 0.82, w: 0.16, h: 0.07 }, { c: 'freno', cara: 'tras', y: 2.3, z: 0.1, w: 0.18, h: 0.03, tam: 0.5 } ] },
  bus_urbano: { archivo: 'bus_urbano.glb', nombre: 'Autobús urbano', tipo: 'bus', ancho: 2.499, pintura: ['standard', 'standard21'], quita: /^1616862037160$/, interior: 'real', ojo: [0, 1.9, 0], llantaGris: true,
    lentes: [
      { c: 'cruce', cara: 'del', y: 0.835, z: 0.80, w: 0.16, h: 0.12 }, { c: 'carretera', cara: 'del', y: 0.837, z: 0.645, w: 0.14, h: 0.12 },
      { c: 'pos', cara: 'del', y: 0.90, z: 0.72, w: 0.06, h: 0.03 }, { c: 'int', cara: 'del', y: 1.142, z: 1.088, w: 0.2, h: 0.08 },
      { c: 'nieblaDel', cara: 'del', y: 0.534, z: 0.869, w: 0.16, h: 0.07 }, { c: 'pos', cara: 'del', y: 2.525, z: 0.941, w: 0.07, h: 0.04, tam: 0.28 },
      { c: 'int', cara: 'lat', x: 4.4, y: 1.1, w: 0.1, h: 0.05 },
      { c: 'int', cara: 'tras', y: 1.309, z: 0.874, w: 0.15, h: 0.07 }, { c: 'freno+pos', cara: 'tras', y: 1.213, z: 0.874, w: 0.15, h: 0.07 },
      { c: 'nieblaTras+atras', cara: 'tras', y: 1.118, z: 0.874, w: 0.15, h: 0.07, lado: -1 }, { c: 'atras', cara: 'tras', y: 1.118, z: 0.874, w: 0.15, h: 0.07, lado: 1 },
      { c: 'pos', cara: 'tras', y: 2.53, z: 1.101, w: 0.07, h: 0.04, tam: 0.32 },
    ] },
  man_tgx: { archivo: 'man_tgx.glb', nombre: 'MAN TGX con semirremolque', tipo: 'camion', ancho: 2.587, pintura: ['Grey'], remolque: 'semi', cabina: 'camion', forro: [1, 2.66],
    lunas: (x, y, z, m) => m === 'Material' && ((y > 2.2 && y < 3.3 && Math.abs(z) < 1.05 && (x > 2.5 || (x > 2.4 && y < 3.05))) || (y > 2.2 && y < 3 && Math.abs(z) > 1.05 && x > 1.28 && x < 2.62)),      // parabrisas y ventanillas, que venían pintados de negro como el resto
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
  // en este orden se reparten: los que van seguidos (los protagonistas de una escena) tienen siempre formas bien distintas
  turismo: ['megane2', 'tucson', 'corolla', 'peugeot_308', 'bmw_e90', 'duster', 'ibiza_1996', 'tesla3', 'qashqai'],
  furgo: ['furgon'], bus: ['bus_urbano'], camion: ['man_tgx'],
};
// Los mismos coches en este ordenador y en la web: aquí no hay ningún modelo que no se pueda publicar (ver modelos/CREDITOS.txt).
export const MODELOS = {};
for (const t in LISTAS) MODELOS[t] = LISTAS[t].map(clave => ({ clave, nombre: CAT[clave].nombre }));
// Qué modelo le toca a un actor de una escena: siempre el mismo, sea cual sea la variante que se mire, el orden en que se abran las escenas o las
// que se añadan después. Los actores del mismo tipo van tomando modelos seguidos de la lista (formas distintas); cada escena empieza en uno.
//   modeloPara(escena, actor) → clave para op.modelo (o undefined si ese tipo no tiene modelos que repartir)
const huella = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ h >>> 13) >>> 0; };
export function modeloPara(esc, actor) {
  if (actor.modelo) return actor.modelo;
  const lista = MODELOS[actor.tipo]; if (!lista || !lista.length) return undefined;
  const ids = []; for (const v of (esc && esc.variantes) || []) for (const a of v.actores || []) if (a.tipo === actor.tipo && !ids.includes(a.id)) ids.push(a.id);
  let k = ids.indexOf(actor.id); if (k < 0) k = ids.length + huella(actor.id) % lista.length;
  return lista[(k + huella(esc && esc.id)) % lista.length].clave;
}
const DIR_MODELOS = new URL('./modelos/', import.meta.url).href;

// ---------- Acabados ----------
const LISO = {            // rol → [cubo, color lineal]
  goma: ['mate', [0.014, 0.014, 0.016]], negro: ['mate', [0.022, 0.022, 0.025]], negroB: ['brillo', [0.012, 0.012, 0.014]], plastico: ['mate', [0.045, 0.047, 0.052]],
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
  if (rol === 'tinte') return { cubo: 'tinte', mat: m };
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
// Chapa que viene en la propia textura del modelo: el alfa dice qué parte es pintura (se tiñe) y qué no (faros, plásticos, juntas)
const matTinte = (m, color) => mat('tinte' + m.uuid + color, () => {
  const r = new THREE.MeshPhysicalMaterial({ map: m.map, roughness: 0.42, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06, side: DL }), c = { value: new THREE.Color(color) };
  r.onBeforeCompile = sh => {
    sh.uniforms.uPintura = c;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPintura;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(vec3(1.0), uPintura * 1.12, diffuseColor.a); float chapaT = diffuseColor.a; diffuseColor.a = 1.0;\n  if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.028, 0.029, 0.032);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n  material.clearcoat *= gl_FrontFacing ? chapaT : 0.0;\n#endif');
  };
  r.customProgramCacheKey = () => 'tinte'; return r;
});
// luna vista desde dentro: casi no tiñe ni oscurece
const matCristalDentro = () => mat('cristalDentro', () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0xb9c9cf).multiplyScalar(1 - 0.9 * NOCHE), transparent: true, opacity: 0.045, depthWrite: false, side: DL }));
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
  cristal: () => new THREE.MeshStandardMaterial({ color: 0x0a0f14, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false, side: DL }),
  claro: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: DL }),
  rojoT: () => new THREE.MeshStandardMaterial({ color: 0x8a0a0a, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.6, depthWrite: false, side: DL }),
};
function matCubo(c, color) {
  if (c.tipo === 'pintura') return matPintura(color);
  if (c.tipo === 'tal') return c.mat;
  if (c.tipo === 'tinte') return matTinte(c.mat, color);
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

// ---------- Deslumbramiento ----------
// Quien mira de frente a unos faros los ve con un velo de luz que tapa lo de alrededor: mucho con largas, poco con cortas (que apuntan
// hacia abajo). Es una mancha por faro que mira a la cámara; crece y se apaga según lo de frente que esté y lo lejos que quede.
const GEO_VELO = new THREE.PlaneGeometry(2, 2);
const matVelo = clase => mat('velo' + clase, () => new THREE.ShaderMaterial({
  uniforms: { uNoche: UNOCHE, uClase: { value: clase === 'carretera' ? 1 : 0 } },
  vertexShader: `uniform float uNoche; uniform float uClase; varying vec2 vP; varying float vK;
    void main() {
      vec4 c = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); vec3 f = normalize( ( modelViewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz );
      float d = max( length( c.xyz ), 0.5 ), a = dot( f, - c.xyz / d );
      float frente = mix( smoothstep( 0.93, 0.999, a ) * 0.3, smoothstep( 0.88, 0.995, a ), uClase );
      vK = frente * uNoche * smoothstep( 2.0, 9.0, d ) * ( 1.0 - smoothstep( mix( 60.0, 160.0, uClase ), mix( 130.0, 380.0, uClase ), d ) );
      vP = position.xy; float r = d * mix( 0.075, 0.34, uClase );
      gl_Position = vK < 0.004 ? vec4( 2.0, 2.0, 2.0, 1.0 ) : projectionMatrix * ( c + vec4( position.xy * r, 0.0, 0.0 ) );
    }`,
  fragmentShader: `uniform float uClase; varying vec2 vP; varying float vK;
    void main() {
      float r = length( vP ); if ( r > 1.0 ) discard;
      float borde = 1.0 - smoothstep( 0.55, 1.0, r ), nucleo = exp( - r * r * mix( 60.0, 420.0, uClase ) ), velo = 0.03 / ( r * r + 0.045 ) * borde;
      float ang = atan( vP.y, vP.x ), rayo = 0.75 + 0.25 * sin( ang * 14.0 ) * sin( ang * 9.0 + 1.7 );
      gl_FragColor = vec4( vec3( 1.0, 0.95, 0.84 ) * vK * ( 5.0 * nucleo + mix( 0.5, 0.85, uClase ) * velo * rayo ), 1.0 );
    }`,
  blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false,
}));
function hazDeslumbra(grupo, sitios) {
  const l = sitios.map(p => { const m = new THREE.Mesh(GEO_VELO, matVelo('cruce')); m.position.copy(p); m.position.x += 0.12; m.visible = false; m.renderOrder = 6; m.frustumCulled = false; m.raycast = () => {}; m.userData.sinAbollar = true; m.name = 'velo'; m.matrixAutoUpdate = false; m.updateMatrix(); grupo.add(m); return m; });
  return {
    pon(cual) { for (const m of l) { m.visible = !!cual; if (cual) m.material = matVelo(cual); } },
    sitio(ps) { l.forEach((m, i) => { m.position.copy(ps[i]); m.position.x += 0.12; m.updateMatrix(); }); },
  };
}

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
// Normales nuevas para un modelo que las trae mal (la chapa lisa se veía arrugada alrededor de tiradores y juntas): en cada esquina, la
// media de las caras del mismo material que se tocan ahí y no doblan más de «grados», pesada por su superficie (mandan las caras grandes).
function rehazNormales(piezas, grados) {
  const corte = Math.cos(grados * RAD), porMat = new Map();
  for (const p of piezas) { let l = porMat.get(p.mat); if (!l) porMat.set(p.mat, l = []); l.push(p); }
  for (const l of porMat.values()) {
    const nt = l.reduce((s, p) => s + p.nt, 0), claves = new Int32Array(nt * 9), cara = new Float32Array(nt * 4); let f = 0;
    for (const p of l) for (let t = 0; t < p.nt; t++, f++) {
      const a = t * 9, q = p.pos, ux = q[a + 3] - q[a], uy = q[a + 4] - q[a + 1], uz = q[a + 5] - q[a + 2], wx = q[a + 6] - q[a], wy = q[a + 7] - q[a + 1], wz = q[a + 8] - q[a + 2];
      for (let k = 0; k < 9; k++) claves[f * 9 + k] = Math.round(q[a + k] * 2000);
      const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, m = Math.hypot(x, y, z); if (m < 1e-12) continue;
      const N = p.nor, s = x * (N[a] + N[a + 3] + N[a + 6]) + y * (N[a + 1] + N[a + 4] + N[a + 7]) + z * (N[a + 2] + N[a + 5] + N[a + 8]) < 0 ? -1 : 1;      // hacia el lado al que ya miraba
      cara[f * 4] = x * s / m; cara[f * 4 + 1] = y * s / m; cara[f * 4 + 2] = z * s / m; cara[f * 4 + 3] = m;
    }
    // caras que se tocan en cada punto
    const { de, orden } = junta(claves, 3), ini = new Uint32Array(orden.length + 1), lista = new Uint32Array(nt * 3);
    for (let i = 0; i < de.length; i++) ini[de[i] + 1]++; for (let i = 0; i < orden.length; i++) ini[i + 1] += ini[i];
    const sig = ini.slice(); for (let i = 0; i < de.length; i++) lista[sig[de[i]]++] = i / 3 | 0;
    f = 0;
    for (const p of l) for (let t = 0; t < p.nt; t++, f++) {
      const c = f * 4; if (!cara[c + 3]) continue;
      for (let k = 0; k < 3; k++) {
        let x = 0, y = 0, z = 0; const w = de[f * 3 + k];
        for (let i = ini[w]; i < ini[w + 1]; i++) { const o = lista[i] * 4, m = cara[o + 3]; if (cara[o] * cara[c] + cara[o + 1] * cara[c + 1] + cara[o + 2] * cara[c + 2] > corte) { x += cara[o] * m; y += cara[o + 1] * m; z += cara[o + 2] * m; } }
        const m = Math.hypot(x, y, z) || 1, a = t * 9 + k * 3; p.nor[a] = x / m; p.nor[a + 1] = y / m; p.nor[a + 2] = z / m;
      }
    }
  }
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
// Vértices iguales, a un solo número (tabla de enteros: unas cinco veces más rápido que con textos). K: enteros por vértice.
// → { de: número de cada vértice, orden: el primer vértice de cada número }
function junta(claves, K) {
  const n = claves.length / K; let tam = 16; while (tam < n * 2) tam *= 2;
  const tabla = new Int32Array(tam).fill(-1), de = new Uint32Array(n), orden = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) {
    const a = i * K; let h = 0; for (let k = 0; k < K; k++) h = Math.imul(h ^ claves[a + k], 0x9E3779B1) ^ h >>> 15;
    for (h &= tam - 1; ; h = h + 1 & tam - 1) {
      const w = tabla[h]; if (w < 0) { tabla[h] = m; orden[m] = i; de[i] = m++; break; }
      const b = orden[w] * K; let k = 0; while (k < K && claves[a + k] === claves[b + k]) k++;
      if (k === K) { de[i] = w; break; }
    }
  }
  return { de, orden: orden.subarray(0, m) };
}
function geoDe(c, centro) {
  const pos = new Float32Array(c.pos);
  if (centro) for (let i = 0; i < pos.length; i += 3) { pos[i] -= centro.x; pos[i + 1] -= centro.y; pos[i + 2] -= centro.z; }
  const attr = [['position', pos, 3, 1e4], ['normal', c.nor, 3, 1000]]; if (c.col) attr.push(['color', c.col, 3, 2000]); if (c.uv) attr.push(['uv', c.uv, 2, 1e4]);
  const n = pos.length / 3, K = attr.reduce((s, a) => s + a[2], 0), claves = new Int32Array(n * K); let o = 0;
  for (const [, v, s, esc] of attr) { for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) claves[i * K + o + k] = Math.round(v[i * s + k] * esc); o += s; }
  const { de, orden } = junta(claves, K), gi = new THREE.BufferGeometry();
  for (const [nombre, v, s] of attr) { const r = new Float32Array(orden.length * s); for (let i = 0; i < orden.length; i++) for (let k = 0; k < s; k++) r[i * s + k] = v[orden[i] * s + k]; gi.setAttribute(nombre, new THREE.BufferAttribute(r, s)); }
  gi.setIndex(new THREE.BufferAttribute(orden.length < 65535 ? Uint16Array.from(de) : de, 1));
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

// Interior sencillo para los modelos que vienen huecos: lo justo para que detrás de la luna haya un sitio y no se vea la calle por el otro lado
function cabinaPara(tipo) {
  const P = new Plano(), V = VISION[tipo], z = -V.ojo[1], suelo = tipo === 'camion' ? 1.5 : 0.32;
  if (tipo === 'camion') {
    P.caja('grano', MOQUETA, 0.9, 2.6, suelo, suelo + 0.02, -1.04, 1.04); P.caja('grano', INTERIOR, 0.92, 0.96, suelo, 3.3, -1.03, 1.03);
    for (const s of [-1, 1]) { P.caja('grano', INTERIOR, 0.94, 2.5, suelo, 2.2, s * 1.02, s * 1.045); P.caja('grano', INTERIOR, 0.94, 1.28, 2.2, 3.05, s * 1.02, s * 1.045); }
    P.caja('grano', 0x30343b, 0.94, 2.45, 3.06, 3.08, -1.03, 1.03);
    salpicadero(P, { xf: 2.72, xc: 2.42, yt: 2.13, yb: 1.75, z0: -1.03, z1: 1.03, zc: z, zs: 0.02 }); volante(P, V3(2.56, 2.1, z), 0.23, 50);
    for (const q of [z, -z]) asiento(P, 1.9, 1.9, q, 0.52, 0.7, TAPIZ, 0.5, true);
  } else {
    P.caja('grano', MOQUETA, -1.5, 0.95, suelo, suelo + 0.02, -0.72, 0.72); P.caja('grano', INTERIOR, -1.52, -1.48, suelo, 0.98, -0.62, 0.62); P.caja('grano', INTERIOR, -1.75, -1.2, 0.96, 0.98, -0.6, 0.6);
    salpicadero(P, { xf: 1.08, xc: 0.68, yt: 0.95, yb: 0.62, z0: -0.7, z1: 0.7, zc: z, zs: 0 }); volante(P, V3(0.6, 0.86, z), 0.175, 24);
    for (const q of [z, -z]) asiento(P, -0.24, 0.5, q, 0.48, 0.55); asiento(P, -1.0, 0.5, 0, 1.3, 0.5, TAPIZ, 0.45);
  }
  return Object.entries(P.cierra().geos).filter(([k]) => /grano|det/.test(k)).map(([, geo]) => ({ tipo: 'mate', col: true, uv: false, clave: 'cabina', geo }));
}
const cargador = new GLTFLoader();
async function hazPlantilla(clave) {
  const cfg = CAT[clave], esRem = cfg.tipo === 'remolque';
  if (cfg.codigo) return cfg.codigo(clave, cfg);
  const T = esRem ? TIPOS.camion.rem : TIPOS[cfg.tipo], L = T.L, W = T.W;
  const gltf = await cargador.loadAsync(DIR_MODELOS + cfg.archivo);
  const piezas = leePiezas(gltf.scene, cfg);
  const med = encaja(piezas, L, W, cfg), H = med.alto;
  if (cfg.normales) rehazNormales(piezas, cfg.normales);
  if (med.deforma > 0.12) console.warn('vehiculos: ' + clave + ' se deforma un ' + Math.round(med.deforma * 100) + ' % al ajustarlo a ' + L + ' × ' + W + ' m');
  for (const p of piezas) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) if (p.mat[k]) { const t = p.mat[k]; t.anisotropy = 16; if (t.magFilter === THREE.NearestFilter) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; } }   // algunas texturas vienen «a bloques» (filtro más cercano): de cerca se ven pixeladas

  if (cfg.endereza) enderezaRuedas(piezas, cfg.endereza);
  // ruedas
  const ruedas = cfg.ruedas ? cfg.ruedas.flatMap(([x, z, r, an]) => [-1, 1].map(lado => ({ x, y: r, z: lado * z, r, z0: lado * z - an / 2, z1: lado * z + an / 2, lado }))) : buscaRuedas(piezas, H, W);
  if (ruedas.length < 4) console.warn('vehiculos: ' + clave + ': solo se han encontrado ' + ruedas.length + ' ruedas');
  for (const r of ruedas) { r.dir = !esRem && r.x > 0; r.cubos = new Cubos(); r.fijos = new Cubos(); r.zin = r.lado > 0 ? r.z0 - 0.03 : r.z1 + 0.03; r.zout = r.lado > 0 ? r.z1 + 0.16 : r.z0 - 0.16; r.R2 = (r.r * 1.02) ** 2; }
  const noGira = cfg.noGira || /brake|freio|calip|^cal/i;

  // reparto de cada triángulo: rueda, pieza de luz o cuerpo
  const cuerpo = new Cubos(), luces = new Cubos();
  const quitaDentro = cfg.interior === 'real' ? cfg.dentroQuita : null, forro = cfg.interior === 'real' || cfg.cabina ? cfg.forro : null;
  const VV = VISION[cfg.tipo] || VISION.camion, ojoM = [VV.ojo[0] + (cfg.ojo ? cfg.ojo[0] : 0), (cfg.ojo && cfg.ojo[1]) || VV.alto, -VV.ojo[1] + (cfg.ojo ? cfg.ojo[2] : 0)], FORRO = [0.03, 0.031, 0.035];
  const entradas = (cfg.luces || []).map(e => ({ ...e, m: [].concat(e.m), c: e.c.split('+') }));
  const OFF = { rojo: ['brillo', LISO.rojo[1]], ambar: ['brillo', LISO.ambar[1]], claro: ['metal', [0.8, 0.8, 0.8]], cromo: ['metal', LISO.cromo[1]], negro: ['brillo', LISO.negroB[1]], blanco: ['brillo', [0.75, 0.75, 0.75]] };
  for (const p of piezas) {
    const ac = cfg.aclara && cfg.aclara[p.mat.name]; if (ac && !p.mat.userData.aclarado) { p.mat.userData.aclarado = true; p.mat.color.r *= ac[0]; p.mat.color.g *= ac[1]; p.mat.color.b *= ac[2]; }      // interiores que venían casi negros
    const info = cuboDe(p.mat, cfg, p.nombre); if (!info) continue;
    const ents = entradas.filter(e => e.m.includes(p.mat.name)), quieta = noGira.test(p.mat.name) || /^cal(\.|_|iper|\d|$)/i.test(p.nombre || ''), deRueda = repartoRuedas(p, ruedas, quieta);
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
      if (cfg.lunas && cfg.lunas(x, y, z, p.mat.name)) { cuerpo.pon(cuerpo.de('cristal', { tipo: 'cristal', col: false, uv: false }), p, t); continue; }
      const rueda = deRueda && deRueda[t] ? ruedas[deRueda[t] - 1] : null;
      if (rueda) { const q = quieta ? rueda.fijos : rueda.cubos; q.pon(q.de(info.cubo, base), p, t, info.color); continue; }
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

  // llantas que vienen pintadas de un color chillón en su textura (los bujes azules del autobús): se pasan a acero gris
  if (cfg.llantaGris) for (const r of ruedas) for (const c of r.cubos.m.values()) if (c.mat && !c.mat.userData.gris) {
    c.mat.userData.gris = true;
    c.mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  float altoL = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), satL = altoL - min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.42, 0.43, 0.45 ) * ( 0.35 + 0.8 * altoL ), smoothstep( 0.04, 0.16, satL ) );`); };
    c.mat.customProgramCacheKey = () => 'llanta-gris'; c.mat.needsUpdate = true;
  }

  let tris = 0, mallas = 0;
  const cierra = cubos => [...cubos.m.values()].filter(c => c.pos.length).map(c => { tris += c.pos.length / 9; mallas++; return { ...c, geo: geoDe(c), pos: null, nor: null, col: null, uv: null }; });
  const pl = {
    clave, cfg, alto: H, med, faros,
    cubos: cierra(cuerpo).concat(cfg.cabina ? cabinaPara(cfg.cabina) : []), luces: cierra(luces), halos,
    ruedas: ruedas.map(r => {
      const centro = V3(r.x, r.y, r.z);
      const deCubos = q => [...q.m.values()].map(c => { tris += c.pos.length / 9; mallas++; return { tipo: c.tipo, mat: c.mat, geo: geoDe(c, centro) }; });
      return { centro, r: r.r, dir: r.dir, velo: hazVeloRueda(r, cfg.llantaGris), cubos: deCubos(r.cubos), fijos: deCubos(r.fijos) };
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
// Baja por adelantado los modelos que se le digan. Sin decirle nada no baja ninguno: cada escena pide solo los suyos al crear sus vehículos.
export function precarga(claves = []) {
  return Promise.all(claves.filter(c => CAT[c]).map(pideModelo)).then(r => r.every(l => l.every(Boolean)));
}
// ---------- Ruedas: qué gira, qué no, y cómo se ve deprisa ----------
// Hay modelos con las ruedas de delante torcidas, como con el volante girado: si giran así, cabecean. Se busca el ángulo en el que la rueda es más
// estrecha y se deja recta, con sus pinzas.
function enderezaRuedas(piezas, re) {
  for (const lado of [-1, 1]) {
    const G = piezas.filter(p => re.test(p.nombre || '') && p.pos[0] > 0 && p.pos[2] * lado > 0); if (!G.length) continue;
    const caja = g => { const c = Math.cos(g), s = Math.sin(g), b = [9, -9, 9, -9]; for (const p of G) for (let i = 0; i < p.pos.length; i += 3) { const x = p.pos[i] * c + p.pos[i + 2] * s, z = -p.pos[i] * s + p.pos[i + 2] * c; if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x; if (z < b[2]) b[2] = z; if (z > b[3]) b[3] = z; } return b; };
    let mejor = 0, an = 9; for (let g = -0.6; g <= 0.6; g += 0.01) { const b = caja(g), w = b[3] - b[2]; if (w < an) { an = w; mejor = g; } }
    for (let g = mejor - 0.01; g <= mejor + 0.01; g += 0.001) { const b = caja(g), w = b[3] - b[2]; if (w < an) { an = w; mejor = g; } }
    if (Math.abs(mejor) < 0.01) continue;
    const b = caja(mejor), c = Math.cos(mejor), s = Math.sin(mejor), u = (b[0] + b[1]) / 2, w = (b[2] + b[3]) / 2, cx = u * c - w * s, cz = u * s + w * c;
    for (const p of G) for (let i = 0; i < p.pos.length; i += 3) {
      const x = p.pos[i] - cx, z = p.pos[i + 2] - cz, nx = p.nor[i], nz = p.nor[i + 2];
      p.pos[i] = cx + x * c + z * s; p.pos[i + 2] = cz - x * s + z * c; p.nor[i] = nx * c + nz * s; p.nor[i + 2] = -nx * s + nz * c;
    }
  }
}
// De cada triángulo de una pieza, a qué rueda pertenece (número + 1; 0 = a ninguna). Una pieza que dentro de la rueda solo ocupa un lado
// (un trozo de paso de rueda, un latiguillo) no es de la rueda: girando daría vueltas suelta.
function repartoRuedas(p, ruedas, quieta) {
  const de = new Uint8Array(p.nt); let hay = false;
  for (let t = 0; t < p.nt; t++) {
    const a = t * 9, x = (p.pos[a] + p.pos[a + 3] + p.pos[a + 6]) / 3, y = (p.pos[a + 1] + p.pos[a + 4] + p.pos[a + 7]) / 3, z = (p.pos[a + 2] + p.pos[a + 5] + p.pos[a + 8]) / 3;
    if (y >= 1.5) continue;
    for (let i = 0; i < ruedas.length; i++) {
      const r = ruedas[i]; if (Math.abs(x - r.x) > r.r || (r.lado > 0 ? z < r.zin || z > r.zout : z > r.zin || z < r.zout)) continue;
      let dentro = true;
      for (let k = 0; k < 9 && dentro; k += 3) { const dx = p.pos[a + k] - r.x, dy = p.pos[a + k + 1] - r.y; if (dx * dx + dy * dy > r.R2) dentro = false; }
      if (dentro) { de[t] = i + 1; hay = true; break; }
    }
  }
  if (!hay) return null;
  if (!quieta) for (let i = 0; i < ruedas.length; i++) {
    const r = ruedas[i], S = new Uint8Array(12); let x0 = 9, x1 = -9, y0 = 9, y1 = -9, n = 0;
    for (let t = 0; t < p.nt; t++) if (de[t] === i + 1) for (let k = 0, a = t * 9; k < 9; k += 3) {
      const dx = p.pos[a + k] - r.x, dy = p.pos[a + k + 1] - r.y; n++;
      if (dx < x0) x0 = dx; if (dx > x1) x1 = dx; if (dy < y0) y0 = dy; if (dy > y1) y1 = dy;
      if (dx * dx + dy * dy > 4e-4) S[Math.min(11, Math.floor((Math.atan2(dy, dx) / Math.PI + 1) * 6))] = 1;
    }
    if (n && Math.max(x1 - x0, y1 - y0) > 0.07 && S.reduce((s, v) => s + v, 0) < 7) for (let t = 0; t < p.nt; t++) if (de[t] === i + 1) de[t] = 0;
  }
  return de;
}
// Deprisa, el ojo no ve los radios sino una llanta desdibujada. Se prepara una corona con el color medio de la rueda a cada distancia del eje,
// que se va dejando ver con la velocidad (es lo que sale en una foto movida).
const muestras = new Map();
function muestraMapa(mapa) {
  if (muestras.has(mapa)) return muestras.get(mapa); let r = null;
  try { const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(mapa.image, 0, 0, N, N); r = { N, d: c.getImageData(0, 0, N, N).data, arriba: mapa.flipY }; } catch (e) { /* sin lectura: gris */ }
  muestras.set(mapa, r); return r;
}
function hazVeloRueda(r, gris) {
  const N = 72, Z = new Float32Array(N * N).fill(-9), C = new Float32Array(N * N * 3), lin = v => (v /= 255, v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), L = r.r;
  for (const c of r.cubos.m.values()) {
    const mapa = c.mat && c.mat.map ? muestraMapa(c.mat.map) : null, tono = c.mat && c.mat.color ? c.mat.color.toArray() : [1, 1, 1], met = c.tipo === 'metal' ? 0.62 : 1;
    if (TRANSP[c.tipo]) continue;
    for (let a = 0, u = 0; a < c.pos.length; a += 9, u += 6) {
      const X = [0, 3, 6].map(k => ((c.pos[a + k] - r.x) / L * 0.5 + 0.5) * N), Y = [0, 3, 6].map(k => ((c.pos[a + k + 1] - r.y) / L * 0.5 + 0.5) * N), W = [0, 3, 6].map(k => (c.pos[a + k + 2] - r.z) * r.lado);
      const D = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (Math.abs(D) < 1e-9) continue;
      for (let j = Math.max(0, Math.floor(Math.min(...Y))), jf = Math.min(N - 1, Math.ceil(Math.max(...Y))); j <= jf; j++) for (let i = Math.max(0, Math.floor(Math.min(...X))), iF = Math.min(N - 1, Math.ceil(Math.max(...X))); i <= iF; i++) {
        const px = i + 0.5, py = j + 0.5, l0 = ((Y[1] - Y[2]) * (px - X[2]) + (X[2] - X[1]) * (py - Y[2])) / D, l1 = ((Y[2] - Y[0]) * (px - X[2]) + (X[0] - X[2]) * (py - Y[2])) / D, l2 = 1 - l0 - l1;
        if (l0 < 0 || l1 < 0 || l2 < 0) continue;
        const z = l0 * W[0] + l1 * W[1] + l2 * W[2], q = j * N + i; if (z <= Z[q]) continue; Z[q] = z;
        let k = [met, met, met];
        if (c.col) k = k.map((v, n) => v * c.col[a + n]);
        if (mapa && c.uv) { const fu = l0 * c.uv[u] + l1 * c.uv[u + 2] + l2 * c.uv[u + 4], fv = l0 * c.uv[u + 1] + l1 * c.uv[u + 3] + l2 * c.uv[u + 5], M = mapa.N, x = Math.floor((fu - Math.floor(fu)) * M) % M, yy = Math.floor((fv - Math.floor(fv)) * M) % M, o = ((mapa.arriba ? M - 1 - yy : yy) * M + x) * 4; k = k.map((v, n) => v * lin(mapa.d[o + n]) * tono[n]); }
        C.set(k, q * 3);
      }
    }
  }
  const A = 18, col = [], sd = [], prof = [];
  for (let n = 0; n < A; n++) {
    const R = (n + 0.5) / A * 0.97; let m = [0, 0, 0], l1 = 0, l2 = 0, zz = -9; const T = 60;
    for (let t = 0; t < T; t++) { const g = t / T * TAU, i = Math.min(N - 1, Math.floor((R * Math.cos(g) * 0.5 + 0.5) * N)), j = Math.min(N - 1, Math.floor((R * Math.sin(g) * 0.5 + 0.5) * N)), q = j * N + i, v = Z[q] < -5 ? [0.01, 0.01, 0.01] : [C[q * 3], C[q * 3 + 1], C[q * 3 + 2]], lu = Math.sqrt((v[0] + v[1] + v[2]) / 3); for (let k = 0; k < 3; k++) m[k] += v[k] / T; l1 += lu / T; l2 += lu * lu / T; zz = Math.max(zz, Z[q]); }
    if (gris) { const g = 0.45 * (0.35 + 0.8 * Math.max(...m)); m = [g, g, g]; }
    col.push(m.map(v => v * 0.72)); sd.push(Math.sqrt(Math.max(0, l2 - l1 * l1))); prof.push(zz);
  }
  let fin = -1; for (let n = 0; n < A; n++) if (sd[n] > 0.055 && (n + 0.5) / A < 0.74) fin = n; if (fin < 3 || prof.slice(0, fin + 1).some(z => z < -5)) return null;      // la rueda es lisa: no hace falta
  const S = 40, M = fin + 2, pos = [], cl = [], ix = [];
  for (let n = 0; n < M; n++) { const k = Math.min(n, fin), R = Math.min((n + (n ? 0.5 : 0)) / A * 0.97, 0.97) * L, z = (Math.max(prof[k], prof[Math.min(k + 1, fin)], prof[Math.max(0, k - 1)]) + 0.006) * r.lado; for (let s = 0; s < S; s++) { const g = s / S * TAU; pos.push(R * Math.cos(g), R * Math.sin(g), z); cl.push(...col[k], n > fin ? 0 : 1); } }
  for (let n = 0; n < M - 1; n++) for (let s = 0; s < S; s++) { const a = n * S + s, b = n * S + (s + 1) % S, c = a + S, d = b + S; r.lado > 0 ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 4)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
const matVeloRueda = () => new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0, roughness: 0.42, metalness: 0.25, depthWrite: false });
// Vuelta de una rueda para el avance dado. Entre dos imágenes seguidas no se enseña más de GIRO_TOPE: si no, los radios parecen quietos o hacia atrás
// (lo mismo que se ve en el cine). Lo que falta lo cuenta la llanta desdibujada.
const GIRO_TOPE = 0.2;
function giraRueda(o, ang, tope = GIRO_TOPE) {
  const u = o.userData, d = u.ang === undefined ? 0 : ang - u.ang; if (u.ang === undefined) u.ve = ang;
  u.ang = ang; u.ve = (u.ve + clamp(d, -tope, tope)) % TAU; o.rotation.z = -u.ve; return Math.abs(d);
}
function giraRuedas(ruedas, avance, direccion) {
  for (const r of ruedas) {
    const d = giraRueda(r.malla, avance / r.r); if (r.dir) r.pivote.rotation.y = direccion;
    if (r.velo) { const k = clamp((d - 0.16) / 0.5, 0, 1) * 0.88, m = r.velo.material; r.velo.visible = k > 0.02; m.opacity = Math.max(k, 0.001); }
  }
}
// Una copia del modelo: comparte geometrías y materiales con las demás (la pintura va por color)
function monta(pl, color) {
  const g = new THREE.Group(); g.name = 'modelo:' + pl.clave;
  const fija = o => { o.matrixAutoUpdate = false; o.updateMatrix(); return o; };
  const malla = (c, donde) => {
    const m = new THREE.Mesh(c.geo, matCubo(c, color)); m.name = c.tipo;
    if (TRANSP[c.tipo] || m.material.transparent) m.renderOrder = 2; else { m.castShadow = true; m.receiveShadow = c.tipo === 'pintura' || c.tipo === 'tinte'; }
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
  let matVelo = null;      // uno por vehículo: su transparencia depende de lo deprisa que va
  const ruedas = pl.ruedas.map(r => {
    const pivote = new THREE.Group(), giro = new THREE.Group(); pivote.name = 'rueda'; pivote.position.copy(r.centro); pivote.add(giro); g.add(pivote);
    for (const c of r.cubos) malla(c, giro);
    for (const c of r.fijos || []) malla(c, pivote);      // las pinzas de freno: tuercen con la rueda, pero no dan vueltas
    let velo = null;
    if (r.velo) { velo = new THREE.Mesh(r.velo, matVelo || (matVelo = matVeloRueda())); velo.name = 'velo:rueda'; velo.visible = false; velo.renderOrder = 1; velo.raycast = () => {}; velo.onBeforeRender = () => {}; pivote.add(fija(velo)); }
    return { pivote, malla: giro, r: r.r, dir: r.dir, velo };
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

// ====================================================================================================================
// Figuras hechas por código: peatón, ciclista, moto, patinete, jinete, tractor, oveja, ciervo, ambulancia y policía
// ====================================================================================================================
// Mismo contrato que los vehículos (grupo, ponLuces, ponRuedas, ojo, espejos, ponInterior, listo, modelo): quien llama no
// distingue. Lo que una figura no tiene (una luz, un retrovisor) se le pide igual y no pasa nada.
//   ponRuedas(avance, direccion, velocidad)   el avance (metros recorridos) mueve piernas, patas, pedales y ruedas. La velocidad
//                (m/s) es opcional: si no llega, se deduce de cómo cambia el avance (parado = de pie y quieto).
//   ponLuces({ ..., emergenciaAzul, rotativo })   emergenciaAzul: luces azules V-1 de la ambulancia y la policía; rotativo: V-2
//                ámbar del tractor. Nacen encendidas (op.emergenciaAzul = false / op.rotativo = false para que nazcan apagadas)
//                y solo cambian si la llamada trae esa clave.
//   op.modelo    variante. Peatón, ciclista y patinete: 'adulto1' … 'adulto6', 'nino', 'mayor'. Jinete: 'castano', 'alazan',
//                'tordo', 'negro'. Ciervo: 'macho', 'cierva'. Oveja: 'blanca', 'negra'. Ambulancia: 'blanca', 'amarilla'.
//                Perro: 'canela', 'negro', 'pastor'. Vaca: 'retinta', 'frisona', 'rubia'. Peatón con perro y silla de ruedas: los del peatón.
//                Policía: la clave de un turismo de MODELOS. Sin op.modelo se van turnando.
//   El color tiñe: la ropa de arriba (peatón, ciclista, patinete, jinete), el depósito y el casco (moto), la chapa (tractor) y
//   la marca de pintura del lomo (oveja). Ambulancia y policía van con su librea, sea cual sea el color pedido.
// Personas y animales se esculpen por código (campo) y llevan huesos: una sola piel que se dobla (mallaHuesos).
// Cada figura son pocas mallas con las geometrías compartidas entre todas las de su misma variante; un solo material por color
// (el acabado —mate, piel, metal— va apuntado vértice a vértice).
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const suave = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const quieta = o => { o.matrixAutoUpdate = false; o.updateMatrix(); return o; };
const sinRayo = o => { o.raycast = () => {}; return o; };
const QID = new THREE.Quaternion(), ABAJO = V3(0, -1, 0), EJE_Y = V3(0, 1, 0), BL = [1, 1, 1];
const _f1 = V3(0, 0, 0), _f2 = V3(0, 0, 0), _f3 = V3(0, 0, 0), _f4 = V3(0, 0, 0), _f5 = V3(0, 0, 0), _fq = new THREE.Quaternion();
TL.azul = { c: [0.3, 0.55, 2.4], halo: 0x2f6bff, op: 1, dia: 0.9 };        // V-1: destellos azules
TL.rotativo = { c: rgb(0xffa000, 1.8), halo: 0xff9800, op: 1, dia: 0.9 };  // V-2: rotativo ámbar

// ---------- Volúmenes redondeados que se funden en una malla ----------
// Acabado de cada pieza: [cuánto la tiñe el color de la figura (0 o 1), rugosidad, metal]
const AC = {
  mate: [0, 0.82, 0], piel: [0, 0.6, 0], tela: [0, 0.92, 0], telaT: [1, 0.9, 0], cuero: [0, 0.5, 0], pelo: [0, 0.78, 0], lana: [0, 1, 0],
  goma: [0, 0.93, 0], plast: [0, 0.48, 0], plastT: [1, 0.45, 0], metal: [0, 0.34, 1], cromo: [0, 0.12, 1], hierro: [0, 0.6, 0.7],
  laca: [0, 0.28, 0.1], lacaT: [1, 0.28, 0.15], visera: [0, 0.06, 0.5], hueso: [0, 0.65, 0],
};
const _geoEsf = {};
const geoEsf = fina => _geoEsf[fina ? 1 : 0] || (_geoEsf[fina ? 1 : 0] = fina ? new THREE.SphereGeometry(1, 18, 12) : new THREE.SphereGeometry(1, 10, 7));
// Cápsula a lo largo de −Y: de (0, 0, 0), con radio ra, a (0, −L, 0), con radio rb. Las tapas redondas tapan las articulaciones.
function geoCapsula(L, ra, rb, lados) {
  const p = [], n = 3;
  for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i / n * Math.PI / 2; p.push(new THREE.Vector2(Math.max(1e-4, rb * Math.cos(t)), -L + rb * Math.sin(t))); }
  for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; p.push(new THREE.Vector2(Math.max(1e-4, ra * Math.cos(t)), ra * Math.sin(t))); }
  return new THREE.LatheGeometry(p, lados);
}
// Caja de cantos redondos (radio r), centrada. n (impar): cortes por cara; con 3 el canto es un chaflán suavizado, con 5 se redondea de verdad.
function geoCajaRed(sx, sy, sz, r, n = 3) {
  if (n < 2) return new THREE.BoxGeometry(sx, sy, sz);      // piezas menudas: caja sencilla
  const g = new THREE.BoxGeometry(2, 2, 2, n, n, n), P = g.attributes.position, N = g.attributes.normal, c = 1 / n, v = new THREE.Vector3();
  r = Math.min(r, sx / 2, sy / 2, sz / 2);
  const ix = sx / 2 - r, iy = sy / 2 - r, iz = sz / 2 - r, t = a => Math.sign(a) * Math.max(0, (Math.abs(a) - c) / (1 - c));
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    v.set(t(x), t(y), t(z)).normalize();
    P.setXYZ(i, Math.sign(x) * ix + v.x * r, Math.sign(y) * iy + v.y * r, Math.sign(z) * iz + v.z * r); N.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
const matrizDe = (c, s, giro) => new THREE.Matrix4().compose(V3(c[0], c[1], c[2]), giro ? new THREE.Quaternion().setFromEuler(new THREE.Euler(giro[0], giro[1], giro[2])) : QID, s ? V3(s[0], s[1], s[2]) : V3(1, 1, 1));
class Pieza {
  constructor() { this.l = []; }
  pon(geo, matriz, color, ac) { this.l.push({ geo, matriz: matriz || new THREE.Matrix4(), color: rgb(color), ac: ac || AC.mate }); return this; }
  // elipsoide: centro, semiejes y, si hace falta, giro [x, y, z] en radianes
  esfera(color, ac, c, s, giro, fina) { return this.pon(geoEsf(fina), matrizDe(c, typeof s === 'number' ? [s, s, s] : s, giro), color, ac); }
  // trozo de arriba de un elipsoide (hasta el ángulo "hasta" desde el polo), con el polo echado hacia atrás "incl" radianes
  casquete(color, ac, c, s, incl, hasta) { return this.pon(new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, hasta), matrizDe(c, s).multiply(new THREE.Matrix4().makeRotationZ(incl)), color, ac); }
  // cápsula de a a b con radios ra y rb; aplasta: factor de su grosor a lo ancho (eje Z de la figura, si la cápsula va en el plano XY)
  capsula(color, ac, a, b, ra, rb = ra, lados = 10, aplasta = 1) {
    const A = V3(a[0], a[1], a[2]), d = V3(b[0], b[1], b[2]).sub(A), L = d.length();
    const m = new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(ABAJO, d.normalize()), V3(1, 1, aplasta));
    return this.pon(geoCapsula(L, ra, rb, lados), m, color, ac);
  }
  // cilindro recto con tapas, de a a b
  tubo(color, ac, a, b, r, lados = 8) {
    const A = V3(a[0], a[1], a[2]), d = V3(b[0], b[1], b[2]).sub(A), L = d.length();
    const m = new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(EJE_Y, d.clone().normalize()), V3(r, L, r));
    return this.pon(new THREE.CylinderGeometry(1, 1, 1, lados), m, color, ac);
  }
  caja(color, ac, c, t, r, giro, n = 3) { return this.pon(geoCajaRed(t[0], t[1], t[2], r, n), matrizDe(c, null, giro), color, ac); }
  // aro en el plano XY (eje Z): R radio del aro, r radio del tubo
  toro(color, ac, c, R, r, giro, lados = 8, arco = 28, ang = TAU) { return this.pon(new THREE.TorusGeometry(R, r, lados, arco, ang), matrizDe(c, null, giro), color, ac); }
  // perfil [[radio, altura], ...] de abajo arriba, girado alrededor de Y
  torno(color, ac, perfil, matriz, lados = 16) { return this.pon(new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(p[0], p[1])), lados), matriz, color, ac); }
  // una geometría ya fundida (con sus colores y acabados); tinte: color fijo para lo que iba teñido
  hecha(geo, matriz, tinte) { this.l.push({ geo, matriz: matriz || new THREE.Matrix4(), hecha: true, tinte: tinte == null ? null : rgb(tinte) }); return this; }
  // previa: matriz que se aplica a todo antes de fundir
  cierra(previa) {
    let n = 0;
    for (const p of this.l) n += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), fg = new Float32Array(n * 3);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(), M = new THREE.Matrix4();
    let k = 0;
    for (const p of this.l) {
      const g = p.geo, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, F = g.attributes.fig, ix = g.index, num = ix ? ix.count : P.count;
      if (previa) M.multiplyMatrices(previa, p.matriz); else M.copy(p.matriz);
      nm.getNormalMatrix(M);
      const inv = M.determinant() < 0;      // pieza en espejo: se cambia el sentido de los triángulos
      for (let i = 0; i < num; i++, k += 3) {
        const r = i % 3, ii = inv && r ? i - r + (3 - r) : i, j = ix ? ix.getX(ii) : ii;
        v.fromBufferAttribute(P, j).applyMatrix4(M); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
        v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
        if (p.hecha) {
          const t = F.getX(j), q = p.tinte && t > 0 ? p.tinte : BL;
          col[k] = C.getX(j) * q[0]; col[k + 1] = C.getY(j) * q[1]; col[k + 2] = C.getZ(j) * q[2];
          fg[k] = q === BL ? t : 0; fg[k + 1] = F.getY(j); fg[k + 2] = F.getZ(j);
        } else { col[k] = p.color[0]; col[k + 1] = p.color[1]; col[k + 2] = p.color[2]; fg[k] = p.ac[0]; fg[k + 1] = p.ac[1]; fg[k + 2] = p.ac[2]; }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('fig', new THREE.BufferAttribute(fg, 3));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    return geo;
  }
}
const FIG = {};      // geometrías ya fundidas, por clave
const fig = (clave, crea) => FIG[clave] || (FIG[clave] = crea());
// Material de las figuras: el color de cada vértice, teñido donde toque con el color de la figura, y su acabado (rugosidad y metal)
// piel: true → para las mallas con huesos (el mismo aspecto; va aparte para que three.js no recompile al alternar).
// La tela lleva trama y arrugas finas, la lana y el pelo su relieve: ruido sacado de la posición en reposo, sin texturas; de lejos se funde.
// PRENDA: cremalleras, botones, bolsillos, costuras y gastado de cada ropa se dibujan con cuentas sobre la postura en reposo, sin texturas ni triángulos.
const PRENDA = { sudadera: 1, camisa: 2, camiseta: 3, chaqueta: 4, vaquero: 5, pantalon: 6, maillot: 7, cuero: 8, rayas: 9 }, conPrenda = (ac, p) => [ac[0] + 2 * (PRENDA[p] || 0), ac[1], ac[2]];
const GLSL_PRENDA = `
float ln(float d, float w, float px) { return (1.0 - smoothstep(w, w + max(px, 0.0008), abs(d))) * clamp(w * 2.6 / px, 0.0, 1.0); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 u = p - a, v = b - a; return length(u - v * clamp(dot(u, v) / dot(v, v), 0.0, 1.0)); }
float marco(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
void prenda(float n, vec3 p, float px, inout vec3 col, inout float alto) {
  float az = abs(p.z), t = (az - 0.178) * 0.435 - (p.y - 0.478) * 0.9004, mg = step(0.186, az) * step(p.y, 0.5), del = step(0.0, p.x), cu = (1.0 - mg), o = 0.0, cl = 0.0; vec3 base = col;
  if (n < 5.0 || n > 6.5) { col *= 1.0 - 0.3 * cu * smoothstep(0.03, 0.0, abs(az - 0.172)) * smoothstep(0.42, 0.34, p.y) * smoothstep(0.1, 0.2, p.y); col *= 0.9 + 0.1 * smoothstep(-0.08, 0.12, p.y); }
  if (n < 1.5) {
    float rib = max(cu * smoothstep(-0.03, -0.034, p.y), mg * smoothstep(0.478, 0.482, t)); float r = sin((mg > 0.5 ? atan(p.x, az - 0.178 - t * 0.435) * 26.0 : (az + p.x * 0.6) * 520.0)); col *= 1.0 - rib * (0.12 + 0.1 * r * smoothstep(0.004, 0.0015, px)); alto += rib * 0.0008 * r;
    o = max(del * cu * ln(p.z, 0.0035, px) * step(p.y, 0.53), del * cu * ln(seg(vec2(az, p.y), vec2(0.06, 0.115), vec2(0.105, -0.005)), 0.0022, px)); o = max(o, 0.6 * cu * ln(p.y + 0.032, 0.0015, px));
    cl = del * cu * ln(p.z - 0.034 - 0.006 * sin(p.y * 30.0), 0.0018, px) * step(0.36, p.y) * step(p.y, 0.5) + del * cu * ln(p.z + 0.036 - 0.005 * sin(p.y * 26.0), 0.0018, px) * step(0.33, p.y) * step(p.y, 0.5);
  } else if (n < 2.5) {
    o = 0.55 * del * cu * max(ln(p.z - 0.0165, 0.001, px), ln(p.z + 0.0165, 0.001, px)); o = max(o, 0.6 * del * cu * ln(marco(vec2(p.z, p.y), vec2(-0.078, 0.33), vec2(0.036, 0.042)), 0.0012, px)); o = max(o, 0.5 * mg * ln(t - 0.475, 0.0014, px));
    float b = fract((p.y + 0.03) / 0.082) - 0.5; cl = del * cu * (1.0 - smoothstep(0.0042, 0.0042 + max(px, 0.001), length(vec2(p.z, b * 0.082)))) * clamp(0.012 / px, 0.0, 1.0) * step(p.y, 0.53); col *= 1.0 + 0.09 * sin(p.z * 700.0) * smoothstep(0.004, 0.0015, px);
  } else if (n < 3.5 || n > 8.5) {
    o = 0.45 * max(cu * ln(p.y + 0.055, 0.001, px), mg * ln(t - 0.168, 0.001, px)); if (n > 8.5) { float f = smoothstep(0.012, 0.012 + max(px, 0.001), abs(fract(p.y / 0.058) - 0.5) * 0.058 + 0.0) ; col = mix(col, vec3(0.74, 0.73, 0.7), (1.0 - f) * step(p.y, 0.44) * step(-0.02, p.y)); }
  } else if (n < 4.5) {
    float w = mix(0.02, 0.062, smoothstep(-0.05, 0.5, p.y)), en = del * cu * (1.0 - smoothstep(w, w + max(px, 0.0012), az)); vec3 den = vec3(0.5, 0.5, 0.48) * (0.93 + 0.07 * sin(p.y * 60.0 + p.z * 40.0)); col = mix(col, den * (0.62 + 0.38 * smoothstep(w, w - 0.02, az)), en); alto -= en * 0.004;
    o = del * cu * max(ln(az - w - 0.002, 0.003, px), 0.7 * ln(seg(vec2(az, p.y), vec2(w + 0.004, 0.4), vec2(w + 0.05, 0.47)), 0.0016, px)); o = max(o, del * cu * ln(seg(vec2(az, p.y), vec2(0.075, 0.09), vec2(0.128, 0.075)), 0.0028, px)); o = max(o, 0.6 * mg * ln(t - 0.485, 0.0015, px)); o = max(o, 0.4 * cu * (1.0 - del) * ln(p.z, 0.001, px));
  } else if (n < 6.5) {
    float zc = az - 0.088, vq = step(n, 5.5); if (vq > 0.5) { float g = del * exp(-zc * zc / 0.0012) * (0.75 * exp(-pow((p.y + 0.22) / 0.13, 2.0)) + 0.45 * exp(-pow((p.y + 0.44) / 0.09, 2.0))); col = mix(col, col * 1.9 + 0.035, g); col *= 0.94 + 0.12 * sin((p.x + p.z) * 900.0) * smoothstep(0.003, 0.001, px); }
    float lat = step(0.12, az) + step(p.y, -0.12) * step(0.0, zc); o = 0.55 * clamp(lat, 0.0, 1.0) * ln(p.x - 0.004, 0.0012, px); o = max(o, del * 0.6 * ln(length(vec2(az - 0.15, p.y - 0.07)) - 0.075, 0.0016, px) * step(p.y, 0.062)); o = max(o, del * 0.5 * ln(p.z - 0.018, 0.0012, px) * step(-0.07, p.y)); o = max(o, 0.6 * ln(p.z, 0.0012, px) * step(-0.1, p.y));
    o = max(o, (1.0 - del) * 0.6 * ln(marco(vec2(az, p.y), vec2(0.078, -0.045), vec2(0.036, 0.042)), 0.0014, px)); if (vq < 0.5) o = max(o, 0.35 * del * ln(zc, 0.0012, px) * step(p.y, -0.08)); o = max(o, 0.6 * ln(p.y + 0.8, 0.0014, px));
    float ci = smoothstep(0.045, 0.047, p.y); col = mix(col, vec3(0.035, 0.018, 0.009), ci); col = mix(col, vec3(0.55), ci * del * (1.0 - smoothstep(0.019, 0.02, max(az, abs(p.y - 0.064) * 1.2)))); o *= 1.0 - ci;
  } else if (n < 7.5) {
    float pa = cu * smoothstep(0.112, 0.112 + max(px, 0.001), az - 0.03 * p.y) * step(p.y, 0.36) + mg * smoothstep(0.158, 0.16, t); col = mix(col, vec3(0.012, 0.013, 0.016), clamp(pa, 0.0, 1.0)); o = del * cu * ln(p.z, 0.002, px) * step(p.y, 0.55); o = max(o, 0.7 * (1.0 - del) * cu * step(-0.03, p.y) * step(p.y, 0.1) * max(max(ln(p.y - 0.098, 0.002, px), ln(az - 0.045, 0.0015, px)), 0.0));
    cl = cu * (1.0 - del) * ln(p.y + 0.042, 0.005, px); cl = max(cl, cu * del * ln(p.y - 0.33, 0.009, px));
  } else {
    float ho = mg * smoothstep(0.1, 0.098, t); col *= 1.0 + 0.9 * ho; o = max(del * cu * ln(p.z - 0.012, 0.003, px), 0.8 * cu * ln(p.y - 0.36 - 0.05 * az, 0.0018, px)); o = max(o, mg * max(ln(t - 0.1, 0.0018, px), ln(t - 0.24, 0.0016, px))); cl = mg * ln(t - 0.17, 0.011, px) * 0.9; cl = max(cl, 0.8 * cu * ln(p.y - 0.3, 0.007, px) * step(0.05, az));
  }
  col = mix(col, base * 0.22, o * 0.85); col = mix(col, vec3(0.72), cl); alto -= 0.0025 * o * smoothstep(0.006, 0.002, px);
}`;
const matFig = (color, piel, cara, tras) => mat((tras ? 'tras:' : '') + (cara ? 'cara:' + cara.clave + ':' : piel ? 'figP' : 'fig') + color, () => {
  const tinte = new THREE.Color(color), lienzo = cara ? pintaCara(cara) : null;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTinte = { value: tinte }; if (lienzo) sh.uniforms.uCara = { value: lienzo };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fig;\nvarying vec3 vFig;\nvarying vec3 vFp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFig = fig; vFp = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vFig; varying vec3 vFp;
uniform vec3 uTinte;
float fgH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float fgN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(fgH(i), fgH(i + vec3(1,0,0)), f.x), mix(fgH(i + vec3(0,1,0)), fgH(i + vec3(1,1,0)), f.x), f.y), mix(mix(fgH(i + vec3(0,0,1)), fgH(i + vec3(1,0,1)), f.x), mix(fgH(i + vec3(0,1,1)), fgH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fgAlto = 0.0, fgOjo = 0.0;` + (lienzo ? 'uniform sampler2D uCara;' : '') + GLSL_PRENDA)
      .replace('#include <color_fragment>', `#include <color_fragment>
  float fPr = floor(vFig.x * 0.5 + 0.01); diffuseColor.rgb *= mix(vec3(1.0), uTinte, vFig.x - 2.0 * fPr);
  { float px = length(fwidth(vFp)), r = vFig.y;
    if (r > 0.96) { float c = 1.0 - smoothstep(0.004, 0.03, px); fgAlto = c * (0.011 * fgN(vFp * 34.0) + 0.0022 * fgN(vFp * 85.0)); diffuseColor.rgb *= 0.72 + 0.42 * mix(0.5, fgN(vFp * 34.0), c); }
    else if (r > 0.87) { float c = 1.0 - smoothstep(0.002, 0.016, px); fgAlto = c * 0.0034 * fgN(vFp * vec3(17.0, 30.0, 17.0)); diffuseColor.rgb *= 1.0 + 0.16 * (1.0 - smoothstep(0.0006, 0.004, px)) * (fgN(vFp * 520.0) - 0.5) + 0.1 * (fgN(vFp * 9.0) - 0.5); }
    else if (r > 0.75 && r < 0.8) { float c = 1.0 - smoothstep(0.001, 0.01, px); diffuseColor.rgb *= 0.66 + 0.46 * mix(0.5, fgN(vFp * vec3(60.0, 22.0, 190.0)), c) + 0.24 * mix(0.5, fgN(vFp * vec3(150.0, 30.0, 520.0)), 1.0 - smoothstep(0.0008, 0.004, px)); fgAlto = c * 0.0012 * fgN(vFp * vec3(60.0, 22.0, 190.0)); }
    if (fPr > 0.5) prenda(fPr, vFp, px, diffuseColor.rgb, fgAlto);
  }` + (lienzo ? GLSL_CARA : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(min(1.0, vFig.y), 0.12, fgOjo);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = vFig.z;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (vFig.y > 0.75) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (dFdx(fgAlto) * r1 + dFdy(fgAlto) * r2); normal = normalize(max(abs(dt), 1e-9) * normal + gr); }`)
      // La piel no es una pared: la luz entra y sale por otro lado, así que la parte en sombra se aclara y el borde de la sombra se funde. Solo multiplica
      // la luz que hay (de noche no brilla sola).
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  if (vFig.y > 0.57 && vFig.y < 0.63 && vFig.z < 0.05) {
    reflectedLight.indirectDiffuse *= vec3(1.4, 1.45, 1.5);
#if NUM_DIR_LIGHTS > 0
    { float w = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += BRDF_Lambert(diffuseColor.rgb) * directionalLights[0].color * vec3(1.0, 0.82, 0.72) * 0.6 * max(0.0, (max(0.0, w + 0.45) / 1.45 - max(0.0, w))); }
#endif
  }`);
  };
  // tras: quien va sentado detrás de una luna tintada. Lo que el cristal se come se le devuelve aquí, y de noche le llega algo de la luz de la calle y del cuadro
  if (tras) { const antes = m.onBeforeCompile; m.onBeforeCompile = sh => { antes(sh); sh.uniforms.uNoche = UNOCHE; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNoche;').replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * 1.45 + diffuseColor.rgb * uNoche * vec3(0.27, 0.23, 0.175) * (0.55 + 0.45 * max(0.0, normal.z));\n#include <opaque_fragment>'); }; }
  m.customProgramCacheKey = () => (tras ? 'tras' : '') + (lienzo ? 'cara' : 'fig');
  return m;
});
// La cara va pintada en un lienzo por aspecto y proyectada de frente sobre la piel esculpida: ojos, cejas, labios, barba, arrugas y rubor. Los rasgos (mandíbula,
// nariz, ojos…) cambian de una persona a otra; el esculpido sigue los mismos números.
const RASGOS = {
  a0: { j: 1.04, na: 1, oj: 1, la: 1, ce: 1.15, barba: 0.55, iris: 0x4a2f1a }, a1: { j: 0.86, na: 0.86, oj: 1.1, la: 1.3, ce: 0.75, iris: 0x5f7f8c, mujer: 1 }, a2: { j: 0.98, na: 1.1, oj: 0.96, la: 0.9, ce: 1.05, barba: 0.2, iris: 0x4f5a3a },
  a3: { j: 0.88, na: 0.95, oj: 1.12, la: 1.45, ce: 0.8, iris: 0x2a1910, mujer: 1 }, a4: { j: 1.02, na: 1.15, oj: 0.94, la: 0.85, ce: 1.1, barba: 0.85, edad: 0.65, iris: 0x4a3a28 }, a5: { j: 0.85, na: 0.84, oj: 1.12, la: 1.25, ce: 0.85, iris: 0x3d2a18, mujer: 1 },
  nino: { j: 0.88, na: 0.7, oj: 1.22, la: 1, ce: 0.6, iris: 0x4a2f1a, nino: 1 }, mayor: { j: 0.98, na: 1.2, oj: 0.9, la: 0.75, ce: 1.05, edad: 1, iris: 0x5a6a72 },
};
const rasgosDe = a => RASGOS[a.clave] || RASGOS[a.clave.slice(0, 2)] || RASGOS.a2, CARA = { z: 0.09, y0: -0.125, alto: 0.225 };
const GLSL_CARA = `
  if (vFig.y > 0.55 && vFig.y < 0.65) {
    vec2 q = vec2(vFp.z, vFp.y - 0.135), w = vec2((q.x + 0.09) / 0.18, (q.y + 0.125) / 0.225); float de = smoothstep(0.012, 0.04, vFp.x) * step(0.0, w.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uCara, w).rgb, de); fgOjo = de * (1.0 - smoothstep(0.8, 1.05, length(vec2((abs(q.x) - 0.031) / 0.0135, (q.y - 0.0015) / 0.0046))));
  }`;
function pintaCara(a) {
  const R = rasgosDe(a), k = 2700, cv = document.createElement('canvas'); cv.width = Math.round(CARA.z * 2 * k); cv.height = Math.round(CARA.alto * k);
  const c = cv.getContext('2d'), X = z => (z + CARA.z) * k, Y = y => (CARA.y0 + CARA.alto - y) * k, hx = v => '#' + new THREE.Color(v).getHexString(), mz = (p, q, t) => hx(new THREE.Color(p).lerp(new THREE.Color(q), t)), pielC = hx(a.piel), edad = R.edad || 0;
  let sem = huella(a.clave); const az = () => (sem = Math.imul(sem ^ sem >>> 15, 2246822519) + 0x9e3779b9 >>> 0) / 4294967296;
  const vel = (x, y, rx, ry, col, al) => { c.save(); c.translate(X(x), Y(y)); c.scale(rx * k, ry * k); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.globalAlpha = al; c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
  const curva = (p, an, col, al, cierra) => { c.beginPath(); c.moveTo(X(p[0]), Y(p[1])); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(X(p[i]), Y(p[i + 1]), X(p[i + 2]), Y(p[i + 3])); c.globalAlpha = al; if (cierra) { c.fillStyle = col; c.fill(); } else { c.lineWidth = an * k; c.lineCap = 'round'; c.strokeStyle = col; c.stroke(); } c.globalAlpha = 1; };
  const osc = mz(a.piel, 0x2a0f08, 0.62), rojo = mz(a.piel, 0xa02a20, 0.55), pelo = hx(a.calvo ? 0x9a9894 : new THREE.Color(a.pelo).multiplyScalar(a.pelo === 0x9a7542 ? 0.55 : 0.85));
  c.fillStyle = pielC; c.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 1400; i++) { c.globalAlpha = 0.05 * az(); c.fillStyle = az() < 0.5 ? osc : rojo; const r = (0.0003 + 0.0012 * az()) * k; c.beginPath(); c.arc(az() * cv.width, az() * cv.height, r, 0, 7); c.fill(); } c.globalAlpha = 1;
  vel(0, 0.075, 0.07, 0.04, '#fff1dc', 0.1); vel(0, -0.03, 0.018, 0.02, rojo, 0.16); vel(0, -0.12, 0.06, 0.03, osc, 0.14); vel(0, -0.047, 0.02, 0.006, osc, 0.16); vel(0, -0.078, 0.02, 0.006, osc, 0.17);
  for (const s of [-1, 1]) {
    vel(s * 0.043, -0.032, 0.03, 0.024, rojo, R.nino ? 0.26 : 0.17); vel(s * 0.05, -0.07, 0.024, 0.04, osc, 0.08 + 0.12 * edad); vel(s * 0.03, 0.006, 0.026, 0.015, osc, 0.19); vel(s * 0.016, 0.004, 0.009, 0.013, osc, 0.16); vel(s * 0.031, -0.0115, 0.02, 0.006, osc, 0.14 + 0.25 * edad);
    vel(s * 0.0075, -0.0425, 0.0048, 0.0032, '#1c0a06', 0.75); vel(s * 0.0165, -0.034, 0.004, 0.009, osc, 0.4);
    curva([s * 0.017, -0.03, s * 0.027, -0.043, s * 0.0285, -0.058], 0.0016, osc, R.nino ? 0.05 : 0.14 + 0.4 * edad);
    if (edad) { for (let i = 0; i < 3; i++) curva([s * 0.0495, 0.003 - i * 0.0035, s * 0.057, 0.0035 - i * 0.006, s * 0.064, 0.007 - i * 0.0085], 0.0008, osc, 0.4 * edad); curva([s * 0.019, -0.009, s * 0.031, -0.0155, s * 0.044, -0.008], 0.0009, osc, 0.4 * edad); curva([s * 0.005, 0.017, s * 0.007, 0.023, s * 0.006, 0.03], 0.0009, osc, 0.4 * edad); }
  }
  if (edad) for (let i = 0; i < 3; i++) curva([-0.042, 0.042 + i * 0.011, 0, 0.047 + i * 0.012 + (az() - 0.5) * 0.004, 0.042, 0.041 + i * 0.011], 0.0009, osc, 0.38 * edad);
  // barba: pelos cortos y, debajo, su sombra
  if (R.barba) {
    const zona = (z, y) => { const w = Math.abs(z), boca = w < 0.025 && y > -0.074 && y < -0.052 ? 0 : 1, big = y > -0.053 && y < -0.045 && w < 0.03 ? 1 : 0, j = y < -0.05 - 0.4 * Math.max(0, 0.03 - w) + 0.55 * Math.max(0, w - 0.036) && y > -0.116 ? 1 : 0; return Math.max(big, j) * boca; };
    for (let i = 0; i < 15000 * R.barba + 3000; i++) { const z = (az() - 0.5) * 0.165, y = -0.122 + az() * 0.1; if (!zona(z, y)) continue; c.globalAlpha = 0.16 + 0.42 * R.barba * az(); c.strokeStyle = pelo; c.lineWidth = 1.1; const l = (0.0012 + 0.003 * R.barba * az()) * k; c.beginPath(); c.moveTo(X(z), Y(y)); c.lineTo(X(z) + (z * 14 + az() - 0.5) * l * 0.7, Y(y) + l); c.stroke(); } c.globalAlpha = 1;
  }
  // arranque del pelo: la raíz se adivina en la piel, sin un corte seco
  if (!a.calvo) for (let i = 0; i < 1500; i++) { const z = (az() - 0.5) * 0.15, y = 0.071 + 0.021 * az() - 0.02 * Math.max(0, Math.abs(z) - 0.045) / 0.03; c.globalAlpha = 0.1 + 0.35 * az(); c.strokeStyle = pelo; c.lineWidth = 1.3; c.beginPath(); c.moveTo(X(z), Y(y)); c.lineTo(X(z + (az() - 0.5) * 0.004), Y(y + 0.006)); c.stroke(); } c.globalAlpha = 1;
  // labios
  const l = 0.0225 * (R.mujer ? 1.02 : 1) * (R.nino ? 0.85 : 1), g = 0.0052 * R.la, cL = mz(a.piel, R.mujer ? 0x9c2f33 : 0x8e4038, R.mujer ? 0.6 : 0.42), yb = -0.0615;
  curva([-l, yb, -l * 0.5, yb + g * 0.9, -0.004, yb + g * 1.25, 0, yb + g * 0.85, 0.004, yb + g * 1.25, l * 0.5, yb + g * 0.9, l, yb, 0, yb - 0.002, -l, yb], 0, cL, 0.85, true); curva([-l, yb, 0, yb + 0.001, l, yb, l * 0.55, yb - g * 1.8, 0, yb - g * 1.75, -l * 0.55, yb - g * 1.8, -l, yb], 0, mz(new THREE.Color(cL), 0xffffff, 0.1), 0.85, true);
  curva([-l * 1.04, yb + 0.0006, -l * 0.4, yb - 0.0012, 0, yb - 0.0002, l * 0.4, yb - 0.0012, l * 1.04, yb + 0.0006], 0.0011, '#3a130f', 0.8); vel(0, yb - g * 0.95, 0.009, 0.0022, '#ffffff', 0.22);
  // ojos y cejas
  for (const s of [-1, 1]) {
    const x = s * 0.031, o = R.oj, w = 0.0148 * Math.min(1.08, o), up = 0.0062 * o, ab = 0.0045 * o, y = 0.0015, P = [x - w, y - 0.0006, x - w * 0.45, y + up * 1.25, x + w * 0.1, y + up, x + w * 0.7, y + up * 0.8, x + w, y - 0.0002, x + w * 0.4, y - ab * 1.3, x, y - ab, x - w * 0.6, y - ab * 0.95, x - w, y - 0.0006];
    curva(P, 0.0022, osc, 0.45); c.save(); c.beginPath(); c.moveTo(X(P[0]), Y(P[1])); for (let i = 2; i < P.length; i += 4) c.quadraticCurveTo(X(P[i]), Y(P[i + 1]), X(P[i + 2]), Y(P[i + 3])); c.clip();
    c.fillStyle = '#d9d2ca'; c.fillRect(X(x - 0.02), Y(y + 0.01), 0.04 * k, 0.02 * k); vel(x - s * w, y, 0.004, 0.004, '#b5605a', 0.8);
    const ir = 0.0063 * (R.nino ? 1.04 : 1), G = c.createRadialGradient(X(x), Y(y + 0.0004), 0, X(x), Y(y + 0.0004), ir * k); G.addColorStop(0, hx(R.iris)); G.addColorStop(0.72, mz(R.iris, 0xffffff, 0.12)); G.addColorStop(0.9, mz(R.iris, 0x000000, 0.6)); G.addColorStop(1, mz(R.iris, 0x000000, 0.8)); c.fillStyle = G; c.beginPath(); c.arc(X(x), Y(y + 0.0004), ir * k, 0, 7); c.fill();
    c.fillStyle = '#050404'; c.beginPath(); c.arc(X(x), Y(y + 0.0004), 0.0028 * k, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.globalAlpha = 0.9; c.beginPath(); c.arc(X(x + 0.0019), Y(y + 0.0025), 0.0011 * k, 0, 7); c.fill(); c.globalAlpha = 1;
    vel(x, y + up * 0.95, w, 0.0038, '#1a0c08', 0.62); c.restore();
    curva([x - w, y - 0.0006, x - w * 0.45, y + up * 1.25, x + w * 0.1, y + up, x + w * 0.7, y + up * 0.8, x + w, y - 0.0002], R.mujer ? 0.0018 : 0.0012, '#160c09', 0.9); if (R.mujer) curva([x + s * w * 0.8, y + 0.0015, x + s * w, y + 0.002, x + s * w * 1.22, y + 0.0042], 0.0011, '#160c09', 0.8);
    curva([x - w * 0.95, y + 0.0035, x, y + up * 2.1, x + w * 0.98, y + 0.003], 0.001, osc, 0.55);
    for (let i = 0; i < 230; i++) { const t = az(), zx = 0.0125 + 0.037 * t, yy = 0.0185 + (R.mujer ? 0.0085 : 0.0055) * Math.sin(Math.min(1, t * 1.35) * 2.2) - 0.0045 * t * t, gr = 0.0042 * R.ce * (1 - 0.72 * t) * (0.55 + 0.45 * Math.min(1, t * 6)); c.globalAlpha = 0.55 + 0.4 * az(); c.strokeStyle = pelo; c.lineWidth = 1.5; const px = X(s * zx), py = Y(yy + (az() - 0.5) * gr * 1.5); c.beginPath(); c.moveTo(px, py); c.lineTo(px + s * 0.0042 * k * (0.5 + t), py - 0.0028 * k * (1 - 1.5 * t)); c.stroke(); } c.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const mallaFig = (geo, m, padre, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; if (padre) padre.add(o); return o; };

// ---------- Paso: de lo que avanza la figura, a qué velocidad va ----------
// Devuelve una función (avance, velocidad?) → { ds: metros desde la última llamada, v: m/s, dt }. Si no se le da la velocidad la
// saca del avance y del reloj; si el avance no cambia, la figura se queda quieta en un cuarto de segundo.
function hazPaso(vTope) {
  let ult = null, t0 = 0, v = 0, quieto = 0;
  return (avance, vel) => {
    const t = performance.now() / 1000, dt = clamp(t - t0, 0.001, 0.25); t0 = t;
    if (!Number.isFinite(avance)) avance = ult === null ? 0 : ult;      // un dato roto no debe estropear el paso para siempre
    let ds = ult === null ? 0 : avance - ult; ult = avance;
    if (Number.isFinite(vel)) v = Math.abs(vel);
    else if (ds !== 0) { quieto = 0; if (Math.abs(ds) < 3) v += (Math.min(vTope, Math.abs(ds) / dt) - v) * Math.min(1, dt * 8); }
    else if ((quieto += dt) > 0.12) v -= v * Math.min(1, dt * 9);
    if (Math.abs(ds) > 6) ds = 0;      // salto en la línea de tiempo: no es un paso de verdad
    return { ds, v, dt };
  };
}
// Cuánto se tumba en la curva un vehículo de dos ruedas: del giro de dirección que da el visor (atan(0,62 · L · curvatura)) y la velocidad
const tumbaDe = (direccion, v, L) => Number.isFinite(direccion) ? clamp(Math.atan(v * v * Math.tan(direccion) / (0.62 * L) / 9.81), -0.6, 0.6) : 0;

// ---------- Luces de las figuras ----------
const geoLente = tl => fig('lente:' + tl, () => une([{ geo: new THREE.SphereGeometry(1, 12, 8).toNonIndexed(), matriz: new THREE.Matrix4(), color: TL[tl].c }]));
const geoModulo = tl => fig('modulo:' + tl, () => une([{ geo: geoCajaRed(1, 1, 1, 0.22, 3).toNonIndexed(), matriz: new THREE.Matrix4(), color: TL[tl].c }]));
// Juego de luces: lentes (elipsoides pequeños) con su destello, que se encienden por clave como las de los coches
function hazLuces() {
  const L = {}, de = k => L[k] || (L[k] = { mallas: [], halos: [], on: null });
  return {
    // n: hacia dónde mira (para adelantar el destello); tam: tamaño del destello (0 = sin él)
    lente(padre, clave, tl, c, s, tam, n) {
      const m = new THREE.Mesh(geoLente(tl), matLuzOff()); m.position.set(c[0], c[1], c[2]); m.scale.set(s[0], s[1], s[2]); m.name = 'luz:' + clave;
      padre.add(quieta(m)); de(clave).mallas.push(m);
      if (tam) {
        const sp = new THREE.Sprite(matHalo(tl));
        sp.position.set(c[0] + n[0] * 0.06, c[1] + n[1] * 0.06, c[2] + n[2] * 0.06); sp.scale.set(tam, tam, 1); sp.visible = false; sp.renderOrder = 3; sp.name = 'destello:' + clave;
        padre.add(quieta(sp)); de(clave).halos.push(sp);
      }
      return m;
    },
    enciende(clave, v) {
      const l = L[clave]; if (!l || l.on === v) return;
      l.on = v;
      for (const m of l.mallas) m.material = v ? matLuzOn() : matLuzOff();
      for (const h of l.halos) h.visible = v;
    },
  };
}
// Resplandor redondo sobre el suelo (se apaga de día con los demás charcos de luz)
const matCharco = (nombre, color, op) => mat('haz' + nombre, () => {
  const m = new THREE.MeshBasicMaterial({ map: texHalo(), color, transparent: true, opacity: op * fHaz(), blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false, side: DL, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.userData.base = op; return m;
});
// Faros de verdad (moto, tractor): conos en el aire, un foco como los de los coches y su deslumbramiento.
// x, y: dónde están los faros; zs: a qué lado cada uno; ancho: cuánta luz dan respecto a los de un coche.
function hazFaros(grupo, x, y, zs, ancho = 1) {
  const conos = {};
  for (const clase of ['cruce', 'carretera']) {
    conos[clase] = zs.map(z => {
      const c = sinRayo(new THREE.Mesh(geoCono(clase), matCono(clase)));
      c.position.set(x, y, z); c.visible = false; c.renderOrder = 4; c.name = 'cono:' + clase; grupo.add(quieta(c)); return c;
    });
  }
  const foco = hazFoco(x, y), brillo = hazDeslumbra(grupo, zs.map(z => V3(x + 0.05, y, z))); grupo.add(foco, foco.target);
  let act = null, nocheAct = NOCHE;
  return (cruce, carretera) => {
    for (const c of conos.cruce) c.visible = cruce;
    for (const c of conos.carretera) c.visible = carretera;
    const cual = carretera ? 'carretera' : cruce ? 'cruce' : null;
    if (cual === act && nocheAct === NOCHE) return;
    act = cual; nocheAct = NOCHE;
    ponFoco(foco, cual, Math.min(1, 0.5 + ancho / 2)); brillo.pon(cual);
  };
}
// Luces azules de urgencia (V-1): módulos a izquierda y derecha que destellan por turnos (dos destellos cortos cada lado), su
// resplandor en el suelo y una luz de verdad que tiñe lo de alrededor. mods: [{ c: [x, y, z], t: [largo, alto, ancho], lado, tam }]
function hazAzules(padre, base, mods, alto, encendidas) {
  const lados = [[], []], halos = [[], []];
  for (const m of mods) {
    const o = new THREE.Mesh(geoModulo('azul'), matLuzOff()); o.position.set(m.c[0], m.c[1], m.c[2]); o.scale.set(m.t[0], m.t[1], m.t[2]); o.name = 'luz:emergenciaAzul';
    const sp = new THREE.Sprite(matHalo('azul')), tam = m.tam || 1.6;
    sp.position.set(m.c[0], m.c[1] + m.t[1] * 0.2, m.c[2]); sp.scale.set(tam, tam, 1); sp.visible = false; sp.renderOrder = 3; sp.name = 'destello:emergenciaAzul';
    (m.en || padre).add(quieta(o), quieta(sp));
    const k = m.lado < 0 ? 0 : 1; lados[k].push(o); halos[k].push(sp);
  }
  const charco = sinRayo(new THREE.Mesh(U.suelo, matCharco('Azul', 0x2f6bff, 0.5)));
  charco.position.set(0, 0.045, 0); charco.scale.set(17, 1, 17); charco.visible = false; charco.renderOrder = 1; charco.name = 'haz:emergenciaAzul'; base.add(quieta(charco));
  const luz = new THREE.PointLight(0x3f74ff, 0, 30, 1.3); luz.position.set(0, alto + 0.5, 0); luz.name = 'luz:azul'; luz.visible = NOCHE > 0.05; base.add(luz);      // de día no se nota, y una luz más obliga a rehacer todos los sombreadores de la escena
  let on = !!encendidas;
  const est = [false, false];
  function anima() {
    const p = on ? (performance.now() / 1000 * 1.5) % 1 : -1;
    const iz = p >= 0 && (p < 0.1 || (p > 0.17 && p < 0.27)), de = p >= 0.5 && (p < 0.6 || (p > 0.67 && p < 0.77));
    [iz, de].forEach((v, k) => {
      if (v === est[k]) return;
      est[k] = v;
      for (const o of lados[k]) o.material = v ? matLuzOn() : matLuzOff();
      for (const h of halos[k]) h.visible = v;
    });
    charco.visible = iz || de; luz.visible = NOCHE > 0.05; luz.intensity = iz || de ? 45 * (0.02 + 0.98 * NOCHE) : 0;
  }
  lados[0][0].onBeforeRender = anima;      // aunque nadie llame a ponLuces, destellan mientras se vean
  return { pon(v) { on = !!v; anima(); }, anima, luz, sube(y) { luz.position.y = y + 0.5; } };
}
// Rotativo ámbar (V-2): la cúpula encendida, un destello que crece cuando el haz pasa por delante de quien mira y dos haces
// que barren el suelo de noche.
function hazRotativo(padre, base, c, encendido) {
  const cupula = new THREE.Mesh(geoLente('rotativo'), matLuzOff()); cupula.position.set(c[0], c[1] + 0.055, c[2]); cupula.scale.set(0.062, 0.075, 0.062); cupula.name = 'luz:rotativo';
  padre.add(quieta(cupula));
  const mh = new THREE.SpriteMaterial({ map: texHalo(), color: TL.rotativo.halo, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const sp = new THREE.Sprite(mh); sp.position.set(c[0], c[1] + 0.07, c[2]); sp.visible = false; sp.renderOrder = 3; sp.name = 'destello:rotativo'; padre.add(sp);
  const barrido = new THREE.Group(); barrido.position.set(c[0], 0.05, c[2]); barrido.visible = false; base.add(barrido);
  const mb = mat('hazRotativo', () => {
    const m = new THREE.MeshBasicMaterial({ map: matHaz('niebla').map, color: 0xff9a10, transparent: true, opacity: 0.5 * fHaz(), blending: THREE.AdditiveBlending,
      depthWrite: false, toneMapped: false, side: DL, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.userData.base = 0.5; return m;
  });
  for (const s of [0, Math.PI]) {
    const giro = new THREE.Group(); giro.rotation.y = s; barrido.add(giro);
    const m = sinRayo(new THREE.Mesh(U.suelo, mb)); m.position.set(6.5, 0, 0); m.scale.set(12, 1, 7); m.renderOrder = 1; m.name = 'haz:rotativo'; giro.add(quieta(m));
  }
  let on = !!encendido, visto = null;
  const VUELTAS = 2.2;      // por segundo
  function pon(v) {
    on = !!v;
    if (on === visto) return;
    visto = on; cupula.material = on ? matLuzOn() : matLuzOff(); sp.visible = on; barrido.visible = on;
  }
  function anima() { if (on) barrido.rotation.y = -(performance.now() / 1000) * VUELTAS * TAU; }
  // el destello depende de dónde esté quien mira: se calcula para cada cámara (también las de los retrovisores)
  cupula.onBeforeRender = (r, e, camara) => {
    anima();
    if (!on) return;
    const a = cupula.matrixWorld.elements, b = camara.matrixWorld.elements;
    const k = Math.max(0, Math.cos(Math.atan2(b[14] - a[14], b[12] - a[12]) - (performance.now() / 1000) * VUELTAS * TAU)), f = 0.2 + 0.8 * k ** 6;
    mh.opacity = f * fHalo('rotativo'); sp.scale.setScalar(0.5 + 1.3 * f);
  };
  pon(on);
  return { pon, anima };
}

// ---------- Escultor: volúmenes orgánicos (cuerpos, ropa, animales) ----------
// Un cuerpo se describe con formas sencillas que se funden unas con otras (campo de distancias) y se saca de ahí una sola piel lisa,
// con la normal exacta en cada punto. Formas: { t: 'c', a, b, ra, rb } cápsula cónica; { t: 'e', c, r, g } elipsoide (g: giro en Z).
// k: cuánto se funde con lo anterior (m); resta: true quita en vez de poner; esc: [x, y, z] achata una cápsula alrededor de su centro.
const cap = (a, b, ra, rb = ra, k = 0.03, esc) => ({ t: 'c', a, b, ra, rb, k, esc }), eli = (c, r, k = 0.03, g = 0) => ({ t: 'e', c, r, k, g });
function campo(formas, extra) {
  const F = formas.map(f => {
    if (f.t === 'e') {
      const [cx, cy, cz] = f.c, [rx, ry, rz] = f.r, co = Math.cos(f.g || 0), se = Math.sin(f.g || 0);
      return { k: f.k, resta: f.resta, d: (x, y, z) => {
        x -= cx; y -= cy; z -= cz; const X = (x * co + y * se) / rx, Y = (-x * se + y * co) / ry, Z = z / rz, k0 = Math.sqrt(X * X + Y * Y + Z * Z);
        if (k0 < 1e-4) return -Math.min(rx, ry, rz);
        const a = X / rx, b = Y / ry, c = Z / rz; return k0 * (k0 - 1) / Math.sqrt(a * a + b * b + c * c);
      } };
    }
    const e = f.esc || [1, 1, 1], m = f.a.map((v, i) => (v + f.b[i]) / 2), A = f.a.map((v, i) => (v - m[i]) / e[i]), B = f.b.map((v, i) => (v - m[i]) / e[i]), D = B.map((v, i) => v - A[i]), l2 = D[0] * D[0] + D[1] * D[1] + D[2] * D[2] || 1e-9, me = Math.min(...e);
    return { k: f.k, resta: f.resta, d: (x, y, z) => {
      x = (x - m[0]) / e[0] - A[0]; y = (y - m[1]) / e[1] - A[1]; z = (z - m[2]) / e[2] - A[2];
      const t = Math.min(1, Math.max(0, (x * D[0] + y * D[1] + z * D[2]) / l2)); x -= D[0] * t; y -= D[1] * t; z -= D[2] * t;
      return (Math.sqrt(x * x + y * y + z * z) - f.ra - (f.rb - f.ra) * t) * me;
    } };
  });
  return (x, y, z) => {
    let d = 1e3;
    for (const f of F) {
      const e = f.resta ? -f.d(x, y, z) : f.d(x, y, z), k = f.k;
      if (f.resta) { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k / 4; }
      else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k / 4; }
    }
    return extra ? extra(d, x, y, z) : d;
  };
}
// Piel de un campo f dentro de la caja [x0, y0, z0, x1, y1, z1], con celdas de h metros → geometría con índice
function piel(f, caja, h) {
  const [x0, y0, z0] = caja, n = [0, 1, 2].map(i => Math.ceil((caja[i + 3] - caja[i]) / h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), B = 4, en = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {      // por bloques: los que quedan lejos de la piel no se calculan punto a punto
    const d = f(x0 + (i + 1.5) * h, y0 + (j + 1.5) * h, z0 + (k + 1.5) * h), lejos = Math.abs(d) > h * 6.5;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[en(a, b, c)] = lejos ? d : f(x0 + a * h, y0 + b * h, z0 + c * h);
  }
  const idx = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], tri = [], e = h * 0.25;
  const AR = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) AR.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let neg = 0; for (let c = 0; c < 8; c++) { const w = V[en(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))]; v.push(w); if (w < 0) neg++; }
    if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of AR) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; m++; }
    let x = x0 + (i + sx / m) * h, y = y0 + (j + sy / m) * h, z = z0 + (k + sz / m) * h, gx, gy, gz;
    for (let r = 0; r < 2; r++) {      // se arrima a la piel de verdad y se apunta la normal
      gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (r) break; const d = Math.max(-h * 0.6, Math.min(h * 0.6, f(x, y, z) / Math.max(0.3, l / (2 * e)))); x -= gx * d; y -= gy * d; z -= gz * d;
    }
    idx[en(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(gx, gy, gz);
  }
  const cara = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inv) tri.push(a, c, b, a, d, c); else tri.push(a, b, c, a, c, d); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const s = V[en(i, j, k)] < 0;
    if (j && k && s !== V[en(i + 1, j, k)] < 0) cara(idx[en(i, j - 1, k - 1)], idx[en(i, j, k - 1)], idx[en(i, j, k)], idx[en(i, j - 1, k)], !s);
    if (i && k && s !== V[en(i, j + 1, k)] < 0) cara(idx[en(i - 1, j, k - 1)], idx[en(i - 1, j, k)], idx[en(i, j, k)], idx[en(i, j, k - 1)], !s);
    if (i && j && s !== V[en(i, j, k + 1)] < 0) cara(idx[en(i - 1, j - 1, k)], idx[en(i, j - 1, k)], idx[en(i, j, k)], idx[en(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(tri);
  return g;
}
const entre = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Junta partes en una geometría con huesos. Cada parte: { geo, m (matriz), color (o función (x, y, z) → [color, acabado]), ac, pesos: índice
// de hueso o función (x, y, z) → [[hueso, peso], …] } o { hecha: geometría de Pieza ya cerrada, m, pesos }.
function geoHuesos(partes) {
  let nv = 0, ni = 0; for (const p of partes) { const g = p.geo || p.hecha; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), fg = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), I = new THREE.Matrix4(); let o = 0, q = 0;
  for (const p of partes) {
    const g = p.geo || p.hecha, P = g.attributes.position, N = g.attributes.normal, M = p.m || I, inv = M.determinant() < 0; nm.getNormalMatrix(M);
    const fijo = p.geo && typeof p.color !== 'function' ? [rgb(p.color), p.ac || AC.mate] : null;
    for (let i = 0; i < P.count; i++) {
      const k = o + i, a = k * 3; v.fromBufferAttribute(P, i).applyMatrix4(M); const x = v.x, y = v.y, z = v.z; pos[a] = x; pos[a + 1] = y; pos[a + 2] = z;
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[a] = v.x; nor[a + 1] = v.y; nor[a + 2] = v.z;
      if (p.hecha) { const C = g.attributes.color, G = g.attributes.fig; col[a] = C.getX(i); col[a + 1] = C.getY(i); col[a + 2] = C.getZ(i); fg[a] = G.getX(i); fg[a + 1] = G.getY(i); fg[a + 2] = G.getZ(i); }
      else { const [c, ac] = fijo || (r => [rgb(r[0]), r[1]])(p.color(x, y, z)); col[a] = c[0]; col[a + 1] = c[1]; col[a + 2] = c[2]; fg[a] = ac[0]; fg[a + 1] = ac[1]; fg[a + 2] = ac[2]; }
      if (typeof p.pesos === 'function') p.pesos(x, y, z).filter(w => w[1] > 0.004).sort((A, B) => B[1] - A[1]).slice(0, 4).forEach((w, j, l) => { const s = l.reduce((t, u) => t + u[1], 0); si[k * 4 + j] = w[0]; sw[k * 4 + j] = w[1] / s; });
      else { si[k * 4] = p.pesos || 0; sw[k * 4] = 1; }
    }
    const n = g.index ? g.index.count : P.count; for (let i = 0; i < n; i++) { const r = i % 3, t = inv && r ? i - r + 3 - r : i; ix[q + i] = o + (g.index ? g.index.getX(t) : t); }
    o += P.count; q += n;
  }
  const G = new THREE.BufferGeometry(), at = (n, a, k) => G.setAttribute(n, new THREE.BufferAttribute(a, k));
  at('position', pos, 3); at('normal', nor, 3); at('color', col, 3); at('fig', fg, 3); at('skinIndex', si, 4); at('skinWeight', sw, 4); G.setIndex(new THREE.BufferAttribute(ix, 1)); G.computeBoundingBox(); G.computeBoundingSphere();
  return G;
}
// Malla con huesos: la piel es común a todas las figuras iguales y cada una lleva los suyos. inversas: la postura en la que se esculpió.
// Se elige con el ratón por su caja (rápido) y al copiarla (las «capturas de momentos») sale una malla suelta congelada en su postura.
function mallaHuesos(geo, m, padre, huesos, inversas, radio, centro, semi = [radio * 0.4, radio, radio * 0.3]) {
  const o = new THREE.SkinnedMesh(geo, m); o.name = 'cuerpo'; o.castShadow = true; padre.add(o); o.bind(new THREE.Skeleton(huesos, inversas), new THREE.Matrix4());
  o.boundingSphere = new THREE.Sphere(V3(centro[0], centro[1], centro[2]), radio); o.userData.sinAbollar = true;
  const mi = new THREE.Matrix4(), r = new THREE.Ray(), p = V3(0, 0, 0), cj = new THREE.Box3(V3(...centro.map((v, i) => v - semi[i])), V3(...centro.map((v, i) => v + semi[i])));
  o.raycast = (ray, l) => { r.copy(ray.ray).applyMatrix4(mi.copy(o.matrixWorld).invert()); if (!r.intersectBox(cj, p)) return; const q = p.clone().applyMatrix4(o.matrixWorld), d = ray.ray.origin.distanceTo(q); if (d >= ray.near && d <= ray.far) l.push({ distance: d, point: q, object: o }); };
  o.clone = () => {
    const g = new THREE.BufferGeometry(), n = geo.attributes.position.count, a = new Float32Array(n * 3), v = new THREE.Vector3();
    padre.updateWorldMatrix(true, true); o.skeleton.update(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(geo.attributes.position, i); o.applyBoneTransform(i, v); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('color', geo.attributes.color); g.setAttribute('fig', geo.attributes.fig); g.setIndex(geo.index); g.computeVertexNormals();
    const c = new THREE.Mesh(g, o.material); c.name = 'cuerpo'; return c;
  };
  return o;
}
const hueso = (padre, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); if (padre) padre.add(b); return b; };

// ---------- Personas ----------
// Adulto de 1,74 m. El cuerpo tiene el origen en el centro de las caderas (x delante, y arriba, z a su derecha). Es una sola piel con
// huesos (ropa, manos y calzado, esculpidos con el escultor) y, aparte, la cabeza. Huesos: 0 tronco; por cada lado, brazo y antebrazo;
// muslo, pierna y pie. Cada hueso tiene el origen en su articulación y cuelga hacia −Y.
const HOM = { cadera: 0.92, musl: 0.42, pant: 0.42, zCad: 0.088, hombroY: 0.478, hombroZ: 0.178, brazo: 0.28, ante: 0.26, cuelloY: 0.565, craneo: 0.135 };
const PIELES = [0xcf9f82, 0xcb9a7d, 0xd8ae92, 0x7f553d, 0xb98a70], PELOS = [0x2b1d14, 0x15110f, 0x5e3f25, 0x9a7542, 0x8d8d8b];
const PANTALONES = [0x2c3b57, 0x26282c, 0x6c5c47, 0x3c4651, 0x1c2942], ZAPATOS = [0x1b1b1d, 0x5a3a22, 0xd8d8d4], CASCOS = [0xe9e9e6, 0x202226, 0xc8281e, 0x2a5ab0];
// Aspectos: piel, pelo (corto o melena), manga corta o larga, pantalón, calzado y talla. Los adultos se van turnando; el niño y
// la persona mayor solo salen si se piden.
const ASPECTOS = {};
for (let i = 0; i < 6; i++) {
  ASPECTOS['adulto' + (i + 1)] = { clave: 'a' + i, nombre: 'adulto', piel: PIELES[i % 5], pelo: PELOS[(i * 2 + 1) % 5], pant: PANTALONES[(i * 3) % 5], zap: ZAPATOS[i % 3], casco: CASCOS[i % 4],
    melena: i % 2 === 1, manga: i % 3 === 0, talla: [1, 0.95, 1.03, 0.93, 0.98, 1.01][i], zancada: 1, encorva: 0, capucha: i === 0 || i === 3, mochila: i === 4 ? 0x30343c : null };
}
['sudadera', 'camiseta', 'chaqueta', 'sudadera', 'camisa', 'chaqueta'].forEach((r, i) => Object.assign(ASPECTOS['adulto' + (i + 1)], { ropa: r, piernas: i % 2 ? 'pantalon' : 'vaquero', manga: r === 'sudadera' || r === 'chaqueta' }));
ASPECTOS.nino = { ...ASPECTOS.adulto3, clave: 'nino', nombre: 'niño', talla: 0.72, cabezon: 1.18, pant: 0x2c3b57, zap: 0xd8d8d4, melena: false, mochila: 0xc2452d, infantil: true, ropa: 'rayas', piernas: 'vaquero', manga: false };
ASPECTOS.mayor = { ...ASPECTOS.adulto1, clave: 'mayor', nombre: 'persona mayor', pelo: 0xc4c4c2, talla: 0.94, zancada: 0.78, encorva: 0.15, pant: 0x4a4640, manga: true, melena: false, capucha: false, calvo: true, ropa: 'chaqueta', piernas: 'pantalon' };
// Solo si se piden: persona ciega con su bastón blanco, y quien anda mirando el móvil con los cascos puestos (extra: lo que lleva; lo dibuja figPeaton)
ASPECTOS.baston = { ...ASPECTOS.adulto6, clave: 'baston', nombre: 'persona ciega con bastón blanco', extra: 'baston', zancada: 0.88 };
ASPECTOS.movil = { ...ASPECTOS.adulto4, clave: 'movil', nombre: 'adulto con el móvil', extra: 'movil' };
const TURNO_FIG = {};
const turno = (tipo, n) => (TURNO_FIG[tipo] = (TURNO_FIG[tipo] ?? -1) + 1) % n;
function aspectoDe(tipo, pedido, salto = 0) { return ASPECTOS[pedido] || ASPECTOS['adulto' + ((turno(tipo, 6) + salto) % 6 + 1)]; }

// Se esculpe con los brazos algo abiertos (para que no se peguen al cuerpo): ABRE radianes desde la vertical
const ABRE = 0.45, HU = { tronco: 0, brI: 1, anI: 2, brD: 3, anD: 4, muI: 5, paI: 6, piI: 7, muD: 8, paD: 9, piD: 10, maI: 11, maD: 12 };      // las manos solo llevan hueso propio en quien agarra algo (un manillar)
const enBrazo = (s, t, x = 0, u = 0) => [x, HOM.hombroY - t * Math.cos(ABRE) + u * Math.sin(ABRE), s * (HOM.hombroZ + t * Math.sin(ABRE) + u * Math.cos(ABRE))];      // t: a lo largo del brazo; x: hacia delante; u: hacia fuera
function inversasPersona(manos) {
  return fig('huesos:persona' + (manos ? 'M' : ''), () => {
    const H = HOM, l = [new THREE.Matrix4()], g = s => new THREE.Matrix4().makeRotationX(-s * ABRE);
    for (const s of [-1, 1]) { const h = tras(0, H.hombroY, s * H.hombroZ).multiply(g(s)); l.push(h, h.clone().multiply(tras(0, -H.brazo, 0))); }
    for (const s of [-1, 1]) l.push(tras(0, 0, s * H.zCad), tras(0, -H.musl, s * H.zCad), tras(0, -H.musl - H.pant, s * H.zCad));
    if (manos) for (const s of [-1, 1]) l.push(tras(0, H.hombroY, s * H.hombroZ).multiply(g(s)).multiply(tras(0, -H.brazo - H.ante, 0)));
    return l.map(m => m.invert());
  });
}
function pesosTorso(x, y, z) {
  const s = z < 0 ? -1 : 1, az = Math.abs(z) - HOM.hombroZ, t = az * Math.sin(ABRE) - (y - HOM.hombroY) * Math.cos(ABRE), b = entre(-0.045, 0.075, t) * entre(-0.075, 0.01, az) * entre(-0.17, -0.08, az * Math.cos(ABRE) + (y - HOM.hombroY) * Math.sin(ABRE)), a = b * entre(-0.04, 0.04, t - HOM.brazo), i = s < 0 ? HU.brI : HU.brD;
  const m = entre(0.06, -0.07, y) * (x < 0 ? 0.92 : 0.7) * (1 - b), d = entre(-0.05, 0.05, z);
  return [[0, 1 - b - m], [i, b - a], [i + 1, a], [HU.muI, m * (1 - d)], [HU.muD, m * d]].filter(w => w[1] > 0.004);
}
function pesosPierna(x, y, z) {
  const m = entre(0.06, -0.12, y - Math.abs(x) * 0.25), d = entre(-0.03, 0.03, z), p = entre(0.045, -0.045, y + HOM.musl);
  return [[0, 1 - m], [HU.muI, m * (1 - d) * (1 - p)], [HU.paI, m * (1 - d) * p], [HU.muD, m * d * (1 - p)], [HU.paD, m * d * p]];
}
const plano = (d, e, k = 0.012) => { const h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k / 4; };      // corta con el canto matado
// Arrugas de la tela: ondas suaves que se marcan en codos, rodillas, cintura y bajos
const arruga = (x, y, z, f, a) => a * Math.sin(y * f + Math.sin(x * f * 0.45 + z * f * 0.3) * 1.6) * (0.55 + 0.45 * Math.sin(x * f * 0.4 - z * f * 0.55 + 1.3));

// Geometrías de una persona con un aspecto. casco: 'bici' | 'moto' | 'hipica' | nada. ropa: color fijo de la ropa de arriba (si no, la tiñe
// el color de la figura). guantes: color de las manos. o: { agarra: manos cerradas, corto: pantalón corto, botas: color, cuero: ropa de piel }
function geosPersona(a, casco, ropa, guantes, o = {}) {
  return fig('per:' + [a.clave, casco, ropa, guantes, !!o.agarra, !!o.corto, o.botas, !!o.cuero].join(':'), () => {
    const H = HOM, f = !!a.melena, deCiclista = casco === 'bici' && !!o.corto, pr = o.cuero ? 'cuero' : deCiclista ? 'maillot' : a.ropa === 'chaqueta' && casco === 'hipica' ? 'camisa' : a.ropa, cT = ropa ?? BL, aT = conPrenda(ropa == null ? AC.telaT : o.cuero ? AC.cuero : AC.tela, pr), larga = !deCiclista && (a.manga || o.cuero || a.larga), partes = [];
    const g = o.cuero ? 0.012 : 0;      // la ropa de cuero abulta más
    // --- ropa de arriba: tronco y mangas en una pieza
    const alto = larga ? H.brazo + H.ante - 0.012 : 0.185, F = [
      cap([-0.004, -0.13, 0], [-0.002, 0.08, 0], f ? 0.19 : 0.186 + g * 0.6, f ? 0.162 : 0.166, 0.06, [0.77, 1, 1]), eli([0.006, 0.15, 0], [f ? 0.092 : 0.108 + g, 0.15, f ? 0.128 : 0.145], 0.09), eli([0.002, 0.34, 0], [0.112 + g, 0.17, f ? 0.142 : 0.158], 0.1),
      eli([-0.03, 0.4, 0], [0.09, 0.13, f ? 0.13 : 0.148], 0.07), cap([-0.014, 0.5, -0.03], [-0.012, 0.452, -0.135], 0.058, 0.052, 0.06), cap([-0.014, 0.5, 0.03], [-0.012, 0.452, 0.135], 0.058, 0.052, 0.06), cap([-0.02, 0.5, 0], [-0.012, 0.565, 0], 0.075, 0.062, 0.05),
    ];
    if (f) for (const s of [-1, 1]) F.push(eli([0.075, 0.345, s * 0.066], [0.052, 0.058, 0.056], 0.045)); else for (const s of [-1, 1]) F.push(eli([0.058, 0.4, s * 0.066], [0.05, 0.05, 0.07], 0.06));
    for (const s of [-1, 1]) {
      F.push(cap(enBrazo(s, 0.012, 0, -0.012), enBrazo(s, 0.15), 0.05 + g * 0.6, 0.047 + g, 0.05), cap(enBrazo(s, 0.12), enBrazo(s, H.brazo), 0.046 + g, 0.042 + g * 0.8, 0.03));
      if (larga) F.push(cap(enBrazo(s, H.brazo), enBrazo(s, alto), 0.045 + g * 0.8, 0.034 + g * 0.5, 0.03)); else F.push(cap(enBrazo(s, 0.13), enBrazo(s, 0.2), 0.0485, 0.0505, 0.02));
    }
    if (a.capucha && !casco) F.push(cap([-0.085, 0.515, -0.06], [-0.085, 0.515, 0.06], 0.045, 0.045, 0.03), cap([-0.03, 0.55, 0.0], [-0.09, 0.53, 0], 0.075, 0.06, 0.03));
    if (o.cuero) F.push(cap([-0.02, 0.53, 0], [-0.012, 0.59, 0], 0.072, 0.066, 0.02));
    const bajo = f ? -0.05 : -0.075;
    const camisa = campo(F, (d, x, y, z) => {
      const t = (Math.abs(z) - H.hombroZ) * Math.sin(ABRE) - (y - H.hombroY) * Math.cos(ABRE), brazo = Math.abs(z) > 0.19 ? 1 : 0, codo = Math.exp(-(((t - H.brazo) / 0.07) ** 2)) * brazo, cint = Math.exp(-(((y - 0.06) / 0.09) ** 2)) * (1 - brazo);
      d += arruga(x, brazo ? t : y, z, 95, 0.0022 * (larga ? codo * 1.6 : 0) + 0.002 * cint);
      d = plano(d, bajo - y); if (Math.abs(z) > 0.184 + Math.max(0, 0.3 - y) * 0.2) d = plano(d, t - alto); return plano(d, (y - 0.575) - (x < 0 ? 0.012 : -0.012) + Math.abs(x) * 0.1);
    });
    partes.push({ geo: piel(camisa, [-0.2, bajo - 0.03, -0.62, 0.2, 0.63, 0.62], 0.0385), color: cT, ac: aT, pesos: pesosTorso });
    // --- pantalón
    const largoP = o.corto ? -0.36 : -H.musl - H.pant + (o.botas != null ? 0.105 : 0.02), P = [eli([-0.008, 0.02, 0], [0.104, 0.1, f ? 0.158 : 0.148], 0.05)], v = o.botas != null ? -0.012 : 0;
    for (const s of [-1, 1]) {
      const z = s * H.zCad; P.push(eli([-0.045, -0.045, s * 0.068], [0.074, 0.082, 0.072], 0.05), cap([0.002, -0.03, z], [0.006, -H.musl, z], 0.0805, 0.061 + v * 0.3, 0.035));
      if (o.corto) P.push(cap([0.004, -0.25, z], [0.004, -0.4, z], 0.078, 0.072, 0.02)); else P.push(cap([0.004, -H.musl, z], [-0.004, -H.musl - H.pant, z], 0.059 + v * 0.3, 0.05 + v * 0.6, 0.03), eli([-0.022, -0.53, z], [0.05 + v * 0.4, 0.1, 0.052 + v * 0.4], 0.04));
    }
    const pantalon = campo(P, (d, x, y, z) => {
      const rod = Math.exp(-(((y + H.musl) / 0.07) ** 2)), baj = o.botas != null || o.corto ? 0 : Math.exp(-(((y + 0.8) / 0.055) ** 2)), ing = Math.exp(-(((y + 0.06) / 0.06) ** 2));
      d += arruga(x, y, z, 88, 0.0028 * rod + 0.004 * baj + 0.0022 * ing); return plano(plano(d, largoP - y), y - 0.085);
    });
    partes.push({ geo: piel(pantalon, [-0.17, largoP - 0.03, -0.24, 0.17, 0.11, 0.24], 0.042), color: a.pant, ac: o.cuero ? AC.cuero : o.corto || o.botas != null ? AC.tela : conPrenda(AC.tela, a.piernas), pesos: pesosPierna });
    for (const s of [-1, 1]) {
      const z = s * H.zCad, iB = s < 0 ? HU.brI : HU.brD, iP = s < 0 ? HU.paI : HU.paD, T = H.brazo + H.ante;
      // --- piel de las piernas, con pantalón corto (y calcetín)
      if (o.corto) partes.push({ geo: piel(campo([cap([0.004, -0.3, z], [0.004, -H.musl - 0.02, z], 0.058, 0.05, 0.03), cap([0.004, -H.musl - 0.02, z], [-0.004, -0.83, z], 0.048, 0.033, 0.03), eli([-0.024, -0.52, z], [0.043, 0.09, 0.043], 0.04)]), [-0.09, -0.87, z - 0.08, 0.08, -0.22, z + 0.08], 0.022),
        color: (x, y) => (y < -0.73 ? [0xe4e4e0, AC.tela] : [a.piel, AC.piel]), pesos: pesosPierna });
      // --- antebrazo, si la manga es corta
      if (!larga) partes.push({ geo: piel(campo([cap(enBrazo(s, 0.14), enBrazo(s, H.brazo), 0.043, 0.038, 0.03), cap(enBrazo(s, H.brazo), enBrazo(s, T), 0.038, 0.027, 0.03), eli(enBrazo(s, H.brazo + 0.06), [0.04, 0.05, 0.038], 0.04)]), [-0.07, -0.09, s < 0 ? -0.52 : 0.17, 0.07, 0.42, s < 0 ? -0.17 : 0.52], 0.026), color: a.piel, ac: AC.piel, pesos: pesosTorso });
      // --- mano: la palma mira al cuerpo; abierta y relajada, o cerrada alrededor de un puño
      const q = (t, x, u = 0) => enBrazo(s, T + t, x, u), M = [cap(q(-0.03, 0), q(0.02, 0), 0.027, 0.026, 0.02)];
      if (o.agarra) { M.push(cap(q(0.03, -0.018), q(0.075, -0.016), 0.021, 0.022, 0.015), cap(q(0.03, 0.02), q(0.075, 0.022), 0.021, 0.022, 0.015)); for (let i = 0; i < 4; i++) { const x = -0.032 + i * 0.0215; M.push(cap(q(0.085, x, 0.006), q(0.098, x, -0.024), 0.0115, 0.011, 0.006), cap(q(0.098, x, -0.024), q(0.068, x, -0.04), 0.011, 0.0105, 0.006)); } M.push(cap(q(0.035, 0.036, -0.008), q(0.072, 0.03, -0.04), 0.013, 0.011, 0.01)); }
      else { M.push(cap(q(0.03, -0.018), q(0.08, -0.022), 0.017, 0.015, 0.015), cap(q(0.03, 0.016), q(0.08, 0.022), 0.018, 0.015, 0.015)); for (let i = 0; i < 4; i++) { const x = -0.03 + i * 0.02, l = [0.05, 0.066, 0.072, 0.062][i]; M.push(cap(q(0.085, x), q(0.085 + l * 0.55, x * 0.95, -0.01), 0.0105, 0.0098, 0.006), cap(q(0.085 + l * 0.55, x * 0.95, -0.01), q(0.085 + l, x * 0.9, -0.028), 0.0098, 0.0085, 0.004)); } M.push(cap(q(0.028, 0.03, -0.004), q(0.066, 0.05, -0.016), 0.0135, 0.0115, 0.01), cap(q(0.066, 0.05, -0.016), q(0.095, 0.05, -0.026), 0.0112, 0.009, 0.006)); }
      const c0 = q(-0.05, -0.07, -0.06), c1 = q(0.17, 0.08, 0.05), lo = i => Math.min(c0[i], c1[i]) - 0.03, hi = i => Math.max(c0[i], c1[i]) + 0.03;
      partes.push({ geo: piel(campo(M), [-0.06, lo(1), lo(2), 0.075, hi(1), hi(2)], 0.016), color: guantes ?? a.piel, ac: guantes != null ? AC.cuero : AC.piel, pesos: o.agarra ? (x, y, z) => { const t = (Math.abs(z) - H.hombroZ) * Math.sin(ABRE) - (y - H.hombroY) * Math.cos(ABRE), w = entre(-0.03, 0.02, t - T); return [[iB + 1, 1 - w], [s < 0 ? HU.maI : HU.maD, w]]; } : iB + 1 });
      // --- calzado: suela y zapatilla (o bota)
      const yT = -H.musl - H.pant, suela = o.botas != null ? 0x101012 : a.zap === 0xd8d8d4 ? 0xe9e9e6 : a.zap === 0x1b1b1d ? 0xd9d9d6 : 0x2a1c12, K = [eli([0.075, yT - 0.038, z + s * 0.004], [0.115, 0.036, 0.046], 0.02), eli([0.0, yT - 0.028, z], [0.07, 0.046, 0.039], 0.03), cap([-0.008, yT - 0.02, z], [-0.01, yT + (o.botas != null ? 0.12 : 0.012), z], 0.044, o.botas != null ? 0.052 : 0.043, 0.03)];
      const zapato = campo(K, (d, x, y) => { const e = y - yT; if (e < -0.055) d = Math.min(d, 1) - 0.004; return plano(plano(d, -0.08 - e), e - (o.botas != null ? 0.13 : 0.03 - Math.max(0, x) * 0.2)); });
      partes.push({ geo: piel(zapato, [-0.09, yT - 0.1, z - 0.07, 0.21, yT + (o.botas != null ? 0.15 : 0.05), z + 0.07], 0.0235), color: (x, y) => (y < yT - 0.056 ? [suela, AC.goma] : [o.botas ?? a.zap, AC.cuero]), pesos: o.botas != null ? (x, y) => { const w = entre(0.02, 0.07, y - yT); return [[iP + 1, 1 - w], [iP, w]]; } : iP + 1 });
    }
    // --- complementos: mochila, cinturón
    const X = new Pieza();
    if (a.mochila != null && !o.cuero) {
      const m = a.mochila, e = a.infantil ? 1.12 : 1;
      partes.push({ geo: piel(campo([eli([-0.185, 0.3, 0], [0.085 * e, 0.19 * e, 0.135 * e], 0.03), cap([-0.17, 0.42, -0.06], [-0.17, 0.42, 0.06], 0.075, 0.075, 0.04), cap([-0.245, 0.22, -0.05], [-0.245, 0.22, 0.05], 0.05 * e, 0.05 * e, 0.03)], (d, x) => plano(d, x + 0.085)), [-0.33, 0.06, -0.19, -0.07, 0.56, 0.19], 0.045), color: m, ac: AC.tela, pesos: 0 });
      for (const s of [-1, 1]) { const p = [[-0.09, 0.53, 0.085], [-0.01, 0.563, 0.09], [0.075, 0.5, 0.095], [0.118, 0.4, 0.1], [0.1, 0.27, 0.125], [0.02, 0.17, 0.162], [-0.09, 0.15, 0.14]]; for (let i = 0; i < 6; i++) X.capsula(0x1d1f23, AC.tela, [p[i][0], p[i][1], s * p[i][2]], [p[i + 1][0], p[i + 1][1], s * p[i + 1][2]], 0.016, 0.016, 4); }
    }
    // cuello de la camiseta, y cinturón que asoma
    if (!o.cuero && !(a.capucha && !casco)) X.pon(new THREE.TorusGeometry(1, 0.13, 5, 14), new THREE.Matrix4().compose(V3(-0.012, 0.556, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0.16, 0, 'XYZ')), V3(0.06, 0.058, 0.05)), pr === 'chaqueta' ? 0xd2d2ce : ropa ?? 0xdadada, ropa == null && pr !== 'chaqueta' ? AC.telaT : AC.tela);
    if (X.l.length) partes.push({ hecha: X.cierra(), pesos: 0 });
    return { cuerpo: geoHuesos(partes), cabeza: geoCabeza(a, casco) };
  });
}
// Cabeza (origen en la base del cuello): cara, orejas, ojos, cejas, labios y pelo o casco
function geoCabeza(a, casco) {
  const cy = HOM.craneo, f = !!a.melena, partes = [], X = new Pieza();
  if (casco !== 'moto') {
    const R = rasgosDe(a), j = R.j, na = R.na, mn = R.nino ? 0.011 : 0, F = [eli([-0.014, cy + 0.02, 0], [0.098, 0.093, 0.077], 0.02), eli([0.024, cy - 0.032, 0], [0.064, 0.084, 0.0545 * j], 0.04), eli([0.056 - mn * 0.4, cy - 0.093 + mn, 0], [0.025 * j, 0.0185, 0.0225 * j], 0.03), cap([0.0, cy - 0.066, -0.045 * j], [0.046, cy - 0.092 + mn, -0.015 * j], 0.016, 0.0145, 0.03), cap([0.0, cy - 0.066, 0.045 * j], [0.046, cy - 0.092 + mn, 0.015 * j], 0.016, 0.0145, 0.03),
      eli([R.mujer || R.nino ? 0.07 : 0.074, cy + 0.022, 0], [0.018, 0.011, 0.046], 0.02), eli([0.056, cy - 0.019, -0.04], [0.02, 0.0135, 0.0165], 0.03), eli([0.056, cy - 0.019, 0.04], [0.02, 0.0135, 0.0165], 0.03),
      ...[-1, 1].map(s => ({ ...eli([0.1, cy + 0.001, s * 0.032], [0.02, 0.012, 0.019], 0.014), resta: true })), ...[-1, 1].map(s => eli([0.0775, cy + 0.0015, s * 0.031], [0.0118, 0.0112, 0.0142], 0.005)),
      cap([0.087, cy + 0.006, 0], [0.09 + 0.0145 * na, cy - 0.031, 0], 0.0062, 0.0092 * (0.6 + 0.4 * na), 0.011), ...[-1, 1].map(s => eli([0.091, cy - 0.036, s * 0.0095 * (0.7 + 0.3 * na)], [0.009, 0.007, 0.0066], 0.006)), eli([0.0835, cy - 0.0575, 0], [0.0088, 0.0052 * (0.6 + 0.4 * R.la), 0.0205], 0.011), eli([0.0815, cy - 0.0665, 0], [0.009, 0.0055 * (0.6 + 0.4 * R.la), 0.0175], 0.014),
      cap([-0.022, 0.085, 0], [-0.016, -0.03, 0], f ? 0.041 : 0.049, f ? 0.047 : 0.057, 0.022)];
    partes.push({ geo: piel(campo(F, (d, x, y, z) => plano(d, -0.035 - y)), [-0.13, -0.05, -0.1, 0.13, cy + 0.13, 0.1], 0.0128), color: a.piel, ac: AC.piel, pesos: 0 });
    for (const s of [-1, 1]) {
      X.esfera(a.piel, AC.piel, [-0.008, cy - 0.008, s * 0.077], [0.019, 0.031, 0.009], [0, s * 0.35, 0.15]);
      X.esfera(rgb(a.piel, 0.62), AC.piel, [0.0, cy - 0.006, s * 0.083], [0.0105, 0.019, 0.0055], [0, s * 0.35, 0.15]);
    }
  }
  const hebras = (d, x, y, z) => d + 0.0022 * Math.sin(z * 240 + Math.sin(y * 40) * 1.5) * entre(-0.02, 0.04, cy + 0.12 - y);
  const MELENA = [eli([-0.045, cy - 0.02, 0], [0.078, 0.11, 0.09], 0.05), cap([-0.06, cy - 0.06, 0], [-0.062, 0.0, 0], 0.07, 0.05, 0.03, [0.8, 1, 1.15])], cuelga = () => partes.push({ geo: piel(campo([eli([-0.045, cy - 0.02, 0], [0.078, 0.11, 0.09], 0.03), cap([-0.06, cy - 0.06, 0], [-0.062, 0.0, 0], 0.07, 0.05, 0.03, [0.8, 1, 1.15])], (d, x, y, z) => plano(hebras(d, x, y, z), x - 0.03 + Math.max(0, 0.02 - y) * 0.6)), [-0.16, -0.09, -0.13, 0.06, cy + 0.1, 0.13], 0.0155), color: a.pelo, ac: AC.pelo, pesos: 0 });
  if (casco === 'moto') {      // integral, del color de la moto: calota, mentonera, hueco y pantalla oscura
    const c = campo([eli([-0.006, cy + 0.012, 0], [0.142, 0.138, 0.121], 0.02), eli([0.035, cy - 0.06, 0], [0.108, 0.07, 0.102], 0.05), cap([0.06, cy - 0.085, -0.05], [0.06, cy - 0.085, 0.05], 0.052, 0.052, 0.05), { ...eli([0.13, cy + 0.008, 0], [0.09, 0.05, 0.13], 0.012), resta: true }], (d, x, y) => plano(d, cy - 0.142 - y));
    partes.push({ geo: piel(c, [-0.18, cy - 0.17, -0.15, 0.18, cy + 0.18, 0.15], 0.0165), color: (x, y, z) => (y < cy - 0.128 ? [0x141518, AC.goma] : [BL, AC.lacaT]), pesos: 0 });
    partes.push({ geo: piel(campo([eli([-0.004, cy + 0.006, 0], [0.1435, 0.139, 0.1225], 0.02)], (d, x, y) => plano(plano(d, Math.abs(y - cy - 0.004) - 0.056, 0.006), 0.012 - x, 0.006)), [-0.01, cy - 0.075, -0.135, 0.16, cy + 0.085, 0.135], 0.0165), color: 0x07090d, ac: AC.visera, pesos: 0 });
    X.capsula(0x1b1c1f, AC.tela, [-0.012, 0.03, 0], [-0.016, -0.03, 0], 0.062, 0.064, 10);
    for (const s of [-1, 1]) X.esfera(0x1b1c1f, AC.plast, [0.02, cy + 0.012, s * 0.119], [0.018, 0.018, 0.008]);
  } else if (casco === 'bici') {
    const r = [-0.006, cy + 0.036, 0];
    partes.push({ geo: piel(campo([eli(r, [0.135, 0.098, 0.1], 0.02, -0.12)], (d, x, y, z) => { d = plano(d, r[1] - 0.012 + x * 0.12 - y); const surco = Math.min(Math.abs(Math.abs(z) - 0.034), Math.abs(z) > 0.05 ? Math.abs(Math.abs(z) - 0.066) : 1); return surco < 0.0075 && y > cy + 0.07 && Math.abs(x) < 0.1 ? d + 0.011 : d; }), [-0.16, cy, -0.12, 0.15, cy + 0.15, 0.12], 0.0115), color: (x, y, z) => { const u = Math.min(Math.abs(Math.abs(z) - 0.034), Math.abs(Math.abs(z) - 0.066)); return u < 0.008 && y > cy + 0.07 && Math.abs(x) < 0.105 ? [0x131416, AC.plast] : [a.casco, AC.plast]; }, pesos: 0 });
    for (const s of [-1, 1]) X.capsula(0x16171a, AC.tela, [0.02, cy + 0.02, s * 0.083], [0.032, cy - 0.105, s * 0.02], 0.004, 0.004, 5);
    if (f) cuelga(); else partes.push({ geo: piel(campo([eli([-0.028, cy - 0.005, 0], [0.09, 0.07, 0.081], 0.02)], (d, x, y, z) => plano(hebras(d, x, y, z), x - 0.02 + (cy - y) * 0.3)), [-0.13, cy - 0.09, -0.1, 0.05, cy + 0.08, 0.1], 0.0155), color: a.pelo, ac: AC.pelo, pesos: 0 });
  } else if (casco === 'hipica') {
    partes.push({ geo: piel(campo([eli([-0.004, cy + 0.03, 0], [0.122, 0.106, 0.098], 0.02), eli([0.105, cy + 0.034, 0], [0.06, 0.011, 0.062], 0.012)], (d, x, y) => plano(d, cy + 0.012 - y)), [-0.15, cy, -0.12, 0.18, cy + 0.15, 0.12], 0.0135), color: 0x17171a, ac: AC.tela, pesos: 0 });
    for (const s of [-1, 1]) X.capsula(0x101113, AC.cuero, [0.015, cy + 0.02, s * 0.084], [0.03, cy - 0.105, s * 0.02], 0.004, 0.004, 5);
    if (f) cuelga(); else partes.push({ geo: piel(campo([eli([-0.028, cy - 0.01, 0], [0.09, 0.07, 0.081], 0.02)], (d, x, y, z) => plano(hebras(d, x, y, z), x - 0.02)), [-0.13, cy - 0.09, -0.1, 0.05, cy + 0.08, 0.1], 0.0155), color: a.pelo, ac: AC.pelo, pesos: 0 });
  } else {
    // pelo: una capa algo mayor que el cráneo, recortada por la línea del nacimiento
    const base = campo([eli([-0.018, cy + 0.024, 0], a.calvo ? [0.1, 0.092, 0.081] : [0.106, 0.105, 0.0845], 0.02), eli([-0.034, cy - 0.03, 0], [0.08, 0.075, 0.073], 0.03), ...(f ? MELENA : [])], (d, x, y, z) => {
      if (f) { const r = plano(hebras(d, x, y, z), cy + 0.063 + 0.024 * entre(0.03, 0.09, x) * (1 - 0.5 * entre(0.02, 0.05, Math.abs(z - 0.02))) - y - 0.2 * Math.max(0, 0.012 - x) * 12); return plano(r, -0.045 + 0.35 * Math.max(0, Math.abs(z) - 0.05) - y); }
      const linea = cy - 0.085 + 0.062 * entre(-0.07, -0.015, x) + 0.075 * entre(-0.004, 0.034, x) + 0.024 * entre(0.03, 0.09, x) * (1 - 0.5 * entre(0.02, 0.05, Math.abs(z - 0.012))); d = plano(hebras(d, x, y, z) + 0.0095 * (1 - entre(0.0, 0.045, y - linea)), linea - y); return a.calvo ? plano(d, y - cy - 0.055 - Math.max(0, -x) * 0.25) : d;
    });
    partes.push({ geo: piel(base, [-0.16, f ? -0.07 : cy - 0.12, -0.13, 0.12, cy + 0.15, 0.13], 0.0185), color: a.pelo, ac: AC.pelo, pesos: 0 });
    if (!a.calvo) partes.push({ hecha: mechonesPelo(a, base, cy), pesos: 0 });
  }
  if (X.l.length) partes.push({ hecha: X.cierra(), pesos: 0 });
  const g = geoHuesos(partes); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g;
}
// Mechones sueltos sobre el volumen del pelo: salen de la coronilla (corto) o de la raya (melena), siguen la cabeza y acaban en punta donde empieza la
// piel, así que el borde queda deshilachado y el perfil, irregular. f: el volumen; se busca su superficie en cada dirección desde el centro del cráneo.
function mechonesPelo(a, f, cy) {
  let s0 = huella('pelo' + a.clave); const az = () => (s0 = Math.imul(s0 ^ s0 >>> 15, 2246822519) + 0x9e3779b9 >>> 0) / 4294967296, P = new Pieza(), C = V3(-0.018, cy + 0.012, 0), larga = !!a.melena;
  const sup = (u, alza) => { let b = -1; for (let r = 0.2; r > 0.05; r -= 0.006) if (f(C.x + u.x * r, C.y + u.y * r, C.z + u.z * r) < 0) { b = r; break; } if (b < 0) return null; const r = b + 0.003 + alza; return V3(C.x + u.x * r, C.y + u.y * r, C.z + u.z * r); };
  const tono = () => rgb(a.pelo).map((q => v => v * q)(0.62 + 0.75 * az())), pon = (dirs, ancho, alza) => {
    const pts = [], U = []; for (let i = 0; i < dirs.length; i++) { const p = sup(dirs[i], alza * Math.sin(Math.PI * (0.15 + 0.75 * i / (dirs.length - 1)))); if (!p) break; pts.push(p); U.push(dirs[i]); }
    if (pts.length < 3) return; if (pts.length < dirs.length || !larga) { const l = pts[pts.length - 1], k = pts[pts.length - 2]; pts.push(l.clone().addScaledVector(l.clone().sub(k), 0.55).addScaledVector(U[U.length - 1], -0.004)); }
    mechon(P, pts, ancho, U[U.length >> 1].clone(), tono(), AC.pelo, 4);
  };
  if (!larga) {
    const K = V3(-0.42, 0.9, 0.12).normalize(), lado = az() < 0.5 ? -1 : 1;
    for (let i = 0; i < 74; i++) {      // peinado desde la coronilla; por delante, algo de lado
      const y = 1 - 1.28 * ((i + 0.5) / 74), h = Math.sqrt(1 - y * y), an = i * 2.39996 + 0.3 * az(), u = V3(Math.cos(an) * h, y, Math.sin(an) * h), t = u.clone().sub(K); t.addScaledVector(u, -t.dot(u)); if (t.lengthSq() < 1e-4) t.set(1, 0, 0); t.normalize();
      if (u.x > 0.2) t.add(V3(0, 0.1, lado * 0.55)).addScaledVector(u, 0).normalize(); const largo = 0.42 + 0.3 * az(), D = []; for (let j = 0; j < 5; j++) D.push(u.clone().addScaledVector(t, largo * j / 4).add(V3(0, 0, 0.05 * Math.sin(i + j))).normalize());
      pon(D, 0.021 + 0.011 * az(), 0.0015 + 0.0035 * az());
    }
  } else {
    const raya = 0.12;
    for (let i = 0; i < 70; i++) {      // de la raya hacia los lados y abajo, rodeando la cara
      const s = i % 2 ? 1 : -1, q = (i >> 1) / 34, x0 = 0.72 - 1.5 * q, fi0 = 0.32 + q * 2.35 + 0.1 * (az() - 0.5), D = [], fin = 1.75 + 0.75 * az(); for (let j = 0; j < 7; j++) {
        const t = j / 6, fi = fi0 + (q < 0.45 ? (0.95 - 1.2 * q) * Math.min(1, t * 1.5) : 0.1 * t) + 0.03 * Math.sin(i * 1.7 + j), po = 0.1 + fin * t, w = Math.min(1, t * 2.2); D.push(V3(Math.cos(fi) * Math.sin(po), Math.cos(po), s * Math.abs(Math.sin(fi)) * Math.sin(po)).lerp(V3(x0, 0.9, raya + s * 0.06), 1 - w).normalize()); }
      pon(D, 0.024 + 0.012 * az(), 0.002 + 0.004 * az());
    }
  }
  return P.cierra();
}
function creaPersona(a, color, casco, ropa, guantes, o) {
  const G = geosPersona(a, casco, ropa, guantes, o), m = matFig(color), H = HOM, huesos = [];
  const cuerpo = new THREE.Group(); cuerpo.name = 'persona';
  const b = (padre, x, y, z) => { const h = hueso(padre, x, y, z); huesos.push(h); return h; };
  b(cuerpo, 0, 0, 0);
  const brazo = s => { const br = b(cuerpo, 0, H.hombroY, s * H.hombroZ); return { brazo: br, ante: b(br, 0, -H.brazo, 0) }; }, bI = brazo(-1), bD = brazo(1);
  const pierna = s => { const muslo = b(cuerpo, 0, 0, s * H.zCad), pant = b(muslo, 0, -H.musl, 0); return { muslo, pant, pie: b(pant, 0, -H.pant, 0) }; }, pI = pierna(-1), pD = pierna(1);
  if (o && o.agarra) for (const l of [bI, bD]) l.mano = b(l.ante, 0, -H.ante, 0);
  const cabeza = mallaFig(G.cabeza, casco === 'moto' ? m : matFig(0xffffff, false, a), cuerpo, 0, H.cuelloY, 0); cabeza.userData.sinAbollar = true; cabeza.raycast = () => {};
  if (a.cabezon) cabeza.scale.setScalar(a.cabezon);
  const malla = mallaHuesos(G.cuerpo, matFig(color, true), cuerpo, huesos, inversasPersona(!!(o && o.agarra)), 1.05, [0, -0.1, 0]);
  return { cuerpo, malla, cabeza, pI, pD, bI, bD, mat: m };
}
// Deja la planta del pie con la inclinación «ang» (0 = plana, negativo = de puntillas) en las coordenadas de quien lleva el cuerpo
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), EJE_Z = V3(0, 0, 1);
function planta(p, pr, ang = 0, abre = 0) { _q1.copy(p.cuerpo.quaternion).multiply(pr.muslo.quaternion).multiply(pr.pant.quaternion).invert(); pr.pie.quaternion.copy(_q1).multiply(_q2.setFromAxisAngle(EJE_Z, ang)); if (abre) pr.pie.quaternion.multiply(_q2.setFromAxisAngle(EJE_Y, abre)); }
// Dobla una extremidad de dos tramos (arriba, con el origen en la articulación, y abajo, hija suya) para que la punta llegue a
// "meta". Todo en las coordenadas del padre de "arriba". codo: hacia dónde saca el codo o la rodilla.
function alcanza(arriba, abajo, la, lb, meta, codo) {
  const o = arriba.position, n = _f1.subVectors(meta, o);
  const d = clamp(n.length(), Math.abs(la - lb) + 1e-3, (la + lb) * 0.999); n.normalize();
  const cosA = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const m = _f2.copy(codo).addScaledVector(n, -codo.dot(n));
  if (m.lengthSq() < 1e-8) m.set(1, 0, 0).addScaledVector(n, -n.x);
  m.normalize();
  const u = _f3.copy(n).multiplyScalar(cosA).addScaledVector(m, sinA);      // hacia dónde va el tramo de arriba
  arriba.quaternion.setFromUnitVectors(ABAJO, u);
  const l = _f4.copy(n).multiplyScalar(d).addScaledVector(u, -la).normalize();      // del codo a la punta
  abajo.quaternion.setFromUnitVectors(ABAJO, l.applyQuaternion(_fq.copy(arriba.quaternion).invert()));
}
// Un punto (o una dirección) del vehículo, en las coordenadas del cuerpo de la persona
const alCuerpo = (cuerpo, v, esDir) => { if (!esDir) v.sub(cuerpo.position); return v.applyQuaternion(_fq.copy(cuerpo.quaternion).invert()); };
// Pierna en el plano de la marcha (pedalear): la cadera en (hx, hy), el tobillo en (tx, ty); giroPadre: lo que va echado el cuerpo
function piernaPlana(pr, hx, hy, tx, ty, giroPadre) {
  const la = HOM.musl, lb = HOM.pant, dx = tx - hx, dy = ty - hy, d = clamp(Math.hypot(dx, dy), 0.05, (la + lb) * 0.999);
  const psi = Math.atan2(dy, dx), am = psi + Math.acos(clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1));      // rumbo del muslo: la rodilla, por delante
  const ap = Math.atan2(d * Math.sin(psi) - la * Math.sin(am), d * Math.cos(psi) - la * Math.cos(am));
  pr.muslo.rotation.z = am + Math.PI / 2 - giroPadre;
  pr.pant.rotation.z = ap - am;
}
// Brazos y piernas quietos donde se diga: metas y codos en coordenadas del vehículo → { [-1]: [x, y, z], 1: [...] } o una función de lado
function posa(p, cual, meta, codo, pie = 0) {
  const H = HOM, la = cual === 'brazo' ? H.brazo : H.musl, lb = cual === 'brazo' ? H.ante : H.pant;
  for (const s of [-1, 1]) {
    const e = cual === 'brazo' ? (s < 0 ? p.bI : p.bD) : (s < 0 ? p.pI : p.pD), arriba = cual === 'brazo' ? e.brazo : e.muslo, abajo = cual === 'brazo' ? e.ante : e.pant;
    const mt = meta(s), cd = codo(s);
    alcanza(arriba, abajo, la, lb, alCuerpo(p.cuerpo, _f5.set(mt[0], mt[1], mt[2])), alCuerpo(p.cuerpo, V3(cd[0], cd[1], cd[2]), true));
    if (cual !== 'brazo') planta(p, e, pie, -s * 0.1);
  }
}
// Lo que devuelven todas las figuras: lo mismo que un vehículo
function figura(tipo, grupo, o) {
  grupo.name = 'vehiculo:' + tipo;
  return { grupo, remolque: null, ponLuces: o.ponLuces || (() => {}), ojo: o.ojo, espejos: o.espejos || {}, ponRuedas: o.ponRuedas || (() => {}), tipo,
    listo: o.listo || Promise.resolve(false), ponInterior: o.ponInterior || (() => {}), modelo: o.modelo, clave: o.clave || null };
}
const ojoDe = (tipo, e = 1) => { const V = VISION_EXTRA[tipo]; return V3(V.ojo[0] * e, V.alto * e, -V.ojo[1] * e); };
const hayAlumbrado = e => !!(e.pos || e.cruce || e.carretera || e.nieblaDel || e.nieblaTras);

// ---------- Peatón ----------
// Anda desde los pies: el que apoya va clavado al suelo (retrocede justo lo que avanza el cuerpo) y rueda del talón a la punta; el otro pasa por el aire;
// la rodilla y la cadera salen de ahí. f = fase (una vuelta = dos pasos), A = 0 parado … 1 andando, Z = lo que avanza en una vuelta (en metros de la
// figura sin escalar), corre = 0 andando … 1 corriendo.
const _pie = { x: 0, y: 0, ang: 0, apoya: false }, TALON = -0.055, PUNTA = 0.16, SUELA = 0.08;
function sitioPie(u, Z, duty, corre) {
  const D = duty * Z, del = D * 0.45, a0 = 0.3 * (1 - 0.7 * corre), a1 = -0.62;
  const rueda = (x, a) => { const p = a > 0 ? TALON : PUNTA, c = Math.cos(a), s = Math.sin(a); _pie.x = x + p - p * c - SUELA * s; _pie.y = SUELA * c - p * s; _pie.ang = a; };
  if (u < duty) { const w = u / duty; _pie.apoya = true; rueda(del - D * w, w < 0.16 ? a0 * (1 - suave(w / 0.16)) : w > 0.55 ? a1 * suave((w - 0.55) / 0.52) : 0); return _pie; }
  const w = (u - duty) / (1 - duty), k = suave(w); rueda(del - D, a1 * suave(0.45 / 0.52)); const x1 = _pie.x, y1 = _pie.y, an = _pie.ang; rueda(del, a0);
  _pie.apoya = false; _pie.y = y1 + (_pie.y - y1) * k + (0.035 + 0.2 * corre) * Math.sin(Math.PI * Math.min(1, w * 1.08)) ** 1.5; _pie.x = x1 + (_pie.x - x1) * (0.35 * w + 0.65 * k); _pie.ang = an + (a0 - an) * suave(w * 1.25); return _pie;
}
function anda(p, f, A, Z, e, encorva, corre = 0) {
  const H = HOM, L = (H.musl + H.pant) * (0.999 - 0.011 * A), duty = 0.62 - 0.25 * corre, echa = 0.035 * A + encorva + 0.1 * corre * A, l = [[p.pI, p.bD, 1, f / TAU], [p.pD, p.bI, -1, f / TAU + 0.5]];
  let alto = H.cadera - 0.012 * A + corre * A * 0.03;
  for (const [pr,,, g] of l) {
    const u = ((g % 1) + 1) % 1, q = sitioPie(u, Z, duty, corre); pr._x = q.x * A; pr._y = SUELA + (q.y - SUELA) * A; pr._ang = q.ang * A; pr._cad = pr._x * 0.1; pr._u = u;      // la cadera acompaña un poco a la pierna
    if (q.apoya) alto = Math.min(alto, pr._y + Math.sqrt(Math.max(0.2, L * L - (pr._x - pr._cad) ** 2)));
  }
  p.cuerpo.position.y = alto * e; p.cuerpo.rotation.z = -echa; p.cabeza.rotation.z = echa * 0.8;
  const co = Math.cos(echa), si = Math.sin(echa);
  for (const [pr, br, lado] of l) {
    pr.muslo.position.x = pr._cad; pr.muslo.rotation.x = lado * 0.03 * A;
    piernaPlana(pr, 0, 0, pr._x - pr._cad * co, pr._y - alto + pr._cad * si, -echa);
    const s = Math.cos(TAU * (pr._u - 0.04)), amp = 0.36 + 0.3 * corre;      // cada brazo acompaña a la pierna contraria
    br.brazo.rotation.set(-lado * (0.1 + 0.05 * corre), 0, A * (amp * s + 0.06 - 0.12 * corre) + echa * 0.7); br.ante.rotation.z = 0.12 + A * (0.2 + 0.16 * s + 1.15 * corre);
    planta(p, pr, pr._ang, lado * 0.1);
  }
}
// Lo que lleva en la mano derecha quien va a pie: 'baston' (blanco, barre el suelo de lado a lado, al ritmo del paso) o 'movil' (lo mira, con los cascos puestos).
// Devuelve la función que recoloca el brazo y la cosa en cada postura.
function llevaEnLaMano(que, p, grupo, e) {
  const M = (c, r, em) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...(em ? { emissive: em, emissiveIntensity: 0.9 } : {}) }), pon = (geo, m, padre) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.userData.sinAbollar = true; padre.add(o); return o; }, G = new THREE.Group(); G.name = que; grupo.add(G);
  const brazo = (x, y, z, codo) => alcanza(p.bD.brazo, p.bD.ante, HOM.brazo, HOM.ante, alCuerpo(p.cuerpo, _f5.set(x * e, y * e, z * e)).divideScalar(e), alCuerpo(p.cuerpo, codo, true));
  if (que === 'baston') {
    const L = 1.22, bl = M(0xf6f6f2, 0.35), ne = M(0x17181a, 0.8), palo = pon(new THREE.CylinderGeometry(0.0075, 0.0085, L - 0.2, 10), bl, G), puno = pon(new THREE.CylinderGeometry(0.0145, 0.0125, 0.24, 12), ne, G), bola = pon(new THREE.SphereGeometry(0.02, 14, 10), bl, G); palo.position.y = -L / 2 - 0.05; puno.position.y = -0.03; bola.position.y = -L + 0.01;
    const a = V3(0, 0, 0), d = V3(0, 0, 0);
    return f => { const y = 0.98, z = 0.13, dz = 0.36 * Math.sin(f); brazo(0.3, y, z, V3(-0.7, -0.7, 0.35)); a.set(0.34 * e, y * e, z * e); d.set(Math.sqrt(Math.max(0.01, L * L - (a.y - 0.03) ** 2 - dz * dz)), 0.03 - a.y, dz); G.position.copy(a); G.quaternion.setFromUnitVectors(ABAJO, d.normalize()); };
  }
  const tel = pon(new THREE.BoxGeometry(0.009, 0.15, 0.074), M(0x15171b, 0.35), G), pan = pon(new THREE.PlaneGeometry(0.066, 0.138), M(0xbfd6ff, 0.4, 0x9fc0ff), tel); pan.position.x = -0.0052; pan.rotation.y = -Math.PI / 2; pan.castShadow = false;
  const neg = M(0x1c1d21, 0.6), aro = pon(new THREE.TorusGeometry(0.108, 0.0085, 8, 30, Math.PI), neg, p.cabeza); aro.rotation.y = Math.PI / 2; aro.position.set(-0.012, 0.135, 0); for (const s of [-1, 1]) { const c = pon(new THREE.CylinderGeometry(0.036, 0.034, 0.03, 20), neg, p.cabeza); c.rotation.x = Math.PI / 2; c.position.set(-0.012, 0.125, s * 0.1); }
  return () => { brazo(0.27, 1.16, 0.09, V3(-0.25, -1, 0.3)); G.position.set(0.32 * e, 1.24 * e, 0.075 * e); G.rotation.z = -0.55; p.cabeza.rotation.z -= 0.42; };
}
function figPeaton(color, op) {
  const a = aspectoDe('peaton', op.modelo), e = a.talla;
  const grupo = new THREE.Group(), p = a.extra ? creaPersona(a, color, undefined, undefined, undefined, { agarra: true }) : creaPersona(a, color), lleva = a.extra ? llevaEnLaMano(a.extra, p, grupo, e) : null;
  p.cuerpo.scale.setScalar(e); grupo.add(p.cuerpo);
  const paso = hazPaso(4);
  let fase = 0;
  function ponRuedas(avance = 0, direccion = 0, vel) {
    const m = paso(avance, vel), corre = suave((m.v / e - 1.9) / 0.9), zanc = clamp(0.66 + 0.5 * m.v / e, 0.72, 2.5) * e * a.zancada;
    fase += m.ds / zanc * TAU;
    anda(p, fase, suave(m.v / 0.35), zanc / e, e, a.encorva, corre); if (lleva) lleva(fase);
  }
  ponRuedas(0, 0, 0);
  return figura('peaton', grupo, { ojo: ojoDe('peaton', e), ponRuedas, ponInterior: si => { p.cabeza.visible = !si; }, modelo: 'Peatón (' + a.nombre + ')', clave: a.clave });
}

// ---------- Bicicleta y ciclista ----------
// ra, fa: ejes trasero y delantero; bb: eje de pedalier; s: nudo del sillín; ht, hb: pipa de dirección (arriba y abajo);
// cadera: dónde va sentada la persona; punho: centro de un puño del manillar (z a un lado)
const BICI = { ra: [-0.5, 0.34], fa: [0.5, 0.34], bb: [-0.08, 0.28], s: [-0.235, 0.8], ht: [0.345, 0.84], hb: [0.385, 0.7], R: 0.34, biela: 0.17, incl: 0.278,
  cadera: [-0.25, 1.01], punho: [0.3, 0.988, 0.275], echado: 0.5 };
const COLBICI = [0x23262b, 0xa3231f, 0x1f4f8f, 0xd8d8d2, 0x2f6b46];
function geoRuedaFina(R, goma, radios) {      // rueda de bici o de patinete: eje en Z
  const P = new Pieza();
  P.toro(0x141416, AC.goma, [0, 0, 0], R - goma, goma, null, 8, 30);
  P.toro(0xb8bcc2, AC.metal, [0, 0, 0], R - goma * 2 - 0.006, 0.011, null, 6, 30);
  const rl = R - goma * 2 - 0.01;
  for (let i = 0; i < radios; i++) {
    const a = i / radios * TAU, b = a + 0.16, z = i % 2 ? 0.024 : -0.024;
    P.tubo(0xc9ccd1, AC.metal, [Math.cos(a) * 0.018, Math.sin(a) * 0.018, z], [Math.cos(b) * rl, Math.sin(b) * rl, 0], 0.0024, 4);
  }
  P.tubo(0x8d9197, AC.metal, [0, 0, -0.048], [0, 0, 0.048], 0.019, 10);
  for (const s of [-1, 1]) P.caja(0xff7a10, AC.plast, [s * rl * 0.62, 0, 0], [0.07, 0.022, 0.012], 0.004);      // catadióptricos: dejan ver que gira
  return P.cierra();
}
function geosBici(i) {
  return fig('bici:' + i, () => {
    const B = BICI, c = COLBICI[i % COLBICI.length], N = 0x17181b, P = new Pieza(), p3 = (q, z = 0) => [q[0], q[1], z];
    P.capsula(c, AC.laca, p3(B.bb), p3(B.s), 0.018); P.capsula(c, AC.laca, p3(B.s), p3(B.ht), 0.016); P.capsula(c, AC.laca, p3(B.bb), p3(B.hb), 0.021);
    P.capsula(c, AC.laca, p3(B.ht), p3(B.hb), 0.022);
    for (const s of [-1, 1]) { P.capsula(c, AC.laca, p3(B.bb, s * 0.03), p3(B.ra, s * 0.06), 0.011); P.capsula(c, AC.laca, p3(B.s, s * 0.012), p3(B.ra, s * 0.06), 0.009); }
    P.capsula(0x9a9da2, AC.metal, p3(B.s), [-0.252, 0.905, 0], 0.013);
    P.esfera(N, AC.cuero, [-0.262, 0.93, 0], [0.135, 0.028, 0.068]); P.esfera(N, AC.cuero, [-0.16, 0.928, 0], [0.07, 0.022, 0.03]);      // sillín
    P.tubo(c, AC.laca, p3(B.bb, -0.04), p3(B.bb, 0.04), 0.024, 10);
    P.tubo(0x9a9da2, AC.metal, p3(B.ra, 0.02), p3(B.ra, 0.05), 0.036, 12);                                                             // piñones
    for (const s of [-1, 1]) P.capsula(N, AC.hierro, [B.bb[0], B.bb[1] + s * 0.083, 0.05], [B.ra[0], B.ra[1] + s * 0.034, 0.046], 0.0045, 0.0045, 5);  // cadena
    P.capsula(N, AC.plast, [0.4, 0.78, 0], [0.435, 0.78, 0], 0.021);                                                                  // faro
    P.capsula(N, AC.plast, [-0.262, 0.865, 0], [-0.25, 0.865, 0], 0.016);                                                             // piloto
    // horquilla, potencia y manillar: giran con la dirección (se dibujan en su sitio y se llevan al eje de la pipa)
    const D = new Pieza();
    D.tubo(c, AC.laca, [0.392, 0.672, -0.058], [0.392, 0.672, 0.058], 0.014, 8);
    for (const s of [-1, 1]) D.capsula(c, AC.laca, [0.392, 0.672, s * 0.052], [B.fa[0], B.fa[1], s * 0.052], 0.012, 0.009);
    D.capsula(N, AC.hierro, p3(B.ht), [0.332, 0.9, 0], 0.014); D.capsula(N, AC.hierro, [0.332, 0.9, 0], [0.39, 0.965, 0], 0.013);
    D.tubo(0x9a9da2, AC.metal, [0.39, 0.965, -0.1], [0.39, 0.965, 0.1], 0.012, 8);
    for (const s of [-1, 1]) {
      D.capsula(0x9a9da2, AC.metal, [0.39, 0.965, s * 0.1], [0.305, 0.986, s * 0.24], 0.012);
      D.capsula(N, AC.goma, [0.31, 0.985, s * 0.235], [0.288, 0.99, s * 0.315], 0.017); D.capsula(0x3a3d42, AC.metal, [0.345, 0.972, s * 0.2], [0.352, 0.955, s * 0.3], 0.006, 0.005, 5);
    }
    const ejeM = new THREE.Matrix4().makeTranslation(B.hb[0], B.hb[1], 0).multiply(new THREE.Matrix4().makeRotationZ(B.incl)), inv = ejeM.clone().invert();
    // bielas, pedales y plato: giran alrededor del pedalier
    const K = new Pieza();
    K.tubo(N, AC.hierro, [0, 0, -0.068], [0, 0, 0.068], 0.012, 8);
    K.capsula(0x9a9da2, AC.metal, [0, 0, 0.064], [B.biela, 0, 0.078], 0.011, 0.009, 6); K.capsula(0x9a9da2, AC.metal, [0, 0, -0.064], [-B.biela, 0, -0.078], 0.011, 0.009, 6);
    K.tubo(N, AC.plast, [B.biela, 0, 0.082], [B.biela, 0, 0.17], 0.017, 8); K.tubo(N, AC.plast, [-B.biela, 0, -0.082], [-B.biela, 0, -0.17], 0.017, 8);
    K.tubo(0x9a9da2, AC.metal, [0, 0, 0.046], [0, 0, 0.051], 0.085, 20);
    return { cuadro: P.cierra(), direccion: D.cierra(inv), bielas: K.cierra(), rueda: fig('ruedaBici', () => geoRuedaFina(B.R, 0.017, 14)),
      ejeM, ejeDel: V3(B.fa[0], B.fa[1], 0).applyMatrix4(inv) };
  });
}
// Dos ruedas: grupo que se tumba, dirección que gira sobre el eje de la pipa y brazos que siguen al manillar
function montaDosRuedas(grupo, ejeM, incl) {
  const tumba = new THREE.Group(); tumba.name = 'tumba'; grupo.add(tumba);
  const eje = new THREE.Group(); eje.applyMatrix4(ejeM); tumba.add(eje);
  const giro = new THREE.Group(); giro.name = 'direccion'; eje.add(giro);
  return { tumba, giro };
}
// Lleva las manos a los puños del manillar. punho: [x, y, z a un lado], el centro de la empuñadura con la dirección recta; codo: hacia dónde lo saca; cae: lo
// que baja la mano respecto a la horizontal (rad). El hueco del puño cerrado queda en el eje de la empuñadura, con los nudillos delante y el pulgar por dentro;
// la muñeca sale de ahí, y el giro se reparte entre la muñeca y el antebrazo.
const _m1 = new THREE.Matrix4(), _qm = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _hx = V3(0, 0, 0), _hy = V3(0, 0, 0), _hz = V3(0, 0, 0), HUECO = [0.004, -0.074, 0.026];
function hazBrazos(p, ejeM, punho, codo, cae = 0.35, abre = 0.12) {
  const inv = ejeM.clone().invert(), loc = [-1, 1].map(s => V3(punho[0], punho[1], s * punho[2]).applyMatrix4(inv));
  let ult = 9;
  return dir => {
    if (Math.abs(dir - ult) < 0.004) return;
    ult = dir;
    [-1, 1].forEach((s, i) => {
      const e = s < 0 ? p.bI : p.bD;
      _hx.set(-Math.sin(abre), 0, -s * Math.cos(abre)).applyAxisAngle(EJE_Y, dir);      // de los nudillos del meñique al índice: hacia el centro del manillar
      _hy.set(-Math.cos(cae), Math.sin(cae), 0).applyAxisAngle(EJE_Y, dir); _hy.addScaledVector(_hx, -_hy.dot(_hx)).normalize(); _hz.crossVectors(_hx, _hy);
      _qm.setFromRotationMatrix(_m1.makeBasis(_hx, _hy, _hz));      // la mano, en coordenadas del vehículo
      const w = _f5.set(HUECO[0], HUECO[1], -s * HUECO[2]).applyQuaternion(_qm).negate().add(V3(0, 0, 0).copy(loc[i]).applyAxisAngle(EJE_Y, dir).applyMatrix4(ejeM));
      alcanza(e.brazo, e.ante, HOM.brazo, HOM.ante, alCuerpo(p.cuerpo, w), alCuerpo(p.cuerpo, V3(codo[0], codo[1], s * codo[2]), true));
      _qa.copy(p.cuerpo.quaternion).multiply(e.brazo.quaternion).multiply(e.ante.quaternion).invert().multiply(_qm);      // de la mano respecto al antebrazo
      let g = 2 * Math.atan2(_qa.y, _qa.w); if (g > Math.PI) g -= TAU; else if (g < -Math.PI) g += TAU; g *= 0.55;
      e.ante.quaternion.multiply(_q2.setFromAxisAngle(EJE_Y, g)); e.mano.quaternion.setFromAxisAngle(EJE_Y, -g).multiply(_qa);
    });
  };
}
function figCiclista(color, op) {
  unidades();
  const T = TIPOS_EXTRA.ciclista, B = BICI, a = aspectoDe('ciclista', op.modelo, 2), k = turno('bici', COLBICI.length), G = geosBici(k), m = matFig(color);
  const grupo = new THREE.Group(), { tumba, giro } = montaDosRuedas(grupo, G.ejeM);
  mallaFig(G.cuadro, m, tumba); mallaFig(G.direccion, m, giro);
  const rt = mallaFig(G.rueda, m, tumba, B.ra[0], B.ra[1], 0), rd = mallaFig(G.rueda, m, giro, G.ejeDel.x, G.ejeDel.y, 0), bielas = mallaFig(G.bielas, m, tumba, B.bb[0], B.bb[1], 0);
  const p = creaPersona(a, color, 'bici', undefined, undefined, { agarra: true, corto: k % 2 === 0 });
  p.cuerpo.position.set(B.cadera[0], B.cadera[1], 0); p.cuerpo.rotation.z = -B.echado; p.cabeza.rotation.z = B.echado * 0.75; tumba.add(p.cuerpo);
  const brazos = hazBrazos(p, G.ejeM, B.punho, [0, -0.8, 0.9], 0.45, 0.24);
  const L = hazLuces();
  L.lente(tumba, 'pos', 'posB', [0.447, 0.78, 0], [0.012, 0.022, 0.022], 0.5, [1, 0, 0]);
  L.lente(tumba, 'pos', 'roja', [-0.27, 0.865, 0], [0.012, 0.02, 0.02], 0.42, [-1, 0, 0]);
  const charco = sinRayo(new THREE.Mesh(U.suelo, matHaz('niebla'))); charco.position.set(4.2, 0.03, 0); charco.scale.set(7, 1, 3.6); charco.visible = false; charco.renderOrder = 1; grupo.add(quieta(charco));
  const paso = hazPaso(T.vmax * 1.6);
  let tumbado = 0;
  function ponRuedas(avance = 0, direccion = 0, vel) {
    const mv = paso(avance, vel), fc = avance / 5 * TAU;      // una vuelta de pedal cada 5 m
    giraRueda(rt, avance / B.R); giraRueda(rd, avance / B.R); bielas.rotation.z = -fc;
    for (const [pr, a0] of [[p.pD, 0], [p.pI, Math.PI]]) {     // cada tobillo, encima y algo detrás de su pedal
      const an = a0 - fc;
      piernaPlana(pr, B.cadera[0], B.cadera[1], B.bb[0] + B.biela * Math.cos(an) - 0.1, B.bb[1] + B.biela * Math.sin(an) + 0.095, -B.echado); planta(p, pr, -0.12 - 0.12 * Math.cos(an));
    }
    const d = clamp(direccion || 0, -0.45, 0.45); giro.rotation.y = d; brazos(d);
    tumbado += (tumbaDe(direccion, mv.v, T.L) - tumbado) * Math.min(1, mv.dt * 6); tumba.rotation.x = -tumbado;
  }
  function ponLuces(e = {}) { const on = hayAlumbrado(e); L.enciende('pos', on); charco.visible = on; }
  ponRuedas(0, 0, 0); ponLuces({});
  return figura('ciclista', grupo, { ojo: ojoDe('ciclista'), ponRuedas, ponLuces, ponInterior: si => { p.cabeza.visible = !si; }, modelo: 'Ciclista (' + a.nombre + ')', clave: a.clave + ':' + k });
}

// ---------- Patinete eléctrico ----------
const PATIN = { R: 0.11, xr: 0.44, cuello: [0.4, 0.2], punho: [0.32, 1.07, 0.2], incl: 0.093, cadera: [-0.02, 1.02], echado: 0.08 };
function geosPatinete() {
  return fig('patinete', () => {
    const Q = PATIN, N = 0x1a1b1e, G = 0x3a3d42, P = new Pieza();
    P.caja(N, AC.plast, [-0.03, 0.118, 0], [0.64, 0.05, 0.16], 0.022, null, 5);                         // tabla
    P.caja(0x0e0f10, AC.goma, [-0.03, 0.1445, 0], [0.56, 0.004, 0.13], 0.002);                           // lija
    P.capsula(N, AC.plast, [0.27, 0.125, 0], [0.395, 0.215, 0], 0.03, 0.027);                            // cuello de la tabla
    P.casquete(N, AC.plast, [-Q.xr, Q.R, 0], [Q.R + 0.03, Q.R + 0.03, 0.04], 0.75, Math.PI * 0.36);      // guardabarros trasero
    for (const s of [-1, 1]) P.capsula(G, AC.hierro, [-0.3, 0.115, s * 0.05], [-Q.xr, Q.R, s * 0.045], 0.012);
    const D = new Pieza();
    D.capsula(G, AC.hierro, [0.398, 0.22, 0], [0.322, 1.04, 0], 0.022, 0.019);                           // mástil
    for (const s of [-1, 1]) D.capsula(G, AC.hierro, [0.402, 0.2, s * 0.045], [Q.xr, Q.R, s * 0.045], 0.012);
    D.casquete(N, AC.plast, [Q.xr, Q.R, 0], [Q.R + 0.03, Q.R + 0.03, 0.04], -0.2, Math.PI * 0.3);        // guardabarros delantero
    D.tubo(G, AC.hierro, [0.32, 1.07, -0.14], [0.32, 1.07, 0.14], 0.013, 8);
    for (const s of [-1, 1]) D.capsula(N, AC.goma, [0.32, 1.07, s * 0.14], [0.32, 1.07, s * 0.25], 0.017);
    D.caja(N, AC.plast, [0.325, 1.085, 0], [0.05, 0.02, 0.07], 0.008);                                   // pantalla
    const ejeM = new THREE.Matrix4().makeTranslation(Q.cuello[0], Q.cuello[1], 0).multiply(new THREE.Matrix4().makeRotationZ(Q.incl)), inv = ejeM.clone().invert();
    const R = new Pieza();
    R.toro(0x141416, AC.goma, [0, 0, 0], Q.R - 0.03, 0.03, null, 8, 22);
    R.tubo(G, AC.hierro, [0, 0, -0.022], [0, 0, 0.022], Q.R - 0.045, 16);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; for (const s of [-1, 1]) R.esfera(0xb8bcc2, AC.metal, [Math.cos(a) * 0.04, Math.sin(a) * 0.04, s * 0.022], [0.012, 0.012, 0.004]); }
    return { tabla: P.cierra(), direccion: D.cierra(inv), rueda: R.cierra(), ejeM, ejeDel: V3(Q.xr, Q.R, 0).applyMatrix4(inv) };
  });
}
function figPatinete(color, op) {
  unidades();
  // modelo 'adulto4+adulto1': dos personas en un patinete (que no se puede), y sin casco ninguna de las dos
  const dos = String(op.modelo || '').split('+'), va2 = dos.length > 1;
  const T = TIPOS_EXTRA.patinete, Q = va2 ? { ...PATIN, cadera: [0.06, 1.02] } : PATIN, a = aspectoDe('patinete', va2 ? dos[0] : op.modelo, 4), G = geosPatinete(), m = matFig(color);
  const grupo = new THREE.Group(), { tumba, giro } = montaDosRuedas(grupo, G.ejeM);
  mallaFig(G.tabla, m, tumba); mallaFig(G.direccion, m, giro);
  const rt = mallaFig(G.rueda, m, tumba, -Q.xr, Q.R, 0), rd = mallaFig(G.rueda, m, giro, G.ejeDel.x, G.ejeDel.y, 0);
  const p = creaPersona(a, color, va2 ? undefined : 'bici', undefined, undefined, { agarra: true });
  p.cuerpo.position.set(Q.cadera[0], Q.cadera[1], 0); p.cuerpo.rotation.z = -Q.echado; p.cabeza.rotation.z = Q.echado * 0.6;
  posa(p, 'pierna', s => (s < 0 ? [0.1, 0.228, -0.02] : [-0.15, 0.228, 0.025]), () => [1, 0, 0]);      // un pie delante del otro, sobre la tabla
  tumba.add(p.cuerpo);
  if (va2) {      // quien va detrás: de pie en la punta de la tabla y cogido a la cintura del que conduce
    const o = creaPersona(aspectoDe('patinete', dos[1], 2), 0x4a5568); o.cuerpo.name = 'acompanante'; o.cuerpo.position.set(-0.25, 1.02, 0); o.cuerpo.rotation.z = -0.05;
    posa(o, 'pierna', s => (s < 0 ? [-0.22, 0.228, -0.04] : [-0.33, 0.228, 0.045]), () => [1, 0, 0]); posa(o, 'brazo', s => [0.02, 1.2, s * 0.19], s => [-0.4, -0.5, s * 0.8]); tumba.add(o.cuerpo);
  }
  const brazos = hazBrazos(p, G.ejeM, Q.punho, [-0.1, -0.9, 0.75], 0.1, 0.05);
  const L = hazLuces();
  L.lente(giro, 'pos', 'posB', [...V3(0.352, 0.86, 0).applyMatrix4(G.ejeM.clone().invert()).toArray()], [0.012, 0.02, 0.02], 0.5, [1, 0, 0]);
  L.lente(tumba, 'pos', 'roja', [-0.572, 0.19, 0], [0.012, 0.016, 0.03], 0.38, [-1, 0, 0]);
  L.lente(tumba, 'freno', 'freno', [-0.574, 0.215, 0], [0.012, 0.012, 0.03], 0.6, [-1, 0, 0]);
  const charco = sinRayo(new THREE.Mesh(U.suelo, matHaz('niebla'))); charco.position.set(3.6, 0.03, 0); charco.scale.set(6, 1, 3.2); charco.visible = false; charco.renderOrder = 1; grupo.add(quieta(charco));
  const paso = hazPaso(T.vmax * 1.6);
  let tumbado = 0;
  function ponRuedas(avance = 0, direccion = 0, vel) {
    const mv = paso(avance, vel);
    giraRueda(rt, avance / Q.R); giraRueda(rd, avance / Q.R);
    const d = clamp(direccion || 0, -0.4, 0.4); giro.rotation.y = d; brazos(d);
    tumbado += (tumbaDe(direccion, mv.v, T.L) * 0.7 - tumbado) * Math.min(1, mv.dt * 6); tumba.rotation.x = -tumbado;
  }
  function ponLuces(e = {}) { const on = hayAlumbrado(e); L.enciende('pos', on); L.enciende('freno', !!e.freno); charco.visible = on; }
  ponRuedas(0, 0, 0); ponLuces({});
  return figura('patinete', grupo, { ojo: ojoDe('patinete'), ponRuedas, ponLuces, ponInterior: si => { p.cabeza.visible = !si; }, modelo: 'Patinete eléctrico (' + a.nombre + ')', clave: a.clave });
}

// ---------- Moto ----------
const MOTO = { fa: [0.72, 0.3], ra: [-0.7, 0.31], Rd: 0.3, Rt: 0.31, pipa: [0.44, 0.9], incl: 0.436, cadera: [-0.2, 0.88], echado: 0.44, punho: [0.42, 1, 0.31] };
function geoRuedaMoto(R, t) {      // t: radio de la goma (media anchura)
  const P = new Pieza(), rl = R - 2 * t + 0.012;
  P.toro(0x121214, AC.goma, [0, 0, 0], R - t, t, null, 10, 30);
  P.toro(0x25272b, AC.hierro, [0, 0, 0], rl, 0.02, null, 6, 30);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; P.capsula(0x25272b, AC.hierro, [Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0], [Math.cos(a + 0.25) * rl, Math.sin(a + 0.25) * rl, 0], 0.02, 0.014, 6); }
  P.tubo(0x3a3d42, AC.hierro, [0, 0, -0.06], [0, 0, 0.06], 0.045, 12);
  for (const s of [-1, 1]) P.tubo(0xb8bcc2, AC.metal, [0, 0, s * 0.05], [0, 0, s * 0.054], rl * 0.72, 20);      // discos de freno
  return P.cierra();
}
function geosMoto() {
  return fig('moto', () => {
    const M = MOTO, N = 0x16171a, H = 0x2a2c30, A = 0x9a9da2, P = new Pieza();
    // depósito, colín y tapas, del color de la moto
    const col = (g, c, ac) => P.pon(g, null, c, ac);
    col(piel(campo([cap([0.3, 0.88, -0.05], [0.3, 0.88, 0.05], 0.105, 0.105, 0.08), cap([0.08, 0.885, -0.035], [0.08, 0.885, 0.035], 0.1, 0.1, 0.12), cap([-0.1, 0.83, 0], [-0.02, 0.85, 0], 0.075, 0.09, 0.08), eli([0.3, 0.83, 0], [0.16, 0.09, 0.165], 0.06),
      ...[-1, 1].map(s => ({ ...eli([-0.05, 0.82, s * 0.2], [0.21, 0.13, 0.085], 0.05), resta: true }))], (d, x, y) => plano(d, 0.765 + Math.max(0, x - 0.1) * 0.12 - y, 0.02)), [-0.22, 0.74, -0.2, 0.5, 1.02, 0.2], 0.026), BL, AC.lacaT);
    P.tubo(A, AC.metal, [0.2, 0.978, 0], [0.206, 0.993, 0], 0.042, 16);                                  // tapón del depósito
    col(piel(campo([cap([-0.4, 0.8, 0], [-0.82, 0.915, 0], 0.06, 0.031, 0.05, [1, 1, 2])], (d, x, y) => plano(d, y - 0.892 - (x + 0.6) * -0.2, 0.02)), [-0.87, 0.73, -0.14, -0.35, 0.97, 0.14], 0.026), BL, AC.lacaT);      // colín
    for (const s of [-1, 1]) col(piel(campo([cap([-0.33, 0.72, s * 0.118], [-0.1, 0.66, s * 0.132], 0.055, 0.085, 0.03, [1, 1, 0.42]), cap([-0.1, 0.66, s * 0.132], [-0.02, 0.73, s * 0.125], 0.08, 0.04, 0.05, [1, 1, 0.42])]), [-0.42, 0.55, s * 0.13 - 0.05, 0.06, 0.8, s * 0.13 + 0.05], 0.026), BL, AC.lacaT);      // tapas laterales
    // asiento, con su escalón
    col(piel(campo([cap([-0.13, 0.845, 0], [-0.4, 0.84, 0], 0.036, 0.052, 0.05, [1, 1, 2.5]), cap([-0.45, 0.885, 0], [-0.7, 0.915, 0], 0.04, 0.027, 0.05, [1, 1, 2.5])]), [-0.76, 0.76, -0.18, -0.04, 0.96, 0.18], 0.027), N, AC.cuero);
    // motor, radiador, bastidor, basculante, cadena y escape
    P.caja(0x33363b, AC.hierro, [0.02, 0.41, 0], [0.4, 0.2, 0.27], 0.07, null, 5); P.caja(0x24262a, AC.hierro, [0.0, 0.29, 0], [0.3, 0.08, 0.2], 0.03);
    for (let i = 0; i < 6; i++) { const t = i / 5, g = [0, 0, -0.4]; P.caja(i === 5 ? 0x8b8e93 : 0x4a4d52, AC.hierro, [0.12 + t * 0.085, 0.53 + t * 0.2, 0], [0.23, 0.017, 0.27 - t * 0.02], 0.006, g); }      // cilindro con sus aletas
    P.caja(0x2a2c30, AC.hierro, [0.16, 0.63, 0], [0.17, 0.25, 0.21], 0.03, [0, 0, -0.4]);
    for (const s of [-1, 1]) { P.tubo(0x4a4d52, AC.hierro, [0.03, 0.42, s * 0.12], [0.03, 0.42, s * 0.168], 0.105, 22); P.tubo(0x8b8e93, AC.metal, [0.03, 0.42, s * 0.166], [0.03, 0.42, s * 0.174], 0.07, 20); P.tubo(0x4a4d52, AC.hierro, [-0.13, 0.45, s * 0.12], [-0.13, 0.45, s * 0.155], 0.06, 16); }
    P.caja(0x0e0f10, AC.plast, [0.37, 0.6, 0], [0.04, 0.27, 0.3], 0.012, [0, 0, 0.25]);
    for (const s of [-1, 1]) {
      P.capsula(H, AC.hierro, [0.44, 0.88, s * 0.07], [-0.1, 0.52, s * 0.13], 0.021);
      P.capsula(H, AC.hierro, [-0.1, 0.7, s * 0.1], [-0.72, 0.86, s * 0.06], 0.014);
      P.capsula(A, AC.metal, [-0.12, 0.42, s * 0.105], [M.ra[0], M.ra[1], s * 0.115], 0.03, 0.023);
      P.tubo(N, AC.hierro, [-0.13, 0.36, s * 0.13], [-0.13, 0.36, s * 0.25], 0.012, 6);      // estriberas
    }
    for (const s of [-1, 1]) P.capsula(N, AC.hierro, [-0.1, 0.44 + s * 0.04, -0.14], [M.ra[0], M.ra[1] + s * 0.05, -0.14], 0.007, 0.007, 5);
    P.capsula(A, AC.cromo, [0.22, 0.5, 0.1], [0.06, 0.3, 0.13], 0.023); P.capsula(A, AC.cromo, [0.06, 0.3, 0.13], [-0.15, 0.34, 0.17], 0.023);
    P.capsula(0x3a3d42, AC.cromo, [-0.15, 0.34, 0.175], [-0.64, 0.5, 0.195], 0.048, 0.06);
    // guardabarros trasero, portamatrículas y matrícula
    P.capsula(N, AC.plast, [-0.76, 0.86, 0], [-0.94, 0.63, 0], 0.03, 0.02, 8, 2.2);
    P.caja(PLACA, AC.plast, [-0.955, 0.6, 0], [0.012, 0.15, 0.2], 0.004, [0, 0, 0.25]);
    // lo que gira con la dirección: horquilla, guardabarros, faro, cuadro de relojes, manillar y retrovisores
    const D = new Pieza();
    for (const s of [-1, 1]) {
      D.capsula(0xc9ccd1, AC.cromo, [0.44, 0.93, s * 0.095], [0.59, 0.6, s * 0.095], 0.022);
      D.capsula(H, AC.hierro, [0.585, 0.61, s * 0.095], [M.fa[0], M.fa[1], s * 0.095], 0.03, 0.028);
      D.capsula(H, AC.hierro, [0.44, 0.92, s * 0.06], [0.42, 1, s * 0.06], 0.014);
      D.capsula(N, AC.goma, [0.42, 1, s * 0.26], [0.42, 1, s * 0.37], 0.019);
      D.capsula(N, AC.hierro, [0.42, 1, s * 0.25], [0.45, 1.14, s * 0.39], 0.006);
      D.pon(geoCajaRed(0.022, 0.092, 0.142, 0.01, 3), matrizDe([0.4655, 1.16, s * 0.41]), N, AC.plast);
      D.capsula(N, AC.plast, [0.6, 0.86, s * 0.1], [0.6, 0.86, s * 0.165], 0.008);      // patillas de los intermitentes
    }
    D.tubo(H, AC.hierro, [0.44, 0.92, -0.11], [0.44, 0.92, 0.11], 0.02, 8); D.tubo(H, AC.hierro, [0.5, 0.78, -0.11], [0.5, 0.78, 0.11], 0.02, 8);      // tijas
    D.tubo(H, AC.hierro, [0.42, 1, -0.3], [0.42, 1, 0.3], 0.013, 8);
    D.esfera(N, AC.plast, [0.6, 0.9, 0], [0.095, 0.1, 0.1], null, true); D.toro(0xb8bcc2, AC.cromo, [0.655, 0.9, 0], 0.085, 0.009, [0, Math.PI / 2, 0], 6, 26); D.esfera(N, AC.plast, [0.5, 1.005, 0], [0.055, 0.035, 0.085]);
    D.pon(new THREE.TorusGeometry(M.Rd + 0.03, 0.062, 6, 14, 1.9), matrizDe([M.fa[0], M.fa[1], 0], [1, 1, 1.05], [0, 0, 0.62]), BL, AC.lacaT);      // guardabarros
    const ejeM = new THREE.Matrix4().makeTranslation(M.pipa[0], M.pipa[1], 0).multiply(new THREE.Matrix4().makeRotationZ(M.incl)), inv = ejeM.clone().invert();
    return { chasis: P.cierra(), direccion: D.cierra(inv), rd: geoRuedaMoto(M.Rd, 0.06), rt: geoRuedaMoto(M.Rt, 0.085), ejeM, inv, ejeDel: V3(M.fa[0], M.fa[1], 0).applyMatrix4(inv) };
  });
}
function figMoto(color, op) {
  unidades();
  const T = TIPOS_EXTRA.moto, V = VISION_EXTRA.moto, M = MOTO, a = aspectoDe('moto', op.modelo, 1), G = geosMoto(), m = matFig(color);
  const grupo = new THREE.Group(), { tumba, giro } = montaDosRuedas(grupo, G.ejeM);
  mallaFig(G.chasis, m, tumba); mallaFig(G.direccion, m, giro);
  const rt = mallaFig(G.rt, m, tumba, M.ra[0], M.ra[1], 0), rd = mallaFig(G.rd, m, giro, G.ejeDel.x, G.ejeDel.y, 0);
  // motorista: de cuero negro, con guantes y casco integral del color de la moto
  const p = creaPersona({ ...a, clave: a.clave + 'm', pant: 0x1a1b1e, zap: 0x121214 }, color, 'moto', 0x1d1e21, 0x121214, { agarra: true, botas: 0x131315, cuero: true });
  p.cuerpo.position.set(M.cadera[0], M.cadera[1], 0); p.cuerpo.rotation.z = -M.echado; p.cabeza.rotation.z = M.echado * 0.7;
  posa(p, 'pierna', s => [-0.15, 0.46, s * 0.21], s => [1, 0.2, s * 0.15]);
  tumba.add(p.cuerpo);
  const brazos = hazBrazos(p, G.ejeM, M.punho, [0, -0.5, 1], 0.2, 0.05);
  // retrovisores: el cristal mira hacia atrás aunque la dirección vaya echada
  const espejos = {}, enGiro = (x, y, z) => V3(x, y, z).applyMatrix4(G.inv);
  for (const e of V.espejos) {
    const s = e.n === 'izq' ? -1 : 1, c = new THREE.Mesh(U.plano, matEspejo());
    c.position.copy(enGiro(e.pos[0] + 0.002, e.alto, s * Math.abs(e.pos[1]))); c.quaternion.setFromAxisAngle(V3(0, 0, 1), -M.incl).multiply(new THREE.Quaternion().setFromAxisAngle(EJE_Y, -Math.PI / 2));
    c.scale.set(0.125, 0.075, 1); c.name = 'espejo:' + e.n; giro.add(quieta(c)); espejos[e.n] = c;
  }
  // luces: faro (cruce y carretera), posición, freno e intermitentes. La de cruce va siempre encendida, como manda la norma.
  const L = hazLuces(), siempre = op.cruceSiempre !== false, del = [1, 0, 0], tras = [-1, 0, 0], lg = (x, y, z) => enGiro(x, y, z).toArray();
  L.lente(giro, 'cruce', 'faro', lg(0.685, 0.925, 0), [0.025, 0.04, 0.07], 0.9, del);
  L.lente(giro, 'carretera', 'faro', lg(0.69, 0.87, 0), [0.025, 0.032, 0.06], 1.3, del);
  L.lente(giro, 'pos', 'posB', lg(0.675, 0.975, 0), [0.02, 0.012, 0.05], 0.3, del);
  L.lente(tumba, 'pos', 'roja', [-0.845, 0.91, 0], [0.014, 0.016, 0.05], 0.4, tras);
  L.lente(tumba, 'freno', 'freno', [-0.85, 0.885, 0], [0.014, 0.02, 0.06], 0.9, tras);
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'intIzq' : 'intDer';
    L.lente(giro, k, 'ambar', lg(0.6, 0.86, s * 0.18), [0.028, 0.02, 0.028], 0.5, [0.7, 0, s * 0.7]);
    L.lente(tumba, k, 'ambar', [-0.8, 0.8, s * 0.14], [0.028, 0.02, 0.028], 0.5, [-0.7, 0, s * 0.7]);
  }
  const faros = hazFaros(grupo, 0.72, 0.9, [0], 0.6);
  const paso = hazPaso(T.vmax * 1.5);
  let tumbado = 0;
  function ponRuedas(avance = 0, direccion = 0, vel) {
    const mv = paso(avance, vel);
    giraRueda(rt, avance / M.Rt); giraRueda(rd, avance / M.Rd);
    const d = clamp(direccion || 0, -0.35, 0.35); giro.rotation.y = d; brazos(d);
    tumbado += (tumbaDe(direccion, mv.v, T.L) - tumbado) * Math.min(1, mv.dt * 6); tumba.rotation.x = -tumbado;
  }
  function ponLuces(e = {}) {
    const cruce = !!e.cruce, carr = !!e.carretera;
    L.enciende('cruce', cruce || siempre); L.enciende('carretera', carr); L.enciende('pos', siempre || hayAlumbrado(e));
    L.enciende('freno', !!e.freno); L.enciende('intIzq', !!e.intIzq); L.enciende('intDer', !!e.intDer);
    faros(cruce, carr);
  }
  ponRuedas(0, 0, 0); ponLuces({});
  return figura('moto', grupo, { ojo: ojoDe('moto'), espejos, ponRuedas, ponLuces, ponInterior: si => { p.cabeza.visible = !si; }, modelo: 'Motocicleta', clave: a.clave });
}

// ---------- Cuadrúpedos: caballo (con su jinete), oveja y ciervo ----------
// Cada animal es una sola piel esculpida, con huesos: 0 tronco, 1 cuello y cabeza, y dos por pata. El cuerpo se saca con celdas grandes
// y la cabeza y las patas, más finas; como todas salen del mismo volumen, casan sin costura.
// Patas: articulación (x, y, z), tramos la y lb, ángulos en reposo r1 y r2, momento del tranco (des: 0…1) y lo que recoge el tramo de
// abajo al adelantarse (flex).
function hazPatas(K, P, fx, fz) {
  const l = [];
  for (const s of [-1, 1]) {
    l.push({ x: K.dx, y: altoPata(K.dla, K.dlb), z: s * K.dz, la: K.dla, lb: K.dlb, r1: 0, r2: 0, des: s < 0 ? P.di : P.dd, flex: fx });
    l.push({ x: K.tx, y: altoPata(K.tla, K.tlb, K.tr1, K.tr2), z: s * K.tz, la: K.tla, lb: K.tlb, r1: K.tr1, r2: K.tr2, des: s < 0 ? P.ti : P.td, flex: fz });
  }
  return l;
}
// Puntos de una pata en reposo: hombro o cadera, rodilla y suelo
const puntosPata = q => { const k = [q.x + q.la * Math.sin(q.r1), q.y - q.la * Math.cos(q.r1), q.z], a = q.r1 + q.r2; return { a: [q.x, q.y, q.z], k, p: [k[0] + q.lb * Math.sin(a), k[1] - q.lb * Math.cos(a), q.z] }; };
const huesosReposo = (K, patas) => {
  const l = [new THREE.Matrix4(), tras(K.cuello[0], K.cuello[1], 0)];
  for (const q of patas) { const a = tras(q.x, q.y, q.z).multiply(new THREE.Matrix4().makeRotationZ(q.r1)); l.push(a, a.clone().multiply(tras(0, -q.la, 0)).multiply(new THREE.Matrix4().makeRotationZ(q.r2))); }
  return l;
};
function pesosAnimal(K, patas, e) {
  const [cx, cy] = K.cuello;
  return (x, y, z) => {
    const l = []; let r = 1; const c = entre(-0.02 * e, 0.26 * e, (x - cx) * 0.66 + (y - cy) * 0.75); if (c > 0) { l.push([1, c]); r -= c; }
    patas.forEach((q, i) => {
      const s = Math.sign(q.z), ab = entre(q.y + 0.16 * e, q.y - 0.12 * e, y), w = r * ab * entre(0.4 * e, 0.17 * e, Math.abs(x - q.x)) * entre(-0.03 * e, 0.05 * e, s * z); if (w <= 0) return;
      const yk = q.y - q.la * Math.cos(q.r1), b = entre(yk + 0.055 * e, yk - 0.055 * e, y); l.push([2 + i * 2, w * (1 - b)], [3 + i * 2, w * b]); r -= w;
    });
    l.push([0, Math.max(0, r)]); return l;
  };
}
function montaAnimal(G, color, raiz, K, patas) {
  const cuerpo = hueso(raiz, 0, 0, 0), cuello = hueso(raiz, K.cuello[0], K.cuello[1], 0), huesos = [cuerpo, cuello], P = patas.map(q => {
    const arriba = hueso(raiz, q.x, q.y, q.z), abajo = hueso(arriba, 0, -q.la, 0); huesos.push(arriba, abajo); arriba.rotation.z = q.r1; abajo.rotation.z = q.r2;
    return { ...q, arriba, abajo, px: q.la * Math.sin(q.r1) + q.lb * Math.sin(q.r1 + q.r2) };
  });
  mallaHuesos(G.geo, matFig(color, true), raiz, huesos, G.inv, G.radio, G.centro, G.semi);
  return { raiz, cuello, patas: P };
}
function cierraAnimal(K, patas, e, partes) {
  const R = huesosReposo(K, patas), w = pesosAnimal(K, patas, e), geo = geoHuesos(partes(R).map(p => ({ ...p, pesos: p.pesos ?? w }))), b = geo.boundingBox, c = b.getCenter(V3(0, 0, 0)), s = b.getSize(V3(0, 0, 0)).multiplyScalar(0.5);
  return { geo, inv: R.map(m => m.clone().invert()), centro: [c.x, c.y, c.z], radio: s.length() * 1.15, semi: [s.x, s.y, s.z] };
}
// Como las personas: cada pata que apoya va clavada al suelo y las demás pasan por el aire. Z: lo que avanza en una vuelta (sin escalar).
function andaCuatro(q, f, A, Z, galopa = 0) {
  const L0 = Math.min(...q.patas.map(p => p.y)), duty = Math.min(0.62, 0.92 * L0 / Z), D = duty * Z, medio = D / 2;
  let baja = 0; for (const pt of q.patas) { const m = medio * 0.78 - Math.abs(pt.px), L = (pt.la + pt.lb) * 0.997; baja = Math.max(baja, pt.y - Math.sqrt(Math.max(0.01, L * L - m * m))); }
  baja = Math.max(0, baja) * A; q.raiz.position.y = -baja + A * L0 * (0.012 * (1 - galopa) * Math.sin(2 * f) + 0.09 * galopa * (0.5 + 0.5 * Math.sin(f + 2.6)));
  for (const pt of q.patas) {
    const del = pt.x > 0, u = (((f / TAU + pt.des + galopa * ((del ? (pt.z < 0 ? 0.42 : 0.52) : (pt.z < 0 ? 0 : 0.9)) - pt.des)) % 1) + 1) % 1; let x, alza = 0;
    if (u < duty) x = medio - D * u / duty; else { const w = (u - duty) / (1 - duty); x = -medio + D * suave(w); alza = Math.sin(Math.PI * w) ** 1.3 * pt.y * (del ? 0.17 : 0.13) * (1 + 0.6 * (0.62 - duty)); }
    x *= A; const paleta = x * 0.22, tx = pt.px + x - paleta; let r1, r2, canto = 0;      // la paletilla y la cadera también dan algo de recorrido
    for (let i = 0; i < 2; i++) {      // la segunda vez, contando con que el casco gira con la caña y su canto baja
      const ty = alza * A + canto - pt.y - q.raiz.position.y, d = clamp(Math.hypot(tx, ty), Math.abs(pt.la - pt.lb) + 0.01, (pt.la + pt.lb) * 0.9995), psi = Math.atan2(tx, -ty), al = Math.acos(clamp((pt.la ** 2 + d * d - pt.lb ** 2) / (2 * pt.la * d), -1, 1)), be = Math.PI - Math.acos(clamp((pt.la ** 2 + pt.lb ** 2 - d * d) / (2 * pt.la * pt.lb), -1, 1));
      r1 = del ? psi + al : psi - al; r2 = del ? -be : be; canto = (Math.abs(Math.sin(r1 + r2)) - Math.abs(Math.sin(pt.r1 + pt.r2))) * 0.05 * pt.y;      // la rodilla de delante dobla hacia atrás; el corvejón, siempre hacia delante
    }
    pt.arriba.position.x = pt.x + paleta; pt.arriba.rotation.z = r1; pt.abajo.rotation.z = r2;
  }
  if (q.cuello) q.cuello.rotation.z = A * q.cabeceo * Math.sin(2 * f + 0.6);
}
// Altura de la articulación para que la pata, en reposo, apoye en el suelo
const altoPata = (la, lb, r1 = 0, r2 = 0) => la * Math.cos(r1) + lb * Math.cos(r1 + r2);
const PASO4 = { ti: 0, di: 0.25, td: 0.5, dd: 0.75 }, TROTE = { ti: 0, dd: 0, td: 0.5, di: 0.5 };      // pata trasera/delantera, izquierda/derecha
const mechas = (f, a) => (d, x, y, z) => d + a * Math.sin(z * f * 1.3 + x * f + Math.sin(y * f * 0.22) * 1.4);

const CAPAS = {
  castano: { nombre: 'castaño', pelo: 0x5b3620, crin: 0x17120f, pata: 0x1d1714 }, alazan: { nombre: 'alazán', pelo: 0x8a4f28, crin: 0x9a6a3a, pata: 0x8a4f28 },
  tordo: { nombre: 'tordo', pelo: 0x8f8c86, crin: 0xb5b1a8, pata: 0x55524d }, negro: { nombre: 'negro', pelo: 0x211c1a, crin: 0x0f0d0c, pata: 0x211c1a },
};
const CABALLO = { dx: 0.47, dz: 0.13, dla: 0.5, dlb: 0.5, tx: -0.5, tz: 0.135, tla: 0.55, tlb: 0.52, tr1: -0.28, tr2: 0.36, cuello: [0.55, 1.38], cadera: [-0.03, 1.6] };
const mezclaRgb = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => v + (b[i] - v) * t); };
// Un mechón: cinta de sección triangular que sigue la curva pts y acaba en punta. fuera: hacia dónde da el lomo del mechón.
function mechon(C, pts, ancho, fuera, color, ac, n = 5) {
  const cu = new THREE.CatmullRomCurve3(pts), pos = [], nor = [], ix = [], T = V3(0, 0, 0), L = V3(0, 0, 0), O = V3(0, 0, 0), p = V3(0, 0, 0), q = V3(0, 0, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = ancho * (0.6 + 0.4 * Math.min(1, t * 3)) * (1 - 0.88 * Math.max(0, (t - 0.45) / 0.55) ** 1.4) * 0.5; cu.getPoint(t, p); cu.getTangent(t, T); L.crossVectors(T, fuera).normalize(); O.crossVectors(L, T).normalize();
    for (const [a, b, c] of [[-1, 0, 0.55], [1, 0, 0.55], [0, 0.62, 1]]) { pos.push(p.x + L.x * a * w + O.x * b * w, p.y + L.y * a * w + O.y * b * w, p.z + L.z * a * w + O.z * b * w); q.copy(L).multiplyScalar(a * 0.8).addScaledVector(O, c).normalize(); nor.push(q.x, q.y, q.z); }
    if (i) { const o = (i - 1) * 3; for (const [a, b] of [[0, 2], [2, 1], [1, 0]]) ix.push(o + a, o + 3 + a, o + b, o + b, o + 3 + a, o + 3 + b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const A = V3(...pos.slice(0, 3)), B = V3(...pos.slice(9, 12)), D = V3(...pos.slice(6, 9)), N = B.clone().sub(A).cross(D.clone().sub(A)), M = V3(nor[0] + nor[6], nor[1] + nor[7], nor[2] + nor[8]);
  if (N.dot(M) < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  g.setIndex(ix); return C.pon(g, null, color, ac);
}
function geosCaballo(clave) {
  return fig('caballo:' + clave, () => {
    const c = CAPAS[clave], K = CABALLO, pe = AC.pelo, patas = hazPatas(K, PASO4, 0.95, 0.75);
    return cierraAnimal(K, patas, 1, R => {
      const F = [cap([-0.34, 1.215, 0], [0.3, 1.2, 0], 0.275, 0.3, 0.1, [1, 1, 0.86]), eli([0.5, 1.2, 0], [0.24, 0.28, 0.2], 0.14), eli([-0.55, 1.29, 0], [0.31, 0.235, 0.235], 0.12), cap([0.12, 1.44, 0], [0.42, 1.47, 0], 0.05, 0.085, 0.14),
        cap([0.5, 1.3, 0], [0.98, 1.83, 0], 0.2, 0.108, 0.16, [1, 1, 0.62]), cap([0.62, 1.55, 0], [0.98, 1.93, 0], 0.085, 0.06, 0.08, [1, 1, 0.6])];
      for (const s of [-1, 1]) F.push(eli([0.42, 1.14, s * 0.115], [0.14, 0.28, 0.095], 0.1, -0.35), eli([-0.52, 1.1, s * 0.125], [0.21, 0.29, 0.1], 0.1, 0.12));
      for (const q of patas) {
        const { k, p } = puntosPata(q), z = q.z;
        if (q.x > 0) F.push(cap([q.x + 0.01, 1.05, z], [k[0], k[1] + 0.03, z], 0.09, 0.043, 0.07), eli([q.x + 0.02, 0.85, z], [0.066, 0.14, 0.056], 0.05), eli([k[0] + 0.006, k[1], z], [0.049, 0.062, 0.046], 0.03));
        else F.push(cap([q.x + 0.01, 1.05, z], [k[0] + 0.01, k[1] + 0.05, z], 0.125, 0.046, 0.08, [1, 1, 0.8]), eli([q.x - 0.03, 0.84, z], [0.105, 0.16, 0.062], 0.06, 0.2), cap([k[0] - 0.045, k[1] + 0.055, z], [k[0] + 0.012, k[1] - 0.05, z], 0.03, 0.043, 0.035));
        F.push(cap([k[0] + 0.004, k[1], z], [p[0], 0.17, z], 0.0385, 0.0325, 0.03, [1.15, 1, 0.95]), eli([p[0] - 0.004, 0.155, z], [0.044, 0.044, 0.04], 0.025), cap([p[0], 0.15, z], [p[0] + 0.035, 0.07, z], 0.033, 0.04, 0.02));
      }
      const X = (x, y, z) => [K.cuello[0] + x, K.cuello[1] + y, z];      // puntos dados desde el arranque del cuello
      F.push(cap(X(0.43, 0.5, 0), X(0.72, 0.17, 0), 0.098, 0.052, 0.07, [1, 1, 0.8]), eli(X(0.44, 0.44, 0), [0.1, 0.115, 0.07], 0.05), cap(X(0.45, 0.585, 0), X(0.71, 0.235, 0), 0.042, 0.032, 0.05), eli(X(0.725, 0.155, 0), [0.052, 0.058, 0.05], 0.04), eli(X(0.695, 0.11, 0), [0.036, 0.03, 0.034], 0.03));
      for (const s of [-1, 1]) F.push(eli(X(0.505, 0.475, s * 0.066), [0.034, 0.022, 0.018], 0.03), { ...eli(X(0.752, 0.18, s * 0.036), [0.014, 0.018, 0.012], 0.012), resta: true }, cap(X(0.385, 0.6, s * 0.045), X(0.38, 0.735, s * 0.066), 0.027, 0.007, 0.025, [0.8, 1, 1]));
      const f = campo(F), col = (x, y) => {
        const t = clave === 'alazan' ? 0 : entre(0.62, 0.42, y), h = entre(1.2, 1.28, x) * 0.75; let q = mezclaRgb(c.pelo, c.pata, t); if (h) q = mezclaRgb(new THREE.Color(...q), 0x1c1614, h);
        return [q.map(v => v * (0.86 + 0.2 * entre(0.85, 1.45, y + (y < 0.7 ? 1 : 0)))), pe];
      };
      const l = [{ geo: piel(f, [-0.95, 0.55, -0.32, 0.935, 2.0, 0.33], 0.048), color: col }, { geo: piel(f, [0.915, 1.36, -0.13, 1.36, 2.17, 0.13], 0.026), color: col }];
      for (const q of patas) { const { k, p } = puntosPata(q), x0 = Math.min(k[0], p[0]) - 0.13; l.push({ geo: piel(f, [x0, 0.05, q.z - 0.09, x0 + 0.31, 0.6, q.z + 0.09], 0.029), color: col }); }
      // sudadera del color de la chaqueta, y silla con faldones: copias del lomo algo despegadas
      l.push({ geo: piel((x, y, z) => plano(plano(f(x, y, z) - 0.012, Math.abs(x + 0.04) - 0.3 - (y - 1.2) * 0.12, 0.03), 1.02 - y, 0.03), [-0.42, 0.98, -0.33, 0.36, 1.58, 0.33], 0.054), color: BL, ac: AC.telaT, pesos: 0 });
      l.push({ geo: piel((x, y, z) => plano(f(x, y, z) - 0.026, Math.hypot((x - 0.03) / 0.2, (y - 1.32) / 0.27) * 0.2 - 0.2, 0.03), [-0.22, 1.02, -0.34, 0.28, 1.58, 0.34], 0.05), color: 0x3a2416, ac: AC.cuero, pesos: 0 });
      l.push({ geo: piel(campo([eli([-0.03, 1.495, 0], [0.23, 0.04, 0.155], 0.03), cap([-0.235, 1.535, -0.09], [-0.235, 1.535, 0.09], 0.042, 0.042, 0.06), cap([0.155, 1.53, -0.05], [0.155, 1.53, 0.05], 0.042, 0.042, 0.06)]), [-0.32, 1.42, -0.2, 0.24, 1.62, 0.2], 0.038), color: 0x3a2416, ac: AC.cuero, pesos: 0 });
      // crin y cola
      const sorteo = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0) / 4294967296)(77), tono = () => rgb(c.crin).map((q => v => v * q)(0.62 + 0.62 * sorteo()));
      const crin = new Pieza(), cola = new Pieza(), encima = (x, y, z, dx, dy, dz, d) => { for (let i = 0; i < 40; i++) { const k = 0.2 - i * 0.008; if (f(x + dx * k, y + dy * k, z + dz * k) < d) return k; } return null; };
      for (let i = 0; i < 36; i++) {      // cae toda por la derecha, pegada al cuello
        const t = (i + 0.6 * (sorteo() - 0.5)) / 35, bx = 0.42 + 0.53 * t, by = 1.51 + 0.465 * t, k0 = encima(bx, by, 0, -0.68, 0.73, 0, 0.002) ?? 0, x0 = bx - 0.68 * k0, y0 = by + 0.73 * k0, largo = (0.2 + 0.09 * sorteo()) * (0.75 + 0.5 * Math.sin(Math.PI * (0.15 + 0.7 * t))), atr = 0.16 + 0.24 * sorteo(), P = [V3(x0 + 0.012, y0 - 0.012, -0.012), V3(x0 - 0.008, y0 + 0.012, 0.022)];
        let zu = 0.05; for (const s of [0.3, 0.65, 1]) { const y = y0 - largo * s, x = x0 - largo * s * atr, k = encima(x, y, 0, 0, 0, 1, 0.012 + 0.012 * sorteo()); if (k != null) zu = Math.max(k, s < 0.5 ? 0.03 : 0); P.push(V3(x + 0.012 * Math.sin(i * 2.1 + s * 5), y, zu)); }
        mechon(crin, P, 0.05 + 0.016 * sorteo(), V3(-0.15, 0.25, 1), tono(), pe);
      }
      for (let i = 0; i < 6; i++) { const z = (i - 2.5) * 0.011, k = 0.8 + 0.4 * sorteo(); mechon(crin, [V3(0.945, 2.0, z * 0.6), V3(0.99, 2.03, z), V3(1.055 + 0.01 * k, 1.965, z * 1.6), V3(1.09 + 0.02 * k, 1.9 - 0.02 * k, z * 2), V3(1.115 + 0.02 * k, 1.85 - 0.045 * k, z * 2.1)], 0.026, V3(0.8, 0.6, z * 6), tono(), pe); }
      l.push({ hecha: crin.cierra(), pesos: 1 });
      l.push({ geo: piel(campo([cap([-0.8, 1.42, 0], [-0.92, 1.3, 0], 0.045, 0.045, 0.05), cap([-0.92, 1.3, 0], [-0.965, 1.0, 0], 0.045, 0.052, 0.05), cap([-0.965, 1.0, 0], [-0.965, 0.72, 0], 0.052, 0.02, 0.05)]), [-1.08, 0.66, -0.11, -0.72, 1.5, 0.11], 0.037), color: tono(), ac: pe, pesos: 0 });
      for (let i = 0; i < 46; i++) {
        const t = sorteo() ** 1.3, a = (i * 2.399) % TAU, ca = Math.cos(a), sa = Math.sin(a), sx = -0.8 - 0.125 * Math.min(1, t * 1.6), sy = 1.43 - 0.13 * Math.min(1, t * 1.6) - 0.2 * Math.max(0, t - 0.6), r = 0.036 + 0.02 * sorteo(), fin = 0.5 + 0.22 * sorteo() * sorteo() + 0.1 * (i % 5 === 0), R2 = 0.03 + 0.045 * sorteo(), m = (sy + fin) / 2;
        mechon(cola, [V3(sx + ca * 0.03, sy + 0.02, sa * 0.03), V3(-0.93 + ca * r, sy - 0.12, sa * r * 1.1), V3(-0.965 + ca * (r + 0.018), m + 0.05, sa * (r + 0.022)), V3(-0.955 + ca * R2 * 0.95 + 0.012 * Math.sin(i), (m + fin) / 2, sa * R2), V3(-0.93 + ca * R2 * 0.6, fin, sa * R2 * 0.6)], 0.05 + 0.014 * sorteo(), V3(ca, 0.1, sa), tono(), pe);
      }
      l.push({ hecha: cola.cierra(), pesos: 0 });
      // ojos, cabezada y riendas
      const C = new Pieza(), u = 0x2a1a10;
      for (const s of [-1, 1]) {
        C.esfera(0x0c0a09, AC.plast, [0.51, 0.472, s * 0.077], [0.017, 0.014, 0.011]);
        const b = [[0.68, 0.24, 0.0545], [0.6, 0.33, 0.069], [0.5, 0.42, 0.088], [0.4, 0.57, 0.079], [0.385, 0.64, 0.01]]; for (let i = 0; i < 4; i++) C.capsula(u, AC.cuero, [b[i][0], b[i][1], s * b[i][2]], [b[i + 1][0], b[i + 1][1], s * b[i + 1][2]], 0.0075, 0.0075, 5);
        C.capsula(u, AC.cuero, [0.69, 0.2, s * 0.06], [0.1, 0.24, s * 0.17], 0.006, 0.006, 5); C.capsula(u, AC.cuero, [0.1, 0.24, s * 0.17], [-0.3, 0.33, s * 0.1], 0.006, 0.006, 5); C.toro(0xb8bcc2, AC.metal, [0.69, 0.195, s * 0.057], 0.022, 0.004, null, 4, 10);
      }
      C.toro(u, AC.cuero, [0.615, 0.31, 0], 0.0755, 0.0075, [Math.PI / 2, 0.708, 0], 5, 16);
      l.push({ hecha: C.cierra(), m: R[1], pesos: 1 });
      const E = new Pieza(); for (const s of [-1, 1]) { E.capsula(u, AC.cuero, [0.0, 1.3, s * 0.285], [0.05, 0.9, s * 0.33], 0.008, 0.008, 5); E.toro(0xb8bcc2, AC.metal, [0.07, 0.85, s * 0.33], 0.05, 0.008, [0, Math.PI / 2, 0], 5, 12); }
      l.push({ hecha: E.cierra(), pesos: 0 });
      patas.forEach((q, i) => { const { p } = puntosPata(q), H = new Pieza().pon(new THREE.CylinderGeometry(0.043, 0.062, 0.085, 14), matrizDe([p[0] + 0.045, 0.0425, q.z], null, [1.1, 1, 0.95]), 0x2a2420, AC.hueso); l.push({ hecha: H.cierra(), pesos: 3 + i * 2 }); });
      return l;
    });
  });
}
function figJinete(color, op) {
  const K = CABALLO, nombres = Object.keys(CAPAS), capa = CAPAS[op.modelo] ? op.modelo : nombres[turno('caballo', nombres.length)], a = aspectoDe('jinete', null, 3);
  const grupo = new THREE.Group(), raiz = new THREE.Group(); grupo.add(raiz);
  const q = { ...montaAnimal(geosCaballo(capa), color, raiz, K, hazPatas(K, PASO4, 0.95, 0.75)), cabeceo: 0.04 };
  // jinete: pantalón de montar claro, botas, casco y la chaqueta del color pedido
  const p = creaPersona({ ...a, clave: a.clave + 'j', pant: 0xd6cdb6, zap: 0x17120f, manga: true, capucha: false, mochila: null }, color, 'hipica', undefined, undefined, { agarra: true, botas: 0x17120f });
  p.cuerpo.position.set(K.cadera[0], K.cadera[1], 0); p.cuerpo.rotation.z = -0.04;
  posa(p, 'pierna', s => [0.07, 0.94, s * 0.335], s => [0.8, 0.1, s * 0.6]);
  posa(p, 'brazo', s => [0.25, 1.72, s * 0.1], s => [-0.2, -1, s * 0.5]);
  raiz.add(p.cuerpo);
  const paso = hazPaso(8);
  let fase = 0;
  function ponRuedas(avance = 0, direccion = 0, vel) {
    const mv = paso(avance, vel), zanc = clamp(1.05 + 0.36 * mv.v, 1.1, 3);
    fase += mv.ds / zanc * TAU;
    andaCuatro(q, fase, suave(mv.v / 0.5), zanc);
  }
  ponRuedas(0, 0, 0);
  return figura('jinete', grupo, { ojo: ojoDe('jinete'), ponRuedas, ponInterior: si => { p.cabeza.visible = !si; }, modelo: 'Jinete (caballo ' + CAPAS[capa].nombre + ')', clave: capa });
}

const OVEJA = { dx: 0.24, dz: 0.095, dla: 0.2, dlb: 0.22, tx: -0.3, tz: 0.1, tla: 0.22, tlb: 0.215, tr1: -0.2, tr2: 0.3, cuello: [0.34, 0.68] };
function geosOveja(negra) {
  return fig('oveja:' + (negra ? 'n' : 'b'), () => {
    const L = 0xb5ac9a, cara = negra ? 0x1f1c1a : 0xada391, K = OVEJA, patas = hazPatas(K, PASO4, 0.9, 0.8), rizo = (x, y, z) => Math.sin(x * 43 + Math.sin(z * 31) * 1.3) * Math.sin(y * 41 + Math.sin(x * 29) * 1.2) * Math.sin(z * 39 + 0.7);
    return cierraAnimal(K, patas, 0.45, R => {
      const V = [cap([-0.28, 0.63, 0], [0.2, 0.625, 0], 0.235, 0.225, 0.08, [1, 1, 1.02]), eli([0.3, 0.61, 0], [0.15, 0.19, 0.17], 0.08), eli([-0.42, 0.63, 0], [0.12, 0.18, 0.175], 0.08), cap([0.3, 0.68, 0], [0.46, 0.8, 0], 0.14, 0.1, 0.08), cap([-0.5, 0.68, 0], [-0.545, 0.5, 0], 0.04, 0.036, 0.03), eli([0.485, 0.875, 0], [0.06, 0.045, 0.06], 0.03)];
      for (const q of patas) V.push(cap([q.x, 0.48, q.z], [q.x + (q.x < 0 ? -0.03 : 0), 0.3, q.z], q.x < 0 ? 0.095 : 0.074, 0.036, 0.05));
      const vellon = campo(V, (d, x, y, z) => d - 0.013 * rizo(x, y, z) * entre(0.24, 0.42, y));
      const mancha = (x, y, z) => entre(0.2, 0.15, Math.hypot(x + 0.2, z * 0.8)) * entre(0.76, 0.8, y);
      const D = [cap([0.47, 0.835, 0], [0.655, 0.69, 0], 0.076, 0.043, 0.04, [1, 1, 0.82]), eli([0.51, 0.765, 0], [0.06, 0.066, 0.047], 0.04), eli([0.672, 0.68, 0], [0.036, 0.034, 0.036], 0.03), cap([0.53, 0.86, 0], [0.63, 0.755, 0], 0.036, 0.026, 0.03)];
      for (const s of [-1, 1]) D.push(cap([0.475, 0.84, s * 0.058], [0.46, 0.822, s * 0.1], 0.024, 0.03, 0.025, [1, 0.62, 1]), cap([0.46, 0.822, s * 0.1], [0.438, 0.782, s * 0.165], 0.031, 0.012, 0.012, [1, 0.62, 1]), { ...eli([0.7, 0.69, s * 0.018], [0.01, 0.007, 0.007], 0.008), resta: true });
      const l = [{ geo: piel(vellon, [-0.63, 0.24, -0.32, 0.62, 0.98, 0.32], 0.036), color: (x, y, z) => (mancha(x, y, z) > 0.5 ? [BL, [1, 1, 0]] : [rgb(L).map(v => v * (0.72 + 0.3 * entre(0.32, 0.6, y) + 0.09 * rizo(x, y, z))), AC.lana]) },
        { geo: piel(campo(D), [0.38, 0.6, -0.19, 0.74, 0.94, 0.19], 0.0175), color: (x, y) => [mezclaRgb(cara, negra ? 0x0f0d0c : 0xa8968a, entre(0.64, 0.69, x)), AC.pelo], pesos: 1 }];
      const C = new Pieza(); for (const s of [-1, 1]) C.esfera(0x15110c, AC.plast, [0.571 - K.cuello[0], 0.795 - K.cuello[1], s * 0.0555], [0.012, 0.0095, 0.009]);
      l.push({ hecha: C.cierra(), m: R[1], pesos: 1 });
      patas.forEach((q, i) => {
        const { k, p } = puntosPata(q), z = q.z, g = campo([cap([q.x, q.y - 0.08, z], [k[0], k[1], z], 0.04, 0.02, 0.03), eli(k, [0.022, 0.027, 0.02], 0.02), cap([k[0], k[1], z], [p[0], 0.05, z], 0.0165, 0.014, 0.02), eli([p[0], 0.055, z], [0.021, 0.022, 0.02], 0.015)]);
        l.push({ geo: piel(g, [Math.min(k[0], p[0], q.x) - 0.07, 0.02, z - 0.06, Math.max(k[0], p[0], q.x) + 0.07, 0.4, z + 0.06], 0.0165), color: cara, ac: AC.pelo });
        const H = new Pieza(); for (const s of [-1, 1]) H.esfera(0x15110f, AC.hueso, [p[0] + 0.01, 0.022, z + s * 0.012], [0.024, 0.024, 0.011]); l.push({ hecha: H.cierra(), pesos: 3 + i * 2 });
      });
      return l;
    });
  });
}
function figOveja(color, op) {
  const k = turno('oveja', 7), negra = op.modelo ? op.modelo === 'negra' : k % 3 === 1, e = [1, 0.92, 1.06, 0.88, 0.97, 1.03, 0.9][k];
  const grupo = new THREE.Group(), esc = new THREE.Group(), raiz = new THREE.Group(); esc.scale.setScalar(e); grupo.add(esc); esc.add(raiz);
  const q = { ...montaAnimal(geosOveja(negra), color, raiz, OVEJA, hazPatas(OVEJA, PASO4, 0.9, 0.8)), cabeceo: 0.05 }, paso = hazPaso(6);
  let fase = k * 1.7;      // cada una con el paso cambiado: un rebaño no anda a la vez
  function ponRuedas(avance = 0, direccion = 0, vel) {
    const mv = paso(avance, vel), zanc = clamp(0.42 + 0.22 * mv.v, 0.45, 1.1) * e;
    fase += mv.ds / zanc * TAU;
    andaCuatro(q, fase, suave(mv.v / 0.3), zanc / e);
  }
  ponRuedas(0, 0, 0);
  return figura('oveja', grupo, { ojo: ojoDe('oveja', e), ponRuedas, modelo: negra ? 'Oveja de cara negra' : 'Oveja', clave: negra ? 'negra' : 'blanca' });
}

const CIERVO = { dx: 0.34, dz: 0.075, dla: 0.38, dlb: 0.4, tx: -0.4, tz: 0.08, tla: 0.44, tlb: 0.42, tr1: -0.32, tr2: 0.42, cuello: [0.46, 1.08] };
function geosCiervo(macho) {
  return fig('ciervo:' + (macho ? 'm' : 'h'), () => {
    const c = 0x8b5e3a, osc = 0x5e3f28, cl = 0xcbb190, hue = 0xb9a688, pe = AC.pelo, K = CIERVO, patas = hazPatas(K, TROTE, 1.1, 0.85), X = (x, y, z) => [K.cuello[0] + x, K.cuello[1] + y, z];
    return cierraAnimal(K, patas, 0.8, R => {
      const g = macho ? 1 : 0.88, F = [cap([-0.28, 1.0, 0], [0.24, 0.985, 0], 0.185, 0.21, 0.08, [1, 1, 0.84]), eli([0.36, 0.98, 0], [0.2, 0.225, 0.145], 0.1), eli([-0.43, 1.04, 0], [0.23, 0.185, 0.165], 0.09), cap([0.1, 1.15, 0], [0.32, 1.165, 0], 0.035, 0.06, 0.1),
        cap([0.42, 1.04, 0], X(0.235, 0.42, 0), 0.145 * g, 0.066, 0.1, [1, 1, 0.72])];
      if (macho) F.push(cap([0.5, 1.04, 0], X(0.17, 0.27, 0), 0.115, 0.075, 0.07, [1, 1, 0.75]));
      for (const s of [-1, 1]) F.push(eli([0.32, 0.96, s * 0.075], [0.1, 0.2, 0.062], 0.07, -0.35), eli([-0.42, 0.93, s * 0.082], [0.155, 0.22, 0.066], 0.07, 0.15));
      for (const q of patas) {
        const { k, p } = puntosPata(q), z = q.z;
        if (q.x > 0) F.push(cap([q.x, 0.86, z], [k[0], k[1] + 0.02, z], 0.062, 0.026, 0.05), eli([k[0] + 0.004, k[1], z], [0.028, 0.038, 0.026], 0.02));
        else F.push(cap([q.x, 0.88, z], [k[0] + 0.006, k[1] + 0.03, z], 0.09, 0.027, 0.06, [1, 1, 0.75]), cap([k[0] - 0.03, k[1] + 0.045, z], [k[0] + 0.006, k[1] - 0.03, z], 0.017, 0.025, 0.025));
        F.push(cap([k[0], k[1], z], [p[0], 0.11, z], 0.0225, 0.0185, 0.02), eli([p[0], 0.1, z], [0.0245, 0.026, 0.023], 0.015), cap([p[0], 0.1, z], [p[0] + 0.022, 0.045, z], 0.0185, 0.021, 0.015));
      }
      F.push(cap(X(0.235, 0.455, 0), X(0.455, 0.35, 0), 0.071, 0.03, 0.05, [1, 1, 0.86]), eli(X(0.25, 0.41, 0), [0.066, 0.06, 0.046], 0.04), eli(X(0.47, 0.342, 0), [0.033, 0.031, 0.031], 0.03));
      for (const s of [-1, 1]) F.push(eli(X(0.305, 0.468, s * 0.048), [0.026, 0.015, 0.014], 0.02));
      const f = campo(F), col = (x, y, z) => {
        let q = rgb(c); const vientre = entre(0.86, 0.78, y) * entre(0.62, 0.7, y) * entre(0.16, 0.1, Math.abs(z)), escudo = entre(-0.575, -0.61, x) * entre(0.82, 0.88, y) * entre(1.17, 1.13, y), bajas = entre(0.6, 0.4, y), hoc = entre(X(0.4, 0, 0)[0], X(0.46, 0, 0)[0], x), mel = macho ? entre(0.44, 0.52, x) * entre(0.74, 0.62, x) * entre(1.5, 1.38, y) : 0, lomo = entre(1.13, 1.2, y) * entre(0.45, 0.35, x);
        const mz = (b, t) => { if (t > 0) { b = rgb(b); q = q.map((v, i) => v + (b[i] - v) * t); } };
        mz(osc, lomo * 0.6); mz(osc, bajas * 0.8); mz(cl, vientre * 0.85); mz(cl, escudo); mz(osc, mel * 0.75); mz(0x4a3222, hoc * 0.7); return [q, pe];
      };
      const l = [{ geo: piel(f, [-0.72, 0.5, -0.24, 0.66, 1.66, 0.24], 0.036), color: col }, { geo: piel(f, [0.64, 1.14, -0.13, 0.98, 1.66, 0.13], 0.0195), color: col }];
      for (const q of patas) { const { k, p } = puntosPata(q), x0 = Math.min(k[0], p[0]) - 0.075; l.push({ geo: piel(f, [x0, 0.03, q.z - 0.055, x0 + 0.21, 0.53, q.z + 0.055], 0.0195), color: col }); }
      l.push({ geo: piel(campo([cap([-0.625, 1.09, 0], [-0.665, 0.99, 0], 0.03, 0.022, 0.03)]), [-0.72, 0.94, -0.05, -0.57, 1.14, 0.05], 0.02), color: osc, ac: pe, pesos: 0 });
      const C = new Pieza(); C.esfera(0x15110f, AC.plast, [0.5, 0.347, 0], [0.014, 0.017, 0.02]);
      for (const s of [-1, 1]) {
        // orejas: hoja con el interior claro
        C.esfera(c, pe, [0.17, 0.545, s * 0.115], [0.018, 0.03, 0.075], [s * -0.6, 0, 0.2], true); C.esfera(cl, pe, [0.18, 0.548, s * 0.117], [0.012, 0.021, 0.058], [s * -0.6, 0, 0.2]);
        C.esfera(0x0c0a09, AC.plast, [0.315, 0.462, s * 0.0585], [0.0135, 0.011, 0.008]);
        if (!macho) continue;
        // cuerna: tronco curvo y puntas en los nudos
        const n = [[0.215, 0.51, 0.036], [0.17, 0.6, 0.085], [0.125, 0.72, 0.15], [0.115, 0.85, 0.215], [0.155, 0.97, 0.25], [0.23, 1.07, 0.235]], T = (a, b, r1, r2) => C.capsula(hue, AC.hueso, [a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], r1, r2, 7);
        C.esfera(0x8a765a, AC.hueso, [0.21, 0.52, s * 0.04], [0.028, 0.016, 0.028]);
        for (let i = 0; i < 5; i++) T(n[i], n[i + 1], 0.0195 - i * 0.002, 0.0175 - i * 0.002);
        const pt = (a, b, d) => { T(a, b, 0.0135, 0.0105); T(b, d, 0.0105, 0.004); };
        pt(n[0], [0.31, 0.535, 0.065], [0.4, 0.61, 0.075]); pt(n[1], [0.27, 0.63, 0.12], [0.35, 0.715, 0.13]); pt(n[3], [0.22, 0.88, 0.235], [0.3, 0.965, 0.23]); pt(n[4], [0.11, 1.05, 0.3], [0.12, 1.13, 0.315]);
      }
      l.push({ hecha: C.cierra(), m: R[1], pesos: 1 });
      patas.forEach((q, i) => { const { p } = puntosPata(q), H = new Pieza(); for (const s of [-1, 1]) H.esfera(0x15110f, AC.hueso, [p[0] + 0.03, 0.022, q.z + s * 0.012], [0.034, 0.026, 0.0135]); l.push({ hecha: H.cierra(), pesos: 3 + i * 2 }); });
      return l;
    });
  });
}
function figCiervo(color, op) {
  const macho = op.modelo !== 'cierva', e = macho ? 1 : 0.88, K = CIERVO, grupo = new THREE.Group(), esc = new THREE.Group(), raiz = new THREE.Group();
  esc.scale.setScalar(e); grupo.add(esc); esc.add(raiz);
  const q = { ...montaAnimal(geosCiervo(macho), color, raiz, K, hazPatas(K, TROTE, 1.1, 0.85)), cabeceo: 0.05 }, paso = hazPaso(16);
  let fase = 0;
  function ponRuedas(avance = 0, direccion = 0, vel) {
    const mv = paso(avance, vel), zanc = clamp(0.9 + 0.32 * mv.v, 1, 3.2) * e;
    fase += mv.ds / zanc * TAU;
    andaCuatro(q, fase, suave(mv.v / 0.5), zanc / e, suave((mv.v - 4.5) / 2.5));
  }
  ponRuedas(0, 0, 0);
  return figura('ciervo', grupo, { ojo: ojoDe('ciervo', e), ponRuedas, modelo: macho ? 'Ciervo' : 'Cierva', clave: macho ? 'macho' : 'cierva' });
}

// ---------- Perro, jabalí y vaca ----------
// Salen del mismo molde que el ciervo. La cola va aparte, con su propio eje, para que se mueva.
const colaDe = (raiz, G, x, y) => { const c = new THREE.Group(); c.position.set(x, y, 0); c.name = 'cola'; mallaFig(G, matFig(0xffffff), c).userData.sinAbollar = true; raiz.add(c); return c; };
const mancha3 = (x, y, z, f, s) => Math.sin(x * f + s) * Math.sin(y * f * 1.13 + s * 2.1 + Math.sin(z * f * 0.8)) + Math.sin(z * f * 1.2 + x * f * 0.6 + s * 0.7) * 0.7;
// Perro mediano-grande: 57 cm a la cruz
const PERRO = { dx: 0.2, dz: 0.062, dla: 0.2, dlb: 0.215, tx: -0.245, tz: 0.066, tla: 0.215, tlb: 0.215, tr1: -0.32, tr2: 0.42, cuello: [0.27, 0.51] };
const PERROS = { canela: { nombre: 'canela', pelo: 0x9c6f3d, claro: 0xb89467, osc: 0x7d542c, e: 1 }, negro: { nombre: 'negro', pelo: 0x1d1a19, claro: 0x2b2624, osc: 0x141211, e: 0.97 }, pastor: { nombre: 'pastor', pelo: 0x87582f, claro: 0xa57b4c, osc: 0x231c18, e: 1.08, tiesas: true } };
function geosPerro(cual) {
  return fig('perro:' + cual, () => {
    const c = PERROS[cual], K = PERRO, pe = AC.pelo, patas = hazPatas(K, TROTE, 1, 0.9), X = (x, y, z = 0) => [K.cuello[0] + x, K.cuello[1] + y, z];
    const cuerpo = cierraAnimal(K, patas, 0.42, R => {
      const F = [cap([-0.22, 0.468, 0], [0.16, 0.453, 0], 0.083, 0.104, 0.05, [1, 1, 0.86]), eli([0.0, 0.452, 0], [0.2, 0.104, 0.086], 0.06), eli([0.19, 0.44, 0], [0.12, 0.128, 0.083], 0.05), eli([-0.255, 0.468, 0], [0.105, 0.09, 0.078], 0.05), cap([-0.15, 0.525, 0], [0.19, 0.535, 0], 0.026, 0.034, 0.05),
        cap([0.23, 0.485, 0], X(0.1, 0.115), 0.086, 0.057, 0.06, [1, 1, 0.86]), eli(X(0.135, 0.145), [0.075, 0.06, 0.058], 0.035), cap(X(0.17, 0.125), X(0.272, 0.098), 0.041, 0.029, 0.03, [1, 1, 0.88]), eli(X(0.283, 0.108), [0.021, 0.018, 0.02], 0.012)];
      if (c.tiesas) F.push(cap([0.2, 0.47, 0], X(0.06, 0.08), 0.1, 0.07, 0.05, [1, 1, 0.9]));
      for (const s of [-1, 1]) F.push(eli([0.185, 0.43, s * 0.05], [0.055, 0.1, 0.036], 0.04, -0.3), eli([-0.255, 0.42, s * 0.056], [0.085, 0.11, 0.036], 0.04, 0.2), eli(X(0.175, 0.166, s * 0.028), [0.02, 0.012, 0.012], 0.015));
      for (const q of patas) {
        const { k, p } = puntosPata(q), z = q.z;
        if (q.x > 0) F.push(cap([q.x, 0.38, z], [k[0], k[1] + 0.01, z], 0.041, 0.024, 0.03));
        else F.push(cap([q.x + 0.015, 0.4, z], [k[0] + 0.012, k[1] + 0.03, z], 0.062, 0.021, 0.04, [1, 1, 0.75]), cap([k[0] - 0.014, k[1] + 0.03, z], [k[0] + 0.004, k[1] - 0.02, z], 0.013, 0.018, 0.015));
        F.push(cap([k[0], k[1], z], [p[0], 0.05, z], 0.0215, 0.0175, 0.015), eli([p[0] + 0.022, 0.022, z], [0.046, 0.022, 0.026], 0.018));
      }
      const f = campo(F), col = (x, y, z) => {
        let t = 0, b = c.pelo; const u = x - K.cuello[0], w = y - K.cuello[1];
        if (cual === 'pastor') { const silla = entre(0.44, 0.49, y + 0.05 * Math.sin(x * 14)) * entre(0.36, 0.26, x), hoc = entre(0.17, 0.215, u) * entre(0.17, 0.14, w); t = Math.max(silla, hoc); b = c.osc; }
        else { t = entre(0.4, 0.33, y) * entre(0.12, 0.05, Math.abs(z)) * 0.8 + (u > 0.18 ? 0.3 : 0); b = c.claro; }
        const base = mezclaRgb(c.pelo, b, Math.min(1, t)); if (u > 0.283 && w > 0.095) return [0x0d0b0a, AC.plast];
        return [base.map(v => v * (0.93 + 0.07 * Math.sin(x * 90 + y * 60) * Math.sin(z * 80 + y * 40))), pe];
      };
      const l = [{ geo: piel(f, [-0.42, 0.29, -0.15, 0.36, 0.72, 0.15], 0.021), color: col }, { geo: piel(f, [0.35, 0.52, -0.09, 0.61, 0.75, 0.09], 0.0105), color: col }];
      for (const q of patas) { const { k, p } = puntosPata(q), x0 = Math.min(k[0], p[0]) - 0.045; l.push({ geo: piel(f, [x0, -0.01, q.z - 0.045, x0 + 0.17, 0.31, q.z + 0.045], 0.0115), color: col }); }
      const C = new Pieza();
      for (const s of [-1, 1]) {
        C.esfera(0x0c0908, AC.plast, [0.186, 0.152, s * 0.043], [0.0085, 0.0095, 0.007]);
        if (c.tiesas) { C.esfera(c.osc, pe, [0.098, 0.222, s * 0.038], [0.013, 0.052, 0.027], [s * 0.22, 0, 0.12], true); C.esfera(0x8a6650, pe, [0.108, 0.217, s * 0.04], [0.009, 0.038, 0.018], [s * 0.22, 0, 0.12]); }
        else C.esfera(c.osc, pe, [0.115, 0.135, s * 0.065], [0.036, 0.055, 0.011], [s * -0.22, 0, -0.18], true);
        C.capsula(0x2a1512, AC.cuero, [0.2, 0.083, s * 0.026], [0.265, 0.081, s * 0.016], 0.0035, 0.003, 5);      // la línea de la boca
      }
      // collar con su chapa
      const eje = V3(0.6, 0.8, 0).normalize(), m = new THREE.Matrix4().compose(V3(0.03, 0.045, 0), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), eje), V3(1, 0.9, 2.4));
      C.pon(new THREE.TorusGeometry(c.tiesas ? 0.087 : 0.071, 0.005, 6, 26), m, 0xa3231f, AC.cuero); C.tubo(0xc9ccd1, AC.metal, [0.09, -0.028, -0.002], [0.09, -0.028, 0.002], 0.014, 12);
      l.push({ hecha: C.cierra(), m: R[1], pesos: 1 });
      return l;
    });
    const T = new Pieza(), n = c.tiesas ? [[0, 0], [-0.07, -0.07], [-0.11, -0.17], [-0.14, -0.25]] : [[0, 0], [-0.1, 0], [-0.19, 0.045], [-0.27, 0.11]], r = c.tiesas ? [0.024, 0.032, 0.03, 0.01] : [0.024, 0.022, 0.017, 0.006];
    for (let i = 0; i < 3; i++) T.capsula(c.tiesas ? c.osc : c.pelo, pe, [n[i][0], n[i][1], 0], [n[i + 1][0], n[i + 1][1], 0], r[i], r[i + 1], 9);
    return { ...cuerpo, cola: T.cierra() };
  });
}
function hazPerro(cual) {
  const c = PERROS[cual], e = c.e, G = geosPerro(cual), grupo = new THREE.Group(), raiz = new THREE.Group(); grupo.scale.setScalar(e); grupo.add(raiz);
  const q = { ...montaAnimal(G, 0xffffff, raiz, PERRO, hazPatas(PERRO, TROTE, 1, 0.9)), cabeceo: 0.045 }, cola = colaDe(raiz, G.cola, -0.335, 0.505); let fase = 0;
  return { grupo, q, e, anda(mv) {
    const zanc = clamp(0.46 + 0.2 * mv.v, 0.5, 2) * e, galopa = suave((mv.v - 3.4) / 1.6); fase += mv.ds / zanc * TAU;
    andaCuatro(q, fase, suave(mv.v / 0.3), zanc / e, galopa); cola.rotation.y = 0.32 * Math.sin(fase * 0.5) * (1 - galopa); cola.rotation.z = -0.25 * galopa;
  } };
}
function figPerro(color, op) {
  const claves = Object.keys(PERROS), cual = PERROS[op.modelo] ? op.modelo : claves[turno('perro', 3)], P = hazPerro(cual), grupo = new THREE.Group(), paso = hazPaso(14); grupo.add(P.grupo); P.grupo.position.x = -0.05;
  const ponRuedas = (avance = 0, direccion = 0, vel) => P.anda(paso(avance, vel)); ponRuedas(0, 0, 0);
  return figura('perro', grupo, { ojo: ojoDe('perro', P.e), ponRuedas, modelo: 'Perro ' + PERROS[cual].nombre, clave: cual });
}
// Quien pasea al perro: la persona va detrás y el perro delante, a su derecha; la correa cuelga de la mano derecha al collar
function figPeatonPerro(color, op) {
  const a = aspectoDe('peaton_perro', op.modelo, 1), e = a.talla, grupo = new THREE.Group(), due = new THREE.Group(), p = creaPersona(a, color, undefined, undefined, undefined, { agarra: true }), paso = hazPaso(4), claves = Object.keys(PERROS), P = hazPerro(claves[turno('perroCorrea', 3)]);
  due.position.set(-0.6, 0, -0.2); p.cuerpo.scale.setScalar(e); due.add(p.cuerpo); P.grupo.position.set(0.38, 0, 0.24); grupo.add(due, P.grupo);
  const N = 14, L = 5, ix = [], g = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * L * 3), nor = new Float32Array((N + 1) * L * 3), col = new Float32Array((N + 1) * L * 3), fg = new Float32Array((N + 1) * L * 3), rojo = rgb(0xa3231f);
  for (let i = 0; i <= N; i++) for (let j = 0; j < L; j++) { const k = (i * L + j) * 3; col.set(rojo, k); fg.set(AC.tela, k); if (i < N) { const b = (j + 1) % L, o = i * L; ix.push(o + j, o + L + j, o + b, o + b, o + L + j, o + L + b); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('fig', new THREE.BufferAttribute(fg, 3)); g.setIndex(ix);
  const correa = mallaFig(g, matFig(0xffffff), grupo); correa.name = 'correa'; correa.frustumCulled = false; correa.raycast = () => {}; correa.userData.sinAbollar = true;
  const A = V3(0, 0, 0), B = V3(0, 0, 0), C = V3(0, 0, 0), T = V3(0, 0, 0), Q1 = V3(0, 0, 0), Q2 = V3(0, 0, 0), mano = V3(0.27, 1.0, 0.27);
  function tiende() {
    A.set(HUECO[0], HUECO[1], -HUECO[2]); let o = p.bD.mano; while (o && o !== grupo) { o.updateMatrix(); A.applyMatrix4(o.matrix); o = o.parent; }
    B.set(0.03, 0.125, 0); o = P.q.cuello; while (o && o !== grupo) { o.updateMatrix(); B.applyMatrix4(o.matrix); o = o.parent; }
    for (let i = 0; i <= N; i++) {
      const t = i / N; C.lerpVectors(A, B, t); C.y -= 0.16 * 4 * t * (1 - t); T.subVectors(B, A); T.y -= 0.16 * 4 * (1 - 2 * t); T.normalize(); Q1.crossVectors(T, EJE_Z).normalize(); Q2.crossVectors(T, Q1);
      for (let j = 0; j < L; j++) { const w = j / L * TAU, c = Math.cos(w), s = Math.sin(w), k = (i * L + j) * 3; for (const [u, d] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const n = Q1[d] * c + Q2[d] * s; nor[k + u] = n; pos[k + u] = C[d] + n * 0.006; } }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
  let fase = 0;
  function ponRuedas(avance = 0, direccion = 0, vel) {
    const m = paso(avance, vel), corre = suave((m.v / e - 1.9) / 0.9), zanc = clamp(0.66 + 0.5 * m.v / e, 0.72, 2.5) * e * a.zancada; fase += m.ds / zanc * TAU;
    anda(p, fase, suave(m.v / 0.35), zanc / e, e, a.encorva, corre); P.anda(m);
    const y = mano.y * e + 0.012 * Math.sin(2 * fase); alcanza(p.bD.brazo, p.bD.ante, HOM.brazo, HOM.ante, alCuerpo(p.cuerpo, _f5.set(mano.x, y, mano.z)).divideScalar(e), alCuerpo(p.cuerpo, V3(-0.6, -0.8, 0.35), true)); tiende();
  }
  ponRuedas(0, 0, 0);
  return figura('peaton_perro', grupo, { ojo: ojoDe('peaton_perro', 1), ponRuedas, ponInterior: si => { p.cabeza.visible = !si; }, modelo: 'Peatón con perro (' + a.nombre + ')', clave: a.clave });
}

// Jabalí adulto: 80 cm a la cruz, el cuarto delantero mucho más fuerte que el trasero, cabeza en cuña y crin en el lomo
const JABALI = { dx: 0.25, dz: 0.092, dla: 0.2, dlb: 0.21, tx: -0.35, tz: 0.09, tla: 0.215, tlb: 0.21, tr1: -0.3, tr2: 0.4, cuello: [0.34, 0.6] };
function geosJabali() {
  return fig('jabali', () => {
    const pelo = 0x40372f, osc = 0x241f1c, gris = 0x7d7266, K = JABALI, pe = AC.pelo, patas = hazPatas(K, TROTE, 0.9, 0.8);
    const cuerpo = cierraAnimal(K, patas, 0.5, R => {
      const F = [cap([-0.32, 0.545, 0], [0.18, 0.56, 0], 0.155, 0.2, 0.08, [1, 1, 0.8]), eli([0.2, 0.575, 0], [0.21, 0.225, 0.16], 0.08), eli([-0.38, 0.53, 0], [0.15, 0.155, 0.125], 0.07), cap([0.3, 0.575, 0], [0.52, 0.53, 0], 0.18, 0.118, 0.08, [1, 1, 0.78]),
        cap([0.5, 0.525, 0], [0.8, 0.385, 0], 0.112, 0.043, 0.05, [1, 1, 0.8]), eli([0.815, 0.38, 0], [0.018, 0.046, 0.042], 0.012), cap([0.55, 0.45, 0], [0.72, 0.36, 0], 0.07, 0.034, 0.04, [1, 1, 0.8])];
      for (const s of [-1, 1]) F.push(eli([0.24, 0.5, s * 0.09], [0.11, 0.17, 0.06], 0.06, -0.2), eli([-0.35, 0.46, s * 0.075], [0.12, 0.15, 0.055], 0.06, 0.15), eli([0.61, 0.505, s * 0.055], [0.04, 0.016, 0.018], 0.02));
      for (const q of patas) {
        const { k, p } = puntosPata(q), z = q.z;
        F.push(q.x > 0 ? cap([q.x, 0.4, z], [k[0], k[1], z], 0.07, 0.034, 0.05) : cap([q.x, 0.42, z], [k[0] + 0.01, k[1] + 0.02, z], 0.095, 0.032, 0.06, [1, 1, 0.75]));
        F.push(cap([k[0], k[1], z], [p[0], 0.075, z], 0.03, 0.021, 0.02), eli([p[0] + 0.006, 0.06, z], [0.027, 0.026, 0.025], 0.015));
      }
      const f = campo(F, (d, x, y, z) => d - 0.007 * Math.sin(x * 60 + Math.sin(y * 34) * 1.6) * Math.sin(y * 21 + z * 50) * entre(0.62, 0.45, x) * entre(0.3, 0.45, y));
      const col = (x, y, z) => {
        const v = 0.85 + 0.2 * Math.sin(x * 70 + y * 25) * Math.sin(y * 47 + z * 60), pata = entre(0.36, 0.26, y), car = entre(0.5, 0.6, x) * entre(0.72, 0.62, x) * entre(0.52, 0.46, y), hoc = entre(0.785, 0.8, x), lomo = entre(0.66, 0.76, y) * entre(0.4, 0.3, x);
        let c = mezclaRgb(pelo, osc, Math.min(1, pata + lomo * 0.6)); c = c.map((a, i) => a + (rgb(gris)[i] - a) * car * 0.55); if (hoc > 0.5) return [0x3a2c29, AC.piel]; return [c.map(a => a * v), pe];
      };
      const l = [{ geo: piel(f, [-0.57, 0.3, -0.23, 0.56, 0.86, 0.23], 0.031), color: col }, { geo: piel(f, [0.54, 0.28, -0.14, 0.87, 0.68, 0.14], 0.0165), color: col }];
      for (const q of patas) { const { k, p } = puntosPata(q), x0 = Math.min(k[0], p[0]) - 0.06; l.push({ geo: piel(f, [x0, 0.02, q.z - 0.06, x0 + 0.2, 0.33, q.z + 0.06], 0.0165), color: col }); }
      const C = new Pieza(), y = (a, b, c) => [a - K.cuello[0], b - K.cuello[1], c];
      for (const s of [-1, 1]) {
        C.esfera(osc, pe, y(0.49, 0.68, s * 0.085), [0.02, 0.054, 0.027], [s * 0.35, 0, 0.45], true); C.esfera(0x5a4a42, pe, y(0.503, 0.678, s * 0.088), [0.013, 0.038, 0.017], [s * 0.35, 0, 0.45]);
        C.esfera(0x0a0807, AC.plast, y(0.625, 0.5, s * 0.075), [0.009, 0.0085, 0.007]); C.esfera(0x0d0908, AC.mate, y(0.831, 0.385, s * 0.017), [0.005, 0.011, 0.009]);
        C.capsula(0xd8cfb6, AC.hueso, y(0.735, 0.375, s * 0.04), y(0.745, 0.41, s * 0.063), 0.0085, 0.0065, 7); C.capsula(0xd8cfb6, AC.hueso, y(0.745, 0.41, s * 0.063), y(0.728, 0.45, s * 0.066), 0.0065, 0.002, 7);      // colmillos
      }
      l.push({ hecha: C.cierra(), m: R[1], pesos: 1 });
      const M = new Pieza(); for (let i = 0; i < 110; i++) { const t = i / 109, x = 0.46 - t * 0.72, r = Math.sin(i * 12.9) * 0.5, y0 = x > 0.2 ? 0.79 - (x - 0.2) * 0.36 : 0.79 - (0.2 - x) * 0.2, h = (0.04 + 0.018 * Math.sin(i * 7.7)) * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.18)); mechon(M, [V3(x, y0 - 0.02, r * 0.05), V3(x - 0.035, y0 + h * 0.7, r * 0.07), V3(x - 0.1, y0 + h, r * 0.1)], 0.026, V3(0, 0, r < 0 ? -1 : 1), osc, pe, 3); }
      l.push({ hecha: M.cierra() });
      patas.forEach((q, i) => { const { p } = puntosPata(q), H = new Pieza(); for (const s of [-1, 1]) { H.esfera(0x15110f, AC.hueso, [p[0] + 0.016, 0.022, q.z + s * 0.013], [0.032, 0.024, 0.0125]); H.esfera(0x15110f, AC.hueso, [p[0] - 0.022, 0.05, q.z + s * 0.017], [0.01, 0.014, 0.008]); } l.push({ hecha: H.cierra(), pesos: 3 + i * 2 }); });
      return l;
    });
    const T = new Pieza(); T.capsula(pelo, pe, [0, 0, 0], [-0.04, -0.13, 0], 0.014, 0.008, 7); T.esfera(osc, pe, [-0.045, -0.17, 0], [0.016, 0.05, 0.016]);
    return { ...cuerpo, cola: T.cierra() };
  });
}
function figJabali(color, op) {
  const e = [1, 0.9, 1.05][turno('jabali', 3)], G = geosJabali(), grupo = new THREE.Group(), esc = new THREE.Group(), raiz = new THREE.Group(), paso = hazPaso(14); esc.scale.setScalar(e); esc.position.x = -0.13; grupo.add(esc); esc.add(raiz);
  const q = { ...montaAnimal(G, color, raiz, JABALI, hazPatas(JABALI, TROTE, 0.9, 0.8)), cabeceo: 0.035 }, cola = colaDe(raiz, G.cola, -0.51, 0.6); let fase = 0;
  function ponRuedas(avance = 0, direccion = 0, vel) { const mv = paso(avance, vel), zanc = clamp(0.5 + 0.18 * mv.v, 0.55, 2.1) * e, g = suave((mv.v - 4) / 2); fase += mv.ds / zanc * TAU; andaCuatro(q, fase, suave(mv.v / 0.35), zanc / e, g); cola.rotation.x = 0.3 * Math.sin(fase); cola.rotation.z = -0.8 * g; }
  ponRuedas(0, 0, 0);
  return figura('jabali', grupo, { ojo: ojoDe('jabali', e), ponRuedas, modelo: 'Jabalí', clave: 'jabali' });
}

// Vaca: 1,40 m a la cruz, con sus crotales amarillos en las orejas
const VACA = { dx: 0.52, dz: 0.16, dla: 0.38, dlb: 0.42, tx: -0.64, tz: 0.17, tla: 0.43, tlb: 0.44, tr1: -0.28, tr2: 0.36, cuello: [0.68, 1.16] };
const VACAS = { retinta: { nombre: 'retinta', pelo: 0x54291a, osc: 0x371a10, hoc: 0x8a6350, cuernos: true }, frisona: { nombre: 'frisona', pelo: 0xc9c4ba, osc: 0x1a1817, hoc: 0x4a3f3c }, rubia: { nombre: 'rubia', pelo: 0xa8733f, osc: 0x8a5a2e, hoc: 0xb98c78, cuernos: true } };
function geosVaca(cual) {
  return fig('vaca:' + cual, () => {
    const c = VACAS[cual], K = VACA, pe = AC.pelo, patas = hazPatas(K, PASO4, 1, 0.85), fri = cual === 'frisona';
    const cuerpo = cierraAnimal(K, patas, 1, R => {
      const F = [cap([-0.55, 1.03, 0], [0.38, 1.02, 0], 0.28, 0.31, 0.1, [1, 1, 0.92]), eli([-0.06, 0.93, 0], [0.55, 0.27, 0.31], 0.12), eli([0.48, 1.13, 0], [0.27, 0.26, 0.17], 0.12), eli([-0.7, 1.12, 0], [0.24, 0.22, 0.22], 0.1), eli([0.62, 0.93, 0], [0.2, 0.25, 0.165], 0.1),
        cap([0.62, 1.12, 0], [1.02, 1.3, 0], 0.22, 0.13, 0.1, [1, 1, 0.56]), cap([0.68, 0.86, 0], [0.98, 1.12, 0], 0.065, 0.05, 0.1, [1, 1, 0.5]),
        cap([1.06, 1.33, 0], [1.29, 1.08, 0], 0.115, 0.078, 0.05, [1, 1, 0.84]), eli([1.315, 1.055, 0], [0.068, 0.066, 0.078], 0.04), eli([1.04, 1.41, 0], [0.06, 0.05, 0.075], 0.04), cap([1.06, 1.22, 0], [1.24, 1.03, 0], 0.075, 0.05, 0.05, [1, 1, 0.75]), cap([-0.88, 1.2, 0], [-0.8, 1.29, 0], 0.05, 0.05, 0.06)];
      for (const s of [-1, 1]) F.push(eli([-0.52, 1.25, s * 0.19], [0.08, 0.055, 0.06], 0.08), eli([-0.86, 1.18, s * 0.09], [0.05, 0.05, 0.04], 0.05), eli([0.5, 1.0, s * 0.14], [0.17, 0.26, 0.09], 0.1, -0.25), eli([-0.68, 0.98, s * 0.16], [0.2, 0.27, 0.095], 0.1, 0.1), eli([1.13, 1.345, s * 0.072], [0.045, 0.026, 0.024], 0.03));
      if (cual !== 'toro') { F.push(eli([-0.44, 0.71, 0], [0.17, 0.115, 0.135], 0.07)); for (const s of [-1, 1]) for (const x of [-0.5, -0.38]) F.push(cap([x, 0.64, s * 0.06], [x, 0.575, s * 0.065], 0.02, 0.014, 0.02)); }
      for (const q of patas) {
        const { k, p } = puntosPata(q), z = q.z;
        if (q.x > 0) F.push(cap([q.x, 0.86, z], [k[0], k[1] + 0.03, z], 0.115, 0.052, 0.08), eli([k[0] + 0.006, k[1], z], [0.055, 0.07, 0.05], 0.03));
        else F.push(cap([q.x + 0.02, 0.92, z], [k[0] + 0.015, k[1] + 0.06, z], 0.17, 0.05, 0.1, [1, 1, 0.65]), cap([k[0] - 0.045, k[1] + 0.07, z], [k[0] + 0.005, k[1] - 0.04, z], 0.03, 0.045, 0.04));
        F.push(cap([k[0], k[1], z], [p[0], 0.15, z], 0.04, 0.034, 0.03), eli([p[0], 0.145, z], [0.046, 0.046, 0.043], 0.025), cap([p[0], 0.14, z], [p[0] + 0.03, 0.07, z], 0.036, 0.043, 0.02));
      }
      const f = campo(F), col = (x, y, z) => {
        const ubre = entre(-0.68, -0.6, x) * entre(-0.2, -0.27, x) * entre(0.74, 0.69, y) * entre(0.19, 0.15, Math.abs(z)), hoc = entre(1.31, 1.345, x) * entre(1.16, 1.12, y); if (hoc > 0.5) return [c.hoc, AC.piel]; if (ubre > 0.5) return [0xb98a78, AC.piel];
        if (fri) { const cara = x > 1.02 ? (Math.abs(z) < 0.035 + 0.05 * entre(1.25, 1.1, y) ? -1 : 1) : 0, m = cara || mancha3(x + 0.3, y, z * 0.9, 4.1, 1.3) + 0.12; const n = Math.min(m, (y - 0.5) * 6, y < 0.78 ? m - 0.5 : 9); return [mezclaRgb(c.pelo, c.osc, entre(-0.05, 0.09, n + 0.05 * Math.sin(x * 61 + y * 40) * Math.sin(z * 55 + y * 31))), pe]; }
        return [mezclaRgb(c.pelo, c.osc, Math.min(1, entre(0.6, 0.35, y) * 0.6 + entre(0.55, 1, x) * 0.5)).map(v => v * (0.95 + 0.06 * Math.sin(x * 23 + y * 17) * Math.sin(z * 19 + y * 13))), pe];
      };
      const l = [{ geo: piel(f, [-1.0, 0.52, -0.42, 1.0, 1.52, 0.42], 0.05), color: col }, { geo: piel(f, [0.95, 0.94, -0.16, 1.42, 1.5, 0.16], 0.026), color: col }];
      for (const q of patas) { const { k, p } = puntosPata(q), x0 = Math.min(k[0], p[0]) - 0.11; l.push({ geo: piel(f, [x0, 0.04, q.z - 0.09, x0 + 0.32, 0.57, q.z + 0.09], 0.028), color: col }); }
      const C = new Pieza(), y = (a, b, z) => [a - K.cuello[0], b - K.cuello[1], z], or = fri ? c.osc : c.pelo;
      for (const s of [-1, 1]) {
        C.esfera(or, pe, y(1.03, 1.345, s * 0.175), [0.022, 0.05, 0.1], [s * 0.25, s * 0.2, 0], true); C.esfera(0xb98a78, AC.piel, y(1.045, 1.342, s * 0.18), [0.014, 0.034, 0.075], [s * 0.25, s * 0.2, 0]);
        C.caja(0xe0b21a, AC.plast, y(1.055, 1.31, s * 0.19), [0.006, 0.06, 0.05], 0.004); C.esfera(0x0b0908, AC.plast, y(1.15, 1.315, s * 0.093), [0.02, 0.017, 0.011]); C.esfera(0x120c0a, AC.mate, y(1.372, 1.075, s * 0.036), [0.012, 0.014, 0.014]);
        if (c.cuernos) { const n = [[1.02, 1.42, 0.06], [1.02, 1.46, 0.16], [1.07, 1.52, 0.235], [1.13, 1.61, 0.24]]; for (let i = 0; i < 3; i++) C.capsula(i < 2 ? 0xc9bb98 : 0x4a4034, AC.hueso, y(n[i][0], n[i][1], s * n[i][2]), y(n[i + 1][0], n[i + 1][1], s * n[i + 1][2]), 0.028 - i * 0.007, 0.021 - i * 0.008, 9); }
      }
      C.capsula(0x2a1a16, AC.cuero, y(1.36, 1.02, 0.03), y(1.25, 1.03, 0.07), 0.005, 0.004, 5); C.capsula(0x2a1a16, AC.cuero, y(1.36, 1.02, -0.03), y(1.25, 1.03, -0.07), 0.005, 0.004, 5);
      l.push({ hecha: C.cierra(), m: R[1], pesos: 1 });
      patas.forEach((q, i) => { const { p } = puntosPata(q), H = new Pieza(); for (const s of [-1, 1]) H.esfera(0x1d1814, AC.hueso, [p[0] + 0.04, 0.043, q.z + s * 0.026], [0.062, 0.048, 0.027], null, true); l.push({ hecha: H.cierra(), pesos: 3 + i * 2 }); });
      return l;
    });
    const T = new Pieza(), pc = fri ? c.osc : c.pelo; T.capsula(pc, pe, [0, 0, 0], [-0.045, -0.12, 0], 0.036, 0.024, 9); T.capsula(pc, pe, [-0.045, -0.12, 0], [-0.03, -0.62, 0], 0.024, 0.013, 9);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, u = Math.cos(a), w = Math.sin(a); mechon(T, [V3(-0.03, -0.58, 0), V3(-0.03 + u * 0.028, -0.68, w * 0.028), V3(-0.03 + u * 0.014, -0.84 - 0.03 * Math.sin(i * 5), w * 0.014)], 0.026, V3(u, 0, w), fri ? c.pelo : c.osc, pe, 4); }
    return { ...cuerpo, cola: T.cierra() };
  });
}
function figVaca(color, op) {
  const claves = Object.keys(VACAS), n = turno('vaca', 6), cual = VACAS[op.modelo] ? op.modelo : claves[n % 3], e = [1, 0.96, 1.02, 0.94, 1.03, 0.98][n], G = geosVaca(cual), grupo = new THREE.Group(), esc = new THREE.Group(), raiz = new THREE.Group(), paso = hazPaso(7);
  esc.scale.setScalar(e); esc.position.x = -0.22; grupo.add(esc); esc.add(raiz);
  const q = { ...montaAnimal(G, color, raiz, VACA, hazPatas(VACA, PASO4, 1, 0.85)), cabeceo: 0.04 }, cola = colaDe(raiz, G.cola, -0.9, 1.25); let fase = n * 1.3;
  function ponRuedas(avance = 0, direccion = 0, vel) { const mv = paso(avance, vel), zanc = clamp(0.95 + 0.42 * mv.v, 1, 2.8) * e; fase += mv.ds / zanc * TAU; andaCuatro(q, fase, suave(mv.v / 0.35), zanc / e); cola.rotation.x = 0.16 * Math.sin(fase * 0.5 + 1); }
  ponRuedas(0, 0, 0);
  return figura('vaca', grupo, { ojo: ojoDe('vaca', e), ponRuedas, modelo: 'Vaca ' + VACAS[cual].nombre, clave: cual });
}

// ---------- Persona en silla de ruedas ----------
// Silla manual de las que mueve quien va sentado. Las manos cogen el aro y van con él mientras empujan; luego vuelven atrás por el aire.
const SILLA = { R: 0.305, aro: 0.27, xr: -0.06, z: 0.285, r: 0.07, xd: 0.36, zd: 0.21, cadera: [-0.06, 0.565] };
const geosSilla = () => fig('silla', () => {
  const S = SILLA, N = 0x1b1c1f, c = 0x8f1f26, P = new Pieza(), me = AC.laca;
  P.caja(N, AC.tela, [0.09, 0.475, 0], [0.42, 0.05, 0.4], 0.022, [0, 0, 0.05], 5); P.caja(N, AC.tela, [-0.185, 0.7, 0], [0.035, 0.36, 0.38], 0.015, [0, 0, 0.12], 5);
  for (const s of [-1, 1]) {
    const z = s * 0.2, t = (a, b, r = 0.0125) => P.capsula(c, me, [a[0], a[1], z], [b[0], b[1], z], r, r, 9);
    t([-0.15, 0.44], [0.31, 0.46]); t([0.31, 0.46], [0.42, 0.16]); t([-0.15, 0.44], [-0.21, 0.92]); t([-0.13, 0.27], [0.33, 0.25]); t([-0.13, 0.27], [-0.15, 0.44]); t([0.33, 0.25], [0.3, 0.46]);
    P.capsula(N, AC.goma, [-0.212, 0.925, z], [-0.3, 0.935, z], 0.016, 0.016, 9);      // empuñadura
    P.caja(0x26282c, AC.plast, [0.02, 0.585, s * 0.222], [0.3, 0.15, 0.008], 0.004); P.tubo(0x9a9da2, AC.metal, [S.xr, S.R, s * 0.18], [S.xr, S.R, s * 0.3], 0.014, 10);
    P.capsula(0x9a9da2, AC.metal, [S.xd - 0.03, 0.25, s * S.zd], [S.xd - 0.03, 0.16, s * S.zd], 0.014, 0.014, 8);
    P.caja(0x33363b, AC.plast, [0.47, 0.125, s * 0.1], [0.17, 0.014, 0.14], 0.006, [0, 0, 0.12]);
  }
  P.tubo(c, me, [S.xr, S.R, -0.2], [S.xr, S.R, 0.2], 0.013, 10); P.tubo(c, me, [0.42, 0.16, -0.2], [0.42, 0.16, 0.2], 0.011, 8);
  const D = new Pieza(); D.hecha(geoRuedaFina(S.R, 0.013, 18)); D.toro(0xc9ccd1, AC.metal, [0, 0, 0.03], S.aro, 0.0085, null, 8, 34); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, q = [Math.cos(a) * S.aro, Math.sin(a) * S.aro]; D.tubo(0x9a9da2, AC.metal, [q[0], q[1], 0], [q[0], q[1], 0.03], 0.004, 5); }
  const F = new Pieza(); F.torno(0x17181a, AC.goma, [[0.04, -0.013], [S.r * 0.93, -0.014], [S.r, -0.008], [S.r, 0.008], [S.r * 0.93, 0.014], [0.04, 0.013]], new THREE.Matrix4().makeRotationX(Math.PI / 2), 22); F.tubo(0x9a9da2, AC.plast, [0, 0, -0.011], [0, 0, 0.011], 0.045, 16); F.caja(N, AC.plast, [0.022, 0, 0], [0.02, 0.02, 0.026], 0.004);
  const H = new Pieza(); for (const s of [-1, 1]) H.capsula(0x2a2c30, AC.metal, [-0.03, 0, s * 0.02], [0, 0.09, s * 0.02], 0.007, 0.008, 6); H.capsula(0x2a2c30, AC.metal, [0, 0.09, -0.02], [0, 0.09, 0.02], 0.009, 0.009, 6);
  return { cuadro: P.cierra(), rueda: D.cierra(), loca: F.cierra(), horquilla: H.cierra() };
});
function figSilla(color, op) {
  const S = SILLA, a = aspectoDe('silla_ruedas', op.modelo, 3), G = geosSilla(), m = matFig(color), grupo = new THREE.Group(), paso = hazPaso(3), rued = [], locas = [];
  mallaFig(G.cuadro, m, grupo);
  for (const s of [-1, 1]) {
    const r = new THREE.Group(); r.position.set(S.xr, S.R, s * S.z); r.rotation.x = -s * 0.035; if (s < 0) r.scale.z = -1; grupo.add(r); rued.push(mallaFig(G.rueda, m, r));
    const h = new THREE.Group(); h.position.set(S.xd - 0.03, 0, s * S.zd); grupo.add(h); mallaFig(G.horquilla, m, h, 0, S.r, 0); locas.push({ h, l: mallaFig(G.loca, m, h, -0.03, S.r, 0) });
  }
  const p = creaPersona(a, color, undefined, undefined, undefined, { agarra: true }); p.cuerpo.position.set(S.cadera[0], S.cadera[1], 0); grupo.add(p.cuerpo);
  posa(p, 'pierna', s => [0.44, 0.215, s * 0.1], () => [0.5, 1, 0]);
  let av = 0, viva = 0; const T0 = 1.95, ARCO = 1.15, CICLO = ARCO * S.R * 2.6;      // del aro (rad): por dónde lo coge, cuánto lo acompaña y cada cuántos metros empuja
  function ponRuedas(avance = 0, direccion = 0, vel) {
    const mv = paso(avance, vel); av += mv.ds; viva += (suave(mv.v / 0.25) - viva) * Math.min(1, mv.dt * 6);
    for (const r of rued) r.rotation.z = -av / S.R; const d = clamp((direccion || 0) * 1.6, -0.9, 0.9); for (const q of locas) { q.h.rotation.y = d; q.l.rotation.z = -av / S.r; }
    const u = ((av / CICLO) % 1 + 1) % 1, emp = ARCO * S.R / CICLO; let th, sube = 0, w = 0;
    if (u < emp) { w = u / emp; th = T0 - ARCO * w; } else { w = (u - emp) / (1 - emp); th = T0 - ARCO + ARCO * suave(w); sube = 0.055 * Math.sin(Math.PI * w); w = 1 - suave(w); }
    th = T0 - ARCO * 0.45 + (th - T0 + ARCO * 0.45) * viva; const r = S.aro + 0.062 + sube * viva, echa = 0.05 + 0.13 * w * viva;
    p.cuerpo.rotation.z = -echa; p.cabeza.rotation.z = echa * 0.8;
    posa(p, 'pierna', s => [0.44, 0.215, s * 0.1], () => [0.5, 1, 0]);
    posa(p, 'brazo', s => [S.xr + Math.cos(th) * r, S.R + Math.sin(th) * r, s * (S.z + 0.035 + sube * 0.4)], s => [-1, 0.1, s * 0.75]);
  }
  ponRuedas(0, 0, 0);
  return figura('silla_ruedas', grupo, { ojo: ojoDe('silla_ruedas'), ponRuedas, ponInterior: si => { p.cabeza.visible = !si; }, modelo: 'Persona en silla de ruedas (' + a.nombre + ')', clave: a.clave });
}

// ---------- Tractor ----------
const TRACTOR = { xt: -1.15, Rt: 0.85, wt: 0.55, zt: 0.82, xd: 1.45, Rd: 0.52, wd: 0.36, zd: 0.8, cadera: [-0.76, 1.6], volante: [-0.36, 1.76], rotativo: [-0.3, 2.915, -0.5] };
// Rueda agrícola: goma ancha con tacos en espiga y llanta de disco con sus huecos. Eje en Z.
function geoRuedaTractor(R, w, rl, n) {
  const P = new Pieza(), h = w / 2, G = 0x131314;
  P.torno(G, AC.goma, [[rl * 0.97, -h * 0.5], [rl, -h * 0.85], [rl + 0.04, -h], [R * 0.82, -h], [R * 0.95, -h * 0.9], [R, -h * 0.66], [R, h * 0.66], [R * 0.95, h * 0.9], [R * 0.82, h], [rl + 0.04, h], [rl, h * 0.85], [rl * 0.97, h * 0.5]],
    new THREE.Matrix4().makeRotationX(Math.PI / 2), 36);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const a = (i + (s > 0 ? 0.5 : 0)) / n * TAU;
    P.pon(U.caja, new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(R + 0.006, 0, s * h * 0.42)).multiply(new THREE.Matrix4().makeRotationX(s * 0.6))
      .multiply(new THREE.Matrix4().makeScale(0.05, R * 0.085, h * 0.95)), G, AC.goma);
  }
  P.tubo(0xd9d6c8, AC.laca, [0, 0, -h * 0.5], [0, 0, h * 0.5], rl * 0.985, 28);
  P.tubo(0x8a8d92, AC.hierro, [0, 0, -h * 0.62], [0, 0, h * 0.62], rl * 0.34, 16);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = Math.cos(a) * rl * 0.24, y = Math.sin(a) * rl * 0.24; P.tubo(0x2a2c30, AC.hierro, [x, y, s * h * 0.6], [x, y, s * (h * 0.62 + 0.02)], 0.017, 6); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU, x = Math.cos(a) * rl * 0.68, y = Math.sin(a) * rl * 0.68; P.tubo(0x1d1e21, AC.mate, [x, y, s * (h * 0.5 - 0.004)], [x, y, s * (h * 0.5 + 0.004)], rl * 0.13, 10); }
  }
  return P.cierra();
}
// Varios cristales planos (cada uno, sus cuatro esquinas) en una sola geometría
function geoCristales(lista) {
  const pos = [];
  for (const [a, b, c, d] of lista) for (const p of [a, b, c, a, c, d]) pos.push(p[0], p[1], p[2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals();
  return g;
}
function geosTractor() {
  return fig('tractor', () => {
    const K = TRACTOR, N = 0x1b1c1f, G = 0x33363b, P = new Pieza();
    const cp = new THREE.Shape(); cp.moveTo(0.27, 0.98); cp.lineTo(1.97, 0.98); cp.quadraticCurveTo(2.02, 1.25, 1.94, 1.5); cp.quadraticCurveTo(1.9, 1.58, 1.76, 1.595); cp.quadraticCurveTo(1.0, 1.66, 0.27, 1.665); cp.closePath();
    P.pon(new THREE.ExtrudeGeometry(cp, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.05, bevelSegments: 4, curveSegments: 8 }), tras(0, 0, -0.31), BL, AC.lacaT);      // capó
    P.caja(0x0d0e0f, AC.plast, [1.02, 1.655, 0], [0.5, 0.02, 0.26], 0.008, null, 1);
    for (const s of [-1, 1]) {
      P.caja(0x0d0e0f, AC.plast, [1.3, 1.25, s * 0.397], [0.72, 0.3, 0.012], 0.005, null, 1); for (let i = 0; i < 6; i++) P.caja(0x2b2e33, AC.plast, [1.3, 1.135 + i * 0.046, s * 0.403], [0.72, 0.012, 0.014], 0.004, null, 1);
      P.caja(0x101113, AC.goma, [0.82, 1.3, s * 0.398], [0.01, 0.62, 0.008], 0.002, null, 1);
    }
    P.caja(BL, AC.lacaT, [0.13, 1.3, 0], [0.3, 0.8, 1], 0.1, null, 5);                                  // frente de la cabina
    P.caja(0x0d0e0f, AC.plast, [2.045, 1.3, 0], [0.06, 0.56, 0.62], 0.03, null, 1);                              // calandra
    for (const s of [-1, 1]) for (const y of [1.22, 1.36]) P.esfera(0x0d0e0f, AC.plast, [2.065, y, s * 0.2], [0.03, 0.07, 0.09]);
    P.caja(G, AC.hierro, [0.8, 0.82, 0], [2.6, 0.44, 0.46], 0.08, null, 2);                                      // motor y bastidor
    P.caja(G, AC.hierro, [-1, 0.86, 0], [1.15, 0.62, 0.72], 0.12, null, 2);                                      // cambio y puente trasero
    P.tubo(G, AC.hierro, [K.xt, K.Rt, -(K.zt - 0.2)], [K.xt, K.Rt, K.zt - 0.2], 0.12, 12);
    P.tubo(G, AC.hierro, [K.xd, K.Rd, -(K.zd - 0.14)], [K.xd, K.Rd, K.zd - 0.14], 0.065, 10);
    P.caja(G, AC.hierro, [K.xd, 0.66, 0], [0.34, 0.3, 0.34], 0.06, null, 2);
    P.caja(0x2b2e33, AC.hierro, [2.15, 0.82, 0], [0.2, 0.36, 0.72], 0.05, null, 2);                              // contrapesos
    // guardabarros de las ruedas traseras: chapa curvada con los cantos vueltos
    const banda = new THREE.LatheGeometry([[0.94, -0.25], [0.9, -0.285], [0.945, -0.3], [0.985, -0.27], [0.998, -0.15], [1.0, 0.06], [0.988, 0.24], [0.95, 0.3], [0.905, 0.29], [0.945, 0.24], [0.955, 0], [0.94, -0.25]].map(p => new THREE.Vector2(p[0] - 0.85 + K.Rt, p[1])), 30, 0.2 + Math.PI / 2, 2.42).rotateX(Math.PI / 2);
    for (const s of [-1, 1]) {
      P.pon(banda, new THREE.Matrix4().makeTranslation(K.xt, K.Rt, s * K.zt), BL, AC.lacaT);
      P.caja(BL, AC.lacaT, [K.xt - 0.03, 1.4, s * 0.6], [1.25, 0.76, 0.05], 0.02, null, 1);                      // costado de la cabina, bajo el cristal
      P.caja(N, AC.plast, [-0.12, 0.74, s * 0.47], [0.75, 0.32, 0.26], 0.07, null, 2);                            // depósito
      for (const y of [0.42, 0.7]) P.caja(N, AC.hierro, [-0.2, y, s * 0.68], [0.36, 0.03, 0.2], 0.01, null, 1);  // peldaños
      P.capsula(N, AC.hierro, [-0.03, 0.42, s * 0.76], [-0.03, 0.98, s * 0.6], 0.012); P.capsula(N, AC.hierro, [-0.37, 0.42, s * 0.76], [-0.37, 0.98, s * 0.6], 0.012);
      // montantes de la cabina
      const poste = (pt, r, a) => { for (let i = 1; i < pt.length; i++) P.capsula(N, AC.plast, [pt[i - 1][0], pt[i - 1][1], s * pt[i - 1][2]], [pt[i][0], pt[i][1], s * pt[i][2]], r, r, 6, a); };
      poste([[0.12, 1.06, 0.6], [0.09, 1.75, 0.61], [0.03, 2.3, 0.6], [-0.07, 2.72, 0.565]], 0.042, 0.8); poste([[-1.42, 1.72, 0.62], [-1.41, 2.25, 0.615], [-1.34, 2.72, 0.575]], 0.045, 0.85); poste([[-0.5, 1.06, 0.632], [-0.52, 1.75, 0.64], [-0.54, 2.3, 0.628], [-0.55, 2.72, 0.59]], 0.03, 0.7);
      poste([[0.09, 1.1, 0.628], [-0.47, 1.1, 0.645]], 0.022, 0.8); poste([[0.02, 2.62, 0.592], [-0.52, 2.64, 0.608]], 0.02, 0.8);      // marco de la puerta
      P.capsula(0x5a5e64, AC.metal, [-0.42, 1.52, s * 0.69], [-0.42, 1.68, s * 0.69], 0.011, 0.011, 6); P.caja(N, AC.plast, [-0.43, 1.6, s * 0.665], [0.05, 0.2, 0.03], 0.012, null, 1);      // tirador
      P.capsula(N, AC.plast, [0.12, 2.32, s * 0.655], [0.12, 1.86, s * 0.67], 0.009, 0.009, 6);                                                                           // asidero de subida
      // techo: faros de trabajo
      for (const [x, z] of [[0.262, 0.42], [-1.585, 0.42]]) { const d = Math.sign(x + 0.66); P.caja(N, AC.plast, [x - d * 0.03, 2.72, s * z], [0.075, 0.1, 0.17], 0.02, [0, 0, -d * 0.16], 1); P.caja(0xc9ced4, AC.cromo, [x + d * 0.004, 2.716, s * z], [0.016, 0.074, 0.14], 0.006, [0, 0, -d * 0.16], 1); }
      // retrovisores y pilotos traseros
      P.capsula(N, AC.hierro, [0.1, 2.06, s * 0.62], [0.2, 2.03, s * 0.98], 0.012); P.caja(N, AC.plast, [0.215, 2, s * 1.05], [0.04, 0.3, 0.18], 0.018, null, 1);
      P.caja(N, AC.plast, [-1.465, 1.6, s * 0.6], [0.05, 0.24, 0.13], 0.015, null, 1);
      P.capsula(G, AC.hierro, [-1.5, 0.62, s * 0.36], [-2.2, 0.56, s * 0.42], 0.035);                    // brazos del enganche
    }
    P.capsula(G, AC.hierro, [-1.5, 1.1, 0], [-2.15, 0.98, 0], 0.03); P.caja(G, AC.hierro, [-1.75, 0.5, 0], [0.5, 0.06, 0.12], 0.02, null, 1);
    P.caja(N, AC.plast, [-0.68, 1.03, 0], [1.6, 0.1, 1.24], 0.03, null, 2);                                      // suelo de la cabina
    P.caja(BL, AC.lacaT, [-1.43, 1.4, 0], [0.06, 0.76, 1.2], 0.02, null, 1);                                     // trasera, bajo el cristal
    P.caja(N, AC.plast, [-0.66, 2.725, 0], [1.74, 0.09, 1.3], 0.04, null, 2); P.caja(0xdedfdb, AC.laca, [-0.66, 2.835, 0], [1.86, 0.15, 1.42], 0.07, null, 4); P.caja(0xd2d3cf, AC.laca, [-0.75, 2.905, 0], [1.2, 0.06, 0.92], 0.028, null, 2); P.caja(0x3a3d42, AC.mate, [-0.66, 2.672, 0], [1.5, 0.025, 1.12], 0.01, null, 1);                      // techo
    const TE = 0x34373c;      // asiento con laterales y reposacabezas, reposabrazos con palanca, consola y pantalla
    P.caja(N, AC.plast, [-0.82, 1.24, 0], [0.34, 0.34, 0.34], 0.06, null, 2); P.caja(TE, AC.tela, [-0.79, 1.46, 0], [0.48, 0.12, 0.42], 0.055, [0, 0, 0.05], 2); P.caja(TE, AC.tela, [-1.05, 1.76, 0], [0.12, 0.62, 0.4], 0.055, [0, 0, 0.14], 2); P.caja(TE, AC.tela, [-1.13, 2.15, 0], [0.09, 0.17, 0.27], 0.04, [0, 0, 0.1], 1);
    for (const s of [-1, 1]) { P.caja(0x24262a, AC.cuero, [-0.79, 1.49, s * 0.215], [0.44, 0.13, 0.075], 0.035, [0, 0, 0.05], 1); P.caja(0x24262a, AC.cuero, [-1.02, 1.74, s * 0.2], [0.12, 0.5, 0.07], 0.034, [0, 0, 0.14], 1); }
    P.caja(0x24262a, AC.cuero, [-0.76, 1.7, 0.3], [0.42, 0.06, 0.09], 0.028, null, 1); P.capsula(N, AC.plast, [-0.6, 1.72, 0.3], [-0.58, 1.84, 0.3], 0.014, 0.022, 8);
    P.caja(0x3c4046, AC.plast, [-0.55, 1.32, 0.45], [1, 0.4, 0.2], 0.05, null, 2); for (let i = 0; i < 3; i++) { P.capsula(0x15171a, AC.metal, [-0.42 - i * 0.12, 1.5, 0.44], [-0.4 - i * 0.12, 1.62, 0.44], 0.006, 0.006, 5); P.esfera([0xb03a24, 0x2a2d31, 0xc79a1e][i], AC.plast, [-0.4 - i * 0.12, 1.635, 0.44], 0.017); }
    P.capsula(N, AC.plast, [-0.05, 1.7, 0.38], [-0.02, 1.86, 0.4], 0.012); P.caja(N, AC.plast, [-0.03, 1.94, 0.4], [0.03, 0.17, 0.24], 0.012, [0, -0.5, 0], 1); P.caja(0x2f5a6e, AC.visera, [-0.045, 1.94, 0.392], [0.012, 0.14, 0.2], 0.004, [0, -0.5, 0], 1);
    P.capsula(N, AC.plast, [0.17, 1.72, 0.05], [0.13, 2.14, -0.26], 0.009, 0.007, 6); P.capsula(0x0d0e0f, AC.goma, [0.142, 1.98, -0.02], [0.11, 2.3, -0.5], 0.008, 0.008, 5);      // limpiaparabrisas
    P.caja(N, AC.plast, [0, 1.5, 0], [0.26, 0.5, 0.56], 0.08, null, 2);                                           // salpicadero
    P.capsula(N, AC.plast, [-0.1, 1.61, 0], [K.volante[0], K.volante[1], 0], 0.026);
    P.toro(N, AC.plast, [K.volante[0] - 0.01, K.volante[1] + 0.006, 0], 0.19, 0.016, [-Math.PI / 2, -1.03, 0], 6, 20);      // volante
    P.tubo(N, AC.hierro, [0.45, 1.6, 0.3], [0.45, 2.78, 0.3], 0.034, 10); P.capsula(0x2a2c30, AC.hierro, [0.45, 1.75, 0.3], [0.45, 2.2, 0.3], 0.066);      // escape
    P.caja(PLACA, AC.plast, [-1.468, 1.2, 0], [0.012, 0.11, 0.34], 0.003, null, 1);
    P.tubo(N, AC.plast, [K.rotativo[0], K.rotativo[1] - 0.01, K.rotativo[2]], [K.rotativo[0], K.rotativo[1] + 0.03, K.rotativo[2]], 0.055, 12);
    const v = (x, y, z) => [x, y, z];
    const cristales = geoCristales([
      ...[[1.68, 0.105, 0.58, 2.25, 0.04, 0.585], [2.25, 0.04, 0.585, 2.7, -0.055, 0.56]].flatMap(([y0, x0, z0, y1, x1, z1]) => [0, 1, 2, 3, 4, 5].map(i => { const a = i / 3 - 1, b = (i + 1) / 3 - 1, q = u => 0.075 * (1 - u * u); return [v(x0 + q(a), y0, a * z0), v(x0 + q(b), y0, b * z0), v(x1 + q(b), y1, b * z1), v(x1 + q(a), y1, a * z1)]; })),
      ...[[1.78, -1.43, 0.59, 2.25, -1.42, 0.59], [2.25, -1.42, 0.59, 2.7, -1.35, 0.56]].flatMap(([y0, x0, z0, y1, x1, z1]) => [0, 1, 2, 3].map(i => { const a = i / 2 - 1, b = (i + 1) / 2 - 1, q = u => -0.05 * (1 - u * u); return [v(x0 + q(b), y0, b * z0), v(x0 + q(a), y0, a * z0), v(x1 + q(a), y1, a * z1), v(x1 + q(b), y1, b * z1)]; })),
      ...[-1, 1].flatMap(s => [
        [v(0.11, 1.12, s * 0.605), v(-0.5, 1.12, s * 0.635), v(-0.52, 1.75, s * 0.64), v(0.09, 1.75, s * 0.612)], [v(0.09, 1.75, s * 0.612), v(-0.52, 1.75, s * 0.64), v(-0.54, 2.3, s * 0.628), v(0.03, 2.3, s * 0.602)], [v(0.03, 2.3, s * 0.602), v(-0.54, 2.3, s * 0.628), v(-0.55, 2.7, s * 0.59), v(-0.07, 2.7, s * 0.567)],
        [v(-0.52, 1.78, s * 0.64), v(-1.42, 1.78, s * 0.622), v(-1.41, 2.25, s * 0.617), v(-0.54, 2.25, s * 0.63)], [v(-0.54, 2.25, s * 0.63), v(-1.41, 2.25, s * 0.617), v(-1.35, 2.7, s * 0.578), v(-0.55, 2.7, s * 0.59)]]),
    ]);
    return { cuerpo: P.cierra(), cristales, rt: geoRuedaTractor(K.Rt, K.wt, 0.47, 18), rd: geoRuedaTractor(K.Rd, K.wd, 0.29, 14) };
  });
}
function figTractor(color, op) {
  unidades();
  const V = VISION_EXTRA.tractor, K = TRACTOR, G = geosTractor(), m = matFig(color), grupo = new THREE.Group();
  mallaFig(G.cuerpo, m, grupo);
  const p = creaPersona({ ...ASPECTOS.adulto1, clave: 'tractorista', pant: 0x3a4250, zap: 0x2a2018, manga: true, capucha: false }, 0xffffff, null, 0x5a6b4a, undefined, { agarra: true }), conductor = p.cuerpo;      // quien conduce: sentado, con las manos en el volante
  p.cuerpo.position.set(K.cadera[0], K.cadera[1], 0); p.cuerpo.rotation.z = 0.06; grupo.add(p.cuerpo);
  posa(p, 'pierna', s => [-0.3, 1.17, s * 0.14], () => [0.3, 1, 0]); posa(p, 'brazo', s => [K.volante[0] - 0.04, K.volante[1] + 0.02, s * 0.17], s => [0, -1, s * 0.5]);
  const vidrio = mat('cubo:cristal', MATCUBO.cristal);
  const cristales = new THREE.Mesh(G.cristales, vidrio); cristales.renderOrder = 2; cristales.name = 'cristal'; grupo.add(quieta(cristales));
  const ruedas = [];
  for (const s of [-1, 1]) {
    ruedas.push({ malla: mallaFig(G.rt, m, grupo, K.xt, K.Rt, s * K.zt), r: K.Rt, pivote: null });
    const pivote = new THREE.Group(); pivote.position.set(K.xd, K.Rd, s * K.zd); grupo.add(pivote);
    ruedas.push({ malla: mallaFig(G.rd, m, pivote), r: K.Rd, pivote });
  }
  const espejos = {};
  for (const e of V.espejos) {
    const c = new THREE.Mesh(U.plano, matEspejo());
    c.position.set(e.pos[0] - 0.006, e.alto, -e.pos[1]); c.rotation.y = -Math.PI / 2; c.scale.set(0.16, 0.27, 1); c.name = 'espejo:' + e.n; grupo.add(quieta(c)); espejos[e.n] = c;
  }
  const L = hazLuces(), del = [1, 0, 0], tras = [-1, 0, 0];
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'intIzq' : 'intDer';
    L.lente(grupo, 'cruce', 'faro', [2.09, 1.36, s * 0.2], [0.02, 0.055, 0.075], 0.9, del);
    L.lente(grupo, 'carretera', 'faro', [2.09, 1.22, s * 0.2], [0.02, 0.055, 0.075], 1.3, del);
    L.lente(grupo, 'pos', 'posB', [2.085, 1.47, s * 0.26], [0.015, 0.02, 0.04], 0.3, del);
    L.lente(grupo, k, 'ambar', [0.15, 1.6, s * 0.66], [0.03, 0.05, 0.025], 0.55, [0.6, 0, s * 0.8]);
    L.lente(grupo, k, 'ambar', [-1.495, 1.54, s * 0.6], [0.015, 0.03, 0.05], 0.55, [-0.8, 0, s * 0.6]);
    L.lente(grupo, 'pos', 'roja', [-1.495, 1.67, s * 0.6], [0.015, 0.025, 0.05], 0.42, tras);
    L.lente(grupo, 'freno', 'freno', [-1.495, 1.605, s * 0.6], [0.015, 0.03, 0.05], 0.85, tras);
    L.lente(grupo, 'pos', 'posB', [0.27, 2.8, s * 0.62], [0.012, 0.02, 0.04], 0.26, del);      // gálibo, en el techo
    L.lente(grupo, 'pos', 'roja', [-1.595, 2.8, s * 0.62], [0.012, 0.02, 0.04], 0.3, tras);
  }
  const faros = hazFaros(grupo, 2.1, 1.36, [-0.2, 0.2], 0.9);
  const rot = hazRotativo(grupo, grupo, K.rotativo, op.rotativo !== false);
  function ponRuedas(avance = 0, direccion = 0) {
    for (const r of ruedas) { giraRueda(r.malla, avance / r.r); if (r.pivote) r.pivote.rotation.y = clamp(direccion, -0.7, 0.7); }
    rot.anima();
  }
  function ponLuces(e = {}) {
    const cruce = !!e.cruce, carr = !!e.carretera;
    L.enciende('cruce', cruce); L.enciende('carretera', carr); L.enciende('pos', hayAlumbrado(e));
    L.enciende('freno', !!e.freno); L.enciende('intIzq', !!e.intIzq); L.enciende('intDer', !!e.intDer);
    faros(cruce, carr);
    if (e.rotativo !== undefined) rot.pon(e.rotativo);
    rot.anima();
  }
  function ponInterior(si) { conductor.visible = !si; cristales.material = si ? matCristalDentro() : vidrio; }
  ponRuedas(0, 0); ponLuces({});
  return figura('tractor', grupo, { ojo: ojoDe('tractor'), espejos, ponRuedas, ponLuces, ponInterior, modelo: 'Tractor agrícola', clave: 'tractor' });
}

// ---------- Vehículos de urgencia: ambulancia y policía ----------
// Parten de la furgoneta y del turismo de siempre, con su librea (rótulos dibujados en un lienzo) y las luces azules.
const BLANCO_OFICIAL = 0xf1f1ee, AMARILLO_OFICIAL = 0xf2cf1d;
function matRotulo(clave, w, h, pinta) {
  return mat('rotulo:' + clave, () => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    pinta(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  });
}
// Estrella de la vida: seis brazos azules
function estrellaVida(x, cx, cy, r) {
  x.save(); x.translate(cx, cy); x.fillStyle = '#1b4fa3';
  for (let i = 0; i < 3; i++) { x.fillRect(-r * 0.27, -r, r * 0.54, 2 * r); x.rotate(Math.PI / 3); }
  x.fillStyle = '#ffffff'; x.fillRect(-r * 0.045, -r * 0.62, r * 0.09, r * 1.24);
  x.restore();
}
const LETRA = ' "Arial Black", "Helvetica Neue", Arial, sans-serif';
// Costado de la ambulancia (2048 × 768, transparente): u va de la trasera (izquierda) al morro; alReves la dibuja al contrario para el
// otro costado. Franja reflectante de cuadros, letrero grande arriba y estrella en el panel de atrás.
function pintaCostadoAmb(x, w, h, alReves) {
  const X = (u, an = 0) => (alReves ? w - u - an : u), nar = '#e2481c', ama = '#ffd21f', c = h * 0.105, n = Math.round(w / (c * 2.1));
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { x.fillStyle = (i + j) % 2 ? ama : nar; x.fillRect(X(i * w / n, w / n) - 0.5, h * 0.655 + j * c, w / n + 1, c + 1); }
  x.fillStyle = nar; x.fillRect(0, h * 0.63, w, h * 0.014); x.fillRect(0, h * 0.876, w, h * 0.014);
  x.fillStyle = '#d23c17'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 ' + Math.round(h * 0.15) + 'px' + LETRA;
  x.fillText('AMBULANCIA', X(w * 0.42), h * 0.085, w * 0.5);
  estrellaVida(x, X(w * 0.19), h * 0.4, h * 0.15);
}
// Trasera: letrero sobre las lunas y espigas reflectantes abajo
function pintaTraseraAmb(x, w, h) {
  x.fillStyle = '#d23c17'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 ' + Math.round(h * 0.085) + 'px' + LETRA;
  x.fillText('AMBULANCIA', w / 2, h * 0.06, w * 0.86);
  const y0 = h * 0.62, a = h * 0.36, p = w / 9;
  x.save(); x.beginPath(); x.rect(0, y0, w, a); x.clip(); x.fillStyle = '#ffd21f'; x.fillRect(0, y0, w, a); x.fillStyle = '#d8281a';
  for (let i = -5; i < 9; i++) for (const s of [-1, 1]) {
    x.save(); x.beginPath(); x.rect(s < 0 ? 0 : w / 2, y0, w / 2, a); x.clip();
    const q = w / 2 + s * i * p; x.beginPath(); x.moveTo(q, y0); x.lineTo(q + s * p / 2, y0); x.lineTo(q + s * (p / 2 + a), y0 + a); x.lineTo(q + s * a, y0 + a); x.closePath(); x.fill(); x.restore();
  }
  x.restore();
}
function pintaPolicia(x, w, h) {
  const c = h * 0.2, n = Math.round(w / c);
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { x.fillStyle = (i + j) % 2 ? '#f4f4f2' : '#14357f'; x.fillRect(i * w / n, h - (2 - j) * c, w / n + 1, c + 1); }
  x.fillStyle = '#14357f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 ' + Math.round(h * 0.5) + 'px' + LETRA;
  x.fillText('POLICÍA', w / 2, h * 0.29, w * 0.8);
}
const planoRotulo = (m, ancho, alto, x, y, z, giroY) => { const o = sinRayo(new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), m)); o.position.set(x, y, z); o.rotation.y = giroY; o.renderOrder = 1; o.name = 'rotulo'; return quieta(o); };

// Todos los triángulos de unos cubos, seguidos (para las sondas), y lo más alto que hay sobre el punto (x, z)
function sopa(l) {
  let n = 0; for (const c of l) n += (c.geo.index ? c.geo.index.count : c.geo.attributes.position.count) * 3;
  const a = new Float32Array(n); let k = 0;
  for (const c of l) { const P = c.geo.attributes.position, ix = c.geo.index, num = ix ? ix.count : P.count; for (let i = 0; i < num; i++, k += 3) { const j = ix ? ix.getX(i) : i; a[k] = P.getX(j); a[k + 1] = P.getY(j); a[k + 2] = P.getZ(j); } }
  return a;
}
function alturaEn(todo, x, z) {
  let y = null;
  for (let a = 0; a < todo.length; a += 9) {
    const ax = todo[a], az = todo[a + 2], bx = todo[a + 3], bz = todo[a + 5], cx = todo[a + 6], cz = todo[a + 8];
    if ((x < ax && x < bx && x < cx) || (x > ax && x > bx && x > cx) || (z < az && z < bz && z < cz) || (z > az && z > bz && z > cz)) continue;
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-12) continue;
    const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, l3 = 1 - l1 - l2;
    if (l1 < 0 || l2 < 0 || l3 < 0) continue;
    const w = l1 * todo[a + 1] + l2 * todo[a + 4] + l3 * todo[a + 7]; if (y === null || w > y) y = w;
  }
  return y;
}
// Vinilo pegado a la chapa: una rejilla de nu × nv puntos que sigue la superficie que encuentra «toca(u, v)» (la tercera coordenada; null
// = ahí no hay chapa o está en otro plano, y ese trozo se deja sin cubrir). eje 2: costado (u = x); eje 0: trasera (u = z). s: hacia dónde mira.
function geoVinilo(toca, eje, s, u0, u1, v0, v1, nu, nv, aire = 0.008) {
  const pos = [], uv = [], ix = [], vale = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = u0 + (u1 - u0) * i / nu, v = v0 + (v1 - v0) * j / nv, w = toca(u, v), q = (w ?? 0) + s * aire;
    vale.push(w != null); if (eje === 2) pos.push(u, v, q); else pos.push(q, v, u); uv.push(eje === 2 ? (s > 0 ? i / nu : 1 - i / nu) : (s < 0 ? i / nu : 1 - i / nu), j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; if (!(vale[a] && vale[b] && vale[c] && vale[d])) continue;
    if ((eje === 2) === (s > 0)) ix.push(a, b, c, a, c, d); else ix.push(a, c, b, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
const ESC_AMB = [TIPOS_EXTRA.ambulancia.L / TIPOS.furgo.L, 1.05, TIPOS_EXTRA.ambulancia.W / TIPOS.furgo.W];
// Lo que se le añade al furgón para hacerlo ambulancia: vinilos pegados a la chapa y a qué altura van las luces del techo
function extrasAmbulancia(pl) {
  if (pl.ambulancia) return pl.ambulancia;
  const dura = pl.cubos.filter(c => c.tipo === 'pintura' || c.tipo === 'cristal'), todo = sopa(pl.cubos), piel = sopa(dura), sz = hazSonda(piel, 2), sx = hazSonda(piel, 0), v = [];
  // de cada punto se toma lo más saliente de alrededor (los tiradores y las juntas de las puertas no rompen el vinilo); donde hay ventanilla, nada
  const fuera = (f, d, vale) => { let m = null; for (const [a, b] of [[0, 0], [-0.06, 0], [0.06, 0], [0, 0.05], [0, -0.05]]) { const w = f(a, b); if (w != null && (m == null || w * d > m * d)) m = w; } return m != null && vale(m) ? m : null; };
  for (const s of [-1, 1]) v.push(['amb' + (s > 0 ? 'Der' : 'Izq'), geoVinilo((x, y) => {
    if (y > 1.27 && y < 2.03 && x > -0.96) return null;
    return fuera((a, b) => sz(x + a, y + b, s), s, z => z * s > (y < 1.5 ? 0.88 : 0.88 - (y - 1.5) * 0.28));
  }, 2, s, -2.36, 1.5, 0.83, 2.28, 58, 30)]);
  v.push(['ambTras', geoVinilo((z, y) => (y > 1.17 && y < 1.97 ? null : fuera((a, b) => sx(y + b, z + a, -1), -1, x => x < -2.5)), 0, -1, -0.74, 0.74, 0.6, 2.24, 22, 26)]);
  return (pl.ambulancia = { v, del: alturaEn(todo, 1.02, 0) ?? pl.alto, tras: alturaEn(todo, -2.42, 0.6) ?? pl.alto });
}
function figAmbulancia(color, op) {
  unidades();
  const amarilla = op.modelo === 'amarilla', base = creaVehiculo('furgo', amarilla ? AMARILLO_OFICIAL : BLANCO_OFICIAL, op.maqueta ? { maqueta: true } : { modelo: 'furgon' });
  const g = base.grupo, grupo = new THREE.Group(), L2 = TIPOS.furgo.L / 2, W2 = TIPOS.furgo.W / 2, techo = 2.35, maq = g.children.find(o => o.name === 'maqueta') || g;
  g.scale.set(ESC_AMB[0], ESC_AMB[1], ESC_AMB[2]); g.name = 'furgoneta'; grupo.add(g);
  const vin = { ambDer: () => matRotulo('ambDer', 2048, 768, (x, w, h) => pintaCostadoAmb(x, w, h, false)), ambIzq: () => matRotulo('ambIzq', 2048, 768, (x, w, h) => pintaCostadoAmb(x, w, h, true)), ambTras: () => matRotulo('ambTras', 1024, 1130, pintaTraseraAmb) };
  // sobre la maqueta (mientras llega el modelo): los mismos vinilos, planos
  maq.add(planoRotulo(vin.ambDer(), 3.86, 1.45, -0.43, 1.45, W2 + 0.009, 0), planoRotulo(vin.ambIzq(), 3.86, 1.45, -0.43, 1.45, -W2 - 0.009, Math.PI), planoRotulo(vin.ambTras(), 1.48, 1.64, -L2 - 0.009, 1.4, 0, -Math.PI / 2));
  // puente de luces delante, dos módulos detrás y dos destellos en la calandra
  const del = new THREE.Group(), tras = new THREE.Group(); del.position.set(1.5, techo, 0); tras.position.set(-2.5, techo, 0); g.add(del, tras);
  mallaFig(fig('puenteAmb', () => {
    const P = new Pieza();
    P.caja(0x1b1c1f, AC.plast, [0, 0.035, 0], [0.34, 0.05, 1.5], 0.022, null, 5); P.caja(0xe6e7e4, AC.plast, [0, 0.095, 0], [0.29, 0.085, 0.3], 0.03, null, 5);
    for (const s of [-1, 1]) P.caja(0x1b1c1f, AC.plast, [0, -0.02, s * 0.6], [0.16, 0.1, 0.06], 0.02);
    return P.cierra();
  }), matFig(0xffffff), del);
  mallaFig(fig('modulosAmb', () => { const P = new Pieza(); for (const s of [-1, 1]) P.caja(0x1b1c1f, AC.plast, [0, 0.005, s * 0.55], [0.18, 0.05, 0.32], 0.015); return P.cierra(); }), matFig(0xffffff), tras);
  const az = hazAzules(del, g, [{ c: [0, 0.1, -0.44], t: [0.3, 0.1, 0.58], lado: -1 }, { c: [0, 0.1, 0.44], t: [0.3, 0.1, 0.58], lado: 1 },
    { c: [0, 0.065, -0.55], t: [0.15, 0.08, 0.28], lado: 1, tam: 1.2, en: tras }, { c: [0, 0.065, 0.55], t: [0.15, 0.08, 0.28], lado: -1, tam: 1.2, en: tras },
    { c: [L2 - 0.03, 0.735, -0.27], t: [0.03, 0.05, 0.14], lado: 1, tam: 0.8, en: g }, { c: [L2 - 0.03, 0.735, 0.27], t: [0.03, 0.05, 0.14], lado: -1, tam: 0.8, en: g },
  ], techo, op.emergenciaAzul !== false);
  const listo = base.listo.then(ok => (!ok ? false : pidePlantilla('furgon').then(pl => {
    const X = extrasAmbulancia(pl), real = g.children.find(o => o.name === 'modelo:furgon');
    del.position.set(1.02, X.del + 0.03, 0); tras.position.set(-2.42, X.tras + 0.01, 0); az.sube(X.del);
    if (real) for (const [k, geo] of X.v) { const r = sinRayo(new THREE.Mesh(geo, vin[k]())); r.renderOrder = 3; r.name = 'rotulo'; Object.assign(r.userData, g.userData); real.add(quieta(r)); }
    return true;
  })));
  const ojo = base.ojo.clone().multiply(V3(ESC_AMB[0], ESC_AMB[1], ESC_AMB[2]));
  function ponLuces(e = {}) { base.ponLuces(e); if (e.emergenciaAzul !== undefined) az.pon(e.emergenciaAzul); az.anima(); }
  const ponRuedas = (avance = 0, direccion = 0) => base.ponRuedas(avance / ESC_AMB[1], direccion);
  return figura('ambulancia', grupo, { ojo, espejos: base.espejos, ponRuedas, ponLuces, listo, ponInterior: base.ponInterior, modelo: 'Ambulancia', clave: amarilla ? 'amarilla' : 'blanca' });
}

// Lo que se le añade a cada modelo de turismo para hacerlo coche patrulla: a qué altura queda el techo (para el puente de luces)
// y un rótulo por costado, pegado a la chapa de las puertas.
function extrasPolicia(pl) {
  if (pl.policia) return pl.policia;
  const todo = sopa(pl.cubos), chapa = sopa(pl.cubos.filter(c => c.tipo === 'pintura' || c.tipo === 'tinte'));
  const altura = (x, z) => alturaEn(todo, x, z);      // lo más alto del coche sobre ese punto
  const x = -0.25, techo = Math.max(altura(x, 0) ?? 0, altura(x, 0.3) ?? 0, altura(x, -0.3) ?? 0) || pl.alto;
  // rótulos: una rejilla que sigue la chapa de las puertas, justo por debajo de las ventanillas
  const sonda = chapa.length ? hazSonda(chapa, 2) : null, rotulos = [];
  if (sonda) for (const s of [-1, 1]) {
    const H = pl.alto, ref = sonda(0.2, 0.45 * H, s) ?? sonda(-0.3, 0.45 * H, s);
    if (ref == null) continue;
    let tope = 0.45 * H;      // hasta dónde sube la chapa de las puertas (donde empieza el cristal)
    for (const xp of [0.35, -0.45]) { let y = 0.45 * H; while (y < 0.75 * H) { const z = sonda(xp, y + 0.02, s); if (z == null || Math.abs(z - ref) > 0.1) break; y += 0.02; } tope = xp === 0.35 ? y : Math.min(tope, y); }
    const y1 = tope - 0.03, y0 = y1 - 0.36, x0 = -0.82, x1 = 0.68, nx = 14, ny = 4, pos = [], uv = [], ix = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const px = x0 + (x1 - x0) * i / nx, py = y0 + (y1 - y0) * j / ny;
      let z = sonda(px, py, s); if (z == null || Math.abs(z - ref) > 0.12) z = ref;
      pos.push(px, py, z + s * 0.012); uv.push(s > 0 ? i / nx : 1 - i / nx, j / ny);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 2, d = a + nx + 1;
      if (s > 0) ix.push(a, b, c, a, c, d); else ix.push(a, c, b, a, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); g.computeVertexNormals();
    rotulos.push(g);
  }
  return (pl.policia = { x, techo, rotulos });
}
const matPolicia = () => matRotulo('policia', 1024, 256, pintaPolicia);
function figPolicia(color, op) {
  unidades();
  const lista = (MODELOS.turismo || []).map(q => q.clave), clave = op.maqueta || !lista.length ? null : lista.includes(op.modelo) ? op.modelo : lista.includes('tucson') ? 'tucson' : lista[0];
  const base = creaVehiculo('turismo', BLANCO_OFICIAL, clave ? { modelo: clave } : { maqueta: true }), g = base.grupo;
  g.name = 'vehiculo:policia';
  // puente de luces: empieza sobre el techo de la maqueta y, al llegar el modelo, se sube al suyo
  const puente = new THREE.Group(); puente.position.set(-0.3, 1.455, 0); g.add(puente);
  mallaFig(fig('puentePol', () => {
    const P = new Pieza();
    P.caja(0x1b1c1f, AC.plast, [0, 0.03, 0], [0.3, 0.05, 1.12], 0.02); P.caja(0xe6e7e4, AC.plast, [0, 0.085, 0], [0.24, 0.085, 0.22], 0.03);
    for (const s of [-1, 1]) P.caja(0x1b1c1f, AC.plast, [0, -0.01, s * 0.46], [0.1, 0.09, 0.05], 0.015);      // patas
    return P.cierra();
  }), matFig(0xffffff), puente);
  const az = hazAzules(puente, g, [{ c: [0, 0.09, -0.335], t: [0.26, 0.1, 0.44], lado: -1 }, { c: [0, 0.09, 0.335], t: [0.26, 0.1, 0.44], lado: 1 }], 1.5, op.emergenciaAzul !== false);
  const maq = g.children.find(o => o.name === 'maqueta'), W2 = TIPOS.turismo.W / 2;
  if (maq) for (const s of [-1, 1]) maq.add(planoRotulo(matPolicia(), 1.5, 0.375, -0.05, 0.6, s * (W2 + 0.009), s > 0 ? 0 : Math.PI));
  const listo = base.listo.then(ok => (!ok ? false : pidePlantilla(clave).then(pl => {
    const X = extrasPolicia(pl), real = g.children.find(o => o.name === 'modelo:' + clave);
    puente.position.set(X.x, X.techo, 0); az.sube(X.techo);
    if (real) for (const geo of X.rotulos) { const r = sinRayo(new THREE.Mesh(geo, matPolicia())); r.renderOrder = 1; r.name = 'rotulo'; Object.assign(r.userData, g.userData); real.add(quieta(r)); }
    return true;
  })));
  function ponLuces(e = {}) { base.ponLuces(e); if (e.emergenciaAzul !== undefined) az.pon(e.emergenciaAzul); az.anima(); }
  return { ...base, tipo: 'policia', listo, ponLuces, modelo: 'Policía (' + base.modelo + ')' };
}

// ---------- Camión de bomberos (autobomba) ----------
// Sale de la cabeza tractora: se le quitan los emblemas y lo de detrás de las ruedas, se le baja el techo alto de la cabina y se le pone encima
// un cuerpo de armarios con persianas, escalera, luces azules y librea sin emblemas. XB: lo que va adelantada la cabina respecto al centro.
const XB = 0.5, TECHO_B = 2.98, ROJO_BOMBEROS = 0xa80f0c;
const bajaTecho = y => (y > TECHO_B ? TECHO_B + (y - TECHO_B) * 0.42 : y);
function sinEmblemas(geo, metal) {
  const P = geo.attributes.position, ix = geo.index, n = ix ? ix.count : P.count, l = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i += 3) {
    const v = [0, 1, 2].map(k => (ix ? ix.getX(i + k) : i + k)), x = (P.getX(v[0]) + P.getX(v[1]) + P.getX(v[2])) / 3, y = (P.getY(v[0]) + P.getY(v[1]) + P.getY(v[2])) / 3, z = Math.abs((P.getZ(v[0]) + P.getZ(v[1]) + P.getZ(v[2])) / 3);
    if (x < -2.7) continue; if (metal && x > 2.8 && ((y > 1.49 && y < 1.71 && z < 0.28) || (y > 2.085 && y < 2.18 && z > 0.64 && z < 0.88))) continue; if (metal && ((x > 2.7 && y < 0.68 && z < 0.36) || (z > 0.95 && x < 0.9 && x > -2 && y > 0.4 && y < 1.1))) continue;
    l.push(...v);
  }
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  const pos = P.clone(); for (let i = 0; i < pos.count; i++) pos.setY(i, bajaTecho(pos.getY(i))); g.setAttribute('position', pos); g.setIndex(l); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
function pintaTraseraBomb(x, w, h) {      // franjas inclinadas amarillas y rojas, como las de la trasera de los vehículos de urgencia
  x.fillStyle = '#a80f0c'; x.fillRect(0, 0, w, h); x.fillStyle = '#d9e021'; const p = w / 6;
  for (const s of [-1, 1]) { x.save(); x.beginPath(); x.rect(s < 0 ? 0 : w / 2, 0, w / 2, h); x.clip(); for (let i = -8; i < 10; i++) { const a = w / 2 + s * i * p; x.beginPath(); x.moveTo(a, h); x.lineTo(a + s * p / 2, h); x.lineTo(a + s * (p / 2 - h), 0); x.lineTo(a - s * h, 0); x.fill(); } x.restore(); }
}
const pintaTexto = (t, fondo) => (x, w, h) => { if (fondo) { x.fillStyle = fondo; x.fillRect(0, 0, w, h); } x.fillStyle = '#f4f4f2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 ' + Math.round(h * 0.74) + 'px' + LETRA; x.fillText(t, w / 2, h * 0.54, w * 0.96); };
const pintaBanda = (x, w, h) => { x.fillStyle = '#f0f0ec'; x.fillRect(0, 0, w, h); x.fillStyle = '#d9e021'; x.fillRect(0, h * 0.3, w, h * 0.7); };
const geosBomberos = () => fig('bomberos', () => {
  const P = new Pieza(), Q = 0xffffff, LT = AC.lacaT, N = 0x17181b, AL = 0xa9adb2, x0 = -3.36, x1 = 0.74, W = 1.2;
  P.caja(Q, LT, [(x0 + x1) / 2, 2.13, 0], [x1 - x0, 2.12, W * 2], 0.05, null, 5);                                       // cuerpo, sobre las ruedas
  P.caja(Q, LT, [-2.87, 0.83, 0], [0.98, 0.62, W * 2], 0.04, null, 5); P.caja(N, AC.plast, [-3.36, 0.62, 0], [0.12, 0.16, W * 2 - 0.04], 0.04, null, 5);      // armario de detrás de las ruedas y paragolpes
  P.caja(0x1f2023, AC.hierro, [-1.3, 0.93, 0], [4, 0.22, 0.8], 0.02);
  const persiana = (a, b, y0, y1, z, s) => {
    P.caja(0x2a2c30, AC.goma, [(a + b) / 2, (y0 + y1) / 2, z], [b - a, y1 - y0, 0.02], 0.004, null, 1); P.caja(AL, AC.metal, [(a + b) / 2, (y0 + y1) / 2, z + s * 0.006], [b - a - 0.05, y1 - y0 - 0.05, 0.02], 0.004, null, 1);
    for (let y = y0 + 0.09; y < y1 - 0.05; y += 0.085) P.caja(0x777b81, AC.metal, [(a + b) / 2, y, z + s * 0.0165], [b - a - 0.05, 0.012, 0.004], 0.001, null, 1);
    P.tubo(0xd2d5d9, AC.metal, [a + 0.12, y0 + 0.1, z + s * 0.045], [b - 0.12, y0 + 0.1, z + s * 0.045], 0.013, 8);
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) persiana(0.66 - (i + 1) * 1.33, 0.6 - i * 1.33, 1.4, 2.68, s * W, s);
    persiana(-3.28, -2.46, 0.6, 1.06, s * W, s);
    P.caja(N, AC.goma, [-1.74, 1.09, s * (W - 0.01)], [1.36, 0.05, 0.06], 0.02);                                         // vierteaguas de la rueda
    P.capsula(0xc4c8cc, AC.metal, [0.62, 3.29, s * 1.1], [-3.24, 3.29, s * 1.1], 0.02, 0.02, 8); for (let i = 0; i < 6; i++) P.tubo(0xc4c8cc, AC.metal, [0.6 - i * 0.765, 3.17, s * 1.1], [0.6 - i * 0.765, 3.29, s * 1.1], 0.014, 6);
    P.caja(0xf0f0ea, AC.plast, [-1.3, 3.05, s * (W + 0.004)], [1.4, 0.05, 0.03], 0.01);                                 // luz de trabajo
  }
  // techo: escalera, tubos de aspiración y arcón
  for (const z of [0.42, 0.86]) P.caja(AL, AC.metal, [-1.35, 3.4, z], [4.1, 0.07, 0.035], 0.008); for (let i = 0; i < 14; i++) P.tubo(AL, AC.metal, [0.55 - i * 0.29, 3.4, 0.42], [0.55 - i * 0.29, 3.4, 0.86], 0.015, 7);
  for (const x of [0.3, -1.3, -2.9]) P.caja(N, AC.plast, [x, 3.28, 0.64], [0.06, 0.18, 0.5], 0.01);
  for (const [y, z] of [[3.27, -0.35], [3.27, -0.5]]) { P.capsula(0x1c1d1f, AC.goma, [0.3, y, z], [-2.6, y, z], 0.065, 0.065, 12); P.tubo(0xb58a3a, AC.metal, [0.3, y, z], [0.42, y, z], 0.075, 12); P.tubo(0xb58a3a, AC.metal, [-2.6, y, z], [-2.72, y, z], 0.075, 12); }
  P.caja(AL, AC.metal, [-0.6, 3.29, -0.84], [1.7, 0.22, 0.38], 0.02);
  // trasera: persiana de la bomba, tiradores y peldaños
  P.caja(0x2a2c30, AC.goma, [x0, 2.0, 0], [0.02, 1.3, 1.36], 0.004, null, 1); P.caja(AL, AC.metal, [x0 - 0.006, 2.0, 0], [0.02, 1.25, 1.3], 0.004, null, 1); for (let y = 1.46; y < 2.6; y += 0.085) P.caja(0x777b81, AC.metal, [x0 - 0.0165, y, 0], [0.004, 0.012, 1.3], 0.001, null, 1);
  P.tubo(0xd2d5d9, AC.metal, [x0 - 0.045, 1.5, -0.45], [x0 - 0.045, 1.5, 0.45], 0.013, 8);
  for (let i = 0; i < 6; i++) P.tubo(0xc4c8cc, AC.metal, [x0 - 0.06, 1.35 + i * 0.32, -1.08], [x0 - 0.06, 1.35 + i * 0.32, -0.8], 0.014, 7); for (const z of [-1.08, -0.8]) P.capsula(0xc4c8cc, AC.metal, [x0 - 0.06, 1.25, z], [x0 - 0.06, 3.24, z], 0.016, 0.016, 8);
  for (const s of [-1, 1]) { P.caja(N, AC.plast, [x0 - 0.005, 0.95, s * 0.95], [0.03, 0.14, 0.44], 0.01); P.caja(0x1b1c1f, AC.plast, [x0 + 0.12, 3.21, s * 0.98], [0.2, 0.05, 0.2], 0.01); }
  P.caja(0xf0f0ea, AC.plast, [x0 - 0.006, 0.78, 0], [0.012, 0.11, 0.52], 0.003);      // sitio de la matrícula, sin número
  return P.cierra();
});
function figBomberos(color, op) {
  unidades();
  const clave = op.maqueta ? null : 'man_tgx', base = creaVehiculo('camion', ROJO_BOMBEROS, clave ? { modelo: clave, sinNiveles: true } : { maqueta: true, sinNiveles: true }), g = base.grupo, grupo = new THREE.Group(), cab = new THREE.Group();
  g.position.x = XB; g.name = 'cabeza'; grupo.add(g); const cuerpo = mallaFig(geosBomberos(), matFig(ROJO_BOMBEROS), grupo); cuerpo.name = 'cuerpo'; quieta(cuerpo);
  const rot = (k, w, h, pinta, ...r) => { const o = planoRotulo(matRotulo('bomb' + k, w, h, pinta), ...r); grupo.add(o); return o; };
  for (const s of [-1, 1]) { rot('Lado', 1024, 128, pintaTexto('BOMBEROS'), 2.2, 0.275, -1.35, 2.86, s * 1.204, s > 0 ? 0 : Math.PI); rot('Banda', 64, 64, pintaBanda, 4.06, 0.14, -1.31, 1.325, s * 1.204, s > 0 ? 0 : Math.PI); }
  rot('Tras', 1024, 256, pintaTraseraBomb, 2.3, 0.3, -3.366, 1.18, 0, -Math.PI / 2); rot('TrasTxt', 512, 96, pintaTexto('BOMBEROS'), 1.4, 0.26, -3.366, 2.87, 0, -Math.PI / 2);
  cab.position.set(XB + 1.75, 3.4, 0); grupo.add(cab);
  mallaFig(fig('puenteBomb', () => { const P = new Pieza(); P.caja(0x1b1c1f, AC.plast, [0, 0.035, 0], [0.34, 0.05, 1.7], 0.022, null, 5); P.caja(0xe6e7e4, AC.plast, [0, 0.095, 0], [0.29, 0.085, 0.3], 0.03, null, 5); for (const s of [-1, 1]) P.caja(0x1b1c1f, AC.plast, [0, -0.03, s * 0.6], [0.16, 0.12, 0.06], 0.02); return P.cierra(); }), matFig(0xffffff), cab);
  const az = hazAzules(cab, grupo, [{ c: [0, 0.1, -0.5], t: [0.3, 0.1, 0.68], lado: -1 }, { c: [0, 0.1, 0.5], t: [0.3, 0.1, 0.68], lado: 1 },
    { c: [-3.24, 3.28, -0.98], t: [0.17, 0.12, 0.17], lado: 1, tam: 1.2, en: grupo }, { c: [-3.24, 3.28, 0.98], t: [0.17, 0.12, 0.17], lado: -1, tam: 1.2, en: grupo },
    { c: [XB + 2.865, 1.6, -0.4], t: [0.03, 0.06, 0.16], lado: 1, tam: 0.8, en: grupo }, { c: [XB + 2.865, 1.6, 0.4], t: [0.03, 0.06, 0.16], lado: -1, tam: 0.8, en: grupo }], 3.4, op.emergenciaAzul !== false);
  const L = hazLuces(), tr = (k, tl, z, w, tam) => { for (const s of [-1, 1]) L.lente(grupo, typeof k === 'string' ? k : k[s < 0 ? 0 : 1], tl, [-3.385, 0.95, s * z], [0.012, 0.045, w], tam, [-1, 0, 0]); };
  tr('pos', 'roja', 1.09, 0.05, 0.4); tr('freno', 'freno', 0.98, 0.05, 0.7); tr(['intIzq', 'intDer'], 'ambar', 0.87, 0.05, 0.5); tr('atras', 'atras', 0.78, 0.03, 0.4);
  const listo = base.listo.then(ok => (!ok || !clave ? false : pidePlantilla(clave).then(pl => {
    const real = g.children.find(o => o.name === 'modelo:' + clave), G = pl.bomberos || (pl.bomberos = new Map()); if (!real) return false;
    const metal = new Set(pl.cubos.filter(c => c.tipo === 'metal').map(c => c.geo));
    const pasa = o => { if (/^rueda|^conductor/.test(o.name)) return; if (o.isMesh && o.geometry.boundingBox !== undefined && !o.position.lengthSq()) { let n = G.get(o.geometry); if (!n) G.set(o.geometry, n = sinEmblemas(o.geometry, metal.has(o.geometry))); o.geometry = n; } if (o.isSprite && o.position.y > TECHO_B) { o.position.y = bajaTecho(o.position.y); o.updateMatrix(); } o.children.forEach(pasa); }; pasa(real);
    if (!pl.bomb) {
      const todo = sopa(pl.cubos), piel = sopa(pl.cubos.filter(c => c.tipo === 'pintura')), sz = hazSonda(piel, 2), y = Math.max(...[-0.6, 0, 0.6].map(z => alturaEn(todo, 1.75, z) ?? 0)), v = [];
      for (const s of [-1, 1]) for (const [k, u0, u1, v0, v1] of [['Puerta', 1.36, 2.3, 1.82, 2.02], ['Banda', 0.32, 2.48, 1.3, 1.44]]) v.push([k, geoVinilo((x, yy) => { const z = sz(x, yy, s); return z != null && z * s > 1.0 ? z : null; }, 2, s, u0, u1, v0, v1, 30, 5)]);
      pl.bomb = { y: bajaTecho(y || pl.alto), v };
    }
    for (const [k, geo] of pl.bomb.v) { const r = sinRayo(new THREE.Mesh(geo, matRotulo('bomb' + k, k === 'Banda' ? 64 : 512, k === 'Banda' ? 64 : 96, k === 'Banda' ? pintaBanda : pintaTexto('BOMBEROS')))); r.renderOrder = 1; r.name = 'rotulo'; Object.assign(r.userData, grupo.userData); real.add(quieta(r)); }
    cab.position.y = pl.bomb.y + 0.05; az.sube(pl.bomb.y); return true;
  })));
  function ponLuces(e = {}) { base.ponLuces(e); L.enciende('pos', hayAlumbrado(e)); for (const k of ['freno', 'intIzq', 'intDer', 'atras']) L.enciende(k, !!e[k]); if (e.emergenciaAzul !== undefined) az.pon(e.emergenciaAzul); az.anima(); }
  const f = figura('bomberos', grupo, { ojo: base.ojo.clone().add(V3(XB, 0, 0)), espejos: base.espejos, ponRuedas: base.ponRuedas, ponLuces, listo, ponInterior: base.ponInterior, modelo: 'Camión de bomberos', clave: 'bomberos' });
  f.ponConductor = base.ponConductor; f.lejosConductor = base.lejosConductor; return f;
}

const FIGURAS = { peaton: figPeaton, ciclista: figCiclista, moto: figMoto, patinete: figPatinete, jinete: figJinete, tractor: figTractor,
  ambulancia: figAmbulancia, policia: figPolicia, oveja: figOveja, ciervo: figCiervo,
  perro: figPerro, peaton_perro: figPeatonPerro, jabali: figJabali, vaca: figVaca, silla_ruedas: figSilla, bomberos: figBomberos };
// Variantes que se pueden pedir con op.modelo en cada figura (la policía, además, cualquier turismo de MODELOS)
export const VARIANTES = { peaton: Object.keys(ASPECTOS), ciclista: Object.keys(ASPECTOS), patinete: Object.keys(ASPECTOS), moto: Object.keys(ASPECTOS), jinete: Object.keys(CAPAS),
  ciervo: ['macho', 'cierva'], oveja: ['blanca', 'negra'], ambulancia: ['blanca', 'amarilla'], tractor: [], policia: [],
  perro: Object.keys(PERROS), peaton_perro: Object.keys(ASPECTOS), jabali: [], vaca: Object.keys(VACAS), silla_ruedas: Object.keys(ASPECTOS), bomberos: [] };

// Listas de reparto que no son coches sueltos: el coche que lleva remolque y las figuras con variantes. No salen al recorrer MODELOS, pero quien
// reparte modelos por actor (app.js) las encuentra y así cada actor lleva siempre el mismo aspecto.
{
  const oculta = (tipo, claves, nombre = c => c) => Object.defineProperty(MODELOS, tipo, { value: claves.map(clave => ({ clave, nombre: nombre(clave) })), enumerable: false }), adultos = Object.keys(ASPECTOS).filter(c => c.startsWith('adulto')), gira = (l, n) => [...l.slice(n), ...l.slice(0, n)];
  for (const [t, T] of Object.entries(TIPOS_REMOLQUES)) if (LISTAS[T.base]) oculta(t, T.base === 'turismo' ? ['tucson', 'duster', 'qashqai', 'peugeot_308', 'bmw_e90'] : LISTAS[T.base], c => CAT[c].nombre);
  oculta('peaton', adultos); oculta('ciclista', gira(adultos, 2)); oculta('patinete', gira(adultos, 4)); oculta('moto', gira(adultos, 1)); oculta('moto_sidecar', gira(adultos, 1)); oculta('jinete', Object.keys(CAPAS));
  oculta('perro', Object.keys(PERROS)); oculta('peaton_perro', gira(adultos, 3)); oculta('vaca', Object.keys(VACAS)); oculta('silla_ruedas', gira(adultos, 5));
}
// ---------- Lo que se exporta ----------
// ---------- Baliza V-16 (avería) ----------
// Como la pide el Reglamento General de Vehículos (RD 2822/1998, anexo XI, señal V-16, texto consolidado del BOE): color amarillo auto,
// en la parte más alta posible del vehículo inmovilizado, visible en 360° y con 0,8 a 2 destellos por segundo; encendida, como mucho,
// 0,4 del periodo, y apagada 0,1 s o más. Se crea la primera vez que se enciende.
TL.v16 = { c: rgb(0xffa200, 2.4), halo: 0xffa000, op: 1, dia: 1 };
const V16 = { hz: 1.25, on: 0.35 }, SITIO_V16 = {}, SIN_V16 = ['peaton', 'ciclista', 'moto', 'patinete', 'jinete', 'oveja', 'ciervo', 'moto_sidecar', 'perro', 'peaton_perro', 'jabali', 'vaca', 'silla_ruedas'];
// Sitio ya calculado de cada modelo («modelo:tipo» → x, y, z): buscarlo con rayos paraba la página de 0,1 a 8 s la primera vez que se encendía.
// Si se añade un modelo y no está aquí, se busca solo, una vez; para apuntarlo, leer la posición del grupo «v16».
const SITIOS_V16 = {
  'megane2:turismo': [-.4,1.444,-.16], 'tucson:turismo': [-.48,1.553,-.16], 'corolla:turismo': [-.72,1.448,0], 'peugeot_308:turismo': [-.4,1.516,0], 'bmw_e90:turismo': [-.32,1.36,0], 'duster:turismo': [-.48,1.612,0], 'ibiza_1996:turismo': [-.72,1.433,-.16], 'tesla3:turismo': [-.48,1.337,-.16], 'qashqai:turismo': [-.24,1.542,0], 'maqueta:turismo': [0,1.455,-.16],
  'furgon:furgo': [-.48,2.344,0], 'maqueta:furgo': [0,2.35,-.16],
  'bus_urbano:bus': [-1.92,2.969,-.16], 'maqueta:bus': [0,3.08,-.16],
  'man_tgx:camion': [1.36,3.834,-.16], 'maqueta:camion': [2.64,3.45,-.16],
  'blanca:ambulancia': [-.88,2.462,-.4], 'amarilla:ambulancia': [-.4,2.458,-.24],
  'tractor:tractor': [0,2.88,-.16], 'bomberos:bomberos': [-.8,3.19,0], 'maqueta:bomberos': [-.8,3.19,0],
  'megane2:policia': [-.48,1.444,-.16], 'tucson:policia': [-.48,1.553,-.16], 'corolla:policia': [-.72,1.448,0], 'peugeot_308:policia': [-.48,1.513,0], 'bmw_e90:policia': [-.48,1.36,0], 'duster:policia': [-.48,1.612,0], 'ibiza_1996:policia': [-.72,1.433,-.16], 'tesla3:policia': [-.48,1.337,-.16], 'qashqai:policia': [-.48,1.538,0], 'maqueta:ambulancia': [1.52, 2.623, -.48], 'maqueta:policia': [0,1.455,-.16],
};
// Punto más alto del techo donde se apoya de verdad (liso alrededor), mejor hacia el lado del conductor, que la pone con la mano
function sitioV16(v) {
  const g = v.grupo, L = v.tipo && (TIPOS[v.tipo] || TIPOS_EXTRA[v.tipo]) || { L: 5, W: 1.8 }; g.updateWorldMatrix(true, true);
  const mallas = []; const busca = o => { if (!o.visible || o.isSprite || o.isSkinnedMesh || /^(haz|cono|espejo|v16)/.test(o.name)) return; if (o.isMesh) mallas.push(o); o.children.forEach(busca); }; busca(g);
  const rayo = new THREE.Raycaster(), abajo = V3(0, -1, 0).transformDirection(g.matrixWorld), inv = g.matrixWorld.clone().invert(), D = 0.08, nx = Math.floor(L.L / 2 / D), nz = Math.floor(L.W / 2 / D), Y = new Map();
  const alto = (i, k) => {
    const c = i * 1000 + k; if (Y.has(c)) return Y.get(c);
    rayo.set(V3(i * D, 6, k * D).applyMatrix4(g.matrixWorld), abajo); const h = rayo.intersectObjects(mallas, false)[0], y = h ? V3(0, 0, 0).copy(h.point).applyMatrix4(inv).y : -1; Y.set(c, y); return y;
  };
  let mejor = null;
  const prueba = (i, k) => { const y = alto(i, k); if (y < 0.8) return; const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => alto(i + d[0], k + d[1])); if (n.some(w => Math.abs(w - y) > 0.022)) return; const p = y - 0.015 * Math.abs(k * D + 0.15) - 0.004 * Math.abs(i * D); if (!mejor || p > mejor.p) mejor = { p, i, k, x: i * D, y, z: k * D }; };
  for (let i = -nx; i <= nx; i += 3) for (let k = -nz; k <= nz; k += 2) prueba(i, k);
  if (mejor) { const { i, k } = mejor; for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) prueba(i + a, k + b); }
  return mejor || { x: 0, y: 1.5, z: 0 };
}
function hazV16(v) {
  let caja = null, cupula, halo, nucleo, resplandor, charco, on = false;
  const mh = (op, tl, mezcla = THREE.AdditiveBlending) => new THREE.SpriteMaterial({ map: texHalo(), color: tl, transparent: true, opacity: op, blending: mezcla, depthWrite: false, toneMapped: false });
  const luce = () => { const t = performance.now() / 1000 * V16.hz % 1; return t < V16.on ? Math.min(1, t / 0.05, (V16.on - t) / 0.08) : 0; };
  // con remolque, el sitio es el del coche que tira
  const clavePara = real => (real && v.clave || 'maqueta') + ':' + (esConRemolque(v.tipo) ? v.tipo.split('_')[0] : v.tipo);
  function coloca(k, busca) {
    const q = SITIOS_V16[k]; let s = q ? { x: q[0], y: q[1], z: q[2] } : SITIO_V16[k];
    if (!s && busca) s = SITIO_V16[k] = sitioV16(v);
    if (s) caja.position.set(s.x, s.y, s.z); return !!s;
  }
  function crea() {
    caja = new THREE.Group(); caja.name = 'v16'; v.grupo.add(caja);
    const pie = new THREE.Mesh(fig('v16', () => new Pieza().torno(0x1a1b1e, AC.plast, [[0.0001, 0], [0.05, 0], [0.054, 0.006], [0.052, 0.018], [0.046, 0.022], [0.0001, 0.022]], tras(0, 0, 0), 24).cierra()), matLuzOff());      // el mismo material que los faros apagados: con otro, la tarjeta tenía que prepararlo y paraba la página al encenderla
    cupula = new THREE.Mesh(geoLente('v16'), matLuzOff()); cupula.position.y = 0.022; cupula.scale.set(0.045, 0.05, 0.045); cupula.name = 'luz:v16'; pie.castShadow = true;
    halo = new THREE.Sprite(mh(1, TL.v16.halo)); halo.position.y = 0.05; halo.renderOrder = 3; halo.name = 'destello:v16';
    nucleo = new THREE.Sprite(mh(1, 0xff9200, THREE.NormalBlending)); nucleo.position.y = 0.05; nucleo.renderOrder = 2; nucleo.name = 'destello:v16n';      // de día, sobre fondo claro, sumar luz no se ve: este tapa
    resplandor = new THREE.Sprite(mh(0, TL.v16.halo)); resplandor.position.y = 0.2; resplandor.scale.setScalar(7); resplandor.renderOrder = 3; resplandor.name = 'destello:v16r';
    charco = sinRayo(new THREE.Mesh(U.suelo, new THREE.MeshBasicMaterial({ map: texHalo(), color: 0xff9a10, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: DL, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
    charco.position.set(0, 0.05, 0); charco.scale.set(15, 1, 13); charco.renderOrder = 1; charco.name = 'haz:v16'; v.grupo.add(charco);
    for (const o of [pie, cupula, charco]) o.userData.sinAbollar = true;
    halo.raycast = nucleo.raycast = resplandor.raycast = () => {}; caja.add(pie, cupula, nucleo, halo, resplandor);
    for (const o of [caja, pie, cupula, charco]) { const a = v.grupo.userData.actor; if (a != null) o.userData.actor = a; }
    // de lejos el destello no encoge por debajo de un tamaño en pantalla: es una luz hecha para verse a mucha distancia
    cupula.onBeforeRender = (r, e, camara) => {
      const k = luce(), a = cupula.matrixWorld.elements, b = camara.matrixWorld.elements, d = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]);
      cupula.material = k > 0.3 ? matLuzOn() : matLuzOff(); halo.material.opacity = k; halo.scale.setScalar(Math.max(0.75 + 0.75 * NOCHE, d * 0.03)); nucleo.material.opacity = k * (1 - 0.6 * NOCHE); nucleo.scale.setScalar(Math.max(0.8, d * 0.032));
      resplandor.material.opacity = 0.13 * k * NOCHE; charco.material.opacity = 0.3 * k * fHaz();
    };
    cupula.frustumCulled = false; const puesta = coloca(clavePara(true)); if (!puesta) caja.scale.setScalar(0);      // sin sitio apuntado no se ve hasta que llega el modelo
    Promise.resolve(v.listo).then(ok => { const real = ok !== false || v.clave === v.tipo; if (puesta && (real || !v.clave)) return; const vis = caja.visible; caja.visible = false; coloca(clavePara(real), true); caja.scale.setScalar(1); caja.visible = vis; });
  }
  return si => { si = !!si; if (si === on) return; on = si; if (!caja) crea(); caja.visible = charco.visible = on; };
}
// Quien conduce un coche, furgón, camión o autobús: el mismo cuerpo de los peatones, sentado y congelado en una malla fija de unos 1.400 triángulos (de la
// cintura para arriba: lo que asoma por las lunas). Va donde está el ojo del conductor de cada modelo. Sale en cuanto el vehículo se mueve por primera vez
// (los aparcados y averiados siguen vacíos) o si se pide con v.ponConductor(true); se quita en la vista desde dentro y de lejos.
const _conduce = {}, CHOFER = [['adulto1', 0x3b4a5c], ['adulto2', 0x7a4038], ['adulto5', 0x55606a], ['adulto6', 0x2f5548], ['adulto3', 0x8a8478], ['adulto4', 0x4a3f63]]; let nChofer = 0;
function pideChofer(k) {
  return _conduce[k] || (_conduce[k] = (async () => {
    await new Promise(ok => setTimeout(ok, 30));      // que no retrase el primer cuadro
    const a = ASPECTOS[CHOFER[k][0]], p = creaPersona(a, 0xffffff, null, undefined, undefined, { agarra: true }), H = HOM, g = p.malla.geometry, R = 0.2; p.cuerpo.rotation.z = R; p.cabeza.rotation.z = -R;
    const oj = V3(0.09, H.cuelloY + 0.137, 0).applyAxisAngle(V3(0, 0, 1), R); p.cuerpo.position.copy(oj).negate();      // el ojo, en el origen
    posa(p, 'brazo', s => [0.42, -0.34, s * 0.165], s => [-0.1, -1, s * 0.6]);
    const SI = g.attributes.skinIndex, FI = g.attributes.fig, q = p.malla.clone().geometry, n = g.index.count, ix = [];
    for (let i = 0; i < n; i += 3) { let pierna = 0; for (let j = 0; j < 3; j++) { const b = SI.getX(g.index.getX(i + j)); if (b >= HU.muI && b <= HU.piD) pierna++; } if (pierna < 3) for (let j = 0; j < 3; j++) ix.push(g.index.getX(i + j)); }
    q.setIndex(ix); const f2 = new Float32Array(FI.count * 3); for (let i = 0; i < FI.count; i++) { f2[i * 3] = FI.getX(i) % 2; f2[i * 3 + 1] = FI.getY(i); f2[i * 3 + 2] = FI.getZ(i); } q.setAttribute('fig', new THREE.BufferAttribute(f2, 3));      // sin dibujo de prenda: su sitio era la postura de pie
    p.cabeza.updateMatrix(); p.cuerpo.updateMatrix(); const mc = p.cuerpo.matrix.clone().multiply(p.cabeza.matrix);
    const menos = async (o, meta) => { const l = await pideSimple({ pos: numeros(o.attributes.position, 3), nor: numeros(o.attributes.normal, 3), col: numeros(o.attributes.color, 3), uv: null, indice: o.index ? o.index.array.slice() : null }, [meta]); const r = suelta(o, l[0]); r.computeBoundingSphere(); return r; };
    return { cuerpo: await menos(q, 640), cabeza: await menos(p.cabeza.geometry, 760), mc, a };
  })());
}
function conChofer(v, tipo) {
  const k = nChofer++ % CHOFER.length; let g = null, pedido = false, quiere = false, dentro = false, lejos = false, primero = null;
  const ve = () => { if (g) g.visible = quiere && !dentro && !lejos; };
  v.ponConductor = si => {
    quiere = !!si; ve(); if (!quiere || pedido) return; pedido = true;
    Promise.all([v.listo, pideChofer(k)]).then(([, G]) => {
      g = new THREE.Group(); g.name = 'conductor'; g.position.copy(v.ojo); if (tipo === 'turismo') g.position.x -= 0.06;
      for (const [geo, m, mz] of [[G.cuerpo, matFig(CHOFER[k][1], false, null, true), null], [G.cabeza, matFig(0xffffff, false, G.a, true), G.mc]]) { const o = sinRayo(new THREE.Mesh(geo, m)); o.name = 'chofer'; o.userData.sinAbollar = true; if (mz) { o.matrixAutoUpdate = false; o.matrix.copy(mz); } g.add(o); }
      v.grupo.add(g); ve();
    }).catch(() => {});
  };
  const rue = v.ponRuedas, den = v.ponInterior; v.ponRuedas = (s = 0, d, w) => { rue(s, d, w); if (primero === null) primero = s; else if (!pedido && Math.abs(s - primero) > 0.02) v.ponConductor(true); };
  v.ponInterior = si => { den(si); dentro = !!si; ve(); };
  v.lejosConductor = m => { const l = m > (lejos ? 40 : 45); if (l !== lejos) { lejos = l; ve(); } };
}
export function creaVehiculo(tipo, color, op) {
  const v = creaBase(tipo, color, op); if (DIBUJA[tipo] && !(op && op.sinConductor)) conChofer(v, tipo);
  v.ponV16 = SIN_V16.includes(tipo) ? () => {} : hazV16(v);
  if (!op || !op.sinNiveles) Promise.resolve(v.listo).then(() => { conNiveles(v.grupo); if (v.remolque) conNiveles(v.remolque); const pd = v.grupo.userData.ponDetalle; if (pd && v.lejosConductor) v.grupo.userData.ponDetalle = (m, c, p) => { pd(m, c, p); v.lejosConductor(m); }; });      // versiones ligeras para lejos y para equipos flojos
  return v;
}
function creaBase(tipo, color = 0x2f6fb5, op = {}) {
  if (esConRemolque(tipo)) return creaConRemolque(tipo, color, op, creaVehiculo);      // coche, furgoneta o autobús con remolque, y sidecar
  if (esDeAutopista(tipo)) return creaDeAutopista(tipo, color, op || {}, creaVehiculo, { hazRotativo, NIVEL: () => NOCHE });
  if (tipo === 'tranvia') return creaTranvia(color);
  if (FIGURAS[tipo]) return FIGURAS[tipo](color, op || {});      // personas, dos ruedas, animales, tractor y urgencias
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
  // foco: la luz que echan los faros
  const foco = hazFoco(T.L / 2, pl.faro); grupos[0].add(foco, foco.target);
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

  const brillo = hazDeslumbra(grupos[0], conos.cruce.map(m => m.position.clone()));

  // ----- modelo real -----
  let clave = null;
  if (!op.maqueta) {
    const lista = MODELOS[tipo] || [];
    if (op.modelo && CAT[op.modelo] && CAT[op.modelo].tipo === tipo) clave = op.modelo;
    else if (lista.length) clave = lista[huella(tipo + color) % lista.length].clave;
  }
  // Mientras llega el modelo no se enseña nada: el coche hecho por código solo sale si el modelo falla o tarda más de 8 segundos
  let ver = () => {}, visto = Promise.resolve();      // visto: se cumple cuando ya se enseña algo
  if (clave) { for (const g of grupos) g.visible = false; visto = new Promise(ok => { ver = () => { clearTimeout(reloj); for (const g of grupos) g.visible = true; ok(); }; }); const reloj = setTimeout(() => ver(), 8000); }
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
    ver(); if (!pls[0]) return false;
    real = pls.map((p, g) => {
      if (!p) return null;
      const r = monta(p, color);
      r.g.traverse(o => { Object.assign(o.userData, grupos[g].userData); });   // lo que quien llama haya apuntado en el grupo (para elegir con el ratón)
      grupos[g].add(r.g); return r;
    });
    for (const clase in conos) { const f = pls[0].faros[clase] || pls[0].faros.cruce; if (f) conos[clase].forEach((m, i) => { m.position.copy(f[i]); if (clase === 'niebla' && !pls[0].faros.niebla) m.position.y *= 0.6; m.updateMatrix(); }); }
    if (pls[0].faros.cruce) { foco.position.y = foco.target.position.y = pls[0].faros.cruce[0].y; brillo.sitio(pls[0].faros.cruce); }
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
    for (const h of l.halos) h.visible = v && !(interior && h.position.x > 0.5);
  };
  // e: todo booleanos; el parpadeo de los intermitentes ya viene resuelto. La de posición va también con cualquier otro alumbrado.
  let firma = -1, ultimas = {}, ultAv = 0, ultDir = 0;
  const est = {};
  function ponLuces(e = {}) {
    ultimas = e;
    est.pos = !!(e.pos || e.cruce || e.carretera || e.nieblaDel || e.nieblaTras);
    est.cruce = !!e.cruce; est.carretera = !!e.carretera; est.nieblaDel = !!e.nieblaDel; est.nieblaTras = !!e.nieblaTras;
    est.freno = !!e.freno; est.atras = !!e.atras; est.intIzq = !!e.intIzq; est.intDer = !!e.intDer;
    let f = Math.round(NOCHE * 100) << 10; for (let i = 0; i < PRIO.length; i++) if (est[PRIO[i]]) f |= 1 << i;      // NOCHE: al cambiar de ambiente se rehace la fuerza de los faros
    if (f === firma) return;
    firma = f;
    for (const k of PRIO) pon(k, est[k]);
    veConos();
    const cual = est.carretera ? 'carretera' : est.cruce ? 'cruce' : est.nieblaDel ? 'niebla' : null;
    ponFoco(foco, cual); brillo.pon(cual === 'niebla' ? null : cual);
    if (real) for (const r of real) {
      if (!r) continue;
      for (const h of r.halos) h.sp.visible = est[h.clave] && !(interior && h.sp.position.x > 0.5);      // los de delante, desde el asiento, no se ven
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
    giraRuedas(ruedas, avance, direccion);
    if (real) for (const q of real) if (q) giraRuedas(q.ruedas, avance, direccion);
  }
  // desde el asiento los haces propios solo se ven con el aire cargado: en una noche clara salían como dos bolas de luz delante del capó
  function veConos() { const si = !interior || BRUMA > 0.45; for (const [c, k] of [['cruce', 'cruce'], ['carretera', 'carretera'], ['niebla', 'nieblaDel']]) for (const m of conos[c]) m.visible = si && est[k]; }
  function ponInterior(si) {
    si = !!si; if (si === interior) return reparte();
    interior = si; reparte(); firma = -1; for (const k in luces) luces[k].on = null; ponLuces(ultimas);
  }
  ponLuces({});
  return { grupo: grupos[0], remolque: grupos[1] || null, ponLuces, ojo, espejos, ponRuedas, tipo,
    listo, visto, ponInterior, modelo: clave ? CAT[clave].nombre : 'Maqueta', clave };
}
// para la página de pruebas
export const _interno = { CAT, CARGA, LISTAS, pidePlantilla, grumos };
