// escenas_malestado.js — «El coche en mal estado» (ME-01 a ME-13): un solo faro, carga suelta, frenos quemados, carril de frenado de emergencia, ruedas gastadas…
// La carretera va con tramos.js y la ciudad, con cruces.js; la física nueva (frenos que se calientan, grava y carga que resbala) está en malestado_sim.js
// y lo que se ve, en piezas_malestado.js. Los casos, las normas y las dudas, en CASOS_mal_estado_y_despues.md.
// Los puertos están acortados: los frenos se calientan aquí más deprisa que en uno de verdad para que quepa en la escena.
// Entre «Bien» y «Mal» la calle, la gente y los aparcados son los mismos. Los textos son propios. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, OSCURO = 0x22242a;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, faros: 'cruce', ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, faros: 'cruce', ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, faros: 'cruce', ...x });
const D = x => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, faros: 'cruce', ...x });
const K = x => ({ id: 'K', nombre: 'Camión', tipo: 'camion', color: BLANCO, faros: 'cruce', ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const emerg = (cuando, suceso) => ({ cuando, haz: 'luces', que: 'emerg', suceso });
const CONV = { clase: 'convencional', vmax: 90, vista: 170, encuadre: 45 };

// ME-01: carretera sin farolas y un camino a la izquierda; el que viene de frente trae fundido el faro izquierdo, el que marca hasta dónde llega el coche
const CAMINO = { ...CONV, vista: 260, noche: true, linea: [[-60, 'discontinua'], [-20, 'preaviso'], [4, 'continua'], [26, 'discontinua'], [1e9, 'discontinua']] };
const viene = x => B({ sentido: -1, color: OSCURO, faroFundido: 'izq', u: 274, v: 78, vel: 78, ...x });
const GIRO = { haz: 'gira', lado: 'izq', radio: 7.4, largo: 40, suceso: 'gira' };
// ME-02: la nevera va en la baca, tumbada
const NEVERA = x => ({ que: 'nevera', en: 'baca', x: -0.38, y: 0, L: 1.7, W: 0.62, H: 0.62, masa: 62, mu: 0.33, techo: 1.41, ...x });
// ME-03 a ME-07: bajada larga al 7 % en autovía, con su carril de frenado a la derecha
const PUERTO = { clase: 'autovia', vmax: 100, vista: 330, encuadre: 70, pendiente: { sube: -1, pct: 7 }, cuestaLargo: 420 };
const FRENADO = { ...PUERTO, vista: 300, sinPlantas: [[-110, 210, -34, -10]], senales: [{ tipo: 'S-16', u: -212, s: 1, texto: '100 m' }], frenado: { u0: -40, u1: 16, cuna: 60, asf: 24, largo: 130, k: 0.13, sube: 3.6 } };
const AUTOVIA = { clase: 'autovia', vmax: 120, vista: 170, encuadre: 60 };
const BUS = x => ({ id: 'K', nombre: 'Autobús', tipo: 'bus', color: 0x2c6fa8, faros: 'cruce', u: -250, v: 82, vel: 120, exceso: true, atento: false, frenos: { temp: 620, marcha: 'larga', rotos: true }, ...x });
const CARA = x => A({ tipo: 'turismo_caravana', ...x });
const COLCHON = x => ({ que: 'colchon', en: 'baca', x: -0.35, y: 0, L: 1.9, W: 1.35, H: 0.2, masa: 18, mu: 0.6, techo: 1.41, ...x });
const FRITO = { temp: 640, marcha: 'larga', cap: 90e3, rotos: true };

export const GRUPOS_MALESTADO = [{ id: 'malestado', nombre: 'El coche en mal estado' }];
export const ESCENAS_MALESTADO = [
  { id: 'ME-01', grupo: 'malestado', corto: 'Un solo faro', titulo: 'Un solo faro: ¿es una moto o un coche?', yo: 'A', dur: 22, ambiente: 'noche', via: CAMINO, real: [{ que: 'camino', u: 22, lado: -1, ancho: 5, largo: 70 }],
    norma: 'RGC arts. 74.1, 98.1, 101 y 107', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a que pase', ok: true, cola: 5,
        actores: [A({ u: -95, v: 70, vel: 70, atento: false, plan: [{ cuando: { u: -66 }, haz: 'luces', que: 'izq', suceso: 'frena' }, { haz: 'vel', v: 40 }, { haz: 'para', u: 13, hasta: { pasa: 'B' }, suceso: 'espera2' }, { ...GIRO, cuando: { tras: 'B:pasa2', mas: 1 } }] }), viene({ plan: [marca({ pasa: 'A' }, 'pasa2')] })],
        textos: { inicio: 'De noche. Vas a girar a la izquierda. De frente viene una sola luz: parece una moto.', 'A:para': 'Sea lo que sea, pasa primero. Esperas con las ruedas rectas.', 'B:pasa2': 'Era un coche, con el faro izquierdo fundido.', 'A:gira': 'Ahora sí.', fin: 'Una sola luz no te dice ni cuánto ocupa ni a qué distancia está. Espera a que pase.' } },
      { n: 'Mal: «es una moto, me da tiempo»', ok: false, espera: 'choque',
        actores: [A({ u: -95, v: 70, vel: 70, atento: false, plan: [{ cuando: { u: -66 }, haz: 'luces', que: 'izq', suceso: 'frena' }, { haz: 'vel', v: 40 }, { haz: 'para', u: 13, seg: 0.7, suceso: 'mira2' }, { ...GIRO }] }), viene({ reac: 1.1 })],
        textos: { inicio: 'De noche. Vas a girar a la izquierda. De frente viene una sola luz.', 'A:para': 'Paras un momento. «Es una moto y viene lejos: me da tiempo.»', 'A:gira': 'Giras delante de ella.', choque: 'Era un coche. Y ocupaba justo el trozo que no veías.', fin: 'El faro que falta es el del lado del centro. El coche llega metro y medio más allá de la luz que ves.' } },
      { n: 'Así se ve con los dos faros', ok: true, cola: 5,
        actores: [A({ u: -95, v: 70, vel: 70, atento: false, plan: [{ cuando: { u: -66 }, haz: 'luces', que: 'izq', suceso: 'frena' }, { haz: 'vel', v: 40 }, { haz: 'para', u: 13, hasta: { pasa: 'B' }, suceso: 'espera2' }, { ...GIRO }] }), viene({ faroFundido: undefined })],
        textos: { inicio: 'El mismo coche, con los dos faros bien. Se nota enseguida que es un coche.', 'A:para': 'Las dos luces te dicen lo ancho que es y, según se separan, lo cerca que está.', fin: 'Mira tus luces de vez en cuando contra una pared o un escaparate. Con una fundida, los demás se equivocan contigo.' } } ] },
  { id: 'ME-02', grupo: 'malestado', corto: 'Nevera en la baca', titulo: 'Carga suelta: frenas tú, pero ella no', via: { ...CONV, linea: [[Infinity, 'continua']] }, yo: 'A', dur: 15, lado: 'T',
    norma: 'RGC arts. 14.1 y 54.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: con dos cinchas', ok: true, cola: 4,
        actores: [A({ u: -78, v: 72, vel: 72, atento: false, plan: [{ cuando: { tras: 'C:frena', mas: 0.8 }, haz: 'frena', dec: 7.2, suceso: 'clava' }], carga: [NEVERA({ atada: true })] }), C({ u: -40, v: 72, vel: 72, plan: [{ cuando: { t: 2.2 }, haz: 'frena', dec: 6.2, suceso: 'frena' }] }), B({ sentido: -1, u: 118, v: 62, vel: 62, plan: [marca({ pasa: 'A' }, 'pasa2')] })],
        textos: { inicio: 'Llevas una nevera en la baca, con dos cinchas bien tensas.', 'C:frena': 'El de delante frena de golpe.', 'A:clava': 'Frenas a fondo.', 'A:para': 'La nevera no se ha movido.', fin: 'Dos cinchas, cada una a su barra. Tira de la carga antes de salir: si se mueve con la mano, saldrá volando en un frenazo.' } },
      { n: 'Mal: con una cuerda', ok: false, espera: 'A:cargaCae', cola: 5,
        actores: [A({ u: -78, v: 72, vel: 72, atento: false, plan: [{ cuando: { tras: 'C:frena', mas: 0.8 }, haz: 'frena', dec: 7.2, suceso: 'clava' }], carga: [NEVERA({ lat: 0.85, gira: 0.9 })] }), C({ u: -40, v: 72, vel: 72, plan: [{ cuando: { t: 2.2 }, haz: 'frena', dec: 6.2, suceso: 'frena' }] }), B({ sentido: -1, u: 118, v: 62, vel: 62, reac: 0.6, plan: [{ cuando: { tras: 'A:cargaSuelta', mas: 0.8 }, haz: 'carril', orilla: 1.5, cede: false, int: false, dur: 1.3, suceso: 'esquiva' }, { haz: 'vel', v: 25 }] })],
        textos: { inicio: 'Llevas una nevera en la baca, sujeta con una cuerda. «Es aquí al lado.»', 'C:frena': 'El de delante frena de golpe.', 'A:cargaSuelta': 'El coche frena. La nevera sigue a 70.', 'B:esquiva': 'Pasa por encima del capó y cae en el otro carril. B se va al arcén para no comérsela.', fin: 'Al frenar, la carga sigue a la velocidad que llevaba. Una nevera de 60 kilos necesita mucho más que una cuerda.' } },
      { n: 'Mal: cajas sueltas dentro', ok: false, espera: 'A:cargaGolpea', cola: 4,
        actores: [A({ u: -78, v: 72, vel: 72, atento: false, plan: [{ cuando: { tras: 'C:frena', mas: 0.8 }, haz: 'frena', dec: 7.2, suceso: 'clava' }], carga: [{ que: 'caja', en: 'dentro', x: -1.3, y: -0.3, L: 0.4, W: 0.42, H: 0.3, masa: 12, mu: 0.3 }, { que: 'caja', en: 'dentro', x: -1.25, y: 0.28, L: 0.34, W: 0.38, H: 0.26, masa: 9, mu: 0.26 }] }), C({ u: -40, v: 72, vel: 72, plan: [{ cuando: { t: 2.2 }, haz: 'frena', dec: 6.2, suceso: 'frena' }] }), B({ sentido: -1, u: 118, v: 62, vel: 62 })],
        textos: { inicio: 'Ahora la carga va dentro: dos cajas sueltas sobre la bandeja de atrás.', 'C:frena': 'El de delante frena de golpe.', 'A:cargaSuelta': 'Las cajas salen hacia delante por encima de los asientos.', 'A:cargaGolpea': 'Llegan al salpicadero, a la altura de tu cabeza.', fin: 'Lo pesado, abajo y pegado al respaldo, en el maletero. En la bandeja, nada: en un frenazo te da a ti.' } } ] },
  { id: 'ME-03', cuestaEn: false, grupo: 'malestado', corto: 'Frenos quemados', titulo: 'Bajando un puerto: humo en las ruedas', via: { ...PUERTO }, yo: 'K', dur: 40, lado: 'T',
    norma: 'RGC arts. 45 y 46.1; señal P-16a', fuente: 'Norma; consejo habitual de conducción',
    variantes: [
      { n: 'Bien: marcha corta desde arriba', ok: true, cola: 4,
        actores: [K({ u: -210, v: 52, vel: 52, frenos: { temp: 150, marcha: 'corta', cap: 90e3 }, plan: [marca({ t: 3 }, 'retiene'), { cuando: { u: 60 }, haz: 'para', u: 158, b: 1.6, suceso: 'frena' }] }), C({ u: 172, v: 0, parado: true, luz: 'emerg' }), D({ u: 180, v: 0, parado: true }), A({ nombre: 'A', u: -160, carril: 2, v: 92, vel: 92 })],
        textos: { inicio: 'Baja un 7 %. Antes de empezar has metido una marcha corta y vas a 50.', 'K:retiene': 'El motor sujeta el camión. Casi no tocas el freno, y sigue frío.', 'K:frena': 'Abajo hay una retención. Frenas.', 'K:para': 'Los frenos están enteros. Paras con sitio de sobra.', fin: 'Se baja en la marcha en la que subirías, o en una más corta. El freno, poco y a ratos: así tiene tiempo de enfriarse.' } },
      { n: 'Mal: larga y pie en el freno', ok: false, espera: 'choque', cola: 6,
        actores: [K({ u: -330, v: 88, vel: 88, frenos: { temp: 405, marcha: 'larga', cap: 62e3 }, plan: [{ cuando: { t: 4.5 }, haz: 'vel', v: 70, suceso: 'pisa' }, { cuando: { u: 20 }, haz: 'para', u: 158, b: 3, suceso: 'frena' }] }), C({ u: 172, v: 0, parado: true, luz: 'emerg' }), D({ u: 180, v: 0, parado: true }), A({ nombre: 'A', u: -160, carril: 2, v: 92, vel: 92 })],
        textos: { inicio: 'La misma bajada, en marcha larga. Llevas kilómetros con el pie en el freno.', 'K:humea': 'Sale humo de las ruedas. Huele a quemado.', 'K:pisa': 'Pisas más. Se calientan más.', 'K:pierdeFreno': 'Pisas a fondo y ya no frena ni la mitad.', 'K:frena': 'Abajo hay una retención.', choque: 'El pedal va hasta el suelo y el camión no para.', fin: 'El freno no se ha roto: se ha quemado. Con marcha corta lo habría hecho el motor.' } } ] },
  { id: 'ME-04', cuestaEn: false, grupo: 'malestado', corto: 'El carril de frenado', titulo: 'Sin frenos: el carril de frenado de emergencia', via: { ...FRENADO }, yo: 'K', dur: 34, lado: 'T',
    norma: 'Señal S-16 y marca M-7.11 (anexo I del RGC); RGC arts. 109 y 130', fuente: 'Norma',
    variantes: [
      { n: 'Bien: entra recto', ok: true, cola: 5,
        actores: [K({ u: -250, v: 82, vel: 120, exceso: true, atento: false, frenos: { ...FRITO }, v16: 'K:paraGrava', plan: [emerg({ t: 1.2 }, 'avisa2'), { cuando: { u: -88 }, haz: 'carril', a: 'frenado', cede: false, dur: 3.2, suceso: 'decide' }, marca({ tras: 'K:paraGrava' }, 'hundido')] }), A({ nombre: 'A', u: -190, carril: 2, v: 92, vel: 92 }), C({ u: -60, v: 92, vel: 92 })],
        textos: { inicio: 'Bajas un puerto y los frenos están quemados. Vas a 85 y cada vez corres más.', 'K:avisa2': 'Luces de emergencia y claxon. Esa señal es lo que necesitas.', 'K:decide': 'Entras en el carril de frenado sin dudar.', 'K:entraGrava': 'Volante recto y bien sujeto. La grava hace el resto.', 'K:paraGrava': 'Parado. El camión está hundido, pero entero.', fin: 'Está para esto. De ahí te saca una grúa: no intentes salir por tu cuenta. Llama al 112.' } },
      { n: 'Mal: entra tarde y torcido', ok: false, espera: 'K:seSale', cola: 6,
        actores: [K({ u: -250, v: 82, vel: 120, exceso: true, atento: false, frenos: { ...FRITO }, plan: [emerg({ t: 1.2 }, 'avisa2'), { cuando: { u: -20 }, haz: 'carril', a: 'frenado', orilla: 1.55, cede: false, dur: 2.2, suceso: 'decide' }, marca({ u: 158 }, 'seSale')] }), A({ nombre: 'A', u: -190, carril: 2, v: 92, vel: 92 }), C({ u: -60, v: 92, vel: 92 })],
        textos: { inicio: 'La misma bajada, sin frenos. Ves la señal del carril de frenado.', 'K:avisa2': '«A ver si lo paro yo.» Y dejas pasar metros.', 'K:decide': 'Te decides cuando el carril ya se acaba.', 'K:entraGrava': 'Solo pisas la grava con las ruedas de un lado.', 'K:seSale': 'No te frena bastante y llegas al final con mucha velocidad.', fin: 'Se entra pronto, recto y por el centro. Medio camión fuera es media frenada.' } } ] },
  { id: 'ME-05', cuestaEn: false, grupo: 'malestado', corto: 'No se atreve', titulo: 'Ve el carril de frenado y no se atreve', via: { ...FRENADO, sinPlantas: [[-110, 330, -34, -10]] }, yo: 'K', dur: 36, lado: 'T',
    norma: 'Señal S-16 y marca M-7.11 (anexo I del RGC); RGC arts. 45 y 109', fuente: 'Norma',
    variantes: [
      { n: 'Bien: entra', ok: true, cola: 5,
        actores: [K({ u: -210, v: 82, vel: 140, exceso: true, atento: false, frenos: { ...FRITO }, plan: [emerg({ t: 1 }, 'avisa2'), { cuando: { u: -88 }, haz: 'carril', a: 'frenado', cede: false, dur: 3.2, suceso: 'decide' }, marca({ tras: 'K:paraGrava' }, 'hundido')] }), C({ u: 286, v: 0, parado: true, luz: 'emerg' }), D({ u: 294, v: 0, parado: true }), B({ nombre: 'B', carril: 2, u: 290, v: 0, parado: true, luz: 'emerg' })],
        textos: { inicio: 'Bajas sin frenos. Abajo hay una retención y todavía no la ves.', 'K:avisa2': 'Ves la señal del carril de frenado. «Se me va a romper el camión.»', 'K:decide': 'Entras. Un camión se arregla.', 'K:entraGrava': 'La grava te sujeta.', 'K:paraGrava': 'Nadie se ha hecho daño.', fin: 'Si dudas, entra. Perder la carga o el camión no es nada al lado de lo que había abajo.' } },
      { n: 'Mal: pasa de largo', ok: false, espera: 'choque', cola: 6,
        actores: [K({ u: -210, v: 82, vel: 140, exceso: true, atento: false, frenos: { ...FRITO }, plan: [emerg({ t: 1 }, 'avisa2'), marca({ u: -70 }, 'duda'), marca({ u: 60 }, 'yaNo')] }), C({ u: 286, v: 0, parado: true, luz: 'emerg' }), D({ u: 294, v: 0, parado: true }), B({ nombre: 'B', carril: 2, u: 290, v: 0, parado: true, luz: 'emerg' })],
        textos: { inicio: 'Bajas sin frenos. Abajo hay una retención y todavía no la ves.', 'K:avisa2': 'Ves la señal del carril de frenado. «Se me va a romper el camión.»', 'K:duda': '«Aguanto. Abajo se pone llano.»', 'K:yaNo': 'Ya lo has pasado. No hay otro, y vas a más de 100.', choque: 'Abajo había una cola parada.', fin: 'Cada segundo sin frenos vas más deprisa. El sitio para parar era aquel, y era gratis.' } } ] },
  { id: 'ME-06', cuestaEn: false, grupo: 'malestado', corto: 'Parado en la grava', titulo: 'Una foto en el carril de frenado', via: { ...FRENADO }, yo: 'A', dur: 34, lado: 'T',
    norma: 'Marca M-7.11 (anexo I del RGC) y arts. 90 y 91', fuente: 'Norma',
    variantes: [
      { n: 'Bien: se para en otro sitio', ok: true, cola: 5,
        actores: [A({ u: -130, v: 82, vel: 82, plan: [marca({ t: 1.6 }, 'loPiensa')] }), K({ u: -330, v: 82, vel: 120, exceso: true, atento: false, frenos: { ...FRITO }, v16: 'K:paraGrava', plan: [emerg({ t: 1.2 }, 'avisa2'), { cuando: { u: -88 }, haz: 'carril', a: 'frenado', cede: false, dur: 3.2, suceso: 'decide' }, marca({ tras: 'K:paraGrava' }, 'hundido')] })],
        textos: { inicio: 'Unas vistas preciosas, y a la derecha hay un hueco enorme y vacío.', 'A:loPiensa': 'Pero el suelo es un damero rojo y blanco: ahí no se para nadie. Sigues.', 'K:decide': 'Detrás venía un camión sin frenos.', 'K:entraGrava': 'El carril estaba libre.', 'K:paraGrava': 'Y le ha salvado la vida.', fin: 'Ese hueco siempre está esperando a alguien. Para la foto, un área de descanso o un mirador.' } },
      { n: 'Mal: se para «un minuto»', ok: false, espera: 'choque', cola: 6,
        actores: [A({ u: 86, carril: 'frenado', parado: true, luz: 'emerg', sinConductor: true }), K({ u: -330, v: 82, vel: 120, exceso: true, atento: false, reac: 0.5, frenos: { ...FRITO }, plan: [emerg({ t: 1.2 }, 'avisa2'), { cuando: { u: -88 }, haz: 'carril', a: 'frenado', cede: false, dur: 3.2, suceso: 'decide' }, marca({ tras: 'K:paraGrava' }, 'hundido')] })],
        gente: [{ t: 0, camino: [[77.6, 18.2], [78, 18.8]], vel: 1, modelo: 'movil', color: 0xc9772b }],
        textos: { inicio: 'Has parado en el carril de frenado para hacer una foto. «Es un minuto.»', 'K:avisa2': 'Arriba, un camión se ha quedado sin frenos.', 'K:decide': 'Solo tiene un sitio adonde ir: el tuyo.', 'K:entraGrava': 'No puede frenar ni esquivarte.', choque: 'Tu coche estaba en medio.', fin: 'Con las luces de emergencia puestas también está prohibido. Aquí no se para ni para descansar ni para llamar.' } } ] },
  { id: 'ME-07', cuestaEn: false, grupo: 'malestado', corto: 'Autobús en la grava', titulo: 'Un autobús lleno se queda sin frenos', via: { ...FRENADO }, yo: 'K', dur: 40, lado: 'T',
    norma: 'Señal S-16 y marca M-7.11 (anexo I del RGC); RGC arts. 117 y 130.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: todos sentados y con cinturón', ok: true, cola: 12,
        actores: [BUS({ plan: [emerg({ t: 1.2 }, 'avisa2'), { cuando: { u: -88 }, haz: 'carril', a: 'frenado', cede: false, dur: 3.2, suceso: 'decide' }, marca({ tras: 'K:paraGrava' }, 'hundido')] }), A({ nombre: 'A', u: -196, carril: 2, v: 92, vel: 92 })],
        gente: [0, 1, 2, 3].map(i => ({ tras: 'K:paraGrava', mas: 2.6 + i * 1.5, camino: [[164.5, 24.6], [162, 28 + i * 0.5], [146 - i * 1.6, 33 + (i % 2) * 1.3]], vel: 6, modelo: 'adulto' + (i + 1), chaleco: i === 0 })),
        textos: { inicio: 'Bajas un puerto con el autobús lleno. El freno ya no responde.', 'K:avisa2': 'Por el micrófono: «Cinturones. Agarraos.» Luces de emergencia.', 'K:decide': 'Entras en el carril de frenado, recto.', 'K:entraGrava': 'El tirón es fuerte. Con el cinturón, nadie sale despedido.', 'K:paraGrava': 'Parado. Bajan por la derecha y se alejan de la autovía.', fin: 'La grava para el autobús, pero no a quien va de pie. El cinturón, desde que se sale: en una emergencia no da tiempo.' } },
      { n: 'Mal: bajan y vuelven a la autovía', ok: false, espera: 'A:clava', cola: 5,
        actores: [BUS({ plan: [emerg({ t: 1.2 }, 'avisa2'), { cuando: { u: -88 }, haz: 'carril', a: 'frenado', cede: false, dur: 3.2, suceso: 'decide' }, marca({ tras: 'K:paraGrava' }, 'hundido')] }), A({ nombre: 'A', u: -540, v: 100, vel: 100, atento: false, plan: [{ cuando: { cerca: ['P', 66] }, haz: 'frena', dec: 7, hasta: 12, suceso: 'clava' }] }), { id: 'P', nombre: 'Pasajero', tipo: 'peaton', color: GRIS, camino: [[150, 17.5], [144.5, 12.6], [141.5, 10.6], [138, 9.3], [134, 8.8], [128, 8.7]], vel: 7, cuando: { tras: 'K:paraGrava', mas: 1 } }],
        textos: { inicio: 'La misma bajada. El autobús entra en la grava.', 'K:avisa2': 'El conductor avisa por el micrófono.', 'K:entraGrava': 'La grava lo sujeta.', 'K:paraGrava': 'Se ha parado. Un pasajero sale a buscar cobertura.', 'A:clava': 'Anda por el carril. A tiene que clavar los frenos.', fin: 'Lo peor puede venir después. Se baja por el lado contrario al tráfico y se espera lejos, todos juntos.' } } ] },
  { id: 'ME-08', cuestaEn: false, grupo: 'malestado', corto: 'Caravana cuesta abajo', titulo: 'Bajar un puerto con la caravana', via: { ...PUERTO }, yo: 'A', dur: 40, lado: 'T',
    norma: 'RGC arts. 45 y 46.1; señal P-16a', fuente: 'Norma; consejo habitual de conducción',
    variantes: [
      { n: 'Bien: marcha corta y a 65', ok: true, cola: 4,
        actores: [CARA({ u: -210, v: 65, vel: 65, frenos: { temp: 130, marcha: 'corta' }, plan: [marca({ t: 3 }, 'retiene'), { cuando: { u: 70 }, haz: 'para', u: 164, b: 2.2, suceso: 'frena' }] }), C({ u: 176, v: 0, parado: true, luz: 'emerg' }), B({ u: -190, carril: 2, v: 98, vel: 98 })],
        textos: { inicio: 'Bajas un puerto con la caravana. Has metido tercera arriba del todo.', 'A:retiene': 'El motor aguanta el coche y la caravana. Los frenos, fríos.', 'A:frena': 'Retención abajo. Ahora sí, freno.', 'A:para': 'Paras a la primera.', fin: 'La caravana pesa como otro coche y te empuja. Marcha corta y menos velocidad: el freno, para cuando haga falta.' } },
      { n: 'Mal: en punto muerto', ok: false, espera: 'choque', cola: 6,
        actores: [CARA({ u: -330, v: 84, vel: 84, frenos: { temp: 385, marcha: 'punto', cap: 4.6e3 }, plan: [marca({ t: 2 }, 'punto2'), { cuando: { u: 74 }, haz: 'frena', dec: 8, suceso: 'frena' }] }), C({ u: 176, v: 0, parado: true, luz: 'emerg' }), B({ u: -190, carril: 2, v: 98, vel: 98 })],
        textos: { inicio: 'La misma bajada, en punto muerto. «Así gasto menos.»', 'A:punto2': 'Sin marcha, todo lo aguanta el freno. Vas con el pie puesto.', 'A:frena': 'Retención abajo. Frenas a fondo.', 'A:pierdeFreno': 'El pedal se pone blando y huele a quemado.', choque: 'Y el coche no para.', fin: 'En punto muerto el motor no sujeta nada. Y tampoco ahorra: un coche moderno, con marcha y sin acelerar, casi no gasta.' } } ] },
  { id: 'ME-09', grupo: 'malestado', ambiente: 'lluvia', corto: 'Ruedas gastadas', titulo: 'Ruedas gastadas en mojado', via: { ...AUTOVIA, firme: 'mojado', vista: 170 }, yo: 'A', dur: 20, lado: 'T', charco: { u0: -22, u1: 14, carril: 1 },
    norma: 'Reglamento General de Vehículos, art. 12.5 y anexo VII (1,6 mm); RGC arts. 45 y 46.1', fuente: 'Norma. Los metros de frenada son orientativos',
    variantes: [
      { n: 'Bien: 7 mm de dibujo', ok: true, cola: 4,
        actores: [A({ u: -150, v: 88, vel: 88, atento: false, dibujo: 7, plan: [{ cuando: { u: -32 }, haz: 'frena', dec: 9, suceso: 'clava' }] }), C({ u: 46, v: 0, parado: true, luz: 'emerg' }), D({ u: 53, v: 0, parado: true }), B({ nombre: 'B', carril: 2, u: 40, v: 0, parado: true, luz: 'emerg' })],
        textos: { inicio: 'Llueve y vas a 88. Tus neumáticos tienen buen dibujo.', 'A:clava': 'Coches parados. Frenas a fondo sobre el agua.', 'A:para': 'El dibujo aparta el agua y la goma toca el suelo. Paras.', fin: 'Los canales del neumático están para sacar el agua. Míralos: con una moneda se ve en un momento.' } },
      { n: 'Mal: 1 mm de dibujo', ok: false, espera: 'choque', cola: 6,
        actores: [A({ u: -150, v: 88, vel: 88, atento: false, dibujo: 1, goma: 0.6, plan: [{ cuando: { u: -32 }, haz: 'frena', dec: 9, suceso: 'clava' }] }), C({ u: 46, v: 0, parado: true, luz: 'emerg' }), D({ u: 53, v: 0, parado: true }), B({ nombre: 'B', carril: 2, u: 40, v: 0, parado: true, luz: 'emerg' })],
        textos: { inicio: 'Misma lluvia y misma velocidad. A tus neumáticos les queda 1 milímetro.', 'A:clava': 'Frenas en el mismo sitio.', choque: 'El agua no tiene por dónde salir. El coche patina encima.', fin: 'En seco casi no lo notas. En mojado se va todo: por debajo de 1,6 milímetros no puedes circular.' } } ] },
  { id: 'ME-10', grupo: 'malestado', corto: 'Una rueda floja', titulo: 'El volante vibra: una rueda floja', via: { ...AUTOVIA, vista: 200 }, yo: 'A', dur: 24, lado: 'T',
    norma: 'RGC arts. 18.1, 46.1 y 130; señal V-16 (RGV, anexo XI)', fuente: 'Norma y prudencia',
    variantes: [
      { n: 'Bien: afloja y sale al arcén', ok: true, cola: 6,
        actores: [A({ u: -150, v: 98, vel: 98, v16: 'A:para', floja: { eje: 0, lado: -1, desde: 1 }, plan: [marca({ t: 1.8 }, 'vibra'), { cuando: { t: 3.4 }, haz: 'vel', v: 62, suceso: 'afloja' }, { cuando: { t: 6.4 }, haz: 'carril', a: 'arcen', orilla: 0.5, dur: 3.4, suceso: 'arcen' }, { haz: 'para', ya: true, dec: 1.8 }, { haz: 'luces', que: 'emerg' }] }), B({ u: -200, carril: 2, v: 108, vel: 108 }), C({ u: -215, v: 92, vel: 92 })],
        textos: { inicio: 'Ayer cambiaste una rueda. Vas por la autovía.', 'A:vibra': 'El volante vibra y suena un golpeteo que va con la velocidad.', 'A:afloja': 'Levantas el pie, sin frenazos ni volantazos.', 'A:arcen': 'Avisas y sales al arcén.', 'A:para': 'Emergencias y baliza V-16. Sales por la derecha y pides ayuda.', fin: 'Tras cambiar una rueda, aprieta las tuercas en cruz y vuelve a comprobarlas a los pocos kilómetros.' } },
      { n: 'Mal: sigue «hasta casa»', ok: false, espera: 'B:frenazo', cola: 5,
        actores: [A({ u: -150, v: 98, vel: 98, atento: false, floja: { eje: 0, lado: -1, desde: 1, suelta: 'A:sale', camino: [[0, 1.3, 7.0], [0.8, 22, 6.2], [1.7, 42, 5.0], [2.7, 60, 4.1], [3.7, 74, 3.2], [4.6, 82, 2.4], [5.4, 86, 1.9]] }, plan: [marca({ t: 1.8 }, 'vibra'), marca({ t: 6 }, 'sale'), emerg({ tras: 'A:sale', mas: 0.9 }), { haz: 'carril', a: 'arcen', orilla: 0.5, int: false, cede: false, dur: 3, sigue: true }, { haz: 'para', ya: true, dec: 3.6 }] }), B({ u: -178, carril: 2, v: 108, vel: 106, plan: [{ cuando: { tras: 'A:sale', mas: 0.9 }, haz: 'frena', dec: 7, hasta: 20, suceso: 'clava' }] }), C({ u: -235, v: 92, vel: 92 })],
        textos: { inicio: 'Ayer cambiaste una rueda. Vas por la autovía.', 'A:vibra': 'El volante vibra. «Será el asfalto.» Sigues a 98.', 'A:sale': 'La rueda se suelta.', 'B:clava': 'Cruza por delante de B, que clava los frenos.', 'A:para': 'Paras arrastrando el buje por el suelo.', fin: 'Una vibración nueva es un aviso. La rueda pesa 20 kilos y sale rodando a la velocidad del coche.' } } ] },
  { id: 'ME-11', grupo: 'malestado', corto: 'El colchón que vuela', titulo: 'Baca mal atada en la autovía', via: { ...AUTOVIA, vista: 190 }, yo: 'B', dur: 20, lado: 'T',
    norma: 'RGC arts. 14.1, 54.1 y 130.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: cuatro cinchas y a 90', ok: true, cola: 4,
        actores: [A({ nombre: 'A', u: -100, v: 90, vel: 90, carga: [COLCHON({ atada: true })], plan: [marca({ t: 3 }, 'aire')] }), B({ nombre: 'B (tú)', u: -146, v: 92, vel: 86, atento: false, plan: [marca({ t: 7 }, 'guarda')] }), C({ u: -170, carril: 2, v: 104, vel: 104 }), D({ u: -240, v: 90, vel: 88 })],
        textos: { inicio: 'El de delante lleva un colchón en la baca.', 'A:aire': 'Va atado por delante y por detrás. El aire empuja, pero no se levanta.', 'B:guarda': 'Aun así, tú le dejas más distancia.', fin: 'Lo ancho y ligero es lo peor en una baca: el aire lo levanta como un ala. Atado delante, detrás y despacio.' } },
      { n: 'Mal: dos pulpos y a 115', ok: false, espera: 'C:frenazo', cola: 5,
        actores: [A({ nombre: 'A', u: -100, v: 114, vel: 114, atento: false, carga: [COLCHON({ lat: 0.5, gira: 0.7, vuela: { t: 3, vz: 3.6, aire: 0.05 } })], plan: [marca({ tras: 'A:cargaCae', mas: 2.5 }, 'niSeEntera')] }), B({ nombre: 'B (tú)', u: -152, v: 112, vel: 112, distancia: 1.2, plan: [{ cuando: { tras: 'A:cargaSuelta', mas: 0.9 }, haz: 'carril', a: 2, cede: false, int: false, dur: 1.7, suceso: 'esquiva', sigue: true }, { haz: 'vel', v: 75 }] }), C({ u: -186, carril: 2, v: 120, vel: 120, reac: 0.5 }), D({ u: -330, v: 88, vel: 80, plan: [{ cuando: { u: -90 }, haz: 'carril', a: 2 }] })],
        textos: { inicio: 'El de delante va a 114 con un colchón en la baca, cogido con dos pulpos.', 'A:cargaSuelta': 'El aire se mete por debajo y lo levanta.', 'B:esquiva': 'Te cae delante. Te vas al otro carril.', 'C:frenazo': 'Por ese carril venía C, que clava los frenos.', fin: 'Quien lleva la carga ni se ha enterado. Detrás casi hay dos accidentes. Los pulpos no son para una baca.' } } ] },
  { id: 'ME-12', grupo: 'malestado', corto: 'Luces tapadas', titulo: 'Las bicis tapan las luces y la matrícula', ambiente: 'atardecer', via: { ...CONV, vista: 180, faros: true }, yo: 'B', dur: 18, lado: 'T',
    norma: 'RGC arts. 14.1.d, 15.5 y 15.6; señal V-20 (RGV, anexo XI)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: portabicis con luces y matrícula', ok: true, cola: 4,
        actores: [A({ nombre: 'A', u: -70, v: 72, vel: 72, portabicis: { n: 2, placa: true, tapa: true }, plan: [marca({ t: 2 }, 'seVe'), { cuando: { t: 4.4 }, haz: 'para', ya: true, dec: 3.6, suceso: 'frena' }] }), B({ nombre: 'B (tú)', u: -106, v: 73, vel: 72, atento: false, plan: [{ cuando: { tras: 'A:frena', mas: 0.9 }, haz: 'para', ya: true, dec: 4, suceso: 'reacciona' }] }), C({ sentido: -1, u: 160, v: 80, vel: 80 })],
        textos: { inicio: 'El de delante lleva dos bicis atrás.', 'A:seVe': 'La barra del portabicis repite la matrícula y todas las luces.', 'A:frena': 'Frena. Lo ves en el mismo momento.', 'B:reacciona': 'Levantas el pie y frenas detrás, con sitio.', fin: 'Si las bicis tapan las luces o la matrícula, se repiten detrás. Y lo que sobresale lleva su señal V-20.' } },
      { n: 'Mal: sin luces ni matrícula', ok: false, espera: 'choque', cola: 5,
        actores: [A({ nombre: 'A', u: -70, v: 72, vel: 72, portabicis: { n: 2, tapa: true }, plan: [marca({ t: 2 }, 'noSeVe'), { cuando: { t: 4.4 }, haz: 'para', ya: true, dec: 3.6, suceso: 'frena' }] }), B({ nombre: 'B (tú)', u: -106, v: 73, vel: 72, atento: false, plan: [{ cuando: { tras: 'A:frena', mas: 3.1 }, haz: 'frena', dec: 6.6, suceso: 'reacciona' }] }), C({ sentido: -1, u: 160, v: 80, vel: 80 })],
        textos: { inicio: 'El de delante lleva dos bicis atrás.', 'A:noSeVe': 'Tapan las luces y la matrícula. No sabes si frena o si va a girar.', 'A:frena': 'Está frenando y no te lo dice nadie.', 'B:reacciona': 'Te das cuenta cuando ya lo tienes encima.', choque: 'Tarde.', fin: 'La carga no puede tapar ni las luces ni la matrícula. Mira tu coche desde atrás antes de salir.' } } ] },
  { id: 'ME-13', grupo: 'malestado', corto: 'Amortiguadores gastados', titulo: 'Un bache y el coche no para de botar', via: { ...CONV, vista: 150 }, yo: 'A', dur: 18, lado: 'T', detalles: [{ que: 'bache', u: -46, der: 2.6 }, { que: 'bache', u: -43, der: 1.1 }],
    norma: 'Reglamento General de Vehículos, art. 12.7 (suspensión); RGC art. 46.1', fuente: 'Norma. Los metros de frenada son orientativos',
    variantes: [
      { n: 'Bien: amortiguadores nuevos', ok: true, cola: 4,
        actores: [A({ u: -130, v: 78, vel: 78, atento: false, bota: { tras: 'A:bache', amp: 0.07, dura: 0.8 }, plan: [marca({ u: -46 }, 'bache'), { cuando: { u: -30 }, haz: 'frena', dec: 9, suceso: 'clava' }] }), C({ u: 13.5, v: 0, parado: true, luz: 'der' }), B({ sentido: -1, u: 120, v: 70, vel: 70 })],
        textos: { inicio: 'Vas a 78. Hay un bache antes de un coche parado.', 'A:bache': 'El coche baja, sube y se queda quieto.', 'A:clava': 'Frenas con las cuatro ruedas pegadas al suelo.', 'A:para': 'Paras.', fin: 'El amortiguador no está para ir cómodo: está para que la rueda no se separe del suelo.' } },
      { n: 'Mal: amortiguadores gastados', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -130, v: 78, vel: 78, atento: false, goma: 0.8, bota: { tras: 'A:bache', amp: 0.13, dura: 9 }, plan: [marca({ u: -46 }, 'bache'), { cuando: { u: -30 }, haz: 'frena', dec: 9, suceso: 'clava' }] }), C({ u: 13.5, v: 0, parado: true, luz: 'der' }), B({ sentido: -1, u: 120, v: 70, vel: 70 })],
        textos: { inicio: 'La misma carretera y la misma velocidad.', 'A:bache': 'El coche bota, y sigue botando.', 'A:clava': 'Frenas. Cuando la rueda va por el aire, no frena.', choque: 'Te han faltado unos metros.', fin: 'Si al pasar un bache el coche sigue botando, toca taller. También alargan la frenada y cansan los neumáticos.' } } ] },
];
