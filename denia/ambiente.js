// Copia de ../ambiente.js para «Dénia libre»: sombras a la cota del terreno (A.cota) y con más alcance desde lo alto. No se toca el original.
// ambiente.js — la luz del visor de autoescuela: cielo real (fotos HDR de Poly Haven, CC0), sol con sombras,
// reflejos del entorno, bruma, farolas con cono de luz y postproceso (rayos de sol, resplandor y revelado).
//
//   const amb = creaAmbiente(renderer, scene, cam);
//   La hora y el tiempo van por separado: la hora es 'dia' | 'amanecer' | 'atardecer' | 'noche'; el tiempo, { lluvia, granizo, niebla, nieve }, cada uno de 0 a 1 y combinables.
//   amb.pon(hora, { lluvia: 0.4, … }, solAz)   → Promise (el cielo se baja la primera vez). solAz: rumbo del sol, en grados, como «az»
//   amb.pon('lluvia')               atajo de siempre: 'niebla', 'lluvia', 'nieve' y 'granizo' son de día y con la cantidad de costumbre (0,6)
//   amb.pon({ hora, tiempo })       lo mismo en un objeto (lo que devuelve amb.puesto)
//   amb.tiempo({ lluvia: 0.8 })     cambia solo cantidades, en vivo: ni prepara sombreadores ni para la página. Lo que no se nombra se queda como estaba
//   amb.puesto                      { hora, tiempo }   ·   amb.entiende(x): cualquiera de las formas de arriba → { hora, tiempo }, o null si no se conoce
//   amb.alCambiar = () => {}        se llama cada vez que cambian la luz o el tiempo (app.js avisa al suelo y a los vehículos)
//   amb.paraSuelo()                 → [nombre, T] para suelo.ponAmbiente(nombre, T). T: { hora, mojado, tapado, frio, lluvia, granizo, niebla, nieve }
//   amb.altoDe = (x, z) => y        altura del suelo, para que las gotas y las piedras den en la calzada también en cuesta
//   amb.oclusion(si)                sombra de los rincones (oclusion.js); amb.oc es el módulo
//   amb.ponOjos(pase)               los problemas de vista (vista_ojos.js), justo antes de pasar a pantalla
//   amb.ponCristal(pase)            la luna del coche (parabrisas.js), entre la escena y los rayos de sol
//   amb.ponFarolas([{x, y, z}])     luminarias: una luz y un cono volumétrico por cada una
//   amb.tamano(ancho, alto, pr)     al cambiar el tamaño de la ventana o la nitidez
//   amb.calidad(n)                  2 alta · 1 media (sin rayos de sol, sombras de 2048) · 0 baja (sin postproceso, oclusión ni sombras)
//   amb.sombras(n)                  pide rehacer las sombras durante n fotogramas (se rehacen solo cuando algo se mueve)
//   amb.pinta()                     dibuja la vista principal en pantalla
//   amb.datos                       { noche, bruma, nombre, mojado, nieve } del ambiente puesto (para las luces de los vehículos)
//   amb.sol                         la luz direccional (sol o luna)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { creaLluvia } from '../lluvia.js?v=af1db97ff3';
import { creaGranizo } from '../granizo.js?v=af1db97ff3';
import { recogeLuces, ponSuelo, creaHaces, U_LUZ } from '../luz_gotas.js?v=af1db97ff3';
import { creaCieloTiempo } from '../cielo_tiempo.js?v=af1db97ff3';
import { creaOclusion } from '../oclusion.js?v=af1db97ff3';
import { creaCieloSol } from './cielo_sol.js?v=af1db97ff3';
import { solEn } from './sol.js?v=af1db97ff3';
import { ponTecho, ponCoches } from '../techo.js?v=af1db97ff3';
import { ponNieve, ponGranizo, ponTono, creaNevada } from '../nieve.js?v=af1db97ff3';
const visteNieve = () => {};      // en «Dénia libre» no nieva: así no se tocan los materiales de la ciudad

const RAD = Math.PI / 180;
// az: de dónde viene el sol en el plano de three (grados; 0 = +X, 90 = +Z). El cielo se gira para que su sol caiga ahí.
// sol/env/fondo: fuerza de la luz directa, de la luz del cielo y brillo del fondo. niebla: densidad. expo: exposición.
// hemi/colCielo/colSuelo: relleno del cielo en las sombras. horizonte: cuánto toma la bruma el color real del horizonte de la foto (0-1).
// bloom: [fuerza, radio, umbral]. rayos: fuerza de los rayos de sol. farola: luz de cada luminaria. cono: su cono volumétrico.
const HORAS = {
  dia: { nombre: 'Día', cielo: 'kloofendal_48d_partly_cloudy_puresky', az: 55, sol: 4.1, colSol: 0xffe8c8, env: 0.6, fondo: 1.0, niebla: 0.0006, colNiebla: 0xb0c6de, horizonte: 0.6,
    expo: 0.95, bloom: [0.14, 0.5, 1.1], rayos: 0.2, farola: 0, cono: 0, noche: 0, bruma: 0.04, hemi: 0.95, colCielo: 0xfff0dc, colSuelo: 0x94867a },
  atardecer: { nombre: 'Atardecer', cielo: 'qwantani_sunset_puresky', az: 205, sol: 3.6, colSol: 0xffa868, env: 1.0, fondo: 0.95, niebla: 0.001, colNiebla: 0xc9ab94, horizonte: 0.4,
    expo: 1.0, bloom: [0.22, 0.7, 1.05], rayos: 0.3, farola: 14, cono: 0.25, noche: 0.5, bruma: 0.3, hemi: 0.2, colCielo: 0x9fb0e0, colSuelo: 0x5a4a3c },
  // el amanecer sale de la misma foto que el atardecer, del revés (izquierda por derecha) y con otra luz: fría arriba y rosada en el horizonte (ver enfria)
  amanecer: { nombre: 'Amanecer', cielo: 'qwantani_sunset_puresky#amanecer', az: 25, sol: 3.1, colSol: 0xffc4b4, env: 0.95, fondo: 0.95, niebla: 0.0022, colNiebla: 0xb9adc4, horizonte: 0.45,
    expo: 0.98, bloom: [0.24, 0.75, 1.05], rayos: 0.32, farola: 14, cono: 0.35, noche: 0.5, bruma: 0.45, hemi: 0.3, colCielo: 0x9db4f0, colSuelo: 0x4a4a5a },
  noche: { nombre: 'Noche', cielo: 'qwantani_night_puresky', az: 120, sol: 0.9, colSol: 0xb4c6ff, env: 0.35, fondo: 0.18, niebla: 0.0024, colNiebla: 0x0a101b,
    expo: 0.9, bloom: [0.55, 0.75, 0.95], rayos: 0, farola: 33, cono: 0.55, noche: 1, bruma: 0.4, hemi: 0.5, colCielo: 0x8fa8e8, colSuelo: 0x1e2430 },
};
// Cómo queda cada hora con cada tiempo en la cantidad de costumbre (TIPICO). Entre 0 y esa cantidad se mezcla con la hora despejada; por encima crecen la
// niebla y lo que cae. tinte: color de las nubes; env: cuánto alumbra el cielo cubierto (con ese mismo color); fondo: brillo de las nubes. Lo demás, como en HORAS.
const TIPICO = 0.6, CUBIERTO = 'kloofendal_overcast_puresky';
const CON = {
  dia: {
    lluvia: { sol: 0.45, colSol: 0xdfe7f0, env: 0.75, fondo: 0.65, niebla: 0.006, colNiebla: 0x8f989f, horizonte: 0.6, expo: 0.92, bloom: [0.4, 0.8, 0.85], cono: 0, noche: 0.3, bruma: 0.5, hemi: 0 },
    granizo: { sol: 0.4, colSol: 0xdce4f0, env: 0.7, fondo: 0.55, niebla: 0.005, colNiebla: 0x868e98, horizonte: 0.6, expo: 0.92, bloom: [0.35, 0.8, 0.9], cono: 0, noche: 0.3, bruma: 0.4, hemi: 0 },
    niebla: { sol: 0.35, colSol: 0xe9eef5, env: 0.85, fondo: 0.9, niebla: 0.014, colNiebla: 0xb4b9bf, horizonte: 0, expo: 0.95, bloom: [0.55, 0.9, 0.75], cono: 1, noche: 0.45, bruma: 1, hemi: 0 },
    nieve: { sol: 0.55, colSol: 0xe6ecf5, env: 0.6, fondo: 0.85, niebla: 0.0065, colNiebla: 0xb9c0c8, horizonte: 0.35, expo: 0.9, bloom: [0.2, 0.6, 1.3], cono: 0, noche: 0.15, bruma: 0.5, hemi: 0 },
  },
  atardecer: {
    lluvia: { sol: 0.45, colSol: 0xffc9a4, tinte: [0.95, 0.76, 0.7], env: 0.42, fondo: 0.42, niebla: 0.007, colNiebla: 0x6d6360, horizonte: 0.5, expo: 1, bloom: [0.4, 0.8, 0.9], farola: 20, cono: 0.45, noche: 0.6, bruma: 0.6, hemi: 0.1 },
    granizo: { sol: 0.4, colSol: 0xffc9a4, tinte: [0.9, 0.76, 0.74], env: 0.4, fondo: 0.36, niebla: 0.006, colNiebla: 0x655e5e, horizonte: 0.5, expo: 1, bloom: [0.35, 0.8, 0.95], farola: 20, cono: 0.35, noche: 0.6, bruma: 0.5, hemi: 0.1 },
    niebla: { sol: 0.35, colSol: 0xffd0ac, tinte: [0.95, 0.8, 0.72], env: 0.55, fondo: 0.6, niebla: 0.015, colNiebla: 0x968a83, horizonte: 0, expo: 0.98, bloom: [0.55, 0.9, 0.8], farola: 22, cono: 1, noche: 0.6, bruma: 1, hemi: 0.1 },
    nieve: { sol: 0.5, colSol: 0xffcfae, tinte: [0.95, 0.82, 0.78], env: 0.42, fondo: 0.5, niebla: 0.0075, colNiebla: 0x8a8181, horizonte: 0.35, expo: 0.95, bloom: [0.3, 0.7, 1.1], farola: 18, cono: 0.35, noche: 0.55, bruma: 0.5, hemi: 0.08 },
  },
  amanecer: {
    lluvia: { sol: 0.4, colSol: 0xe2d2e0, tinte: [0.8, 0.82, 0.98], env: 0.42, fondo: 0.4, niebla: 0.0075, colNiebla: 0x646a78, horizonte: 0.5, expo: 1, bloom: [0.4, 0.8, 0.9], farola: 20, cono: 0.45, noche: 0.6, bruma: 0.6, hemi: 0.1 },
    granizo: { sol: 0.35, colSol: 0xe2d2e0, tinte: [0.78, 0.82, 0.96], env: 0.4, fondo: 0.35, niebla: 0.0065, colNiebla: 0x5e6472, horizonte: 0.5, expo: 1, bloom: [0.35, 0.8, 0.95], farola: 20, cono: 0.35, noche: 0.6, bruma: 0.5, hemi: 0.1 },
    niebla: { sol: 0.35, colSol: 0xf0d8dc, tinte: [0.86, 0.86, 0.98], env: 0.55, fondo: 0.58, niebla: 0.0155, colNiebla: 0x8a8d9c, horizonte: 0, expo: 0.98, bloom: [0.55, 0.9, 0.8], farola: 22, cono: 1, noche: 0.6, bruma: 1, hemi: 0.1 },
    nieve: { sol: 0.45, colSol: 0xf0dce4, tinte: [0.84, 0.87, 1], env: 0.42, fondo: 0.5, niebla: 0.008, colNiebla: 0x7e8494, horizonte: 0.35, expo: 0.95, bloom: [0.3, 0.7, 1.1], farola: 18, cono: 0.35, noche: 0.55, bruma: 0.5, hemi: 0.08 },
  },
  noche: {
    lluvia: { sol: 0.2, colSol: 0xa9b8e0, tinte: [0.7, 0.82, 1.1], env: 0.13, fondo: 0.035, niebla: 0.0075, colNiebla: 0x0b0e14, horizonte: 0, expo: 0.92, bloom: [0.55, 0.8, 0.95], farola: 33, cono: 0.75, noche: 1, bruma: 0.7, hemi: 0.25 },
    granizo: { sol: 0.2, colSol: 0xa9b8e0, tinte: [0.72, 0.82, 1.05], env: 0.13, fondo: 0.035, niebla: 0.006, colNiebla: 0x0b0e14, horizonte: 0, expo: 0.92, bloom: [0.5, 0.8, 0.98], farola: 33, cono: 0.65, noche: 1, bruma: 0.6, hemi: 0.25 },
    niebla: { sol: 0.12, colSol: 0xa9b8e0, tinte: [0.8, 0.85, 1], env: 0.14, fondo: 0.04, niebla: 0.016, colNiebla: 0x15181d, horizonte: 0, expo: 0.92, bloom: [0.6, 0.9, 0.9], farola: 33, cono: 1.15, noche: 1, bruma: 1, hemi: 0.25 },
    nieve: { sol: 0.3, colSol: 0xb4c6ff, tinte: [0.8, 0.88, 1.05], env: 0.12, fondo: 0.05, niebla: 0.0085, colNiebla: 0x11151c, horizonte: 0, expo: 0.88, bloom: [0.4, 0.75, 1.1], farola: 22, cono: 0.55, noche: 1, bruma: 0.6, hemi: 0.25 },
  },
};
// La hora de verdad (amb.ponHora): lo que vale cada cosa según lo alto que está el sol (grados). El color de la luz y el del cielo los calcula cielo_sol.js.
const SOLAR = [      // alt, sol, k (brillo del cielo), env, expo, hemi, noche, farola, cono, niebla, bruma, rayos, base (luz propia de la noche), colCielo, colSuelo
  [-14, 0.42, 0.5, 0.62, 0.70, 0.92, 1.00, 33, 0.55, 0.0022, 0.40, 0, 0.17, 0x8fa8e8, 0x2a3040], [-9, 0.32, 3.2, 0.66, 0.76, 0.90, 0.94, 33, 0.50, 0.0020, 0.38, 0, 0.15, 0x8fa8e8, 0x2c3242], [-6, 0, 4.6, 0.74, 0.86, 0.80, 0.80, 28, 0.40, 0.0017, 0.35, 0, 0.13, 0x93a8ea, 0x363a4a],
  [-4, 0, 4.2, 0.86, 0.95, 0.72, 0.60, 22, 0.32, 0.0015, 0.33, 0, 0.07, 0x9aacea, 0x3e4050], [-2, 0, 3.1, 0.92, 1.00, 0.60, 0.42, 16, 0.24, 0.0013, 0.31, 0, 0.03, 0xa2b0e4, 0x4a484e], [-0.8, 0, 2.4, 0.92, 1.00, 0.52, 0.30, 12, 0.18, 0.0012, 0.30, 0, 0.01, 0xa8b0dc, 0x584d47], [1, 1.5, 1.6, 0.92, 1.00, 0.50, 0.20, 0, 0, 0.0011, 0.26, 0.26, 0, 0xb4b8d8, 0x65574c],
  [4, 2.7, 1.20, 0.86, 1.00, 0.58, 0.08, 0, 0, 0.0010, 0.20, 0.30, 0, 0xc4c4d4, 0x73645a], [10, 3.5, 0.88, 0.86, 0.98, 0.72, 0, 0, 0, 0.0008, 0.12, 0.26, 0, 0xdcd6d4, 0x84766a], [22, 3.95, 0.70, 0.90, 0.96, 0.86, 0, 0, 0, 0.0007, 0.07, 0.22, 0, 0xf0e6dc, 0x90827a], [48, 4.15, 0.62, 0.92, 0.95, 0.95, 0, 0, 0, 0.0006, 0.04, 0.2, 0, 0xfff0dc, 0x94867a], [90, 4.3, 0.60, 0.92, 0.93, 0.95, 0, 0, 0, 0.0006, 0.04, 0.18, 0, 0xfff0dc, 0x94867a]];
const ATAJO = { dia: q => 13 * 60 + 30, amanecer: q => q.orto + 35, atardecer: q => q.ocaso - 55, noche: q => Math.min(1435, q.civilFin + 150) };      // los nombres de siempre, llevados a una hora de reloj
HORAS.viva = { ...HORAS.dia, nombre: 'Hora real', cielo: 'vivo' }; CON.viva = JSON.parse(JSON.stringify(CON.dia));
export const TIEMPOS = ['lluvia', 'granizo', 'niebla', 'nieve'];
// niebla que añade cada tiempo cuando pasa de la cantidad de costumbre a la máxima: con la niebla a tope se ve a unos 50 m
const DE_MAS = { lluvia: 0.0065, granizo: 0.005, niebla: 0.021, nieve: 0.014 };
// Los nombres que entienden las escenas y el mando: las tres horas y, de día, cada tiempo en su cantidad de costumbre
export const AMBIENTES = Object.fromEntries([...['dia', 'amanecer', 'atardecer', 'noche'].map(h => [h, { nombre: HORAS[h].nombre, hora: h, tiempo: {} }]), ...TIEMPOS.map(k => [k, { nombre: { lluvia: 'Lluvia', granizo: 'Granizo', niebla: 'Niebla', nieve: 'Nieve' }[k], hora: 'dia', tiempo: { [k]: TIPICO } }])]);
const lim01 = x => Math.max(0, Math.min(1, +x || 0)), completo = t => Object.fromEntries(TIEMPOS.map(k => [k, lim01(t && t[k])]));
export function entiende(a, b) {
  if (typeof a === 'string') { const q = AMBIENTES[a]; return q ? { hora: q.hora, tiempo: completo({ ...q.tiempo, ...b }) } : null; }
  return a && HORAS[a.hora] ? { hora: a.hora, tiempo: completo({ ...a.tiempo, ...b }) } : null;
}
// Nombre corto de lo puesto: el de siempre si es una hora despejada o un solo tiempo de día; si no, la hora
export const nombreCorto = q => { const l = TIEMPOS.filter(k => q.tiempo[k] > 0.05); return q.hora === 'dia' && l.length === 1 ? l[0] : q.hora; };

// luz media de la mitad de arriba de cada cielo (medida sobre la foto HDR)
const LUZCIELO = { kloofendal_48d_partly_cloudy_puresky: 0.465, qwantani_sunset_puresky: 1.075, 'qwantani_sunset_puresky#amanecer': 0.86, qwantani_night_puresky: 0.774, kloofendal_overcast_puresky: 1.222, vivo: 0.465 };

// Las farolas están siempre en la escena, encendidas o a cero: así los sombreadores son los mismos de día y de noche y encenderlas no prepara nada (la primera noche paraba la imagen más de veinte segundos).
// Para que a cero no cuesten, el sombreador se salta la que está apagada o queda demasiado lejos.
{ const k = 'lights_fragment_begin', c = THREE.ShaderChunk[k], i = c.indexOf('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )'), j = c.indexOf('#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )'), l = c.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), RD = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  if (i > 0 && j > i && l > j && c.slice(i, j).includes(RD) && c.slice(j, l).includes(RD)) THREE.ShaderChunk[k] = c.slice(0, i) + `#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct ) && NUM_POINT_LIGHT_SHADOWS == 0
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) { PointLight pl = pointLights[ i ]; if ( pl.color.r + pl.color.g + pl.color.b > 0.0 ) { getPointLightInfo( pl, geometryPosition, directLight ); if ( directLight.visible ) { ${RD} } } }
#elif ` + c.slice(i + 4, j) + c.slice(j, l).replace(RD, `if ( directLight.visible ) { ${RD} }`) + c.slice(l); else console.warn('ambiente: three ha cambiado el trozo de las luces; las farolas se dibujan sin atajo'); }

// ---------- Rayos de sol (luz volumétrica en pantalla): se barre desde cada punto hacia el sol y se suma el cielo que se ve ----------
// Con el sol rasante, el brillo de un cristal muy pulido se sale de lo que cabe en 16 bits y sale un punto negro: se limita al escribirlo
{ const k = 'opaque_fragment', a = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );'; if (THREE.ShaderChunk[k].includes(a)) THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace(a, 'gl_FragColor = vec4( clamp( outgoingLight, vec3( 0.0 ), vec3( 600.0 ) ), diffuseColor.a );'); }
const RAYOS = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uSol: { value: new THREE.Vector2(0.5, 0.5) }, uFuerza: { value: 0 }, uColor: { value: new THREE.Color(1, 1, 1) }, uAspecto: { value: 1 }, uAlfa: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform vec2 uSol; uniform float uFuerza; uniform vec3 uColor; uniform float uAspecto; uniform float uAlfa;      // uAlfa: el cielo viene en la transparencia de la imagen (la pone parabrisas.js)
    varying vec2 vUv;
    const int N = 36;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      if (uFuerza > 0.001) {
        vec2 d = uSol - vUv; vec2 da = d * vec2(uAspecto, 1.0);
        vec2 paso = d / float(N) * 0.92;
        float tiembla = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        vec2 p = vUv + paso * tiembla; float luz = 0.0, peso = 1.0, suma = 0.0;
        for (int i = 0; i < N; i++) {
          vec2 q = clamp(p, vec2(0.001), vec2(0.999));
          float cielo = uAlfa > 0.5 ? texture2D(tDiffuse, q).a : step(0.999995, texture2D(tDepth, q).x);
          vec2 ds = (uSol - p) * vec2(uAspecto, 1.0);
          luz += cielo * exp(-dot(ds, ds) * 7.0) * peso; suma += peso; peso *= 0.975; p += paso;
        }
        luz /= suma;
        c.rgb += uColor * luz * uFuerza * exp(-dot(da, da) * 1.3);
      }
      gl_FragColor = vec4(c.rgb, 1.0);
    }`,
};

// ---------- Cono de luz bajo cada farola (malla aditiva que se apaga hacia los bordes y hacia el suelo) ----------
function matCono() {
  return new THREE.ShaderMaterial({
    uniforms: { uFuerza: { value: 0 }, uColor: { value: new THREE.Color(0xffd39a) } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vH;
      void main(){ vH = uv.y; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uFuerza; uniform vec3 uColor; varying vec3 vN; varying vec3 vV; varying float vH;
      void main(){ float h = clamp(vH, 0.0, 1.0);                          // con suavizado de bordes puede salirse un pelo de 0-1
        float borde = pow(clamp(abs(dot(normalize(vN + vec3(0.0, 0.0, 1e-5)), normalize(vV))), 0.0, 1.0), 2.2);
        float alto = pow(h, 1.6) * smoothstep(0.0, 0.14, h) * smoothstep(1.0, 0.8, h);      // también se apaga junto a la luminaria: el borde de arriba se veía como un corte curvo en el cielo
                     // h: 1 arriba (junto a la luminaria) → 0 en el suelo
        gl_FragColor = vec4(max(uColor * borde * alto * uFuerza, vec3(0.0)), 1.0); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
  });
}

// ---------- los cielos: lectura y medidas (corre en otro hilo; por eso estas funciones no usan nada de fuera) ----------
// Lee un .hdr (RGBE) y devuelve la luz en media precisión, dónde está el sol o la luna (centro de lo más brillante) y le quita fuerza a ese punto
// para que no alumbre dos veces (ya hay luz direccional).
function midecielo(buf, frio) {
  const B = new Uint8Array(buf); let p = 0; const linea = () => { let s = ''; while (B[p] !== 10) s += String.fromCharCode(B[p++]); p++; return s; };
  let l; do l = linea(); while (!/^-Y \d+ \+X \d+/.test(l) && p < 4096); const [, H, W] = l.match(/-Y (\d+) \+X (\d+)/).map(Number), R = new Uint8Array(W * H * 4), fila = new Uint8Array(W * 4);
  for (let j = 0; j < H; j++) {
    if (B[p] !== 2 || B[p + 1] !== 2 || B[p + 2] & 128) { R.set(B.subarray(p, p + W * 4 * (H - j)), j * W * 4); break; }      // sin comprimir
    p += 4; let k = 0; while (k < W * 4) { let n = B[p++]; if (n > 128) { n -= 128; fila.fill(B[p++], k, k + n); } else { fila.set(B.subarray(p, p + n), k); p += n; } k += n; }
    for (let i = 0, o = j * W * 4; i < W; i++) { R[o++] = fila[i]; R[o++] = fila[i + W]; R[o++] = fila[i + W * 2]; R[o++] = fila[i + W * 3]; }
  }
  // amanecer: del revés, y cada fila con menos rojo cuanto más alta (abajo, rosada)
  const tono = frio && ((j, c) => { const a = Math.max(0, Math.min(1, (0.5 - (j + 0.5) / H) * 2)) ** 0.55; return [0.98 - 0.42 * a, 0.80 - 0.10 * a, 0.92 + 0.08 * a][c]; });
  if (frio) { const u = new Uint32Array(R.buffer); for (let j = 0; j < H; j++) u.subarray(j * W, (j + 1) * W).reverse(); for (let j = 0, k = 0; j < H; j++) { const t = [tono(j, 0), tono(j, 1), tono(j, 2)]; for (let i = 0; i < W; i++, k += 4) { R[k] *= t[0]; R[k + 1] *= t[1]; R[k + 2] *= t[2]; } } }
  const E = new Float64Array(256); for (let i = 1; i < 256; i++) E[i] = 2 ** (i - 136);
  const lum = k => (0.2126 * R[k] + 0.7152 * R[k + 1] + 0.0722 * R[k + 2]) * E[R[k + 3]], F = Math.floor(H * 0.47); let max = 0, sx = 0, sy = 0, sz = 0;
  for (let k = 0; k < F * W * 4; k += 4) { const v = lum(k); if (v > max) max = v; }
  for (let j = 0; j < F; j++) for (let i = 0; i < W; i++) { const v = lum((j * W + i) * 4); if (v > max * 0.5) { const el = (0.5 - (j + 0.5) / H) * Math.PI, fi = ((i + 0.5) / W - 0.5) * 2 * Math.PI, w = v * Math.cos(el); sx += Math.cos(el) * Math.cos(fi) * w; sy += Math.sin(el) * w; sz += Math.cos(el) * Math.sin(fi) * w; } }
  const L = Math.hypot(sx, sy, sz) || 1, tope = Math.max(4, Math.min(30, max * 0.02)), luz = new Uint16Array(W * H * 4), f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
  const media = v => { f32[0] = v; const x = u32[0], e = (x >> 23 & 255) - 112; return e <= 0 ? (e < -10 ? 0 : (x & 0x7fffff | 0x800000) >> 14 - e) : e > 30 ? 0x7bff : e << 10 | x >> 13 & 1023; };
  for (let k = 0; k < luz.length; k += 4) { const e = E[R[k + 3]], m = Math.max(R[k], R[k + 1], R[k + 2]) * e, f = m > tope ? e * tope / m : e; luz[k] = media(R[k] * f); luz[k + 1] = media(R[k + 1] * f); luz[k + 2] = media(R[k + 2] * f); luz[k + 3] = 0x3c00; }
  return { W, H, luz, dir: [sx / L, sy / L, sz / L] };
}
// Color del horizonte de la foto del cielo (media de una franja justo encima), para que el campo lejano se funda con él. La foto llega ya del revés.
function colorHorizonte(img, lienzo) {
  const l = lienzo(); l.width = 32; l.height = 1; const x = l.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, img.height * 0.505, img.width, img.height * 0.03, 0, 0, 32, 1);
  const p = x.getImageData(0, 0, 32, 1).data, s = [0, 0, 0]; for (let i = 0; i < 32; i++) for (let c = 0; c < 3; c++) { const v = p[i * 4 + c] / 255; s[c] += (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) / 32; } return s;
}
// La foto del amanecer: la del atardecer del revés, con el azul frío arriba y el rosa abajo (la imagen ya llega boca abajo). Devuelve un lienzo
function enfria(img, lienzo) {
  const l = lienzo(img.width, img.height), x = l.getContext('2d'), W = img.width, H = img.height; x.save(); x.scale(-1, 1); x.drawImage(img, -W, 0); x.restore();
  const g = x.createLinearGradient(0, H * 0.5, 0, H); for (const [p, c] of [[0, 'rgb(250,205,232)'], [0.12, 'rgb(236,196,240)'], [0.35, 'rgb(178,190,250)'], [1, 'rgb(142,176,255)']]) g.addColorStop(p, c);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = g; x.fillRect(0, 0, W, H); return l;
}
const OBRERO = midecielo + '\n' + colorHorizonte + '\n' + enfria + `
const trae = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return r; };
onmessage = async e => { const { id, jpg, hdr, frio } = e.data; try {
  let [img, buf] = await Promise.all([trae(jpg).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY' })), trae(hdr).then(r => r.arrayBuffer())]);
  if (frio) { const l = enfria(img, (w, h) => new OffscreenCanvas(w, h)); img.close(); img = l.transferToImageBitmap(); }
  const m = midecielo(buf, frio), hor = colorHorizonte(img, () => new OffscreenCanvas(32, 1)); postMessage({ id, img, hor, ...m }, [img, m.luz.buffer]);
} catch (x) { postMessage({ id, error: String(x && x.message || x) }); } };`;

const RV = globalThis.__RV || {};      // solo al grabar (fino: nada cambia de aspecto a la vista). Sin __RV, todo como siempre
export function creaAmbiente(renderer, scene, cam) {
  const FINO = !!RV.fino, LADO = FINO ? RV.sombra || 8192 : 4096, NFOCOS = FINO ? (RV.farolas || 10) + 3 : 7;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;

  const sol = new THREE.DirectionalLight(0xffffff, 0); sol.name = 'sol';
  sol.castShadow = true; sol.shadow.mapSize.set(LADO, LADO);
  const sc = sol.shadow.camera; sc.left = -105; sc.right = 105; sc.top = 105; sc.bottom = -105; sc.near = 20; sc.far = 520;
  scene.add(sol, sol.target); scene.userData.sol = sol; scene.userData.nivel = 2;      // plantas.js elige la versión de cada árbol según la calidad y según dónde caen las sombras
  const centro = new THREE.Vector3();                       // dónde caen las sombras (ver centra)
  // Sombras a la medida de la vista: el mapa cubre menos terreno cuando se mira de cerca, y así cada punto es más fino.
  const foco = new THREE.Vector3(), mira = new THREE.Vector3(), eX = new THREE.Vector3(), eY = new THREE.Vector3(); let medio = 105;
  function ponSombra(x, z, m) {
    foco.set(x, A.cota ? A.cota(x, z) : 0, z); medio = m; if (FINO && A.dS) { const p = 2 * m / sol.shadow.mapSize.x, X = eX.set(A.dS.z, 0, -A.dS.x).normalize(), Y = eY.crossVectors(A.dS, X), a = foco.dot(X), b = foco.dot(Y); foco.addScaledVector(X, Math.round(a / p) * p - a).addScaledVector(Y, Math.round(b / p) * p - b); } const lejosS = A.dS ? Math.min(420, 24 / Math.max(0.05, A.dS.y)) : 0; sc.far = 520 + m * 2.2 + lejosS * 1.2; sc.left = sc.bottom = -m; sc.right = sc.top = m; sc.updateProjectionMatrix();
    const dS = A.dS, punto = 2 * m / sol.shadow.mapSize.x, cot = dS ? Math.hypot(dS.x, dS.z) / dS.y : 1;
    sol.shadow.normalBias = punto; sol.shadow.bias = -(0.02 + punto * cot) / (sc.far - sc.near);   // margen justo: que no salgan rayas ni se despegue la sombra del coche
    if (dS) { sol.position.copy(dS).multiplyScalar(260 + m * 1.1 + lejosS).add(foco); sol.target.position.copy(foco); sol.target.updateMatrixWorld(); }
  }
  function sigueVista() {
    cam.getWorldDirection(mira); const y = Math.max(cam.position.y - (A.cota ? A.cota(cam.position.x, cam.position.z) : 0), 0), d = mira.y < -0.02 ? y / -mira.y : 1e4, k = medio < 105 ? 1.15 : 1;
    let m = y < 9 * k ? 55 : y < 22 * k ? 90 : y < 60 * (medio === 90 ? 0.87 : 1) ? 170 : y < 160 ? 330 : y < 420 ? 700 : 1700;
    if (FINO) m = y < 70 * (medio > 170 ? 0.85 : 1) ? 170 : y < 160 ? 330 : y < 420 ? 700 : 1700;      // al grabar: un solo tamaño para todo lo que va a pie de calle
    const h = Math.hypot(mira.x, mira.z) || 1, a = Math.min(d * h, m * (y < 22 ? 0.62 : 0.9)) / h, paso = m / 14; let x = Math.round((cam.position.x + mira.x * a) / paso) * paso, z = Math.round((cam.position.z + mira.z * a) / paso) * paso;
    if (m === medio && Math.hypot(x - foco.x, z - foco.z) < paso * 1.6) return;
    ponSombra(x, z, m); sucias = Math.max(sucias, 2);
  }
  const hemi = new THREE.HemisphereLight(0x9fb4ff, 0x20242c, 0); scene.add(hemi);
  scene.fog = new THREE.FogExp2(0xb7c9dc, 0.001);
  // campo lejano: un disco enorme bajo el terreno, para que nunca se vea el borde del mundo ni la mitad de abajo del cielo
  const lejos = new THREE.Mesh(new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x56663a, roughness: 1, metalness: 0 }));
  lejos.position.y = -0.4; lejos.name = 'campo lejano'; lejos.visible = false; lejos.matrixAutoUpdate = false; lejos.updateMatrix(); scene.add(lejos); visteNieve(lejos);

  // postproceso
  const pmrem = new THREE.PMREMGenerator(renderer);
  const base = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
  const comp = new EffectComposer(renderer, base);
  const pEscena = new RenderPass(scene, cam); let hondo = null; { const r0 = pEscena.render; pEscena.render = function (r, e, l, ...x) { hondo = l.depthTexture || null; return r0.call(this, r, e, l, ...x); }; }      // la profundidad de lo recién dibujado, para los pases que la necesitan
  const pRayos = new ShaderPass(RAYOS); pRayos.render = function (r, escribe, lee, dt, mascara) { this.uniforms.tDepth.value = lee.depthTexture; ShaderPass.prototype.render.call(this, r, escribe, lee, dt, mascara); };
  const pBloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.6, 1.2);
  // los brillos de un solo punto (la luna o una farola en una luna del coche) se topan: si no, el resplandor los convertía en un cuadrado blanco
  pBloom.materialHighPassFilter.fragmentShader = pBloom.materialHighPassFilter.fragmentShader.replace(/(vec4 texel = [^;]+;)/, '$1\n\t\t\ttexel.rgb = min( texel.rgb, vec3( 3.0 ) );');
  const pSalida = new OutputPass();
  comp.addPass(pEscena); comp.addPass(pRayos); comp.addPass(pBloom); comp.addPass(pSalida);

  let cieloPuesto = null;      // de qué cielo sale ahora la luz del entorno
  const cielos = {};      // nombre → Promise { fondo, env, dir }
  // La foto del cielo y la de su luz se bajan, se descodifican y se miden en otro hilo: hacerlo aquí paraba la página medio segundo la primera vez
  // que se elegía cada ambiente. A la tarjeta se le mandan en fotogramas distintos.
  const espera = () => !cieloPuesto ? null : new Promise(r => {      // el primero, sin esperas: que llegue antes de que se preparen los sombreadores
    let ya = false; const f = () => { if (!ya) { ya = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120); });      // con la pestaña tapada no hay fotogramas
  let obrero = null, pedidos = {}, nPedido = 0;
  function enOtroHilo(jpg, hdr, frio) {
    if (!obrero) {
      const u = URL.createObjectURL(new Blob([OBRERO], { type: 'text/javascript' })); obrero = new Worker(u); URL.revokeObjectURL(u);
      obrero.onmessage = e => { const p = pedidos[e.data.id]; delete pedidos[e.data.id]; if (p) e.data.error ? p[1](new Error(e.data.error)) : p[0](e.data); };
      obrero.onerror = e => { for (const k in pedidos) pedidos[k][1](new Error(e.message || 'obrero')); pedidos = {}; obrero = null; };
    }
    return new Promise((si, no) => { pedidos[++nPedido] = [si, no]; obrero.postMessage({ id: nPedido, jpg, hdr, frio }); });
  }
  let pmListo = false; const bajados = {}, rutas = n => [...['_4k.jpg', '_1k.hdr'].map(f => (window.MENOR || (u => u))(new URL('../cielos/' + n.split('#')[0] + f, import.meta.url).href)), n.includes('#')], baja = n => bajados[n] || (bajados[n] = enOtroHilo(...rutas(n)));
  function cielo(nombre) {
    if (cielos[nombre]) return cielos[nombre];
    const [jpg, hd, frio] = rutas(nombre), k = baja(nombre); delete bajados[nombre];
    return cielos[nombre] = k.catch(async e => {      // navegador sin lo necesario: aquí mismo, como antes
      console.info('ambiente: el cielo se prepara en el hilo de la página (' + e.message + ')'); const [img, buf] = await Promise.all([fetch(jpg).then(r => { if (!r.ok) throw new Error(jpg); return r.blob(); }).then(b => createImageBitmap(b, { imageOrientation: 'flipY' })), fetch(hd).then(r => { if (!r.ok) throw new Error(hd); return r.arrayBuffer(); })]);
      const l = frio ? enfria(img, (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })) : img; return { img: l, ...midecielo(buf, frio), hor: colorHorizonte(l, () => document.createElement('canvas')) };
    }).then(async k => {
      const fondo = new THREE.Texture(k.img); fondo.flipY = false; fondo.mapping = THREE.EquirectangularReflectionMapping; fondo.colorSpace = THREE.SRGBColorSpace; fondo.needsUpdate = true;
      const hdr = new THREE.DataTexture(k.luz, k.W, k.H, THREE.RGBAFormat, THREE.HalfFloatType, THREE.EquirectangularReflectionMapping, undefined, undefined, THREE.LinearFilter, THREE.LinearFilter); hdr.flipY = true; hdr.needsUpdate = true;
      if (!pmListo) { pmListo = true; pmrem.compileEquirectangularShader(); await espera(); }
      renderer.initTexture(hdr); await espera(); const env = pmrem.fromEquirectangular(hdr).texture; await espera(); hdr.dispose();
      let plano = null;      // la foto para el cielo cubierto, sin esfera ni reducciones (la muestra cielo_tiempo.js)
      return { plano: () => plano || (plano = Object.assign(new THREE.Texture(k.img), { flipY: false, colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, needsUpdate: true })), fondo, env, dir: new THREE.Vector3(...k.dir), hor: k.hor && new THREE.Color(...k.hor), subido: false };
    });
  }
  // En ratos libres se van bajando y descodificando los demás cielos, sin tocar la tarjeta: prepararlos del todo daba un tirón (en un ordenador con memoria de sobra; en el móvil, solo el que se pida).
  function adelanta() {
    if (matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) < 8 || navigator.connection?.saveData) return;
    const faltan = [...new Set([CUBIERTO])].filter(n => !cielos[n] && !bajados[n]); if (!faltan.length) return;
    (window.requestIdleCallback || (f => setTimeout(f, 200)))(() => { const n = faltan[0]; baja(n).then(() => setTimeout(adelanta, 1500)).catch(() => { delete bajados[n]; }); }, { timeout: 8000 });
  }
  let adelantado = false;

  // farolas
  const focos = []; let conos = null; const mCono = matCono(); if (FINO) { mCono.vertexShader = mCono.vertexShader.replace('varying vec3 vN;', 'attribute float aF; varying float vF; varying vec3 vN;').replace('vH = uv.y;', 'vH = uv.y; vF = aF;'); mCono.fragmentShader = mCono.fragmentShader.replace('varying vec3 vN;', 'varying float vF; varying vec3 vN;').replace('alto * uFuerza', 'alto * uFuerza * vF'); }
  // Al grabar, las farolas no saltan de sitio: la que se va se apaga poco a poco en el suyo y la nueva se enciende igual (y su cono con ella)
  const quiere = new Map(), puestas = []; let tFocos = 0; const aF = new THREE.InstancedBufferAttribute(new Float32Array(64), 1);
  function mueveFarolas() {
    const t = performance.now(), dt = Math.max(0, Math.min(0.1, (t - tFocos) / 1000)); tFocos = t; if (!focos.length) return; const libres = new Map(quiere);
    focos.forEach((l, i) => { const p = puestas[i] ||= { c: null, k: 0 }; if (p.c && quiere.has(p.c)) { libres.delete(p.c); p.k = Math.min(1, p.k + dt / 1.4); } else if (p.c) { p.k -= dt / 1.4; if (p.k <= 0) { p.k = 0; p.c = null; l.position.set(0, -500, 0); } } });
    const m = new THREE.Matrix4(); focos.forEach((l, i) => { const p = puestas[i]; if (!p.c && libres.size) { const [c, f] = libres.entries().next().value; libres.delete(c); p.c = c; p.k = 0.001; l.position.set(f.x, f.y - 0.35, f.z); const alto = Math.max(1, Math.min(f.y - 0.3, f.h || 7.5)); m.makeScale(alto * 0.95, alto, alto * 0.95).setPosition(f.x, f.y - 0.3, f.z); conos.setMatrixAt(i, m); conos.instanceMatrix.needsUpdate = true; } aF.array[i] = p.k * p.k * (3 - 2 * p.k); l.userData.puesta = !!p.c; });
    aF.needsUpdate = true; aplicaFarolas();
  }
  function ponFarolas(lista) {
    if (FINO && lista && conos) { quiere.clear(); for (const f of lista) if (f.y > -100) quiere.set(Math.round(f.x) + ',' + Math.round(f.z), f); return; }
    lista ||= []; for (const l of focos) { l.userData.puesta = false; l.position.set(0, -500, 0); }
    while (focos.length < lista.length) { const l = new THREE.PointLight(0xffd39a, 0, 60, 1.4); l.name = 'farola'; l.position.set(0, -500, 0); scene.add(l); focos.push(l); }      // cae despacio con la distancia: si no, el techo blanco de una furgoneta parada debajo salía quemado
    if (!conos || conos.instanceMatrix.count < lista.length) {
      if (conos) { scene.remove(conos); conos.geometry.dispose(); }
      const geo = new THREE.CylinderGeometry(0.05, 1, 1, 40, 4, true).translate(0, -0.5, 0);   // punta arriba (en el origen), boca abajo
      conos = new THREE.InstancedMesh(geo, mCono, Math.max(lista.length, focos.length)); conos.frustumCulled = false; conos.renderOrder = 5; conos.name = 'conos de farola'; scene.add(conos);
    }
    conos.count = FINO ? focos.length : lista.length; conos.instanceMatrix.needsUpdate = true; const m = new THREE.Matrix4(); if (FINO) { conos.geometry.setAttribute('aF', aF); lista.forEach((f, i) => conos.setMatrixAt(i, m.makeTranslation(0, -500, 0))); aplicaFarolas(); return; }
    lista.forEach((f, i) => {
      const l = focos[i]; l.position.set(f.x, f.y - 0.35, f.z); l.userData.puesta = true;
      const alto = Math.max(1, Math.min(f.y - 0.3, f.h || 7.5)); m.makeScale(alto * 0.95, alto, alto * 0.95).setPosition(f.x, f.y - 0.3, f.z); conos.setMatrixAt(i, m);
    });
    aplicaFarolas();
  }
  // Cuántas luces hay cuenta: si cambia, three prepara otra vez los sombreadores de toda la ciudad. Se mantiene el número: si aparece otra (el azul de una ambulancia) descansa una farola apagada; si aparecen más faros, solo alumbra de verdad uno; y sin faro propio a la vista (a pie, en vuelo) queda uno de relleno a cero.
  const relleno = new THREE.SpotLight(0xffffff, 0, 1, 0.3); relleno.name = 'relleno'; scene.add(relleno); let otras = [], tOtras = 0; const vistas = [];
  const busca = o => o.traverse(l => { if ((l.isPointLight || l.isSpotLight) && l !== relleno && l.name !== 'farola' && !otras.includes(l)) otras.push(l); }), seVe = l => { for (let q = l; q; q = q.parent) { if (!q.visible) return false; if (q === scene) return true; } return false; };
  scene.addEventListener('childadded', e => busca(e.child));
  scene.onBeforeRender = () => { if (focos.length) equilibra(performance.now()); };      // en cada dibujo, también en el de los espejos y el del reflejo del suelo, que esconden cosas
  // Prepara los sombreadores de g con el mismo destino y las mismas luces con que se dibujará. three cuenta dos veces las de un vehículo que ya está en la escena, y al cargar hay varios a la vista: salían programas que luego no servían
  function compila(g = scene) {
    if (!focos.length) { ponFarolas(Array.from({ length: nivel >= 2 ? NFOCOS : 4 }, () => ({ x: 0, y: -500, z: 0 }))); ponFarolas([]); } busca(scene); if (g !== scene) busca(g);
    const V = [...otras, ...focos, relleno].map(l => [l, l.visible]), de = renderer.getRenderTarget(); for (const l of otras) l.visible = false; for (const l of focos) l.visible = true; relleno.visible = true;
    renderer.setRenderTarget(comp.readBuffer); try { return renderer.compileAsync(g, cam, scene).catch(() => {}); } finally { renderer.setRenderTarget(de); for (const [l, v] of V) l.visible = v; }
  }
  function equilibra(ahora) {
    if (ahora > tOtras) { tOtras = ahora + 1500; otras = otras.filter(l => l.parent); busca(scene); }
    // sitio para un foco y para las farolas más una: de las demás cuentan las más fuertes y cercanas, y el resto no se manda a la tarjeta (con las capas, sin tocarles la visibilidad, que la lleva quien las creó)
    let s = 0, libres = focos.length; for (const l of focos) if (l.intensity > 0) libres--; const c = cam.position; vistas.length = 0;
    for (const l of otras) { if (!seVe(l)) continue; const e = l.matrixWorld.elements; l.userData.peso = (l.intensity > 0 ? 1e6 : 0) - ((e[12] - c.x) ** 2 + (e[13] - c.y) ** 2 + (e[14] - c.z) ** 2) ** 0.5; vistas.push(l); }
    vistas.sort((a, b) => b.userData.peso - a.userData.peso); for (const l of vistas) { const si = l.isSpotLight ? s++ < 1 : l.intensity > 0 && libres > 0 && libres-- > 0; l.layers.mask = si ? 1 : 0; }
    relleno.visible = s === 0; for (const l of focos) l.visible = l.intensity > 0 || libres-- > 0;
  }
  // Ajustes a mano (de 0 a 2; 1 = como viene el ambiente): brillo general, niebla, farolas y sol.
  const aj = { brillo: 1, niebla: 1, farolas: 1, sol: 1 };
  function aplicaFarolas() {
    const mas = Math.max(0, aj.farolas - 1), dia = A.hora === 'dia' || A.hora === 'viva' && P.noche < 0.25;
    const f = P.farola > 0 ? P.farola * aj.farolas : 24 * mas, k = P.cono > 0 ? P.cono * Math.min(1.6, aj.farolas) : 0.3 * mas;   // de día están apagadas: por encima de 1 se encienden
    if (FINO) focos.forEach((l, i) => { l.intensity = l.userData.puesta ? f * aF.array[i] : 0; }); else for (const l of focos) l.intensity = l.userData.puesta ? f : 0;
    mCono.uniforms.uFuerza.value = k * 0.16; if (conos) conos.visible = k > 0.002 && (!dia || k > 0.02);
  }
  function aplicaAj() {
    scene.fog.density = P.niebla * Math.min(1, aj.niebla) + Math.max(0, aj.niebla - 1) * 0.02;   // por encima de 1 se añade niebla aunque el ambiente no la traiga
    const br = A.hora === 'viva' ? 1 : aj.brillo, sl = A.hora === 'viva' ? 1 : aj.sol;      // con la hora de verdad, el brillo de cada momento ya va en la tabla SOLAR
    renderer.toneMappingExposure = P.expo * (0.25 + 0.75 * br);
    sol.intensity = (nivel === 0 ? P.sol * 1.1 : P.sol) * sl;
    aplicaFarolas();
  }

  // ---------- la hora y el tiempo, mezclados ----------
  // P: los números que valen ahora mismo. va: cuánto hay de cada tiempo; meta: a cuánto se ha pedido (llega en un par de décimas, para que el dedo no dé saltos).
  const va = completo(), meta = completo(), colA = new THREE.Color(), colB = new THREE.Color(), pesos = {};
  const P = { sol: 0, env: 0, fondo: 0, niebla: 0, expo: 1, rayos: 0, farola: 0, cono: 0, noche: 0, bruma: 0, hemi: 0, bloom: [0, 0, 1], colSol: new THREE.Color(), colNiebla: new THREE.Color(), colCielo: new THREE.Color(), colSuelo: new THREE.Color(), tapado: 0, nubes: new THREE.Color(), envNubes: new THREE.Color(), nieblaCielo: 0 };
  const NUM = ['sol', 'expo', 'rayos', 'farola', 'cono', 'noche', 'bruma', 'hemi'];
  let horizA = null, horizB = null, envHora = null;
  function mezcla() {
    const c = HORAS[A.hora], T = CON[A.hora]; let W = 0, resto = 1, s = 0;
    for (const k of TIEMPOS) { const a = va[k]; pesos[k] = 1 - (1 - Math.min(1, a / TIPICO)) ** 2.2; resto *= 1 - pesos[k]; s += pesos[k]; } W = 1 - resto;
    const de = (n, sin = 0) => { let v = 0; for (const k of TIEMPOS) v += (T[k][n] ?? sin) * pesos[k]; return s ? v / s : 0; };      // media de lo que hay, según lo que pesa cada uno
    for (const n of NUM) P[n] = c[n] * (1 - W) + de(n) * W;
    for (let i = 0; i < 3; i++) { let v = 0; for (const k of TIEMPOS) v += T[k].bloom[i] * pesos[k]; P.bloom[i] = c.bloom[i] * (1 - W) + (s ? v / s : 0) * W; }
    for (const k of TIEMPOS) { P.bruma = Math.max(P.bruma, T[k].bruma * pesos[k]); P.cono = Math.max(P.cono, T[k].cono * pesos[k]); }      // con lluvia y niebla a la vez manda la niebla
    P.niebla = c.niebla; for (const k of TIEMPOS) { const a = va[k]; P.niebla += (T[k].niebla - c.niebla) * Math.min(1, a / TIPICO) ** 1.4 + DE_MAS[k] * Math.max(0, (a - TIPICO) / (1 - TIPICO)) ** 1.2; }
    P.nieblaCielo = (P.niebla - c.niebla) * 0.12; { const a = va.niebla; P.nieblaCielo += (T.niebla.niebla - c.niebla) * Math.min(1, a / TIPICO) ** 1.4 * 1.6 + DE_MAS.niebla * Math.max(0, a - TIPICO); }      // la lluvia y la nieve dejan ver las nubes; la niebla, no
    const suma = (dst, f) => { dst.setRGB(0, 0, 0); if (s) for (const k of TIEMPOS) if (pesos[k]) { f(T[k], colB); dst.r += colB.r * pesos[k] / s; dst.g += colB.g * pesos[k] / s; dst.b += colB.b * pesos[k] / s; } return dst; };
    const tinte = (q, x) => { const v = q.tinte || [1, 1, 1]; return x.setRGB(v[0], v[1], v[2]); };
    P.colSol.setHex(c.colSol).lerp(suma(colA, (q, x) => x.setHex(q.colSol)), W);
    P.colCielo.setHex(c.colCielo); P.colSuelo.setHex(c.colSuelo);
    P.colNiebla.setHex(c.colNiebla); if (c.horizonte && horizA) P.colNiebla.lerp(colA.copy(horizA).multiplyScalar(c.fondo), c.horizonte);      // color real del horizonte de la foto
    const hB = horizB || colNubes; P.colNiebla.lerp(suma(colA, (q, x) => { const n = x.setHex(q.colNiebla), r = n.r, g = n.g, b = n.b, h = q.horizonte, v = q.tinte || [1, 1, 1]; x.setRGB(r + (hB.r * v[0] * q.fondo - r) * h, g + (hB.g * v[1] * q.fondo - g) * h, b + (hB.b * v[2] * q.fondo - b) * h); }), Math.min(1, W * 1.1));
    suma(P.nubes, (q, x) => tinte(q, x).multiplyScalar(q.fondo)); suma(P.envNubes, (q, x) => tinte(q, x).multiplyScalar(q.env));
    P.tapado = W; P.env = c.env * (1 - W); P.fondo = c.fondo;
    P.mojado = Math.min(1, (1 - (1 - Math.min(1, va.lluvia / TIPICO)) ** 2) + 0.6 * pesos.granizo); P.humedo = Math.max(P.mojado, 0.5 * pesos.niebla);
  }
  const colNubes = new THREE.Color(0.36, 0.38, 0.41);      // el horizonte cubierto, mientras no llega la foto
  function ponEntorno() {      // la luz que da el cielo
    const c = HORAS[A.hora];
    if (!envHora) { scene.environmentIntensity = c.env * LUZCIELO[c.cielo] / (cieloPuesto ? LUZCIELO[cieloPuesto] : 0.45); return; }      // 0,45: el cielo liso que pone app.js al arrancar
    if (P.tapado > 0.001 && ct.listo) { scene.environment = ct.mezcla(envHora, P.env, P.envNubes.clone().multiplyScalar(P.tapado)); scene.environmentIntensity = 1; }
    else { scene.environment = envHora; const n = P.envNubes, k = (n.r + n.g + n.b) / 3 * P.tapado * LUZCIELO[CUBIERTO] / LUZCIELO[c.cielo]; scene.environmentIntensity = P.env + k; }
  }
  let traidas = false;
  function traeNubes() {      // la foto del cielo cubierto, solo cuando hace falta
    if (traidas) return; traidas = true; const deN = renderer.getRenderTarget(); renderer.setRenderTarget(comp.readBuffer); const lista = ct.prepara(); renderer.setRenderTarget(deN);      // con el destino de verdad: para la pantalla era otro programa
    cielo(CUBIERTO).then(async k => { renderer.initTexture(k.plano()); await espera(); await lista; horizB = k.hor; ct.nubes(k.plano(), k.env, k.hor); aplica(); }).catch(e => { traidas = false; delete cielos[CUBIERTO]; console.warn('ambiente: no ha llegado el cielo cubierto', e); });
  }
  function aplica() {
    mezcla(); if (P.tapado > 0) traeNubes();
    A.actual = nombreCorto({ hora: A.hora, tiempo: meta });
    A.datos = { noche: P.noche, bruma: P.bruma, nombre: AMBIENTES[A.actual]?.nombre || 'Hora real', mojado: P.mojado, nieve: Math.min(1, va.nieve / TIPICO) };
    scene.userData.mojado = P.mojado; ponPrecipitacion(); ponNieve(va.nieve / TIPICO); ponGranizo(va.granizo * 1.05); ponTono(1 - 0.5 * P.noche ** 2);
    scene.fog.color.copy(P.colNiebla); hemi.intensity = P.hemi; hemi.color.copy(P.colCielo); hemi.groundColor.copy(P.colSuelo); sol.color.copy(P.colSol); pRayos.uniforms.uColor.value.copy(P.colSol);
    pBloom.strength = P.bloom[0]; pBloom.radius = P.bloom[1]; pBloom.threshold = P.bloom[2];
    ct.pon({ cubre: P.tapado, tinte: P.nubes, niebla: P.nieblaCielo, color: P.colNiebla }); if (scene.background && scene.background.isColor) scene.background.copy(P.colNiebla);
    ponEntorno(); aplicaAj(); if (A.alCambiar) A.alCambiar();
  }

  let nivel = 2, sucias = 60, turno = 0;
  // Sombras de los faros (calidad alta, de noche): las dan los dos vehículos más cercanos a la vista, para que su luz no atraviese al de delante.
  const conSombra = [], pCam = new THREE.Vector3(); let vezFocos = 0;
  function sombrasFaros(ya) {
    if (vezFocos++ % 15 && !ya) return;
    const l = [], si = nivel >= 2 && A.datos.noche > 0.7;
    if (si) for (const o of scene.children) if (o.userData.actor != null && o.visible) for (const f of o.children) if (f.isSpotLight && f.name === 'foco') { f.getWorldPosition(pCam); l.push([pCam.distanceTo(cam.position) + (f.intensity > 0 ? 0 : 1e4), f]); }
    l.sort((p, q) => p[0] - q[0]); const van = l.slice(0, 2).map(x => x[1]);
    if (van.length === conSombra.length && van.every(f => conSombra.includes(f))) return;
    for (const f of conSombra) if (!van.includes(f)) { f.castShadow = false; if (f.shadow.map) { f.shadow.map.dispose(); f.shadow.map = null; } }
    for (const f of van) f.castShadow = true;
    conSombra.splice(0, 9, ...van); sucias = Math.max(sucias, 3);
  }
  // al entrar o salir un vehículo se reparten en el acto, antes de que se preparen los sombreadores de la escena (cambiar luego cuántas sombras hay los rehace todos)
  for (const s of ['childadded', 'childremoved']) scene.addEventListener(s, e => { if (e.child.userData.actor != null && nivel >= 2 && A.datos.noche > 0.7) sombrasFaros(true); });
  // La lluvia, el granizo y los copos se crean la primera vez y luego solo se enseñan o se esconden: soltarlos y rehacerlos en cada cambio obligaba a preparar
  // otra vez sus sombreadores (y dejaba a medias la preparación de la escena, con la imagen en negro). Cambiar la cantidad es cambiar cuántos se dibujan.
  const cae = { lluvia: null, granizo: null, nieve: null, haces: null }, CREA = { lluvia: () => creaLluvia(scene), granizo: () => creaGranizo(scene), nieve: () => creaNevada(scene) };
  const PARTE = { lluvia: [0, 0.44, 1], granizo: [0, 0.5, 1], nieve: [0.18, 0.5, 1] };      // según la calidad; en baja solo caen unos pocos copos
  function ponPrecipitacion() {
    for (const k in CREA) { const f = va[k], q = PARTE[k][nivel]; if (f > 0 && q && !cae[k]) cae[k] = CREA[k](); if (cae[k]) cae[k].cantidad(f, q); }
    if (!cae.haces && nivel > 0 && P.noche > 0.4 && va.lluvia + va.granizo + va.nieve > 0) cae.haces = creaHaces(scene);
  }
  // Unos segundos después de abrir, en un ordenador, se dejan hechos y con sus sombreadores: así el primer toque a un deslizador no da un tirón.
  async function preparaTiempo(ms0 = 400) {
    const pausa = ms => new Promise(r => setTimeout(r, ms));
    for (const k of ['lluvia', 'granizo', 'nieve', 'haces']) { if (nivel === 0) return; if (!cae[k]) { cae[k] = k === 'haces' ? creaHaces(scene) : CREA[k](); if (k !== 'haces') cae[k].cantidad(0); await compila(cae[k].grupo); } await pausa(ms0); }
    traeNubes();
  }
  const NOCHE_LL = 0.42, COL_LL = [new THREE.Color(0xc9d3dc), new THREE.Color(0xffe3bd)];
  function muevePrecipitacion(dt) {
    if (va.lluvia + va.granizo + va.nieve <= 0) { if (cae.haces) cae.haces.grupo.visible = false; return; }
    const n = recogeLuces(scene, focos, cam, P.noche); ponSuelo(A.altoDe, cam.position.x, cam.position.z);
    // de noche la calle tiene luz por todas partes (farolas lejanas, ventanas, el cielo naranja): la gota se ve algo aunque no la cruce ningún foco. Es un número que ya leía el dibujo: ni una luz más
    if (va.lluvia > 0) { const no = Math.min(1, P.noche); U_LUZ.uBase.value = Math.max(U_LUZ.uBase.value, NOCHE_LL * no * (0.55 + 0.45 * va.lluvia)); if (cae.lluvia) cae.lluvia.grupo.children[0].material.uniforms.uColor.value.copy(COL_LL[0]).lerp(COL_LL[1], no); }
    for (const k in CREA) if (cae[k] && cae[k].grupo.visible) cae[k].pinta(dt);
    if (cae.haces) { if (nivel > 0 && P.noche > 0.4) cae.haces.pinta(dt, n[0], n[1], va.lluvia, va.granizo, va.nieve, nivel >= 2 ? 1 : 0.5); else cae.haces.grupo.visible = false; }
  }
  // Todo suelo se viste para la nieve al entrar, aunque no nieve: hacerlo la primera vez que nevaba obligaba a preparar otra vez todos los sombreadores.
  // Como cambian de materiales cuando les llegan las texturas, se repasan de vez en cuando: los primeros segundos y mientras nieva.
  let vezNieve = 0, vigila = 0;
  function vigilaNieve() { if (!(va.nieve || va.granizo) && performance.now() > vigila) return; if (vezNieve++ % 60 === 0) for (const o of scene.children) if (o.userData.actor == null && !o.isLight) visteNieve(o); }
  scene.addEventListener('childadded', e => { if (e.child.userData.actor == null && !e.child.isLight) { visteNieve(e.child); vigila = performance.now() + 12000; vezNieve = 1; } });
  const ct = creaCieloTiempo(renderer, scene), oc = creaOclusion(renderer, scene, cam); let antesT = performance.now();
  const vSol = new THREE.Vector3(), eje = new THREE.Vector3(0, 1, 0);
  let cs = null, envDe = null, envYa = 0, envPide = 0, envLado = 256; const colDS = new THREE.Vector3();      // el cielo de la hora de verdad
  let pOjos = null, pCristal = null;      // la luna del coche (parabrisas.js): va justo después de la escena
  const A = {
    sol, hora: 'dia', actual: 'dia', datos: { noche: 0, bruma: 0, nombre: 'Día', mojado: 0 }, comp, oc, altoDe: null, alCambiar: null, entiende, P, horaReal: 172,      // horaReal: día del año con el que valen los atajos 'dia', 'atardecer'…; 0 = las fotos de cielo de antes
    get nieblaMas() { return Math.max(0, P.niebla - HORAS[A.hora].niebla) * (0.42 + 0.5 * Math.min(1, va.niebla / TIPICO)) / (1 + Math.max(0, cam.position.y - 20) / 170); },      // lo que se deja de ver por la lluvia o la niebla
    libera() { for (const k in cae) if (cae[k]) { cae[k].libera(); cae[k] = null; } ct.libera(); oc.libera(); cs?.libera(); },      // quita lo que cae y suelta su memoria
    get puesto() { return { hora: A.hora, tiempo: { ...meta } }; },
    paraSuelo() { return [A.hora === 'dia' ? A.actual : 'noche', { hora: A.hora, mojado: P.humedo, tapado: P.tapado, frio: A.hora === 'dia' ? 1 - P.tapado : 0, ...pesos }]; },
    tiempo(t) { let otro = false; for (const k of TIEMPOS) if (t && t[k] != null) { const v = lim01(t[k]); if (v !== meta[k]) { meta[k] = v; otro = true; } } return otro; },
    oclusion(si) { oc.pon(si); },
    ponCoches: l => ponCoches(l, cam.position.x, cam.position.z),      // los vehículos cerrados: dentro no llueve ni nieva
    get hondo() { return hondo; }, ponCristal(p) { pCristal = p; comp.insertPass(p, 1); },
    ponOjos(p) { pOjos = p; let de = null; const r0 = pEscena.render; pEscena.render = function (r, e, l, ...x) { de = l; return r0.call(this, r, e, l, ...x); }; p.fondo = () => de; comp.insertPass(p, comp.passes.indexOf(pSalida)); },      // cómo ve el conductor (vista_ojos.js): lo último antes de pasar a pantalla
    get noche() { return P.noche; }, get cieloSol() { return cs; }, solAhora: null, get vivo() { return A.hora === 'viva'; }, mudo: false,
    // La hora de verdad: min (minutos de reloj, hora oficial) y dia (1…365). Barata: se puede llamar en cada imagen mientras se arrastra. Devuelve lo que dice solEn.
    ponHora(min, dia = A.solAhora?.dia ?? 172) {
      if (!cs) { cs = creaCieloSol(renderer, scene); cs.lista = cielo(HORAS.dia.cielo).then(async k => { const t = k.plano(); renderer.initTexture(t); await espera(); cs.nubes(t, k.dir); envLado = Math.round(k.env.image.height / 4); envDe = null; if (A.vivo) A.ponHora(A.solAhora.min, A.solAhora.dia); if (!adelantado) { adelantado = true; setTimeout(adelanta, 6000); if (!matchMedia('(pointer: coarse)').matches && !navigator.connection?.saveData) setTimeout(preparaTiempo, 3500); } }).catch(e => console.warn('ambiente: sin nubes', e)); }
      const s = solEn(dia, min), g = s.alt / RAD, era = A.hora; let i = 0; while (i < SOLAR.length - 2 && g > SOLAR[i + 1][0]) i++; const a = SOLAR[i], b = SOLAR[i + 1], k = Math.max(0, Math.min(1, (g - a[0]) / (b[0] - a[0]))), v = j => a[j] + (b[j] - a[j]) * k, H = HORAS.viva, luna = g < -5;
      vSol.set(Math.cos(s.alt) * Math.cos(s.az), Math.sin(s.alt), -Math.cos(s.alt) * Math.sin(s.az)); A.solAhora = { ...s, min, dia, dir: vSol.clone() }; A.dirSol = vSol.clone(); A.hora = 'viva'; turno++;
      cs.pon(vSol, { k: v(2), noche: v(6), base: v(12) });
      Object.assign(H, { sol: luna ? v(1) : v(1) * Math.min(1, cs.llega * 1.7), env: v(3), expo: v(4), hemi: v(5), noche: v(6), farola: v(7), cono: v(8), niebla: v(9), bruma: v(10), rayos: v(11), fondo: 1, horizonte: 1, bloom: v(6) > 0.3 ? [0.22 + 0.33 * v(6), 0.72, 1.0] : [0.16, 0.55, 1.1], colSol: luna ? 0xb4c6ff : colA.copy(cs.colSol).lerp(colB.setRGB(1, 0.93, 0.84), 0.22).getHex(), colCielo: colA.setHex(a[13]).lerp(colB.setHex(b[13]), k).getHex(), colSuelo: colA.setHex(a[14]).lerp(colB.setHex(b[14]), k).getHex() });
      { const p = g > 14 ? ['dia', 'dia', 0] : g > 2 ? ['atardecer', 'dia', (g - 2) / 12] : g > -7 ? ['noche', 'atardecer', (g + 7) / 9] : ['noche', 'noche', 0], X = CON[p[0]], Y = CON[p[1]], q = p[2]; for (const t of TIEMPOS) { const x = X[t], y = Y[t], z = CON.viva[t]; for (const n of ['sol', 'env', 'fondo', 'niebla', 'horizonte', 'expo', 'farola', 'cono', 'noche', 'bruma', 'hemi']) z[n] = (x[n] ?? 0) + ((y[n] ?? 0) - (x[n] ?? 0)) * q; z.bloom = x.bloom.map((w, j) => w + (y.bloom[j] - w) * q); z.tinte = [0, 1, 2].map(j => (x.tinte?.[j] ?? 1) + ((y.tinte?.[j] ?? 1) - (x.tinte?.[j] ?? 1)) * q); z.colSol = colA.setHex(x.colSol).lerp(colB.setHex(y.colSol), q).getHex(); z.colNiebla = colA.setHex(x.colNiebla).lerp(colB.setHex(y.colNiebla), q).getHex(); if (p[0] === 'noche') { z.sol *= 0.45 + 0.55 * q; z.expo *= 0.66 + 0.34 * q; } } }
      const ds = colDS.set(vSol.x, Math.max(vSol.y, 0.055), vSol.z); if (luna) ds.set(0.42, 0.72, -0.55); ds.normalize(); if (!A.dS || A.dS.angleTo(ds) > (FINO ? 1e-6 : 0.0025)) { A.dS = (A.dS || new THREE.Vector3()).copy(ds); ponSombra(foco.x, foco.z, medio); sucias = Math.max(sucias, 2); }
      if (era !== 'viva') { scene.background = new THREE.Color(0, 0, 0); scene.backgroundIntensity = 1; scene.environmentRotation.set(0, 0, 0); scene.backgroundRotation.set(0, 0, 0); ct.gira(0); cieloPuesto = 'vivo'; vezNieve = 0; vigilaNieve(); envDe = null; sombrasFaros(true); sucias = 60; } cs.ve(true); horizA = cs.horizonte;
      const ya = performance.now(); if (!envDe || (FINO ? envDe.angleTo(vSol) > 0.0015 : envDe.angleTo(vSol) > 0.012 && ya - envYa > 90)) { envHora = cs.entorno(pmrem, envLado); envDe = vSol.clone(); envYa = ya; envPide = 0; } else if (envDe.angleTo(vSol) > 0.002) envPide = ya + 160;      // la luz del cielo se rehace a saltos pequeños, y una vez más al parar
      aplica(); return A.solAhora;
    },
    pon(a, b, solAz) {      // ver arriba. También vale lo de antes: pon(nombre, solAz)
      if (typeof b === 'number') { solAz = b; b = undefined; }
      const q = entiende(a, b) || entiende('dia'); if (A.horaReal && ATAJO[q.hora] && solAz == null) { Object.assign(meta, q.tiempo); Object.assign(va, q.tiempo); const d = A.solAhora?.dia ?? A.horaReal; A.ponHora(ATAJO[q.hora](solEn(d, 720)), d); return cs.lista; }
      cs?.ve(false); const c = HORAS[q.hora]; A.hora = q.hora; A.solAz = solAz; Object.assign(meta, q.tiempo); Object.assign(va, q.tiempo);
      const miTurno = ++turno;
      // Lo que no depende del cielo se pone ya. Mientras se baja el de esta hora (la primera vez, varios segundos si la conexión es lenta) no se puede quedar puesto
      // el de antes: la noche salía con el cielo de día a toda luz. Va un fondo liso y la luz del entorno que haya, llevada a la fuerza de la hora nueva.
      if (cieloPuesto !== c.cielo) { scene.background = new THREE.Color(c.colNiebla); scene.backgroundIntensity = 1; envHora = null; horizA = null; }
      aplica(); vezNieve = 0; vigilaNieve(); sombrasFaros(true); sucias = 90;
      return cielo(c.cielo).then(async k => {
        if (miTurno !== turno) return;
        if (!k.subido) { k.subido = true; renderer.initTexture(k.fondo); await espera(); if (miTurno !== turno) return; }
        if (!adelantado) { adelantado = true; setTimeout(adelanta, 6000); if (!matchMedia('(pointer: coarse)').matches && !navigator.connection?.saveData) setTimeout(preparaTiempo, 3500); }
        // se gira el cielo para que su sol venga del rumbo pedido
        const azCielo = Math.atan2(k.dir.z, k.dir.x), giro = (solAz ?? c.az) * RAD - azCielo;
        vSol.copy(k.dir).applyAxisAngle(eje, -giro); A.dirSol = vSol.clone();
        scene.background = k.fondo; envHora = k.env; horizA = k.hor; cieloPuesto = c.cielo;
        scene.backgroundRotation.set(0, -giro, 0); scene.environmentRotation.set(0, -giro, 0); ct.gira(giro); scene.backgroundIntensity = c.fondo;
        const alt = Math.max(vSol.y, 0.2), dS = new THREE.Vector3(vSol.x, alt, vSol.z).normalize();
        A.dS = dS.clone(); ponSombra(foco.x, foco.z, medio); aplica();
        sucias = 90;
      }).catch(e => { console.warn('ambiente: no ha llegado el cielo', c.cielo, e); delete cielos[c.cielo]; });      // sin cielo se queda con el fondo liso; la próxima vez se vuelve a pedir
    },
    ponFarolas, aj,
    ajusta(o) { for (const k in aj) if (typeof o[k] === 'number' && isFinite(o[k])) aj[k] = Math.max(0, Math.min(2, o[k])); aplicaAj(); sucias = Math.max(sucias, 4); },
    tamano(w, h, pr) { comp.setPixelRatio(pr); comp.setSize(w, h); pRayos.uniforms.uAspecto.value = w / h; oc.tamano(Math.floor(w * pr), Math.floor(h * pr)); },
    calidad(n) {
      nivel = scene.userData.nivel = n; sombrasFaros(true); const m = n >= 2 ? LADO : 2048;
      renderer.shadowMap.enabled = n > 0; sol.castShadow = n > 0;
      if (sol.shadow.mapSize.x !== m) { sol.shadow.mapSize.set(m, m); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } }
      scene.traverse(o => { if (o.material) for (const x of [].concat(o.material)) x.needsUpdate = true; });
      oc.calidad(n); sucias = 90; aplica();
    },
    sombras(n = 30) { sucias = Math.max(sucias, n); },
    // En una carretera larga la acción se va lejos del centro: las sombras de la vista amplia (105 m a cada lado) se llevan adonde se mira; de cerca siguen a la cámara (sigueVista).
    centra(x, z) {
      if (Math.hypot(x - centro.x, z - centro.z) < 25) return;
      centro.set(Math.round(x / 5) * 5, 0, Math.round(z / 5) * 5);
    },
preparaTiempo: ms => preparaTiempo(ms), compila,
    pinta(soloAntes) {      // soloAntes: deja todo listo (sombras, detalle, lluvia) pero no dibuja; lo usa comparador.js, que dibuja cada franja por su cuenta
      if (!focos.length) { ponFarolas(Array.from({ length: nivel >= 2 ? NFOCOS : 4 }, () => ({ x: 0, y: -500, z: 0 }))); ponFarolas([]); } if (FINO) mueveFarolas(); if (nivel > 0) sigueVista();
      sombrasFaros();
      // versión de cada vehículo según lo lejos que está y la calidad (niveles.js)
      const pxm = renderer.domElement.height / (2 * Math.tan(cam.fov * RAD / 2));
      let techo = null;
      for (const o of scene.children) { const d = o.userData; if (d.ponDetalle && o.visible) d.ponDetalle(cam.position.distanceTo(o.position), nivel, pxm); if (d.techo) techo = d.techo; }
      ponTecho(techo);      // túnel de la escena: dentro no llueve ni nieva
      vigilaNieve();
      const ahora = performance.now(), dt = Math.max(0, Math.min(0.1, (ahora - antesT) / 1000)); antesT = ahora; let mueve = false;
      for (const k of TIEMPOS) if (va[k] !== meta[k]) { mueve = true; const f = meta[k] - va[k]; va[k] = Math.abs(f) < 0.004 ? meta[k] : va[k] + f * (1 - Math.exp(-dt / 0.09)); }
      if (envPide && ahora > envPide && A.vivo) { envPide = 0; envHora = cs.entorno(pmrem, envLado); envDe = A.dirSol.clone(); envYa = ahora; ponEntorno(); }
      if (mueve) aplica();
      ct.pinta(dt); muevePrecipitacion(dt);
      if (sucias > 0 && nivel > 0) { renderer.shadowMap.needsUpdate = true; sucias--; }
      if (soloAntes === true) return;
      const luna = pCristal && pCristal.enabled; pBloom.enabled = nivel > 0;      // en baja, el postproceso solo se usa si hay algo en la luna
      if (nivel === 0 && !luna && !(pOjos && pOjos.enabled)) { renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, cam); return; }
      // rayos de sol: dónde cae el sol en pantalla
      let f = 0;
      if (P.rayos > 0.002 && nivel >= 2 && A.dirSol) {
        const p = vSol.copy(A.dirSol).multiplyScalar(1000).add(cam.position).project(cam);
        if (p.z < 1) { f = P.rayos * THREE.MathUtils.smoothstep(2.0 - Math.max(Math.abs(p.x), Math.abs(p.y)), 0.2, 1.0); pRayos.uniforms.uSol.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); }
      }
      pRayos.uniforms.uFuerza.value = f; pRayos.enabled = f > 0.001; if (pCristal) pCristal.conCielo = pRayos.enabled; pRayos.uniforms.uAlfa.value = luna ? 1 : 0;
      // app.js pone la bruma de cada altura en cada imagen; la del tiempo se añade solo mientras se dibuja
      const f0 = scene.fog.density; scene.fog.density = f0 + A.nieblaMas; comp.render(); scene.fog.density = f0;
    },
  };
  return A;
}
