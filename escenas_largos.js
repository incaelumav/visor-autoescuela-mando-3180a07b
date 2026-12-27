// escenas_largos.js — grupo «Vehículos largos y especiales» (VL-01 a VL-12) y cinco más de «Animales» (AN-11 a AN-15). Motores: tramos.js y cruces.js, y en
// VL-02, sim.js. Los vehículos son los de tipos_especiales.js. Textos propios. El sitio que ocupa cada uno al girar sale de la simulación, no está dibujado.
// Normas cotejadas con el texto consolidado del BOE (Reglamento General de Circulación, con lo que entró en vigor el 1/10/2026, y Reglamento General de
// Vehículos). Cada caso, con su norma y sus dudas, en CASOS_largos_y_especiales.md. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Los metros y segundos que salen en los textos son los de la escena; no son cifras de ninguna norma, salvo donde se dice.
// espera: suceso que tiene que darse en una versión «mal»; admite: sucesos de apuro que en una versión «bien» son parte de la lección.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, BLANCO = 0xe9e9ee, GRIS = 0x8a8f98, PARDO = 0x7a5a3a;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const piloto = x => ({ id: 'P', nombre: 'Coche piloto', tipo: 'piloto', color: BLANCO, faros: 'cruce', ...x });
const furgon = x => ({ id: 'P', nombre: 'Furgón de acompañamiento', tipo: 'acompanamiento', color: BLANCO, faros: 'cruce', ...x });
const largo = (nombre, tipo, x) => ({ id: 'G', nombre, tipo, color: BLANCO, faros: 'cruce', ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const CONV = { clase: 'convencional', vmax: 90, vista: 150, encuadre: 50 };

export const GRUPOS_LARGOS = [{ id: 'largos', nombre: 'Vehículos largos y especiales' }];

// ---------- Vehículos largos y especiales ----------
const VL = [
  {
    id: 'VL-01', grupo: 'largos', corto: 'Transporte muy ancho', titulo: 'Un transporte muy ancho viene de frente', via: { ...CONV, w: 3.3, arcen: 0.8, vista: 170 }, yo: 'A', dur: 24,
    norma: 'RGC art. 29.1 y anexo III (vehículo piloto delante, a 50 m o más); señales V-21 y V-2 del Reglamento General de Vehículos', fuente: 'Norma y consejo de seguridad',
    variantes: [
      { n: 'Bien: entiende el aviso y le deja sitio', ok: true,
        actores: [A({ u: -170, v: 80, vel: 80, tFrente: 2.4, tPeligro: 1.1, plan: [marca({ cerca: ['P', 116] }, 'aviso'), { cuando: { cerca: ['P', 80] }, haz: 'vel', v: 22, suceso: 'afloja2' }, { cuando: { cerca: ['G', 104] }, haz: 'carril', a: 1, orilla: 0.95, dur: 3, int: false, suceso: 'seArrima' }, { haz: 'para', ya: true, dec: 2, hasta: { pasa: 'G' } }, { haz: 'carril', a: 1, orilla: 0, dur: 2.5, suceso: 'sigue' }, { haz: 'vel', v: 70 }] }),
          piloto({ sentido: -1, u: 62, v: 40, vel: 40 }), largo('Transporte especial', 'casa', { sentido: -1, tFrente: 0.6, tPeligro: 0.4, u: 128, v: 40, vel: 40, orilla: -0.25 })],
        cola: 4, textos: { inicio: 'Carretera de doble sentido. De frente viene un coche piloto con luces amarillas en el techo.', 'A:aviso': 'Lleva el cartel ESPECIAL: detrás viene algo que no cabe en su carril.', 'A:afloja2': 'A levanta el pie antes de verlo.', 'A:seArrima': 'Media casa sobre ruedas. Pisa la línea del centro. A se arrima a su derecha.', 'A:sigue': 'Ha pasado entera. A sigue.', fin: 'El coche piloto va delante para esto. Cuando lo veas de frente, frena y arrímate: lo ancho viene detrás.' } },
      { n: 'Mal: sigue a lo suyo', ok: false, espera: 'choque',
        actores: [A({ u: -170, v: 80, vel: 80, orilla: -0.45, atento: false, plan: [marca({ cerca: ['P', 116] }, 'aviso'), marca({ cerca: ['G', 95] }, 'loVe')] }),
          piloto({ sentido: -1, u: 62, v: 40, vel: 40 }), largo('Transporte especial', 'casa', { sentido: -1, tFrente: 0.6, tPeligro: 0.4, u: 128, v: 40, vel: 40, orilla: -0.25 })],
        textos: { inicio: 'Carretera de doble sentido. De frente viene un coche piloto con luces amarillas en el techo.', 'A:aviso': 'Lleva el cartel ESPECIAL. A no afloja y va pegado a la línea del centro.', 'A:loVe': 'Ahora ve el transporte: ocupa su carril y un trozo del de A.', choque: 'No había sitio para los dos.', fin: 'A iba por su carril, sí. Pero el aviso estaba ahí y no lo usó.' } },
    ],
  },
  {
    id: 'VL-03', grupo: 'largos', corto: 'Adelantar 49 metros', titulo: 'Adelantar un transporte de 49 metros: echa la cuenta', via: { ...CONV, vista: 250, encuadre: 75, apartadero: { u0: 95, u1: 250, w: 3.6, cuna: 25 } }, yo: 'A', dur: 32,
    norma: 'RGC arts. 84.1, 54.1 y 87.1.a, y anexo III (el transporte especial facilita el adelantamiento y se aparta si hace falta)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: no le salen los metros y espera', ok: true,
        actores: [A({ u: -150, v: 66, vel: 85, distancia: 2.6, plan: [marca({ t: 2.2 }, 'cuenta'), marca({ pasa: 'C' }, 'pasaC')] }), piloto({ u: 62, v: 50, vel: 50 }), largo('Transporte de pala', 'pala', { u: -28, v: 50, vel: 50, plan: [{ cuando: { u: 106 }, haz: 'carril', a: 'apartadero', cede: false, dur: 4.5, avisa: 2.5, suceso: 'seAparta' }, { haz: 'para', u: 236, dec: 1.1 }] }), C({ sentido: -1, u: 290, v: 80, vel: 80 })],
        cola: 4, textos: { inicio: 'Delante, una pala de aerogenerador: 49 metros de camión, a 50 por hora. Y un coche piloto más allá.', 'A:cuenta': 'Para pasar una pala así a 90, A necesita unos 9 segundos: más de 230 metros. Y otros 230 libres, por si viene alguien.', 'A:pasaC': 'Y venía. Con C de frente, a mitad de camino no había salida.', 'G:seAparta': 'La pala encuentra sitio y se aparta para que pasen los que lleva detrás.', fin: 'Cuanto más largo es, más metros hacen falta. Si no los ves libres, no salgas.' } },
      { n: 'Mal: sale sin echar la cuenta', ok: false, espera: 'choque',
        actores: [A({ u: -150, v: 66, vel: 85, plan: [marca({ t: 1.2 }, 'sale0'), { cuando: { t: 1.6 }, haz: 'adelanta', a: 'G', mira: false, vel: 85, desiste: false, avisa: 0.8 }], reac: 1.5, tFrente: 1.6, tPeligro: 1.2 }), piloto({ u: 62, v: 50, vel: 50 }), largo('Transporte de pala', 'pala', { u: -28, v: 50, vel: 50 }), C({ sentido: -1, u: 290, v: 80, vel: 80, reac: 1.6, tFrente: 2.2, tPeligro: 1.6 })],
        textos: { inicio: 'Delante, una pala de aerogenerador: 49 metros de camión, a 50 por hora. Y un coche piloto más allá.', 'A:sale0': 'A no ve a nadie cerca y sale a adelantar a la pala.', 'A:alLado': 'Va por la mitad y el camión no se acaba. De frente viene C.', choque: 'Ni puede terminar ni puede volver.', fin: 'Un turismo se adelanta en un momento. Esto son 49 metros. Sin sitio de sobra para acabar, no se empieza.' } },
    ],
  },
  {
    id: 'VL-04', grupo: 'largos', corto: 'Tren de carretera entrando', titulo: 'Un camión de 25 metros se incorpora', via: { clase: 'autovia', vmax: 120, vista: 230, encuadre: 70, aceleracion: { u0: -90, u1: 120, cuna: 60 } }, yo: 'A', dur: 24,
    norma: 'RGC arts. 72.4 y 73.1', fuente: 'Norma y consejo de seguridad',
    variantes: [
      { n: 'Bien: abre hueco con tiempo', ok: true,
        actores: [A({ u: -200, v: 105, vel: 105, plan: [marca({ t: 1 }, 've'), { cuando: { t: 2 }, haz: 'vel', v: 62, suceso: 'abre' }, { cuando: { tras: 'T:cambia0', mas: 4 }, haz: 'vel', v: 84, suceso: 'sigue' }] }), { id: 'T', nombre: 'Tren de carretera', tipo: 'tren', color: BLANCO, u: -105, carril: 'acel', v: 70, vel: 84, plan: [{ cuando: { t: 2 }, haz: 'carril', a: 1, ajusta: true, avisa: 3 }] }, C({ carril: 2, u: -196, v: 112, vel: 112 }), B({ carril: 2, u: -236, v: 112, vel: 112 })],
        cola: 3, textos: { inicio: 'Autovía. Por la derecha entra un camión con dos remolques: 25 metros.', 'A:ve': 'A la izquierda van C y B: A no puede cambiarse.', 'A:abre': 'Así que levanta el pie y le deja al camión un hueco grande.', 'T:cambia0': 'El camión entra entero, sin frenar.', fin: 'Quien se incorpora cede. Pero los demás le facilitan la entrada si pueden, y un hueco de turismo no le sirve.' } },
      { n: 'Mal: se queda a su lado', ok: false, espera: 'T:para',
        actores: [A({ u: -200, v: 105, vel: 105, plan: [marca({ t: 1 }, 've'), { cuando: { delante: ['T', -14] }, haz: 'vel', v: 56, suceso: 'alLado2' }] }), { id: 'T', nombre: 'Tren de carretera', tipo: 'tren', color: BLANCO, u: -105, carril: 'acel', v: 70, vel: 78, plan: [{ cuando: { t: 2 }, haz: 'luces', que: 'izq' }, { cuando: { u: 98 }, haz: 'para', u: 174, dec: 2.4, suceso: 'seAcaba' }] }, C({ carril: 2, u: -196, v: 112, vel: 112 }), B({ carril: 2, u: -236, v: 112, vel: 112 })],
        cola: 3, textos: { inicio: 'Autovía. Por la derecha entra un camión con dos remolques: 25 metros.', 'A:ve': 'A la izquierda van C y B: A no puede cambiarse.', 'A:alLado2': 'A se pone a su altura justo cuando el camión tenía que entrar.', 'T:seAcaba': 'Cuando A se va, al camión ya casi no le queda carril.', 'T:para': 'El camión se queda parado al final, sin sitio para coger velocidad.', fin: 'Ahora saldrá desde cero, con 25 metros detrás, entre coches a 120. A tenía preferencia, pero no ayudó a nadie.' } },
    ],
  },
  {
    id: 'VL-06', grupo: 'largos', corto: 'La pluma va delante', titulo: 'Llevas una grúa: la pluma llega antes que tú', via: { clase: 'calle', carriles: 1, w: 3.5, vmax: 50, vista: 80, encuadre: 34, pasos: [30] }, yo: 'A', dur: 20,
    norma: 'RGC arts. 54.1 y 65.1.a', fuente: 'Norma y consejo de seguridad',
    variantes: [
      { n: 'Bien: cuenta los metros desde la pluma', ok: true,
        actores: [A({ nombre: 'A (tú, en la grúa)', tipo: 'grua', color: 0xe0a400, u: -54, v: 38, vel: 38, hueco0: 4.5, margen: 3, plan: [marca({ t: 1.2 }, 'pluma'), marca({ t: 10.5 }, 'quieta')] }), B({ u: -14, v: 26, vel: 26 }), { id: 'V', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: 0xe08a1e, camino: [[30, 5.6], [30, -5.4]], vel: 3, t0: 2.2 }, { id: 'W', nombre: 'Otro peatón', tipo: 'peaton', modelo: 'adulto5', color: 0x4a6a8a, camino: [[30.6, 5.6], [30.6, -5.4]], vel: 3.6, t0: 6.6 }],
        cola: 3, textos: { inicio: 'Conduces una grúa de cuatro ejes. Vas sentado abajo, a la izquierda de la pluma.', 'A:pluma': 'La pluma sobresale por delante del morro. Lo primero que llega es ella.', 'B:para': 'B se para: hay alguien en el paso.', 'A:quieta': 'A se para bien atrás: de la punta de la pluma al coche quedan cuatro metros.', fin: 'Tu vehículo empieza en la punta de la pluma, no en el parachoques. Desde ahí se mide la distancia.' } },
      { n: 'Mal: cuenta desde el parachoques', ok: false, espera: 'choque',
        actores: [A({ nombre: 'A (tú, en la grúa)', tipo: 'grua', color: 0xe0a400, u: -54, v: 38, vel: 38, atento: false, plan: [marca({ t: 1.2 }, 'pluma'), { cuando: { t: 3 }, haz: 'para', u: 24.6, dec: 2.4 }] }), B({ u: -14, v: 26, vel: 26 }), { id: 'V', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: 0xe08a1e, camino: [[30, 5.6], [30, -5.4]], vel: 3, t0: 2.2 }, { id: 'W', nombre: 'Otro peatón', tipo: 'peaton', modelo: 'adulto5', color: 0x4a6a8a, camino: [[30.6, 5.6], [30.6, -5.4]], vel: 3.6, t0: 6.6 }],
        textos: { inicio: 'Conduces una grúa de cuatro ejes. Vas sentado abajo, a la izquierda de la pluma.', 'A:pluma': 'La pluma sobresale por delante del morro, pero A no cae en ello.', 'B:para': 'B se para: hay alguien en el paso.', choque: 'El parachoques no ha llegado. La pluma, sí.', fin: 'Un metro de pluma a la altura de la luna trasera del coche de delante. Mide siempre desde lo que más sobresale.' } },
    ],
  },
  {
    id: 'VL-07', grupo: 'largos', corto: 'Cosechadora de frente', titulo: 'Una cosechadora ocupa medio carril contrario', via: { clase: 'estrecha', w: 2.45, arcen: 0.2, vmax: 70, linea: [[999, 'ninguna']], vista: 130, encuadre: 45, apartadero: { u0: -36, u1: -4, w: 2.8, cuna: 9 } }, yo: 'A', dur: 28,
    norma: 'RGC arts. 60.1, 62.1.a y 71, y anexo III (vehículos agrícolas)', fuente: 'Norma e interpretación',
    variantes: [
      { n: 'Bien: se mete en el apartadero', ok: true,
        actores: [A({ u: -118, v: 62, vel: 62, tFrente: 2.6, tPeligro: 1.2, plan: [marca({ t: 0.9 }, 'aviso'), { cuando: { u: -82 }, haz: 'vel', v: 22, suceso: 'afloja2' }, { cuando: { u: -52 }, haz: 'carril', a: 'apartadero', cede: false, dur: 2.4, avisa: 1.6, suceso: 'seAparta' }, { haz: 'para', u: -6, dec: 1.6, hasta: { pasa: 'G' } }, { haz: 'carril', a: 1, dur: 2.2, avisa: 1.4, suceso: 'sigue' }, { haz: 'vel', v: 45 }] }),
          furgon({ sentido: -1, u: 34, v: 25, vel: 25 }), largo('Cosechadora', 'cosechadora', { sentido: -1, tFrente: 0.6, tPeligro: 0.4, u: 78, v: 25, vel: 25, color: 0x3d7a34, orilla: -0.3 })],
        cola: 3, textos: { inicio: 'Carretera estrecha entre campos. De frente viene un furgón con luces amarillas.', 'A:aviso': 'Detrás asoma una cosechadora. Aquí no caben los dos.', 'A:afloja2': 'A frena y busca dónde meterse.', 'A:seAparta': 'Hay un ensanche a la derecha. A se mete y espera a la cosechadora.', 'A:sigue': 'Ha pasado todo, también el carro con el cabezal. A sigue.', fin: 'Apartarse cuesta medio minuto. Una cosechadora con su carro no puede volver atrás.' } },
      { n: 'Mal: se la encuentra de cara', ok: false, espera: 'A:atras',
        actores: [A({ u: -118, v: 62, vel: 62, tFrente: 0.8, tPeligro: 0.5, plan: [marca({ t: 0.9 }, 'aviso'), { cuando: { u: -70 }, haz: 'carril', a: 1, orilla: 0.25, int: false, cede: false, dur: 2, suceso: 'pasaAntes' }, { cuando: { cerca: ['G', 66] }, haz: 'para', ya: true, dec: 3.8, seg: 2.2, suceso: 'clavado' }, { haz: 'luces', que: null }, { haz: 'atras', m: 44, v: 7, sucesoFin: 'atrasFin' }] }),
          furgon({ sentido: -1, u: 34, v: 25, vel: 25 }), largo('Cosechadora', 'cosechadora', { sentido: -1, tFrente: 0.6, tPeligro: 0.4, u: 78, v: 25, vel: 25, color: 0x3d7a34, orilla: -0.3, plan: [{ cuando: { tras: 'A:clavado', mas: 0.4 }, haz: 'para', ya: true, dec: 1.8, hasta: { tras: 'A:atras', mas: 7 } }, { haz: 'vel', v: 6 }] })],
        textos: { inicio: 'Carretera estrecha entre campos. De frente viene un furgón con luces amarillas.', 'A:aviso': 'Detrás asoma una cosechadora. A piensa que ya cabrán.', 'A:pasaAntes': 'Deja atrás el único ensanche.', 'A:clavado': 'No caben. A y la cosechadora, parados cara a cara.', 'A:atras': 'Le toca a A volver marcha atrás.', fin: 'Quien peor maniobra pasa primero, y da marcha atrás el más manejable. El sitio para apartarse lo tenía hace cincuenta metros.' } },
    ],
  },
  {
    id: 'VL-10', grupo: 'largos', corto: 'Bus articulado que sale', titulo: 'El autobús articulado sale de la parada', via: { clase: 'calle', carriles: 1, w: 3.4, vmax: 50, vista: 95, encuadre: 36, bus: { u0: -34, u1: 14 } }, yo: 'A', dur: 24,
    norma: 'RGC art. 73.1, 73.2 y 73.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: le deja salir y espera a la cola', ok: true,
        actores: [A({ u: -92, v: 45, vel: 45, plan: [{ cuando: { t: 2.6 }, haz: 'vel', v: 22, suceso: 'afloja2' }, { haz: 'para', u: -25, dec: 1.6, hasta: { tras: 'G:cambia0', mas: 6 } }, { haz: 'vel', v: 40, suceso: 'sigue' }] }), largo('Autobús articulado', 'bus_articulado', { u: 2, carril: 'bus', v: 0, vel: 40, faros: undefined, plan: [{ haz: 'para', ya: true, hasta: { t: 1.2 }, sucesoFin: 'cierra' }, { haz: 'luces', que: 'izq', suceso: 'intermitente1' }, { cuando: { t: 4.6 }, haz: 'carril', a: 1, dur: 4.6, avisa: 0.2 }] }), C({ sentido: -1, u: 78, v: 42, vel: 42 })],
        cola: 3, textos: { inicio: 'Calle de un carril por sentido. En la parada, un autobús de 18 metros.', 'G:intermitente1': 'El autobús pone el intermitente izquierdo: va a salir.', 'A:afloja2': 'A frena y se queda detrás del autobús.', 'G:cambia0': 'La parte de atrás del autobús sale la última, y se abre hacia el lado contrario.', 'A:sigue': 'Cuando ha salido entero, A sigue.', fin: 'En ciudad se deja salir al autobús de su parada, parándose si hace falta. Y él también tiene que mirar antes.' } },
      { n: 'Mal: acelera para pasar antes', ok: false, espera: 'choque',
        actores: [A({ u: -92, v: 45, vel: 45, exceso: true, atento: false, plan: [{ cuando: { t: 2.6 }, haz: 'vel', v: 58, suceso: 'acelera' }] }), largo('Autobús articulado', 'bus_articulado', { u: 2, carril: 'bus', v: 0, vel: 40, faros: undefined, plan: [{ haz: 'para', ya: true, hasta: { t: 1.2 } }, { haz: 'luces', que: 'izq', suceso: 'intermitente1' }, { cuando: { t: 4.2 }, haz: 'carril', a: 1, cede: false, dur: 4.6, avisa: 0.2 }] }), C({ sentido: -1, u: 78, v: 42, vel: 42 })],
        textos: { inicio: 'Calle de un carril por sentido. En la parada, un autobús de 18 metros.', 'G:intermitente1': 'El autobús pone el intermitente izquierdo: va a salir.', 'A:acelera': 'A pisa para pasar antes. Son 18 metros.', choque: 'El autobús ya estaba saliendo.', fin: 'Son dos fallos. A tenía que dejarle salir. Y el autobús, aunque avise, tiene que comprobar que puede.' } },
    ],
  },
  {
    id: 'VL-11', grupo: 'largos', corto: 'Esperar donde te digan', titulo: 'Transporte especial en un paso estrecho', via: { ...CONV, vmax: 60, w: 3.3, arcen: 0.7, vista: 120, encuadre: 46, estrecho: { u0: -8, u1: 14, ancho: 4.8, trans: 20 } }, yo: 'A', dur: 30,
    norma: 'RGC arts. 60.5, 62.1 y 141.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera donde le dicen', ok: true, pintadas: [{ que: 'operario', en: [-44, 3.5], mira: 0, cara: [[0, 'stop'], [24.4, 'paso']] }],
        actores: [A({ u: -112, v: 55, vel: 55, cede: false, plan: [marca({ t: 1.6 }, 'paleta'), { haz: 'para', u: -50, dec: 2, hasta: { t: 25.2 } }, { haz: 'vel', v: 40, suceso: 'sigue' }] }), B({ u: -150, v: 55, vel: 55, cede: false }), furgon({ sentido: -1, u: -56, der: 5.9, parado: true, v: 0, luz: 'emerg' }), largo('Transporte especial', 'casa', { sentido: -1, tFrente: 0.6, tPeligro: 0.4, u: 38, v: 0, vel: 24, der: 0.1, cede: false, plan: [{ haz: 'para', ya: true, hasta: { t: 3.4 } }, { haz: 'vel', v: 24, suceso: 'arranca' }, { cuando: { u: -15 }, haz: 'carril', a: 1, orilla: 0.2, dur: 4, int: false, cede: false }] })],
        cola: 4, textos: { inicio: 'La carretera se estrecha. Al otro lado hay un transporte especial parado.', 'A:paleta': 'Una persona del acompañamiento levanta la señal de stop.', 'G:arranca': 'El transporte arranca, muy despacio.', 'A:para': 'A se para donde le dice, lejos del estrechamiento. Al transporte le queda un palmo a cada lado.', 'A:sigue': 'Gira la paleta: ya se puede. A sigue.', fin: 'El personal que acompaña a un transporte especial puede regular el paso con una paleta. Se le obedece.' } },
      { n: 'Mal: como está parado, se cuela', ok: false, espera: 'A:atras', pintadas: [{ que: 'operario', en: [-44, 3.5], mira: 0, cara: [[0, 'stop']] }],
        actores: [A({ u: -112, v: 55, vel: 55, cede: false, atento: false, plan: [marca({ t: 1.6 }, 'paleta'), { cuando: { u: -62 }, haz: 'vel', v: 40, suceso: 'ignora' }, { cuando: { cerca: ['G', 34] }, haz: 'para', ya: true, dec: 3.8, seg: 2.4, suceso: 'clavado' }, { haz: 'atras', m: 46, v: 8 }] }), B({ u: -150, v: 55, vel: 55, cede: false, plan: [{ haz: 'para', u: -62, dec: 1.7 }] }), furgon({ sentido: -1, u: -56, der: 5.9, parado: true, v: 0, luz: 'emerg' }), largo('Transporte especial', 'casa', { sentido: -1, tFrente: 0.6, tPeligro: 0.4, u: 38, v: 0, vel: 24, der: 0.1, cede: false, plan: [{ haz: 'para', ya: true, hasta: { t: 3.4 } }, { haz: 'vel', v: 24, suceso: 'arranca' }, { cuando: { tras: 'A:clavado' }, haz: 'para', ya: true, dec: 2 }] })],
        textos: { inicio: 'La carretera se estrecha. Al otro lado hay un transporte especial parado.', 'A:paleta': 'Una persona del acompañamiento levanta la señal de stop.', 'A:ignora': 'A piensa que le da tiempo y pasa de largo.', 'A:clavado': 'El transporte ya venía. Frente a frente y sin sitio.', 'A:atras': 'A tiene que salir marcha atrás, y B está detrás.', fin: 'Parecía parado, pero solo esperaba a que le cortaran el paso a A. Quien acompaña ve los dos lados. Tú, no.' } },
    ],
  },
];

// ---------- Animales ----------
const caballos = (nombre, x) => ({ id: 'R', nombre, tipo: 'turismo_caballos', color: 0x6b6f76, ...x });
const jinete = (n, camino, x) => ({ id: 'J' + n, nombre: 'Jinete', tipo: 'jinete', color: PARDO, camino, ...x });
const persona = (id, nombre, x) => ({ id, nombre, tipo: 'peaton', color: 0xd4f01c, ...x });
const cruzanJ = (t0, vel = 6) => [0, 1, 2, 3, 4].map(i => jinete(i + 1, [[16 + (i % 2 ? 1.1 : -1.1), 6.5 + i * 3.1 + (i > 2 ? 3.2 : 0)], [16 + (i % 2 ? 1.1 : -1.1), -7 - (4 - i) * 1.7]], { vel, t0 }));
const AVERIA = [caballos('Coche con remolque', { u: 24, carril: 'arcen', orilla: 0.15, v: 0, parado: true, averiado: true, luz: 'emerg', v16: true }), persona('H', 'Conductora', { modelo: 'adulto4', camino: [[17.6, 6.3], [17.6, 6.31]], vel: 1, chaleco: true })];
const AN = [
  {
    id: 'AN-11', grupo: 'animales', corto: 'Remolque con caballos', titulo: 'Remolque con caballos: no te cruces y frenes', via: { ...CONV, vista: 230, encuadre: 60 }, yo: 'A', dur: 24,
    norma: 'RGC arts. 53.1, 84.3 y 85.3', fuente: 'Norma y consejo de seguridad',
    variantes: [
      { n: 'Bien: vuelve lejos y no frena', ok: true,
        actores: [A({ u: -150, v: 88, vel: 88, plan: [marca({ t: 1 }, 've'), { cuando: { t: 1.6 }, haz: 'adelanta', a: 'R', vel: 90, vuelve: 26, despues: 86 }] }), caballos('Coche con remolque de caballos', { u: -98, v: 60, vel: 60 }), B({ u: 170, v: 60, vel: 60 })],
        cola: 3, textos: { inicio: 'Delante, un coche con un remolque de caballos, a 60.', 'A:ve': 'En el remolque van de pie, sujetándose con las patas.', 'A:saleAdelantar': 'La recta está libre y A adelanta.', 'A:vuelve': 'Vuelve a su carril con sitio de sobra, sin levantar el pie.', fin: 'Un caballo no ve venir el frenazo. Déjale sitio al que lo lleva: necesita frenar despacio.' } },
      { n: 'Mal: se cruza y frena', ok: false, espera: 'R:frenazo',
        actores: [A({ u: -150, v: 88, vel: 88, plan: [marca({ t: 1 }, 've'), { cuando: { t: 1.6 }, haz: 'adelanta', a: 'R', vel: 88, vuelve: 1, durVuelta: 1.6, despues: 88, mira: { hueco: false } }, { haz: 'vel', v: 88 }, { cuando: { tras: 'A:adelantado', mas: 0.1 }, haz: 'frena', dec: 7, hasta: 8, suceso: 'frena2' }] }), caballos('Coche con remolque de caballos', { u: -98, v: 60, vel: 60, reac: 0.7 }), B({ u: 170, v: 60, vel: 60 })],
        cola: 3, textos: { inicio: 'Delante, un coche con un remolque de caballos, a 60.', 'A:ve': 'En el remolque van de pie, sujetándose con las patas.', 'A:saleAdelantar': 'La recta está libre y A adelanta.', 'A:vuelve': 'Se mete pegado al coche del remolque.', 'A:frena2': 'Y frena.', 'R:frenazo': 'El del remolque clava los frenos. Los caballos se van contra la pared de delante.', fin: 'No ha habido golpe fuera. Dentro, sí. Frenar sin avisar y pegado al de atrás no se puede hacer.' } },
    ],
  },
  {
    id: 'AN-12', grupo: 'animales', corto: 'La carga está viva', titulo: 'Camión de ganado: la carga se mueve en la curva', via: { ...CONV, vista: 170, encuadre: 55, curva: { u0: -30, u1: 75, radio: 85, lado: 'der', vision: 110 } }, yo: 'A', dur: 24,
    norma: 'RGC arts. 45, 46.1 y 14.1', fuente: 'Norma y consejo de seguridad',
    variantes: [
      { n: 'Bien: frena antes de la curva', ok: true,
        actores: [A({ nombre: 'A (tú, en el camión)', tipo: 'camion_ganado', color: BLANCO, u: -142, v: 70, vel: 70, plan: [marca({ t: 1 }, 'carga'), { cuando: { u: -96 }, haz: 'vel', v: 40, suceso: 'afloja2' }, marca({ u: 8 }, 'enCurva'), { cuando: { u: 78 }, haz: 'vel', v: 65, suceso: 'sigue' }] }), C({ sentido: -1, u: 192, v: 60, vel: 60 })],
        cola: 2.5, textos: { inicio: 'Llevas un camión con vacas. Se acerca una curva a la derecha.', 'A:carga': 'Las vacas van de pie. En la curva se irán todas hacia el mismo lado.', 'A:afloja2': 'A frena en la recta, poco a poco, antes de girar.', 'A:enCurva': 'Entra despacio. Los animales aguantan de pie.', 'A:sigue': 'Con el camión ya recto, acelera.', fin: 'La carga viva no se puede atar. Se conduce para ella: todo suave y con tiempo.' } },
      { n: 'Mal: entra rápido', ok: false, espera: 'choque',
        actores: [A({ nombre: 'A (tú, en el camión)', tipo: 'camion_ganado', color: BLANCO, u: -142, v: 70, vel: 70, atento: false, plan: [marca({ t: 1 }, 'carga'), marca({ u: -22 }, 'enCurva'), { cuando: { u: 0 }, haz: 'carril', a: 1, orilla: -2.1, dur: 2.6, int: false, cede: false, suceso: 'seAbre' }] }), C({ sentido: -1, u: 192, v: 60, vel: 60, reac: 0.9 })],
        textos: { inicio: 'Llevas un camión con vacas. Se acerca una curva a la derecha.', 'A:carga': 'Las vacas van de pie. A no afloja.', 'A:enCurva': 'Entra a 70. Todo el peso se va hacia la izquierda.', 'A:seAbre': 'El camión se abre y pisa el otro carril.', choque: 'C venía por el suyo.', fin: 'Con una carga que se mueve, la velocidad de otras veces no vale. Se frena antes de la curva, no dentro.' } },
    ],
  },
  {
    id: 'AN-13', grupo: 'animales', corto: 'Un coche de caballos', titulo: 'Un coche de caballos en la carretera', via: { ...CONV, vista: 180, encuadre: 55, arcen: 1 }, yo: 'A', dur: 28,
    norma: 'RGC arts. 85.4 (en vigor desde el 1/10/2026) y 36.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera, se abre y pasa despacio', ok: true,
        actores: [A({ u: -120, v: 82, vel: 82, plan: [marca({ t: 1 }, 've'), { cuando: { t: 1.6 }, haz: 'adelanta', a: 'K', vel: 58, despues: 60, vuelve: 14 }] }), { id: 'K', nombre: 'Coche de caballos', tipo: 'carruaje', color: PARDO, u: 0, v: 10, vel: 10, orilla: 0.7 }, C({ sentido: -1, u: 128, v: 70, vel: 70 })],
        cola: 3, textos: { inicio: 'Delante, un coche de caballos, a 10 por hora.', 'A:ve': 'El carruaje va muy despacio. A frena con tiempo y mira si viene alguien.', 'A:esperaFrente': 'Viene C. A se queda detrás.', 'A:saleAdelantar': 'Pasa C. Ahora sí: A sale por la izquierda.', 'A:vuelve': 'Le ha dejado el carril entero y ha pasado por debajo de 70.', fin: 'Con vehículos de tracción animal: metro y medio como mínimo y, fuera de poblado, 20 menos que el límite.' } },
      { n: 'Mal: pasa rozando y a 85', ok: false, espera: 'A:pasaCerca',
        actores: [A({ u: -120, v: 82, vel: 85, atento: false, plan: [marca({ t: 1 }, 've'), { cuando: { cerca: ['K', 62] }, haz: 'carril', a: 1, orilla: -1.4, dur: 1.7, int: false, cede: false, suceso: 'seCuela' }, { cuando: { delante: ['K', 12] }, haz: 'carril', a: 1, orilla: 0, dur: 2, int: false }] }), { id: 'K', nombre: 'Coche de caballos', tipo: 'carruaje', color: PARDO, u: 0, v: 10, vel: 10, orilla: 0.7 }, C({ sentido: -1, u: 128, v: 70, vel: 70 })],
        cola: 3, textos: { inicio: 'Delante, un coche de caballos, a 10 por hora.', 'A:ve': 'A no quiere frenar.', 'A:seCuela': 'Viene C. A se cuela entre los dos.', 'A:pasaCerca': 'Pasa a menos de metro y medio del carruaje y a más de 80.', fin: 'Dos caballos, asustados por un coche que roza, tiran hacia donde sea. Y el que va detrás no los puede sujetar.' } },
    ],
  },
  {
    id: 'AN-14', grupo: 'animales', corto: 'Jinetes que cruzan', titulo: 'Un grupo a caballo cruza la carretera', via: { ...CONV, vmax: 70, vista: 110, encuadre: 40 }, yo: 'A', dur: 28,
    norma: 'RGC arts. 45, 46.1 y 127.1 (letras d y f). Quién puede parar el tráfico: art. 141', fuente: 'Consejo de seguridad e interpretación',
    variantes: [
      { n: 'Bien: espera al último', ok: true,
        actores: [A({ u: -96, v: 66, vel: 66, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 34, suceso: 'afloja2' }, { haz: 'para', u: 4, dec: 1.4, hasta: { tras: 'J5:llega', mas: 1 } }, { haz: 'vel', v: 25, suceso: 'sigue' }] }), persona('H', 'Guía', { modelo: 'adulto3', chaleco: true, camino: [[10.8, 7.5], [10.8, 4.6]], vel: 5, t0: 0.4 }), ...cruzanJ(4.4), C({ sentido: -1, u: 120, v: 55, vel: 55, plan: [{ haz: 'para', u: 28, dec: 1.5, hasta: { tras: 'J5:llega', mas: 1.5 } }] })],
        cola: 4, textos: { inicio: 'Alguien con chaleco se asoma al arcén y avisa de que hay que parar.', 'A:afloja2': 'A frena sin preguntar por qué.', 'J1:cruza': 'Es una ruta a caballo. Cruzan cinco.', 'A:para': 'A se para lejos y se queda quieto, sin pitar.', 'J5:llega': 'Ha pasado el último.', 'A:sigue': 'A arranca despacio.', fin: 'Puede que quien avisa no sea un agente. Da igual: hay animales en la calzada y hay que pararse.' } },
      { n: 'Mal: aprovecha un hueco', ok: false, espera: 'choque',
        actores: [A({ u: -96, v: 66, vel: 66, atento: false, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 34, suceso: 'afloja2' }, { haz: 'para', u: 4, dec: 1.4, hasta: { t: 11.8 } }, { haz: 'vel', v: 40, suceso: 'arranca' }] }), persona('H', 'Guía', { modelo: 'adulto3', chaleco: true, camino: [[10.8, 7.5], [10.8, 4.6]], vel: 5, t0: 0.4 }), ...cruzanJ(4.4), C({ sentido: -1, u: 120, v: 55, vel: 55, plan: [{ haz: 'para', u: 28, dec: 1.5, hasta: { tras: 'J5:llega', mas: 1.5 } }] })],
        textos: { inicio: 'Alguien con chaleco se asoma al arcén y avisa de que hay que parar.', 'A:afloja2': 'A frena.', 'J1:cruza': 'Es una ruta a caballo. Cruzan cinco.', 'A:arranca': 'Han pasado tres. A ve un hueco y arranca.', choque: 'El caballo que se quedaba solo ha apretado el paso.', fin: 'Los caballos no quieren quedarse atrás. Si unos han pasado, los demás irán detrás, haya coche o no.' } },
    ],
  },
  {
    id: 'AN-15', grupo: 'animales', corto: 'Caballos en el arcén', titulo: 'Remolque averiado con los caballos fuera', via: { ...CONV, vista: 160, encuadre: 45, arcen: 2.5 }, yo: 'A', dur: 24,
    norma: 'RGC arts. 88.1 (en vigor desde el 1/10/2026), 130 y 127.2', fuente: 'Norma y consejo de seguridad',
    variantes: [
      { n: 'Bien: se abre, despacio y sin ruido', ok: true,
        actores: [A({ u: -130, v: 85, vel: 85, plan: [marca({ t: 0.9 }, 've'), { cuando: { t: 1.8 }, haz: 'vel', v: 45, suceso: 'afloja2' }, { cuando: { cerca: ['R', 46] }, haz: 'carril', a: 1, orilla: -2.1, dur: 2.6, avisa: 1.6, suceso: 'seAbre' }, { cuando: { delante: ['R', 14] }, haz: 'carril', a: 1, orilla: 0, dur: 2.4, suceso: 'vuelve2' }, { haz: 'vel', v: 75 }] }), ...AVERIA, { id: 'Q', nombre: 'Caballo', tipo: 'caballo', modelo: 'castano', color: PARDO, camino: [[15.6, 6.6], [15.6, 6.61]], vel: 0.5 }, C({ sentido: -1, u: 90, v: 62, vel: 62 })],
        cola: 3, textos: { inicio: 'Una luz amarilla parpadea en el arcén.', 'A:ve': 'Un remolque averiado, con una persona y un caballo fuera.', 'A:afloja2': 'A baja mucho la velocidad. Un caballo suelto puede salir por cualquier lado.', 'A:seAbre': 'Ha pasado C. A se separa todo lo que puede.', 'A:vuelve2': 'Pasa sin pitar ni acelerar, y vuelve a su sitio.', fin: 'Al pasar junto a un averiado: metro y medio y 20 menos que el límite. Con animales fuera, todavía menos.' } },
      { n: 'Mal: pasa rápido y pegado', ok: false, espera: 'choque',
        actores: [A({ u: -130, v: 85, vel: 85, atento: false, plan: [marca({ t: 0.9 }, 've'), marca({ cerca: ['R', 88] }, 'pita')] }), ...AVERIA, { id: 'Q', nombre: 'Caballo', tipo: 'caballo', modelo: 'castano', color: PARDO, camino: [[15.6, 6.6], [15.7, 2.2], [15.9, -3]], vel: 11, cuando: { cerca: ['A', 53] } }, C({ sentido: -1, u: 90, v: 62, vel: 62 })],
        textos: { inicio: 'Una luz amarilla parpadea en el arcén.', 'A:ve': 'Un remolque averiado, con una persona y un caballo fuera.', 'A:pita': 'A no afloja, y encima pita.', 'Q:cruza': 'El caballo se asusta y sale a la calzada.', choque: 'A 85 no hay nada que hacer.', fin: 'El bocinazo lo espantó y la velocidad hizo el resto. Con un animal en el arcén se pasa como si ya estuviera cruzando.' } },
    ],
  },
];
// ---------- Las que pasan en un cruce o en una glorieta ----------
const arco = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [+(cx + r * Math.cos(a)).toFixed(2), +(cy + r * Math.sin(a)).toFixed(2)]; });
const v = (x, y = {}) => ({ llega: x, linea: 18, giro: 16, cruza: x, sale: x, ...y });
// la pala no puede dar la vuelta a la glorieta: gira a la izquierda por delante de la isleta, en contra del sentido, con el paso cortado
const CONTRA = [[-120, -2], [-58, -2], [-46, -0.5], ...arco(-34, 34, 33, -90, 0), [2.2, 60], [2.2, 150]];
const pala2 = x => largo('Transporte de pala', 'pala', { ruta: { traza: [CONTRA], radio: 9, int: 'izq' }, s0: 106, v0: 18, vel: { llega: 18, anillo: 18, sale: 18 }, cede: false, atento: false, mira: false, ...x });
const pil2 = x => piloto({ ruta: { traza: [CONTRA], radio: 9, int: 'izq' }, s0: 150, v0: 18, vel: { llega: 18, anillo: 18, sale: 20 }, cede: false, atento: false, mira: false, ...x });
const CORTA = [{ que: 'operario', brazo: NORTE, en: [49, 11], mira: 0, cara: [[0, 'stop'], [26.5, 'paso']] }, { que: 'operario', brazo: SUR, en: [27, 11], mira: 0, cara: [[0, 'stop'], [26.5, 'paso']] }];
VL.push(
  {
    id: 'VL-02', grupo: 'largos', corto: 'Pala en una glorieta', titulo: 'Una pala de aerogenerador cruza la glorieta', glorieta: { carriles: 2 }, urbana: false, yo: 'A', dur: 30,
    norma: 'RGC arts. 141.1 y 141.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera donde le paran', ok: true, pintadas: CORTA,
        actores: [A({ ruta: { entra: NORTE, salidas: 2 }, s0: 0, v0: 36, vel: v(36, { anillo: 24 }), paraEn: [{ s: 34, hasta: 27 }], avisos: [{ t: 17, suceso: 'barre' }, { t: 27.2, suceso: 'sigue' }] }), pala2(), pil2(), B({ ruta: { entra: SUR, salidas: 1 }, s0: 0, v0: 36, vel: v(36), paraEn: [{ s: 38, hasta: 27.5 }] })],
        textos: { inicio: 'Una pala de aerogenerador va a cruzar la glorieta. No puede dar la vuelta: va a ir en contra, por delante de la isleta.', 'A:para': 'Una persona del acompañamiento para a A lejos de la glorieta, no en la línea.', 'G:entra': 'Entra el camión. La punta de la pala va 49 metros más atrás.', 'A:barre': 'La pala recorta por dentro y pasa por encima de la línea de ceda el paso.', 'A:sigue': 'Ha pasado la punta. Giran la paleta y A sigue.', fin: 'Si A se hubiera parado en la línea, como siempre, estaría debajo. Se espera donde digan.' } },
      { n: 'Mal: avanza hasta la línea', ok: false, espera: 'choque', pintadas: CORTA,
        actores: [A({ ruta: { entra: NORTE, salidas: 2 }, s0: 0, v0: 36, vel: v(36, { anillo: 24 }), paraEn: [{ s: 64, hasta: 99 }], avisos: [{ t: 3.4, suceso: 'ignora' }] }), pala2(), pil2(), B({ ruta: { entra: SUR, salidas: 1 }, s0: 0, v0: 36, vel: v(36), paraEn: [{ s: 38, hasta: 27.5 }] })],
        textos: { inicio: 'Una pala de aerogenerador va a cruzar la glorieta. No puede dar la vuelta: va a ir en contra, por delante de la isleta.', 'A:ignora': 'Le enseñan el stop, pero A piensa: ya pararé en la línea.', 'A:para': 'Se para en la línea de ceda el paso. Parece un buen sitio.', 'G:sale': 'El camión ya ha salido. La pala, todavía no.', choque: 'El remolque recorta y se lo lleva por delante.', fin: 'La glorieta parecía libre, pero la parte de atrás de un transporte así pasa por donde menos lo esperas.' } },
    ],
  },
  {
    id: 'VL-05', grupo: 'largos', corto: 'Góndola a la derecha', titulo: 'La góndola gira a la derecha desde el carril izquierdo', cruce: { carriles: 2, w: 3.5, rc: 7 }, yo: 'A', dur: 26,
    norma: 'RGC arts. 75.1 y 76.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: no se mete en el hueco', ok: true,
        actores: [A({ ruta: { entra: SUR, gira: 'der', cEnt: 1, cSal: 1 }, dLin: 74, v0: 40, vel: v(40, { giro: 18 }), paraEn: [{ dLin: 27, hasta: 11.8 }], avisos: [{ t: 2, suceso: 'hueco' }, { t: 10.2, suceso: 'barre' }] }), largo('Góndola con excavadora', 'gondola', { ruta: { entra: SUR, gira: 'der', cEnt: 0, cSal: 0, intDesde: 70 }, dLin: 32, v0: 22, vel: v(22, { giro: 9 }), ignora: ['A'] }), C({ ruta: { entra: NORTE, cEnt: 1 }, dLin: 40, vel: v(35) })],
        textos: { inicio: 'Delante, una góndola con una excavadora. Va por el carril izquierdo, con el intermitente derecho.', 'A:hueco': 'A la derecha queda un carril vacío. No es para A: lo necesita la góndola para girar.', 'G:gira': 'La cabina gira. El remolque va por otro sitio, mucho más cerrado.', 'A:barre': 'Las ruedas de atrás de la góndola pasan justo por el hueco.', 'A:entra': 'Ha salido entera. Ahora le toca a A.', fin: 'Un vehículo largo que se abre no te deja sitio: lo está usando. Mira su intermitente y espera detrás.' } },
      { n: 'Mal: ve sitio y se cuela', ok: false, espera: 'choque',
        actores: [A({ ruta: { entra: SUR, gira: 'der', cEnt: 1, cSal: 1 }, dLin: 74, v0: 34, vel: v(34, { giro: 14 }), atento: false, cede: false, avisos: [{ t: 2, suceso: 'hueco' }, { t: 5.4, suceso: 'seMete' }] }), largo('Góndola con excavadora', 'gondola', { ruta: { entra: SUR, gira: 'der', cEnt: 0, cSal: 0, intDesde: 70 }, dLin: 32, v0: 22, vel: v(22, { giro: 9 }), ignora: ['A'] }), C({ ruta: { entra: NORTE, cEnt: 1 }, dLin: 40, vel: v(35) })],
        textos: { inicio: 'Delante, una góndola con una excavadora. Va por el carril izquierdo, con el intermitente derecho.', 'A:hueco': 'A la derecha queda un carril vacío. A cree que le da tiempo.', 'A:seMete': 'Se mete por dentro de la góndola.', choque: 'El remolque se cierra y no deja sitio.', fin: 'Con la cabina girada, quien conduce la góndola no ve ese lado: el espejo enseña la carga. A se metió donde nadie podía verlo.' } },
    ],
  },
  {
    id: 'VL-08', grupo: 'largos', corto: 'Intermitentes tapados', titulo: 'Un tractor frena y no se le ve el intermitente', cruce: { forma: 'T', falta: SUR, carriles: 1, tierra: [NORTE] }, yo: 'A', dur: 24,
    norma: 'RGC arts. 14.1.d, 74.1, 84.2 y 87.1.c', fuente: 'Norma y consejo de seguridad',
    variantes: [
      { n: 'Bien: duda y no adelanta', ok: true,
        actores: [A({ ruta: { entra: OESTE }, dLin: 122, v0: 62, vel: v(62), hueco: 2, ordenes: [{ en: -92, v: 32 }], avisos: [{ t: 0.9, suceso: 'frena' }] }), largo('Tractor con remolque', 'tractor_remolque', { modelo: 'tapado', color: 0x2f7a3a, ruta: { entra: OESTE, gira: 'izq' }, dLin: 28, v0: 25, vel: v(25, { giro: 10 }) })],
        textos: { inicio: 'Delante va un tractor con un remolque cargado de paja. No se le ven las luces de atrás.', 'A:frena': 'El tractor frena y hay un camino a la izquierda. A no sabe qué va a hacer, así que espera.', 'G:gira': 'El tractor giraba a la izquierda. Llevaba el intermitente puesto, pero la paja y el barro lo tapan.', 'A:entra': 'El tractor ya está en el camino. A sigue.', fin: 'Si algo lento frena sin motivo cerca de un camino, cuenta con que gire. En un cruce como este, además, no se adelanta.' } },
      { n: 'Mal: aprovecha que frena', ok: false, espera: 'choque',
        actores: [A({ ruta: { entra: OESTE, lat: [[86, 0], [48, -3.5], [-14, -3.5], [-36, 0]] }, dLin: 122, v0: 62, vel: v(62), atento: false, cede: false, mira: false, avisos: [{ t: 0.9, suceso: 'frena' }] }), largo('Tractor con remolque', 'tractor_remolque', { modelo: 'tapado', color: 0x2f7a3a, ruta: { entra: OESTE, gira: 'izq' }, dLin: 28, v0: 25, vel: v(25, { giro: 10 }), ignora: ['A'] })],
        textos: { inicio: 'Delante va un tractor con un remolque cargado de paja. No se le ven las luces de atrás.', 'A:frena': 'El tractor frena. A ve la ocasión de pasarlo.', 'A:desvia': 'Sale a adelantar al tractor justo antes del camino.', 'G:gira': 'El tractor gira a la izquierda.', choque: 'A no vio ningún intermitente. No se podía ver.', fin: 'La carga no puede tapar las luces, y ese es fallo del tractor. Pero adelantar junto a un cruce es fallo de A.' } },
    ],
  },
  {
    id: 'VL-09', grupo: 'largos', corto: 'Hormigonera y bici', titulo: 'Conduces una hormigonera: lo que no ves a tu derecha', cruce: { carriles: 1, w: 3.8, bici: 'ns', rc: 7 }, yo: 'A', dur: 24,
    norma: 'RGC art. 64.2.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: mira, espera y gira', ok: true,
        actores: [A({ nombre: 'A (tú, en la hormigonera)', tipo: 'hormigonera', color: BLANCO, ruta: { entra: SUR, gira: 'der' }, dLin: 40, v0: 28, vel: v(28, { giro: 10 }), avisos: [{ t: 6.6, suceso: 'espejo' }] }), { id: 'K', nombre: 'Ciclista', tipo: 'ciclista', color: 0xe08a1e, ruta: { entra: SUR, cEnt: 'bici' }, dLin: 44, v0: 19, vel: { llega: 19, cruza: 19, sale: 19 }, atento: false }],
        textos: { inicio: 'Conduces una hormigonera de cuatro ejes. Vas a girar a la derecha y a tu lado hay un carril bici.', 'A:cedeBici': 'Hay un ciclista a la derecha. A afloja y no lo pierde de vista.', 'A:espejo': 'En un momento, la bici desaparece de los espejos. Sigue ahí, pegada a la cabina.', 'A:para': 'A espera antes de girar.', 'K:sale': 'El ciclista ha pasado.', 'A:gira': 'Otra mirada a los espejos y gira despacio.', fin: 'Si has visto una bici y ya no la ves, está en tu ángulo muerto. No se gira hasta verla pasar.' } },
      { n: 'Mal: gira sin mirar otra vez', ok: false, espera: 'choque',
        actores: [A({ nombre: 'A (tú, en la hormigonera)', tipo: 'hormigonera', color: BLANCO, ruta: { entra: SUR, gira: 'der' }, dLin: 40, v0: 28, vel: v(28, { giro: 10 }), cedeBici: false, atento: false, cede: false, avisos: [{ t: 1.9, suceso: 'mira' }, { t: 5.2, suceso: 'espejo' }] }), { id: 'K', nombre: 'Ciclista', tipo: 'ciclista', color: 0xe08a1e, ruta: { entra: SUR, cEnt: 'bici' }, dLin: 44, v0: 19, vel: { llega: 19, cruza: 19, sale: 19 }, atento: false }],
        textos: { inicio: 'Conduces una hormigonera de cuatro ejes. Vas a girar a la derecha y a tu lado hay un carril bici.', 'A:mira': 'A ha visto a un ciclista hace un momento.', 'A:espejo': 'La cabina empieza a girar y el espejo ya no enseña el carril bici. A piensa que la bici se ha ido.', 'A:gira': 'Gira.', choque: 'La bici seguía recta. El camión se cierra y le da con las ruedas de atrás.', fin: 'El ciclista que sigue recto tiene prioridad sobre quien gira. Y que no se vea no quiere decir que no esté.' } },
    ],
  },
  {
    id: 'VL-12', grupo: 'largos', corto: 'No partas el convoy', titulo: 'Pasa el coche piloto: detrás viene el camión', cruce: { forma: 'T', falta: NORTE, carriles: 1, senal: ['', '', '', 'stop'] }, yo: 'A', dur: 26, urbana: false,
    norma: 'Señal R-2; RGC arts. 56.5 y 58.1, y anexo III (50 m entre el piloto y el transporte)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a que pase entero', ok: true,
        actores: [A({ ruta: { entra: SUR, gira: 'izq' }, dLin: 26, v0: 35, vel: v(35, { sale: 40 }), paraEn: [{ dLin: 0, hasta: 14 }], avisos: [{ t: 1.4, suceso: 'aviso' }] }), piloto({ ruta: { entra: OESTE }, dLin: 62, v0: 42, vel: v(42) }), largo('Góndola con excavadora', 'gondola', { ruta: { entra: OESTE }, dLin: 118, v0: 42, vel: v(42) }), C({ ruta: { entra: ESTE }, dLin: 112, vel: v(45) })],
        textos: { inicio: 'A sale de una carretera con stop. Por la izquierda viene un coche piloto con luces amarillas.', 'A:aviso': 'Lleva el cartel ESPECIAL. No viene solo.', 'A:para': 'A se para en el stop.', 'P:sale': 'Pasa el piloto. Queda un hueco de unos 50 metros, pero no es un hueco: es el convoy.', 'G:sale': 'Ahí está la góndola.', 'A:entra': 'Ha pasado entera y no viene nadie. Ahora sí.', fin: 'Entre el coche piloto y el camión van 50 metros o más. Esa distancia es suya, no un sitio para salir.' } },
      { n: 'Mal: sale entre los dos', ok: false, espera: 'G:para',
        actores: [A({ ruta: { entra: SUR, gira: 'izq' }, dLin: 26, v0: 35, vel: v(35, { sale: 40 }), paraEn: [{ dLin: 0, hasta: 7.9 }, { dLin: -5.6, desde: 8, hasta: 99 }], avisos: [{ t: 1.4, suceso: 'aviso' }], cede: false, atento: false }), piloto({ ruta: { entra: OESTE }, dLin: 62, v0: 42, vel: v(42) }), largo('Góndola con excavadora', 'gondola', { ruta: { entra: OESTE }, dLin: 118, v0: 42, vel: v(42) }), C({ ruta: { entra: ESTE }, dLin: 112, vel: v(45) })],
        textos: { inicio: 'A sale de una carretera con stop. Por la izquierda viene un coche piloto con luces amarillas.', 'A:aviso': 'Lleva el cartel ESPECIAL. A no lo lee.', 'A:para': 'A se para en el stop.', 'P:sale': 'Pasa el piloto y detrás queda un hueco.', 'A:entra': 'A sale. Pero por la derecha viene C y se queda en medio.', 'G:para': 'La góndola frena y se queda a un par de metros.', fin: 'Se ha librado por poco. Una góndola cargada pesa muchísimo y no se para como un turismo.' } },
    ],
  },
);
VL.sort((a, b) => (a.id < b.id ? -1 : 1));
export const ESCENAS_LARGOS = [...VL, ...AN];
