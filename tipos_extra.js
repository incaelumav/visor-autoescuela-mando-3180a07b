// tipos_extra.js — medidas y zonas de visión de los actores que no son coches: peatones, bicis, motos, patinetes, jinetes,
// animales, tractor y vehículos de urgencia. Sin three.js: sirve igual en el navegador y en Node.
// Tienen la misma forma que TIPOS y VISION de sim.js y se añaden a ellos con:
//   Object.assign(TIPOS, TIPOS_EXTRA); Object.assign(VISION, VISION_EXTRA);
// Las figuras las dibuja vehiculos.js (creaVehiculo), que lee de aquí estas medidas.

// L, W: largo y ancho (m). alto: tapa la vista a los demás. clase: 'persona' | 'dosRuedas' | 'animal' | 'vehiculo'.
// vmax: velocidad orientativa de lo más deprisa que suele ir (m/s).
export const TIPOS_EXTRA = {
  peaton: { L: 0.5, W: 0.5, alto: false, nombre: 'Peatón', clase: 'persona', vmax: 1.6 },                  // andando; a la carrera, unos 3
  ciclista: { L: 1.8, W: 0.6, alto: false, nombre: 'Ciclista', clase: 'dosRuedas', vmax: 7 },              // 25 km/h
  moto: { L: 2.1, W: 0.8, alto: false, nombre: 'Motocicleta', clase: 'dosRuedas', vmax: 33.3 },            // 120 km/h
  ciclomotor: { L: 1.8, W: 0.7, alto: false, nombre: 'Ciclomotor', clase: 'dosRuedas', vmax: 12.5 },      // 45 km/h: su tope (RGC, art. 48.1.e)
  patinete: { L: 1.2, W: 0.5, alto: false, nombre: 'Patinete eléctrico', clase: 'dosRuedas', vmax: 6.9 },  // 25 km/h: su tope legal
  jinete: { L: 2.4, W: 0.8, alto: true, nombre: 'Jinete a caballo', clase: 'animal', vmax: 1.8 },          // al paso; al trote, unos 4
  tractor: { L: 4.5, W: 2.2, alto: true, nombre: 'Tractor', clase: 'vehiculo', vmax: 11.1 },               // 40 km/h
  ambulancia: { L: 5.6, W: 2.1, alto: true, nombre: 'Ambulancia', clase: 'vehiculo', vmax: 33.3 },
  policia: { L: 4.3, W: 1.8, alto: false, nombre: 'Coche de policía', clase: 'vehiculo', vmax: 38.9 },     // las mismas medidas que el turismo
  oveja: { L: 1.2, W: 0.5, alto: false, nombre: 'Oveja', clase: 'animal', vmax: 1.2 },                     // andando; asustada, unos 5
  ciervo: { L: 1.8, W: 0.6, alto: false, nombre: 'Ciervo', clase: 'animal', vmax: 14 },                    // a la carrera
  perro: { L: 1.0, W: 0.35, alto: false, nombre: 'Perro', clase: 'animal', vmax: 8 },                      // suelto y corriendo; al paso, 1,2
  peaton_perro: { L: 2.0, W: 0.9, alto: false, nombre: 'Peatón con perro', clase: 'persona', vmax: 1.4 },  // la persona detrás y el perro delante, con la correa puesta
  jabali: { L: 1.35, W: 0.45, alto: false, nombre: 'Jabalí', clase: 'animal', vmax: 10 },                  // a la carrera; al trote, 3
  vaca: { L: 2.35, W: 0.75, alto: true, nombre: 'Vaca', clase: 'animal', vmax: 1.3 },                      // andando
  silla_ruedas: { L: 1.05, W: 0.65, alto: false, nombre: 'Persona en silla de ruedas', clase: 'persona', vmax: 1.3 },
  bomberos: { L: 6.8, W: 2.5, alto: true, nombre: 'Camión de bomberos', clase: 'vehiculo', vmax: 27.8 },   // autobomba urbana
  tranvia: { L: 20, W: 2.4, alto: true, nombre: 'Tranvía', clase: 'vehiculo', vmax: 13.9 },                // por raíles, en la calle (tranvia.js)
  // los de vehiculos_autopista.js: quitanieves (con su cuchilla delante), furgón de conservación y transporte especial (góndola con carga ancha)
  quitanieves: { L: 7.9, W: 3.0, alto: true, nombre: 'Quitanieves', clase: 'vehiculo', vmax: 22 },
  conservacion: { L: 5.4, W: 2.0, alto: true, nombre: 'Vehículo de conservación', clase: 'vehiculo', vmax: 25 },
  especial: { L: 6.0, W: 2.5, alto: true, nombre: 'Transporte especial', clase: 'vehiculo', vmax: 19.4, rem: { L: 13.6, W: 3.4, eng: 1.5, eje: 7.7, del: 1.6 } },
};

// Lo que ve cada uno. Coordenadas propias: x hacia delante, y hacia la izquierda, origen en su centro. Zonas orientativas.
// ojo: dónde tiene los ojos; alto: a qué altura; perif: hasta cuántos grados a cada lado ve sin espejos; pilares: sectores que
// le tapa su propio vehículo; espejos; cerca: rectángulos pegados al vehículo que no alcanza a ver.
// Quien va a pie, en bici, en patinete o a caballo, y los animales, ven sin estorbos: sin pilares, sin espejos y sin zona tapada.
export const VISION_EXTRA = {
  peaton: { ojo: [0.08, 0], alto: 1.64, perif: 100, pilares: [], espejos: [], cerca: [] },
  ciclista: { ojo: [0.17, 0], alto: 1.63, perif: 100, pilares: [], espejos: [], cerca: [] },
  patinete: { ojo: [0.12, 0], alto: 1.74, perif: 100, pilares: [], espejos: [], cerca: [] },
  jinete: { ojo: [0.03, 0], alto: 2.33, perif: 100, pilares: [], espejos: [], cerca: [] },
  // el casco integral recorta algo los lados; dos retrovisores pequeños en el manillar
  moto: { ojo: [0.17, 0], alto: 1.53, perif: 95, pilares: [],
    espejos: [{ n: 'izq', pos: [0.45, 0.41], alto: 1.16, dir: 172, semi: 9 }, { n: 'der', pos: [0.45, -0.41], alto: 1.16, dir: -172, semi: 9 }], cerca: [] },
  // ciclomotor: se va más erguido que en la moto y los espejos quedan algo más atrás
  ciclomotor: { ojo: [0.02, 0], alto: 1.5, perif: 95, pilares: [],
    espejos: [{ n: 'izq', pos: [0.36, 0.36], alto: 1.2, dir: 172, semi: 9 }, { n: 'der', pos: [0.36, -0.36], alto: 1.2, dir: -172, semi: 9 }], cerca: [] },
  // cabina centrada sobre el eje trasero: los dos montantes de delante, el tubo de escape (a la derecha del capó) y el suelo que tapa el morro
  tractor: { ojo: [-0.7, 0], alto: 2.32, perif: 100, pilares: [{ c: 37, w: 5 }, { c: -37, w: 5 }, { c: -14.6, w: 6 }],
    espejos: [{ n: 'izq', pos: [0.2, 1.05], alto: 2.0, dir: 170, semi: 12 }, { n: 'der', pos: [0.2, -1.05], alto: 2.0, dir: -169, semi: 13 }],
    cerca: [[2.25, 4.6, -0.9, 0.9]] },
  tranvia: { ojo: [8.4, 0], alto: 2.1, perif: 100, pilares: [{ c: 40, w: 7 }, { c: -40, w: 7 }], espejos: [], cerca: [[10, 12, -1.2, 1.2]] },
  // la furgoneta de sim.js llevada a las medidas de la ambulancia
  ambulancia: { ojo: [1.35, 0.47], alto: 1.63, perif: 100, pilares: [{ c: 32, w: 9 }, { c: -52, w: 6 }],
    espejos: [{ n: 'izq', pos: [1.97, 1.18], alto: 1.47, dir: 170, semi: 10 }, { n: 'der', pos: [1.97, -1.18], alto: 1.47, dir: -168, semi: 12 }],
    cerca: [[2.8, 4.15, -1.05, 1.05], [0.62, 2.8, -2.73, -1.05]] },
  // igual que el turismo de sim.js
  policia: { ojo: [0.15, 0.37], alto: 1.18, perif: 100, pilares: [{ c: 30, w: 8 }, { c: -55, w: 5 }],
    espejos: [{ n: 'izq', pos: [0.75, 0.98], alto: 1.0, dir: 169, semi: 10 }, { n: 'int', pos: [0.45, 0], alto: 1.3, dir: 180, semi: 11, min: 2.4 }, { n: 'der', pos: [0.75, -0.98], alto: 1.0, dir: -167, semi: 12 }],
    cerca: [[2.15, 3.1, -0.9, 0.9]] },
  // con los ojos a los lados de la cabeza, ven casi todo alrededor
  oveja: { ojo: [0.55, 0], alto: 0.76, perif: 150, pilares: [], espejos: [], cerca: [] },
  ciervo: { ojo: [0.76, 0], alto: 1.54, perif: 150, pilares: [], espejos: [], cerca: [] },
  perro: { ojo: [0.41, 0], alto: 0.66, perif: 120, pilares: [], espejos: [], cerca: [] },
  peaton_perro: { ojo: [-0.52, 0.2], alto: 1.64, perif: 100, pilares: [], espejos: [], cerca: [] },
  jabali: { ojo: [0.5, 0], alto: 0.5, perif: 150, pilares: [], espejos: [], cerca: [] },
  vaca: { ojo: [0.93, 0], alto: 1.31, perif: 165, pilares: [], espejos: [], cerca: [] },
  silla_ruedas: { ojo: [0.06, 0], alto: 1.26, perif: 100, pilares: [], espejos: [], cerca: [] },
  // la cabeza tractora de sim.js, 0,5 m más adelante porque aquí el centro es el del camión entero
  bomberos: { ojo: [2.7, 0.62], alto: 2.55, perif: 100, pilares: [{ c: 38, w: 9 }, { c: -67, w: 6 }],
    espejos: [{ n: 'izq', pos: [3.35, 1.45], alto: 2.4, dir: 169, semi: 13 }, { n: 'der', pos: [3.35, -1.45], alto: 2.4, dir: -168, semi: 14 }],
    cerca: [[3.5, 5.7, -1.6, 1.6], [0.8, 4.1, -4.2, -1.25], [2.0, 3.8, 1.25, 2.0]] },
  // el camión de bomberos, 0,55 m más atrás (el centro cuenta la cuchilla)
  quitanieves: { ojo: [2.15, 0.62], alto: 2.55, perif: 100, pilares: [{ c: 38, w: 9 }, { c: -67, w: 6 }],
    espejos: [{ n: 'izq', pos: [2.8, 1.45], alto: 2.4, dir: 169, semi: 13 }, { n: 'der', pos: [2.8, -1.45], alto: 2.4, dir: -168, semi: 14 }],
    cerca: [[3.95, 6.2, -1.7, 1.7], [0.25, 3.55, -4.2, -1.25], [1.45, 3.25, 1.25, 2.0]] },
  // la furgoneta de sim.js
  conservacion: { ojo: [1.3, 0.45], alto: 1.55, perif: 100, pilares: [{ c: 32, w: 9 }, { c: -52, w: 6 }],
    espejos: [{ n: 'izq', pos: [1.9, 1.12], alto: 1.4, dir: 170, semi: 10 }, { n: 'der', pos: [1.9, -1.12], alto: 1.4, dir: -168, semi: 12 }],
    cerca: [[2.7, 4.0, -1.0, 1.0], [0.6, 2.7, -2.6, -1.0]] },
  // el camión de sim.js
  especial: { ojo: [2.2, 0.62], alto: 2.55, perif: 100, pilares: [{ c: 38, w: 9 }, { c: -67, w: 6 }],
    espejos: [{ n: 'izq', pos: [2.85, 1.45], alto: 2.4, dir: 169, semi: 13 }, { n: 'der', pos: [2.85, -1.45], alto: 2.4, dir: -168, semi: 14 }],
    cerca: [[3.0, 5.2, -1.6, 1.6], [0.3, 3.6, -4.2, -1.25], [1.5, 3.3, 1.25, 2.0]] },
};
