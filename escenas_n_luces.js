// escenas_n_luces.js — «Semáforos y tranvías» (LT-01…). Casos nuevos del 28/12/2026. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Reglamento General de Circulación, anexo I, 4.2 (semáforos circulares), 4.3 (de carril) y 4.4 (franja blanca), y arts. 56 y 133. Los semáforos que no pinta el suelo,
// en semaforos_piezas.js (semCruce). «cambia»: lo que una versión cambia del sitio (sim.js, conCambio).
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, BLANCO = 0xe9e9ee, NARANJA = 0xe08a1e;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3, NOR = 'Norma';
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const otro = (id, color, nombre = id, tipo = 'turismo') => (ruta, x = {}) => ({ id, nombre, tipo, color, ruta, ...x });
const B = otro('B', ROJO), C = otro('C', VERDE), T = otro('T', BLANCO, 'Tranvía', 'tranvia'), K = otro('K', ROJO, 'Bomberos', 'bomberos');
const v = (llega, x = {}) => ({ llega, cruza: llega, sale: llega, ...x }), v30 = { tipo: 'R-301', texto: '30' };

export const GRUPOS_N_LUCES = [{ id: 'n_luces', nombre: 'Semáforos y tranvías' }];

// LT-01: calle de dos carriles por sentido, con pórtico de semáforos de carril y stop en el cruce
const DOS = { forma: 'cruz', carriles: { eo: 1, ns: 2 }, senal: ['', 'stop', '', 'stop'], flechas: false }, PORTICO = { tipo: 'carril', brazo: SUR, a: 33, b: 8.6, hasta: 17.2, luces: [[3.35, 'verde'], [6.85, 'verde'], [10.35, 'aspa'], [13.85, 'aspa']] };
// LT-02: tranvía por los dos carriles del centro
const TRAM = { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, semaforo: { ciclo: [{ dur: 17, verde: [] }, { dur: 26, verde: [NORTE, SUR] }, { dur: 22, verde: [ESTE, OESTE] }] } };
export const BARRA = [[0, 'h'], [7, 'v'], [12.5, 'vi'], [15, 'h']];
// LT-03: salida de un parque de bomberos a una calle de un carril por sentido
export const DESDE = 2.2, HASTA = 15.6, ROJOS = brazo => [5.4, -5.4].map(b => ({ tipo: 'dosRojos', brazo, a: 9.6, b, de: [DESDE, HASTA] }));
const PARA = { paraEn: [{ dLin: 6.8, desde: DESDE + 0.6, hasta: HASTA + 0.7 }] };

export const ESCENAS_N_LUCES = [
  {
    id: 'LT-01', doc: 'LU-01', grupo: 'n_luces', corto: 'Flecha abajo y stop', titulo: 'Flecha verde sobre tu carril y un stop en el cruce: el stop se hace', yo: 'A',
    cruce: DOS, semCruce: [PORTICO], norma: 'RGC anexo I, 4.3.b (semáforos de carril); señal R-2; art. 56.5. Con semáforo circular: anexo I, 4.2.e, y art. 133', fuente: NOR,
    mirada: { t: 1.4, pista: 'La flecha apunta al carril; el stop, al cruce', donde: { x: 8.6, y: -14 }, conflicto: 'B cruza por la calle preferente', falsas: ['El aspa roja de la izquierda', 'La calle ancha y vacía'] },
    variantes: [
      { n: 'Bien: usa el carril y hace el stop', ok: true,
        actores: [A({ entra: SUR, cEnt: 1, cSal: 1 }, { dLin: 62, vel: { llega: 45 } }), B({ entra: OESTE }, { dLin: 37 })],
        textos: { inicio: 'Sobre tu carril hay una flecha verde hacia abajo. Más adelante, en el cruce, un stop.', 'A:cede': 'La flecha solo dice que ese carril está abierto. A frena para el stop.', 'B:sale': 'B va por la calle preferente y pasa.', 'A:stop': 'A se para del todo y mira.', 'A:entra': 'Libre por los dos lados. Ahora pasa.', fin: 'Flecha hacia abajo: puedes usar el carril. Del cruce no dice nada.' } },
      { n: 'Mal: la toma por un verde', ok: false, espera: 'B:frenazo',
        actores: [A({ entra: SUR, cEnt: 1, cSal: 1 }, { dLin: 62, vel: { llega: 45, cruza: 38 }, stop: false, cede: false, atento: false, modera: false }), B({ entra: OESTE }, { dLin: 37, reac: 1 })],
        textos: { inicio: 'Sobre tu carril hay una flecha verde hacia abajo. Más adelante, en el cruce, un stop.', 'A:seCuela': 'A piensa: «lo tengo en verde». Y se salta el stop.', 'B:frenazo': 'B tenía la preferencia y ha de frenar a fondo.', fin: 'Un verde de carril no quita el stop del cruce.' } },
      { n: 'Otra ocasión: un semáforo circular en verde', ok: true,
        cambia: { cruce: { ...DOS, semaforo: { ciclo: [{ dur: 40, verde: [NORTE, SUR] }, { dur: 20, verde: [ESTE, OESTE] }], t0: 4 } }, dur: 12 },
        actores: [A({ entra: SUR, cEnt: 1, cSal: 1 }, { dLin: 62, vel: { llega: 45 } }), B({ entra: OESTE }, { dLin: 40 })],
        textos: { inicio: 'La misma calle, pero ahora el cruce tiene su semáforo, redondo y en verde.', 'A:entra': 'Este sí manda en el cruce. A pasa sin pararse, atento.', fin: 'El semáforo va antes que la señal de stop. El stop queda para cuando esté apagado o en ámbar intermitente.' } },
    ],
  },
  {
    id: 'LT-02', doc: 'LU-04', grupo: 'n_luces', corto: 'La barra del tranvía', titulo: 'Al tranvía se le enciende una barra blanca: tú sigues en rojo', yo: 'A',
    cruce: TRAM, dur: 26, semCruce: [{ tipo: 'franja', brazo: SUR, a: 11.6, b: 8.2, vuela: 6.45, luz: BARRA }, { tipo: 'franja', brazo: NORTE, a: 12.6, b: -8.2, vuela: 6.45, luz: BARRA, fondo: true }], norma: 'RGC anexo I, 4.4.2 (franja blanca) y 4.2.a; art. 56.3', fuente: NOR,
    pintadas: [{ que: 'railes', brazo: NORTE, a0: -150, a1: 150, b: [-1.75, 1.75], catenaria: true, postes: [-120, -90, -60, -30, 30, 60, 90, 120], borde: 8.1 },
      ...[NORTE, SUR].flatMap(brazo => [{ que: 'linea', brazo, pts: [[9.2, 3.5], [140, 3.5]], ancho: 0.15 }, { que: 'linea', brazo, pts: [[4, -3.5], [140, -3.5]], ancho: 0.15 }, { que: 'flecha', brazo, en: [17, 5.25], mov: ['recto', 'izq', 'der'] }])],
    mirada: { t: 8, pista: 'Barra blanca para el tranvía; tu semáforo, rojo', donde: 'T', conflicto: 'Giras por delante del tranvía', falsas: ['B, parado en la otra calle', 'La catenaria'] },
    variantes: [
      { n: 'Bien: espera su verde', ok: true,
        actores: [A({ entra: SUR, gira: 'izq', cEnt: 1 }, { dLin: 44 }), T({ entra: SUR, cEnt: 0, cSal: 0 }, { dLin: 10.8, v0: 0, saltaRojo: true, vel: v(22), paraEn: [{ dLin: 10.7, hasta: 7.6 }], avisos: [{ t: 7, suceso: 'barra' }] }), B({ entra: ESTE }, { dLin: 30 })],
        textos: { inicio: 'Quieres ir a la izquierda. Por tu izquierda va la vía del tranvía. Tu semáforo está en rojo.', 'A:para': 'A para en su línea. El tranvía espera al lado.', 'T:barra': 'Barra blanca en vertical: es solo para el tranvía. A sigue en rojo.', 'A:entra': 'Ya se ha ido el tranvía y se pone verde. A mira la vía y gira.', fin: 'Las barras blancas son para tranvías y para autobuses. Tú obedeces a tu semáforo.' } },
      { n: 'Mal: arranca cuando arranca el tranvía', ok: false,
        actores: [A({ entra: SUR, gira: 'izq', cEnt: 1 }, { dLin: 44, saltaRojo: true, cede: false, atento: false, paraEn: [{ dLin: 2.6, hasta: 9 }], vel: { giro: 17 } }), T({ entra: SUR, cEnt: 0, cSal: 0 }, { dLin: 10.8, v0: 0, saltaRojo: true, vel: v(22), paraEn: [{ dLin: 10.7, hasta: 7.6 }], avisos: [{ t: 7, suceso: 'barra' }], reac: 0.8 }), B({ entra: ESTE }, { dLin: 30 })],
        textos: { inicio: 'Quieres ir a la izquierda. Por tu izquierda va la vía del tranvía. Tu semáforo está en rojo.', 'A:para': 'A para en su línea. El tranvía espera al lado.', 'T:barra': 'Se enciende la barra blanca y el tranvía se pone en marcha.', 'A:pasaRojo': 'A ve moverse al de al lado y sale con él, en rojo.', choque: 'Golpe. A gira hacia la vía con el tranvía al lado.', fin: 'Que arranque el de al lado no significa que te toque a ti.' } },
    ],
  },
  {
    id: 'LT-03', doc: 'LU-06', grupo: 'n_luces', corto: 'Salida de bomberos', titulo: 'Dos luces rojas que se turnan junto a un parque de bomberos', yo: 'A',
    cruce: { forma: 'T', falta: SUR, carriles: 1, flechas: false }, parque: { brazo: NORTE, a: 15.5, puerta: 1.75 }, semCruce: [...ROJOS(OESTE), ...ROJOS(ESTE)], norma: 'RGC anexo I, 4.2.b (rojo intermitente o dos rojos alternos) y 4.2.d (ámbar); art. 69', fuente: NOR,
    pintadas: [{ que: 'cuadricula', brazo: OESTE, pts: [[-3.4, 3.4], [3.4, 3.4], [3.4, -3.4], [-3.4, -3.4]], paso: 1.4 }, ...[OESTE, ESTE].map(brazo => ({ que: 'linea', brazo, pts: [[8.9, 0.1], [8.9, 3.35]], ancho: 0.4 }))],
    mirada: { t: 3, pista: 'Dos rojos que se encienden por turnos', donde: { x: -9.6, y: -5.4 }, conflicto: 'Sale un camión de bomberos', falsas: ['La otra cochera, cerrada', 'B, que viene de frente'] },
    variantes: [
      { n: 'Bien: se para y espera', ok: true,
        actores: [A({ entra: OESTE }, { dLin: 50, ...PARA }), K({ entra: NORTE, gira: 'izq' }, { dLin: 18.4, v0: 0, vel: { llega: 17, giro: 14 }, paraEn: [{ dLin: 18.3, hasta: 3.6 }] }), B({ entra: ESTE }, { dLin: 58, ...PARA })],
        textos: { inicio: 'Calle tranquila junto a un parque de bomberos. No hay barrera ni suena nada.', 'A:para': 'Dos rojos alternos: prohibido pasar. A se para antes de la salida. B también.', 'K:gira': 'Sale el camión. Necesita toda la calle para girar.', 'A:entra': 'Se apagan los rojos y no sale nadie más. A sigue.', fin: 'Rojo que parpadea es rojo. No hace falta oír la sirena para pararse.' } },
      { n: 'Mal: «será un aviso, como el ámbar»', ok: false, espera: 'K:frena',
        actores: [A({ entra: OESTE }, { dLin: 50, oye: false, cede: false, atento: false, vel: { llega: 30, cruza: 25, sale: 30 }, avisos: [{ t: 3.4, suceso: 've' }] }), K({ entra: NORTE, gira: 'izq' }, { dLin: 18.4, v0: 0, vel: { llega: 17, giro: 14 }, precaucion: false, paraEn: [{ dLin: 18.3, hasta: 3.6 }, { dLin: 2.4, desde: 7, hasta: 10.6 }], avisos: [{ t: 7.1, suceso: 'frena' }] }), B({ entra: ESTE }, { dLin: 58, ...PARA })],
        textos: { inicio: 'Calle tranquila junto a un parque de bomberos. No hay barrera ni suena nada.', 'A:ve': 'A ve parpadear los rojos y solo levanta un poco el pie.', 'K:frena': 'El camión ya salía. Frena en la misma puerta para no darle.', 'K:gira': 'Sale unos segundos tarde. Alguien los está esperando.', fin: 'El ámbar avisa. El rojo, fijo o intermitente, prohíbe pasar.' } },
    ],
  },
  {
    id: 'LT-04', doc: 'EX-05', grupo: 'n_luces', corto: 'Un ceda vacío', titulo: 'Ceda el paso sin nadie: no hace falta pararse', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: ['', 'ceda', '', 'ceda'] }, norma: 'Señales R-1 y R-2; RGC arts. 56.5, 58.1 y 49.1', fuente: NOR,
    mirada: { t: 4.4, pista: 'La calle que cruzas, vacía a los dos lados', donde: { x: 0, y: 0 }, conflicto: 'Si paras sin motivo, C se te echa encima', falsas: ['El ceda te obliga a parar siempre', 'C, detrás, tiene prisa'] },
    variantes: [
      { n: 'Bien: afloja, mira y sigue', ok: true,
        actores: [A({ entra: SUR }, { dLin: 52, avisos: [{ t: 3.6, suceso: 'mira' }] }), C({ entra: SUR }, { dLin: 66 })],
        textos: { inicio: 'Llegas a un ceda. Se ve todo el cruce. Detrás viene C.', 'A:mira': 'A baja a 20 y mira a los dos lados. No viene nadie, ni a pie.', 'A:entra': 'Pasa sin pararse.', 'C:entra': 'C hace lo mismo cuando le toca: afloja, mira y pasa.', fin: 'En el ceda te paras solo si hay a quién ceder. Lo que no cambia es mirar.' } },
      { n: 'Mal: se para por costumbre', ok: false, espera: 'C:detras',
        actores: [A({ entra: SUR }, { dLin: 52, paraEn: [{ dLin: 2.6, hasta: 13 }] }), C({ entra: SUR }, { dLin: 66, reac: 0.9, avisos: [{ t: 11, suceso: 'detras' }] })],
        textos: { inicio: 'Llegas a un ceda. Se ve todo el cruce. Detrás viene C.', 'A:para': 'A se para del todo. Y no viene nadie.', 'C:detras': 'C, que ya venía mirando el cruce, tiene que pararse también.', 'A:entra': 'A sale unos segundos después, con la calle igual de vacía.', fin: 'Pararse sin motivo no es más seguro: despista al de detrás.' } },
      { n: 'Otra ocasión: ahora es un stop', ok: true, cambia: { cruce: { forma: 'cruz', carriles: 1, senal: ['', 'stop', '', 'stop'] } },
        actores: [A({ entra: SUR }, { dLin: 52 }), C({ entra: SUR }, { dLin: 66 })],
        textos: { inicio: 'El mismo cruce, igual de vacío. Solo cambia la señal: un stop.', 'A:stop': 'A se para del todo en la línea, aunque no venga nadie.', 'A:entra': 'Mira y sale.', 'C:stop': 'C hace su propio stop.', fin: 'Ceda: paras si hace falta. Stop: paras siempre.' } },
    ],
  },
];
