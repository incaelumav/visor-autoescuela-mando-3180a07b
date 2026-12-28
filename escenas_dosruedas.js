// escenas_dosruedas.js — grupo «Motos, bicis y patinetes» (DR-01 a DR-12): casos que se repiten en los informes de siniestros de la DGT.
// Los datos, con su enlace, están en Autoescuela\CASOS_dosruedas.md. Aquí no se copia ningún accidente concreto: la escena es siempre genérica.
// Lo que hay en el suelo (gravilla, tapa de alcantarilla, bache) se pide en «detalles» y lo dibuja piezas_dosruedas.js. Las caídas, tras_golpe.js (pierde: 'caida').
// Normas leídas en el texto consolidado del Reglamento General de Circulación (BOE-A-2003-23514) y del de Vehículos (BOE-A-1999-1826). La TÉCNICA de moto
// (frenar antes de inclinar, los dos frenos, aflojar si se bloquea…) no está en ningún artículo: son consejos, y la fuente va en «fuente».
// Velocidades y distancias ORIENTATIVAS, acortadas para que la maniobra quepa en la imagen.  PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, AMARILLO = 0xd9b21c, OSCURO = 0x22242a, LIMA = 0xc6e02a;
const ESTE = 0, NORTE = 1, SUR = 3, CEDA_EO = ['ceda', '', 'ceda', ''];
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const motoA = x => A({ tipo: 'moto', ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const moto = (id, color, x) => ({ id, nombre: 'Moto ' + id.slice(1), tipo: 'moto', color, ...x });
const coche = (id, x) => ({ id, nombre: 'Coche', tipo: 'turismo', color: GRIS, ...x });
const fila = (pref, carril, us, x = {}) => us.map((u, i) => coche(pref + (i + 1), { carril, u, color: [GRIS, BLANCO, NARANJA, VERDE, GRIS, ROJO][i % 6], ...x }));
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const FM = 'Consejo: manual de motos DGT-INTRAS (2024)', FN = 'Norma';

// ---------- DR-01 ----------
const MOTO1 = (dLin, v, x) => ({ id: 'M', nombre: 'Moto', tipo: 'moto', color: ROJO, ruta: { entra: NORTE, cEnt: 1 }, dLin, v0: v, vel: { llega: v, linea: v, cruza: v, sale: v }, ...x });
const giraA = (dLin, x) => A({ ruta: { entra: SUR, gira: 'izq', cEnt: 0 }, dLin, v0: 30, vel: { llega: 30, giro: 20, sale: 30 }, ...x });
// ---------- DR-05: dos filas que avanzan a paso de persona ----------
const LENTAS = { vel: 9, v: 9, atento: true, hueco0: 3, distancia: 1.2 };
// ---------- DR-07 ----------
const CAMION7 = x => ({ id: 'T', nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: SUR, gira: 'der', cEnt: 1, cSal: 0, bEnt: 3.6, intDesde: 60 }, dLin: 4.3, v0: 0, vel: { llega: 20, giro: 9, sale: 25 }, ...x });
const ROJO7 = { ciclo: [{ dur: 14, verde: [0, 2] }, { dur: 30, verde: [NORTE, SUR] }], ambar: 3, despeje: 1.5, t0: 4 };
// ---------- DR-11 ----------
const BICI11 = (dLin, x) => ({ id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, ruta: { entra: SUR, cEnt: 'bici' }, dLin, v0: 18, vel: { llega: 18, linea: 18, cruza: 18, sale: 18 }, ...x });

export const GRUPOS_DOSRUEDAS = [{ id: 'dosruedas', nombre: 'Motos, bicis y patinetes' }];
export const ESCENAS_DOSRUEDAS = [
  {
    id: 'DR-01', grupo: 'dosruedas', corto: 'Moto de frente', titulo: 'Girar a la izquierda con una moto de frente: parece más lejos', yo: 'A', lado: 'T', urbana: true,
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, senal: CEDA_EO }, senales: [{ tipo: 'R-301', texto: '50', q: SUR, d: 32 }, { tipo: 'R-301', texto: '50', q: NORTE, d: 32 }],
    norma: 'RGC arts. 74.1 y 75.1', fuente: FN,
    variantes: [
      { n: 'Bien: ante la duda, espera', ok: true,
        actores: [giraA(22), MOTO1(64, 50)],
        textos: { inicio: 'A va a girar a la izquierda. De frente viene una moto a 50.', 'A:cedeCentro': 'Una moto es estrecha: cuesta ver lo rápido que se acerca. A no apura y espera.', 'A:gira': 'Ha pasado la moto. Ahora gira.', fin: 'Quien gira a la izquierda tiene que calcular distancia y velocidad de quien viene de frente. Con una moto, si dudas, espera.' } },
      { n: 'Mal: «me da tiempo»', ok: false,
        actores: [giraA(22, { ignora: ['M'], atento: false }), MOTO1(64, 50, { reac: 1 })],
        textos: { inicio: 'A va a girar a la izquierda. De frente viene una moto a 50.', 'A:entra': 'A la ve pequeña, la cree lejos y no se detiene.', choque: 'La moto ya estaba aquí.', fin: 'Si hubiera sido un camión, A habría esperado. La moto venía igual de rápido.' } },
      { n: 'Mal: la moto viene a 80', ok: false,
        actores: [giraA(22, { ignora: ['M'], atento: false }), MOTO1(102, 80, { reac: 1 })],
        textos: { inicio: 'El mismo giro. La moto está más lejos, pero viene a 80 en una calle de 50.', 'A:entra': 'A cuenta con que la moto va a 50 y empieza a girar.', choque: 'A 80 llega mucho antes de lo que A esperaba.', fin: 'Aquí fallan los dos: la moto pasa del límite y A gira sin asegurarse. Correr también te hace imprevisible para los demás.' } },
    ],
  },
  {
    id: 'DR-02', grupo: 'dosruedas', corto: 'Curva y guardarraíl', titulo: 'La moto que entra pasada en la curva', yo: 'A', lado: 'I', dur: 20,
    via: { clase: 'convencional', vmax: 90, vista: 130, encuadre: 32, curva: { u0: -30, u1: 90, radio: 60, lado: 'izq', clot: 28 }, sinSenales: ['P-13a', 'P-13b'], senales: [{ tipo: 'P-13b', u: -96, s: 1, panel: 'S-7', textoPanel: '50' }, { tipo: 'P-13a', u: 170, s: -1, panel: 'S-7', textoPanel: '50' }] },
    norma: 'RGC arts. 45 y 46.1.h. La técnica es un consejo', fuente: FM,
    variantes: [
      { n: 'Bien: frena antes de inclinar', ok: true, cola: 1.5,
        actores: [motoA({ u: -124, v: 80, vel: 80, plan: [{ cuando: { t: 0.8 }, haz: 'vel', v: 45, suceso: 'frena' }, marca({ u: -18 }, 'mira'), { cuando: { u: 62 }, haz: 'vel', v: 80, suceso: 'gas' }] })],
        textos: { inicio: 'Vas en moto a 80. Una señal avisa de una curva a la izquierda y aconseja 50.', 'A:frena': 'Frenas en la recta, con la moto derecha.', 'A:mira': 'Ya en la curva, miras a la salida: la moto va hacia donde miras.', 'A:gas': 'Se abre la curva: gas suave.', fin: 'Toda la frenada, antes de la curva. Dentro, el agarre hace falta para girar.' } },
      { n: 'Mal: entra a 80 y mira al borde', ok: false, espera: 'A:saleVia', cola: 5,
        actores: [motoA({ u: -124, v: 80, vel: 80, atento: false, saleVia: { u: 8, lado: 'der' }, pierde: 'caida', tope: true, plan: [marca({ t: 1.2 }, 'niCaso'), marca({ u: -26 }, 'tarde')] })],
        textos: { inicio: 'Vas en moto a 80. Una señal avisa de una curva a la izquierda y aconseja 50.', 'A:niCaso': 'Pasas la señal sin aflojar.', 'A:tarde': 'La curva se cierra. Miras al guardarraíl y la moto se va hacia él.', 'A:saleVia': 'Tocas el freno inclinado: la rueda se va.', choque: 'Resbaláis los dos hasta el guardarraíl.', fin: 'El guardarraíl está pensado para coches; para un motorista es de lo más peligroso. La curva se gana antes, en la recta.' } },
    ],
  },
  {
    id: 'DR-03', grupo: 'dosruedas', corto: 'Gravilla en la curva', titulo: 'Gravilla suelta a la salida de un camino', yo: 'A', lado: 'D', dur: 18,
    via: { clase: 'convencional', vmax: 90, vista: 120, encuadre: 30, curva: { u0: -36, u1: 74, radio: 75, lado: 'der', clot: 30 }, sinSenales: ['P-13a', 'P-13b'], senales: [{ tipo: 'P-28', u: -104, s: 1, obra: true }, { tipo: 'P-13a', u: -80, s: 1, panel: 'S-7', textoPanel: '50' }, { tipo: 'P-13b', u: 160, s: -1, panel: 'S-7', textoPanel: '50' }] },
    detalles: [{ que: 'gravilla', u0: 4, u1: 15, der0: 0.3, der1: 5.2 }],
    norma: 'RGC arts. 45 y 46.1.g. La técnica es un consejo', fuente: FM,
    variantes: [
      { n: 'Bien: despacio y sin tocar nada', ok: true, cola: 1.5,
        actores: [motoA({ u: -112, v: 65, vel: 65, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 26, suceso: 'afloja' }, marca({ u: 0 }, 'pisa'), { cuando: { u: 20 }, haz: 'vel', v: 60, suceso: 'sale' }] })],
        textos: { inicio: 'Vas en moto. Hay una curva a la derecha y una señal de obra avisa de gravilla.', 'A:afloja': 'Frenas ya, en lo limpio y con la moto derecha.', 'A:pisa': 'Encima de la gravilla, ni freno ni gas ni volantazos. A esta velocidad casi no hay que inclinar.', 'A:sale': 'Otra vez asfalto limpio: aceleras.', fin: 'Con gravilla la norma pide moderar la velocidad y, si hace falta, detenerse. En moto, todo se hace antes de pisarla.' } },
      { n: 'Mal: frena encima', ok: false, espera: 'A:saleVia', cola: 5,
        actores: [motoA({ u: -112, v: 58, vel: 58, atento: false, saleVia: { u: 7, lado: 'izq' }, pierde: 'caida', plan: [marca({ t: 1 }, 'niCaso'), marca({ u: -16 }, 've')] })],
        textos: { inicio: 'Vas en moto. Hay una curva a la derecha y una señal de obra avisa de gravilla.', 'A:niCaso': 'Sigues al mismo ritmo.', 'A:ve': 'Ya inclinado, ves las piedras.', 'A:saleVia': 'Frenas encima. Las ruedas no tienen a qué agarrarse.', choque: 'La moto se va al suelo.', fin: 'La gravilla rueda debajo del neumático. Frenar o girar encima es lo que tira la moto.' } },
    ],
  },
  {
    id: 'DR-04', grupo: 'dosruedas', corto: 'Pintura mojada', titulo: 'Llueve: la pintura y las tapas resbalan más que el asfalto', yo: 'A', ambiente: 'lluvia', dur: 18,
    via: { clase: 'calle', vista: 70, firme: 'mojado', pasos: [0], senales: [{ tipo: 'S-13', u: 3, s: 1 }, { tipo: 'S-13', u: -3, s: -1 }] }, detalles: [{ que: 'tapa', u: -8, der: 1.6 }],
    norma: 'RGC arts. 45, 46.1.g y 54.1. La técnica es un consejo', fuente: FM,
    variantes: [
      { n: 'Bien: frena antes, en el asfalto', ok: true,
        actores: [motoA({ u: -52, v: 30, vel: 30, distancia: 2.6, plan: [{ cuando: { tras: 'B:frena', mas: 0.6 }, haz: 'vel', v: 12, suceso: 'afloja' }, { cuando: { u: -17 }, haz: 'carril', orilla: 0.75, int: false, cede: false, dur: 1.8, suceso: 'rodea' }, { cuando: { u: -11 }, haz: 'para', u: -2.6, hasta: { tras: 'B:sigue', mas: 1 }, suceso: 'espera' }, marca({ u: 0 }, 'recta')] }),
          B({ u: -16, v: 27, vel: 27, plan: [{ cuando: { t: 1.6 }, haz: 'para', u: 23, hasta: { t: 9 }, suceso: 'frena' }, marca({ t: 9 }, 'sigue')] })],
        textos: { inicio: 'Llueve. Vas en moto, sin ABS, detrás de B. Delante hay una tapa de alcantarilla y un paso de peatones.', 'B:frena': 'B frena.', 'A:afloja': 'Frenas aquí, sobre asfalto, con los dos frenos y suave.', 'A:rodea': 'Rodeas la tapa: el metal mojado apenas agarra.', 'A:espera': 'Te paras antes del paso, no encima.', 'A:recta': 'Cruzas la pintura con la moto derecha y sin frenar.', fin: 'Pintura, tapas y juntas de metal: en mojado, se pasan rectas y sin tocar el freno.' } },
      { n: 'Mal: frena sobre la pintura', ok: false, espera: 'A:saleVia', cola: 5,
        actores: [motoA({ u: -46, v: 30, vel: 30, atento: false, saleVia: { u: -0.6, lado: 'izq' }, pierde: 'caida', plan: [marca({ tras: 'B:frena', mas: 1 }, 'pegado')] }),
          B({ u: -16, v: 27, vel: 27, plan: [{ cuando: { t: 1.6 }, haz: 'para', u: 23, suceso: 'frena' }] })],
        textos: { inicio: 'Llueve. Vas en moto, sin ABS, detrás de B. Delante hay una tapa de alcantarilla y un paso de peatones.', 'B:frena': 'B frena.', 'A:pegado': 'Tardas en verlo y pasas por encima de la tapa.', 'A:saleVia': 'Aprietas el freno justo sobre las rayas blancas.', choque: 'La rueda resbala y te caes, aunque ibas a 30.', fin: 'No hacía falta ir rápido para caerse. Bastaba con frenar tres metros antes.' } },
    ],
  },
  {
    id: 'DR-05', grupo: 'dosruedas', corto: 'Moto entre filas', titulo: 'Retención en autovía: la moto entre las dos filas', yo: 'A', lado: 'A', dur: 22,
    via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 90 },
    norma: 'RGC arts. 54.1, 74.2 y 82.1; arcén, 36.3', fuente: 'Norma e interpretación',
    variantes: [
      { n: 'Bien: en su carril, con sitio', ok: true,
        actores: [motoA({ u: -46, carril: 1, orilla: -0.6, v: 9, vel: 9, distancia: 2.4, hueco0: 5, plan: [{ cuando: { tras: 'C:avisa', mas: 0.9 }, haz: 'vel', v: 3, suceso: 'deja' }, { cuando: { tras: 'C:cambia0', mas: 4.2 }, haz: 'vel', v: 9, suceso: 'sigue' }] }),
          ...fila('Q', 1, [-60, -26, -17, -8, 1, 10], LENTAS), C({ u: -40, carril: 2, ...LENTAS, plan: [{ cuando: { t: 3.4 }, haz: 'luces', que: 'der', suceso: 'avisa' }, { cuando: { tras: 'A:deja', mas: 1.2 }, haz: 'carril', a: 1, avisa: 0, cede: false, dur: 6 }] }), ...fila('R', 2, [-58, -49, -31, -22, -13, -4, 5], LENTAS)],
        textos: { inicio: 'Retención en la autovía. Los dos carriles avanzan muy despacio. Vas en moto.', 'C:avisa': 'C quiere pasar a tu carril y pone el intermitente.', 'A:deja': 'Vas en tu carril y con hueco delante: lo ves venir y le dejas sitio.', 'A:sigue': 'C ya está delante. Sigues, con distancia.', fin: 'Ocupar tu carril hace que te vean. Por el arcén, solo en tramos señalizados y con el tráfico detenido, a 30 como mucho (CA-10).' } },
      { n: 'Mal: entre las filas a 45', ok: false, dur: 12,
        actores: [motoA({ u: -84, der: 6, v: 45, vel: 45, atento: false, plan: [marca({ t: 1 }, 'cuela')] }),
          ...fila('Q', 1, [-60, -26, -17, -8, 1, 10], LENTAS), C({ u: -40, carril: 2, ...LENTAS, plan: [{ cuando: { t: 2.5 }, haz: 'carril', a: 1, avisa: 0.7, cede: false, dur: 3, suceso: 'avisa' }] }), ...fila('R', 2, [-58, -49, -31, -22, -13, -4, 5], LENTAS)],
        textos: { inicio: 'Retención en la autovía. Los dos carriles avanzan muy despacio. Vas en moto.', 'A:cuela': 'Te metes entre las dos filas, a 45.', 'C:avisa': 'C ve un hueco y se cambia. Por su retrovisor, hace un momento, no había nadie.', choque: 'No hay sitio ni tiempo para frenar.', fin: 'Entre las filas vas de ángulo muerto en ángulo muerto. C tenía que mirar mejor; tú, no estar ahí a esa velocidad.' } },
    ],
  },
  {
    id: 'DR-06', grupo: 'dosruedas', corto: 'Motos en grupo', titulo: 'Motos en grupo: distancia aunque os conozcáis', yo: 'A', lado: 'T', dur: 18,
    via: { clase: 'convencional', vmax: 60, vista: 130, encuadre: 34 }, vial: [{ que: 'objeto', u: 46, der: 1.9, tipo: 'neumatico' }],
    norma: 'RGC art. 54.1', fuente: 'Norma. La formación es un consejo (DGT-INTRAS)',
    variantes: [
      { n: 'Bien: dos segundos y en zigzag', ok: true, cola: 2,
        actores: [motoA({ u: -106, orilla: -0.7, v: 60, vel: 60, distancia: 2.2, plan: [{ cuando: { tras: 'M2:frena2', mas: 0.9 }, haz: 'vel', v: 32, suceso: 'frena3' }, { cuando: { u: 30 }, haz: 'carril', orilla: -1.05, int: false, cede: false, dur: 1.6 }, { cuando: { u: 58 }, haz: 'vel', v: 60, suceso: 'sigue' }] }),
          moto('M1', ROJO, { u: -36, orilla: -0.7, v: 60, vel: 60, plan: [{ cuando: { t: 2 }, haz: 'vel', v: 30, suceso: 'frena1' }, { haz: 'carril', orilla: -1.05, int: false, cede: false, dur: 1.6 }, { cuando: { u: 52 }, haz: 'vel', v: 60 }] }),
          moto('M2', VERDE, { u: -71, orilla: 0.7, v: 60, vel: 60, distancia: 2.2, plan: [{ cuando: { tras: 'M1:frena1', mas: 0.9 }, haz: 'vel', v: 32, suceso: 'frena2' }, { cuando: { u: 26 }, haz: 'carril', orilla: -1.05, int: false, cede: false, dur: 2 }, { cuando: { u: 56 }, haz: 'vel', v: 60 }] })],
        textos: { inicio: 'Tres motos de ruta. Eres la última. Vais alternadas, una a la izquierda del carril y otra a la derecha.', 'M1:frena1': 'La primera ve un neumático en la calzada y frena.', 'M2:frena2': 'La segunda tiene más de dos segundos: frena sin apuros.', 'A:frena3': 'Y tú también. Alternadas veis mejor y cada una tiene sitio delante.', 'A:sigue': 'Lo rodeáis sin saliros del carril y seguís.', fin: 'La distancia es la misma que con cualquiera: poder parar si frena de golpe. Ir en grupo de amigos no la acorta.' } },
      { n: 'Mal: pegadas, a rebufo', ok: false, dur: 11,
        actores: [motoA({ u: -56.8, orilla: 0, v: 60, vel: 60, atento: false }),
          moto('M1', ROJO, { u: -36, orilla: 0, v: 60, vel: 60, plan: [{ cuando: { t: 2 }, haz: 'frena', dec: 6, hasta: 22, suceso: 'frena1' }, { haz: 'carril', orilla: -1.05, int: false, cede: false, dur: 1.4 }] }),
          moto('M2', VERDE, { u: -46.4, orilla: 0, v: 60, vel: 60, distancia: 0.5, reac: 0.3, plan: [{ cuando: { tras: 'M1:frena1', mas: 0.45 }, haz: 'frena', dec: 6.4, hasta: 14, suceso: 'frena2' }] })],
        textos: { inicio: 'Tres motos en fila, a menos de medio segundo una de otra. Eres la última.', 'M1:frena1': 'La primera ve un neumático y frena.', choque: 'La segunda se libra por poco. Tú no veías nada y frenas cuando ya la tienes encima.', fin: 'A 60, en medio segundo recorres ocho metros: justo lo que te separaba. No has tenido tiempo ni de apretar el freno.' } },
    ],
  },
  {
    id: 'DR-07', grupo: 'dosruedas', corto: 'Bici y camión', titulo: 'En bici, nunca entre el camión y la acera', yo: 'A', lado: 'A', dur: 34,
    cruce: { forma: 'cruz', carriles: 2, semaforo: ROJO7 }, senales: [{ tipo: 'R-301', texto: '50', q: SUR, d: 40 }],
    norma: 'RGC arts. 64.2.b, 76.1 y 82.1', fuente: 'Consejo: DGT y Fundación MAPFRE',
    variantes: [
      { n: 'Bien: se queda detrás', ok: true, finCon: 'A',
        actores: [CAMION7(), A({ tipo: 'ciclista', ruta: { entra: SUR, bEnt: 4.4, bSal: 5.4 }, dLin: 48, v0: 18, vel: { llega: 18, linea: 18, cruza: 18, sale: 18 }, hueco: 4 })],
        textos: { inicio: 'Vas en bici. Delante, un camión parado en el semáforo, con el intermitente derecho y separado de la acera.', 'A:para': 'Te quedas detrás, a cuatro o cinco metros y sin meterte por su derecha.', 'T:gira': 'Verde. El camión se abre y el remolque barre toda la esquina.', 'A:entra': 'Cuando ha terminado, sigues tú.', fin: 'El hueco que deja un camión a su derecha no es para ti: lo necesita para girar.' } },
      { n: 'Mal: se cuela por la derecha', ok: false,
        actores: [CAMION7({ ignora: ['A'], cedeBici: false, atento: false }), A({ tipo: 'ciclista', ruta: { entra: SUR, bEnt: 6.35, bSal: 6 }, dLin: 67, v0: 18, vel: { llega: 18, linea: 18, cruza: 18, sale: 18 }, ignora: ['T'], atento: false, reac: 1, avisos: [{ t: 8.6, suceso: 'cuela' }] })],
        textos: { inicio: 'Vas en bici. Delante, un camión parado en el semáforo, con el intermitente derecho y separado de la acera.', 'A:cuela': 'Avanzas por el hueco de la derecha. Desde la cabina no te ve.', 'T:gira': 'Verde. El camión arranca y empieza a girar.', choque: 'El camión gira y te cierra el paso.', fin: 'El camión tenía que dejar pasar a la bici antes de girar, pero no puede ceder a quien no ve. Si no ves su cara en el espejo, él tampoco te ve a ti.' } },
    ],
  },
  {
    id: 'DR-08', grupo: 'dosruedas', corto: 'Autobús y bici', titulo: 'El autobús que adelanta a la bici para parar', yo: 'A', lado: 'D', dur: 24,
    via: { clase: 'calle', vista: 80, bus: { u0: 22, u1: 46, cuna: 12 } },
    norma: 'RGC arts. 85.3 y 85.4', fuente: FN,
    variantes: [
      { n: 'Bien: se queda detrás', ok: true,
        actores: [A({ tipo: 'bus', u: -52, v: 28, vel: 28, distancia: 1.1, hueco0: 3, plan: [marca({ t: 2.4 }, 'detras'), { cuando: { u: -2 }, haz: 'luces', que: 'der', suceso: 'avisa' }, { cuando: { u: 6 }, haz: 'carril', a: 'bus', avisa: 0, cede: false, dur: 4.5, sigue: true, suceso: 'arrima' }, { haz: 'para', u: 43, suceso: 'parada' }] }),
          { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, u: -29, orilla: 0.6, v: 16, vel: 16 }],
        textos: { inicio: 'Llevas un autobús. Delante va una bici y tu parada está a cincuenta metros.', 'A:detras': 'Adelantarla para pararte enseguida no compensa. Te quedas detrás, a más de cinco metros.', 'A:arrima': 'La bici sigue recta por delante. Tú entras en tu parada.', fin: 'Llegas a la parada unos segundos más tarde, y la bici ni se ha enterado.' } },
      { n: 'Mal: la pasa rozando y se cierra', ok: false, espera: 'C:frenazo', cola: 4,
        actores: [A({ tipo: 'bus', u: -52, v: 30, vel: 30, atento: false, plan: [{ cuando: { t: 1 }, haz: 'carril', orilla: -1.35, avisa: 0.8, cede: false, dur: 2.4, suceso: 'prisa' }, { cuando: { delante: ['C', -5] }, haz: 'carril', a: 'bus', orilla: 0, avisa: 0.6, cede: false, dur: 2.8, sigue: true, suceso: 'cierra' }, { haz: 'para', u: 43 }] }),
          { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, u: -29, orilla: 0.6, v: 16, vel: 16 }],
        textos: { inicio: 'Llevas un autobús. Delante va una bici y tu parada está a cincuenta metros.', 'A:prisa': 'Quieres llegar antes que ella.', 'A:pasaCerca': 'La pasas a poco más de medio metro. Hace falta uno y medio, también en ciudad.', 'C:frenazo': 'Te metes en la parada y le cierras el paso. Tiene que clavar los frenos.', fin: 'Al volver a la derecha no se puede obligar a nadie a frenar ni a apartarse. Doce metros de autobús tardan mucho en pasar.' } },
    ],
  },
  {
    id: 'DR-09', grupo: 'dosruedas', corto: 'Patinete y bache', titulo: 'Un bache que un coche ni nota', yo: 'A', lado: 'D', dur: 16,
    via: { clase: 'calle', vista: 60, encuadre: 18 }, detalles: [{ que: 'bache', u: 0, der: 1.75, largo: 0.9, ancho: 0.7 }],
    norma: 'RGC arts. 18.1, 18.2 y 118.3', fuente: 'Norma y consejo',
    variantes: [
      { n: 'Bien: mira lejos y lo rodea', ok: true,
        actores: [A({ tipo: 'patinete', u: -42, v: 24, vel: 24, plan: [{ cuando: { u: -30 }, haz: 'vel', v: 15, suceso: 've' }, { cuando: { u: -17 }, haz: 'carril', orilla: 0.85, int: false, cede: false, dur: 2, suceso: 'rodea' }, { cuando: { u: 4 }, haz: 'carril', orilla: 0, int: false, cede: false, dur: 2, suceso: 'vuelve' }, { haz: 'vel', v: 24 }] }), B({ u: -66, v: 26, vel: 26, distancia: 2.4 })],
        textos: { inicio: 'Vas en patinete por la calzada, con casco. Detrás viene B.', 'A:ve': 'Ves el bache con tiempo. Aflojas y miras atrás.', 'A:rodea': 'Lo rodeas poco a poco, sin salirte del carril ni dar un bandazo.', 'A:vuelve': 'Y vuelves a tu sitio.', fin: 'La rueda de un patinete es muy pequeña: cabe entera en un bache, en una rejilla o en un raíl. Hay que mirar lejos.' } },
      { n: 'Mal: con el móvil en la mano', ok: false, espera: 'A:saleVia', cola: 4.5,
        actores: [A({ tipo: 'patinete', u: -42, v: 24, vel: 24, atento: false, saleVia: { u: 0, lado: 'izq' }, pierde: 'caida', plan: [marca({ t: 1.4 }, 'movil')] }), B({ u: -86, v: 26, vel: 26, distancia: 3, plan: [{ cuando: { tras: 'A:saleVia', mas: 0.8 }, haz: 'para', u: -9 }] })],
        textos: { inicio: 'Vas en patinete por la calzada, con casco. Detrás viene B.', 'A:movil': 'Miras el móvil un momento y sujetas con una sola mano.', 'A:saleVia': 'La rueda se hunde en el bache y se clava.', choque: 'El patinete se frena y tú no.', fin: 'De los ocupantes de patinete muertos o ingresados en ciudad en 2024, cuatro de cada diez no chocaron con ningún otro vehículo (DGT).' } },
    ],
  },
  {
    id: 'DR-10', grupo: 'dosruedas', corto: 'Dos en un patinete', titulo: 'De noche: dos en un patinete y sin luces', yo: 'A', ambiente: 'noche', dur: 22, alcances: ['A'],
    via: { clase: 'calle', vista: 80, noche: true },
    norma: 'RGC arts. 98.1, 85.4 y 118.3; RGV anexo II (una sola plaza)', fuente: FN,
    variantes: [
      { n: 'Bien: uno, con luces y reflectante', ok: true,
        actores: [A({ u: -72, v: 30, vel: 30, plan: [{ cuando: { t: 1.6 }, haz: 'vel', v: 19, suceso: 've' }, { cuando: { t: 4.6 }, haz: 'adelanta', a: 'P', lateral: 1.7, vel: 30, avisa: 1.5, vuelve: 7 }] }),
          { id: 'P', nombre: 'Patinete', tipo: 'patinete', color: LIMA, u: -40, orilla: 0.5, v: 16, vel: 16, modelo: 'adulto2' }],
        textos: { inicio: 'De noche. Por tu carril, delante, va un patinete.', 'A:ve': 'Lo ves de lejos: luz roja, casco y chaleco reflectante. Aflojas.', 'A:saleAdelantar': 'No viene nadie de frente. Lo adelantas despacio y a más de metro y medio.', 'A:adelantado': 'Y vuelves a tu carril.', fin: 'En patinete el casco es obligatorio y, de noche, las luces y además algo luminoso o reflectante que se vea a 150 metros.' } },
      { n: 'Mal: dos, de oscuro y a ciegas', ok: false, espera: 'A:frenazo', cola: 4,
        actores: [A({ u: -72, v: 30, vel: 30, atento: false, plan: [marca({ t: 1.6 }, 'nada'), { cuando: { cerca: ['P', 10.5] }, haz: 'para', ya: true, dec: 7.2 }] }),
          { id: 'P', nombre: 'Patinete', tipo: 'patinete', color: OSCURO, u: -40, orilla: 0.2, v: 10, vel: 10, sinLuces: true, modelo: 'adulto4+adulto1' }],
        textos: { inicio: 'De noche. Por tu carril, delante, va un patinete. ¿Lo ves?', 'A:nada': 'Van dos encima, de oscuro, sin casco y sin luces.', 'A:frenazo': 'Aparecen en tus faros a diez metros. Frenazo.', fin: 'Esta vez ha dado tiempo, por ir a 30. Un patinete es de una sola plaza: con dos, frena peor y se maneja peor.' } },
    ],
  },
  {
    id: 'DR-11', grupo: 'dosruedas', corto: 'Garaje y carril bici', titulo: 'Salir del garaje cuando hay un carril bici delante', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, bici: 'ns', senal: CEDA_EO }, senales: [{ tipo: 'R-301', texto: '30', q: SUR, d: 50 }],
    marcas: [{ tipo: 'garaje', brazo: SUR, a: 30, boca: 3.4, fondo: 5.4, largo: 8 }, { tipo: 'vado', brazo: SUR, a: 30, ancho: 3.6 }],
    norma: 'RGC arts. 72.1, 72.2 y 64.2.a', fuente: FN,
    variantes: [
      { n: 'Bien: para antes del carril bici', ok: true,
        actores: [A({ v0: 0, ruta: { libre: { brazo: ESTE, a: 13.5, b: -30, sentido: 'llega', pasos: [{ m: 0.4, v: 3, int: 'der' }, { m: 4.1, v: 6, int: 'der', suceso: 'asoma' }, { m: 11.25, giro: -90, v: 10, int: 'der', mira: true, finMira: true, suceso: 'sale' }, { m: 14, v: 28 }] } } }), BICI11(54.5)],
        textos: { inicio: 'Sales de un garaje. Entre la acera y la calzada hay un carril bici.', 'A:asoma': 'Te asomas muy despacio y paras antes de pisarlo.', 'A:sale': 'Ha pasado el ciclista y no viene nadie más. Sales.', fin: 'Son tres cosas que mirar, por orden: la acera, el carril bici y la calzada. Y en todas tienes que ceder.' } },
      { n: 'Mal: solo mira si vienen coches', ok: false,
        actores: [A({ v0: 0, mira: false, atento: false, ruta: { libre: { brazo: ESTE, a: 13.5, b: -30, sentido: 'llega', quedaParado: true, pasos: [{ m: 0.4, v: 2, int: 'der' }, { m: 7.2, v: 9, int: 'der', hasta: 2.2, suceso: 'sale' }] } } }), BICI11(54.5, { atento: false })],
        textos: { inicio: 'Sales de un garaje. Entre la acera y la calzada hay un carril bici.', 'A:sale': 'No viene ningún coche y sales sin parar.', choque: 'Por el carril bici sí venía alguien.', fin: 'Una bici no hace ruido y el muro la tapa hasta el final. Párate antes de su carril, no encima.' } },
    ],
  },
  {
    id: 'DR-12', grupo: 'dosruedas', corto: 'Moto: frenar en mojado', titulo: 'Frenada de emergencia en moto, con el suelo mojado', yo: 'A', ambiente: 'lluvia', dur: 16,
    via: { clase: 'convencional', vmax: 90, firme: 'mojado', vista: 120, encuadre: 28 },
    norma: 'RGC arts. 45 y 54.1. La técnica es un consejo', fuente: FM,
    variantes: [
      { n: 'Bien: los dos frenos, de menos a más', ok: true, cola: 3,
        actores: [motoA({ u: -96, v: 60, vel: 60, distancia: 2.6, atento: false, plan: [{ cuando: { tras: 'B:frena', mas: 0.9 }, haz: 'frena', dec: 1.8, hasta: 54, suceso: 'aprieta' }, { haz: 'frena', dec: 3.9, hasta: 0, suceso: 'fuerte' }, { cuando: { parado: 'A' }, haz: 'para', ya: true }] }),
          B({ u: -46, v: 60, vel: 60, plan: [{ cuando: { t: 1.4 }, haz: 'frena', dec: 4.2, hasta: 0, suceso: 'frena' }, { haz: 'para', ya: true }] })],
        textos: { inicio: 'Llueve y vas en moto a 60, sin ABS y con más distancia de la normal.', 'B:frena': 'B frena de golpe.', 'A:aprieta': 'Moto recta, vista lejos. Los dos frenos a la vez, con suavidad al principio.', 'A:fuerte': 'Al cargarse el peso delante, aprietas más.', fin: 'La rueda delantera es la que más frena, pero necesita que el peso le llegue antes. Primero aprieta suave; después, fuerte.' } },
      { n: 'Mal: solo el delantero y de golpe', ok: false, espera: 'A:saleVia', cola: 4.5,
        actores: [motoA({ u: -96, v: 60, vel: 60, atento: false, saleVia: { u: -53, lado: 'izq' }, pierde: 'caida' }),
          B({ u: -46, v: 60, vel: 60, plan: [{ cuando: { t: 1.4 }, haz: 'frena', dec: 4.2, hasta: 0, suceso: 'frena' }, { haz: 'para', ya: true }] })],
        textos: { inicio: 'Llueve y vas en moto a 60. La moto no tiene ABS.', 'B:frena': 'B frena de golpe.', 'A:saleVia': 'Te asustas y aprietas la maneta de golpe. La rueda delantera se bloquea.', choque: 'Con la rueda bloqueada no hay equilibrio: al suelo.', fin: 'Si notas que se bloquea, suelta un instante y vuelve a apretar más suave. El ABS está para evitar ese bloqueo.' } },
    ],
  },
];
