// tipos_remolques.js — vehículos con remolque ligero y moto con sidecar. Sin three.js: sirve igual en el navegador y en Node.
// Misma forma que TIPOS y VISION de sim.js. Se añaden en sim.js, después de definir TIPOS y VISION, con:
//   Object.assign(TIPOS, TIPOS_REMOLQUES); Object.assign(VISION, creaVisionRemolques(VISION));
// Todas las medidas son típicas aproximadas (no son límites legales ni las de un modelo concreto).
//
// rem: L, W = largo y ancho de la CAJA (sin la lanza); eng = del centro del vehículo tractor a la bola de enganche;
//      eje = de la bola al eje (o al centro de los dos ejes); del = del frente de la caja a la bola: aquí es NEGATIVO, porque la
//      bola queda por delante de la caja (|del| es la lanza); en el semirremolque del camión es positivo. Las cuentas de
//      preparaRemolque() y remolque() de sim.js valen igual con los dos signos.
//      fig = figura que dibuja vehiculos_remolques.js; H = altura total; alto = si tapa la vista.
// base: tipo que tira de él (lo dibuja creaVehiculo). Un remolque de caja es alto aunque el coche no lo sea.
export const REMOLQUES = {
  carga: { fig: 'carga', nombre: 'remolque ligero con lona', L: 2.5, W: 1.55, H: 1.5, del: -1.15, eje: 2.5, alto: false },
  caravana: { fig: 'caravana', nombre: 'caravana', L: 5.2, W: 2.2, H: 2.6, del: -1.25, eje: 4.05, alto: true },
  caballos: { fig: 'caballos', nombre: 'remolque de caballos', L: 3.3, W: 2.0, H: 2.35, del: -1.2, eje: 3.05, alto: true },
  motos: { fig: 'motos', nombre: 'remolque portamotos', L: 2.5, W: 1.65, H: 1.45, del: -1.2, eje: 2.6, alto: false },
  barca: { fig: 'barca', nombre: 'remolque con barca', L: 5.2, W: 1.9, H: 1.75, del: -1.0, eje: 4.2, alto: false },
  equipaje: { fig: 'equipaje', nombre: 'remolque de equipaje', L: 3.2, W: 1.8, H: 2.1, del: -1.7, eje: 3.5, alto: true },
};
const BASES = {      // medidas de sim.js; la bola sobresale 10 cm del paragolpes
  turismo: { L: 4.3, W: 1.8, alto: false, nombre: 'Turismo' },
  furgo: { L: 5.4, W: 2.0, alto: true, nombre: 'Furgoneta' },
  bus: { L: 12, W: 2.55, alto: true, nombre: 'Autobús' },
};
function con(base, clave, vmax) {
  const B = BASES[base], { nombre, ...r } = REMOLQUES[clave];
  return { L: B.L, W: B.W, alto: B.alto, nombre: B.nombre + ' con ' + nombre, clase: 'vehiculo', base, vmax, rem: { ...r, eng: B.L / 2 + 0.1 } };
}
// vmax: velocidad orientativa de crucero (m/s), no el límite legal
export const TIPOS_REMOLQUES = {
  turismo_remolque: con('turismo', 'carga', 25),
  turismo_caravana: con('turismo', 'caravana', 22),
  turismo_caballos: con('turismo', 'caballos', 22),
  turismo_motos: con('turismo', 'motos', 25),
  turismo_barca: con('turismo', 'barca', 22),
  furgo_remolque: con('furgo', 'carga', 25),
  furgo_caballos: con('furgo', 'caballos', 22),
  bus_remolque: con('bus', 'equipaje', 22),
  // la moto va a la izquierda del conjunto y el sidecar a la derecha; el origen está en el centro del rectángulo que ocupan los dos
  moto_sidecar: { L: 2.3, W: 1.75, alto: false, nombre: 'Moto con sidecar', clase: 'vehiculo', vmax: 25, motoY: 0.46 },
};

const copia = o => JSON.parse(JSON.stringify(o));
// Visión: la del vehículo que tira (lo que tapa el propio remolque lo resta queVe() con el rectángulo del remolque) y, además, los
// rectángulos pegados al remolque que no alcanza a ver con el conjunto recto. VISION: la de sim.js, para no repetir sus números.
export function creaVisionRemolques(VISION) {
  const r = {};
  for (const [tipo, T] of Object.entries(TIPOS_REMOLQUES)) {
    if (!T.rem) continue;
    const v = copia(VISION[T.base]), x1 = -T.rem.eng + T.rem.del, x0 = x1 - T.rem.L, w = T.rem.W / 2;
    // detrás de una caja alta no se ve nada: unos metros marcados como ciegos; con las bajas, solo lo que queda pegado
    v.cerca.push([x0 - (T.rem.alto ? 6 : 1.5), x0, -w, w]);
    v.cerca.push([x1, -T.L / 2, -w, w]);      // el hueco de la lanza
    r[tipo] = v;
  }
  const y = TIPOS_REMOLQUES.moto_sidecar.motoY;
  r.moto_sidecar = { ojo: [0.17, y], alto: 1.53, perif: 95, pilares: [],
    espejos: [{ n: 'izq', pos: [0.45, y + 0.41], alto: 1.16, dir: 172, semi: 9 }, { n: 'der', pos: [0.45, y - 0.41], alto: 1.16, dir: -172, semi: 9 }],
    cerca: [[-0.7, 0.9, -1.3, -0.87]] };      // lo que tapa el sidecar a ras de suelo, a su derecha
  return r;
}
