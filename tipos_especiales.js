// tipos_especiales.js — vehículos largos, especiales y de acompañamiento. Sin three.js: sirve igual en el navegador y en Node.
// Misma forma que TIPOS y VISION de sim.js, que los añade él mismo. Los dibuja vehiculos_especiales.js con estas mismas medidas.
// Medidas y masas: típicas aproximadas, no las de un modelo concreto ni límites legales. Los límites y su norma están en CASOS_largos_y_especiales.md.
//
// Como en tipos_remolques.js: rem = { L, W de la caja; eng = del centro de quien tira al enganche; eje = del enganche al eje; del = del frente de la caja
// al enganche (negativo si hay lanza) }. Aquí, además:
//   rem.rem    un segundo remolque que cuelga del primero (su eng se cuenta desde el centro del primero). Lo mueven sim.js, cruces.js y tramos.js.
//   rem.guia   sus ejes de atrás giran, al revés que el enganche y g veces lo que se dobla el conjunto. Un eje que gira así recorta como uno fijo que
//              estuviera más cerca del enganche (eje real / (1 + g)): ese es el número que va en «eje», y así la cuenta de siempre vale sin tocarla.
//   rem.ejes   sitio de cada eje en el marco de la caja, para dibujarlo;   rem.r = radio de la rueda;   adel = cuánto va adelantada la cabina del modelo.
const G3 = 0.6;      // tractora de tres ejes: la cabina de serie va 0,6 m por delante del centro
const tractora3 = { L: 7.0, W: 2.55, alto: true, clase: 'vehiculo', base: 'camion', adel: G3, ejes: [2.0, -1.64, -2.99] };
export const TIPOS_ESPECIALES = {
  gondola: { ...tractora3, nombre: 'Góndola con excavadora', vmax: 16.7, rem: { L: 16.2, W: 3.0, H: 4.3, eng: 2.3, del: 1.4, eje: 10.6, guia: 0.11, ejes: [-3.0, -4.36, -5.72, -7.08], r: 0.41 } },
  // la misma góndola con un módulo de casa prefabricada, que sobresale por los dos lados: W es el ancho de la carga; plataforma, el de la góndola
  casa: { ...tractora3, nombre: 'Transporte de módulo de casa', vmax: 13.9, rem: { L: 16.2, W: 4.4, plataforma: 3.0, H: 4.3, eng: 2.3, del: 1.4, eje: 10.6, guia: 0.11, ejes: [-3.0, -4.36, -5.72, -7.08], r: 0.41 } },
  pala: { ...tractora3, nombre: 'Transporte de pala de aerogenerador', vmax: 13.9, rem: { L: 44, W: 2.6, H: 4.2, eng: 2.3, del: 1.2, eje: 16.7, guia: 0.74, ejes: [-6.8, -8.16, -9.52], r: 0.43, cola: 11.7 } },
  tren: { L: 6.0, W: 2.5, alto: true, nombre: 'Tren de carretera de 25 metros', clase: 'vehiculo', vmax: 25, base: 'camion',
    rem: { L: 11.0, W: 2.55, H: 4.0, eng: 1.5, del: 1.6, eje: 7.5, caja: 7.85, ejes: [-2.29, -3.6, -4.91], r: 0.5,
      rem: { L: 13.6, W: 2.55, H: 4.0, eng: 4.85, eje: 7.7, del: 1.6 } } },
  grua: { L: 12.4, W: 2.75, alto: true, nombre: 'Grúa autopropulsada', clase: 'vehiculo', vmax: 22.2, ejes: [3.35, 1.7, -2.35, -4.0], r: 0.67, frente: 5.0 },      // frente: hasta dónde llega el chasis; de ahí a L/2 sobresale la pluma
  hormigonera: { L: 9.4, W: 2.55, alto: true, nombre: 'Camión hormigonera', clase: 'vehiculo', vmax: 22.2, base: 'camion', adel: 1.8, ejes: [3.2, 1.35, -2.0, -3.36], r: 0.5 },
  // camión rígido de caja cerrada, de dos ejes: el del permiso C (permisos.js)
  rigido: { L: 9.2, W: 2.55, alto: true, nombre: 'Camión', clase: 'vehiculo', vmax: 25, base: 'camion', adel: 1.7, ejes: [3.1, -2.35], r: 0.5 },
  camion_ganado: { L: 10.4, W: 2.55, alto: true, nombre: 'Camión de ganado', clase: 'vehiculo', vmax: 22.2, base: 'camion', adel: 2.3, ejes: [3.7, -1.75, -3.1], r: 0.5 },
  tractor_remolque: { L: 4.5, W: 2.2, alto: true, nombre: 'Tractor con remolque de cuatro ejes', clase: 'vehiculo', vmax: 11.1, base: 'tractor', rem: { L: 8.6, W: 2.55, H: 3.75, eng: 2.35, del: -1.25, eje: 5.4, ejes: [1.95, 0.72, -2.0, -3.23], r: 0.52 } },
  tractor_apero: { L: 4.5, W: 2.2, alto: true, nombre: 'Tractor con apero colgado', clase: 'vehiculo', vmax: 11.1, base: 'tractor', rem: { L: 2.6, W: 3.0, H: 1.75, eng: 2.2, del: 0, eje: 1, fijo: true } },
  cosechadora: { L: 8.2, W: 3.45, alto: true, nombre: 'Cosechadora con el cabezal en un carro', clase: 'vehiculo', vmax: 8.3, rem: { L: 6.6, W: 2.5, H: 1.75, eng: 4.2, del: -1.5, eje: 5.0, ejes: [2.2, -2.2], r: 0.36, alto: false } },
  bus_articulado: { L: 10.6, W: 2.55, alto: true, nombre: 'Autobús articulado', clase: 'vehiculo', vmax: 22.2, base: 'bus', adel: -0.7, rem: { L: 6.6, W: 2.55, H: 2.97, eng: 5.75, del: -0.45, eje: 3.4 } },
  piloto: { L: 4.3, W: 1.85, alto: false, nombre: 'Coche piloto', clase: 'vehiculo', vmax: 33, base: 'turismo' },
  acompanamiento: { L: 5.4, W: 2.0, alto: true, nombre: 'Furgón de acompañamiento', clase: 'vehiculo', vmax: 30, base: 'furgo' },
  carruaje: { L: 6.6, W: 1.9, alto: true, nombre: 'Coche de caballos', clase: 'vehiculo', vmax: 4.2 },
  caballo: { L: 2.4, W: 0.7, alto: true, nombre: 'Caballo suelto', clase: 'animal', vmax: 1.8 },
};
// Para tramos.js: aceleración (m/s²), velocidad a la que van en autovía y en carretera (km/h) y lo que les afecta el viento
export const DIN_ESPECIALES = {
  gondola: { acel: 0.4, vA: 60, vC: 50, viento: 0.4 }, casa: { acel: 0.6, vA: 60, vC: 45, viento: 0.8 }, pala: { acel: 0.35, vA: 60, vC: 40, viento: 0.9 }, tren: { acel: 0.45, vA: 90, vC: 80, viento: 0.6 }, grua: { acel: 0.7, vA: 80, vC: 70, viento: 0.5 },
  hormigonera: { acel: 0.7, vA: 80, vC: 70, viento: 0.5 }, camion_ganado: { acel: 0.8, vA: 90, vC: 80, viento: 0.6 }, rigido: { acel: 0.9, vA: 90, vC: 80, viento: 0.8 }, tractor_remolque: { acel: 0.4, vA: 25, vC: 25, viento: 0.5 }, tractor_apero: { acel: 0.6, vA: 25, vC: 25, viento: 0.4 }, cosechadora: { acel: 0.4, vA: 25, vC: 25, viento: 0.6 },
  bus_articulado: { acel: 0.9, vA: 80, vC: 80, viento: 1 }, piloto: { acel: 2.4, vA: 120, vC: 90, viento: 1 }, acompanamiento: { acel: 1.5, vA: 90, vC: 80, viento: 1.4 }, carruaje: { acel: 0.5, vA: 12, vC: 12, viento: 0.6 }, caballo: { acel: 3, vA: 6, vC: 6, viento: 0.3 },
};
export const LENTOS = ['tractor_remolque', 'tractor_apero', 'cosechadora', 'carruaje'];

const copia = o => JSON.parse(JSON.stringify(o));
const corre = (v, d) => { v = copia(v); v.ojo[0] += d; for (const e of v.espejos) e.pos[0] += d; for (const r of v.cerca) { r[0] += d; r[1] += d; } return v; };
// Visión orientativa. La cabina es la del modelo base, así que se corre lo mismo que ella; a cada uno se le suma lo que tapa su propio cuerpo.
export function creaVisionEspeciales(VISION) {
  const r = {};
  for (const t of ['gondola', 'casa', 'pala', 'hormigonera', 'camion_ganado', 'rigido', 'bus_articulado']) r[t] = corre(VISION[TIPOS_ESPECIALES[t].base], TIPOS_ESPECIALES[t].adel);
  r.tren = copia(VISION.camion); r.tractor_remolque = copia(VISION.tractor); r.tractor_apero = copia(VISION.tractor); r.piloto = copia(VISION.turismo); r.acompanamiento = copia(VISION.furgo);
  // lo que queda pegado detrás de un vehículo rígido alto no lo enseña ningún espejo
  for (const t of ['hormigonera', 'camion_ganado', 'rigido', 'grua']) { const T = TIPOS_ESPECIALES[t]; (r[t] ||= { cerca: [] }).cerca.push([-T.L / 2 - 7, -T.L / 2, -T.W / 2, T.W / 2]); }
  // grúa: se conduce a la izquierda, bajo, y la pluma tapa la derecha y parte de delante
  r.grua = { ojo: [3.95, 0.86], alto: 2.35, perif: 100, pilares: [{ c: 40, w: 8 }, { c: -38, w: 17 }, { c: -72, w: 9 }],
    espejos: [{ n: 'izq', pos: [4.75, 1.58], alto: 2.3, dir: 170, semi: 12 }, { n: 'der', pos: [4.75, -1.58], alto: 2.3, dir: -168, semi: 13 }],
    cerca: [[5.0, 8.2, -1.7, 1.5], [0.8, 5.4, -4.6, -1.38], [3.0, 5.2, 1.38, 2.1], ...r.grua.cerca] };
  // cosechadora: cabina alta, delante y en el centro; las ruedas y el cuerpo tapan los costados, y detrás no se ve nada pegado
  r.cosechadora = { ojo: [2.75, 0], alto: 3.0, perif: 100, pilares: [{ c: 42, w: 5 }, { c: -42, w: 5 }],
    espejos: [{ n: 'izq', pos: [3.55, 1.75], alto: 3.0, dir: 170, semi: 12 }, { n: 'der', pos: [3.55, -1.75], alto: 3.0, dir: -170, semi: 12 }],
    cerca: [[4.1, 7.4, -1.8, 1.8], [0.4, 4.1, -3.6, -1.72], [0.4, 4.1, 1.72, 3.6], [-6.2, -4.1, -1.72, 1.72]] };
  // cochero: va alto y sin cabina, pero los caballos tapan lo que hay justo delante
  r.carruaje = { ojo: [-0.75, 0.2], alto: 2.25, perif: 100, pilares: [], espejos: [], cerca: [[-0.2, 5.4, -0.95, 0.95], [-4.6, -3.3, -0.95, 0.95]] };
  r.caballo = { ojo: [1.05, 0], alto: 1.75, perif: 170, pilares: [], espejos: [], cerca: [] };
  return r;
}
