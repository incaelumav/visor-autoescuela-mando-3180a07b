// escenas_conductor.js — las 10 escenas del grupo «El conductor» (CO-01 a CO-10): lo que le pasa a quien conduce y lo que se pierde de la calle.
// «ayudas» (escena o versión) enseña lo que mira y lo que se pierde: mirada (dónde mira, y en rojo los metros que hace sin mirar), estrecha (campo de visión que se cierra),
// reaccion (dónde habría empezado a frenar alguien atento y dónde ha empezado A). Ver ayudas.js. El móvil (V-07), el alcohol (V-08), el sueño de madrugada (TE-12) y el despiste con el verde (RU-03) ya estaban: aquí no se repiten.
// Los segundos de reacción de «Mal» son EJEMPLOS: ni la DGT ni el BOE dan una cifra única para el cansancio, el calor o las medicinas. Lo que sí dice la DGT va citado en D\CASOS_coches_de_ahora_y_conductor.md.
// Normas miradas en el texto consolidado del BOE: RGC 3.1, 17.1, 18.1, 27.1, 29.1, 45, 46.1, 53.1, 54.1, 56.5, 65.1, 74.2, 117.1, 132.1. Textos propios. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, OSCURO = 0x22242a, MORADO = 0x8a5fc7;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3;
const v = k => ({ llega: k, linea: k, cruza: k, giro: Math.min(k, 20), sale: k });
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', modelo: 'peugeot_308', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const camion = x => ({ id: 'K', nombre: 'Camión', tipo: 'camion', color: BLANCO, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const frena = (tras, mas, dec = 5, hasta = 0) => ({ cuando: { tras, mas }, haz: 'frena', dec, hasta, suceso: 'frena' });
const CONV = { clase: 'convencional', vmax: 90, vista: 150, encuadre: 52, arcen: 1 };
const AUT = { clase: 'autovia', vmax: 120, vista: 190, encuadre: 60 };
const AVEN = { clase: 'calle', carriles: 2, vmax: 50, vista: 100, encuadre: 42 };
const DGT = 'Norma; DGT, distracciones';
const g = { grupo: 'conductor', yo: 'A', desdeDentro: true };
const parado = (id, u, color = GRIS, tipo = 'turismo') => ({ id, nombre: tipo === 'furgo' ? 'Furgoneta aparcada' : 'Coche aparcado', tipo, color, u, carril: 'aparca', parado: true, faros: 'no' });
const S13 = q => [{ tipo: 'S-13', q, d: -0.3 }, { tipo: 'S-13', q, d: -4.5, sale: true }];

export const GRUPOS_CONDUCTOR = [{ id: 'conductor', nombre: 'El conductor' }];
export const ESCENAS_CONDUCTOR = [
  { id: 'CO-01', ...g, corto: 'Pastilla para la alergia', titulo: 'Te has tomado una pastilla que da sueño', via: AVEN, dur: 22, golpe: 'Alcance',
    norma: 'RGC arts. 27.1, 17.1 y 45', fuente: 'Norma; DGT, medicamentos y conducción',
    variantes: [
      { n: 'Bien: conduce otra persona', ok: true, cola: 4, ayudas: { reaccion: { peligro: 'B:frena1' } },
        actores: [A({ u: -108, v: 48, vel: 48, plan: [marca({ t: 1.3 }, 'caja'), frena('B:frena1', 0.9, 4.2)] }), B({ u: -76, v: 48, vel: 48, plan: [{ cuando: { u: -32 }, haz: 'frena', dec: 5, hasta: 0, suceso: 'frena1' }] }), { id: 'F', nombre: 'Furgoneta en doble fila', tipo: 'furgo', color: BLANCO, u: 6, parado: true, luz: 'emerg' }],
        textos: { inicio: 'Primavera y alergia. La pastilla lleva en la caja un triángulo con un coche: «puede afectar a la conducción».', 'A:caja': 'Quien la ha tomado va de copiloto. Conduce su hermana.', 'B:frena1': 'B se encuentra una furgoneta en doble fila y frena.', 'A:frena': 'Ella reacciona enseguida.', fin: 'Ese dibujo no te prohíbe conducir: te avisa. No dejes la medicina; deja el coche, sobre todo los primeros días. Y pregunta en la farmacia.' } },
      { n: 'Mal: «es solo una pastilla»', ok: false, espera: 'choque', cola: 5, ayudas: { reaccion: { peligro: 'B:frena1' }, estrecha: [[0, 0.25], ['B:frena1', 0.45]] },
        actores: [A({ u: -108, v: 48, vel: 48, atento: false, plan: [marca({ t: 1.3 }, 'caja'), frena('B:frena1', 1.9, 4.8)] }), B({ u: -76, v: 48, vel: 48, plan: [{ cuando: { u: -32 }, haz: 'frena', dec: 5, hasta: 0, suceso: 'frena1' }] }), { id: 'F', nombre: 'Furgoneta en doble fila', tipo: 'furgo', color: BLANCO, u: 6, parado: true, luz: 'emerg' }],
        textos: { inicio: 'La misma pastilla, con el mismo triángulo en la caja. A ni lo ha mirado.', 'A:caja': 'Se encuentra bien, un poco adormilado. Conduce él.', 'B:frena1': 'B frena.', 'A:frena': 'A lo ve, pero el pie llega tarde.', choque: 'Un segundo de más, a 48, son 13 metros.', fin: 'Algunos antihistamínicos dan sueño y vuelven lentos los reflejos, y uno no lo nota. Los segundos de aquí son un ejemplo.' } } ] },

  { id: 'CO-02', ...g, corto: 'Discusión en el coche', titulo: 'Vais discutiendo y te saltas el stop', cruce: { forma: 'cruz', carriles: 1, senal: ['stop', '', 'stop', ''] }, dur: 26, golpe: 'Choque en el cruce',
    norma: 'RGC arts. 18.1, 56.5 y 132.1; señal R-2 (STOP)', fuente: DGT,
    variantes: [
      { n: 'Bien: «luego lo hablamos»', ok: true,
        actores: [A({ dLin: 58, vel: v(30), ruta: { entra: OESTE }, avisos: [{ t: 1.6, suceso: 'tono' }, { t: 3.4, suceso: 'corta' }] }), C({ dLin: 64, vel: v(30), ruta: { entra: SUR } })],
        textos: { inicio: 'A y su acompañante van hablando de dinero, y la conversación sube de tono.', 'A:tono': 'Cuando uno se enfada, mira la calle pero no la ve.', 'A:corta': '«Luego lo hablamos.» A se calla y vuelve a lo suyo: hay un stop.', 'A:stop': 'Parada completa. C pasa.', 'A:entra': 'Ahora sí.', fin: 'Lo que no se puede hablar tranquilo no se habla conduciendo. Se deja para luego o se para el coche.' } },
      { n: 'Mal: contesta mirándole', ok: false, espera: 'choque', ayudas: { mirada: [['A:tono', 'A:tono+3.4', 'copiloto', 'al acompañante']] },
        actores: [A({ dLin: 58, atento: false, cede: false, stop: false, ignora: ['C'], vel: v(30), ruta: { entra: OESTE }, avisos: [{ t: 3.2, suceso: 'tono' }] }), C({ dLin: 58, vel: v(30), atento: false, ruta: { entra: SUR } })],
        textos: { inicio: 'La misma conversación, en la misma calle.', 'A:tono': 'A se gira para contestar. En rojo, lo que recorre sin mirar.', choque: 'Había un stop. Ha pasado por delante de sus ojos y no lo ha visto.', fin: 'Tres segundos de discusión, casi 30 metros y un stop. No lo decidió: ni se enteró.' } } ] },

  { id: 'CO-03', ...g, corto: 'Niños atrás', titulo: 'Los niños se pelean atrás y viene una curva', via: { ...CONV, vista: 150, curva: { u0: -8, u1: 62, radio: 95, lado: 'der', vision: 60 }, linea: [[-60, 'preaviso'], [90, 'continua'], [1e9, 'discontinua']] }, dur: 24, golpe: 'Choque de frente',
    norma: 'RGC arts. 18.1, 29.1 y 117.1', fuente: DGT,
    variantes: [
      { n: 'Bien: no se gira', ok: true, cola: 5,
        actores: [A({ u: -132, v: 72, vel: 72, plan: [marca({ t: 1.4 }, 'jaleo'), { cuando: { t: 3.2 }, haz: 'vel', v: 56, suceso: 'voz' }, marca({ u: 74 }, 'para1')] }), C({ sentido: -1, u: 166, v: 62, vel: 62 })],
        textos: { inicio: 'Dos niños detrás, cada uno en su silla. Se pelean por un muñeco.', 'A:jaleo': 'Gritos, y un muñeco que vuela.', 'A:voz': 'A contesta sin girarse y afloja: viene una curva.', 'A:para1': 'Pasada la curva, si hace falta, buscará un sitio para parar.', fin: 'Atados en su silla no les pasa nada por pelearse un rato. Lo peligroso es que te gires tú. Si no se calman, para.' } },
      { n: 'Mal: se gira a poner orden', ok: false, espera: 'choque', cola: 5, ayudas: { mirada: [['A:gira1', 'A:gira1+2.9', 'atras', 'a los niños']] },
        actores: [A({ u: -132, v: 72, vel: 72, atento: false, plan: [marca({ t: 1.4 }, 'jaleo'), marca({ u: -52 }, 'gira1'), { cuando: { u: -10 }, haz: 'carril', orilla: -2.9, int: false, cede: false, dur: 2.6, suceso: 'recto' }] }), C({ sentido: -1, u: 166, v: 62, vel: 62 })],
        textos: { inicio: 'La misma carretera y la misma pelea.', 'A:jaleo': 'Gritos, y un muñeco que vuela.', 'A:gira1': 'A se gira para quitárselo. En rojo, los metros que nadie mira.', 'A:recto': 'La curva empieza y las manos siguen rectas.', choque: 'Por el otro carril venía C.', fin: 'Casi tres segundos de espaldas a la carretera: cerca de 60 metros. Una curva no espera a que acabes.' } } ] },

  { id: 'CO-04', ...g, corto: 'Con prisa', titulo: 'Llegas tarde y vas cambiando de carril', via: { ...AVEN, vista: 130, encuadre: 52 }, dur: 30, golpe: 'Choque con una moto',
    norma: 'RGC arts. 45, 74.2 y 3.1', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: tarde, pero entero', ok: true, cola: 18,
        actores: [A({ u: -122, v: 42, vel: 46, plan: [marca({ t: 1.4 }, 'tarde'), marca({ t: 4.2 }, 'llama')] }), B({ u: -92, v: 40, vel: 40 }), C({ carril: 2, u: -82, v: 44, vel: 44 }), { id: 'M', nombre: 'Moto', tipo: 'moto', color: OSCURO, carril: 2, u: -129, v: 50, vel: 49 }, { id: 'S', nombre: 'D, parado en la cola', tipo: 'turismo', color: BLANCO, u: 44, parado: true }, { id: 'T', nombre: 'E, parado en la cola', tipo: 'turismo', color: NARANJA, carril: 2, u: 44, parado: true }],
        textos: { inicio: 'A llega diez minutos tarde. Los dos carriles van a 40.', 'A:tarde': 'Aprieta el volante. Cambiarse de carril sería fácil.', 'A:llama': '«Llego cuando llegue.» Se queda donde está, con su distancia.', 'A:para': 'Semáforo al fondo: los dos carriles acaban en la misma cola.', fin: 'En ciudad manda el semáforo, no tu prisa. Lo que ganas cambiando de carril son segundos. Sal antes o avisa de que llegas tarde.' } },
      { n: 'Mal: zigzag', ok: false, espera: 'choque', cola: 6,
        actores: [A({ u: -122, v: 42, vel: 58, exceso: true, plan: [marca({ t: 1.4 }, 'tarde'), { cuando: { t: 3.9 }, haz: 'carril', a: 2, cede: false, avisa: 0.2, dur: 1.8, suceso: 'cuela' }] }), B({ u: -92, v: 40, vel: 40 }), C({ carril: 2, u: -82, v: 44, vel: 44 }), { id: 'M', nombre: 'Moto', tipo: 'moto', color: OSCURO, carril: 2, u: -129, v: 50, vel: 49, reac: 1.2 }, { id: 'S', nombre: 'D, parado en la cola', tipo: 'turismo', color: BLANCO, u: 44, parado: true }, { id: 'T', nombre: 'E, parado en la cola', tipo: 'turismo', color: NARANJA, carril: 2, u: 44, parado: true }],
        textos: { inicio: 'La misma calle y los mismos diez minutos de retraso.', 'A:tarde': 'Se pega al de delante y busca hueco.', 'A:cuela': 'Ve medio hueco en el otro carril y se mete.', choque: 'En ese hueco había una moto.', fin: 'Quien tiene prisa ve huecos y no ve motos. Y al fondo había un semáforo: iba a parar igual que los demás.' } } ] },

  { id: 'CO-05', ...g, corto: 'Calor dentro del coche', titulo: 'Treinta y cinco grados dentro y un atasco delante', via: { ...AUT }, dur: 24, golpe: 'Alcance',
    norma: 'RGC arts. 17.1, 45 y 54.1', fuente: 'Norma; revista de la DGT, conducir con calor',
    variantes: [
      { n: 'Bien: coche fresco y descansado', ok: true, cola: 4, ayudas: { termometro: 22 },
        actores: [A({ u: -175, v: 96, vel: 96, plan: [marca({ t: 1.3 }, 'fresco'), marca({ cerca: ['B', 90] }, 'cola1'), { cuando: { tras: 'A:cola1', mas: 0.9 }, haz: 'frena', dec: 4.3, hasta: 14, suceso: 'frena' }, { haz: 'vel', v: 14 }] }), B({ u: 30, v: 14, vel: 14, luz: 'emerg' }), camion({ carril: 2, u: 38, v: 14, vel: 14 })],
        textos: { inicio: 'Agosto, tres de la tarde. A ha ventilado el coche antes de salir y lleva el aire a 22 grados.', 'A:fresco': 'Ha parado hace una hora a beber agua.', 'A:cola1': 'Un atasco. El último lleva puestas las luces de emergencia.', 'A:frena': 'Lo ve pronto y frena suave.', fin: 'La DGT aconseja llevar el coche entre 21 y 23 grados, beber agua y evitar las horas de más calor.' } },
      { n: 'Mal: 35 grados y sin parar', ok: false, espera: 'choque', cola: 5, ayudas: { termometro: 35, reaccion: { peligro: 'A:cola1' }, estrecha: 0.4 },
        actores: [A({ u: -175, v: 96, vel: 96, atento: false, plan: [marca({ t: 1.3 }, 'fresco'), marca({ cerca: ['B', 90] }, 'cola1'), { cuando: { tras: 'A:cola1', mas: 2.4 }, haz: 'frena', dec: 6.4, hasta: 0, suceso: 'frena' }] }), B({ u: 30, v: 14, vel: 14, luz: 'emerg' }), camion({ carril: 2, u: 38, v: 14, vel: 14 })],
        textos: { inicio: 'La misma tarde. El coche ha estado al sol y dentro hay 35 grados.', 'A:fresco': 'Suda, tiene sed y lleva tres horas seguidas.', 'A:cola1': 'El atasco está ahí, a la vista. A lo mira y no cae en la cuenta.', 'A:frena': 'Frena a fondo, muy tarde.', choque: 'Alcanza al último de la cola.', fin: 'Con calor se deja de ver parte de las señales y se cometen más errores. El cuerpo avisa: para, bebe y refresca el coche.' } } ] },

  { id: 'CO-06', ...g, corto: 'Has dormido poco', titulo: 'Has dormido cuatro horas y son las cuatro de la tarde', via: { ...AUT, deceleracion: { u0: -60, u1: 40, ramal: 300 } }, dur: 26, golpe: 'Alcance a un camión',
    norma: 'RGC arts. 17.1 y 45', fuente: 'Norma; DGT, conducir con sueño o cansancio',
    variantes: [
      { n: 'Bien: sale y duerme', ok: true, cola: 6,
        actores: [A({ u: -185, v: 104, vel: 104, plan: [marca({ t: 1.4 }, 'pesan'), { cuando: { t: 3.4 }, haz: 'vel', v: 84, suceso: 'decide' }, { cuando: { u: -52 }, haz: 'carril', a: 'decel', dur: 3, avisa: 1.4, suceso: 'sale1' }, { haz: 'vel', v: 40 }] }), camion({ u: -98, v: 72, vel: 72 })],
        textos: { inicio: 'A ha dormido cuatro horas. Después de comer, la autovía es toda igual.', 'A:pesan': 'Le pesan los párpados y no recuerda la última salida: son señales de sueño.', 'A:decide': 'No espera a que se le pase. La próxima área de servicio es para él.', 'A:sale1': 'Intermitente y fuera. Siesta de 20 o 30 minutos.', fin: 'De tres a cinco de la madrugada y de dos a cuatro de la tarde el cuerpo pide dormir. Ni el café ni la ventanilla lo arreglan: dormir, sí.' } },
      { n: 'Mal: da una cabezada', ok: false, espera: 'choque', cola: 5, ayudas: { mirada: [['A:cierra', 'A:cierra+3.4', 'cerrados', 'nada: va dormido']], parpados: [[0, 0], [1.4, 0], [2, 0.45], [2.6, 0.1], [3.4, 0.15], [3.9, 0.6], [4.3, 0.2]] },
        actores: [A({ u: -185, v: 104, vel: 104, distancia: 0.7, alcance: [[0, 400], [4.6, 0], [8, 400]], reac: 1, plan: [marca({ t: 1.4 }, 'pesan'), marca({ t: 4.6 }, 'cierra'), marca({ t: 8.05 }, 'abre')] }), camion({ u: -98, v: 72, vel: 72 })],
        textos: { inicio: 'La misma autovía y las mismas cuatro horas de sueño.', 'A:pesan': '«Queda poco.» Sube la música.', 'A:cierra': 'Se le cierran los ojos. Tres segundos.', 'A:abre': 'Los abre. El camión está encima.', choque: 'Ni ha frenado a tiempo ni sabe qué ha pasado.', fin: 'A 104 son casi cien metros dormido. A eso se le llama microsueño, y quien lo tiene cree que solo ha parpadeado.' } } ] },

  { id: 'CO-07', ...g, corto: 'El copiloto y el vídeo', titulo: '«¡Mira, mira!»: el copiloto te enseña un vídeo', cruce: { forma: 'cruz', carriles: { eo: 2, ns: 1 }, flechas: false, senal: ['', 'ceda', '', 'ceda'], pasos: [OESTE] }, dur: 26, golpe: 'Atropello', senales: S13(OESTE), marcas: [{ tipo: 'linea', brazo: OESTE, a0: 19, a1: 58 }],
    norma: 'RGC arts. 18.1, 46.1.b y 65.1.a', fuente: DGT,
    variantes: [
      { n: 'Bien: «luego me lo enseñas»', ok: true,
        actores: [A({ dLin: 49, vel: v(30), hastaAcera: true, ordenes: [{ en: -26, v: 20 }, { en: 3, v: 30 }], ruta: { entra: OESTE, cEnt: 0 }, avisos: [{ t: 1.6, suceso: 'mira' }, { t: 3.2, suceso: 'luego' }] }), { id: 'P', nombre: 'Peatona', tipo: 'peaton', modelo: 'mayor', color: MORADO, dLin: 1.3, vel: { anda: 4 }, atento: false, ruta: { cruza: OESTE, lado: 'der', llega: 'frente', sigue: 'frente', antes: 8, despues: 8 } }, { id: 'K1', nombre: 'Coche aparcado', tipo: 'turismo', color: GRIS, faros: 'no', ruta: { fijo: { brazo: OESTE, a: 25, b: 6.35, sentido: 'llega' } } }],
        textos: { inicio: 'Tarde de sábado. El copiloto se ríe con un vídeo.', 'A:mira': '«¡Mira, mira!», y le pone el móvil delante.', 'A:luego': '«Luego me lo enseñas.» A no aparta la vista: hay un paso de peatones.', 'A:para': 'Una señora cruza. A espera.', fin: 'El copiloto también conduce: avisa, busca la calle, contesta mensajes. Lo que no hace es enseñarte un vídeo.' } },
      { n: 'Mal: mira el vídeo', ok: false, espera: 'choque', ayudas: { mirada: [['A:mira', 'A:mira+3.6', 'copiloto', 'el móvil del copiloto']] },
        actores: [A({ dLin: 49, vel: v(30), veA: [[0, 60], [1.6, 0], [5.2, 60]], reac: 1, ruta: { entra: OESTE, cEnt: 0 }, avisos: [{ t: 1.6, suceso: 'mira' }] }), { id: 'P', nombre: 'Peatona', tipo: 'peaton', modelo: 'mayor', color: MORADO, dLin: 1.3, vel: { anda: 4 }, atento: false, ruta: { cruza: OESTE, lado: 'der', llega: 'frente', sigue: 'frente', antes: 8, despues: 8 } }, { id: 'K1', nombre: 'Coche aparcado', tipo: 'turismo', color: GRIS, faros: 'no', ruta: { fijo: { brazo: OESTE, a: 25, b: 6.35, sentido: 'llega' } } }],
        textos: { inicio: 'La misma calle y el mismo vídeo.', 'A:mira': '«¡Mira, mira!», y A mira. En rojo, los metros que hace sin ver la calle.', choque: 'La señora ya estaba cruzando.', fin: 'El móvil no era suyo ni lo tenía en la mano. Da igual: los ojos estaban ahí, y no en el paso.' } } ] },

  { id: 'CO-08', ...g, corto: 'Perro suelto', titulo: 'El perro va suelto y salta al asiento de delante', via: { ...AVEN, carriles: 1, aparca: { u0: -10, u1: 60 } }, dur: 22, golpe: 'Choque con una furgoneta aparcada',
    norma: 'RGC art. 18.1', fuente: 'Norma; DGT, viajar con tu mascota',
    variantes: [
      { n: 'Bien: atado, atrás', ok: true, cola: 9,
        actores: [A({ u: -92, v: 44, vel: 44, plan: [marca({ t: 1.4 }, 'va'), marca({ t: 3.4 }, 'ladra')] }), C({ sentido: -1, u: 92, v: 42, vel: 42 }), parado('F', 16, BLANCO, 'furgo'), parado('K', 32, ROJO)],
        textos: { inicio: 'A lleva a su perro. Va en el asiento de atrás, con su arnés enganchado al cinturón.', 'A:va': 'Puede tumbarse y mirar por la ventanilla. Lo que no puede es venirse delante.', 'A:ladra': 'Ve a otro perro y ladra. A ni se mueve.', fin: 'Arnés, transportín o separador. Así no molesta a quien conduce y, en un frenazo, no sale disparado.' } },
      { n: 'Mal: suelto', ok: false, espera: 'choque', cola: 5, ayudas: { mirada: [['A:salta', 'A:salta+3.4', 'copiloto', 'al perro']] },
        actores: [A({ u: -92, v: 44, vel: 44, atento: false, plan: [marca({ t: 1.4 }, 'va'), marca({ t: 5.4 }, 'salta'), { cuando: { t: 5.8 }, haz: 'carril', orilla: 1.7, int: false, cede: false, dur: 2, suceso: 'tuerce' }] }), C({ sentido: -1, u: 92, v: 42, vel: 42 }), parado('F', 16, BLANCO, 'furgo'), parado('K', 32, ROJO)],
        textos: { inicio: 'El mismo perro, suelto en el asiento de atrás.', 'A:va': '«Es muy bueno, nunca se mueve.»', 'A:salta': 'Ve a otro perro y salta delante. A lo sujeta con una mano y lo mira.', choque: 'La otra mano ha ido detrás, y el coche también.', fin: 'No ha sido culpa del perro. Un animal suelto se mueve cuando menos lo esperas.' } } ] },

  { id: 'CO-09', ...g, corto: 'Comer conduciendo', titulo: 'Se te cae el bocadillo mientras conduces', via: { ...CONV, vista: 140, apartadero: { u0: -10, u1: 66, cuna: 22, w: 3.4 } }, dur: 28, golpe: 'Choque de frente',
    norma: 'RGC arts. 18.1, 3.1 y 29.1', fuente: DGT,
    variantes: [
      { n: 'Bien: cinco minutos, parado', ok: true, cola: 5,
        actores: [A({ u: -128, v: 72, vel: 72, plan: [marca({ t: 1.4 }, 'hambre'), { cuando: { t: 3 }, haz: 'vel', v: 44, suceso: 'decide' }, { cuando: { u: -36 }, haz: 'carril', a: 'apartadero', dur: 3, avisa: 1.4 }, { haz: 'para', u: 46, seg: 1.2 }, { haz: 'luces', que: null, suceso: 'come' }, { haz: 'vel', v: 0 }] }), C({ sentido: -1, u: 142, v: 74, vel: 74 })],
        textos: { inicio: 'A no ha comido y lleva un bocadillo al lado.', 'A:hambre': 'Con hambre se conduce peor: uno se cansa y se enfada antes.', 'A:decide': 'Hay un apartadero. Afloja y avisa.', 'A:come': 'Come parado, con las dos manos. Cinco minutos.', fin: 'Comer conduciendo no tiene una línea propia en el reglamento, pero sí la obligación de poder moverte y estar atento. Con una mano y migas, no.' } },
      { n: 'Mal: con una mano', ok: false, espera: 'choque', cola: 5, ayudas: { mirada: [['A:cae', 'A:cae+3', 'abajo', 'el bocadillo']] },
        actores: [A({ u: -128, v: 72, vel: 72, atento: false, plan: [marca({ t: 1.4 }, 'hambre'), marca({ t: 3.8 }, 'cae'), { cuando: { t: 4.9 }, haz: 'carril', orilla: -2.8, int: false, cede: false, dur: 2.6, suceso: 'va1' }] }), C({ sentido: -1, u: 142, v: 74, vel: 74 })],
        textos: { inicio: 'La misma carretera y el mismo bocadillo.', 'A:hambre': 'Come con una mano y conduce con la otra.', 'A:cae': 'Se le cae entre los pies. Se agacha a por él. En rojo, los metros a ciegas.', 'A:va1': 'Al agacharse, el volante va con él.', choque: 'De frente venía C.', fin: 'Lo que se cae, se queda en el suelo hasta que pares. Tres segundos agachado, a 72, son 60 metros.' } } ] },

  { id: 'CO-10', ...g, corto: 'Enfado al volante', titulo: 'Te han pitado y quieres darle una lección', via: { ...AUT, vista: 180 }, dur: 26, golpe: 'Alcance por frenar delante',
    norma: 'RGC arts. 53.1, 3.1 y 54.1', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: que se vaya', ok: true, cola: 4,
        actores: [A({ carril: 2, u: -120, v: 104, vel: 104, plan: [marca({ t: 1.4 }, 'pita'), { cuando: { t: 3 }, haz: 'carril', a: 1, avisa: 1.4, suceso: 'aparta' }, { haz: 'vel', v: 94 }, marca({ pasa: 'B' }, 'fuera1')] }), B({ carril: 2, u: -140, v: 106, vel: 118, distancia: 0.9 })],
        textos: { inicio: 'B viene pegado, pitando y dando las largas.', 'A:pita': 'A nota que se calienta. Respira.', 'A:aparta': 'Intermitente y al carril derecho, sin frenazos.', 'A:fuera1': 'B ya no está. El problema se ha ido con él.', fin: 'No sabes quién va en el otro coche ni qué le pasa. Dejarle ir no es perder: es quitártelo de encima.' } },
      // B no ve el frenazo hasta 6,6: es su segundo de reacción (el motor solo cuenta el de la primera vez que ve a alguien)
      { n: 'Mal: le frena delante', ok: false, espera: 'choque', cola: 5, ayudas: { mirada: [['A:pica', 'A:pica+2', 'espejo', 'por el espejo, a B']] },
        actores: [A({ carril: 2, u: -120, v: 104, vel: 104, plan: [marca({ t: 1.4 }, 'pita'), marca({ t: 3.4 }, 'pica'), { cuando: { t: 5.6 }, haz: 'frena', dec: 6.5, hasta: 30, suceso: 'castigo' }] }), B({ carril: 2, u: -140, v: 106, vel: 118, distancia: 0.5, alcance: [[0, 400], [5.6, 0], [6.6, 400]], reac: 0.1 })],
        textos: { inicio: 'La misma autovía. B viene pegado, pitando.', 'A:pita': '«Este se va a enterar.»', 'A:pica': 'A mira por el espejo, no hacia delante.', 'A:castigo': 'Y frena de golpe, sin nada delante.', choque: 'B no puede parar.', fin: 'B iba demasiado cerca. Pero frenar fuerte sin motivo está prohibido, y el golpe se lo ha buscado A.' } } ] },
];
