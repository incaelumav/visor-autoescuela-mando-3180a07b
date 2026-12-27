// datos_fallos.js — las escenas de «Aquí hay 5 fallos» (modos_clase.js). Cada una trae dos versiones: la mala, con cinco fallos a la vez, y la buena, con los cinco arreglados.
// No están en la lista de escenas del visor (ahí los textos y los nombres los delatarían): se cargan al jugar y se quitan al salir.
// La calle, la gente y los aparcados son los mismos en las dos versiones; solo cambia lo que hace cada uno y cómo lleva el vehículo.
// Campos de otros archivos: cristal (parabrisas.js) y sinEspejo (retrovisor.js). Los de aquí (atrezo_fallos.js): atrezo, lo que se ve dentro o encima del coche ('movil',
// 'cinturon', 'cascos', 'cafe', 'cajasSueltas', 'cajasAtadas'); faroFundido: 'izq' | 'der', en el actor; y sinLuzFreno: { A: true }.
// Cada fallo: { id, de: 'coche' | 'conductor' | 'calle', n: nombre, porque: qué está mal, pista: qué decir a la clase si se atasca, bien: qué se ha arreglado, norma,
//   t: segundo de la versión mala en el que se enseña, tb: el de la buena,   (número, o suceso «A:frenazo-0.5»)
//   mira: adónde va la cámara:
//     { de: 'A', p: [delante, alto, derecha], ojo: [delante, alto, derecha] }   un punto del vehículo y desde dónde se mira (metros, desde su centro)
//     { de: 'A', dentro: [giro, cabeceo, ángulo de visión] }                    por el parabrisas y luego desde los ojos de quien conduce
//     { entre: ['A', 'B'], lado: 'I' | 'D', sube }                             los dos vehículos y el hueco que dejan, de lado
//     { xy: [x, y], alto, ojo: [dx, dy, dz] }   un sitio de la calle; ojo, desde él
//     r: radio del círculo que lo rodea (m); pB, ojoB: lo mismo en la versión buena, si está en otro sitio; zonas: true enciende las zonas de visión de A; lupa: 'rueda', un dibujo de cerca }
// Normas cotejadas el 27/12/2026 con los textos consolidados del BOE (Reglamento General de Circulación, con los cambios de 2025 y del 1/10/2026, y Reglamento General de Vehículos).
// Los textos son propios. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, OSCURO = 0x22242a;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3;
const v = k => ({ llega: k, linea: k, cruza: k, sale: k });
const A = (x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', modelo: 'qashqai', color: AZUL, ...x });
const aparca = (id, tipo, color, brazo, a, sentido = 'llega') => ({ id, nombre: tipo === 'furgo' ? 'Furgoneta' : 'Coche', tipo, color, faros: 'no', ruta: { fijo: { brazo, a, b: (sentido === 'sale' ? -1 : 1) * (tipo === 'furgo' ? 6.25 : 6.35), sentido } } });
const S13 = q => [{ tipo: 'S-13', q, d: -0.3 }, { tipo: 'S-13', q, d: -4.5, sale: true }];
const LIMPIO = { agua: 0, sucio: 0, pelicula: 0 };

// ---------- encuadres que se repiten ----------
const PARABRISAS = { de: 'A', dentro: [0, -3, 62] };                                            // desde los ojos de quien conduce
const VOLANTE = { de: 'A', p: [0.3, 1.12, -0.28], ojo: [1.72, 1.66, -0.98], r: 0.17 };                   // por delante, a través de la luna, hacia el volante
const CONDUCTOR = { de: 'A', p: [0.04, 1.06, -0.36], ojo: [0.95, 1.42, -1.95], r: 0.24 };                 // por la ventanilla del conductor
const MORRO = { de: 'A', p: [2.05, 0.75, 0], ojo: [6.6, 1.4, -1.9], r: 1 };
const LADO_IZQ = { de: 'A', p: [-1.95, 0.98, -0.72], ojo: [-6.2, 1.9, -4.4] };                      // la trasera y el costado izquierdo: intermitentes
const FARO = { de: 'A', p: [1.98, 0.8, -0.6], ojo: [8, 1.45, -1.9] };
const TRAS = { de: 'A', p: [-2.1, 0.95, 0], ojo: [-6.6, 1.7, -1.7], r: 1 };

const CINTURON = (t, tb) => ({ id: 'cinturon', de: 'conductor', n: 'Va sin cinturón', porque: 'En un choque, el coche se para y él sigue hacia el volante.', pista: 'Mirad a quien conduce, por la ventanilla. ¿Qué tendría que cruzarle el pecho?', bien: 'Lleva el cinturón puesto y bien ajustado.', norma: 'RGC art. 117.1', t, tb, mira: CONDUCTOR });
const MOVIL = (t, tb) => ({ id: 'movil', de: 'conductor', n: 'Tiene el móvil en la mano', porque: 'Mira la pantalla y conduce con una mano. No ve lo que pasa delante.', pista: '¿Adónde está mirando quien conduce? ¿Tiene las dos manos en el volante?', bien: 'El móvil está guardado. Las dos manos, en el volante.', norma: 'RGC art. 18.2; Ley de Tráfico, art. 13.3', t, tb, mira: VOLANTE });

// ---------- 1. Una calle a 30, de día ----------
const F1 = [{ ...aparca('F', 'furgo', BLANCO, SUR, 15.8) }, aparca('K1', 'furgo', GRIS, SUR, 22.2), aparca('K2', 'furgo', VERDE, SUR, 28.6), aparca('K3', 'turismo', GRIS, SUR, 35), aparca('K4', 'turismo', NARANJA, SUR, 27, 'sale'), aparca('K5', 'turismo', GRIS, SUR, 33, 'sale')];
const P1 = (hasta, x = {}) => ({ id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto3', color: NARANJA, ruta: { cruza: SUR, lado: 'der', llega: 'frente', sigue: 'fuera', antes: 1.2, despues: 14 }, dLin: 0.6, v0: 0, mira: false, atento: false, vel: { anda: 4.8 }, paraEn: [{ dLin: 0.3, hasta }], ...x });
// ---------- 2. Autovía con lluvia ----------
const COLA2 = [['Q1', 1, 96], ['Q2', 1, 103.5], ['Q3', 1, 111], ['Q4', 1, 118.5], ['W1', 2, 74], ['W2', 2, 81.5], ['W3', 2, 89], ['W4', 2, 96.5], ['W5', 2, 104]].map(([id, carril, u], i) => ({ id, nombre: 'Coche', tipo: 'turismo', color: [GRIS, BLANCO, ROJO, VERDE][i % 4], carril, u, parado: true, faros: 'cruce' }));
// ---------- 8. Stop con el sol recién salido ----------
const F8 = [aparca('K4', 'turismo', NARANJA, OESTE, 27.6), aparca('K5', 'furgo', GRIS, OESTE, 33.8), aparca('F', 'furgo', BLANCO, OESTE, 14.5), aparca('K1', 'turismo', GRIS, OESTE, 21.5), aparca('K2', 'turismo', VERDE, ESTE, 15, 'sale'), aparca('K3', 'turismo', GRIS, ESTE, 21.5, 'sale')];

export const FALLOS = [
  { id: 'F5-01', titulo: 'Una calle con un paso de peatones', sitio: 'Ciudad, de día',
    esc: { yo: 'A', dur: 23, ambiente: 'dia', cruce: { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: ['ceda', '', 'ceda', ''], farolas: [0, 2], pasos: [SUR] }, senales: [{ tipo: 'R-301', texto: '30', q: SUR, d: 34 }, ...S13(SUR)], limite: 30, golpe: 'Atropello',
      variantes: [
        { n: 'Mal', ok: false, espera: 'choque', cristal: { sucio: 0.8, pelicula: 0.35 }, atrezo: { A: ['movil'] },
          actores: [A({ dLin: 96, atento: false, cedePie: 'nunca', vel: v(50), paraEn: [{ dLin: -3.3, desde: 6.2, hasta: 60 }], ruta: { entra: SUR, cEnt: 0 } }), P1(2.3), ...F1] },
        { n: 'Bien', ok: true, cristal: LIMPIO, atrezo: { A: ['cinturon'] },
          actores: [A({ dLin: 43, vel: v(29), hastaAcera: true, veA: 9, ordenes: [{ en: -28, v: 13 }, { en: 3, v: 29 }], ruta: { entra: SUR, cEnt: 0 } }), P1(5.2), ...F1] }] },
    final: 'A no ve a quien cruza hasta que lo tiene encima.', finBien: 'Con el cristal limpio, a 30 y mirando, hay tiempo de sobra para parar.',
    fallos: [
      { id: 'cristal', de: 'coche', n: 'El parabrisas está sucio', porque: 'Barro, polvo y mosquitos justo delante de los ojos. Se ve la mitad.', pista: 'Mirad la calle desde el asiento del conductor. ¿La veis bien?', bien: 'El cristal está limpio y se ve toda la calle.', norma: 'RGC art. 19.1', t: 2.2, tb: 0.8, mira: PARABRISAS },
      MOVIL(3, 1.8), CINTURON(3.6, 2.6),
      { id: 'velocidad', de: 'conductor', n: 'Va a 50 en una calle de 30', porque: 'A 50 hacen falta el doble de metros para parar que a 30.', pista: 'Mirad la señal de la derecha y el cuentakilómetros.', bien: 'Va a menos de 30.', norma: 'RGC art. 50.2; señal R-301', t: 4, tb: 3.2, mira: { de: 'A', p: [1.4, 1.1, 1.2], ojo: [-7.5, 2.2, -2.6], vel: true } },
      { id: 'tapado', de: 'calle', n: 'Una furgoneta tapa el paso y no afloja', porque: 'Detrás puede haber alguien. Si no lo ves, tienes que ir más despacio.', pista: '¿Qué hay al lado del paso de peatones? ¿Qué puede haber detrás?', bien: 'Como no ve la acera, llega despacio y puede parar.', norma: 'RGC arts. 46.1.b y h, y 65.1.a', t: 5.6, tb: 'P:entra+0.6', mira: { xy: [6.4, -13.6], alto: 1, ojo: [-6.5, 3.6, -9.5], r: 1.5, zonas: true } }] },

  { id: 'F5-02', titulo: 'Autovía con lluvia', sitio: 'Autovía',
    esc: { yo: 'A', dur: 20, ambiente: 'lluvia', via: { clase: 'autovia', carriles: 2, vmax: 100, vista: 200, firme: 'mojado' }, golpe: 'Alcance',
      variantes: [
        { n: 'Mal', ok: false, espera: 'choque', cristal: { agua: 0.95, limpia: 1, desgaste: 1, sucio: 0.1 },
          actores: [A({ u: -153, carril: 1, v: 100, vel: 100, faros: 'no', atento: false, plan: [{ cuando: { tras: 'B:alcanza', mas: 1.3 }, haz: 'frena', dec: 4, hasta: 0, suceso: 'frenazo' }] }), { id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, u: -128, carril: 1, v: 97, vel: 97, faros: 'cruce', alcance: 85 }, { id: 'C', nombre: 'Camión', tipo: 'camion', color: BLANCO, u: -240, carril: 1, vel: 75, faros: 'cruce' }, ...COLA2] },
        { n: 'Bien', ok: true, cristal: { agua: 0.55, limpia: 2 },
          actores: [A({ u: -182, carril: 1, v: 80, vel: 80, faros: 'cruce', distancia: 3, hueco0: 6 }), { id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, u: -100, carril: 1, v: 85, vel: 85, faros: 'cruce' }, { id: 'C', nombre: 'Camión', tipo: 'camion', color: BLANCO, u: -258, carril: 1, vel: 75, faros: 'cruce' }, ...COLA2], cola: 4 }] },
    final: 'B frena por la cola. A no tiene metros y el suelo resbala.', finBien: 'Más despacio y más lejos: la misma cola, y sobra carretera.',
    fallos: [
      { id: 'luces', de: 'coche', n: 'Lleva las luces apagadas', porque: 'Con esta lluvia, un coche sin luces desaparece entre el agua.', pista: 'Comparad A con los demás coches. ¿Qué llevan todos menos él?', bien: 'Lleva el alumbrado de cruce, delante y detrás.', norma: 'RGC art. 106', t: 1, tb: 0.8, mira: TRAS },
      { id: 'escobillas', de: 'coche', n: 'Las escobillas están gastadas', porque: 'No quitan el agua: dejan rayas y la carretera se emborrona.', pista: 'Mirad por el parabrisas cuando pasa la escobilla.', bien: 'Escobillas nuevas y a la velocidad que pide la lluvia.', norma: 'RGC art. 19.1; Reglamento de Vehículos, art. 11.4', t: 1.8, tb: 1.8, mira: PARABRISAS },
      { id: 'ruedas', de: 'coche', n: 'Las ruedas no tienen dibujo', porque: 'El dibujo saca el agua. Sin él, el coche patina y frena mucho peor.', pista: 'Bajad la vista al suelo. ¿Qué es lo único que toca la carretera?', bien: 'Ruedas con dibujo: el mínimo legal es 1,6 mm.', norma: 'Reglamento de Vehículos, art. 12.5 y anexo VII', t: 2.6, tb: 2.8, mira: { de: 'A', p: [1.3, 0.34, -0.86], ojo: [2.75, 0.75, -2.35], r: 0.36, lupa: 'rueda' } },
      { id: 'velocidad', de: 'conductor', n: 'Va demasiado deprisa para la lluvia', porque: '100 es el máximo de este tramo, con buen tiempo. En mojado se tarda mucho más en parar.', pista: 'El límite es 100 y va a 100. ¿Vale igual lloviendo?', bien: 'Ha bajado a 80 porque llueve.', norma: 'RGC arts. 45 y 46.1.k', t: 3.4, tb: 3.8, mira: { de: 'A', p: [1, 0.9, 0], ojo: [-9, 2.6, -3.6], vel: true } },
      { id: 'pegado', de: 'conductor', n: 'Va pegado al de delante', porque: 'Va a menos de un segundo de B. Si B frena, no le da tiempo ni a reaccionar.', pista: 'Contad los segundos que hay entre los dos coches.', bien: 'Deja más de tres segundos: en mojado, más que en seco.', norma: 'RGC art. 54.1', t: 'A:frenazo-1.6', tb: 5, mira: { entre: ['A', 'B'], lado: 'I', sube: 3 } }] },

  { id: 'F5-03', titulo: 'Un adelantamiento de noche', sitio: 'Carretera, de noche',
    esc: { yo: 'A', dur: 24, ambiente: 'noche', via: { clase: 'convencional', vmax: 90, vista: 170, rasante: { u: -70, vision: 75 }, linea: [[-235, 'discontinua'], [-170, 'preaviso'], [-70, 'mixta-'], [5, 'mixta+'], [null, 'discontinua']], noche: true }, golpe: 'Choque de frente',
      variantes: [
        { n: 'Mal', ok: false, espera: 'choque',
          actores: [A({ u: -196, v: 50, vel: 90, faros: 'largas', faroFundido: 'izq', plan: [{ cuando: { t: 3.4 }, haz: 'adelanta', a: 'B', mira: false, desiste: false, avisa: 0.1, int: false }] }), { id: 'B', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, u: -171, vel: 50, faros: 'cruce' }, { id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, sentido: -1, u: 105, vel: 90, faros: 'cruce' }] },
        { n: 'Bien', ok: true,
          actores: [A({ u: -196, v: 50, vel: 90, faros: 'cruce', plan: [{ cuando: { t: 3.4 }, haz: 'adelanta', a: 'B' }] }), { id: 'B', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, u: -171, vel: 50, faros: 'cruce' }, { id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, sentido: -1, u: 40, vel: 90, faros: 'cruce' }] }] },
    final: 'C sale de detrás de la cuesta. No hay sitio para los tres.', finBien: 'Espera a ver toda la carretera, y entonces adelanta.',
    fallos: [
      { id: 'faro', de: 'coche', n: 'Lleva un faro fundido', porque: 'De noche, con un solo faro parece una moto. Y ve la mitad de la carretera.', pista: 'Mirad el coche de frente. ¿Cuántos faros cuentas?', bien: 'Los dos faros funcionan.', norma: 'RGC arts. 98 y 101; Reglamento de Vehículos, art. 15.1', t: 1, tb: 0.8, mira: FARO },
      { id: 'largas', de: 'conductor', n: 'Lleva las largas detrás de otro', porque: 'Las largas le entran por los espejos al de la furgoneta, que casi no ve.', pista: '¿Qué ve el de la furgoneta por el retrovisor?', bien: 'Detrás de otro vehículo, luces de cruce.', norma: 'RGC art. 102.2', t: 2.2, tb: 2, mira: { entre: ['A', 'B'], lado: 'I', sube: 2.4, sinLinea: true } },
      { id: 'intermitente', de: 'conductor', n: 'Sale sin poner el intermitente', porque: 'Nadie sabe que va a cambiar de carril: ni el de delante ni quien venga detrás.', pista: 'Está saliendo a la izquierda. ¿Qué tendría que parpadear?', bien: 'Pone el intermitente antes de salir.', norma: 'RGC arts. 108.1 y 109.1', t: 'A:cambia0+0.7', tb: 'A:intermitente+0.8', mira: LADO_IZQ },
      { id: 'continua', de: 'conductor', n: 'Pisa la línea continua', porque: 'La línea de su lado es continua: no se puede cruzar.', pista: 'Mirad lo que hay pintado en el suelo, en el lado de A.', bien: 'Sale cuando la línea de su lado es discontinua.', norma: 'RGC, anexo I, marcas M-2 y M-3', t: 'A:pisaContinua+0.3', tb: 'A:cambia0+1', mira: { de: 'A', p: [1.6, 0, -1.5], ojo: [-5.2, 4.8, -4.2], r: 1.3 } },
      { id: 'rasante', de: 'calle', n: 'No ve lo que viene detrás de la cuesta', porque: 'La carretera se esconde en lo alto. Adelanta sin saber si viene alguien.', pista: '¿Hasta dónde se ve la carretera? ¿Y qué hay después?', bien: 'Espera a ver la bajada entera, y está vacía.', norma: 'RGC art. 87.1.a', t: 'A:pisaContinua+1.3', tb: 'A:cambia0+2', mira: { de: 'A', p: [30, 1.4, -1], ojo: [-9.5, 3.4, -1.2], r: 5 } }] },

  { id: 'F5-04', titulo: 'Un giro con el sol bajo', sitio: 'Ciudad, al amanecer',
    esc: { yo: 'A', dur: 24, ambiente: 'amanecer', solAz: 1, real: [{ que: 'sol', az: 1, el: 7 }], cruce: { forma: 'cruz', carriles: 1, bici: 'eo', senal: ['', 'ceda', '', 'ceda'] }, senales: [{ tipo: 'S-65b', q: OESTE, d: 14 }, { tipo: 'R-301', texto: '30', q: OESTE, d: 22 }], golpe: 'Choque con el ciclista',
      variantes: [
        { n: 'Mal', ok: false, espera: 'choque', cristal: { pelicula: 1, sucio: 0.15 }, atrezo: { A: ['cinturon', 'movil'] },
          actores: [A({ dLin: 46, ruta: { entra: OESTE, gira: 'der', int: false }, vel: { llega: 30 }, cedeBici: false, ignora: ['C'] }), { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, ruta: { entra: OESTE, cEnt: 'bici' }, vel: { ...v(18), giro: 12 }, dLin: 31.5, atento: false }] },
        { n: 'Bien', ok: true, cristal: LIMPIO, atrezo: { A: ['cinturon'] },
          actores: [A({ dLin: 46, ruta: { entra: OESTE, gira: 'der' }, vel: { llega: 27 } }), { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, ruta: { entra: OESTE, cEnt: 'bici' }, vel: { ...v(18), giro: 12 }, dLin: 36 }] }] },
    final: 'A gira y se lleva por delante al ciclista que iba recto.', finBien: 'Avisa, mira a la derecha, espera al ciclista y gira.',
    fallos: [
      { id: 'pelicula', de: 'coche', n: 'El cristal tiene grasa por dentro', porque: 'Sin sol no se nota. Con el sol de cara, el cristal se vuelve blanco.', pista: 'El cristal parecía limpio. ¿Qué pasa cuando le da el sol de frente?', bien: 'Cristal limpio también por dentro.', norma: 'RGC art. 19.1', t: 1.2, tb: 0.8, mira: PARABRISAS },
      MOVIL(2, 1.6),
      { id: 'sol', de: 'calle', n: 'El sol le deslumbra y no afloja', porque: 'Si no ves, tienes que ir más despacio, y parar si hace falta.', pista: '¿Hacia dónde va el coche? ¿Dónde está el sol?', bien: 'Con el sol de cara, llega más despacio.', norma: 'RGC arts. 46.1.j y 102.3', t: 2.8, tb: 2.6, mira: { de: 'A', p: [14, 2.4, 0], ojo: [-6.2, 2.3, 0.4], r: 1.6 } },
      { id: 'intermitente', de: 'conductor', n: 'No pone el intermitente', porque: 'El ciclista cree que A sigue recto. Por eso no frena.', pista: 'Va a girar a la derecha. ¿Cómo lo sabe el ciclista?', bien: 'Avisa con el intermitente derecho antes de llegar.', norma: 'RGC arts. 74.1 y 109.1', t: 3.6, tb: 4, mira: { de: 'A', p: [-1.95, 0.98, 0.72], ojo: [-6.4, 1.9, 3.6] } },
      { id: 'ciclista', de: 'conductor', n: 'No mira al ciclista de su derecha', porque: 'Va por el carril bici y sigue recto: pasa él primero.', pista: 'Antes de girar a la derecha, ¿a quién hay que buscar?', bien: 'Mira por el espejo y por la ventanilla, y le deja pasar.', norma: 'RGC art. 64.2', t: 'choque-1.1', tb: 'C:entra-0.6', mira: { entre: ['A', 'C'], lado: 'D', sube: 3.4, cerca: 6.5 } }] },

  { id: 'F5-05', titulo: 'Una glorieta de dos carriles', sitio: 'Glorieta',
    esc: { yo: 'A', dur: 75, ambiente: 'dia', glorieta: { carriles: 2 }, senales: [{ tipo: 'R-301', texto: '50', q: 3, d: 74 }], golpe: 'Choque con la moto',
      variantes: [
        { n: 'Mal', ok: false, espera: 'choque', atrezo: { A: ['cascos'] },
          actores: [A({ ruta: { entra: 3, cEnt: 0, anillo: 0, salidas: 2, int: false }, s0: -17.5, atento: false, vel: { anillo: 22 }, sinEspejo: 'der' }), { id: 'B', nombre: 'Moto', tipo: 'moto', color: ROJO, ruta: { entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, s0: -18, vel: { anillo: 27 }, t0: 0.8 }] },
        { n: 'Bien', ok: true, atrezo: { A: ['cinturon'] },
          actores: [A({ ruta: { entra: 3, cEnt: 0, anillo: 0, salidas: 6, cambios: [{ en: 262, a: 1 }] }, s0: -17.5, vel: { anillo: 22 } }), { id: 'B', nombre: 'Moto', tipo: 'moto', color: ROJO, ruta: { entra: 3, cEnt: 1, anillo: 1, salidas: 3 }, s0: -18, vel: { anillo: 27 }, t0: 0.8 }] }] },
    final: 'A sale desde el carril de dentro y corta a la moto.', finBien: 'Da otra vuelta, se cambia de carril con tiempo y sale desde fuera.',
    fallos: [
      { id: 'cascos', de: 'conductor', n: 'Lleva auriculares', porque: 'No oye la moto que lleva al lado. Están prohibidos, también si es uno solo.', pista: 'Mirad la cabeza de quien conduce.', bien: 'Sin auriculares: oye lo que tiene alrededor.', norma: 'RGC art. 18.2', t: 2, tb: 1.6, mira: { de: 'A', p: [-0.1, 1.3, -0.36], ojo: [0.9, 1.5, -1.7], r: 0.2 } },
      { ...CINTURON(3.4, 3) },
      { id: 'espejo', de: 'coche', n: 'Le falta el retrovisor derecho', porque: 'Por ese lado viene la moto, y no tiene por dónde verla.', pista: 'Comparad los dos lados del coche. ¿Falta algo?', bien: 'Con el espejo en su sitio, ve si lleva a alguien al lado.', norma: 'Reglamento de Vehículos, art. 11.2', t: 'A:entra+0.4', tb: 'A:entra+0.4', mira: { de: 'A', p: [0.62, 0.98, 0.95], ojo: [2.6, 1.45, 3.1] } },
      { id: 'intermitente', de: 'conductor', n: 'Va a salir sin avisar', porque: 'La moto piensa que A sigue dando la vuelta.', pista: 'Está a punto de salir. ¿Cómo lo sabe la moto?', bien: 'Pone el intermitente derecho para cambiar de carril y para salir.', norma: 'RGC arts. 74.1 y 109.1', t: 'choque-1.9', tb: 'A:cambia0+0.8', mira: { de: 'A', p: [-1.95, 0.98, 0.72], ojo: [-6.2, 2.1, 4.2] } },
      { id: 'interior', de: 'conductor', n: 'Sale desde el carril de dentro', porque: 'Para salir cruza por delante de quien va por fuera, que pasa primero.', pista: '¿Por qué carril va A? ¿Y por cuál se sale?', bien: 'Primero se pone en el carril de fuera; después, sale.', norma: 'RGC art. 74.2', t: 'choque-0.9', tb: 'A:sale-0.8', mira: { entre: ['A', 'B'], lado: 'D', sube: 7, cerca: 9 }, miraB: { de: 'A', p: [2, 0.7, 0], ojo: [-7.5, 5, -4.5], fov: 50, sinLinea: true } }] },

  { id: 'F5-06', titulo: 'Un coche cargado, cuesta abajo', sitio: 'Carretera, de día',
    esc: { yo: 'A', dur: 34, ambiente: 'dia', via: { clase: 'convencional', vmax: 90, vista: 200, encuadre: 75, pendiente: { sube: -1, pct: 8 }, linea: [[null, 'continua']], senalAdelantar: false, senales: [{ tipo: 'R-305', u: -165, s: 1 }, { tipo: 'R-305', u: 165, s: -1 }] }, golpe: 'Alcance',
      variantes: [
        { n: 'Mal', ok: false, espera: 'choque', sinLuzFreno: { A: true }, atrezo: { A: ['cajasSueltas'] },
          actores: [A({ u: -168, v: 80, vel: 80, atento: false, plan: [{ cuando: { tras: 'B:alcanza', mas: 1.2 }, haz: 'frena', dec: 4.5, hasta: 0, suceso: 'frenazo' }] }), { id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, u: -140, v: 74, vel: 76, alcance: 62 }, { id: 'Q', nombre: 'Coche', tipo: 'turismo', color: GRIS, u: 60, parado: true }, { id: 'Q2', nombre: 'Coche', tipo: 'turismo', color: VERDE, u: 67.5, parado: true }, { id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, u: -232, v: 78, vel: 78, distancia: 2.4 }] },
        { n: 'Bien', ok: true, atrezo: { A: ['cinturon', 'cajasAtadas'] }, cola: 4,
          actores: [A({ u: -190, v: 60, vel: 60, distancia: 3, hueco0: 5 }), { id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, u: -140, v: 70, vel: 72 }, { id: 'Q', nombre: 'Coche', tipo: 'turismo', color: GRIS, u: 60, parado: true }, { id: 'Q2', nombre: 'Coche', tipo: 'turismo', color: VERDE, u: 67.5, parado: true }, { id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, u: -250, v: 62, vel: 62, distancia: 2.4 }] }] },
    final: 'B frena por la cola. A no para a tiempo, y la carga sale hacia delante.', finBien: 'Carga atada, marcha corta y metros por delante: se para sin apuros.',
    fallos: [
      { id: 'carga', de: 'coche', n: 'Las cajas del techo van sueltas', porque: 'Nada las sujeta. Si frena fuerte, las cajas siguen y salen por delante.', pista: '¿Qué lleva en el techo? ¿Qué lo sujeta?', bien: 'La carga va atada con cinchas y no se mueve.', norma: 'RGC art. 14.1', t: 1.4, tb: 1, mira: { de: 'A', p: [-0.3, 1.85, 0], ojo: [-3.8, 3.1, 3.2], r: 0.8 } },
      CINTURON(2.6, 2.2),
      { id: 'velocidad', de: 'conductor', n: 'Baja demasiado deprisa', porque: 'Cuesta abajo y con peso, hacen falta muchos más metros para parar.', pista: 'Es una bajada fuerte y va cargado. ¿Qué marca el cuentakilómetros?', bien: 'Baja a 60, con una marcha corta.', norma: 'RGC art. 45', t: 3.8, tb: 3.6, mira: { de: 'A', p: [1, 1.2, 0], ojo: [-11, 3.4, -4], vel: true } },
      { id: 'pegado', de: 'conductor', n: 'Va pegado al de delante', porque: 'Si B frena, no hay sitio. Y cargado tarda más en parar.', pista: 'Contad los segundos entre A y el coche rojo.', bien: 'Deja tres segundos con el de delante.', norma: 'RGC art. 54.1', t: 'A:frenazo-1', tb: 6, mira: { entre: ['A', 'B'], lado: 'D', sube: 3.5 } },
      { id: 'freno', de: 'coche', n: 'No le funcionan las luces de freno', porque: 'Está frenando y el de detrás no se entera.', pista: 'Ahora está frenando. Miradlo por detrás.', bien: 'Frena y se encienden las luces: el de detrás lo ve.', norma: 'RGC art. 109.2.c; Reglamento de Vehículos, art. 15', t: 'A:frenazo+0.35', tb: 'A:para-6', mira: { de: 'A', p: [-2.1, 0.95, 0], ojo: [-7.6, 1.8, -1.8], r: 0.9 } }] },

  { id: 'F5-07', titulo: 'Una carretera con niebla', sitio: 'Carretera, con niebla',
    esc: { yo: 'A', dur: 18, ambiente: 'niebla', via: { clase: 'convencional', vmax: 90, vista: 120, ocultos: [{ u0: -900, u1: 900, vision: 60 }], senales: [{ tipo: 'P-33', u: -60, s: 1 }, { tipo: 'P-33', u: 60, s: -1 }] }, golpe: 'Choque con el coche averiado',
      variantes: [
        { n: 'Mal', ok: false, espera: 'choque', cristal: { vaho: 1 }, gente: [{ t: 0, camino: [[25.8, 1.9], [25.6, 1.9]], vel: 1, modelo: 'adulto2', color: OSCURO }],
          actores: [A({ u: -130, vel: 90, reac: 1, faros: 'no' }), { id: 'B', nombre: 'B', tipo: 'turismo', color: GRIS, u: 30, parado: true, averiado: true, faros: 'no' }] },
        { n: 'Bien', ok: true, cola: 5, cristal: LIMPIO, gente: [{ t: 0, camino: [[25.8, 6.6], [25.6, 6.6]], vel: 1, modelo: 'adulto2', color: OSCURO, chaleco: true }],
          actores: [A({ u: -80, vel: 45, hueco0: 14, faros: 'cruce' }), { id: 'B', nombre: 'B', tipo: 'turismo', color: GRIS, u: 30, parado: true, averiado: true, luz: 'emerg', faros: 'posicion', v16: true }] }] },
    final: 'Cuando A ve el coche parado, ya está encima.', finBien: 'Se ve la baliza, se ve a la persona y hay metros para parar.',
    fallos: [
      { id: 'luces', de: 'coche', n: 'Lleva las luces apagadas', porque: 'Con niebla hay que llevar luces, también de día. Para ver y para que te vean.', pista: 'Mirad el morro del coche. ¿Lo veríais venir de lejos?', bien: 'Lleva las luces de cruce encendidas.', norma: 'RGC art. 106', t: 0.8, tb: 0.8, mira: MORRO },
      { id: 'vaho', de: 'coche', n: 'El cristal está empañado', porque: 'Bastante tapa la niebla. El vaho quita lo poco que se veía.', pista: 'Mirad la carretera desde el asiento. ¿Todo eso es niebla?', bien: 'Aire al cristal: el vaho ha desaparecido.', norma: 'RGC art. 19.1', t: 1.6, tb: 1.6, mira: PARABRISAS },
      { id: 'velocidad', de: 'conductor', n: 'Va a 90 y solo ve 60 metros', porque: 'Para parar a 90 hacen falta más metros de los que ve.', pista: '¿Hasta dónde se ve? ¿A cuánto va?', bien: 'Va a 45: puede parar en lo que ve.', norma: 'RGC arts. 45 y 46.1.k', t: 2.6, tb: 2.8, mira: { de: 'A', p: [2, 1, 0], ojo: [-8.5, 2.5, -3.2], vel: true } },
      { id: 'baliza', de: 'calle', n: 'El coche averiado no avisa', porque: 'Ni baliza V-16 ni luces de emergencia. En la niebla no se ve hasta el final.', pista: 'Hay un coche parado en el carril. ¿Qué tendría que llevar en el techo?', bien: 'Baliza V-16 en el techo y luces de emergencia.', norma: 'RGC art. 130.4; Reglamento de Vehículos, señal V-16', t: 'A:frenazo-0.9', tb: 'A:alcanza+0.8', mira: { de: 'B', p: [-0.4, 1.2, 0], ojo: [-7.6, 2.6, -2.8] } },
      { id: 'chaleco', de: 'calle', n: 'Una persona en el carril y sin chaleco', porque: 'De oscuro y en la calzada, nadie la ve llegar.', pista: '¿Hay alguien más en la carretera? ¿Dónde está? ¿Qué lleva puesto?', bien: 'Con el chaleco puesto y fuera de la carretera.', norma: 'RGC arts. 118.4 y 130.3', t: 'A:frenazo-0.5', tb: 'A:alcanza+2.2', mira: { de: 'B', p: [-4.4, 1.1, 0], pB: [-4.4, 1.1, 4.8], ojo: [-10, 2.1, -2.6], ojoB: [-10.5, 2.2, 1.6], r: 0.9 } }] },

  { id: 'F5-08', titulo: 'Un stop en una mañana de helada', sitio: 'Ciudad, al amanecer',
    esc: { yo: 'A', dur: 40, ambiente: 'amanecer', cruce: { forma: 'cruz', carriles: { eo: 2, ns: 1 }, flechas: false, senal: ['', 'stop', '', 'stop'] }, golpe: 'Choque en el cruce',
      variantes: [
        { n: 'Mal', ok: false, espera: 'choque', cristal: { escarcha: 0.95, hueco: true }, atrezo: { A: ['cinturon', 'cafe'] },
          actores: [A({ dLin: 44, ruta: { entra: SUR, cEnt: 0 }, stop: false, cede: false, atento: false, faros: 'no', vel: { llega: 30, linea: 17, cruza: 24 } }), { id: 'C', nombre: 'C', tipo: 'turismo', color: ROJO, ruta: { entra: OESTE, cEnt: 0 }, vel: v(48), dLin: 86, t0: 0, ignora: ['A'], faros: 'cruce' }, ...F8] },
        { n: 'Bien', ok: true, cristal: LIMPIO, atrezo: { A: ['cinturon'] },
          actores: [A({ dLin: 30, ruta: { entra: SUR, cEnt: 0 }, asoma: 4.6, vel: { llega: 28 }, faros: 'cruce' }), { id: 'C', nombre: 'C', tipo: 'turismo', color: ROJO, ruta: { entra: OESTE, cEnt: 0 }, vel: v(48), dLin: 92, t0: 5.6, faros: 'cruce' }, ...F8] }] },
    final: 'C venía por detrás de la furgoneta. Ninguno de los dos se ha visto.', finBien: 'Para en la línea, se asoma, ve a C y le deja pasar.',
    fallos: [
      { id: 'escarcha', de: 'coche', n: 'Solo ha rascado un agujero en el hielo', porque: 'Ve por una mirilla. A los lados, nada.', pista: 'Mirad la calle desde su asiento. ¿Cuánto cristal ha limpiado?', bien: 'Ha quitado el hielo de todo el cristal antes de salir.', norma: 'RGC art. 19.1', t: 1, tb: 0.8, mira: PARABRISAS },
      { id: 'luces', de: 'coche', n: 'Lleva las luces apagadas', porque: 'Casi no hay luz todavía. Los demás no le ven llegar.', pista: 'Comparad A con el otro coche que circula.', bien: 'Lleva las luces de cruce.', norma: 'RGC arts. 99.1 y 101.1', t: 1.8, tb: 1.6, mira: MORRO },
      { id: 'cafe', de: 'conductor', n: 'Conduce con un café en la mano', porque: 'Una mano menos en el volante y los ojos en no mancharse.', pista: '¿Qué lleva en la mano derecha?', bien: 'Las dos manos en el volante. El café, para luego.', norma: 'RGC art. 18.1', t: 2.6, tb: 2.4, mira: VOLANTE },
      { id: 'stop', de: 'conductor', n: 'No para en el stop', porque: 'Afloja un poco y sigue. En un stop hay que pararse del todo.', pista: '¿Qué señal hay en la esquina? ¿Se ha parado?', bien: 'Se para del todo en la línea.', norma: 'RGC art. 56.5; señal R-2', t: 'A:entra-0.5', tb: 'A:stop+0.2', mira: { de: 'A', p: [2.4, 0.5, 0.8], ojo: [-4.6, 3.6, -3.8] } },
      { id: 'tapado', de: 'calle', n: 'Una furgoneta le tapa la izquierda', porque: 'Detrás viene un coche. Hay que asomarse muy despacio y volver a mirar.', pista: 'Poneos en su sitio. ¿Qué ve si mira a la izquierda?', bien: 'Se asoma poco a poco hasta que ve la calle, y espera.', norma: 'RGC arts. 46.1.h y 56.5', t: 'choque-0.9', tb: 'C:entra-1', mira: { entre: ['A', 'C'], lado: 'I', sube: 11, cerca: 15, zonas: true } }] },

  { id: 'F5-09', titulo: 'Una avenida, de noche y lloviendo', sitio: 'Ciudad, de noche con lluvia',
    esc: { yo: 'A', dur: 24, ambiente: { hora: 'noche', tiempo: { lluvia: 0.6 } }, cruce: { forma: 'cruz', carriles: { eo: 2, ns: 1 }, pasos: true, senal: ['', 'ceda', '', 'ceda'] }, senales: [...[0, 2].flatMap(S13), { tipo: 'R-301', texto: '50', q: 0, d: 22 }], golpe: 'Atropello',
      variantes: [
        { n: 'Mal', ok: false, espera: 'choque', cristal: { agua: 0.75, limpia: 0 }, atrezo: { A: [] },
          actores: [A({ dLin: 82, ruta: { entra: ESTE, cEnt: 0 }, vel: { llega: 50, cruza: 50 }, veA: 13, faros: 'cruce', faroFundido: 'der' }), { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, ruta: { entra: ESTE, cEnt: 1 }, dLin: 3.1, v0: 0, paraEn: [{ dLin: 3.1, hasta: 9 }], faros: 'cruce' }, { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: OSCURO, ruta: { cruza: ESTE, lado: 'der' }, dLin: 2.5, mira: false, atento: false }] },
        { n: 'Bien', ok: true, cristal: { agua: 0.45, limpia: 2 }, atrezo: { A: ['cinturon'] },
          actores: [A({ dLin: 60, ruta: { entra: ESTE, cEnt: 0 }, vel: { llega: 38 }, faros: 'cruce' }), { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, ruta: { entra: ESTE, cEnt: 1 }, dLin: 3.1, v0: 0, paraEn: [{ dLin: 3.1, hasta: 9 }], faros: 'cruce' }, { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: OSCURO, ruta: { cruza: ESTE, lado: 'der' }, dLin: 2.5 }] }] },
    final: 'La furgoneta estaba parada por alguien. A lo ve demasiado tarde.', finBien: 'Se para a la altura de la furgoneta y deja pasar.',
    fallos: [
      { id: 'faro', de: 'coche', n: 'Lleva un faro fundido', porque: 'Alumbra la mitad, y de lejos parece una moto.', pista: 'Mirad el coche de frente. ¿Cuántos faros cuentas?', bien: 'Los dos faros funcionan.', norma: 'RGC arts. 98 y 101; Reglamento de Vehículos, art. 15.1', t: 0.6, tb: 0.6, mira: { ...FARO, p: [1.98, 0.8, 0.6] } },
      { id: 'limpia', de: 'coche', n: 'Lleva el limpiaparabrisas parado', porque: 'Las gotas hacen un brillo de cada luz de la calle. No se distingue nada.', pista: 'Está lloviendo. ¿Qué no se mueve?', bien: 'Con el limpiaparabrisas en marcha, se ve el paso.', norma: 'RGC art. 19.1', t: 1.4, tb: 1.6, mira: PARABRISAS },
      { ...CINTURON(2.2, 2.6) },
      { id: 'velocidad', de: 'conductor', n: 'Va demasiado deprisa para lo que ve', porque: 'De noche, lloviendo y con un paso delante, 50 es mucho.', pista: 'Mirad el cuentakilómetros, el suelo y lo que hay delante.', bien: 'Ha bajado la velocidad antes de llegar.', norma: 'RGC arts. 45, 46.1.b y 46.1.g', t: 3.2, tb: 3.6, mira: { de: 'A', p: [2, 1, 0], ojo: [-8.5, 2.6, -3], vel: true } },
      { id: 'rebasa', de: 'conductor', n: 'Pasa a una furgoneta parada ante el paso', porque: 'Si está parada, es que alguien cruza. Y ella lo tapa.', pista: '¿Por qué está parada la furgoneta?', bien: 'Se para a su lado hasta que ve el paso entero.', norma: 'RGC arts. 65.1.a y 87.1.b', t: 'choque-1', tb: 'A:cedePeaton+2.2', mira: { xy: [10.9, 3.6], alto: 1, ojo: [17, 6.5, -9], r: 1.2, zonas: true } }] },
];
export const buscaFallos = id => FALLOS.find(f => f.id === id) || null;
// La escena tal como la entiende el visor. Sin textos ni títulos que cuenten nada; el nombre es el del sitio.
export const escenaDe = f => ({ id: f.id, grupo: 'cinco', corto: f.titulo, titulo: f.titulo, norma: '', fuente: 'Norma', ...f.esc });
// Segundo de un fallo: un número, o «A:suceso», con «+1» o «-0.5» detrás. «choque», el golpe.
export function segundo(sim, k) {
  if (typeof k === 'number') return Math.min(k, sim.dur); const m = /^(.+?)([+-][\d.]+)?$/.exec(k), [id, tipo] = m[1].split(':'), e = tipo ? sim.eventos.find(q => q.id === id && q.tipo === tipo) : sim.eventos.find(q => q.tipo === id);
  return e ? Math.max(0, Math.min(sim.dur, e.t + (+m[2] || 0))) : null;
}
