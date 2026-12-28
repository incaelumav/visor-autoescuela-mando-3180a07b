// escenas_permisos.js — grupo «Por permiso» (PE-01 a PE-64): escenas propias de cada permiso (AM, A, B con remolque, C, C con remolque y D).
// Solo las que faltaban: las que ya había en otros grupos (dos ruedas, remolques, largos, mal estado…) se etiquetan solas en permisos.js (propiaDe).
// permiso: a cuál pertenece. Con otro permiso elegido se ven tal cual, con su vehículo.
// Normas leídas en el texto vigente del Reglamento General de Circulación (BOE-A-2003-23514). La técnica (frenar, esquivar, corregir el vaivén) no está en
// ningún artículo: son consejos, y la fuente va en «fuente». Fuentes y dudas: Autoescuela\CASOS_por_permiso.md.
// Velocidades, tiempos y desvíos ORIENTATIVOS.  PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3;
const de = (tipo, nombre) => x => ({ id: 'A', nombre, tipo, color: AZUL, ...x });
const ciclo = de('ciclomotor', 'A (tú, en ciclomotor)'), motoA = de('moto', 'A (tú)'), remo = de('turismo_remolque', 'A (tú)');
const rigido = de('rigido', 'A (tú, en el camión)'), artic = de('camion', 'A (tú, en el camión)'), bus = de('bus', 'A (tú, en el autobús)');
const otro = (id, nombre, tipo, color) => x => ({ id, nombre, tipo, color, ...x });
const B = otro('B', 'B', 'turismo', ROJO), C = otro('C', 'C', 'turismo', VERDE);
const K = otro('K', 'Ciclista', 'ciclista', NARANJA), P = otro('P', 'Peatón', 'peaton', NARANJA);
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const FN = 'Norma', FC = 'Norma y consejo', FM = 'Consejo: guía de motos de la DGT', FF = 'Física (ilustrativo)';

// ---------- AM: ciclomotor ----------
const AM1 = { clase: 'convencional', vmax: 90, arcen: 2, vista: 150, encuadre: 34 };
const AM2 = { clase: 'calle', vmax: 50, vista: 80, encuadre: 22, bici: { lado: 1, ancho: 1.8 } };
const AM3 = { clase: 'convencional', vmax: 90, arcen: 2, vista: 130, encuadre: 34, deceleracion: { u0: -20, u1: 40, cuna: 40, ramal: 90 }, senales: [{ tipo: 'S-1a', u: 14, s: 1 }] };
const T4 = { forma: 'T', falta: ESTE, carriles: 1, senal: ['', '', 'ceda', ''], rc: 8 };
const gira4 = pasos => ({ libre: { brazo: SUR, a: 58, carril: 0, sentido: 'llega', pasos } });

// ---------- D: autobús ----------
const CALLE_BUS = { clase: 'calle', vmax: 50, vista: 90, encuadre: 24, bus: { u0: -14, u1: 8, cuna: 12 } };

export const GRUPOS_PERMISOS = [{ id: 'permisos', nombre: 'Por permiso' }];
export const ESCENAS_PERMISOS = [
  // ===== AM =====
  {
    id: 'PE-01', permiso: 'AM', grupo: 'permisos', corto: 'Ciclomotor por el arcén', titulo: 'En ciclomotor por carretera: ¿carril o arcén?', yo: 'A', dur: 18, via: { ...AM1 },
    norma: 'RGC arts. 36.1, 48.1.e y 85.4', fuente: FN,
    variantes: [
      { n: 'Bien: por el arcén', ok: true, cola: 4,
        actores: [ciclo({ u: -110, carril: 'arcen', v: 45, vel: 45, plan: [marca({ t: 1.8 }, 'arcen')] }), B({ u: -205, v: 80, vel: 80, plan: [{ haz: 'adelanta', a: 'A', vel: 70, lateral: 1.8 }] })],
        textos: { inicio: 'Vas en ciclomotor por una carretera de 90. Tú, como mucho, a 45.', 'A:arcen': 'Aquí el arcén es ancho y está limpio: vas por él.', 'B:pasa': 'B te pasa con sitio de sobra, a metro y medio o más.', fin: 'Si el arcén se puede usar y cabes, el ciclomotor va por el arcén. Si no, por la parte de la calzada que necesite.' } },
      { n: 'Mal: por el centro del carril', ok: false, espera: 'B:frenazo', cola: 4,
        actores: [ciclo({ u: -80, carril: 1, v: 45, vel: 45, plan: [marca({ t: 1.4 }, 'centro')] }), B({ u: -160, v: 90, vel: 90, distancia: 0.6, alcance: 36, reac: 1.2, plan: [] })],
        textos: { inicio: 'Vas en ciclomotor por una carretera de 90. Tú, como mucho, a 45.', 'A:centro': 'Vas por medio del carril, con el arcén libre al lado.', 'B:frenazo': 'B llega al doble de velocidad y tiene que clavar los frenos.', choque: 'Te da por detrás.', fin: 'Un ciclomotor va a la mitad que los coches. Con arcén bueno, ese es tu sitio.' } },
    ],
  },
  {
    id: 'PE-02', permiso: 'AM', grupo: 'permisos', corto: 'Carril bici en ciclomotor', titulo: 'El carril bici no es para el ciclomotor', yo: 'A', dur: 16, via: { ...AM2 },
    norma: 'Ley de Tráfico (RDL 6/2015), anexo I, puntos 74 y 75', fuente: FN,
    variantes: [
      { n: 'Bien: por la calzada', ok: true, cola: 3,
        actores: [ciclo({ u: -62, v: 34, vel: 34, distancia: 1.6, plan: [marca({ t: 1.6 }, 'calzada'), marca({ u: 4 }, 'pasa2')] }), K({ carril: 'bici', u: -34, v: 16, vel: 16 }), B({ u: -28, v: 34, vel: 34 })],
        textos: { inicio: 'Calle con carril bici a la derecha. Tú vas en ciclomotor.', 'A:calzada': 'Vas por la calzada, detrás de B y con distancia. Eres un vehículo de motor.', 'A:pasa2': 'La bici, por su carril. Cada uno por su sitio.', fin: 'El carril bici es para bicis. Un ciclomotor solo puede entrar si una señal lo autoriza.' } },
      { n: 'Mal: ataja por el carril bici', ok: false, espera: 'choque', cola: 4,
        actores: [ciclo({ u: -62, v: 30, vel: 28, atento: false, plan: [{ cuando: { t: 0.8 }, haz: 'carril', a: 'bici', avisa: 0.8, cede: false, dur: 2.2, suceso: 'mete' }] }), K({ carril: 'bici', u: -34, v: 16, vel: 16 }), B({ u: -28, v: 34, vel: 34 })],
        textos: { inicio: 'Calle con carril bici a la derecha. Tú vas en ciclomotor.', 'A:mete': 'Te metes en el carril bici para adelantar a los coches.', choque: 'Vas mucho más deprisa que la bici y no hay ancho para los dos: la golpeas.', fin: 'Un ciclomotor pesa y corre mucho más que una bici. Por la calzada, siempre.' } },
    ],
  },
  {
    id: 'PE-03', permiso: 'AM', grupo: 'permisos', corto: 'Ciclomotor y autovía', titulo: 'El ramal lleva a la autovía: en ciclomotor no se entra', yo: 'A', dur: 20, via: { ...AM3 },
    norma: 'RGC arts. 38.1 y 36.1', fuente: FN,
    variantes: [
      { n: 'Bien: sigue por la carretera', ok: true, cola: 4,
        actores: [ciclo({ u: -96, carril: 'arcen', v: 45, vel: 45, plan: [marca({ t: 1.6 }, 'lee'), { cuando: { u: -74 }, haz: 'carril', a: 1, dur: 2.4, sigue: true, suceso: 'recto' }, { cuando: { u: 46 }, haz: 'carril', a: 'arcen', cede: false, dur: 2, suceso: 'vuelve' }] }), C({ sentido: -1, u: 120, v: 80, vel: 80 })],
        textos: { inicio: 'Vas en ciclomotor. Más adelante, un ramal a la derecha sube a la autovía.', 'A:lee': 'Ves la señal de autovía. Por ahí no puedes ir.', 'A:recto': 'Miras atrás y pasas recto por delante del ramal.', 'A:vuelve': 'Pasado el ramal, otra vez al arcén.', fin: 'Los ciclomotores tienen prohibidas las autovías y las autopistas, también el arcén. Busca la carretera de siempre.' } },
      { n: 'Mal: toma el ramal', ok: false, muestra: 'A:ramal', cola: 3,
        actores: [ciclo({ u: -96, carril: 'arcen', v: 45, vel: 45, plan: [marca({ t: 1.6 }, 'lee'), { cuando: { u: -46 }, haz: 'carril', a: 'decel', avisa: 1.5, cede: false, dur: 3, suceso: 'ramal' }, marca({ u: 52 }, 'dentro')] }), C({ sentido: -1, u: 120, v: 80, vel: 80 })],
        textos: { inicio: 'Vas en ciclomotor. Más adelante, un ramal a la derecha sube a la autovía.', 'A:lee': '«Por la autovía son cinco minutos.»', 'A:ramal': 'Tomas el ramal.', 'A:dentro': 'Vas a salir a 45 donde los demás van a 120.', fin: 'Está prohibido y es de lo más peligroso: nadie espera un vehículo a 45. Con el permiso AM, ni un tramo corto.' } },
    ],
  },
  {
    id: 'PE-04', permiso: 'AM', grupo: 'permisos', corto: 'Izquierda en ciclomotor', titulo: 'Ciclomotor en carretera: el giro a la izquierda empieza en la derecha', yo: 'A', dur: 26, urbana: false, cruce: { ...T4 },
    norma: 'RGC art. 76.2', fuente: FN,
    variantes: [
      { n: 'Bien: se para a la derecha y espera', ok: true,
        actores: [ciclo({ v0: 38, ruta: gira4([{ m: 8, v: 38, int: 'der' }, { m: 18, v: 38, ab: 3.9, int: 'der' }, { m: 15, v: 12, suceso: 'aparta' }, { m: 4.5, v: 10, giro: 90, int: 'izq', pausa: 1.4, mira: true, suceso: 'cruza' }, { m: 30, v: 25 }]) }), B({ ruta: { entra: SUR }, dLin: 88, v0: 58, vel: { llega: 58, cruza: 58, sale: 58 } }), C({ ruta: { entra: NORTE }, dLin: 78, v0: 60, vel: { llega: 60, cruza: 60, sale: 60 } })],
        textos: { inicio: 'Vas en ciclomotor por carretera y quieres ir a la izquierda. Detrás viene B y de frente, C.', 'A:aparta': 'Sin carril de giro, te apartas a la derecha, fuera de la calzada si se puede.', 'A:cruza': 'Han pasado los dos. Miras a los dos lados y cruzas de una vez.', fin: 'Fuera de poblado, bicis y ciclomotores de dos ruedas giran a la izquierda desde la derecha, parados y con todo a la vista.' } },
      { n: 'Mal: espera en medio de la carretera', ok: false, espera: 'B:frenazo', cola: 4,
        actores: [ciclo({ dLin: 30, v0: 38, ruta: { entra: SUR, gira: 'izq' }, vel: { llega: 38, linea: 14, giro: 14, sale: 30 } }), B({ ruta: { entra: SUR }, dLin: 128, v0: 78, vel: { llega: 78, cruza: 78, sale: 70 }, reac: 1.6, atento: true, veA: 34 }), C({ ruta: { entra: NORTE }, dLin: 92, v0: 60, vel: { llega: 60, cruza: 60, sale: 60 } })],
        textos: { inicio: 'Vas en ciclomotor por carretera y quieres ir a la izquierda. Detrás viene B y de frente, C.', 'A:cedeCentro': 'Te paras en el centro, como haría un coche. Con uno de cara y otro detrás.', 'B:frenazo': 'B se encuentra una luz pequeña parada en su carril y frena a fondo.', choque: 'No le da tiempo.', fin: 'Parado en el centro eres muy poca cosa. Por eso el reglamento te manda empezar el giro desde la derecha.' } },
    ],
  },
  {
    id: 'PE-05', permiso: 'AM', grupo: 'permisos', corto: 'Ciclomotor en glorieta', titulo: 'Entrar en la glorieta con 50 centímetros cúbicos', yo: 'A', dur: 22, glorieta: { carriles: 1 },
    norma: 'Señal R-1; RGC arts. 56.5, 57.1.c y 58.1', fuente: FN,
    variantes: [
      { n: 'Bien: espera un hueco de los suyos', ok: true,
        actores: [ciclo({ ruta: { entra: 3, salidas: 2 }, s0: 17.5, t0: 0.6 }), B({ ruta: { entra: 2, salidas: 2 }, s0: 32 })],
        textos: { inicio: 'Llegas a la glorieta en ciclomotor. B se acerca por tu izquierda.', 'A:cede': 'Un coche quizá saldría. Tú aceleras menos: esperas.', 'A:entra': 'B ha pasado. Entras y ocupas tu carril, sin pegarte al bordillo.', fin: 'El hueco se mide con tu vehículo, no con el de los demás. Y dentro, por el centro del carril: así te ven y no te cierran.' } },
      { n: 'Mal: entra justo y no arranca', ok: false, espera: 'choque', cola: 4,
        actores: [ciclo({ ruta: { entra: 3, salidas: 2 }, s0: 17.5, t0: 0.6, cede: false, atento: false, vel: { anillo: 13 } }), B({ ruta: { entra: 2, salidas: 2 }, s0: 34 })],
        textos: { inicio: 'Llegas a la glorieta en ciclomotor. B se acerca por tu izquierda.', 'A:seCuela': 'Crees que te da tiempo y entras. El motor no tira.', choque: 'B ya estaba dentro y te lleva por delante.', fin: 'Quien está dentro pasa primero. Y con un motor pequeño, el hueco tiene que ser más grande.' } },
    ],
  },
  // ===== A =====
  {
    id: 'PE-11', permiso: 'A', grupo: 'permisos', corto: 'Frenar en plena curva', titulo: 'Un coche parado en mitad de la curva', yo: 'A', lado: 'D', dur: 20,
    via: { clase: 'convencional', vmax: 90, vista: 120, encuadre: 30, curva: { u0: -20, u1: 90, radio: 80, lado: 'der', clot: 28, vision: 60 }, sinSenales: ['P-13a', 'P-13b'], senales: [{ tipo: 'P-13a', u: -96, s: 1 }, { tipo: 'P-13b', u: 160, s: -1 }] },
    norma: 'RGC arts. 45, 46.1.h y 54.1. La técnica es un consejo', fuente: FM,
    variantes: [
      { n: 'Bien: entra a lo que ve, endereza y frena', ok: true, cola: 3,
        actores: [motoA({ u: -120, v: 75, vel: 75, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 48, suceso: 'antes' }, { cuando: { u: 14 }, haz: 'carril', orilla: -0.7, int: false, cede: false, dur: 1.2, sigue: true, suceso: 'endereza' }, { haz: 'para', u: 49, dec: 3.2, suceso: 'frena' }] }), B({ nombre: 'Coche averiado', u: 60, parado: true, averiado: true, luz: 'emerg' })],
        textos: { inicio: 'Vas en moto y viene una curva a la derecha que no deja ver el final.', 'A:antes': 'Frenas en la recta. Entras a una velocidad con la que puedas parar en lo que ves.', 'A:endereza': 'Hay un coche parado. Primero levantas la moto.', 'A:frena': 'Y ya derecha, los dos frenos.', fin: 'Inclinado queda poco agarre para frenar. Entra despacio, y si hay que parar: levantar y frenar.' } },
      { n: 'Mal: aprieta el delantero inclinado', ok: false, espera: 'A:saleVia', cola: 5,
        actores: [motoA({ u: -120, v: 78, vel: 78, atento: false, saleVia: { u: 24, lado: 'izq' }, pierde: 'caida', plan: [marca({ t: 1 }, 'sigue'), marca({ u: 6 }, 've')] }), B({ nombre: 'Coche averiado', u: 60, parado: true, averiado: true, luz: 'emerg' })],
        textos: { inicio: 'Vas en moto y viene una curva a la derecha que no deja ver el final.', 'A:sigue': 'Entras a 78, sin aflojar.', 'A:ve': 'Aparece el coche parado y ya vas inclinado.', 'A:saleVia': 'Aprietas el freno delantero de golpe. La rueda resbala.', choque: 'Al suelo, y al carril contrario.', fin: 'La goma no puede girar y frenar a fondo a la vez. La velocidad se quita antes de la curva.' } },
    ],
  },
  {
    id: 'PE-12', permiso: 'A', grupo: 'permisos', corto: 'Esquivar en moto', titulo: 'Algo en el carril y no hay sitio para parar', yo: 'A', lado: 'D', dur: 14,
    via: { clase: 'convencional', vmax: 90, vista: 100, encuadre: 24 }, detalles: [{ que: 'bache', u: 0, der: 1.75, largo: 1.6, ancho: 1.1 }],
    norma: 'RGC arts. 17.1 y 18.1. La técnica es un consejo', fuente: 'Consejo',
    variantes: [
      { n: 'Bien: frena, suelta y esquiva', ok: true, cola: 3,
        actores: [motoA({ u: -92, v: 60, vel: 60, plan: [{ cuando: { t: 1.6 }, haz: 'frena', dec: 4, hasta: 38, suceso: 'frena' }, { haz: 'vel', v: 38, suceso: 'suelta' }, { cuando: { u: -20 }, haz: 'carril', orilla: 1.05, int: false, cede: false, dur: 1.1, suceso: 'empuja' }, { cuando: { u: 9 }, haz: 'carril', orilla: 0, int: false, cede: false, dur: 1.8, suceso: 'vuelve' }] }), C({ sentido: -1, u: 66, v: 70, vel: 70 })],
        textos: { inicio: 'Vas en moto a 60. Hay un socavón en tu carril y viene un coche de cara.', 'A:frena': 'Primero frenas todo lo que puedes, con la moto recta.', 'A:suelta': 'Sueltas los frenos.', 'A:empuja': 'Empujas el puño derecho y miras al hueco: la moto se tumba a la derecha y pasa.', 'A:vuelve': 'Empujas el izquierdo y vuelves a tu sitio.', fin: 'O frenas o esquivas, pero no las dos cosas a la vez. Y mira al hueco, no al agujero.' } },
      { n: 'Mal: frena y gira a la vez', ok: false, espera: 'A:saleVia', cola: 4.5,
        actores: [motoA({ u: -92, v: 60, vel: 60, atento: false, saleVia: { u: -12, lado: 'der' }, pierde: 'caida', plan: [marca({ t: 1.6 }, 'mira')] }), C({ sentido: -1, u: 66, v: 70, vel: 70 })],
        textos: { inicio: 'Vas en moto a 60. Hay un socavón en tu carril y viene un coche de cara.', 'A:mira': 'Te quedas mirando el agujero.', 'A:saleVia': 'Giras y frenas a fondo a la vez: la rueda de delante se va.', choque: 'Al suelo.', fin: 'Tumbada y frenando, la moto se cae. Primero frenar recto, luego soltar y esquivar.' } },
    ],
  },
  {
    id: 'PE-13', permiso: 'A', grupo: 'permisos', corto: 'Metro y medio en moto', titulo: 'Adelantar en moto: también dejas metro y medio', yo: 'A', dur: 20, via: { clase: 'convencional', vmax: 90, vista: 150, encuadre: 32 },
    norma: 'RGC arts. 85.5, 84.1 y 85.1', fuente: FN,
    variantes: [
      { n: 'Bien: cambia de carril entero', ok: true, cola: 4,
        actores: [motoA({ u: -130, v: 82, vel: 82, plan: [{ haz: 'adelanta', a: 'B', vel: 88 }] }), otro('B', 'Furgoneta', 'furgo', BLANCO)({ u: -84, v: 60, vel: 60, plan: [{ cuando: { t: 4.6 }, haz: 'carril', orilla: -0.45, int: false, cede: false, dur: 1.2, suceso: 'mueve' }] })],
        textos: { inicio: 'Vas en moto detrás de una furgoneta que va a 60. No viene nadie.', 'A:saleAdelantar': 'Sales al otro carril, como si llevaras un coche.', 'B:mueve': 'La furgoneta se mueve un poco dentro de su carril. A ti te da igual: hay sitio.', 'A:adelantado': 'Vuelves cuando la ves entera por el retrovisor.', fin: 'Fuera de poblado, una moto deja al menos metro y medio con lo que adelanta. Que quepas no quiere decir que valga.' } },
      { n: 'Mal: pasa rozando por el mismo carril', ok: false, espera: 'choque', cola: 4.5,
        actores: [motoA({ u: -130, v: 82, vel: 82, atento: false, plan: [{ haz: 'luces', que: 'izq' }, { cuando: { t: 1.4 }, haz: 'carril', orilla: -1.68, avisa: 0.8, cede: false, dur: 1.6, suceso: 'pega' }, { haz: 'luces', que: null }] }), otro('B', 'Furgoneta', 'furgo', BLANCO)({ u: -84, v: 60, vel: 60, plan: [{ cuando: { t: 4.6 }, haz: 'carril', orilla: -0.45, int: false, cede: false, dur: 1.2, suceso: 'mueve' }] })],
        textos: { inicio: 'Vas en moto detrás de una furgoneta que va a 60. No viene nadie.', 'A:pega': 'Pasas pegado, sin salir del todo del carril.', 'B:mueve': 'La furgoneta se mueve un palmo a la izquierda.', choque: 'Un palmo era todo lo que tenías.', fin: 'El de la furgoneta no te ha visto y tampoco ha hecho nada raro. El sitio lo pones tú: metro y medio.' } },
    ],
  },
  // ===== B con remolque =====
  {
    id: 'PE-21', permiso: 'BR', grupo: 'permisos', corto: 'El remolque colea', titulo: 'El remolque empieza a balancearse', yo: 'A', dur: 18, via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 200, encuadre: 38 },
    norma: 'RGC arts. 14.1, 48.1.a y 45. Lo de corregir el vaivén es un consejo', fuente: FF,
    variantes: [
      { n: 'Bien: suelta el gas y sujeta recto', ok: true, cola: 4,
        actores: [remo({ u: -170, v: 88, vel: 88, plan: [{ cuando: { t: 1.4 }, haz: 'carril', orilla: 0.32, int: false, cede: false, dur: 1, suceso: 'mueve' }, { haz: 'carril', orilla: -0.24, int: false, cede: false, dur: 1.1 }, { haz: 'vel', v: 62, suceso: 'suelta' }, { haz: 'carril', orilla: 0.12, int: false, cede: false, dur: 1.3 }, { haz: 'carril', orilla: 0, int: false, cede: false, dur: 1.6, suceso: 'calma' }] }), B({ carril: 2, u: -260, v: 110, vel: 110 })],
        textos: { inicio: 'Vas a 88 con el remolque cargado. En autovía, con remolque, el máximo es 90.', 'A:mueve': 'Una ráfaga y el remolque empieza a colear.', 'A:suelta': 'Sueltas el gas, sin pisar el freno de golpe. Volante recto y sujeto.', 'A:calma': 'Al bajar la velocidad, el vaivén se apaga solo.', fin: 'La mejor cura es antes de salir: el peso, centrado sobre el eje y algo más delante que detrás. Y sin pasar de 90.' } },
      { n: 'Mal: deprisa, peso atrás y volantazos', ok: false, espera: 'A:saleVia', cola: 6,
        actores: [remo({ u: -190, v: 112, vel: 112, exceso: true, atento: false, saleVia: { u: 22, lado: 'der' }, plan: [{ cuando: { t: 1.2 }, haz: 'carril', orilla: 0.3, int: false, cede: false, dur: 1, suceso: 'mueve' }, { haz: 'carril', orilla: -0.5, int: false, cede: false, dur: 0.95, suceso: 'corrige' }, { haz: 'carril', orilla: 0.75, int: false, cede: false, dur: 0.95, suceso: 'crece' }, { haz: 'carril', orilla: -1, int: false, cede: false, dur: 0.95 }] }), B({ carril: 2, u: -330, v: 100, vel: 100 })],
        textos: { inicio: 'Vas a 112 con el remolque cargado atrás del todo. El máximo es 90.', 'A:mueve': 'El remolque empieza a colear.', 'A:corrige': 'Das un volantazo para corregir.', 'A:crece': 'Cada volantazo lo empeora: ahora manda el remolque.', 'A:saleVia': 'Se lleva el coche fuera.', choque: 'Fuera de la calzada.', fin: 'A más velocidad, más colea. Con el peso detrás del eje, el remolque levanta la trasera del coche y lo mueve a su gusto.' } },
    ],
  },
  {
    id: 'PE-22', permiso: 'BR', grupo: 'permisos', corto: 'Remolque en tres carriles', titulo: 'Coche con remolque en una autovía de tres carriles', yo: 'A', dur: 24, via: { clase: 'autovia', carriles: 3, vmax: 120, vista: 260, encuadre: 60 },
    norma: 'RGC arts. 31.2 y 48.1.a (redacción vigente desde el 1/10/2026)', fuente: FN,
    variantes: [
      { n: 'Bien: adelanta por el central', ok: true, cola: 5,
        actores: [remo({ u: -190, v: 88, vel: 88, plan: [{ haz: 'adelanta', a: 'T', vel: 89, por: 2, vuelve: 9 }] }), otro('T', 'Camión', 'camion', GRIS)({ u: -128, v: 60, vel: 60 }), C({ carril: 3, u: -300, v: 118, vel: 118 })],
        textos: { inicio: 'Autovía de tres carriles. Llevas remolque y entre los dos pasáis de 7 metros.', 'A:saleAdelantar': 'Para adelantar al camión usas el carril de al lado.', 'A:adelantado': 'Y vuelves al derecho cuando el remolque ha pasado entero.', fin: 'Con tres carriles o más, un conjunto de más de 7 metros va por el derecho y puede usar el siguiente. El tercero, no.' } },
      { n: 'Mal: se va al tercero', ok: false, espera: 'C:frenazo', cola: 5,
        actores: [remo({ u: -190, carril: 2, v: 89, vel: 89, atento: false, plan: [{ cuando: { t: 1.8 }, haz: 'carril', a: 3, avisa: 0.8, cede: false, dur: 3, suceso: 'tercero' }] }), otro('T', 'Camión', 'camion', GRIS)({ u: -128, v: 72, vel: 72 }), C({ carril: 3, u: -252, v: 119, vel: 119, reac: 1.5, alcance: 48 })],
        textos: { inicio: 'Autovía de tres carriles. Llevas remolque y entre los dos pasáis de 7 metros.', 'A:tercero': 'Te vas al tercer carril para ir «a tu aire».', 'C:frenazo': 'C viene a casi 120. Tú no puedes pasar de 90.', choque: 'Alcance.', fin: 'Ese carril lo tienes prohibido con un conjunto de más de 7 metros. Y a 90, ahí estorbas.' } },
    ],
  },
  // ===== C =====
  {
    id: 'PE-31', permiso: 'C', grupo: 'permisos', corto: 'Caja vacía y viento', titulo: 'Camión vacío y viento de lado', yo: 'A', dur: 15, via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 200, encuadre: 36, viento: { de: 'der', a: 4.6, zona: [-70, 600] } },
    norma: 'RGC arts. 45 y 48.1. El efecto del viento es física, no norma', fuente: FF,
    variantes: [
      { n: 'Bien: afloja antes de la racha', ok: true, cola: 5,
        actores: [rigido({ u: -190, v: 85, vel: 85, manos: 0.2, firmeza: 2.6, plan: [{ cuando: { u: -155 }, haz: 'vel', v: 62, suceso: 'manga' }, marca({ u: -68 }, 'racha')] })],
        textos: { inicio: 'Vuelves de vacío. La caja es grande como una vela y ahora no pesa nada.', 'A:manga': 'La señal avisa de viento. Bajas a 60 y coges el volante con las dos manos.', 'A:racha': 'Entra la racha. Corriges poco a poco.', fin: 'Vacío, el viento te mueve más que cargado. Cuidado al salir de un túnel, un desmonte o al pasar a otro camión.' } },
      { n: 'Mal: a 90 y confiado', ok: false, espera: 'A:seDesvia', cola: 7,
        actores: [rigido({ u: -190, v: 90, vel: 90, manos: 1.4, firmeza: 0.8, plan: [marca({ u: -95 }, 'racha')] }), B({ carril: 2, u: -300, v: 110, vel: 110, manos: 0.1, firmeza: 4 })],
        textos: { inicio: 'Vuelves de vacío a 90, que es tu máximo en autovía.', 'A:racha': '«Sin carga va más ligero.» Con una mano en el volante.', 'A:seDesvia': 'La racha empuja la caja y te lleva hacia el otro carril.', fin: 'El máximo no es la velocidad buena para todo. Con viento y sin carga, bastante menos.' } },
    ],
  },
  {
    id: 'PE-32', permiso: 'C', grupo: 'permisos', corto: 'Cincuenta metros', titulo: 'Camión detrás de camión: deja sitio para que te adelanten', yo: 'A', dur: 24, via: { clase: 'convencional', vmax: 90, vista: 210, encuadre: 60 },
    norma: 'RGC arts. 54.2 y 48.1', fuente: FN,
    variantes: [
      { n: 'Bien: 50 metros con el de delante', ok: true, cola: 4,
        actores: [rigido({ u: -150, v: 60, vel: 60, distancia: 3, plan: [marca({ t: 1.8 }, 'sitio')] }), otro('T', 'Camión', 'camion', GRIS)({ u: -84, v: 60, vel: 60 }), B({ u: -178, v: 62, vel: 80, plan: [{ haz: 'adelanta', a: 'A', vel: 90, vuelve: 8, despues: 60 }] }), C({ sentido: -1, u: 40, v: 80, vel: 80 })],
        textos: { inicio: 'Conduces un camión de más de 3.500 kilos. Delante va otro camión y no piensas adelantarlo.', 'A:sitio': 'Le dejas al menos 50 metros.', 'B:saleAdelantar': 'B te adelanta a ti primero.', 'B:adelantado': 'Y tiene dónde meterse: el hueco que has dejado.', fin: 'Fuera de poblado, si no vas a adelantar, los camiones de más de 3.500 kilos y los conjuntos de más de 10 metros dejan 50 metros.' } },
      { n: 'Mal: pegado al de delante', ok: false, espera: 'choque', cola: 4.5,
        actores: [rigido({ u: -103, v: 70, vel: 70, distancia: 0.5, atento: false, facilita: false, plan: [marca({ t: 1.8 }, 'pegado')] }), otro('T', 'Camión', 'camion', GRIS)({ u: -80, v: 70, vel: 70 }), B({ u: -140, v: 80, vel: 80, atento: false, plan: [{ haz: 'adelanta', a: 'A', vel: 88, vuelve: 0, dur: 2, durVuelta: 1.6, avisa: 0.6, mira: false, desiste: false, despues: 66 }] }), C({ sentido: -1, u: 196, v: 80, vel: 80 })],
        textos: { inicio: 'Conduces un camión de más de 3.500 kilos. Delante va otro camión y no piensas adelantarlo.', 'A:pegado': 'Vas pegado a él, a diez metros.', 'B:saleAdelantar': 'B sale a adelantarte.', 'C:frenazo': 'Viene C de cara y B no tiene dónde meterse.', choque: 'Se dan de frente, a tu lado.', fin: 'B no debió salir sin ver su hueco. Pero ese hueco lo tenías que dejar tú: 50 metros.' } },
    ],
  },
  {
    id: 'PE-33', permiso: 'C', grupo: 'permisos', corto: 'Adelantar a una bici', titulo: 'Un camión que adelanta a una bici', yo: 'A', dur: 20, via: { clase: 'convencional', vmax: 90, arcen: 0.5, vista: 150, encuadre: 30 },
    norma: 'RGC arts. 85.4 y 48.1', fuente: FN,
    variantes: [
      { n: 'Bien: espera y se abre entero', ok: true, cola: 4,
        actores: [rigido({ u: -120, v: 50, vel: 60, plan: [{ haz: 'adelanta', a: 'K', vel: 60 }] }), K({ u: -70, orilla: 1.55, v: 22, vel: 22 }), C({ sentido: -1, u: 40, v: 70, vel: 70 })],
        textos: { inicio: 'Llevas un camión. Delante, una bici, y viene C de frente.', 'A:esperaFrente': 'No cabéis los tres. Te quedas detrás.', 'A:saleAdelantar': 'Ya no viene nadie: te pasas al otro carril entero.', 'A:adelantado': 'Vuelves cuando la caja ha pasado del todo, no la cabina.', fin: 'Como poco metro y medio, y al menos 20 menos que el límite de la vía. Con un camión, cuanto más, mejor: el aire que mueves también empuja.' } },
      { n: 'Mal: pasa con el de frente encima', ok: false, espera: 'A:pasaCerca', cola: 4.5,
        actores: [rigido({ u: -110, v: 60, vel: 60, atento: false, plan: [{ cuando: { t: 1.2 }, haz: 'carril', orilla: -0.42, int: false, cede: false, dur: 1.8, suceso: 'aprieta' }] }), K({ u: -70, orilla: 1.55, v: 22, vel: 22 }), C({ sentido: -1, u: 80, v: 70, vel: 70 })],
        textos: { inicio: 'Llevas un camión. Delante, una bici, y viene C de frente.', 'A:aprieta': 'Te arrimas a la raya y pasas sin salir del carril.', 'A:pasaCerca': 'Le pasas la caja a menos de un metro.', fin: 'El aire del camión primero empuja a la bici y luego la chupa hacia las ruedas. Metro y medio, siempre, y si no cabe se espera.' } },
    ],
  },
  {
    id: 'PE-34', permiso: 'C', grupo: 'permisos', corto: 'Marcha atrás al muelle', titulo: 'Marcha atrás con el camión: no ves lo que hay detrás', yo: 'A', dur: 34,
    cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: ['ceda', '', 'ceda', ''] },
    norma: 'RGC arts. 80.2, 81.1 y 81.3', fuente: FN,
    variantes: [
      { n: 'Bien: alguien fuera que avisa', ok: true, cola: 2,
        actores: [rigido({ v0: 20, ruta: { libre: { brazo: SUR, a: 60, carril: 0, sentido: 'llega', quedaParado: true, pasos: [{ m: 26, v: 20 }, { atras: true, m: 5, v: 4, pausa: 2.4, suceso: 'atras1' }, { atras: true, m: 6, v: 4, pausa: 8, suceso: 'sigue' }] } } }), otro('E', 'Ayudante', 'peaton', 0xe8e337)({ ruta: { camina: SUR, pts: [[51, 7.4], [49.5, 7.4]] }, dLin: 0, vel: { anda: 2 } }), P({ ruta: { cruza: SUR, a: 47, lado: 'izq', antes: 14 }, dLin: 17, vel: { anda: 5 }, mira: false, atento: false })],
        textos: { inicio: 'Tienes que dar marcha atrás con el camión. Por el retrovisor interior solo se ve la caja.', 'A:atras1': 'Has pedido a un compañero que se ponga detrás, donde lo veas por el espejo.', 'P:entra': 'Te hace señas: para. Alguien cruza por detrás.', 'A:sigue': 'Paso libre. Sigues, muy despacio.', fin: 'Si no ves lo que hay detrás, te bajas a mirar o alguien te guía. Y si dejas de ver a tu ayudante, paras.' } },
      { n: 'Mal: a ciegas', ok: false, espera: 'choque', cola: 4,
        actores: [rigido({ v0: 20, atento: false, ruta: { libre: { brazo: SUR, a: 60, carril: 0, sentido: 'llega', quedaParado: true, pasos: [{ m: 26, v: 20 }, { atras: true, m: 14, v: 7, pausa: 2.6, suceso: 'atras1' }] } } }), P({ ruta: { cruza: SUR, a: 47, lado: 'izq', antes: 14 }, dLin: 10, vel: { anda: 5 }, mira: false, atento: false })],
        textos: { inicio: 'Tienes que dar marcha atrás con el camión. Por el retrovisor interior solo se ve la caja.', 'A:atras1': 'Miras los dos espejos, no ves a nadie y tiras.', 'P:entra': 'Alguien cruza justo por detrás de la caja, donde no llega ningún espejo.', choque: 'Ni lo has visto ni lo has oído.', fin: 'Detrás de la caja hay un hueco que no enseña ningún espejo. Bájate a mirar o que alguien te guíe.' } },
    ],
  },
  // ===== C con remolque =====
  {
    id: 'PE-41', permiso: 'CR', grupo: 'permisos', corto: 'Salir con 16 metros', titulo: 'Incorporarse con un articulado: el hueco del coche no te vale', yo: 'A', dur: 30, urbana: false, cruce: { forma: 'T', falta: NORTE, carriles: 1, w: 3.7, rc: 12, senal: ['', '', '', 'stop'] },
    norma: 'Señal R-2; RGC arts. 56.5 y 58.1', fuente: FN,
    variantes: [
      { n: 'Bien: espera un hueco largo', ok: true,
        actores: [artic({ ruta: { entra: SUR, gira: 'izq' }, dLin: 20, v0: 25, vel: { llega: 30, giro: 14, sale: 40 }, paraEn: [{ dLin: 0, hastaPase: 'C' }] }), B({ ruta: { entra: OESTE }, dLin: 60, v0: 60, vel: { llega: 60, cruza: 60, sale: 60 } }), C({ ruta: { entra: ESTE }, dLin: 118, v0: 60, vel: { llega: 60, cruza: 60, sale: 60 } })],
        textos: { inicio: 'Sales de un stop con un camión articulado de más de 16 metros. Vas a la izquierda.', 'A:stop': 'Stop. Pasa B. Un coche saldría detrás de él; tú no.', 'A:entra': 'Cuando ha pasado C y no se ve a nadie, sales.', 'A:sale': 'La caja tarda varios segundos en dejar libre el cruce.', fin: 'Mientras giras, tapas los dos carriles. El hueco tiene que valer para la cola, no para la cabina.' } },
      { n: 'Mal: sale con hueco de coche', ok: false, espera: 'C:frenazo', cola: 5,
        actores: [artic({ ruta: { entra: SUR, gira: 'izq' }, dLin: 20, v0: 25, vel: { llega: 30, giro: 14, sale: 40 }, atento: false, ignora: ['C'] }), B({ ruta: { entra: OESTE }, dLin: 60, v0: 60, vel: { llega: 60, cruza: 60, sale: 60 } }), C({ ruta: { entra: ESTE }, dLin: 172, v0: 60, vel: { llega: 60, cruza: 60, sale: 60 }, reac: 1.4 })],
        textos: { inicio: 'Sales de un stop con un camión articulado de más de 16 metros. Vas a la izquierda.', 'A:entra': 'Pasa B y sales. A C lo ves lejos.', 'C:frenazo': 'C frena a fondo: el camión tarda siglos en acabar de cruzar.', fin: 'Con stop no vale «ya frenarán». Si tu cola no va a haber salido cuando llegue, se espera.' } },
    ],
  },
  {
    id: 'PE-42', permiso: 'CR', grupo: 'permisos', corto: 'Articulado en el túnel', titulo: 'En el túnel, el camión deja 150 metros', yo: 'A', dur: 20, via: { clase: 'autovia', carriles: 2, vmax: 100, vista: 260, encuadre: 60, tunel: { u0: -150, u1: 330, alto: 6 } },
    norma: 'RGC arts. 95.6 y 48.1', fuente: FN,
    variantes: [
      { n: 'Bien: 150 metros o 6 segundos', ok: true, cola: 4,
        actores: [artic({ u: -170, v: 80, vel: 80, distancia: 6, plan: [marca({ t: 1.6 }, 'cuenta'), { cuando: { tras: 'B:frena', mas: 1.4 }, haz: 'para', u: 130, dec: 2.6, suceso: 'para2' }] }), B({ u: 0, v: 80, vel: 80, luz: null, plan: [{ cuando: { t: 4 }, haz: 'frena', dec: 6, hasta: 0, suceso: 'frena' }, { haz: 'para', ya: true }] })],
        textos: { inicio: 'Entras en un túnel con el articulado. Delante va B.', 'A:cuenta': 'Entre B y tú pasan 6 segundos. En metros, 150.', 'B:frena': 'B frena de golpe.', 'A:para2': 'Tú frenas sin apuros, y paras lejos.', fin: 'En túneles, si no vas a adelantar: 100 metros o 4 segundos los coches; 150 metros o 6 segundos los de más de 3.500 kilos.' } },
      { n: 'Mal: a dos segundos, como en la calle', ok: false, espera: 'choque', cola: 5,
        actores: [artic({ u: -170, v: 80, vel: 80, distancia: 1, reac: 1.4, atento: false, plan: [marca({ t: 1.6 }, 'cerca'), { cuando: { tras: 'B:frena', mas: 1.4 }, haz: 'para', ya: true, dec: 4.4, suceso: 'tarde' }] }), B({ u: -130, v: 80, vel: 80, plan: [{ cuando: { t: 4 }, haz: 'frena', dec: 6, hasta: 0, suceso: 'frena' }, { haz: 'para', ya: true }] })],
        textos: { inicio: 'Entras en un túnel con el articulado. Delante va B.', 'A:cerca': 'Vas a poco más de un segundo de él.', 'B:frena': 'B frena de golpe.', 'A:tarde': 'Tardas en reaccionar, y un camión cargado necesita más metros.', choque: 'Alcance dentro del túnel, donde no hay por dónde salir.', fin: 'En un túnel, un golpe con fuego es de lo peor que hay. Para un camión, 150 metros o 6 segundos.' } },
    ],
  },
  // ===== D =====
  {
    id: 'PE-51', permiso: 'D', grupo: 'permisos', corto: 'Viajeros de pie', titulo: 'Frenar con gente de pie en el pasillo', yo: 'A', dur: 18, via: { clase: 'calle', vmax: 50, vista: 80, encuadre: 22, pasos: [30] },
    norma: 'RGC arts. 11.1, 54.1 y 65.1.a', fuente: FN,
    variantes: [
      { n: 'Bien: levanta el pie en cuanto lo ve', ok: true, cola: 3,
        actores: [bus({ u: -62, v: 38, vel: 38, distancia: 2.6, plan: [{ cuando: { t: 1.6 }, haz: 'vel', v: 24, suceso: 'suave' }, { haz: 'para', u: 24, dec: 1.1, hasta: { tras: 'P:llega', mas: 0.6 }, suceso: 'para1' }] }), P({ camino: [[30, 5.6], [30, -5.6]], cuando: { t: 4.4 }, vel: 5 })],
        textos: { inicio: 'Llevas un autobús de línea, con gente de pie. Al fondo, un paso de peatones.', 'A:suave': 'Hay alguien en la acera. Levantas el pie ya.', 'A:para1': 'Paras poco a poco. Dentro nadie da un traspié.', fin: 'Con viajeros se para y se arranca sin tirones. Eso se consigue mirando lejos, no pisando más flojo al final.' } },
      { n: 'Mal: llega lanzado y clava', ok: false, espera: 'A:frenazo', cola: 4,
        actores: [bus({ u: -70, v: 44, vel: 44, reac: 0.9, plan: [marca({ t: 2 }, 'tarde')] }), P({ camino: [[30, 5.6], [30, -5.6]], cuando: { t: 4.4 }, vel: 5 })],
        textos: { inicio: 'Llevas un autobús de línea, con gente de pie. Al fondo, un paso de peatones.', 'A:tarde': 'Hay alguien en la acera, pero sigues igual.', 'A:frenazo': 'Cruza y pisas a fondo. Dentro, los que van de pie salen hacia delante.', fin: 'Al peatón no le ha pasado nada, pero en el pasillo hay heridos. Quien va de pie sigue a la velocidad que llevaba el autobús.' } },
    ],
  },
  {
    id: 'PE-52', permiso: 'D', grupo: 'permisos', corto: 'Salir de la parada', titulo: 'Sales de la parada: te ceden, pero miras', yo: 'A', dur: 20, via: { ...CALLE_BUS },
    norma: 'RGC arts. 73.2, 73.3 y 72.1', fuente: FN,
    variantes: [
      { n: 'Bien: avisa, mira y sale', ok: true, cola: 3,
        actores: [bus({ u: 0, carril: 'bus', v: 0, vel: 30, plan: [{ haz: 'para', ya: true, hasta: { t: 1.4 }, sucesoFin: 'cierra' }, { haz: 'luces', que: 'izq', suceso: 'avisa' }, { haz: 'para', ya: true, hasta: { tras: 'B:cedeBus', mas: 1.8 } }, { haz: 'carril', a: 1, dur: 4, avisa: 0, cede: false, suceso: 'sale1' }] }), B({ u: -82, v: 42, vel: 42, plan: [{ cuando: { t: 3 }, haz: 'para', u: -20, dec: 2, hasta: { tras: 'A:sale1', mas: 4.5 }, suceso: 'cedeBus' }, { haz: 'vel', v: 30 }] })],
        textos: { inicio: 'Estás en la parada con el autobús. Los viajeros ya han subido.', 'A:avisa': 'Cierras puertas y pones el intermitente izquierdo.', 'B:cedeBus': 'En ciudad, B tiene que facilitarte la salida. Lo ves frenar por el espejo.', 'A:sale1': 'Ahora sí, sales.', fin: 'Te tienen que dejar salir, pero el intermitente no abre camino. Sales cuando has visto que te dejan.' } },
      { n: 'Mal: intermitente y para fuera', ok: false, espera: 'choque', cola: 4.5,
        actores: [bus({ u: 0, carril: 'bus', v: 0, vel: 30, atento: false, plan: [{ haz: 'para', ya: true, hasta: { t: 1.8 }, sucesoFin: 'cierra' }, { haz: 'carril', a: 1, dur: 3, avisa: 0.2, cede: false, suceso: 'sale1' }] }), B({ u: -48, v: 46, vel: 46, reac: 1.6, atento: false })],
        textos: { inicio: 'Estás en la parada con el autobús. Los viajeros ya han subido.', 'A:sale1': 'Pones el intermitente y sales a la vez. «Que frenen.»', choque: 'B estaba ya a tu lado.', fin: 'La preferencia del autobús no quita la obligación de mirar. Primero se avisa, luego se comprueba y después se sale.' } },
    ],
  },
  {
    id: 'PE-53', permiso: 'D', grupo: 'permisos', corto: 'Parar arrimado', titulo: 'La parada, pegado al bordillo', yo: 'A', dur: 24, via: { ...CALLE_BUS, bus: { u0: 4, u1: 30, cuna: 12 } },
    norma: 'RGC arts. 11.1, 90.2 y 46.1.e', fuente: FN,
    variantes: [
      { n: 'Bien: entra en la parada y se arrima', ok: true, cola: 4,
        actores: [bus({ u: -66, v: 32, vel: 32, plan: [{ cuando: { u: -26 }, haz: 'luces', que: 'der', suceso: 'avisa' }, { cuando: { u: -14 }, haz: 'carril', a: 'bus', avisa: 0, dur: 4.2, sigue: true, suceso: 'arrima' }, { haz: 'para', u: 27, dec: 1.2 }] }), otro('M', 'Moto', 'moto', NARANJA)({ u: -108, v: 34, vel: 34 })],
        textos: { inicio: 'Llevas un autobús y te acercas a tu parada. Detrás viene una moto.', 'A:avisa': 'Intermitente derecho.', 'A:arrima': 'Entras hasta el fondo y te pegas al bordillo.', 'A:para': 'Paras y abres. Los viajeros bajan directos a la acera.', fin: 'Pegado al borde derecho no cabe nadie entre las puertas y la acera, y los de detrás siguen su camino.' } },
      { n: 'Mal: para en medio, sin arrimarse', ok: false, espera: 'choque', cola: 4.5,
        actores: [bus({ u: -66, v: 32, vel: 32, plan: [{ cuando: { u: -10 }, haz: 'luces', que: 'der', suceso: 'avisa' }, { haz: 'para', u: 24, dec: 1.6 }] }), otro('M', 'Moto', 'moto', NARANJA)({ u: -108, v: 34, vel: 30, atento: false, plan: [{ cuando: { u: -32 }, haz: 'carril', a: 'bus', avisa: 1.2, cede: false, dur: 3, suceso: 'cuela' }] }), P({ camino: [[21, 3.6], [21, 9]], cuando: { t: 13.4 }, vel: 4 })],
        textos: { inicio: 'Llevas un autobús y te acercas a tu parada. Detrás viene una moto.', 'A:avisa': 'Hay prisa: te vas a parar en el carril, sin arrimarte.', 'M:cuela': 'Entre tú y la acera cabe una moto. Y se mete.', 'A:para': 'Abres las puertas.', choque: 'Una viajera baja a la calzada y la moto se la lleva.', fin: 'Adelantar por ahí estaba mal, pero el hueco lo has dejado tú. Se para lo más cerca posible del borde derecho.' } },
    ],
  },
  {
    id: 'PE-54', permiso: 'D', grupo: 'permisos', corto: 'Niños al bajar', titulo: 'Un niño que ha bajado cruza por delante', yo: 'A', dur: 20, via: { ...CALLE_BUS },
    norma: 'RGC arts. 11.1 y 46.1.a', fuente: FC,
    variantes: [
      { n: 'Bien: cuenta a los que bajan', ok: true, cola: 3,
        actores: [bus({ u: 0, carril: 'bus', v: 0, vel: 25, plan: [{ haz: 'para', ya: true, hasta: { t: 1.6 }, sucesoFin: 'cierra' }, { haz: 'para', ya: true, hasta: { tras: 'P:llega', mas: 0.8 }, suceso: 'busca' }, { haz: 'carril', a: 1, dur: 4, avisa: 1.4, suceso: 'sale1' }] }), P({ nombre: 'Niño', modelo: 'nino', camino: [[2.5, 7.2], [7.6, 7.2], [7.6, -5.6]], cuando: { t: 0.6 }, vel: 6 })],
        textos: { inicio: 'Se han bajado unos niños en la parada. Cierras las puertas.', 'A:busca': 'Uno iba hacia delante y ya no lo ves. Miras el espejo del morro.', 'P:cruza': 'Cruza pegado al autobús.', 'A:sale1': 'Ha llegado al otro lado. Avisas y sales.', fin: 'Pegado al morro de un autobús, a un niño apenas se le ve desde el asiento. Si has contado cinco, busca a los cinco.' } },
      { n: 'Mal: cierra y arranca', ok: false, espera: 'choque', cola: 4.5,
        actores: [bus({ u: 0, carril: 'bus', v: 0, vel: 25, atento: false, plan: [{ haz: 'para', ya: true, hasta: { t: 1.6 }, sucesoFin: 'cierra' }, { haz: 'carril', a: 1, dur: 4, avisa: 0.8, cede: false, suceso: 'sale1' }] }), P({ nombre: 'Niño', modelo: 'nino', camino: [[2.5, 7.2], [7.6, 7.2], [7.6, -5.6]], cuando: { t: 0.6 }, vel: 6 })],
        textos: { inicio: 'Se han bajado unos niños en la parada. Cierras las puertas.', 'A:sale1': 'Miras el espejo izquierdo, que es por donde vienen los coches, y sales.', choque: 'El niño estaba justo delante, casi por debajo del parabrisas.', fin: 'Antes de arrancar se mira también el espejo del morro. El conductor vela por los viajeros también cuando se bajan.' } },
    ],
  },
];
