// escenas_pilar.js — las 10 escenas del grupo «Tapado por el pilar» (TP-01 a TP-10), sobre los motores de cruces (cruces.js) y de glorietas (sim.js).
// Pedidas por Jonathan el 27/12/2026: el montante del parabrisas tapa una franja fina a cada lado y, si el coche y quien cruza avanzan acompasados,
// se le tiene siempre en la misma dirección y no se le ve nunca. No está dibujado a ojo: las velocidades y las salidas están buscadas para que, con las zonas
// de visión del visor (VISION en sim.js), el otro quede detrás del pilar casi toda la llegada. Lo mide prueba_pilar.mjs.
// Campos propios de este grupo:
//   pilar: ['A', 'C']      a quién mira A: el motor añade los sucesos «C:tapado» y «C:aparece» (pilar.js), y los textos salen cuando pasa de verdad;
//   ventana: { de, giro }  al abrir la escena sale una ventana pequeña desde el asiento de «de», con la cabeza girada esos grados (app.js y ventanas.js);
//   cabeza: [{ t, x, y }]  (en un actor) el conductor mueve la cabeza x metros hacia delante e y hacia la izquierda (sim.js);
//   modelo                 los de A están elegidos entre los que llevan el pilar dibujado justo donde dice la zona roja (medido con rayos: megane2, corolla,
//                          bmw_e90, ibiza_1996, tesla3, furgon y man_tgx sí; tucson, duster, peugeot_308, qashqai y bus_urbano no).
// Mirar moviendo la cabeza o aflojar un poco antes es consejo de conducción, no una norma: el Reglamento pide mantener el campo de visión (art. 18.1) y moderar
// la velocidad en los cruces (art. 46.1). Los textos son propios. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, MORADO = 0x8a5fc7;
const SUR = 3, ESTE = 0, OESTE = 2;
const IZQ = 14, DER = -36;      // hacia dónde mira la ventana pequeña para que salga cada pilar
const a = v => ({ llega: v, linea: v, cruza: v, giro: v, sale: v });
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
// quien va mal: no ve a nadie y no cambia el ritmo hasta el segundo «ve», en que frena a fondo
const CIEGO = { atento: false, cede: false, modera: false, cedePie: 'nunca' };
const otro = (id, tipo, nombre, color, ruta, x) => ({ id, nombre, tipo, color, ruta, ...x });
const CEDA = { forma: 'cruz', carriles: 1, senal: ['', 'ceda', '', 'ceda'] };
const F18 = 'RGC arts. 18.1 y 46.1';

export const GRUPOS_PILAR = [{ id: 'pilar', nombre: 'Tapado por el pilar' }];

export const ESCENAS_PILAR = [
  {
    id: 'TP-01', grupo: 'pilar', corto: 'Peatón tras el pilar', titulo: 'Un peatón que cruza a tu mismo ritmo', yo: 'A', pilar: ['A', 'P'], ventana: { de: 'A', giro: IZQ },
    cruce: { ...CEDA, pasos: true }, norma: 'RGC arts. 18.1, 46.1.b y 65.1.a', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: afloja y lo descubre', ok: true, actores: [A({ entra: SUR }, { modelo: 'megane2', dLin: 22, vel: { ...a(12), sale: 30 }, ordenes: [{ en: -15, v: 6 }, { en: 0, v: 12 }, { en: 14, v: 30 }] }), otro('P', 'peaton', 'Peatón', NARANJA, { cruza: SUR, lado: 'izq', llega: 'frente', antes: 9, sigue: 'frente' }, { modelo: 'adulto2', dLin: 7, vel: { anda: 6 } })],
        textos: { inicio: 'A llega despacio a un ceda el paso con paso de peatones. Una persona va a cruzar por la izquierda, y el pilar del parabrisas la tapa.', 'P:aparece': 'A afloja un poco más, y la persona sale de detrás del pilar.', 'P:entra': 'La persona cruza con calma y A espera, casi parado.', 'P:fuera': 'Paso libre: A sigue.', fin: 'Si los dos van acompasados, el otro no sale nunca de detrás del pilar. En cuanto uno cambia el ritmo, aparece.' } },
      { n: 'Mal: mantiene el paso', ok: false, actores: [A({ entra: SUR }, { modelo: 'megane2', dLin: 22, vel: a(12), ...CIEGO, paraEn: [{ dLin: 0, desde: 6.3, hasta: 13 }] }), otro('P', 'peaton', 'Peatón', NARANJA, { cruza: SUR, lado: 'izq', llega: 'frente', antes: 9, sigue: 'frente' }, { modelo: 'adulto2', dLin: 7, vel: { anda: 6 }, atento: false, mira: false })],
        textos: { inicio: 'A llega despacio a un ceda el paso con paso de peatones. Mira y no ve a nadie: el pilar izquierdo le tapa a una persona que va a cruzar.', 'P:entra': 'La persona ya cruza. Avanza al mismo ritmo que A y sigue justo detrás del pilar.', 'A:frenazo': 'La ve cuando ya la tiene delante, frena a fondo y para justo en la línea.', fin: 'Un pilar de un palmo tapa a una persona entera. Ir despacio no basta: hay que mirar también lo que queda detrás.' } },
    ],
  },
  {
    id: 'TP-02', grupo: 'pilar', corto: 'Bici tras el pilar', titulo: 'Cruce sin señales: la bici que viene por la derecha', yo: 'A', pilar: ['A', 'C'], ventana: { de: 'A', giro: DER },
    cruce: { forma: 'cruz', carriles: 1 }, norma: 'RGC arts. 18.1, 46.1.b y 57.1', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: afloja antes del cruce', ok: true, actores: [A({ entra: SUR }, { modelo: 'bmw_e90', dLin: 40, vel: { ...a(16), sale: 30 }, ordenes: [{ en: -20, v: 8 }, { en: 2, v: 16 }, { en: 14, v: 30 }] }), otro('C', 'ciclista', 'Ciclista', VERDE, { entra: ESTE }, { dLin: 61, vel: a(22) })], textos: { inicio: 'Cruce sin señales. Por la derecha llega una bici, y el pilar derecho del coche la tapa entera.', 'C:aparece': 'A levanta el pie antes del cruce. Al cambiar el ritmo, la bici aparece en el cristal.', 'C:entra': 'Le viene por la derecha: A la deja pasar.', 'A:entra': 'Después pasa A.', fin: 'Aflojar antes del cruce sirve para dos cosas: poder parar y ver lo que tapaba el pilar.' } },
      { n: 'Mal: no cambia el ritmo', ok: false, actores: [A({ entra: SUR }, { modelo: 'bmw_e90', dLin: 40, vel: a(16), ...CIEGO, paraEn: [{ dLin: -2.2, desde: 9.1, hasta: 13 }] }), otro('C', 'ciclista', 'Ciclista', VERDE, { entra: ESTE }, { dLin: 61, vel: a(22), atento: false, cede: false, modera: false })], textos: { inicio: 'Cruce sin señales. A mira a la derecha y no ve a nadie. La bici que llega está justo detrás del pilar.', 'C:aparece': 'Los dos han ido acompasados. La bici sale del pilar cuando el cruce ya está encima.', 'A:frenazo': 'A frena a fondo.', fin: 'Ha faltado poco. La bici tenía preferencia por venir por la derecha, y A no la ha visto en toda la llegada.' } },
    ],
  },
  {
    id: 'TP-03', grupo: 'pilar', corto: 'Moto por la avenida', titulo: 'Ceda el paso a una avenida: la moto que no ves', yo: 'A', pilar: ['A', 'M'], ventana: { de: 'A', giro: DER },
    cruce: { forma: 'cruz', carriles: { eo: 2, ns: 1 }, senal: ['', 'ceda', '', 'ceda'] }, norma: 'RGC arts. 18.1, 46.1.h y 56.5', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: afloja y la ve', ok: true, actores: [A({ entra: SUR }, { modelo: 'tesla3', dLin: 55, vel: { ...a(30) }, ordenes: [{ en: -42, v: 17 }, { en: 2, v: 30 }] }), otro('M', 'moto', 'Moto', ROJO, { entra: ESTE, cEnt: 1 }, { dLin: 100, vel: a(46) })], textos: { inicio: 'A sale de una calle con ceda el paso a una avenida. Por la derecha llega una moto, tapada por el pilar.', 'M:aparece': 'A afloja con tiempo y la moto sale por delante del pilar.', 'M:entra': 'La moto tiene preferencia y pasa primero.', 'M:fuera': 'A mira otra vez, no viene nadie y entra.', fin: 'La moto es estrecha: a treinta metros cabe entera detrás de un pilar. En un ceda se mira dos veces, y no a la misma velocidad.' } },
      { n: 'Bien: mueve la cabeza', ok: true, actores: [A({ entra: SUR }, { modelo: 'tesla3', dLin: 55, vel: { ...a(30) }, cabeza: [{ t: 2.4, x: 0.2 }, { t: 4.6, x: 0 }] }), otro('M', 'moto', 'Moto', ROJO, { entra: ESTE, cEnt: 1 }, { dLin: 100, vel: a(46) })], textos: { inicio: 'La misma llegada. Por la derecha no se ve a nadie, pero queda el trozo que tapa el pilar.', 'M:aparece': 'A echa la cabeza hacia delante para mirar por el otro lado del pilar. Ahí está la moto.', 'A:cede': 'Frena con calma y le cede el paso.', 'M:sale': 'Con la avenida libre, pasa A.', fin: 'Mover la cabeza un palmo basta para ver lo que tapa el pilar. Es un consejo, no una norma, y no cuesta nada.' } },
      { n: 'Mal: «no viene nadie»', ok: false, actores: [A({ entra: SUR }, { modelo: 'tesla3', dLin: 55, vel: a(30), ...CIEGO, paraEn: [{ dLin: -14.6, desde: 7.6, hasta: 20 }] }), otro('M', 'moto', 'Moto', ROJO, { entra: ESTE, cEnt: 1 }, { dLin: 100, vel: a(46), atento: false })], textos: { inicio: 'A mira a la derecha, no ve a nadie y no afloja en el ceda el paso. El pilar le tapa una moto.', 'M:aparece': 'La moto aparece de golpe. A ya está pasando la línea.', choque: 'Golpe. A frenaba, pero ya no había sitio.', fin: 'La moto tenía preferencia y siempre estuvo ahí. «No la he visto» casi siempre quiere decir «no he mirado detrás del pilar».' } },
    ],
  },
  {
    id: 'TP-04', grupo: 'pilar', corto: 'Luz tras el pilar', titulo: 'De noche: el pilar tapa hasta su luz', yo: 'A', pilar: ['A', 'C'], ventana: { de: 'A', giro: IZQ }, ambiente: 'noche',
    cruce: CEDA, norma: 'RGC arts. 18.1, 46.1.h, 56.5 y 155.5', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: llega más despacio', ok: true, actores: [A({ entra: SUR }, { modelo: 'corolla', dLin: 50, vel: a(28), ordenes: [{ en: -36, v: 16 }, { en: 2, v: 28 }] }), otro('C', 'patinete', 'Patinete', NARANJA, { entra: OESTE }, { dLin: 25.5, vel: a(17) })], textos: { inicio: 'De noche. Por la izquierda viene un patinete con su luz encendida. El pilar tapa al patinete y a su luz.', 'C:aparece': 'A llega más despacio y la luz sale de detrás del pilar.', 'C:entra': 'Pasa el patinete. A espera, sin prisa.', 'A:entra': 'Ya no queda nadie: A cruza.', fin: 'De noche buscamos luces, pero el pilar también las tapa. Aflojar o mover la cabeza las descubre.' } },
      { n: 'Mal: mira y no ve ninguna luz', ok: false, actores: [A({ entra: SUR }, { modelo: 'corolla', dLin: 50, vel: a(28), ...CIEGO, paraEn: [{ dLin: -3.9, desde: 6.3, hasta: 20 }] }), otro('C', 'patinete', 'Patinete', NARANJA, { entra: OESTE }, { dLin: 25.5, vel: a(17), atento: false })], textos: { inicio: 'De noche. A no ve ninguna luz por la izquierda y no afloja en el ceda el paso. El patinete viene detrás del pilar.', 'C:aparece': 'La luz aparece cuando ya no queda sitio.', choque: 'Golpe. El patinete tenía preferencia.', fin: 'Que no se vea ninguna luz no quiere decir que no venga nadie: queda por mirar lo que tapa el pilar.' } },
    ],
  },
  {
    id: 'TP-05', grupo: 'pilar', corto: 'Moto en la glorieta', titulo: 'Al entrar en la glorieta: la moto que ya gira', yo: 'A', pilar: ['A', 'M'], ventana: { de: 'A', giro: IZQ },
    glorieta: { carriles: 1 }, norma: 'RGC arts. 18.1, 46.1.h y 57.1.c', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: afloja al llegar', ok: true, actores: [A({ entra: SUR, salidas: 2 }, { modelo: 'ibiza_1996', s0: 12, vel: { llega: 26, anillo: 24, sale: 30 }, ordenes: [{ en: -26, v: 13 }, { en: 2, v: 24 }] }), otro('M', 'moto', 'Moto', ROJO, { entra: OESTE, salidas: 2 }, { s0: 38, vel: { llega: 25, anillo: 25, sale: 30 } })], textos: { inicio: 'A llega a una glorieta. Por la entrada anterior, a su izquierda, va a entrar una moto.', 'M:tapado': 'Al acercarse, la moto se mete detrás del pilar izquierdo.', 'M:aparece': 'A llega aflojando y la vuelve a ver, ya dentro.', 'M:sale': 'Estaba dentro y pasa primero.', 'A:entra': 'Después entra A.', fin: 'En una glorieta todo viene por la izquierda, justo por donde está el pilar que más tapa.' } },
      { n: 'Mal: entra sin aflojar', ok: false, actores: [A({ entra: SUR, salidas: 2 }, { modelo: 'ibiza_1996', s0: 12, vel: { llega: 26, anillo: 24, sale: 30 }, cede: false, atento: false, paraEn: [{ s: 67.0, desde: 7.1, hasta: 12 }] }), otro('M', 'moto', 'Moto', ROJO, { entra: OESTE, salidas: 2 }, { s0: 38, vel: { llega: 25, anillo: 25, sale: 30 }, atento: false, cede: false })], textos: { inicio: 'A llega a una glorieta. Por la entrada anterior, a su izquierda, va a entrar una moto.', 'M:tapado': 'La moto desaparece detrás del pilar. A deja de verla y da por hecho que no viene nadie.', 'M:aparece': 'La moto sale del pilar, ya dentro y muy cerca.', 'A:frenazo': 'A clava los frenos en la entrada.', fin: 'Si alguien desaparece detrás del pilar, sigue ahí. Hasta volver a verlo no se entra.' } },
    ],
  },
  {
    id: 'TP-06', grupo: 'pilar', corto: 'Girar a la derecha', titulo: 'Girar a la derecha con una bici que llega por la izquierda', yo: 'A', pilar: ['A', 'C'], ventana: { de: 'A', giro: IZQ },
    cruce: CEDA, norma: 'RGC arts. 18.1, 56.5 y 74.1', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: casi se para antes', ok: true, actores: [A({ entra: SUR, gira: 'der' }, { modelo: 'megane2', dLin: 38, vel: { llega: 24, linea: 24, cruza: 14, giro: 14, sale: 30 }, ordenes: [{ en: -26, v: 13 }, { en: -4, v: 14 }] }), otro('C', 'ciclista', 'Ciclista', VERDE, { entra: OESTE }, { dLin: 18, vel: a(14) })], textos: { inicio: 'A va a girar a la derecha en un ceda el paso. Por la izquierda llega una bici, tapada por el pilar.', 'C:aparece': 'A baja la velocidad mucho antes de la línea. La bici aparece.', 'C:entra': 'La bici va por la calle que tiene preferencia: A la deja pasar.', 'A:entra': 'Pasada la bici, A gira.', fin: 'Para girar a la derecha hay que mirar a la izquierda, y ahí el pilar tapa más. Mejor llegar casi parado.' } },
      { n: 'Mal: gira de corrido', ok: false, actores: [A({ entra: SUR, gira: 'der' }, { modelo: 'megane2', dLin: 38, vel: { llega: 24, linea: 24, cruza: 14, giro: 14, sale: 13 }, ...CIEGO, paraEn: [{ dLin: 1.2, desde: 5.6, hasta: 11 }] }), otro('C', 'ciclista', 'Ciclista', VERDE, { entra: OESTE }, { dLin: 18, vel: a(14), atento: false })], textos: { inicio: 'A quiere girar a la derecha sin pararse. Mira a la izquierda: nadie. La bici va detrás del pilar.', 'C:aparece': 'A mira ya hacia donde va a girar. Por la izquierda asoma la bici.', 'A:frenazo': 'La ve en la misma línea y frena a fondo.', fin: 'Un vistazo rápido a la izquierda no vale: el pilar puede tapar a quien llega durante todo ese rato.' } },
    ],
  },
  {
    id: 'TP-07', grupo: 'pilar', corto: 'Izquierda: moto tapada', titulo: 'Girar a la izquierda: la moto que viene por la derecha', yo: 'A', pilar: ['A', 'M'], ventana: { de: 'A', giro: DER },
    cruce: CEDA, norma: 'RGC arts. 18.1, 56.5 y 74.1', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: mueve la cabeza', ok: true, actores: [A({ entra: SUR, gira: 'izq' }, { modelo: 'bmw_e90', dLin: 38, vel: { llega: 22, linea: 22, cruza: 18, giro: 18, sale: 30 }, cabeza: [{ t: 2.2, x: 0.2 }, { t: 4.4, x: 0 }] }), otro('M', 'moto', 'Moto', ROJO, { entra: ESTE }, { dLin: 58, vel: a(30) })], textos: { inicio: 'A va a girar a la izquierda en un ceda el paso. Por la derecha viene una moto, tapada por el pilar derecho.', 'M:aparece': 'A echa la cabeza hacia delante, mira por el otro lado del pilar y ve la moto.', 'M:entra': 'A llega casi parado y la moto pasa.', 'A:gira': 'Con la calle libre, A gira.', fin: 'Al girar a la izquierda se cruza la calle entera. Antes: izquierda, derecha y detrás de los dos pilares.' } },
      { n: 'Mal: gira de corrido', ok: false, actores: [A({ entra: SUR, gira: 'izq' }, { modelo: 'bmw_e90', dLin: 38, vel: { llega: 22, linea: 22, cruza: 18, giro: 18, sale: 30 }, ...CIEGO, paraEn: [{ dLin: -2.86, desde: 6.2, hasta: 11 }] }), otro('M', 'moto', 'Moto', ROJO, { entra: ESTE }, { dLin: 58, vel: a(30), atento: false })], textos: { inicio: 'A va a girar a la izquierda y no afloja. A la derecha no ve a nadie: el pilar le tapa una moto.', 'M:aparece': 'La moto sale del pilar con A en la misma línea.', 'A:frenazo': 'Frenazo, con el morro ya dentro del cruce.', fin: 'La moto ha tenido suerte. Desde el asiento, el pilar derecho se ve más estrecho que el izquierdo, pero a lo lejos también tapa una moto entera.' } },
    ],
  },
  {
    id: 'TP-08', grupo: 'pilar', corto: 'Con furgoneta', titulo: 'Con furgoneta: pilar más ancho y espejo más grande', yo: 'A', pilar: ['A', 'P'], ventana: { de: 'A', giro: IZQ + 6 },
    cruce: { ...CEDA, pasos: true }, norma: 'RGC arts. 18.1, 46.1.b y 65.1.a', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: afloja antes del paso', ok: true, actores: [A({ entra: SUR }, { nombre: 'Furgoneta (tú)', tipo: 'furgo', dLin: 24, vel: { ...a(16), sale: 28 }, ordenes: [{ en: -17, v: 7 }, { en: 0, v: 16 }, { en: 14, v: 28 }] }), otro('P', 'peaton', 'Corredor', NARANJA, { cruza: SUR, lado: 'izq', llega: 'frente', antes: 9, sigue: 'frente' }, { modelo: 'adulto3', dLin: 8.5, vel: { anda: 9 } })], textos: { inicio: 'Ahora conduces una furgoneta. Alguien que corre llega al paso por la izquierda. Lo tapan el pilar y el espejo, que aquí son más grandes.', 'P:aparece': 'La furgoneta afloja y el corredor sale de detrás del pilar.', 'P:entra': 'Le deja cruzar, casi parada.', 'P:fuera': 'Ya ha cruzado: la furgoneta sigue.', fin: 'En una furgoneta el pilar y el espejo, juntos, tapan un buen trozo de calle. Ante un paso de peatones se llega más despacio y moviendo la cabeza.' } },
      { n: 'Mal: confía en el cristal', ok: false, actores: [A({ entra: SUR }, { nombre: 'Furgoneta (tú)', tipo: 'furgo', dLin: 24, vel: a(16), ...CIEGO, paraEn: [{ dLin: -1.8, desde: 5.4, hasta: 20 }] }), otro('P', 'peaton', 'Corredor', NARANJA, { cruza: SUR, lado: 'izq', llega: 'frente', antes: 9, sigue: 'frente' }, { modelo: 'adulto3', dLin: 8.5, vel: { anda: 9 }, atento: false, mira: false })], textos: { inicio: 'Con una furgoneta, hacia un paso de peatones. El conductor no ve a nadie y mantiene la velocidad.', 'P:entra': 'Hay alguien cruzando, tapado por el pilar.', 'P:aparece': 'Aparece a tres metros y medio.', choque: 'Atropello, a poca velocidad.', fin: 'No iba deprisa. Pero no lo ha visto en toda la llegada, y en un paso de peatones había que contar con alguien.' } },
    ],
  },
  {
    id: 'TP-09', grupo: 'pilar', corto: 'Con camión', titulo: 'Con camión: una bici entera cabe detrás del pilar', yo: 'A', pilar: ['A', 'C'], ventana: { de: 'A', giro: IZQ + 10 },
    cruce: { ...CEDA, w: 4 }, urbana: true, norma: 'RGC arts. 18.1, 46.1.h y 56.5', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: afloja y se asoma', ok: true, actores: [A({ entra: SUR }, { nombre: 'Camión (tú)', tipo: 'camion', color: BLANCO, dLin: 38, vel: a(20), ordenes: [{ en: -28, v: 11 }, { en: 2, v: 20 }], cabeza: [{ t: 2.6, x: 0.25 }, { t: 5, x: 0 }] }), otro('C', 'ciclista', 'Ciclista', NARANJA, { entra: OESTE }, { dLin: 26, vel: a(17) })], textos: { inicio: 'Ahora conduces un camión y llegas a un ceda el paso. Por la izquierda viene una bici, tapada por el pilar.', 'C:aparece': 'Afloja y se echa hacia delante para mirar por el otro lado del pilar. La bici aparece.', 'C:entra': 'El camión sigue muy despacio y la deja pasar.', 'C:fuera': 'Ha pasado la bici. Ahora cruza el camión.', fin: 'En un camión, el pilar y los espejos tapan a una bici entera a veinte metros. Hay que moverse en el asiento para verla.' } },
      { n: 'Mal: sigue a su ritmo', ok: false, actores: [A({ entra: SUR }, { nombre: 'Camión (tú)', tipo: 'camion', color: BLANCO, dLin: 38, vel: a(20), ...CIEGO, paraEn: [{ dLin: 0.4, desde: 6.3, hasta: 12 }] }), otro('C', 'ciclista', 'Ciclista', NARANJA, { entra: OESTE }, { dLin: 26, vel: a(17), atento: false })], textos: { inicio: 'Con un camión, hacia un ceda el paso. Por la izquierda no se ve a nadie, y el camión no afloja.', 'C:aparece': 'La ve cuando la bici ya está en el cruce.', 'A:para': 'El camión se clava en la línea.', fin: 'La bici iba por la calle que tiene preferencia. Desde ella el camión se ve enorme, y parece imposible que él no te vea.' } },
    ],
  },
  {
    id: 'TP-10', grupo: 'pilar', corto: 'En carretera', titulo: 'En carretera: la moto lejana que nunca se mueve', yo: 'A', pilar: ['A', 'M'], ventana: { de: 'A', giro: DER }, urbana: false,
    cruce: { ...CEDA, largo: 140 }, norma: 'RGC arts. 18.1, 46.1.h y 56.5', fuente: 'Norma; Prudencia',
    variantes: [
      { n: 'Bien: afloja con tiempo', ok: true, actores: [A({ entra: SUR }, { modelo: 'tesla3', dLin: 110, vel: a(50), ordenes: [{ en: -90, v: 32 }, { en: 2, v: 50 }] }), otro('M', 'moto', 'Moto', ROJO, { entra: ESTE }, { dLin: 175, vel: a(80) })], textos: { inicio: 'Carretera. A llega a un cruce con ceda el paso. Muy lejos, por la derecha, viene una moto, y el pilar la tapa.', 'M:aparece': 'A afloja con mucho tiempo. La moto sale de detrás del pilar.', 'M:entra': 'La moto pasa primero.', 'A:entra': 'Carretera libre: A cruza.', fin: 'En carretera las distancias son grandes y el pilar tapa mucho más: a cien metros, una franja de unos nueve metros.' } },
      { n: 'Mal: llega a la misma velocidad', ok: false, actores: [A({ entra: SUR }, { modelo: 'tesla3', dLin: 110, vel: a(50), ...CIEGO, paraEn: [{ dLin: -0.9, desde: 6.9, hasta: 12 }] }), otro('M', 'moto', 'Moto', ROJO, { entra: ESTE }, { dLin: 175, vel: a(80), atento: false })], textos: { inicio: 'A llega al cruce a 50, sin aflojar. Mira a la derecha y no ve a nadie: la moto está detrás del pilar.', 'M:aparece': 'La moto sale del pilar cuando ya va a pasar.', 'A:frenazo': 'A frena a fondo.', 'M:sale': 'La moto ya ha pasado cuando A consigue parar.', fin: 'La señal de peligro es esta: algo que se acerca y no se mueve de sitio en el cristal. Si es tan pequeño que lo tapa el pilar, ni se nota.' } },
    ],
  },
];
