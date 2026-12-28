// escenas_x_cadena.js — «Accidentes encadenados» (OC-01 a OC-05: lo que viene después del primer golpe) y «Se ve raro y está bien» (SP-01 a SP-06: casos sin peligro, en los que
// el error es frenar por todo). Casos del encargo del 28/12/2026. Motores: tramos.js y, en SP-01 y SP-03, cruces.js. Quien baja del coche va en «actuan» (persona_guion.js).
// En los SP la mala es frenar sin motivo: no hay golpe, solo el susto del de detrás. Nada de sangre ni heridas. Los textos son propios.
// Entre «Bien» y «Mal» la calle, los demás y la cámara son los mismos. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, MORADO = 0x8a5fc7;
const ESTE = 0, NORTE = 1, SUR = 3;
const coche = (id, color, nombre = id) => x => ({ id, nombre, tipo: 'turismo', color, faros: 'cruce', ...x });
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', modelo: 'peugeot_308', color: AZUL, faros: 'cruce', ...x }), B = coche('B', ROJO), C = coche('C', VERDE), D = coche('D', NARANJA), E = coche('E', MORADO);
const X = x => ({ id: 'X', nombre: 'Accidentado', tipo: 'turismo', color: GRIS, parado: true, averiado: true, sinConductor: true, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso }), emerg = (cuando, suceso) => ({ cuando, haz: 'luces', que: 'emerg', suceso });
const TU = x => ({ id: 'P', de: 'A', plaza: 'cond', modelo: 'adulto1', color: 0x2f4f8f, ...x });
const AUT = { clase: 'autovia', vmax: 120, vista: 260, encuadre: 50 }, CALLE = { clase: 'calle', carriles: 1, w: 3.5, vmax: 30, vista: 75, encuadre: 20 }, v30 = [{ tipo: 'R-301', texto: '30', u: -52, s: 1 }];
const g = { grupo: 'x_cadena', yo: 'A' }, NOPARA = 'RGC arts. 53.1 (no frenar de golpe salvo peligro inminente) y 49.1 (no ir demasiado despacio sin motivo)', SUSTO = 'Susto al de atrás';

export const GRUPOS_X_CADENA = [{ id: 'x_cadena', nombre: 'Accidentes encadenados' }];

const HERIDO = X({ u: 20, der: 8.5, giro: 24, danado: { cara: 'delante', hondo: 0.45, ancho: 1.5 }, luz: 'emerg' });
const NIEBLA = { ...AUT, vista: 200, ocultos: [{ u0: -900, u1: 900, vision: 60 }], obstaculos: [{ tipo: 'quitamiedos', u: 10, lado: 1, fuera: 1.45, largo: 90 }] };
const CRUZADO = X({ u: 30, der: 8.35, giro: 82, faros: 'no', danado: { cara: 'delante', hondo: 0.4, ancho: 1.5 } }), ELLOS = [{ t: 0, camino: [[17, 14.6], [17.2, 14.7]], vel: 1, modelo: 'adulto2', color: 0x5b6472, pose: 'telefono' }, { t: 0, camino: [[15.6, 15.2], [15.8, 15.3]], vel: 1, modelo: 'adulto4', color: 0x7a4a3a }];
const MOTO = { id: 'M', nombre: 'Moto', tipo: 'moto', color: ROJO, u: -20, v: 70, vel: 70, atento: false, plan: [{ cuando: { t: 4 }, haz: 'para', ya: true, dec: 3 }], caida: { como: 'delante', en: { t: 4 }, lado: 'der', atras: 3, cola: 6.4 } };
const BICIS = [0, 1].map(i => ({ id: 'R' + (i + 1), nombre: i ? 'Ciclista de detrás' : 'Ciclista', tipo: 'ciclista', color: i ? NARANJA : ROJO, carril: 'bici', u: -14 - i * 5, v: 16, vel: 16 }));
const STOP = { forma: 'cruz', carriles: 1, senal: ['stop', '', 'stop', ''] }, SEMA = { forma: 'cruz', carriles: 1, pasos: [SUR], semaforo: { ciclo: [{ dur: 15, verde: [NORTE, SUR] }, { dur: 16, verde: [ESTE, 2] }] } };
const kmh = k => ({ llega: k, linea: k, cruza: k, sale: k }), recto = { entra: SUR, cEnt: 0 };
const ESPERAN = [{ id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto3', color: NARANJA, dLin: 0.4, ruta: { cruza: SUR, lado: 'der', antes: 3, despues: 6 } }, { id: 'Q', nombre: 'Peatona', tipo: 'peaton', modelo: 'adulto2', color: MORADO, dLin: 0.8, ruta: { cruza: SUR, lado: 'izq', antes: 3, despues: 6 } }];
const SALEN = [0, 1, 2].map(i => ({ id: 'K' + (i + 1), nombre: ['K', 'L', 'N'][i], tipo: i === 1 ? 'furgo' : 'turismo', color: [ROJO, BLANCO, GRIS][i], faros: 'cruce', carril: 'decel', u: 34 - i * 17, v: 58, vel: 58, distancia: 1, plan: [{ cuando: { t: 1.2 + i * 0.5 }, haz: 'frena', dec: 4, hasta: 24, suceso: 'frenan' }, { haz: 'vel', v: 24 }] }));

export const ESCENAS_X_CADENA = [
  { id: 'OC-01', ...g, corto: 'Paras a ayudar', titulo: 'Accidente delante: dónde paras para ayudar', lado: 'T', dur: 58, via: AUT,
    norma: 'RGC arts. 129.2.a y 129.3 (parar sin crear otro peligro), 129.1 (auxiliar) y 118.4 (chaleco)', fuente: 'Norma',
    mirada: { t: 3.4, pista: 'un coche golpeado en tu carril', donde: 'X', conflicto: 'Si te paras ahí, el siguiente te da a ti.', falsas: ['D', { u: 60, der: 14 }] },
    variantes: [
      { n: 'Bien: lo pasas y paras delante', ok: true, cola: 3,
        actuan: [TU({ guion: [{ haz: 'chaleco', tras: 'A:para', mas: 0.6, dur: 3.2, como: 'chaleco' }, { haz: 'abre', puerta: 'cop' }, { haz: 'baja', puerta: 'cop', como: 'baja' }, { haz: 'cierra', puerta: 'cop' }, { haz: 'anda', a: [[50, 13.2]], vel: 5 }, { haz: 'anda', a: [[30, 13.3], { de: 'X', p: [0.6, 2.3] }], vel: 6.4, como: 'llama' }, { haz: 'telefono', dur: 9, junto: true }, { haz: 'agacha', dur: 9, a: { de: 'X', p: [0.4, 0] }, como: 'ayuda' }] })],
        actores: [A({ u: -218, v: 104, vel: 104, atento: false, plan: [emerg({ t: 2.2 }, 'loVe'), { cuando: { t: 2.3 }, haz: 'frena', dec: 3.4, hasta: 50 }, { haz: 'carril', a: 2, dur: 3, cede: false, suceso: 'aparta', sigue: true }, { haz: 'frena', dec: 2.6, hasta: 27 }, { haz: 'vel', v: 27 }, { cuando: { u: 9 }, haz: 'carril', a: 'arcen', orilla: 0.3, dur: 3.4, cede: false, suceso: 'arcen', sigue: true }, { haz: 'para', u: 56 }, marca({ tras: 'A:para', mas: 0.7 }, 'chaleco'), marca({ tras: 'A:para', mas: 14.5 }, 'llama'), marca({ tras: 'A:para', mas: 31.2 }, 'ayuda')] }),
          D({ u: -590, v: 104, vel: 104, alcance: 170, plan: [{ cuando: { u: -190 }, haz: 'carril', a: 2, suceso: 'aparta2' }, { haz: 'vel', v: 80 }] }), HERIDO],
        textos: { inicio: 'Autovía. Un coche acaba de chocar y se ha quedado en tu carril.', 'A:loVe': 'Emergencias ya, para que te vean frenar.', 'A:aparta': 'Pasas despacio y separado.', 'A:arcen': 'Lo dejas atrás y paras delante, en el arcén.', 'A:chaleco': 'Chaleco antes de bajar. Y bajas por la derecha.', 'A:llama': 'El 112, mientras vas por fuera de la calzada.', 'A:ayuda': 'Y ahora sí, a ver cómo está.', fin: 'Quien ayuda no puede ser otra víctima. Primero te pones a salvo tú.' } },
      { n: 'Mal: te paras detrás, en el carril', ok: false, espera: 'choque', cola: 6, golpes: 2,
        actores: [A({ u: -218, v: 104, vel: 104, atento: false, plan: [marca({ t: 2.2 }, 'loVe'), { cuando: { t: 4.4 }, haz: 'para', u: 12.5, dec: 5, suceso: 'frena' }, marca({ tras: 'A:para', mas: 1 }, 'baja')] }),
          D({ u: -470, v: 104, vel: 104, atento: false, plan: [{ cuando: { u: -32 }, haz: 'frena', dec: 7, suceso: 'clava' }] }), HERIDO],
        textos: { inicio: 'Autovía. Un coche acaba de chocar y se ha quedado en tu carril.', 'A:loVe': 'Quieres ayudar cuanto antes.', 'A:frena': 'Te paras detrás, en el mismo carril.', 'A:baja': 'Vas a bajar. Sin emergencias y sin chaleco.', 'D:clava': 'D no esperaba dos coches parados.', choque: 'Te da a ti, y tu coche vuelve a empujar al herido.', fin: 'Ahora sois tres coches y más heridos. Se para delante y fuera del carril.' } } ] },

  { id: 'OC-02', ...g, corto: 'Golpe leve en autovía', titulo: 'Un toque en la autovía: los dos coches andan', lado: 'T', dur: 30, via: { ...AUT, deceleracion: { u0: 60, u1: 150, cuna: 50, ramal: 220 } },
    norma: 'RGC arts. 130.2 (si anda, fuera del carril y a la primera salida) y 130.5 (el parte, nunca en la calzada ni en el arcén)', fuente: 'Norma',
    mirada: { t: 1.8, pista: 'los dos coches arrancan', donde: 'B', conflicto: 'Quietos en el carril sois un obstáculo.', falsas: ['C', { u: 40, der: 3 }] },
    variantes: [
      { n: 'Bien: al arcén y a la salida', ok: true, cola: 2,
        actores: [B({ u: 0, v: 0, vel: 34, luz: 'emerg', danado: { cara: 'detras', hondo: 0.12, ancho: 1.3 }, plan: [{ haz: 'para', ya: true, seg: 3 }, { cuando: { t: 3.2 }, haz: 'carril', a: 'arcen', orilla: 0.1, int: false, cede: false, dur: 3.4, suceso: 'arcen' }, { haz: 'vel', v: 40 }, { cuando: { u: 74 }, haz: 'carril', a: 'decel', cede: false, int: false, dur: 3, suceso: 'salida' }] }),
          A({ u: -5.1, v: 0, vel: 32, luz: 'emerg', distancia: 1.6, danado: { cara: 'delante', hondo: 0.12, ancho: 1.3 }, plan: [{ haz: 'para', ya: true, seg: 4.4 }, { cuando: { t: 4.6 }, haz: 'carril', a: 'arcen', orilla: 0.1, int: false, cede: false, dur: 3.4, suceso: 'sigue' }, { haz: 'vel', v: 40 }, { cuando: { u: 74 }, haz: 'carril', a: 'decel', cede: false, int: false, dur: 3, suceso: 'salida' }] }),
          C({ u: -255, carril: 2, v: 104, vel: 104 }), D({ u: -470, v: 100, vel: 100, alcance: 170, plan: [{ cuando: { u: -170 }, haz: 'carril', a: 2 }] })],
        textos: { inicio: 'B ha frenado y le has dado flojo. Nadie herido y los dos coches andan. Emergencias.', 'B:arcen': 'Nadie baja. Al arcén derecho, sin quedarse a mirar.', 'A:sigue': 'Y por el arcén, despacio, hasta la primera salida.', 'A:salida': 'Fuera ya no os puede dar nadie.', fin: 'El parte y las fotos se hacen fuera de la autovía. En la calzada y en el arcén está prohibido.' } },
      { n: 'Mal: a hacer fotos en el carril', ok: false, res: 'Casi os atropellan', cola: 5,
        actuan: [TU({ lado: -1, guion: [{ haz: 'abre', puerta: 'cond', t: 1.8, como: 'abre' }, { haz: 'baja', puerta: 'cond', dur: 2.6, como: 'baja' }, { haz: 'cierra', puerta: 'cond' }, { haz: 'anda', a: [{ p: [2.3, -1.45] }], vel: 3.6 }, { haz: 'agacha', dur: 9, a: { p: [2.5, 0] }, como: 'foto' }] }), { id: 'Q', de: 'B', plaza: 'cond', modelo: 'adulto4', color: 0x6b7a3a, guion: [{ haz: 'abre', puerta: 'cond', t: 2.4 }, { haz: 'baja', puerta: 'cond', dur: 2.6 }, { haz: 'cierra', puerta: 'cond' }, { haz: 'anda', a: [{ p: [-1.7, -1.4] }], vel: 3.6 }, { haz: 'telefono', dur: 9 }] }],
        actores: [B({ u: 0, v: 0, vel: 0, parado: true, danado: { cara: 'detras', hondo: 0.12, ancho: 1.3 } }), A({ u: -5.1, v: 0, vel: 0, parado: true, danado: { cara: 'delante', hondo: 0.12, ancho: 1.3 }, plan: [marca({ t: 2 }, 'avisa'), marca({ t: 11 }, 'foto')] }),
          C({ u: -255, carril: 2, v: 104, vel: 104 }), D({ u: -560, v: 104, vel: 104, atento: false, plan: [{ cuando: { u: -78 }, haz: 'para', u: -10.5, dec: 7.2, suceso: 'clava' }] })],
        textos: { inicio: 'B ha frenado y le has dado flojo. Nadie herido y los dos coches andan.', 'A:avisa': 'Os bajáis los dos, en pleno carril.', 'A:foto': 'Fotos, seguro, parte…', 'D:clava': 'D llega a 104 y os ve tarde. Para por muy poco.', fin: 'Por un parachoques os jugáis la vida. Si el coche anda, se saca de ahí y luego se habla.' } } ] },

  { id: 'OC-03', ...g, corto: 'Niebla: ¿bajarse?', titulo: 'Choque en cadena con niebla: ¿sales o te quedas?', lado: 'T', dur: 34, ambiente: 'niebla', via: NIEBLA,
    norma: 'RGC arts. 130.3 (salir si hay sitio seguro; si no, dentro y con cinturón), 130.4 y 46.1.k', fuente: 'Norma',
    mirada: { t: 3.2, pista: 'a tu derecha hay barrera y campo', donde: { u: 6, der: 14 }, conflicto: 'Detrás de ti siguen llegando coches que no ven.', falsas: ['B', { u: 4, der: 4 }] },
    variantes: [
      { n: 'Bien: hay salida, detrás de la barrera', ok: true, cola: 9,
        actuan: [TU({ guion: [{ haz: 'v16', t: 1.4, dur: 3.2, como: 'v16' }, { haz: 'chaleco', dur: 3, como: 'chaleco' }, { haz: 'abre', puerta: 'cop' }, { haz: 'baja', puerta: 'cop', como: 'baja' }, { haz: 'cierra', puerta: 'cop' }, { haz: 'anda', a: [[4.5, 12.55]], vel: 5 }, { haz: 'salta', a: [4.7, 14.3], dur: 2.5, como: 'salta' }, { haz: 'anda', a: [[10, 15.8]], vel: 5.5 }, { haz: 'gira', hacia: [0, 6] }, { haz: 'telefono', dur: 9, como: 'llama' }] })],
        actores: [A({ u: 0, der: 8.7, v: 0, vel: 0, parado: true, faros: 'niebla', luz: 'emerg', v16: 'A:pone', danado: { cara: 'delante', hondo: 0.3, ancho: 1.5 }, plan: [marca({ t: 2.4 }, 'pone'), marca({ t: 4.8 }, 'viste'), marca({ t: 9 }, 'baja'), marca({ t: 19 }, 'salta')] }), B({ u: 5.6, der: 8.9, giro: 9, parado: true, averiado: true, luz: 'emerg', faros: 'niebla', danado: { cara: 'detras', hondo: 0.35, ancho: 1.5 } }),
          E({ u: -330, carril: 2, v: 62, vel: 62, faros: 'niebla', plan: [{ cuando: { u: -60 }, haz: 'vel', v: 40, suceso: 'llega' }] })],
        textos: { inicio: 'Niebla cerrada. Has chocado con B y el coche no anda.', 'A:pone': 'Emergencias y V-16: que te vean.', 'A:viste': 'Chaleco, sin salir todavía.', 'A:baja': 'A la derecha hay sitio. Bajas por ese lado.', 'A:salta': 'Detrás de la barrera y lejos de los coches.', fin: 'Con un sitio seguro fuera, se sale por el lado contrario al tráfico y se espera lejos.' } },
      { n: 'Otra ocasión: en medio y sin salida', ok: true, cola: 4, dur: 24,
        actuan: [TU({ guion: [{ haz: 'mira', t: 2, giro: 38, alto: -8, dur: 1.4 }, { haz: 'mira', giro: -55, dur: 1.6 }, { haz: 'mira', giro: 100, dur: 1.4 }, { haz: 'v16', t: 8.4, dur: 3.2 }, { haz: 'telefono', dur: 9 }] })],
        actores: [A({ u: 0, carril: 2, v: 0, vel: 0, parado: true, faros: 'niebla', luz: 'emerg', v16: 'A:pone', danado: { cara: 'delante', hondo: 0.3, ancho: 1.5 }, plan: [marca({ t: 2 }, 'mira'), marca({ t: 6.4 }, 'queda'), marca({ t: 10.4 }, 'pone')] }), B({ u: 5.6, der: 4, giro: 9, parado: true, averiado: true, luz: 'emerg', faros: 'niebla', danado: { cara: 'detras', hondo: 0.35, ancho: 1.5 } }),
          E({ u: -150, v: 62, vel: 62, faros: 'niebla', plan: [{ cuando: { u: -60 }, haz: 'vel', v: 40, suceso: 'llega' }] }), D({ u: -262, v: 60, vel: 60, faros: 'niebla', plan: [{ cuando: { u: -60 }, haz: 'vel', v: 40 }] })],
        textos: { inicio: 'La misma niebla, pero te has quedado en el carril izquierdo.', 'A:mira': 'A la izquierda, la mediana. A la derecha, coches que pasan.', 'A:queda': 'No hay forma segura de salir: te quedas dentro, con el cinturón puesto.', 'A:pone': 'V-16 desde la ventanilla, y al 112.', fin: 'Si no puedes llegar a un sitio seguro, el coche es lo que te protege. El cinturón no se quita.' } },
      { n: 'Mal: sales a la calzada a mirar', ok: false, res: 'A tres metros de ti', cola: 5,
        actuan: [TU({ lado: -1, guion: [{ haz: 'abre', puerta: 'cond', t: 2.6, como: 'abre' }, { haz: 'baja', puerta: 'cond', dur: 2.6, como: 'baja' }, { haz: 'anda', a: [{ p: [0.4, -2.3] }, { p: [2.6, -2.2] }], vel: 3.6, como: 'anda' }, { haz: 'mira', a: { p: [3, 0] }, dur: 3 }, { haz: 'gira', hacia: { p: [-20, -2] }, tras: 'E:clava', mas: 0.5 }, { haz: 'espera', dur: 6 }] })],
        actores: [A({ u: 0, der: 8.7, v: 0, vel: 0, parado: true, faros: 'niebla', danado: { cara: 'delante', hondo: 0.3, ancho: 1.5 }, plan: [marca({ t: 2.6 }, 'abre'), marca({ t: 6.6 }, 'anda')] }), B({ u: 5.6, der: 8.9, giro: 9, parado: true, averiado: true, luz: 'emerg', faros: 'niebla', danado: { cara: 'detras', hondo: 0.35, ancho: 1.5 } }),
          E({ u: -330, carril: 2, v: 80, vel: 80, faros: 'niebla', atento: false, plan: [{ cuando: { u: -39 }, haz: 'frena', dec: 7, hasta: 0, suceso: 'clava' }, { haz: 'para', ya: true }] })],
        textos: { inicio: 'Niebla cerrada. Has chocado con B y el coche no anda.', 'A:abre': 'Abres tu puerta y sales al otro carril.', 'A:anda': 'Quieres ver qué le ha pasado al coche.', 'E:clava': 'De la niebla sale E. Te ve a menos de cuarenta metros.', fin: 'Ha parado por muy poco. En la calzada, el siguiente tampoco te ve.' } } ] },

  { id: 'OC-04', ...g, corto: 'Cruzado y sin luces', titulo: 'De noche, un coche atravesado y sin luces', lado: 'T', dur: 24, ambiente: 'noche', via: { ...AUT, noche: true }, gente: ELLOS,
    norma: 'RGC arts. 45 (poder parar en lo que ves), 46.1.f, 100 y 101 (largas y cortas)', fuente: 'Norma',
    mirada: { t: 3.8, pista: 'algo gris que tapa la línea', donde: 'X', conflicto: 'Un coche atravesado, sin una sola luz.', falsas: [{ u: 70, der: 4 }, { u: 24, der: -6 }] },
    variantes: [
      { n: 'Bien: vas a lo que alumbras', ok: true, cola: 2,
        actores: [A({ u: -190, v: 95, vel: 95, faros: 'carretera', alcance: 140, atento: false, plan: [marca({ t: 1.4 }, 'largas'), emerg({ u: -96 }, 'avisa'), { cuando: { u: -92 }, haz: 'frena', dec: 3.4, hasta: 34, suceso: 'loVe' }, { haz: 'carril', a: 2, dur: 2.8, int: false, cede: false, suceso: 'aparta' }, { haz: 'vel', v: 32 }, { cuando: { u: 10 }, haz: 'carril', a: 'arcen', orilla: 0.3, dur: 3.4, cede: false, suceso: 'arcen', sigue: true }, { haz: 'para', u: 74 }] }), CRUZADO],
        textos: { inicio: 'Noche, autovía sin farolas y nadie delante.', 'A:largas': 'Largas puestas y a 95: puedes parar en lo que ves.', 'A:loVe': 'Hay un coche atravesado, sin luces. Emergencias y frenas con sitio.', 'A:aparta': 'Pasas despacio y separado.', 'A:arcen': 'Y paras delante, en el arcén.', fin: 'Ahora, el 112: el siguiente quizá no lo vea. De noche, la velocidad la marca lo que alumbras.' } },
      { n: 'Mal: a 120 y con las cortas', ok: false, espera: 'choque', cola: 6,
        actores: [A({ u: -215, v: 120, vel: 120, atento: false, plan: [marca({ t: 1.4 }, 'largas'), { cuando: { u: -27 }, haz: 'frena', dec: 7, suceso: 'loVe' }] }), CRUZADO],
        textos: { inicio: 'Noche, autovía sin farolas y nadie delante.', 'A:largas': 'Vas a 120 con las cortas. Alumbran unos cincuenta metros.', 'A:loVe': 'Un coche atravesado. Frenas a fondo.', choque: 'Segundo golpe. No había metros.', fin: 'A 120 hacen falta más de cien metros para parar, y tú veías la mitad.' } } ] },

  { id: 'OC-05', ...g, sinReconstruir: true, corto: 'Motorista en el suelo', titulo: 'Se cae la moto que llevas delante', lado: 'T', dur: 26, via: { clase: 'convencional', vmax: 90, vista: 170, encuadre: 28 }, motos: { agarre: false, suelo: [{ que: 'gravilla', u: 58, der: 1.75, largo: 9, ancho: 2.6 }] },
    norma: 'RGC arts. 54.1 (distancia), 109.2.c (avisar de que frenas) y 129.1 (auxilio). Tapar con el coche es criterio, no norma', fuente: 'Norma. Proteger con el coche, a criterio del profesor',
    mirada: { t: 3.6, pista: 'gravilla en el carril de la moto', donde: { u: 58, der: 1.75 }, conflicto: 'Si la moto se cae, tienes que parar antes de llegar.', falsas: ['C', { u: 40, der: -3 }] },
    variantes: [
      { n: 'Bien: con hueco, avisas y tapas', ok: true, cola: 4, res: 'Paras y proteges',
        actores: [A({ u: -72, v: 70, vel: 70, atento: false, plan: [emerg({ t: 6 }, 'avisa'), { cuando: { t: 6.1 }, haz: 'para', u: 94, dec: 3.7, suceso: 'frena' }, marca({ tras: 'A:para', mas: 0.1 }, 'tapa')] }), MOTO, C({ u: -120, v: 70, vel: 70 })],
        textos: { inicio: 'Vas detrás de una moto, con más de dos segundos de hueco.', choque: 'La moto se va al suelo y resbala.', 'A:frena': 'Emergencias y freno en línea recta, sin volantazos.', 'A:tapa': 'Paras a unos quince metros y sin salirte del carril: tu coche lo tapa.', fin: 'Ahora, el 112 y a ayudar. El hueco de antes es lo que ha salvado al motorista.' } },
      { n: 'Mal: pegado y sin avisar', ok: false, cola: 4, res: 'A un paso del motorista',
        actores: [A({ u: -38, v: 70, vel: 70, atento: false, plan: [marca({ t: 1.6 }, 'pega'), { cuando: { t: 5.8 }, haz: 'para', u: 105.4, dec: 8, suceso: 'frena' }] }), MOTO, C({ u: -56, v: 70, vel: 70, atento: false, plan: [{ cuando: { t: 6.4 }, haz: 'para', u: 99, dec: 8.5, suceso: 'clava' }] })],
        textos: { inicio: 'Vas detrás de una moto.', 'A:pega': 'Vas a menos de un segundo de ella. Y C, pegado a ti.', choque: 'La moto se va al suelo y resbala.', 'A:frena': 'Tardas un poco en reaccionar. Frenazo a fondo, sin avisar a C.', fin: 'Has parado casi encima, y C casi te empuja contra él. Con una moto delante, más hueco.' } } ] },

  { id: 'SP-01', ...g, corto: 'Este sí se para', titulo: 'Un coche llega al stop de tu derecha', dur: 18, cruce: STOP,
    norma: NOPARA + '; 56.5 (el del stop se para)', fuente: 'Norma',
    mirada: { t: 3.2, pista: 'B ya viene frenando', donde: 'B', conflicto: 'Ninguno: el morro se hunde y se para antes de la línea.', falsas: ['C', { x: -14, y: 5 }] },
    variantes: [
      { n: 'Bien: lo ves frenar y sigues', ok: true,
        actores: [A({ dLin: 44, vel: kmh(30), ruta: recto, avisos: [{ t: 2.4, suceso: 'mira' }] }), B({ dLin: 21, vel: { llega: 30, linea: 10 }, ruta: { entra: ESTE } }), C({ dLin: 57, vel: kmh(30), ruta: recto })],
        textos: { inicio: 'Vas por la calle con preferencia. A la derecha, uno llega a su stop.', 'A:mira': 'Mira sus ruedas: cada vez giran más despacio.', 'B:para': 'Se ha parado antes de la línea. Sigues.', fin: 'Se mira cómo llega, no solo que llega. Si no hubiera ido frenando, el pie al freno.' } },
      { n: 'Mal: frenazo por si acaso', ok: false, res: SUSTO,
        actores: [A({ dLin: 44, vel: kmh(30), ruta: recto, paraEn: [{ dLin: 6, desde: 3.9, hasta: 8 }], avisos: [{ t: 2.4, suceso: 'mira' }, { t: 4.2, suceso: 'clava' }] }), B({ dLin: 21, vel: { llega: 30, linea: 10 }, ruta: { entra: ESTE } }), C({ dLin: 58, vel: kmh(30), ruta: recto, reac: 0.9 })],
        textos: { inicio: 'Vas por la calle con preferencia. A la derecha, uno llega a su stop.', 'A:mira': 'Solo ves un coche que viene.', 'A:clava': 'Te clavas. B ya se estaba parando.', 'A:para': 'C ha tenido que clavarse detrás de ti.', fin: 'Frenar por todo también es un peligro. Aquí no había nada que evitar.' } } ] },

  { id: 'SP-02', ...g, corto: 'Pasea, no cruza', titulo: 'Una persona anda por la acera, al lado de la calle', lado: 'T', dur: 16, via: { ...CALLE, senales: v30 },
    norma: NOPARA + '; 46.1.a (con peatones, atento)', fuente: 'Norma y prudencia',
    mirada: { t: 2.6, pista: 'anda en paralelo y mira al frente', donde: 'P', conflicto: 'Ninguno: ni se acerca al bordillo ni hay paso.', falsas: ['C', { u: 20, der: -5 }] },
    variantes: [
      { n: 'Bien: la vigilas y sigues', ok: true,
        actores: [A({ u: -58, v: 29, vel: 29, plan: [marca({ t: 2.2 }, 'mira'), marca({ cerca: ['P', 7] }, 'pasa')] }), C({ u: -73, v: 29, vel: 29 }), { id: 'P', nombre: 'Peatona', tipo: 'peaton', modelo: 'adulto2', color: MORADO, camino: [[-14, 5.6], [38, 5.6]], vel: 4.8 }],
        textos: { inicio: 'Calle a 30. Una mujer camina por la acera.', 'A:mira': 'Va recta, por el centro de la acera, y no mira a la calzada.', 'A:pasa': 'Pasas a tu velocidad, sin quitarle ojo.', fin: 'Pararse en el bordillo, girar la cabeza o tener un paso delante: eso sí avisa de que va a cruzar.' } },
      { n: 'Mal: te paras a cederle el paso', ok: false, res: SUSTO,
        actores: [A({ u: -58, v: 29, vel: 29, atento: false, plan: [marca({ t: 2.2 }, 'mira'), { cuando: { t: 3.8 }, haz: 'para', ya: true, dec: 6.5, seg: 3, suceso: 'clava' }] }), C({ u: -69, v: 29, vel: 29, reac: 1, distancia: 1 }), { id: 'P', nombre: 'Peatona', tipo: 'peaton', modelo: 'adulto2', color: MORADO, camino: [[-14, 5.6], [38, 5.6]], vel: 4.8 }],
        textos: { inicio: 'Calle a 30. Una mujer camina por la acera.', 'A:mira': '«¿Y si cruza?»', 'A:clava': 'Te clavas en mitad de la calle. Ella sigue andando.', fin: 'No iba a cruzar. Al que has puesto en apuros es al de detrás.' } } ] },

  { id: 'SP-03', ...g, corto: 'Espera en su rojo', titulo: 'Gente en el bordillo y tu semáforo en verde', dur: 14, cruce: SEMA,
    norma: NOPARA + '; anexo I, 4.2.e (la luz verde permite pasar)', fuente: 'Norma',
    mirada: { t: 3, pista: 'esperan quietos y con su muñeco en rojo', donde: 'P', conflicto: 'Ninguno: es su rojo y tu verde.', falsas: ['C', { x: 4, y: 14 }] },
    variantes: [
      { n: 'Bien: verde, miras y pasas', ok: true,
        actores: [A({ dLin: 44, vel: kmh(30), ruta: recto, avisos: [{ t: 2.6, suceso: 'mira' }] }), C({ dLin: 58, vel: kmh(30), ruta: recto }), ...ESPERAN],
        textos: { inicio: 'Tu semáforo está en verde y hay gente esperando para cruzar.', 'A:mira': 'Los dos quietos, detrás del bordillo. Nadie se inclina hacia la calzada.', 'A:entra': 'Pasas a tu ritmo.', fin: 'En verde se sigue mirando, pero no se frena. Si uno mira el móvil y echa a andar, entonces sí.' } },
      { n: 'Mal: frenas en verde', ok: false, res: SUSTO,
        actores: [A({ dLin: 44, vel: kmh(30), ruta: recto, paraEn: [{ dLin: 5.5, desde: 3.8, hasta: 7.4 }], avisos: [{ t: 2.6, suceso: 'mira' }, { t: 3.9, suceso: 'clava' }] }), C({ dLin: 58, vel: kmh(30), ruta: recto, reac: 0.9 }), ...ESPERAN],
        textos: { inicio: 'Tu semáforo está en verde y hay gente esperando para cruzar.', 'A:mira': '«Mejor les dejo pasar.»', 'A:clava': 'Frenas en verde. Ellos no se mueven: están en rojo.', fin: 'Con un gesto amable los invitas a cruzar en rojo, y el de detrás no se lo espera.' } } ] },

  { id: 'SP-04', ...g, corto: 'Frenan los de la salida', titulo: 'Luces de freno a la derecha, en la autovía', lado: 'T', dur: 16, via: { ...AUT, vista: 200, deceleracion: { u0: -40, u1: 90, cuna: 60, ramal: 240 } },
    norma: NOPARA + '; 77 (carril de deceleración)', fuente: 'Norma',
    mirada: { t: 2.8, pista: 'las luces de freno son del carril de salida', donde: 'K2', conflicto: 'Ninguno, mientras nadie se salga de esa fila.', falsas: ['C', { u: 90, der: 4 }] },
    variantes: [
      { n: 'Bien: tu carril está libre, sigues', ok: true,
        actores: [A({ u: -170, v: 104, vel: 104, plan: [marca({ t: 2.4 }, 'mira'), marca({ u: -20 }, 'pasa')] }), C({ u: -226, v: 104, vel: 104 }), ...SALEN],
        textos: { inicio: 'Vas por el carril derecho de la autovía. Se encienden luces de freno.', 'A:mira': 'Son los que salen, en su carril. Delante de ti no hay nadie.', 'A:pasa': 'Sigues a tu velocidad, atento por si uno se arrepiente y vuelve.', fin: 'Antes de frenar, mira en qué carril están las luces.' } },
      { n: 'Mal: frenas tú también', ok: false, res: SUSTO,
        actores: [A({ u: -170, v: 104, vel: 104, atento: false, plan: [marca({ t: 2.4 }, 'mira'), { cuando: { t: 3 }, haz: 'frena', dec: 6.5, hasta: 40, suceso: 'clava' }, { haz: 'vel', v: 60 }] }), C({ u: -202, v: 104, vel: 104, reac: 1, distancia: 1 }), ...SALEN],
        textos: { inicio: 'Vas por el carril derecho de la autovía. Se encienden luces de freno.', 'A:mira': 'Ves rojo y no miras de quién es.', 'A:clava': 'De 104 a 40, con tu carril vacío.', fin: 'En autovía, un frenazo sin motivo es como empiezan muchos alcances.' } } ] },

  { id: 'SP-05', ...g, corto: 'Bicis en su carril', titulo: 'Dos ciclistas por un carril bici con bordillo', lado: 'T', dur: 14, via: { ...CALLE, bici: { lado: 1, ancho: 1.8 }, senales: v30 }, separador: { u0: -70, u1: 70, der: 3.62 },
    norma: NOPARA + '; 46.1.b (cerca de bicis, velocidad moderada)', fuente: 'Norma. Con un cruce cerca cambia todo: ver B-01 (art. 64.2)',
    mirada: { t: 2.4, pista: 'entre ellos y tú hay un bordillo', donde: 'R1', conflicto: 'Ninguno: van rectos y no hay cruce.', falsas: ['C', { u: 25, der: -4 }] },
    variantes: [
      { n: 'Bien: sigues por tu carril', ok: true,
        actores: [A({ u: -58, v: 29, vel: 29, plan: [marca({ t: 2.4 }, 'mira'), marca({ cerca: ['R2', 6] }, 'pasa')] }), C({ u: -73, v: 29, vel: 29 }), ...BICIS],
        textos: { inicio: 'Calle a 30, con un carril bici separado. Van dos ciclistas.', 'A:mira': 'Van rectos, por dentro del bordillo, y no hay ningún cruce cerca.', 'A:pasa': 'Pasas por el centro de tu carril, sin frenar y sin arrimarte.', fin: 'Lo que hay que buscar es el siguiente cruce: si giras tú, pasan ellos.' } },
      { n: 'Mal: te quedas detrás a 12', ok: false, res: 'Un tapón sin motivo',
        actores: [A({ u: -58, v: 29, vel: 29, atento: false, plan: [marca({ t: 2.4 }, 'mira'), { cuando: { t: 4.2 }, haz: 'frena', dec: 6, hasta: 12, suceso: 'clava' }, { haz: 'vel', v: 12 }] }), C({ u: -69, v: 29, vel: 29, reac: 1, distancia: 1 }), ...BICIS],
        textos: { inicio: 'Calle a 30, con un carril bici separado. Van dos ciclistas.', 'A:mira': 'Dudas y levantas el pie.', 'A:clava': 'Frenas y te quedas detrás de ellos, a 12.', fin: 'Ellos van por su carril y tú por el tuyo. No hay a quién esperar.' } } ] },

  { id: 'SP-06', ...g, corto: 'Perro con correa', titulo: 'Un perro ladra y tira hacia la calle', lado: 'T', dur: 16, via: { ...CALLE, senales: v30 }, tira: { quien: 'P', t: 1.2, hasta: 12 },
    norma: NOPARA + '; 46.1.c (si un animal puede salir a la calzada, velocidad moderada)', fuente: 'Norma y prudencia',
    mirada: { t: 2.6, pista: 'la correa corta y la dueña parada', donde: 'P', conflicto: 'Ninguno: no llega a la calzada.', falsas: ['C', { u: 28, der: -5 }] },
    variantes: [
      { n: 'Bien: ves la correa y sigues', ok: true,
        actores: [A({ u: -58, v: 29, vel: 29, plan: [marca({ t: 2.2 }, 'mira'), marca({ cerca: ['P', 9] }, 'pasa')] }), C({ u: -73, v: 29, vel: 29 }), { id: 'P', nombre: 'Dueña', tipo: 'peaton_perro', modelo: 'adulto2', color: VERDE, camino: [[2, 5.7], [2, 5.68]], vel: 0.1, cuando: { t: 300 } }],
        textos: { inicio: 'Calle a 30. En la acera, un perro ladra y tira hacia ti.', 'A:mira': 'Lleva correa, es corta y su dueña está plantada.', 'A:pasa': 'Pasas igual, un poco más separado.', fin: 'Suelto sería otra cosa: ahí se frena, y se espera también a la dueña.' } },
      { n: 'Mal: frenazo por el ladrido', ok: false, res: SUSTO,
        actores: [A({ u: -58, v: 29, vel: 29, atento: false, plan: [marca({ t: 2.2 }, 'mira'), { cuando: { t: 3.9 }, haz: 'para', ya: true, dec: 6.5, seg: 2.6, suceso: 'clava' }] }), C({ u: -69, v: 29, vel: 29, reac: 1, distancia: 1 }), { id: 'P', nombre: 'Dueña', tipo: 'peaton_perro', modelo: 'adulto2', color: VERDE, camino: [[2, 5.7], [2, 5.68]], vel: 0.1, cuando: { t: 300 } }],
        textos: { inicio: 'Calle a 30. En la acera, un perro ladra y tira hacia ti.', 'A:mira': 'Solo oyes el ladrido.', 'A:clava': 'Te clavas. El perro no ha pasado del bordillo.', fin: 'Primero se mira, y luego se decide. El frenazo se lo ha comido el de detrás.' } } ] },
];
