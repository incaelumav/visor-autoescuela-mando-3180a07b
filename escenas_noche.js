// escenas_noche.js — las 10 escenas del grupo «De noche y deslumbrado» (NO-01 a NO-10). Las de ciudad van con el motor de cruces (cruces.js) y las de carretera, con el de tramos (tramos.js).
// Entre «Bien» y «Mal» la calle, los aparcados y la gente son los mismos: solo cambia lo que hace cada uno.
// De noche todo vehículo lleva posición y cruce, también el que está quieto: los aparcados van con faros: 'no'.
// Normas: las ya cotejadas en catalogo_1, 2 y 3 (RGC con los cambios del 1/10/2026). Los metros que alumbra cada luz son orientativos.
// Los textos son propios. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, OSCURO = 0x22242a;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3;
const v = k => ({ llega: k, linea: k, cruza: k, sale: k });
// ---------- ciudad (cruces.js) ----------
const A = (dLin, x = {}, ruta = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, dLin, ruta: { entra: SUR, cEnt: 0, ...ruta }, ...x });
const aparca = (id, tipo, color, brazo, a, sentido = 'llega') => ({ id, nombre: tipo === 'furgo' ? 'Furgoneta aparcada' : 'Coche aparcado', tipo, color, faros: 'no', ruta: { fijo: { brazo, a, b: (sentido === 'sale' ? -1 : 1) * (tipo === 'furgo' ? 6.25 : 6.35), sentido } } });
const aPie = (x, ruta = {}) => ({ id: 'P', nombre: 'Peatón de oscuro', tipo: 'peaton', modelo: 'adulto3', color: OSCURO, ruta: { cruza: SUR, lado: 'der', llega: 'frente', sigue: 'fuera', antes: 3, despues: 14, ...ruta }, ...x });
// quien va mal: no ve la pista y solo frena, a fondo, desde el segundo «ve» (hasta quedar a dLin metros de la línea)
const TARDE = (kmh, dLin, ve) => ({ atento: false, cedePie: 'nunca', vel: v(kmh), paraEn: [{ dLin, desde: ve, hasta: 60 }] });
const S13 = q => [{ tipo: 'S-13', q, d: -0.3 }, { tipo: 'S-13', q, d: -4.5, sale: true }];
const S30 = (q, d = 30) => ({ tipo: 'R-301', texto: '30', q, d });
const LINEA = (brazo, a0 = 19, a1 = 58) => [{ tipo: 'linea', brazo, a0, a1 }, { tipo: 'linea', brazo, lado: 'sale', a0, a1 }];
const CALLE = { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: ['ceda', '', 'ceda', ''], farolas: [0, 2] };
const AVENIDA = { forma: 'cruz', carriles: { eo: 2, ns: 1 }, flechas: false };
// ---------- carretera (tramos.js) ----------
const Ac = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const NOCHE = { clase: 'convencional', vmax: 90, vista: 140, noche: true };

// NO-01: la furgoneta blanca está pegada al paso y tapa a quien espera; detrás hay más furgonetas, para que no se le vea ni de lejos
const NO01 = [{ ...aparca('F', 'furgo', BLANCO, SUR, 15.8), nombre: 'Furgoneta aparcada' }, aparca('K1', 'furgo', GRIS, SUR, 22.2), aparca('K2', 'furgo', VERDE, SUR, 28.6), aparca('K3', 'turismo', GRIS, SUR, 35), aparca('K4', 'turismo', NARANJA, SUR, 27, 'sale'), aparca('K5', 'turismo', GRIS, SUR, 33, 'sale')];
// NO-02: furgoneta y coches aparcados en la avenida, a la izquierda de A
const NO02 = [aparca('K4', 'turismo', NARANJA, OESTE, 27.6), aparca('K5', 'furgo', GRIS, OESTE, 33.8), aparca('K6', 'furgo', BLANCO, OESTE, 40.2), aparca('F', 'furgo', BLANCO, OESTE, 14.5), aparca('K1', 'turismo', GRIS, OESTE, 21.5), aparca('K2', 'turismo', VERDE, ESTE, 15, 'sale'), aparca('K3', 'turismo', GRIS, ESTE, 21.5, 'sale')];
const viene = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: ROJO, ruta: { entra: OESTE, cEnt: 0 }, vel: v(48), ...x });
// NO-03
const largas = x => ({ cedePie: 'nunca', atento: false, id: 'C', nombre: 'C, con las largas', tipo: 'turismo', color: GRIS, faros: 'largas', ruta: { entra: NORTE }, vel: v(28), ...x });
// NO-06
const reparto = { id: 'F', nombre: 'Furgoneta parada', tipo: 'furgo', color: BLANCO, emerg: true, ruta: { fijo: { brazo: SUR, a: 34, b: -2.4, sentido: 'sale' } } };

export const GRUPOS_NOCHE = [{ id: 'noche', nombre: 'De noche y deslumbrado' }];
export const ESCENAS_NOCHE = [
  { id: 'NO-01', grupo: 'noche', corto: 'Paso tapado de noche', titulo: 'De noche, una furgoneta tapa el paso de peatones', yo: 'A', dur: 23, ambiente: 'noche', cruce: { ...CALLE, pasos: [SUR] }, marcas: LINEA(SUR), senales: [S30(SUR, 34), ...S13(SUR)], limite: 30, golpe: 'Atropello',
    norma: 'RGC arts. 45, 46.1.b, 65.1.a y 124.1.c; marca M-4.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: afloja porque no ve', ok: true,
        actores: [A(43, { vel: v(29), hastaAcera: true, veA: 9, ordenes: [{ en: -28, v: 13 }, { en: 3, v: 29 }], avisos: [{ t: 2, suceso: 'levanta' }] }), aPie({ dLin: 0.6, v0: 0, mira: false, atento: false, vel: { anda: 4.8 }, paraEn: [{ dLin: 0.3, hasta: 5.2 }] }, { antes: 1.2 }), ...NO01],
        textos: { inicio: 'De noche, a 30. Hay un paso de peatones y, justo antes, una furgoneta aparcada que tapa la acera.', 'A:levanta': 'A no ve a nadie. Pero tampoco ve la acera: levanta el pie.', 'P:entra': 'Detrás de la furgoneta había una persona, vestida de oscuro.', 'A:para': 'A iba tan despacio que se para sin apuros.', 'P:sale': 'Ha llegado a la otra acera. A sigue.', fin: 'Si algo te tapa el paso, no sabes si hay alguien. Llega a una velocidad que te deje parar.' } },
      { n: 'Mal: «no hay nadie»', ok: false, espera: 'choque',
        actores: [A(96, TARDE(50, -3.3, 6.2)), aPie({ dLin: 0.6, v0: 0, mira: false, atento: false, vel: { anda: 4.8 }, paraEn: [{ dLin: 0.3, hasta: 2.3 }] }, { antes: 1.2 }), ...NO01],
        textos: { inicio: 'La misma calle. A va a 50, y el límite es 30. Mira el paso y piensa: «no hay nadie».', 'P:entra': 'Detrás de la furgoneta había una persona. Empieza a cruzar.', 'A:frenazo': 'A la ve cuando asoma y frena a fondo.', choque: 'No le queda sitio para parar.', fin: 'No ver a nadie no es lo mismo que ver que no hay nadie. A 30 le habría dado tiempo a parar; a 50, no.' } },
      { n: 'Bien, a pie: asómate y mira', ok: true,
        actores: [A(48, { vel: v(29), hastaAcera: true, veA: 14, ordenes: [{ en: -26, v: 18 }, { en: 3, v: 29 }] }), aPie({ dLin: 0.6, v0: 0, vel: { anda: 4.8 }, paraEn: [{ dLin: 0.3, hasta: 1.6 }, { dLin: -2.75, hasta: 10 }], avisos: [{ t: 4.2, suceso: 'asomada' }, { t: 10, suceso: 'cruza' }] }, { antes: 1.2 }), ...NO01],
        textos: { inicio: 'Ahora míralo a pie. Quieres cruzar y una furgoneta te tapa la calle.', 'P:entra': 'Bajas, pero sin pasar de la furgoneta.', 'P:asomada': 'Te paras en la esquina y asomas la cabeza. Viene un coche.', 'A:para': 'A te ve y se para. Espera a verlo parado.', 'P:cruza': 'Ahora sí: cruzas.', 'P:sale': 'Ya estás en la otra acera.', fin: 'Tienes prioridad, pero de oscuro y detrás de una furgoneta nadie te ve. Párate en el borde, mira y cruza cuando paren.' } } ] },
  { id: 'NO-02', grupo: 'noche', corto: 'Doble stop de noche', titulo: 'Stop de noche: párate dos veces', yo: 'A', dur: 40, ambiente: 'noche', cruce: { ...AVENIDA, senal: ['', 'stop', '', 'stop'] },
    norma: 'Señal R-2 y marca M-4.1 (anexo I del RGC); art. 56.5', fuente: 'Norma',
    variantes: [
      { n: 'Bien: para, se asoma y para', ok: true,
        actores: [A(20, { asoma: 4.6, vel: { llega: 28 }, avisos: [{ t: 10.2, suceso: 'segunda' }] }), viene({ dLin: 92, t0: 4.8 }), ...NO02],
        textos: { inicio: 'De noche. A llega a un stop y quiere seguir recto. Una furgoneta aparcada le tapa la izquierda.', 'A:stop': 'Primera parada: en la línea. Desde aquí solo ve la furgoneta.', 'A:asoma': 'Avanza muy poco a poco, hasta pasar la furgoneta con la vista.', 'A:segunda': 'Segunda parada: ahora sí ve la calle. Y viene un coche.', 'C:sale': 'A lo deja pasar.', 'A:sale': 'Mira a los dos lados. Libre: ahora sí.', fin: 'Las dos paradas son obligatorias: una en la línea y, si desde ahí no ves, otra donde ya veas. De noche, un brillo en el suelo ya te dice que viene alguien.' } },
      { n: 'Mal: para una vez y sale', ok: false, espera: 'choque',
        actores: [A(20, { cede: false, atento: false, vel: { llega: 28 } }), viene({ dLin: 92, t0: 0.95 }), ...NO02],
        textos: { inicio: 'El mismo stop. Una furgoneta aparcada le tapa a A la izquierda.', 'A:stop': 'Para en la línea. No ve nada… y tampoco oye nada.', 'A:entra': 'Sale sin asomarse antes.', choque: 'El coche llegaba por detrás de la furgoneta.', fin: 'Parar en la línea no basta si desde ahí no ves. Hay que asomarse despacio y parar otra vez.' } } ] },
  { id: 'NO-03', grupo: 'noche', corto: 'Deslumbrado ante un paso', titulo: 'Te deslumbran justo antes de un paso de peatones', yo: 'A', ambiente: 'noche', cruce: { forma: 'cruz', carriles: 1, flechas: false, senal: ['ceda', '', 'ceda', ''], pasos: [SUR], farolas: [0] }, senales: [S30(SUR, 34), ...S13(SUR)], limite: 30, golpe: 'Atropello',
    norma: 'RGC arts. 102.3, 46.1.j y 65.1.a', fuente: 'Norma; DGT',
    variantes: [
      { n: 'Bien: frena hasta ver', ok: true,
        actores: [A(52, { vel: v(29), hastaAcera: true, veA: 11, ordenes: [{ en: -36, v: 14 }, { en: 3, v: 29 }], avisos: [{ t: 2.7, suceso: 'ciego' }] }), largas({ dLin: 22 }), aPie({ dLin: 3, vel: { anda: 5 }, mira: false, atento: false, paraEn: [{ dLin: 0.6, hasta: 4.9 }] }, { lado: 'izq', antes: 7 })],
        textos: { inicio: 'De noche. C viene de frente con las largas puestas. Entre los dos hay un paso de peatones.', 'A:ciego': 'A deja de ver el paso. Mira al borde derecho y frena.', 'P:entra': 'Una persona empieza a cruzar por detrás de C.', 'A:cedePeaton': 'Al pasar el resplandor, A la ve. Va tan despacio que le basta con frenar suave.', 'P:sale': 'Ha terminado de cruzar. A sigue.', fin: 'Si te deslumbran, frena lo que haga falta, hasta parar si no ves. La vista tarda unos segundos en volver.' } },
      { n: 'Mal: sigue a ciegas', ok: false, espera: 'choque',
        actores: [A(77, TARDE(30, -2.6, 8.8)), largas({ dLin: 22 }), aPie({ dLin: 3, vel: { anda: 5 }, mira: false, atento: false, paraEn: [{ dLin: 0.6, hasta: 4.9 }] }, { lado: 'izq', antes: 7 })],
        textos: { inicio: 'La misma calle. C viene de frente con las largas puestas.', 'P:entra': 'Por detrás de C cruza una persona. A solo ve luz, y sigue a 30.', 'A:frenazo': 'La ve cuando ya la tiene delante.', choque: 'Demasiado tarde.', fin: 'A 30 se recorren 8 metros por segundo. Con tres segundos sin ver, son 25 metros a ciegas.' } } ] },
  { id: 'NO-04', grupo: 'noche', corto: 'Largas en una curva', titulo: 'Te deslumbran al entrar en una curva', yo: 'A', dur: 20, ambiente: 'noche', via: { ...NOCHE, vista: 130, curva: { u0: -30, u1: 90, radio: 75, lado: 'der' } },
    norma: 'RGC arts. 102.3, 46.1.j y 45', fuente: 'Norma; DGT',
    variantes: [
      { n: 'Bien: frena y sigue la línea derecha', ok: true,
        actores: [Ac({ u: -130, vel: 75, plan: [{ cuando: { cerca: ['C', 130] }, haz: 'frena', dec: 2.8, hasta: 35, suceso: 'ciego' }, { haz: 'carril', orilla: 0.45, int: false, dur: 2.5, suceso: 'linea' }, { cuando: { pasa: 'C' }, haz: 'vel', v: 45, suceso: 'recupera' }] }), C({ sentido: -1, u: 110, vel: 50, faros: 'largas' })],
        cola: 5, textos: { inicio: 'Carretera sin farolas. A llega a una curva a la derecha.', 'A:ciego': 'C viene por la curva con las largas. A frena antes de que le den de lleno.', 'A:linea': 'No mira a los faros: busca la línea blanca de su derecha y la sigue.', 'A:recupera': 'C ha pasado. A espera a ver bien antes de acelerar.', fin: 'Te deslumbran: menos velocidad y la vista en la línea de la derecha. No contestes con tus largas.' } },
      { n: 'Mal: no levanta el pie', ok: false, espera: 'choque',
        actores: [Ac({ u: -130, vel: 90, atento: false, saleVia: true, plan: [marca({ cerca: ['C', 96] }, 'ciego')] }), C({ sentido: -1, u: 110, vel: 50, faros: 'largas' })],
        textos: { inicio: 'La misma curva. A va a 90.', 'A:ciego': 'C aparece con las largas. A no ve la curva y no frena.', 'A:saleVia': 'La carretera gira. A sigue casi recto, hacia el otro carril.', choque: 'C venía por ahí.', fin: 'A 90 se recorren 25 metros por segundo. Si no ves por dónde sigue la carretera, lo primero es frenar.' } } ] },
  { id: 'NO-05', grupo: 'noche', corto: 'Ciclista con luz', titulo: 'Un ciclista de noche: con luz y sin luz', yo: 'A', dur: 24, ambiente: 'noche', alcances: ['A'], via: { ...NOCHE, vista: 150 },
    norma: 'RGC arts. 85.4, 98.1 y 118.2; RGV art. 22.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: con luz roja y reflectante', ok: true,
        actores: [Ac({ u: -140, vel: 85, plan: [{ cuando: { cerca: ['B', 110] }, haz: 'vel', v: 60, suceso: 've' }, { cuando: { pasa: 'C' }, haz: 'adelanta', a: 'B', lateral: 1.7, vel: 68 }] }), { id: 'B', nombre: 'Ciclista', tipo: 'ciclista', color: 0xd9e021, u: -10, vel: 20, orilla: 0.9 }, C({ sentido: -1, u: 130, vel: 80 })],
        textos: { inicio: 'Carretera sin farolas. A lleva las cortas, porque viene C de frente.', 'A:ve': 'A ve de lejos una luz roja y algo que brilla: un ciclista. Afloja.', 'A:saleAdelantar': 'C ya ha pasado. A se separa más de metro y medio y lo adelanta despacio.', fin: 'La luz roja de atrás se ve mucho antes de que lleguen tus faros. Para adelantarlo: metro y medio y 20 km/h menos que el límite.' } },
      { n: 'Mal: a oscuras', ok: false, espera: 'choque',
        actores: [Ac({ u: -140, vel: 85, alcance: 30, reac: 1 }), { id: 'B', nombre: 'Ciclista sin luz', tipo: 'ciclista', color: OSCURO, u: -10, vel: 20, orilla: 0.9, sinLuces: true, faros: 'no' }, C({ sentido: -1, u: 130, vel: 80 })],
        textos: { inicio: 'La misma carretera. Delante va un ciclista de oscuro y sin luz. A no lo sabe.', 'A:frenazo': 'Aparece de golpe en las cortas, a treinta metros.', choque: 'No hay sitio para frenar.', fin: 'El ciclista ve tus faros y cree que lo ves. Las luces van en la bici; la prenda que brilla, en el ciclista. De noche y en carretera hacen falta las dos cosas.' } } ] },
  { id: 'NO-06', grupo: 'noche', corto: 'Detrás de una furgoneta', titulo: 'Una furgoneta parada con luces tapa a quien cruza', yo: 'A', dur: 22, ambiente: 'noche', cruce: { ...CALLE, farolas: [2] }, marcas: [{ tipo: 'linea', brazo: SUR, a0: 13, a1: 58 }], senales: [S30(SUR, 46)], limite: 30, golpe: 'Atropello',
    norma: 'RGC arts. 46.1.a, 46.1.j y 124.2', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: pasa despacio y separado', ok: true,
        actores: [A(68, { vel: v(29), veA: 17, hastaAcera: true, ordenes: [{ en: -48, v: 11 }, { en: -20, v: 29 }], avisos: [{ t: 2.4, suceso: 'levanta' }] }), aPie({ dLin: 1.5, v0: 0, vel: { anda: 5.2 }, mira: false, atento: false, paraEn: [{ dLin: 1, hasta: 4.6 }] }, { lado: 'izq', a: 28.6, antes: 5 }), reparto, aparca('K1', 'turismo', GRIS, SUR, 26), aparca('K2', 'turismo', VERDE, SUR, 42)],
        textos: { inicio: 'De noche. Una furgoneta se ha parado de frente, con los faros y las emergencias encendidos.', 'A:levanta': 'Detrás de esas luces no se ve nada. A afloja como si hubiera alguien.', 'P:entra': 'Lo había: una persona cruza por detrás de la furgoneta.', 'A:para': 'A se para. La deja terminar.', fin: 'Un vehículo parado con luces es un aviso: alguien puede bajar o cruzar. Detrás del brillo no se ve nada.' } },
      { n: 'Mal: solo mira las luces', ok: false, espera: 'choque',
        actores: [A(91, TARDE(30, 20, 7.7)), aPie({ dLin: 1.5, v0: 0, vel: { anda: 5.2 }, mira: false, atento: false, paraEn: [{ dLin: 1, hasta: 1 }] }, { lado: 'izq', a: 28.6, antes: 5 }), reparto, aparca('K1', 'turismo', GRIS, SUR, 26), aparca('K2', 'turismo', VERDE, SUR, 42)],
        textos: { inicio: 'La misma calle y la misma furgoneta. A sigue a 30, mirando las luces.', 'P:entra': 'Una persona cruza por detrás de la furgoneta. Las luces la tapan.', 'A:frenazo': 'A la ve al salir del resplandor.', choque: 'Ya no hay sitio.', fin: 'Ella tenía que asegurarse antes de cruzar por ahí. Pero tú puedes evitarlo: ante unas luces paradas, despacio.' } } ] },
  { id: 'NO-07', grupo: 'noche', corto: 'Hasta donde alumbras', titulo: 'Con las cortas, no corras más de lo que alumbran', yo: 'A', dur: 20, ambiente: 'noche', alcances: ['A'], via: { ...NOCHE },
    norma: 'RGC arts. 45, 100.1 y 102.1', fuente: 'Norma; cálculo propio',
    variantes: [
      { n: 'Bien: a 55 con las cortas', ok: true,
        actores: [Ac({ u: -110, vel: 55, alcance: 26, reac: 0.8, plan: [marca({ cerca: ['C', 100] }, 'cortas'), { cuando: { cerca: ['K', 48] }, haz: 'frena', dec: 3.3, hasta: 0, suceso: 'frena' }] }), { id: 'K', nombre: 'Coche averiado, sin luces', tipo: 'turismo', color: OSCURO, u: 30, parado: true, averiado: true, faros: 'no' }, C({ sentido: -1, u: 95, vel: 70 })],
        cola: 9, textos: { inicio: 'Carretera sin farolas. Viene gente de frente y A lleva las cortas. Por eso va a 55, no a 90.', 'A:cortas': 'Las cortas alumbran bien unos 40 o 50 metros. Más allá no se sabe qué hay.', 'A:frena': 'Hay un coche averiado, sin una sola luz. A frena.', 'A:para': 'Se ha parado con sitio.', fin: 'De noche, la velocidad la mandan tus faros: tienes que poder parar en lo que alumbran. Con las largas ves más, si no deslumbras a nadie.' } },
      { n: 'Mal: a 90 con las cortas', ok: false, espera: 'choque',
        actores: [Ac({ u: -150, vel: 90, alcance: 45, reac: 1, plan: [marca({ cerca: ['C', 120] }, 'cortas')] }), { id: 'K', nombre: 'Coche averiado, sin luces', tipo: 'turismo', color: OSCURO, u: 30, parado: true, averiado: true, faros: 'no' }, C({ sentido: -1, u: 95, vel: 70 })],
        textos: { inicio: 'La misma carretera. A va a 90: es el límite.', 'A:cortas': 'Pero con las cortas ve unos 45 metros. A 90 necesita unos 70 para parar.', 'A:frenazo': '¡Un coche parado! Frena a fondo.', choque: 'Le han faltado metros.', fin: '90 es el máximo, no la velocidad buena. Con cortas, a 90 vas más deprisa de lo que ves.' } } ] },
  { id: 'NO-08', grupo: 'noche', corto: 'Sol bajo al girar', titulo: 'Giras a la izquierda con el sol de cara', yo: 'A', ambiente: 'atardecer', solAz: 1, real: [{ que: 'sol', az: 1, el: 7 }], cruce: { ...AVENIDA, senal: ['', 'ceda', '', 'ceda'] }, golpe: 'Choque con una moto',
    norma: 'RGC arts. 74.1, 46.1.j y 102.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a estar seguro', ok: true,
        actores: [A(44, { vel: { llega: 35, cruza: 20, giro: 18, sale: 28 }, avisos: [{ t: 1.6, suceso: 'sol' }] }, { entra: OESTE, cEnt: 0, gira: 'izq' }), { id: 'M', nombre: 'Moto', tipo: 'moto', color: OSCURO, dLin: 106, vel: v(45), ruta: { entra: ESTE, cEnt: 1 } }],
        textos: { inicio: 'Primera hora de la mañana. A va hacia el este y quiere girar a la izquierda.', 'A:sol': 'El sol está muy bajo, justo de frente. A baja el parasol y frena.', 'A:cedeCentro': 'Le parece que no viene nadie, pero no lo ve bien. Espera.', 'M:sale': 'Era una moto. Tenía prioridad y ha pasado.', 'A:sale': 'Ahora sí ve la calle vacía, y gira.', fin: 'Con el sol de cara, una moto desaparece. Si no estás seguro de que no viene nadie, no te cruces.' } },
      { n: 'Mal: «creo que no viene nadie»', ok: false, espera: 'choque',
        actores: [A(32, { cede: false, atento: false, vel: { llega: 35, linea: 22, cruza: 18, giro: 16, sale: 28 }, avisos: [{ t: 1.6, suceso: 'sol' }] }, { entra: OESTE, cEnt: 0, gira: 'izq' }), { id: 'M', nombre: 'Moto', tipo: 'moto', color: OSCURO, dLin: 72, vel: v(45), atento: false, ruta: { entra: ESTE, cEnt: 1 } }],
        textos: { inicio: 'La misma calle y el mismo sol. A quiere girar a la izquierda.', 'A:sol': 'El sol no le deja ver. Mira un momento y no ve a nadie.', 'A:entra': '«Creo que no viene nadie.» Gira.', choque: 'La moto venía por el resplandor.', fin: 'Quien gira a la izquierda cede el paso a quien viene de frente. Y que el sol no te deje ver no te quita esa obligación.' } } ] },
  { id: 'NO-09', grupo: 'noche', corto: 'Dos pasos seguidos', titulo: 'Dos pasos seguidos y un coche que se para', yo: 'A', ambiente: 'noche', cruce: { ...AVENIDA, senal: ['', 'ceda', '', 'ceda'], pasos: [ESTE, OESTE], farolas: [1] }, senales: [...S13(ESTE), ...S13(OESTE)], golpe: 'Atropello',
    norma: 'RGC arts. 65.1.a, 87.1.b y 46.1.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: se para a su lado', ok: true,
        actores: [A(56, { vel: v(38), hastaAcera: true, veA: 32 }, { entra: OESTE, cEnt: 0 }), { id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, dLin: 26, vel: v(38), hastaAcera: true, ruta: { entra: OESTE, cEnt: 1 } }, aPie({ dLin: 5.4, vel: { anda: 4.8 }, mira: false, atento: false }, { cruza: ESTE, lado: 'izq', antes: 7 })],
        textos: { inicio: 'De noche, avenida de dos carriles y dos pasos de peatones seguidos. En el primero no cruza nadie.', 'B:para': 'En el segundo, B se para. A no ve por qué.', 'A:para': 'Da igual: se para a su lado.', 'P:sale': 'Cruzaba una persona. Los faros de B la alumbraban a ella, no a tu carril.', fin: 'Que el primer paso esté vacío no dice nada del segundo. Si el de al lado se para ante un paso, tú también.' } },
      { n: 'Mal: lo pasa por la izquierda', ok: false, espera: 'choque',
        actores: [A(98, TARDE(46, -22, 8.8), { entra: OESTE, cEnt: 0 }), { id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, dLin: 26, vel: v(38), hastaAcera: true, ruta: { entra: OESTE, cEnt: 1 } }, aPie({ dLin: 5.4, vel: { anda: 4.8 }, mira: false, atento: false }, { cruza: ESTE, lado: 'izq', antes: 7 })],
        textos: { inicio: 'La misma avenida. A pasa el primer paso sin aflojar: no hay nadie.', 'B:para': 'En el segundo, B se para. «Qué hará ese», piensa A, y lo pasa.', 'A:frenazo': 'Delante de B sale una persona.', choque: 'A la atropella.', fin: 'Nadie se para ante un paso porque sí. Pasar a un coche parado ahí está prohibido, y de noche es peor.' } } ] },
  { id: 'NO-10', grupo: 'noche', corto: 'Mojado y de noche', titulo: 'De noche y mojado: el asfalto brilla y no se ve el paso', yo: 'A', dur: 24, ambiente: 'noche', via: { clase: 'calle', carriles: 1, w: 3.3, vmax: 30, vista: 70, firme: 'mojado', pasos: [0], noche: true }, golpe: 'Atropello',
    norma: 'RGC arts. 45, 46.1.g y 65.1.a', fuente: 'Norma',
    variantes: [
      { n: 'Bien: a 20 y con la vista en las aceras', ok: true,
        actores: [Ac({ u: -62, vel: 29, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 18, suceso: 'afloja' }] }), { id: 'P', nombre: 'Peatón de oscuro', tipo: 'peaton', modelo: 'adulto3', color: OSCURO, camino: [[0, 6.5], [0, -6.5]], vel: 4.4, cuando: { t: 6 } }, C({ sentido: -1, u: 74, vel: 28 })],
        textos: { inicio: 'Acaba de llover. Las luces se reflejan en el suelo y las marcas casi no se ven.', 'A:afloja': 'A baja a 18. En mojado también se tarda más en parar.', 'P:cruza': 'Una persona de oscuro empieza a cruzar.', 'A:para': 'A para antes del paso.', fin: 'Con el suelo mojado, el brillo borra las rayas y a la gente. Menos velocidad, y busca la señal del paso y las aceras.' } },
      { n: 'Mal: sigue a 30', ok: false, espera: 'choque',
        actores: [Ac({ u: -62, vel: 30, atento: false, plan: [{ cuando: { cerca: ['P', 9] }, haz: 'frena', dec: 4.2, hasta: 0, suceso: 've' }] }), { id: 'P', nombre: 'Peatón de oscuro', tipo: 'peaton', modelo: 'adulto3', color: OSCURO, camino: [[0, 6.5], [0, -6.5]], vel: 4.4, cuando: { t: 3.8 } }, C({ sentido: -1, u: 74, vel: 28 })],
        textos: { inicio: 'La misma calle mojada. A sigue a 30, el límite.', 'P:cruza': 'Una persona de oscuro empieza a cruzar. Entre los reflejos, A no la ve.', 'A:ve': 'La ve a nueve metros. Frena, pero el suelo resbala.', choque: 'No se para a tiempo.', fin: 'En mojado se frena peor y se ve menos: las dos cosas a la vez. 30 es el máximo, no la velocidad buena.' } } ] },
];
