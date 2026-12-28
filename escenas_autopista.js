// escenas_autopista.js — «Imprevistos en autopista»: diez escenas en autovía (esc.via; el motor es tramos.js y las piezas, piezas_autopista.js).
// Las normas y la frase que sostiene cada escena están en normas.md (carpeta del ayudante) y en «norma» y «fuente» de cada una.
// Las distancias están acortadas para que la maniobra quepa en la imagen: en la carretera, los avisos se ponen mucho antes.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, AMARILLO = 0xd9b21c;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, faros: 'cruce', ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const D = x => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ...x });
const coche = (id, x) => ({ id, nombre: id, tipo: 'turismo', color: GRIS, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const AUT = { clase: 'autovia', vmax: 120, vista: 200, encuadre: 70 };
const NOR = 'Norma';
// un desvío que cruza la mediana en S: del centro d0 al centro d1 entre u0 y u1; líneas a «m» metros de quien pasa
const ese = (u0, u1, d0, d1, m) => Array.from({ length: 13 }, (_, i) => { const f = i / 12; return [u0 + (u1 - u0) * f, d0 + (d1 - d0) * f * f * f * (f * (6 * f - 15) + 10) + m]; });

// ---------- 1. accidente ----------
const ACC = [
  { id: 'G', nombre: 'Policía', tipo: 'policia', color: BLANCO, u: 40, der: 8.2, giro: -14, parado: true, averiado: true, luz: 'emerg' },
  { id: 'X', nombre: 'Accidentado', tipo: 'turismo', color: GRIS, u: 61, der: 8.0, giro: 24, parado: true, averiado: true, luz: 'emerg', v16: true },
  { id: 'Y', nombre: 'Accidentado', tipo: 'turismo', color: ROJO, u: 66.6, der: 9.9, giro: -12, parado: true, averiado: true, luz: 'emerg', v16: true },
  { id: 'Z', nombre: 'Accidentado', tipo: 'furgo', color: BLANCO, u: 74, der: 8.7, giro: 9, parado: true, averiado: true, luz: 'emerg', v16: true },
  { id: 'M', nombre: 'Ambulancia', tipo: 'ambulancia', color: BLANCO, u: 85, der: 8.6, parado: true, averiado: true, luz: 'emerg' }];
const GENTE_ACC = [{ t: 0, camino: [[82, 11.9], [70, 11.7]], vel: 3, modelo: 0, chaleco: true }, { t: 0, camino: [[58, 14.6], [56, 14.6]], vel: 1, modelo: 1, chaleco: true }, { t: 0, camino: [[62, 14.8], [61, 14.7]], vel: 1, modelo: 2, chaleco: true }];

// ---------- 3 y 4. obras ----------
const CONSERVA = (x = {}) => ({ id: 'K', nombre: 'Conservación', tipo: 'conservacion', color: 0xe8a20c, ...x });
const TRAS = [{ u0: -42, u1: 60 }], TRAS2 = [{ u0: -52, u1: 56 }];
const DOBLE = { clase: 'autovia', vmax: 80, vista: 240, encuadre: 70 };
const PIEZAS_DESVIO = [
  { que: 'senal', u: -178, tipos: ['P-18'], lado: 'dos', obra: true }, { que: 'senal', u: -150, tipos: ['R-301:80', 'R-305'], lado: 'dos', obra: true }, { que: 'senal', u: -78, tipos: ['R-301:60'], lado: 'dos', obra: true },
  { que: 'cartel', u: -118, texto: ['DESVÍO', 'cambio de calzada'], ancho: 2.6, alto: 1.3 },
  { que: 'flecha', u: -112, der: 7.9, hacia: 'izq' }, { que: 'conos', pts: [[-140, 9.4], [-104, 6.2], [-46, 6.2]], cada: 6, luz: true },
  { que: 'balizas', pts: ese(-42, 52, 4.25, -4.25, 2.45), cada: 7, luz: true }, { que: 'balizas', pts: ese(-42, 52, 4.25, -4.25, -2.45), cada: 7 },
  { que: 'conos', pts: [[58, -6], [200, -6]], cada: 10 },
];

export const GRUPOS_AUTOPISTA = [{ id: 'imprevistos', nombre: 'Imprevistos en autopista' }];
export const ESCENAS_AUTOPISTA = [
  {
    id: 'IA-01', grupo: 'imprevistos', corto: 'Accidente con agente', titulo: 'Accidente: un agente te pasa al otro carril', via: { ...AUT }, yo: 'A', dur: 27,
    norma: 'RGC arts. 133.1, 141 y 142; anexo I, 1.1 y 2', fuente: NOR,
    agente: { u: 9, der: 8.7, mira: 1, fases: [{ t: 0, gesto: 'pasoIzq' }] }, gente: GENTE_ACC,
    vial: [{ que: 'panel', u: -150, paginas: [{ luz: ['accidente'], texto: ['ACCIDENTE', 'CARRIL DERECHO', 'CERRADO'] }, { luz: ['limite:60'], texto: ['REDUZCA', 'VELOCIDAD'] }] }, { que: 'conos', pts: [[-14, 9.5], [26, 6.1], [94, 6.1]], cada: 5.5, luz: true }],
    variantes: [
      { n: 'Bien: afloja y sigue al agente', ok: true, cola: 4,
        actores: [A({ u: -198, v: 92, vel: 92, plan: [{ cuando: { t: 1.6 }, haz: 'vel', v: 58, suceso: 'panel' }, { cuando: { u: -92 }, haz: 'carril', a: 2, ajusta: true, suceso: 'seCambia' }, { cuando: { u: -28 }, haz: 'vel', v: 42, suceso: 'agente' }, { cuando: { u: 98 }, haz: 'vel', v: 80, suceso: 'libre' }] }), B({ carril: 2, u: -112, vel: 45 }), C({ u: -232, v: 88, vel: 55 }), ...ACC],
        textos: { inicio: 'El panel luminoso avisa: accidente, carril derecho cerrado. Al fondo se ven las luces.', 'A:panel': 'A levanta el pie y baja de velocidad con tiempo.', 'A:seCambia': 'Avisa y se pasa al carril izquierdo antes de llegar a los conos.', 'A:agente': 'El agente mueve el brazo hacia el carril libre: por ahí se pasa, despacio y sin pararse a mirar.', 'A:libre': 'Pasado el último cono, recupera la velocidad poco a poco.', fin: 'Lo que manda el agente va por delante de las demás señales. Se pasa por donde indica y sin quedarse mirando.' } },
      { n: 'Mal: apura y se queda encerrado', ok: false, espera: 'A:frenazo', cola: 5,
        actores: [A({ u: -198, v: 92, vel: 92, plan: [marca({ u: -140 }, 'niCaso'), { cuando: { u: -62 }, haz: 'frena', dec: 6.4, hasta: 0, suceso: 'clava' }] }), B({ carril: 2, u: -112, vel: 45 }), C({ u: -236, v: 90, vel: 88 }), D({ carril: 2, u: -190, vel: 48 }), ...ACC],
        textos: { inicio: 'El panel luminoso avisa: accidente, carril derecho cerrado. Al fondo se ven las luces.', 'A:niCaso': 'A lee el aviso y sigue igual: «ya me cambiaré».', 'A:clava': '¡Los conos! Frena a fondo.', choque: 'Quien venía detrás no se lo espera y lo golpea.', fin: 'Parado delante de los conos, con el agente y los heridos a unos metros. Había que aflojar al leer el panel.' } },
      { n: 'Mal: pasa mirando el accidente', ok: false, espera: 'A:frenazo', cola: 4,
        actores: [A({ carril: 2, u: -120, v: 58, vel: 58, alcance: 17, reac: 0.5, plan: [marca({ u: -62 }, 'mira')] }), B({ carril: 2, u: -82, v: 52, vel: 52, plan: [{ cuando: { u: 22 }, haz: 'frena', dec: 3.4, hasta: 9 }] }), C({ carril: 2, u: -56, v: 50, vel: 50, plan: [{ cuando: { u: 46 }, haz: 'vel', v: 9 }] }), ...ACC],
        textos: { inicio: 'A ya va por el carril que indica el agente, con otros dos coches delante.', 'A:mira': 'A mira hacia los coches golpeados, no hacia delante.', 'A:frenazo': 'Los de delante han frenado para mirar también. Frenazo.', choque: 'Otro golpe, al lado del primero.', fin: 'Mirar un accidente provoca el siguiente. La vista, en el coche de delante y en el agente.' } },
    ],
  },
  {
    id: 'IA-02', grupo: 'imprevistos', corto: 'Averiado en el arcén', titulo: 'Un coche averiado y una grúa en el arcén: dejarles sitio', via: { ...AUT, vista: 180 }, yo: 'A', dur: 22,
    norma: 'RGC arts. 46.1.f, 88.1 (si además ocupa calzada), 130.2 y 130.3; señales V-16 y V-2 (Reglamento General de Vehículos, anexo XI)', fuente: NOR,
    vial: [{ que: 'rotativo', en: 'K', x: 0.6, y: 2.3, z: [-0.45, 0.45] }],
    gente: [{ t: 0, camino: [[30, 14.6], [27, 14.7]], vel: 1, modelo: 1, chaleco: true }],
    variantes: [
      { n: 'Bien: se cambia de carril', ok: true, cola: 3,
        actores: [A({ u: -176, v: 110, vel: 110, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 92, suceso: 'veLuces' }, { cuando: { u: -95 }, haz: 'carril', a: 2, ajusta: true, suceso: 'seCambia' }, { cuando: { u: 62 }, haz: 'carril', a: 1, suceso: 'vuelve2' }] }), B({ carril: 2, u: -96, vel: 98, v: 98 }), { id: 'X', nombre: 'Averiado', tipo: 'turismo', color: GRIS, u: 24, carril: 'arcen', orilla: 0.5, parado: true, averiado: true, luz: 'emerg', v16: true }, { id: 'K', nombre: 'Asistencia', tipo: 'furgo', color: AMARILLO, u: 14, carril: 'arcen', orilla: 0.4, parado: true, averiado: true, luz: 'emerg' }, { id: 'P', nombre: 'Operario', tipo: 'peaton', color: AMARILLO, camino: [[19.2, 9.85], [21, 9.8]], vel: 1, chaleco: true }],
        textos: { inicio: 'En el arcén parpadean unas luces: un coche averiado con su baliza V-16 y un vehículo de asistencia.', 'A:veLuces': 'A levanta el pie y mira por el retrovisor izquierdo.', 'A:seCambia': 'El carril de la izquierda está libre: se cambia y les deja un carril entero.', 'A:vuelve2': 'Ya los ha pasado. Vuelve a la derecha.', fin: 'Hay gente trabajando a un metro de los coches. Si se puede, se cambia de carril; si no, se pasa más despacio.' } },
      { n: 'Mal: pasa rozando a 115', ok: false, espera: 'A:pasaCerca', cola: 4,
        actores: [A({ u: -176, v: 115, vel: 115, atento: false, orilla: 0.55, plan: [marca({ u: -80 }, 'sigue')] }), B({ carril: 2, u: -230, vel: 118, v: 118 }), { id: 'X', nombre: 'Averiado', tipo: 'turismo', color: GRIS, u: 24, carril: 'arcen', orilla: 0.5, parado: true, averiado: true, luz: 'emerg', v16: true }, { id: 'K', nombre: 'Asistencia', tipo: 'furgo', color: AMARILLO, u: 14, carril: 'arcen', orilla: 0.4, parado: true, averiado: true, luz: 'emerg' }, { id: 'P', nombre: 'Operario', tipo: 'peaton', color: AMARILLO, camino: [[19.2, 9.75], [21, 9.7]], vel: 1, chaleco: true }],
        textos: { inicio: 'En el arcén parpadean unas luces: un coche averiado con su baliza V-16 y un vehículo de asistencia.', 'A:sigue': 'El carril izquierdo está libre, pero A no se mueve ni afloja.', 'A:pasaCerca': 'Pasa a medio metro del operario, a 115.', fin: 'Un paso atrás del operario y lo atropella. Había sitio de sobra para cambiarse.' } },
    ],
  },
  {
    id: 'IA-03', grupo: 'imprevistos', corto: 'Flecha: cambia de carril', titulo: 'Flecha luminosa y conos: el carril derecho se cierra', via: { ...AUT, vmax: 80 }, yo: 'A', dur: 26,
    norma: 'RGC arts. 133.1, 142 y 149; anexo I, 3 (balizamiento)', fuente: NOR,
    vial: [{ que: 'senal', u: -190, tipos: ['P-18'], lado: 'dos', obra: true }, { que: 'senal', u: -160, tipos: ['R-301:80', 'R-305'], lado: 'dos', obra: true }, { que: 'senal', u: -120, tipos: ['P-17a'], lado: 'dos', obra: true }, { que: 'conos', pts: [[-32, 9.7], [22, 6.1], [150, 6.1]], cada: 6, luz: true }, { que: 'flecha', en: 'K', hacia: 'izq' }, { que: 'objeto', u: 72, der: 8.9, tipo: 'cajas', giro: 0.2 }],
    gente: [{ t: 0, camino: [[62, 8.4], [92, 8.8]], vel: 3, modelo: 0, chaleco: true }, { t: 0, camino: [[84, 9.6], [80, 9.5]], vel: 1, modelo: 2, chaleco: true }],
    variantes: [
      { n: 'Bien: se cambia con tiempo', ok: true, cola: 4,
        actores: [A({ u: -196, v: 80, vel: 80, plan: [marca({ t: 1.8 }, 'veFlecha'), { cuando: { u: -138 }, haz: 'carril', a: 2, ajusta: true, suceso: 'seCambia' }, { cuando: { u: -55 }, haz: 'vel', v: 57, suceso: 'pasa' }] }), B({ carril: 2, u: -236, v: 78, vel: 78, plan: [{ cuando: { u: -70 }, haz: 'vel', v: 57 }] }), C({ carril: 2, u: -120, v: 74, vel: 60 }), CONSERVA({ u: 40, der: 7.9, parado: true, averiado: true })],
        textos: { inicio: 'Fondo amarillo en las señales: son de obra. Más allá, una flecha grande de luces se enciende hacia la izquierda.', 'A:veFlecha': 'La flecha dice que ese carril se cierra y hacia qué lado hay que irse.', 'A:seCambia': 'Mira, avisa y se cambia mucho antes de los conos.', 'A:pasa': 'Los conos se siguen como si fueran una pared: no se cruzan.', fin: 'Al ver la flecha se empieza a preparar el cambio. Los conos marcan una línea que no se puede cruzar.' } },
      { n: 'Mal: apura hasta el último cono', ok: false, espera: 'B:frenazo', cola: 4,
        actores: [A({ u: -196, v: 88, vel: 84, exceso: true, plan: [marca({ u: -120 }, 'adelanta'), { cuando: { u: -52 }, haz: 'carril', a: 2, cede: false, avisa: 0.4, dur: 1.9, suceso: 'seMete' }, { haz: 'vel', v: 62 }] }), B({ carril: 2, u: -200, v: 78, vel: 78, reac: 0.6 }), C({ carril: 2, u: -110, v: 78, vel: 66 }), CONSERVA({ u: 40, der: 7.9, parado: true, averiado: true })],
        textos: { inicio: 'Señales amarillas de obra y, más allá, una flecha grande de luces hacia la izquierda.', 'A:adelanta': 'A ve la flecha y sigue por su carril para ganar un puesto.', 'A:seMete': 'Se le acaba el carril y se mete delante de B.', 'B:frenazo': 'B tiene que frenar de golpe.', choque: 'No había sitio para los dos.', fin: 'Quien se cambia de carril cede el paso, aunque su carril se acabe. Por eso se hace antes.' } },
    ],
  },
  {
    id: 'IA-04', grupo: 'imprevistos', corto: 'Flecha en movimiento', titulo: 'Vehículo de conservación despacio, con la flecha encendida', via: { ...AUT, vista: 220 }, yo: 'A', dur: 24,
    norma: 'RGC arts. 71.2 y 71.3; art. 133.1; señal V-2 (Reglamento General de Vehículos, anexo XI)', fuente: NOR,
    vial: [{ que: 'flecha', en: 'K', hacia: 'izq' }, { que: 'conos', pts: [[60, 9.6], [200, 9.6]], cada: 12 }],
    gente: [{ t: 0, camino: [[70, 10.4], [90, 10.4]], vel: 3, modelo: 0, chaleco: true }],
    variantes: [
      { n: 'Bien: se cambia de lejos', ok: true, cola: 3,
        actores: [A({ u: -215, v: 108, vel: 108, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 88, suceso: 've' }, { cuando: { u: -148 }, haz: 'carril', a: 2, ajusta: true, suceso: 'seCambia' }, { cuando: { delante: ['K', 32] }, haz: 'carril', a: 1, suceso: 'vuelve2' }] }), CONSERVA({ u: -35, vel: 12, v: 12 }), B({ carril: 2, u: -130, v: 105, vel: 110 })],
        textos: { inicio: 'Por el carril derecho va un vehículo de conservación a unos 12 km/h, con luces ámbar y una flecha hacia la izquierda.', 'A:ve': 'A se da cuenta de que casi no se mueve: levanta el pie.', 'A:seCambia': 'Mira, avisa y se cambia cuando todavía está lejos.', 'A:vuelve2': 'Lo ha dejado bien atrás. Vuelve a la derecha.', fin: 'A 110, un vehículo a 12 se te echa encima en unos segundos. La flecha está para que te cambies de lejos.' } },
      { n: 'Mal: lo ve tarde', ok: false, espera: 'A:frenazo', cola: 4,
        actores: [A({ u: -215, v: 112, vel: 112, alcance: 78, reac: 1.1 }), CONSERVA({ u: -35, vel: 12, v: 12 }), B({ carril: 2, u: -232, v: 112, vel: 112 })],
        textos: { inicio: 'Por el carril derecho va un vehículo de conservación a unos 12 km/h, con luces ámbar y una flecha hacia la izquierda.', 'A:frenazo': 'A iba distraído. Lo tiene encima y B le tapa el carril de al lado.', choque: 'No le da tiempo a parar.', fin: 'Había que cambiarse al ver la flecha, no al llegar a ella.' } },
    ],
  },
  {
    id: 'IA-05', grupo: 'imprevistos', corto: 'Objeto en la calzada', titulo: 'Un palé caído en el carril izquierdo', via: { ...AUT, vista: 180 }, yo: 'A', dur: 20,
    norma: 'RGC arts. 5.1, 17.1, 45 y 74', fuente: NOR,
    vial: [{ que: 'objeto', u: 30, der: 4.1, tipo: 'palet', giro: 0.7 }, { que: 'panel', u: -165, paginas: [{ luz: ['peligro'], texto: ['OBJETO EN', 'LA CALZADA'] }, { luz: ['limite:80'], texto: ['ATENCIÓN'] }] }],
    variantes: [
      { n: 'Bien: afloja y se aparta', ok: true, cola: 3,
        actores: [A({ carril: 2, u: -176, v: 108, vel: 108, plan: [{ cuando: { t: 1.3 }, haz: 'vel', v: 78, suceso: 'avisado' }, { cuando: { u: -72 }, haz: 'carril', a: 1, ajusta: true, suceso: 'seCambia' }] }), B({ u: -232, v: 98, vel: 84 }), C({ u: -96, v: 96, vel: 96 })],
        textos: { inicio: 'A va adelantando por la izquierda. El panel avisa de un objeto en la calzada.', 'A:avisado': 'A levanta el pie y busca lejos con la vista. Hay un palé en su carril.', 'A:seCambia': 'Mira a la derecha, avisa y, con hueco, se pasa al carril derecho.', fin: 'Mirando lejos y con velocidad moderada, un obstáculo se esquiva con un cambio de carril normal.' } },
      { n: 'Mal: volantazo sin mirar', ok: false, espera: 'choque', cola: 4,
        actores: [A({ carril: 2, u: -176, v: 118, vel: 118, plan: [marca({ u: -110 }, 'sigue'), { cuando: { u: -14 }, haz: 'carril', a: 1, int: false, cede: false, dur: 1.4, suceso: 'volantazo' }, { haz: 'vel', v: 90 }] }), B({ u: -180, v: 118, vel: 118, reac: 0.6 }), C({ u: -40, v: 112, vel: 112 })],
        textos: { inicio: 'A va adelantando por la izquierda. El panel avisa de un objeto en la calzada.', 'A:sigue': 'A no afloja: «no veo nada».', 'A:volantazo': '¡Un palé! Volantazo a la derecha, sin mirar y sin avisar.', choque: 'B iba justo a su lado, por el carril derecho. Se golpean a más de 100.', fin: 'Con el aviso había que bajar la velocidad y mirar ya qué carril estaba libre.' } },
    ],
  },
  {
    id: 'IA-06', grupo: 'imprevistos', corto: 'Panel: retención', titulo: 'El panel avisa de una retención que aún no se ve', via: { ...AUT, curva: { u0: -70, u1: 90, radio: 420, lado: 'der', vision: 105 } }, yo: 'A', dur: 24,
    norma: 'RGC arts. 32.1, 45, 46.1, 54 y 142; anexo I, 2', fuente: NOR,
    vial: [{ que: 'panel', u: -160, paginas: [{ luz: ['retencion'], texto: ['RETENCIÓN', 'A 500 m'] }, { luz: ['limite:80'], texto: ['MODERE', 'VELOCIDAD'] }] }],
    variantes: [
      { n: 'Bien: afloja antes de verla', ok: true, cola: 8,
        actores: [A({ u: -198, v: 112, vel: 112, distancia: 2.4, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 78, suceso: 'panel' }, { cuando: { u: -50 }, haz: 'vel', v: 45 }, { cuando: { cerca: ['B', 85] }, haz: 'luces', que: 'emerg', suceso: 'cola' }, { cuando: { cerca: ['B', 34] }, haz: 'carril', orilla: 0.7, int: false, dur: 3, suceso: 'orilla' }] }), B({ orilla: 0.7, u: 70, vel: 5, v: 5 }), C({ orilla: 0.7, u: 79, vel: 5, v: 5, color: BLANCO }), D({ orilla: 0.7, u: 90, vel: 5, v: 5 }), coche('I1', { orilla: -0.65, carril: 2, u: 62, vel: 5 }), coche('I2', { orilla: -0.65, carril: 2, u: 72, vel: 5, color: VERDE }), coche('I3', { orilla: -0.65, carril: 2, u: 83, vel: 5 }), coche('J', { u: -236, v: 104, vel: 60, color: BLANCO })],
        textos: { inicio: 'Curva a la derecha con poca visibilidad. El panel dice: retención a 500 metros.', 'A:panel': 'No se ve ningún coche parado, pero A ya baja a 80.', 'A:cola': 'Ahí está la cola. A enciende las luces de emergencia para avisar a los de atrás y llega despacio.', 'A:orilla': 'La cola va a paso de peatón: los del carril derecho se arriman a la derecha y los del izquierdo, a la izquierda. En medio queda libre el carril de emergencia.', fin: 'El panel cuenta lo que hay detrás de la curva. Se afloja al leerlo, no al ver la cola.' } },
      { n: 'Mal: «no veo nada»', ok: false, espera: 'A:frenazo', cola: 4,
        actores: [A({ u: -198, v: 118, vel: 118, alcance: 74, reac: 1, plan: [marca({ u: -140 }, 'niCaso')] }), B({ orilla: 0.7, u: 70, vel: 5, v: 5 }), C({ orilla: 0.7, u: 79, vel: 5, v: 5, color: BLANCO }), D({ orilla: 0.7, u: 90, vel: 5, v: 5 }), coche('I1', { orilla: -0.65, carril: 2, u: 62, vel: 5 }), coche('I2', { orilla: -0.65, carril: 2, u: 72, vel: 5, color: VERDE }), coche('I3', { orilla: -0.65, carril: 2, u: 83, vel: 5 })],
        textos: { inicio: 'Curva a la derecha con poca visibilidad. El panel dice: retención a 500 metros.', 'A:niCaso': 'A sigue a casi 120: delante no ve a nadie.', 'A:frenazo': 'Al salir de la curva, los dos carriles casi parados.', choque: 'A esa velocidad no hay metros suficientes.', fin: 'El aviso daba tiempo de sobra. Sin ver el final de la curva, se va a una velocidad que permita parar.' } },
    ],
  },
  {
    id: 'IA-07', grupo: 'imprevistos', corto: 'Desvío: cruzar la mediana', titulo: 'Obras: pasar a la otra calzada cruzando la mediana', via: { ...DOBLE, trasvase: TRAS }, yo: 'A', dur: 28,
    norma: 'RGC arts. 41, 104.b, 133.1 y 149; anexo I, 3', fuente: NOR, vial: PIEZAS_DESVIO,
    variantes: [
      { n: 'Bien: despacio y con luces', ok: true, cola: 6,
        actores: [A({ carril: 2, u: -196, v: 80, vel: 80, faros: ['posicion', ['A:luces', 'cruce']], plan: [marca({ t: 1.6 }, 'luces'), { cuando: { u: -112 }, haz: 'vel', v: 57, suceso: 'afloja2' }, { cuando: { u: -64 }, haz: 'carril', der: -4.25, dur: 5.7, cede: false, suceso: 'cruza2' }, marca({ u: 62 }, 'frente')] }), B({ carril: 2, u: -112, v: 66, vel: 57, faros: 'cruce', plan: [{ cuando: { u: -64 }, haz: 'carril', der: -4.25, dur: 5.8, cede: false }] }), C({ sentido: -1, carril: 1, u: 190, vel: 72, faros: 'cruce' }), D({ sentido: -1, carril: 1, u: 262, vel: 72, faros: 'cruce' }), { id: 'E', nombre: 'E', tipo: 'camion', color: BLANCO, sentido: -1, carril: 1, u: 320, vel: 70, faros: 'cruce' }],
        textos: { inicio: 'Señales amarillas: obras y desvío. La calzada se corta y hay que pasar a la del otro lado.', 'A:luces': 'A ya va por el carril que queda abierto. Enciende la luz de cruce, aunque sea de día.', 'A:afloja2': 'Baja a 60, que es lo que pone la señal.', 'A:cruza2': 'Cruza la mediana entre las balizas, sin salirse de ellas.', 'A:frente': 'Ahora los coches vienen de frente por el carril de al lado. Solo hay conos entre medias.', fin: 'En un carril en sentido contrario: luz de cruce siempre, máximo 80 y mínimo 60 si no se indica otra cosa, y sin pisar la línea de conos.' } },
      { n: 'Mal: entra deprisa y sin luces', ok: false, espera: 'A:exceso', cola: 5,
        actores: [A({ carril: 2, u: -196, v: 104, vel: 104, exceso: true, faros: 'no', plan: [marca({ u: -158 }, 'niCaso'), { cuando: { u: -112 }, haz: 'frena', dec: 6.2, hasta: 58, suceso: 'clava' }, { cuando: { u: -62 }, haz: 'carril', der: -4.25, dur: 5.4, cede: false }, marca({ u: 62 }, 'frente')] }), C({ sentido: -1, carril: 1, u: 175, vel: 72, faros: 'cruce' }), D({ sentido: -1, carril: 1, u: 240, vel: 72, faros: 'cruce' }), { id: 'E', nombre: 'E', tipo: 'camion', color: BLANCO, sentido: -1, carril: 1, u: 300, vel: 70, faros: 'cruce' }],
        textos: { inicio: 'Señales amarillas: obras y desvío. La calzada se corta y hay que pasar a la del otro lado.', 'A:niCaso': 'A sigue a más de 100 y con las luces apagadas.', 'A:clava': 'La curva del desvío se le echa encima. Frena a fondo para no llevarse las balizas.', 'A:frente': 'Ahora vienen coches de frente y no lo ven bien: va sin luces.', fin: 'El desvío se toma a la velocidad señalada. Y con coches de frente al lado, luz de cruce también de día.' } },
    ],
  },
  {
    id: 'IA-08', grupo: 'imprevistos', corto: 'Volver a tu calzada', titulo: 'Fin del desvío: volver a tu calzada', via: { ...DOBLE, trasvase: TRAS2 }, yo: 'A', dur: 28,
    norma: 'RGC arts. 41 y 104.b; anexo I, 3', fuente: NOR,
    vial: [{ que: 'conos', pts: [[-200, -6], [-58, -6]], cada: 10 }, { que: 'balizas', pts: ese(-52, 54, -4.25, 4.25, 2.45), cada: 7 }, { que: 'balizas', pts: ese(-52, 54, -4.25, 4.25, -2.45), cada: 7, luz: true }, { que: 'conos', pts: [[58, 6.1], [74, 6.1], [100, 9.6]], cada: 6 }, { que: 'senal', u: -86, tipos: ['R-301:60'], lado: 'izq', fuera: -8.8, obra: true }, { que: 'senal', u: 112, tipos: ['R-500'], lado: 'dos', obra: true }],
    variantes: [
      { n: 'Bien: aguanta hasta el final', ok: true, cola: 4,
        actores: [A({ der: -4.25, u: -196, v: 70, vel: 70, plan: [{ cuando: { u: -104 }, haz: 'vel', v: 58, suceso: 'aguanta' }, { cuando: { u: -74 }, haz: 'carril', der: 4.25, dur: 5.7, cede: false, suceso: 'cruza2' }, { cuando: { u: 108 }, haz: 'vel', v: 78 }, { cuando: { u: 112 }, haz: 'carril', a: 1, suceso: 'derecha' }] }), { id: 'B', nombre: 'B', tipo: 'camion', color: ROJO, der: -4.25, u: -146, v: 66, vel: 58, faros: 'cruce', plan: [{ cuando: { u: -74 }, haz: 'carril', der: 4.25, dur: 5.8, cede: false }] }, C({ sentido: -1, carril: 1, u: 40, vel: 72, faros: 'cruce' }), D({ sentido: -1, carril: 1, u: 150, vel: 72, faros: 'cruce' }), coche('E', { sentido: -1, carril: 1, u: 230, vel: 72, faros: 'cruce' })],
        textos: { inicio: 'A circula por la calzada del otro sentido, detrás de un camión. Por el carril de al lado vienen coches de frente.', 'A:aguanta': 'No se adelanta: habría que invadir el carril de los que vienen. A se queda detrás.', 'A:cruza2': 'Las balizas lo llevan de vuelta a su calzada.', 'A:derecha': 'Ya no hay conos. A vuelve al carril derecho.', fin: 'Hasta la señal de fin de prohibiciones siguen valiendo los límites de la obra. La luz de cruce, puesta todo el desvío.' } },
      { n: 'Mal: acelera antes de tiempo', ok: false, espera: 'A:frenazo', cola: 4,
        actores: [A({ der: -4.25, u: -196, v: 74, vel: 74, exceso: true, alcance: 36, reac: 1.1, plan: [{ cuando: { u: -142 }, haz: 'vel', v: 94, suceso: 'acelera' }, { cuando: { u: -100 }, haz: 'frena', dec: 6, hasta: 50 }, { cuando: { u: -74 }, haz: 'carril', der: 4.25, dur: 5.6, cede: false }] }), { id: 'B', nombre: 'B', tipo: 'furgo', color: BLANCO, der: -4.25, u: -124, v: 52, vel: 48, faros: 'cruce', plan: [{ cuando: { u: -74 }, haz: 'carril', der: 4.25, dur: 6.4, cede: false }] }, C({ sentido: -1, carril: 1, u: 40, vel: 72, faros: 'cruce' }), D({ sentido: -1, carril: 1, u: 150, vel: 72, faros: 'cruce' })],
        textos: { inicio: 'A circula por la calzada del otro sentido, con coches de frente por el carril de al lado.', 'A:acelera': 'Ve el final del desvío y acelera: «ya se ha acabado».', 'A:frenazo': 'La furgoneta de delante toma la curva despacio. Frenazo entre las balizas.', choque: 'La golpea por detrás.', fin: 'El desvío acaba cuando lo dice la señal. Hasta entonces, la velocidad de obra y distancia.' } },
    ],
  },
  {
    id: 'IA-09', grupo: 'imprevistos', corto: 'Gálibo: no cabes', titulo: 'Camión de 4 metros y un puente de 3,5', via: { clase: 'convencional', vmax: 60, vista: 170, encuadre: 60, deceleracion: { u0: -62, u1: -22, cuna: 40, pendiente: 0.32, ramal: 110 }, linea: [[Infinity, 'continua']] }, yo: 'A', dur: 26,
    norma: 'RGC anexo I, 3.1.3 (pórtico de gálibo) y señal R-205', fuente: NOR,
    vial: [{ que: 'panel', u: -128, ancho: 4.4, paginas: [{ luz: ['altura:3,5'], texto: ['ALTURA', 'MÁX. 3,5 m'] }, { luz: ['camion'], texto: ['CAMIONES', 'SALIDA 1'] }] }, { que: 'senal', u: -92, tipos: ['R-205:3,5 m'] }, { que: 'galibo', u: 22, alto: 3.5, golpe: 'A:toca' }, { que: 'puente', u: 92, alto: 3.6, texto: true }, { que: 'senal', u: 78, tipos: ['R-205:3,5 m'] }],
    variantes: [
      { n: 'Bien: sale a tiempo', ok: true, cola: 4,
        actores: [A({ nombre: 'A (tú, camión)', tipo: 'camion', u: -168, v: 58, vel: 58, plan: [marca({ t: 1.6 }, 'panel'), { cuando: { u: -104 }, haz: 'vel', v: 44 }, { cuando: { u: -84 }, haz: 'carril', a: 'decel', suceso: 'sale' }, { cuando: { u: -20 }, haz: 'vel', v: 32 }] }), B({ u: -208, v: 56, vel: 56 }), C({ sentido: -1, u: 150, vel: 58 })],
        textos: { inicio: 'A lleva un camión de 4 metros de alto. El panel avisa: altura máxima, 3,5 metros.', 'A:panel': 'A sabe lo que mide su camión: no cabe por ahí.', 'A:sale': 'Toma la salida que le indican, antes de llegar al pórtico.', fin: 'Hay que saber la altura del vehículo cargado. Si no cabe, se sale por el desvío; nunca «a ver si pasa».' } },
      { n: 'Mal: no hace caso', ok: false, espera: 'A:frenazo', cola: 5,
        actores: [A({ nombre: 'A (tú, camión)', tipo: 'camion', u: -168, v: 58, vel: 58, plan: [marca({ u: -100 }, 'niCaso'), marca({ u: 15.5 }, 'toca'), { cuando: { tras: 'A:toca', mas: 0.7 }, haz: 'frena', dec: 5.6, hasta: 0, suceso: 'clava' }, { haz: 'luces', que: 'emerg', suceso: 'cortada' }] }), B({ u: -208, v: 56, vel: 56 }), C({ sentido: -1, u: 190, vel: 58 })],
        textos: { inicio: 'A lleva un camión de 4 metros de alto. El panel avisa: altura máxima, 3,5 metros.', 'A:niCaso': 'Se pasa la salida: «seguro que quepo».', 'A:toca': 'La barra del pórtico golpea la cabina.', 'A:clava': 'Frena a fondo antes del puente.', 'A:cortada': 'Ha parado de milagro, y ahora tapa la carretera: tendrá que recular con ayuda.', fin: 'El pórtico está a la misma altura que el puente: si lo tocas, no cabes. La salida estaba antes.' } },
    ],
  },
  {
    id: 'IA-10', grupo: 'imprevistos', corto: 'Transporte especial', titulo: 'Transporte especial con vehículo piloto', via: { ...AUT, vista: 300, encuadre: 80 }, yo: 'A', dur: 27,
    norma: 'RGC anexo III; arts. 71.2, 84 y 85; señales V-2 y V-21', fuente: NOR,
    vial: [{ que: 'rotativo', en: 'P', x: -0.1, y: 1.47, z: [-0.42, 0.42] }, { que: 'cartelon', en: 'P', texto: 'TRANSPORTE ESPECIAL', x: -0.1, y: 1.5 }],
    variantes: [
      { n: 'Bien: los pasa de una vez', ok: true, cola: 2,
        actores: [A({ u: -236, v: 104, vel: 104, plan: [marca({ t: 1.8 }, 've'), { cuando: { u: -200 }, haz: 'carril', a: 2, ajusta: true, suceso: 'sale' }, marca({ delante: ['P', 6] }, 'sigue'), { cuando: { delante: ['E', 32] }, haz: 'carril', a: 1, suceso: 'vuelve2' }] }), { id: 'P', nombre: 'Piloto', tipo: 'turismo', modelo: 'megane2', color: BLANCO, u: -148, vel: 50, v: 50, faros: 'cruce' }, { id: 'E', nombre: 'Transporte especial', tipo: 'especial', color: 0xb8321f, u: -72, vel: 50, v: 50, faros: 'cruce' }, B({ carril: 2, u: -152, v: 112, vel: 116 })],
        textos: { inicio: 'Un coche con luces ámbar y un cartel: es el piloto que protege a un transporte especial, más ancho que un camión normal.', 'A:ve': 'A mira más allá del piloto. El transporte va delante, a unos 50 metros.', 'A:sale': 'Mira, avisa y sale a la izquierda.', 'A:sigue': 'No se mete entre los dos: sigue por la izquierda hasta pasar también al grande.', 'A:vuelve2': 'Lo ve entero por el retrovisor: puede volver.', fin: 'Piloto y transporte se adelantan juntos. El hueco entre ellos no es para ti.' } },
      { n: 'Mal: se mete entre los dos', ok: false, espera: 'A:alcanza', cola: 4,
        actores: [A({ carril: 2, u: -236, v: 92, vel: 92, reac: 0.5, plan: [{ cuando: { delante: ['P', 3] }, haz: 'carril', a: 1, cede: false, dur: 2.2, avisa: 0.6, suceso: 'seMete' }] }), { id: 'P', nombre: 'Piloto', tipo: 'turismo', modelo: 'megane2', color: BLANCO, u: -148, vel: 50, v: 50, faros: 'cruce' }, { id: 'E', nombre: 'Transporte especial', tipo: 'especial', color: 0xb8321f, u: -72, vel: 50, v: 50, faros: 'cruce' }, B({ carril: 2, u: -300, v: 112, vel: 112 })],
        textos: { inicio: 'Un coche con luces ámbar y un cartel: es el piloto que protege a un transporte especial, más ancho que un camión normal.', 'A:seMete': 'A adelanta al piloto y vuelve enseguida a la derecha.', 'A:alcanza': 'Tiene delante una carga que ocupa el carril entero, a 50 por hora.', choque: 'No le da tiempo a frenar.', fin: 'El piloto deja ese hueco a propósito, para avisar con tiempo. Metiéndose ahí, A pierde esa protección y no ve nada.' } },
    ],
  },
];
